// Carved stonework shared by the monuments: standing figures, crocketed
// pinnacles and gables, and moulded courses. Everything goes into the same
// batches as the walls around it, so it costs no extra draw call, and the
// 'stone' skin brings the photograph and the rain streaks with it. The soot
// in the folds and hollows is painted into the vertex colours.
// The shapes are guesses from surviving English work of the fifteenth
// century. No drawing shows the faces or dress of London's lost images.
import * as T from 'three'
import { mul } from './craft.js'
import { rng } from '../motion.js'

const { PI, sin, cos, max, min, abs, hypot } = Math
const gilt = 0xc9a045
// A broken edge is paler than the old face round it, and a hollow holds soot.
const FRESH = 1.16
// The photograph of the stone is a middling buff. Carved work was limestone,
// paler than the walls, so its vertex colours go a little over one.
export const LIFT = 1.42

let plain
// Triangles with flat faces and one shade for each corner. tris is a list of
// [p, q, r, shade] where shade is a number or three of them.
function carve(b, tris, colour, skin = 'stone') {
  if (!tris.length) return
  const pos = [], uv = [], shade = []
  for (const [p, q, r, s = 1] of tris) {
    // Lay the grain on whichever upright plane the face is closest to.
    const e = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], f = [r[0] - p[0], r[1] - p[1], r[2] - p[2]]
    const side = abs(e[1] * f[2] - e[2] * f[1]) > abs(e[0] * f[1] - e[1] * f[0])
    ;[p, q, r].forEach((v, i) => {
      pos.push(...v)
      // Magnified, so that no course joint crosses a figure.
      uv.push((side ? v[2] : v[0]) * 0.13 + 0.31, v[1] * 0.16 + 0.27)
      shade.push((typeof s === 'number' ? s : s[i]) * (skin === 'stone' ? LIFT : 1))
    })
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.computeVertexNormals()
  b.add(g, 0, 0, 0, 1, 1, 1, colour, null, skin)
  const bin = b.bins.get(skin), from = bin.color.length - shade.length * 3
  shade.forEach((k, i) => {
    for (let j = 0; j < 3; j++) bin.color[from + i * 3 + j] *= k
  })
  g.dispose()
}
const quad = (out, a, b, c, d, s = 1) => {
  const at = typeof s === 'number' ? [s, s, s, s] : s
  out.push([a, b, c, [at[0], at[1], at[2]]], [a, c, d, [at[0], at[2], at[3]]])
}
// Join rings of points, each ring with its own shade at every point.
function skinRings(out, rings, closed = true) {
  for (let j = 1; j < rings.length; j++) {
    const a = rings[j - 1], c = rings[j]
    const n = a.length, last = closed ? n : n - 1
    for (let i = 0; i < last; i++) {
      const k = (i + 1) % n
      quad(out, a[i].p, a[k].p, c[k].p, c[i].p, [a[i].s, a[k].s, c[k].s, c[i].s])
    }
  }
}
function fan(out, ring, apex, s = 1) {
  ring.forEach((v, i) => out.push([v.p, ring[(i + 1) % ring.length].p, apex, s]))
}
// A tapering limb of a few sides from p to q.
function limb(out, p, q, r0, r1, s = 1, n = 6, cap = 0) {
  const u = new T.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize()
  const v = new T.Vector3(0, abs(u.y) < 0.9 ? 1 : 0, abs(u.y) < 0.9 ? 0 : 1).cross(u).normalize()
  const w = u.clone().cross(v)
  const ring = (c, r) => Array.from({ length: n }, (_, i) => {
    const a = (i / n) * 2 * PI
    return { p: [c[0] + (v.x * cos(a) + w.x * sin(a)) * r, c[1] + (v.y * cos(a) + w.y * sin(a)) * r,
      c[2] + (v.z * cos(a) + w.z * sin(a)) * r], s: s * (i % 2 ? 0.86 : 1) }
  })
  const a = ring(p, r0), c = ring(q, r1)
  skinRings(out, [a, c])
  if (cap) fan(out, c, [q[0], q[1], q[2]], cap)
}
// A faceted lump, for hands, knops and orbs.
function lump(out, [x, y, z], rx, ry, rz, s = 1) {
  const at = [[x + rx, y, z], [x, y, z + rz], [x - rx, y, z], [x, y, z - rz]]
  for (let i = 0; i < 4; i++) {
    const p = at[i], q = at[(i + 1) % 4]
    out.push([p, [x, y + ry, z], q, s], [p, q, [x, y - ry, z], s * 0.8])
  }
}
function slab(out, [x, y, z], w, h, d, s = 1) {
  const p = (i, j, k) => [x + (i * w) / 2, y + (j * h) / 2, z + (k * d) / 2]
  quad(out, p(-1, -1, 1), p(1, -1, 1), p(1, 1, 1), p(-1, 1, 1), s)
  quad(out, p(1, -1, -1), p(-1, -1, -1), p(-1, 1, -1), p(1, 1, -1), s * 0.8)
  for (const i of [-1, 1]) quad(out, p(i, -1, -1), p(i, -1, 1), p(i, 1, 1), p(i, 1, -1), s * 0.86)
  quad(out, p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1), p(-1, 1, -1), s)
  quad(out, p(-1, -1, -1), p(1, -1, -1), p(1, -1, 1), p(-1, -1, 1), s * 0.62)
}

