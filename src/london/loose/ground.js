// What a rolling thing feels of the surveyed streets beyond the height of
// the ground: the camber that falls to the kennel, the kennel itself, the
// oak posts along the wider streets, the house walls and the river.
//
// The kennels and posts follow the rules of dressing.js, which draws them:
// a central kennel in a street under 7.5 m and two side kennels a metre in
// from the fronts of a wider one; posts every 3.7 m along streets of 5.8 m
// and more, 0.28 m in from the edge, clear of doors and crossings.
import { doorway } from '../../places/building.js'
import { sites } from '../dressing.js'
import { wharfEdge } from '../../south/plan.js'
import { frame } from '../../world/thames.js'

const { abs, hypot, floor, round, max, min, sin, cos, sign } = Math
const BIN = 20
const binKey = (i, j) => i * 4096 + j

function segDist(x, z, s) {
  const t = max(0, min(s.len, (x - s.x) * s.dx + (z - s.z) * s.dz))
  const px = s.x + s.dx * t, pz = s.z + s.dz * t
  return { d: hypot(x - px, z - pz), t, side: (x - s.x) * -s.dz + (z - s.z) * s.dx }
}

export function streetGround(context) {
  const { plan, bank, paved, solid, cells, size = 40 } = context
  // Road segments, binned by the 20 m squares they pass near.
  const bins = new Map()
  const segs = []
  for (const road of plan.roads)
    for (let i = 1; i < road.points.length; i++) {
      const [x, z] = road.points[i - 1], [X, Z] = road.points[i]
      const len = hypot(X - x, Z - z)
      if (len < 0.2) continue
      const w = road.width
      const mire = !paved(road)
      const lanes = mire || w < 2.6 || (bank && w < 5) ? [] : w >= 7.5 ? [-(w / 2 - 1), w / 2 - 1] : [0]
      const half = w >= 7.5 ? 0.3 : w < 3.4 ? 0.2 : 0.34
      const s = { road, x, z, X, Z, len, dx: (X - x) / len, dz: (Z - z) / len, w, mire, lanes, half }
      segs.push(s)
      const pad = w / 2 + 2
      for (let a = floor((min(x, X) - pad) / BIN); a <= floor((max(x, X) + pad) / BIN); a++)
        for (let b = floor((min(z, Z) - pad) / BIN); b <= floor((max(z, Z) + pad) / BIN); b++) {
          const k = binKey(a, b)
          if (!bins.has(k)) bins.set(k, [])
          bins.get(k).push(s)
        }
    }
  const empty = []
  const near = (x, z) => bins.get(binKey(floor(x / BIN), floor(z / BIN))) || empty

  // The street a point is in, its offset from the middle line and how far
  // along. Null off the streets.
  function street(x, z) {
    let best = null, bestD = Infinity
    for (const s of near(x, z)) {
      const q = segDist(x, z, s)
      if (q.d < bestD && q.d < s.w / 2 + 0.6) {
        bestD = q.d
        best = s
      }
    }
    if (!best) return null
    const q = segDist(x, z, best)
    return { s: best, off: q.side, t: q.t }
  }

  // Camber and kennel, for rolling.js: the paving rises 3 cm in a metre
  // away from the kennel, and the kennel bottom catches what crosses it.
  function lay(x, z, out) {
    const at = street(x, z)
    if (!at) {
      // The streets built by hand are not among the survey's roads.
      const foot = context.hand?.footing(x, z)
      out.rough = foot === 'stone' ? 0 : foot === 'dirt' ? 0.06 : 0.5
      return
    }
    const { s, off } = at
    if (s.mire) out.rough = 0.04
    if (!s.lanes.length) return
    let k = s.lanes[0]
    for (const lane of s.lanes) if (abs(off - lane) < abs(off - k)) k = lane
    const gap = off - k
    if (abs(gap) < s.half) {
      out.trough = 1
      return
    }
    // The ground rises away from the kennel, across the street.
    const rise = 0.03 * sign(gap)
    out.gx += rise * -s.dz
    out.gz += rise * s.dx
  }

  // Posts as dressing.js sets them, made for one 40 m cell at a time.
  const postCache = new Map()
  let fixed = null
  function posts(cell) {
    if (postCache.has(cell)) return postCache.get(cell)
    const { x: cx, z: cz, lots } = cell
    const h = 20
    const out = []
    fixed ??= sites(bank)
    const houses = lots.map((lot) => {
      const c = cos(lot.angle), s = sin(lot.angle)
      return { lot, c, s, door: doorway(lot.model) }
    })
    function fronting(px, pz) {
      for (const H of houses) {
        const x = px - H.lot.x, z = pz - H.lot.z
        const u = H.c * x - H.s * z, v = H.s * x + H.c * z
        if (abs(u) < H.lot.width / 2 - 0.25 && v > H.lot.depth / 2 - 0.2 && v < H.lot.depth / 2 + 1.5) return { H, u }
      }
      return null
    }
    const local = segs.filter((s) => !(max(s.x, s.X) < cx - h - 6 || min(s.x, s.X) > cx + h + 6 ||
      max(s.z, s.Z) < cz - h - 6 || min(s.z, s.Z) > cz + h + 6))
    for (const s of local) {
      if (s.w < 5.8) continue
      const start = 1.5 + (((round(s.x * 3 + s.z * 7) % 17) + 17) % 17) * 0.2
      for (let d = start; d < s.len - 1.2; d += 3.7)
        for (const side of [-1, 1]) {
          const off = s.w / 2 - 0.28
          const px = s.x + s.dx * d - s.dz * off * side, pz = s.z + s.dz * d + s.dx * off * side
          if (abs(px - cx) > h || abs(pz - cz) > h) continue
          const f = fronting(px, pz)
          if (!f) continue
          const door = f.H.door
          // dressing.js measures the door from the lot's centre line.
          if (abs(f.u - door.x) < door.w / 2 + 0.4) continue
          if (fixed.get(f.H.lot.seed)) continue
          if (local.some((o) => o.road !== s.road && segDist(px, pz, o).d < o.w / 2 + 1.2)) continue
          out.push({ x: px, z: pz, r: 0.13 })
        }
    }
    postCache.set(cell, out)
    return out
  }

  // Whether a thing of radius r at a point would touch one of them.
  function post(x, z, r) {
    for (const [u, v] of [[0, 0], [r + 0.4, 0], [-r - 0.4, 0], [0, r + 0.4], [0, -r - 0.4]]) {
      const c = cells?.get(floor((x + u) / size) * 1024 + floor((z + v) / size))
      if (c) for (const q of posts(c)) if (hypot(q.x - x, q.z - z) < r + 0.2) return true
    }
    return false
  }
  // Whether a thing of radius r leaves the cartway and the kennel open.
  function lane(x, z, r) {
    const at = street(x, z)
    if (!at) return false
    const { s, off } = at
    for (const k of s.lanes) if (abs(off - k) < s.half + r + 0.1) return false
    const cart = s.w >= 7.5 ? s.w / 2 - 2.4 : s.w >= 5.8 ? 1.3 : s.w >= 4.5 ? 0.85 : 0.7
    return abs(off) - r >= cart
  }

  // Where the river is open water, and its surface. Bankside's quay faces
  // north at frame.x; the City's falls to the water at the wharf edge,
  // except on London Bridge.
  const surface = -13.1
  const water = context.dry ? null : bank
    ? (x) => (x > frame.x + 0.4 ? surface : null)
    : (x, z) => (x < wharfEdge - 0.4 && abs(z + 5) > 9 ? surface : null)

  // A house or fence across a body's path. The house plots are measured
  // rectangles, so the push-out has a true normal; a fence has none, so
  // the body goes back the way it came.
  function wallHit(x, z, r) {
    const q = plan.obstruction(x, z, r)
    if (q) {
      const u = (x - q.x) * q.c - (z - q.z) * q.s, v = (x - q.x) * q.s + (z - q.z) * q.c
      const cu = max(-q.a, min(q.a, u)), cv = max(-q.b, min(q.b, v))
      let nu = u - cu, nv = v - cv
      const gap = hypot(nu, nv)
      let depth
      if (gap > 1e-6) {
        if (gap >= r) return null
        nu /= gap
        nv /= gap
        depth = r - gap
      } else if (q.a - abs(u) < q.b - abs(v)) {
        nu = sign(u) || 1
        nv = 0
        depth = q.a - abs(u) + r
      } else {
        nu = 0
        nv = sign(v) || 1
        depth = q.b - abs(v) + r
      }
      return { nx: nu * q.c + nv * q.s, nz: -nu * q.s + nv * q.c, depth }
    }
    return null
  }
  return { street, lay, posts, post, lane, water, wallHit, near, solid }
}
