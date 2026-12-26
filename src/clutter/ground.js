// What the furniture and litter of the world need to know of the ground they
// stand on, put the same way for every part of it.
//
// London is laid out by the survey (london/plots.js) except where a street
// was built by hand: Cheapside, St Paul's and the hill, Bankside. St
// Helen's, Spital Fields and the two northern villages are built by hand
// altogether, and the country villages are worked out as they are met
// (country/clutter.js). Each gives one of these, and nothing that uses it
// asks which part of the world it is in.
//
//   id, seed            names the pieces in the town's memory
//   runs(x0,X0,z0,Z0)   the exposed walls of a square (walls.js)
//   solid(x, z, r)      anything that stands there. bars(x, z, r) leaves out
//                       the walls, whose own faces are known more closely
//   footing(x, z)       'stone', 'dirt' or 'grass' where people go, or null
//   way(x, z)           a street or a yard that people use
//   lane(x, z, r)       a thing of that size leaves the cartway open there
//   verge(x, z, r)      free ground of that size at the edge of a way
//   tip(x, z)           where refuse was carted: the river bank and the ditch
//   height(x, z)        the ground, and lie(x, z) the same as it is drawn,
//                       with how far it is paved, 0 to 1
//   houses(x0,X0,z0,Z0) the houses whose fronts lie in a square (below)
//   house(q)            the house a wall belongs to, or null
//   within(x, z, m)     the house a point is in, or within m of
//   use(q)              'house', 'stone' (a church or hall), 'barn' or 'wall'
//   round(x, z)         what the neighbourhood is like: { wealth, rural }
//   fittings(…)         trees, chests and stalls in a square: { x, z, r }
//   springs             where water runs in the street: [x, z]
//   spots               see london/layers.js
//   hand                the part built by hand, or null: its bounds, its list
//                       of solid blocks, and holds(x, z)
//
// A house: { x, z, a } the middle of its front and its heading, width, depth,
// levels, seed, rural 0 to 1, trade, keeper, front ('inn', 'alehouse', 'site' …), shut,
// district, door { x, w }, stall [from, to] or null, second (a window on
// the other side of the door, the same), wealth.
import { doorway } from '../places/building.js'
import { census } from './houses.js'
import { walls } from './walls.js'

const { cos, hypot, max, min, sin } = Math
// How far a house of each district is country rather than town.
const rural = { village: 1, hamlet: 1, edge: 0.45, bank: 0.15, windsor: 0.1 }

