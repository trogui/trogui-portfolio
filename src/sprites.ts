type Context = CanvasRenderingContext2D

const colors: Record<string, string> = {
  d: '#101931', n: '#263153', b: '#395888', c: '#5d93c7', a: '#8bdaf1', i: '#c6f7ff',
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

const helmet = [
  '...drrrrd..',
  '..drssrrrd.',
  '..rssrrrgyd',
  '..orrrrgwww',
  '...dyydgyd.',
  '.roddsyyd..',
  'rogdbccd..y',
  'rordbbaacgy',
  'ooondcbbd..',
  '.dddggoog..',
]
export const steps = [
  helmet.concat('...dnbbnbd.', '...dbbd.nd.', '...dnn..hhd', '...dhhd....'),
  helmet.concat('...dnbbnnd.', '...dn..dbd.', '...dhd.db..', '.......dhhd'),
]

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
  '...iiii.....iiii...',
  '..iaaaac...iaaaac..',
  '..iaaaab..iaaaab...',
  '..iaaaab.iaaaab....',
  '..iaaaabiaaaab.....',
  '..iaaaaiaaaab......',
  '..iaaaaaaaab.......',
  '..iaaaaaaab........',
  '..iaaaaaaaab.......',
  '..iaaaacaaaab......',
  '..iaaaabcaiaab.....',
  '..iaaaab.caiaab....',
  '..iaaaab..caaaab...',
  '..iaaaab...caaaab..',
  '..caaaab....caaaab.',
  '...bbbb......bbbb..',
]

const orb = [
  '......mmmmm......',
  '....mmlllpplm....',
  '...mllmmllpplp...',
  '..mlmwwmllppplp..',
  '.mlmwwmlllpppplp.',
  '.mlmwmlllppppplp.',
  'mllmmlllppppppplv',
  'mllllllpppppppplv',
  'mllllppppppppvplv',
  'lppppppppppvvvplv',
  'lppppppppvvvvvplv',
  '.lpppppvvvvvvplv.',
  '.lppvvvvvvvvvpmv.',
  '..lpvvvvvvpplmv..',
  '...plpppplmmmv...',
  '...yglllllppgy...',
  '....ogygggygo....',
  '...gygyyyyygyg...',
  '..ggooooooooogg..',
]

const replay = orb.map((row, i) => {
  if (i < 4 || i > 12) return row
  const arrow = 'w'.repeat(1 + Math.round((4 - Math.abs(8 - i)) * 1.4))
  return row.slice(0, 6) + arrow + 'v' + row.slice(7 + arrow.length)
})

const zimu = [
  '...yyyyyyyyyyyyyg..',
  '..ywwwwwwwwwwwwyg..',
  '.gyyyyyyyyyyyyygo..',
  '.orrrrrrrrrrrrrog..',
  '.orrroorrwrrrrrog..',
  '.orrroorrwwrrrrog..',
  '.orrrowwwwwwwwrog..',
  '.orrrowrrrrrrwrog..',
  '.orrroorwwwwrrrog..',
  '.orrroorrrwrrrrog..',
  '.orrroorrwrrrrrog..',
  '.orrrowwwwwwwwrog..',
  '.orrroorrwrrrrrog..',
  '.orrroorwwrrrrrog..',
  '.orrroorrrrrrrrog..',
  '.oyyyyyyyyyyyyyo...',
  '.gywwwwwccwwwwwg...',
  '.ogyyyyyccyyyyygo..',
  '..oooooocboooooo...',
  '........cb.........',
]

const flag = [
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

export const finds = [
  { rows: crystals, tint: '#66c4ed' },
  { rows: kino, tint: '#6ecdf8' },
  { rows: orb, tint: '#ae72ff' },
  { rows: replay, tint: '#ae72ff' },
  { rows: zimu, tint: '#fb9160' },
  { rows: flag, tint: '#ff9d67' },
]
