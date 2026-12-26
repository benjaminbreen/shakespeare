// What stands in a shop window in October 1593. Each shop's seed chooses one
// of several ways of setting out its stock, and then the counts, sizes,
// colours and gaps within it, so two men of one trade do not look alike.
// The caller draws the board, pole, shelf, back and frame.
//
// Positions are in the front's own metres: x along it, y up, +z towards the
// street, z = 0 the face of the wall.
import { Matrix4, Euler, Vector3 } from 'three'
import { rng } from '../motion.js'
import { raw } from '../players/geometry.js'
import { turned, scales, splitLoaf } from './turnery.js'
import { balance } from './goods.js'
import { plate } from './plate.js'
import { orchard } from './produce.js'
import { panel as print } from './house-cloth.js'
import { mark, unmark } from '../things/labels.js'
import { wares, foods, goods as sold } from '../things/catalogue.js'

const { sin, cos, abs, sign, floor, ceil, round, min, max, sqrt, hypot, PI } = Math
const TAU = PI * 2
const pick = (r, a) => a[floor(r() * a.length)]
const span = (a, b, t) => a + (b - a) * t
const between = (r, a, b) => a + (b - a) * r()

const oak = 0x7d5434, ash = 0xbd9060, iron = 0x4a4541, brass = 0xbd8b3e, hemp = 0xbc9763,
  linen = 0xd9ceb2, paper = 0xd8ccab, straw = 0xc29a52, leather = 0x6b4128
const madder = 0x8f3527, woad = 0x36516f, weld = 0xb99232, green = 0x50663a, crimson = 0x761f2b,
  sable = 0x2e2927, tawny = 0x9c612e, murrey = 0x5d2b41, russet = 0x754731, grey = 0x827b6f
const rich = [madder, woad, weld, green, crimson, sable, tawny, murrey, 0xc7a46c, 0x6f8a8c, 0xa9544a]
const wools = [russet, grey, 0x5c4b3a, woad, madder, green, sable, 0xb9a684, 0x8d6c46]
const coarse = [russet, grey, 0xb6a482, 0x6e5a43, 0x98825f]
const dull = [0x5c4a3b, 0x4a4540, 0x6b5a48, 0x3e3430, 0x735038, 0x56574a, 0x8a7a64, 0x66393a, 0x45505c]

// ---- shapes

// A hex colour made lighter or darker.
const tone = (color, k) => {
  const ch = (s) => min(255, round(((color >> s) & 255) * k))
  return (ch(16) << 16) | (ch(8) << 8) | ch(0)
}

