import './style.css'
import { createDen } from './den'
import { Layer, PACKED, bayer, clamp, remap } from './pixel'
import { createScene } from './scene'

type View = 'outside' | 'entering' | 'inside' | 'leaving'

const ENTER_MS = 1400
const LEAVE_MS = 1150
const ZOOM = 15

const root = document.documentElement
const sceneCanvas = document.querySelector<HTMLCanvasElement>('#scene')!
const wipeCanvas = document.querySelector<HTMLCanvasElement>('#wipe')!
const denCanvas = document.querySelector<HTMLCanvasElement>('#den')!
const caveButton = document.querySelector<HTMLButtonElement>('#cave')!
const inside = document.querySelector<HTMLElement>('#inside')!

const hello = document.querySelector<HTMLElement>('#hello')!
const helloNote = document.querySelector<HTMLElement>('#hello-note')!
const punch = document.querySelector<HTMLElement>('.punch')!
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
const touch = window.matchMedia('(hover: none)').matches

const scene = createScene(sceneCanvas)
let wipe: Layer
const den = createDen(denCanvas)
const blocks = Array.from(inside.querySelectorAll<HTMLElement>(':scope > header, :scope > section'))
let view: View = 'outside'
let hover = 0
let hoverGoal = 0
let started = 0
let swapped = false
let denDrawn = { tick: -1, scroll: -1 }
let lit = -1
let wipeDirty = false
let drawn = { tick: -1, hover: 9 }

const measure = () => {
  const limit = Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
  den.setMarks(blocks.map((block) => clamp(block.offsetTop + block.offsetHeight / 2 - den.anchor(), 0, limit)))
}

const paintDen = (time: number) => {
  denDrawn.scroll = window.scrollY
  den.draw(window.scrollY, time)
  let nearest = 0
  let best = Infinity
  den.stops().forEach((stop, i) => {
    const gap = Math.abs(window.scrollY - stop)
    if (gap < best) {
      best = gap
      nearest = i
    }
  })
  if (nearest !== lit) {
    lit = nearest
    blocks.forEach((block, i) => block.toggleAttribute('data-lit', i === nearest))
  }
}

const setView = (next: View) => {
  view = next
  root.dataset.view = next
}

const layout = () => {
  const dpr = window.devicePixelRatio || 1
  const unit = Math.max(2, Math.round((window.innerHeight / 200) * dpr)) / dpr
  scene.build(window.innerWidth, window.innerHeight, unit)
  const { W, H } = scene.size()
  wipe = new Layer(W, H, wipeCanvas)
  wipeCanvas.style.width = `${W * unit}px`
  wipeCanvas.style.height = `${H * unit}px`
  den.build(window.innerWidth, window.innerHeight, unit, parseFloat(getComputedStyle(root).fontSize))
  inside.style.setProperty('--pad-right', `${den.padRight()}px`)
  if (root.dataset.view === 'inside') measure()
  drawn = { tick: -1, hover: 9 }
  const point = scene.cavePoint()
  caveButton.style.width = `${point.size}px`
  caveButton.style.height = `${point.size}px`
  caveButton.style.transform = `translate(${point.x - point.size / 2}px, ${point.y - point.size / 2}px)`
}


const paintWipe = (warm: number, dark: number, hole: number, cover: number) => {
  const { W, H } = scene.size()
  const point = scene.cavePoint()
  const cx = point.artX
  const cy = point.artY
  const reach = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy))
  const px = wipe.px
  let i = 0
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const b = bayer(x, y)
      const v = Math.hypot(x - cx, y - cy) / reach + (b - 0.5) * 0.2
      px[i++] = b < cover ? PACKED[0] : hole > 0 && v < hole ? 0 : v < dark ? PACKED[0] : v < warm ? PACKED[12] : 0
    }
  }
  wipe.commit()
  wipeDirty = true
}

const clearWipe = () => {
  if (!wipeDirty) return
  wipe.clear()
  wipe.commit()
  wipeDirty = false
}

const zoom = (k: number) => {
  sceneCanvas.style.transform = k === 1 ? '' : `scale(${k.toFixed(3)})`
}

const greet = (direct: boolean) => {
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
  step()
}

const showInside = (direct = false) => {
  greet(direct)
  setView('inside')
  zoom(1)
  window.scrollTo(0, 0)
  history.replaceState(null, '', '#cave')
  inside.focus({ preventScroll: true })
  measure()
  paintDen(performance.now() / 1000)
}

const showOutside = () => {
  setView('outside')
  history.replaceState(null, '', location.pathname + location.search)
  caveButton.focus({ preventScroll: true })
}

const enter = () => {
  if (view !== 'outside') return
  hoverGoal = 0
  if (reduced) {
    showInside()
    return
  }
  const point = scene.cavePoint()
  sceneCanvas.style.transformOrigin = `${point.x}px ${point.y}px`
  started = performance.now()
  swapped = false
  setView('entering')
}

const leave = () => {
  if (view !== 'inside') return
  if (reduced) {
    showOutside()
    return
  }
  started = performance.now()
  swapped = false
  view = 'leaving'
}

const frame = (ms: number) => {
  const now = ms / 1000
  hover += (hoverGoal - hover) * 0.2
  const tick = Math.floor(now * 11)

  if (view === 'entering') {
    const p = clamp((ms - started) / ENTER_MS, 0, 1)
    if (p < 0.8) {
      zoom(1 + ZOOM * Math.pow(p / 0.8, 3))
      const front = remap(p, 0.4, 0.8) * 1.34 - 0.12
      paintWipe(front + 0.1, front, 0, 0)
    } else {
      if (!swapped) {
        swapped = true
        showInside()
        view = 'entering'
      }
      paintWipe(2, 2, remap(p, 0.8, 1) * 1.25, 0)
    }
    if (p >= 1) {
      view = 'inside'
      clearWipe()
    }
  } else if (view === 'leaving') {
    const p = clamp((ms - started) / LEAVE_MS, 0, 1)
    if (p < 0.35) {
      paintWipe(0, 0, 0, remap(p, 0, 0.32) * 1.1)
    } else {
      if (!swapped) {
        swapped = true
        const point = scene.cavePoint()
        sceneCanvas.style.transformOrigin = `${point.x}px ${point.y}px`
        root.dataset.view = 'leaving'
      }
      const back = remap(p, 0.35, 1)
      zoom(1 + ZOOM * Math.pow(1 - back, 3))
      paintWipe(2, 2, remap(p, 0.38, 0.75) * 1.25, 0)
    }
    if (p >= 1) {
      zoom(1)
      clearWipe()
      showOutside()
    }
  }

  const sceneOn = root.dataset.view !== 'inside'
  if (sceneOn) {
    if (tick !== drawn.tick || Math.abs(hover - drawn.hover) > 0.02) {
      drawn = { tick, hover }
      scene.draw(now, hover)
    }
  } else if (tick !== denDrawn.tick || window.scrollY !== denDrawn.scroll) {
    denDrawn.tick = tick
    paintDen(now)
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
if (location.hash === '#cave') showInside(true)
requestAnimationFrame(frame)
