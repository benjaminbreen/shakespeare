// A colour atlas of English October plants, painted once as the game opens.
// 8 x 4 tiles of 256 x 512 px (2048 x 2048 in all), row 0 at the top.
//
// Every tile is painted in centimetres, at the size its card stands in the
// game: `sizes` gives the width and height a tile covers, and undergrowth.js
// takes the shape of its cards from the same numbers. So a leaf 7 cm long
// here is 7 cm long on the ground.
//
// Upright plants are seen from the side, a little from above, with the root
// at the bottom centre of the tile. The five that lie on the ground are seen
// from straight above; their square of ground fills a tile twice as tall as
// it is wide, and the card puts that right.
//
// Leaves are flat shapes turned in space and then drawn as they would be
// seen, so some are edge-on, some hang and some face the eye. Each is lit by
// the way it faces. Those behind are painted first and darker.
// Everything is seeded, so the atlas is the same on every run.
import * as T from 'three'
import { finishBuild } from '../world/build.js'

export const columns = 8
export const rows = 4
const TW = 256
const TH = 512
const SIZE = 2048

export const tiles = {
  tussock: 0, deadgrass: 1, fieldgrass: 2, nettle: 3, dock: 4, thistle: 5, teasel: 6, burdock: 7,
  mallow: 8, umbel: 9, plantain: 10, dandelion: 11, bramble: 12, tangle: 13, bracken: 14, rush: 15,
  sedge: 16, reed: 17, leaves: 18, yellowleaves: 19, ivy: 20, elder: 21, hawthorn: 22, blackthorn: 23,
  rose: 24, wands: 25, fungi: 26, weeds: 27, flattened: 28, clematis: 29, ragwort: 30, clover: 31,
}
// Centimetres across and up that each tile covers.
export const sizes = {
  tussock: [54, 42], deadgrass: [58, 56], fieldgrass: [36, 30], nettle: [50, 80], dock: [54, 84], thistle: [46, 92],
  teasel: [62, 145], burdock: [66, 90], mallow: [46, 46], umbel: [50, 120], plantain: [35, 35], dandelion: [30, 30],
  bramble: [54, 68], tangle: [66, 60], bracken: [38, 74], rush: [40, 78], sedge: [46, 65], reed: [56, 200],
  leaves: [85, 85], yellowleaves: [80, 80], ivy: [50, 80], elder: [48, 66], hawthorn: [44, 60], blackthorn: [42, 58],
  rose: [46, 62], wands: [78, 185], fungi: [22, 22], weeds: [38, 34], flattened: [40, 20], clematis: [84, 94],
  ragwort: [36, 68], clover: [62, 62],
}

// ---------------------------------------------------------------- numbers

const { sin, cos, abs, min, max, round, sqrt, atan2, hypot, PI } = Math
let seed = 1
function rand() {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const rr = (a, b) => a + (b - a) * rand()
const pick = (a) => a[(rand() * a.length) | 0]
const side = () => (rand() < 0.5 ? -1 : 1)

// ---------------------------------------------------------------- colour

// A colour and its lighter and darker tones, made when first asked for.
// Light warms a colour a little.
const C = (r, g, b) => ({ r, g, b, tones: [] })
function tone(c, k) {
  const q = max(4, min(30, round(k * 20)))
  if (c.tones[q]) return c.tones[q]
  const s = q / 20, up = max(0, s - 1)
  const r = c.r * s + 26 * up, gg = c.g * s ** 0.97 + 20 * up, b = c.b * s
  return (c.tones[q] = `rgb(${min(255, r) | 0},${min(255, gg) | 0},${min(255, b) | 0})`)
}
// A list of colours, each with how often it is wanted.
const blend = (...list) => list.flatMap(([n, ...c]) => Array(n).fill(C(...c)))

// ---------------------------------------------------------------- the tile

let g // the 2d context being painted
let W = 1, H = 1 // centimetres the tile covers
let kx = 1, ky = 1 // pixels to a centimetre
let oy = TH // where y = 0 falls
let tiltC = 1, tiltS = 0 // the tilt of the eye above the level
const light = [-0.33, 0.88, 0.34]

const X = (x) => TW / 2 + x * kx
const Y = (y) => oy - y * ky
const plain = () => g.setTransform(1, 0, 0, 1, 0, 0)
// Whether a point in centimetres is inside the tile, with a little to spare.
const inside = (x, y, m = 4) => {
  const px = X(x), py = Y(y)
  return px > m && px < TW - m && py > m && py < TH - (oy < TH ? m : -80)
}
// A direction in space: az turns from the eye (0) to the right, and pitch
// lifts it from the level.
const dir = (az, pitch) => [sin(az) * cos(pitch), sin(pitch), cos(az) * cos(pitch)]
const across = (az) => [cos(az), 0, -sin(az)]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const mix = (a, b, p, q) => [a[0] * p + b[0] * q, a[1] * p + b[1] * q, a[2] * p + b[2] * q]
// How far up the tile a direction runs, as the eye sees it.
const rise = (v) => v[1] * tiltC - v[2] * tiltS

// Things are put by with their depth, and painted from the back.
let shelf = []
const later = (z, paint) => shelf.push([z, paint])
function paintShelf() {
  shelf.sort((a, b) => a[0] - b[0])
  for (const [, paint] of shelf) paint()
  shelf = []
}

// ---------------------------------------------------------------- leaves

// Half a leaf, as a path: the stalk at 0,0, the tip at 0,1 and the edge at
// most 1 out. The half reaches a hair past the midrib to hide the join.
const shapes = {}
function shape(name) {
  if (shapes[name]) return shapes[name]
  const p = new Path2D()
  const [edge, n, bite] = outlines[name]
  p.moveTo(-0.07, 0)
  if (Array.isArray(edge)) for (const [u, v] of edge) p.lineTo(u, v)
  else
    for (let i = 0; i < n; i++) {
      // Each tooth runs out towards the tip and drops back.
      p.lineTo(edge(i / n) * (1 - bite), i / n)
      p.lineTo(edge((i + 0.72) / n), (i + 0.8) / n)
    }
  p.lineTo(0, 1)
  p.lineTo(-0.07, 0.9)
  p.closePath()
  return (shapes[name] = p)
}
const oval = (q, sharp = 1) => (v) => sin(PI * v ** q) ** sharp
const outlines = {
  nettle: [(v) => sin(PI * v ** 0.58) ** 0.85 * (1 - 0.25 * v ** 3), 9, 0.3],
  elder: [(v) => sin(PI * v ** 0.8) * (1 - 0.3 * v ** 4), 9, 0.14],
  bramble: [(v) => sin(PI * v ** 0.8) ** 0.85 * (1 - 0.15 * v ** 4), 8, 0.12],
  elm: [oval(0.86), 10, 0.13],
  leaflet: [oval(0.92), 6, 0.12],
  plain: [oval(0.95), 7, 0.01],
  lance: [oval(0.8, 0.8), 6, 0.01],
  haw: [[[0.08, 0.1], [0.5, 0.24], [0.97, 0.42], [0.7, 0.5], [0.4, 0.5], [0.44, 0.58], [0.8, 0.74], [0.56, 0.79], [0.33, 0.78], [0.32, 0.88]]],
  ivy: [[[0.3, -0.05], [0.78, 0.04], [0.56, 0.2], [0.55, 0.3], [1, 0.52], [0.62, 0.56], [0.36, 0.62], [0.16, 0.86]]],
  oak: [[[0.12, 0.06], [0.34, 0.14], [0.3, 0.2], [0.44, 0.24], [0.66, 0.34], [0.5, 0.41], [0.6, 0.46], [0.98, 0.58], [0.62, 0.66], [0.7, 0.72], [0.8, 0.8], [0.5, 0.86], [0.42, 0.95]]],
  mallow: [[[0.35, -0.12], [0.78, 0.0], [0.93, 0.18], [0.84, 0.3], [1, 0.46], [0.96, 0.62], [0.74, 0.68], [0.7, 0.84], [0.46, 0.92], [0.28, 0.88], [0.2, 0.99]]],
  spear: [[[0.14, 0.05], [0.5, 0.06], [0.2, 0.16], [0.86, 0.24], [0.24, 0.32], [1, 0.45], [0.24, 0.5], [0.84, 0.66], [0.2, 0.66], [0.5, 0.84], [0.12, 0.8]]],
  ragged: [[[0.1, 0.08], [0.34, 0.12], [0.1, 0.18], [0.62, 0.3], [0.14, 0.32], [0.86, 0.5], [0.2, 0.48], [1, 0.68], [0.3, 0.64], [0.8, 0.84], [0.3, 0.82], [0.4, 0.95]]],
}

// A flat leaf at x, y, running along `a` with its breadth along `s`. The
// halves are folded up from the midrib by `fold`. c is its colour, k its
// light, and `under` the colour of its back.
function lamina(name, x, y, a, s, len, wid, fold, c, k, under = c) {
  const n = cross(a, s), ax = a[0] * len, ay = rise(a) * len
  if (!inside(x + ax, y + ay) || !inside(x + ax / 2, y + ay / 2, wid * 0.5 * kx)) return
  const path = shape(name), cf = cos(fold), sf = sin(fold)
  for (let h = -1; h < 2; h += 2) {
    const e = mix(s, n, h * cf, sf), m = mix(n, s, cf, -h * sf)
    const seen = m[1] * tiltS + m[2] * tiltC
    const lit = max(0, m[0] * light[0] + m[1] * light[1] + m[2] * light[2])
    g.fillStyle = seen > 0 ? tone(c, k * (0.7 + 0.42 * lit)) : tone(under, k * (0.68 + 0.14 * lit))
    g.setTransform(kx * wid * e[0], -ky * wid * rise(e), kx * ax, -ky * ay, X(x), Y(y))
    g.fill(path)
  }
}
// A leaf on a stalk, put by at depth z. o.edge withers its margin.
function leaf(name, x, y, z, az, pitch, len, wid, c, k, o = {}) {
  const { roll = rr(-0.5, 0.5), fold = rr(0.05, 0.5), stalk = 0, stem = null, under, edge } = o
  const a = dir(az, pitch), s0 = across(az), s = mix(s0, cross(a, s0), cos(roll), sin(roll))
  const lift = dir(az, pitch * 0.4 + 0.2)
  const bx = x + lift[0] * stalk, by = y + rise(lift) * stalk
  later(z + a[2] * len * 0.5, () => {
    if (stalk) line(x, y, bx, by, 0.16, stem || c, k * 0.8)
    if (edge) {
      lamina(name, bx, by, a, s, len, wid, fold, edge, k, edge)
      lamina(name, bx, by, a, s, len * 0.86, wid * 0.74, fold, c, k, under)
    } else lamina(name, bx, by, a, s, len, wid, fold, c, k, under)
  })
}
// A leaf of several leaflets on one rib: pairs along it and one at the end.
function compound(name, x, y, z, az, pitch, len, pairs, l, w, pal, k, stem, o = {}) {
  const { spread = 1.05, bare = 0.3, droop = 0.5, lost = 0.06 } = o
  const a = dir(az, pitch), s0 = across(az), roll = rr(-0.6, 0.6), s = mix(s0, cross(a, s0), cos(roll), sin(roll))
  const n = cross(a, s), c = pick(pal), ex = x + a[0] * len, ey = y + rise(a) * len
  if (!inside(ex, ey)) return
  later(z + a[2] * len * 0.4, () => line(x, y, ex, ey, 0.18, stem, k * 0.85))
  const one = (t, turn, size) => {
    if (rand() < lost) return
    // Each leaflet hangs a little below the plane of the leaf.
    let e = mix(a, s, cos(turn), sin(turn))
    e = mix(e, n, 1, -rr(0.05, droop))
    const u = hypot(...e)
    e = e.map((v) => v / u)
    let q = cross(n, e)
    const r = hypot(...q) || 1, twist = rr(-0.35, 0.35)
    q = q.map((v) => v / r)
    q = mix(q, cross(e, q), cos(twist), sin(twist))
    const own = rand() < 0.8 ? c : pick(pal), kk = k * rr(0.92, 1.08), fold = rr(0.05, 0.45)
    const px = x + a[0] * len * t, py = y + rise(a) * len * t, long = l * size * rr(0.85, 1.12)
    later(z + a[2] * len * t + e[2] * l * 0.5, () => lamina(name, px, py, e, q, long, long * w, fold, own, kk))
  }
  for (let i = 0; i < pairs; i++) {
    const t = bare + (1 - bare) * (i / pairs), size = 0.8 + 0.25 * sin(PI * ((i + 1) / (pairs + 1)))
    one(t, -spread + rr(-0.15, 0.15), size)
    one(t + 0.02, spread + rr(-0.15, 0.15), size)
  }
  one(1, rr(-0.15, 0.15), 1.1)
}
// A long leaf that bends over as it goes: dock, burdock, plantain, reed.
// curl is how far its pitch falls between stalk and tip.
function strap(x, y, z, az, pitch, len, wid, c, k, o = {}) {
  const { curl = 0.8, form = oval(0.8), wave = 0, twist = 0, roll = rr(-0.4, 0.4), fold = 0.2, under = c, ribs = 0, spots = null, stalk = 0, steps = 9 } = o
  const mid = [], left = [], right = [], shade = []
  let px = x, py = y, pz = 0
  const phase = rr(0, 6)
  if (stalk) {
    const a = dir(az, pitch)
    px += a[0] * stalk
    py += rise(a) * stalk
  }
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, p = pitch - curl * t ** 1.3, a = dir(az, p)
    if (i) {
      px += (a[0] * len) / steps
      py += (rise(a) * len) / steps
      pz += (a[2] * len) / steps
    }
    const s0 = across(az), turn = roll + twist * t, s = mix(s0, cross(a, s0), cos(turn), sin(turn)), n = cross(a, s)
    const w = wid * form(t)
    mid.push([X(px), Y(py)])
    for (const [h, list] of [[-1, left], [1, right]]) {
      const f = fold + wave * sin(phase + t * 17 + h * 1.3), e = mix(s, n, h * cos(f), sin(f)), m = mix(n, s, cos(f), -h * sin(f))
      const u = w * (1 + 0.12 * (wave ? sin(phase * 2 + t * 29 * h) : 0))
      list.push([X(px + e[0] * u), Y(py + rise(e) * u)])
      const seen = m[1] * tiltS + m[2] * tiltC, lit = max(0, m[0] * light[0] + m[1] * light[1] + m[2] * light[2])
      shade.push(seen > 0 ? [c, 0.7 + 0.42 * lit] : [under, 0.68 + 0.14 * lit])
    }
  }
  if (!inside(px, py, 2)) return false
  later(z + pz * 0.5, () => {
    plain()
    if (stalk) line(x, y, x + dir(az, pitch)[0] * stalk, y + rise(dir(az, pitch)) * stalk, 0.4, under, k * 0.9)
    for (const [h, list] of [[0, left], [1, right]]) {
      const body = shade[(steps >> 1) * 2 + h]
      g.fillStyle = tone(body[0], k * body[1])
      g.beginPath()
      g.moveTo(...mid[0])
      for (const p of list) g.lineTo(p[0], p[1])
      for (let i = steps; i >= 0; i--) g.lineTo(mid[i][0], mid[i][1])
      g.fill()
      for (let i = 0; i < steps; i++) {
        const [col, v] = shade[i * 2 + h]
        if (col === body[0] && abs(v - body[1]) < 0.03) continue
        g.fillStyle = tone(col, k * v)
        g.beginPath()
        g.moveTo(...mid[i])
        g.lineTo(...list[i])
        g.lineTo(...list[i + 1])
        g.lineTo(...mid[i + 1])
        g.fill()
      }
    }
    if (ribs) {
      // The midrib, and side ribs that show only as a slight change of tone.
      g.strokeStyle = tone(c, k * 1.3)
      g.globalAlpha = 0.5
      g.lineWidth = 1.3
      g.beginPath()
      g.moveTo(...mid[0])
      for (let i = 1; i < steps; i++) g.lineTo(...mid[i])
      g.stroke()
      g.strokeStyle = tone(c, k * 0.55)
      g.globalAlpha = 0.28
      g.lineWidth = 1
      g.beginPath()
      for (let i = 1; i < steps - 1; i++)
        for (const list of [left, right]) {
          g.moveTo(...mid[i])
          g.lineTo(mid[i][0] * 0.2 + list[i + 1][0] * 0.8, mid[i][1] * 0.2 + list[i + 1][1] * 0.8)
        }
      g.stroke()
      g.globalAlpha = 1
    }
    if (spots)
      for (let i = 0; i < 9; i++) {
        const j = 1 + ((rand() * (steps - 1)) | 0), list = rand() < 0.5 ? left : right, q = rr(0.1, 0.95)
        blot(mid[j][0] * (1 - q) + list[j][0] * q, mid[j][1] * (1 - q) + list[j][1] * q, rr(1, 3.4), rr(1, 3), tone(spots, k))
      }
  })
  return true
}

