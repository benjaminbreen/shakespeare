import { play } from './instruments.js'

// Original airs for the London walks. Each row gives a bass and upper
// strings for the plucked part. Inversions allow the bass its own line.
const voicings = {
  Dm: [38, 45, 50, 53, 57, 62],
  D: [38, 45, 50, 54, 57, 62],
  Df: [42, 45, 50, 54, 57, 62],
  Dmf: [41, 45, 50, 53, 57, 62],
  Dma: [45, 50, 53, 57, 62, 65],
  C: [36, 43, 48, 52, 55, 60],
  Ce: [40, 43, 48, 52, 55, 60],
  G: [43, 50, 55, 59, 62, 67],
  Gm: [43, 50, 55, 58, 62, 67],
  F: [41, 48, 53, 57, 60, 65],
  Fa: [45, 48, 53, 57, 60, 65],
  Fc: [36, 48, 53, 57, 60, 65],
  Bb: [46, 53, 58, 62, 65, 70],
  Am: [45, 52, 57, 60, 64, 69],
  Ac: [48, 52, 57, 60, 64, 69],
  A: [45, 52, 57, 61, 64, 69],
  As: [45, 52, 57, 62, 64, 69],
  Em: [40, 47, 52, 55, 59, 64],
  Eg: [43, 47, 52, 55, 59, 64],
  Bm: [47, 54, 59, 62, 66, 71],
  B: [47, 54, 59, 63, 66, 71],
  E: [40, 47, 52, 56, 59, 64],
}

// Common time. A falling bass beneath a four-note question. The same
// question comes back at the window, this time with a major third.
const home = {
  id: 'home',
  title: 'The Green Casement',
  pulse: 0.341,
  meter: 8,
  chords: 'Dm Ac Bb Fa Gm Dmf As A F Ce Dm Am Bb Gm Dma A Dm Ac Bb Fa Gm A Dm D',
  air: [
    'A--F-ED- E---.EG- F--DE-F- C----.CD',
    'D-G-A_BA- A-F-E-D- E--D--ED ^C---..A,-',
    'C--FA-c- B--GE-G- A---AGFE E----.EA',
    '_B--cd-A_B G--A_B-AG F--ED-EF E-D-^C--.',
    'A--FGFED E--GE-CE F--DE-F- C---.CDF',
    '_B--AG-FD E--D^C-E- D------- D----...',
  ],
  lower: [
    '....A,-F,- ..G,----. D---.._B,- A,--G,F,--.',
    '_B,---D--C A,---..F,- A,------- E---A,--.',
    'A,---C--A, G,---C--. F,--A,D--C C---..A,-',
    'D---F-ED _B,---G,--. D--A,F,--A, A,------.',
    'D-----A,- C----.G,- _B,---F,--G, F,-A,C--A,-',
    'D---._B,A,G, A,--B,A,--- F,--A,---- ^F----...',
  ],
  pick: ['0.134.21', '0..324..', '0.14.32.', '01.32..1'],
}

// Triple time. The second strain moves up to the high strings. The last
// eight bars bring the two players together in a decorated repeat.
const city = {
  id: 'city',
  title: 'The Draper’s Galliard',
  pulse: 0.249,
  meter: 6,
  chords: 'G Dm F C G Am D G C G Am D Em C D G G Dm F C G Am D G C G Am D Em C D G',
  air: [
    'G-BdBA A-F-DA c-AGFA G-E-CD',
    'D-GBAG E-AA-B A-^FG-A G--.DE',
    'G-ce-d B-G-DG A-ce-c d--A-^F',
    'G-B-e- d-c-BG A^FDE^FA G--.D-',
    'GABdBA A-FEDE F-AcAF GECD-E',
    'D-GBdB c-BAGE ^F-A^FDE G---AB',
    'c-egfe d-B-GD E-AcBA d-^f-dA',
    'B-e-dB c-AG-E D-^FA-^F G---..',
  ],
  lower: [
    'B,---D- F,-A,--. A,--G,F,- E-..G,-',
    'B,---D- C---A,- D--C-A, B,----.',
    'E-G-C- D--B,G,- C--E-A, ^F--D--',
    'E-D-B,- E-C-G,- D---C- B,-D---',
    'D---B,- A,-D-.. C--A,F,- G,---C-',
    'B,-D--B, A,-CE-C D---A,- B,-DG--',
    'E-G-AG B--GD- C--E-G ^F-A--^F',
    'G---D- E--C-G, A,--D-C B,---..',
  ],
  pick: ['0.32.4', '0.4.32', '0.31.2', '0.2.4.'],
}

