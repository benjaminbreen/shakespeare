// A hen, a cock or a goose seen close: the same bird as in poultry.js, made
// again with single feathers over all of it, a bill that opens, and a comb
// and wattles with some thickness to them. Only the one Will is looking at,
// and a few beside it, are ever built so: see src/ideas/stages/understudy.js.
import { Skin, sweep, along, hug, patch, feather, bead, lay, mix, chance, smooth, lerp } from './plumage.js'
import { mount, bone, henLine, gooseLine } from './poultry.js'
import { BufferGeometry, Float32BufferAttribute, Matrix4, Vector3 } from 'three'

const { sin, cos, PI, max, min, abs, floor, hypot } = Math
const tau = PI * 2
const sides = [-1, 1]
// A comb or a wattle: bare skin with a little shine on it.
const flesh = [0, 0, 0, 0.3]

// A long feather that bends along `path`, a list of points.
export function plume(k, path, { width, up = [0, 1, 0], color, end = null, s = 1, part = 0, camber = 0.3, long = 16, fine = 1.4 }) {
  const at = k.count, P = [], U = new Vector3(...up)
  for (let j = 0; j <= long; j++) P.push(new Vector3(...along(path, (j / long) * (path.length - 1))))
  const X = new Vector3(), N = new Vector3(), D = new Vector3()
  for (let j = 0; j <= long; j++) {
    const f = j / long
    D.subVectors(P[min(long, j + 1)], P[max(0, j - 1)]).normalize()
    N.copy(U).addScaledVector(D, -D.dot(U)).normalize()
    X.crossVectors(D, N)
    const w = width * 0.5 * (0.4 + 0.6 * smooth(0, 0.35, f)) * max(0, 1 - f ** 6) ** 0.5
    for (let i = -2; i <= 2; i++) {
      const q = i / 2, p = P[j].clone().addScaledVector(X, w * q).addScaledVector(N, -camber * w * abs(q) ** fine)
      const n = N.clone().addScaledVector(X, camber * 1.4 * q).normalize()
      k.point(p.toArray(), n.toArray(), end === null ? mix(color, color, 0) : mix(color, end, smooth(0.2, 0.9, f)), null, [q, f, 1], 'quill', D.toArray(), s, part)
    }
  }
  k.weave(at, long, 4)
}

// A flat fleshy part standing on its edge along x = 0, such as a comb: `foot(f)`
// gives [y, z] along its root, `high(f)` how far it stands up there and
// `back(f)` how far it leans.
function blade(k, { foot, high, back, thick, color, tip, n = 48, rows = 5, s = 13, part = 0 }) {
  const at = k.count, cols = rows * 2
  for (let j = 0; j <= n; j++) {
    const f = j / n, [y, z] = foot(f), h = high(f), b = back(f)
    for (let i = 0; i <= cols; i++) {
      const w = (i / cols) * 2 - 1, v = 1 - abs(w), side = w < 0 ? -1 : 1
      const t = w === 0 ? 0 : side * (thick * (1 - v ** 1.6) * min(1, 0.3 + h * 60) + 0.0004)
      const grain = 0.86 + 0.24 * chance(j * 7 + i * 31)
      k.point([t, y + h * v, z - b * v], [side * (w === 0 ? 0 : 1), 0.25 + v * 0.7, 0], mix(color, tip, v * 0.8).multiplyScalar(grain), null, [t, y + h * v, z], flesh, [0, 0, 0], s, part)
    }
  }
  k.weave(at, n, cols)
}

// A scaled leg: a shank ringed with scutes, three toes with their joints and
// claws, one behind, and a spur on a cock.
function shank(rig, hip, s, { x, y, z, r, color, toe, web = false, spur = false }) {
  rig.on(hip, (b) => {
    const knee = new Vector3(s * x * 0.98, y * 0.66, z - r * 2.4), ankle = new Vector3(s * x * 1.02, r * 1.3, z + r * 0.6)
    const dark = mix(color, 0x3a2c1c, 0.35), pale = mix(color, 0xe0cfa0, 0.2), claw = mix(color, 0x2a2018, 0.7)
    b.kind = 7
    b.rod([s * x, y, z], knee.toArray(), r * 1.8, mix(color, dark, 0.3), 10, r * 1.15)
    b.ball(...knee.toArray(), r * 1.5, r * 1.7, r * 1.6, color, null, 12)
    const ringed = (from, to, ra, rb, n) => {
      for (let i = 0; i < n; i++) {
        const p = from.clone().lerp(to, i / n), q = from.clone().lerp(to, (i + 1.06) / n)
        const g = lerp(ra, rb, i / n)
        b.rod(p.toArray(), q.toArray(), g * 1.05, i % 2 ? color : mix(color, pale, 0.25), 10, g * 0.96)
      }
    }
    ringed(knee, ankle, r * 1.02, r * 0.88, 13)
    b.ball(...ankle.toArray(), r * 1.15, r * 1.05, r * 1.2, color, null, 10)
    const spread = web ? [-0.42, 0, 0.42] : [-0.62, 0, 0.62]
    const tips = spread.map((a) => new Vector3(ankle.x + s * sin(a) * toe, r * 0.45, ankle.z + cos(a) * toe * (a ? 0.92 : 1.06)))
    const digit = (t, ra, n) => {
      ringed(ankle, t, ra, ra * 0.62, n)
      for (const f of [0.38, 0.7]) {
        const p = ankle.clone().lerp(t, f)
        b.ball(p.x, p.y, p.z, ra * 0.95, ra * 0.8, ra * 1.05, color, null, 8)
      }
      const d = t.clone().sub(ankle).setY(0).normalize()
      b.rod(t.toArray(), [t.x + d.x * r * 1.9, r * 0.1, t.z + d.z * r * 1.9], ra * 0.5, claw, 8, ra * 0.06)
    }
    for (const t of tips) digit(t, r * 0.8, 7)
    digit(new Vector3(ankle.x - s * r * 0.8, r * 0.5, ankle.z - toe * 0.45), r * 0.62, 4)
    if (spur) b.rod([ankle.x - s * r * 0.6, y * 0.3, ankle.z - r * 0.9], [ankle.x - s * r * 1.6, y * 0.36, ankle.z - r * 4.2], r * 0.62, claw, 8, r * 0.08)
    if (web) for (let i = 0; i < 2; i++) {
      const p = tips[i], q = tips[i + 1], n = 6, g = [], at = []
      // The skin between two toes, hollowed at its front edge.
      for (let j = 0; j <= n; j++) for (let e = 0; e <= n; e++) {
        const f = j / n, h = e / n, t = p.clone().lerp(q, h), hollow = 1 - 0.16 * sin(PI * h) * f
        g.push(lerp(ankle.x, t.x, f * hollow), lerp(r * 0.9, r * 0.38, f), lerp(ankle.z, t.z, f * hollow))
      }
      for (let j = 0; j < n; j++) for (let e = 0; e < n; e++) {
        const a = j * (n + 1) + e, d = a + n + 1
        at.push(a, d, a + 1, a + 1, d, d + 1)
      }
      const skin = new BufferGeometry()
      skin.setAttribute('position', new Float32BufferAttribute(g, 3))
      skin.setAttribute('normal', new Float32BufferAttribute(g.map((_, v) => (v % 3 === 1 ? 1 : 0)), 3))
      skin.setAttribute('uv', new Float32BufferAttribute(new Float32Array((g.length / 3) * 2), 2))
      skin.setIndex(at)
      b.add(skin, 0, 0, 0, 1, 1, 1, dark)
      skin.dispose()
    }
  }, new Matrix4())
}