// ---------------------------------------------------------------- stems, seeds

// An ellipse in pixels.
function blot(px, py, a, b, fill, turn = 0) {
  g.fillStyle = fill
  g.beginPath()
  g.ellipse(px, py, a, b, turn, 0, PI * 2)
  g.fill()
}
// An ellipse in centimetres.
function dot(x, y, a, b, c, k, turn = 0) {
  plain()
  blot(X(x), Y(y), max(1.1, a * kx), max(1.1, b * ky), tone(c, k), turn)
}
// A straight thin stalk.
function line(x, y, x1, y1, w, c, k) {
  plain()
  g.strokeStyle = tone(c, k)
  g.lineWidth = max(1.5, w * kx)
  g.beginPath()
  g.moveTo(X(x), Y(y))
  g.lineTo(X(x1), Y(y1))
  g.stroke()
}
// A point and its heading from upright on a curve through three points.
function along(p, t) {
  const m = 1 - t, [a, c, b] = p
  const dx = 2 * m * (c[0] - a[0]) + 2 * t * (b[0] - c[0]), dy = 2 * m * (c[1] - a[1]) + 2 * t * (b[1] - c[1])
  return [m * m * a[0] + 2 * m * t * c[0] + t * t * b[0], m * m * a[1] + 2 * m * t * c[1] + t * t * b[1], atan2(dx, dy)]
}
// A tapering bent stem, w0 to w1 centimetres thick, lit down its left side.
function twig(p, w0, w1, c, k) {
  plain()
  const n = 8, l = [], r = [], mid = []
  for (let i = 0; i <= n; i++) {
    const [x, y, h] = along(p, i / n), w = max(0.8, ((w0 + (w1 - w0) * (i / n)) * kx) / 2)
    // The heading in pixels, where the two scales differ.
    const q = atan2(sin(h) * kx, cos(h) * ky), u = cos(q) * w, v = sin(q) * w
    l.push([X(x) - u, Y(y) - v])
    r.push([X(x) + u, Y(y) + v])
    mid.push([X(x) - u * 0.1, Y(y) - v * 0.1])
  }
  const fill = (a, b, tint) => {
    g.fillStyle = tint
    g.beginPath()
    for (const q of a) g.lineTo(q[0], q[1])
    for (let i = n; i >= 0; i--) g.lineTo(b[i][0], b[i][1])
    g.fill()
  }
  fill(l, r, tone(c, k * 0.8))
  if (w0 * kx > 2.6) fill(l, mid, tone(c, k * 1.1))
}
// A curve that starts at x, y heading `lean` from upright and bends by
// `bend` more over its length.
const sweep = (x, y, len, lean, bend) => {
  const cx = x + sin(lean) * len * 0.5, cy = y + cos(lean) * len * 0.5
  return [[x, y], [cx, cy], [cx + sin(lean + bend) * len * 0.5, cy + cos(lean + bend) * len * 0.5]]
}
// A blade of grass: up from the root and over.
function blade(p, w, c, k) {
  plain()
  const [[ax, ay], [bx, by], [ex, ey]] = p.map(([x, y]) => [X(x), Y(y)])
  const l = hypot(bx - ax, by - ay) || 1, h = max(0.75, (w * kx) / 2), u = (-(by - ay) / l) * h, v = ((bx - ax) / l) * h
  g.fillStyle = tone(c, k)
  g.beginPath()
  g.moveTo(ax - u, ay - v)
  g.quadraticCurveTo(bx - u, by - v, ex, ey)
  g.quadraticCurveTo(bx + u, by + v, ax + u, ay + v)
  g.fill()
}
// Grass from a root `foot` centimetres across: n blades, tall and long as
// given, thrown out by up to `lean` and bowed by `bow`.
function tuft(n, foot, l0, l1, w0, w1, lean, bow, pal, top = 1.12) {
  for (let i = 0; i < n; i++) {
    const deep = i / n, x = rr(-foot, foot), s = side(), q = rand() ** 0.8 * s
    let len = rr(l0, l1) * (1 - 0.25 * abs(q)), p
    // Shorten a blade that would leave the tile.
    for (let go = 0; go < 6; go++) {
      p = sweep(x, -1.5, len, q * lean, (s * 0.2 + q) * bow * rr(0.5, 1.15))
      if (inside(p[2][0], p[2][1]) && inside(p[1][0], p[1][1])) break
      len *= 0.82
    }
    blade(p, rr(w0, w1), pick(pal), (0.62 + (top - 0.62) * deep) * rr(0.9, 1.08))
  }
}
// A round fruit with one small light on it.
function fruit(x, y, r, c, k, shine = 1.35, long = 1) {
  dot(x, y, r, r * long, c, k * 0.78)
  dot(x - r * 0.12, y + r * 0.14, r * 0.74, r * 0.74 * long, c, k)
  if (r * kx > 2.4) dot(x - r * 0.32, y + r * 0.36, r * 0.24, r * 0.2, c, k * shine)
}

// ---------------------------------------------------------------- grasses

const straw = [[3, 150, 132, 88], [2, 172, 154, 108], [1, 122, 102, 66]]
const turf = [[3, 92, 104, 52], [3, 104, 112, 58], [2, 78, 92, 48], [1, 124, 124, 66]]

