import { GLYPH_HEIGHT, Layer, bayer, clamp, drawText, hash, hex, noise, ridge, textWidth } from './pixel'

const BODY = [3, 2, 1, 0]
const RIM = [4, 3, 2, 1]
const BASE = [0.6, 0.7, 0.8, 0.95]
const AMP = [0.4, 0.3, 0.2, 0.11]
const FREQ = [1.15, 1.5, 1.9, 2.6]
const ROLE = ['PRODUCT ENGINEER']

interface Star {
  x: number
  y: number
  seed: number
  bright: boolean
}

const peak = (x: number, seed: number) => Math.pow(clamp((ridge(x, seed) - 0.3) / 0.58, 0, 1), 1.35)

export function createScene(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!
  let W = 0
  let H = 0
  let unit = 4
  let back: Layer
  let front: Layer
  let glow: Layer
  let rock: Int16Array = new Int16Array(0)
  let stars: Star[] = []
  const cave = { x: 0, floor: 0, w: 13, h: 14, half: 6, mid: 0, reach: 40 }

  const archHeight = (dx: number) => Math.round(cave.h * (1 - Math.pow(Math.abs(dx) / (cave.half + 0.7), 2.6)))
  const rimHeight = (dx: number) => Math.round((cave.h + 1) * (1 - Math.pow(Math.abs(dx) / (cave.half + 1.7), 2.6)))

  const build = (width: number, height: number, pixel: number) => {
    unit = pixel
    W = Math.ceil(width / unit)
    H = Math.ceil(height / unit)
    canvas.width = W
    canvas.height = H
    canvas.style.width = `${W * unit}px`
    canvas.style.height = `${H * unit}px`
    const portrait = W < H

    cave.w = Math.max(9, Math.round(H * 0.072)) | 1
    cave.half = (cave.w - 1) / 2
    cave.h = Math.round(cave.w * 1.05)
    cave.x = Math.round(W * (portrait ? 0.6 : 0.68))
    cave.floor = Math.round(H * 0.77)
    cave.mid = Math.round(cave.floor - cave.h * 0.45)
    cave.reach = Math.round(cave.w * 3.2)

    back = new Layer(W, H)
    front = new Layer(W, H)
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) back.set(x, y, y / H + (bayer(x, y) - 0.5) * 0.07 < 0.5 ? 0 : 1)
    }

    const size = clamp(Math.floor(H / 72), 2, Math.max(2, Math.floor((W - 8) / textWidth('TROGUI', 1, 2))))
    const small = Math.max(1, Math.floor(size / 3))
    const titleWidth = textWidth('TROGUI', size, 2)
    const titleHeight = GLYPH_HEIGHT * size
    const roleWidth = Math.max(...ROLE.map((line) => textWidth(line, small, 1)))
    const roleGap = 4 * size
    const beside = !portrait && titleWidth + roleGap + roleWidth <= W - 12
    const blockWidth = beside ? titleWidth + roleGap + roleWidth : titleWidth
    const titleX = Math.round(W * (portrait ? 0.5 : 0.42) - blockWidth / 2)
    const titleY = Math.round(H * 0.17)
    const text = (value: string, x: number, y: number, scale: number, gap: number, color: number) =>
      drawText((px, py) => back.set(px, py, color), value, x, y, scale, gap)
    text('TROGUI', titleX + 1, titleY + 1, size, 2, 10)
    text('TROGUI', titleX, titleY, size, 2, 9)
    const lineStep = (GLYPH_HEIGHT + 2) * small
    let blockBottom = titleY + titleHeight
    if (beside) {
      const top = titleY + titleHeight - (lineStep * ROLE.length - 2 * small)
      ROLE.forEach((line, i) => text(line, titleX + titleWidth + roleGap, top + i * lineStep, small, 1, 10))
    } else {
      const lines = ROLE.flatMap((line) => (textWidth(line, small, 1) <= W - 8 ? [line] : line.split(' ')))
      lines.slice(0, 2).forEach((line, i) => {
        text(line, Math.round(W / 2 - textWidth(line, small, 1) / 2), titleY + titleHeight + 4 * small + i * lineStep, small, 1, 10)
      })
      blockBottom += 4 * small + 2 * lineStep
    }

    const tops: Int16Array[] = []
    for (let i = 0; i < 4; i++) {
      const top = new Int16Array(W)
      for (let x = 0; x < W; x++) {
        const rel = (x - cave.x) / H
        let y = BASE[i] * H - AMP[i] * H * peak(rel * FREQ[i] + 40 + i * 13.3, 11 + i * 5)
        if (i === 2) y -= 0.2 * H * Math.exp(-(((rel - 0.03) / 0.26) ** 2))
        if (i === 3) y = Math.max(y, cave.floor + 5 - Math.max(0, Math.abs(x - cave.x) - cave.w * 2.2) * 0.7)
        top[x] = Math.round(y)
      }
      const target = i === 3 ? front : back
      for (let x = 0; x < W; x++) {
        const t = top[x]
        const lit = top[Math.min(W - 1, x + 1)] < top[Math.max(0, x - 1)]
        const snow = i === 0 ? clamp(Math.round((0.36 * H - t) * 0.5), 0, 8) : 0
        for (let y = Math.max(0, t); y < H; y++) {
          const d = y - t
          let color = BODY[i]
          if (d < snow && (d < snow - 2 || bayer(x, y) < 0.5)) color = lit ? 4 : 9
          else if (i > 0 && d === 0 && lit) color = RIM[i]
          target.set(x, y, color)
        }
      }
      tops.push(top)
    }
    rock = tops[2]

    for (let dy = -Math.round(cave.h * 1.9); dy <= 3; dy++) {
      for (let dx = -cave.w * 2; dx <= cave.w * 2; dx++) {
        const x = cave.x + dx
        const y = cave.floor + dy
        if (x < 0 || x >= W || y <= rock[x]) continue
        const edge = Math.hypot(dx / (cave.w * 1.25), (dy + cave.h * 0.75) / (cave.h * 1.2)) + (noise(x * 0.35, 77) - 0.5) * 0.35
        if (edge < 0.92 || (edge < 1.08 && bayer(x, y) < 0.5)) back.set(x, y, 2)
      }
    }
    for (let dx = -cave.half - 1; dx <= cave.half + 1; dx++) {
      const inner = Math.abs(dx) <= cave.half ? archHeight(dx) : 0
      for (let up = inner; up <= rimHeight(dx); up++) back.set(cave.x + dx, cave.floor - 1 - up, 0)
    }
    for (let dx = -cave.half - 4; dx <= cave.half + 4; dx++) back.set(cave.x + dx, cave.floor, Math.abs(dx) <= cave.half ? 12 : 3)
    back.commit()
    front.commit()

    stars = []
    const count = Math.round((W * H) / 600)
    for (let i = 0; i < count; i++) {
      const x = Math.floor(hash(i * 3 + 1) * W)
      const y = Math.floor(hash(i * 3 + 2) * H * 0.55)
      const onText =
        x > titleX - 3 && x < titleX + blockWidth + 3 && y > titleY - 3 && y < blockBottom + 3
      if (!onText && y < Math.min(tops[0][x], tops[1][x], tops[2][x], tops[3][x])) {
        stars.push({ x, y, seed: i, bright: hash(i * 3 + 3) > 0.8 })
      }
    }

    glow = new Layer(cave.reach * 2 + 1, cave.reach * 2 + 1)
  }

  const paintGlow = (time: number, hover: number) => {
    glow.clear()
    const flicker = noise(time * 7, 3)
    const reach = cave.w * (1.3 + 1.0 * hover + 0.15 * flicker)
    const hot = 0.3 + 0.1 * flicker + 0.12 * hover
    for (let gy = 0; gy < glow.h; gy++) {
      for (let gx = 0; gx < glow.w; gx++) {
        const x = cave.x - cave.reach + gx
        const y = cave.mid - cave.reach + gy
        const dx = x - cave.x
        const up = cave.floor - 1 - y
        if (up >= 0 && Math.abs(dx) <= cave.half && up < archHeight(dx)) {
          const r = Math.hypot(dx, up * 0.8) / cave.h + (bayer(x, y) - 0.5) * 0.16
          glow.set(gx, gy, r < hot ? 13 : r < hot + 0.3 ? 12 : r < hot + 0.52 ? 11 : 0)
          continue
        }
        if (x < 0 || x >= W || y < rock[x]) continue
        if (up >= 0 && Math.abs(dx) <= cave.half + 1 && up <= rimHeight(dx)) continue
        const t = 1 - Math.hypot(dx, (cave.mid - y) * 1.15) / reach
        if (t > 0 && bayer(x, y) < t * t * 0.95) glow.set(gx, gy, t > 0.55 ? 12 : 3)
      }
    }
    glow.commit()
  }

  const draw = (time: number, hover: number) => {
    ctx.drawImage(back.canvas, 0, 0)
    const beat = Math.floor(time * 2.5)
    for (const star of stars) {
      const dim = hash(star.seed * 17 + beat) > 0.82
      ctx.fillStyle = hex(star.bright ? (dim ? 3 : 5) : dim ? 2 : 3)
      ctx.fillRect(star.x, star.y, 1, 1)
    }
    paintGlow(time, hover)
    ctx.drawImage(glow.canvas, cave.x - cave.reach, cave.mid - cave.reach)
    for (let k = 0; k < 6; k++) {
      const life = (time * (0.3 + 0.15 * hover) + k * 0.37) % 1
      if (life > 0.94) continue
      const x = cave.x + Math.round(Math.sin(k * 9 + life * 5) * 2) + ((k % 3) - 1) * 2
      const y = Math.round(cave.floor - cave.h * 0.8 - life * cave.h * 1.9)
      ctx.fillStyle = hex(life < 0.4 ? 13 : life < 0.75 ? 12 : 11)
      ctx.fillRect(x, y, 1, 1)
    }
    const tipY = cave.floor - cave.h - 6 + Math.round(Math.sin(time * 4))
    ctx.fillStyle = hex(6)
    for (let row = 0; row < 3; row++) ctx.fillRect(cave.x - row, tipY - row, row * 2 + 1, 1)
    if (hover > 0.5) {
      const labelWidth = textWidth('ENTER', 1, 1)
      drawText((x, y) => ctx.fillRect(x, y, 1, 1), 'ENTER', cave.x - Math.floor(labelWidth / 2), tipY - 4 - GLYPH_HEIGHT - 2, 1, 1)
    }
    ctx.drawImage(front.canvas, 0, 0)
  }

  const cavePoint = () => ({
    x: (cave.x + 0.5) * unit,
    y: (cave.mid + 0.5) * unit,
    size: Math.max(72, cave.w * unit * 2.4),
    artX: cave.x,
    artY: cave.mid,
  })

  return { build, draw, cavePoint, size: () => ({ W, H, unit }) }
}
