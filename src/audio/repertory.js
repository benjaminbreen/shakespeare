import { play } from './instruments.js'
import { airs, events, notes, read } from './airs.js'

// Original music for London and the court. All timings here are in
// eighth notes so a figure can move from part to part with its rhythm.
function piece(id, title, pulse, meter, bars, perform) {
  function playBar(out, samples, k, time, progress = 0, trio = false) {
    const turn = k % 8
    const swell = [1, 0.92, 1.02, 0.86, 1.05, 1, 0.96, 0.83][turn]
    function hit(instrument, pitch, i, span, level, pan, bend = 0) {
      play(out, samples, instrument, pitch, time + pulse * i, span * pulse, level * swell, pan, bend)
    }
    function line(bar, instrument, level, pan, transpose = 0, delay = 0) {
      const pluck = ['lute', 'cittern', 'keys', 'harp'].includes(instrument)
      const wind = instrument === 'recorder'
      let last
      for (const { i, pitch, span } of bar) {
        const step = pitch - last
        const bend = wind && Math.abs(step) <= 3 ? -step * 9 : 0
        const tail = pluck ? 1.12 : wind ? 0.07 : 0.54
        const accent = i === 0 ? 1.04 : span === 1 ? 0.81 : 0.97
        hit(instrument, pitch + transpose, i + delay, span + tail, level * accent, pan, bend)
        last = pitch
      }
    }
    perform({ hit, line, k, turn, section: Math.floor(k / 8), progress, trio })
  }
  return { id, title, bars, barSeconds: pulse * meter, playBar }
}

function strain({ melody, meter, bass }) {
  return bass.map((_, i) => events(melody.slice(i * meter, (i + 1) * meter)))
}

// The Empty Rose. Two strings a little out of tune on the same course.
// After the middle strain the opening returns with the voices reversed.
const roseTreble = read([
  'D--A,-D-C _B,---A,-G,- A,--D-ED- ^F---....',
  'G--A_B-A- G-F-EDC- D--G^F-E- G----...',
  '_B--cd-c- A----GA_B c--AG-F- E---.C-D',
  'F-AGFE-D C--_B,A,-G,- A,-D-E-^C- D----...',
])
const roseThumb = read([
  'G,,--D,-_B,,-. G,,--D,---- ^F,,--A,,---. D,,--D,-C,-.',
  '_B,,--F,-D,-. C,--G,,--A,,. D,,--A,,D,C,-. G,,----...',
  '_B,,--F,D,-F,- F,,---C,-A,,- A,,--C,F,--- C,--G,,C,--.',
  'D,,--A,,---. F,,--C,-_B,,-. A,,---E,-A,,- D,,--A,,....',
])
const rose = piece('rose', 'The Empty Rose', 0.302, 8, 24, ({ k, turn, section, line, hit }) => {
  if (section < 2) {
    line(roseThumb[k], 'lute', 0.26, -0.13)
    line(roseTreble[k], 'lute', 0.305, 0.08, 0, 0.097)
    for (const { i, pitch, span } of roseTreble[k]) {
      if (span >= 2) hit('lute', pitch + 0.062, i + 0.129, span + 1, 0.104, 0.17)
    }
  } else {
    line(roseTreble[turn], 'lute', 0.31, -0.15, -12)
    line(roseThumb[turn], 'lute', 0.246, 0.14, 24, 0.17)
    if (turn === 7) {
      for (const [j, p] of [43, 50, 55, 58, 62, 67].entries()) hit('lute', p, j * 0.17, 6, 0.21, 0.04)
    }
  }
})

