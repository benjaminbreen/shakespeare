// Where loose things stand on the surveyed streets. Everything here is
// decided from the plan and each lot's own seed, so a piece has the same
// place and the same id on every visit.
//
// A piece is { id, kind, x, z, r, h, axis?, tilt?, chock?, card?, tint?,
// fill? } in the quarter's axes. Statics (a ladder, a stack of billets)
// have kind 'ladder' or 'billets' and stay where they are put.
import { doorway } from '../../places/building.js'
import { rng } from '../../world/random.js'
import { loose as cards } from '../../things/catalogue.js'
import { litter } from './litter.js'

const { abs, hypot, sin, cos, atan2, PI, floor, min, max } = Math

// Belly radius and height in metres. Wine casks by the tun, beer and ale
// casks by the barrel (notes/loose-things.md).
export const casks = {
  firkin: [0.19, 0.5],
  kilderkin: [0.24, 0.62],
  barrel: [0.29, 0.78],
  hogshead: [0.34, 0.92],
  butt: [0.42, 1.18],
}
const caskTints = [0xffffff, 0xe8d8c0, 0xd8c8b0, 0xf4e6cc, 0xc8b8a0]

// The shop trades that show goods in the street, with how often a shop
// front has each.
const trades = [
  ['vintner', 0.05], ['cooper', 0.045], ['brewer', 0.045], ['fruiterer', 0.05],
  ['woodmonger', 0.035], ['chandler', 0.045],
]

export const why = {}
const no = (k) => (why[k] = (why[k] ?? 0) + 1)
const fits = {
  inn: 'brewer', alehouse: 'brewer', tavern: 'vintner', bakehouse: 'woodmonger',
  grocer: 'fruiterer', fruiterer: 'fruiterer', cooper: 'cooper', brewer: 'brewer', vintner: 'vintner', chandler: 'chandler',
}
export function cellPieces(cell, ctx, ground, extra = []) {
  const { plan, solid } = ctx
  const out = []
  const taken = []
  const posts = ground.posts(cell)
  const clear = (x, z, r) =>
    !plan.obstruction(x, z, r + 0.05) && !solid(x, z, r + 0.05) &&
    !taken.some((q) => hypot(q.x - x, q.z - z) < q.r + r + 0.25) &&
    !posts.some((q) => hypot(q.x - x, q.z - z) < r + 0.32) &&
    !extra.some((q) => hypot(q.x - x, q.z - z) < (q.r ?? 2) + r)
  // The cartway and the kennel stay open.
  function inLane(x, z, r) {
    const at = ground.street(x, z)
    if (!at) return false
    const { s, off } = at
    for (const k of s.lanes) if (abs(off - k) < s.half + r + 0.15) return false
    const cart = s.w >= 7.5 ? s.w / 2 - 2.4 : s.w >= 5.8 ? 1.3 : 0.85
    return abs(off) - r >= cart
  }
  // What the households drop, before a door in three.
  let dropped = 0
  function strew(lot) {
    const R = rng(lot.seed ^ 0x11773e)
    if (dropped > 9 || R() > 0.36) return
    const c = cos(lot.angle), s = sin(lot.angle)
    for (let i = 0; i < 1 + floor(R() * 2.4); i++) {
      const u = (R() - 0.5) * lot.width, v = lot.depth / 2 + 0.5 + 2 * R() * R()
      const x = lot.x + c * u + s * v, z = lot.z - s * u + c * v
      if (!ground.street(x, z) || !clear(x, z, 0.08)) continue
      out.push({ ...litter(R, 'house'), id: 'loose/' + lot.seed + '/litter' + i, x, z })
      dropped++
    }
  }
  for (const lot of cell.lots) strew(lot)
  const small = out.length
  for (const lot of cell.lots) {
    const R = rng(lot.seed ^ 0x6c0f5e)
    const c = cos(lot.angle), s = sin(lot.angle)
    const at = (u, v) => [lot.x + c * u + s * v, lot.z - s * u + c * v]
    const front = lot.depth / 2
    const street = ground.street(...at(0, front + 1.2))
    if (!street || street.s.w < 4.5) {
      no(street ? 'narrow' : 'nostreet')
      continue
    }
    const door = doorway(lot.model)
    const shop = door.shop
    const roll = R()
    let trade = 'house', sum = 0
    const known = lot.model.trade
    if (lot.model.waterside) trade = roll < 0.42 ? 'quay' : 'house'
    // A shop that already shows its trade gets the loads that go with it.
    else if (fits[known]) trade = fits[known]
    else if (known === 'house') trade = 'house'
    else if (shop)
      for (const [name, p] of trades) {
        sum += p
        if (roll < sum) {
          trade = name
          break
        }
      }
    const list = goodsOf(trade, R, street, lot)
    if (!list.length) continue
    // Spots along the front, either side of the door and clear of it.
    let k = 0
    const half = lot.width / 2
    for (const g of list) {
      const r = g.r
      let placed = false
      for (let attempt = 0; attempt < 6 && !placed; attempt++) {
        const side = (attempt + (R() < 0.5 ? 0 : 1)) % 2 ? 1 : -1
        const lo = side > 0 ? door.x + door.w / 2 + 0.6 + r : -half + 0.35 + r
        const hi = side > 0 ? half - 0.35 - r : door.x - door.w / 2 - 0.6 - r
        if (hi < lo) continue
        const u = lo + (hi - lo) * R()
        // Beyond the strip that dressing.js uses at the wall.
        let v = front + (g.wall ?? 0.95) + (g.depth ?? r)
        let [x, z] = at(u, v)
        // On a wide street the kennels run near the houses: stand the
        // thing on the far side of the kennel, short of the cartway.
        if (g.kind !== 'ladder' && !inLane(x, z, g.reach ?? r)) {
          const q = ground.street(x, z)
          const k = q?.s.lanes.find((k) => Math.sign(k) === Math.sign(q.off) && abs(k) < abs(q.off) + 0.6)
          if (k !== undefined && !g.wall) {
            v += abs(q.off) - (abs(k) - q.s.half - 0.2 - (g.reach ?? r))
            ;[x, z] = at(u, v)
          }
        }
        if (g.kind !== 'ladder' && !inLane(x, z, g.reach ?? r)) {
          no('lane')
          continue
        }
        if (!clear(x, z, g.reach ?? r)) {
          no('clear')
          continue
        }
        const piece = { ...g, id: 'loose/' + lot.seed + '/' + k++, x, z }
        if (g.across) piece.axis = lot.angle
        else if (g.along) piece.axis = lot.angle + PI / 2
        if (g.face) piece.yaw = lot.angle + g.face
        delete piece.across
        delete piece.along
        delete piece.face
        delete piece.wall
        delete piece.depth
        delete piece.reach
        out.push(piece)
        taken.push({ x, z, r: g.reach ?? r })
        placed = true
      }
    }
    if (out.length - small >= 12) break
  }
  return out
}

