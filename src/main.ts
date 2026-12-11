import './style.css'
import { createDen } from './den'
import { clamp } from './pixel'
import { createScene } from './scene'

type View = 'outside' | 'entering' | 'inside' | 'leaving'

const ENTER_MS = 1550
const LEAVE_MS = 1150

const root = document.documentElement
const sceneCanvas = document.querySelector<HTMLCanvasElement>('#scene')!
const denCanvas = document.querySelector<HTMLCanvasElement>('#den')!
const caveButton = document.querySelector<HTMLButtonElement>('#cave')!
const inside = document.querySelector<HTMLElement>('#inside')!

const hello = document.querySelector<HTMLElement>('#hello')!
const helloNote = document.querySelector<HTMLElement>('#hello-note')!
const punch = document.querySelector<HTMLElement>('.punch')!
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
const touch = window.matchMedia('(hover: none)').matches

const scene = createScene(sceneCanvas, denCanvas)
const den = createDen(denCanvas, scene.valley)
const landmarks = inside.querySelectorAll<HTMLElement>('.intro, [aria-labelledby="me"], .work li, [aria-labelledby="contact"]')
let view: View = 'outside'
let hover = 0
let hoverGoal = 0
let started = 0
let lastFrame = 0
let drawn = { tick: -1, hover: -1, scroll: -1 }

const measure = () => {
  den.setMarks(Array.from(landmarks, (element) => element.offsetTop + element.offsetHeight / 2))
}

const setView = (next: View) => {
  view = next
  root.dataset.view = next
}

const layout = () => {
  const dpr = window.devicePixelRatio || 1
  const unit = Math.max(1, Math.round(Math.min(innerHeight / 208, innerWidth / 136) * dpr)) / dpr
  scene.build(window.innerWidth, window.innerHeight, unit)
  den.build(window.innerWidth, window.innerHeight, unit, parseFloat(getComputedStyle(root).fontSize))
  inside.style.setProperty('--ledge-height', 34 * unit + 'px')
  inside.style.setProperty('--pad-right', `${den.padRight()}px`)
  if (view !== 'outside') {
    measure()
    den.draw(window.scrollY, reduced ? 0 : performance.now() / 1000, view === 'inside')
  }
  drawn.tick = -1
  const point = scene.cavePoint()
  caveButton.style.width = `${point.size}px`
  caveButton.style.height = `${point.size}px`
  caveButton.style.transform = `translate(${point.x - point.size / 2}px, ${point.y - point.size / 2}px)`
}

const prepareGreeting = (direct: boolean) => {
  const line = direct ? 'You came straight in.' : touch ? 'You knew where to tap.' : 'You knew where to click.'
  helloNote.hidden = direct
  punch.textContent = direct ? "Hi, I'm Alberto." : "Not an accident. Hi, I'm Alberto."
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
  history.replaceState(null, '', '#cave')
  inside.focus({ preventScroll: true })
  measure()
  den.draw(0, reduced ? 0 : performance.now() / 1000)
}

const showOutside = () => {
  window.scrollTo(0, 0)
  setView('outside')
  drawn.tick = -1
  history.replaceState(null, '', location.pathname + location.search)
  caveButton.focus({ preventScroll: true })
}

const enter = () => {
  if (view !== 'outside') return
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
    hover = reduced ? hoverGoal : hoverGoal + (hover - hoverGoal) * Math.exp(-elapsed / 115)
    if (tick !== drawn.tick || Math.abs(hover - drawn.hover) > 0.015) {
      drawn = { tick, hover, scroll: 0 }
      scene.draw(now, hover)
    }
  } else if (tick !== drawn.tick || window.scrollY !== drawn.scroll) {
    drawn = { tick, hover, scroll: window.scrollY }
    den.draw(window.scrollY, now)
  }
  requestAnimationFrame(frame)
}

caveButton.addEventListener('pointerenter', () => (hoverGoal = 1))
caveButton.addEventListener('pointerleave', () => (hoverGoal = 0))
caveButton.addEventListener('focus', () => {
  if (caveButton.matches(':focus-visible')) hoverGoal = 1
})
caveButton.addEventListener('blur', () => (hoverGoal = 0))
caveButton.addEventListener('click', enter)
document.querySelectorAll('.leave').forEach((button) => button.addEventListener('click', leave))
window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') leave()
})
inside.addEventListener('click', (event) => {
  const link = event.target instanceof Element ? event.target.closest('a[href="#"]') : null
  if (link) event.preventDefault()
})
let resizeQueued = false
window.addEventListener('resize', () => {
  if (resizeQueued) return
  resizeQueued = true
  requestAnimationFrame(() => {
    resizeQueued = false
    layout()
  })
})
const ua = navigator.userAgent
const zimu = document.querySelector<HTMLAnchorElement>('#zimu')
const zimuMeta = document.querySelector<HTMLElement>('#zimu-meta')
if (zimu && zimuMeta && /Firefox\//.test(ua)) {
  zimu.href = 'https://addons.mozilla.org/firefox/addon/zimu/'
  zimuMeta.textContent = 'Browser extension · Firefox'
} else if (zimuMeta && /Chrome\/|Chromium\/|Edg\//.test(ua)) {
  zimuMeta.textContent = 'Browser extension · Chrome'
}
layout()
if (location.hash === '#cave') {
  typeGreeting = prepareGreeting(true)
  showInside()
}
requestAnimationFrame(frame)
