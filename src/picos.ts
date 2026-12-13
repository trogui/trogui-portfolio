import { facet, noise, ridge } from './pixel'

// The skyline from Pozo de la Oración, in pixels relative to the summit of Urriellu.
const skyline = [
  [-160, 27], [-124, 17], [-98, 26], [-81, 24], [-73, 28],
  [-66, 22], [-64, 16], [-60, 15], [-57, 20], [-54, 18], [-50, 25],
  [-47, 26], [-43, 18], [-38, 17], [-35, 20], [-32, 27], [-29, 24],
  [-27, 28], [-24, 21], [-20, 20], [-18, 26], [-10, 30], [2, 19],
  [10, 15], [13, 11], [16, 16], [20, 12], [24, 14], [29, 21],
  [32, 18], [34, 24], [37, 18], [42, 15], [46, 18], [49, 16],
  [54, 21], [60, 22], [65, 27], [78, 20], [87, 12], [98, 8],
  [107, 15], [118, 10], [142, 23], [168, 18],
]

const foothills = [
  [-195, 4], [-167, 16], [-138, 36], [-117, 25], [-102, 20], [-88, 26],
  [-64, 25], [-43, 36], [-32, 39], [-17, 47], [-9, 48], [5, 65], [12, 70],
  [27, 58], [47, 45], [64, 39], [78, 28], [99, 22], [112, 31],
  [129, 25], [157, 2], [181, 11], [210, 26],
]

function profile(points: number[][], x: number) {
  for (let i = 1; i < points.length; i++) {
    const [a, left] = points[i - 1]
    const [b, right] = points[i]
    if (x <= b) return left + (right - left) * Math.max(0, (x - a) / (b - a))
  }
  return points[points.length - 1][1]
}

