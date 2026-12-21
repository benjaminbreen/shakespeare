// The survey is independent of the rendered districts and their load order.
// Split public street lines once, then find the shortest walk between any
// two projections onto them. Indoor stops lead to their approach in the street.
import { roads } from './streets.js'
export { roads }

const distance = ([n, e], [N, E]) => Math.hypot(n - N, e - E)
const tolerance = 1e-8
const along = (line, t) => [line.a[0] + line.dn * t, line.a[1] + line.de * t]
const fraction = (line, n, e) => ((n - line.a[0]) * line.dn + (e - line.a[1]) * line.de) / line.length2

function segment(a, b, name) {
  const dn = b[0] - a[0], de = b[1] - a[1]
  return { a, b, dn, de, length2: dn * dn + de * de, name }
}

// A T junction counts even where a street ends in the middle of another.
// Sweep north, comparing only street segments whose bounding boxes overlap.
function junctions(streets) {
  const lines = []
  for (const { name, points } of streets) {
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i]
      if (distance(a, b) < tolerance) continue
      lines.push({
        ...segment(a, b, name), cuts: [0, 1],
        south: Math.min(a[0], b[0]), north: Math.max(a[0], b[0]),
        west: Math.min(a[1], b[1]), east: Math.max(a[1], b[1]),
      })
    }
  }
  lines.sort((l, r) => l.south - r.south)
  const cut = (line, t) => {
    if (t > tolerance && t < 1 - tolerance) line.cuts.push(t)
  }
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i]
    for (let j = i + 1; j < lines.length; j++) {
      const r = lines[j]
      if (r.south > l.north + tolerance) break
      if (r.east < l.west - tolerance || r.west > l.east + tolerance) continue
      const det = l.dn * r.de - l.de * r.dn
      const n = r.a[0] - l.a[0], e = r.a[1] - l.a[1]
      const u = n * r.de - e * r.dn, v = n * l.de - e * l.dn
      if (Math.abs(det) < tolerance) {
        if (Math.abs(u) < tolerance) {
          for (const p of [l.a, l.b]) cut(r, fraction(r, ...p))
          for (const p of [r.a, r.b]) cut(l, fraction(l, ...p))
        }
      } else if (Math.min(u / det, v / det) >= -tolerance && Math.max(u / det, v / det) <= 1 + tolerance) {
        cut(l, u / det)
        cut(r, v / det)
      }
    }
  }
  return lines
}

export function walkNetwork(streets) {
  const nodes = new Map(), edges = []
  function node(point) {
    // Sub-millimetre rounding only for the key, to absorb projection error.
    const key = Math.round(point[0] * 1e5) + '/' + Math.round(point[1] * 1e5)
    if (!nodes.has(key)) nodes.set(key, { point, links: [] })
    return nodes.get(key)
  }
  for (const line of junctions(streets)) {
    let a = node(line.a)
    for (const t of line.cuts.sort((a, b) => a - b)) {
      const b = node(along(line, t))
      if (a === b) continue
      const edge = segment(a.point, b.point, line.name)
      edges.push({ ...edge, ends: [a, b] })
      a.links.push({ to: b, name: edge.name })
      b.links.push({ to: a, name: edge.name })
      a = b
    }
  }

  function nearest([n, e]) {
    let best = Infinity, hit = null
    for (const edge of edges) {
      const t = Math.min(1, Math.max(0, fraction(edge, n, e)))
      const dn = (edge.a[0] - n) + edge.dn * t, de = (edge.a[1] - e) + edge.de * t
      const d = dn * dn + de * de
      if (d < best) {
        hit = { edge, point: along(edge, t) }
        best = d
      }
    }
    return hit
  }

  function itinerary(end) {
    const points = [end.point], names = []
    for (let q = end; q.prev; q = q.prev) {
      if (distance(q.point, q.prev.point) < tolerance) continue
      points.push(q.prev.point)
      if (q.name !== names.at(-1)) names.push(q.name)
    }
    return { points: points.reverse(), names: names.reverse(), distance: end.cost }
  }

  // A* with temporary start and end points. No mutation of the shared graph.
  function route(a, b) {
    const start = nearest(a), end = nearest(b)
    if (!start || !end) return null
    const costs = new Map(), queue = []
    function offer(to, prev, name) {
      const cost = prev.cost + distance(to.point, prev.point)
      if (cost >= (costs.get(to) ?? Infinity)) return
      costs.set(to, cost)
      const rank = cost + distance(to.point, end.point)
      const step = { to, point: to.point, cost, rank, prev, name }
      let i = queue.length
      while (i && queue[i - 1].rank < rank) i--
      queue.splice(i, 0, step)
    }
    const first = { point: start.point, cost: 0 }
    if (start.edge === end.edge) offer(end, first, start.edge.name)
    else for (const to of start.edge.ends) offer(to, first, start.edge.name)
    while (queue.length) {
      const step = queue.pop()
      if (step.to === end) return itinerary(step)
      if (step.cost > costs.get(step.to)) continue
      if (end.edge.ends.includes(step.to)) offer(end, step, end.edge.name)
      for (const { to, name } of step.to.links) offer(to, step, name)
    }
    return null
  }

  // How far every place lies from one point along the streets, out to
  // `limit` metres. The answer is a question that can be asked again and
  // again: given a point, the length of the walk there, or Infinity.
  function reach(from, limit = Infinity) {
    const start = nearest(from), costs = new Map(), queue = []
    if (!start) return () => Infinity
    const off = distance(from, start.point)
    function offer(to, cost) {
      if (cost > limit || cost >= (costs.get(to) ?? Infinity)) return
      costs.set(to, cost)
      let i = queue.length
      while (i && queue[i - 1].cost < cost) i--
      queue.splice(i, 0, { to, cost })
    }
    for (const to of start.edge.ends) offer(to, off + distance(start.point, to.point))
    while (queue.length) {
      const { to, cost } = queue.pop()
      if (cost > costs.get(to)) continue
      for (const link of to.links) offer(link.to, cost + distance(to.point, link.to.point))
    }
    return (point, hit = nearest(point)) => {
      if (!hit) return Infinity
      const aside = distance(point, hit.point)
      let best = hit.edge === start.edge ? off + distance(start.point, hit.point) : Infinity
      for (const end of hit.edge.ends) best = Math.min(best, (costs.get(end) ?? Infinity) + distance(end.point, hit.point))
      return best + aside
    }
  }
  // Points of the streets whose walk from here is between `lo` and `hi`
  // metres, one every `step` metres.
  function spread(from, lo, hi, step = 7) {
    const walk = reach(from, hi), out = []
    for (const edge of edges) {
      const l = Math.sqrt(edge.length2)
      // Too far off to be worth a question.
      const n = (edge.a[0] + edge.b[0]) / 2, e = (edge.a[1] + edge.b[1]) / 2
      if (distance([n, e], from) > hi + l / 2) continue
      for (let k = 0, m = Math.max(1, Math.round(l / step)); k < m; k++) {
        const point = along(edge, (k + 0.5) / m), d = walk(point, { edge, point })
        if (d >= lo && d <= hi) out.push({ point, walk: d })
      }
    }
    return out
  }
  return { route, reach, spread, nearest, snap: point => nearest(point)?.point ?? null }
}

export const { route, reach, spread, nearest, snap } = walkNetwork(roads)
