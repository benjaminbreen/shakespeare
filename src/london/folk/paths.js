// The surveyed streets as a graph of corners, in the axes of the place's
// town, for walkers on errands. Roads that share a point meet there; a
// road that ends against the side of another is joined to it where it
// ends. Paths are found by A* over the corners and are lists of points.
const { hypot, floor, min, max } = Math

export function streetGraph(roads, toPlace) {
  const nodes = []
  const bins = new Map(),
    size = 8
  const key = (i, j) => i * 4096 + j
  function find(x, z, r) {
    let best = null,
      near = r
    const i0 = floor((x - r) / size),
      i1 = floor((x + r) / size),
      j0 = floor((z - r) / size),
      j1 = floor((z + r) / size)
    for (let i = i0; i <= i1; i++)
      for (let j = j0; j <= j1; j++)
        for (const n of bins.get(key(i, j)) || []) {
          const d = hypot(n.x - x, n.z - z)
          if (d < near) {
            near = d
            best = n
          }
        }
    return best
  }
  function node(x, z, width, name) {
    const old = find(x, z, 1.5)
    if (old) {
      old.width = max(old.width, width)
      return old
    }
    const n = { id: nodes.length, x, z, width, name, links: [] }
    nodes.push(n)
    const k = key(floor(x / size), floor(z / size))
    if (!bins.has(k)) bins.set(k, [])
    bins.get(k).push(n)
    return n
  }
  function link(a, b, road) {
    if (a === b || a.links.some((l) => l.to === b)) return
    const d = hypot(a.x - b.x, a.z - b.z)
    a.links.push({ to: b, d, road })
    b.links.push({ to: a, d, road })
  }
  // Roads in place axes, as lists of points.
  const lines = roads
    .filter((r) => r.points.length > 1 && r.width >= 2.2)
    .map((r) => ({ road: r, points: r.points.map(([x, z]) => toPlace(x, z)) }))
  // Where a road ends against another's side, put a point in that side.
  const extra = lines.map(() => [])
  for (const [k, line] of lines.entries())
    for (const end of [line.points[0], line.points.at(-1)])
      for (const [m, other] of lines.entries()) {
        if (m === k) continue
        const p = other.points
        for (let i = 1; i < p.length; i++) {
          const [ax, az] = p[i - 1],
            [bx, bz] = p[i]
          const dx = bx - ax,
            dz = bz - az,
            l2 = dx * dx + dz * dz
          if (!l2) continue
          const t = ((end[0] - ax) * dx + (end[1] - az) * dz) / l2
          if (t <= 0.02 || t >= 0.98) continue
          const x = ax + t * dx,
            z = az + t * dz
          if (hypot(x - end[0], z - end[1]) < 4.5) extra[m].push({ i, t, x, z, end })
        }
      }
  const ends = []
  for (const [k, line] of lines.entries()) {
    const { road } = line
    let prev = null
    const p = line.points
    for (let i = 0; i < p.length; i++) {
      // The side points that fall on the segment before this point, in order.
      if (i)
        for (const e of extra[k].filter((e) => e.i === i).sort((a, b) => a.t - b.t)) {
          const n = node(e.x, e.z, road.width, road.name)
          link(prev, n, road)
          prev = n
          ends.push([e.end, n, road])
        }
      const n = node(p[i][0], p[i][1], road.width, road.name)
      if (prev) link(prev, n, road)
      prev = n
    }
  }
  for (const [[x, z], n, road] of ends) {
    const m = find(x, z, 1.6)
    if (m) link(m, n, road)
  }
  // Long straight runs are cut so a walker can turn off midway.
  for (const n of [...nodes])
    for (const l of [...n.links]) {
      if (l.d < 30 || n.id > l.to.id) continue
      const a = n,
        b = l.to,
        parts = Math.ceil(l.d / 20)
      a.links.splice(a.links.indexOf(l), 1)
      b.links.splice(b.links.findIndex((q) => q.to === a), 1)
      let prev = a
      for (let j = 1; j < parts; j++) {
        const m = node(a.x + ((b.x - a.x) * j) / parts, a.z + ((b.z - a.z) * j) / parts, l.road.width, l.road.name)
        link(prev, m, l.road)
        prev = m
      }
      link(prev, b, l.road)
    }

  // The corner nearest a point, within r metres.
  const nearest = (x, z, r = 40) => find(x, z, r)
  // Corners at a range of distances from a point, for choosing where a
  // walker comes from or goes to.
  function around(x, z, lo, hi) {
    const out = []
    const i0 = floor((x - hi) / size),
      i1 = floor((x + hi) / size),
      j0 = floor((z - hi) / size),
      j1 = floor((z + hi) / size)
    for (let i = i0; i <= i1; i++)
      for (let j = j0; j <= j1; j++)
        for (const n of bins.get(key(i, j)) || []) {
          const d = hypot(n.x - x, n.z - z)
          if (d >= lo && d <= hi) out.push(n)
        }
    return out
  }
  // The shortest way between two corners, as points, or null. `cost`
  // may weigh a link, say to keep a walker to the wider streets.
  const best = new Float64Array(0)
  let g = best,
    from = new Int32Array(0),
    mark = new Int32Array(0),
    stamp = 0
  function path(a, b, limit = 4000) {
    if (!a || !b) return null
    if (g.length < nodes.length) {
      g = new Float64Array(nodes.length)
      from = new Int32Array(nodes.length)
      mark = new Int32Array(nodes.length)
    }
    stamp++
    const open = [a]
    g[a.id] = 0
    from[a.id] = -1
    mark[a.id] = stamp
    const done = new Set()
    while (open.length) {
      let k = 0
      for (let i = 1; i < open.length; i++)
        if (g[open[i].id] + hypot(open[i].x - b.x, open[i].z - b.z) < g[open[k].id] + hypot(open[k].x - b.x, open[k].z - b.z)) k = i
      const n = open[k]
      open[k] = open.at(-1)
      open.pop()
      if (n === b) {
        const out = []
        for (let id = b.id; id !== -1; id = from[id]) out.push(nodes[id])
        return out.reverse().map((m) => ({ x: m.x, z: m.z, width: m.width, name: m.name }))
      }
      done.add(n.id)
      if (g[n.id] > limit) continue
      for (const { to, d, road } of n.links) {
        if (done.has(to.id)) continue
        // Narrow alleys cost a little more, so walkers keep to the streets.
        const cost = g[n.id] + d * (road.width < 3 ? 1.4 : 1)
        if (mark[to.id] === stamp && cost >= g[to.id]) continue
        if (mark[to.id] !== stamp) open.push(to)
        mark[to.id] = stamp
        g[to.id] = cost
        from[to.id] = n.id
      }
    }
    return null
  }
  return { nodes, nearest, around, path }
}

