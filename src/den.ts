import { campfire } from './fire'
import { clamp, facet, hash, light, noise, ridge } from './pixel'
import { climberColors, crystals, flag, projects, sprite, steps, type Project } from './sprites'

const round = Math.round
const projectKeys = Object.keys(projects) as Project[]

export function createDen(canvas: HTMLCanvasElement, valley: HTMLCanvasElement, climberCanvas: HTMLCanvasElement | null) {
  const ctx = canvas.getContext('2d')!
  const overlay = climberCanvas?.getContext('2d')
  canvas.classList.toggle('scrolling', !!overlay)
  let w = 0, h = 0, unit = 1
  let rope = 0, climber = 0, left = 0, shelf = 0, projectShelf = 0
  let compact = false
  const markers = {} as Record<Project, number>
  let bio = 0, links = 0, climberY = 0
  let lastFireFrame = -1
  let lastProject: Project | undefined

  function build(width: number, height: number, pixel: number, rem: number) {
    unit = pixel
    w = canvas.width = Math.ceil(width / unit)
    h = canvas.height = Math.ceil(height / unit)
    canvas.style.width = w * unit + 'px'
    canvas.style.height = h * unit + 'px'
    if (climberCanvas) {
      climberCanvas.width = w
      climberCanvas.height = h
      climberCanvas.style.width = canvas.style.width
      climberCanvas.style.height = canvas.style.height
    }
    compact = w < 220 || width < 820
    const content = Math.min(width, 66 * rem)
    const pad = clamp(width * 0.06, 1.5 * rem, 4 * rem)
    const textLeft = (width - content) / 2 + pad
    left = Math.max(2, round(textLeft / unit) - 6)
    rope = compact ? w - 29 : round(Math.min((textLeft + 48 * rem) / unit, w * 0.69))
    shelf = rope + (compact ? 15 : round(Math.min(42, (w - rope) * 0.35)))
    const textRight = (rope - 6) * unit
    const rightEdge = (width + content) / 2
    return Math.max(pad, rightEdge - textRight)
  }

  function camp() {
    return { x: shelf, y: climber + 9, size: compact ? 9 : 14 }
  }

  function setMarks(intro: number | null, about: number, headings: Record<Project, number>, contact: number, pageHeight: number) {
    if (overlay) {
      canvas.height = Math.max(h, Math.ceil(pageHeight / unit))
      canvas.style.height = canvas.height * unit + 'px'
      lastFireFrame = -1
    }
    if (intro !== null) {
      climber = round(Math.min(h * 0.42, intro / unit))
      climberY = climber
    }
    bio = round(about / unit) + 8
    links = round(contact / unit) + 8
    for (const key of projectKeys) markers[key] = round(headings[key] / unit)
  }

  // Keep the entire project column clear of the entrance without moving the camp or text.
  function positionProjects(cave: { x: number; y: number; size: number }, width: number) {
    const caveRight = cave.x + cave.size / 2
    const symbolSize = Math.max(44, Math.min(20 * unit, width - caveRight - 10))
    const clearance = (cave.size + symbolSize) / 2 + 15
    const overlaps = Math.abs(shelf * unit - cave.x) < clearance &&
      projectKeys.some(key => Math.abs(markers[key] * unit - cave.y) < clearance)
    projectShelf = shelf
    if (overlaps) {
      const desired = Math.ceil((caveRight + symbolSize / 2 + 20) / unit)
      const limit = Math.floor((width - Math.max(9 * unit, symbolSize / 2 + 3)) / unit)
      projectShelf = Math.max(shelf, Math.min(desired, limit))
    }
    // On short landscape screens the minimum tap area can extend past the edge.
    const targetX = Math.min(projectShelf * unit, width - symbolSize / 2)
    return { targetX, symbolSize }
  }

  function stone(color: string, ...points: number[]) {
    facet(ctx, color, points)
  }

  // The farther rows scroll slowly. The near rock and its shelves follow the text.
  function walls(off: number) {
    const height = canvas.height
    const far = round(off * 0.4)
    const width = w - rope
    const sky = ctx.createLinearGradient(0, 0, w, 0)
    sky.addColorStop(0, '#16243b')
    sky.addColorStop(0.52, '#141f33')
    sky.addColorStop(rope / w, '#192b46')
    sky.addColorStop(shelf / w, '#2b4260')
    sky.addColorStop(1, '#1a2d49')
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, w, height)
    const band = (y: number, x: number, color: string, side = 1) => {
      ctx.fillStyle = color
      ctx.fillRect(round(x), y, side * w, 1)
    }
    for (let y = 0; y < height; y++) {
      const row = y + off
      const depth = y + far
      const back = ridge(depth * 0.022, 22)
      const mid = ridge((y + round(off * 0.68)) * 0.016, 58)
      const near = ridge(row * 0.023, 33)
      const lip = w - (width * (compact ? 0.22 : 0.44)) * near
      band(y, rope + (back - 0.22) * width * 0.75, '#334f73')
      band(y, rope + (mid - 0.1) * width * 0.86, '#263e60')
      band(y, w - width * 0.67 * ridge((depth + 17) * 0.02, 33), '#1d314e')
      band(y, lip, '#3a5374')
      band(y, lip + 1 + noise(row * 0.091, 59) * 3, '#263a59')
      band(y, lip + noise(row * 0.041, 34) * width * 0.16, '#17243b')
      band(y, w - width * 0.27 * ridge(row * 0.019, 31), '#101a2d')
      const edge = left * (0.22 + ridge(row * 0.012, 61) * 0.65)
      band(y, left * (0.63 + back * 0.39), '#1e304a', -1)
      band(y, left * (0.44 + mid * 0.41), '#263b55', -1)
      band(y, edge, '#354b67', -1)
      band(y, edge - 1 - noise(row * 0.08, 12) * 4, '#1b2b45', -1)
      band(y, edge - left * noise(row * 0.024, 67) * 0.41, '#101a2d', -1)
    }
    // Shards in the distance catch the blue light between the shelves.
    for (let k = Math.floor(far / 46) - 1; k < (far + height) / 46 + 1; k++) {
      const x = round(rope + width * (0.2 + hash(k) * 0.46))
      const y = k * 46 + round(hash(2 * k) * 17) - far
      const span = round(width * (0.08 + 0.1 * hash(4 * k)))
      stone('#294362', x - span, y, x + span, y - 10, x, y + 22)
      stone('#3a587b', x - span, y, x - 2, y + 2, x, y + 22)
    }
    if (left > 12) {
      for (let k = Math.floor(off / 88) - 1; k < (off + height) / 88 + 1; k++) {
        const y = k * 88 - off + round(hash(k + 31) * 55)
        const x = round(left * (0.32 + 0.3 * hash(k * 3)))
        const drop = 9 + round(14 * hash(k + 7))
        stone('#1d2f49', 0, y - 5, x - 5, y, x, y + 6, x - 3, y + drop, 0, y + drop + 18)
        stone('#304767', 0, y - 5, x - 8, y - 3, x, y + 6, x - 7, y + 2)
        stone('#101a2d', 0, y, x - 6, y + 4, x - 10, y + drop, 0, y + drop + 8)
        if (k % 3 === 1 && x > 12) sprite(ctx, x - 9, y - 2, crystals, 0.65)
      }
    }
    skylight(off)
    if (off > h * 0.34) return
    for (let x = 0; x < w; x++) {
      const depth = (x > rope ? 1 : 0.34) * Math.min(36, h * 0.18)
      const lip = depth * ridge(x * 0.035, 38) ** 2
      ctx.fillStyle = '#243853'
      ctx.fillRect(x, 0, 1, Math.max(0, round(lip + 8 * ridge(x * 0.11, 26)) - off))
      ctx.fillStyle = '#101b30'
      ctx.fillRect(x, 0, 1, Math.max(0, round(lip * 0.6 + 4 * noise(x * 0.065, 9)) - off))
    }
  }

  // The same distant ridge is visible through a break above the fire.
  function skylight(off: number) {
    if (compact || off > climber) return
    const width = Math.min(68, round((w - rope) * 0.65))
    const height = Math.min(56, round(climber * 0.78))
    const center = shelf + round(width * 0.21)
    const bottom = climber - off
    ctx.save()
    ctx.beginPath()
    for (let dx = -width / 2; dx < width / 2; dx++) {
      const t = dx / width
      const x = round(center + dx)
      const top = bottom - round(height * (1 - 1.8 * t * t - 0.32 * ridge(x * 0.077, 23) ** 2))
      const base = bottom - round(height * (1.3 * t * t + 0.14 * noise(x * 0.12, 12)))
      if (base <= top) continue
      ctx.fillStyle = '#122039'
      ctx.fillRect(x, top - 4, 1, base - top + 8)
      ctx.fillStyle = '#3c5777'
      ctx.fillRect(x, base, 1, 1 + round(noise(x * 0.22, 38) * 2))
      ctx.rect(x, top, 1, base - top)
    }
    ctx.clip()
    ctx.imageSmoothingEnabled = false
    ctx.fillStyle = '#283b5a'
    ctx.fillRect(center - width, bottom - height, width * 2, height)
    ctx.globalAlpha = 0.74
    const skyline = round(height * 0.72)
    const span = round(Math.min(w * 0.38, width * 2.1))
    ctx.drawImage(valley, round(w * 0.455 - span / 2), round(h * 0.316), span, round(h * 0.36),
      round(center - width / 2), bottom - skyline, width, skyline)
    ctx.restore()
  }

  function ledge(x: number, y: number, index: number, small = false) {
    const tip = Math.max(rope + 3, x - (small ? 9 : compact ? 12 : 17 + round(15 * hash(index + 11))))
    const end = w + 4
    const depth = small ? 9 : (compact ? 9 : 11) + round(7 * hash(index))
    const cut = x + 5 + round((w - x) * hash(index + 3) * 0.27)
    const rise = round((w - x) * (0.04 + 0.38 * hash(index + 8)))
    const seam = cut + round((end - cut) * 0.46)
    stone('#101a2d', tip, y, cut, y - 1, end, y - rise, end, y + depth + 12, cut, y + depth, tip + 2, y + 5)
    stone('#223654', tip + 2, y + 4, cut, y + 4, cut + 5, y + depth - 3, cut - 4, y + depth - 4)
    stone('#344964', tip, y, cut, y, cut - 7, y + 7, tip + 3, y + 4)
    stone('#2e425e', cut, y, seam, y - 2, end, y - rise, end, y - rise + 3, cut + 6, y + 7)
    stone('#182943', cut + 6, y + 7, seam, y - 2, end, y - rise + 6, end, y + 2, cut + 12, y + depth)
    stone('#223654', seam, y - 2, end, y - rise, end, y - rise + 5, seam + 8, y + 3)
    stone('#111c32', cut - 3, y + 6, cut + 3, y + 4, cut + 9, y + depth)
    stone('#526f8d', tip, y, tip + 6, y - 2, x + 7, y - 2, cut + 4, y, x, y + 2, tip, y + 1)
    stone('#6d89a8', tip, y, x + 7, y - 1, x + 2, y + 1, tip, y + 1)
    if (!compact && !small) {
      const r = x + 19 + round(hash(index + 4) * 8)
      stone('#283b54', r - 9, y, r - 5, y - 5, r, y - 5, r + 5, y)
      stone('#436081', r - 9, y, r - 5, y - 5, r, y - 5, r - 5, y)
      if (index === 0) sprite(ctx, r + 6, y - 2, crystals, 0.8)
    }
  }

  // A single seam in the rock joins both Life Orb shelves.
  function orbCliff(top: number, bottom: number) {
    const x = projectShelf + (compact ? 7 : 12)
    const mid = round((top + bottom) / 2)
    const end = w + 1
    stone('#101a2d', x, top, end, top - 4, end, bottom + 6, x - 4, bottom, x, mid)
    stone('#253150', x - 4, top, x + 7, top, x + 3, mid, x + 6, bottom, x - 6, bottom, x, mid)
    stone('#473f65', x, top + 5, x + 3, top + 6, x + 1, mid, x - 5, bottom, x - 3, mid + 3)
    stone('#1c2a43', x + 4, mid, end, top + 2, end, mid + 3, x + 10, bottom)
  }

  function explorer(ctx: CanvasRenderingContext2D, off: number, target: number, elapsed: number) {
    const distance = target - climberY
    const moving = elapsed > 0 && Math.abs(distance) > 0.4
    climberY = moving ? target - distance * Math.exp(-elapsed / 80) : target
    const y = round(climberY)
    ctx.fillStyle = '#62584e'
    ctx.fillRect(rope, 0, 1, y)
    ctx.fillStyle = '#96816a'
    for (let i = 0; i < y; i++) {
      if ((i + off) % 5 === 0) ctx.fillRect(rope, i, 1, 1)
    }
    light(ctx, rope - 2, y - 2, 7, '#ffb04e', 0.16)
    sprite(ctx, rope, y + 4, steps[Math.floor((y + off) / 3) % 2], 1, climberColors)
    return moving
  }

  function draw(scroll: number, time: number, inside = true, active?: Project, elapsed = 0) {
    const offset = Math.max(0, round(scroll / unit))
    const fire = camp()
    const fireVisible = fire.y - offset > -40
    // On touch screens the browser scrolls the entire cave with the text.
    // Only the rope and climber need a new frame for each scroll position.
    if (overlay && inside) {
      overlay.clearRect(0, 0, w, h)
      explorer(overlay, offset, climber, 0)
      const fireFrame = fireVisible ? Math.floor(time * 12) : 0
      if (lastFireFrame === fireFrame && lastProject === active) return false
      lastFireFrame = fireFrame
      lastProject = active
    }
    const off = overlay ? 0 : offset
    walls(off)
    ctx.fillStyle = '#111d308e'
    ctx.fillRect(0, 0, w, canvas.height)

    fire.y -= off
    if (fire.y > -40) {
      ledge(shelf, fire.y, 0)
      light(ctx, shelf, fire.y - 5, compact ? 15 : 27, '#ff9446', 0.36)
      if (inside) campfire(ctx, fire, time, 0)
    }
    ctx.globalAlpha = 0.55
    ledge(shelf, bio - off, 1)
    sprite(ctx, shelf, bio - off, crystals)
    ledge(shelf, links - off, 6)
    sprite(ctx, shelf, links - off, flag)
    ctx.globalAlpha = 1

    const base = (key: Project) => markers[key] - off + round(projects[key].rows.length / 2)
    orbCliff(base('orb'), base('replays'))
    let target = climber
    let nearest = Infinity
    for (const [index, key] of projectKeys.entries()) {
      const y = markers[key] - off
      if (y < -40 || y > canvas.height + 40) continue
      const bottom = base(key)
      const lit = key === active
      ctx.globalAlpha = lit ? 0.86 : 0.54
      ledge(projectShelf, bottom, index + 2, key === 'replays')
      ctx.globalAlpha = 1
      if (lit) light(ctx, projectShelf, y, compact ? 14 : 22, projects[key].tint, 0.26)
      ctx.globalAlpha = lit ? 1 : 0.65
      sprite(ctx, projectShelf, bottom, projects[key].rows)
      ctx.globalAlpha = 1

      // On phones, let the shelves scroll past the climber without pulling it between headings.
      if (overlay || compact) continue
      const gap = Math.abs(y - climber)
      if (lit || (off > 0 && gap < nearest && gap < h * 0.21)) {
        nearest = lit ? 0 : gap
        target = clamp(y, 5, h - 5)
      }
    }
    // During the entrance animation the scene needs the climber on the cave canvas.
    if (overlay && inside) return false
    return explorer(ctx, off, target, elapsed)
  }

  return { build, setMarks, positionProjects, draw, camp }
}
