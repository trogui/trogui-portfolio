import { hash, light, noise } from './pixel'
import { sprite } from './sprites'

type Context = CanvasRenderingContext2D
const round = Math.round

const logs = [
  '..oa.......ao..',
  '...raayyyyar...',
  '.rooorrarrroor.',
  'rdrrddooorddrdr',
  '.dd..rrrrr..dd.',
]
const coals = { d: '#372238', r: '#91402b', o: '#eb6728', a: '#ffac48', y: '#ffe789' }

export type Camp = { x: number; y: number; size: number }

export function campfire(ctx: Context, camp: Camp, time: number, heat: number, flare = 0) {
  const { x, y, size } = camp
  const s = size / 10
  const flicker = noise(time * 7, 8)
  const reach = 1 + 0.32 * heat + 0.22 * flare
  light(ctx, x, y - size * 0.6, size * (2.1 + heat), '#fc6a2c', 0.28 + 0.13 * flicker + 0.14 * heat)
  light(ctx, x, y - size * 0.4, size * 1.1, '#ff962c', 0.55)

  // Each tongue bends as it rises. The core follows the same outline.
  for (let row = 0; row < size * 1.85 * reach; row++) {
    const v = row / (size * reach)
    const wind = noise(time * 5 - 2.8 * v, 4) - 0.5
    const left = 0.46 + noise(time * 6 - v, 5) * 0.52
    const right = 0.54 + noise(time * 6 - v, 6) * 0.52
    for (let col = -round(size); col <= size; col++) {
      const u = col / size - wind * (0.17 + 0.44 * v)
      const flame = Math.max(
        1.04 + flicker * 0.55 - Math.abs(u) * 2.6,
        left - Math.abs(u + 0.4) * 3.2,
        right - Math.abs(u - 0.38) * 3.5,
      )
      const t = flame - v + (noise(time * 9 + u * 4 - v * 3, 10) - 0.5) * 0.35
      if (t <= 0) continue
      ctx.fillStyle = t < 0.15 ? '#e65426' : t < 0.35 ? '#ff8b29' : t < 0.68 ? '#ffd05a' : '#fff3bb'
      ctx.fillRect(x + col, y - row - round(s * 2), 1, 1)
    }
  }

  sprite(ctx, x, y + round(s), logs, s, coals)

  for (let i = 0; i < 13; i++) {
    const age = (time * (0.4 + hash(i) * 0.24) + hash(i + 2)) % 1
    const drift = (hash(i + 7) - 0.5) * 0.84 + Math.sin(age * 5 + i) * 0.24 - age * 0.46
    ctx.fillStyle = age < 0.35 ? '#ffdf83' : '#ff8840'
    ctx.globalAlpha = (1 - age ** 2) * (i < 6 ? 1 : heat)
    ctx.fillRect(x + round(size * drift), y - round(size * reach * (0.85 + age * 2.8)), 1, 1)
  }
  ctx.globalAlpha = 1
}
