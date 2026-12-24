// Will goes over to something he has been sent to: round what stands in the
// way, by the shortest path over a small grid, and no farther than across
// the street. Any key that moves him takes over from this at once.
const { hypot, abs, min, max, sin, cos, atan2 } = Math
const CELL = 0.32, SPAN = 21

// `open(x, z)` says whether he can stand there and `clear(a, b)` whether he
// can walk straight from one point to the other. `done(x, z)` is true where
// he would be near enough. Returns the corners of the way, or null.
export function way(from, to, open, clear, done) {
  if (done(from.x, from.z)) return []
  const reach = hypot(to.x - from.x, to.z - from.z) + 5, key = (i, j) => i * 4096 + j
  const at = (i, j) => ({ x: from.x + i * CELL, z: from.z + j * CELL })
  const guess = (i, j) => hypot(from.x + i * CELL - to.x, from.z + j * CELL - to.z)
  const seen = new Map([[key(0, 0), { i: 0, j: 0, g: 0, from: null }]])
  const list = [{ i: 0, j: 0, f: guess(0, 0) }], shut = new Set()
  for (let n = 0; list.length && n < 2600; n++) {
    let best = 0
    for (let k = 1; k < list.length; k++) if (list[k].f < list[best].f) best = k
    const { i, j } = list.splice(best, 1)[0], k = key(i, j)
    if (shut.has(k)) continue
    shut.add(k)
    const p = at(i, j), here = seen.get(k)
    if ((i || j) && done(p.x, p.z)) {
      const path = []
      for (let q = here; q; q = q.from) path.push(at(q.i, q.j))
      path.reverse()
      path[0] = { x: from.x, z: from.z }
      // Cut the corners that can be cut.
      const out = []
      for (let a = 0; a < path.length - 1; ) {
        let b = path.length - 1
        while (b > a + 1 && !clear(path[a], path[b])) b--
        out.push(path[b])
        a = b
      }
      return out
    }
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      if (!a && !b) continue
      const I = i + a, J = j + b, q = key(I, J)
      if (shut.has(q) || max(abs(I), abs(J)) > SPAN * 3) continue
      const s = at(I, J)
      if (hypot(s.x - from.x, s.z - from.z) > reach || !open(s.x, s.z)) continue
      if (a && b && (!open(p.x + a * CELL, p.z) || !open(p.x, p.z + b * CELL))) continue
      const g = here.g + CELL * hypot(a, b), was = seen.get(q)
      if (was && was.g <= g) continue
      seen.set(q, { i: I, j: J, g, from: here })
      list.push({ i: I, j: J, f: g + guess(I, J) })
    }
  }
  return null
}

// Going along it. `step` gives the way he should move now, in metres a
// second, or null when he is there or can get no farther.
export function walker(path, goal) {
  let stuck = 0, last = null
  return {
    get left() {
      return path.length
    },
    step(p, dt, pace) {
      while (path.length && hypot(path[0].x - p.x, path[0].z - p.z) < (path.length > 1 ? 0.3 : 0.12)) path.shift()
      if (!path.length) return null
      if (last && hypot(last.x - p.x, last.z - p.z) < pace * dt * 0.25) stuck += dt
      else stuck = max(0, stuck - dt * 2)
      last = { x: p.x, z: p.z }
      if (stuck > 0.9) return null
      const a = atan2(path[0].x - p.x, path[0].z - p.z), rest = path.length > 1 ? 9 : hypot(path[0].x - p.x, path[0].z - p.z)
      const v = min(pace, 0.9 + rest * 3)
      return { x: sin(a) * v, z: cos(a) * v }
    },
    get jammed() {
      return stuck > 0.9
    },
    goal,
  }
}
