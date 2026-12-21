// The City's river front from the Strand to St Katharine's as a patchwork of
// private frontages, each revetted by its owner: oak post-and-plank in most
// places, Kentish ragstone rubble in some, ashlar only at great houses, dock
// mouths and the Tower. Neighbouring lengths stand at slightly different
// lines and heights. A strip of foreshore lies at the foot. See
// src/london/notes/waterfront.md for the evidence.
//
// Everything here is drawn outboard of the walkable edge (wharfEdge) or below
// it. The ground, collision and stairs are unchanged.
import * as T from 'three'
import { fall, wharfEdge, water, stair } from './plan.js'
import { tone, plane, quad, facade, pierced, hole, opening } from './kit.js'
import { landings, landingHalf, bridgeZ, bridgeHalf } from '../bridge/plan.js'
import { rng } from '../motion.js'

const { PI, sin, cos, max, min, abs, floor, atan2, hypot } = Math
export const top = fall(wharfEdge)
// The old line of the wall face, 1.2 m out from the walking edge.
export const face = wharfEdge - 1.2
const low = -15.5
const W = water
const back = -1.2 // the walking edge, in a segment's frame

const col = new T.Color(),
  other = new T.Color()
export function mix(a, b, t) {
  return col.set(a).lerp(other.set(b), t).getHex()
}
const shade = (c, k) => col.set(c).multiplyScalar(k).getHex()
const hash = (n) => {
  const x = sin(n * 127.1 + 311.7) * 43758.5453
  return x - floor(x)
}
// A smooth value along the bank, 0–1, the same at any join.
function field(z, scale, seed) {
  const s = z / scale,
    i = floor(s),
    f = s - i,
    k = f * f * (3 - 2 * f)
  return hash(i + seed * 31.7) * (1 - k) + hash(i + 1 + seed * 31.7) * k
}

// Where the wall is broken, as [z0, z1]: the stairs, the bridge and
// Baynard's Castle, whose own front stands out in the river.
export const castle = [-312, -258]
export function gaps() {
  return [
    [stair.z, stair.Z],
    [bridgeZ - bridgeHalf, bridgeZ + bridgeHalf],
    ...landings.map(({ z }) => [z - landingHalf, z + landingHalf]),
    castle,
  ].sort(([a], [b]) => a - b)
}
export const ends = [-944, 706]

// What each reach of the bank was faced with. Weights of timber, rag and
// ashlar; `brick` is used for the Strand houses' garden walls.
const zones = [
  [-944, -645, { ashlar: 0.17, brick: 0.12, rag: 0.16, timber: 0.55 }, 'Strand houses'],
  [-645, -520, { rag: 0.35, timber: 0.65 }, 'Temple'],
  [-520, -440, { timber: 0.8, rag: 0.2 }, 'Whitefriars'],
  [-440, -372, { ashlar: 0.3, brick: 0.3, rag: 0.2, timber: 0.2 }, 'Bridewell'],
  [-372, -352, { ashlar: 1 }, 'Fleet mouth'],
  [-352, -312, { rag: 0.45, timber: 0.55 }, 'Blackfriars'],
  [-258, -226, { timber: 0.75, rag: 0.25 }, 'Paul’s Wharf'],
  [-226, -204, { rag: 1 }, 'Scrope’s Inn'],
  [-204, -184, { rag: 0.4, timber: 0.6 }, 'Paul’s Wharf'],
  [-184, -162, { rag: 0.7, ashlar: 0.3 }, 'Huntington House'],
  [-162, -126, { timber: 0.85, rag: 0.15 }, 'Broken Wharf'],
  [-126, -110, { ashlar: 1 }, 'Queenhithe'],
  [-110, -73, { timber: 0.8, rag: 0.2 }, 'Vintry'],
  [-73, -58, { ashlar: 1 }, 'Dowgate'],
  [-58, -33, { rag: 0.6, timber: 0.4 }, 'Steelyard'],
  [-29, -12, { rag: 0.6, ashlar: 0.4 }, 'Fishmongers'],
  [-12, 4, { ashlar: 1 }, 'Bridge foot'],
  [4, 14, { rag: 1 }, 'St Magnus'],
  [14, 69, { timber: 0.75, rag: 0.25 }, 'Somers Quay'],
  [69, 85, { ashlar: 1 }, 'Billingsgate'],
  [85, 138, { timber: 0.75, rag: 0.25 }, 'Smart’s Quay'],
  [138, 178, { ashlar: 0.7, rag: 0.3 }, 'Custom House'],
  [178, 214, { timber: 0.85, rag: 0.15 }, 'Wool Quay'],
  [214, 236, { rag: 0.5, ashlar: 0.5 }, 'Tower Dock'],
  [236, 360, { ashlar: 0.75, rag: 0.25 }, 'Tower Wharf'],
  [360, 706, { timber: 0.9, rag: 0.1 }, 'St Katharine’s'],
]
function zoneAt(z) {
  return zones.find(([a, b]) => z >= a && z < b) || [0, 0, { timber: 0.65, rag: 0.35 }, '']
}
function pick(weights, t) {
  let s = 0
  for (const k in weights) if (t < (s += weights[k])) return k
  return Object.keys(weights).at(-1)
}