// `survey` is a quarter's context (london/layers.js), `hand` the ground built
// by hand:
//   { x0, X0, z0, Z0, holds(x, z), blocks, doors(), lots, indoors(x, z),
//     solid(x, z, r), way(x, z), footing(x, z), height(x, z), springs, district }
export function groundOf({ id, survey = null, hand = null, streets = null, height, spots = survey?.spots ?? [] }) {
  const plan = survey?.plan, bank = !!survey?.bank
  const mine = (x, z) => !!hand && hand.holds(x, z)
  const faces = walls({
    lots: plan ? plan.plots.concat(plan.buildings).concat(hand?.lots ?? []) : hand?.lots ?? [],
    blocks: hand ? () => hand.blocks : null,
    indoors: hand ? (x, z) => mine(x, z) && hand.indoors(x, z) : null,
  })

  // --- The houses ------------------------------------------------------------
  const homes = census(hand?.rural, hand?.wealth), lotHouse = new Map()
  let known = false
  const front = (q) => ({ x: q.x + q.s * q.b, z: q.z + q.c * q.b, a: q.angle })
  const record = (h) => homes.add({ ...h, rural: rural[h.district] ?? 0 })
  function index() {
    known = true
    homes.clear()
    lotHouse.clear()
    if (survey)
      for (const c of survey.cells.values())
        for (const lot of c.lots) {
          const d = doorway(lot.model), q = lot.calling
          lotHouse.set(lot.seed, record({
            ...front(lot), width: lot.width, depth: lot.depth, levels: lot.levels, seed: lot.seed, way: lot.way,
            trade: q.trade, keeper: q.keeper, front: q.front, shut: q.shut, district: lot.model.district,
            door: { x: d.x, w: d.w }, stall: d.shop ? [d.start, d.end] : null, second: d.second, water: lot.model.waterside,
          }))
        }
    if (!hand) return
    for (const d of hand.doors()) {
      const half = d.shop ? (d.width - d.doorWidth - 0.95) / 2 : 0
      record({
        x: d.x, z: d.z, a: d.a, width: d.width, depth: d.depth, levels: d.levels ?? 3, seed: d.seed ?? 0,
        trade: d.trade, keeper: d.keeper, front: d.trade === 'inn' ? 'alehouse' : 'house', district: d.district,
        door: { x: d.doorX, w: d.doorWidth }, stall: !d.shop ? null : d.start === undefined ? [d.windowX - half, d.windowX + half] : [d.start, d.end], second: d.second, hand: true,
      })
    }
    // The rows behind, which have no door of their own to open.
    for (const lot of hand.lots ?? []) {
      const f = front(lot)
      if (homes.within(f.x, f.z)) continue
      lotHouse.set(lot.seed, record({
        ...f, width: lot.width, depth: lot.depth, levels: lot.levels, seed: lot.seed, trade: 'house',
        front: 'house', district: hand.district, door: null, stall: null, hand: true,
      }))
    }
  }
  const sure = (fn) => (...args) => {
    if (!known) index()
    return fn(...args)
  }
  const near = sure(homes.near), within = sure(homes.within), round = sure(homes.round)
  // A place built since has other doors: read them again.
  function refresh() {
    known = false
    faces.refresh()
  }

  // --- The ground ------------------------------------------------------------
  const roads = new Map()
  if (plan) for (const r of plan.roads) if (!roads.has(r.name)) roads.set(r.name, r)
  const road = (x, z, r) => roads.get(plan?.street(x, z, r))
  const solid = (x, z, r = 0.28) => !!survey?.solid(x, z, r) || !!hand?.solid(x, z, r)
  const bars = (x, z, r) => !!survey?.solid(x, z, r) || !!hand?.low(x, z, r)
  const paving = (r) => !!r && (bank ? r.width >= 6 : survey.paved(r))
  const way = (x, z) => (mine(x, z) ? hand.way(x, z) : !!plan?.street(x, z, 0.5))
  function footing(x, z) {
    if (mine(x, z)) return hand.way(x, z) ? hand.footing(x, z) : null
    const r = plan && road(x, z, 0.5)
    return r ? (paving(r) ? 'stone' : 'dirt') : null
  }
  function lie(x, z) {
    const y = height(x, z)
    if (mine(x, z)) return [y + (hand.lift ?? 0.015), hand.footing(x, z) === 'stone' ? 1 : 0]
    if (bank) return [y + 0.02, 0.4]
    const r = plan && road(x, z, 0.4)
    return r ? [y + 0.05, paving(r) ? 1 : 0.3] : [y - 0.06, 0]
  }
  const eight = Array.from({ length: 8 }, (_, i) => [sin(i * Math.PI / 4), cos(i * Math.PI / 4)])
  function verge(x, z, r) {
    if (solid(x, z, r + 0.2)) return false
    if (!mine(x, z)) {
      // Beside a street and not in it, within sight of a house.
      if (!plan || plan.street(x, z, r) || !plan.street(x, z, r + 1.3)) return false
      for (const h of near(x - 18, x + 18, z - 18, z + 18)) if (hypot(h.x - x, h.z - z) < 18) return true
      return false
    }
    // At the side of an open yard: something at its back, and room to pass.
    if (!hand.way(x, z) || !solid(x, z, r + 2)) return false
    let open = 0
    for (const [u, v] of eight) if (hand.way(x + u * (r + 2.4), z + v * (r + 2.4)) && !solid(x + u * (r + 2.4), z + v * (r + 2.4), 1)) open++
    return open >= 4
  }

  return {
    id, seed: hand?.seed ?? (bank ? 47 : 1561), spots, hand, survey, bank,
    runs: faces.runs, wall: faces.hit, refresh, solid, bars, footing, way, lie, height, verge, round, within,
    lane: (x, z, r) => (mine(x, z) || !streets ? true : streets.lane(x, z, r)),
    posts: (x, z, r) => !!streets && !mine(x, z) && streets.post(x, z, r),
    tip: (x, z) => !!survey?.tip?.(x, z),
    houses: near,
    house: (q) => (q.lot && !q.lot.kind ? lotHouse.get(q.lot.seed) : null) ?? (q.lot?.kind ? null : within(q.x, q.z, 0.4)),
    use(q) {
      if (q.lot?.kind) return /^(church|hall|spire)/.test(q.lot.kind) ? 'stone' : q.lot.kind === 'barn' ? 'barn' : 'wall'
      if (q.lot || q.house) return 'house'
      if (!q.thin && min(q.a, q.b) > 1 && max(q.a, q.b) > 2.6) return within(q.x, q.z, 0.4) ? 'house' : 'stone'
      return within(q.x, q.z, 0.4) ? 'house' : 'wall'
    },
    fittings: (x0, X0, z0, Z0) => hand?.fittings(x0, X0, z0, Z0) ?? [],
    springs: hand?.springs ?? [],
  }
}
