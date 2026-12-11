export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
export const remap = (v: number, a: number, b: number) => clamp((v - a) / (b - a), 0, 1)

export const hash = (n: number) => {
  let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b)
  x ^= x >>> 13
  x = Math.imul(x, 0xc2b2ae35)
  x ^= x >>> 16
  return (x >>> 0) / 4294967296
}

export const noise = (x: number, seed: number) => {
  const i = Math.floor(x)
  const f = x - i
  const u = f * f * (3 - 2 * f)
  return hash(i + seed * 7919) * (1 - u) + hash(i + 1 + seed * 7919) * u
}

export const ridge = (x: number, seed: number) => {
  let sum = 0
  let amp = 0.55
  let freq = 1
  for (let o = 0; o < 5; o++) {
    sum += amp * (1 - Math.abs(2 * noise(x * freq + o * 31.7, seed + o) - 1))
    amp *= 0.5
    freq *= 2.13
  }
  return sum
}

const GLYPHS: Record<string, string[]> = {
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  G: ['.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.###.'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  I: ['###', '.#.', '.#.', '.#.', '.#.', '.#.', '###'],
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  N: ['#...#', '##..#', '#.#.#', '#.#.#', '#..##', '#...#', '#...#'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  V: ['#...#', '#...#', '#...#', '#...#', '#...#', '.#.#.', '..#..'],
  C: ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  '0': ['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.'],
  '1': ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  '2': ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'],
  '3': ['####.', '....#', '....#', '.###.', '....#', '....#', '####.'],
  '4': ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
  '5': ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  '6': ['.###.', '#....', '#....', '####.', '#...#', '#...#', '.###.'],
  '7': ['#####', '....#', '...#.', '..#..', '..#..', '..#..', '..#..'],
  '8': ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
  '9': ['.###.', '#...#', '#...#', '.####', '....#', '....#', '.###.'],
}

// Fill one span per row to keep diagonal edges on the pixel grid, even during the approach.
export function facet(ctx: CanvasRenderingContext2D, color: string, points: number[]) {
  let top = ctx.canvas.height, bottom = 0
  for (let i = 1; i < points.length; i += 2) {
    top = Math.min(top, points[i])
    bottom = Math.max(bottom, points[i])
  }
  ctx.fillStyle = color
  for (let y = Math.max(0, Math.round(top)); y < Math.min(ctx.canvas.height, Math.round(bottom)); y++) {
    let left = Infinity, right = -Infinity
    for (let i = 0, j = points.length - 2; i < points.length; j = i, i += 2) {
      const a = points[i + 1], b = points[j + 1]
      if ((a > y + 0.5) === (b > y + 0.5)) continue
      const x = points[i] + (points[j] - points[i]) * (y + 0.5 - a) / (b - a)
      left = Math.min(left, x)
      right = Math.max(right, x)
    }
    if (right > left) ctx.fillRect(Math.round(left), y, Math.round(right) - Math.round(left), 1)
  }
}

export function light(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string, strength: number) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius)
  gradient.addColorStop(0, color)
  gradient.addColorStop(1, color + '00')
  ctx.save()
  ctx.globalAlpha *= strength
  ctx.fillStyle = gradient
  ctx.fillRect(x - radius, y - radius, 2 * radius, 2 * radius)
  ctx.restore()
}

export function textWidth(text: string, size: number, gap: number) {
  let width = 0
  for (const ch of text) width += (GLYPHS[ch]?.[0].length ?? 3) * size + gap * size
  return width - gap * size
}

export function drawText(plot: (x: number, y: number) => void, text: string, x: number, y: number, size: number, gap: number) {
  for (const ch of text) {
    const glyph = GLYPHS[ch]
    if (!glyph) {
      x += (3 + gap) * size
      continue
    }
    for (let gy = 0; gy < glyph.length; gy++) {
      for (let gx = 0; gx < glyph[gy].length; gx++) {
        if (glyph[gy][gx] !== '#') continue
        for (let sy = 0; sy < size; sy++) for (let sx = 0; sx < size; sx++) plot(x + gx * size + sx, y + gy * size + sy)
      }
    }
    x += (glyph[0].length + gap) * size
  }
}