// An eye with its ring of bare skin, on the side of the head.
function eyes(k, [x, y, z], [w, h, d], { iris, ring, pupil = 0.55, s }) {
  for (const e of sides) {
    bead(k, [e * (x - w * 0.35), y, z], [w, h * 1.42, d * 1.42], ring, 'bare', { n: 18, s })
    bead(k, [e * x, y, z], [w, h, d], iris, 'eye', { n: 18, s })
    bead(k, [e * (x + w * 0.24), y, z + d * 0.04], [w * 0.82, h * pupil, d * pupil], 0x070504, 'eye', { n: 14, s })
  }
}

// The bones of a bird: `J` gives [part above, x, y, z] by name.
function skeleton(rig, J, size) {
  const root = rig.joint(rig.top), named = {}, at = {}
  root.scale.setScalar(size)
  for (const [name, [up, x, y, z]] of Object.entries(J)) {
    at[name] = [x, y, z]
    named[name] = bone(rig, up ? named[up] : root, x, y, z, up ? at[up] : [0, 0, 0])
  }
  // Where each bone is from the one above it: the bird in the street has not
  // all of them, and its own are hung differently.
  const rest = Object.fromEntries(Object.entries(named).map(([n, b]) => [n, b.position.clone()]))
  return { root, named, rest }
}

// ---- Hens and cocks.

