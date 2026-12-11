type Context = CanvasRenderingContext2D

const colors: Record<string, string> = {
  k: '#f8fafc', t: '#ff2e1f', n: '#263153', b: '#395888', c: '#5d93c7', a: '#8bdaf1', i: '#c6f7ff',
  w: '#fff7dd', y: '#ffcf73', g: '#cd803a', o: '#914535', r: '#ee5c41', s: '#ff9870',
  v: '#483778', p: '#8051c2', l: '#b67aff', m: '#f1b6ff', h: '#735057',
}

// Anchor the bottom row to the rock, including at the narrower mobile scale.
export function sprite(ctx: Context, x: number, y: number, rows: string[], scale = 1, palette = colors) {
  const left = x - Math.floor(rows[0].length * scale / 2)
  rows.forEach((row, j) => {
    const top = y + Math.round((j - rows.length) * scale)
    for (let i = 0; i < row.length; i++) {
      const color = palette[row[i]]
      if (!color) continue
      ctx.fillStyle = color
      ctx.fillRect(left + Math.round(i * scale), top, Math.ceil(scale), Math.ceil(scale))
    }
  })
}

// Original five-pixel climber. Only the foot moves on the rope.
export const climberColors = { R: '#bf616a', Y: '#ebcb8b', S: '#d8dee9', B: '#88c0d0', L: '#5e81ac' }
const climber = ['.RRR.', 'YRRR.', '.SSS.', 'BBBBB', '.BBB.', '.BBB.', '.L.L.']
export const steps = [climber.concat('.L.L.'), climber.concat('.L...')]

export const crystals = [
  '.........i.......',
  '........iac......',
  '........iac......',
  '...a...iiacb.....',
  '...ic..iaacb..i..',
  '...iac.iaacb.iac.',
  '...aic.caacb.iac.',
  '.a.caac.cacbicb..',
  '..accacbcabbacb..',
  '..bbccbbccbbcb...',
  '...nbbbbbbbbn....',
]

const kino = [
  'kkkk.....kkkkkkk',
  'kkkk....kkkkkkk.',
  'kkkk...kkkkkkk..',
  'kkkk..kkkkkkk...',
  'kkkk.kkkkkkk....',
  'kkkk.kkkkkk.....',
  'kkkk.kkkkk......',
  'kkkk.kkkk.......',
  'kkkk.kkk........',
  'kkkk.kk.tt......',
  'kkkk.k.tttt.....',
  'kkkk..tttttt....',
  'kkkk.tttttttt...',
  'kkkk..tttttttt..',
  'kkkk...tttttttt.',
  'kkkk....tttttttt',
]

const orb = [
  '.....mmmmm.....',
  '...mmlllpplm...',
  '..mlmmlllpplp..',
  '.mlmwwmllppplp.',
  '.lmwwmllpppplp.',
  'mllmmllpppppplv',
  'mlllllppppppplv',
  'mlllpppppppvplv',
  'lppppppppvvvplv',
  'lppppppvvvvvplv',
  '.lpppvvvvvvplv.',
  '.lpvvvvvvvvpmv.',
  '..plpppplmmmv..',
  '..yglllllppgy..',
  '...ogygggygo...',
  '..gygyyyyygyg..',
  '.ggooooooooogg.',
]

const replay = [
  '....mmmmm....',
  '..mmlllpplm..',
  '.mlmmlpppplp.',
  '.lmllwpppplp.',
  'mlllpwwpppplv',
  'mllppwwwwpplv',
  'llpppwwwwwplv',
  'lpppvwwwwvplv',
  'lppvvwwvvvplv',
  '.lpvvwvvvpmv.',
  '..plppplmmv..',
  '..ygllllpgy..',
  '...ogygygo...',
  '..gygyyygyg..',
  '.ggooooooogg.',
]

const zimu = [
  '.sysssssssssssss.',
  'srorrrrrrrrrrrrro',
  'ygorrrrrrrrrrrrro',
  'srorrrrrrwrrrrrro',
  'srorrwwwwwwwwwrro',
  'srorrwrrrrrrrwrro',
  'srorrrrwwwwwrrrro',
  'srorrrrrrrwrrrrro',
  'srorrrrrrwrrrrrro',
  'srorrwwwwwwwwwrro',
  'srorrrrrrwrrrrrro',
  'srorrrrrwwrrrrrro',
  'ygorrrrrrrrrrrrro',
  'srorrrrrrrrrrrrro',
  'ogooooooooooooooo',
  'oywwwwwcawwwwwwyo',
  'ogyyyyycbyyyyyygo',
  '.oooooocbooooooo.',
]

export const flag = [
  '...y.............',
  '...gssrrr........',
  '...grrrrsrrr..rs.',
  '...grrrrrrssrrr..',
  '...grrrrsrrrrrr..',
  '...grsrr..rrr..r.',
  '...g.............',
  '...g.............',
  '...g.............',
  '...g.............',
  '..hgh............',
]

export const projects = {
  kino: { rows: kino, tint: '#ff7159' },
  orb: { rows: orb, tint: '#b496ea' },
  replays: { rows: replay, tint: '#b496ea' },
  zimu: { rows: zimu, tint: '#e59a58' },
}

export type Project = keyof typeof projects
