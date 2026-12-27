// Shapes that the shops' goods are made of: skins of points, soft boxes,
// things turned on a wheel, cords, and a few made up of them. Metres.
import { Matrix4, Euler } from 'three'
import { raw } from '../players/geometry.js'

const { sin, cos, abs, sign, floor, round, min, max, sqrt, hypot, PI } = Math
export const TAU = PI * 2

// A hex colour made lighter or darker.
export const tone = (color, k) => {
  const ch = (s) => min(255, round(((color >> s) & 255) * k))
  return (ch(16) << 16) | (ch(8) << 8) | ch(0)
}

// A skin of points. fn(u, v) gives each, u and v from 0 to 1. With `round`
// the first and last columns meet and share a normal.
export function grid(b, nu, nv, fn, color, skin = 'base', { round: closed = false, shade, size = [0.5, 0.5] } = {}) {
  const pos = [], uv = [], index = []
  const [su, sv] = skin === 'cloth' ? [0.54, 0.45] : skin === 'wood' ? [2.2, 0.84] : [1, 1]
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      pos.push(...fn(i / nu, j / nv))
      uv.push((i / nu) * size[0] / su, (j / nv) * size[1] / sv)
      if (!i || !j) continue
      const k = j * (nu + 1) + i
      index.push(k - nu - 2, k - nu - 1, k, k - nu - 2, k, k - 1)
    }
  const geo = raw(pos, uv, index)
  if (closed) {
    const n = geo.attributes.normal
    for (let j = 0; j <= nv; j++) {
      const a = j * (nu + 1), c = a + nu
      const v = [n.getX(a) + n.getX(c), n.getY(a) + n.getY(c), n.getZ(a) + n.getZ(c)]
      const len = hypot(...v) || 1
      for (const k of [a, c]) n.setXYZ(k, v[0] / len, v[1] / len, v[2] / len)
    }
  }
  b.add(geo, 0, 0, 0, 1, 1, 1, color, null, skin)
  if (!shade) return
  const rgb = b.bins.get(skin).color
  let p = rgb.length - (nu + 1) * (nv + 1) * 3
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const k = shade(i / nu, j / nv)
      rgb[p++] *= k
      rgb[p++] *= k
      rgb[p++] *= k
    }
}

const sp = (v, e) => sign(v) * abs(v) ** e
// A box with its corners rubbed away. e1 is how round it is from above to
// below and e2 how round in plan; 1 is an ellipsoid. `floorAt` flattens the
// underside, and `sag` lets the top fall towards the edges.
export function soft(b, x, y, z, w, h, d, color, skin = 'base', {
  e1 = 0.35, e2 = 0.25, n = 10, m = 4, turn = 0, floorAt = -1, lump = 0, shade, phase = 0,
} = {}) {
  const ca = cos(turn), sa = sin(turn)
  grid(b, b.round(n), m + 2, (u, v) => {
    const t = -u * TAU, p = (v - 0.5) * PI
    const c = sp(cos(p), e1)
    const wob = 1 + lump * sin(3 * t + phase) * cos(2 * p + phase)
    const X = (w / 2) * c * sp(cos(t), e2) * wob, Z = (d / 2) * c * sp(sin(t), e2) * wob
    const Y = max(floorAt, sp(sin(p), e1)) * (h / 2) * (1 + lump * 0.7 * sin(2 * t + phase * 2))
    return [x + X * ca + Z * sa, y + Y, z - X * sa + Z * ca]
  }, color, skin, { round: true, shade, size: [w + d, h + d] })
}

// Turned about an upright axis. profile is [height, radius, shade].
export function revolve(b, x, y, z, profile, color, skin = 'base', n = 10, { sx = 1, sz = 1, fold = 0, lean = 0, phase = 0 } = {}) {
  const tall = profile.at(-1)[0] || 0.2
  grid(b, b.round(n), profile.length - 1, (u, v) => {
    const a = u * TAU, j = round(v * (profile.length - 1))
    const [h, rad] = profile[j]
    const k = rad * (1 + fold * sin(a * 5 + phase + j * 0.7))
    return [x + sin(a) * k * sx + lean * h, y + h, z + cos(a) * k * sz]
  }, color, skin, {
    round: true, size: [TAU * profile[1][1], abs(tall)],
    shade: (u, v) => profile[round(v * (profile.length - 1))][2] ?? 1,
  })
}

// A cord, a roll of thread or a sleeve along a line of points.
export function tube(b, pts, radius, color, skin = 'base', n = 4, shade) {
  const at = typeof radius === 'function' ? radius : () => radius
  const last = pts.length - 1
  // A hoop or a hem comes back to where it began.
  const closed = last > 2 && hypot(pts[0][0] - pts[last][0], pts[0][1] - pts[last][1], pts[0][2] - pts[last][2]) < 1e-6
  // What is thicker than a cord is rounder.
  if (at(0.5) > 0.006) n += 3
  grid(b, n, last, (u, v) => {
    const j = round(v * last), p = pts[j]
    const a = pts[j ? j - 1 : closed ? last - 1 : 0], c = pts[j < last ? j + 1 : closed ? 1 : last]
    let t = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]
    const len = hypot(...t) || 1
    t = t.map((q) => q / len)
    const up = abs(t[1]) > 0.93 ? [1, 0, 0] : [0, 1, 0]
    let s = [t[1] * up[2] - t[2] * up[1], t[2] * up[0] - t[0] * up[2], t[0] * up[1] - t[1] * up[0]]
    const sl = hypot(...s)
    s = s.map((q) => q / sl)
    const q = [s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]]
    const g = u * TAU, rad = at(v)
    return [0, 1, 2].map((k) => p[k] + rad * (cos(g) * s[k] + sin(g) * q[k]))
  }, color, skin, { round: true, shade, size: [0.1, len(pts)] })
}
export const len = (pts) => pts.slice(1).reduce((s, p, i) => s + hypot(p[0] - pts[i][0], p[1] - pts[i][1], p[2] - pts[i][2]), 0)
export const path = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n))
export const ring = (b, x, y, z, r, thick, color, skin = 'metal', n = 8, flat = false) =>
  tube(b, path(n, (t) => flat
    ? [x + r * cos(t * TAU), y, z + r * sin(t * TAU)]
    : [x + r * cos(t * TAU), y + r * sin(t * TAU), z]), thick, color, skin, 3)

