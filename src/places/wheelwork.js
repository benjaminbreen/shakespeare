// Help for dressing up things turned on a wheel or a lathe: where the outer
// wall is at any height, and coats, lines and straps laid on it. Profiles are
// [height, radius, shade], from the foot, the outer wall first. Metres.
import { grid, tube, path, TAU } from './shapes.js'
import { closer, wheel } from '../things/fine/draw.js'

const { sin, cos, max, min, floor, hypot, PI } = Math

// A short cylinder, centred as the batch's own is. Seen closely it is cut as
// finely as it needs and no more.
export function disc(b, x, y, z, top, foot, h, color, sides = 24, rotation = null, skin = 'metal') {
  if (!b.near) return b.cyl(x, y, z, top, foot, h, color, Math.min(9, sides), rotation, skin)
  const e = Math.min(0.0008, h * 0.3)
  wheel(b, x, y, z, [[-h / 2, 0], [-h / 2, foot - e], [-h / 2 + e, foot], [h / 2 - e, top], [h / 2, top - e], [h / 2, 0]], color, skin, 1, 1, 1, rotation, sides)
}
// The radius of the outer wall at height h, on the same curve as the close
// look draws.
export function wall(profile) {
  const line = closer(profile.map((p) => [p[1], p[0], 0]), 8)
  let top = 0
  for (let i = 1; i < line.length; i++) if (line[i][1] > line[top][1]) top = i
  return (h) => {
    for (let i = 1; i <= top; i++) {
      const [r0, h0] = line[i - 1], [r1, h1] = line[i]
      if (h >= h0 && h <= h1 && h1 > h0) return r0 + ((r1 - r0) * (h - h0)) / (h1 - h0)
    }
    return line[h <= line[1][1] ? 1 : top][0]
  }
}
// A place on the wall: `a` is round from the front, towards +x.
export const at = (x, y, z, R, a, h, off = 0.0008) => [x + sin(a) * (R(h) + off), y + h, z + cos(a) * (R(h) + off)]

// A coat over part of the wall, between two edges that may waver.
export function coat(b, x, y, z, R, low, high, color, { skin = 'base', off = 0.0007, nu = 40, nv = 8, from = 0, to = TAU, shade } = {}) {
  const lo = typeof low === 'function' ? low : () => low, hi = typeof high === 'function' ? high : () => high
  grid(b, nu, nv, (u, v) => {
    const a = from + (to - from) * u, h = lo(a) + (hi(a) - lo(a)) * v
    return at(x, y, z, R, a, h, off)
  }, color, skin, { round: to - from >= TAU - 0.01, shade })
}
// A line drawn round or across the wall: f(t) gives [angle, height].
export function line(b, x, y, z, R, f, thick, color, n = 24, skin = 'base', off = thick * 0.4) {
  tube(b, path(n, (t) => { const [a, h] = f(t); return at(x, y, z, R, a, h, off) }), thick, color, skin, 3)
}
// A flat strap of clay or metal bent in one curve in the plane z = 0 of the
// thing, out to `side`. The points are [out, up] of a cubic.
export function curve([p0, p1, p2, p3], t) {
  const s = 1 - t
  return [0, 1].map((k) => s * s * s * p0[k] + 3 * s * s * t * p1[k] + 3 * s * t * t * p2[k] + t * t * t * p3[k])
}
export function strap(b, x, y, z, side, pts, wide, thick, color, skin = 'base', { n = 8, m = 6, flare = 0.55, shade } = {}) {
  grid(b, m, n, (u, v) => {
    const p = curve(pts, v), q = curve(pts, min(1, v + 0.01)), o = curve(pts, max(0, v - 0.01))
    const len = hypot(q[0] - o[0], q[1] - o[1]) || 1, t = [(q[0] - o[0]) / len, (q[1] - o[1]) / len]
    const a = u * TAU, spread = 1 + flare * (2 * v - 1) ** 8
    const out = -t[1] * sin(a) * thick, up = t[0] * sin(a) * thick
    return [x + side * (p[0] + out), y + p[1] + up, z + cos(a) * wide * spread]
  }, color, skin, { round: true, shade })
}
// Lines cut or painted on the wall, given as a mason gives them: [across, down]
// from the middle, in units of `size`.
export function etch(b, x, y, z, R, a, h, lines, size, thick, color, skin = 'base', off = thick * 0.3) {
  for (const seg of lines)
    for (let i = 1; i < seg.length; i++) {
      const [u0, v0] = seg[i - 1], [u1, v1] = seg[i]
      line(b, x, y, z, R, (t) => [a + ((u0 + (u1 - u0) * t) * size) / max(0.004, R(h - v0 * size)), h - (v0 + (v1 - v0) * t) * size], thick, color, max(1, Math.ceil((hypot(u1 - u0, v1 - v0) * size) / 0.006)), skin, off)
    }
}