// A tuft of rough grass, half of it dead.
function tussock() {
  tuft(120, 6, 12, 34, 0.35, 0.6, 1.0, 1.1, blend(...straw, [3, 82, 90, 48]), 0.85)
  tuft(150, 7, 12, 40, 0.38, 0.75, 1.0, 1.0, blend(...turf, ...turf, [2, 158, 142, 94]))
}
// Long pale grass, dead and leaning, with a few spent heads.
function deadgrass() {
  tuft(120, 7, 20, 46, 0.35, 0.65, 0.85, 1.3, blend(...straw, [2, 104, 88, 58]), 0.9)
  for (let i = 0; i < 11; i++) {
    const p = sweep(rr(-6, 6), -1, rr(34, 54), rr(-0.42, 0.42), rr(-0.5, 0.5)), c = pick(blend(...straw))
    twig(p, 0.32, 0.2, c, rr(0.85, 1.05))
    seedHead(p, rr(5, 9), c, 1.02)
  }
  tuft(80, 8, 14, 44, 0.35, 0.65, 0.95, 1.4, blend(...straw, [1, 116, 116, 62]))
}
// A loose nodding head of dry seed at the end of a stalk.
function seedHead(p, len, c, k, size = 1) {
  const n = 14
  for (let i = 0; i < n; i++) {
    const [x, y, h] = along(p, 1 - (i / n) * (len / 45)), t = i / n, out = side() * rr(0.1, 0.5) * (0.4 + t) * size
    dot(x + cos(h) * out, y - sin(h) * out - 0.2 * t, 0.22 * size, rr(0.4, 0.75) * size, c, k * rr(0.85, 1.12), h + out * 0.7)
  }
}
// Short fine grass with a few bents standing over it.
function fieldgrass() {
  tuft(90, 7, 6, 19, 0.28, 0.42, 0.9, 1.0, blend(...straw, [4, 80, 90, 46]), 0.85)
  for (let i = 0; i < 6; i++) {
    const p = sweep(rr(-6, 6), -1, rr(18, 28), rr(-0.3, 0.3), rr(-0.3, 0.3)), c = pick(blend(...straw))
    twig(p, 0.2, 0.16, c, 0.95)
    seedHead(p, rr(4, 6), c, 1, 0.5)
  }
  tuft(110, 8, 5, 20, 0.28, 0.46, 0.9, 1.0, blend(...turf, [1, 158, 142, 94]))
}
// Dead grass beaten down into a mat, with new blades coming through.
function flattened() {
  const pal = blend(...straw, [2, 108, 94, 62])
  for (let i = 0; i < 230; i++) {
    const t = i / 230, x = rr(-17, 17), room = sqrt(max(0, 1 - (x / 19) ** 2)), y = rr(-1, 8.5) * room * (1 - 0.35 * t)
    const a = side() * rr(0.7, 1.75), p = sweep(x, y, rr(6, 15), a, rr(-0.7, 0.9) * Math.sign(a))
    if (!inside(p[2][0], p[2][1]) || p[2][1] > 13) continue
    blade(p, rr(0.3, 0.55), pick(pal), (0.62 + 0.45 * t) * rr(0.88, 1.1))
  }
  tuft(34, 15, 4, 13, 0.3, 0.45, 0.6, 0.8, blend(...turf))
}
// Soft rush: a dense tuft of round pithy stems, some brown at the tip.
function rush() {
  const pal = blend([4, 74, 92, 52], [3, 88, 104, 58], [2, 64, 80, 48], [2, 132, 116, 70])
  for (let i = 0; i < 150; i++) {
    const t = i / 150, q = rr(-1, 1), len = rr(34, 76) * (1 - 0.18 * abs(q))
    const p = sweep(q * 7 + rr(-2, 2), -1.5, len, q * 0.2 + rr(-0.07, 0.07), q * 0.22 + rr(-0.2, 0.2))
    if (!inside(p[2][0], p[2][1])) continue
    const c = pick(pal), k = (0.62 + 0.46 * t) * rr(0.9, 1.08)
    blade(p, 0.42, c, k)
    if (rand() < 0.3) {
      const [x, y] = along(p, 0.82), [ex, ey] = p[2]
      line(x, y, ex, ey, 0.2, C(146, 118, 70), k)
    }
    // The flower breaks from the side of the stem, short of its tip.
    if (t > 0.45 && rand() < 0.22) {
      const [x, y] = along(p, rr(0.76, 0.84)), s = side()
      for (let j = 0; j < 12; j++) dot(x + s * rr(0, 1.7), y + rr(-1.1, 1.5), 0.24, 0.3, C(112, 80, 48), rr(0.75, 1.15))
    }
  }
}
// Sedge: broad keeled blades, yellowing, with dark spikes.
function sedge() {
  const pal = blend([3, 118, 122, 62], [3, 98, 110, 56], [2, 154, 140, 80], [2, 172, 152, 98])
  tuft(70, 6, 28, 54, 0.5, 0.85, 0.75, 1.2, pal, 0.88)
  for (let i = 0; i < 7; i++) {
    const p = sweep(rr(-4, 4), -1, rr(40, 60), rr(-0.32, 0.32), rr(-0.4, 0.4))
    twig(p, 0.34, 0.24, pal[0], 0.95)
    for (const t of [0.99, 0.9, 0.8]) {
      const [x, y, h] = along(p, t)
      dot(x + (t < 0.95 ? side() * 0.4 : 0), y, 0.42, rr(1.2, 2), C(92, 66, 42), rr(0.85, 1.1), h + rr(-0.3, 0.3))
    }
  }
  tuft(62, 7, 22, 56, 0.5, 0.95, 0.8, 1.2, pal, 1.12)
}
// Common reed going to straw. The wind has set most leaves to one side.
function reed() {
  const pal = blend([3, 138, 132, 76], [3, 112, 118, 66], [3, 168, 150, 98], [1, 124, 102, 66])
  const n = 13
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), z = t * 20 - 10, k = 0.66 + 0.4 * t, tall = rr(118, 188)
    const p = sweep(rr(-17, 17), -2, tall, rr(-0.05, 0.05), rr(-0.02, 0.12)), c = pick(pal)
    later(z, () => twig(p, 0.7, 0.36, c, k))
    for (let y = rr(24, 44), j = i; y < tall * 0.93; y += rr(11, 17), j++) {
      const [x, h] = along(p, y / tall), to = rand() < 0.72 ? 1 : -1
      strap(x, h, z + 0.1, to * rr(0.7, 1.5), rr(0.5, 1.0), rr(20, 34) * (y > tall * 0.8 ? 0.7 : 1), rr(0.8, 1.2), pick(pal), k * rr(0.9, 1.1), {
        curl: rr(0.8, 1.9), twist: rr(-0.9, 0.9), form: (v) => (1 - v ** 2.2) * min(1, 0.6 + v * 4), steps: 6,
      })
    }
    if (rand() < 0.8) later(z + 0.3, () => plume(p[2][0], p[2][1], rr(17, 25), k))
  }
  paintShelf()
}
// The brown plume of a reed, hanging to the lee side.
function plume(x, y, len, k) {
  const pal = blend([2, 140, 120, 98], [2, 154, 134, 110], [1, 118, 98, 84])
  for (let i = 0; i < 84; i++) {
    const t = i / 84, s = rand() < 0.72 ? 1 : -1, sx = x + t * t * 3, sy = y - len * 0.55 + len * t, l = rr(2.4, 5.6) * (0.45 + 0.75 * sin(PI * (0.12 + 0.8 * (1 - t))))
    const p = sweep(sx, sy, l, s * rr(0.15, 0.75), s * rr(0.5, 1.5))
    if (inside(...p[2])) blade(p, 0.34, pick(pal), k * rr(0.85, 1.12))
  }
}

// ---------------------------------------------------------------- weeds