// Lay out the frontages: lengths of 5–14 m between the breaks.
export function frontages() {
  const out = []
  const breaks = gaps()
  let start = ends[0]
  const spans = []
  for (const [a, b] of breaks) {
    if (a > start) spans.push([start, a])
    start = max(start, b)
  }
  spans.push([start, ends[1]])
  for (const [z0, z1] of spans) {
    let z = z0
    while (z < z1 - 0.01) {
      const r = rng(floor(z * 13.7) + 99173)
      let len = 5 + 9 * r() ** 1.3
      // Keep a zone's edge as a frontage's edge, so a dock's ashlar ends where it should.
      const edge = zones.find(([a]) => a > z + 2.5 && a < z + len + 4)
      if (edge) len = edge[0] - z
      if (z1 - (z + len) < 4) len = z1 - z
      const Z = min(z1, z + len)
      const [, , weights, name] = zoneAt((z + Z) / 2)
      const kind = pick(weights, r())
      // Most lines lie within a hand's breadth of the old face. A few
      // owners built out further.
      const out1 = r() < 0.2 ? 0.3 + 0.45 * r() : 0.03 + 0.14 * r()
      const o = kind === 'ashlar' ? 0.08 + 0.06 * r() : out1
      const lift = kind === 'timber' ? 0.03 + 0.11 * r() : kind === 'rag' ? 0.02 + 0.09 * r() : 0.06
      out.push({ z, Z, kind, o, T: top + 0.27 + lift, name, seed: floor(z * 31.3) + 7 })
      z = Z
    }
  }
  return out
}

// The foot of a facing at height y, measured out from the old face.
const batter = (s, y) => (s.kind === 'rag' ? s.o + 0.3 * (s.T - 0.22 - y) / (s.T - 0.22 - low) : s.o)

function timber(b, s, len, r) {
  const { o, T } = s
  const tarred = r() < 0.25
  const boardBase = tarred ? 0x4a4038 : mix(0xa39684, 0xb8ad9a, r())
  // The backing behind the boards fills the space under the walk.
  b.box(len / 2, (T - 0.14 + low) / 2, (back + o - 0.1) / 2, len, T - 0.14 - low, o - 0.1 - back, 0x3a3129, null, 'wood')
  // Posts at 1.1–1.7 m.
  const posts = [0.18]
  while (posts.at(-1) < len - 1.2) posts.push(posts.at(-1) + 1.1 + 0.6 * r())
  posts.push(len - 0.18)
  // Horizontal planks between them, butted at a post every second or third bay.
  const joints = [0]
  for (let i = 2; i < posts.length - 1; i += 2 + floor(r() * 2)) joints.push(posts[i])
  joints.push(len)
  const courses = []
  for (let y = W - 0.45; y < T - 0.2; ) {
    const h = 0.22 + 0.08 * r()
    courses.push([y, min(T - 0.16, y + h)])
    y += h
  }
  for (const [y0, y1] of courses)
    for (let i = 1; i < joints.length; i++) {
      const k = r()
      let c = mix(boardBase, tarred ? 0x302a25 : 0x857864, k * 0.7)
      // Green and black where the water wets them, fresher where a board was renewed.
      if (y1 < W + 0.75) c = mix(c, 0x34402b, 0.6 - (y0 - W) * 0.5)
      else if (k > 0.92) c = mix(c, 0xa7875f, 0.6)
      plane(b, joints[i - 1], y0, joints[i], y1 - 0.018, o - 0.075 + 0.02 * r(), c, 'wood')
    }
  // The tide line and the slime below it on the boards.
  plane(b, 0, W - 0.5, len, W + 0.32 + 0.1 * r(), o - 0.045, 0x2b3322, 'wood')
  const braced = r() < 0.3
  for (let i = 0; i < posts.length; i++) {
    const u = posts[i]
    const proud = r() < 0.15 ? 0.3 + 0.35 * r() : 0.02 + 0.06 * r()
    const head = T + proud
    const lean = (r() - 0.5) * 0.04
    const c = mix(tarred ? 0x3a3029 : 0x8f8170, 0xb0a492, r() * 0.5)
    b.box(u, (head + W - 0.8) / 2, o + 0.06, 0.19 + 0.05 * r(), head - W + 0.8, 0.2, c, [lean, 0, lean * 0.5], 'wood')
    b.box(u, W + 0.1, o + 0.065, 0.27, 0.8, 0.27, 0x2f3826, [lean, 0, lean * 0.5], 'wood')
    // A land-tie through every second post, held by a key.
    if (i % 2 === 1) {
      b.box(u, T - 0.42, o + 0.25, 0.15, 0.15, 0.22, shade(c, 0.8), null, 'wood')
      b.box(u, T - 0.42, o + 0.37, 0.05, 0.32, 0.06, 0x4a3b2c, null, 'wood')
    }
    if (braced && i % 3 === 1 && i < posts.length - 1)
      b.beam([u, T - 0.75, o + 0.14], [u + 0.15, W - 0.35, o + 1.35 + 0.3 * r()], 0.17, 0.17, mix(c, 0x2f3826, 0.3), 'wood')
  }
  // Walings across the posts.
  const wc = tarred ? 0x2e2924 : mix(tone.greyOak, 0x7d6f60, 0.5)
  b.box(len / 2, T - 0.42, o + 0.2, len, 0.2, 0.14, wc, null, 'wood')
  if (r() < 0.6) b.box(len / 2, W + 0.8, o + 0.2, len, 0.18, 0.13, mix(wc, 0x34402b, 0.5), null, 'wood')
  // The capping plank over the edge.
  b.box(len / 2, T - 0.07, (back + o + 0.14) / 2, len + 0.02, 0.14, o + 0.14 - back, tarred ? 0x302924 : mix(tone.greyOak, 0x6d6152, 0.4), null, 'wood')
  return posts
}

