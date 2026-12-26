// Loads that can be shoved, tipped and rolled, for the front of a shop or
// for open ground. Each is a piece for london/loose.js:
//   { kind, r, h, tilt?, chock?, card?, tint?, fill?, yaw? }
// with, for setting it out, `across` or `along` for how it lies to the wall,
// `deep` where it stands out farther than its radius, `out` where it must
// stand just so far from the wall, and `turn` for one that faces a set way.
import { loose as cards } from '../things/catalogue.js'

const { floor, max, PI } = Math

// Belly radius and height in metres. Wine casks by the tun, beer and ale
// casks by the barrel (london/notes/loose-things.md).
export const casks = {
  firkin: [0.19, 0.5],
  kilderkin: [0.24, 0.62],
  barrel: [0.29, 0.78],
  hogshead: [0.34, 0.92],
  butt: [0.42, 1.18],
}
const tints = [0xffffff, 0xe8d8c0, 0xd8c8b0, 0xf4e6cc, 0xc8b8a0]

export function cask(size, r, extra = {}) {
  const [wide, high] = casks[size]
  const k = 0.96 + 0.08 * r()
  return { kind: 'cask', r: wide * k, h: high * k, card: cards[size], tint: tints[floor(r() * tints.length)], ...extra }
}
function lying(size, r) {
  const p = cask(size, r, { tilt: PI / 2, chock: true, across: true })
  return { ...p, deep: max(p.r, p.h * 0.46) }
}
export const pail = (r, full = 0.6) => ({ kind: 'pail', r: 0.17, h: 0.3, ...(r() < full ? { fill: 'water' } : r() < 0.3 ? { tilt: PI / 2 } : {}) })
export const barrow = (r) => ({ kind: 'barrow', r: 0.42, h: 0.6, yaw: r() * 6.28 })
const basket = (r) => ({ kind: 'basket', r: 0.24 + 0.03 * r(), h: 0.31, fill: 'apples' })
const crate = (r) => ({ kind: 'crate', r: 0.28 + 0.08 * r(), h: 0.5 + 0.2 * r() })
const bale = (r) => ({ kind: 'bale', r: 0.4 + 0.02 * r(), h: 0.58 + 0.04 * r() })
const tub = () => ({ kind: 'tub', r: 0.34, h: 0.4 })
const stool = (r) => ({ kind: 'stool', r: 0.2, h: 0.46, yaw: r() * 6.28 })
const billets = () => ({ kind: 'billets', r: 0.75, h: 0.9, deep: 0.8, turn: 0 })
const ladder = () => ({ kind: 'ladder', r: 0.3, h: 3.4, deep: 0.4, out: 0.86, turn: PI })
const faggot = () => ({ kind: 'faggot', r: 0.16, h: 1.0, tilt: PI / 2, along: true, deep: 0.5 })

// What stands at the door of each trade, and how often it does.
const trades = {
  tavern: [0.8, (r) => [cask(r() < 0.4 ? 'butt' : 'hogshead', r), cask('hogshead', r), ...(r() < 0.5 ? [lying('hogshead', r)] : [])]],
  inn: [0.8, (r) => [cask('barrel', r), cask('barrel', r), cask('kilderkin', r), cask('firkin', r)]],
  alehouse: [0.75, (r) => [cask('barrel', r), cask('kilderkin', r), ...(r() < 0.5 ? [stool(r)] : [cask('firkin', r)])]],
  baker: [0.6, () => [billets(), faggot(), faggot()]],
  fruit: [0.9, (r) => [basket(r), ...(r() < 0.6 ? [basket(r)] : [])]],
  grocer: [0.55, (r) => [crate(r), ...(r() < 0.5 ? [basket(r)] : [cask('firkin', r)])]],
  chandler: [0.55, (r) => [crate(r), crate(r)]],
  draper: [0.45, (r) => [bale(r), ...(r() < 0.5 ? [bale(r)] : [])]],
  fish: [0.6, (r) => [tub(), cask('firkin', r), ...(r() < 0.5 ? [pail(r, 1)] : [])]],
  butcher: [0.45, (r) => [tub(), pail(r, 0.3)]],
  tanner: [0.6, (r) => [tub(), bale(r)]],
  smith: [0.5, (r) => [pail(r, 1), stool(r)]],
  weaver: [0.4, (r) => [bale(r), stool(r)]],
  stationer: [0.35, (r) => [crate(r)]],
  quay: [0.6, (r) => [bale(r), bale(r), crate(r), cask('hogshead', r)]],
}
const like = {
  vintner: 'tavern', bakehouse: 'baker', fruiterer: 'fruit', haberdasher: 'draper', mercer: 'draper', cloth: 'draper',
  tailor: 'draper', broker: 'draper', meat: 'butcher', cook: 'butcher', leather: 'tanner', shoemaker: 'weaver',
  iron: 'smith', cutler: 'smith', founder: 'smith', ironmonger: 'smith', arrows: 'weaver', fletcher: 'weaver', potter: 'chandler',
}
const pick = (r, list) => list[floor(r() * list.length)]

// The loads at one house, often none.
export function wares(r, house, { wealth, rural }) {
  const key = house.water && house.front === 'house' ? 'quay' : house.front === 'tavern' ? 'tavern' : house.keeper ?? house.trade
  const [odds, make] = trades[key] ?? trades[like[key]] ?? []
  if (make) return r() < odds ? make(r) : []
  // A private house: a thing or two in use at the door, seldom at a rich one.
  if (r() > 0.42 - 0.3 * wealth + 0.15 * rural) return []
  return pick(r, [
    () => [stool(r)], () => [pail(r)], () => [pail(r), tub()], () => [barrow(r)], () => [cask('firkin', r)], () => [ladder()],
    ...(rural > 0.5 ? [() => [basket(r)], () => [tub(), pail(r)], () => [faggot(), faggot()]] : []),
  ])()
}
// What people have set down in open ground, to be fetched away.
export function load(r, { wealth, rural, stone }) {
  return pick(r, [
    () => cask('barrel', r), () => cask('kilderkin', r), () => pail(r), () => barrow(r), () => tub(), () => basket(r),
    ...(rural < 0.5 ? [() => crate(r), () => bale(r), () => cask('hogshead', r)] : [() => faggot(), () => basket(r), () => barrow(r)]),
    ...(stone ? [() => pail(r, 0.8), () => barrow(r)] : []),
    ...(wealth > 0.6 ? [() => crate(r)] : []),
  ])()
}