const henUpper = [
  [0.3015, 0.129, 0.0098, 0.0112, 0.0006],
  [0.3012, 0.138, 0.0082, 0.0092, 0.0006],
  [0.3002, 0.147, 0.006, 0.0072, 0.0006],
  [0.2985, 0.155, 0.0039, 0.0055, 0.0008],
  [0.2958, 0.1612, 0.0021, 0.0036, 0.0016],
  [0.2928, 0.1645, 0.0005, 0.001, 0.0012],
]
const henLower = [
  [0.3006, 0.127, 0.0088, 0.0005, 0.0078],
  [0.3002, 0.138, 0.0071, 0.0005, 0.0062],
  [0.2993, 0.148, 0.0051, 0.0005, 0.0045],
  [0.2979, 0.155, 0.003, 0.0004, 0.0027],
  [0.2966, 0.16, 0.0006, 0.0003, 0.0007],
]
export function* henNear(rig, { coat: c, black, cock, size, seed }) {
  const k = new Skin()
  const shade = (n) => mix(c.body, c.dark, 0.1 + 0.4 * chance(n + seed))
  const gold = mix(c.hackle, 0xc98a3a, 0.5)
  const tone = (u, up, side, n) => {
    let color = shade(n)
    if (u > 5.4) color = mix(color, mix(c.hackle, c.dark, 0.35 * chance(n)), smooth(5.4, 6.6, u))
    if (c.speckle && chance(n * 3.1) > 0.66) color = mix(color, c.speckle, 0.6)
    if (up < -0.3) color = mix(color, mix(c.body, 0xd8ccb8, 0.35), 0.35)
    if (cock) color = mix(color, mix(0x1d1a18, 0x2c2622, chance(n)), smooth(0.35, -0.25, up + 0.25 * chance(n * 2.3)) * smooth(1.8, 2.8, u) * smooth(6.6, 5.6, u))
    return color
  }
  // The skin under the feathers, as far as the root of the bill.
  const line = [...henLine.slice(0, 12), [0.3035, 0.1395, 0.0006, 0.0006, 0.0006]]
  const faced = (u, up, side) => u > (cock ? 8.95 : 9.35) && abs(side) > (cock ? 0.2 : 0.35) && up > -0.86 && up < 0.7
  sweep(k, line, {
    around: 30, fine: () => 4, feathers: 20,
    paint: (u, up, side, p) => {
      if (faced(u, up, side)) return { color: mix(0x9c3024, 0xb8463a, chance(floor(p[1] * 900) * 7 + floor(p[2] * 900))), nap: 'bare' }
      return { color: mix(tone(u, up, side, floor(u * 4) * 13 + floor(side * 5) * 3 + floor(up * 5)), c.dark, 0.3), nap: 'feather' }
    },
  })
  yield
  const winged = (u, up, side) => u > 1.9 && u < 4.9 && up > 0.2 && up < 0.94
  lay(k, line, {
    from: 0.7, to: 5.3, seed,
    size: (u) => [lerp(0.031, 0.022, smooth(1, 5, u)), lerp(0.02, 0.0145, smooth(1, 5, u))],
    paint: (u, up, side, n) => {
      if (winged(u, up, side)) return null
      const color = tone(u, up, side, n)
      return { color, end: c.speckle && chance(n) > 0.5 ? c.speckle : mix(color, c.dark, up < -0.3 ? 0.15 : 0.5) }
    },
  })
  yield
  // The hackle: long narrow feathers from the head down over the shoulders.
  lay(k, line, {
    from: 5.2, to: 9.5, seed: seed + 3, lift: 0.003,
    size: (u) => cock ? [lerp(0.05, 0.013, smooth(5.2, 9.3, u)), lerp(0.0085, 0.0042, smooth(5.2, 9, u))] : [lerp(0.032, 0.011, smooth(5.2, 9.3, u)), lerp(0.0105, 0.005, smooth(5.2, 9, u))],
    paint: (u, up, side, n) => {
      if (faced(u + 0.1, up, side)) return null
      if (cock && up < -0.05 && u < 5.9) return { color: tone(5, up, side, n) }
      const color = mix(c.hackle, c.dark, 0.32 * chance(n))
      return { color, end: cock ? mix(gold, c.hackle, 0.5 * chance(n + 4)) : mix(color, c.dark, 0.5), blunt: cock ? 0.9 : 0.6 }
    },
  })
  yield
  // Thighs, with their own feathers hanging down over them.
  for (const s of sides) {
    const o = [s * 0.029, 0.128, -0.006], e = [0.023, 0.043, 0.031]
    bead(k, o, e, mix(c.body, c.dark, 0.45), 'fur', { n: 14, s: 3 })
    for (let j = 0; j < 5; j++) for (let i = 0; i < 11; i++) {
      const f = 0.35 + j * 0.42, a = ((i + (j % 2) / 2) / 11) * tau, n = j * 11 + i + (s > 0 ? 60 : 0)
      const on = (q, off) => [o[0] + sin(q) * cos(a) * (e[0] + off), o[1] + cos(q) * (e[1] + off), o[2] + sin(q) * sin(a) * (e[2] + off)]
      const color = cock ? mix(0x1d1a18, 0x2c2622, chance(n)) : shade(n)
      feather(k, { root: on(f, 0.0005), tip: on(min(3, f + 0.62), 0.0025), up: on(f, 0.02).map((v, q) => v - o[q]), width: 0.017, camber: 0.35, color, end: mix(color, c.dark, 0.4), s: 3, long: 3 })
    }
  }
  // Wings, folded.
  for (const side of sides) {
    const part = side > 0 ? 1 : 2
    const where = (p, q, out = 0) => {
      const rise = smooth(0, 0.22, p)
      return hug(henLine, lerp(5.35, 1.5, p), lerp(0.24 - 0.1 * p, lerp(1.5, 1.2, p), q), -0.006 + rise * (0.007 + 0.011 * sin(PI * q)) + out)
    }
    const bar = (p, q) => cock && q > 0.5 && p > 0.4
    const hue = (p, q, n) => (bar(p, q) ? mix(0x1d2a28, c.dark, 0.3 * chance(n)) : shade(n))
    patch(k, where, { rows: 12, cols: 9, feather: 0.017, side, part, s: 4, paint: (p, q) => ({ color: mix(hue(p, q, floor(p * 9) * 5 + floor(q * 6)), c.dark, 0.35) }) })
    for (let i = 0; i < 11; i++) {
      const f = i / 10, o = where(lerp(0.3, 0.92, f), lerp(0.84, 0.36, f), 0.001 + 0.0006 * i)
      feather(k, { root: o, tip: [o[0] - lerp(0.003, 0.013, f) + 0.0008 * (i % 2), lerp(o[1] - 0.006, 0.216, f), o[2] - lerp(0.07, 0.052, f)], up: [0.85, 0.5, 0], width: 0.021, camber: 0.3, sag: -0.05, color: mix(c.body, c.dark, 0.25 + 0.35 * chance(i + seed)), end: mix(c.body, c.dark, 0.8), side, part, s: 4, long: 6 })
    }
    for (let j = 9; j >= 0; j--) for (let i = 0; i < 7; i++) {
      const p = 0.03 + j * 0.082, q = (i + 0.35 + (j % 2) * 0.5) / 7.4
      const n = j * 7 + i + (side > 0 ? 200 : 0), out = where(p, q, 0.012), o = where(p, q, 0.0012), t = where(min(1, p + 0.17), min(0.99, q + 0.02), 0.0042 + 0.001 * chance(n))
      const color = hue(p, q, n)
      feather(k, { root: o, tip: t, up: out.map((v, e) => v - o[e]), width: lerp(0.013, 0.019, p), camber: 0.35, color, end: c.speckle && chance(n * 1.7) > 0.45 ? c.speckle : mix(color, c.dark, 0.6), side, part, s: 4, long: 4 })
    }
  }
  yield
  // The tail: two leaning walls of stiff feathers, and on a cock the saddle
  // falling to each side and the sickles over all.
  for (const s of sides) {
    for (let i = 0; i < 7; i++) {
      const f = i / 6
      feather(k, { root: [0.004 + 0.003 * i, 0.228 - 0.004 * i, -0.09], tip: cock ? [0.012 + 0.024 * f, 0.312 - 0.056 * f, -0.152 - 0.034 * f] : [0.008 + 0.028 * f, 0.294 - 0.054 * f, -0.168 - 0.016 * f], up: [1, 0.25, 0.2], side: s, width: 0.03, camber: 0.22, sag: -0.06, color: c.tail, end: mix(c.tail, c.body, 0.25), s: 1, long: 7 })
    }
    for (let i = 0; i < 9; i++) {
      const f = i / 8, n = i + 40
      const color = cock ? mix(0x1a2a26, 0x11100f, chance(n)) : shade(n)
      feather(k, { root: [0.004 + 0.02 * f, 0.236 - 0.03 * f, -0.078], tip: [0.012 + 0.03 * f, 0.266 - 0.062 * f, -0.127 - 0.01 * chance(n)], up: [1, 0.4, 0.1], side: s, width: 0.021, camber: 0.35, sag: -0.02, color, end: mix(color, c.dark, 0.4), s: 1, long: 5 })
    }
    if (!cock) continue
    for (let i = 0; i < 9; i++) {
      const f = i / 8, n = i * 3 + (s > 0 ? 1 : 0), w = 0.008 + 0.018 * f, h = 0.128 - 0.062 * f, l = 0.15 + 0.03 * chance(n) - 0.045 * f
      plume(k, [
        [s * (0.004 + 0.012 * f), 0.232 - 0.008 * f, -0.084],
        [s * (w * 0.7), 0.232 + h * 0.62, -0.105 - 0.01 * f],
        [s * w, 0.232 + h, -0.09 - l * 0.42],
        [s * (w * 1.25), 0.232 + h * 0.72, -0.09 - l * 0.82],
        [s * (w * 1.4), 0.232 + h * 0.1 - 0.02 * f, -0.09 - l * (0.98 + 0.1 * f)],
      ], { width: i < 2 ? 0.024 : 0.019, up: [s * 0.9, 0.35, -0.25], color: mix(0x12211c, 0x1f4038, 0.5 * chance(n)), end: i % 3 ? 0x1c3a32 : 0x231a30, camber: 0.3 })
    }
    for (let i = 0; i < 34; i++) {
      const u = 1 + 1.6 * chance(i * 3 + 7), a = 0.1 + (0.9 - 0.32 * (u - 1)) * chance(i * 5 + 2)
      const o = hug(henLine, u, a, 0.004), t = hug(henLine, max(0.3, u - 1), min(2, a + 0.4), 0.014)
      feather(k, { root: o, tip: [t[0], t[1] - 0.012, t[2]], up: [sin(a), cos(a), 0], side: s, width: 0.0085, camber: 0.3, sag: 0.1, color: mix(c.hackle, c.dark, 0.3 * chance(i)), end: gold, s: u, long: 5, blunt: 0.9 })
    }
  }
  yield
  // The bill, in two halves, with the mouth inside it.
  const horn = (u, up) => ({ color: mix(0xb99a5e, 0x5f4c30, max(0, up) * 0.6 + 0.3 * smooth(3, 5, u)), nap: 'horn' })
  sweep(k, henUpper, { s: 13, around: 22, fine: () => 4, feathers: 10, paint: (u, up) => (up < 0.02 ? { color: 0x8c4a40, nap: 'bare' } : horn(u, up)) })
  sweep(k, henLower, { s: 13, around: 22, fine: () => 4, feathers: 10, part: 3, paint: (u, up) => (up > -0.02 ? { color: 0x96504a, nap: 'bare' } : horn(u, -up * 0.5)) })
  for (const s of sides) bead(k, [s * 0.0068, 0.3085, 0.139], [0.0014, 0.0011, 0.0028], 0x2a1c12, 'bare', { n: 8, s: 13 })
  bead(k, [0, 0.3015, 0.1395], [0.0034, 0.0014, 0.0125], 0xb4655c, 'wet', { n: 10, s: 13, part: 3 })
  bead(k, [0, 0.301, 0.1265], [0.0062, 0.0052, 0.004], 0x2e0d0b, 'bare', { n: 10, s: 13 })
  eyes(k, [0.0152, 0.3098, 0.1262], [0.0027, 0.0044, 0.0046], { iris: cock ? 0xb8641c : 0xa8541c, ring: 0x7d2a20, s: 12 })
  // Comb, wattles and ear lobes.
  const tall = cock ? 0.034 : 0.012
  blade(k, {
    foot: (f) => [0.3105 + 0.0085 * sin(PI * (0.12 + 0.8 * f)) - 0.004 * f, 0.1495 - 0.054 * f],
    high: (f) => tall * (0.25 + 0.75 * sin(PI * (0.1 + 0.72 * f))) * (0.46 + 0.54 * abs(sin(PI * (f * 5.5 + 0.02))) ** 0.75) * smooth(0, 0.05, f) * smooth(1.02, 0.86, f),
    back: (f) => tall * (0.05 + 0.5 * f),
    thick: cock ? 0.0034 : 0.0018, color: 0x9c2019, tip: 0xb83a2c, n: cock ? 66 : 40,
  })
  const w = cock ? 1 : 0.5
  for (const s of sides) {
    // A wattle: thin where it hangs from the jaw, round and full below.
    const hang = 0.027 * w
    sweep(k, [0, 0.12, 0.4, 0.7, 0.9, 1].map((f, i) => [0.297 - hang * f, 0.1345 - 0.003 * f, [0.0014, 0.0018, 0.0028, 0.0036, 0.003, 0.0005][i], [0.003, 0.0048, 0.0066, 0.0074, 0.005, 0.0006][i] * (0.4 + 0.6 * w), [0.003, 0.0048, 0.0066, 0.0074, 0.005, 0.0006][i] * (0.4 + 0.6 * w)]), {
      s: 12, part: 4, around: 18, fine: () => 3, paint: (u, up, side, p) => ((p[0] += s * (0.0062 + 0.0022 * smooth(0, 3, u))), { color: mix(0x9c2019, 0xb03226, 0.5 + 0.5 * side * s), nap: flesh }),
    })
    bead(k, [s * 0.017, 0.2995, 0.1135], [0.0016, 0.0062, 0.0046], cock ? 0xb03a2c : 0xc9a090, 'bare', { n: 14, s: 12 })
  }
  yield
  const { root, named, rest } = skeleton(rig, {
    body: [null, 0, 0.17, 0],
    neck: ['body', 0, 0.215, 0.082],
    upper: ['neck', 0, 0.256, 0.0985],
    head: ['upper', 0, 0.292, 0.106],
    jaw: ['head', 0, 0.302, 0.1265],
    wattle: ['head', 0, 0.297, 0.134],
    wingL: ['body', 0.04, 0.215, 0.05],
    wingR: ['body', -0.04, 0.215, 0.05],
    legL: ['body', 0.027, 0.12, -0.004],
    legR: ['body', -0.027, 0.12, -0.004],
  }, size)
  mount(rig, k, { body: named.body }, [[named.neck, 5.9, 1.3], [named.upper, 7.4, 0.8], [named.head, 8.8, 0.7]], [named.wingL, named.wingR, named.jaw, named.wattle])
  for (const s of sides) shank(rig, s > 0 ? named.legL : named.legR, s, { x: 0.027, y: 0.12, z: -0.004, r: 0.0052, color: black ? 0x6a665c : 0xb39a5a, toe: 0.036, spur: cock })
  return { kind: 'hen', cock, root, named, rest, size, lids: [] }
}

