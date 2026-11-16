import { Layer, bayer, noise, ridge } from './pixel'

export function paintFrame(canvas: HTMLCanvasElement, width: number, height: number, unit: number) {
  const W = Math.ceil(width / unit)
  const H = Math.ceil(height / unit)
  const layer = new Layer(W, H, canvas)
  canvas.style.width = `${W * unit}px`
  canvas.style.height = `${H * unit}px`
  const side = Math.max(3, Math.round(W * 0.03))
  for (let x = 0; x < W; x++) {
    const roof = Math.round(H * 0.03 + H * 0.12 * Math.pow(ridge((x / H) * 3.2 + 7, 41), 2.4))
    const floor = Math.round(H * 0.015 + H * 0.035 * ridge((x / H) * 2.4 + 3, 53))
    for (let y = 0; y < roof; y++) layer.set(x, y, y >= roof - 2 && bayer(x, y) < 0.5 ? 2 : 1)
    for (let y = H - floor; y < H; y++) layer.set(x, y, y === H - floor ? 2 : 1)
  }
  for (let y = 0; y < H; y++) {
    const left = Math.round(side * (0.4 + 1.2 * ridge((y / H) * 2.6 + 11, 61)))
    const right = Math.round(side * (0.4 + 1.2 * ridge((y / H) * 2.6 + 23, 67)))
    for (let x = 0; x < left; x++) layer.set(x, y, x === left - 1 ? 2 : 1)
    for (let x = W - right; x < W; x++) layer.set(x, y, x === W - right ? 2 : 1)
  }
  layer.commit()
}

export function createFire(canvas: HTMLCanvasElement, unit: number) {
  const W = 64
  const H = 48
  const layer = new Layer(W, H, canvas)
  canvas.style.width = `${W * unit}px`
  canvas.style.height = `${H * unit}px`
  const cx = 32
  const ground = 40

  return (time: number) => {
    layer.clear()
    const reach = 21 + 4 * noise(time * 8, 9)
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const t = 1 - Math.hypot(x - cx, (y - ground + 5) * 1.25) / reach
        if (t > 0 && bayer(x, y) < t * t * 0.85) layer.set(x, y, t > 0.7 ? 12 : t > 0.46 ? 11 : 1)
      }
    }
    for (let x = 3; x < W - 3; x++) layer.set(x, ground + 1, Math.abs(x - cx) < 13 ? 12 : Math.abs(x - cx) < 20 ? 3 : 2)
    for (const dx of [-11, -8, 8, 11]) {
      layer.set(cx + dx, ground, 3)
      layer.set(cx + dx + 1, ground, 3)
      layer.set(cx + dx, ground - 1, 4)
    }
    for (let dx = -7; dx <= 7; dx++) {
      layer.set(cx + dx, ground, 3)
      if (Math.abs(dx) < 6) layer.set(cx + dx, ground - 1 - Math.round(Math.abs(dx) / 4), 2)
    }
    for (let dx = -5; dx <= 5; dx++) {
      const height = Math.max(0, (12 - Math.abs(dx) * 1.8) * (0.6 + 0.75 * noise(time * 9 + dx * 0.9, 5)))
      for (let k = 0; k < height; k++) {
        const r = k / height + (bayer(cx + dx, k) - 0.5) * 0.25
        layer.set(cx + dx, ground - 2 - k, r < 0.38 ? 13 : r < 0.72 ? 12 : 11)
      }
    }
    for (let k = 0; k < 4; k++) {
      const life = (time * 0.5 + k * 0.29) % 1
      if (life > 0.9) continue
      layer.set(cx + Math.round(Math.sin(k * 7 + life * 6) * 3), Math.round(ground - 13 - life * 24), life < 0.5 ? 13 : 12)
    }
    layer.commit()
  }
}