function rubble(b, s, len, r) {
  const { o, T } = s
  const c = mix(0xb4b2a8, 0x8c8a80, r())
  const hi = T - 0.22
  // A battered face of Kentish rag, and returns at each end.
  quad(b, [0, low, o + 0.3], [len, low, o + 0.3], [len, hi, o], [0, hi, o], c, 'cobble', [
    [0, low * 0.9],
    [len * 0.9, low * 0.9],
    [len * 0.9, hi * 0.9],
    [0, hi * 0.9],
  ])
  for (const u of [0, len]) quad(b, [u, low, back], [u, low, o + 0.3], [u, hi, o], [u, hi, back], shade(c, 0.85), 'cobble', [[0, 0], [1, 0], [1, 2], [0, 2]])
  // Lime-pointed patches and brick repairs.
  if (r() < 0.3) {
    const u0 = r() * (len - 2),
      u1 = u0 + 0.7 + 0.9 * r(),
      y0 = W + 0.7 + 0.4 * r(),
      y1 = min(hi - 0.2, y0 + 0.5 + 0.7 * r())
    quad(b, [u0, y0, batter(s, y0) + 0.012], [u1, y0, batter(s, y0) + 0.012], [u1, y1, batter(s, y1) + 0.012], [u0, y1, batter(s, y1) + 0.012], mix(mix(0xc99a84, c, 0.45), 0x7a5a48, r() * 0.4), 'brick', [
      [u0, y0],
      [u1, y0],
      [u1, y1],
      [u0, y1],
    ])
  }
  // Weed and wet at the foot, uneven along the length.
  for (let u = 0; u < len - 0.01; ) {
    const step = min(len - u, 0.9 + 1.6 * r()),
      h = W + 0.28 + 0.3 * r()
    quad(b, [u, W - 0.4, batter(s, W - 0.4) + 0.01], [u + step, W - 0.4, batter(s, W - 0.4) + 0.01], [u + step, h, batter(s, h) + 0.01], [u, h, batter(s, h) + 0.01], mix(0x3b4630, 0x4d4a35, r()), 'stone')
    u += step
  }
  // Rough coping slabs, each laid a little differently.
  for (let u = 0; u < len - 0.05; ) {
    const l = min(len - u, 0.55 + 0.6 * r())
    b.box(u + l / 2, T - 0.11, (back + o + 0.06) / 2, l - 0.025, 0.22 + 0.03 * r(), o + 0.06 - back, mix(0xcfc5ae, 0x938a78, r() * 0.7), [(r() - 0.5) * 0.02, 0, (r() - 0.5) * 0.02], 'stone')
    u += l
  }
  // Rubbing posts against the face.
  if (r() < 0.55)
    for (let u = 0.8 + r(); u < len - 0.5; u += 2.6 + r() * 1.5) {
      const a = W - 0.5,
        e = T - 0.32
      b.beam([u, a, batter(s, a) + 0.12], [u, e, batter(s, e) + 0.12], 0.2, 0.2, mix(tone.greyOak, 0x3a3029, r() * 0.6), 'wood')
    }
  // A drain mouth with its brown stain.
  if (r() < 0.3) {
    const u = 0.8 + r() * (len - 1.6),
      y = W + 0.75 + 0.5 * r()
    b.box(u, y, batter(s, y) + 0.015, 0.42, 0.4, 0.04, 0x1a1612, null, 'base')
    quad(b, [u - 0.22, W - 0.1, batter(s, W - 0.1) + 0.014], [u + 0.25, W - 0.1, batter(s, W - 0.1) + 0.014], [u + 0.18, y - 0.2, batter(s, y - 0.2) + 0.014], [u - 0.18, y - 0.2, batter(s, y - 0.2) + 0.014], 0x4f4332, 'stone')
  }
}