// Two dotted beats per bar. A boatman's call is answered from the
// other bank. The oars fall silent under the last reply.
const river = {
  id: 'river',
  title: 'Two Oars to Bankside',
  pulse: 0.387,
  meter: 6,
  chords: 'Em D G Df Em A Bm B G D Em C Am Eg D B Em D G Df Em B Em E',
  air: [
    'E--B-G ^F---ED G--B-d A---.^F',
    'G-B-e- ^c-BA-E ^F---E^F ^D---..',
    'B--d-e ^f---ed e--B-G G---.E',
    'A--c-B G--E-B A-^Fd-A B---..',
    'E--B-G ^F--A-^F G-B-dB A---D^F',
    'G--^FEG ^F--^D-B, E----- E---..',
  ],
  lower: [
    '...G,-B, A,---^F,- B,---D- D--A,--',
    'B,---G,- A,-^C-E- D---B,- B,---..',
    'D--G-- A--^F-D E---B,- C-E-G-',
    'E--.CA, B,---E- D---^F- ^D--^F--',
    'B,--G,B,E A,---D- B,---G- ^F--D-A,',
    'B,--E-B, B,-^D-^F- G--B-- ^G---..',
  ],
  pick: ['013.42', '02.13.', '014.23', '0.324.'],
}

// Three beats of three. A flute above open strings, a bowed reply
// an octave below and a last short flight in the treble.
const fields = {
  id: 'fields',
  title: 'The Last Swallow',
  pulse: 0.267,
  meter: 9,
  chords: 'F C Dm Am Bb F C F Dm Bb C Fa Gm Dmf Gm C F C Dm Am Bb C Fc F',
  air: [
    'F--A-cA-G E--G--CDE F--A-GF-D E----.C--',
    'D-F_B--A-G A--c-AF-- G--E-DCD- F----..EG',
    'A--d--cAG F--_B--A-F G-ec--d-e c----.c-A',
    '_B--d-c_B-G A--FG-A-- _B-AG--D-F E----..CD',
    'F-FA-cAGA G-ED--CDE F--A-GF-D E----.E-A',
    '_B-Ad--c_BA G--E-DCE- F--A--G-- F-----...',
  ],
  lower: [
    'A,-----C-- G,--E----. A,--D--A,-- C---A,----',
    '_B,-----.C- C--A,--C-- E--C--G,-- A,----.C--',
    'F--A--D-- D--F----D C--E--G-- F--C--A,--',
    'G,--_B,--D-- A,---D--A,- D--_B,-G,_B,-- G,-----C--',
    'A,--C--D-C C----.G,-- A,--D----- C--A,----.',
    'D--F--D-F E--G--C-- C-----E-- A,-----...',
  ],
  pick: ['0..32.4.2', '01.3..2.1', '0.43..2.4', '0.21..3..'],
}

// Each mark is an eighth note. C is middle C, c the octave above,
// commas lower, ^ and _ sharpen and flatten, - extends and . rests.
function read(lines) {
  return lines
    .join(' ')
    .split(' ')
    .map((bar) => {
      const notes = []
      for (const [i, mark] of bar.match(/[_^]?[a-gA-G],?|[.-]/g).entries()) {
        if (mark === '-') notes[notes.length - 1].span++
        else if (mark !== '.') {
          const key = mark.match(/[a-gA-G]/)[0]
          const pitch =
            60 +
            'C D EF G A B'.indexOf(key.toUpperCase()) +
            (key === key.toLowerCase() ? 12 : 0) -
            (mark.endsWith(',') ? 12 : 0) +
            (mark.startsWith('^') ? 1 : mark.startsWith('_') ? -1 : 0)
          notes.push({ i, pitch, span: 1 })
        }
      }
      return notes
    })
}

