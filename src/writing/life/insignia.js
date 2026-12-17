// Small ornaments for the satchel, drawn for this game.
const drawings = {
  eye: 'M2 16Q16-2 30 16 16 34 2 16ZM11 16a5 5 0 1 0 10 0 5 5 0 1 0-10 0Z',
  book: 'M7 25V7q0-3 4-3h14v20H10a3 3 0 0 0 0 6h16M11 5v19m4-14h7m-7 4h6m-4 11v5l2-1 2 1v-5M24 25v5',
  head: 'M2 19q2-4 6-5C10 5 24 4 27 17c6 3 0 7-5 7h-9Q2 24 2 19Zm5-4q8-2 19 1M5 21q13-5 23-2M14 9l-3 5m10-5 2 6',
  body: 'M8 7l5-2 3 3 4-3 5 2 4 6-4 3-3-4v10l3 5-7 1-2-3-2 3-7-1 3-5V12l-3 4-4-3Zm2 14h12M13 6l3 5 4-6M16 10v14M12 3h8',
  legs: 'M10 3h13l2 9-2 4-1 9 5 2v2h-8l-2-13h-2l-2 13H5v-2l5-2-1-9-2-4ZM9 7h15M9 16h6m2 0h6M13 7l-1 6m8-6 1 6',
  food: 'M16 11C1 4 4 24 11 28l5-1 5 1c7-5 10-24-5-17ZM16 14c1-5 1-10-4-12m5 8q1-7 9-7-2 7-9 7ZM8 15q-1 5 2 8',
  loaf: 'M2 21Q3 10 13 8c9-2 16 2 17 10l-1 5q-13 5-26 0Zm13-13-6 7m12-7-6 7m11-5-5 6M4 20q10 4 24-1',
  drink:
    'M6 7h16v20H6Zm16 5h4q5 0 2 7l-6 4M6 11h15m-15 12h16m-12-11v10m8-10v10m-4-10v10M7 7Q6 3 11 5q3-7 7-1 5-2 4 3',
  medicine: 'M12 3h8v4h-8Zm1 4v5q-6 3-6 9v6q9 4 18 0v-6q0-6-6-9V7M8 18h16M8 25h16m-9-4h2',
  leaf: 'M7 29Q15 14 26 4M9 23C2 17 12 8 26 4q0 16-14 19M16 15v-5m1 5h6m-11 4v-5',
  sun: 'M16 1v6m0 18v6M1 16h6m18 0h6M5 5l5 5m12 12 5 5M5 27l5-5M22 10l5-5M9 16a7 7 0 1 0 14 0 7 7 0 1 0-14 0',
  moon: 'M25 23A13 13 0 0 1 10 3a13.5 13.5 0 1 0 15 20ZM22 3l1.5 5L29 10l-5.5 1.5L22 17l-1-5-6-2 6-2Z',
  coin: 'M3 16a13 13 0 1 0 26 0 13 13 0 1 0-26 0Zm3 0a10 10 0 1 0 20 0 10 10 0 1 0-20 0Zm5-4 3 3 2-5 2 5 3-3-1 7h-8Zm2 10h6',
  bag: 'M6 12q-4 5-3 13 14 5 26 0l-2-13M4 9h24v8L16 21 4 17ZM11 9V6q5-4 10 0v3M14 17h4v6h-4Z',
  turn: 'M5 15C-5 5 32 3 29 13q-1 6-22 5m5-4-6 4 6 4M16 24v3',
  close: 'M8 8l16 16M24 8 8 24',
  sword: 'M3 29 26 4l3-1-1 5-15 15M5 17l10 10M5 25l2 2',
  heart: 'M16 28Q2 17 3 11q1-11 13-3 10-9 13 1 3 6-13 19Z',
  etiquette: 'M5 22 3 9l7 6 6-11 6 11 7-6-2 13ZM6 26h20M16 14v4',
}
export function icon(name) {
  return (
    '<svg class="life-mark" aria-hidden="true" viewBox="0 0 32 32"><path d="' +
    (drawings[name] || drawings.book) +
    '"/></svg>'
  )
}
export function stamp(item, id) {
  const mark =
    item.slot ||
    (['rosemary', 'lavender', 'tobacco'].includes(id)
      ? 'leaf'
      : ['loaf', 'cake', 'pie'].includes(id)
        ? 'loaf'
        : item.kind)
  return icon(mark)
}
export function compass() {
  let lines = ''
  for (let i = 0; i < 96; i++) {
    const strong = i % 12 === 0
    lines +=
      '<path transform="rotate(' +
      i * 3.75 +
      ')" d="M0 -' +
      (strong ? 90 : i % 3 === 0 ? 84 : 82) +
      'V-' +
      (strong ? 62 : i % 3 === 0 ? 70 : 77) +
      '"/>'
    if (strong)
      lines +=
        '<path transform="rotate(' + i * 3.75 + ')" fill="currentColor" d="M0 -95 2 -87 0 -82 -2 -87Z"/>'
  }
  return (
    '<svg class="life-rose" viewBox="-100 -100 200 200" aria-hidden="true"><circle r="79"/><circle r="74"/><circle r="67" stroke-dasharray="0.75 3"/>' +
    lines +
    '</svg>'
  )
}
