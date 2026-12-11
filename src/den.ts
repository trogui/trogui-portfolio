import { campfire } from './fire'
import { clamp, drawText, facet, hash, light, noise, ridge, textWidth } from './pixel'
import { crystals, finds, sprite, steps } from './sprites'

const round = Math.round

export function createDen(canvas: HTMLCanvasElement, valley: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!
  let w = 0, h = 0, unit = 1
  let rope = 0, climber = 0, left = 0, shelf = 0, padRight = 0
  let compact = false
  let marks: number[] = []

  function build(width: number, height: number, pixel: number, rem: number) {
    unit = pixel
    w = canvas.width = Math.ceil(width / unit)
    h = canvas.height = Math.ceil(height / unit)
    canvas.style.width = w * unit + 'px'
    canvas.style.height = h * unit + 'px'
    compact = w < 220 || width < 820
    const content = Math.min(width, 66 * rem)
    const pad = clamp(width * 0.06, 1.5 * rem, 4 * rem)
    const textLeft = (width - content) / 2 + pad
    left = Math.max(2, round(textLeft / unit) - 6)
    rope = compact ? w - 29 : round(Math.min((textLeft + 48 * rem) / unit, w * 0.69))
    shelf = rope + (compact ? 15 : round(Math.min(42, (w - rope) * 0.35)))
    const textRight = (rope - (compact ? 13 : 39)) * unit
    padRight = Math.max(pad, (width + content) / 2 - textRight)
  }

  function camp() {
    return { x: shelf, y: climber + 9, size: compact ? 9 : 14 }
  }

  function setMarks(centers: number[]) {
    climber = round(Math.min(h * 0.42, centers[0] / unit))
    marks = centers.map((center) => round(center / unit) + 8)
    marks[0] = camp().y
  }

  function stone(color: string, ...points: number[]) {
    facet(ctx, color, points)
  }

  // The farther rows scroll slowly. The near rock and its shelves follow the text.
  function walls(off: number) {
    const far = round(off * 0.4)
    const width = w - rope
    const sky = ctx.createLinearGradient(0, 0, w, 0)
    sky.addColorStop(0, '#16243b')
    sky.addColorStop(0.52, '#141f33')
    sky.addColorStop(rope / w, '#192b46')
    sky.addColorStop(shelf / w, '#2b4260')
    sky.addColorStop(1, '#1a2d49')
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, w, h)
    const band = (y: number, x: number, color: string, side = 1) => {
      ctx.fillStyle = color
      ctx.fillRect(round(x), y, side * w, 1)
    }
    for (let y = 0; y < h; y++) {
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
    for (let k = Math.floor(far / 46) - 1; k < (far + h) / 46 + 1; k++) {
      const x = round(rope + width * (0.2 + hash(k) * 0.46))
      const y = k * 46 + round(hash(2 * k) * 17) - far
      const span = round(width * (0.08 + 0.1 * hash(4 * k)))
      stone('#294362', x - span, y, x + span, y - 10, x, y + 22)
      stone('#3a587b', x - span, y, x - 2, y + 2, x, y + 22)
    }
    if (left > 12) {
      for (let k = Math.floor(off / 88) - 1; k < (off + h) / 88 + 1; k++) {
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

  function ledge(x: number, y: number, index: number, tint: string) {
    const tip = Math.max(rope + 3, x - (compact ? 12 : 17 + round(15 * hash(index + 11))))
    const end = w + 4
    const depth = (compact ? 9 : 11) + round(7 * hash(index))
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
    if (!compact) {
      const r = x + 19 + round(hash(index + 4) * 8)
      stone('#283b54', r - 9, y, r - 5, y - 5, r, y - 5, r + 5, y)
      stone('#436081', r - 9, y, r - 5, y - 5, r, y - 5, r - 5, y)
      if (index === 0 || index === 4) sprite(ctx, r + 6, y - 2, crystals, 0.8)
    }
    light(ctx, x, y - 5, compact ? 15 : 27, tint, 0.36)
    ctx.fillStyle = tint
    ctx.fillRect(x - 7, y, 14, 1)
  }

  function explorer(off: number) {
    const length = compact ? 12 : 32
    for (let dx = 1; dx < length; dx++) {
      const spread = Math.floor(dx / 5)
      ctx.fillStyle = '#ffdb91'
      ctx.globalAlpha = 0.48 * (1 - dx / length) ** 2
      ctx.fillRect(rope + dx, climber - 4 - spread, 1, 1 + spread * 2)
    }
    ctx.globalAlpha = 1
    ctx.fillStyle = '#aa7852'
    ctx.fillRect(rope, 0, 1, climber + 2)
    ctx.fillStyle = '#e4ab6e'
    for (let y = 0; y < climber; y++) {
      if ((y + off) % 4 !== 0) ctx.fillRect(rope, y, 1, 1)
    }
    light(ctx, rope, climber - 4, 9, '#ffa451', 0.44)
    sprite(ctx, rope - 4, climber + 7, steps[Math.floor(Math.abs(off) / 5) % 2])
    if (!compact) {
      const label = round(off / 8) + ' M'
      ctx.fillStyle = '#607e9c'
      drawText((x, y) => ctx.fillRect(x, y, 1, 1), label, rope - 13 - textWidth(label, 1, 1), climber - 3, 1, 1)
    }
  }

  function draw(scroll: number, time: number, showFire = true) {
    const off = Math.max(0, round(scroll / unit))
    walls(off)
    marks.forEach((mark, index) => {
      const y = mark - off
      if (y < -40 || y > h + 55) return
      const x = shelf + (compact || !index ? 0 : round(7 * Math.sin(index * 3.8)))
      const item = finds[index - 1]
      ledge(x, y, index, item?.tint ?? '#ff9446')
      if (!index) {
        if (showFire) campfire(ctx, { ...camp(), y }, time, 0)
        return
      }
      const scale = compact ? 0.9 : 1
      sprite(ctx, x, y, item.rows, scale)
      const glint = (time * 0.55 + index * 0.34) % 1
      if (glint < 0.23) {
        const sy = y - round(item.rows.length * scale)
        ctx.fillStyle = '#e2faff'
        ctx.fillRect(x - 7, sy, 1, 1)
        if (glint < 0.12) {
          ctx.fillRect(x - 8, sy, 3, 1)
          ctx.fillRect(x - 7, sy - 1, 1, 3)
        }
      }
    })
    explorer(off)
  }

  return { build, setMarks, draw, camp, padRight: () => padRight }
}