// Stinging nettles: a stand of stems of all heights, the leaves in crossed
// pairs, going yellow and falling from below.
function nettle() {
  const green = blend([5, 84, 104, 54], [4, 96, 114, 58], [3, 72, 92, 50], [2, 112, 122, 62])
  const worn = blend([3, 150, 142, 72], [2, 128, 124, 64], [2, 122, 98, 58])
  const n = 13
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), z = t * 24 - 12, k = 0.7 + 0.38 * t, x = rr(-17, 17) * (0.6 + 0.4 * rand())
    const tall = rr(34, 76) * (1 - 0.012 * abs(x)), p = sweep(x, -2, tall, x * 0.008 + rr(-0.08, 0.08), rr(-0.16, 0.16))
    const stem = pick(blend([3, 96, 104, 58], [2, 112, 92, 62]))
    later(z, () => twig(p, 0.55, 0.3, stem, k))
    let az = rr(0, PI)
    for (let y = tall * rr(0.12, 0.26); y < tall; y += (y > tall * 0.8 ? 0.6 : 1) * rr(4, 6.4)) {
      const u = y / tall, [px, py] = along(p, u), size = (u > 0.86 ? 0.55 : 1) * (1.12 - 0.42 * u)
      az += PI / 2 + rr(-0.25, 0.25)
      for (const turn of [0, PI]) {
        if (rand() > 0.7 + u) continue
        const old = rand() > 0.35 + u * 1.3, len = rr(6.2, 9.4) * size
        leaf('nettle', px, py, z, az + turn + rr(-0.2, 0.2), rr(-0.95, 0.05) + (u > 0.9 ? 0.6 : 0), len, len * rr(0.29, 0.36), pick(old ? worn : green), k * (0.84 + 0.22 * u) * rr(0.92, 1.08), {
          stalk: len * 0.28, stem, edge: rand() < 0.07 ? worn[5] : undefined,
        })
      }
      // Strings of seed hang from the joints.
      if (u > 0.4 && u < 0.93 && rand() < 0.55) {
        const s = side(), q = sweep(px, py, rr(3, 5), s * 1.2, s * 1.3), c = pick(blend([1, 136, 134, 84], [1, 116, 112, 70]))
        later(z + 2, () => {
          for (let j = 0; j < 9; j++) {
            const [a, b] = along(q, j / 8)
            dot(a + rr(-0.2, 0.2), b, 0.26, 0.32, c, k * rr(0.8, 1.1))
          }
        })
      }
    }
  }
  paintShelf()
}
// Broad dock: long leaves from the root, blotched red and yellow, and rusty
// stalks of seed.
function dock() {
  const green = blend([4, 98, 112, 58], [3, 84, 102, 54], [2, 122, 126, 66]), old = blend([2, 138, 86, 54], [2, 150, 132, 70], [1, 116, 76, 48])
  const rust = blend([3, 116, 76, 54], [2, 134, 92, 64], [2, 96, 62, 46], [1, 146, 108, 76])
  for (const [x, lean, tall, z] of [[-3, -0.1, 62, -3], [2, 0.04, 80, 0], [5, 0.2, 50, 3]]) {
    const p = sweep(x, -1, tall, lean, rr(-0.12, 0.12)), k = 0.95 + z * 0.02
    later(z, () => twig(p, 0.9, 0.35, rust[0], k * 0.95))
    for (let t = 0.36; t < 1; t += 0.052) {
      const [px, py, h] = along(p, t), s = side(), l = t > 0.88 ? 2 : rr(5, 13) * (1.25 - t), q = sweep(px, py, l, h + s * rr(0.4, 0.75), -s * 0.3)
      later(z + rr(-1, 1), () => {
        if (l > 2.5) twig(q, 0.3, 0.2, rust[0], k * 0.85)
        // The seed stands in rings with bare stalk between.
        for (let j = 0; j <= l; j += 1.5) {
          const [a, b] = along(q, j / l)
          for (let m = 0; m < 9; m++) dot(a + rr(-0.75, 0.75), b + rr(-0.65, 0.65), rr(0.2, 0.32), rr(0.24, 0.42), pick(rust), k * rr(0.75, 1.2), rr(-0.6, 0.6))
        }
      })
    }
  }
  for (let i = 0; i < 13; i++) {
    const az = (i / 13) * PI * 2 + rr(-0.25, 0.25), withered = rand() < 0.3, len = rr(17, 27), z = cos(az) * 8
    strap(rr(-2, 2), 0.5, z, az, rr(0.45, 1.15), len, len * rr(0.15, 0.2), pick(withered ? old : green), 0.88 + 0.14 * cos(az), {
      curl: rr(0.9, 1.7), wave: 0.3, form: (v) => oval(0.82, 0.75)(v), ribs: 1, stalk: rr(3, 7), under: C(128, 134, 84), spots: rand() < 0.7 ? rust[0] : null,
    })
  }
  for (const [y, az] of [[20, 1.2], [29, -1.4], [38, 1.7]]) {
    const len = rr(9, 14)
    strap(rr(-1, 3), y, 2, az, 0.2, len, len * 0.14, pick(old), 0.95, { curl: 1.4, wave: 0.3, ribs: 1 })
  }
  paintShelf()
}
// Spear thistle after seeding: grey-green spined leaves, brown empty heads
// and a little down still caught in them.
function thistle() {
  const green = blend([3, 98, 108, 72], [3, 112, 120, 82], [2, 128, 122, 80]), dry = blend([2, 146, 126, 86], [2, 118, 98, 66], [1, 134, 114, 74])
  const stem = C(116, 110, 76), p = sweep(-1, -1, 74, 0.02, 0.08)
  later(0, () => twig(p, 1.1, 0.5, stem, 1))
  const arms = [[p, 1]]
  for (let i = 0; i < 6; i++) {
    const [x, y, h] = along(p, 0.42 + i * 0.09), s = i % 2 ? 1 : -1, q = sweep(x, y, rr(15, 28) * (1.2 - i * 0.1), h + s * rr(0.4, 0.75), -s * rr(0.2, 0.5)), z = rr(-3, 3)
    later(z, () => twig(q, 0.5, 0.34, stem, 0.92))
    arms.push([q, 0])
  }
  const spined = (x, y, z, az, pitch, len, pal, k) => {
    // The leaf bends, so it is painted as a near half and a hanging half.
    const c = pick(pal)
    leaf('spear', x, y, z, az, pitch, len, len * 0.29, c, k, { fold: 0.5, roll: rr(-0.7, 0.7), under: C(146, 148, 116) })
  }
  for (let y = 5; y < 68; y += rr(2.2, 3.6)) {
    const [x, h] = along(p, y / 74), az = y * 2.4 + rr(-0.4, 0.4)
    spined(x, h, cos(az) * 3, az, rr(-0.5, 0.5), rr(9, 16) * (1.15 - y / 90), y < 30 && rand() < 0.5 ? dry : green, 0.95 + 0.1 * cos(az))
  }
  for (const [q] of arms.slice(1)) for (const t of [0.35, 0.6, 0.8]) {
    const [x, y] = along(q, t)
    spined(x, y, 1, rr(0, 6), rr(-0.4, 0.4), rr(4, 7), rand() < 0.4 ? dry : green, 1)
  }
  for (let i = 0; i < 7; i++) {
    const az = i * 0.9 + rr(-0.2, 0.2)
    spined(0, 1.5 + i * 0.8, cos(az) * 6, az, rr(0.35, 0.9), rr(10, 17), rand() < 0.35 ? dry : green, 0.86 + 0.14 * cos(az))
  }
  for (const [q] of arms) {
    const [x, y, h] = q[2].concat(along(q, 1)[2])
    later(6, () => thistleHead(x, y, h, dry))
  }
  paintShelf()
}
function thistleHead(x, y, h, dry) {
  const r = rr(1.1, 1.5), down = rand() < 0.55
  if (down) for (let i = 0; i < 26; i++) blade(sweep(x, y + 1, rr(1.6, 3.2), h + rr(-0.9, 0.9), rr(-0.5, 0.5)), 0.24, C(188, 178, 154), rr(0.8, 1.08))
  dot(x, y + 0.5, r, r * 1.15, dry[2], 0.8, h)
  for (let i = 0; i < 26; i++) {
    const a = rr(-1.7, 1.7), d = rr(0.3, 1), px = x + sin(a) * r * d, py = y + 0.3 + rr(-0.9, 1) * r * (1 - d * 0.5)
    blade(sweep(px, py, rr(0.7, 1.2), a * 0.9, 0.2), 0.24, pick(dry), rr(0.8, 1.2))
  }
}
// Teasel, dead and brown, holding its spined heads up through the winter.
function teasel() {
  const pal = blend([3, 138, 118, 86], [2, 156, 136, 100], [2, 112, 92, 68]), stem = C(136, 118, 84)
  const p = sweep(-2, -1, 122, 0.0, 0.06), ends = [[p, 1]]
  later(0, () => twig(p, 1.2, 0.6, stem, 0.98))
  const q2 = sweep(7, -1, 78, 0.16, -0.12)
  later(-3, () => twig(q2, 0.9, 0.5, stem, 0.82))
  ends.push([q2, 0.85])
  for (const [t, z] of [[0.45, -2], [0.62, 2], [0.78, -1]])
    for (const s of [-1, 1]) {
      if (rand() < 0.12) continue
      const [x, y, h] = along(p, t), q = sweep(x, y, rr(24, 42) * (1.3 - t * 0.6), h + s * rr(0.5, 0.8), -s * rr(0.4, 0.75))
      later(z, () => twig(q, 0.55, 0.42, stem, 0.9 + z * 0.03))
      ends.push([q, 0.92 + z * 0.03])
      // The joined leaves at each joint have withered and hang.
      strap(x, y, z + 1, s * rr(0.8, 1.6), rr(-0.2, 0.3), rr(11, 19), rr(1.1, 1.8), pick(pal), 0.9, { curl: rr(1.2, 2.2), wave: 0.5, twist: rr(-1.5, 1.5) })
    }
  for (let i = 0; i < 10; i++) {
    const [x, y] = along(p, 0.03 + i * 0.034), az = i * 2.2
    strap(x, y, cos(az) * 4, az, rr(-0.2, 0.7), rr(11, 21), rr(1.2, 2.2), pick(pal), 0.85 + 0.12 * cos(az), { curl: rr(1.2, 2.4), wave: 0.5, twist: rr(-1.6, 1.6) })
  }
  for (const [q, k] of ends) later(8, () => {
    const [x, y, h] = q[2].concat(along(q, 1)[2]), l = rr(2.6, 3.7), w = rr(1.5, 1.9)
    // Long bracts curve up past the head from below it.
    for (let i = 0; i < 9; i++) {
      const s = side()
      blade(sweep(x, y, rr(5, 9.5), h + s * rr(0.7, 1.35), -s * rr(0.8, 1.3)), 0.26, pick(pal), k * rr(0.8, 1.05))
    }
    dot(x + sin(h) * l, y + l, w, l, pal[6], k * 0.8, h)
    for (let i = 0; i < 90; i++) {
      const a = rr(-1, 1), v = rr(-1, 1), e = sqrt(max(0, 1 - v * v))
      blade(sweep(x + sin(h) * l + a * w * e, y + l + v * l * 0.95, rr(0.7, 1.4), a * 0.9 + h, 0), 0.24, pick(pal), k * (1 - 0.22 * a) * rr(0.8, 1.2))
    }
  })
  paintShelf()
}
// Burdock: a branched brown stalk hung with burrs over great limp leaves.
function burdock() {
  const green = blend([3, 104, 116, 62], [2, 90, 104, 56], [2, 132, 130, 70]), old = blend([2, 150, 132, 74], [2, 126, 98, 58])
  const stem = C(116, 86, 60), burr = blend([2, 126, 94, 62], [2, 104, 74, 50], [1, 146, 114, 78])
  const heart = (v) => (v < 0.12 ? 0.55 + v * 3 : cos(((v - 0.12) / 0.88) * PI * 0.5) ** 0.72 * 0.98)
  const p = sweep(1, -1, 80, 0.02, -0.12), arms = [p]
  later(1, () => twig(p, 1.3, 0.5, stem, 0.95))
  for (let i = 0; i < 7; i++) {
    const [x, y, h] = along(p, 0.36 + i * 0.085), s = i % 2 ? 1 : -1, z = rr(-4, 4), q = sweep(x, y, rr(17, 31) * (1.2 - i * 0.1), h + s * rr(0.5, 0.85), -s * rr(0.1, 0.6))
    later(z, () => twig(q, 0.6, 0.35, stem, 0.9))
    arms.push(q)
    if (rand() < 0.7) strap(x, y, z + 1, s * rr(0.6, 1.5), -0.1, rr(8, 13), rr(2.4, 3.6), pick(rand() < 0.5 ? old : green), 0.95, { curl: 1.3, form: heart, wave: 0.3, ribs: 1, stalk: 2 })
  }
  for (const q of arms) for (const t of [0.5, 0.68, 0.84, 0.97, 1]) {
    if (rand() < 0.22) continue
    const [x, y] = along(q, t), a = x + rr(-1.4, 1.4), b = y + rr(-0.4, 1.6), r = rr(0.95, 1.35), k = rr(0.88, 1.06)
    if (inside(a, b, 12)) later(6, () => {
      for (let i = 0; i < 20; i++) blade(sweep(a, b, r * rr(1.1, 1.55), rr(0, 6.28), 0.3), 0.2, pick(burr), k * 0.95)
      dot(a, b, r * 0.86, r * 0.86, burr[2], k * 0.85)
      for (let i = 0; i < 11; i++) dot(a + rr(-0.6, 0.6) * r, b + rr(-0.5, 0.7) * r, 0.16, 0.22, pick(burr), k * rr(0.9, 1.25))
    })
  }
  for (let i = 0; i < 7; i++) {
    const az = i * 0.9 + 0.4 + rr(-0.2, 0.2), len = rr(14, 23), fade = rand() < 0.4
    strap(0, 1 + i * 1.6, cos(az) * 9 - 2, az, rr(0.55, 1.05), len, len * rr(0.3, 0.38), pick(fade ? old : green), 0.88 + 0.14 * cos(az), {
      curl: rr(1.1, 1.9), form: heart, wave: 0.35, ribs: 1, stalk: rr(5, 11), under: C(150, 152, 118), spots: burr[2], steps: 11,
    })
  }
  paintShelf()
}
// Common mallow, sprawling, its leaves spotted with rust.
function mallow() {
  const green = blend([4, 96, 114, 62], [3, 84, 102, 56], [2, 116, 126, 68]), old = blend([2, 156, 142, 74], [1, 132, 96, 58]), stem = C(110, 104, 66)
  let last
  for (let i = 0; i < 9; i++) {
    const t = i / 8, z = t * 14 - 7, k = 0.66 + 0.4 * t, a = rr(-1, 1), p = sweep(a * 5, -1, rr(20, 42), a * 0.75, -a * rr(0, 0.6))
    last = p
    later(z, () => twig(p, 0.5, 0.3, stem, k))
    for (let u = 0.12; u <= 1; u += rr(0.07, 0.12)) {
      const [x, y] = along(p, min(1, u)), az = rr(0, 6.28), len = rr(3.4, 5.8) * (1.1 - 0.4 * u), worn = rand() < 0.2
      leaf('mallow', x, y, z, az, rr(-0.5, 0.35), len, len * 0.58, pick(worn ? old : green), k * rr(0.92, 1.1), {
        stalk: rr(2.5, 6) * (1.2 - 0.6 * u), stem, fold: rr(0.1, 0.35), edge: rand() < 0.1 ? old[2] : undefined, under: C(126, 136, 90),
      })
      if (rand() < 0.4) later(z + 4, () => {
        for (let j = 0; j < 3; j++) dot(x + rr(-0.8, 0.8), y + rr(0, 1), 0.45, 0.4, pick(blend([2, 122, 116, 74], [1, 126, 96, 60])), k)
      })
    }
  }
  // One late flower, on the last of the stems.
  const [fx, fy] = along(last, 0.8)
  later(9, () => {
    line(fx, fy, fx + 1.2, fy + 2.2, 0.16, stem, 1)
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * 6.28 + 0.3
      dot(fx + 1.3 + sin(a) * 0.8, fy + 2.6 + cos(a) * 0.62, 0.55, 0.5, C(158, 118, 142), i % 2 ? 0.9 : 1)
    }
    dot(fx + 1.3, fy + 2.6, 0.26, 0.24, C(122, 82, 108), 1)
  })
  paintShelf()
}
// Hemlock and cow parsley, dead: hollow stalks and the ribs of the umbels.
function umbel() {
  const pal = blend([3, 170, 152, 114], [2, 152, 132, 96], [1, 134, 114, 84]), seeds = blend([2, 140, 116, 80], [1, 122, 98, 68])
  const head = (x, y, h, size, k) => {
    const n = 9 + ((rand() * 5) | 0)
    for (let i = 0; i < n; i++) {
      const u = (i + rr(0.1, 0.9)) / n - 0.5, a = h * 0.6 + u * 2.9, p = sweep(x, y, size * (0.72 + 0.55 * abs(u)) * rr(0.9, 1.08), a, -(a - h * 0.6) * 0.18)
      if (!inside(p[2][0], p[2][1], 7)) continue
      twig(p, 0.18, 0.16, pick(pal), k * rr(0.9, 1.1))
      // Small rays at the end, most of the seed gone.
      for (let j = 0; j < 5; j++) {
        const q = sweep(p[2][0], p[2][1], rr(0.7, 1.4), a * 0.6 + rr(-1, 1), 0)
        blade(q, 0.2, pick(pal), k * rr(0.85, 1.1))
        if (rand() < 0.55) dot(q[2][0], q[2][1], 0.2, 0.26, pick(seeds), k)
      }
    }
  }
  for (const [x, lean, tall, k] of [[-5, -0.09, 84, 0.86], [7, 0.1, 74, 0.9], [2, 0.03, 112, 1.02], [-9, -0.05, 52, 0.96]]) {
    const p = sweep(x, -1, tall, lean, rr(-0.1, 0.1))
    twig(p, 0.95, 0.4, pick(pal), k)
    for (const t of [0.4, 0.52, 0.64, 0.76, 0.87]) {
      if (rand() < 0.15) continue
      const [px, py, h] = along(p, t), s = side(), q = sweep(px, py, rr(10, 20) * (1.35 - t * 0.6), h + s * rr(0.35, 0.65), -s * rr(0.1, 0.5))
      twig(q, 0.4, 0.26, pick(pal), k * 0.95)
      dot(px, py, 0.55, 0.4, pal[4], k * 0.85)
      head(q[2][0], q[2][1], along(q, 1)[2] * 0.6, rr(3, 4.8), k)
    }
    head(p[2][0], p[2][1], 0, rr(4.4, 6), k)
  }
  // Shrivelled leaves and grass about the foot.
  for (let i = 0; i < 60; i++) blade(sweep(rr(-13, 13), -1, rr(6, 20), rr(-0.8, 0.8), rr(-1.2, 1.2)), 0.42, pick(i % 3 ? pal : blend(...turf)), 0.66 + (i / 60) * 0.36)
}
// Ragwort nearly over: ragged leaves, grey seed and a few late flowers.
function ragwort() {
  const green = blend([3, 88, 104, 58], [3, 76, 92, 52], [2, 116, 118, 66]), old = blend([2, 140, 122, 70], [1, 112, 82, 54]), stem = C(106, 82, 58)
  for (const [x, lean, tall, z, k] of [[-5, -0.14, 44, -3, 0.74], [5, 0.16, 50, -2, 0.8], [0, 0.03, 62, 0, 0.98], [-2, -0.24, 36, 3, 1]]) {
    const p = sweep(x, -1, tall * 0.9, lean, rr(-0.12, 0.12))
    later(z, () => twig(p, 0.55, 0.34, stem, k))
    for (let u = 0.04; u < 0.92; u += 0.045) {
      const [px, py] = along(p, u), az = u * 57 + rr(-0.4, 0.4), len = rr(6.5, 10.5) * (1.15 - 0.72 * u)
      leaf('ragged', px, py, z + cos(az), az, rr(-0.5, 0.5), len, len * 0.24, pick(u < 0.35 && rand() < 0.6 ? old : green), k * rr(0.9, 1.1), { stalk: 0.6 })
    }
    const [tx, ty, h] = p[2].concat(along(p, 1)[2])
    for (let i = 0; i < 15; i++) {
      const a = rr(-1.15, 1.15), q = sweep(tx, ty - rr(2, 7), (4 + rr(0, 1.5)) / cos(a * 0.8), h + a, -a * 0.35), late = rand() < 0.2
      later(z + 4 + rr(-1, 1), () => {
        twig(q, 0.2, 0.16, stem, k * 0.95)
        const [ex, ey] = q[2]
        if (!inside(ex, ey, 9)) return
        if (late) {
          for (let j = 0; j < 9; j++) dot(ex + sin(j * 0.7) * 0.62, ey + cos(j * 0.7) * 0.36, 0.3, 0.17, C(196, 162, 48), k * rr(0.88, 1.06), j * 0.7)
          dot(ex, ey, 0.36, 0.24, C(158, 118, 40), k)
        } else {
          dot(ex, ey - 0.35, 0.3, 0.42, C(104, 86, 56), k)
          const c = rand() < 0.5 ? C(174, 164, 140) : C(150, 132, 100)
          for (let j = 0; j < 7; j++) blade(sweep(ex, ey - 0.2, rr(0.6, 1.1), rr(-1.1, 1.1), 0), 0.2, c, k * rr(0.88, 1.06))
        }
      })
    }
  }
  paintShelf()
}
// Small weeds of trodden ground: groundsel, shepherd's purse, knotgrass and
// chickweed, a hand high.
function weeds() {
  const green = blend([4, 92, 110, 56], [3, 80, 98, 50], [3, 108, 122, 62], [1, 142, 134, 72]), stem = C(112, 104, 64), pale = C(178, 170, 144)
  // Knotgrass, flat and wiry.
  for (let i = 0; i < 12; i++) {
    const s = i % 2 ? 1 : -1, z = rr(-6, 2), k = 0.78 + 0.03 * (z + 6), p = sweep(rr(-7, 7), -0.3, rr(6, 13), s * rr(0.3, 1.25), s * rr(-0.2, 0.7))
    later(z, () => twig(p, 0.18, 0.14, stem, k))
    for (let u = 0.1; u <= 1; u += 0.085) {
      const [x, y] = along(p, u)
      leaf('plain', x, y, z + 0.1, rr(0, 6.28), rr(0, 0.9), rr(1.2, 2.2), 0.34, pick(green), k * rr(0.9, 1.12))
    }
  }
  // Groundsel, with a tuft or two of white seed.
  for (const [x, tall, lean, z] of [[-8, 19, -0.2, 1], [4, 25, 0.1, 0], [11, 15, 0.3, 3], [-2, 14, -0.1, 4]]) {
    const p = sweep(x, -0.5, tall, lean, rr(-0.2, 0.2)), k = 0.9 + z * 0.03
    later(z, () => twig(p, 0.32, 0.2, stem, k))
    for (let u = 0.06; u < 1; u += 0.066) {
      const [px, py] = along(p, u), az = u * 48
      leaf('ragged', px, py, z + cos(az), az, rr(-0.3, 0.6), rr(3, 4.8) * (1.2 - 0.6 * u), 0.85, pick(green), k * rr(0.9, 1.12))
    }
    const [tx, ty] = p[2]
    for (let i = 0; i < 6; i++) {
      const q = sweep(tx, ty - rr(0, 3), rr(1.4, 3.4), rr(-0.9, 0.9), rr(0, 1)), gone = rand() < 0.4
      later(z + 3, () => {
        twig(q, 0.16, 0.14, stem, k)
        if (gone) dot(...q[2], 0.42, 0.34, pale, k * rr(0.85, 1))
        else {
          dot(q[2][0], q[2][1], 0.22, 0.42, green[1], k)
          dot(q[2][0], q[2][1] + 0.4, 0.2, 0.12, C(186, 158, 62), k)
        }
      })
    }
  }
  // Shepherd's purse gone to seed, thin as wire.
  for (const [x, tall, lean] of [[-3, 30, -0.06], [8, 27, 0.14], [-12, 23, -0.16]]) {
    const p = sweep(x, -0.5, tall, lean, rr(-0.1, 0.1))
    later(5, () => twig(p, 0.22, 0.16, C(138, 128, 80), 0.98))
    for (let u = 0.4; u < 1; u += rr(0.02, 0.055)) {
      const [px, py] = along(p, u), s = side(), l = rr(0.7, 1.6) * (1.3 - u * 0.6)
      later(5.1, () => {
        line(px, py, px + s * l, py + l * 0.5, 0.12, stem, 1)
        dot(px + s * l, py + l * 0.6, 0.2, 0.2, C(140, 134, 82), rr(0.8, 1.1))
      })
    }
    for (let i = 0; i < 7; i++) leaf('ragged', x, 0.6, 4, i * 0.9, rr(0.05, 0.5), rr(3.5, 6), 0.75, pick(green), 0.98)
  }
  paintShelf()
}
// Bracken turned: one tall frond and the side of another, the pinnae in
// pairs, brown at the tips and green last at the heart.
function bracken() {
  const pal = blend([4, 136, 106, 68], [3, 154, 124, 80], [2, 112, 84, 58], [2, 146, 134, 76], [2, 114, 118, 66])
  const frond = (x, tall, lean, bend, k, wide) => {
    const p = sweep(x, -1, tall, lean, bend)
    twig(p, 0.55, 0.2, C(128, 94, 56), k * 0.95)
    const n = 13
    for (let i = 0; i < n; i++) {
      const t = 0.34 + (i / n) * 0.65, reach = wide * (1.02 - (i / n) ** 1.15) + 1.2
      for (const s of [-1, 1]) {
        const [px, py, h] = along(p, min(1, t + (s > 0 ? 0.012 : 0))), a = h + s * rr(0.98, 1.32), len = reach * rr(0.8, 1.05)
        const q = sweep(px, py, len, a, s * rr(-0.1, 0.45))
        if (inside(q[2][0], q[2][1], 6)) pinna(q, len, pick(pal), k * rr(0.84, 1.12))
      }
    }
  }
  frond(-4, 58, -0.12, -0.3, 0.7, 13)
  frond(3, 73, 0.05, 0.22, 1, 14)
}
// A side branch of bracken: a comb of small leaflets down both sides.
function pinna(q, len, c, k) {
  plain()
  const n = max(4, round(len * 1.05))
  for (const s of [-1, 1]) {
    g.fillStyle = tone(c, k * (s < 0 ? 1.06 : 0.86))
    g.beginPath()
    g.moveTo(X(q[0][0]), Y(q[0][1]))
    for (let i = 0; i < n; i++) {
      const u = (i + 0.3) / n, [x, y, h] = along(q, u), [ex, ey] = along(q, min(1, u + 0.72 / n)), l = (0.2 + 0.85 * (1 - u)) * min(2.4, len * 0.2), a = h + s * rr(0.95, 1.25)
      g.lineTo(X(x), Y(y))
      g.lineTo(X(x + sin(a) * l * 0.8 - sin(h) * 0.16), Y(y + cos(a) * l * 0.8 - cos(h) * 0.16))
      g.lineTo(X(x + sin(a) * l + sin(h) * 0.22), Y(y + cos(a) * l + cos(h) * 0.22))
      g.lineTo(X(ex), Y(ey))
    }
    g.lineTo(X(q[2][0]), Y(q[2][1]))
    g.fill()
  }
}
// Toadstools in a cluster, a finger or two high, in wet leaves.
function fungi() {
  const cap = blend([2, 142, 106, 66], [2, 122, 86, 54], [1, 162, 128, 84]), stalk = C(186, 170, 136)
  const litter = blend([2, 116, 82, 50], [2, 142, 108, 62], [1, 96, 70, 46], [1, 92, 100, 52])
  const one = (x, tall, r, lean, k) => {
    const p = sweep(x, -0.5, tall, lean, -lean * 0.8), [cx, cy] = p[2], c = pick(cap), a = r * kx, b = r * ky * rr(0.42, 0.58)
    twig(p, r * 0.34, r * 0.26, stalk, k * 0.92)
    plain()
    // The gills show under the rim, then the cap over them.
    blot(X(cx), Y(cy), a * 0.94, b * 0.3, tone(C(134, 108, 78), k * 0.72))
    g.fillStyle = tone(c, k * 0.82)
    g.beginPath()
    g.moveTo(X(cx) - a, Y(cy))
    g.bezierCurveTo(X(cx) - a * 0.85, Y(cy) - b * 1.25, X(cx) + a * 0.85, Y(cy) - b * 1.25, X(cx) + a, Y(cy))
    g.quadraticCurveTo(X(cx), Y(cy) + b * 0.42, X(cx) - a, Y(cy))
    g.fill()
    g.fillStyle = tone(c, k * 1.02)
    g.beginPath()
    g.ellipse(X(cx) - a * 0.16, Y(cy) - b * 0.44, a * 0.62, b * 0.36, -0.12, 0, PI * 2)
    g.fill()
    blot(X(cx) - a * 0.2, Y(cy) - b * 0.58, a * 0.24, b * 0.13, tone(c, k * 1.18), -0.12)
  }
  for (const [x, tall, r, lean, k] of [[-3.6, 7.6, 1.9, -0.14, 0.72], [3.2, 6.8, 1.7, 0.2, 0.76], [0.2, 9.4, 2.7, 0.05, 0.92], [-5.4, 4.4, 1.5, -0.3, 0.92], [4.6, 5.2, 2.1, 0.24, 0.98], [-1.7, 5, 1.7, -0.08, 1.02], [1.8, 3.2, 1.1, 0.1, 1.04], [7.2, 2.6, 0.9, 0.3, 1]]) one(x, tall, r, lean, k)
  for (let i = 0; i < 26; i++) leaf(pick(['elm', 'oak', 'plain']), rr(-8.5, 7), rr(-0.4, 0.7), i, rr(0, 6.28), rr(-0.1, 0.45), rr(2.6, 4.4), rr(0.8, 1.3), pick(litter), rr(0.75, 1.05))
  paintShelf()
  for (let i = 0; i < 26; i++) blade(sweep(rr(-9, 9), -0.5, rr(2, 7), rr(-0.7, 0.7), rr(-0.8, 0.8)), 0.24, pick(blend(...turf, ...straw)), rr(0.8, 1.05))
}