function arrange(part) {
  const { id, title, meter, pulse } = part
  const chords = part.chords.split(' ').map((key) => voicings[key])
  const air = read(part.air),
    lower = read(part.lower)
  const bars = air.length,
    barSeconds = pulse * meter
  const dance = part === city
  const slow = part === home
  const water = part === river
  function playBar(out, samples, k, start) {
    const chord = chords[k]
    const turn = k % 8
    const section = Math.floor(k / 8)
    const last = k === bars - 1
    const swell = [0.98, 0.89, 1.04, 0.87, 1.09, 1, 0.94, 0.83][turn] * (last ? 0.85 : 1)
    const hit = (name, midi, beat, duration, volume, pan, bend = 0) => {
      play(out, samples, name, midi, start + beat * pulse, duration, volume * swell, pan, bend)
    }
    function sing(notes, instrument, level, pan, octave = 0) {
      const wind = instrument === 'flute',
        strings = instrument === 'zither' || instrument === 'harp'
      let prev
      for (const { i, pitch, span } of notes) {
        const step = pitch - prev
        const linked = wind && Math.abs(step) <= 3
        const stress = i === 0 ? 1.08 : span === 1 ? 0.83 : 1
        const ring = strings ? (slow ? 0.43 : 0.34) : wind ? 0.057 : 0.18
        hit(
          instrument,
          pitch + octave,
          i + 0.06,
          span * pulse + ring,
          level * stress,
          pan,
          linked ? -step * 12 : 0,
        )
        prev = pitch
      }
    }

    // Let the bowed bass cross the bar line. In the dance it plucks
    // against a light tabor instead, except under the final cadence.
    if (dance && !last) {
      hit('pizz', chord[0], 0, 1.09, 0.216, -0.09)
      if (turn !== 7) hit('pizz', chord[1], 4, 0.48, 0.112, -0.09)
      if (k >= 4 && turn !== 7) {
        hit('frame', turn % 2, 0, 1.28, 0.195, -0.24)
        hit('frame', 3 + (k % 2), turn === 6 ? 3 : 4, 0.49, 0.12, -0.24)
        if (turn === 3 || turn === 6) hit('frame', 2, 5, 0.29, 0.091, -0.22)
      }
    } else if (!slow || k >= 4) {
      hit('cello', chord[0], 0, barSeconds + 0.29, water ? 0.198 : 0.158, -0.15)
    }
    const fingers = part.pick[k % 4]
    const pluck = dance && section !== 1 ? 'zither' : 'harp'
    if (last) {
      for (const [i, pitch] of chord.entries()) hit('harp', pitch, i * 0.116, 2.36, 0.18 - i * 0.012, -0.29)
    } else {
      for (let i = 0; i < meter; i++) {
        if (fingers[i] === '.' || ((turn === 7 || k === bars - 2) && i > meter / 2)) continue
        const strong = i === 0
        const delay = i % 2 ? 0.039 : 0
        hit(
          pluck,
          chord[fingers[i]],
          i + delay,
          dance ? 0.61 : water ? 1.94 : 1.51,
          strong ? 0.18 : 0.119,
          -0.41,
        )
      }
    }

    if (slow) {
      const solo = k < 4 || k >= 20 ? 'harp' : k < 8 ? 'zither' : k < 16 ? 'violin' : 'flute'
      sing(air[k], solo, solo === 'harp' ? 0.296 : 0.216, 0.12)
      sing(lower[k], k < 4 ? 'zither' : 'viola', 0.142, 0.39)
      if (k >= 12 && k < 20) hit('zither', chord[4], 0.15, 1.82, 0.093, -0.13)
    } else if (dance) {
      const solo = section === 1 || (section === 2 && turn < 4) ? 'flute' : 'violin'
      sing(air[k], solo, solo === 'flute' ? 0.195 : 0.261, 0.16)
      sing(lower[k], section === 1 ? 'zither' : 'viola', section === 3 ? 0.185 : 0.125, -0.14)
      if (section === 3) sing(air[k].slice(0, 1), 'harp', 0.159, 0.45)
    } else if (water) {
      const horn = k < 4 || (k >= 16 && k < 20)
      sing(air[k], horn ? 'horn' : 'flute', horn ? 0.245 : 0.198, horn ? -0.24 : 0.26, horn ? -12 : 0)
      sing(lower[k], horn ? 'violin' : 'viola', horn ? 0.116 : 0.132, horn ? 0.41 : -0.11, horn ? 12 : 0)
      if (k >= 8 && k < 16) hit('violin', chord[4], 0.24, barSeconds + 0.21, 0.113, 0.47)
      if (k >= 16 && k < 20) sing(air[k], 'harp', 0.135, 0.38)
    } else {
      const low = k >= 8 && k < 16
      sing(air[k], low ? 'viola' : 'flute', low ? 0.255 : 0.209, 0.18, low ? -12 : 0)
      sing(lower[k], low ? 'harp' : 'viola', low ? 0.161 : 0.133, -0.25, low ? 12 : 0)
      if (low || (k >= 16 && k < 22)) hit('violin', chord[4], 0.13, barSeconds + 0.21, 0.107, 0.42)
      if (k % 4 === 3 && !last) hit('zither', chord[4] + 12, 6.16, 1.43, 0.097, 0.56)
    }
  }
  return { id, title, bars, barSeconds, playBar }
}
export const pieces = [home, city, river, fields].map(arrange)
