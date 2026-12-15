import './style.css'
import { startAnalytics } from './analytics'
import { createDen } from './den'
import { clamp } from './pixel'
import { createScene } from './scene'
import type { Project } from './sprites'

type View = 'outside' | 'entering' | 'inside' | 'leaving'

const ENTER_MS = 1050
const LEAVE_MS = 850

const root = document.documentElement
const sceneCanvas = document.querySelector<HTMLCanvasElement>('#scene')!
const denCanvas = document.querySelector<HTMLCanvasElement>('#den')!
const climberCanvas = document.querySelector<HTMLCanvasElement>('#climber')!
const caveButton = document.querySelector<HTMLButtonElement>('#cave')!
const inside = document.querySelector<HTMLElement>('#inside')!

const hello = document.querySelector<HTMLElement>('#hello')!
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
const touch = window.matchMedia('(hover: none)').matches

const scene = createScene(sceneCanvas, denCanvas, touch)
const den = createDen(denCanvas, scene.valley, touch ? climberCanvas : null)
const work = inside.querySelector<HTMLElement>('.work')!
const rows = work.querySelectorAll<HTMLElement>('[data-project]')
let activeRow: HTMLElement | null = null
let moving = false
let resizeQueued = false
let layoutWidth = 0
let unit = 1
let view: View = 'outside'
let hover = 0
let hoverGoal = 0
let flareAt = Infinity
let started = 0
let lastFrame = 0
let drawn = { tick: -1, hover: -1, scroll: -1 }

const measure = (keepClimber = false) => {
  const center = (element: Element) => {
    const box = element.getBoundingClientRect()
    return box.top + window.scrollY + box.height / 2
  }
  const headings = {} as Record<Project, number>
  for (const row of rows) {
    const key = row.dataset.project as Project
    headings[key] = center(row.querySelector('h3')!)
  }
  den.setMarks(
    keepClimber ? null : center(inside.querySelector('.intro')!),
    headings,
    center(inside.querySelector('.email')!),
    inside.offsetHeight,
  )
  const { targetX, symbolSize } = den.positionProjects(scene.cavePoint(), root.clientWidth)
  work.style.setProperty('--icon-offset', `${targetX - work.getBoundingClientRect().right}px`)
  work.style.setProperty('--symbol-size', `${symbolSize}px`)
}

const highlight = (row: HTMLElement | null) => {
  if (row === activeRow) return
  activeRow?.removeAttribute('data-lit')
  activeRow = row
  activeRow?.setAttribute('data-lit', '')
  drawn.tick = -1
}

const setView = (next: View) => {
  view = next
  root.dataset.view = next
}

const layout = () => {
  // Mobile browser controls change the visible height when scrolling reverses.
  // Resize the canvas, but keep the pixel grid and the climber in place.
  const keepClimber = touch && view === 'inside' && innerWidth === layoutWidth
  if (!keepClimber) {
    layoutWidth = innerWidth
    const dpr = window.devicePixelRatio || 1
    unit = Math.max(1, Math.round(Math.min(innerHeight / 208, innerWidth / 136) * dpr)) / dpr
  }
  scene.build(window.innerWidth, window.innerHeight, unit)
  const rem = parseFloat(getComputedStyle(root).fontSize)
  const padRight = den.build(window.innerWidth, window.innerHeight, unit, rem)
  inside.style.setProperty('--ledge-height', 27 * unit + 'px')
  inside.style.setProperty('--pad-right', `${padRight}px`)
  if (view !== 'outside') {
    measure(keepClimber)
    den.draw(window.scrollY, reduced ? 0 : performance.now() / 1000, view === 'inside')
  }
  drawn.tick = -1
  const point = scene.cavePoint()
  // Keep the full entrance tappable. Only a mouse can hover a project as it opens.
  const hitWidth = touch ? point.size : Math.max(48, point.size - 40)
  caveButton.style.width = `${hitWidth}px`
  caveButton.style.height = `${point.size}px`
  caveButton.style.transform = `translate(${point.x - hitWidth / 2}px, ${point.y - point.size / 2}px)`
}

const prepareGreeting = (direct: boolean) => {
  const line = direct ? 'You came straight in.' : touch ? 'You knew where to tap.' : 'You knew where to click.'
  hello.setAttribute('aria-label', line)
  const typed = document.createElement('span')
  const rest = document.createElement('span')
  typed.className = 'typed'
  rest.className = 'rest'
  typed.setAttribute('aria-hidden', 'true')
  rest.setAttribute('aria-hidden', 'true')
  hello.replaceChildren(typed, rest)
  let count = direct || reduced ? line.length : 0
  const step = () => {
    typed.textContent = line.slice(0, count)
    rest.textContent = line.slice(count)
    if (count++ < line.length) window.setTimeout(step, 30)
  }
  rest.textContent = line
  return step
}

let typeGreeting: () => void

const showInside = () => {
  typeGreeting()
  setView('inside')
  window.scrollTo(0, 0)
  history.replaceState({ inside: true }, '', location.pathname + location.search)
  inside.focus({ preventScroll: true })
  measure()
  den.draw(0, reduced ? 0 : performance.now() / 1000)
  recordEntry?.()
}