// The gown from the hem to the neck: height, half width, half depth and the
// depth of the folds, all as parts of the figure's height.
const GOWN = [
  [0, 0.172, 0.135, 0.3], [0.035, 0.158, 0.122, 0.3], [0.2, 0.128, 0.1, 0.28],
  [0.4, 0.118, 0.085, 0.22], [0.545, 0.125, 0.086, 0.1], [0.62, 0.098, 0.07, 0.08],
  [0.705, 0.122, 0.082, 0.04], [0.775, 0.152, 0.076, 0], [0.808, 0.09, 0.06, 0],
  [0.836, 0.036, 0.036, 0],
]
// The head from chin to crown: height, half width, half depth, how far forward.
const HEAD = [
  [0.826, 0.026, 0.03, 0.018], [0.846, 0.046, 0.048, 0.012], [0.882, 0.056, 0.058, 0.008],
  [0.918, 0.058, 0.06, 0.006], [0.95, 0.048, 0.052, 0.002], [0.97, 0.026, 0.03, 0],
]

// A carved figure h high standing on y, facing +z. Options:
//   head    'crown', 'veil', 'queen' (crown over veil), 'mitre', 'hood' or 'bare'
//   hold    'sceptre', 'sword', 'orb' (with the sceptre), 'book', 'child', 'pray' or 'none'
//   beard   true for an old king or an apostle
//   worn    0 (fresh) to 1 (black with soot and pitted)
//   broken  { head, hands, face, at: fraction of the height left standing }
//   seed    changes the folds, the sway and the turn of the head
export function figure(b, x, y, z, h, o = {}) {
  const { colour = 0xe6d9bd, head = 'bare', hold = 'none', beard = false, worn = 0.35,
    broken = {}, seed = 1, mantle = true, base = true, gold = false, turn = 0 } = o
  const roll = rng(seed * 2654435 + 1594)
  const sway = (roll() < 0.5 ? -1 : 1) * (0.012 + 0.016 * roll())
  const phase = roll() * 6, lean = (roll() - 0.5) * 0.24
  const soot = 1 - 0.3 * worn
  const metal = gold ? gilt : mul(colour, 0.92).getHex()
  const tone = mul(colour, 0.95 + 0.1 * roll()).getHex()
  b.local(x, y, z, turn, () => {
    const foot = base ? 0.052 * h : 0
    if (base) carveBase(b, h, tone, soot)
    const H = h - foot
    // A scale up from parts of the height, leaning with the hips.
    const at = (px, py, pz) => [(px + sway * sin(PI * min(1, py / 0.86))) * H, foot + py * H, pz * H]
    const out = [], broke = broken.at ?? 1
    // The gown. Every other point is the bottom of a fold, and the folds
    // wander a little as they fall.
    const N = 18
    const folds = Array.from({ length: N }, () => 0.55 + 0.75 * roll())
    const ringAt = (py, rx, rz, deep, grow = 1, jag = 0) => Array.from({ length: N }, (_, i) => {
      const a = ((i + 0.22 * sin(phase + py * 7 + i)) / N) * 2 * PI
      const valley = i % 2
      const r = grow * (valley ? 1 - deep * folds[i] : 1 + deep * 0.14 * folds[i])
      const front = max(0, cos(a))
      // The hem breaks over the feet and lies forward on the base.
      const toe = py < 0.04 ? 0.04 * front * front : 0
      const top = jag ? py + jag * (roll() - 0.5) : py
      return { p: at(sin(a) * rx * r, top, cos(a) * rz * r + toe),
        s: (valley ? soot * (1 - deep * 1.2) : 1.03) * (py < 0.02 ? 0.82 : 1) }
    })
    const rings = []
    for (let j = 0; j < GOWN.length; j++) {
      const [py, rx, rz, deep] = GOWN[j]
      if (py > broke) {
        // Snapped off: a ragged, paler break across the figure.
        const [qy, qx, qz, qd] = GOWN[j - 1]
        const k = (broke - qy) / (py - qy)
        const last = ringAt(broke, qx + (rx - qx) * k, qz + (rz - qz) * k, qd, 1, 0.09)
        rings.push(last)
        const core = last.map(v => ({ p: v.p, s: FRESH }))
        fan(out, core, at(0.02 * (roll() - 0.5), broke + 0.02, 0), FRESH * 0.95)
        break
      }
      rings.push(ringAt(py, rx, rz, deep))
    }
    skinRings(out, rings)
    // Toes under the hem.
    for (const s of [-1, 1]) lump(out, at(s * 0.055, 0.016, 0.162 + 0.012 * (s > 0)), 0.028 * H, 0.018 * H, 0.04 * H, 0.9)
    if (broke < 1) return carve(b, out, tone)
    // A girdle, and the neckline over the shoulders.
    skinRings(out, [ringAt(0.612, 0.104, 0.076, 0.03, 1), ringAt(0.632, 0.106, 0.078, 0.03, 1)]
      .map((ring, j) => ring.map(v => ({ p: v.p, s: j ? 1.08 : 0.8 }))))
    if (mantle) {
      // A cloak open down the front, its two edges hanging in front of the arms.
      const cloak = [[0.085, 0.19, 0.15], [0.3, 0.172, 0.13], [0.55, 0.17, 0.115], [0.7, 0.178, 0.1], [0.788, 0.152, 0.086], [0.815, 0.075, 0.064]]
      const M = 14
      skinRings(out, cloak.map(([py, rx, rz]) => Array.from({ length: M + 1 }, (_, i) => {
        const a = (0.29 + (i / M) * 1.42) * PI
        const ridge = i % 2 ? (py < 0.7 ? 0.86 : 0.97) : 1.05
        return { p: at(sin(a) * rx * ridge, py, cos(a) * rz * ridge - 0.012), s: i % 2 ? soot * 0.74 : 0.97 }
      })), false)
    }
    // Arms: down from the shoulder to the elbow, then forward to the hands.
    const hands = { sceptre: [[-0.055, 0.6], [0.066, 0.66]], orb: [[-0.075, 0.64], [0.07, 0.66]],
      sword: [[-0.012, 0.645], [0.03, 0.605]], book: [[-0.075, 0.635], [0.06, 0.685]],
      child: [[-0.1, 0.59], [0.075, 0.625]], pray: [[-0.016, 0.69], [0.016, 0.69]],
      none: [[-0.045, 0.6], [0.045, 0.6]] }[hold]
    hands.forEach(([hx, hy], i) => {
      const s = i ? 1 : -1
      const shoulder = at(s * 0.135, 0.765, -0.004), elbow = at(s * 0.166, 0.605, 0.012)
      const wrist = at(hx, hy, 0.112)
      limb(out, shoulder, elbow, 0.046 * H, 0.04 * H, 0.95)
      const lost = broken.hands === true || broken.hands === s
      if (lost) {
        // The forearm struck off a little past the elbow.
        const cut = elbow.map((v, k) => v + (wrist[k] - v) * (0.18 + 0.22 * roll()))
        limb(out, elbow, cut, 0.042 * H, 0.038 * H, 0.95, 5, FRESH * 1.2)
      } else {
        limb(out, elbow, wrist, 0.04 * H, 0.03 * H, 1.02)
        lump(out, at(hx - s * 0.01, hy + 0.006, 0.128), 0.026 * H, 0.03 * H, 0.022 * H, 1.06)
      }
    })
    if (broken.head) {
      // A ragged stump of neck.
      fan(out, rings.at(-1), at(0.012, 0.862, 0), FRESH)
    } else carveHead(b, out, at, H, { head, beard, broken, lean: lean, metal, soot, gold })
    // The scar where the Child was broken out of her lap.
    if (hold === 'child' && broken.hands) {
      const p = (px, py, proud) => at(px, py, 0.074 + proud * 0.6)
      for (const [a, c, d] of [[[-0.075, 0.59], [-0.01, 0.575], [-0.045, 0.66]], [[-0.01, 0.575], [0.015, 0.65], [-0.045, 0.66]],
        [[-0.045, 0.66], [0.015, 0.65], [-0.025, 0.72]]])
        out.push([p(...a, 0.02), p(...c, 0.022), p(...d, 0.016), 0.8 + 0.2 * (a[1] > 0.6)])
    }
    carve(b, out, tone)
    if (broken.hands !== true) attribute(b, at, H, hold, hands, { metal, tone, gold, soot, broken })
  })
}
function carveBase(b, h, colour, soot) {
  const out = []
  const ring = (py, r, s) => Array.from({ length: 8 }, (_, i) => {
    const a = ((i + 0.5) / 8) * 2 * PI
    return { p: [sin(a) * r * h, py * h, cos(a) * r * 0.86 * h], s }
  })
  const top = ring(0.052, 0.2, 1.08)
  skinRings(out, [ring(0, 0.155, soot * 0.7), ring(0.018, 0.165, soot * 0.82),
    ring(0.033, 0.205, 1), top])
  fan(out, top, [0, 0.052 * h, 0], 0.9)
  carve(b, out, colour)
}
function carveHead(b, out, at, H, { head, beard, broken, lean, metal, soot, gold }) {
  const turned = (px, py, pz) => at(px * cos(lean) + pz * sin(lean), py, pz * cos(lean) - px * sin(lean))
  const n = 10
  const rings = HEAD.map(([py, rx, rz, fwd]) => Array.from({ length: n }, (_, i) => {
    const a = (i / n) * 2 * PI
    return { p: turned(sin(a) * rx, py, cos(a) * rz + fwd), s: py < 0.85 ? 0.92 : 1.05 }
  }))
  skinRings(out, rings)
  fan(out, rings.at(-1), turned(0, 0.98, 0), 1)
  // Neck shadow under the chin.
  fan(out, rings[0].map(v => ({ p: v.p })), turned(0, 0.826, 0), 0.6)
  const face = 0.066
  if (broken.face) {
    // The face chipped away to a flat, paler scar.
    quad(out, turned(-0.034, 0.856, face - 0.006), turned(0.022, 0.868, face), turned(0.036, 0.92, face - 0.002),
      turned(-0.018, 0.934, face - 0.008), [FRESH, FRESH * 1.05, FRESH, FRESH * 0.94])
  } else {
    // Brow, the two shadowed eyes, nose and mouth.
    quad(out, turned(-0.047, 0.916, face - 0.008), turned(0, 0.922, face + 0.006), turned(0, 0.938, face - 0.004), turned(-0.04, 0.934, face - 0.012), 1.1)
    quad(out, turned(0, 0.922, face + 0.006), turned(0.047, 0.916, face - 0.008), turned(0.04, 0.934, face - 0.012), turned(0, 0.938, face - 0.004), 1.1)
    for (const s of [-1, 1])
      quad(out, turned(s * 0.008, 0.899, face + 0.001), turned(s * 0.038, 0.901, face - 0.006),
        turned(s * 0.038, 0.917, face - 0.004), turned(s * 0.006, 0.919, face + 0.003), 0.5 * soot)
    const bridge = turned(0, 0.918, face + 0.004), tip = turned(0, 0.878, face + 0.024)
    for (const s of [-1, 1]) {
      const wing = turned(s * 0.015, 0.876, face - 0.002)
      out.push([bridge, wing, tip, s > 0 ? 0.88 : 1.12])
      out.push([tip, wing, turned(0, 0.874, face), 0.55])
    }
    if (!beard) quad(out, turned(-0.019, 0.858, face - 0.002), turned(0.019, 0.858, face - 0.002), turned(0.015, 0.865, face), turned(-0.015, 0.865, face), 0.6)
  }
  if (beard) {
    const tip = turned(0, 0.775, 0.092)
    const jaw = [[-0.052, 0.872, 0.036], [-0.032, 0.856, 0.066], [0, 0.864, 0.074], [0.032, 0.856, 0.066], [0.052, 0.872, 0.036]]
    for (let i = 1; i < jaw.length; i++) out.push([turned(...jaw[i - 1]), turned(...jaw[i]), tip, i % 2 ? 0.82 : 1.08])
  }
  // Hair, hood or veil: a half shell behind the face, falling to the shoulders.
  const veil = head === 'veil' || head === 'queen' || head === 'hood'
  const fall = head === 'mitre' ? null : veil
    ? [[0.99, 0.03, 0.034], [0.968, 0.07, 0.072], [0.91, 0.083, 0.082], [0.84, 0.09, 0.08], [0.775, 0.13, 0.092]]
    : [[0.985, 0.028, 0.03], [0.966, 0.064, 0.068], [0.915, 0.076, 0.076], [0.855, 0.082, 0.072], [0.81, 0.074, 0.062]]
  if (fall) {
    const M = 10, from = veil ? 0.27 : 0.33
    skinRings(out, fall.map(([py, rx, rz]) => Array.from({ length: M + 1 }, (_, i) => {
      const a = (from + (i / M) * (2 - 2 * from)) * PI
      const lock = i % 2 ? (veil ? 0.93 : 0.86) : 1.03
      return { p: turned(sin(a) * rx * lock, py, cos(a) * rz * lock), s: i % 2 ? soot * 0.78 : veil ? 1.08 : 0.96 }
    })), false)
    // Close over the top of the head.
    const top = fall[0], crest = turned(0, 0.995, 0)
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 2 * PI, c = ((i + 1) / 8) * 2 * PI
      out.push([turned(sin(a) * top[1], top[0], cos(a) * top[2]), turned(sin(c) * top[1], top[0], cos(c) * top[2]), crest, 1])
    }
  }
  const trim = []
  if (head === 'crown' || head === 'queen') {
    const n = 8
    const band = (py, r) => Array.from({ length: n }, (_, i) => {
      const a = (i / n) * 2 * PI
      return { p: turned(sin(a) * r, py, cos(a) * r), s: 1 }
    })
    const low = band(0.944, 0.071), high = band(0.978, 0.075)
    skinRings(trim, [low, high])
    for (let i = 0; i < n; i++) {
      const p = high[i].p, q = high[(i + 1) % n].p, a = ((i + 0.5) / n) * 2 * PI
      trim.push([p, q, turned(sin(a) * 0.092, i % 2 ? 1.008 : 1.028, cos(a) * 0.092), 0.9])
    }
  } else if (head === 'mitre') {
    for (const s of [-1, 1])
      trim.push([turned(-0.056, 0.944, s * 0.04), turned(0.056, 0.944, s * 0.04), turned(0, 1.07, s * 0.008), s > 0 ? 1.08 : 0.8])
    for (const s of [-1, 1])
      trim.push([turned(s * 0.056, 0.944, 0.04), turned(s * 0.056, 0.944, -0.04), turned(0, 1.07, 0), 0.8])
  }
  carve(b, trim, gold ? gilt : mul(metal, 1.04).getHex(), gold ? 'base' : 'stone')
}
// What the figure holds. A broken attribute is only the part left in the hand.
function attribute(b, at, H, hold, hands, { metal, tone, gold, soot, broken }) {
  const out = [], stoneOut = []
  const [left, right] = hands
  const short = broken.hands !== undefined
  if (hold === 'sceptre' || hold === 'orb') {
    const lo = at(right[0] - 0.012, right[1] - 0.075, 0.13)
    const hi = at(right[0] + 0.05, short ? right[1] + 0.07 : 0.885, 0.12)
    limb(out, lo, hi, 0.01 * H, 0.011 * H, 1, 4, 1)
    if (!short) {
      lump(out, hi, 0.022 * H, 0.03 * H, 0.022 * H)
      for (const s of [-1, 1]) lump(out, [hi[0] + s * 0.03 * H, hi[1] + 0.018 * H, hi[2]], 0.016 * H, 0.03 * H, 0.012 * H)
    }
  }
  if (hold === 'orb') {
    const c = at(left[0] + 0.004, left[1] + 0.045, 0.13)
    lump(out, c, 0.038 * H, 0.038 * H, 0.038 * H)
    slab(out, [c[0], c[1] + 0.058 * H, c[2]], 0.01 * H, 0.04 * H, 0.01 * H)
    slab(out, [c[0], c[1] + 0.062 * H, c[2]], 0.03 * H, 0.01 * H, 0.01 * H)
  }
  if (hold === 'sword') {
    const hilt = at(0.008, 0.655, 0.137)
    const tip = at(0.008, short ? 0.4 : 0.1, short ? 0.15 : 0.19)
    limb(out, hilt, tip, 0.017 * H, short ? 0.012 * H : 0.004 * H, 1, 4, 1)
    slab(out, [hilt[0], hilt[1] - 0.012 * H, hilt[2]], 0.11 * H, 0.016 * H, 0.022 * H)
    limb(out, hilt, at(0.008, 0.7, 0.137), 0.011 * H, 0.011 * H, 0.9, 4)
    lump(out, at(0.008, 0.71, 0.137), 0.019 * H, 0.019 * H, 0.019 * H)
  }
  if (hold === 'book') {
    const c = at(0.022, 0.665, 0.128)
    slab(stoneOut, c, 0.095 * H, 0.115 * H, 0.032 * H, 1.06)
    slab(stoneOut, [c[0], c[1], c[2] + 0.02 * H], 0.014 * H, 0.118 * H, 0.008 * H, 0.7)
  }
  if (hold === 'child') {
    // The child sits on one arm, turned a little towards the street.
    const x = -0.066
    limb(stoneOut, at(x, 0.585, 0.105), at(x - 0.008, 0.715, 0.098), 0.052 * H, 0.032 * H, 1.04, 7, 1)
    limb(stoneOut, at(x, 0.605, 0.11), at(x + 0.04, 0.58, 0.165), 0.028 * H, 0.016 * H, 0.95, 5, 1)
    limb(stoneOut, at(x + 0.01, 0.69, 0.11), at(x + 0.055, 0.655, 0.15), 0.014 * H, 0.012 * H, 1, 4, 1)
    lump(stoneOut, at(x - 0.008, 0.755, 0.106), 0.035 * H, 0.043 * H, 0.035 * H, 1.1)
    for (const s of [-1, 1]) lump(stoneOut, at(x - 0.008 + s * 0.012, 0.76, 0.138), 0.007 * H, 0.005 * H, 0.005 * H, 0.45 * soot)
  }
  carve(b, out, gold ? gilt : mul(metal, 0.94).getHex(), gold ? 'base' : 'stone')
  carve(b, stoneOut, tone)
}