// A path with its running length, and the point a given distance along it.
export function measured(points) {
  const at = [0]
  for (let i = 1; i < points.length; i++)
    at.push(at[i - 1] + hypot(points[i].x - points[i - 1].x, points[i].z - points[i - 1].z))
  return { points, at, length: at.at(-1) }
}

// Where on a measured path, `u` metres along it, offset `side` metres to
// the right of the way. Writes into `out` and returns it.
export function along(p, u, side, out) {
  const { points, at } = p
  u = min(max(u, 0), p.length)
  let i = 1
  while (i < points.length - 1 && at[i] < u) i++
  const a = points[i - 1],
    b = points[i] || a
  const d = at[i] - at[i - 1] || 1
  const t = min(1, max(0, (u - at[i - 1]) / d))
  const dx = (b.x - a.x) / d,
    dz = (b.z - a.z) / d
  out.x = a.x + (b.x - a.x) * t - dz * side
  out.z = a.z + (b.z - a.z) * t + dx * side
  out.dx = dx
  out.dz = dz
  out.width = min(a.width, b.width)
  return out
}

// How far along a measured path the point nearest p lies, looking only
// near `from` metres along it.
export function progress(p, from, x, z) {
  const { points, at } = p
  let best = from,
    near = Infinity
  for (let i = 1; i < points.length; i++) {
    if (at[i] < from - 12 || at[i - 1] > from + 16) continue
    const a = points[i - 1],
      b = points[i]
    const dx = b.x - a.x,
      dz = b.z - a.z,
      l2 = dx * dx + dz * dz || 1
    const t = min(1, max(0, ((x - a.x) * dx + (z - a.z) * dz) / l2))
    const d = hypot(a.x + dx * t - x, a.z + dz * t - z)
    if (d < near) {
      near = d
      best = at[i - 1] + t * Math.sqrt(l2)
    }
  }
  return best
}