// Draw inside a tipped frame.
export function tipped(b, x, y, z, rx, ry, rz, fn) {
  const saved = b.frame
  b.frame = saved.clone().multiply(new Matrix4().makeRotationFromEuler(new Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z))
  fn()
  b.frame = saved
}

// A glove lying palm down, its fingers to +z: a soft hand with the fingers a
// little apart, a seam down each, and a deep cuff that flares. `trim` is the
// colour of the stitching and the fringe.
export function glove(b, x, y, z, turn, color, trim = 0xb99232) {
  b.local(x, y, z, turn, () => {
    const deep = tone(color, 0.72)
    // The hand, widest across the knuckles and drawn in at the wrist.
    grid(b, 14, 9, (u, v) => {
      const a = -u * TAU, t = v, wide = 0.029 + 0.016 * sin(min(1, t * 1.25) * PI * 0.5) - 0.004 * t * t
      const c = cos(a), up = sin(a)
      return [wide * sign(c) * abs(c) ** 0.7, max(0.0015, 0.011 + 0.0105 * up * (1 - 0.35 * t)), -0.045 + 0.1 * t]
    }, color, 'base', { round: true, shade: (u, v) => 0.86 + 0.2 * abs(sin(u * PI)) - (v > 0.9 ? 0.12 : 0) })
    // Four fingers, the second the longest, and the thumb out to one side.
    const finger = (x0, z0, x1, z1, r0) => {
      const pts = path(6, (t) => [x0 + (x1 - x0) * t, 0.0085 + 0.003 * sin(t * PI), z0 + (z1 - z0) * t])
      tube(b, pts, (v) => r0 * (v > 0.97 ? 0.12 : v > 0.8 ? 0.78 : 1 - 0.1 * v), color, 'base', 7, (u, v) => (v < 0.1 ? 0.7 : 0.94 + 0.1 * sin(u * TAU)))
      b.rod([x0, 0.0085 + r0 * 0.93, z0 + 0.006], [x0 + (x1 - x0) * 0.82, 0.0085 + r0 * 0.86, z0 + (z1 - z0) * 0.82], 0.0007, deep, 3)
    }
    finger(-0.0315, 0.047, -0.044, 0.096, 0.0098)
    finger(-0.0108, 0.05, -0.0145, 0.121, 0.0105)
    finger(0.0108, 0.05, 0.0125, 0.127, 0.0105)
    finger(0.0315, 0.046, 0.038, 0.112, 0.01)
    finger(0.031, -0.012, 0.073, 0.036, 0.0112)
    // The cuff, wider at the arm, with two rows of stitching and a fringe.
    const wideAt = (v) => 0.031 + 0.034 * v ** 0.8
    grid(b, 14, 6, (u, v) => {
      const a = -u * TAU, c = cos(a), up = sin(a), w = wideAt(v)
      return [w * sign(c) * abs(c) ** 0.55, max(0.0015, 0.0105 + (0.0095 + 0.002 * sin(u * 25)) * up), -0.043 - 0.092 * v]
    }, color, 'base', { round: true, shade: (u, v) => (v < 0.1 ? 0.7 : v > 0.95 ? 0.6 : 0.95 + 0.08 * sin(u * 31)) })
    for (const v of [0.72, 0.9])
      tube(b, path(8, (t) => { const w = wideAt(v) * 0.93, q = t * 2 - 1; return [w * q, 0.0195 + 0.002 * (1 - q * q), -0.043 - 0.092 * v] }), 0.0013, trim, 'base', 3)
    for (let i = 0; i < 13; i++) {
      const q = i / 6 - 1, w = wideAt(1) * 0.96
      b.rod([w * q, 0.012, -0.134], [w * q * 1.05, 0.0035, -0.147], 0.0016, i % 2 ? trim : tone(trim, 0.8), 3)
    }
  })
}

// The top of a heap of small things in the mouth of a sack or a tub, `rad`
// across and `h` high. `grain` is the size of one.
export function heap(b, x, y, z, rad, h, color, grain, phase = 0) {
  const n = 20, m = 7, noise = (i, j) => { const v = sin((i % n) * 12.99 + j * 78.23 + phase) * 43758.5; return v - floor(v) }
  grid(b, n, m, (u, v) => {
    const i = round(u * n), j = round(v * m), a = u * TAU + (j % 2 ? PI / n : 0), d = rad * (1 - v)
    const k = (noise(i, j) - 0.5) * min(grain, 0.02) * (j && j < m ? 1 : 0)
    return [x + sin(a) * (d + k), y + h * (1 - (d / rad) ** 1.7) + k * 0.8, z + cos(a) * (d + k)]
  }, color, 'base', { round: true, shade: (u, v) => 0.68 + 0.6 * noise(round(u * n), round(v * m) + 3) })
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4, d = sqrt((i + 0.5) / 16) * rad * 0.86
    b.oval(x + sin(a) * d, y + h * (1 - (d / rad) ** 1.7) + grain * 0.2, z + cos(a) * d, grain * 1.2, grain * 0.7, grain * 0.9, tone(color, 0.75 + 0.6 * noise(i, 9)), [a, a * 2, 0])
  }
}