function ashlar(b, s, len, r, brick = false) {
  const { o, T } = s
  const skin = brick ? 'brick' : 'stone'
  const c = brick ? mix(tone.brick, 0xc89a86, r() * 0.4) : mix(0xe4d8c0, 0xc4b89f, r() * 0.5)
  const hi = T - 0.2
  plane(b, 0, W + 1.0, len, hi, o, c, skin)
  // Darker and greener towards the water.
  plane(b, 0, low, len, W + 1.0, o, mix(c, 0x76705c, 0.45), skin)
  plane(b, 0, W - 0.4, len, W + 0.35 + 0.08 * r(), o + 0.008, 0x3f4a33, 'stone')
  for (const u of [0, len]) quad(b, [u, low, back], [u, low, o], [u, hi, o], [u, hi, back], shade(c, 0.85), skin, [[0, 0], [1, 0], [1, 2], [0, 2]])
  // An offset course above the tide and a moulded coping.
  b.box(len / 2, W + 1.02, o + 0.05, len, 0.14, 0.12, mix(0xd8ccb2, 0x8e8774, 0.35), null, 'stone')
  b.box(len / 2, T - 0.1, (back + o + 0.1) / 2, len, 0.2, o + 0.1 - back, mix(0xddd1b8, 0xb5aa93, r() * 0.5), null, 'stone')
  b.box(len / 2, T - 0.24, o + 0.07, len, 0.1, 0.1, 0xc8bca3, null, 'stone')
  if (brick) for (let u = 0; u <= len; u += len / max(1, Math.round(len / 4.5))) b.box(u, (hi + W + 1.0) / 2, o + 0.04, 0.5, hi - W - 1.0, 0.1, 0xddd1b8, null, 'stone')
}

// An arched opening in a frontage, its water continuing inside.
function arch(b, s, len, u, w, rise) {
  const hl = hole({ u, y: W - 0.6, w, h: rise + 0.6, head: 'four', fill: 'dark', depth: 3.4, dress: 0xb3a88f })
  return hl
}

export function wall(b) {
  const segs = frontages()
  for (const s of segs) {
    const r = rng(s.seed)
    facade(b, [face, s.z], [face, s.Z], (len) => {
      if (s.name === 'Fleet mouth' || (s.name === 'Dowgate' && s.z < -68 && s.Z > -70)) {
        // Fleet: Bridewell bridge over the mouth. Dowgate: the Walbrook's outfall.
        const fleet = s.name === 'Fleet mouth'
        const holes = [arch(b, s, len, fleet ? -362 - s.z : -69.3 - s.z, fleet ? 7.2 : 2.2, fleet ? 2.0 : 1.3)]
        const c = 0xd6caaf
        pierced(b, len, s.T - 0.2, holes, c, 'stone', () => low + 0.4)
        for (const hl of holes) {
          opening(b, hl)
          b.box((hl.u0 + hl.u1) / 2, W - 0.02, -1.7, hl.u1 - hl.u0, 0.04, 3.4, 0x2c3a38, null, 'base')
        }
        plane(b, 0, W - 0.4, holes[0].u0, W + 0.35, 0.008, 0x3f4a33, 'stone')
        plane(b, holes[0].u1, W - 0.4, len, W + 0.35, 0.008, 0x3f4a33, 'stone')
        b.box(len / 2, s.T - 0.1, (back + 0.1) / 2, len, 0.2, 0.1 - back, 0xd8ccb2, null, 'stone')
        s.o = 0
        return
      }
      if (s.kind === 'timber') s.posts = timber(b, s, len, r)
      else if (s.kind === 'rag') rubble(b, s, len, r)
      else ashlar(b, s, len, r, s.kind === 'brick')
    })
  }
  // Billingsgate and Tower Dock were inlets cut back into the bank. The
  // ground here cannot be cut, so their mouths are marked by stone returns
  // standing out from the line, with fender posts on their faces.
  for (const z of [70.2, 83.8, 214.6, 235.4]) {
    const T = top + 0.36,
      d = 1.15
    facade(b, [face, z - 0.5], [face, z + 0.5], (len) => {
      b.box(len / 2, (T + low) / 2, d / 2, len, T - low, d, mix(0xd8ccb2, 0xb5aa93, 0.4), null, 'stone')
      b.box(len / 2, W + 0.05, d / 2 + 0.01, len + 0.02, 0.9, d + 0.02, 0x3f4a33, null, 'stone')
      b.box(len / 2, T + 0.08, d / 2, len + 0.1, 0.16, d + 0.1, 0xddd1b8, null, 'stone')
      for (const u of [0.15, len - 0.15]) b.box(u, (W - 0.5 + T - 0.3) / 2, d + 0.1, 0.18, T - W - 0.2, 0.18, mix(tone.greyOak, 0x3a3029, 0.4), null, 'wood')
    })
  }
  return segs
}

