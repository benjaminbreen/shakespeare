// Walkable links are computed from the actual cart, cross, shutter, door
// and furniture footprints. A change of layout invalidates the graph.
import { clamp, delta, ease, DT } from '../lab/encounter.js'
const { abs, hypot, atan2, sin, cos, min, max, exp } = Math
export const distance = (a, b) => hypot(a.x - b.x, a.z - b.z)
export const point = (x, z) => ({ x, z })
export function lanes(solids, paths = true) {
  const blocks = solids.filter((b) => b.high !== 'lintel')
  const bins = new Map(),
    cell = (x) => Math.floor(x / 6)
  const key = (x, z) => x * 65536 + z
  const empty = []
  for (const b of blocks)
    for (let i = cell(b.x - 0.8); i <= cell(b.X + 0.8); i++)
      for (let j = cell(b.z - 0.8); j <= cell(b.Z + 0.8); j++) {
        const id = key(i, j)
        if (!bins.has(id)) bins.set(id, [])
        bins.get(id).push(b)
      }
  const nearby = (p) => {
    const list = bins.get(key(cell(p.x), cell(p.z))) || empty
    if (!list.some((b) => b.parts)) return list
    const out = []
    for (const b of list) {
      if (!b.parts) out.push(b)
      else if (p.x > b.x - 0.8 && p.x < b.X + 0.8 && p.z > b.z - 0.8 && p.z < b.Z + 0.8)
        out.push(...b.parts)
    }
    return out
  }
  function clear(p, r = 0.39) {
    return !(r > 0.8 ? blocks : nearby(p)).some(
      (b) => p.x > b.x - r && p.x < b.X + r && p.z > b.z - r && p.z < b.Z + r,
    )
  }
  function line(a, b, r = 0.36, obstacles) {
    const dx = b.x - a.x,
      dz = b.z - a.z
    // Follow the segment through the six-metre cells. Boxes spill .8 m
    // into neighbouring cells, including at a diagonal corner. Test the
    // original segment against each candidate, so a doorway keeps its
    // exact clearance even when its leaf lies in the next cell.
    if (!Number.isFinite(dx) || !Number.isFinite(dz)) return false
    if (!obstacles && r <= .8 && abs(dx) + abs(dz) < 1024) {
      let x = cell(a.x), z = cell(a.z)
      const X = cell(b.x), Z = cell(b.z)
      const sx = Math.sign(dx), sz = Math.sign(dz)
      let tx = dx ? ((x + (dx > 0 ? 1 : 0)) * 6 - a.x) / dx : Infinity
      let tz = dz ? ((z + (dz > 0 ? 1 : 0)) * 6 - a.z) / dz : Infinity
      for (;;) {
        const list = bins.get(key(x,z))
        if (list && !line(a,b,r,list)) return false
        if (x === X && z === Z) return true
        if (x !== X && (z === Z || tx < tz)) {
          x += sx
          tx += abs(6 / dx)
        } else {
          z += sz
          tz += abs(6 / dz)
        }
      }
    }
    const ix = 1 / (dx || 1e-8),
      iz = 1 / (dz || 1e-8)
    for (const k of obstacles || blocks) {
      if (
        (a.x < k.x - r && b.x < k.x - r) ||
        (a.x > k.X + r && b.x > k.X + r) ||
        (a.z < k.z - r && b.z < k.z - r) ||
        (a.z > k.Z + r && b.z > k.Z + r)
      )
        continue
      if (k.parts) {
        if (!line(a, b, r, k.parts)) return false
        continue
      }
      const l = (k.x - r - a.x) * ix,
        h = (k.X + r - a.x) * ix,
        d = (k.z - r - a.z) * iz,
        u = (k.Z + r - a.z) * iz
      if (max(0, min(l, h), min(d, u)) < min(1, max(l, h), max(d, u))) return false
    }
    return true
  }
  if (!paths) return { nearby, clear, line, outside }
  const posts = []
  function node(x, z, junction = false) {
    if (
      clear({ x, z }) &&
      (junction || (abs(z) < 35 && abs(x) < 12)) &&
      !posts.some((a) => distance(a, { x, z }) < 0.16)
    )
      posts.push({ x, z })
  }
  for (const b of blocks)
    for (const x of [b.x - 0.55, b.X + 0.55]) for (const z of [b.z - 0.55, b.Z + 0.55]) node(x, z)
  for (const [x, z] of [
    [-8.18, 5.05],
    [8.18, -1.7],
  ])
    for (const d of [-2, -0.4, 0, 1.8]) node(x + d, z)
  const junctions = {
    cheap: [
      [0, -30],
      [4.3, -37],
      [-4.7, -37],
    ],
    conduit: [
      [-4.7, -44],
      [4.8, -44],
      [-5, -49],
      [5, -49],
    ],
    north: [
      [7.92, -51],
      [8.45, -68],
      [8.45, -73.5],
      [8.3, -79],
    ],
    south: [
      [-9.6, -52],
      [-9.62, -64],
      [-10, -73.5],
      [-9.6, -79],
    ],
    passage: [
      [-8.1, -73.5],
      [0, -73.5],
      [6, -73.5],
    ],
    churchyard: [
      [-3, -79],
      [9, -84],
      [-13, -89],
      [-2, -90],
      [-14, -98],
      [-3, -102],
      [12, -101],
      [-7, -105],
      [0, -117],
      [5, -132],
      [17, -140],
      [18, -167],
    ],
    books: [
      [20, -89],
      [24, -93],
      [27, -93],
      [29, -93],
      [23, -101],
      [24, -123],
    ],
  }
  for (const points of Object.values(junctions)) for (const p of points) node(...p, true)
  const { path, next } = routes(posts, line)
  function outside(p, r = 0.4) {
    if (clear(p, r)) return p
    for (let j = 1; j <= 24; j++)
      for (let i = 0; i < 16; i++) {
        const q = point(p.x + 0.155 * j * sin(i * 0.393), p.z + 0.155 * j * cos(i * 0.393))
        if (clear(q, r)) return q
      }
    return p
  }
  return { blocks, nearby, junctions, line, clear, next, outside, path }
}

