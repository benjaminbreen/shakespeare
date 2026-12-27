// Which book a given book in the world is. Each shelf space draws one title
// from the list by its place, so the same book stays in the same spot, and
// by its height, so a tall spine is a folio and a small one an octavo.
import list from './booklist.js'
import { register } from '../world/registry.js'

// Each edition has one id, `book:<id>`, that a stall's stock, a pointer
// note and a save can all use for the same book.
for (const book of list) register('book', book.id, book)

const made = new Map()
const title = (s) => s.charAt(0).toUpperCase() + s.slice(1)
// The title as the title page spells it, cut to a line or two.
const spelt = (s) => {
  if (s.length <= 92) return s
  const cut = s.slice(0, 92)
  return cut.slice(0, cut.lastIndexOf(' ')).replace(/[ ,;:.…]+$/, '') + ' …'
}

// The note the pointer shows for one title.
export function card(book) {
  if (!made.has(book.id)) {
    const where = [book.place, book.year].filter(Boolean).join(', ')
    made.set(book.id, {
      kind: (book.format === 'broadside' ? ['Broadside ballad', where] : ['Book', book.format, where]).filter(Boolean).join(' · '),
      name: book.title,
      also: book.original && book.original !== book.title ? spelt(book.original) : '',
      by: [book.author, book.printer, book.stc].filter(Boolean).join('. ') + '.',
      note: book.note,
      link: book.scan,
      linkText: (book.scanKind === 'transcription' ? 'Read the text · ' : 'See the pages · ') + (book.scanHolder || 'scan'),
      book,
    })
  }
  return made.get(book.id)
}
const sizes = { folio: 3, quarto: 2, octavo: 1, duodecimo: 0, sextodecimo: 0, broadside: 2 }
// height is the height of the drawn book in metres. where is the kind of
// place: stall, room, church, school, kitchen or street.
export function bookFor(seed, height = 0.22, where = 'stall') {
  const size = height > 0.265 ? 3 : height > 0.21 ? 2 : height > 0.175 ? 1 : 0
  const suits = (b) => b.format !== 'broadside' && (!b.where || b.where.includes(where))
  let shelf = list.filter((b) => suits(b) && (sizes[b.format] ?? 2) === size)
  if (shelf.length < 3) shelf = list.filter((b) => suits(b) && Math.abs((sizes[b.format] ?? 2) - size) <= 1)
  if (!shelf.length) shelf = list
  const v = Math.sin(seed * 12.9898 + 78.233) * 43758.5453
  return card(shelf[Math.floor((v - Math.floor(v)) * shelf.length)])
}
export const byId = (id) => {
  const book = list.find((b) => b.id === id)
  return book ? card(book) : null
}
export const titles = () => list.map((b) => title(b.title))

// Books for a shop to sell, for stock() to label what it draws (stock.js).
// `box` is the room the drawn book takes, and its longest side is its height.
export const printed = (seed, { w, h, d }) => bookFor(seed, Math.max(w, h, d), 'stall')
// The same book as a pile of folded sheets, and its title page put up on a
// post to say that it may be had.
const states = new Map()
const as = (book, state, kind) => {
  const key = book.book.id + ':' + state
  if (!states.has(key)) states.set(key, Object.assign(Object.create(book), { state, kind: book.kind.replace(/^Book/, kind) }))
  return states.get(key)
}
export const unbound = (seed, { w, h, d }) => as(bookFor(seed, Math.max(w, d), 'stall'), 'sheets', 'Book in sheets')
export const bill = (seed) => as(bookFor(seed, 0.23, 'stall'), 'bill', 'Title page')
// A ballad on a stall or a post, one of those in the list. It is a single
// sheet, so it is never on a shelf among the books.
const ballads = list.filter((b) => b.format === 'broadside')
export const ballad = (seed) => {
  const v = Math.sin(seed * 12.9898 + 78.233) * 43758.5453
  return card(ballads[Math.floor((v - Math.floor(v)) * ballads.length)])
}