const showOutside = () => {
  window.scrollTo(0, 0)
  setView('outside')
  drawn.tick = -1
  history.replaceState(null, '')
  caveButton.focus({ preventScroll: true })
}

const enter = () => {
  if (view !== 'outside') return
  flareAt = Infinity
  hoverGoal = 0
  typeGreeting = prepareGreeting(false)
  if (reduced) {
    showInside()
    return
  }
  started = performance.now()
  setView('entering')
  measure()
  den.draw(0, 0, false)
}

const leave = async () => {
  if (view !== 'inside' || inside.inert) return
  highlight(null)
  if (reduced) {
    showOutside()
    return
  }
  // Cover the return to the entrance if the reader is farther down the rope.
  const atDepth = window.scrollY > 0
  if (atDepth) {
    inside.inert = true
    await document.body.animate({ opacity: [1, 0] }, 150).finished
    inside.inert = false
    window.scrollTo(0, 0)
  }
  started = performance.now()
  den.draw(0, 0, false)
  scene.draw(started / 1000, 0, 1, den.camp())
  setView('leaving')
  if (atDepth) document.body.animate({ opacity: [0, 1] }, 180)
}

const frame = (ms: number) => {
  if (resizeQueued) {
    resizeQueued = false
    layout()
  }
  const now = reduced ? 0 : ms / 1000
  const tick = Math.floor(now * 12)
  const elapsed = ms - lastFrame
  lastFrame = ms

  if (view === 'entering' || view === 'leaving') {
    const entering = view === 'entering'
    const p = clamp((ms - started) / (entering ? ENTER_MS : LEAVE_MS), 0, 1)
    const travel = entering ? p : 1 - p
    scene.draw(now, entering ? hover : 0, travel, den.camp())
    if (p === 1) {
      hover = 0
      if (entering) showInside()
      else showOutside()
    }
  } else if (view === 'outside') {
    const phase = (ms - flareAt) / 1400
    const flare = phase > 0 && phase < 1 ? Math.sin(Math.PI * phase) : 0
    const heat = Math.max(hoverGoal, flare)
    hover = reduced ? heat : heat + (hover - heat) * Math.exp(-elapsed / 115)
    if (tick !== drawn.tick || Math.abs(hover - drawn.hover) > 0.015) {
      drawn = { tick, hover, scroll: 0 }
      scene.draw(now, hover)
    }
  } else if (moving || tick !== drawn.tick || window.scrollY !== drawn.scroll) {
    drawn = { tick, hover, scroll: window.scrollY }
    const active = activeRow?.dataset.project as Project | undefined
    moving = den.draw(window.scrollY, now, true, active, reduced ? 0 : elapsed)
  }
  requestAnimationFrame(frame)
}

caveButton.addEventListener('pointerenter', () => (hoverGoal = 1))
caveButton.addEventListener('pointerleave', () => (hoverGoal = 0))
caveButton.addEventListener('pointercancel', () => (hoverGoal = 0))
window.addEventListener('pointerdown', (event) => {
  if (view !== 'outside' || event.pointerType !== 'touch' || !event.isPrimary) return
  if (event.target === caveButton) {
    hover = 1
  } else if (!reduced) {
    // A missed tap lights the way without opening the portfolio.
    flareAt = performance.now()
  }
})
caveButton.addEventListener('focus', () => {
  if (caveButton.matches(':focus-visible')) hoverGoal = 1
})
caveButton.addEventListener('blur', () => (hoverGoal = 0))
caveButton.addEventListener('click', enter)
document.querySelectorAll('.leave').forEach((button) => button.addEventListener('click', leave))
window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') leave()
})
for (const row of rows) {
  const link = row.querySelector('a')!
  link.addEventListener('pointermove', () => highlight(row))
  link.addEventListener('pointerdown', () => highlight(row))
  link.addEventListener('pointercancel', () => {
    if (activeRow === row) highlight(null)
  })
  link.addEventListener('pointerleave', (event) => {
    if (activeRow === row && event.pointerType !== 'touch' && !link.matches(':focus-visible')) highlight(null)
  })
  link.addEventListener('focus', () => highlight(row))
  link.addEventListener('blur', () => {
    if (activeRow === row) highlight(null)
  })
}
window.addEventListener('resize', () => {
  resizeQueued = true
})
const ua = navigator.userAgent
const zimu = document.querySelector<HTMLAnchorElement>('#zimu')
const zimuMeta = document.querySelector<HTMLElement>('#zimu-meta')
if (zimu && zimuMeta && /Firefox\//.test(ua)) {
  zimu.href = 'https://addons.mozilla.org/firefox/addon/zimu/'
  zimuMeta.textContent = 'Firefox extension'
} else if (zimuMeta && /Chrome\/|Chromium\/|Edg\//.test(ua)) {
  zimuMeta.textContent = 'Chrome extension'
}
layout()
const direct = location.hash === '#cave' || history.state?.inside === true
const recordEntry = startAnalytics(direct)
if (direct) {
  typeGreeting = prepareGreeting(true)
  showInside()
} else if (touch && !reduced) {
  flareAt = performance.now() + 4000
}
requestAnimationFrame(frame)
