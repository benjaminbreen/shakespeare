// One mark per eighth note. C is middle C, c the octave above, commas
// lower, ^ and _ sharpen and flatten, - holds (null), . rests (zero).
export function notes(bar) {
  return bar.match(/[_^]?[a-gA-G],*|[.-]/g).map((mark) => {
    if (mark === '-') return null
    if (mark === '.') return 0
    const key = mark.match(/[a-gA-G]/)[0]
    return (
      60 +
      'C D EF G A B'.indexOf(key.toUpperCase()) +
      (key === key.toLowerCase() ? 12 : 0) -
      (mark.length - mark.indexOf(key) - 1) * 12 +
      (mark.startsWith('^') ? 1 : mark.startsWith('_') ? -1 : 0)
    )
  })
}

// Give Will the same eight bars the musicians play. A singer can take
// either four-bar phrase alone or put new words to the whole strain.
function air(pulse, treble, bass) {
  return { pulse, meter: 6, melody: treble.split(' ').flatMap(notes), bass: notes(bass) }
}

export const airs = {
  fourth: air(
    0.324,
    'A--d-c _B-A-G- F--GFE E---.. F-AG-A c--_BAG F-ED^C- D----.',
    'D,,G,,D,,A,,F,,C,,A,,D,,',
  ),
  penny: air(
    0.296,
    'D--^FA- d--A-^F G-B-A^F E---.. D-^FA-d B--A^FE D-G-^FE D---..',
    'D,,D,,G,,A,,D,,G,,A,,D,,',
  ),
  ordinary: air(0.211, 'GABd-B c-BAGE D-GBAG A--.GA B-cdBG Ec-GEC D-GA^FA G--G-.', 'G,,C,G,,D,,G,,C,D,,G,,'),
}

// Schedule one attack for a held note, irrespective of the number of marks.
export function read(lines) {
  const bars = Array.isArray(lines) ? lines.join(' ').split(' ') : lines.split(' ')
  return bars.map((bar) => events(notes(bar)))
}

export function events(marks) {
  const attacks = []
  for (const [i, pitch] of marks.entries()) {
    if (pitch === null) attacks[attacks.length - 1].span++
    else if (pitch) attacks.push({ i, pitch, span: 1 })
  }
  return attacks
}