export function cask(size, R, extra = {}) {
  const [r, h] = casks[size]
  const k = 0.96 + 0.08 * R()
  return { kind: 'cask', r: r * k, h: h * k, card: cards[size], tint: caskTints[floor(R() * caskTints.length)], ...extra }
}
function lying(size, R) {
  const p = cask(size, R, { tilt: PI / 2, chock: true, across: true })
  p.depth = p.h / 2
  p.reach = max(p.r, p.h * 0.46)
  return p
}

// What stands at the door of each trade.
function goodsOf(trade, R, street, lot) {
  const list = []
  switch (trade) {
    case 'vintner':
      list.push(cask(R() < 0.4 ? 'butt' : 'hogshead', R), cask('hogshead', R))
      if (R() < 0.5) list.push(lying('hogshead', R))
      break
    case 'cooper':
      list.push(cask(['barrel', 'kilderkin', 'hogshead'][floor(R() * 3)], R), cask('firkin', R), cask('kilderkin', R))
      list.push(R() < 0.5 ? { kind: 'tub', r: 0.36, h: 0.42 } : lying('barrel', R))
      break
    case 'brewer':
      list.push(cask('barrel', R), cask('barrel', R), cask('kilderkin', R), cask('firkin', R))
      break
    case 'fruiterer':
      list.push({ kind: 'basket', r: 0.27, h: 0.32, fill: 'apples' })
      if (R() < 0.6) list.push({ kind: 'basket', r: 0.24, h: 0.3, fill: 'apples' })
      break
    case 'woodmonger':
      list.push({ kind: 'billets', r: 0.75, h: 0.9, wall: 0.95, depth: 0.35, reach: 0.8, face: 0 })
      for (let i = 0; i < 2; i++) list.push({ kind: 'faggot', r: 0.16, h: 1.0, tilt: PI / 2, along: true, depth: 0.25, reach: 0.5 })
      break
    case 'chandler':
      list.push({ kind: 'crate', r: 0.3 + 0.06 * R(), h: 0.55 + 0.2 * R() }, { kind: 'crate', r: 0.28, h: 0.5 })
      break
    case 'quay':
      list.push({ kind: 'bale', r: 0.42, h: 0.62 }, { kind: 'bale', r: 0.4, h: 0.58 })
      list.push({ kind: 'crate', r: 0.36, h: 0.7 }, cask('hogshead', R))
      if (R() < 0.5) list.push({ kind: 'billets', r: 0.75, h: 0.9, wall: 0.95, depth: 0.35, reach: 0.8, face: 0 })
      break
    default: {
      const r = R()
      if (r < 0.1) list.push({ kind: 'stool', r: 0.2, h: 0.46, face: 0.3 })
      else if (r < 0.17) list.push({ kind: 'pail', r: 0.17, h: 0.3, fill: 'water' })
      else if (r < 0.2) list.push({ kind: 'tub', r: 0.34, h: 0.4 })
      else if (r < 0.23) list.push({ kind: 'ladder', r: 0.3, h: 3.4, wall: 0.86, depth: 0, reach: 0.4, face: PI })
      else if (r < 0.25) list.push({ kind: 'barrow', r: 0.42, h: 0.6, face: PI / 2 })
      else if (r < 0.3) list.push(cask('firkin', R))
    }
  }
  void lot
  return list
}

