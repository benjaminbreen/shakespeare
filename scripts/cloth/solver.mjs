// A piece of cloth hung on a figure, by position-based dynamics in small steps
// (Macklin and others, "Small Steps in Physics Simulation", 2019). The cloth is
// a grid of points. Threads along both ways keep their length, diagonals resist
// shearing weakly, and threads of two squares resist bending.
const { sin, cos, min, max, abs, hypot, floor, sqrt } = Math

// `cut.point(u, v)` is the smooth shape that the garment would have if it
// were moulded, `cut.wide(u, v)` how many times wider the cloth is there, and
// `cut.long(u, v)` how many times longer. What is over has to fall into folds.
export function hang(cut, { columns, rows, seconds = 3.2, seed = 1 }) {
  const wrap = !!cut.wrap, w = wrap ? columns : columns + 1, h = rows + 1, n = w * h
  const x = new Float64Array(3 * n), p = new Float64Array(3 * n), v = new Float64Array(3 * n), inv = new Float64Array(n).fill(1)
  let state = seed * 7919 + 13
  const chance = () => ((state = (state * 48271) % 2147483647) / 2147483647)
  const smooth = new Float64Array(3 * n)
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const k = 3 * (j * w + i), q = cut.point(i / columns, j / rows)
      for (let c = 0; c < 3; c++) smooth[k + c] = q[c]
      if (cut.held(i / columns, j / rows)) inv[j * w + i] = 0
    }
  // Threads: [a, b, rest length, softness].
  const A = [], B = [], L = [], C = []
  const thread = (i, j, k, l, soft) => {
    if (l < 0 || l >= h || j < 0 || j >= h) return
    if (wrap) k = (k + w) % w
    else if (k < 0 || k >= w) return
    const a = j * w + i, b = l * w + k
    const u = (i / columns + (k < i - columns / 2 ? k / columns + 1 : k / columns)) / 2, t = (j + l) / 2 / rows
    let dx = smooth[3 * a] - smooth[3 * b], dy = smooth[3 * a + 1] - smooth[3 * b + 1], dz = smooth[3 * a + 2] - smooth[3 * b + 2]
    const across = k !== i, down = l !== j
    const s = across && down
      ? sqrt((cut.wide(u % 1, t) ** 2 + cut.long(u % 1, t) ** 2) / 2)
      : across ? cut.wide(u % 1, t) : cut.long(u % 1, t)
    A.push(a), B.push(b), L.push(hypot(dx, dy, dz) * s), C.push(soft)
  }
  const { stiff = 1 } = cut
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      thread(i, j, i, j + 1, 2e-8)
      thread(i, j, i + 1, j, 2e-8)
      thread(i, j, i + 1, j + 1, 2.4e-4)
      thread(i, j, i - 1, j + 1, 2.4e-4)
      thread(i, j, i + 2, j, 1.5e-2 / stiff)
      thread(i, j, i, j + 2, 1.5e-2 / stiff)
      if (cut.fine) thread(i, j, i + 4, j, 6e-2 / stiff), thread(i, j, i, j + 4, 6e-2 / stiff)
    }
  const m = A.length, a_ = Int32Array.from(A), b_ = Int32Array.from(B), l_ = Float64Array.from(L), c_ = Float64Array.from(C)
  // Work through the threads in a mixed order, so that no way is favoured.
  const order = Int32Array.from({ length: m }, (_, i) => i)
  for (let i = m - 1; i > 0; i--) {
    const j = floor(chance() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  // Start a little out from the smooth shape, already waved.
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const k = 3 * (j * w + i), u = i / columns, t = j / rows
      const [ox, oy, oz] = cut.start(u, t, chance)
      const free = inv[j * w + i]
      x[k] = smooth[k] + free * ox
      x[k + 1] = smooth[k + 1] + free * oy
      x[k + 2] = smooth[k + 2] + free * oz
    }
  const steps = 14, dt = 1 / 60 / steps, frames = Math.round(seconds * 60)
  const thick = cut.thick ?? 0.004
  let spacing = 0
  for (let i = 0; i < m; i++) if (c_[i] < 1e-6) spacing += l_[i]
  spacing /= c_.filter((c) => c < 1e-6).length
  const cell = max(0.012, 0.9 * spacing), near = min(0.011, 0.62 * spacing)
  const heads = new Int32Array(16384), next = new Int32Array(n)
  const hash = (i, j, k) => ((i * 73856093) ^ (j * 19349663) ^ (k * 83492791)) & 16383
  for (let f = 0; f < frames; f++) {
    // Cloth does not pass through itself: keep points that are not neighbours
    // apart. Looked up once a frame, which is enough at this speed.
    const pairs = []
    if (!cut.single) {
      heads.fill(-1)
      for (let i = 0; i < n; i++) {
        const q = hash(floor(x[3 * i] / cell), floor(x[3 * i + 1] / cell), floor(x[3 * i + 2] / cell))
        next[i] = heads[q]
        heads[q] = i
      }
      for (let i = 0; i < n; i++) {
        const ci = floor(x[3 * i] / cell), cj = floor(x[3 * i + 1] / cell), ck = floor(x[3 * i + 2] / cell)
        for (let q = -1; q < 2; q++) for (let r = -1; r < 2; r++) for (let s = -1; s < 2; s++)
          for (let o = heads[hash(ci + q, cj + r, ck + s)]; o >= 0; o = next[o]) {
            if (o <= i) continue
            let di = abs((o % w) - (i % w))
            if (wrap) di = min(di, w - di)
            if (di < 3 && abs(floor(o / w) - floor(i / w)) < 3) continue
            if (hypot(x[3 * i] - x[3 * o], x[3 * i + 1] - x[3 * o + 1], x[3 * i + 2] - x[3 * o + 2]) < 1.8 * near) pairs.push(i, o)
          }
      }
    }
    const gravity = -9.8 * min(1, (f + 6) / 40), drag = Math.exp(-(f < frames * 0.55 ? 1.6 : 5) * dt)
    for (let step = 0; step < steps; step++) {
      for (let i = 0; i < n; i++) {
        const k = 3 * i
        p[k] = x[k], p[k + 1] = x[k + 1], p[k + 2] = x[k + 2]
        if (!inv[i]) continue
        v[k] *= drag
        v[k + 1] = (v[k + 1] + gravity * dt) * drag
        v[k + 2] *= drag
        x[k] += v[k] * dt
        x[k + 1] += v[k + 1] * dt
        x[k + 2] += v[k + 2] * dt
      }
      for (let o = 0; o < m; o++) {
        const e = order[o], a = a_[e], b = b_[e], wa = inv[a], wb = inv[b]
        if (!wa && !wb) continue
        const i = 3 * a, j = 3 * b
        const dx = x[i] - x[j], dy = x[i + 1] - x[j + 1], dz = x[i + 2] - x[j + 2]
        const d = sqrt(dx * dx + dy * dy + dz * dz) || 1e-9
        const soft = c_[e] / (dt * dt) / 1500
        const s = (d - l_[e]) / d / (wa + wb + soft)
        x[i] -= wa * s * dx, x[i + 1] -= wa * s * dy, x[i + 2] -= wa * s * dz
        x[j] += wb * s * dx, x[j + 1] += wb * s * dy, x[j + 2] += wb * s * dz
      }
      for (let o = 0; o < pairs.length; o += 2) {
        const i = 3 * pairs[o], j = 3 * pairs[o + 1]
        const dx = x[i] - x[j], dy = x[i + 1] - x[j + 1], dz = x[i + 2] - x[j + 2]
        const d = sqrt(dx * dx + dy * dy + dz * dz) || 1e-9
        if (d >= near) continue
        const wa = inv[i / 3], wb = inv[j / 3], s = (0.5 * (d - near)) / d / max(1, wa + wb)
        x[i] -= wa * s * dx, x[i + 1] -= wa * s * dy, x[i + 2] -= wa * s * dz
        x[j] += wb * s * dx, x[j + 1] += wb * s * dy, x[j + 2] += wb * s * dz
      }
      for (let i = 0; i < n; i++) {
        if (!inv[i]) continue
        const k = 3 * i
        for (const solid of cut.solids) {
          const hit = solid(x[k], x[k + 1], x[k + 2])
          if (!hit || hit[0] >= thick) continue
          const out = thick - hit[0]
          x[k] += out * hit[1], x[k + 1] += out * hit[2], x[k + 2] += out * hit[3]
          // Cloth holds to cloth: take off most of the movement along it.
          const grip = min(1, (hit[4] ?? 0.4) * 1)
          const dx = x[k] - p[k], dy = x[k + 1] - p[k + 1], dz = x[k + 2] - p[k + 2]
          const dn = dx * hit[1] + dy * hit[2] + dz * hit[3]
          x[k] -= grip * (dx - dn * hit[1]), x[k + 1] -= grip * (dy - dn * hit[2]), x[k + 2] -= grip * (dz - dn * hit[3])
        }
        const s = 1 / dt
        v[k] = (x[k] - p[k]) * s, v[k + 1] = (x[k + 1] - p[k + 1]) * s, v[k + 2] = (x[k + 2] - p[k + 2]) * s
        const speed = hypot(v[k], v[k + 1], v[k + 2])
        if (speed > 3) v[k] *= 3 / speed, v[k + 1] *= 3 / speed, v[k + 2] *= 3 / speed
      }
    }
  }
  let still = 0
  for (let i = 0; i < 3 * n; i++) still = max(still, abs(v[i]))
  return { x, smooth, w, h, columns, rows, wrap, still }
}

