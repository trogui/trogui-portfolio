export const NORD = [
  0x2e3440, 0x3b4252, 0x434c5e, 0x4c566a, 0xd8dee9, 0xe5e9f0, 0xeceff4, 0x8fbcbb, 0x88c0d0, 0x81a1c1, 0x5e81ac, 0xbf616a,
  0xd08770, 0xebcb8b, 0xa3be8c, 0xb48ead,
]

export const PACKED = NORD.map((c) => (0xff000000 | ((c & 0xff) << 16) | (c & 0xff00) | (c >>> 16)) >>> 0)
export const hex = (i: number) => `#${NORD[i].toString(16).padStart(6, '0')}`

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
export const bayer = (x: number, y: number) => (BAYER[((y & 3) << 2) | (x & 3)] + 0.5) / 16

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

export class Layer {
  readonly canvas: HTMLCanvasElement
  readonly px: Uint32Array
  private readonly ctx: CanvasRenderingContext2D
  private readonly image: ImageData

  constructor(
    readonly w: number,
    readonly h: number,
    canvas?: HTMLCanvasElement,
  ) {
    this.canvas = canvas ?? document.createElement('canvas')
    this.canvas.width = w
    this.canvas.height = h
    this.ctx = this.canvas.getContext('2d')!
    this.image = this.ctx.createImageData(w, h)
    this.px = new Uint32Array(this.image.data.buffer)
  }

  set(x: number, y: number, color: number) {
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.px[y * this.w + x] = PACKED[color]
  }

  clear() {
    this.px.fill(0)
  }

  commit() {
    this.ctx.putImageData(this.image, 0, 0)
  }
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

export const GLYPH_HEIGHT = 7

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
