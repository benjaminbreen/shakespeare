// The town's routes know the buildings. A crate left on the way or a
// crowd in a doorway can close a link after the route has been chosen.
// Search only the few metres around a blockage, then rejoin that route.
const { abs, hypot, min, max, round } = Math
const step = 0.375, span = 13, width = 2 * span + 1, size = width * width
const start = (size - 1) / 2
const state = new Int8Array(size), previous = new Int16Array(size)
const costs = new Float32Array(size), rank = new Float32Array(size)
const queue = new Int16Array(size)
const dx = [1, 0, -1, 0, 1, -1, -1, 1], dz = [0, 1, 0, -1, 1, 1, -1, -1]
const X = (i) => (i % width - span) * step
const Z = (i) => (Math.floor(i / width) - span) * step

// Expanded cargo footprint. A square case needs space at the corners,
// a barrel only at its rim.
function covers(p, x, z, r) {
  const u = abs(x - p.x), v = abs(z - p.z)
  if (p.box) return u < p.box + r && v < p.box + r
  return u * u + v * v < (r + p.r) ** 2
}

function blocked(s, q, sim, margin = 0.14) {
  if (!sim.cargoAt) return false
  const here = sim.cargoAt(s.x, s.z)
  if (!here.length) return false
  const x = q.x - s.x, z = q.z - s.z, d = max(0.001, hypot(x, z))
  for (const p of here) {
    const along = ((p.x - s.x) * x + (p.z - s.z) * z) / d
    if (along <= 0 || along > 2.15) continue
    const u = min(1, along / d)
    if (covers(p, s.x + u * x, s.z + u * z, s.r + margin)) return true
  }
  return false
}

// A short, bounded eight-way search. Keep the working arrays here, and
// only the smoothed turning points on the walker. A new search reads
// current doors and cargo, so nothing needs to rebuild the town graph.
function around(s, q, sim, road) {
  const x = q.x - s.x, z = q.z - s.z
  const scale = min(1, (span - 2) * step / max(abs(x), abs(z)))
  const gx = x * scale, gz = z * scale
  const goal = start + round(gx / step) + width * round(gz / step)
  const people = []
  for (const p of sim.people) {
    if (p !== s && !p.away && p.speed < 0.26 && abs(p.x - s.x) < 6 && abs(p.z - s.z) < 6) people.push(p)
  }
  for (const p of s.neighbours || []) if (p.index === -1) people.push(p)
  const pos = {}
  function clear(x, z) {
    pos.x = x
    pos.z = z
    const r = s.r + 0.055
    if (s.zone) {
      if (!s.zone.open(x, z, r)) return false
    } else if (sim.limits) {
      const { minX, maxX, minZ, maxZ } = sim.limits
      if (x < minX + r || x > maxX - r || z < minZ + r || z > maxZ - r) return false
    }
    if (!road.clear(pos, r)) return false
    if (sim.cargoAt) for (const p of sim.cargoAt(x, z)) if (covers(p, x, z, r + 0.09)) return false
    for (const p of people) if (covers(p, x, z, r)) return false
    return true
  }
  // -1 is blocked, 0 untested, 1 clear, 2 queued and 3 visited.
  function open(i) {
    if (state[i] === 0) state[i] = clear(s.x + X(i), s.z + Z(i)) ? 1 : -1
    return state[i] > 0
  }
  state.fill(0)
  state[start] = 2
  costs[start] = rank[start] = 0
  let count = 1, best = start, left = hypot(gx, gz)
  queue[0] = start
  for (let visit = 0; count && visit < 160; visit++) {
    let j = 0
    for (let k = 1; k < count; k++) if (rank[queue[k]] < rank[queue[j]]) j = k
    const i = queue[j]
    queue[j] = queue[--count]
    state[i] = 3
    const remaining = hypot(X(i) - gx, Z(i) - gz)
    // A point through a shop door can be nearer as the crow flies and
    // still be a dead end. Rejoin only where the next link is in sight.
    if (remaining < left && road.line({ x: s.x + X(i), z: s.z + Z(i) }, q, s.r)) {
      left = remaining
      best = i
      if (i === goal || remaining < 0.28 || (remaining < 0.78 && !open(goal))) break
    }
    if (i < width || i >= size - width || i % width === 0 || i % width === width - 1) continue
    for (let n = 0; n < 8; n++) {
      const next = i + dx[n] + dz[n] * width
      if (state[next] === 3 || !open(next)) continue
      if (n >= 4 && (!open(i + dx[n]) || !open(i + dz[n] * width))) continue
      const cost = costs[i] + (n < 4 ? step : step * Math.SQRT2)
      if (state[next] === 2 && cost >= costs[next]) continue
      if (state[next] !== 2) queue[count++] = next
      state[next] = 2
      costs[next] = cost
      rank[next] = cost + 1.12 * hypot(X(next) - gx, Z(next) - gz)
      previous[next] = i
    }
  }
  const points = []
  function straight(a, b) {
    const n = Math.ceil(hypot(X(a) - X(b), Z(a) - Z(b)) / 0.17)
    for (let i = 1; i < n; i++)
      if (!clear(s.x + X(a) + (X(b) - X(a)) * i / n, s.z + Z(a) + (Z(b) - Z(a)) * i / n)) return false
    return true
  }
  while (best !== start) {
    points.unshift({ x: s.x + X(best), z: s.z + Z(best) })
    let i = previous[best]
    while (i !== start && straight(previous[i], best)) i = previous[i]
    best = i
  }
  return points
}

export function waypoint(s, goal, sim, road) {
  const t = sim.clock
  let a = s.avoid
  if (!a || abs(goal.x - a.x) + abs(goal.z - a.z) > 0.66 || t - a.last > 0.45) {
    a = s.avoid = { x: goal.x, z: goal.z, ax: s.x, az: s.z, moved: t, probe: 0, pause: 0 }
  }
  a.last = t
  if (a.pause > t) return s
  if (hypot(s.x - a.ax, s.z - a.az) > 0.21) {
    a.ax = s.x
    a.az = s.z
    a.moved = t
  }
  let stalled = t - a.moved > 0.93
  if (a.points) {
    while (a.points.length && hypot(s.x - a.points[0].x, s.z - a.points[0].z) < 0.24) a.points.shift()
    // Check for loads pushed onto the detour itself. Replan only if
    // they block the walker, so small movements don't change the path.
    if (!stalled && a.points.length) {
      if (t < a.probe) return a.points[0]
      a.probe = t + 0.19
      if (!blocked(s, a.points[0], sim, -0.025)) return a.points[0]
      stalled = true
    }
    a.points = null
    s.route = null
  }
  const q = road.next(s, goal, t)
  if (t < a.probe && !stalled) return q
  a.probe = t + 0.14
  if (!stalled && a.blocked === undefined && !blocked(s, q, sim)) return q
  a.moved = t
  const next = s.route?.points[1]
  const target = next && hypot(q.x - s.x, q.z - s.z) < 2 ? next : q
  const points = around(s, target, sim, road)
  if (points.length) {
    a.points = points
    a.blocked = undefined
    return points[0]
  }
  // A completely blocked alley calls for a pause. Retry after the
  // crowd has moved instead of shuffling into the obstacle each frame.
  a.blocked ??= t
  a.pause = t + 0.68 + 0.07 * (s.index % 5)
  a.probe = a.pause
  return s
}