// Paul’s Chain. The lowest part gives out the subject alone. Two
// answers enter a fifth and an octave above, then the organ takes it.
const chainBass = read([
  'A,,--B,,C,- D,--C,B,,A,, E,---D,- C,--B,,A,,-',
  'F,,--G,,A,,- D,,--E,,F,,- E,,--B,,-- A,,----.',
  'C,--D,E,- F,--E,D,C, G,,--A,,B,,- C,----.',
  'A,,--G,,F,,- D,--C,B,,A,, B,,--F,,-- E,,----.',
])
const chainMiddle = read([
  '...... E,--^F,G,- A,--G,^F,E, A,---G,-',
  'F,--E,D,- F,--G,A,- ^G,--B,-- A,----.',
  'G,--A,B,- A,--G,F,E, D,---G,- E,--D,C,-',
  'E,--D,C,- F,--E,D,C, D,--C,B,,- B,,----.',
])
const chainHigh = read([
  '...... ...... A,--B,C- D--CB,A,',
  'C---B,- A,--G,F,- E,--D-- C----.',
  'E---.G F--G-A G---F- E----.',
  'C--B,A,- D--CB,A, B,--A,-- ^G,----.',
])
const chain = piece('chain', 'Paul’s Chain', 0.408, 6, 24, ({ k, turn, section, line, hit }) => {
  const i = section < 2 ? k : turn
  line(chainBass[i], section === 2 ? 'organ' : 'viol', 0.256, -0.24)
  line(chainMiddle[i], 'viol', 0.185, 0, 0, 0.049)
  line(chainHigh[i], section === 1 ? 'organ' : 'viola', 0.187, 0.24, 12, 0.12)
  if (section === 2) {
    line(chainBass[i], 'viol', 0.143, -0.11, 12)
    if (turn === 7) hit('organ', 64, 0.07, 6.9, 0.12, 0.16)
  }
})

// Ruth’s father plays three parts at Windsor. Her treble completes
// the first strain. The full setting adds a second strain and divisions.
const courtHigh = strain(airs.fourth).concat(
  read([
    'd--ef- e-d-c- _B--A-G A---.. _B-dc-B A--GFE D-EF-G A---..',
    'A-FAdc _B-GA-G F-EFGF E---.E F-AGFA c-dc_BA GEFD^C- D----.',
  ]),
)
const courtMiddle = read([
  'F-ED-- D---E- A,--CB,A, ^C---.. C-D-EF E-C-D- E---A,- A,----.',
  'F--GA- G-F-E- D---E- F---.. G--FE- F--E-D A,-F-E- ^C---..',
])
const courtLow = read([
  'A,--F,-A, _B,--D-- D---F,- E,--A,-- A,---G,- G,--A,_B,- A,--G,E,- F,----.',
  '_B,--A,F,- C---G,- G,--A,_B,- C---A,- _B,--G,-- A,---G,- F,--D,-- E,---A,.',
])
const courtGround = [...airs.fourth.bass, ...notes('_B,,C,G,,F,,G,,F,,D,,A,,')]
const fourth = piece(
  'fourth',
  'The Fourth Part Denied',
  airs.fourth.pulse,
  6,
  24,
  ({ k, turn, section, line, hit, trio }) => {
    const i = section === 2 ? turn : k
    hit('viol', courtGround[i], 0, 6.3, 0.187, -0.28)
    line(courtLow[i], 'viola', 0.149, -0.09)
    line(courtMiddle[i], 'keys', 0.181, 0.29, 0, 0.06)
    if (!trio) line(courtHigh[k], 'recorder', 0.215, 0.09, 0, 0.085)
  },
)
fourth.playTrio = (out, samples, k, start) => fourth.playBar(out, samples, k, start, 0, true)

// A thief tries the same uneven step three times. First the landing
// gives him away, then a board above him answers. At last he waits.
const magpiePluck = read([
  'E-.G.B-. .A-.G-.. E-.G.B-c B--.....',
  '.B-c.A-. G-.E..D. ^D-.B,.... E-......',
  'B-.d.e-. .d-.B-.. A-.B.c-B A--.....',
  'G-.A.B-. .A.G.E.. ^F-.E.^D-. B,......E',
  'E-.G.B-. .A-.G... E-.G..Bc B--.....',
  '.B-c.A-. G-..E-.. ..^D-.... E---....',
])
const magpieBass = notes('E,,D,,C,B,, A,,C,B,,E,, G,,E,,A,,D,, E,,C,B,,B,, E,,D,,C,B,, A,,C,B,,E,,')
const magpie = piece('magpie', 'The Magpie', 0.242, 8, 24, ({ k, turn, section, hit, line }) => {
  const root = magpieBass[k]
  const wait = turn === 3 || turn === 7
  hit('pizz', root, 0, 4.8, 0.363, -0.19)
  line(magpiePluck[k], section === 1 ? 'lute' : 'keys', 0.237, 0.27)
  if (!wait && k < 21) {
    hit('frame', 2, 3, 1.9, 0.105, -0.35)
    hit('pizz', root + 7, 5, 1.8, 0.239, -0.08)
  }
  if (section === 1 || k === 23) hit('viol', root, 0.1, 7.7, 0.145, 0.05)
  if (section === 1 && !wait) line(magpiePluck[turn], 'cittern', 0.114, -0.39, 12, 0.39)
})

