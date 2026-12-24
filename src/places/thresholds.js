// A house keeps its identity when its street mesh is replaced. Only a
// broken latch is saved. The layout is a property of the address.
import { rng } from '../motion.js'

const names = {
  house: 'Private house', inn: 'Alehouse', goldsmith: 'Goldsmith’s shop',
  fruit: 'Fruiterer’s shop', fish: 'Fishmonger’s shop', cloth: 'Draper’s shop',
  bakehouse: 'Bakehouse', stationer: 'Stationer’s shop', mercer: 'Mercer’s shop',
  weaver: 'Weaver’s workshop', grocer: 'Grocer’s shop', potter: 'Potter’s workshop',
}

// Match the sign, the window display and the work that goes on inside.
export function occupancy(design, device) {
  if (design.trade === 'stationer') return 'stationer'
  if (device != null) return ['stationer', 'mercer', 'weaver', 'fish', 'inn', 'bakehouse', 'inn', 'goldsmith'][device]
  if (design.district === 'village') return 'house'
  return design.trade || 'house'
}

export function address(o) {
  const r = rng(o.seed ^ 0x13eb35)
  r()
  const roll = r()
  const home = o.trade === 'house'
  const pub = o.trade === 'inn'
  return {
    ...o,
    name: o.name || names[o.trade],
    key: o.trade,
    // Game hours. Bakers start with the market bell.
    opens: home ? 0 : pub ? 6 : o.trade === 'bakehouse' ? 6 : 7,
    closes: home ? 24 : pub ? 24 : 18,
    // By day half the homes are on the latch, and more than half the shops
    // stand open to the street.
    latch: home ? (roll < 0.5 ? 'locked' : roll < 0.93 ? 'shut' : 'open') :
      pub || roll < 0.58 ? 'open' : 'shut',
  }
}

export function access(q, hour) {
  if (q.broken) return 'broken'
  if (hour < q.opens || hour >= q.closes) return 'locked'
  if (q.unlatched) return 'open'
  // Every household bolts its door at night.
  if (q.trade === 'house' && (hour < 5 || hour >= 21)) return 'locked'
  return q.latch
}

// Test the moving shaft or barrel against the door slab in house coordinates.
// A hit on the adjacent shutter or over the lintel must leave the latch alone.
export function strikes(q, a, b, radius) {
  const z0 = a.z + 0.09, z1 = b.z + 0.09
  const t = z0 === z1 ? 0 : Math.max(0, Math.min(1, z0 / (z0 - z1)))
  return Math.abs(z0 + t * (z1 - z0)) <= radius + 0.1 &&
    Math.abs(a.x + t * (b.x - a.x) - q.doorX) < q.doorWidth / 2 + radius * 0.45 &&
    Math.min(a.y, b.y) <= q.doorHeight + radius && Math.max(a.y, b.y) >= 0 &&
    a.y + t * (b.y - a.y) < q.doorHeight + radius
}
