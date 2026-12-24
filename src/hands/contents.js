// What may be nailed up in a crate in October 1593, and where.
//
//   where   how likely it is by the river, among shops, among the
//           bookshops of Paul's, and on the Bankside by the playhouses
//   clue    what can be told from outside, before it is opened
//   top     what is seen as soon as the lid is off
//   owner   what the one minding it says
//   one     a thing small enough to carry off: its name, its worth in pence
//           (`kind` is how the thief's code draws and speaks of it)
//   spill   what rolls out if the crate is broken: shapes from
//           src/town/drop-shapes.js
//   play    something to do with it besides look and take
//   look    the subject in src/ideas/looks-crates.js
//
// Sources and guesses are in src/hands/README.md.
export const contents = {
  oranges: {
    name: 'Oranges', where: [4, 3, 0, 1], look: 'crateOranges',
    clue: 'It smells of oranges, even shut.',
    top: 'Packed in bay leaves, as they left Seville.',
    owner: 'Four hundred in there, and I have counted them.',
    one: { label: 'orange', a: 'an', pence: 1, count: 6 }, spill: ['orange', 7],
  },
  sugar: {
    name: 'Sugar', where: [2, 3, 0, 0], look: 'crateSugar',
    clue: 'Ants go in at one corner, and come out slowly.',
    top: 'Refined in London, and dearer by the pound than any meat.',
    owner: 'Look, but do not breathe on it.',
    one: { label: 'loaf of sugar', pence: 18, count: 2 }, spill: ['shard:sugar', 6],
  },
  glasses: {
    name: 'Looking-glasses', where: [2, 3, 1, 0], look: 'crateGlasses',
    clue: 'It clinks if it is leaned on.',
    top: 'Venice glass, bedded in straw.',
    owner: 'If you break one, you have bought it.',
    one: { label: 'looking-glass', pence: 8, count: 2 }, spill: ['shard:glass', 7],
  },
  spectacles: {
    name: 'Spectacles', where: [2, 1, 4, 0], look: 'crateSpectacles',
    clue: 'It rattles, lightly, like a drawer of spoons.',
    top: 'From the Low Countries, by the gross.',
    owner: 'Try a pair, if you can find your nose.',
    one: { label: 'pair of spectacles', pence: 4, count: 3 },
  },
  tennis: {
    name: 'Tennis balls', where: [1, 2, 1, 1], look: 'crateTennis',
    clue: 'Something rolls about inside when it is pushed.',
    top: 'White leather, sewn in quarters.',
    owner: 'For the tennis courts. The gentlemen lose them over walls.',
    one: { label: 'tennis ball', pence: 1, count: 5 }, spill: ['tennis', 8], play: 'throw',
  },
  dolls: {
    name: 'Dolls', where: [3, 2, 1, 1], look: 'crateDolls',
    clue: 'Light, for its size. Something wooden knocks inside.',
    top: 'Flanders babies, the toymen call them.',
    owner: 'They were for Bartholomew Fair. There was hardly a fair.',
    one: { label: 'doll', pence: 3, count: 2 },
  },
  sheets: {
    name: 'Venus and Adonis', where: [0, 0, 7, 1], look: 'crateSheets',
    clue: 'Heavier than it looks. It smells of ink.',
    top: 'Loose sheets from Richard Field’s press, not yet sewn.',
    owner: 'Verses. They go to the White Greyhound.',
    one: { label: 'copy of your own book', pence: 6, count: 3 }, spill: ['sheet', 9],
  },
  lion: {
    name: 'A lion', where: [0, 0, 0, 6], look: 'crateLion',
    clue: 'It smells of glue, dust and old fur.',
    top: 'Players’ stuff, put by until the playhouses open.',
    owner: 'Some player left it for a debt.',
    play: 'roar',
  },
  cards: {
    name: 'Playing cards', where: [2, 2, 1, 2], look: 'crateCards',
    clue: 'Packed so tight that nothing stirs.',
    top: 'French cards, from Rouen. Master Bowes has the patent, and would like to know of them.',
    owner: 'You have not seen these.',
    one: { label: 'pack of cards', pence: 6, count: 3 }, spill: ['card', 12],
  },
  kittens: {
    name: 'Kittens', where: [1, 1, 1, 2], look: 'crateKittens',
    clue: 'Something in there said “mew”.',
    top: 'Somebody’s cat has made use of the straw.',
    owner: 'So that is where she went.',
    play: 'stroke',
  },
  straw: {
    name: 'Straw', where: [1, 1, 1, 1], look: 'crateStraw',
    clue: 'It weighs next to nothing.',
    top: 'Only straw.',
    owner: 'Well. I paid for that.',
  },
}
export const quarters = ['quay', 'shops', 'books', 'plays']
// The quarter by the name of the nearest street, or the place.
export function quarterOf(place, street = '') {
  if (/Paul|Paternoster|Ave Maria|Creed Lane|Amen/i.test(street)) return 2
  if (/quay|Wharf|Thames Street|Billingsgate|Custom|Galley|Hythe|Hithe|Stairs/i.test(street)) return 0
  return place === 'bank' ? 3 : 1
}

// A steady draw between 0 and 1 for a crate and a day.
export function draw(text) {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  h ^= h >>> 15
  h = Math.imul(h, 2246822519)
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296
}
// What is in this crate today. What he has not seen before comes a good
// deal more often than what he has.
export function choose(id, day, quarter, seen = {}, taken = new Set()) {
  const list = Object.entries(contents).map(([key, c]) => [key, c.where[quarter] * (seen[key] ? 0.25 : 1) * (taken.has(key) ? 0.15 : 1)])
  let at = draw(id + '/' + day) * list.reduce((n, [, w]) => n + w, 0)
  for (const [key, w] of list) if ((at -= w) < 0) return key
  return 'straw'
}