// ---- Geese.

const gooseUpper = [
  [0.587, 0.313, 0.0205, 0.0245, 0.0006],
  [0.58, 0.331, 0.0176, 0.0185, 0.0006],
  [0.5705, 0.349, 0.0148, 0.0136, 0.0006],
  [0.562, 0.366, 0.0128, 0.0094, 0.0006],
  [0.5567, 0.379, 0.0102, 0.0062, 0.0008],
  [0.5535, 0.3868, 0.0036, 0.0026, 0.0014],
  [0.553, 0.3885, 0.0006, 0.0006, 0.0006],
]
const gooseLower = [
  [0.5862, 0.311, 0.018, 0.0005, 0.0145],
  [0.5792, 0.33, 0.0152, 0.0005, 0.0098],
  [0.5697, 0.348, 0.0128, 0.0005, 0.0068],
  [0.5613, 0.364, 0.011, 0.0005, 0.0048],
  [0.5562, 0.3765, 0.0082, 0.0004, 0.0032],
  [0.5545, 0.3835, 0.0012, 0.0003, 0.0008],
]
export function* gooseNear(rig, { coat: c, size, seed }) {
  const k = new Skin()
  const grey = (n, a = c.back) => mix(a, 0x5a5249, 0.35 * chance(n + seed))
  const tone = (u, up, n) => {
    const under = smooth(0.1, -0.65, up) * smooth(9, 6, u) + smooth(2.2, 1, u)
    const main = u > 6 ? c.neck : c.body
    return mix(mix(main, grey(n, main), 0.8), c.belly, min(1, under))
  }
  const line = [...gooseLine.slice(0, 15), [0.5835, 0.336, 0.0008, 0.0008, 0.0008]]
  // The neck of a goose is furrowed, from the head to the shoulders.
  const furrow = (u, a) => smooth(6.6, 8, u) * smooth(12, 11, u) * (0.5 + 0.5 * cos(a * 11 + 3.2 * sin(u * 1.1)))
  sweep(k, line, {
    around: 40, fine: (i) => (i < 6 ? 3 : 5), feathers: 26,
    paint: (u, up, side) => ({ color: mix(tone(u, up, floor(u * 4) * 13 + floor(side * 5) * 3 + floor(up * 5)), 0x4a433a, 0.25 * furrow(u, Math.atan2(side, up))), nap: 'down' }),
  })
  yield
  const winged = (u, up) => u > 1.9 && u < 5 && up > 0.16 && up < 0.95
  lay(k, line, {
    from: 0.6, to: 6.6, seed, lift: 0.0035, sag: 0.03,
    size: (u) => [lerp(0.056, 0.028, smooth(1, 6, u)), lerp(0.036, 0.018, smooth(1, 6, u))],
    paint: (u, up, side, n) => {
      if (winged(u, up)) return null
      const color = tone(u, up, n)
      return { color, end: mix(color, c.edge, up > -0.2 ? 0.55 : 0.2) }
    },
  })
  yield
  lay(k, line, {
    from: 6.4, to: 13.2, seed: seed + 9, lift: 0.0016, off: 0.0004,
    size: (u) => [lerp(0.026, 0.009, smooth(6.4, 12.4, u)), lerp(0.0105, 0.0052, smooth(6.4, 11.5, u))],
    paint: (u, up, side, n) => {
      const color = mix(tone(u, up, n), 0x4a433a, 0.34 * furrow(u, Math.atan2(side, up)))
      return { color, end: mix(color, c.edge, 0.18) }
    },
  })
  yield
  for (const side of sides) {
    const part = side > 0 ? 1 : 2
    const where = (p, q, out = 0) => {
      const rise = smooth(0, 0.2, p)
      return hug(gooseLine, lerp(5.5, 1.35, p), lerp(0.3 - 0.16 * p, lerp(1.72, 1.32, p), q), -0.012 + rise * (0.014 + 0.018 * sin(PI * q)) + out)
    }
    patch(k, where, { rows: 14, cols: 9, feather: 0.03, side, part, s: 4, paint: (p, q) => ({ color: mix(grey(floor(p * 10) * 5 + floor(q * 6)), 0x4a433b, 0.25) }) })
    for (let i = 0; i < 12; i++) {
      const f = i / 11, o = where(lerp(0.22, 0.88, f), lerp(0.8, 0.5, f), 0.001 + 0.001 * i)
      feather(k, { root: o, tip: [o[0] - lerp(0.004, 0.032, f), lerp(o[1] - 0.008, 0.33, f), o[2] - lerp(0.13, 0.118, f)], up: [0.85, 0.5, 0], width: 0.038, camber: 0.3, sag: -0.03, color: mix(c.back, 0x4a433b, 0.35 * chance(i + seed)), end: c.edge, side, part, s: 4, long: 7 })
    }
    for (let i = 0; i < 8; i++) {
      const f = i / 7, o = where(lerp(0.3, 0.92, f), 0.24, 0.002)
      feather(k, { root: o, tip: [lerp(0.056, 0.014, f), lerp(0.368, 0.342, f), o[2] - 0.12], up: [0.4, 0.9, 0], width: 0.044, camber: 0.3, sag: -0.05, color: grey(i + 50), end: c.edge, side, part, s: 4, long: 6 })
    }
    for (let j = 10; j >= 0; j--) for (let i = 0; i < 7; i++) {
      const p = 0.02 + j * 0.074, q = (i + 0.3 + (j % 2) * 0.5) / 7.4, n = j * 7 + i + (side > 0 ? 200 : 0)
      const o = where(p, q, 0.002), out = where(p, q, 0.02), t = where(min(1, p + 0.16), min(0.99, q + 0.02), 0.0075 + 0.0015 * chance(n)), color = grey(n)
      feather(k, { root: o, tip: t, up: out.map((v, e) => v - o[e]), width: lerp(0.026, 0.038, p), camber: 0.32, color, end: mix(color, c.edge, 0.75), side, part, s: 4, long: 5 })
    }
  }
  for (let i = 0; i < 11; i++) {
    const f = (i / 10) * 2 - 1
    feather(k, { root: [f * 0.032, 0.312 - 0.008 * abs(f), -0.24], tip: [f * 0.066, 0.33 - 0.026 * f * f + 0.002 * (i % 2), -0.385 + 0.045 * f * f], width: 0.04, sag: -0.08, color: c.saddle ? 0xd9d3c6 : 0x8d8578, end: 0xefebe1, s: 1, long: 7 })
  }
  yield
  // The bill: orange, with a pale nail, and combed along its edges.
  const orange = (u, up) => ({ color: u > 5.1 ? 0xd9c7a8 : mix(0xc06a30, 0xa1552a, 0.35 * chance(floor(u * 9) * 5 + floor(up * 6)) + 0.3 * max(0, up)), nap: 'horn' })
  sweep(k, gooseUpper, { s: 13, around: 26, fine: () => 4, feathers: 10, paint: (u, up) => (up < 0.02 ? { color: 0x9a5148, nap: 'bare' } : orange(u, up)) })
  sweep(k, gooseLower, { s: 13, around: 26, fine: () => 4, feathers: 10, part: 3, paint: (u, up) => (up > -0.02 ? { color: 0x8e463e, nap: 'bare' } : orange(u, -up * 0.6)) })
  for (const s of sides) {
    bead(k, [s * 0.0125, 0.5835, 0.343], [0.0022, 0.0022, 0.0062], 0x3a1c0e, 'bare', { n: 10, s: 13 })
    for (const [rows, part, down] of [[gooseUpper, 0, -1], [gooseLower, 3, 1]]) for (let i = 0; i < 19; i++) {
      const p = along(rows, 0.7 + i * 0.2)
      bead(k, [s * (p[2] * 0.93), p[0] + down * 0.0012, p[1]], [0.0007, 0.0021, 0.0011], 0xd8c79a, 'horn', { n: 5, s: 13, part })
    }
  }
  sweep(k, [[0.5868, 0.312, 0.008, 0.003, 0.002], [0.5805, 0.331, 0.0088, 0.0034, 0.002], [0.5715, 0.348, 0.008, 0.003, 0.002], [0.5635, 0.363, 0.0062, 0.0022, 0.001], [0.5598, 0.3705, 0.0008, 0.0008, 0.0006]], { s: 13, around: 14, fine: () => 3, feathers: 8, part: 3, paint: () => ({ color: 0xc0706a, nap: 'wet' }) })
  bead(k, [0, 0.586, 0.3095], [0.0135, 0.0105, 0.006], 0x2e0d0b, 'bare', { n: 12, s: 13 })
  eyes(k, [0.0288, 0.6065, 0.2975], [0.0036, 0.0055, 0.006], { iris: 0x4a2c16, ring: 0xb5703c, pupil: 0.62, s: 13 })
  yield
  const { root, named, rest } = skeleton(rig, {
    body: [null, 0, 0.26, 0],
    neck: ['body', 0, 0.33, 0.17],
    upper: ['neck', 0, 0.452, 0.229],
    head: ['upper', 0, 0.57, 0.242],
    jaw: ['head', 0, 0.5865, 0.311],
    wingL: ['body', 0.07, 0.33, 0.1],
    wingR: ['body', -0.07, 0.33, 0.1],
    legL: ['body', 0.052, 0.18, -0.01],
    legR: ['body', -0.052, 0.18, -0.01],
  }, size)
  mount(rig, k, { body: named.body }, [[named.neck, 6.1, 1.1], [named.upper, 8.4, 1.2], [named.head, 10.6, 0.8]], [named.wingL, named.wingR, named.jaw])
  for (const s of sides) shank(rig, s > 0 ? named.legL : named.legR, s, { x: 0.052, y: 0.18, z: -0.01, r: 0.0092, color: 0xa5643c, toe: 0.066, web: true })
  return { kind: 'goose', root, named, rest, size, lids: [] }
}