// ---------------------------------------------------------------- on the ground

// Broad plantain, trodden and slug-eaten, with its brown spikes lying out.
function plantain() {
  const green = blend([4, 98, 116, 60], [3, 86, 106, 56], [2, 116, 128, 68]), old = blend([2, 148, 136, 74], [1, 126, 94, 56])
  const blunt = (v) => oval(0.9, 0.62)(v)
  for (let i = 0; i < 15; i++) {
    const t = i / 14, az = i * 2.4 + rr(-0.3, 0.3), len = (10.5 - 5 * t) * rr(0.85, 1.12)
    strap(sin(az) * 0.6, -cos(az) * 0.6, i, az, 0.12 + 0.4 * t, len, len * rr(0.26, 0.33), pick(rand() < 0.22 ? old : green), 0.76 + 0.3 * t, {
      form: blunt, stalk: rr(2, 4) * (1 - 0.5 * t), curl: rr(0.1, 0.5), wave: 0.12, spots: rand() < 0.5 ? old[2] : null, fold: 0.16, steps: 13,
    })
    // Ribs run the length of the leaf.
    const s = [sin(az), -cos(az)], c = tone(green[0], (0.76 + 0.3 * t) * 0.72)
    later(i + 0.5, () => {
      plain()
      g.strokeStyle = c
      g.globalAlpha = 0.3
      g.lineWidth = 1.1
      g.beginPath()
      for (const u of [-0.16, 0, 0.16]) {
        g.moveTo(X(s[0] * 3.2), Y(s[1] * 3.2))
        g.quadraticCurveTo(X(s[0] * (3 + len * 0.45) + s[1] * u * len), Y(s[1] * (3 + len * 0.45) - s[0] * u * len), X(s[0] * (2.6 + len * 0.82)), Y(s[1] * (2.6 + len * 0.82)))
      }
      g.stroke()
      g.globalAlpha = 1
    })
  }
  for (const a of [0.6, 2.5, 4.4]) later(20, () => {
    const p = sweep(0, 0, rr(11, 14), a, rr(-0.5, 0.5))
    twig(p, 0.22, 0.2, C(136, 122, 74), 1)
    for (let t = 0.5; t <= 1; t += 0.035) {
      const [x, y] = along(p, t)
      dot(x + rr(-0.1, 0.1), y, 0.3, 0.3, C(112, 86, 54), rr(0.8, 1.15))
    }
  })
  paintShelf()
}
// Dandelion leaves, out of flower.
function dandelion() {
  const green = blend([4, 94, 116, 56], [3, 82, 104, 52], [2, 114, 128, 64]), old = blend([2, 152, 138, 72], [1, 128, 96, 58])
  for (let i = 0; i < 22; i++) {
    const t = i / 21, az = i * 2.4 + rr(-0.3, 0.3), len = (12.5 - 6 * t) * rr(0.85, 1.1)
    leaf('ragged', sin(az) * 0.4, -cos(az) * 0.4, i * 3, az, 0.1 + 0.45 * t, len, len * rr(0.13, 0.17), pick(rand() < 0.16 ? old : green), 0.76 + 0.32 * t, { fold: 0.3, roll: rr(-0.3, 0.3), edge: rand() < 0.15 ? old[2] : undefined })
    const s = [sin(az), -cos(az)]
    later(i * 3 + len * 0.5 + 0.01, () => {
      g.globalAlpha = 0.5
      line(s[0] * 0.6, s[1] * 0.6, s[0] * len * 0.8, s[1] * len * 0.8, 0.1, C(140, 138, 92), 0.95)
      g.globalAlpha = 1
    })
  }
  later(90, () => twig(sweep(0, 0, 9, 1.1, 0.5), 0.3, 0.26, C(142, 122, 84), 1))
  later(91, () => dot(8.2, 1.2, 0.6, 0.6, C(150, 130, 92), 1))
  paintShelf()
}
// Clover in a low open patch.
function clover() {
  const green = blend([4, 84, 108, 54], [3, 74, 96, 50], [2, 100, 120, 60], [1, 140, 134, 72])
  const spot = () => {
    const a = rr(0, 6.28), d = sqrt(rand()) * (22 + 7 * sin(a * 3 + 1) * cos(a * 2))
    return [cos(a) * d, sin(a) * d]
  }
  for (let i = 0; i < 90; i++) {
    const [x, y] = spot()
    blade(sweep(x, y, rr(2, 6), rr(0, 6.28), rr(-0.6, 0.6)), 0.4, pick(blend(...turf, ...straw)), 0.75)
  }
  for (let i = 0; i < 250; i++) {
    const [x, y] = spot(), t = i / 250, turn = rr(0, 6.28), r = rr(0.62, 1.05), c = pick(green), k = (0.62 + 0.46 * t) * rr(0.92, 1.08)
    if (!inside(x, y, 14)) continue
    for (let j = 0; j < 3; j++) {
      const a = turn + (j * PI * 2) / 3
      dot(x + sin(a) * r, y + cos(a) * r, r * 0.92, r * 0.92, c, k * (0.94 + 0.12 * cos(a + 0.4)))
      if (t > 0.6) dot(x + sin(a) * r * 1.05, y + cos(a) * r * 1.05, r * 0.42, r * 0.3, c, k * 1.13, a)
    }
  }
  for (const [x, y] of [[-9, 6], [12, -8], [3, 15]]) for (let i = 0; i < 16; i++) dot(x + rr(-0.7, 0.7), y + rr(-0.7, 0.7), 0.32, 0.32, pick(blend([1, 176, 166, 142], [1, 142, 112, 80])), rr(0.85, 1.05))
}
// Fallen leaves, blown together in places and scattered between.
function litter(kinds, pal, n) {
  const drifts = Array.from({ length: 5 }, () => [rr(-22, 22), rr(-22, 22), rr(6, 15)])
  for (let i = 0; i < n; i++) {
    const t = i / n, a = rr(0, 6.28), [dx, dy, wide] = i % 3 ? drifts[i % 5] : [0, 0, 39], d = sqrt(rand()) * wide, x = dx + cos(a) * d, y = dy + sin(a) * d
    const [name, l0, l1, w] = pick(kinds), len = rr(l0, l1), c = pick(pal), k = (0.76 + 0.3 * t) * rr(0.88, 1.1)
    const az = rr(0, 6.28), s = dir(az, 0)
    // A dark edge beneath where it lies over others.
    later(i, () => {
      g.globalAlpha = 0.4
      lamina(name, x + 0.5, y - 0.45, s, across(az), len, len * w, 0, C(58, 44, 34), 0.8)
      g.globalAlpha = 1
    })
    leaf(name, x, y, i + 0.5 - cos(az) * len * 0.5, az, rr(-0.5, 0.5), len, len * w, c, k, { fold: rr(-0.5, 0.7), roll: rr(-0.6, 0.6), under: C(c.r * 0.96 + 8, c.g + 6, c.b + 14) })
    if (rand() < 0.6) later(i + 0.6, () => line(x, y, x - s[0] * 1.6, y + s[2] * 1.6, 0.14, C(108, 80, 52), k))
  }
  paintShelf()
}
const leaves = () => litter([['oak', 6.5, 10.5, 0.33], ['oak', 6, 9, 0.35], ['plain', 5, 8, 0.31], ['elm', 5, 8, 0.33]], blend([4, 132, 98, 62], [3, 112, 82, 54], [3, 150, 118, 76], [2, 152, 124, 68], [2, 92, 70, 50], [1, 124, 116, 64]), 78)
const yellowleaves = () => litter([['elm', 5, 8, 0.34], ['elm', 4.5, 7, 0.34], ['lance', 6, 9, 0.16]], blend([4, 166, 146, 74], [3, 148, 126, 66], [2, 176, 160, 94], [2, 126, 100, 60], [2, 130, 128, 68]), 74)