// A Penny for the Crossing. With each crossing the caller and the
// answering pipe swap banks. In the last strain they meet midstream.
const crossing = strain(airs.penny)
const crossingReply = read(['..A,-D- ^F---E- D--G-^F E---.. ^F--A-D G--D-E A,--E-^C D---..'])
const boat = piece(
  'penny',
  'A Penny for the Crossing',
  airs.penny.pulse,
  6,
  24,
  ({ turn, section, hit, line }) => {
    const root = airs.penny.bass[turn]
    const side = (turn % 4 < 2 ? 1 : -1) * (section === 1 ? -1 : 1)
    const calling = side === 1
    const pan = side * (section === 2 ? 0.18 : 0.52)
    line(crossing[turn], calling ? 'viol' : 'recorder', calling ? 0.242 : 0.177, pan, calling ? -12 : 0)
    if (section === 2) line(crossingReply[turn], 'viola', 0.16, -pan, 0, 0.11)
    hit('harp', root, 0, 6.3, 0.293, -0.12)
    if (turn % 4 !== 3) {
      hit('harp', root + 12, 2.92, 3.5, 0.237, 0.06)
      hit('harp', root + 19, 3.18, 3.5, 0.159, 0.15)
    }
    if (section === 1 && turn < 7) hit('lute', root + 12, 0.07, 3, 0.174, -0.15)
  },
)

// The Ordinary. A fiddle stumbles on the second repeat. The tabor
// falls silent until the fiddler backs up and gets through it.
const jig = strain(airs.ordinary)
const jigHigh = read(['d-gedB A-^Fd-A e-dcBA B-G.Bd e-ce-d d-BGAB c-BA^FG A--.AB'])
const restart = read(['GABd-B c-BAGE D-G_B.. ...... D-GBAG A--.GA B-cA^FA G----.'])
const jigBass = [...airs.ordinary.bass, ...notes('G,,D,,A,,G,, C,G,,D,,D,, G,,C,G,,. G,,D,,D,,G,,')]
const ordinary = piece(
  'ordinary',
  'The Ordinary',
  airs.ordinary.pulse,
  6,
  32,
  ({ k, turn, section, hit, line }) => {
    const melody = [jig, jigHigh, restart, jig][section][turn]
    const root = jigBass[k % 24]
    if (!root) return
    line(melody, section === 1 ? 'recorder' : 'violin', section === 1 ? 0.191 : 0.31, 0.15)
    hit('lute', root, 0, 3.2, 0.236, -0.12)
    if (k === 18 || k === 20) return
    if (k !== 31) {
      hit('lute', root + 12, 3, 2.7, 0.181, -0.12)
      hit('lute', root + 19, 3.13, 2.5, 0.121, -0.18)
    }
    if (k > 3) {
      hit('frame', turn % 2, 0, 4, 0.208, -0.26)
      if (turn !== 7) hit('frame', 4, 3, 2.1, 0.154, -0.25)
      if (turn === 6) hit('frame', 2, 5, 1.1, 0.12, -0.25)
    }
    if (section === 3) {
      line(melody, 'cittern', 0.124, -0.38, 12, 0.072)
      hit('pizz', root, 0.1, 5, 0.211, -0.07)
      if (turn < 7) hit('shaker', turn % 2, 2, 1.5, 0.092, 0.37)
    }
  },
)