// ---- Pigeons.

const pigeonUpper = [
  [0.2145, 0.113, 0.0068, 0.0062, 0.0003],
  [0.2135, 0.1205, 0.0044, 0.0042, 0.0003],
  [0.212, 0.1285, 0.0032, 0.003, 0.0004],
  [0.2092, 0.1348, 0.0022, 0.0024, 0.0011],
  [0.2062, 0.1372, 0.0004, 0.0006, 0.0008],
]
const pigeonLower = [
  [0.2142, 0.112, 0.0058, 0.0003, 0.0052],
  [0.2132, 0.1205, 0.0038, 0.0003, 0.003],
  [0.2116, 0.1285, 0.0025, 0.0003, 0.002],
  [0.2098, 0.1335, 0.0004, 0.0002, 0.0004],
]
// `line` and `coat` are those of pigeons.js. Its wings are shut: it is not
// looked at in the air. The neck can swell, for one that is courting.
export function* pigeonNear(rig, { line, coat: c, size, seed }) {
  const k = new Skin()
  // Green above and purple below, and the one runs into the other.
  const gleam = (u, up, n) => mix(0x3a705e, 0x5d4562, smooth(0.45, -0.45, up + 0.4 * sin(u * 5) + 0.25 * (chance(n) - 0.5)))
  const tone = (u, up, n) => {
    const base = u > 7.8 ? c.head : mix(c.body, c.head, smooth(4, 6, u) * 0.8), rump = smooth(2.3, 1.6, u) * smooth(-0.2, 0.4, up)
    return mix(mix(mix(base, c.dark, 0.14 * chance(n + seed)), gleam(u, up, n), 0.66 * smooth(4.6, 5.6, u) * smooth(8.6, 7.6, u)), 0xd6d4cc, rump * 0.8)
  }
  const skin = [...line.slice(0, 12), [0.2168, 0.1165, 0.0006, 0.0006, 0.0006]]
  sweep(k, skin, { around: 26, fine: () => 4, feathers: 18, paint: (u, up, side) => ({ color: mix(tone(u, up, floor(u * 4) * 13 + floor(side * 4) * 3 + floor(up * 4)), c.dark, 0.18), nap: 'down' }) })
  lay(k, skin, {
    from: 0.7, to: 10.4, seed, lift: 0.0012, off: 0.0003, sag: 0.02,
    size: (u) => [lerp(0.021, 0.0052, smooth(1, 9.6, u)), lerp(0.0135, 0.0036, smooth(1, 9, u))],
    paint: (u, up, side, n) => {
      if (u > 1.7 && u < 4.7 && up > 0.12 && up < 0.95) return null
      if (u > 9.1 && hypot(abs(side) - 0.95, up - 0.12) < 0.42) return null
      const color = tone(u, up, n)
      return { color, end: u > 4.6 && u < 8.4 ? mix(color, gleam(u, up, n + 40), 0.6) : mix(color, 0xc9ced0, 0.14) }
    },
  })
  yield
  for (const side of sides) {
    const part = side > 0 ? 1 : 2
    const where = (p, q, out = 0) => hug(line, lerp(5.1, 1.3, p), lerp(0.28 - 0.16 * p, lerp(1.62, 1.2, p), q), -0.006 + smooth(0, 0.2, p) * (0.008 + 0.009 * sin(PI * q)) + out)
    const hue = (p, q, n) => {
      const slant = p - 0.12 * (1 - q)
      const bar = max(smooth(0.055, 0.03, abs(slant - 0.56)), smooth(0.065, 0.035, abs(slant - 0.79))) * smooth(0.12, 0.3, q)
      return mix(mix(c.wing, c.dark, 0.1 * chance(n)), c.dark, max(bar, c.chequer && chance(n * 1.3) > 0.5 ? 0.75 * smooth(0.15, 0.3, p) : 0))
    }
    patch(k, where, { rows: 16, cols: 8, feather: 0.014, side, part, s: 3, paint: (p, q) => ({ color: hue(p, q, 1), nap: 'down' }) })
    for (let i = 0; i < 6; i++) feather(k, { root: [0.031 - 0.003 * i, 0.115 + 0.003 * i, -0.055], tip: [0.013 + 0.003 * i, 0.112 + 0.003 * i, -0.176 + 0.011 * i], up: [0.6, 0.8, 0], width: 0.016, sag: 0.02, color: c.wing, end: c.dark, side, part, s: 3, long: 7 })
    for (let j = 13; j >= 0; j--) for (let i = 0; i < 8; i++) {
      const p = 0.02 + j * 0.069, q = (i + 0.25 + (j % 2) * 0.5) / 8.3, n = j * 8 + i + (side > 0 ? 300 : 0)
      const o = where(p, q, 0.001), out = where(p, q, 0.01), t = where(min(1.02, p + 0.13), min(0.99, q + 0.015), 0.0034 + 0.0008 * chance(n)), color = hue(p + 0.05, q, n)
      feather(k, { root: o, tip: t, up: out.map((v, e) => v - o[e]), width: lerp(0.0105, 0.0165, p), camber: 0.32, color, end: mix(color, 0xc9ced0, 0.1), side, part, s: 3, long: 4 })
    }
  }
  for (let i = 0; i < 11; i++) {
    const f = (i / 10) * 2 - 1
    plume(k, [[f * 0.012, 0.106 - 0.002 * abs(f), -0.085], [f * 0.021, 0.103, -0.14], [f * 0.03, 0.098, -0.2 + 0.01 * f * f]], { width: 0.021, color: c.body, end: c.dark, s: 1, part: 4, long: 8, camber: 0.12 })
  }
  yield
  const horn = () => ({ color: 0x3a3534, nap: 'horn' })
  sweep(k, pigeonUpper, { s: 11, around: 16, fine: () => 4, feathers: 8, paint: horn })
  sweep(k, pigeonLower, { s: 11, around: 16, fine: () => 3, feathers: 8, part: 3, paint: horn })
  // The white wax over the nostrils.
  for (const s of sides) bead(k, [s * 0.0026, 0.2196, 0.1192], [0.0026, 0.0021, 0.0046], 0xb8afa4, 'bare', { n: 12, s: 11 })
  eyes(k, [0.0147, 0.2222, 0.1052], [0.0029, 0.0043, 0.0043], { iris: 0xcf6a24, ring: 0x6d6664, pupil: 0.5, s: 11 })
  const { root, named, rest } = skeleton(rig, {
    body: [null, 0, 0.119, 0],
    neck: ['body', 0, 0.148, 0.062],
    crop: ['neck', 0, 0.176, 0.0745],
    head: ['neck', 0, 0.204, 0.083],
    jaw: ['head', 0, 0.2142, 0.111],
    tail: ['body', 0, 0.104, -0.09],
    wingL: ['body', 0.034, 0.148, 0.03],
    wingR: ['body', -0.034, 0.148, 0.03],
    legL: [null, 0.018, 0.07, -0.002],
    legR: [null, -0.018, 0.07, -0.002],
  }, size)
  mount(rig, k, { body: named.body }, [[named.neck, 5, 0.8], [named.crop, 6, 0.7], [named.head, 8.3, 0.7]], [named.wingL, named.wingR, named.jaw, named.tail])
  for (const s of sides) shank(rig, s > 0 ? named.legL : named.legR, s, { x: 0.018, y: 0.07, z: -0.002, r: 0.0037, color: 0xa3504a, toe: 0.026 })
  return { kind: 'pigeon', root, named, rest, size, lids: [] }
}

