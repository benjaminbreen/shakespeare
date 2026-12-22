// Repertoire Will can learn. No audio context is needed to read a save,
// compute rehearsal timings or remember an air with the sound turned off.
import { airs, notes } from './airs.js'

export const tunes = [
  {
    id: 'pawn', title: 'A King in Pawn', source: 'Ned and Rose, Cheapside',
    description: 'The king sells his clothes a piece at a time. An original song for the two ballad singers.',
  },
  {
    id: 'penny', title: 'A Penny for the Crossing', source: 'The waterman’s wherry',
    description: 'A call across the water and an answer on the return stroke. Written for this game.',
  },
  {
    id: 'ordinary', title: 'The Ordinary', source: 'The Crow, Bankside',
    description: 'A tune for a dance between the tables. Written for this game.',
  },
  {
    id: 'casement', title: 'The Green Casement', source: 'Will’s room, St Helen’s',
    description: 'The opening strain of the game’s air for the window over the close.',
  },
  {
    id: 'fourth', title: 'The Fourth Part Denied', source: 'Ruth Saye, Windsor',
    description: 'Her father’s players leave out the high part. Ruth whistles it once. An invented family and air.',
  },
  {
    id: 'carman', title: 'The Carman’s Whistle', source: 'Ned Bell, Paul’s Head',
    description: 'William Byrd set this tune for keys in My Ladye Nevells Booke (1591). The first strain is adapted here for an invented player.',
  },
  {
    id: 'greensleeves', title: 'Greensleeves', source: 'A ballad from Ruth’s stall',
    description: 'A ballad of Lady Greensleeves was registered in 1580. Early settings survive in lute books, including William Ballet’s. Will’s version and the pairing with this sheet are imagined.',
  },
]

const songs = {
  ...airs,
  pawn: {
    meter: 11, pulse: .316, melody: notes('DGAcBGAGED. DEGABcdcAG. GAcAGEDCD-.'),
    bass: notes('D,,G,,D,,'), phrases: 3,
  },
  casement: {
    meter: 8, pulse: .341, melody: notes('A--F-ED- E---.EG- F--DE-F- C----.CD'),
    bass: notes('D,,C,_B,,A,,'),
  },
  // G pickup, then the first line of the tune in six, with a short turn on A.
  carman: {
    meter: 12, pulse: .201,
    melody: notes('..........G- c---c-B---G- A---A-G----- c---c-B---G- A--GA-G-----'),
    bass: notes('.C,D,,A,,D,,'), pickup: 10,
  },
  greensleeves: {
    meter: 6, pulse: .26,
    melody: notes('.....A c--d-e ^f-e-d- B--G-A B--c-B A--^G-A B--E-^F ^G--AB- E----.'),
    bass: notes('.A,,D,,G,,G,,A,,E,,E,,E,,'), pickup: 5,
  },
}

export function tunePhrases(id) {
  if (!Object.hasOwn(songs, id)) return []
  const song = songs[id]
  const count = song.phrases || 2
  const start = song.pickup ? song.meter : 0
  const step = (song.melody.length - start) / count
  return Array.from({ length: count }, (_, i) =>
    song.melody.slice(i ? start + i * step : 0, start + (i + 1) * step).filter(Boolean).length)
}

export function partFor(id, style = 'air') {
  if (!Object.hasOwn(songs, id)) return null
  const song = songs[id]
  const { melody, meter, pickup = 0 } = song
  const pulse = song.pulse * (style === 'dance' ? .73 : style === 'entrance' ? .86 : 1)
  const end = style === 'entrance' ? Math.min(melody.length, pickup + 14) : melody.length
  return { ...song, pulse, end, duration: (end - pickup) * pulse + .43 }
}

export function tuneDuration(id, style) {
  return partFor(id, style)?.duration ?? 0
}