// ---------------------------------------------------------------- climbers and shrubs

// Ivy climbing: shoots of different reach, the leaves held out from the wall.
function ivy() {
  const green = blend([5, 62, 84, 50], [4, 72, 94, 54], [2, 86, 106, 60], [1, 52, 72, 46]), young = blend([1, 104, 122, 66], [1, 112, 108, 64]), stem = C(98, 82, 60)
  const shoots = [[-14, 58, -0.06], [-8, 38, -0.2], [-3, 74, 0.0], [3, 50, 0.1], [9, 66, 0.07], [14, 34, 0.16], [0, 28, -0.1], [-17, 26, -0.1], [18, 48, 0.02]]
  for (const [x, tall, lean] of shoots) {
    const p = sweep(x * 0.75, -1, tall, lean, rr(-0.25, 0.25))
    later(-5, () => twig(p, 0.5, 0.2, stem, 0.8))
    for (let y = 1; y < tall; y += rr(1.3, 2.2)) {
      const u = y / tall, [px, py] = along(p, u), size = u > 0.88 ? 0.6 : 1, len = rr(4.2, 7) * size, z = rr(-3, 3)
      const c = pick(u > 0.85 && rand() < 0.6 ? young : green)
      // Turned to the light: the blade hangs, its face outwards.
      const lx = px + rr(-4.5, 4.5) * (1 - 0.55 * u)
      leaf('ivy', lx, py + 2, z, side() * rr(0.1, 1.5), rr(-1.35, -0.55), len, len * 0.5, c, (0.72 + 0.07 * (z + 3)) * rr(0.92, 1.1), { fold: rr(-0.1, 0.3), roll: rr(-0.4, 0.4), stalk: 0 })
    }
  }
  paintShelf()
}
// The bones of a spray: a main shoot and side shoots, each with a point to
// start leaves from. Returns [curve, length, depth, light].
function spray(tall, lean, bend, sides, c, thick, first = 0.2) {
  const p = sweep(0, -2, tall, lean, bend), out = [[p, tall, 0, 0.96]]
  later(0, () => twig(p, thick, thick * 0.35, c, 0.92))
  for (let i = 0; i < sides; i++) {
    const t = first + ((0.88 - first) * (i + rr(0.1, 0.8))) / sides, [x, y, h] = along(p, t), s = i % 2 ? 1 : -1
    const len = tall * rr(0.28, 0.46) * (1.25 - t * 0.7), q = sweep(x, y, len, h + s * rr(0.45, 0.95), -s * rr(0, 0.6)), z = rr(-7, 7), k = 0.86 + z * 0.026
    if (!inside(q[2][0], q[2][1], 8)) continue
    later(z * 0.5, () => twig(q, thick * 0.5, thick * 0.25, c, k * 0.95))
    out.push([q, len, z, k])
  }
  return out
}
// Elder: leaves of five and seven, yellowing, and heads the birds have
// nearly stripped.
function elder() {
  const pal = blend([5, 94, 112, 60], [4, 80, 100, 56], [3, 112, 122, 66], [1, 144, 140, 80], [1, 150, 142, 92]), stem = C(120, 116, 80), bark = C(124, 110, 84)
  const bones = spray(56, 0.03, 0.16, 6, bark, 0.8)
  for (const [q, len, z, k] of bones) {
    let az = rr(0, 3)
    for (let y = len > 40 ? 12 : 3; y <= len + 1; y += rr(6, 8.5)) {
      const [x, h] = along(q, min(1, y / len))
      az += PI / 2 + rr(-0.3, 0.3)
      for (const turn of [0, PI]) {
        if (rand() < 0.14) continue
        const a = az + turn
        compound('elder', x, h, z + cos(a), a, rr(-0.45, 0.4), rr(8, 13), rand() < 0.5 ? 2 : 3, rr(5.4, 7.6), 0.21, pal, k * (0.94 + 0.1 * cos(a)) * rr(0.94, 1.06), stem, { bare: 0.34 })
      }
    }
  }
  for (const [i, spread, full] of [[0, 5.4, 0.24], [2, 4.4, 0.08]]) {
    const [x, y] = bones[min(i, bones.length - 1)][0][2]
    later(9, () => {
      // The head hangs from its stalk on thin red-brown rays.
      const s = i ? -1 : 1, top = [x + s * 2.4, y - 1.5]
      twig([[x, y - 1], [x + s * 1.6, y + 1.4], top], 0.24, 0.2, C(94, 64, 64), 0.95)
      for (let j = 0; j < 17; j++) {
        const a = rr(-1.25, 1.25), l = spread * rr(0.7, 1.05), e = [top[0] + sin(a) * l, top[1] - cos(a) * l * 0.62]
        twig([top, [top[0] + sin(a) * l * 0.6, top[1] - cos(a) * l * 0.18], e], 0.17, 0.13, C(98, 66, 64), rr(0.85, 1.1))
        for (let m = 0; m < 6; m++) {
          const bx = e[0] + rr(-0.9, 0.9), by = e[1] + rr(-0.7, 0.6)
          if (rand() < full) fruit(bx, by, 0.31, C(46, 40, 54), 1, 1.9)
          else if (m < 3) line(e[0], e[1], bx, by, 0.1, C(104, 76, 68), 0.95)
        }
      }
    })
  }
  paintShelf()
}
// Hawthorn: grey thorned twigs, small cut leaves turning, haws in twos and
// threes.
function hawthorn() {
  const pal = blend([5, 98, 112, 58], [4, 84, 100, 54], [2, 128, 124, 66], [1, 138, 108, 62], [1, 114, 84, 56]), bark = C(112, 98, 80), red = blend([2, 108, 34, 34], [1, 122, 46, 40], [1, 88, 30, 32])
  for (const [q, len, z, k] of spray(54, -0.04, 0.12, 13, bark, 0.7, 0.12)) {
    for (let y = 2; y <= len; y += len > 30 ? 2.6 : 1.5) {
      const [x, h, a] = along(q, y / len)
      if (rand() < 0.24) {
        const s = side(), t = a + s * 1.2
        later(z, () => blade(sweep(x, h, rr(1.4, 2.4), t, 0), 0.28, bark, k * 0.8))
      }
      for (let i = 0; i < 3; i++) {
        if (rand() < 0.2) continue
        const l = rr(2.7, 4.2)
        leaf('haw', x + rr(-0.6, 0.6), h + rr(-0.4, 0.6), z + rr(-2, 2), rr(0, 6.28), rr(-0.7, 0.75), l, l * 0.46, pick(pal), k * rr(0.86, 1.12), { stalk: rr(0.4, 1.2), stem: bark })
      }
      if (rand() < (len > 30 ? 0.07 : 0.11)) {
        const n = 2 + ((rand() * 2.4) | 0)
        for (let i = 0; i < n; i++) {
          const bx = x + rr(-1.5, 1.5), by = h - rr(0.8, 2.2), c = pick(red)
          later(z + 3, () => {
            line(x, h, bx, by, 0.1, bark, k)
            fruit(bx, by, rr(0.42, 0.52), c, k * 1.02, 1.4, 1.08)
          })
        }
      }
    }
  }
  paintShelf()
}
// Blackthorn: dark crooked twigs, all spines, the leaves nearly gone and a
// bloom on the sloes.
function blackthorn() {
  const pal = blend([4, 104, 114, 60], [2, 142, 132, 70], [1, 126, 100, 60], [3, 88, 100, 56]), bark = C(96, 84, 72), sloe = blend([2, 66, 68, 82], [1, 84, 88, 102], [1, 52, 52, 66])
  const bones = spray(52, 0.05, -0.12, 14, bark, 0.75, 0.1)
  for (const [q, len, z, k] of bones) {
    for (let y = 2; y <= len; y += len > 30 ? 2.6 : 1.7) {
      const [x, h, a] = along(q, y / len), s = side()
      // Side twigs stand out nearly square and end in a point.
      const spur = sweep(x, h, rr(2.2, 6.5), a + s * rr(0.85, 1.4), -s * rr(0, 0.4))
      if (rand() < 0.62 && inside(...spur[2], 6)) {
        later(z, () => blade(spur, 0.34, bark, k * 0.95))
        for (let i = 0; i < 5; i++) {
          if (rand() < 0.24) continue
          const [u, v] = along(spur, rr(0.1, 0.85)), l = rr(2.2, 3.7)
          leaf('leaflet', u, v, z + rr(-1, 2), rr(0, 6.28), rr(-0.8, 0.7), l, l * 0.27, pick(pal), k * rr(0.88, 1.12), { stalk: 0.4, stem: bark })
        }
      }
      if (rand() < 0.12) {
        const bx = x + s * rr(0.6, 1), by = h + rr(-0.6, 0.3), c = pick(sloe)
        later(z + 2.5, () => fruit(bx, by, rr(0.5, 0.62), c, k * 1.05, 1.5))
      }
    }
  }
  paintShelf()
}
// Dog rose: long arching stems, leaves of five and seven small leaflets, and
// the hips.
function rose() {
  const pal = blend([4, 94, 112, 60], [3, 82, 100, 56], [2, 116, 122, 66], [2, 150, 134, 72], [1, 138, 88, 56]), bark = C(112, 102, 66), red = blend([2, 134, 54, 38], [1, 148, 72, 44], [1, 114, 42, 36])
  for (const [q, len, z, k] of spray(55, -0.1, 0.42, 9, bark, 0.6, 0.12)) {
    for (let y = 2.5; y <= len; y += len > 30 ? 3.6 : 2.9) {
      const [x, h, a] = along(q, y / len), az = rr(0, 6.28)
      compound('leaflet', x, h, z + cos(az), az, rr(-0.35, 0.5), rr(4.5, 7), rand() < 0.4 ? 2 : 3, rr(2.2, 3.3), 0.3, pal, k * rr(0.9, 1.1), bark, { bare: 0.25, spread: 1.15 })
      if (rand() < 0.5) later(z, () => blade(sweep(x, h, 0.8, a + side() * 1.7, 0.4), 0.3, bark, k * 0.85))
    }
    if (len < 30 && rand() < 0.75) {
      const [x, y] = q[2], n = 1 + ((rand() * 2.6) | 0)
      for (let i = 0; i < n; i++) {
        const bx = x + rr(-1.9, 1.9), by = y + rr(0.2, 2), c = pick(red)
        later(z + 4, () => {
          line(x, y - 0.4, bx, by, 0.14, bark, k)
          fruit(bx, by, rr(0.55, 0.66), c, k, 1.35, 1.5)
          blade(sweep(bx, by + 0.7, 0.8, rr(-0.5, 0.5), 0), 0.24, C(96, 72, 48), k)
        })
      }
    }
  }
  paintShelf()
}
const brambleGreen = [[6, 80, 96, 54], [5, 92, 108, 58], [3, 108, 118, 62], [1, 110, 86, 58], [1, 112, 62, 54], [1, 132, 126, 68]]
// Leaves of three or five leaflets along a cane.
function brambleLeaves(q, len, z, k, pal, cane, gap) {
  for (let y = 3; y <= len; y += rr(gap * 0.75, gap * 1.25)) {
    const [x, h] = along(q, y / len), az = rr(0, 6.28), a = dir(az, rr(-0.1, 0.8)), l = rr(2.5, 4.5), bx = x + a[0] * l, by = h + rise(a) * l, c = pick(pal), kk = k * rr(0.88, 1.12), n = rand() < 0.45 ? 5 : 3
    later(z + a[2] * 2, () => line(x, h, bx, by, 0.18, cane, k * 0.9))
    const droop = rr(-0.6, 0.15), roll = rr(-0.5, 0.5)
    for (let i = 0; i < n; i++) {
      const turn = (i - (n - 1) / 2) * (n === 5 ? 0.98 : 1.35), size = (i === (n - 1) / 2 ? 1 : 0.86) * rr(4.8, 6.8)
      leaf('bramble', bx, by, z + a[2] * 3, az + turn, droop + rr(-0.25, 0.15), size, size * 0.37, rand() < 0.85 ? c : pick(pal), kk * rr(0.94, 1.06), { roll: roll + rr(-0.2, 0.2), under: C(140, 146, 112), edge: rand() < 0.06 ? C(112, 78, 52) : undefined })
    }
  }
}
// Bramble: canes that arch over, green and wine-red, with the last of the
// fruit.
function bramble() {
  const pal = blend(...brambleGreen), cane = C(112, 78, 66)
  for (const [q, len, z, k] of spray(58, -0.12, 0.62, 8, cane, 0.75, 0.1)) {
    brambleLeaves(q, len, z, k, pal, cane, len > 30 ? 5 : 4)
    if (len < 30 && rand() < 0.5) {
      const [x, y] = q[2]
      later(z + 5, () => {
        for (let i = 0; i < 3; i++) {
          const bx = x + rr(-1.8, 1.8), by = y + rr(-1.6, 0.8), c = pick(blend([2, 48, 36, 48], [1, 112, 48, 44]))
          line(x, y, bx, by, 0.12, cane, k)
          for (let j = 0; j < 7; j++) dot(bx + rr(-0.35, 0.35), by + rr(-0.4, 0.4), 0.22, 0.22, c, k * rr(0.85, 1.35))
        }
      })
    }
  }
  paintShelf()
}
// A low tangle: bramble, dead stalks and grass grown through each other.
function tangle() {
  const pal = blend(...brambleGreen, [2, 120, 112, 64]), cane = C(108, 80, 64), dead = blend(...straw, [2, 118, 98, 68])
  for (let i = 0; i < 70; i++) blade(sweep(rr(-20, 20), -1, rr(14, 38), rr(-0.7, 0.7), rr(-1.1, 1.1)), 0.42, pick(dead), 0.6 + 0.2 * rand())
  for (let i = 0; i < 12; i++) {
    const t = i / 11, z = t * 16 - 8, k = 0.64 + 0.42 * t, s = side(), p = sweep(rr(-17, 17), -1, rr(26, 58) * (1 - 0.15 * t), s * rr(0.05, 0.6), s * rr(0.7, 1.8))
    later(z, () => twig(p, 0.5, 0.24, cane, k))
    brambleLeaves(p, hypot(p[2][0] - p[0][0], p[2][1]) * 1.1, z, k, pal, cane, 5.5)
  }
  for (let i = 0; i < 34; i++) {
    const p = sweep(rr(-22, 22), -1, rr(12, 46), rr(-0.6, 0.6), rr(-1.1, 1.1)), c = pick(dead), k = rr(0.85, 1.05)
    if (inside(...p[2])) later(rr(-6, 8), () => blade(p, 0.42, c, k))
  }
  paintShelf()
}
// Old man's beard: woody vines sprawling over each other, with the grey silk
// of the seed in loose bunches.
function clematis() {
  const pal = blend([2, 116, 118, 66], [2, 146, 132, 74], [1, 124, 98, 62]), vine = blend([2, 130, 112, 86], [1, 112, 96, 74]), silk = blend([2, 184, 176, 156], [2, 166, 156, 134], [1, 198, 192, 176])
  const heads = []
  for (let i = 0; i < 15; i++) {
    const t = i / 14, z = t * 16 - 8, k = 0.72 + 0.32 * t, s = i % 2 ? 1 : -1, tall = rr(34, 88), p = sweep(rr(-20, 20), -1, tall, s * rr(-0.25, 0.4), s * rr(-0.4, 1.5)), c = pick(vine)
    if (!inside(...p[2]) || !inside(...p[1])) continue
    later(z, () => twig(p, 0.45, 0.2, c, k * 0.95))
    for (let u = 0.14; u <= 1; u += rr(0.045, 0.08)) {
      const [px, py, h] = along(p, u), d = side(), q = sweep(px, py, rr(3, 9), h + d * rr(0.5, 1.3), d * rr(0, 1)), [ex, ey] = q[2]
      if (!inside(ex, ey, 9)) continue
      if (rand() < 0.4) for (const e of [-1, 0, 1]) leaf('plain', px + rr(-1, 1), py, z + 1, d * rr(0.5, 1.6) + e * 0.9, rr(-0.8, 0.1), rr(3, 4.8), 1.05, pick(pal), k * rr(0.9, 1.1), { stalk: 1.6, stem: c })
      if (rand() > 0.35 + 0.6 * u) continue
      later(z, () => twig(q, 0.16, 0.14, c, k * 0.9))
      for (let m = 1 + ((rand() * 3) | 0); m > 0; m--) heads.push([ex + rr(-1.8, 1.8), ey + rr(-1.4, 1.8), z + 2, k])
    }
  }
  for (const [x, y, z, k] of heads) later(z, () => {
    // Curled hairs round a dark middle.
    const r = rr(1.2, 1.9)
    dot(x, y, r * 0.62, r * 0.6, silk[2], k * 0.86)
    for (let i = 0; i < 17; i++) {
      const a = rr(0, 6.28)
      blade(sweep(x + rr(-0.3, 0.3), y, r * rr(0.9, 1.35), a, rr(0.6, 1.6)), 0.4, pick(silk), k * rr(0.82, 1.04) * (0.93 + 0.1 * cos(a)))
    }
    dot(x, y, 0.26, 0.26, vine[2], k)
  })
  paintShelf()
}
// The crown of a pollard willow: straight rods from one stool, yellowing.
function wands() {
  const pal = blend([5, 122, 130, 82], [4, 106, 118, 74], [2, 144, 140, 86], [1, 156, 144, 90]), rod = blend([2, 124, 108, 66], [1, 110, 92, 60]), back = C(150, 156, 124)
  const n = 21
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), z = t * 20 - 10, k = 0.68 + 0.38 * t, q = rr(-1, 1), len = rr(105, 176) * (1 - 0.14 * abs(q)), p = sweep(q * 7, -2, len, q * 0.17 + rr(-0.04, 0.04), q * 0.1 + rr(-0.12, 0.12)), c = pick(rod)
    later(z, () => twig(p, 1, 0.4, c, k))
    for (let y = rr(20, 46); y < len; y += rr(2, 3.4)) {
      if (rand() < 0.08) continue
      const [x, h] = along(p, y / len), l = rr(8, 12.5) * (y > len * 0.88 ? 0.7 : 1)
      leaf('lance', x, h, z, side() * rr(0.5, 2.4), rr(-0.35, 0.95), l, 0.88, pick(pal), k * rr(0.88, 1.1), { under: back, fold: 0.1, roll: rr(-0.9, 0.9) })
    }
  }
  paintShelf()
}

