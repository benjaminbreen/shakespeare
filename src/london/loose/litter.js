// The small things underfoot: what a street of 1593 ate, broke and dropped.
// Each can be kicked along, picked up and thrown. litter(r, where) chooses
// one for a kind of ground:
//
//   'house'   at a house wall     'rich'    at a good door    'poor'   in a back lane
//   'street'  the open street     'books'   a bookshop        'stone'  by a church
//   'stable'  where horses stand  'midden'  a dungheap        'village', 'farm'
//   'market', 'fish', 'flesh'     by what is sold there
//
// The odds are a judgement. Oyster shells, bones and broken pots are what
// digs in London turn up in every street of the time.
import { loose as cards } from '../../things/catalogue.js'

const things = {
  core: { r: 0.03, h: 0.05, card: cards.core },
  shell: { r: 0.045, h: 0.02, card: cards.shell },
  bone: { r: 0.05, h: 0.03, card: cards.bone },
  crock: { r: 0.055, h: 0.03, card: cards.crock },
  leaf: { r: 0.07, h: 0.03, card: cards.leaf },
  cabbage: { r: 0.09, h: 0.18, card: cards.cabbage },
  turnip: { r: 0.045, h: 0.09, card: cards.turnip },
  scrap: { r: 0.07, h: 0.012, card: cards.scrap },
  shoe: { r: 0.07, h: 0.07, card: cards.shoe },
  stone: { r: 0.05, h: 0.07, card: cards.stone },
}
const odds = {
  rich: [['core', 3], ['shell', 3], ['stone', 2], ['crock', 1], ['scrap', 1], ['leaf', 1]],
  poor: [['shell', 5], ['bone', 5], ['crock', 5], ['leaf', 4], ['shoe', 2], ['turnip', 1], ['core', 2], ['stone', 3]],
  village: [['stone', 6], ['turnip', 2], ['leaf', 3], ['core', 3], ['crock', 2], ['bone', 1]],
  farm: [['turnip', 4], ['leaf', 4], ['stone', 3], ['cabbage', 1], ['bone', 1], ['crock', 1]],
  market: [['leaf', 6], ['cabbage', 2], ['turnip', 3], ['core', 4], ['shell', 3], ['bone', 1]],
  fish: [['shell', 8], ['bone', 2], ['crock', 1], ['stone', 1]],
  flesh: [['bone', 8], ['leaf', 1], ['shell', 1], ['stone', 1]],
  house: [['shell', 5], ['bone', 3], ['crock', 4], ['core', 3], ['leaf', 3], ['shoe', 1], ['turnip', 1], ['stone', 2]],
  street: [['shell', 4], ['core', 4], ['leaf', 3], ['bone', 2], ['crock', 3], ['stone', 4], ['turnip', 1], ['cabbage', 1]],
  books: [['scrap', 6], ['core', 4], ['shell', 2], ['stone', 2], ['crock', 1]],
  stone: [['stone', 6], ['shell', 2], ['bone', 2], ['core', 2], ['crock', 2]],
  stable: [['stone', 3], ['turnip', 2], ['leaf', 2], ['core', 2]],
  midden: [['leaf', 6], ['bone', 4], ['shell', 4], ['core', 4], ['turnip', 3], ['cabbage', 2], ['crock', 3], ['shoe', 1]],
}
export function litter(r, where = 'street') {
  const list = odds[where]
  let left = r() * list.reduce((sum, [, n]) => sum + n, 0)
  const kind = list.find(([, n]) => (left -= n) < 0)?.[0] ?? list[0][0]
  const size = 0.85 + 0.4 * r()
  const { r: wide, h, card } = things[kind]
  return { kind, size, r: wide * size, h: h * size, card, yaw: r() * 6.28, tint: r() < 0.5 ? 0xffffff : 0xd9cdb8 }
}