export function drawPicos(bg: CanvasRenderingContext2D, lake: number) {
  const { width: w, height: h } = bg.canvas
  const cx = Math.round(w * 0.455)
  const summit = Math.round(h * 0.336)
  const scale = Math.min(h / 240, w / 115)
  const rock = (color: string, ...points: number[]) =>
    facet(bg, color, points.map((n, i) => (i % 2 ? summit : cx) + n * scale))

  const shoulder = (u: number) => {
    const slope = profile(foothills, u) + 10 * (0.5 - ridge(u * 0.055, 13))
    return Math.round(summit + scale * slope)
  }

  // Snow collects in the gullies between the limestone pinnacles.
  for (let x = 0; x < w; x++) {
    const u = (x - cx) / scale
    const crest = profile(skyline, u)
    const top = Math.round(summit + scale * (crest + (ridge(u * 0.12, 7) - 0.5) * 5))
    const end = shoulder(u)
    for (let y = top; y < end; y++) {
      const v = (y - summit) / scale
      const edge = u - v * 0.35 + 2 * noise(v * 0.18, 4)
      const glint = ridge(edge * 0.16, 8) + 0.35 * noise(u * 0.12 + v * 0.2, 11)
      if (v < crest + 2 + 5 * noise(u * 0.39, 3)) bg.fillStyle = glint > 0.65 ? '#aec9df' : '#829fc2'
      else if (v > 41 + 10 * noise(edge * 0.12, 8)) {
        const ledge = noise((v + u * 0.45) * 0.32, 3) + glint
        bg.fillStyle = ledge > 1.4 ? '#97b5d3' : ledge > 0.85 ? '#7999bc' : '#607fa3'
      } else bg.fillStyle = glint > 0.85 ? '#84a3c6' : glint > 0.56 ? '#6486ac' : '#49648c'
      bg.fillRect(x, y, 1, 1)
    }
  }

  // Picu Urriellu. The north face is in shadow, with moonlight on the right wall.
  rock('#405980', -25, 40, -17, 25, -14, 14, -13, 5, -5, 2, -2, 0,
    1, 0, 4, 4, 8, 21, 12, 29, 14, 40, 6, 45, -12, 43)
  rock('#54759e', -23, 38, -15, 19, -13, 5, -2, 1, -8, 12, -9, 8, -14, 23)
  rock('#789ac1', -14, 12, -13, 5, -7, 3, -9, 7, -11, 6)
  rock('#6b8eb7', -7, 10, -5, 3, 0, 0, -4, 10, -4, 6)
  rock('#344d75', -12, 33, -8, 22, -7, 27, -2, 11, -3, 33, -1, 42, -7, 39)
  rock('#7596ba', 0, 0, 4, 4, 8, 21, 12, 29, 14, 40, 6, 45, 0, 39, -2, 24)
  rock('#a9c5de', 0, 0, 4, 5, 6, 17, 4, 13, 3, 25, 1, 19, 0, 32, -1, 12)
  rock('#92b2d1', 5, 16, 10, 27, 10, 33, 7, 29, 7, 37, 5, 30)
  rock('#c4daea', -13, 6, -12, 4, -6, 3, -2, 0, 2, 0, 4, 5, 0, 2, -4, 4)
  rock('#536f97', -11, 24, -6, 12, -8, 22, -9, 19)
  rock('#6588b0', -2, 20, 0, 29, 1, 41, -2, 37)
  rock('#c4daea', 2, 6, 4, 10, 4, 17)
  rock('#56779e', -25, 42, -14, 26, -11, 25, -8, 36, 0, 46)
  rock('#88a9ca', -12, 25, -9, 29, -7, 37, -2, 44, -10, 38)

  // Two overlapping shoulders leave a narrow valley just right of the peak.
  for (let x = 0; x < w; x++) {
    const u = (x - cx) / scale
    const right = u > 11
    const top = shoulder(u)
    bg.fillStyle = right ? '#3d587d' : '#334d70'
    bg.fillRect(x, top, 1, lake - top)
    for (let y = top; y < Math.min(lake, top + 50 * scale); y++) {
      const depth = (y - top) / scale
      const seam = u + (right ? 0.64 : -0.25) * (y - summit) / scale + 4 * noise(y * 0.13, 14)
      const light = ridge(seam * 0.09, 12) + 0.36 * noise(u * 0.1 + y * 0.08, 21) - depth * 0.014
      if (light < 0.49) continue
      bg.fillStyle = light > 0.82 ? '#6687a6' : right ? '#4e6d91' : '#415f81'
      bg.fillRect(x, y, 1, 1)
    }
  }

  // Rounded tree crowns break the edges of the sloping pastures.
  const pasture = (u: number) => 0.733 - u * 0.17 + 0.03 * Math.sin(6 * u - 1)
  for (let x = 0; x < w; x++) {
    const u = x / w
    const forest = 0.645 - 0.32 * Math.abs(u - 0.42) + 0.05 * (0.5 - ridge(x * 0.048, 5))
    const grass = Math.round(h * pasture(u))
    const top = Math.round(h * forest - 3 * noise(x * 0.26, 11))
    const shade = top + 1 + Math.round(noise(x * 0.19, 32) * 6)
    bg.fillStyle = '#2b4c62'
    bg.fillRect(x, top, 1, shade - top)
    bg.fillStyle = '#234158'
    bg.fillRect(x, shade, 1, grass - shade)
    const shore = Math.round(h * (0.768 + 0.022 * Math.sin(u * 9) - 0.02 * ridge(x * 0.1, 19)))
    const fold = grass + Math.round(h * (0.012 + 0.037 * noise(u * 8, 1)))
    bg.fillStyle = '#345768'
    bg.fillRect(x, grass, 1, fold - grass)
    bg.fillStyle = '#2b4a5e'
    bg.fillRect(x, fold, 1, shore - fold)
    bg.fillStyle = '#1c344b'
    bg.fillRect(x, shore, 1, lake - shore)
  }

  for (const [u, size, offset] of [[0.32, 4, 4], [0.35, 3, 1], [0.43, 5, 6], [0.53, 3, 10], [0.57, 4, 3], [0.64, 3, 6]]) {
    const x = Math.round(w * u)
    const y = Math.round(h * pasture(u)) + offset
    bg.fillStyle = '#1c3548'
    bg.fillRect(x, y - size, 1, size)
    bg.fillRect(x - size * 2, y, size * 2 + 2, 1)
    for (let dx = -size; dx <= size; dx++) {
      const crown = Math.round(Math.sqrt(size * size - dx * dx) + noise(dx * 0.7, x))
      bg.fillStyle = '#244055'
      bg.fillRect(x + dx, y - size - crown, 1, crown + Math.round(crown / 2))
      bg.fillStyle = '#304e60'
      bg.fillRect(x + dx, y - size - crown, 1, 1)
    }
  }
}