// The foreshore: gravel against the wall, mud beyond, then the wash.
// Its width is a smooth field along the bank, narrowed to nothing at each
// stair, the bridge and the castle so the boats keep their water.
export function foreshoreWidth(z) {
  let w = 0.8 + 2.9 * field(z, 23, 1) ** 1.4 + 0.6 * field(z, 6, 2)
  for (const [a, e] of gaps()) {
    const pad = a === castle[0] ? 2 : e - a > 5 ? 10 : 2.6
    const d = z < a ? a - z : z > e ? z - e : 0
    w *= min(1, max(0, (d - pad * 0.4) / pad))
  }
  return w
}
const silt = (w, d) => W + 0.1 + 0.09 * (w - d)
const pebble = [0x7d7465, 0x8c8272, 0x6a6052, 0xa09481, 0x5e574b, 0x9b8f7b]

export function foreshore(b, segs) {
  for (const s of segs) {
    if (s.name === 'Fleet mouth') continue
    const r = rng(s.seed + 5)
    const live = s.z > -660 && s.z < 520
    facade(b, [face, s.z], [face, s.Z], (len) => {
      const n = max(2, Math.ceil(len / 1.6))
      const at = (i) => (len * i) / n
      const wide = []
      for (let i = 0; i <= n; i++) wide.push(foreshoreWidth(s.z + at(i)))
      if (wide.every((w) => w < 0.05)) return
      const inner = batter(s, W + 0.3) - 0.04
      for (let i = 0; i < n; i++) {
        const u0 = at(i),
          u1 = at(i + 1),
          a = wide[i],
          c = wide[i + 1]
        if (a < 0.02 && c < 0.02) continue
        const p = (u, w, k) => [u, silt(w, k * w), inner + k * w]
        const strip = (lo, hi, colour, dim) => {
          b.face(p(u0, a, hi), p(u1, c, hi), p(u1, c, lo), p(u0, a, lo), colour, 'earth', [(u1 - u0) * 0.42, (a + c) * 0.21 * (hi - lo)], [dim, dim, 1, 1])
        }
        strip(0, 0.35, mix(0x8e8070, 0x7a6f5e, r()), 0.9)
        strip(0.35, 1, mix(0x6f6350, 0x5f5444, r()), 0.75)
        const wash = (u, w) => [u, W - 0.25, inner + w + 0.45]
        b.face(wash(u0, a), wash(u1, c), p(u1, c, 1), p(u0, a, 1), 0x564f3d, 'earth')
      }
      if (!live) return
      // Standing water in the hollows, and green weed by the wall's foot.
      for (let j = 0; j < len / 4; j++) {
        const u = r() * len,
          w = foreshoreWidth(s.z + u)
        if (w < 1.2) continue
        const d = (0.3 + 0.5 * r()) * w,
          y = silt(w, d) + 0.012,
          a = 0.2 + 0.45 * r(),
          e = 0.12 + 0.22 * r()
        const p = [[-1, 0.1], [-0.5, 1], [0.6, 0.8], [1, -0.1], [0.4, -1], [-0.6, -0.8]].map(([x, z]) => [u + x * a * (0.8 + 0.4 * r()), y, inner + d + z * e])
        b.face(p[0], p[1], p[2], p[3], 0x2f3634, 'glaze')
        b.face(p[0], p[3], p[4], p[5], 0x2f3634, 'glaze')
      }
      for (let u = 0; u < len - 0.3; u += 0.6 + 1.6 * r()) {
        const w = foreshoreWidth(s.z + u)
        if (w < 0.6) continue
        const l = 0.3 + 0.6 * r(),
          e = 0.1 + 0.2 * r()
        const y0 = silt(w, 0) + 0.008,
          y1 = silt(w, e) + 0.008
        b.face([u, y1, inner + e], [u + l, y1, inner + e * 0.7], [u + l, y0, inner + 0.02], [u, y0, inner + 0.02], mix(0x4a5236, 0x3f4433, r()), 'earth')
      }
      // Flints, pebbles, oyster shells, sherds and bone.
      const count = floor(len * 1.1)
      for (let j = 0; j < count; j++) {
        const u = r() * len,
          w = foreshoreWidth(s.z + u)
        if (w < 0.5) continue
        const d = (0.12 + 0.85 * r()) * w,
          y = silt(w, d),
          z = inner + d
        const t = r()
        if (t < 0.55) {
          const size = 0.05 + 0.14 * r() ** 2
          b.cyl(u, y, z, size * 0.55, size, size * 0.5, pebble[floor(r() * pebble.length)], 5, [0, r() * PI, 0.1], 'earth')
        } else if (t < 0.8) b.cyl(u, y + 0.006, z, 0.05, 0.06, 0.014, mix(0xd8cfbb, 0xa39a86, r()), 6, [r() * 0.4, r() * PI, 0.2], 'base')
        else if (t < 0.93) b.box(u, y + 0.01, z, 0.09 + 0.05 * r(), 0.014, 0.06, r() < 0.3 ? 0x6d7a3e : mix(0xa45c3a, 0x7d4a33, r()), [r() * 0.5, r() * PI, 0.2], 'base')
        else b.box(u, y + 0.015, z, 0.22, 0.03, 0.035, 0xd9d0bb, [0, r() * PI, 0.1], 'base')
      }
      // Stumps of an older revetment further out, in a broken line.
      if (r() < 0.55) {
        const u0 = r() * len * 0.5,
          u1 = min(len, u0 + 2 + 5 * r())
        const k = 0.45 + 0.3 * r()
        for (let u = u0; u < u1; u += 0.45 + 0.45 * r()) {
          const w = foreshoreWidth(s.z + u)
          if (w < 1.1) continue
          const d = k * w,
            y = silt(w, d),
            h = 0.06 + 0.4 * r() ** 2
          b.cyl(u, y + h / 2 - 0.05, inner + d, 0.09 + 0.05 * r(), 0.12, h + 0.1, mix(0x3b3025, 0x5a4a38, r()), 6, [(r() - 0.5) * 0.3, r(), (r() - 0.5) * 0.3], 'wood')
        }
      }
      // A mooring chain down the face and out across the mud.
      if (r() < 0.1) {
        const u = 1 + r() * (len - 2),
          w = foreshoreWidth(s.z + u)
        const ring = [u, s.T - 0.85, s.o + 0.05]
        const path = [ring, [u + 0.05, W + 0.4, batter(s, W + 0.4) + 0.06], [u + 0.4, silt(w, w * 0.5), inner + w * 0.5], [u + 0.9, silt(w, w * 0.9) - 0.05, inner + w * 0.95]]
        b.add(ringGeometry, ...ring, 1, 1, 1, 0x3a2d22, [PI / 2, 0, 0], 'metal')
        for (let i = 1; i < path.length; i++) {
          const [p, q] = [path[i - 1], path[i]]
          const L = hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]),
            m = max(2, floor(L / 0.11))
          for (let k = 0; k < m; k++) {
            const f = (k + 0.5) / m
            const x = p[0] + (q[0] - p[0]) * f,
              y = p[1] + (q[1] - p[1]) * f,
              z = p[2] + (q[2] - p[2]) * f
            b.box(x, y, z, 0.08, 0.026, k % 2 ? 0.045 : 0.02, 0x4a3526, [k % 2 ? 0 : PI / 2, atan2(q[0] - p[0], q[2] - p[2]), 0], 'metal')
          }
        }
      }
      // A worn-out boat left on the mud.
      if (r() < 0.07) {
        const u = 2 + r() * (len - 4),
          w = foreshoreWidth(s.z + u)
        if (w > 2.4) hulk(b, u, silt(w, w * 0.55), inner + w * 0.55, r)
      }
    })
  }
}
const ringGeometry = new T.TorusGeometry(0.11, 0.018, 4, 10)