// A crocket: a leaf curling up and out of a sloping edge. out is the unit
// direction it springs in, along the ground.
function crocket(tris, [x, y, z], [ox, oz], size) {
  const sx = -oz * size * 0.45, sz = ox * size * 0.45
  const tip = [x + ox * size, y + size * 0.55, z + oz * size]
  const curl = [x + ox * size * 0.62, y + size * 0.95, z + oz * size * 0.62]
  const a = [x + sx, y - size * 0.35, z + sz], c = [x - sx, y - size * 0.35, z - sz]
  const top = [x, y + size * 0.55, z]
  tris.push([a, c, tip, 0.7], [a, tip, curl, 1.02], [c, curl, tip, 0.94], [a, curl, top, 1.08], [c, top, curl, 0.9])
}
// The carved flower on top of a pinnacle or gable, h high from its neck.
function poppy(tris, x, y, z, h) {
  lump(tris, [x, y + 0.1 * h, z], 0.14 * h, 0.1 * h, 0.14 * h, 0.9)
  for (const [at, size] of [[0.42, 0.34], [0.72, 0.22]])
    for (const out of [[1, 0], [-1, 0], [0, 1], [0, -1]]) crocket(tris, [x, y + at * h, z], out, size * h)
  lump(tris, [x, y + 0.92 * h, z], 0.1 * h, 0.15 * h, 0.1 * h, 1.1)
}
export function finial(b, x, y, z, h, colour = 0xf0dfba, skin = 'stone') {
  const out = []
  limb(out, [x, y, z], [x, y + 0.45 * h, z], 0.085 * h, 0.06 * h, 0.95, 4)
  poppy(out, x, y + 0.3 * h, z, 0.7 * h)
  carve(b, out, colour, skin)
}
// A square pinnacle h high on a foot r across: shaft, a little gable on each
// face, a slender spire with crockets up its four edges, and a finial.
export function pinnacle(b, x, y, z, h, r, colour = 0xf0dfba, { crockets = 3, shaft = true } = {}) {
  const out = []
  const square = (py, w, s) => [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([i, k]) =>
    ({ p: [x + i * w, y + py * h, z + k * w], s }))
  const u = r * 0.68
  if (shaft) skinRings(out, [square(0, u, 0.86), square(0.4, u, 0.98)])
  // A sunk panel on each face, and a gablet over it.
  for (const [dx, dz] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
    const at = (side, py, proud) => [x + dx * (u + proud) + dz * side, y + py * h, z + dz * (u + proud) - dx * side]
    if (shaft) quad(out, at(-u * 0.56, 0.06, 0.004), at(u * 0.56, 0.06, 0.004), at(u * 0.56, 0.34, 0.004), at(-u * 0.56, 0.34, 0.004), [0.8, 0.8, 0.52, 0.52])
    out.push([at(-u * 1.3, 0.39, r * 0.16), at(u * 1.3, 0.39, r * 0.16), at(0, 0.56, r * 0.05), 1.08])
    out.push([at(-u * 1.3, 0.39, r * 0.16), at(0, 0.39, -r * 0.2), at(u * 1.3, 0.39, r * 0.16), 0.55])
  }
  const low = square(0.4, u * 1.06, 1), tip = [x, y + 0.9 * h, z]
  low.forEach((v, i) => out.push([v.p, low[(i + 1) % 4].p, tip, [0.92, 0.92, 1.06]]))
  for (let j = 1; j <= crockets; j++) {
    const t = j / (crockets + 1), w = u * 1.06 * (1 - t), py = y + (0.4 + 0.5 * t) * h
    for (const [i, k] of [[-1, 1], [1, 1], [1, -1], [-1, -1]])
      crocket(out, [x + i * w, py, z + k * w], [i * 0.7071, k * 0.7071], r * 0.39 * (1 - t * 0.4))
  }
  poppy(out, x, y + 0.85 * h, z, 0.16 * h)
  carve(b, out, colour)
}
// The two raking sides of a gable in the plane z, from half width w at y0 up
// to the point at y1, with crockets along them and a finial at the top.
export function gablet(b, x, y0, z, w, y1, colour = 0xf0dfba, { thick = 0.1, deep = 0.16, crockets = 3, top = true } = {}) {
  const out = []
  const rise = y1 - y0
  for (const s of [-1, 1]) {
    const foot = [x + s * w, y0], apex = [x, y1]
    const len = hypot(w, rise)
    // Across the rake, pointing into the opening.
    const nx = (-s * rise / len) * thick, ny = (-w / len) * thick
    const P = (p, inner, f) => [p[0] + nx * inner, p[1] + ny * inner, z + f]
    // Weathered top, front fillet, and a hollow chamfer below in shadow.
    quad(out, P(foot, 0, 0), P(apex, 0, 0), P(apex, 0.12, deep), P(foot, 0.12, deep), 1.1)
    quad(out, P(foot, 0.12, deep), P(apex, 0.12, deep), P(apex, 0.55, deep), P(foot, 0.55, deep), 1)
    quad(out, P(foot, 0.55, deep), P(apex, 0.55, deep), P(apex, 1, deep * 0.35), P(foot, 1, deep * 0.35), 0.62)
    for (let j = 0; j < crockets; j++) {
      const t = (j + 0.6) / (crockets + 0.4)
      crocket(out, [x + s * w * (1 - t), y0 + rise * t, z + deep * 0.5], [s, 0], thick * 0.95)
    }
  }
  if (top) poppy(out, x, y1 - thick * 0.5, z + deep * 0.5, thick * 3.4)
  carve(b, out, colour)
}
// A moulded course w long, with its back on a wall at z that looks along +z.
// It has a sloping weathering on top, a fillet, and a hollow underneath that
// holds its own shadow. y is the bottom of the course.
// With inset, the weathering runs back that far behind the wall face, to meet
// the thinner stage of a buttress above.
export function moulding(b, x, y, z, w, h, out, colour = 0xf0dfba, { slope = 0.45, ends = true, inset = 0 } = {}) {
  const profile = [
    [-inset, h, 1.06], [out, h * (1 - slope), 1.12], [out, h * 0.28, 0.98], [out * 0.55, h * 0.14, 0.62], [0, 0, 0.55],
  ]
  const point = (i, side) => [x + (side * w) / 2, y + profile[i][1], z + profile[i][0]]
  const tris = []
  for (let i = 1; i < profile.length; i++) {
    const s = (i === 1 ? 1.1 : profile[i][2]) * LIFT
    b.face(point(i, -1), point(i, 1), point(i - 1, 1), point(i - 1, -1), colour, 'stone', null, [s, s, s, s])
  }
  if (ends) for (const side of [-1, 1])
    for (let i = 2; i < profile.length; i++) tris.push([point(0, side), point(i - 1, side), point(i, side), 0.84])
  carve(b, tris, colour)
}
// A window mullion standing d proud of the glass at z: a narrow fillet with a
// chamfer each side, one catching the light and one in shadow, and the
// shadow it throws across the pane.
export function mullion(b, x, y0, y1, z, w, d, colour = 0xf0dfba) {
  const u = w / 2, f = w * 0.16, front = z + d, mid = z + d * 0.45
  const face = (p, q, za, zb, s) => b.face([x + p, y0, za], [x + q, y0, zb], [x + q, y1, zb], [x + p, y1, za],
    colour, 'stone', null, [s, s, s, s].map(v => v * LIFT))
  face(-u, -f, mid, front, 1.08)
  face(-f, f, front, front, 0.98)
  face(f, u, front, mid, 0.58)
  face(-u, -u, z, mid, 0.8)
  face(u, u, mid, z, 0.45)
  b.face([x + u, y0, z + 0.006], [x + u + w * 0.6, y0, z + 0.006], [x + u + w * 0.6, y1, z + 0.006], [x + u, y1, z + 0.006],
    0x1d2429, 'base')
}
// A course round a polygon: rows of [radius, height, shade] from the top
// outwards and down, for the octagonal tiers of a cross.
export function girdle(b, rows, colour, { sides = 8, turn = 0, skin = 'stone' } = {}) {
  const at = (r, y, i) => {
    const a = ((i + turn) / sides) * 2 * PI
    return [r * sin(a), y, r * cos(a)]
  }
  for (let j = 1; j < rows.length; j++) {
    const [r0, y0, s0 = 1] = rows[j - 1], [r1, y1, s1 = 1] = rows[j]
    for (let i = 0; i < sides; i++)
      b.face(at(r1, y1, i), at(r1, y1, i + 1), at(r0, y0, i + 1), at(r0, y0, i), colour, skin, null,
        [s1, s1, s0, s0].map(s => s * (skin === 'stone' ? LIFT : 1)))
  }
}
// A rope slung through a run of points, sagging between them. The strands
// are told apart by shading each short length in turn.
export function rope(b, points, r = 0.018, sag = 0.03, colour = 0x977343) {
  const out = []
  for (let j = 1; j < points.length; j++) {
    const p = points[j - 1], q = points[j]
    const n = max(1, Math.round(hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) / 0.12))
    const at = (t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t - 4 * sag * t * (1 - t), p[2] + (q[2] - p[2]) * t]
    for (let i = 0; i < n; i++) limb(out, at(i / n), at((i + 1) / n), r, r, i % 2 ? 0.72 : 1.12, 5)
  }
  carve(b, out, colour, 'base')
}
