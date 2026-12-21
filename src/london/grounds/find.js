// Finding open ground for a site. Everything here is plain arithmetic on
// the plan, so it can run when the layer is made.
//
// A footprint is { x, z, a, w, d }: a rectangle w wide (local x) and d deep
// (local z), turned by a as Frame.local turns, so the local point (u, v)
// lies at x + u cos a + v sin a, z - u sin a + v cos a.
import { quarter } from '../plots.js'
import { greenery } from '../green.js'
import { wharfEdge } from '../../south/plan.js'
import { frame, toLocal } from '../../world/thames.js'

const { cos, sin, abs, ceil, hypot, atan2, PI } = Math

// Ground the hand-built districts draw for themselves (plots.js keeps the
// same list), less Smithfield, which only smithfield.js uses and which
// solid() already guards.
const kept = [
  [-116, 37, -255, 7], [-109, -83, 7, 153], [-83, -34, 7, 80], [-83, -34, 124, 153],
  [-34, 37, 7, 156], [-188, -155, 242, 351], [-259, -180, 258, 346], [-148, -70, -586, -525],
  [-53, -12, -391, -353], [-259, -116, -256, 28], [36, 127, 122, 248], [127, 440, 121, 194],
  [72, 95, 46, 68],
]

// Where Will may walk in the City's quarter off the streets. This repeats
// the rule of open() in city.js, which is not reachable when layers are made.
function walkable(x, z, r) {
  if (x < wharfEdge + r || x > 430 - r || z < -840 + r || z > 620 - r) return false
  if (x > 40 && z >= 122 && z <= 248 && x < 125) return false
  if (x >= 125 && z >= 119 && z <= 194) return false
  return x >= 35 || z <= -254 || z >= 151 || (x < -110 && z > 26)
}

export const at = (f, u, v) => {
  const c = cos(f.a), s = sin(f.a)
  return [f.x + u * c + v * s, f.z - u * s + v * c]
}

export function ground(context) {
  const { plan, solid, bank } = context
  const trees = bank ? null : greenery()
  const taken = []
  // Bankside's quarter is open within the Borough's bounds, which city.js
  // gives in the river's local axes. Sites, solids and spots all stay in
  // the quarter's own numbers, the same ones Bankside's town and sim use.
  const inside = bank
    ? (x, z, r) => {
        const [u, v] = toLocal(x, z)
        return u >= -85 + r && u <= 435 - r && v >= 0 && v <= 324 - r && x < frame.x - 1
      }
    : walkable
  const keptAt = (x, z, r = 0) => !bank && kept.some(([a, b, c, d]) => x > a - r && x < b + r && z > c - r && z < d + r)
  // A point of open ground: no house, monument, fence, water, tree,
  // cartway, hand-built district or other site within r.
  function free(x, z, r = 0.4, street = 0.6) {
    if (!inside(x, z, r) || keptAt(x, z, r)) return false
    if (solid(x, z, r) || plan.street(x, z, street + r)) return false
    if (trees?.blocked(x, z, r + 0.9)) return false
    for (const t of taken) if (abs(x - t.x) < t.rx + r && abs(z - t.z) < t.rz + r && within(t, x, z, r)) return false
    return true
  }
  function within(f, x, z, r = 0) {
    const u = x - f.x, v = z - f.z, c = cos(f.a), s = sin(f.a)
    return abs(u * c - v * s) < f.w / 2 + r && abs(u * s + v * c) < f.d / 2 + r
  }
  // Every 1.5 m over the footprint and its edge.
  function fits(f, r = 0.3, street = 0.6) {
    const nu = ceil(f.w / 1.5), nv = ceil(f.d / 1.5)
    if (!free(f.x, f.z, r, street)) return false
    for (let i = 0; i <= nu; i++)
      for (let j = 0; j <= nv; j++) {
        const [x, z] = at(f, -f.w / 2 + (f.w * i) / nu, -f.d / 2 + (f.d * j) / nv)
        if (!free(x, z, r, street)) return false
      }
    return true
  }
  function take(f, pad = 0.8) {
    const g = { ...f, w: f.w + 2 * pad, d: f.d + 2 * pad }
    g.rx = abs(cos(f.a)) * g.w / 2 + abs(sin(f.a)) * g.d / 2
    g.rz = abs(sin(f.a)) * g.w / 2 + abs(cos(f.a)) * g.d / 2
    taken.push(g)
    return f
  }
  // Search outward from a wished-for footprint, then try it smaller.
  function seek(f, { reach = 24, step = 2, turns = [0, PI / 2], shrink = [1, 0.85, 0.7], r, street } = {}) {
    for (const k of shrink)
      for (let ring = 0; ring <= reach; ring += step) {
        const n = ring ? ceil((2 * PI * ring) / step) : 1
        for (let i = 0; i < n; i++) {
          const t = (i / n) * 2 * PI
          for (const turn of turns) {
            const g = { ...f, x: f.x + ring * cos(t), z: f.z + ring * sin(t), a: f.a + turn, w: f.w * k, d: f.d * k }
            if (fits(g, r, street)) return g
          }
        }
      }
    return null
  }
  // Footprints set back from one side of a street, facing it: the local
  // +z of the footprint points at the road.
  function beside(name, { w, d, gap = 0.7, from = 0, to = 1, step = 1.5, near, side = 0, r, street, depth = [0] } = {}) {
    const out = []
    for (const road of plan.roads.filter((q) => q.name === name)) {
      const pts = road.points
      let total = 0
      const lens = []
      for (let i = 1; i < pts.length; i++) total += lens[i - 1] = hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])
      for (let s = from * total; s <= to * total; s += step) {
        let i = 0, left = s
        while (i < lens.length - 1 && left > lens[i]) left -= lens[i++]
        const [x0, z0] = pts[i], [x1, z1] = pts[i + 1]
        const dx = (x1 - x0) / lens[i], dz = (z1 - z0) / lens[i]
        const x = x0 + dx * left, z = z0 + dz * left
        if (near && hypot(x - near[0], z - near[1]) > near[2]) continue
        for (const sd of side ? [side] : [-1, 1])
          for (const deep of depth) {
            // Normal to the road on this side.
            const nx = -dz * sd, nz = dx * sd
            const off = road.width / 2 + gap + deep + d / 2
            const cx = x + nx * off, cz = z + nz * off
            // Local +z faces back towards the road.
            const a = atan2(-nx, -nz)
            const f = { x: cx, z: cz, a, w, d, road: name, s, side: sd }
            if (fits(f, r, street)) out.push(f)
          }
      }
    }
    return out
  }
  return { free, fits, take, seek, beside, within, kept: keptAt, inside }
}
