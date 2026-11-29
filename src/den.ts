import { Layer, bayer, clamp, drawText, hash, noise, ridge, textWidth } from './pixel'

const WALL_SPEED = 1.25
const FAR_SPEED = 0.45
const CLIMBER = ['.RRR.', 'YRRR.', '.SSS.', 'BBBBB', '.BBB.', '.BBB.', '.L.L.', '.L.L.']
const CLIMBER_STEP = ['.RRR.', 'YRRR.', '.SSS.', 'BBBBB', '.BBB.', '.BBB.', '.L.L.', '.L...']
const TINT: Record<string, number> = { R: 11, Y: 13, S: 4, B: 8, L: 10 }

export function createDen(canvas: HTMLCanvasElement) {
  let layer: Layer
  let W = 0
  let H = 0
  let unit = 4
  let portrait = false
  let ropeX = 0
  let wallX = 0
  let wallAmp = 8
  let leftX = 3
  let leftAmp = 8
  let climberY = 0
  let padRight = 0
  let marks: number[] = []

  const build = (width: number, height: number, pixel: number, rem: number) => {
    unit = pixel
    W = Math.ceil(width / unit)
    H = Math.ceil(height / unit)
    layer = new Layer(W, H, canvas)
    canvas.style.width = `${W * unit}px`
    canvas.style.height = `${H * unit}px`
    portrait = W < H
    climberY = Math.round(H * 0.42)
    const content = Math.min(width, 66 * rem)
    const pad = clamp(width * 0.06, 1.5 * rem, 4 * rem)
    const textLeft = (width - content) / 2 + pad
    if (portrait) {
      ropeX = W - 14
      wallX = W - 5
      wallAmp = 3
      leftX = 2
      leftAmp = 1
      padRight = (W - ropeX + 5) * unit
    } else {
      ropeX = Math.round(Math.min(textLeft + 47 * rem, width - 46 * unit) / unit)
      wallX = ropeX + 34
      wallAmp = 8
      leftX = Math.max(3, Math.floor(textLeft / unit) - 10)
      leftAmp = Math.min(8, leftX - 1)
      padRight = Math.max(pad, (width + content) / 2 - (ropeX - 32) * unit)
    }
  }

  const setMarks = (scrolls: number[]) => {
    marks = []
    let previous = -Infinity
    for (const scroll of scrolls) {
      const y = Math.max(climberY + 8 + Math.round((WALL_SPEED * scroll) / unit), previous + 18)
      marks.push(y)
      previous = y
    }
  }

  const rightEdge = (wy: number) => {
    let x = wallX + Math.round(wallAmp * ridge((wy / H) * 3.1 + 5, 71))
    for (const mark of marks) {
      const d = wy - mark
      if (d >= 0 && d < 8) x = Math.min(x, ropeX + 3 + d + Math.round(d * d * 0.4))
    }
    return x
  }
  const leftEdge = (wy: number) => Math.max(1, leftX - Math.round(leftAmp * ridge((wy / H) * 2.6 + 11, 61)))
  const roof = (x: number) => Math.round(H * 0.03 + H * 0.12 * Math.pow(ridge((x / H) * 3.2 + 7, 41), 2.4))

  const draw = (scrollY: number, time: number) => {
    layer.clear()
    const off = Math.round((WALL_SPEED * scrollY) / unit)
    const far = Math.round((FAR_SPEED * scrollY) / unit)
    const flicker = noise(time * 7, 3)
    const fireY = marks.length ? marks[0] - off : -99
    const fireX = ropeX + (portrait ? 7 : 14)
    const lights = [
      { x: ropeX - 2, y: climberY + 1, r: portrait ? 9 : 14 },
      { x: fireX, y: fireY - 3, r: (portrait ? 8 : 15) + 2 * flicker },
    ]
    const rock = (x: number, y: number, base: number) => {
      for (const light of lights) {
        const t = 1 - Math.hypot(x - light.x, y - light.y) / light.r
        if (t > 0 && bayer(x, y) < t * t * 1.1) {
          layer.set(x, y, t > 0.55 ? 12 : 3)
          return
        }
      }
      layer.set(x, y, base)
    }

    for (let y = 0; y < H; y++) {
      const row = y + far
      for (let k = 0; k < 2; k++) {
        if (hash(row * 31 + k * 7) > 0.985) layer.set(Math.floor(hash(row * 17 + k * 3) * W), y, 1)
      }
      const wy = y + off
      const left = leftEdge(wy)
      for (let x = 0; x < left; x++) rock(x, y, x === left - 1 ? 2 : hash(x * 13 + wy * 57) > 0.985 ? 2 : 1)
      const right = rightEdge(wy)
      const ledge = marks.includes(wy)
      for (let x = right; x < W; x++) {
        rock(x, y, x === right || (ledge && x < wallX) ? 2 : hash(x * 13 + wy * 57) > 0.985 ? 2 : 1)
      }
    }
    if (off < H * 0.2) {
      for (let x = 0; x < W; x++) {
        const depth = roof(x) - off
        for (let y = 0; y < depth; y++) rock(x, y, y >= depth - 2 && bayer(x, y) < 0.5 ? 2 : 1)
      }
    }

    const x0 = ropeX + 5
    marks.forEach((mark, index) => {
      const y = mark - off - 1
      if (y < -12 || y > H + 2) return
      if (index === 0) {
        const span = portrait ? 2 : 4
        for (let dx = -span - 1; dx <= span + 1; dx++) layer.set(fireX + dx, y, 3)
        for (let dx = -span; dx <= span; dx++) {
          const height = Math.max(0, ((portrait ? 6 : 10) - Math.abs(dx) * 1.9) * (0.6 + 0.75 * noise(time * 9 + dx * 0.9, 5)))
          for (let k = 0; k < height; k++) {
            const r = k / height + (bayer(fireX + dx, k) - 0.5) * 0.25
            layer.set(fireX + dx, y - 1 - k, r < 0.38 ? 13 : r < 0.72 ? 12 : 11)
          }
        }
        for (let k = 0; k < 3; k++) {
          const life = (time * 0.5 + k * 0.31) % 1
          if (life < 0.9) layer.set(fireX + Math.round(Math.sin(k * 7 + life * 6) * 2), Math.round(y - 10 - life * 16), life < 0.5 ? 13 : 12)
        }
      } else if (index === 1) {
        for (let k = 0; k < 7; k++) layer.set(x0 + 3, y - k, 3)
        for (let dx = 0; dx < 7; dx++) for (let k = 4; k < 8; k++) layer.set(x0 + dx, y - k, k === 6 && dx > 0 && dx < 6 ? 0 : 4)
      } else if (index === 2) {
        for (let pile = 0; pile < (portrait ? 2 : 3); pile++) {
          const px = x0 + pile * 5
          for (let dx = 0; dx < 4; dx++) layer.set(px + dx, y, 3)
          layer.set(px + 1, y - 1, 4)
          layer.set(px + 2, y - 1, 4)
          layer.set(px + 1 + (pile % 2), y - 2, 9)
        }
      } else if (index === 3) {
        ;[14, 8, 15].slice(0, portrait ? 2 : 3).forEach((color, i) => {
          const px = x0 + i * 5
          const tall = 4 + ((i * 2) % 3)
          for (let k = 0; k < tall; k++) {
            layer.set(px + 1, y - k, color)
            if (k > 0 && k < tall - 1) {
              layer.set(px, y - k, color)
              layer.set(px + 2, y - k, 6)
            }
          }
          if (Math.floor(time * 2 + i) % 3 === 0) layer.set(px + 3, y - tall - 1, 6)
        })
      } else {
        for (let k = 0; k < 9; k++) layer.set(x0 + 1, y - k, 4)
        const wave = Math.floor(time * 3) % 2
        for (let dx = 0; dx < 5; dx++) for (let k = 0; k < 3; k++) layer.set(x0 + 2 + dx, y - 8 + k + (dx > 2 ? wave : 0), 11)
      }
    })

    for (let y = 0; y < climberY + 2; y++) layer.set(ropeX, y, 3)
    const sprite = Math.floor(off / 3) % 2 ? CLIMBER_STEP : CLIMBER
    sprite.forEach((line, dy) => {
      for (let dx = 0; dx < line.length; dx++) {
        const tint = TINT[line[dx]]
        if (tint !== undefined) layer.set(ropeX - 2 + dx, climberY + dy, tint)
      }
    })
    if (!portrait) {
      const label = `${Math.round(off / 8)} M`
      drawText((x, y) => layer.set(x, y, 3), label, ropeX - 7 - textWidth(label, 1, 1), climberY + 1, 1, 1)
    }
    layer.commit()
  }

  const stops = () => marks.map((mark) => ((mark - climberY - 8) * unit) / WALL_SPEED)

  return { build, setMarks, draw, stops, padRight: () => padRight, anchor: () => climberY * unit }
}