// A skin of points. fn(u, v) gives each, u and v from 0 to 1. With `round`
// the first and last columns meet and share a normal.
function grid(b, nu, nv, fn, color, skin = 'base', { round: closed = false, shade, size = [0.5, 0.5] } = {}) {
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
function soft(b, x, y, z, w, h, d, color, skin = 'base', {
  e1 = 0.35, e2 = 0.25, n = 10, m = 4, turn = 0, floorAt = -1, lump = 0, shade, phase = 0,
} = {}) {
  const ca = cos(turn), sa = sin(turn)
  grid(b, n, m, (u, v) => {
    const t = -u * TAU, p = (v - 0.5) * PI
    const c = sp(cos(p), e1)
    const wob = 1 + lump * sin(3 * t + phase) * cos(2 * p + phase)
    const X = (w / 2) * c * sp(cos(t), e2) * wob, Z = (d / 2) * c * sp(sin(t), e2) * wob
    const Y = max(floorAt, sp(sin(p), e1)) * (h / 2) * (1 + lump * 0.7 * sin(2 * t + phase * 2))
    return [x + X * ca + Z * sa, y + Y, z - X * sa + Z * ca]
  }, color, skin, { round: true, shade, size: [w + d, h + d] })
}

// Turned about an upright axis. profile is [height, radius, shade].
function revolve(b, x, y, z, profile, color, skin = 'base', n = 10, { sx = 1, sz = 1, fold = 0, lean = 0, phase = 0 } = {}) {
  const tall = profile.at(-1)[0] || 0.2
  grid(b, n, profile.length - 1, (u, v) => {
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
function tube(b, pts, radius, color, skin = 'base', n = 4, shade) {
  const at = typeof radius === 'function' ? radius : () => radius
  const last = pts.length - 1
  grid(b, n, last, (u, v) => {
    const j = round(v * last), p = pts[j]
    const a = pts[max(0, j - 1)], c = pts[min(last, j + 1)]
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
const len = (pts) => pts.slice(1).reduce((s, p, i) => s + hypot(p[0] - pts[i][0], p[1] - pts[i][1], p[2] - pts[i][2]), 0)
const path = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n))
const ring = (b, x, y, z, r, thick, color, skin = 'metal', n = 8, flat = false) =>
  tube(b, path(n, (t) => flat
    ? [x + r * cos(t * TAU), y, z + r * sin(t * TAU)]
    : [x + r * cos(t * TAU), y + r * sin(t * TAU), z]), thick, color, skin, 3)

// Draw inside a tipped frame.
function tipped(b, x, y, z, rx, ry, rz, fn) {
  const saved = b.frame
  b.frame = saved.clone().multiply(new Matrix4().makeRotationFromEuler(new Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z))
  fn()
  b.frame = saved
}

// ---- the window

// Names what lies here, for the pointer.
const note = (c, x, y, z, reach, thing) => c.made.push(mark(c.b, x, y, z, reach, thing))

// Places along the front, some left bare when trade is poor.
function bays(c, typical, keep = c.full, l = c.l, h = c.h) {
  const r = c.r, wide = h - l - 0.06
  const edge = min(0.17, typical * 0.45)
  // A very wide front is not stocked any fuller, only spread further.
  const n = max(1, floor(min(wide, 2.25) / typical + r() * 0.5))
  const sizes = Array.from({ length: n }, () => 0.7 + 0.6 * r())
  const total = sizes.reduce((a, s) => a + s, 0)
  let x = l + 0.03
  const all = sizes.map((s, i) => {
    const w = (s / total) * wide
    const out = { x: max(l + edge, min(h - edge, x + w / 2)), w, i }
    x += w
    return out
  })
  const kept = all.filter(() => r() < keep * c.thin)
  return kept.length ? kept : [pick(r, all)]
}
// A depth on the board, 0 at the back and 1 at the lip, for a thing of depth d.
const deep = (c, t, d = 0) => span(c.back + 0.03 + d / 2, c.lip - 0.02 - d / 2, t)
// How tall a thing may stand on the board at depth z.
function clear(c, z) {
  let top = c.high - 0.04
  if (c.shelf && z < -0.02) top = min(top, c.shelf - 0.03)
  if (c.rail && z < -0.06) top = min(top, c.rail - 0.05)
  return top - c.low
}
const onShelf = (c) => c.shelf + 0.017
const shelfRoom = (c) => (c.rail && c.rail > c.shelf ? c.rail - 0.04 : c.high - 0.03) - onShelf(c)
// The level things hang from, and the lowest their ends may reach.
function hanging(c) {
  const top = c.rail ?? c.high - 0.09
  const z = c.rail ? -0.18 : c.back + 0.11
  const floorY = c.shelf && c.shelf < top ? c.shelf + 0.04 : c.low + 0.2
  return { top, z, drop: top - floorY, floorY }
}
// Without a pole, a lath along the back to hang from.
function lath(c, t, x0 = c.l + 0.04, x1 = c.h - 0.04) {
  if (!c.rail) c.b.box((x0 + x1) / 2, t.top + 0.012, t.z - 0.02, x1 - x0, 0.026, 0.02, oak, null, 'wood')
}

// ---- cloth

// Folded cloth, one skin: each fold shows round at the front, and the top
// settles a little between its edges.
function folded(c, x, y, z, w, h, d, color, { layers = 2, turn = 0, skin = 'cloth' } = {}) {
  const { b, r } = c
  layers = max(2, min(5, round(h / 0.024)))
  const t = h / layers, phase = r() * 6
  const section = [[0.002, -0.5], [0, 0.34]]
  for (let k = 0; k < layers; k++) {
    const stick = (r() - 0.5) * 0.04
    section.push([k * t + t * 0.14, 0.45 + stick], [k * t + t * 0.5, 0.5 + stick], [k * t + t * 0.86, 0.45 + stick])
    if (k < layers - 1) section.push([(k + 1) * t, 0.36])
  }
  section.push([h, 0.34], [h * 1.02, 0], [h, -0.45], [h * 0.6, -0.5], [0.002, -0.5])
  const across = [-0.5, -0.5, -0.47, -0.25, 0, 0.25, 0.47, 0.5, 0.5]
  const ca = cos(turn), sa = sin(turn)
  grid(b, across.length - 1, section.length - 1, (u, v) => {
    const i = round(u * (across.length - 1))
    let [Y, Z] = section[round(v * (section.length - 1))]
    Z *= d
    // The outermost column closes the end.
    if (i === 0 || i === across.length - 1) {
      Y = h * 0.5 + (Y - h * 0.5) * 0.25
      Z *= 0.86
    } else if (abs(across[i]) > 0.48) Y = h * 0.5 + (Y - h * 0.5) * 0.84
    const X = across[i] * w
    const sag = Y / h * 0.008 * (sin(X * 17 + phase) + sin(Z * 23 + phase * 2) - 1)
    return [x + X * ca + Z * sa, y + max(0.001, Y + sag), z - X * sa + Z * ca]
  }, color, skin, {
    size: [w, d * 2],
    shade: (u, v) => {
      const [Y, Z] = section[round(v * (section.length - 1))]
      return Z > 0.33 && Z < 0.4 && Y > 0 && Y < h ? 0.62 : 0.94 + 0.12 * (Y / h)
    },
  })
}
// A length laid on the board and let fall over its front edge.
function over(c, x, w, color, { from = 0.32, drop = between(c.r, 0.16, 0.42), stripe, y = c.low } = {}) {
  const { b, r, lip } = c
  const z0 = max(c.back + 0.06, lip - from), phase = r() * 6, folds = between(r, 2, 3.6)
  const flat = lip - z0, turn = 0.05, total = flat + turn + drop
  // Three rows on the board, five round the edge and the rest falling.
  const along = (j) => j < 3 ? (flat * j) / 3 : j < 8 ? flat + (turn * (j - 3)) / 4 : flat + turn + (drop * (j - 7)) / 8
  grid(b, 12, 15, (u, v) => {
    const s = along(round(v * 15))
    const fall = max(0, s - flat - turn) / drop
    const wave = sin(u * folds * TAU + phase)
    const gather = 1 - 0.16 * fall * (1 - fall * 0.5)
    const X = x + (u - 0.5) * w * gather
    if (s <= flat) return [X, y + 0.012 + 0.007 * wave * (s / flat), z0 + s]
    if (s <= flat + turn) {
      const a = ((s - flat) / turn) * PI / 2
      return [X, y - 0.02 + 0.034 * cos(a) + 0.005 * wave, lip + 0.028 * sin(a)]
    }
    const hem = fall * 0.028 * sin(u * 7 + phase)
    return [X, y - 0.02 - fall * (drop - 0.02) + hem, lip + 0.034 + (0.032 + 0.026 * wave) * sqrt(fall)]
  }, color, 'cloth', {
    size: [w, total],
    shade: (u, v) => {
      const fall = max(0, along(round(v * 15)) - flat - turn) / drop
      const band = stripe && round(v * 15) === 13
      return (band ? 1.7 : 1) * (0.94 + 0.2 * fall * sin(u * folds * TAU + phase))
    },
  })
}
// A length thrown over the pole, the long end to the street.
function swag(c, x, w, color, front, behind = front * between(c.r, 0.35, 0.7)) {
  const { b, r } = c, t = hanging(c)
  const phase = r() * 6, folds = between(r, 1.6, 2.8), total = front + behind
  grid(b, 12, 14, (u, v) => {
    const s = v * total - behind
    const out = abs(s), side = s > 0 ? 1 : -1
    const k = min(1, out / 0.07), fall = out / (s > 0 ? front : behind)
    const wave = sin(u * folds * TAU + phase + side)
    const wide = w * (0.7 + 0.3 * min(1, fall * 1.6))
    const depth = c.rail ? side * (0.03 * k + 0.008) : s > 0 ? 0.036 * k : -0.008
    return [x + (u - 0.5) * wide + 0.012 * fall * sin(phase),
      t.top + 0.028 * (1 - k * k) - out + 0.022 * sin(u * 5 + phase) * fall,
      t.z + depth + 0.032 * wave * k * (0.4 + fall)]
  }, color, 'cloth', {
    size: [w, total],
    shade: (u) => 0.95 + 0.38 * sin(u * folds * TAU + phase + 1),
  })
}
// A bolt stood on end. Cloth is wound on a flat board, so it is broad from
// the front and thin from the side.
function bolt(c, x, y, z, h, rad, color, lean = 0) {
  const { b, r } = c, phase = r() * 6, flat = 0.56
  revolve(b, x, y, z, [[0, rad * 0.9, 0.6], [0.012, rad], [h * 0.3, rad * 1.03], [h * 0.7, rad * 0.99],
    [h - 0.012, rad], [h, rad * 0.88, 0.8], [h - 0.006, rad * 0.62, 0.55], [h + 0.004, rad * 0.55, 1.1],
    [h - 0.004, rad * 0.28, 0.5], [h + 0.006, 0.016, 0.9]], color, 'cloth', 14, { lean, fold: 0.022, phase, sz: flat })
  b.box(x + lean * h, y + h + 0.012, z, rad * 1.1, 0.026, 0.016, oak, null, 'wood')
  const a0 = between(r, -0.7, -0.1)
  grid(b, 5, 8, (u, v) => {
    const a = a0 + u * 1.2, k = rad + 0.004 + 0.02 * u * u + 0.005 * sin(v * 9 + phase) * u
    return [x + sin(a) * k + lean * v * h, y + 0.006 + v * (h - 0.02) - 0.04 * u * v, z + cos(a) * k * flat + 0.004]
  }, color, 'cloth', { size: [rad * 1.2, h], shade: (u) => 1.18 - 0.34 * u * u })
}
// The loose end of a bolt, let down from its top in soft folds and left to
// lie on the board.
function tail(c, x, z, h, wide, color, to) {
  const { b, r } = c, phase = r() * 6
  const run = max(0.05, to - z), total = h + run
  grid(b, 10, 16, (u, v) => {
    const s = v * total, down = min(1, s / h), on = max(0, s - h)
    const wave = sin(u * TAU * 2.3 + phase)
    const width = wide * (0.55 + 0.45 * down)
    const Y = s < h ? c.low + 0.012 + (h - 0.012) * (1 - down) ** 1.25 : c.low + 0.012 + 0.012 * sin(on * 40) * on / run
    return [x + (u - 0.5) * width * (1 + 0.3 * on / run) + 0.02 * sin(phase + v * 4),
      Y + 0.008 * wave * (s < h ? 1 - down : 1) + (s >= h ? 0.008 * wave : 0),
      z + on + 0.04 * sin(down * PI / 2) * (s < h ? down : 0) + (s >= h ? 0.04 : 0) + 0.014 * wave * down]
  }, color, 'cloth', { size: [wide, total], shade: (u) => 0.98 + 0.26 * sin(u * TAU * 2.3 + phase) })
}
// A roll lying front to back, its wound end to the street.
function lying(c, x, y, z, rad, long, color) {
  const { b } = c
  tipped(b, x, y + rad * 0.94, z, PI / 2, 0, 0, () => {
    revolve(b, 0, -long / 2, 0, [[0, 0.01, 0.7], [0, rad * 0.5, 0.9], [0.004, rad * 0.9, 0.8], [0.02, rad],
      [long / 2, rad * 1.03], [long - 0.02, rad], [long - 0.004, rad * 0.92, 0.75], [long, rad * 0.72, 1.2],
      [long - 0.006, rad * 0.62, 0.5], [long + 0.002, rad * 0.44, 1.2], [long - 0.006, rad * 0.32, 0.5], [long + 0.002, 0.008]],
    color, 'cloth', 14)
  })
}
// Small stiff rolls of lace, with a toothed end hanging out.
function lace(c, x, y, z, color = linen) {
  const { b } = c
  b.cyl(x, y + 0.036, z, 0.036, 0.036, 0.07, color, 10, [0, 0, PI / 2], 'cloth')
  for (const s of [-1, 1]) b.cyl(x + s * 0.04, y + 0.038, z, 0.038, 0.038, 0.006, oak, 10, [0, 0, PI / 2], 'wood')
  b.box(x, y + 0.004, z + 0.065, 0.062, 0.004, 0.066, color, null, 'cloth')
  for (let i = 0; i < 5; i++)
    b.face([x - 0.031 + i * 0.0124, y + 0.006, z + 0.098], [x - 0.0248 + i * 0.0124, y + 0.006, z + 0.114],
      [x - 0.0248 + i * 0.0124, y + 0.006, z + 0.114], [x - 0.0186 + i * 0.0124, y + 0.006, z + 0.098], color, 'base')
}
// A bound book lying flat, its leaves to the street and its spine within.
function book(c, x, y, z, w, h, d, cover, turn = 0) {
  const { b } = c
  b.local(x, y, z, turn, () => {
    for (const s of [0.004, h - 0.004]) soft(b, 0, s, 0, w, 0.008, d, cover, 'cloth', { e1: 0.6, e2: 0.14, n: 8, m: 2 })
    b.box(0, h / 2, -d / 2 + 0.008, w * 0.98, h, 0.016, cover, null, 'cloth')
    b.box(0, h / 2, 0, w - 0.016, h - 0.014, d - 0.012, paper)
    for (let k = 1; k < 4; k++) b.box(0, 0.007 + k * (h - 0.014) / 4, d / 2 - 0.0055, w - 0.018, 0.0016, 0.001, 0x9c8d6c)
    b.box(w * 0.22, h / 2, d / 2 - 0.004, 0.012, h + 0.002, 0.004, leather)
  })
}
// Shears lying open.
function shears(c, x, y, z, turn) {
  const { b } = c
  b.local(x, y + 0.008, z, turn, () => {
    for (const s of [-1, 1]) {
      tube(b, [[s * 0.028, 0, 0.07], [s * 0.012, 0, 0.02], [0, 0, 0]], 0.006, iron, 'metal', 4)
      b.beam([0, 0.001 * s, 0], [-s * 0.035, 0.001 * s, -0.13], 0.006, 0.016, 0x8d8c89, 'metal')
      ring(b, s * 0.038, 0, 0.092, 0.024, 0.0055, iron, 'metal', 8, true)
    }
    b.cyl(0, 0.004, 0, 0.007, 0.007, 0.012, brass, 6, null, 'metal')
  })
}

// ---- mercer, draper, haberdasher, tailor, broker, weaver

function mercer(c, v) {
  const { b, r } = c
  const own = Array.from({ length: 4 }, () => pick(r, rich))
  const dye = () => (r() < 0.78 ? pick(r, own) : pick(r, rich))
  const t = hanging(c)
  if (v === 0) {
    // Bolts on end, with lace and a pattern book before them.
    for (const s of bays(c, 0.36)) {
      const rad = min(between(r, 0.072, 0.11), s.w / 2 - 0.02)
      const z = max(-0.02 + r() * 0.03, c.back + 0.1)
      const h = min(between(r, 0.38, 0.72), clear(c, z) - 0.05)
      const x = s.x + (r() - 0.5) * 0.06, color = dye()
      bolt(c, x, c.low, z, h, rad, color, (r() - 0.5) * 0.04)
      if (c.lip - z > 0.22 && r() < 0.4) tail(c, x + 0.02, z + rad * 0.6, h - 0.01, rad * 1.7, color, c.lip - 0.16)
      else if (c.lip > 0.26 && r() < 0.7) {
        const front = deep(c, 0.95, 0.17)
        if (r() < 0.55) folded(c, s.x, c.low, front, min(s.w - 0.03, 0.27), between(r, 0.045, 0.09), 0.16, dye(), { turn: (r() - 0.5) * 0.2 })
        else for (let k = 0; k < 2; k++) lace(c, s.x + (k - 0.5) * 0.11, c.low, front - 0.03, r() < 0.7 ? linen : 0xc9a85a)
      }
    }
  } else if (v === 1) {
    // Lengths shown hanging, velvets folded below.
    lath(c, t)
    for (const s of bays(c, 0.46, max(0.45, c.full - 0.15))) {
      const w = min(0.34, s.w - 0.05)
      swag(c, s.x, w, dye(), min(t.drop - 0.04, between(r, 0.4, 0.85)))
    }
    for (const s of bays(c, 0.36)) {
      const z = deep(c, 0.82, 0.24), h = between(r, 0.035, 0.13)
      folded(c, s.x, c.low, z, min(0.34, s.w - 0.03), h, min(0.24, c.lip - c.back - 0.1), dye(), { layers: h > 0.08 ? 3 : 2 })
      if (r() < 0.35) lace(c, s.x, c.low + h, z - 0.03)
    }
  } else {
    // A few good pieces, one silk left to run over the edge.
    const slots = bays(c, 0.44)
    const run = floor(r() * slots.length)
    slots.forEach((s, i) => {
      const w = min(0.4, s.w - 0.04)
      if (i === run) {
        over(c, s.x, w * 0.85, dye(), { stripe: r() < 0.5, from: 0.4 })
        const z = max(c.back + 0.09, c.lip - 0.4)
        bolt(c, s.x, c.low + 0.016, z, min(0.4, clear(c, z) - 0.05), 0.058, dye())
        return
      }
      const d = min(between(r, 0.26, 0.36), c.lip - c.back - 0.08)
      let y = c.low
      for (let k = 0, n = 1 + floor(r() * 3); k < n; k++) {
        const h = between(r, 0.035, 0.065)
        folded(c, s.x, y, deep(c, 0.7, d), w - k * 0.02, h, d, dye(), { turn: (r() - 0.5) * 0.14 })
        y += h
      }
    })
    if (r() < 0.8) {
      // The pattern book, at the end of the board.
      const x = r() < 0.5 ? c.l + 0.13 : c.h - 0.13
      if (slots.every((q) => abs(q.x - x) > q.w / 2 + 0.06)) book(c, x, c.low, deep(c, 0.55, 0.22), 0.2, 0.04, 0.22, leather, 0.2)
    }
  }
  if (c.shelf) {
    for (const s of bays(c, 0.3, c.full * 0.8)) {
      const k = r()
      if (k < 0.45) lying(c, s.x, onShelf(c), -0.235, between(r, 0.05, 0.075), 0.27, dye())
      else if (k < 0.75) folded(c, s.x, onShelf(c), -0.23, min(0.26, s.w - 0.02), between(r, 0.05, min(0.12, shelfRoom(c))), 0.24, dye())
      else if (k < 0.82) lace(c, s.x, onShelf(c), -0.25, r() < 0.6 ? linen : 0xc9a85a)
      else book(c, s.x, onShelf(c), -0.24, 0.19, 0.05, 0.23, pick(r, [leather, crimson, sable]))
    }
  }
  note(c, (c.l + c.h) / 2, c.low + 0.2, 0, 0.45, r() < 0.5 ? wares.cloth : wares.silk)
}

function draper(c, v) {
  const { b, r, poor } = c
  const set = poor ? coarse : wools
  const own = Array.from({ length: 4 }, () => pick(r, set))
  const dye = () => pick(r, own)
  const slots = bays(c, v === 1 ? 0.42 : 0.56)
  const hung = floor(r() * slots.length)
  slots.forEach((s, i) => {
    const w = min(0.52, s.w - 0.035)
    const d = min(between(r, 0.3, 0.42), c.lip - c.back - 0.08)
    if (i === hung) {
      over(c, s.x, min(0.44, w), dye(), { from: 0.42, stripe: false })
      if (r() < 0.6) folded(c, s.x, c.low + 0.022, max(c.back + d / 2 + 0.02, c.lip - 0.42), w, 0.09, d * 0.8, dye())
      return
    }
    if (v === 1) {
      // Broadcloths rolled and stacked, the ends outwards.
      const rad = between(r, 0.07, 0.095), n = max(1, floor(w / (rad * 2.05)))
      const rows = 1 + floor(r() * (poor ? 1.6 : 2.8))
      for (let j = 0; j < rows; j++)
        for (let k = 0; k < n - j; k++) {
          const x = s.x + (k - (n - j - 1) / 2) * rad * 2.05
          lying(c, x, c.low + j * rad * 1.68, deep(c, 0.65, d) + (r() - 0.5) * 0.03, rad * between(r, 0.94, 1), d, dye())
        }
      return
    }
    if (v === 2 && r() < 0.45 && clear(c, 0) > 0.5) {
      const z = max(0, c.back + 0.1)
      for (const k of [-1, 1])
        if (r() < 0.8) bolt(c, s.x + k * 0.09, c.low, z + 0.02 * k, min(clear(c, z) - 0.04, between(r, 0.5, 0.8)), 0.078, dye(), k * 0.015)
      return
    }
    let y = c.low
    for (let k = 0, n = 1 + floor(r() * (poor ? 2 : 4)); k < n; k++) {
      const h = between(r, 0.065, 0.095)
      if (y + h - c.low > clear(c, deep(c, 0.55, d))) break
      folded(c, s.x + (r() - 0.5) * 0.02, y, deep(c, 0.6, d), w - r() * 0.04, h, d, dye(), { turn: (r() - 0.5) * 0.09 })
      y += h
    }
  })
  if (v === 2) {
    // The ell wand and the shears.
    const z = c.lip - 0.05, x = between(r, c.l + 0.5, c.h - 0.5)
    b.cyl(x, c.low + 0.008, z, 0.008, 0.008, min(0.9, c.h - c.l - 0.2), ash, 6, [0, 0, PI / 2], 'wood')
  }
  if (c.shelf && !poor)
    for (const s of bays(c, 0.45, c.full * 0.75))
      folded(c, s.x, onShelf(c), -0.24, min(0.4, s.w - 0.04), min(shelfRoom(c), between(r, 0.06, 0.17)), 0.27, dye(), { layers: 3 })
  note(c, (c.l + c.h) / 2, c.low + 0.15, 0.05, 0.45, wares.cloth)
}

// A hat. Its crown sits on y and the brim spreads from there.
function hat(c, x, y, z, kind, color) {
  const { b, r } = c
  const felt = kind === 'cap' || kind === 'bonnet' ? 'cloth' : 'base'
  if (kind === 'tall') {
    revolve(b, x, y, z, [[0.004, 0.084, 0.55], [0.002, 0.142, 1.05], [0.012, 0.14, 1.2], [0.018, 0.09, 0.7],
      [0.04, 0.084], [0.11, 0.07], [0.145, 0.058, 1.1], [0.16, 0.036, 1.15], [0.163, 0, 1.1]], color, felt, 14)
  } else if (kind === 'broad') {
    revolve(b, x, y, z, [[0.0, 0.082, 0.55], [-0.006, 0.172, 1], [0.006, 0.17, 1.2], [0.018, 0.088, 0.7],
      [0.05, 0.083], [0.085, 0.072, 1.1], [0.1, 0.045, 1.2], [0.102, 0]], color, felt, 14, { sz: 0.92 })
  } else if (kind === 'bonnet') {
    revolve(b, x, y, z, [[0.0, 0.078, 0.6], [0.004, 0.092], [0.02, 0.082, 0.6], [0.032, 0.128], [0.056, 0.132, 1.1],
      [0.078, 0.095, 1.2], [0.084, 0.04, 0.9], [0.09, 0.012], [0.094, 0]], color, felt, 14, { fold: 0.035, phase: r() * 6 })
  } else {
    revolve(b, x, y, z, [[0.0, 0.082, 0.55], [0.0, 0.096, 1], [0.03, 0.098, 1.1], [0.036, 0.088, 0.7],
      [0.075, 0.078], [0.098, 0.05, 1.15], [0.104, 0, 1.2]], color, felt, 12)
  }
  if (kind === 'cap') return
  const at = kind === 'bonnet' ? 0.03 : 0.028, rad = kind === 'tall' ? 0.087 : 0.088
  ring(b, x, y + at, z, rad, 0.006, pick(r, [weld, crimson, sable, linen]), 'base', 14, true)
  if (r() < 0.3) {
    const col = pick(r, [linen, crimson, weld, sable])
    grid(b, 2, 7, (u, v) => [x + 0.085 + v * 0.05 + (u - 0.5) * 0.05 * sin(PI * min(1, v * 0.95 + 0.04)),
      y + at + v * 0.16 - v * v * 0.04, z + 0.04 + 0.01 * v], col)
  }
}
const hatKinds = ['tall', 'broad', 'bonnet', 'cap']
const felts = [0x2b2623, 0x3d3029, 0x6a4a33, 0x55514b, 0x7d2b27, 0x2f4158, 0x8a7350]
// A wooden block on a turned foot, for a hat to stand on.
function hatStand(c, x, z, h, kind, color) {
  const { b } = c
  revolve(b, x, c.low, z, [[0, 0.01], [0, 0.062, 0.8], [0.016, 0.06], [0.026, 0.018, 0.8], [h - 0.02, 0.016], [h, 0.078], [h + 0.05, 0.07], [h + 0.07, 0]], ash, 'wood', 8)
  hat(c, x, c.low + h, z, kind, color)
}
// A hank of ribbon or laces over the pole.
function hank(c, x, top, z, long, color, strands = 4) {
  const { b, r } = c
  for (let k = 0; k < strands; k++) {
    const off = (k - (strands - 1) / 2) * 0.009, l = long * between(r, 0.86, 1), phase = r() * 6
    tube(b, path(7, (t) => {
      const s = sin(PI * t)
      return [x + off + (t - 0.5) * 0.012 + 0.008 * sin(phase + t * 5) * s,
        top + 0.02 - 0.02 * abs(2 * t - 1) - l * (1 - abs(2 * t - 1) ** 1.6),
        z + (t - 0.5) * 0.04]
    }), 0.006, color, 'cloth', 4, (u, v) => 1.15 - 0.3 * v)
  }
  ring(b, x, top - 0.07, z, 0.022, 0.006, hemp, 'base', 8, true)
}
// Points: laces with metal tags, tied in a bunch.
function points(c, x, top, z, long) {
  const { b, r } = c
  const color = pick(r, [sable, crimson, linen, woad, tawny])
  for (let k = 0; k < 8; k++) {
    const dx = (r() - 0.5) * 0.07, dz = (r() - 0.5) * 0.04, l = long * between(r, 0.75, 1)
    tube(b, [[x, top - 0.02, z], [x + dx * 0.5, top - l * 0.45, z + dz], [x + dx, top - l, z + dz]], 0.0035, color, 'base', 3)
    b.rod([x + dx, top - l, z + dz], [x + dx * 1.04, top - l - 0.028, z + dz], 0.0045, brass, 4, 0.002)
  }
  b.cyl(x, top - 0.035, z, 0.012, 0.012, 0.022, color, 6, null, 'cloth')
  b.rod([x, top + 0.012, z], [x, top - 0.03, z], 0.004, hemp, 4)
}
function purse(c, x, y, z, color, size = 1) {
  const { b, r } = c
  revolve(b, x, y, z, [[0, 0.01], [0.004, 0.05 * size], [0.03 * size, 0.062 * size], [0.065 * size, 0.048 * size],
    [0.088 * size, 0.018 * size, 0.6], [0.102 * size, 0.026 * size, 1.1], [0.11 * size, 0.022 * size]], color, 'cloth', 9,
  { sz: 0.62, fold: 0.07, phase: r() * 6 })
  ring(b, x, y + 0.088 * size, z, 0.02 * size, 0.004, brass, 'base', 7, true)
  for (const s of [-1, 1]) tube(b, [[x + s * 0.02 * size, y + 0.09 * size, z], [x + s * 0.05 * size, y + 0.07 * size, z + 0.025], [x + s * 0.066 * size, y + 0.01, z + 0.05 * size]], 0.0035, weld, 'base', 3)
}
function glove(c, x, y, z, turn, color) {
  const { b } = c
  b.local(x, y, z, turn, () => {
    soft(b, 0, 0.011, 0.01, 0.088, 0.022, 0.11, color, 'cloth', { e1: 0.8, e2: 0.6, n: 8, m: 4 })
    for (let i = 0; i < 4; i++) {
      const u = -0.03 + i * 0.02
      tube(b, [[u, 0.01, 0.045], [u * 1.15, 0.009, 0.105 - abs(i - 1.4) * 0.012]], 0.0095, color, 'cloth', 5)
    }
    tube(b, [[0.03, 0.009, -0.004], [0.075, 0.008, 0.045]], 0.011, color, 'cloth', 5)
    soft(b, 0, 0.012, -0.08, 0.12, 0.02, 0.085, color, 'cloth', { e1: 0.8, e2: 0.3, n: 8, m: 4 })
    b.box(0, 0.023, -0.115, 0.108, 0.003, 0.01, weld)
  })
}
const kid = [0xc9a878, 0xd8c49c, 0x9a7048, 0x5a3f2e, 0x2f2825]
// A paper stuck with rows of pins.
function pins(c, x, y, z, turn) {
  const { b } = c
  b.local(x, y, z, turn, () => {
    b.box(0, 0.004, 0, 0.11, 0.007, 0.075, paper)
    for (let i = 0; i < 6; i++) {
      const u = -0.042 + i * 0.017
      b.box(u, 0.009, -0.004, 0.0024, 0.003, 0.05, 0xc9c5ba, null, 'metal')
      b.box(u, 0.01, -0.03, 0.006, 0.005, 0.006, 0xd8d0ba, null, 'metal')
    }
  })
}

function haberdasher(c, v) {
  const { b, r, poor } = c
  const t = hanging(c)
  const some = () => pick(r, poor ? coarse : rich)
  const small = (x, z, w) => {
    const k = r()
    if (k < 0.34) {
      const col = pick(r, kid)
      for (let j = 0, n = w > 0.24 && r() < 0.6 ? 2 : 1; j < n; j++)
        for (const s of [-1, 1]) glove(c, x + s * 0.062, c.low + j * 0.02, z - j * 0.015, s * 0.14, col)
    } else if (k < 0.62) for (let j = -1; j <= 1; j += 2) purse(c, x + j * 0.064, c.low, z + (r() - 0.5) * 0.05, pick(r, [leather, sable, crimson, green, 0x8a6a40]), between(r, 0.85, 1.1))
    else if (k < 0.82) for (let j = 0, n = 2 + floor(r() * 2); j < n; j++) pins(c, x + (r() - 0.5) * 0.08, c.low + j * 0.009, z + (r() - 0.5) * 0.09, (r() - 0.5) * 0.7)
    else for (let j = 0; j < 4; j++) lace(c, x + (j % 2 - 0.5) * 0.1, c.low, z - 0.07 + floor(j / 2) * 0.11, some())
  }
  if (v === 0) {
    // Hats on blocks, ribbons overhead.
    for (const s of bays(c, 0.36)) {
      const z = max(deep(c, 0.45), -0.02), h = min(between(r, 0.08, 0.34), clear(c, z) - 0.2)
      hatStand(c, s.x, z, h, pick(r, hatKinds), pick(r, felts))
      if (c.lip > 0.34 && r() < 0.55) small(s.x, deep(c, 0.95, 0.12), s.w)
    }
    lath(c, t)
    for (const s of bays(c, 0.17, c.full * 0.65)) hank(c, s.x, t.top, t.z, min(t.drop - 0.05, between(r, 0.18, 0.4)), some())
  } else if (v === 1) {
    // Hats hung on pegs, small wares on the board.
    lath(c, t)
    for (const s of bays(c, 0.34)) {
      const y = t.top - 0.2 - (s.i % 2) * min(0.13, max(0, t.drop - 0.4))
      b.rod([s.x, y + 0.085, c.back], [s.x, y + 0.075, t.z + 0.01], 0.008, oak, 5)
      tipped(b, s.x, y + 0.04, t.z + 0.05, 0.75, 0, (r() - 0.5) * 0.3, () => hat(c, 0, 0, 0, pick(r, hatKinds.slice(0, 3)), pick(r, felts)))
    }
    for (const s of bays(c, 0.25)) small(s.x, deep(c, between(r, 0.6, 0.9), 0.16), s.w)
  } else {
    // Points and purses hung in a row, a hat or two among the trifles.
    lath(c, t)
    for (const s of bays(c, 0.14, c.full * 0.85)) {
      if (r() < 0.6) points(c, s.x, t.top, t.z, min(t.drop - 0.08, between(r, 0.22, 0.45)))
      else {
        const y = t.top - between(r, 0.2, min(0.36, t.drop - 0.02))
        tube(b, [[s.x - 0.015, y + 0.09, t.z], [s.x, t.top + 0.012, t.z], [s.x + 0.015, y + 0.09, t.z]], 0.003, hemp, 'base', 3)
        purse(c, s.x, y, t.z, pick(r, [leather, sable, crimson, 0x8a6a40]))
      }
    }
    let hats = 0
    for (const s of bays(c, 0.27)) {
      if (hats < 2 && r() < 0.3 && ++hats) hat(c, s.x, c.low, max(deep(c, 0.4), c.back + 0.19), pick(r, hatKinds), pick(r, felts))
      else small(s.x, deep(c, between(r, 0.5, 0.95), 0.16), s.w)
    }
  }
  if (c.shelf)
    for (const s of bays(c, 0.34, c.full * 0.7)) {
      if (shelfRoom(c) > 0.18 && r() < 0.7) hat(c, s.x, onShelf(c), -0.23, pick(r, hatKinds), pick(r, felts))
      else for (let j = 0; j < 3; j++) lace(c, s.x + (j - 1) * 0.09, onShelf(c), -0.27, some())
    }
  note(c, (c.l + c.h) / 2, c.low + 0.1, c.lip - 0.15, 0.4, sold.gloves)
}

// A garment hung flat from (x, y). rows are [drop, half width, depth of fold].
function garment(c, x, y, z, rows, color, phase, thick = 0.035) {
  const { b } = c
  grid(b, 20, rows.length - 1, (u, v) => {
    const [drop, half, fold = 0.01] = rows[round(v * (rows.length - 1))]
    const a = u * TAU
    const k = fold * sin(a * 5 + phase)
    return [x + sin(a) * (half + k * 0.6), y - drop + 0.008 * sin(a * 3 + phase) * v, z + cos(a) * (thick * (0.3 + min(1, drop * 5)) + k)]
  }, color, 'cloth', {
    round: true, size: [rows[2][1] * 4, rows.at(-1)[0]],
    shade: (u, v) => 0.9 + 0.2 * sin(u * TAU * 5 + phase) * min(1, v * 1.5) - 0.08 * (1 - v),
  })
}
function doublet(c, x, y, z, color, s = 1) {
  const { b, r } = c
  const trim = pick(r, [sable, linen, tawny, weld])
  garment(c, x, y, z, [[0, 0.03 * s], [0.012 * s, 0.085 * s], [0.05 * s, 0.155 * s], [0.13 * s, 0.135 * s],
    [0.26 * s, 0.11 * s], [0.34 * s, 0.098 * s, 0.004], [0.355 * s, 0.112 * s, 0.004], [0.43 * s, 0.138 * s, 0.016]], color, r() * 6, 0.04 * s)
  ring(b, x, y + 0.004, z, 0.033 * s, 0.01, color, 'cloth', 8, true)
  for (const k of [-1, 1]) {
    const pts = [[x + k * 0.125 * s, y - 0.055 * s, z], [x + k * 0.19 * s, y - 0.13 * s, z + 0.012],
      [x + k * 0.205 * s, y - 0.25 * s, z + 0.02], [x + k * 0.195 * s, y - 0.37 * s, z + 0.025]]
    tube(b, pts, (t) => (0.052 - 0.028 * t) * s, color, 'cloth', 8, (u, v) => 0.9 + 0.12 * sin(v * 9))
    ring(b, x + k * 0.195 * s, y - 0.37 * s, z + 0.025, 0.022 * s, 0.006, linen, 'cloth', 8, true)
  }
  for (let i = 0; i < 9; i++) b.ball(x, y - (0.05 + i * 0.033) * s, z + 0.042 * s - 0.008 * s * sin(i * 0.35), 0.013, 0.013, 0.012, trim, null, 6)
  tube(b, path(10, (t) => [x + (t - 0.5) * 0.21 * s, y - 0.34 * s, z + 0.043 * s * sin(PI * t) + 0.004]), 0.007 * s, trim, 'cloth', 4)
}
// A peg or hook and a string up to the pole.
function hook(c, x, y, t) {
  const { b } = c
  b.rod([x, t.top, t.z], [x, y - 0.01, t.z], 0.004, iron, 4)
  b.beam([x - 0.08, y - 0.028, t.z], [x + 0.08, y - 0.028, t.z], 0.012, 0.016, ash, 'wood')
}
function hose(c, x, y, z, color, long) {
  const { b, r } = c
  const sway = (r() - 0.5) * 0.04
  soft(b, x, y - 0.075, z, 0.21, 0.17, 0.07, color, 'cloth', { e1: 0.6, e2: 0.5, lump: 0.04, phase: r() * 6 })
  for (const k of [-1, 1]) {
    const pts = [[x + k * 0.052, y - 0.11, z], [x + k * 0.064, y - long * 0.45, z + 0.012], [x + k * 0.06 + sway, y - long * 0.72, z],
      [x + k * 0.066 + sway, y - long * 0.94, z], [x + k * 0.1 + sway, y - long, z + 0.012]]
    tube(b, pts, (t) => 0.048 - 0.024 * t + 0.008 * sin(t * 9) * (1 - t), color, 'cloth', 8)
  }
}
function boot(c, x, y, z, turn, color) {
  const { b } = c
  b.local(x, y, z, turn, () => {
    soft(b, 0, 0.03, 0.045, 0.082, 0.064, 0.19, color, 'base', { e1: 0.8, e2: 0.7, floorAt: -0.7, n: 10 })
    revolve(b, 0, 0.02, -0.01, [[0, 0.044], [0.07, 0.04, 0.85], [0.17, 0.05], [0.22, 0.047], [0.235, 0.06, 1.15], [0.2, 0.064, 1.3], [0.232, 0.05, 0.4], [0.18, 0.001, 0.3]],
      color, 'base', 10, { lean: -0.06 })
  })
}

function broker(c, v) {
  const { b, r } = c
  const t = hanging(c), phase = () => r() * 6
  let last
  const old = () => {
    let color
    do color = pick(r, dull)
    while (color === last)
    return (last = color)
  }
  const hung = v !== 1
  if (hung) {
    lath(c, t)
    // Crowded, each garment half before the next.
    let k = 0
    for (let x = c.l + 0.2; x < c.h - 0.18; x += between(r, 0.2, 0.3) * max(1, (c.h - c.l) / 2.2), k++) {
      if (r() > (c.full + (v === 0 ? 0.15 : -0.2)) * c.thin) continue
      const color = old(), y = t.top - 0.06, z = t.z + (k % 2 ? 0.05 : -0.04)
      const room = y - t.floorY, kind = floor(r() * 4)
      hook(c, x, y, { top: t.top, z })
      if (kind === 0) {
        const long = min(room - 0.01, between(r, 0.65, 0.98))
        garment(c, x, y, z, [[0, 0.03], [0.02, 0.1], [0.06, 0.15], [0.14, 0.11], [long * 0.34, 0.082], [long * 0.55, 0.125, 0.02],
          [long * 0.8, 0.16, 0.028], [long, 0.19, 0.034]], color, phase())
        ring(b, x, y - long * 0.34, z, 0.066, 0.009, pick(r, [sable, leather, tawny]), 'cloth', 12, true)
        for (const s of [-1, 1]) tube(b, [[x + s * 0.12, y - 0.06, z], [x + s * 0.17, y - long * 0.3, z + 0.015], [x + s * 0.16, y - long * 0.52, z + 0.02]],
          (q) => 0.042 - 0.016 * q, color, 'cloth', 7)
      } else if (kind === 1) {
        const long = min(room - 0.01, between(r, 0.55, 0.85))
        garment(c, x, y, z, [[0, 0.02], [0.015, 0.075], [0.06, 0.11, 0.012], [0.18, 0.13, 0.02], [long * 0.6, 0.165, 0.03], [long, 0.2, 0.038]], color, phase())
        ring(b, x, y - 0.02, z, 0.07, 0.016, color, 'cloth', 10, true)
      } else if (kind === 2) hose(c, x, y, z, color, min(room - 0.05, between(r, 0.55, 0.8)))
      else {
        doublet(c, x, y, z, color, min(1, (room - 0.02) / 0.43))
        if (room > 0.75 && r() < 0.5) hose(c, x + 0.02, y - 0.45, z - 0.02, pick(r, dull), min(room - 0.5, 0.42))
      }
    }
  }
  if (v === 0) {
    for (const s of bays(c, 0.5, c.full * 0.7)) {
      const z = deep(c, 0.85, 0.3)
      if (r() < 0.5) {
        const col = pick(r, [leather, sable, 0x8a5a35])
        for (const k of [-1, 1]) boot(c, s.x + k * 0.055, c.low, z - 0.04, k * 0.12, col)
      } else folded(c, s.x, c.low, z, min(0.34, s.w - 0.05), between(r, 0.05, 0.12), min(0.28, c.lip - c.back - 0.1), pick(r, dull), { turn: (r() - 0.5) * 0.3 })
    }
  } else {
    // Old clothes heaped as they came in.
    for (const s of bays(c, v === 1 ? 0.34 : 0.42)) {
      const d = min(0.34, c.lip - c.back - 0.1), z = deep(c, between(r, 0.5, 0.8), d)
      const w = min(0.38, s.w - 0.02)
      if (r() < 0.2) {
        const col = pick(r, [leather, sable, 0x8a5a35])
        for (const k of [-1, 1]) boot(c, s.x + k * 0.055, c.low, z, k * 0.14, col)
        continue
      }
      let y = c.low
      for (let j = 0, n = 1 + floor(r() * 4); j < n; j++) {
        const h = between(r, 0.035, 0.08)
        folded(c, s.x + (r() - 0.5) * 0.05, y, z + (r() - 0.5) * 0.03, w * between(r, 0.75, 1), h, d * between(r, 0.7, 0.9),
          pick(r, dull), { turn: (r() - 0.5) * 0.45 })
        y += h
      }
      if (r() < 0.3) over(c, s.x + 0.04, 0.16, pick(r, dull), { drop: between(r, 0.12, 0.34), y: c.low })
      if (v === 1 && r() < 0.25) hat(c, s.x, y - 0.01, z, pick(r, hatKinds), pick(r, felts))
    }
    if (v === 1) {
      lath(c, t)
      for (const s of bays(c, 0.6, 0.7)) {
        const y = t.top - 0.06
        hook(c, s.x, y, t)
        if (s.i % 2) doublet(c, s.x, y, t.z, old(), min(1, (t.drop - 0.08) / 0.43))
        else hose(c, s.x, y, t.z, old(), min(t.drop - 0.12, 0.7))
      }
    }
  }
  if (c.shelf && v === 1)
    for (const s of bays(c, 0.4, 0.55)) {
      if (r() < 0.5 && shelfRoom(c) > 0.18) hat(c, s.x, onShelf(c), -0.23, pick(r, hatKinds), pick(r, felts))
      else folded(c, s.x, onShelf(c), -0.24, min(0.3, s.w - 0.05), min(0.09, shelfRoom(c)), 0.24, pick(r, dull))
    }
  note(c, (c.l + c.h) / 2, c.low + 0.3, -0.1, 0.5, wares.cloth)
}

// Flat cut pieces, a little thick so their edges show.
function cut(c, x, y, z, turn, shape, color) {
  const { b } = c
  b.local(x, y, z, turn, () => {
    const n = shape.length
    grid(b, n, 3, (u, v) => {
      const [px, pz] = shape[round(u * n) % n].map((q) => q * 1.3), j = round(v * 3)
      const k = j < 2 ? 1 : j === 2 ? 0.94 : 0
      return [px * k, [0.001, 0.009, 0.011, 0.011][j], pz * k]
    }, color, 'cloth', { size: [0.8, 0.1], shade: (u, v) => (v < 0.2 ? 0.55 : v < 0.5 ? 0.8 : 1.05) })
  })
}
const forepart = [[-0.11, -0.14], [-0.03, -0.165], [0.01, -0.12], [0.09, -0.11], [0.1, -0.03], [0.075, 0.05], [0.095, 0.15], [-0.015, 0.17], [-0.1, 0.13], [-0.085, 0.01]]
const sleeve = [[-0.04, -0.17], [0.05, -0.15], [0.085, -0.05], [0.04, 0.04], [0.025, 0.16], [-0.02, 0.165], [-0.045, 0.05], [-0.07, -0.08]]
function scrap(c, x, y, z, color) {
  const { b, r } = c
  const a = r() * TAU, long = between(r, 0.05, 0.14)
  tube(b, path(5, (t) => [x + (t - 0.5) * long * cos(a), y + 0.006 + 0.006 * sin(t * 5), z + (t - 0.5) * long * sin(a) + 0.014 * sin(t * 6)]),
    (t) => 0.006 * (0.4 + sin(PI * t)), color, 'cloth', 4)
}
function spool(c, x, y, z, color, s = 1) {
  const { b } = c
  for (const k of [0.004, 0.066]) b.cyl(x, y + k * s, z, 0.028 * s, 0.028 * s, 0.008 * s, ash, 8, null, 'wood')
  revolve(b, x, y, z, [[0.008 * s, 0.016 * s], [0.02 * s, 0.026 * s, 1.1], [0.05 * s, 0.026 * s], [0.062 * s, 0.016 * s]], color, 'cloth', 8)
}

function tailor(c, v) {
  const { b, r, poor } = c
  const t = hanging(c)
  const own = Array.from({ length: 3 }, () => pick(r, poor ? coarse : rich))
  const dye = () => pick(r, own)
  const bench = (s, w) => {
    const z = deep(c, 0.72, min(0.36, c.lip - c.back - 0.1))
    const turn = (r() < 0.5 ? PI / 2 : 0) + (r() - 0.5) * 0.3
    const narrow = c.lip - c.back < 0.62 ? PI / 2 : turn
    const col = dye()
    cut(c, s.x, c.low, z, narrow, r() < 0.5 ? forepart : sleeve, col)
    shears(c, s.x + 0.03, c.low + 0.012, z + 0.02, between(r, -1, 1))
    b.box(s.x - 0.08, c.low + 0.018, z + 0.04, 0.04, 0.012, 0.035, 0xe6e0d0, [0, r() * 3, 0])
    tube(b, path(6, (q) => [s.x - 0.05 + q * 0.09, c.low + 0.012, z - 0.04 + 0.018 * sin(q * 4)]), 0.0016, 0xe6e0d0, 'base', 3)
    for (let k = 0, n = 2 + floor(r() * 5); k < n; k++)
      scrap(c, s.x + (r() - 0.5) * min(w, 0.4), c.low, deep(c, between(r, 0.7, 1), 0.14), r() < 0.7 ? col : dye())
  }
  const slots = bays(c, 0.46, max(0.6, c.full))
  if (v === 0 || (v === 1 && t.drop > 0.5)) {
    lath(c, t)
    const at = v === 0 ? bays(c, 0.55, c.full * 0.8) : bays(c, 0.7, 0.6)
    for (const s of at) {
      const y = t.top - 0.07, size = min(1.05, (t.drop - 0.09) / 0.43)
      hook(c, s.x, y, t)
      if (v === 1 && r() < 0.5) hose(c, s.x, y, t.z, dye(), min(t.drop - 0.14, 0.72))
      else doublet(c, s.x, y, t.z, dye(), size)
    }
  }
  slots.forEach((s, i) => {
    const w = min(0.44, s.w - 0.02)
    const job = v === 2 ? (i % 2 ? floor(r() * 3) : 0) : i === 0 ? 0 : 1 + floor(r() * 3)
    if (job === 0) bench(s, w)
    else if (job === 1) {
      const d = min(0.28, c.lip - c.back - 0.1)
      let y = c.low
      for (let k = 0, n = 1 + floor(r() * 3); k < n; k++) {
        folded(c, s.x, y, deep(c, 0.6, d), min(w, 0.32), 0.045, d, dye(), { turn: (r() - 0.5) * 0.2 })
        y += 0.045
      }
    } else if (job === 2) {
      // Thread, and a sleeve half made up.
      const z = deep(c, 0.82, 0.14), col = dye()
      tube(b, [[s.x - 0.15, c.low + 0.04, z - 0.03], [s.x - 0.04, c.low + 0.042, z + 0.01], [s.x + 0.07, c.low + 0.03, z + 0.01], [s.x + 0.17, c.low + 0.025, z - 0.02]],
        (q) => 0.044 - 0.022 * q, col, 'cloth', 9)
      ring(b, s.x + 0.17, c.low + 0.025, z - 0.02, 0.02, 0.006, linen, 'cloth', 8)
      for (let k = 0; k < 3; k++) spool(c, s.x - 0.07 + k * 0.07, c.low, deep(c, 0.25, 0.08), k ? dye() : linen)
    } else {
      // A pressing cushion and a pincushion.
      soft(b, s.x - 0.06, c.low + 0.035, deep(c, 0.6, 0.16), 0.2, 0.075, 0.13, pick(r, coarse), 'cloth', { e1: 0.8, e2: 0.7, lump: 0.05 })
      soft(b, s.x + 0.11, c.low + 0.03, deep(c, 0.8, 0.09), 0.085, 0.06, 0.085, crimson, 'cloth', { e1: 0.9, e2: 1 })
      for (let k = 0; k < 7; k++) {
        const x = s.x + 0.11 + 0.028 * sin(k * 2.4), z = deep(c, 0.8, 0.09) + 0.024 * cos(k * 2.4)
        b.rod([x, c.low + 0.05, z], [x + 0.006 * sin(k), c.low + 0.082, z], 0.0016, 0xd0ccc0, 3)
      }
    }
  })
  if (r() < 0.5) over(c, pick(r, slots).x, 0.2, dye(), { drop: between(r, 0.14, 0.38), from: 0.16 })
  if (c.shelf)
    for (const s of bays(c, 0.4, c.full * 0.6)) {
      if (r() < 0.6) folded(c, s.x, onShelf(c), -0.24, min(0.3, s.w - 0.04), min(0.11, shelfRoom(c)), 0.25, dye(), { layers: 3 })
      else for (let k = 0; k < 4; k++) spool(c, s.x + (k - 1.5) * 0.065, onShelf(c), -0.22 - (k % 2) * 0.07, k % 2 ? linen : dye())
    }
  note(c, (c.l + c.h) / 2, c.low + 0.05, c.lip - 0.15, 0.4, wares.cloth)
}

// A skein of yarn twisted on itself, hung or laid down.
function skein(c, x, y, z, long, color, thick = 0.028) {
  const { b, r } = c
  const phase = r() * 6
  for (const k of [0, PI]) {
    tube(b, path(9, (t) => {
      const wide = thick * 1.05 * sin(PI * min(0.93, max(0.07, t)))
      return [x + wide * cos(t * 7 + k + phase), y - t * long, z + wide * sin(t * 7 + k + phase)]
    }), (t) => thick * (0.45 + 0.55 * sin(PI * t) ** 0.5), color, 'cloth', 4, (u, v) => 0.86 + 0.24 * sin(v * 22 + k))
  }
  ring(b, x, y + 0.012, z, 0.016, 0.006, color, 'cloth', 6)
}
const yarns = [0xd6c9a6, 0x9b8a6a, madder, woad, weld, green, russet, grey, tawny]
// A table loom for tape and narrow cloth.
function loom(c, x, w, z, d, color) {
  const { b, r } = c, y = c.low
  const h = min(0.34, clear(c, z - d / 2) - 0.04)
  for (const k of [-1, 1]) {
    const X = x + k * w / 2
    b.box(X, y + 0.02, z, 0.032, 0.04, d, oak, null, 'wood')
    b.box(X, y + h / 2, z - d * 0.1, 0.032, h, 0.032, oak, null, 'wood')
    b.box(X, y + 0.065, z + d / 2 - 0.03, 0.03, 0.09, 0.03, oak, null, 'wood')
    b.box(X, y + 0.065, z - d / 2 + 0.03, 0.03, 0.09, 0.03, oak, null, 'wood')
  }
  b.box(x, y + h - 0.02, z - d * 0.1, w, 0.032, 0.026, oak, null, 'wood')
  b.box(x, y + h * 0.56, z - d * 0.1, w - 0.04, 0.018, 0.016, ash, null, 'wood')
  b.box(x, y + 0.08, z - d * 0.1, w - 0.04, 0.02, 0.02, ash, null, 'wood')
  for (const [k, col] of [[-1, 0xd6c9a6], [1, color]])
    b.cyl(x, y + 0.11, z + k * (d / 2 - 0.03), 0.034, 0.034, w - 0.06, col, 10, [0, 0, PI / 2], 'cloth')
  const n = floor((w - 0.1) / 0.018)
  for (let i = 0; i < n; i++) {
    const X = x - (w - 0.1) / 2 + (i + 0.5) * (w - 0.1) / n
    b.rod([X, y + 0.143, z - d / 2 + 0.03], [X, y + (i % 2 ? 0.2 : 0.14), z - d * 0.1], 0.0022, 0xd6c9a6, 3)
    b.rod([X, y + (i % 2 ? 0.2 : 0.14), z - d * 0.1], [X, y + 0.145, z + 0.02], 0.0022, 0xd6c9a6, 3)
  }
  const second = pick(r, yarns)
  grid(b, 8, 10, (u, v) => [x + (u - 0.5) * (w - 0.1), y + 0.145 + 0.004 * sin(u * 9), z + 0.02 + v * (d / 2 - 0.05)], color, 'cloth', {
    size: [w, d / 2], shade: (u, v) => (floor(v * 9.9) % 3 === 0 ? 0.66 : 1) * (u < 0.1 || u > 0.9 ? 0.6 : 1),
  })
  b.box(x + w * 0.18, y + 0.158, z + 0.045, 0.13, 0.016, 0.028, ash, [0, 0.2, 0], 'wood')
  b.box(x + w * 0.18, y + 0.168, z + 0.045, 0.06, 0.008, 0.02, second, [0, 0.2, 0])
}
// A shallow basket. The weave is in the shading of its own rings.
function basket(c, x, y, z, rx, rz, h, color = 0xab7e42) {
  const { b } = c
  grid(b, 20, 4, (u, v) => {
    const j = round(v * 4), a = u * TAU
    const k = 0.78 + 0.22 * sqrt(v) + ((round(u * 20) + j) % 2 ? 0.03 : -0.015)
    return [x + sin(a) * rx * k, y + v * h, z + cos(a) * rz * k]
  }, color, 'base', { round: true, shade: (u, v) => ((round(u * 20) + round(v * 4)) % 2 ? 1.12 : 0.74) })
  tube(b, path(14, (t) => [x + sin(t * TAU) * rx, y + h, z + cos(t * TAU) * rz]), 0.012, color, 'base', 4,
    (u, v) => (round(v * 14) % 2 ? 1.2 : 0.85))
}

function weaver(c, v) {
  const { b, r, poor } = c
  const t = hanging(c)
  const own = Array.from({ length: 4 }, () => pick(r, poor ? [0xd6c9a6, 0x9b8a6a, russet, grey] : yarns))
  const dye = () => pick(r, own)
  const slots = bays(c, 0.34)
  const at = floor(r() * slots.length)
  const d = min(0.52, c.lip - c.back - 0.06)
  const lw = min(0.5, c.h - c.l - 0.2)
  const loomX = v === 0 ? max(c.l + lw / 2 + 0.05, min(c.h - lw / 2 - 0.05, slots[at].x)) : null
  if (v === 0) loom(c, loomX, lw, deep(c, 0.6, d), d, dye())
  slots.forEach((s) => {
    if (loomX !== null && abs(s.x - loomX) < (lw + min(0.3, s.w)) / 2) return
    const k = v === 2 ? (r() < 0.6 ? 2 : 0) : r() < 0.5 ? 0 : 1
    if (k === 0) {
      // Skeins laid along the board, one resting on two.
      const long = min(0.28, s.w - 0.02), z = deep(c, 0.75, 0.16)
      for (let j = 0; j < 3; j++) {
        if (j === 2 && r() < 0.4) continue
        tipped(b, s.x, c.low + (j === 2 ? 0.08 : 0.032), z + [-0.033, 0.033, 0][j], 0, 0, PI / 2, () =>
          skein(c, 0, long / 2, 0, long, dye(), 0.024))
      }
    } else if (k === 1) {
      const z = deep(c, 0.7, 0.24)
      basket(c, s.x, c.low, z, min(0.14, s.w / 2 - 0.01), 0.11, 0.085)
      for (let j = 0; j < 5; j++) {
        const x = s.x + 0.07 * sin(j * 2.4), u = z + 0.055 * cos(j * 2.4)
        tipped(b, x, c.low + 0.07 + (j % 3) * 0.02, u, 0.9 + r(), r() * 3, 0.6, () => spool(c, 0, -0.035, 0, dye()))
      }
    } else {
      const dd = min(0.3, c.lip - c.back - 0.1), rad = between(r, 0.05, 0.07)
      lying(c, s.x - rad, c.low, deep(c, 0.7, dd), rad, dd, dye())
      if (s.w > 0.28) lying(c, s.x + rad, c.low, deep(c, 0.7, dd), rad, dd, dye())
      if (s.w > 0.28 && r() < 0.6) lying(c, s.x, c.low + rad * 1.65, deep(c, 0.7, dd), rad, dd, dye())
    }
  })
  lath(c, t)
  for (const s of bays(c, 0.15, v === 2 ? c.full * 0.4 : c.full * 0.8)) {
    if (loomX !== null && abs(s.x - loomX) < lw / 2 && t.floorY < c.low + 0.4) continue
    skein(c, s.x, t.top - 0.016, t.z, min(t.drop - 0.05, between(r, 0.26, 0.42)), dye())
  }
  if (c.shelf)
    for (const s of bays(c, 0.32, c.full * 0.65)) {
      if (r() < 0.5) for (let k = 0; k < 4; k++) spool(c, s.x + (k - 1.5) * 0.065, onShelf(c), -0.22 - (k % 2) * 0.07, dye(), 1.2)
      else folded(c, s.x, onShelf(c), -0.24, min(0.28, s.w - 0.04), min(0.11, shelfRoom(c)), 0.25, dye(), { layers: 3 })
    }
  note(c, loomX ?? (c.l + c.h) / 2, c.low + 0.2, 0, 0.4, wares.loom)
}

// ---- grocer, chandler, baker, fruiterer

// Sugar came in hard cones, wrapped in blue paper to show how white it was.
function sugar(c, x, y, z, s, bare) {
  const { b, r } = c
  const blue = pick(r, [0x566173, 0x4d5a70, 0x66707c])
  const white = 0xe9e3d3
  revolve(b, x, y, z, [[0, 0.02], [0, 0.074 * s, 0.7], [0.012, 0.078 * s], [0.11 * s, 0.064 * s], [0.21 * s, 0.043 * s], [0.212 * s, 0.038 * s, 0.9]], blue, 'base', 14)
  const top = bare ? white : blue
  revolve(b, x, y, z, [[0.2 * s, 0.04 * s], [0.26 * s, 0.03 * s, 1.05], [0.3 * s, 0.019 * s, 1.08], [0.318 * s, 0.009 * s], [0.323 * s, 0]], top, 'base', 14)
  if (bare) ring(b, x, y + 0.212 * s, z, 0.043 * s, 0.005, blue, 'base', 14, true)
  else ring(b, x, y + 0.2 * s, z, 0.047 * s, 0.0032, hemp, 'base', 14, true)
}
// An open sack, its mouth rolled down, heaped with what it holds.
function openSack(c, x, y, z, rad, h, what) {
  const { b, r } = c
  const cloth = pick(r, [0xb2946a, 0xc6ac7d, 0x9c805a])
  const phase = r() * 6
  revolve(b, x, y, z, [[0, rad * 0.55, 0.45], [0.01, rad * 0.92, 0.7], [h * 0.3, rad * 1.1], [h * 0.68, rad], [h * 0.92, rad * 0.9]], cloth, 'cloth', 12, { fold: 0.04, phase })
  tube(b, path(12, (t) => [x + sin(t * TAU) * rad * 0.93, y + h * 0.93 + 0.008 * sin(t * TAU * 3 + phase), z + cos(t * TAU) * rad * 0.93]),
    0.022, cloth, 'cloth', 4, (u) => 0.85 + 0.3 * sin(u * TAU))
  const [color, grain] = what
  revolve(b, x, y + h * 0.86, z, [[0, rad * 0.93, 0.7], [0.028, rad * 0.62], [0.05, rad * 0.3, 1.1], [0.058, 0]], color, 'base', 12, { fold: 0.04, phase })
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4, d = sqrt((i + 0.5) / 11) * rad * 0.82
    b.oval(x + sin(a) * d, y + h * 0.86 + 0.058 * (1 - d / rad) + 0.004, z + cos(a) * d, grain, grain * 0.75, grain, i % 3 ? color : tone(color, 1.3), [a, a * 2, 0])
  }
}
// Pepper, currants, rice, ginger.
const stuffs = [[0x3a2c24, 0.014], [0x4a1f2b, 0.022], [0xd8ccaa, 0.012], [0xb5884a, 0.032], [0x8a3f22, 0.018]]
function spicebox(c, x, y, z, s) {
  const { b, r } = c
  const color = pick(r, [0xa9743f, 0x8a5730, 0xbd9058, 0x7c4a35])
  if (r() < 0.55) {
    revolve(b, x, y, z, [[0, 0.01], [0, 0.066 * s, 0.6], [0.012, 0.072 * s], [0.085 * s, 0.072 * s], [0.088 * s, 0.078 * s, 0.7], [0.108 * s, 0.078 * s, 1.1], [0.116 * s, 0.062 * s], [0.118 * s, 0]], color, 'wood', 12)
    for (const k of [0.022, 0.066]) ring(b, x, y + k * s, z, 0.0725 * s, 0.003, 0x4d3626, 'base', 12, true)
  } else {
    soft(b, x, y + 0.042 * s, z, 0.15 * s, 0.084 * s, 0.13 * s, color, 'wood', { e1: 0.15, e2: 0.15, n: 8, m: 4 })
    soft(b, x, y + 0.096 * s, z, 0.158 * s, 0.026 * s, 0.138 * s, tone(color, 0.82), 'wood', { e1: 0.2, e2: 0.15, n: 8, m: 4 })
    b.ball(x, y + 0.114 * s, z, 0.022, 0.018, 0.022, brass, null, 6)
  }
}

function grocer(c, v) {
  const { b, r, poor } = c
  const full = c.full
  const sack = (s) => {
    const rad = min(between(r, 0.092, 0.128), (s.w - 0.02) / 2.3, (c.lip - c.back - 0.08) / 2.4)
    openSack(c, s.x, c.low, deep(c, between(r, 0.65, 0.95), rad * 2.3), rad, between(r, 0.13, 0.24), pick(r, stuffs))
  }
  const loaves = (s, y, z, limit) => {
    const n = max(1, min(limit, floor(s.w / 0.16)))
    for (let k = 0; k < n; k++) {
      if (r() > full + 0.1) continue
      sugar(c, s.x + (k - (n - 1) / 2) * 0.165, y, z + (r() - 0.5) * 0.03, between(r, 0.78, 1.15), r() < 0.25)
    }
  }
  const balanceAt = v === 2 || (v === 1 && r() < 0.6)
  let bx = null
  if (balanceAt) {
    const top = c.rail ?? c.high - 0.06, z = c.rail ? -0.18 : -0.05
    // It hangs clear of whatever stands below.
    if (top - 0.63 > (c.shelf ? c.shelf + 0.02 : c.low + 0.2)) {
      bx = span(c.l + 0.34, c.h - 0.34, r())
      if (!c.rail) b.rod([bx, c.high - 0.005, z], [bx, top, z], 0.005, iron, 4)
      balance(b, bx, top, z)
    }
  }
  const slots = bays(c, v === 0 ? 0.36 : 0.28, poor ? full : max(0.6, full))
  slots.forEach((s, i) => {
    if (v === 0) {
      if (i % 2 === 0 || r() < 0.3) {
        if (r() < 0.75 && !poor) {
          loaves(s, c.low, max(-0.01, c.back + 0.1), 3)
          if (c.lip > 0.34) openSack(c, s.x, c.low, deep(c, 1, 0.2), min(0.082, s.w / 2.5), 0.09, pick(r, stuffs))
        } else sack(s)
      } else sack(s)
    } else if (v === 1) {
      sack(s)
      if (c.lip - c.back > 0.7 && r() < 0.5) spicebox(c, s.x, c.low, deep(c, 0.08, 0.16), 1)
    } else {
      const k = r()
      if (k < 0.45) {
        const z = deep(c, 0.7, 0.16)
        spicebox(c, s.x - 0.07, c.low, z, between(r, 0.85, 1.15))
        if (s.w > 0.26) spicebox(c, s.x + 0.085, c.low, z + (r() - 0.5) * 0.08, between(r, 0.7, 1))
      } else if (k < 0.62 && !poor) sugar(c, s.x, c.low, deep(c, 0.6, 0.18), 1.1, r() < 0.5)
      else if (k < 0.85) sack(s)
      else {
        // Paper cones of spice twisted shut.
        for (let j = 0; j < 4; j++) {
          const x = s.x + (j % 2 - 0.5) * 0.09, z = deep(c, 0.8, 0.2) + floor(j / 2) * 0.07 - 0.04
          tipped(b, x, c.low + 0.028, z, PI / 2, (r() - 0.5) * 1.2, 0, () =>
            revolve(b, 0, -0.06, 0, [[0, 0.004], [0.04, 0.02], [0.095, 0.032], [0.1, 0.02, 0.7], [0.12, 0.008, 1.2]], paper, 'base', 8))
        }
      }
    }
  })
  if (c.shelf)
    for (const s of bays(c, v === 0 ? 0.3 : 0.2, full * 0.85)) {
      if (v === 1 || r() < 0.5) spicebox(c, s.x, onShelf(c), -0.23, min(1.15, shelfRoom(c) / 0.13))
      else if (!poor && shelfRoom(c) > 0.33) loaves(s, onShelf(c), -0.23, 2)
      else spicebox(c, s.x, onShelf(c), -0.23, 0.9)
    }
  note(c, (c.l + c.h) / 2, c.low + 0.1, c.lip - 0.15, 0.45, foods.sack)
}

const tallow = [0xe6d7a8, 0xdfcb94, 0xece0b8]
// A rod of candles hung by their wicks, dipped together.
function dips(c, x0, x1, y, z, long) {
  const { b, r } = c
  b.cyl((x0 + x1) / 2, y, z, 0.008, 0.008, x1 - x0 + 0.04, ash, 5, [0, 0, PI / 2], 'wood')
  const color = pick(r, tallow)
  for (let x = x0, i = 0; x <= x1; x += 0.034, i++) {
    if (r() < 0.04) continue
    const l = long * between(r, 0.94, 1.02), Z = z + (i % 2 ? 0.014 : -0.014), rad = 0.011
    b.rod([x, y, z], [x, y - 0.04, Z], 0.0016, 0x8a7a5c, 3)
    b.cyl(x, y - 0.04 - l / 2, Z, rad * 0.7, rad * 1.12, l, color, 6)
  }
}
function soap(c, x, y, z, rows) {
  const { b, r } = c
  const color = pick(r, [0xb6a06a, 0x8d8a5e, 0xc7b589, 0x6e6550])
  for (let j = 0; j < rows; j++)
    for (let k = 0; k < 3 - (j % 3); k++)
      soft(b, x + (k - (2 - (j % 3)) / 2) * 0.078 + (r() - 0.5) * 0.008, y + 0.024 + j * 0.047, z + (r() - 0.5) * 0.01,
        0.072, 0.047, 0.11, color, 'base', { e1: 0.3, e2: 0.25, n: 8, m: 4, turn: (r() - 0.5) * 0.1 })
}
function barrel(c, x, y, z, rad, h) {
  const { b } = c
  revolve(b, x, y, z, [[0, 0.01], [0, rad * 0.82, 0.6], [0.02, rad * 0.86], [h * 0.5, rad], [h - 0.02, rad * 0.86], [h, rad * 0.82, 0.8], [h - 0.014, rad * 0.74, 0.7], [h - 0.012, 0, 0.9]], 0xa67a4c, 'wood', 14)
  for (const t of [0.1, 0.27, 0.73, 0.9])
    ring(b, x, y + h * t, z, rad * (t < 0.2 || t > 0.8 ? 0.9 : 0.956), 0.008, 0x58422c, 'base', 14, true)
  b.rod([x, y + h * 0.2, z + rad * 0.9], [x, y + h * 0.2, z + rad + 0.04], 0.012, oak, 6)
  b.box(x, y + h * 0.2 + 0.016, z + rad + 0.03, 0.04, 0.012, 0.012, oak, null, 'wood')
}

function chandler(c, v) {
  const { b, r, poor } = c
  const t = hanging(c)
  const rows = v === 0 ? (t.drop > 0.62 ? 2 : 1) : 1
  const long = min(0.3, t.drop / rows - 0.09)
  lath(c, t)
  for (const s of bays(c, v === 2 ? 0.55 : 0.4, v === 0 ? c.full : c.full * 0.55)) {
    const w = min(0.4, s.w - 0.07)
    for (let j = 0; j < rows; j++) {
      if (j && r() < 0.3) continue
      dips(c, s.x - w / 2, s.x + w / 2, t.top - 0.012 - j * (long + 0.09), t.z + (c.rail ? 0 : 0.02), long * between(r, 0.7, 1))
      // Cords down to a lower rod.
      if (j) for (const k of [-1, 1]) b.rod([s.x + k * (w / 2 + 0.015), t.top, t.z], [s.x + k * (w / 2 + 0.015), t.top - 0.012 - j * (long + 0.09), t.z], 0.003, hemp, 3)
    }
  }
  const slots = bays(c, 0.34)
  const cask = floor(r() * slots.length)
  slots.forEach((s, i) => {
    const d = c.lip - c.back
    const rad = min(0.14, s.w / 2 - 0.02, d / 2 - 0.08)
    if (i === cask && v !== 0 && rad > 0.08) {
      const z = max(c.back + rad + 0.03, -0.06)
      barrel(c, s.x, c.low, z, rad, min(0.34, clear(c, z - rad) - 0.03))
      return
    }
    const k = v === 2 ? floor(r() * 3) : v === 1 ? (r() < 0.7 ? 0 : 1) : r() < 0.5 ? 0 : 1
    const z = deep(c, 0.75, 0.16)
    if (k === 0) soap(c, s.x, c.low, z, 1 + floor(r() * (poor ? 2 : 3.4)))
    else if (k === 1) {
      // Candles tied in pounds.
      const color = pick(r, tallow), l = min(0.24, c.lip - c.back - 0.1), Z = deep(c, 0.8, l)
      for (let j = 0; j < 9; j++) {
        const row = j < 4 ? 0 : j < 7 ? 1 : 2, n = 4 - row, q = j - [0, 4, 7][row]
        b.cyl(s.x + (q - (n - 1) / 2) * 0.025, c.low + 0.013 + row * 0.022, Z, 0.012, 0.012, l, color, 6, [PI / 2, 0, 0])
      }
      for (const e of [-0.3, 0.3]) ring(b, s.x, c.low + 0.028, Z + e * l, 0.05, 0.003, hemp, 'base', 10)
    } else {
      // Rushlights and a bundle of wicks.
      for (let j = 0; j < 12; j++) b.rod([s.x - 0.1 + r() * 0.02, c.low + 0.008 + (j % 3) * 0.008, z - 0.04 + (j % 5) * 0.012],
        [s.x + 0.11, c.low + 0.008 + (j % 4) * 0.007, z - 0.03 + (j % 6) * 0.011], 0.004, j % 2 ? 0xc9b47a : 0xa89058, 3)
      ring(b, s.x, c.low + 0.02, z, 0.03, 0.004, hemp, 'base', 8)
    }
  })
  if (c.shelf)
    for (const s of bays(c, 0.34, c.full * 0.65)) {
      if (r() < 0.5) soap(c, s.x, onShelf(c), -0.24, min(2, 1 + floor(r() * 2)))
      else turned(b, s.x, onShelf(c), -0.24, crock, pick(r, [0x8c4c2e, 0x6b4a32, 0x70683c]), 'glaze', 10, min(0.11, shelfRoom(c) * 0.6))
    }
  note(c, slots[0].x, t.top - 0.2, t.z, 0.3, wares.candle)
}
const crock = [[0, 0.62, 0.5], [0.05, 0.72], [0.5, 0.9], [1.0, 0.72], [1.15, 0.5, 0.7], [1.25, 0.62, 1.2], [1.27, 0.5], [1.2, 0, 0.3]]

// A penny loaf of wheat.
function penny(c, x, y, z, s) {
  splitLoaf(c.b, x, y, z, 0.078 * s, true)
}
// A great brown household loaf, floured, slashed across.
function brown(c, x, y, z, rad) {
  const { b, r } = c
  const color = pick(r, [0x8a5229, 0x9a6232, 0x7b4a2a, 0x955628])
  soft(b, x, y + rad * 0.39, z, rad * 2, rad * 1.08, rad * 1.94, color, 'base', {
    e1: 0.82, e2: 1, n: 16, m: 8, floorAt: -0.72, lump: 0.028, phase: r() * 6,
    shade: (u, v) => 0.62 + 0.56 * v + 0.06 * sin(u * 50) * sin(v * 23),
  })
  const a = r() * PI
  for (const off of [-0.34, 0.34]) {
    tube(b, path(6, (t) => {
      const s = (t - 0.5) * 1.3, X = cos(a) * s - sin(a) * off, Z = sin(a) * s + cos(a) * off
      const q = max(0, 1 - X * X - Z * Z)
      return [x + X * rad, y + rad * (0.392 + 0.54 * q ** 0.41), z + Z * rad * 0.97]
    }), (t) => rad * 0.06 * sin(PI * t) + 0.001, 0xd2a46a, 'base', 4)
  }
}
// The fine white manchet, small, with a nipped crown.
function manchet(c, x, y, z, s) {
  const { b, r } = c
  const color = pick(r, [0xd39a55, 0xc98a45, 0xdcab68])
  revolve(b, x, y, z, [[0, 0.02 * s, 0.5], [0.004, 0.04 * s, 0.7], [0.022 * s, 0.052 * s], [0.038 * s, 0.043 * s, 1.1], [0.044 * s, 0.03 * s, 0.75], [0.058 * s, 0.022 * s, 1.15], [0.064 * s, 0, 1.2]], color, 'base', 9)
}
function crumbs(c, x, z, wide) {
  const { b, r } = c
  for (let i = 0; i < 14; i++) {
    const s = between(r, 0.005, 0.014)
    b.oval(x + (r() - 0.5) * wide, c.low + s * 0.3, deep(c, between(r, 0.4, 0.98), 0.05), s, s * 0.6, s, i % 2 ? 0xd6a864 : 0xb27a3c, [r() * 3, r() * 3, 0])
  }
}

function baker(c, v) {
  const { b, r, poor } = c
  const full = v === 2 ? c.full * 0.45 : c.full
  const depth = c.lip - c.back
  if (v === 2) crumbs(c, (c.l + c.h) / 2, 0, c.h - c.l - 0.2)
  const slots = bays(c, v === 1 ? 0.42 : 0.34, v === 2 ? max(0.4, full) : max(0.65, full))
  slots.forEach((s) => {
    const w = min(0.44, s.w - 0.015)
    const k = v === 1 ? (r() < 0.6 ? 1 : 2) : v === 2 ? floor(r() * 3) : r() < 0.65 || poor ? 0 : 2
    if (k === 0) {
      // Penny loaves in ranks.
      const nx = max(1, floor(w / 0.165)), nz = max(1, floor((depth - 0.08) / 0.17))
      const rows = v === 2 ? 1 : 1 + floor(r() * nz)
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < nx; i++) {
          if (r() > full + (v === 2 ? 0.1 : 0.15)) continue
          penny(c, s.x + (i - (nx - 1) / 2) * 0.165 + (r() - 0.5) * 0.012, c.low,
            c.lip - 0.09 - j * 0.165 - r() * 0.012, between(r, 0.92, 1.05))
        }
    } else if (k === 1) {
      const rx = min(0.2, w / 2), rz = min(0.17, depth / 2 - 0.05), z = deep(c, 0.7, rz * 2)
      basket(c, s.x, c.low, z, rx, rz, 0.085)
      const n = v === 2 ? floor(r() * 3) : 7 + floor(r() * 7)
      for (let i = 0; i < n; i++) {
        const row = i < 8 ? 0 : 1, a = i * 2.4
        const q = row ? 0.34 : sqrt((i + 0.4) / 8)
        manchet(c, s.x + sin(a) * q * (rx - 0.05), c.low + 0.05 + row * 0.048, z + cos(a) * q * (rz - 0.05), between(r, 0.94, 1.08))
      }
    } else {
      const rad = min(between(r, 0.105, 0.14), w / 2, depth / 2 - 0.05)
      const z = deep(c, 0.75, rad * 2)
      brown(c, s.x, c.low, z, rad)
      if (r() < 0.45 && v !== 2) brown(c, s.x + (r() - 0.5) * 0.04, c.low + rad * 0.84, z, rad * 0.86)
    }
  })
  if (c.shelf) {
    const room = shelfRoom(c)
    let x = c.l + 0.05
    while (x < c.h - 0.2) {
      const rad = min(between(r, 0.1, 0.13), room / 2)
      if (r() < (v === 2 ? 0.25 : c.full * min(1, 2 / (c.h - c.l))) * c.thin) {
        if (v !== 1 && rad > 0.075) {
          // Stood on edge, leaning on the back.
          tipped(b, x + rad, onShelf(c) + rad, -0.25, PI / 2 - 0.16, (r() - 0.5) * 0.4, 0, () => brown(c, 0, -rad * 0.45, 0, rad * 0.98))
          x += rad * 2 + 0.012
        } else {
          brown(c, x + rad, onShelf(c), -0.24, min(rad, room))
          x += rad * 2 + 0.02
        }
      } else x += between(r, 0.1, 0.25)
    }
  }
  note(c, slots[0].x, c.low + 0.06, c.lip - 0.15, 0.35, foods.bread)
}

const skins = [[0xb0a23c, 0xbd8a2e], [0xc4a23a, 0xb35f2c], [0xa2382a, 0xb4632f], [0x96713a, 0x86702f]]
const pears = [0xa59a3a, 0x9b7a30, 0x8f8b3c]
// Fruit heaped to a low crown within an ellipse, the middle ones highest.
function heapOf(c, x, y, z, rx, rz, kind, most) {
  const { b, r } = c
  const size = kind === 'walnut' ? 0.05 : kind === 'medlar' ? 0.054 : between(r, 0.076, 0.086)
  const skin = kind === 'apple' ? pick(r, skins) : kind === 'pear' ? [pick(r, pears), pick(r, pears)] : null
  const body = skin ? skin[0] : kind === 'walnut' ? 0x8c6a3e : 0x7a5232
  const room = max(1, round((2.6 * rx * rz) / (size * size * 0.8)))
  const n = min(most, room)
  if (!n) return
  soft(b, x, y, z, rx * 1.7, size * 0.8, rz * 1.7, tone(body, 0.6), 'base', { e1: 1, e2: 1, n: 10, m: 4, floorAt: -0.1 })
  const turn = r() * TAU
  for (let i = 0; i < n; i++) {
    const a = turn + i * 2.4, d = sqrt((i + 0.35) / max(n, room * 0.6))
    const X = x + sin(a) * d * max(0, rx - size * 0.5) + (r() - 0.5) * 0.01
    const Z = z + cos(a) * d * max(0, rz - size * 0.5) + (r() - 0.5) * 0.01
    const Y = y + size * (0.55 + 0.7 * max(0, 1 - d * d) * min(1, n / 9)) + r() * 0.008
        if (skin) {
          const col = tone(skin[r() < 0.65 ? 0 : 1], between(r, 0.8, 1.12))
          orchard(b, X, Y, Z, size * between(r, 0.93, 1.06), col, kind === 'pear', r() * TAU, r() < 0.12)
        } else if (kind === 'walnut') {
          soft(b, X, Y - 0.008, Z, size, size * 0.9, size * 0.92, tone(0xa17c48, between(r, 0.75, 1.1)), 'base', { e1: 0.9, e2: 1, n: 7, m: 4, lump: 0.08, phase: r() * 6, turn: r() * 3 })
        } else {
          soft(b, X, Y - 0.008, Z, size, size * 0.86, size, tone(0x855a34, between(r, 0.75, 1.15)), 'base', { e1: 0.9, e2: 1, n: 7, m: 3 })
          for (let k = 0; k < 4; k++) {
            const a = k * PI / 2 + r()
            b.rod([X, Y + size * 0.3 - 0.008, Z], [X + 0.012 * sin(a), Y + size * 0.56 - 0.008, Z + 0.012 * cos(a)], 0.0032, 0x49301f, 3, 0.001)
          }
        }
    }
}
function onion(c, x, y, z, s, color) {
  revolve(c.b, x, y, z, [[0, 0.006, 0.6], [0.008 * s, 0.028 * s, 0.85], [0.03 * s, 0.038 * s], [0.052 * s, 0.03 * s, 1.15], [0.066 * s, 0.009 * s, 1.1], [0.09 * s, 0.004, 1.2]], color, 'base', 6)
}
function onionRope(c, x, top, z, n) {
  const { b, r } = c
  const color = pick(r, [0xb1702f, 0xc28b45, 0x8e4a33])
  b.rod([x, top + 0.008, z], [x, top - 0.045 * n - 0.03, z], 0.008, straw, 4)
  for (let i = 0; i < n; i++) {
    const s = i % 2 ? 1 : -1
    onion(c, x + s * 0.027, top - 0.11 - i * 0.042, z + 0.016 * sin(i * 2.1) + 0.006, between(r, 0.85, 1.08), tone(color, between(r, 0.85, 1.15)))
  }
}

function fruiterer(c, v) {
  const { b, r, poor } = c
  const t = hanging(c)
  const slots = bays(c, v === 2 ? 0.3 : 0.4, max(0.55, c.full))
  const depth = c.lip - c.back
  const budget = 40 * c.thin
  const each = max(5, floor(budget / slots.length))
  slots.forEach((s, i) => {
    const kind = v === 2 ? pick(r, ['walnut', 'medlar', 'apple', 'walnut']) : r() < 0.62 ? 'apple' : 'pear'
    const rx = min(v === 2 ? 0.12 : 0.155, s.w / 2 - 0.008)
    const rz = min(v === 2 ? 0.11 : 0.14, depth / 2 - 0.04)
    const z = deep(c, between(r, 0.6, 0.95), rz * 2)
    const few = r() > c.full ? 0.35 : 1
    const n = max(2, floor(min(each, 16) * few))
    if (v === 1 && i % 2) {
      // Loose on the board.
      heapOf(c, s.x, c.low, z, rx, rz * 0.9, kind, n)
    } else {
      const h = v === 2 ? 0.07 : 0.095
      basket(c, s.x, c.low, z, rx, rz, h, pick(r, [0xab7e42, 0x8d6535, 0xbd9355]))
      heapOf(c, s.x, c.low + h - 0.035, z, rx - 0.02, rz - 0.02, kind, n)
    }
    if (i === 0) note(c, s.x, c.low + 0.12, z, 0.22, kind === 'pear' ? foods.pears : kind === 'apple' ? foods.apples : foods.fruit)
  })
  if (v !== 0 || r() < 0.4) {
    lath(c, t)
    for (const s of bays(c, 0.3, c.full * (v === 1 ? 0.75 : 0.35)))
      onionRope(c, s.x, t.top, t.z + (c.rail ? 0 : 0.03), max(3, min(10, floor((t.drop - 0.14) / 0.045), 5 + floor(r() * 5))))
  }
  if (c.shelf && !poor)
    for (const s of bays(c, 0.6, c.full * 0.55)) {
      const rx = min(0.14, s.w / 2 - 0.02)
      basket(c, s.x, onShelf(c), -0.24, rx, 0.11, 0.07)
      if (shelfRoom(c) > 0.13) heapOf(c, s.x, onShelf(c) + 0.042, -0.24, rx - 0.02, 0.09, v === 2 ? 'walnut' : pick(r, ['apple', 'walnut', 'medlar']), 3)
    }
}

// ---- potter, goldsmith

// Heights and radii in metres, for a full-sized pot.
const jug = [[0, 0.01, 0.5], [0, 0.056, 0.45], [0.012, 0.062, 0.7], [0.07, 0.092], [0.13, 0.086], [0.18, 0.052], [0.215, 0.043, 0.8], [0.255, 0.056, 1.3], [0.256, 0.046], [0.23, 0.036, 0.3], [0.19, 0, 0.1]]
const bottle = [[0, 0.01, 0.5], [0, 0.048, 0.5], [0.02, 0.06, 0.8], [0.08, 0.082], [0.15, 0.072], [0.19, 0.03, 0.8], [0.225, 0.019], [0.232, 0.028, 1.3], [0.246, 0.02], [0.24, 0, 0.3]]
const dishShape = [[0, 0.01, 0.5], [0, 0.066, 0.5], [0.006, 0.074, 0.8], [0.024, 0.122], [0.033, 0.132, 1.35], [0.031, 0.116], [0.016, 0.082, 0.75], [0.012, 0, 0.9]]
const porringer = [[0, 0.01, 0.5], [0, 0.038, 0.5], [0.012, 0.055], [0.05, 0.078], [0.062, 0.078, 1.35], [0.056, 0.068, 0.8], [0.022, 0.048, 0.5], [0.018, 0, 0.6]]
const chafer = [[0, 0.01], [0, 0.074, 0.55], [0.012, 0.076], [0.03, 0.04, 0.85], [0.062, 0.034], [0.085, 0.07, 0.8], [0.112, 0.112], [0.132, 0.114, 1.35], [0.126, 0.096, 0.6], [0.098, 0.05, 0.4], [0.094, 0, 0.5]]
const greens = [0x4f6b32, 0x64793a, 0x3f5c38], browns = [0x6e4226, 0x8a5830, 0x5c3a28], reds = [0x9c5535, 0xab6a40]
function handle(c, x, y, z, s, side, color, from = 0.215, to = 0.1) {
  tube(c.b, path(8, (t) => [x + side * s * (0.046 + 0.026 * t + 0.064 * sin(PI * t)), y + s * (from + (to - from) * t + 0.012 * sin(PI * t)), z]),
    0.012 * s, color, 'glaze', 5)
}
function pot(c, x, y, z, s, kind) {
  const { b, r } = c
  const side = r() < 0.5 ? -1 : 1
  if (kind === 'jug') {
    const color = pick(r, r() < 0.62 ? greens : reds)
    turned(b, x, y, z, jug, color, 'glaze', 12, s)
    handle(c, x, y, z, s, side, color)
  } else if (kind === 'bottle') {
    const color = pick(r, [0x8d6b47, 0x7a5a3c, 0x9b8260])
    turned(b, x, y, z, bottle, color, 'glaze', 12, s)
    handle(c, x, y, z, s * 0.85, side, color, 0.25, 0.17)
  } else if (kind === 'chafer') {
    const color = pick(r, [...greens, ...browns])
    turned(b, x, y, z, chafer, color, 'glaze', 12, s)
    for (let i = 0; i < 3; i++) b.ball(x + 0.108 * s * sin(i * TAU / 3 + 0.3), y + 0.142 * s, z + 0.108 * s * cos(i * TAU / 3 + 0.3), 0.03 * s, 0.032 * s, 0.03 * s, color, null, 6)
    for (const k of [-1, 1]) ring(b, x + k * 0.12 * s, y + 0.11 * s, z, 0.027 * s, 0.009 * s, color, 'glaze', 8)
    for (let i = -1; i <= 1; i++) b.oval(x + i * 0.028 * s, y + 0.046 * s, z + 0.037 * s, 0.016 * s, 0.024 * s, 0.006, 0x2a1a10)
  } else {
    // A pipkin on three feet with a hollow handle.
    const color = pick(r, reds)
    turned(b, x, y + 0.028 * s, z, crock, color, 'glaze', 12, 0.072 * s)
    for (let i = 0; i < 3; i++) b.rod([x + 0.035 * s * sin(i * 2.1), y + 0.04 * s, z + 0.035 * s * cos(i * 2.1)], [x + 0.052 * s * sin(i * 2.1), y, z + 0.052 * s * cos(i * 2.1)], 0.011 * s, color, 5, 0.008 * s)
    b.rod([x + side * 0.055 * s, y + 0.09 * s, z], [x + side * 0.13 * s, y + 0.125 * s, z + 0.02], 0.013 * s, color, 6, 0.018 * s)
  }
}
function stack(c, x, y, z, n, s, kind) {
  const { b, r } = c
  const color = pick(r, r() < 0.5 ? browns : reds), green_ = pick(r, greens)
  for (let i = 0; i < n; i++) {
    const rise = kind === porringer ? 0.03 : 0.019
    turned(b, x + (r() - 0.5) * 0.012, y + i * rise * s, z + (r() - 0.5) * 0.012, kind, i % 4 === 1 ? green_ : color, 'glaze', 12, s)
  }
}

function potter(c, v) {
  const { b, r, poor } = c
  const depth = c.lip - c.back
  const slots = bays(c, v === 1 ? 0.3 : 0.25, max(0.5, c.full))
  const big = floor(r() * slots.length)
  slots.forEach((s, i) => {
    const size = between(r, 0.86, 1.15) * (poor ? 0.9 : 1)
    const front = depth > 0.62 && r() < 0.5
    const z = deep(c, front ? 0.28 : between(r, 0.45, 0.85), 0.2)
    const k = r()
    if (v === 0) {
      if (k < 0.72) pot(c, s.x, c.low, z, size * 1.1, k < 0.58 ? 'jug' : 'bottle')
      else stack(c, s.x, c.low, deep(c, 0.7, 0.26), 1 + floor(r() * 4), min(1, s.w / 0.28), dishShape)
    } else if (v === 1) {
      if (k < 0.52) stack(c, s.x, c.low, deep(c, 0.65, 0.27), 3 + floor(r() * (poor ? 2 : 6)), min(1.05, s.w / 0.28), dishShape)
      else if (k < 0.8) {
        pot(c, s.x - 0.055, c.low, z - 0.03, size, 'bottle')
        if (s.w > 0.24) pot(c, s.x + 0.065, c.low, z + 0.04, size * 0.8, 'bottle')
      } else stack(c, s.x, c.low, deep(c, 0.8, 0.18), 2 + floor(r() * 4), 1, porringer)
    } else {
      if (i === big) pot(c, s.x, c.low, deep(c, 0.5, 0.3), min(1.55, s.w / 0.18, clear(c, deep(c, 0.5, 0.3)) / 0.29), 'jug')
      else if (k < 0.4) pot(c, s.x, c.low, deep(c, 0.7, 0.27), min(1.1, s.w / 0.27), 'chafer')
      else if (k < 0.75) pot(c, s.x, c.low, deep(c, 0.7, 0.2), size * 1.15, 'pipkin')
      else stack(c, s.x, c.low, deep(c, 0.85, 0.18), 1 + floor(r() * 3), 1, porringer)
    }
    // A second rank of small things before the tall ones.
    if (front && r() < 0.6) pot(c, s.x + 0.05, c.low, deep(c, 1, 0.14), 0.75, pick(r, ['pipkin', 'pipkin', 'bottle']))
  })
  if (c.shelf) {
    const room = shelfRoom(c)
    for (const s of bays(c, 0.28, c.full * 0.85)) {
      if (r() < 0.28 && room > 0.27) tipped(b, s.x, onShelf(c) + 0.128, -0.33, PI / 2 - 0.2, 0, 0, () => turned(b, 0, 0, 0, dishShape, pick(r, [...greens, ...browns, 0xb9853c]), 'glaze', 14, 0.95))
      else if (r() < 0.6) pot(c, s.x, onShelf(c), -0.23, min(0.9, room / 0.27), pick(r, ['jug', 'bottle']))
      else stack(c, s.x, onShelf(c), -0.23, 1 + floor(r() * 3), min(0.95, s.w / 0.27, room / 0.13), r() < 0.5 ? porringer : dishShape)
    }
  }
  note(c, slots[0].x, c.low + 0.1, 0, 0.3, foods.jug)
}

const silver = 0xd4d4cc, gilt = 0xd9a84e
const metals = (r) => (r() < 0.42 ? gilt : r() < 0.7 ? 0xc3c2ba : silver)
function spoon(c, x, y, z, turn, color) {
  const { b } = c
  b.local(x, y, z, turn, () => {
    soft(b, 0, 0.008, 0.052, 0.038, 0.013, 0.055, color, 'metal', { e1: 1, e2: 1, n: 8, m: 4 })
    tube(b, [[0, 0.007, 0.028], [0, 0.006, -0.02], [0, 0.006, -0.085]], 0.004, color, 'metal', 4)
    b.ball(0, 0.008, -0.092, 0.013, 0.013, 0.016, gilt, null, 6)
  })
}
// A chain hung in a loop from two points of the pole.
function chain(c, x, top, z, wide, drop, color) {
  const { b } = c
  const n = ceil((wide + drop * 2) / 0.028)
  for (let i = 0; i <= n; i++) {
    const t = i / n, a = (t - 0.5) * 2
    const X = x + a * wide / 2, Y = top - drop * (1 - a * a)
    const slope = Math.atan2(drop * 2 * a, wide / 2)
    tipped(b, X, Y, z + (i % 2 ? 0.003 : -0.003), 0, 0, slope, () => {
      tube(b, path(5, (q) => i % 2
        ? [0.018 * cos(q * TAU), 0.009 * sin(q * TAU), 0]
        : [0.018 * cos(q * TAU), 0, 0.009 * sin(q * TAU)]), 0.0032, color, 'metal', 3)
    })
  }
}
// Rings threaded on a roll of dark leather.
function rings(c, x, y, z, w) {
  const { b, r } = c
  b.cyl(x, y + 0.026, z, 0.022, 0.022, w, 0x3b1e22, 8, [0, 0, PI / 2], 'cloth')
  for (const k of [-1, 1]) b.cyl(x + k * w / 2, y + 0.026, z, 0.028, 0.028, 0.012, oak, 8, [0, 0, PI / 2], 'wood')
  for (let u = -w / 2 + 0.03; u < w / 2 - 0.02; u += between(r, 0.036, 0.056)) {
    const color = metals(r)
    tube(b, path(7, (t) => [x + u, y + 0.026 + 0.027 * sin(t * TAU), z + 0.027 * cos(t * TAU)]), 0.0046, color, 'metal', 3)
    if (r() < 0.6) b.ball(x + u, y + 0.055, z, 0.012, 0.011, 0.012, pick(r, [0x8a1f28, 0x2c4f7a, 0x2f6a44, 0xe8e2d4]), null, 6)
  }
}
const darkCloth = (c, x, w, z, d, color) =>
  soft(c.b, x, c.low + 0.006, z, w, 0.012, d, color, 'cloth', { e1: 0.6, e2: 0.12, n: 12, m: 3, lump: 0.015 })

function goldsmith(c, v) {
  const { b, r, poor } = c
  const depth = c.lip - c.back
  const t = hanging(c)
  const velvet = pick(r, [0x4e1b24, 0x1f2c25, 0x222335, 0x3a1c34])
  const piece = (x, y, z, scale, kind, room) => {
    const tall = [0.3, 0.41, 0.15, 0.2][kind]
    plate(b, x, y, z, min(scale, room / tall), metals(r), kind)
  }
  if (v === 0) {
    // Cups and salts in ranks.
    for (const s of bays(c, 0.24, max(0.5, c.full))) {
      const z = deep(c, between(r, 0.45, 0.85), 0.24), kind = pick(r, [0, 0, 1, 2])
      darkCloth(c, s.x, min(0.22, s.w), z, 0.24, velvet)
      piece(s.x, c.low + 0.01, z, between(r, 0.95, 1.3), kind, clear(c, z) - 0.04)
      if (depth > 0.66 && r() < 0.4) piece(s.x + 0.08, c.low, c.lip - 0.1, 0.7, 2, 0.2)
    }
    if (c.shelf) for (const s of bays(c, 0.3, c.full * 0.75)) {
      if (r() < 0.35 && shelfRoom(c) > 0.3) tipped(b, s.x, onShelf(c) + 0.14, -0.31, PI / 2 - 0.22, 0, 0, () => plate(b, 0, -0.03, 0, 0.72, metals(r), 2, 1.15))
      else piece(s.x, onShelf(c), -0.23, between(r, 0.8, 1), pick(r, [0, 1, 2]), shelfRoom(c) - 0.02)
    }
  } else if (v === 1) {
    // Spoons, rings and chains.
    const slots = bays(c, 0.42, max(0.6, c.full))
    slots.forEach((s, i) => {
      const w = min(0.42, s.w - 0.02), d = min(0.26, depth - 0.1), z = deep(c, 0.82, d)
      darkCloth(c, s.x, w, z, d, velvet)
      if (i % 2 === 0) {
        const n = floor((w - 0.04) / 0.052), color = r() < 0.7 ? silver : gilt
        for (let k = 0; k < n; k++) spoon(c, s.x + (k - (n - 1) / 2) * 0.052, c.low + 0.011, z + (r() - 0.5) * 0.015, (r() - 0.5) * 0.09, color)
      } else {
        for (let j = 0; j < (d > 0.2 ? 2 : 1); j++) rings(c, s.x, c.low + 0.01, z + (j - 0.5) * (d > 0.2 ? 0.1 : 0), w - 0.06)
      }
    })
    lath(c, t)
    for (const s of bays(c, 0.34, c.full * 0.65).slice(0, 3)) chain(c, s.x, t.top, t.z + (c.rail ? 0.02 : 0), min(0.2, s.w - 0.05), min(t.drop - 0.05, between(r, 0.14, 0.34)), r() < 0.6 ? gilt : silver)
    if (c.shelf) for (const s of bays(c, 0.45, c.full * 0.5)) piece(s.x, onShelf(c), -0.25, 0.85, pick(r, [0, 2]), shelfRoom(c) - 0.02)
  } else if (v === 2) {
    // One great cup, and the scales beside it.
    const left = r() < 0.5
    const mid = span(c.l, c.h, left ? 0.33 : 0.67)
    const z = max(deep(c, 0.6, 0.3), c.back + 0.17)
    darkCloth(c, mid, min(0.4, (c.h - c.l) * 0.4), z, min(0.36, depth - 0.08), velvet)
    plate(b, mid, c.low + 0.012, z, min(1.75, (clear(c, z) - 0.05) / 0.41), gilt, 1)
    const other = span(c.l, c.h, left ? 0.72 : 0.28)
    const box = (x, y, zz, ww, h, d, color) => b.box(x, y, zz, ww, h, d, color)
    b.local(other, c.low, deep(c, 0.55, 0.22), 0, () => scales({ b, box }))
    // Coin weights in a row.
    for (let i = 0; i < 5; i++) b.cyl(other - 0.12 + i * 0.055, c.low + 0.006 + i * 0.001, c.lip - 0.07, 0.022 - i * 0.002, 0.022 - i * 0.002, 0.012 - i * 0.0012, brass, 9, null, 'metal')
    if (!poor && c.h - c.l > 2.2) piece(left ? c.h - 0.2 : c.l + 0.2, c.low, z, 0.95, 0, clear(c, z) - 0.04)
  } else {
    // The plague has taken the trade: little left, behind iron bars.
    for (let x = c.l + 0.08; x < c.h - 0.05; x += 0.135) b.cyl(x, (c.low + c.high) / 2, -0.02, 0.008, 0.008, c.high - c.low - 0.01, iron, 6, null, 'metal')
    for (const y of [c.low + 0.3, c.high - 0.3]) b.box((c.l + c.h) / 2, y, -0.02, c.h - c.l - 0.01, 0.018, 0.012, iron, null, 'metal')
    const x = span(c.l + 0.2, c.h - 0.2, r())
    piece(x, c.low, min(-0.12, c.back + 0.2), 0.9, pick(r, [0, 2]), 0.3)
    if (r() < 0.6) piece(span(c.l + 0.2, c.h - 0.2, r()), c.low, c.back + 0.15, 0.8, 2, 0.2)
    darkCloth(c, span(c.l + 0.25, c.h - 0.25, r()), 0.34, deep(c, 0.85, 0.2), 0.18, velvet)
  }
  note(c, (c.l + c.h) / 2, c.low + 0.15, 0, 0.45, wares.plate)
}

// ---- stationer, scrivener

// A pile of unbound sheets, each quire a little askew.
function sheets(c, x, y, z, w, d, h) {
  const { b, r } = c
  const n = max(2, ceil(h / 0.012)), t = h / n
  for (let i = 0; i < n; i++)
    b.box(x + (r() - 0.5) * 0.014, y + t * (i + 0.5), z + (r() - 0.5) * 0.012, w, t * 0.84, d, tone(paper, between(r, 0.86, 1.06)), [0, (r() - 0.5) * 0.09, 0])
  inked(c, x, y + h + 0.0005, z, w, d)
}
// Lines of writing or print on a sheet lying flat.
function inked(c, x, y, z, w, d) {
  const { b, r } = c
  for (let v = -d / 2 + 0.03; v < d / 2 - 0.02; v += 0.019)
    b.box(x - (r() < 0.2 ? w * 0.08 : 0), y, z + v, w * (r() < 0.2 ? 0.56 : 0.74), 0.0008, 0.0046, 0x5c5143)
}
// A printed sheet over a line, or pinned up, its foot curling forward.
function broadside(c, x, top, z, w, h, turn) {
  const { b, r } = c
  b.local(x, top, z, turn, () => {
    const curl = between(r, 0.008, 0.028), skew = (r() - 0.5) * 0.02
    const at = (u, v) => [u * w / 2 + skew * v, -v * h, curl * v * v]
    print(b, 5, [at(-1, 0), at(1, 0), at(1, 0.6), at(-1, 0.6)], 0, 1, 0, 0.6)
    print(b, 5, [at(-1, 0.6), at(1, 0.6), at(1, 1), at(-1, 1)], 0, 1, 0.6, 1)
    b.box(0, -0.006, 0.006, 0.014, 0.036, 0.014, ash, null, 'wood')
  })
}
function line(c, y, z) {
  const { b } = c
  tube(b, path(14, (t) => [span(c.l + 0.02, c.h - 0.02, t), y - 0.018 * sin(PI * t), z]), 0.0035, hemp, 'base', 3)
  return (x) => y - 0.018 * sin(PI * (x - c.l - 0.02) / (c.h - c.l - 0.04))
}
function quillPot(c, x, y, z) {
  const { b, r } = c
  turned(b, x, y, z, crock, pick(r, [0x6b4a32, 0x4f6b32, 0x8a7a5a]), 'glaze', 10, 0.05)
  for (let i = 0, n = 3 + floor(r() * 4); i < n; i++) quill(c, x, y + 0.045, z, x + 0.07 * sin(i * 2.4) + 0.02, y + between(r, 0.2, 0.27), z + 0.035 * cos(i * 2.4))
}
function quill(c, x, y, z, u, v, w) {
  const { b } = c
  const at = (t) => [span(x, u, t), span(y, v, t), span(z, w, t)]
  b.rod([x, y, z], [u, v, w], 0.0024, 0xd8cfae, 4, 0.001)
  const side = (t, k) => {
    const p = at(t)
    return [p[0] + k * 0.02 * sin(PI * min(1, (t - 0.45) * 1.7)), p[1] - abs(k) * 0.008, p[2]]
  }
  for (const k of [-1, 0.6])
    for (let i = 0; i < 4; i++) {
      const a = 0.45 + i * 0.1375, d = a + 0.1375
      b.face(at(a), side(a, k), side(d, k), at(d), 0xe9e4d4, 'base')
    }
}
function inkhorn(c, x, y, z) {
  const { b } = c
  b.box(x, y + 0.008, z, 0.09, 0.016, 0.06, oak, null, 'wood')
  tube(b, path(7, (t) => [x - 0.028 * sin(t * 2.2), y + 0.09 - t * 0.075, z]), (t) => 0.021 * (1 - t) + 0.004, 0x3b3128, 'glaze', 7)
  b.cyl(x, y + 0.092, z, 0.023, 0.023, 0.01, brass, 8, null, 'metal')
  b.cyl(x, y + 0.099, z, 0.012, 0.012, 0.004, 0x140f0c, 8)
}
// A folded bond with its tag and seal.
function bond(c, x, y, z, turn, lay) {
  const { b, r } = c
  b.local(x, y, z, turn, () => {
    const w = between(r, 0.08, 0.11), h = between(r, 0.1, 0.15)
    const col = tone(paper, between(r, 0.88, 1.05))
    if (lay) {
      soft(b, 0, 0.008, 0, w, 0.016, h, col, 'base', { e1: 0.4, e2: 0.12, n: 8, m: 2 })
      b.box(0.01, 0.018, h * 0.45, 0.016, 0.003, 0.07, linen)
      b.cyl(0.01, 0.019, h * 0.45 + 0.036, 0.018, 0.018, 0.009, 0x8a241e, 9)
    } else {
      soft(b, 0, -h / 2 - 0.015, 0, w, h, 0.012, col, 'base', { e1: 0.14, e2: 0.5, n: 8, m: 4 })
      for (let i = 0; i < 4; i++) b.box(-0.004, -0.04 - i * 0.017, 0.0068, w * 0.66, 0.0035, 0.001, 0x6a5e4e)
      b.box(0.012, -h - 0.04, 0.002, 0.014, 0.055, 0.003, linen)
      b.cyl(0.012, -h - 0.07, 0.003, 0.019, 0.019, 0.009, 0x8a241e, 9, [PI / 2, 0, 0])
      b.rod([0, 0.004, 0], [0, -0.022, 0], 0.0025, hemp, 3)
    }
  })
}
// A sloped desk with a lip, a sheet on it and a pen across.
function slope(c, x, z, w, d) {
  const { b, r } = c
  const y = c.low, hb = 0.13, hf = 0.045
  const a = [x - w / 2, x + w / 2]
  const wood = pick(r, [0x8a5b36, 0x6e4a2e, 0x9c6e42])
  b.face([a[0], y + hf, z + d / 2], [a[1], y + hf, z + d / 2], [a[1], y + hb, z - d / 2], [a[0], y + hb, z - d / 2], wood, 'wood')
  b.face([a[0], y, z + d / 2], [a[1], y, z + d / 2], [a[1], y + hf, z + d / 2], [a[0], y + hf, z + d / 2], wood, 'wood')
  b.face([a[0], y, z - d / 2], [a[1], y, z - d / 2], [a[1], y + hb, z - d / 2], [a[0], y + hb, z - d / 2], wood, 'wood')
  for (const u of a) b.face([u, y, z + d / 2], [u, y, z - d / 2], [u, y + hb, z - d / 2], [u, y + hf, z + d / 2], tone(wood, 0.8), 'wood')
  const tilt = Math.atan2(hb - hf, d)
  tipped(b, x, y + (hf + hb) / 2 + 0.004, z, tilt, 0, 0, () => {
    b.box(0, 0, 0, w * 0.6, 0.003, d * 0.72, paper)
    inked(c, 0, 0.002, -d * 0.08, w * 0.6, d * 0.5)
    b.box(0, 0.006, d / 2 - 0.012, w, 0.014, 0.014, wood, null, 'wood')
    quill(c, w * 0.1, 0.008, d * 0.2, w * 0.42, 0.03, -d * 0.2)
  })
}

const covers = [0x6e4630, 0x8a3b2e, 0xc9b78e, 0x54371f, 0x39484a, 0xa5763f]
function stationer(c, v) {
  const { b, r, poor } = c
  const depth = c.lip - c.back
  const books = (x, y, z, w, d, most) => {
    let top = y
    for (let i = 0, n = 1 + floor(r() * most); i < n; i++) {
      const h = between(r, 0.026, 0.06), ww = w * between(r, 0.74, 1) - i * 0.008
      book(c, x + (r() - 0.5) * 0.018, top, z + (r() - 0.5) * 0.015, ww, h, d * between(r, 0.82, 1), pick(r, covers), (r() - 0.5) * 0.16)
      top += h + 0.001
    }
    return top
  }
  const hangs = v !== 1
  if (hangs) {
    const y = c.rail ?? c.high - 0.08, z = c.rail ? -0.15 : c.back + 0.05
    const low = c.shelf && c.shelf < y ? c.shelf + 0.03 : c.low + 0.3
    const at = line(c, y - 0.028, z)
    for (const s of bays(c, v === 2 ? 0.3 : 0.23, c.full * 0.75)) {
      const h = min(between(r, 0.24, 0.34), y - low - 0.07)
      if (h > 0.14) broadside(c, s.x, at(s.x) + 0.004, z, min(s.w - 0.02, h * 0.68), h, (r() - 0.5) * 0.12)
    }
  }
  if (v === 1) {
    // Title pages stuck up as bills, and the sheets they belong to.
    const y = c.shelf ? c.shelf - 0.04 : c.high - 0.12
    for (const [x, k] of [[c.l + 0.1, 0], [c.h - 0.1, 1], [c.l + 0.27, 2]]) {
      if (k === 2 && r() < 0.5) continue
      b.box(x, y + 0.012, c.back + 0.03, 0.17, 0.02, 0.016, oak, null, 'wood')
      broadside(c, x, y - r() * 0.06, c.back + 0.045, 0.14, 0.21, 0)
    }
  }
  for (const s of bays(c, v === 1 ? 0.28 : 0.3, max(0.55, c.full))) {
    const w = min(0.23, s.w - 0.035), d = min(between(r, 0.22, 0.3), depth - 0.1)
    const z = deep(c, between(r, 0.6, 0.95), d)
    const k = r()
    if (v === 1 ? k < 0.68 : k < 0.18) {
      const h = between(r, 0.025, poor ? 0.07 : 0.15)
      sheets(c, s.x, c.low, z, w, d, h)
      if (r() < 0.3) b.box(s.x, c.low + h + 0.008, z, 0.05, 0.014, 0.07, pick(r, [iron, 0x8d8578, oak]))
    } else if (v === 0 && k < 0.34) {
      // A book laid open.
      for (const side of [-1, 1]) {
        grid(b, 6, 1, (u, q) => [s.x + side * u * w * 0.55, c.low + 0.012 + 0.03 * sin(PI * min(1, u * 0.9 + 0.05)) * (1 - u * 0.4), z + (q - 0.5) * d * 0.9], paper)
        for (let j = -4; j <= 4; j++) b.box(s.x + side * w * 0.3, c.low + 0.036, z + j * d * 0.085, w * 0.34, 0.001, 0.004, 0x5c5143, [0, 0, -side * 0.07])
      }
      b.box(s.x, c.low + 0.006, z, w * 1.16, 0.012, d * 0.96, pick(r, covers), null, 'cloth')
    } else books(s.x, c.low, z, w, d, poor ? 2 : 4)
  }
  if (c.shelf)
    for (const s of bays(c, 0.3, c.full * 0.8)) {
      const w = min(0.22, s.w - 0.04), most = max(1, min(4, floor(shelfRoom(c) / 0.062)))
      if (r() < 0.75) books(s.x, onShelf(c), -0.24, w, 0.25, most)
      else sheets(c, s.x, onShelf(c), -0.24, w, 0.24, between(r, 0.02, min(0.12, shelfRoom(c) - 0.02)))
    }
  note(c, c.l + 0.3, c.low + 0.1, c.lip - 0.15, 0.3, wares.book)
  if (hangs) note(c, (c.l + c.h) / 2, (c.rail ?? c.high - 0.08) - 0.2, -0.15, 0.3, wares.ballad)
}

function scrivener(c, v) {
  const { b, r, poor } = c
  const depth = c.lip - c.back
  const t = hanging(c)
  const w = c.h - c.l
  const sw = min(0.44, w - 0.3), sd = min(0.34, depth - 0.1)
  const at = span(c.l + sw / 2 + 0.04, c.h - sw / 2 - 0.04, v === 1 ? (r() < 0.5 ? 0 : 1) : between(r, 0.2, 0.8))
  slope(c, at, deep(c, 0.6, sd), sw, sd)
  for (const s of bays(c, 0.24, max(0.45, c.full * (v === 2 ? 0.55 : 1)))) {
    if (abs(s.x - at) < sw / 2 + 0.09) continue
    const z = deep(c, between(r, 0.55, 0.9), 0.18), k = floor(r() * (v === 0 ? 4 : 3))
    if (k === 0) sheets(c, s.x, c.low, z, min(0.19, s.w - 0.03), min(0.25, depth - 0.12), between(r, 0.012, poor ? 0.03 : 0.08))
    else if (k === 1) for (let i = 0, n = 2 + floor(r() * 3); i < n; i++) bond(c, s.x + (r() - 0.5) * 0.08, c.low + i * 0.017, z - 0.02, (r() - 0.5) * 1.1, true)
    else if (k === 2) {
      quillPot(c, s.x - 0.04, c.low, z - 0.04)
      inkhorn(c, s.x + 0.06, c.low, z + 0.05)
    } else {
      // A penknife, loose quills and the sand box.
      for (let i = 0; i < 3; i++) quill(c, s.x - 0.07, c.low + 0.008, z + i * 0.025, s.x + 0.1, c.low + 0.016, z + i * 0.037 - 0.03)
      turned(b, s.x - 0.06, c.low, z - 0.08, crock, 0x8a7a5a, 'glaze', 10, 0.038)
      b.box(s.x + 0.04, c.low + 0.008, z + 0.09, 0.09, 0.012, 0.016, oak, null, 'wood')
      b.box(s.x + 0.11, c.low + 0.008, z + 0.09, 0.055, 0.004, 0.012, 0xa9adb0, null, 'metal')
    }
  }
  if (v !== 0 || r() < 0.3) {
    const y = t.top, z = c.rail ? -0.16 : c.back + 0.05
    const hang = line(c, y - 0.028, z)
    for (const s of bays(c, 0.17, v === 1 ? c.full * 0.75 : c.full * 0.35))
      if (t.drop > 0.3) bond(c, s.x, hang(s.x), z, (r() - 0.5) * 0.5, false)
  }
  if (c.shelf)
    for (const s of bays(c, 0.34, c.full * (v === 2 ? 0.3 : 0.7))) {
      const k = r()
      if (k < 0.5) sheets(c, s.x, onShelf(c), -0.24, min(0.2, s.w - 0.03), 0.25, between(r, 0.02, min(0.1, shelfRoom(c) - 0.02)))
      else if (k < 0.75 && shelfRoom(c) > 0.28) quillPot(c, s.x, onShelf(c), -0.23)
      else book(c, s.x, onShelf(c), -0.24, 0.2, min(0.07, shelfRoom(c)), 0.26, pick(r, covers))
    }
  note(c, at, c.low + 0.1, 0, 0.3, wares.quill)
}

// ----

const shops = [
  [/Mercer/, mercer, 3], [/Draper/, draper, 3], [/Haberdasher/, haberdasher, 3], [/Tailor/, tailor, 3],
  [/Broker|Upholster/, broker, 3], [/Weaver/, weaver, 3], [/Grocer/, grocer, 3], [/Chandler/, chandler, 3],
  [/Bake|Baker/, baker, 3], [/Fruiterer/, fruiterer, 3], [/Potter/, potter, 3], [/Goldsmith/, goldsmith, 4],
  [/Stationer/, stationer, 3], [/Scrivener/, scrivener, 3],
]
const trades = {
  mercer: 'Mercer', cloth: 'Draper', weaver: 'Weaver', grocer: 'Grocer', bakehouse: 'Bakehouse',
  fruit: 'Fruiterer', potter: 'Potter', goldsmith: 'Goldsmith', stationer: 'Stationer',
}

// The most triangles one window may take. A window that runs over is set
// out again with less in it.
const most = 6400

export function windowGoods(b, shop, space) {
  if (!trades[shop.trade]) return false
  const found = shops.find(([name]) => name.test(shop.name || '')) || shops.find(([name]) => name.test(trades[shop.trade]))
  const [, draw, ways] = found
  const wealth = shop.wealth ?? 0.5
  const poor = wealth < 0.3
  const before = sizes(b)
  for (let thin = 1; ; thin *= 0.78) {
    const r = rng((shop.seed ^ 0x51ab3c7d) >>> 0)
    for (let i = 0; i < 4; i++) r()
    const way = floor(r() * ways)
    // It is a plague year. Some men have little to show.
    const full = poor ? between(r, 0.5, 0.78) : r() < 0.12 ? between(r, 0.5, 0.7) : between(r, 0.92, 1.2)
    const made = []
    draw({ ...space, b, r, poor, wealth, full, thin, made }, way)
    if (thin < 0.2 || triangles(b, before) <= most) break
    made.forEach(unmark)
    restore(b, before)
  }
  within(b, space, before)
  return true
}

const lists = ['pos', 'norm', 'color', 'uv', 'index', 'kind', 'shade']
const sizes = (b) => new Map([...b.bins].map(([key, bin]) => [key, lists.map((k) => bin[k]?.length)]))
function triangles(b, before) {
  let n = 0
  for (const [key, bin] of b.bins) n += (bin.index.length - (before.get(key)?.[4] ?? 0)) / 3
  return n
}
function restore(b, before) {
  for (const [key, bin] of b.bins) {
    const was = before.get(key)
    if (!was) b.bins.delete(key)
    else lists.forEach((k, i) => bin[k] && (bin[k].length = was[i]))
  }
}

// A wide hat or a full sleeve at the end of a row is pressed in by the jamb.
function within(b, { l, h, back }, before) {
  const out = b.frame.clone().invert(), v = new Vector3()
  for (const [key, bin] of b.bins)
    for (let i = before.get(key)?.[0] ?? 0; i < bin.pos.length; i += 3) {
      v.set(bin.pos[i], bin.pos[i + 1], bin.pos[i + 2]).applyMatrix4(out)
      if (v.x >= l && v.x <= h && v.z >= back) continue
      v.set(max(l, min(h, v.x)), v.y, max(back, v.z)).applyMatrix4(b.frame)
      bin.pos[i] = v.x
      bin.pos[i + 1] = v.y
      bin.pos[i + 2] = v.z
    }
}