// An old boat bedded in the mud, a plank or two gone.
function hulk(b, u, y, z, r) {
  const L = 4.2,
    B = 1.1,
    d = 0.45
  b.local(u, y - 0.15, z, (r() - 0.5) * 0.5, () => {
    const c = mix(0x4c3e30, 0x6a5a48, r())
    b.box(0, 0.02, 0, L, 0.12, 0.14, shade(c, 0.8), null, 'wood')
    for (const sd of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        if (sd > 0 && k === 1) continue
        const y0 = 0.05 + k * 0.15,
          y1 = y0 + 0.14
        const at = (yy, half) => (half * (B / 2) * (0.35 + (0.65 * yy) / d))
        b.face([-L / 2 + 0.4 - k * 0.12, y0, sd * at(y0, 0.4)], [L / 2 - 0.4 + k * 0.12, y0, sd * at(y0, 0.4)], [L / 2 - 0.3 + k * 0.12, y1, sd * at(y1, 1)], [-L / 2 + 0.3 - k * 0.12, y1, sd * at(y1, 1)], shade(c, 1 - k * 0.07), 'wood')
      }
      b.box(0, d + 0.02, sd * B * 0.5, L - 0.5, 0.06, 0.07, shade(c, 0.9), null, 'wood')
    }
    for (let x = -L / 2 + 0.7; x < L / 2 - 0.5; x += 0.55) b.box(x, 0.25, 0, 0.06, 0.45, B * 0.85, shade(c, 0.7), null, 'wood')
    b.box(0.3, 0.4, 0, 0.25, 0.05, B * 0.95, c, null, 'wood')
  })
}