// ------------------------------------------------------------------ atlas

const painters = { tussock, deadgrass, fieldgrass, nettle, dock, thistle, teasel, burdock, mallow, umbel, plantain, dandelion, bramble, tangle, bracken, rush,
  sedge, reed, leaves, yellowleaves, ivy, elder, hawthorn, blackthorn, rose, wands, fungi, weeds, flattened, clematis, ragwort, clover }
const fromAbove = new Set(['plantain', 'dandelion', 'clover', 'leaves', 'yellowleaves'])

// Paint one tile. Each reseeds, so a change to one leaves the others alone.
function paintTile(name) {
  seed = 7919 * (tiles[name] + 3)
  ;[W, H] = sizes[name]
  kx = TW / W
  ky = TH / H
  const above = fromAbove.has(name)
  oy = above ? TH / 2 : TH
  tiltC = above ? 0 : cos(0.36)
  tiltS = above ? 1 : sin(0.36)
  plain()
  g.clearRect(0, 0, TW, TH)
  painters[name]()
  plain()
}

// The smaller copies of a tile are made here and not by the driver, for two
// reasons. The driver would mix the empty ground between the leaves into
// their colour. And fine leaves thin out as they shrink until the alpha test
// drops them; here each copy keeps the share of the tile the plant covers.
// The shader raises alpha by `boost` a level as well, which is allowed for.
const levels = 9, cut = 0.42 * 255, boost = 0.32
const bins = new Uint32Array(256)
// The alpha that `share` of the pixels in d reach.
function reach(d, share) {
  bins.fill(0)
  for (let i = 3; i < d.length; i += 4) bins[d[i]]++
  let left = share * (d.length / 4), a = 255
  while (a > 1 && (left -= bins[a]) > 0) a--
  return a
}
function shrink(name, sheets) {
  const index = tiles[name], c = index % columns, r = (index / columns) | 0
  let w = TW, h = TH, d = g.getImageData(0, 0, TW, TH).data
  const steps = [d]
  for (let l = 1; l < levels; l++) {
    const W2 = max(1, w >> 1), H2 = max(1, h >> 1), out = new Uint8ClampedArray(W2 * H2 * 4)
    const dx = w > 1 ? 4 : 0, dy = h > 1 ? w * 4 : 0
    for (let y = 0, o = 0; y < H2; y++)
      for (let x = 0; x < W2; x++, o += 4) {
        const i = (y * 2 * w + x * (w > 1 ? 2 : 1)) * 4, j = i + dx, k = i + dy, m = k + dx
        const a = d[i + 3], b = d[j + 3], e = d[k + 3], f = d[m + 3], sum = a + b + e + f
        if (!sum) continue
        for (let n = 0; n < 3; n++) out[o + n] = (d[i + n] * a + d[j + n] * b + d[k + n] * e + d[m + n] * f) / sum
        out[o + 3] = (sum + 2) >> 2
      }
    steps.push((d = out))
    w = W2
    h = H2
  }
  // Empty pixels take the colour of the plant about them, from the copy a
  // size smaller, so that no dark line is drawn round a leaf.
  let full = 0
  for (let i = 3; i < steps[0].length; i += 4) if (steps[0][i] > cut) full++
  full /= TW * TH
  for (let l = levels - 1; l >= 0; l--) {
    const d = steps[l], up = steps[l + 1], w = max(1, TW >> l), h = max(1, TH >> l), W2 = max(1, w >> 1)
    if (up)
      for (let y = 0, i = 0; y < h; y++)
        for (let x = 0; x < w; x++, i += 4) {
          if (d[i + 3] > 8) continue
          const o = ((h > 1 ? y >> 1 : 0) * W2 + (w > 1 ? x >> 1 : 0)) * 4
          d[i] = up[o]
          d[i + 1] = up[o + 1]
          d[i + 2] = up[o + 2]
        }
  }
  for (let l = 0; l < levels; l++) {
    const d = steps[l], w = max(1, TW >> l), h = max(1, TH >> l)
    if (l) {
      const s = min(3, cut / (reach(d, full) * (1 + boost * l)))
      for (let i = 3; i < d.length; i += 4) d[i] *= s
    }
    const { data, width } = sheets[l]
    for (let y = 0; y < h; y++) data.set(d.subarray(y * w * 4, (y + 1) * w * 4), ((r * h + y) * width + c * w) * 4)
  }
}