// ---- Swans.

const swanUpper = [
  [0.7268, 0.473, 0.0226, 0.0208, 0.0006],
  [0.7188, 0.5, 0.0197, 0.0163, 0.0006],
  [0.7088, 0.527, 0.0178, 0.0126, 0.0006],
  [0.6988, 0.552, 0.0172, 0.0097, 0.0006],
  [0.6898, 0.576, 0.0176, 0.0074, 0.0006],
  [0.6828, 0.596, 0.0163, 0.0058, 0.0008],
  [0.6782, 0.6085, 0.011, 0.0042, 0.0016],
  [0.6762, 0.615, 0.003, 0.0022, 0.0018],
  [0.6758, 0.6165, 0.0006, 0.0006, 0.0006],
]
const swanLower = [
  [0.7258, 0.471, 0.0196, 0.0005, 0.0135],
  [0.718, 0.5, 0.0168, 0.0005, 0.0084],
  [0.708, 0.527, 0.0151, 0.0005, 0.0063],
  [0.698, 0.552, 0.0147, 0.0005, 0.0054],
  [0.689, 0.576, 0.0148, 0.0005, 0.0046],
  [0.6822, 0.594, 0.013, 0.0004, 0.0036],
  [0.6778, 0.606, 0.0084, 0.0004, 0.0024],
  [0.6765, 0.611, 0.0012, 0.0003, 0.0008],
]
// `line` is that of waterfowl.js, whose neck bends in the same four places.
// The waterline is at y = 0, and there are no legs: they are under it.
export function* swanNear(rig, { line: whole, size, seed }) {
  const k = new Skin()
  const white = 0xf4f0e6, shade = 0xc9c6bb
  // The river stains the head and neck, and the wet is darker.
  const tone = (u, n, y) => mix(mix(mix(white, shade, 0.3 * chance(n + seed)), 0xe2cfa4, 0.6 * smooth(8.5, 14.5, u)), 0x9f9d8d, 0.55 * smooth(0.035, -0.04, y) * smooth(9, 6, u))
  const line = [...whole.slice(0, 16), [0.7275, 0.4755, 0.0235, 0.0225, 0.022], [0.7255, 0.4825, 0.0008, 0.0008, 0.0008]]
  // Bare black skin from the bill to the eye, in a point.
  const bare = (u, up, y) => u > 15.55 || smooth(0.0155, 0.002, abs(y - lerp(0.747, 0.732, smooth(14.9, 16, u))) / (0.18 + 0.82 * smooth(14.75, 15.9, u))) > 0.5 && u > 14.8
  sweep(k, line, {
    around: 46, fine: (i) => (i < 6 ? 3 : i < 13 ? 4 : 8), feathers: 30,
    paint: (u, up, side, p) => (bare(u, up, p[1]) ? { color: 0x141110, nap: 'bare' } : { color: mix(tone(u, floor(u * 5) * 13 + floor(side * 6) * 3 + floor(up * 6), p[1]), shade, 0.25), nap: 'down' }),
  })
  yield
  const winged = (u, up) => u > 1.3 && u < 5.4 && up > 0.12 && up < 0.94
  const dress = (from, to, size, more) => lay(k, line, {
    from, to, seed: seed + from, size, ...more,
    paint: (u, up, side, n) => {
      if (winged(u, up)) return null
      const [y, , , high, low] = along(line, u), at = y + (up > 0 ? high : low) * up
      if (bare(u + 0.12, up, at) || bare(u, up, at)) return null
      if (u > 14.4 && hypot((u - 15.25) * 0.045, at - 0.748) < 0.0125 && abs(side) > 0.5) return null
      const color = tone(u, n, at)
      return { color: mix(color, shade, 0.5), end: color }
    },
  })
  dress(0.5, 7.4, (u) => [lerp(0.092, 0.04, smooth(1, 7, u)), lerp(0.056, 0.022, smooth(1, 7, u))], { lift: 0.005, sag: 0.03 })
  yield
  dress(7.2, 12.4, (u) => [lerp(0.038, 0.017, smooth(7.2, 11, u)), lerp(0.019, 0.0088, smooth(7.2, 11, u))], { lift: 0.0022, off: 0.0004 })
  yield
  dress(12.2, 15.9, (u) => [lerp(0.016, 0.0078, smooth(12.2, 15, u)), lerp(0.0084, 0.0048, smooth(12.2, 15, u))], { lift: 0.001, off: 0.0003 })
  yield
  // The back, soft and full between the wings.
  const back = [[0.165, 0.24, 0.012, 0.008, 0.02], [0.196, 0.17, 0.05, 0.02, 0.05], [0.21, 0.06, 0.072, 0.03, 0.06], [0.216, -0.08, 0.076, 0.032, 0.06], [0.212, -0.22, 0.066, 0.03, 0.05], [0.19, -0.34, 0.044, 0.024, 0.04], [0.16, -0.44, 0.01, 0.01, 0.02]].reverse()
  sweep(k, back, { s: 3, around: 24, fine: () => 4, feathers: 26, paint: () => ({ color: mix(white, shade, 0.4), nap: 'down' }) })
  lay(k, back, { from: 0.4, to: 5.6, seed: seed + 3, size: () => [0.07, 0.042], lift: 0.005, sag: 0.03, paint: (u, up, side, n) => (up < 0 ? null : { color: mix(white, shade, 0.45), end: mix(white, shade, 0.3 * chance(n)) }) })
  // The wings, folded high on the back, as in swanWing.
  const top = (p) => [lerp(0.075, 0.02, smooth(0, 0.7, p)), lerp(0.118, 0.242, smooth(0, 0.42, p)) - 0.012 * smooth(0.6, 1, p), lerp(0.225, -0.4, p)]
  const low = (p) => [0.158 + 0.066 * sin(PI * min(1, p * 0.95 + 0.06)) - 0.075 * p * p, 0.082 + 0.05 * p * p + 0.02 * p, lerp(0.235, -0.36, p)]
  const where = (p, q, out = 0) => {
    const a = top(p), b = low(p), round = sin(PI * q) * 0.05 * smooth(-0.1, 0.22, p) * (1 - 0.35 * p), tuck = 0.045 * (1 - smooth(0, 0.14, p)), way = lerp(0.2, 1.4, q)
    return [lerp(a[0], b[0], q) + round - tuck + out * sin(way), lerp(a[1], b[1], q) + round * 0.62 - tuck * 0.3 + out * cos(way), lerp(a[2], b[2], q)]
  }
  for (const side of sides) {
    const part = side > 0 ? 1 : 2, far = side > 0 ? 400 : 0
    const tint = (n) => mix(white, shade, 0.34 * chance(n + seed + far))
    const one = (root, tip, up, width, n, more = {}) => feather(k, { root, tip, up, width, camber: 0.32, color: mix(tint(n), shade, 0.6), end: tint(n), side, part, s: 4, long: 8, ...more })
    patch(k, where, { rows: 20, cols: 12, feather: 0.04, side, part, s: 4, paint: () => ({ color: mix(white, shade, 0.5), nap: 'down' }) })
    // The tips of the long feathers, crossed over the tail.
    for (let i = 0; i < 6; i++) one([0.062 - 0.004 * i, 0.176 + 0.007 * i, -0.24], [0.012 + 0.007 * i, 0.2 + 0.006 * i, -0.6 + 0.032 * i], [0.55, 0.83, 0], 0.052, i, { sag: -0.02, long: 10 })
    for (let i = 0; i < 13; i++) {
      const f = i / 12, o = where(lerp(0.22, 0.86, f), lerp(0.76, 0.52, f), 0.001 + 0.0012 * i)
      one(o, [lerp(0.216, 0.05, f * (0.5 + 0.5 * f)), lerp(0.082, 0.2, f), o[2] - lerp(0.19, 0.225, f)], [0.82, 0.57, 0], 0.066, i + 20, { sag: -0.04 - 0.05 * f })
    }
    // The inner feathers, that arch over the back.
    for (let i = 0; i < 10; i++) {
      const f = i / 9, o = where(lerp(0.28, 0.92, f), lerp(0.3, 0.18, f), 0.004)
      one(o, [lerp(0.128, 0.024, f), lerp(0.268, 0.238, f), o[2] - lerp(0.23, 0.2, f)], [0.42, 0.9, 0], 0.078, i + 40, { sag: -0.09 })
    }
    for (let j = 13; j >= 0; j--) for (let i = 0; i < 9; i++) {
      const p = 0.01 + j * 0.056, q = (i + 0.25 + (j % 2) * 0.5) / 9.4, n = j * 9 + i + 60
      const o = where(p, q, 0.002), out = where(p, q, 0.03), t = where(min(1, p + 0.125), min(0.99, q + 0.015), 0.011 + 0.003 * chance(n))
      one(o, t, out.map((v, e) => v - o[e]), lerp(0.034, 0.056, p), n, { long: 5 })
    }
    yield
  }
  for (let i = 0; i < 15; i++) {
    const f = (i / 14) * 2 - 1
    feather(k, { root: [f * 0.045, 0.128 - 0.018 * abs(f), -0.42], tip: [f * 0.088, 0.156 - 0.05 * f * f + 0.003 * (i % 2), -0.66 + 0.075 * f * f], width: 0.05, sag: -0.1, color: shade, end: white, s: 1, long: 8, part: 4 })
  }
  // The bill: orange, black along its edges and at the nail, and the black
  // knob over it.
  const horn = (u, up) => {
    const dark = max(smooth(0.22, 0.1, up), smooth(5.5, 5.95, u) * smooth(0.1, 0.4, up), smooth(0.45, 0.2, u))
    return { color: mix(mix(0xd0652c, 0xb04f22, 0.4 * chance(floor(u * 8) * 5 + floor(up * 7))), 0x15100e, dark), nap: 'horn' }
  }
  sweep(k, swanUpper, { s: 16, around: 30, fine: () => 5, feathers: 10, paint: (u, up) => (up < 0.02 ? { color: 0x8d4a42, nap: 'bare' } : horn(u, up)) })
  sweep(k, swanLower, { s: 16, around: 28, fine: () => 5, feathers: 10, part: 3, paint: (u, up) => (up > -0.02 ? { color: 0x7e3f38, nap: 'bare' } : { color: mix(0x1a1412, 0x8a4a2a, 0.5 * smooth(-0.6, -0.95, up)), nap: 'horn' }) })
  sweep(k, [[0.7255, 0.474, 0.009, 0.003, 0.002], [0.7182, 0.5, 0.0095, 0.0034, 0.002], [0.7082, 0.527, 0.0088, 0.0032, 0.002], [0.698, 0.552, 0.0078, 0.0028, 0.001], [0.6895, 0.574, 0.006, 0.002, 0.001], [0.686, 0.584, 0.0008, 0.0008, 0.0006]], { s: 16, around: 14, fine: () => 3, feathers: 8, part: 3, paint: () => ({ color: 0xb8665f, nap: 'wet' }) })
  // The dark at the back of the mouth.
  bead(k, [0, 0.725, 0.4715], [0.0165, 0.011, 0.006], 0x260c0a, 'bare', { n: 12, s: 16 })
  bead(k, [0, 0.7535, 0.4745], [0.0125, 0.0145, 0.0155], 0x141110, 'bare', { n: 22, s: 16 })
  for (const s of sides) {
    bead(k, [s * 0.0148, 0.7165, 0.519], [0.0022, 0.0026, 0.008], 0x120c0a, 'bare', { n: 12, s: 16 })
    for (const [rows, part, down] of [[swanUpper, 0, -1], [swanLower, 3, 1]]) for (let i = 0; i < 24; i++) {
      const p = along(rows, 0.6 + i * 0.19)
      bead(k, [s * p[2] * 0.93, p[0] + down * 0.001, p[1]], [0.0006, part ? 0.0009 : 0.0016, 0.001], 0x2a201a, 'horn', { n: 5, s: 16, part })
    }
  }
  eyes(k, [0.0322, 0.748, 0.4395], [0.0042, 0.0064, 0.0068], { iris: 0x3a2212, ring: 0x1a1513, pupil: 0.6, s: 15.4 })
  yield
  const { root, named, rest } = skeleton(rig, {
    body: [null, 0, 0.05, 0],
    neck: ['body', 0, 0.251, 0.3668],
    mid: ['neck', 0, 0.44, 0.335],
    upper: ['mid', 0, 0.64, 0.312],
    head: ['upper', 0, 0.742, 0.386],
    jaw: ['head', 0, 0.7262, 0.473],
    wingL: ['body', 0.05, 0.17, 0.12],
    wingR: ['body', -0.05, 0.17, 0.12],
    tail: ['body', 0, 0.13, -0.4],
  }, size)
  mount(rig, k, { body: named.body }, [[named.neck, 8.2, 1.5], [named.mid, 10, 1.3], [named.upper, 12, 1.2], [named.head, 14, 0.9]], [named.wingL, named.wingR, named.jaw, named.tail])
  return { kind: 'swan', root, named, rest, size, lids: [] }
}