// The solids that cloth is hung on. Each gives the distance to its surface, the
// way out and how far cloth holds to it, or nothing where it is far away.
// A body described by rows of [height, half width, half depth, middle].
export function trunk(rows, grip = 0.35) {
  const row = (y, c) => {
    if (y <= rows[0][0]) return rows[0][c]
    for (let i = 1; i < rows.length; i++)
      if (y <= rows[i][0]) {
        const t = (y - rows[i - 1][0]) / (rows[i][0] - rows[i - 1][0])
        return (rows[i - 1][c] ?? 0) * (1 - t) + (rows[i][c] ?? 0) * t
      }
    return rows.at(-1)[c] ?? 0
  }
  const value = (x, y, z) => hypot(x / row(y, 1), (z - (row(y, 3) || 0)) / row(y, 2)) - 1
  const low = rows[0][0] - 0.01, high = rows.at(-1)[0] + 0.01
  return (x, y, z) => {
    if (y < low || y > high) return null
    const f = value(x, y, z)
    if (f > 0.25) return null
    const e = 1e-4
    const gx = (value(x + e, y, z) - f) / e, gy = (value(x, y + e, z) - f) / e, gz = (value(x, y, z + e) - f) / e
    const g = hypot(gx, gy, gz) || 1
    return [f / g, gx / g, gy / g, gz / g, grip]
  }
}
export function limb([ax, ay, az, ra], [bx, by, bz, rb], grip = 0.35) {
  const dx = bx - ax, dy = by - ay, dz = bz - az, d2 = dx * dx + dy * dy + dz * dz
  return (x, y, z) => {
    const t = max(0, min(1, ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / d2))
    const qx = x - ax - t * dx, qy = y - ay - t * dy, qz = z - az - t * dz
    const d = hypot(qx, qy, qz) || 1e-9, r = ra + (rb - ra) * t
    if (d - r > 0.05) return null
    return [d - r, qx / d, qy / d, qz / d, grip]
  }
}
export { sin, cos }