let atlas = null

export function plantAtlas() {
  return atlas || finishBuild(prepareAtlas())
}

// The same, a plant at a time, for the game as it opens.
export function* prepareAtlas() {
  if (atlas) return atlas
  const canvas = document.createElement('canvas')
  canvas.width = TW
  canvas.height = TH
  g = canvas.getContext('2d', { willReadFrequently: true })
  g.lineJoin = 'round'
  g.lineCap = 'round'
  const sheets = Array.from({ length: levels }, (_, l) => ({ data: new Uint8Array((SIZE >> l) ** 2 * 4), width: SIZE >> l, height: SIZE >> l }))
  for (const name of Object.keys(tiles)) {
    paintTile(name)
    yield
    shrink(name, sheets)
    yield
  }
  atlas = new T.DataTexture(sheets[0].data, SIZE, SIZE, T.RGBAFormat)
  atlas.mipmaps = sheets
  atlas.flipY = true
  atlas.colorSpace = T.SRGBColorSpace
  atlas.magFilter = T.LinearFilter
  atlas.minFilter = T.LinearMipmapLinearFilter
  atlas.anisotropy = 4
  atlas.userData.persistent = true
  atlas.needsUpdate = true
  g = null
  return atlas
}

// [u0, v0, u1, v1] of a tile for a quad whose bottom-left is (u0,v0), inset by 3 px.
export function tileUV(index) {
  const c = index % columns
  const r = (index / columns) | 0
  const inset = 3
  const u0 = (c * TW + inset) / SIZE
  const u1 = ((c + 1) * TW - inset) / SIZE
  const v0 = 1 - ((r + 1) * TH - inset) / SIZE
  const v1 = 1 - (r * TH + inset) / SIZE
  return [u0, v0, u1, v1]
}