// Routes between the posts of one zone, by the shortest chain of posts in
// sight of each other. `line(a, b, r)` says whether a body of radius r can
// pass straight from a to b.
export function routes(posts, line) {
  // An actor usually walks straight to the next stop. Build a row of
  // the visibility graph only when a detour actually visits that post.
  const graph = new Array(posts.length)
  const links = (i) => graph[i] ??= posts.map(q => line(posts[i], q) ? distance(posts[i], q) : Infinity)
  function path(start, end) {
    if (line(start, end)) return [end]
    const visits = posts.map((p) => (line(start, p, 0.24) ? distance(start, p) : Infinity))
    const prev = [],
      closed = new Set()
    while (closed.size < posts.length) {
      let i = -1,
        nearest = Infinity
      for (let k = 0; k < posts.length; k++) {
        if (closed.has(k)) continue
        const cost = visits[k] + distance(posts[k], end)
        if (cost < nearest) {
          nearest = cost
          i = k
        }
      }
      if (i === -1) break
      if (line(posts[i], end)) {
        const route = [end]
        while (i !== undefined) {
          route.unshift(posts[i])
          i = prev[i]
        }
        return route
      }
      closed.add(i)
      const row = links(i)
      for (let k = 0; k < posts.length; k++) {
        const d = visits[i] + row[k]
        if (d < visits[k]) {
          visits[k] = d
          prev[k] = i
        }
      }
    }
    return [end]
  }
  function next(s, end, t) {
    if (!s.route || distance(end, s.route.end) > 0.66 || s.route.expires < t) {
      s.route = { points: path(s, end), end: point(end.x, end.z), expires: t + 1.55 }
    }
    const points = s.route.points
    while (points.length > 1 && (distance(s, points[0]) < 0.26 || line(s, points[1], 0.399))) points.shift()
    return points.length === 1 ? end : points[0]
  }
  return { path, next }
}

// Steering selects a destination. The Street solver owns momentum, contact,
// the secondary recovery step and how much control remains after a bump.
export function walkTo(s, age, goal, facing, pace, sim, road) {
  const t = sim.clock
  let x = 0,
    z = 0
  const gap = distance(s, goal)
  if (gap > 0.12) {
    const q = road.next(s, goal, t),
      d = max(distance(s, q), 0.01)
    const speed = min(gap * 3.3, pace)
    x = (speed * (q.x - s.x)) / d
    z = (speed * (q.z - s.z)) / d
    for (const other of s.neighbours || sim.people) {
      if (other === s || other.away) continue
      const dx = other.x - s.x,
        dz = other.z - s.z
      if (abs(dx) > 1.59 || abs(dz) > 1.59) continue
      const along = (dx * x + dz * z) / speed,
        side = (dz * x - dx * z) / speed
      const span = s.r + other.r + 0.175
      if (along < 0 || along > 1.42 || abs(side) > span) continue
      // Make room for passers. People still collide if Will walks into them.
      const yieldTo = other.index === 0 ? 0.98 : other.speed < 0.21 ? 0.87 : 0.65
      const pull = yieldTo * (1 - abs(side) / span) * clamp((1.48 - along) * 1.8)
      const dir = abs(side) < 0.093 ? 1 : -Math.sign(side)
      const turn = dir * pull * 1.32
      const k = 1 - 0.59 * pull,
        ox = x
      x = x * k - z * turn
      z = z * k + ox * turn
    }
    const scale = min(1, pace / max(0.01, hypot(x, z)))
    x *= scale
    z *= scale
  }
  const will = sim.people[0],
    look = age < 1.6 ? will : facing
  let a = look ? atan2(look.x - s.x, look.z - s.z) : s.angle
  if (age < 0.48) {
    const drag = exp(-DT * (s.react.kind === 'brace' ? 7 : 3.85))
    s.vx *= drag
    s.vz *= drag
  } else {
    if (age < 1.19) x = z = 0
    s.vx = ease(s.vx, x, 10, s.distant && !s.busy ? 4 * DT : DT)
    s.vz = ease(s.vz, z, 10, s.distant && !s.busy ? 4 * DT : DT)
  }
  if (hypot(s.vx, s.vz) > 0.3 && age >= 1.25) a = atan2(s.vx, s.vz)
  s.angle += delta(a, s.angle) * (1 - exp(-DT * (age < 0.29 ? 1.5 : s.distant && !s.busy ? 25.44 : 6.36)))
  const glance = look || will
  const sees = delta(atan2(glance.x - s.x, glance.z - s.z), s.angle)
  s.look = ease(
    s.look,
    abs(sees) < 1.54 && (look || distance(will, s) < 2.9) ? clamp(sees, -0.87, 0.87) : 0,
    6,
  )
}
