// Shapes that the shops' goods are made of: skins of points, soft boxes,
// things turned on a wheel, cords, and a few made up of them. Metres.
import { Matrix4, Euler } from 'three'
import { raw } from '../players/geometry.js'
import { skin as fineSkin, mesh as fineMesh } from '../things/fine/draw.js'
import { of, strip } from '../things/fine/details.js'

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
  if (b.near) return fineSkin(b, nu, nv, fn, color, skin, { round: closed, shade, size })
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

// A mesh with a colour at every point, stamped into the batch. `k` makes the
// whole lighter or darker.
export function tinted(b, mesh, tints, x, y, z, [sx, sy, sz], color, rotation, skin = 'base', k = 1) {
  if (b.near) return fineMesh(b, mesh, tints, x, y, z, sx, sy, sz, color, rotation, skin, k)
  b.add(mesh, x, y, z, sx, sy, sz, color, rotation, skin)
  const c = b.bins.get(skin).color
  for (let i = 0, j = c.length - tints.length; i < tints.length; i++, j++) c[j] *= tints[i] * k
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

// A glove lying palm down, its fingers to +z: a soft hand, flat fingers
// with gores between, and a deep cuff that flares. The cuff is plain,
// scalloped and pinked, embroidered, spangled or fringed. `trim` is the
// colour of the stitching and the fringe. Both of a pair lie at one height
// and depth, so they are made alike.
export function glove(b, x, y, z, turn, color, trim = 0xb99232) {
  const at = b.frame.elements, seed = sin((at[12] + at[14] * 3.1) * 7.3 + y * 191 + z * 83 + (color & 255) * 0.7) * 43758.5
  const form = floor((seed - floor(seed)) * 5), gold = form === 2 || form === 3 ? trim : floor(abs(seed)) % 2 ? trim : [0x8f3527, 0xd8ccaa, 0x36516f][floor(abs(seed / 7)) % 3]
  b.local(x, y, z, turn, () => {
    const deep = tone(color, 0.72)
    // The hand, widest across the knuckles and drawn in at the wrist.
    const wideHand = (t) => 0.029 + 0.016 * sin(min(1, t * 1.25) * PI * 0.5) - 0.004 * t * t
    grid(b, 10, 5, (u, v) => {
      const a = -u * TAU, t = v, wide = wideHand(t), c = cos(a), up = sin(a)
      return [wide * sign(c) * abs(c) ** 0.7, max(0.0015, 0.011 + 0.0095 * up * (1 - 0.35 * t)), -0.045 + 0.1 * t]
    }, color, 'base', { round: true, shade: (u, v) => 0.88 + 0.18 * abs(sin(u * PI)) - (v > 0.9 ? 0.12 : 0) })
    // Four fingers, the second the longest, and the thumb out to one side.
    const finger = (x0, z0, x1, z1, r0) => {
      const l = hypot(x1 - x0, z1 - z0), px = -(z1 - z0) / l, pz = (x1 - x0) / l
      const rad = (v) => r0 * (v > 0.82 ? max(0.12, sqrt(max(0, 1 - ((v - 0.82) / 0.18) ** 2))) : 1) * (1 - 0.14 * v)
      const point = (g, v, out = 0) => {
        const q = rad(v) + out
        return [x0 + (x1 - x0) * v + px * q * cos(g), 0.0088 + 0.0022 * sin(v * PI) + q * 0.7 * sin(g), z0 + (z1 - z0) * v + pz * q * cos(g)]
      }
      grid(b, 6, b.near ? 5 : 4, (u, v) => point(u * TAU, v), color, 'base', { round: true, shade: (u, v) => (v < 0.08 ? 0.75 : 0.93 + 0.12 * sin(u * TAU)) })
      if (b.near) for (const g of [0.55, PI - 0.55]) thread(b, path(10, (t) => point(g, 0.06 + 0.82 * t, 0.0004)), tone(color, 1.5))
      else b.rod(point(PI / 2, 0.05), point(PI / 2, 0.75), 0.0007, deep, 3)
    }
    finger(-0.0315, 0.047, -0.042, 0.097, 0.0102)
    finger(-0.0108, 0.05, -0.0135, 0.121, 0.0108)
    finger(0.0108, 0.05, 0.012, 0.127, 0.0108)
    finger(0.0315, 0.046, 0.036, 0.112, 0.0103)
    finger(0.029, -0.014, 0.07, 0.035, 0.0118)
    // The cuff, wider at the arm.
    const wideAt = (v) => 0.031 + 0.034 * v ** 0.8
    const scallop = (u) => (form === 1 ? 0.011 * abs(sin(u * PI * 12)) : 0)
    grid(b, form === 1 ? (b.near ? 24 : 16) : 12, 3, (u, v) => {
      const a = -u * TAU, c = cos(a), up = sin(a), w = wideAt(v)
      return [w * sign(c) * abs(c) ** 0.55, max(0.0015, 0.0105 + 0.0098 * up), -0.043 - 0.092 * v - (v > 0.9 ? scallop(u) : 0)]
    }, color, 'base', { round: true, shade: (u, v) => (v < 0.1 ? 0.7 : v > 0.95 ? 0.68 : 0.97) })
    // A place on the back of the cuff, q from side to side, v towards the arm.
    const cuff = (q, v, out = 0.0007) => [wideAt(v) * q, 0.0105 + 0.0098 * sqrt(max(0, 1 - abs(q) ** 3.6)) + out, -0.043 - 0.092 * v]
    const row = (v, color, thick = 0.0012) => tube(b, path(b.near ? 10 : 6, (t) => cuff((t * 2 - 1) * 0.93, v)), thick, color, 'base', 3)
    if (form === 4) {
      // A fringe along the open end.
      const n = b.near ? 28 : 9
      for (let i = 0; i < n; i++) {
        const q = (i / (n - 1)) * 2 - 1, from = cuff(q * 0.95, 0.99, 0), long = 0.018 + 0.003 * sin(i * 3.7)
        const to = [from[0] * 1.06 + 0.002 * sin(i * 5.1), 0.0025, from[2] - long]
        if (!b.near) b.rod(from, to, 0.0016, i % 2 ? gold : tone(gold, 0.8), 3)
        else of(b, 'cord', () => tube(b, [from, [(from[0] + to[0]) / 2, from[1] * 0.45, from[2] - long * 0.45], to], 0.0007, i % 3 ? gold : tone(gold, 1.2), 'base', 3))
      }
      row(0.93, gold, 0.0022)
    } else if (form === 0) {
      for (const v of [0.72, 0.9]) row(v, trim)
    } else if (form === 1) {
      row(0.82, deep)
      for (let i = 0; i < (b.near ? 9 : 0); i++) {
        const p = cuff(((i + 0.5) / 9) * 1.8 - 0.9, 0.93, 0.0002)
        of(b, 'plain', () => b.ball(...p, 0.0042, 0.001, 0.0042, 0x1d1410))
        if (i < 8) of(b, 'plain', () => b.ball(...cuff(((i + 1) / 9) * 1.8 - 0.9, 0.72, 0.0002), 0.0028, 0.001, 0.0028, 0x1d1410))
      }
    } else if (form === 2) {
      row(0.95, gold, 0.0016)
      row(0.3, gold)
      if (!b.near) for (const q of [-0.5, 0, 0.5]) b.ball(...cuff(q, 0.63, 0), 0.016, 0.004, 0.016, q ? 0x8f3527 : gold, null, 6)
      else of(b, 'cord', () => {
        // Scrolls of metal thread with a flower between.
        for (const e of [-1, 1]) tube(b, path(30, (t) => {
          const a = t * TAU * 1.6, k = 1 - t * 0.75
          const p = cuff(e * (0.5 - 0.26 * cos(a) * k), 0.62 + 0.2 * sin(a) * k, 0.0012)
          return p
        }), 0.0009, gold, 'base', 4)
        const petals = floor(abs(seed / 3)) % 2 ? 0x8f3527 : 0x36516f
        for (let j = 0; j < 5; j++) {
          const p = cuff(sin((j / 5) * TAU) * 0.13, 0.62 + cos((j / 5) * TAU) * 0.085, 0.0012)
          b.ball(...p, 0.0072, 0.0026, 0.0072, petals)
        }
        b.ball(...cuff(0, 0.62, 0.0022), 0.0052, 0.003, 0.0052, gold)
        for (const e of [-1, 1]) b.ball(...cuff(e * 0.14, 0.84, 0.0012), 0.0045, 0.002, 0.009, 0x50663a, [0, e * 0.6, 0])
      })
    } else {
      row(0.92, gold, 0.0016)
      const n = b.near ? 13 : 5
      for (let i = 0; i < n; i++) {
        const p = cuff(((i * 0.618) % 1) * 1.7 - 0.85, 0.2 + 0.6 * ((i * 0.381 + 0.2) % 1), 0.0009)
        of(b, 'metal', () => b.ball(...p, 0.0068, 0.0014, 0.0068, i % 4 ? 0xd6b45a : 0xc4c6c4, [0.15 * sin(i), 0, 0.15 * cos(i * 2)], 6))
      }
    }
    if (b.near) {
      // Three points: rows of stitching on the back of the hand.
      const back = (X, t) => [X, 0.011 + 0.0095 * sqrt(max(0, 1 - min(1, abs(X) / wideHand(t)) ** 2.86)) * (1 - 0.35 * t) + 0.0006, -0.045 + 0.1 * t]
      for (const k of [-1, 0, 1]) for (const e of [-1, 1])
        thread(b, path(10, (t) => back(k * 0.017 + e * 0.0016 + k * 0.001 * t, 0.22 + 0.55 * t)), gold)
      b.near.tell(['Two rows of stitching run round each cuff.', 'The cuffs are cut in scallops and pinked with small holes.',
        'The cuffs are worked with flowers and scrolls of metal thread.', 'Spangles are sewn over the cuffs.', 'A fringe hangs from each cuff.'][form])
      if (b.near.some(0.4)) b.near.tell('Three lines of stitching run down the back of each hand.')
    }
  })
}
// A sewn line, drawn as one thread with every other stitch dark.
function thread(b, pts, color) {
  const n = pts.length - 1
  of(b, 'cord', () => tube(b, pts, 0.0005, color, 'base', 3, (u, v) => (round(v * n) % 2 ? 0.45 : 1.1)))
}
// A ribbon that ties a pair by the cuffs. `gap` is from the middle to each.
export function gloveTie(b, x, y, z, gap, color) {
  if (!b.near) return
  of(b, 'silk', () => strip(b, path(20, (t) => {
    const q = t * 2 - 1
    return [x + q * (gap + 0.046), y + 0.0225 - 0.016 * max(0, 1 - abs(abs(q) - 0) * 3.2) - 0.017 * max(0, abs(q) - 0.86) * 7, z + 0.004 * sin(q * 4)]
  }), 0.008, color, [0, 0, 1], 0.0006))
  of(b, 'silk', () => {
    for (const e of [-1, 1]) strip(b, [[x, y + 0.008, z], [x + e * 0.014, y + 0.016, z + 0.012], [x + e * 0.006, y + 0.009, z + 0.022]], 0.007, color, [1, 0, 0], 0.0006)
    for (const e of [-1, 1]) strip(b, [[x, y + 0.008, z], [x + e * 0.012, y + 0.003, z + 0.03], [x + e * 0.02, y + 0.0015, z + 0.048]], 0.007, color, [1, 0, 0], 0.0006)
    b.ball(x, y + 0.009, z, 0.011, 0.008, 0.01, color)
  })
  b.near.tell('A silk ribbon ties the pair together at the cuffs.')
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
