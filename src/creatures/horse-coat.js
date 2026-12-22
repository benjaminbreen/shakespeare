// The colour of a horse, painted on the points of its body: the coat, darker
// along the back and paler below; the dark legs of a bay, fading upward; the
// white of a face or a sock; dust and mud. Also what covers each point and
// how the hair lies there (coat.js).
import * as T from 'three'
import { naps } from './coat.js'
import { rng } from '../motion.js'

const { sin, min, max, abs, floor, hypot } = Math
const unit = (x) => min(1, max(0, x))
const smooth = (a, b, x) => {
  const t = unit((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}

// `body` the coat, `dark` along the back, `pale` the belly, flank and inside
// of the legs, `points` the lower legs, `mane` and `tip` the hair at its root
// and its ends (sun fades the ends), `skin` the bare skin of the muzzle and
// round the eyes. `pointed` coats have dark legs and ear edges; `mealy` is
// how pale the muzzle goes; `dapple` how strongly the coat is dappled.
export const coats = {
  bay: { body: 0x604634, dark: 0x432f24, pale: 0x866d54, points: 0x272320, mane: 0x453c36, tip: 0x665444, skin: 0x3b3431, pointed: true, mealy: 0.3, dapple: 0.12 },
  brightbay: { body: 0x75563f, dark: 0x553d2d, pale: 0x997f63, points: 0x272320, mane: 0x453c36, tip: 0x665444, skin: 0x3b3431, pointed: true, mealy: 0.45, dapple: 0.08 },
  darkbay: { body: 0x3f2f26, dark: 0x2a211c, pale: 0x695441, points: 0x272320, mane: 0x453c36, tip: 0x665444, skin: 0x3b3431, pointed: true, mealy: 0.5, dapple: 0.18 },
  brown: { body: 0x2e2620, dark: 0x211b18, pale: 0x614c3b, points: 0x25211f, mane: 0x403833, tip: 0x5c4b3c, skin: 0x36302e, pointed: true, mealy: 0.8 },
  chestnut: { body: 0x704a33, dark: 0x573828, pale: 0x8f6f54, points: 0x614130, mane: 0x73503a, tip: 0x8a6f54, skin: 0x382f2c, mealy: 0.25, dapple: 0.08 },
  liver: { body: 0x49362c, dark: 0x362822, pale: 0x6b5548, points: 0x3f2e26, mane: 0x423125, tip: 0x67513d, skin: 0x302927, mealy: 0.2 },
  flaxen: { body: 0x7a5239, dark: 0x5f3f2d, pale: 0x9c7a5a, points: 0x74503a, mane: 0x9f8b6d, tip: 0xbeae91, skin: 0x3a312d, mealy: 0.3 },
  grey: { body: 0x7a7875, dark: 0x5b5957, pale: 0xa3a09b, points: 0x454342, mane: 0x5f5d5b, tip: 0x9a9791, skin: 0x312e2e, dapple: 0.8, greying: true },
  whitegrey: { body: 0xbab6ae, dark: 0xa29e97, pale: 0xc9c5bc, points: 0x8e8a84, mane: 0xb8b4ab, tip: 0xd1cdc4, skin: 0x403a39, dapple: 0.25, greying: true },
  fleabitten: { body: 0xb5b0a7, dark: 0xa09b92, pale: 0xc4bfb5, points: 0x8a857e, mane: 0xa39e95, tip: 0xc5c0b6, skin: 0x3d3736, flecks: true, greying: true },
  black: { body: 0x262121, dark: 0x1e1b1b, pale: 0x382f28, points: 0x25211f, mane: 0x403833, tip: 0x5c4b3c, skin: 0x36302e, pointed: true, mealy: 0.25 },
  dun: { body: 0xa1805a, dark: 0x866848, pale: 0xb99d79, points: 0x272320, mane: 0x453c36, tip: 0x665444, skin: 0x3b3431, stripe: 0x40352d, pointed: true, mealy: 0.35 },
  roan: { body: 0x61493c, dark: 0x45342c, pale: 0x806b60, points: 0x272320, mane: 0x453c36, tip: 0x665444, skin: 0x3b3431, roan: true, pointed: true, mealy: 0.2 },
}
export const white = 0xd9d3c6

// Even noise between -1 and 1, one bump to about 1/k metres.
const cell = (x, y, z) => {
  const s = sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453
  return s - floor(s)
}
export function mottle(x, y, z, k) {
  x = x * k + 40
  y = y * k + 40
  z = z * k + 40
  const i = floor(x),
    j = floor(y),
    l = floor(z)
  let a = x - i,
    b = y - j,
    c = z - l
  a = a * a * (3 - 2 * a)
  b = b * b * (3 - 2 * b)
  c = c * c * (3 - 2 * c)
  let sum = 0
  for (let q = 0; q < 8; q++) {
    const p = q & 1,
      r = (q >> 1) & 1,
      t = q >> 2
    sum += cell(i + p, j + r, l + t) * (p ? a : 1 - a) * (r ? b : 1 - b) * (t ? c : 1 - c)
  }
  return sum * 2 - 1
}

const heads = new Set(['head', 'face', 'muzzle', 'lip', 'nostril', 'jaw', 'brow'])
const lower = new Set(['forearm', 'knee', 'gaskin', 'hock', 'cannon', 'fetlock', 'pastern'])
const upper = new Set(['arm', 'elbow', 'thigh', 'stifle'])

// A function giving the colour at a point of the model with normal n, and
// the horse's colours for its mane, its ears and the rest.
export function coatOf(spec, toHead, s) {
  const c = coats[spec.coat] || coats.bay
  const colours = Object.fromEntries(['body', 'dark', 'pale', 'points', 'mane', 'tip', 'skin'].map((k) => [k, new T.Color(c[k])]))
  const { body, dark, pale, points, skin } = colours
  const r = rng(spec.seed * 101 + 7)
  r()
  // No two bays are the same brown.
  const tone = 0.9 + 0.2 * r()
  for (const k of ['body', 'dark', 'pale']) colours[k].multiplyScalar(tone)
  const at = r() * 9
  const dusty = 0.12 + 0.4 * r() * r(),
    muddy = 0.15 + 0.6 * r()
  const dust = new T.Color(0x81745f),
    mud = new T.Color(0x57493a),
    pure = new T.Color(white),
    grizzle = new T.Color(0xaaa196),
    stripe = new T.Color(c.stripe || 0)
  // How far up each leg the dark points and the white socks go.
  const legs = spec.socks.map((k, i) => ({ sock: k === 2 ? 0.4 + 0.06 * r() : k === 1 ? 0.17 + 0.07 * r() : -1, up: (i % 2 ? 0.52 : 0.6) + 0.06 * r() }))
  const lean = (r() - 0.5) * 0.02
  const galls = spec.galls
  const col = new T.Color(),
    hv = new T.Vector3()
  function colour(x, y, z, nx, ny, nz, tag, ao = 1) {
    const inner = nx * x < 0 ? unit(abs(nx) * 1.4) : 0
    const soft = mottle(x + at, y, z, 7),
      fine = mottle(x, y + at, z, 26)
    const head = heads.has(tag),
      leg = lower.has(tag)
    col.copy(body)
    // Darker along the top line, paler under the belly, in the flank, behind
    // the elbow and inside the legs, with no hard edge anywhere.
    col.lerp(dark, unit(0.75 * smooth(0.15, 0.95, ny) * smooth(1.15, 1.45, y) + 0.22 * soft))
    if (!head) {
      const under = smooth(-0.1, -0.85, ny) * smooth(1.15, 0.85, y)
      const flank = smooth(0.22, 0.02, hypot(y - 1.1, z + 0.22)) * 0.4
      const elbow = smooth(0.17, 0.02, hypot(y - 0.88, z - 0.36)) * 0.45
      col.lerp(pale, unit(0.75 * max(under, flank, elbow, 0.8 * inner * smooth(1.05, 0.9, y))) * (0.85 + 0.3 * soft))
    }
    if (c.roan && !head && y > 0.62) col.lerp(grizzle, unit(0.42 + 0.12 * soft + 0.1 * fine) * smooth(0.62, 0.85, y) * (1 - 0.6 * smooth(1.45, 1.75, y)))
    // Dark legs, fading upward, higher at the front of the leg.
    const which = (x > 0 ? 2 : 0) + (z > 0 ? 1 : 0)
    const own = legs[which]
    if (leg || upper.has(tag)) {
      const rough = 0.05 * soft + 0.025 * fine + 0.03 * nz
      if (c.pointed) {
        const k = smooth(own.up + 0.13, own.up - 0.1, y + rough)
        col.lerp(points, k * (0.9 - 0.12 * (1 - k)))
      } else col.lerp(points, 0.75 * smooth(0.75, 0.4, y + rough))
      if (c.stripe) col.lerp(points, 0.3 * smooth(0.3, 0.9, sin(y * 95 + 3 * soft)) * smooth(0.45, 0.55, y) * smooth(0.8, 0.66, y))
      if (own.sock > 0) col.lerp(pure, smooth(own.sock + 0.012, own.sock - 0.012, y + 0.075 * soft + 0.03 * fine + 0.25 * lean))
    }
    if (c.stripe && !head && abs(x) < 0.028 && ny > 0.55 && z < 0.5) col.lerp(stripe, 0.8)
    if (head) {
      hv.set(x, y, z).applyMatrix4(toHead)
      const fz = hv.z / s,
        fy = hv.y / s,
        fx = hv.x / s
      const side = abs(fx)
      if (c.greying) col.lerp(pale, 0.35 * smooth(-0.02, -0.16, fy))
      if (c.pointed) col.lerp(dark, 0.35 * smooth(0.1, 0.5, fz))
      // Pale round the muzzle and under the jaw, then the dark bare skin.
      col.lerp(pale, unit((c.mealy || 0) * smooth(0.36, 0.49, fz + 0.02 * soft) + 0.4 * smooth(-0.15, -0.23, fy)))
      const w = mark(spec.face, fx + lean, fz, fy, soft, fine)
      col.lerp(pure, w)
      const bare = smooth(0.48, 0.565, fz + 0.012 * soft + 0.25 * smooth(-0.1, -0.13, fy) * 0.12)
      col.lerp(skin, bare * (0.88 - 0.75 * w * smooth(0.06, 0.03, side)))
      // Thin hair over dark skin round the eye.
      col.lerp(skin, 0.32 * smooth(0.055, 0.025, hypot(side - 0.098, fy + 0.03, (fz - 0.2) * 0.75)))
    }
    // Old rubs from the saddle and collar grow in white.
    if (galls && !head && y > 1.2) {
      const rub = smooth(0.045, 0.02, hypot(y - 1.44, z - galls.z, (abs(x) - 0.09) * 0.8) + 0.02 * soft + 0.01 * fine)
      if (x * galls.side > 0 || galls.both) col.lerp(pure, 0.8 * rub)
    }
    // Dust in the coat, thicker low down; dried mud on the legs and belly.
    if (!head) {
      col.lerp(dust, unit(dusty * (0.25 + 0.45 * smooth(1.2, 0.5, y) + 0.35 * soft)) * 0.7)
      col.lerp(mud, unit(muddy * smooth(0.5 + 0.12 * soft, 0.06, y) * (0.55 + 0.5 * fine)) * 0.8)
      if (ny < -0.2) col.lerp(mud, 0.35 * muddy * smooth(1.0, 0.8, y) * unit(0.5 + fine))
    }
    const top = 0.94 + 0.1 * ny
    return col.multiplyScalar((0.56 + 0.44 * ao) * top)
  }
  return { colour, colours, c, dapple: c.dapple || 0, socks: legs.map((l) => l.sock) }
}

// How white the face is at (across, down, out) in the head's frame. The edge
// wanders, as it does on a real horse.
function mark(kind, fx, fz, fy, soft, fine) {
  const wander = 0.011 * soft + 0.006 * fine
  const side = abs(fx + wander)
  const front = smooth(-0.1, -0.06, fy)
  if (kind === 'star') return smooth(0.034, 0.024, hypot(side, (fz - 0.165) * 0.62)) * front
  if (kind === 'stripe') return smooth(0.021, 0.013, side) * smooth(0.11, 0.15, fz + wander) * smooth(0.53, 0.48, fz) * front
  if (kind === 'blaze') return smooth(0.046, 0.036, side - 0.012 * smooth(0.3, 0.1, fz)) * smooth(0.08, 0.13, fz + wander) * front
  if (kind === 'snip') return smooth(0.026, 0.016, hypot(side, (fz - 0.575) * 0.7)) * smooth(-0.12, -0.09, fy)
  return 0
}

// A horse's summer coat: short and close, with a little shine.
const sleek = [0.24, 0, 0, 0.34],
  fine = [0.17, 0, 0, 0.34]

// Paint a finished skin: colour, covering, the lie of the hair and dapples.
// The last number is dapples, or below nought how far a lean horse's ribs show.
export function dress(B, coat, flesh = 0) {
  const n = B.count
  const color = new Float32Array(n * 3),
    nap = new Float32Array(n * 4),
    dapple = new Float32Array(n)
  const flow = B.flow || (B.flow = lie(B))
  for (let i = 0; i < n; i++) {
    const x = B.pos[i * 3],
      y = B.pos[i * 3 + 1],
      z = B.pos[i * 3 + 2]
    const tag = B.tags[i]
    const c = coat.colour(x, y, z, B.norm[i * 3], B.norm[i * 3 + 1], B.norm[i * 3 + 2], tag, B.ao[i])
    color[i * 3] = c.r
    color[i * 3 + 1] = c.g
    color[i * 3 + 2] = c.b
    nap.set(tag === 'lip' || tag === 'nostril' ? naps.bare : heads.has(tag) ? fine : sleek, i * 4)
    const ribs = smooth(-0.15, -0.9, flesh) * smooth(0.27, 0.17, z) * smooth(-0.33, -0.2, z) * smooth(0.93, 1.02, y) * smooth(1.38, 1.28, y)
    dapple[i] = ribs > 0.05 ? -ribs : coat.dapple * (heads.has(tag) || lower.has(tag) ? 0.15 : 1) * smooth(0.8, 1.0, y) * smooth(1.75, 1.5, y)
  }
  return { color, nap, flow, dapple }
}

// Which way the hair lies, flat to the skin: down the face, back along the
// neck and barrel, down the shoulder, the quarters and the legs, and turned
// upward and forward in the flank.
function lie(B) {
  const flow = new Float32Array(B.count * 3)
  for (let i = 0; i < B.count; i++) {
    const tag = B.tags[i]
    const y = B.pos[i * 3 + 1],
      z = B.pos[i * 3 + 2]
    let d = [0, -0.45, -1]
    if (heads.has(tag)) d = tag === 'jaw' ? [0, -1, 0.1] : [0, -0.75, 0.65]
    else if (lower.has(tag) || upper.has(tag)) d = [0, -1, -0.12]
    else if (tag === 'shoulder' || tag === 'breast') d = [0, -1, -0.45]
    else if (tag === 'quarter' || tag === 'buttock' || tag === 'hip') d = [0, -1, -0.5]
    else if (z > 0.45) d = [0, -0.8, -0.75]
    // The turn at the flank.
    const turn = smooth(0.2, 0.05, hypot(y - 1.1, (z + 0.3) * 0.9))
    if (turn > 0 && !lower.has(tag)) d = [0, d[1] + turn * 1.6, d[2] + turn * 0.9]
    const a = B.norm[i * 3],
      b = B.norm[i * 3 + 1],
      c = B.norm[i * 3 + 2]
    const k = d[1] * b + d[2] * c
    const f = [-a * k, d[1] - b * k, d[2] - c * k]
    const l = hypot(...f)
    if (l > 0.05) for (let q = 0; q < 3; q++) flow[i * 3 + q] = f[q] / l
  }
  return flow
}
