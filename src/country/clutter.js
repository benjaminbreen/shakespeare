// What stands at the walls and lies about in the villages of the country.
// The planner is London's (clutter/planner.js). This gives it their ground,
// worked out as he comes near, since the country has no end. The City's and
// Southwark's towns keep what can be moved (london/loose.js).
import * as T from 'three'
import { heightAt } from '../world/ground.js'
import { doorway } from '../places/building.js'
import { walls } from '../clutter/walls.js'
import { census } from '../clutter/houses.js'
import { furniture } from '../clutter/planner.js'
import { clutter } from '../clutter/draw.js'
import { footings } from '../clutter/footings.js'
import { beyond } from './lie.js'
import { placesNear, stretches, roadOff } from './places.js'
import { village, spread } from './villages.js'
import { stopped, barred } from './solids.js'

const { abs, cos, floor, hypot, sin } = Math
const side = 40

function ground() {
  const homes = census(1), met = new Map(), squares = new Map(), byLot = new Map()
  const box = (x, z, angle, a, b, more) => {
    const c = cos(angle), s = sin(angle)
    return { x, z, angle, a, b, c, s, rx: abs(c) * a + abs(s) * b, rz: abs(c) * b + abs(s) * a, ...more }
  }
  function meet(p) {
    const v = village(p), lots = []
    for (const l of v.lots) {
      const d = doorway({ seed: l.seed, width: l.width, depth: l.depth, levels: l.levels, district: 'village', shopFront: false })
      const q = box(l.x - (sin(l.a) * l.depth) / 2, l.z - (cos(l.a) * l.depth) / 2, l.a, l.width / 2, l.depth / 2, { seed: l.seed })
      lots.push(q)
      byLot.set(q, homes.add({
        x: l.x, z: l.z, a: l.a, width: l.width, depth: l.depth, levels: l.levels, seed: l.seed, rural: 1, district: 'village',
        trade: l.inn ? 'inn' : 'house', front: l.inn ? 'inn' : 'house', door: { x: d.x, w: d.w }, stall: null,
      }))
    }
    if (v.church) lots.push(box(v.church.x, v.church.z, v.church.turn, 5.6, 12.6, { kind: 'church' }))
    for (const q of v.sheds) lots.push(box(q.x, q.z, q.a, q.w / 2, q.d / 2, { kind: 'barn' }))
    return { v, faces: walls({ lots }) }
  }
  // The villages and roads that may touch a square.
  function at(x, z) {
    const i = floor(x / side), j = floor(z / side), k = i * 65536 + j
    let q = squares.get(k)
    if (q) return q
    q = { villages: [], roads: stretches(i * side - 6, j * side - 6, (i + 1) * side + 6, (j + 1) * side + 6, 8) }
    for (const p of placesNear((i + 0.5) * side, (j + 0.5) * side, spread + 60)) {
      if (p.gate) continue
      if (!met.has(p.id)) met.set(p.id, meet(p))
      q.villages.push(met.get(p.id))
    }
    squares.set(k, q)
    return q
  }
  const pond = (x, z, r) => at(x, z).villages.some(({ v }) => v.pond && hypot(v.pond.x - x, v.pond.z - z) < v.pond.r * 1.25 + r)
  const off = (x, z) => roadOff(at(x, z).roads, x, z)
  function footing(x, z) {
    const near = at(x, z)
    if (!near.villages.length || beyond(x, z) < 3 || pond(x, z, 0)) return null
    if (off(x, z) < 0.4) return 'dirt'
    return homes.within(x, z, 6) ? 'grass' : null
  }
  const height = heightAt
  return {
    id: 'country', seed: 1177, spots: [], hand: null, wild: true, bank: false,
    *runs(x0, X0, z0, Z0) {
      for (const { faces } of at((x0 + X0) / 2, (z0 + Z0) / 2).villages) yield* faces.runs(x0, X0, z0, Z0)
    },
    wall: (x, z, r) => {
      for (const { faces } of at(x, z).villages) {
        const q = faces.hit(x, z, r)
        if (q) return q
      }
      return null
    },
    solid: (x, z, r = 0.28) => !!stopped(x, z, r) || pond(x, z, r),
    bars: (x, z, r) => barred(x, z, r) || pond(x, z, r),
    footing, height,
    way: (x, z) => !!footing(x, z),
    lie: (x, z) => [height(x, z) + 0.012, 0],
    lane: (x, z, r) => off(x, z) > r * 0.4,
    posts: () => false,
    tip: () => false,
    verge(x, z, r) {
      const d = off(x, z)
      return d > r + 0.3 && d < r + 4 && !!homes.within(x, z, 14) && !stopped(x, z, r + 0.3) && !pond(x, z, r)
    },
    houses: (x0, X0, z0, Z0) => (at((x0 + X0) / 2, (z0 + Z0) / 2), homes.near(x0, X0, z0, Z0)),
    within: homes.within, round: homes.round,
    house: (q) => byLot.get(q.lot) ?? null,
    use: (q) => (q.lot.kind === 'church' ? 'stone' : (q.lot.kind ?? 'house')),
    fittings: () => [],
    springs: [],
    refresh() {},
  }
}

let made = null
// The planner of the country, with what the towns' loose things need of it.
export function wild() {
  if (made) return made
  const g = ground(), plan = furniture(g), far = 1e7
  return (made = {
    plan, bounds: { minX: -far, maxX: far, minZ: -far, maxZ: far },
    solid: (x, z, r) => g.solid(x, z, r) || plan.blocked(x, z, r),
  })
}
// The layers that draw it, round Will.
export function leftAbout(scene) {
  const group = new T.Group()
  group.name = 'Things left about in the villages'
  scene.add(group)
  const context = { furniture: wild().plan, district: group }
  const layers = [clutter(context), footings(context)]
  return {
    group,
    update(p, instant) {
      for (const l of layers) l.update(p, instant)
    },
  }
}