// A clear rectangle of open ground near a point, for an alley or a skittle
// ground: off the street, clear of houses and fences, and walkable.
export function findGround(ctx, ground, ax, az, length, width, walkable, reach = 45) {
  const { plan, solid } = ctx
  const fits = (x, z, a) => {
    const dx = sin(a), dz = cos(a)
    for (let u = -length / 2 - 0.5; u <= length / 2 + 0.5; u += 1)
      for (let v = -width / 2 - 0.5; v <= width / 2 + 0.5; v += 1) {
        const px = x + dx * u - dz * v, pz = z + dz * u + dx * v
        if (plan.obstruction(px, pz, 0.3) || solid(px, pz, 0.3) || plan.street(px, pz, 0.4)) return false
        if (!walkable(px, pz)) return false
      }
    return true
  }
  for (let ring = 0; ring <= reach; ring += 2)
    for (let i = 0; i < max(1, floor(ring * 1.5)); i++) {
      const t = (i / max(1, floor(ring * 1.5))) * 2 * PI
      const x = ax + ring * cos(t), z = az + ring * sin(t)
      // Lie along the nearest street, which is how alleys were laid.
      const at = ground.street(x, z) ?? nearestStreet(ground, x, z)
      const a = at ? atan2(at.s.dx, at.s.dz) : 0
      for (const turn of [0, PI / 2]) if (fits(x, z, a + turn)) return { x, z, a: a + turn }
    }
  return null
}
function nearestStreet(ground, x, z) {
  for (let d = 2; d <= 16; d += 2)
    for (const [u, v] of [[d, 0], [-d, 0], [0, d], [0, -d]]) {
      const at = ground.street(x + u, z + v)
      if (at) return at
    }
  return null
}

// A point on a named street, `t` of the way along its line, set in from
// the edge by `inset` metres on side ±1.
// Where a street is in several pieces, the longest. With `height`, the
// line runs from its higher end.
export function onStreet(plan, name, t, side, inset, height) {
  const roads = plan.roads.filter((r) => r.name === name)
  if (!roads.length) return null
  const length = (r) => r.points.reduce((n, p, i) => (i ? n + hypot(p[0] - r.points[i - 1][0], p[1] - r.points[i - 1][1]) : 0), 0)
  const drop = (r) => abs(height(...r.points[0]) - height(...r.points.at(-1)))
  const road = roads.sort((a, b) => (height ? drop(b) - drop(a) : length(b) - length(a)))[0]
  let pts = road.points
  if (height && height(...pts.at(-1)) > height(...pts[0])) pts = pts.slice().reverse()
  let total = 0
  for (let i = 1; i < pts.length; i++) total += hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])
  let left = total * t
  for (let i = 1; i < pts.length; i++) {
    const [x, z] = pts[i - 1], [X, Z] = pts[i]
    const len = hypot(X - x, Z - z)
    if (left <= len || i === pts.length - 1) {
      const u = min(1, left / len), dx = (X - x) / len, dz = (Z - z) / len
      const off = side * (road.width / 2 - inset)
      return { x: x + dx * len * u - dz * off, z: z + dz * len * u + dx * off, a: atan2(dx, dz), road }
    }
    left -= len
  }
  return null
}
