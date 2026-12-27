// What the food on stalls and shelves is built with. A shape is built once
// for each form, coarse for the street and fine for a close look, and stamped
// into the batch with a colour at every point. Metres.
import * as T from 'three'
import { raw } from '../../players/geometry.js'
import { tinted } from '../shapes.js'

const { sin, cos, abs, sign, min, max, sqrt, hypot, round, floor, PI } = Math
export const TAU = 2 * PI
export const lin = (hex) => new T.Color(hex).toArray()
export const dim = (c, k) => [c[0] * k, c[1] * k, c[2] * k]
export const mix = (a, c, t) => a.map((v, i) => v + (c[i] - v) * max(0, min(1, t)))
export const white = [1, 1, 1]
export const sp = (v, e) => sign(v) * abs(v) ** e
export const clamp = (v, a = 0, c = 1) => max(a, min(c, v))
// A repeatable unevenness from -1 to 1.
export const noise = (x, y, z) => (sin(x * 61 + y * 23) + sin(y * 47 - z * 53) + sin(z * 71 + x * 37)) / 3

// An unevenness from 0 to 1 that does not repeat in a pattern.
export function grain(x, y, z) {
  const xi = floor(x), yi = floor(y), zi = floor(z), s = (t) => t * t * (3 - 2 * t)
  const u = s(x - xi), v = s(y - yi), w = s(z - zi)
  const at = (i, j, k) => { const h = sin((xi + i) * 127.1 + (yi + j) * 311.7 + (zi + k) * 74.7) * 43758.5453; return h - floor(h) }
  const line = (j, k) => at(0, j, k) + (at(1, j, k) - at(0, j, k)) * u
  const a = line(0, 0) + (line(1, 0) - line(0, 0)) * v, c = line(0, 1) + (line(1, 1) - line(0, 1)) * v
  return a + (c - a) * w
}
// A number from 0 to 1 that belongs to the place a thing stands, so that
// the street and the close look choose the same form.
export function spot(b, x, y, z, salt = 0) {
  const p = new T.Vector3(x, y, z).applyMatrix4(b.frame)
  const v = sin(round(p.x * 500) * 0.12989 + round(p.y * 500) * 0.0417 + round(p.z * 500) * 0.78233 + salt * 4.71) * 43758.5453
  return v - floor(v)
}

// Joins skins of points into one mesh. fn(u, v) gives [x, y, z, colour].
// Points that coincide within one skin share a normal.
export function model(build) {
  const pos = [], uv = [], index = [], tints = [], skins = []
  const part = (nu, nv, fn) => {
    const first = pos.length / 3
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const [x, y, z, c = white] = fn(i / nu, j / nv)
        pos.push(x, y, z)
        uv.push(i / nu, j / nv)
        tints.push(...c)
        if (!i || !j) continue
        const k = first + j * (nu + 1) + i
        index.push(k - nu - 2, k - nu - 1, k, k - nu - 2, k, k - 1)
      }
    skins.push([first, pos.length / 3])
  }
  build(part)
  const mesh = raw(pos, uv, index), n = mesh.attributes.normal
  for (const [first, end] of skins) {
    const shared = new Map()
    const key = (i) => [0, 1, 2].map((k) => round(pos[i * 3 + k] * 2e4)).join()
    for (let i = first; i < end; i++) {
      const sum = shared.get(key(i)) || [0, 0, 0]
      sum[0] += n.getX(i)
      sum[1] += n.getY(i)
      sum[2] += n.getZ(i)
      shared.set(key(i), sum)
    }
    for (let i = first; i < end; i++) {
      const [x, y, z] = shared.get(key(i)), len = hypot(x, y, z) || 1
      n.setXYZ(i, x / len, y / len, z / len)
    }
  }
  return { mesh, tints }
}
// Keeps each form once it has been built.
export function forms(build) {
  const made = new Map()
  return (...key) => {
    const k = key.join()
    let m = made.get(k)
    if (!m) made.set(k, (m = model((part) => build(part, ...key))))
    return m
  }
}
export function stamp(b, { mesh, tints }, x, y, z, { turn, size = 1, sx = size, sy = size, sz = size, k = 1, color = 0xffffff, skin = 'base' } = {}) {
  tinted(b, mesh, tints, x, y, z, [sx, sy, sz], color, typeof turn === 'number' ? [0, turn, 0] : turn, skin, k)
}

// A rod or limb through a line of points, with a radius at each. `flat`
// presses its section along x.
export function limb(part, pts, radii, n, color, flat = 1) {
  if (radii[0] > 0.003) (pts = [pts[0], ...pts]), (radii = [0, ...radii])
  if (radii.at(-1) > 0.003) (pts = [...pts, pts.at(-1)]), (radii = [...radii, 0])
  const last = pts.length - 1
  part(n, last, (u, v) => {
    const j = round(v * last), p = pts[j], a = pts[max(0, j - 1)], c = pts[min(last, j + 1)]
    const t = new T.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2])
    // A closing point lies on its neighbour; take the direction beyond.
    if (!t.lengthSq()) {
      const d = pts[j ? max(0, j - 2) : min(last, 2)]
      t.set(p[0] - d[0], p[1] - d[1], p[2] - d[2]).multiplyScalar(j ? 1 : -1)
    }
    t.normalize()
    const s = new T.Vector3(1, 0, 0)
    if (abs(t.x) > 0.9) s.set(0, 0, 1)
    s.addScaledVector(t, -s.dot(t)).normalize()
    const q = new T.Vector3().crossVectors(t, s)
    const r = radii[j], ca = cos(u * TAU) * r * flat, sa = sin(u * TAU) * r
    return [p[0] + s.x * ca + q.x * sa, p[1] + s.y * ca + q.y * sa, p[2] + s.z * ca + q.z * sa, typeof color === 'function' ? color(u, v) : color]
  })
}
// A rounded body. e1 squares it from above to below and e2 in plan.
export function lump(part, [cx, cy, cz], [rx, ry, rz], nu, nv, color, { e1 = 1, e2 = 1, bump } = {}) {
  part(nu, nv, (u, v) => {
    const t = u * TAU, p = (v - 0.5) * PI, c = abs(cos(p)) ** e1
    let x = rx * c * sp(cos(t), e2), y = ry * sp(sin(p), e1), z = rz * c * sp(sin(t), e2)
    const k = bump ? 1 + bump(x, y, z) : 1
    x *= k
    y *= k
    z *= k
    return [cx + x, cy + y, cz + z, typeof color === 'function' ? color(x, y, z, u, v) : color]
  })
}
// Draw with fewer triangles for what comes in numbers.
export function coarser(b, level, draw) {
  if (!b.near) return draw()
  const near = b.near, was = near.level
  const fine = near.fine
  near.level = min(was, level)
  near.fine = min(fine, level)
  // The thing looked at can still be spoken of.
  if (was === 1) near.tell = (words) => near.seen.includes(words) || near.seen.push(words)
  draw()
  near.level = was
  near.fine = fine
  delete near.tell
}