// The Night Watch. Leave whole bars for the neighbouring parish bells.
// An isolated high call passes back and forth over low, divided strings.
const nightLow = read([
  'D,,----A,,-. D,,------- C,---G,,-A,,- A,,----...',
  'G,,----D,-. F,,----E,,D,,. A,,------. ........',
  'F,,---A,,--. C,-----A,,- _B,,------. A,,----...',
  'G,,---A,,--. D,,---F,,E,,D,,. A,,------. ........',
  'D,,----A,,-. D,,------- C,---G,,-A,,- A,,----...',
  'G,,----D,-. F,,----E,,D,,. A,,------. D,,----...',
])
const nightHigh = read([
  '........ ...A-D-- C---.... ........',
  '..._B-AG- F---.... ..E--^C-. ........',
  'A--c-A-- G---.EDC D----... ........',
  '...G-_BA- F--D---- E----... ........',
  '........ ...A-D-- C---.... ........',
  '..._B-AG- F--ED-.. ..E--^C-. D----...',
])
const watch = piece('watch', 'The Night Watch', 0.355, 8, 24, ({ k, section, hit, line }) => {
  line(nightLow[k], 'viol', 0.219, -0.13)
  line(nightHigh[k], 'recorder', section === 1 ? 0.143 : 0.122, section === 1 ? -0.52 : 0.49)
  if (k % 4 === 0) {
    hit('harp', 50, 0, 6.7, 0.245, 0.01)
    hit('cittern', 69, 1.48, 5.8, 0.096, -0.39)
  }
  if (section === 1 || k === 23) line(nightLow[k], 'organ', 0.106, 0.21, 12, 0.08)
})

// A Fair Copy. The second hand shadows the first at the start of a
// draft. A countermelody and then short divisions enter as Will writes.
const copyRight = read([
  'C-DEG-FE D---..CD E-GcB-AG A---.GFE',
  'F-EFAG-F E-D-CE-G A-GFE-D- C----...',
  'G-ABd-cB A---..GA B-dgf-ed e---.dcB',
  'c-BA-GFE F-D-EFGA B-AG^F-A- G----...',
  'C-DEG-FE D---..CD E-GcB-AG A---.GFE',
  'F-EFAG-F E-DCGF-E D-CE-D-- C----...',
])
const copyLeft = read([
  'C,-G,-E,-G,- G,,-B,,-D,-G,- C,-G,-C-G,- F,,-C,-A,,-C,-',
  'D,-A,-F,-D,- C,-G,-E,-C,- F,,-C,-G,,-B,,- C,---G,--.',
  'G,,-D,-B,,-D,- D,,-A,,-^F,,-A,,- G,,-D,-G,-B,- C,-G,-E,-G,-',
  'A,,-E,-C,-A,,- D,-A,-F,-D,- G,,-B,,-D,,-A,,- G,,---D,--.',
  'C,-G,-E,-G,- G,,-B,,-D,-G,- C,-G,-C-G,- F,,-C,-A,,-C,-',
  'D,-A,-F,-D,- C,-G,-E,-C,- G,,-D,-B,,-G,,- C,---G,--.',
])
const copyCentre = read([
  '....C--- B,---..G,- C---E--- F----.C-',
  'D--CD-C- C---G,--- C---B,--- E--.....',
  '....G--- ^F---..D- G---B--- c----.G-',
  'E--FE-D- D---A,--- D---^F--- B,--.....',
])
const copy = piece('copy', 'A Fair Copy', 0.237, 8, 24, ({ k, turn, section, progress, hit, line }) => {
  line(copyRight[k], 'keys', 0.268, 0.09)
  line(copyLeft[k], 'keys', 0.191, -0.09, 0, 0.07)
  if (progress >= 0.2 || section === 2) line(copyCentre[k % 16], 'keys', 0.117, -0.17, 0, 0.13)
  if (progress >= 0.6 && turn !== 7) {
    const first = copyRight[k][0].pitch
    hit('keys', first + (first % 12 === 4 ? 1 : 2), 0.43, 0.6, 0.158, 0.15)
    hit('keys', first, 0.89, 0.56, 0.179, 0.15)
  }
  if (k === 23) {
    for (const [i, pitch] of [36, 43, 48, 52, 55, 60].entries()) hit('keys', pitch, i * 0.15, 9, 0.159, 0)
  }
})

export const newPieces = [rose, chain, fourth, magpie, boat, ordinary, watch, copy]