// A timber ladder from the mud to above the coping.
export function ladder(b, u, s) {
  const y0 = W - 0.3,
    y1 = s.T + 0.55
  const z = (s.kind === 'rag' ? batter(s, W) : s.o) + 0.32
  const c = mix(tone.greyOak, 0x5d5244, 0.4)
  for (const d of [-0.22, 0.22]) b.beam([u + d, y0, z + 0.15], [u + d, y1, z - 0.04], 0.07, 0.09, c, 'wood')
  for (let y = y0 + 0.3; y < y1 - 0.1; y += 0.3) {
    const k = (y - y0) / (y1 - y0)
    b.box(u, y, z + 0.15 - 0.19 * k, 0.44, 0.04, 0.05, y < W + 0.5 ? 0x3c4630 : c, null, 'wood')
  }
}

// A house of easement out over the water on two brackets, its pent roof
// running down outward, and the stain on the wall beneath it.
export function privy(b, u, y, from, s, { tiles = true, d = 1.25, posts = false } = {}) {
  const w = 1.05,
    h = 1.95
  const c = mix(tone.greyOak, 0x6b5a48, 0.4)
  const z0 = from,
    z1 = from + d
  // Floor and boarded walls.
  b.box(u, y, (z0 + z1) / 2, w + 0.1, 0.1, d, shade(c, 0.85), null, 'wood')
  for (const side of [-1, 1]) {
    quad(b, [u + (side * w) / 2, y, z0], [u + (side * w) / 2, y, z1], [u + (side * w) / 2, y + h - 0.25, z1], [u + (side * w) / 2, y + h, z0], c, 'wood', [[0, 0], [d, 0], [d, h], [0, h]])
    if (posts) b.box(u + (side * w) / 2, (y + W - 0.6) / 2, z1 - 0.1, 0.18, y - W + 0.6, 0.18, mix(c, 0x2f3826, 0.3), null, 'wood')
    else b.beam([u + (side * w) / 2, y - 0.05, z1 - 0.05], [u + (side * w) / 2, y - 1.3, z0 + 0.02], 0.14, 0.14, shade(c, 0.8), 'wood')
  }
  plane(b, u - w / 2, y, u + w / 2, y + h - 0.25, z1, c, 'wood')
  for (let k = -w / 2 + 0.18; k < w / 2; k += 0.18) b.box(u + k, y + (h - 0.25) / 2, z1 + 0.012, 0.025, h - 0.27, 0.02, shade(c, 0.7), null, 'wood')
  // A small square light near the top.
  b.box(u, y + h - 0.6, z1 + 0.02, 0.24, 0.2, 0.02, tone.dark, null, 'base')
  // The roof.
  quad(b, [u - w / 2 - 0.12, y + h + 0.04, z0 - 0.05], [u + w / 2 + 0.12, y + h + 0.04, z0 - 0.05], [u + w / 2 + 0.12, y + h - 0.3, z1 + 0.18], [u - w / 2 - 0.12, y + h - 0.3, z1 + 0.18], tiles ? tone.oldTile : 0x5a4c3e, tiles ? 'tiles' : 'wood', [[0, 0], [w, 0], [w, d], [0, d]])
  // What falls from it streaks the wall and the mud.
  const sz = s ? (s.kind === 'rag' ? batter(s, W + 1) : s.o) + 0.02 : z0 + 0.02
  const hi = min(y - 0.2, s ? s.T - 0.3 : y - 0.2)
  b.face([u - 0.4, W - 0.1, sz], [u + 0.45, W - 0.1, sz], [u + 0.08, hi, sz], [u - 0.04, hi, sz], 0x5a4a34, 'stone', [0.4, 1], [0.75, 0.75, 1.25, 1.25])
}

// Run fn(u, s, len) in the frame of the frontage that holds z.
export function at(b, segs, z, fn) {
  const s = segs.find((q) => z >= q.z && z < q.Z)
  if (s) facade(b, [face, s.z], [face, s.Z], (len) => fn(z - s.z, s, len))
}

