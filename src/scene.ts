import { campfire, type Camp } from './fire'
import { drawText, facet, hash, light, noise, remap, ridge, textWidth } from './pixel'

const round = Math.round

// All distances, including the entrance hit area, use the same square pixel grid.
export function createScene(canvas: HTMLCanvasElement, interior: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!
  const scenery = document.createElement('canvas')
  const bg = scenery.getContext('2d')!
  const aurora = document.createElement('canvas')
  const ribbon = aurora.getContext('2d')!
  const title = document.createElement('canvas')
  const letters = title.getContext('2d')!
  let w = 0,
    h = 0,
    lake = 0,
    door = 0,
    floor = 0,
    radius = 0
  let unit = 1
  const water: { left: number; right: number; shift: number }[] = []

  function pine(x: number, ground: number, height: number, color: string) {
    bg.fillStyle = color
    bg.fillRect(x, ground - height, Math.max(1, round(height / 30)), height)
    for (let y = 2; y < height * 0.91; y++) {
      const tier = ((y * 7) / height) % 1
      const length = (1 + y * 0.21) * (0.44 + 0.56 * tier)
      for (const sign of [-1, 1]) {
        const branch = round(length * (0.75 + hash(y + x * sign) * 0.5))
        bg.fillRect(x, ground - height + y, sign * branch, 1)
      }
    }
  }

  function landscape() {
    const sky = bg.createLinearGradient(0, 0, 0, h * 0.65)
    sky.addColorStop(0, '#192338')
    sky.addColorStop(0.55, '#2c4062')
    sky.addColorStop(1, '#6486a7')
    bg.fillStyle = sky
    bg.fillRect(0, 0, w, h)

    aurora.width = w
    aurora.height = Math.ceil(h * 0.41)
    ribbon.fillStyle = '#fff'
    // Two distant ribbons fade into the valley, leaving open sky around the name.
    for (let x = 0; x < w; x++) {
      const t = Math.abs(x / w - 0.5) * 2
      const y = round(h * (0.38 - (w < h ? 0.13 : 0.24) * t * t + 0.018 * Math.sin((x / w) * 18)))
      const depth = round(h * 0.085 * t * (0.65 + noise(x * 0.1, 6)))
      for (let i = 0; i < depth; i++) {
        ribbon.globalAlpha = t * (i < 2 ? 0.39 : 0.21 * (1 - i / depth))
        ribbon.fillRect(x, y - i, 1, 1)
      }
    }
    ribbon.globalAlpha = 1

    const moon = round(Math.min(h * 0.032, w * 0.034))
    const mx = round(w * 0.865),
      my = round(h * (w < h ? 0.066 : 0.096))
    bg.fillStyle = '#b2c2d0'
    for (let dy = -moon; dy <= moon; dy++) {
      for (let dx = -moon; dx <= moon; dx++) {
        if (Math.hypot(dx, dy) <= moon && Math.hypot(dx + moon * 0.56, dy + moon * 0.34) > moon) {
          bg.fillRect(mx + dx, my + dy, 1, 1)
        }
      }
    }

    const size = Math.max(1, Math.min(round(h / 74), Math.floor((w * 0.79) / textWidth('TROGUI', 1, 2))))
    const titleY = round(h * (w < h ? 0.15 : 0.115))
    const roleY = titleY + 9 * size + 1
    title.width = w
    title.height = roleY + 7
    function lettering(text: string, scale: number, gap: number, y: number, color: string) {
      const x = round((w - textWidth(text, scale, gap)) / 2)
      letters.fillStyle = color
      drawText((u, v) => letters.fillRect(u, v, 1, 1), text, x, y, scale, gap)
    }
    lettering('TROGUI', size, 2, titleY + 1, '#46668b')
    lettering('TROGUI', size, 2, titleY, '#93b7d9')
    lettering('PRODUCT ENGINEER', 1, w > 200 ? 2 : 1, roleY, '#84a4c5')

    for (let i = 0; i < (w * h) / 660; i++) {
      const x = Math.floor(hash(3 * i) * w),
        y = Math.floor(hash(3 * i + 1) * h * 0.37)
      if (Math.abs(x - w / 2) < Math.max(size * 20, 54) && y > titleY - 5 && y < roleY + 12) continue
      if (Math.hypot(x - mx, y - my) <= moon + 3 || y >= h * 0.32) continue
      bg.fillStyle = hash(i + 11) > 0.8 ? '#c3d3de' : '#89a4c6'
      bg.globalAlpha = 0.3 + 0.5 * hash(i + 15)
      bg.fillRect(x, y, 1, 1)
    }
    bg.globalAlpha = 1

    // Jagged snow lines follow the lit side of each ridge.
    const peaks = [
      [0, 0.42],
      [0.19, 0.39],
      [0.264, 0.434],
      [0.34, 0.409],
      [0.455, 0.343],
      [0.59, 0.425],
      [0.677, 0.437],
      [0.785, 0.367],
      [0.98, 0.42],
    ]
    const ranges = [
      ['#506e92', '#405a82'],
      ['#3b5277', '#33486d'],
      ['#2b3f60', '#273956'],
      ['#20314c', '#20314c'],
    ]
    for (const [layer, colors] of ranges.entries()) {
      for (let x = 0; x < w; x++) {
        const u = x / w
        const base = 0.56 + layer * 0.087 - Math.abs(u - 0.5) * layer * 0.083
        const rel = (x / h) * 5 + layer * 8
        const rough = ridge(rel, 7 + layer)
        const peak = Math.min(...peaks.map(([position, altitude]) => Math.abs(u - position) * 1.24 + altitude))
        const top = round(h * (layer === 0 ? peak + (0.55 - rough) * 0.075 : base + (0.46 - rough) * 0.25))
        if (layer === 0) ribbon.clearRect(x, top, 1, h)
        bg.fillStyle = colors[1]
        bg.fillRect(x, top, 1, lake - top)
        if (layer >= 2) continue

        const line = h * (0.454 + 0.04 * noise(x * 0.09, 42))
        const snow = layer ? 0 : Math.max(0, round((line - top) * (0.28 + noise(x * 0.23, 18) * 0.53)))
        for (let y = top; y < lake; y++) {
          const depth = y - top
          const edge = x + y * 0.55 + 9 * noise(y * 0.068, 14) + 3 * noise(y * 0.23, 21)
          const light = 0.55 * ridge(edge * 0.08, 3 + layer) + 0.45 * noise(x * 0.042 - y * 0.064, 21)
          if (depth < snow) bg.fillStyle = light > 0.52 ? '#a9c2da' : '#809fc1'
          else if (depth < snow * 1.55 && light > 0.47) bg.fillStyle = '#6b8bb1'
          else if (light > 0.47 + depth / h) bg.fillStyle = colors[0]
          else continue
          bg.fillRect(x, y, 1, 1)
        }
      }
    }

    // Shoreline below the cave, with a clear rock face around the opening.
    const bank = new Int16Array(w)
    for (let x = 0; x < w; x++) {
      const u = x / w
      const slope = Math.min(0.6 + u * 0.93, 0.61 + ((door - x) / Math.min(h, w)) * 0.98)
      const cliff = 0.48 + noise((x / h) * 7, 24) * 0.11
      const y = round(h * (slope + 0.082 * (0.55 - ridge((x / h) * 4, 8))))
      const top = Math.max(y, round(cliff * h))
      bank[x] = top
      if (top < lake) {
        bg.fillStyle = '#18253a'
        bg.fillRect(x, top, 1, lake - top)
        bg.fillStyle = '#6985a5'
        bg.fillRect(x, top, 1, round(1 + 3 * noise(x * 0.21, 28)))
        bg.fillStyle = '#263857'
        bg.fillRect(x, top + 4, 1, round(12 * noise(x * 0.16, 8)))
      }
    }
    for (let i = 0; i < w / 3; i++) {
      const x = Math.floor(hash(i + 33) * w)
      if (bank[x] < lake && Math.abs(x - door) > 3 * radius) {
        pine(x, bank[x] + 2, round(h * (0.02 + 0.115 * hash(i * 5))), '#19283e')
      }
    }
    for (const [t, height] of [
      [0.02, 0.23],
      [0.075, 0.325],
      [0.133, 0.19],
      [0.19, 0.13],
      [0.93, 0.19],
      [0.978, 0.29],
    ]) {
      const x = round(t * w)
      pine(x, bank[x] + 6, round(h * height), '#121e31')
    }
    paintLake(bank)
  }

  function build(width: number, height: number, pixel: number) {
    unit = pixel
    w = canvas.width = scenery.width = Math.ceil(width / unit)
    h = canvas.height = scenery.height = Math.ceil(height / unit)
    canvas.style.width = w * unit + 'px'
    canvas.style.height = h * unit + 'px'
    ctx.imageSmoothingEnabled = false
    lake = round(h * 0.85)
    floor = round(h * 0.775)
    door = round(w * (w < h ? 0.68 : 0.76))
    radius = Math.max(6, round(Math.min(h * 0.045, w * 0.073)))
    landscape()
  }

  function cavePoint() {
    return {
      x: (door + 0.5) * unit,
      y: (floor - radius) * unit,
      size: Math.max(72, radius * 4 * unit),
    }
  }

  function rockAt(x: number, y: number, s: number) {
    return (color: string, ...points: number[]) =>
      facet(ctx, color, points.map((n, i) => (i % 2 ? y : x) + n * s))
  }

  function entrance(x: number, y: number, scale: number, time: number, heat: number) {
    const rock = rockAt(x, y, radius * scale / 10)
    const outline = [-17, 0, -16, -11, -11, -19, -4, -24, 5, -25, 13, -20, 17, -10, 16, 0]
    const mouth = [-14, 0, -13, -10, -9, -17, -3, -21, 4, -22, 10, -18, 14, -9, 13, 0]
    const pulse = noise(time * 6, 8)
    const glow = 0.45 + 0.18 * pulse + heat * 0.36
    ctx.save()
    rock('#23344f', -28, 1, -22, -9, -10, -24, 1, -29, 13, -26, 22, -17, 31, 1)
    rock('#354b67', -24, -6, -11, -23, 0, -29, 11, -27, 1, -25, -9, -20)
    rock('#111d31', -2, -22, 12, -25, 19, -20, 28, -5, 24, -6, 21, 0, 0, 0)
    rock('#2e415d', 14, -21, 20, -23, 30, -15, 22, -15, 20, -10)
    rock('#0e1728', ...outline)
    rock('#0a1020', ...mouth)
    ctx.globalAlpha = glow
    rock('#55303a', -18, 3, -17, -5, -13, -9, -12, 0, -15, 2)
    rock('#8b493b', -17, 0, -14, -13, -10, -17, -12, -9, -11, 0)
    rock('#ff9945', -14, 0, -14, -5, -12, -10, -11, -5, -12, 0)
    rock('#713b3a', -11, -17, -6, -23, 1, -24, -4, -21)
    rock('#633842', 0, -23, 6, -24, 11, -19, 5, -21)
    rock('#a65439', 9, -19, 16, -13, 18, 0, 12, 0, 13, -9)
    rock('#ffad59', 11, -14, 14, -9, 14, -6, 12, -8)
    rock('#e2773b', 14, -5, 17, -4, 17, -1, 11, 0)
    rock('#5f3035', 13, -3, 17, -1, 22, 3, 14, 1)
    if (heat > 0) {
      ctx.globalAlpha *= heat
      rock('#ffb961', -11, -16, -8, -20, -1, -22, -6, -19)
      rock('#f7954b', 1, -22, 5, -23, 9, -20, 4, -21)
      rock('#e88748', -22, -3, -19, -11, -17, -12, -19, -6)
      rock('#dc7043', 18, -9, 23, -5, 26, 0, 21, -3)
    }
    ctx.restore()
  }

  function shelf(x: number, y: number, scale: number, heat: number) {
    const rock = rockAt(x, y, radius * scale / 10)
    ctx.save()
    rock('#101a2d', -36, 8, -26, 1, -12, -1, 17, -1, 32, 4, 11, 5, 3, 10)
    rock('#32445c', -36, 7, -25, 0, -11, -2, 20, -1, 24, 2, -10, 3, -26, 4)
    rock('#714045', -23, 2, -13, -2, 13, -2, 21, 1, 1, 2, -9, 4)
    rock('#cc6635', -14, 1, -9, -2, 9, -2, 16, 1, 1, 1, -5, 3)
    rock('#ffae52', -10, 0, -7, -1, 8, -1, 10, 0, 0, 2)
    rock('#23354d', -42, 14, -33, 8, -15, 4, 0, 3, -8, 7, -21, 12)
    rock('#553642', -20, 6, -12, 3, 0, 3, -9, 6)
    rock('#354254', -38, 13, -29, 8, -18, 7, -24, 10)
    rock('#121e32', -34, 12, -30, 10, -21, 10, -24, 12)
    // The light follows the broken path, starting at the logs.
    const steps = [[-11, 2, 8], [-15, 4, 7], [-22, 6, 9], [-27, 8, 6], [-34, 10, 7]]
    steps.forEach(([u, v, length], i) => {
      ctx.globalAlpha = remap(heat, i * 0.14, 0.4 + i * 0.14)
      rock(i < 2 ? '#ffb557' : '#bf693d', u, v + 1, u + 2, v, u + length, v, u + length - 2, v + 1)
    })
    ctx.restore()
  }

  function paintLake(bank: Int16Array) {
    const depth = h - lake
    const blue = bg.createLinearGradient(0, lake, 0, h)
    blue.addColorStop(0, '#3a587c')
    blue.addColorStop(0.36, '#2b4467')
    blue.addColorStop(1, '#1b304e')
    bg.fillStyle = blue
    bg.fillRect(0, lake, w, depth)

    bg.fillStyle = '#678db488'
    for (let x = 0; x < w; x++) {
      if (bank[x] >= lake) bg.fillRect(x, lake, 1, 1)
    }
    for (const [u, v, length] of [
      [0.23, 0.08, 0.11], [0.39, 0.06, 0.06], [0.52, 0.13, 0.1],
      [0.41, 0.28, 0.08], [0.37, 0.28, 0.02], [0.31, 0.34, 0.05],
      [0.52, 0.56, 0.06], [0.59, 0.56, 0.02], [0.46, 0.64, 0.04],
    ]) {
      bg.fillStyle = v < 0.2 ? '#6f9ac544' : '#6f9ac530'
      bg.fillRect(round(w * u), lake + round(depth * v), round(w * length), 1)
    }

    water.length = 0
    for (let y = lake; y < h; y++) {
      const t = (y - lake) / depth
      const left = round(w * (0.025 + 0.18 * t ** 1.6) + noise(y * 0.32, 4) * 9)
      const right = w - round(left * 0.6)
      bg.fillStyle = '#344968'
      bg.fillRect(left, y, 2, 1)
      bg.fillRect(right, y, -2, 1)
      bg.fillStyle = '#111d30'
      bg.fillRect(0, y, left, 1)
      bg.fillRect(right, y, w - right, 1)
      const shift = round((noise(t * 11, 12) - 0.5) * (2 + 3 * t))
      water.push({ left: left + 2, right: right - 2, shift })
    }
  }

  // The surface stays still. Each band reflects the current frame above the waterline.
  function reflect(x: number, waterline: number, scale: number, opacity: number) {
    ctx.save()
    for (let row = 0; row < h - waterline; row++) {
      const i = Math.floor(row / scale)
      const band = water[i]
      if (!band) break
      const left = Math.max(0, round(x + (band.left - door) * scale))
      const right = Math.min(w, round(x + (band.right - door) * scale))
      const sourceY = waterline - 1 - round(row * 1.16)
      const shift = round(band.shift * scale)
      ctx.globalAlpha = opacity * (0.56 - 0.23 * i / water.length)
      ctx.drawImage(canvas, left + shift, sourceY, right - left, 1, left, waterline + row, right - left, 1)
    }
    ctx.restore()
  }

  function draw(time: number, hover: number, travel = 0, landing?: Camp) {
    const ease = (a: number, b: number) => {
      const t = remap(travel, a, b)
      return t * t * (3 - 2 * t)
    }
    const target = landing ?? { x: door, y: floor, size: radius }
    const glide = ease(0.12, 1)
    const x = round(door + (target.x - door) * ease(0.1, 0.78))
    const y = round(floor + (target.y - floor) * glide)
    const size = radius + (target.size - radius) * glide
    const heat = Math.max(hover, ease(0, 0.21)) * (1 - ease(0.26, 0.78))
    const scale = 1 + 2.5 * ease(0.06, 0.82)

    ctx.save()
    ctx.translate(x, y)
    ctx.scale(scale, scale)
    ctx.drawImage(scenery, -door, -floor)
    ribbon.globalCompositeOperation = 'source-in'
    ribbon.fillStyle = 'hsl(' + (182 + 27 * Math.sin(time * 0.21)) + ' 45% 65%)'
    ribbon.fillRect(0, 0, w, aurora.height)
    ctx.drawImage(aurora, -door, -floor)
    ctx.restore()

    const fade = ease(0, 0.21)
    ctx.globalAlpha = 1 - fade
    ctx.drawImage(title, 0, -round(h * 0.025 * fade))
    ctx.globalAlpha = 1
    entrance(x, y, scale, time, heat)
    shelf(x, y, scale, heat)

    if (landing) {
      // The valley falls into shadow before the rocks nearest the fire.
      const shade = ctx.createRadialGradient(x, y, size, x, y, size * 9)
      shade.addColorStop(0, `rgba(16, 27, 48, ${ease(0.29, 0.64)})`)
      shade.addColorStop(1, `rgba(16, 27, 48, ${ease(0.08, 0.52)})`)
      ctx.fillStyle = shade
      ctx.fillRect(0, 0, w, h)
      // Both ledges share the same anchor. Draw the flame only once.
      ctx.globalAlpha = ease(0.38, 0.88)
      const dx = x - landing.x
      const dy = y - landing.y
      // Extend the ceiling and rope to the top during the descent.
      if (dy > 0) ctx.drawImage(interior, 0, 0, w, 1, dx, 0, w, dy)
      ctx.drawImage(interior, dx, dy)
      ctx.globalAlpha = 1
    }
    const waterline = y + round((lake - floor) * scale)
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, 0, w, waterline)
    ctx.clip()
    light(ctx, x, y, size * 2.4, '#fa7329', 0.12 * heat)
    campfire(ctx, { x, y, size }, time, heat)
    ctx.restore()
    if (travel < 0.48) reflect(x, waterline, scale, 1 - ease(0.25, 0.48))
  }

  return { build, draw, cavePoint, valley: scenery }
}
