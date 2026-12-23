// How a bird is built. The body, neck, head and bill are one smooth surface
// swept along a line from the tail to the tip of the bill, so there is no
// join at the neck. The folded wings are curved patches with rows of single
// feathers laid over them, and the tail is a fan of feathers. waterfowl.js
// (swans and mallard) and poultry.js (hens and geese) use these pieces.
import { Color, Vector3 } from 'three'
import { naps } from './coat.js'

const { sin, cos, PI, max, min, hypot, floor, abs } = Math
const tau = PI * 2
const lerp = (a, b, t) => a + (b - a) * t
export const smooth = (a, b, x) => {
  const t = max(0, min(1, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

// A growing surface. `other` is a second colour for each point, for a bird
// that comes in two plumages. `s` is how far along the line from the tail a
// point is, counted in stations, for whoever ties it to bones.
export class Skin {
  constructor() {
    for (const k of ['pos', 'norm', 'color', 'other', 'coat', 'nap', 'flow', 'index', 's', 'part']) this[k] = []
    this.c = new Color()
  }
  get count() {
    return this.pos.length / 3
  }
  point(p, n, color, other, coat, nap, flow, s, part) {
    this.pos.push(...p)
    this.norm.push(...n)
    this.c.set(color)
    this.color.push(this.c.r, this.c.g, this.c.b)
    this.c.set(other ?? color)
    this.other.push(this.c.r, this.c.g, this.c.b)
    this.coat.push(...coat)
    this.nap.push(...(Array.isArray(nap) ? nap : naps[nap] || naps.bare))
    this.flow.push(...flow)
    this.s.push(s)
    this.part.push(part)
  }
  // Join a grid of (rows + 1) by (cols + 1) points already pushed from `at`.
  weave(at, rows, cols, flip = false) {
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const a = at + j * (cols + 1) + i, b = a + 1, c = a + cols + 1, d = c + 1
        if (flip) this.index.push(a, c, b, b, c, d)
        else this.index.push(a, b, c, b, d, c)
      }
  }
}

// Points of a table of rows, joined by a smooth curve. `u` counts rows.
export function along(table, u) {
  const i = max(0, min(table.length - 2, floor(u))), f = u - i
  const p = table[max(0, i - 1)], q = table[i], r = table[i + 1], t = table[min(table.length - 1, i + 2)]
  return q.map((v, k) => {
    const a = p[k], b = r[k], c = t[k]
    return 0.5 * (2 * v + (b - a) * f + (2 * a - 5 * v + 4 * b - c) * f * f + (3 * v - a - 3 * b + c) * f * f * f)
  })
}

// Sweep a body along `stations`, each [y, z, half width, height above the
// line, depth below it]. `fine` says how many rings to put between one
// station and the next; `around` how many points to a ring. `paint(s, up,
// side, p)` gives { color, other, nap } for a point: up runs from 1 on the
// back to -1 underneath. `s` sets how far along the bird all of it counts as,
// for a part with a line of its own, such as a bill.
export function sweep(skin, stations, { around = 20, fine = () => 2, feathers = 34, paint, part = 0, s = null }) {
  const us = []
  for (let i = 0; i < stations.length - 1; i++) {
    const n = fine(i)
    for (let k = 0; k < n; k++) us.push(i + k / n)
  }
  us.push(stations.length - 1)
  const rings = us.map((u) => {
    const c = along(stations, u)
    const a = along(stations, max(0, u - 0.15)), b = along(stations, min(stations.length - 1, u + 0.15))
    const l = hypot(b[0] - a[0], b[1] - a[1]) || 1
    const ty = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l
    const ring = []
    for (let i = 0; i <= around; i++) {
      const f = (i / around) * tau
      const h = cos(f) > 0 ? max(0.0004, c[3]) * cos(f) : max(0.0004, c[4]) * cos(f)
      ring.push([max(0.0004, c[2]) * sin(f), c[0] + h * tz, c[1] - h * ty])
    }
    return { u, c, ty, tz, ring }
  })
  // Feathers shrink with the girth, so there are as many round the neck as
  // round the body, and each stays the shape of a feather.
  const run = [0]
  for (let j = 1; j < rings.length; j++) {
    const p = rings[j - 1], q = rings[j]
    const girth = PI * (0.5 * (p.c[2] + q.c[2]) + 0.25 * (p.c[3] + p.c[4] + q.c[3] + q.c[4]))
    run.push(run[j - 1] + (hypot(q.c[0] - p.c[0], q.c[1] - p.c[1]) * feathers) / max(0.03, girth))
  }
  const whole = run.at(-1), at = skin.count
  const A = new Vector3(), B = new Vector3(), N = new Vector3()
  rings.forEach((r, j) => {
    const back = rings[max(0, j - 1)].ring, front = rings[min(rings.length - 1, j + 1)].ring
    for (let i = 0; i <= around; i++) {
      const p = r.ring[i], u0 = r.ring[(i - 1 + around) % around], u1 = r.ring[(i + 1) % around]
      A.set(u1[0] - u0[0], u1[1] - u0[1], u1[2] - u0[2])
      B.set(front[i][0] - back[i][0], front[i][1] - back[i][1], front[i][2] - back[i][2])
      N.crossVectors(A, B)
      if (N.lengthSq() < 1e-14) N.set(0, -r.ty, -r.tz)
      const f = (i / around) * tau
      // Outward, away from the line.
      if (N.x * sin(f) + (N.y * r.tz - N.z * r.ty) * cos(f) < 0) N.negate()
      N.normalize()
      const l = B.length() || 1
      const k = paint(r.u, cos(f), sin(f), p)
      skin.point(p, [N.x, N.y, N.z], k.color, k.other, [(i / around) * feathers, whole - run[j], 0], k.nap || 'feather', [-B.x / l, -B.y / l, -B.z / l], s ?? r.u, part)
    }
  })
  skin.weave(at, rings.length - 1, around, true)
}

// A point on a swept body: `u` along its line, `a` round it from the back
// (0) down the side (a quarter turn is halfway down), `off` out from the skin.
export function hug(stations, u, a, off = 0) {
  const c = along(stations, u)
  const p = along(stations, max(0, u - 0.15)), q = along(stations, min(stations.length - 1, u + 0.15))
  const l = hypot(q[0] - p[0], q[1] - p[1]) || 1
  const ty = (q[0] - p[0]) / l, tz = (q[1] - p[1]) / l
  const h = (cos(a) > 0 ? c[3] : c[4]) * cos(a) + off * cos(a)
  return [(c[2] + off) * sin(a), c[0] + h * tz, c[1] - h * ty]
}

// A curved patch, for a folded wing. `where(p, q)` gives the point for p
// from the shoulder (0) to the tip (1) and q from the top edge to the bottom.
export function patch(skin, where, { rows = 8, cols = 6, feather = 0.03, paint, side = 1, part = 0, s = 0 }) {
  const at = skin.count, e = 0.02
  const A = new Vector3(), B = new Vector3(), N = new Vector3(), mid = where(0.5, 0.5)
  const long = new Vector3(...where(0, 0.5)).distanceTo(new Vector3(...where(1, 0.5)))
  const deep = new Vector3(...where(0.5, 0)).distanceTo(new Vector3(...mid)) * 2
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const p = j / rows, q = i / cols
      const o = where(p, q), a0 = where(max(0, p - e), q), a1 = where(min(1, p + e), q), b0 = where(p, max(0, q - e)), b1 = where(p, min(1, q + e))
      A.set(a1[0] - a0[0], a1[1] - a0[1], a1[2] - a0[2])
      B.set(b1[0] - b0[0], b1[1] - b0[1], b1[2] - b0[2])
      N.crossVectors(A, B).normalize()
      if (N.x * 0.5 + N.y * 0.85 < 0) N.negate()
      A.normalize()
      const k = paint(p, q, o)
      skin.point([o[0] * side, o[1], o[2]], [N.x * side, N.y, N.z], k.color, k.other, [(q * deep) / feather, (p * long) / feather, 0], k.nap || 'feather', [A.x * side, A.y, A.z], s, part)
    }
  skin.weave(at, rows, cols, side < 0)
}

// One feather lying from `root` to `tip`, its face towards `up`, curved
// across by `camber` and along by `sag`. The shader draws the shaft.
export function feather(skin, { root, tip, up = [0, 1, 0], width, camber = 0.25, sag = 0, color, other, end = null, otherEnd = null, side = 1, part = 0, s = 0, long = 4, blunt = 0.5 }) {
  const at = skin.count
  const R = new Vector3(...root), D = new Vector3(...tip).sub(R), L = D.length()
  D.normalize()
  const U = new Vector3(...up).addScaledVector(D, -D.dot(new Vector3(...up))).normalize()
  const X = new Vector3().crossVectors(D, U).normalize()
  const P = new Vector3(), N = new Vector3(), c = new Color(), d = new Color(), tint = new Color()
  for (let j = 0; j <= long; j++) {
    const f = j / long
    // Narrow at the root, full by the middle, rounded at the tip.
    const w = width * 0.5 * (0.45 + 0.55 * smooth(0, 0.45, f)) * Math.pow(max(0, 1 - Math.pow(f, 5)), blunt)
    for (let i = -1; i <= 1; i++) {
      P.copy(R).addScaledVector(D, L * f).addScaledVector(X, w * i).addScaledVector(U, -camber * w * abs(i) - sag * L * f * f)
      N.copy(U).addScaledVector(X, camber * 1.3 * i).addScaledVector(D, 2 * sag * f).normalize()
      c.set(color)
      if (end !== null) c.lerp(tint.set(end), smooth(0.45, 0.95, f))
      d.set(other ?? color)
      if (otherEnd !== null) d.lerp(tint.set(otherEnd), smooth(0.45, 0.95, f))
      skin.point([P.x * side, P.y, P.z], [N.x * side, N.y, N.z], c, d, [i, f, 1], 'quill', [D.x * side, D.y, D.z], s, part)
    }
  }
  skin.weave(at, long, 2, side < 0)
}

// Single feathers over a swept body, for a bird seen close: rows from the tail
// (`from`) to the head (`to`), each lying back over the one behind it.
// `size(u)` gives how long and how wide they are there, in metres, and
// `paint(u, up, side, n)` { color, end } or null for a bare place.
export function lay(skin, stations, { from, to, size, paint, lift = 0.0022, off = 0.0006, part = 0, seed = 0, long = 3, sag = 0.04 }) {
  const run = (u) => {
    const a = along(stations, max(0, u - 0.25)), b = along(stations, min(stations.length - 1, u + 0.25))
    return hypot(b[0] - a[0], b[1] - a[1]) / (min(stations.length - 1, u + 0.25) - max(0, u - 0.25))
  }
  let row = 0
  for (let u = from; u < to; row++) {
    const [length, width] = size(u)
    const c = along(stations, u), girth = PI * (c[2] + (c[3] + c[4]) / 2)
    const n = max(5, Math.round((girth / width) * 1.25))
    for (let i = 0; i < n; i++) {
      const k = chance(row * 71 + i * 3 + seed), j = chance(row * 13 + i * 7 + seed + 5)
      const a = ((i + (row % 2) * 0.5 + (k - 0.5) * 0.35) / n) * tau
      const look = paint(u, cos(a), sin(a), row * 97 + i)
      if (!look) continue
      const root = hug(stations, u, a, off)
      // Back along the body by the feather's own length.
      let v = u
      for (let q = 0; q < 4; q++) v = max(0, v - (length * (0.88 + 0.24 * j)) / 4 / max(1e-4, run(v)))
      // Over the swell of the body it would run under the skin between its ends.
      const clear = (length * length) / (7 * max(0.03, girth / tau)) + sag * length
      const tip = hug(stations, v, a + (j - 0.5) * 0.12, off + clear + lift * (0.8 + 0.6 * k)), above = hug(stations, u, a, off + 0.01)
      feather(skin, { root, tip, up: above.map((x, q) => x - root[q]), width: width * 1.5, camber: 0.3, sag, color: look.color, end: look.end ?? null, s: u, part, long, blunt: look.blunt ?? 0.5 })
    }
    u += (length * 0.34) / max(1e-4, run(u))
  }
}

// A small rounded part: an eye, the knob on a swan's bill, a wattle.
export function bead(skin, [x, y, z], [w, h, d], color, nap = 'bare', { other = color, n = 6, s = 0, part = 0, flat = null } = {}) {
  const at = skin.count, rows = max(3, floor(n * 0.6))
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= n; i++) {
      const a = (j / rows) * PI, b = (i / n) * tau
      const q = [sin(a) * cos(b), cos(a), sin(a) * sin(b)]
      const m = [q[0] / w, q[1] / h, q[2] / d], l = hypot(...m)
      skin.point([x + q[0] * w, y + q[1] * h, z + q[2] * d], flat || [m[0] / l, m[1] / l, m[2] / l], color, other, [x + q[0] * w, y + q[1] * h, z + q[2] * d], nap, [0, 0, 0], s, part)
    }
  skin.weave(at, rows, n, true)
}

export const mix = (a, b, t) => new Color(a).lerp(new Color(b), max(0, min(1, t)))
// A steady random number for a feather, from its place in the row.
export const chance = (n) => {
  const v = sin(n * 127.1 + 311.7) * 43758.5453
  return v - floor(v)
}
export { lerp }