// Ladders, privies, a washing stage and net poles along the bank.
export function dressing(b, segs) {
  segs.forEach((s, i) => {
    const len = s.Z - s.z
    if (s.kind === 'ashlar' || len < 5 || s.name === 'Fleet mouth' || hash(i * 7.3) > 0.24) return
    at(b, segs, s.z + len * (0.3 + 0.4 * hash(i)), (u, q) => ladder(b, u, q))
  })
  // Huntington House's back range stands on the wharf edge; its privy hangs
  // over the coping from the upper floor.
  at(b, segs, -168.5, (u, s) => privy(b, u, top + 4.1, back, s, { d: 1.7 }))
  // Common houses of easement on posts at the Vintry, below Billingsgate
  // and at St Katharine's, each reached by a plank from the quay.
  for (const z of [-99.5, 113, 372])
    at(b, segs, z, (u, s) => {
      const from = s.kind === 'rag' ? batter(s, top) + 0.1 : s.o + 0.28
      privy(b, u, s.T + 0.45, from, s, { tiles: z < 400, posts: true })
      b.box(u, s.T + 0.42, (back + from) / 2 + 0.3, 0.7, 0.06, from - back + 0.5, 0x7d6d5a, null, 'wood')
    })
  // A washing stage below St Magnus: a low platform on piles with steps
  // down from the quay, a bucking tub, a basket of linen and a beetle.
  at(b, segs, 41, (u, s) => {
    const y = W + 0.42,
      z0 = s.o + 0.25,
      z1 = z0 + 1.7,
      w = 2.6
    const c = mix(tone.greyOak, 0x6f6352, 0.3)
    for (let k = -w / 2 + 0.11; k < w / 2; k += 0.22) b.box(u + k, y, (z0 + z1) / 2, 0.2, 0.06, z1 - z0, mix(c, 0x4c473a, hash(k * 9)), null, 'wood')
    for (const du of [-w / 2 + 0.1, w / 2 - 0.1]) for (const z of [z0 + 0.1, z1 - 0.1]) b.box(u + du, (y + W - 0.8) / 2, z, 0.16, y - W + 0.8, 0.16, 0x3d3a2c, null, 'wood')
    b.box(u, y - 0.08, z1 - 0.05, w, 0.12, 0.12, shade(c, 0.8), null, 'wood')
    ladder(b, u - w / 2 + 0.35, s)
    b.cyl(u + 0.5, y + 0.25, z0 + 0.7, 0.36, 0.3, 0.45, 0x6b5238, 12, null, 'wood')
    b.cyl(u + 0.5, y + 0.44, z0 + 0.7, 0.33, 0.33, 0.02, 0x8a9590, 12, null, 'base')
    b.cyl(u - 0.3, y + 0.17, z0 + 1.1, 0.28, 0.22, 0.3, 0x9a7c50, 9, null, 'straw')
    b.oval(u - 0.3, y + 0.33, z0 + 1.1, 0.5, 0.16, 0.42, 0xe8e0cc)
    b.box(u + 0.05, y + 0.05, z1 - 0.3, 0.6, 0.04, 0.09, 0x8a6d4c, [0, 0.5, 0], 'wood')
    quad(b, [u - 1.1, y + 0.035, z0 + 0.2], [u - 0.2, y + 0.035, z0 + 0.2], [u - 0.2, y + 0.035, z0 + 0.75], [u - 1.1, y + 0.035, z0 + 0.75], 0xe4dccb, 'cloth', [[0, 0], [1, 0], [1, 1], [0, 1]])
  })
  // Net poles on the foreshore at St Katharine's, where fishermen lived,
  // and nets hung between them to dry.
  for (const z of [452, 466, 481])
    at(b, segs, z, (u, s) => {
      const w = foreshoreWidth(s.z + u)
      const inner = batter(s, W + 0.3)
      const d = inner + max(0.6, w * 0.6)
      const y = silt(max(w, 0.6), max(0.6, w * 0.6) - 0.2)
      for (const du of [0, 4.2]) b.cyl(u + du, y + 1.6, d, 0.06, 0.08, 3.4, 0x5d5040, 6, [0.03, 0, 0.02], 'wood')
      const sag = 0.5
      for (let k = 0; k < 6; k++) {
        const a = k / 6,
          e = (k + 1) / 6
        const ya = y + 3.1 - sag * 4 * a * (1 - a),
          ye = y + 3.1 - sag * 4 * e * (1 - e)
        quad(b, [u + 4.2 * a, ya - 1.6, d + 0.02], [u + 4.2 * e, ye - 1.6, d + 0.02], [u + 4.2 * e, ye, d], [u + 4.2 * a, ya, d], 0x5b4d3c, 'lattice', [[0, 0], [0.7, 0], [0.7, 1.6], [0, 1.6]])
      }
      b.beam([u, y + 3.15, d], [u + 4.2, y + 3.15, d], 0.03, 0.03, 0x6b5b48, 'wood')
    })
}
