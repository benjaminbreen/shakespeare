// The ground people walk on: which boxes block them, whether a straight
// walk is clear, and routes between posts when it is not. A place builds a
// road for each of its zones. A change of layout means a new road.
import { clamp, delta, ease, DT } from '../lab/encounter.js'
import { waypoint } from './detour.js'
const { abs, hypot, atan2, sin, cos, min, max, exp } = Math
export const distance = (a, b) => hypot(a.x - b.x, a.z - b.z)
export const point = (x, z) => ({ x, z })

// A road among solid boxes {x, X, z, Z}. Lintels are overhead and do not
// block. Boxes are binned in six-metre cells so a test looks only at the
// boxes near it.
//
// `plan` lays out the route posts, or is false for a road with no routes:
//   area(x, z)   where a post may stand (corners of boxes, `posts`)
//   posts        extra posts as [x, z], kept only inside `area`
//   junctions    named groups of [x, z] posts, kept wherever they are clear
export function road(solids, plan = {}) {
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
    if (!list.some((b) => 'parts' in b)) return list
    const out = []
    for (const b of list) {
      if (!('parts' in b)) out.push(b)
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
      const parts = k.parts
      if (parts) {
        if (!line(a, b, r, parts)) return false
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
  const outside = nearest(clear)
  if (!plan) return { nearby, clear, line, outside }
  const { area = () => true, posts: extra = [], junctions = {} } = plan
  const posts = []
  // Posts within .16 m of one another are one post. They are looked up in
  // squares of that size: testing each against every other was a tenth of a
  // second in a large zone.
  const near = new Map(), square = (x, z) => x * 1048576 + z
  function taken(x, z) {
    const i = Math.floor(x / 0.16), j = Math.floor(z / 0.16)
    for (let u = i - 1; u <= i + 1; u++)
      for (let v = j - 1; v <= j + 1; v++)
        if (near.get(square(u, v))?.some((a) => distance(a, { x, z }) < 0.16)) return true
    return false
  }
  function node(x, z, junction = false) {
    if (clear({ x, z }) && (junction || area(x, z)) && !taken(x, z)) {
      const post = { x, z }, k = square(Math.floor(x / 0.16), Math.floor(z / 0.16))
      posts.push(post)
      if (!near.has(k)) near.set(k, [])
      near.get(k).push(post)
    }
  }
  for (const b of blocks)
    for (const x of [b.x - 0.55, b.X + 0.55]) for (const z of [b.z - 0.55, b.Z + 0.55]) node(x, z)
  for (const [x, z] of extra) node(x, z)
  for (const points of Object.values(junctions)) for (const p of points) node(...p, true)
  const { path, next } = routes(posts, line)
  return { blocks, nearby, junctions, line, clear, next, outside, path }
}

// The nearest clear point to p for a body of radius r, searching outward
// in rings; p itself when nothing near is clear.
export function nearest(clear) {
  return function outside(p, r = 0.4) {
    if (clear(p, r)) return p
    for (let j = 1; j <= 24; j++)
      for (let i = 0; i < 16; i++) {
        const q = point(p.x + 0.155 * j * sin(i * 0.393), p.z + 0.155 * j * cos(i * 0.393))
        if (clear(q, r)) return q
      }
    return p
  }
}

// Routes between the posts of one zone, by the shortest chain of posts in
// sight of each other. `line(a, b, r)` says whether a body of radius r can
// pass straight from a to b.
export function routes(posts, line) {
  // A town has a post at every corner of every box: two or three thousand
  // on Bankside. Sight between two posts is tested only within `reach`
  // metres, a longer way being made of shorter legs, and a search gives up
  // once the way round would be several times the straight walk. Without
  // these a goal that cannot be reached tested every post against every
  // other, which held the game for seconds. A search also gives up after
  // trying `tries` posts, nearest the straight walk first. And one search
  // builds no more than `fresh` new rows of the graph: a search stopped
  // for that is taken up again shortly, with those rows already made.
  const n = posts.length, reach = 30, size = 15, fresh = 20, tries = 400
  const bins = new Map()
  const cell = (v) => Math.floor(v / size)
  for (let i = 0; i < n; i++) {
    const k = cell(posts[i].x) * 65536 + cell(posts[i].z)
    if (!bins.has(k)) bins.set(k, [])
    bins.get(k).push(i)
  }
  // The posts within `reach` of p that a body can walk straight to.
  const found = []
  function seen(p, r, skip = -1) {
    found.length = 0
    for (let i = cell(p.x - reach); i <= cell(p.x + reach); i++)
      for (let j = cell(p.z - reach); j <= cell(p.z + reach); j++) {
        const list = bins.get(i * 65536 + j)
        if (!list) continue
        for (const k of list) {
          if (k === skip) continue
          const d = distance(p, posts[k])
          if (d < reach && line(p, posts[k], r)) found.push(k, d)
        }
      }
    return found
  }
  // An actor usually walks straight to the next stop. Build a row of
  // the visibility graph only when a detour actually visits that post.
  const graph = new Array(n)
  const links = (i) => graph[i] ??= Float32Array.from(seen(posts[i], undefined, i))
  const visits = new Float32Array(n), prev = new Int32Array(n), state = new Uint8Array(n)
  // The points to walk through, or null when no way round is found.
  // `unfinished` says the search stopped for want of rows.
  let unfinished = false
  function search(start, end) {
    let built = 0,
      tried = 0
    unfinished = false
    visits.fill(Infinity)
    state.fill(0)
    const open = []
    const first = seen(start, 0.24)
    for (let j = 0; j < first.length; j += 2) {
      const k = first[j]
      visits[k] = first[j + 1]
      prev[k] = -1
      state[k] = 1
      open.push(k)
    }
    const most = Math.max(60, 3 * distance(start, end) + 30)
    while (open.length) {
      let at = 0,
        nearest = Infinity
      for (let j = 0; j < open.length; j++) {
        const cost = visits[open[j]] + distance(posts[open[j]], end)
        if (cost < nearest) {
          nearest = cost
          at = j
        }
      }
      if (nearest > most || ++tried > tries) return null
      let i = open[at]
      open[at] = open[open.length - 1]
      open.pop()
      if (line(posts[i], end)) {
        const route = [end]
        while (i !== -1) {
          route.unshift(posts[i])
          i = prev[i]
        }
        return route
      }
      state[i] = 2
      if (!graph[i] && ++built > fresh) {
        unfinished = true
        return null
      }
      const row = links(i)
      for (let j = 0; j < row.length; j += 2) {
        const k = row[j]
        if (state[k] === 2) continue
        const d = visits[i] + row[j + 1]
        if (d < visits[k]) {
          visits[k] = d
          prev[k] = i
          if (!state[k]) {
            state[k] = 1
            open.push(k)
          }
        }
      }
    }
    return null
  }
  // The whole search at once, however many rows it must build.
  function path(start, end) {
    if (line(start, end)) return [end]
    let way
    do way = search(start, end)
    while (!way && unfinished)
    return way || [end]
  }
  // The next point to walk to. A search that ran out of new rows is taken
  // up again a tenth of a second on, and the walker stands until then.
  // With no way round at all the walker goes at the goal as before, and
  // looks again less often than a route that was found is renewed.
  function next(s, end, t) {
    if (!s.route || distance(end, s.route.end) > 0.66 || s.route.expires < t) {
      const way = line(s, end) ? [end] : search(s, end)
      const wait = !way && unfinished
      s.route = { points: way || [end], end: point(end.x, end.z), expires: t + (way ? 1.55 : wait ? 0.1 : 4.5), wait }
    }
    if (s.route.wait) return s
    const points = s.route.points
    while (points.length > 1 && (distance(s, points[0]) < 0.26 || line(s, points[1], 0.399))) points.shift()
    return points.length === 1 ? end : points[0]
  }
  return { path, next }
}

// Choose a single place to step back to, with a larger release radius
// so a small change of separation cannot start another step.
function spaceAtStop(s, will, age, road) {
  if (will.away || s.order || s.busy || s.arrived == null || age < 1.6) return null
  if (s.gaveRoom)
    return s.stop === s.gaveRoom.stop && distance(will, s) < 1.58 ? s.gaveRoom : null
  if (s.speed >= 0.16 || will.speed >= 0.55 || (s.action !== 'idle' && s.action !== 'listen')) return null
  const d = distance(s, will)
  if (d < 0.01 || d >= 0.76 || abs(delta(atan2(will.x - s.x, will.z - s.z), s.angle)) >= 1.26) return null
  const k = min(0.36, 0.95 - d) / d
  const q = { x: s.x + (s.x - will.x) * k, z: s.z + (s.z - will.z) * k, stop: s.stop }
  if (!road.line(s, q, s.r) || (s.zone && !s.zone.open(q.x, q.z, s.r))) return null
  if (s.neighbours?.some((p) => p !== will && distance(p, q) < s.r + p.r + 0.07)) return null
  return q
}

// Running feet are heard. Someone in the way of them gets clear with a quick
// step to the side he is nearer. The old, those taken up with their work or a
// song, and about one in eight of the rest notice too late, so a run through a
// crowd still wants steering.
function sidestep(s, will) {
  const v = will.speed
  if (will.away || v < 3.4 || s.busy || s.seat) return null
  const dx = s.x - will.x, dz = s.z - will.z
  if (abs(dx) > 7 || abs(dz) > 7) return null
  const ux = will.vx / v, uz = will.vz / v
  const ahead = dx * ux + dz * uz, across = dz * ux - dx * uz
  const room = s.r + will.r + 0.3
  const taken = s.speed < 0.3 && s.action !== 'idle' && s.action !== 'listen'
  const slow = taken || s.d?.age > 62 || s.index % 8 === 3
  if (ahead < -0.1 || ahead > v * (slow ? 0.12 : 0.85) || abs(across) > room) return (s.jumps = null)
  // Once begun, the step goes on to the same side.
  const side = (s.jumps ||= { side: across < 0 ? -1 : 1 }).side
  const pace = min(2.7, 0.5 + (room - side * across) / max(0.16, ahead / v))
  return { x: -uz * side * pace, z: ux * side * pace }
}

// Steering selects a destination. The Street solver owns momentum, contact,
// the secondary recovery step and how much control remains after a bump.
export function walkTo(s, age, goal, facing, pace, sim, road) {
  let x = 0,
    z = 0
  const will = sim.people[0]
  const aside = spaceAtStop(s, will, age, road)
  s.gaveRoom = aside
  const gap = distance(s, goal)
  if (aside) {
    // One short reverse step, still facing the visitor. The ordinary
    // planted feet and collision solver remain in charge of the move.
    const dx = aside.x - s.x, dz = aside.z - s.z
    const k = min(3.05, 0.72 / max(0.001, hypot(dx, dz)))
    if (dx * (s.x - will.x) + dz * (s.z - will.z) > 0) {
      x = dx * k
      z = dz * k
    }
    facing = will
  } else if (gap > 0.12) {
    const q = waypoint(s, goal, sim, road),
      d = max(distance(s, q), 0.01)
    const speed = min(gap * 3.3, pace)
    x = (speed * (q.x - s.x)) / d
    z = (speed * (q.z - s.z)) / d
    // Measure every neighbour against the planned heading. Composing
    // one turn per neighbour could turn a walker all the way around.
    const avoid = s.avoid
    let pull = 0, dir = 0, priority = 0, passing
    for (const other of s.neighbours || sim.people) {
      if (other === s || other.away || (other.type && avoid.points)) continue
      const dx = other.x - s.x,
        dz = other.z - s.z
      if (abs(dx) > 1.59 || abs(dz) > 1.59) continue
      const along = (dx * x + dz * z) / speed,
        side = (dz * x - dx * z) / speed
      const span = s.r + other.r + 0.175
      if (along < 0 || along > 1.42 || abs(side) > span) continue
      // Make room for passers. People still collide if Will walks into them.
      const yieldTo = other.index === 0 ? 0.98 : other.speed < 0.21 ? 0.87 : 0.65
      const strength = yieldTo * (1 - abs(side) / span) * clamp((1.48 - along) * 1.8)
      const same = other.id && avoid.passing === other.id
      const score = strength + (same ? 0.08 : 0)
      if (score <= priority) continue
      priority = score
      passing = other.id
      pull = strength
      // Commit to a side past the centre line until there is room to
      // straighten. On a head-on approach both take their own right.
      dir = same && abs(side) < span * 0.47 ? avoid.side : abs(side) < 0.093 ? 1 : -Math.sign(side)
    }
    avoid.passing = passing
    avoid.side = dir
    const turn = dir * pull * 1.32, k = 1 - 0.59 * pull, ox = x
    x = x * k - z * turn
    z = z * k + ox * turn
    const scale = min(1, pace / max(0.01, hypot(x, z)))
    x *= scale
    z *= scale
  }
  // Somebody running straight at them: they jump out of his way.
  const jump = !aside && age >= 1.25 && sidestep(s, will)
  if (jump) {
    x = 0.35 * x + jump.x
    z = 0.35 * z + jump.z
    facing = null
  }
  const look = age < 1.6 || jump ? will : facing
  let a = look ? atan2(look.x - s.x, look.z - s.z) : s.angle
  // People turn towards where they mean to go before they step off, so no
  // one walks backwards: the further the way lies from their facing, the
  // slower they set out. Under way they face the way they mean to go.
  const want = hypot(x, z)
  if (!aside && !jump && want > 0.3 && age >= 1.25) {
    a = atan2(x, z)
    const k = clamp(1.3 - abs(delta(a, s.angle)) / 1.45)
    x *= k
    z *= k
  }
  if (age < 0.48) {
    const drag = exp(-DT * (s.react.kind === 'brace' ? 7 : 3.85))
    s.vx *= drag
    s.vz *= drag
  } else {
    if (age < 1.19) x = z = 0
    s.vx = ease(s.vx, x, 10, s.distant && !s.busy ? 4 * DT : DT)
    s.vz = ease(s.vz, z, 10, s.distant && !s.busy ? 4 * DT : DT)
  }
  if (!aside && !jump && want <= 0.3 && hypot(s.vx, s.vz) > 0.3 && age >= 1.25) a = atan2(s.vx, s.vz)
  s.angle += delta(a, s.angle) * (1 - exp(-DT * (age < 0.29 ? 1.5 : s.distant && !s.busy ? 25.44 : 6.36)))
  const glance = look || will
  const sees = delta(atan2(glance.x - s.x, glance.z - s.z), s.angle)
  s.look = ease(
    s.look,
    abs(sees) < 1.54 && (look || distance(will, s) < 2.9) ? clamp(sees, -0.87, 0.87) : 0,
    6,
  )
}
