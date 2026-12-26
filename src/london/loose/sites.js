// Ground for the places of play on the surveyed streets (london/loose.js).
// What stands at the shop doors is settled by clutter/planner.js.
const { abs, hypot, sin, cos, atan2, PI, floor, min, max } = Math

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
