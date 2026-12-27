// Cloth for sale as it looks close to, shared by the shop windows, the stalls
// and the shelves inside: folded lengths, bolts and lengths hung over a rail.
import { tone, grid, revolve, tube, path, TAU } from './shapes.js'
import { of, on, stitches, cord, strokes, tally, merchant, strip, seal, ladybird } from '../things/fine/details.js'

const { sin, cos, abs, round, min, max, hypot, atan2, PI } = Math
const between = (r, a, b) => a + (b - a) * r()
const oak = 0x7d5434, hemp = 0xbc9763, linen = 0xd9ceb2, cream = 0xffedc8
const woad = 0x36516f, weld = 0xb99232, green = 0x50663a, crimson = 0x761f2b, sable = 0x2e2927
const dull = [0x5c4a3b, 0x4a4540, 0x6b5a48, 0x3e3430, 0x735038, 0x56574a, 0x8a7a64, 0x66393a, 0x45505c]

// Silk is smooth, and broadcloth is fulled and shorn until the threads can
// hardly be seen. The weaver's lengths are still open.
export const clothStuff = (c) => (c.trade === 'Mercer' ? 'silk' : c.trade === 'Draper' || c.trade === 'Broker' ? 'felt' : undefined)
// Points spaced evenly along a line, so that the weave is one size all over it.
function evenly(pts, n) {
  const at = [0]
  for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
  let i = 1
  return Array.from({ length: n + 1 }, (_, k) => {
    const d = (at.at(-1) * k) / n
    while (i < pts.length - 1 && at[i] < d) i++
    const f = (d - at[i - 1]) / (at[i] - at[i - 1] || 1)
    return pts[i - 1].map((v, j) => v + (pts[i][j] - v) * max(0, min(1, f)))
  })
}
// What is done to cloth before it is sold, for a close look: the selvages of
// another colour, the alnager's lead seal, a merchant's ticket, a tie, a cut
// end, a length chalked on it. top(X, f) is a place on the top, f from -0.5 at
// the back to 0.5 at the front, and front(X, k) one on the front face, k from
// 0 at the foot.
export function onCloth(c, top, front, w, color, { old = c.trade === 'Broker', tied = true, edge = true } = {}) {
  const { b } = c, q = b.near
  const list = q.pick([linen, weld, crimson, sable, green].filter((n) => n !== color))
  const lift = (p, up = 0.0014, out = 0) => [p[0], p[1] + up, p[2] + out]
  if (edge && !old && q.some(0.85)) {
    for (const s of [-1, 1]) {
      strip(b, path(12, (t) => lift(top(s * w * 0.41, -0.45 + 0.8 * t))), 0.009, list, [1, 0, 0], 0.0005)
      strip(b, path(12, (t) => lift(top(s * w * (0.41 - 0.022), -0.45 + 0.8 * t))), 0.0016, tone(color, 1.5), [1, 0, 0], 0.0005)
    }
    q.tell('A selvage in another colour runs down each edge.')
  }
  if (!old && q.some(0.4)) {
    const X = w * q.pick([-0.3, 0.24, 0.33]), at = front(X, 0.42)
    cord(b, [lift(top(X, 0.36), 0.001), lift(top(X, 0.5), 0.002, 0.008), lift(at, 0.008, 0.008)], 0.0011, 0xbc9763)
    on(b, lift(at, -0.002, 0.009), [0, 0.1, 1], 0, () => seal(b, 0.0135, { lead: true, device: q.pick([0, 1, 2, 3]) }))
    q.tell('A lead cloth-seal hangs on a cord from the edge.')
  }
  if (!old && q.some(0.4)) {
    const X = w * q.between(-0.2, 0.2), p = top(X, 0.22), turn = q.between(-0.35, 0.35)
    of(b, 'paper', () => b.box(p[0], p[1] + 0.0026, p[2], 0.046, 0.0016, 0.032, 0xcdbd93, [0, turn, 0]))
    on(b, lift(p, 0.0036), [0, 1, 0], turn, () => strokes(b, merchant(q.r), { size: 0.022, thick: 0.0013 }))
    cord(b, [lift(p, 0.0036), lift(top(X + 0.03, 0.34), 0.002), lift(top(X + 0.045, 0.45), 0.002)], 0.0008, 0xbc9763)
    q.tell('A parchment ticket with a merchant’s mark lies on it.')
  }
  if (tied && q.some(0.22)) {
    const X = -w * q.between(0.12, 0.3), tape = q.pick([linen, sable, crimson])
    strip(b, [...path(8, (t) => lift(top(X, -0.45 + 0.93 * t), 0.002)), lift(front(X, 0.8), 0, 0.004), lift(front(X, 0.45), 0, 0.004), lift(front(X, 0.04), 0, 0.004)], 0.01, tape, [1, 0, 0], 0.0006)
    const k = lift(top(X, 0.2), 0.005)
    b.ball(...k, 0.012, 0.008, 0.011, tape, null, 8)
    for (const s of [-1, 1]) strip(b, [k, [k[0] + s * 0.018, k[1] + 0.001, k[2] + 0.01], [k[0] + s * 0.026, k[1] - 0.003, k[2] + 0.026]], 0.008, tape, [1, 0, 0], 0.0005)
    q.tell('A tape is tied round it to keep the folds.')
  }
  if (!old && q.some(0.22)) {
    const n = q.pick([4, 6, 7, 9])
    on(b, lift(top(w * 0.16, -0.05), 0.0022), [0, 1, 0], q.between(-0.2, 0.2), () => strokes(b, tally(n), { size: 0.022, thick: 0.0018, color: 0xe9e4d4 }))
    q.tell('The length in ells is chalked on top.')
  }
  if (old && q.some(0.6)) {
    const patch = q.pick(dull.filter((n) => n !== color)), X = w * q.between(-0.2, 0.2), pw = 0.028
    const at = (u, v) => lift(top(X + u * pw, 0.08 + v * 0.2), 0.0018)
    grid(b, 4, 4, (u, v) => at(u * 2 - 1, v * 2 - 1), patch, 'cloth')
    stitches(b, [at(-0.86, -0.86), at(0.86, -0.86), at(0.86, 0.86), at(-0.86, 0.86), at(-0.86, -0.86)], { long: 0.005, gap: 0.004, thick: 0.0009, color: linen })
    q.tell('A patch is stitched over a worn place.')
  }
  if (q.some(0.05)) {
    on(b, lift(top(w * q.between(-0.3, 0.3), 0.3), 0.001), [0, 1, 0], q.between(0, 6), () => ladybird(b))
    q.tell('A ladybird has settled on it.')
  }
}
// Folded cloth, one skin: each fold shows round at the front, and the top
// settles a little between its edges.
export function foldedCloth(c, x, y, z, w, h, d, color, { layers = 2, turn = 0, skin = 'cloth', tapes } = {}) {
  const { b, r } = c, q = b.near
  layers = max(2, min(5, round(h / 0.024)))
  const t = h / layers, phase = r() * 6
  // Height and depth round the section, and where the shade lies between folds.
  let section = [[0.002, -0.5, 0], [0, 0.34, 0]]
  for (let k = 0; k < layers; k++) {
    const stick = (r() - 0.5) * 0.04
    section.push([k * t + t * 0.14, 0.45 + stick, 0], [k * t + t * 0.5, 0.5 + stick, 0], [k * t + t * 0.86, 0.45 + stick, 0])
    // Close to, the cloth turns over at each fold with only a line between.
    if (k < layers - 1) section.push(...(q ? [[(k + 1) * t - t * 0.05, 0.462, 1], [(k + 1) * t + t * 0.05, 0.462, 1]] : [[(k + 1) * t, 0.36, 1]]))
  }
  section.push([h, 0.34, 0], [h * 1.02, 0, 0], [h, -0.45, 0], [h * 0.6, -0.5, 0], [0.002, -0.5, 0])
  if (q) section = evenly(section.map(([Y, Z, dark]) => [Y, Z * d, dark]), 90).map(([Y, Z, dark]) => [Y, Z / d, dark])
  const across = q ? [-0.5, -0.5, -0.47, -0.41, -0.2, 0, 0.2, 0.41, 0.47, 0.5, 0.5] : [-0.5, -0.5, -0.47, -0.25, 0, 0.25, 0.47, 0.5, 0.5]
  const ca = cos(turn), sa = sin(turn)
  const place = (X, Y, Z) => [x + X * ca + Z * sa, y + Y, z - X * sa + Z * ca]
  const sag = (X, Y, Z) => Y / h * 0.008 * (sin(X * 17 + phase) + sin(Z * 23 + phase * 2) - 1)
  const at = (u, v) => {
    const i = round(u * (across.length - 1))
    let [Y, Z] = section[round(v * (section.length - 1))]
    Z *= d
    // The outermost column closes the end.
    if (i === 0 || i === across.length - 1) {
      // Close to, the end is drawn shut.
      Y = h * 0.5 + (Y - h * 0.5) * (q ? 0 : 0.25)
      Z *= q ? 0.93 : 0.86
    } else if (abs(across[i]) > 0.48) Y = h * 0.5 + (Y - h * 0.5) * (q ? 0.94 : 0.84)
    const X = across[i] * w
    return place(X, max(0.001, Y + sag(X, Y, Z)), Z)
  }
  of(b, q ? clothStuff(c) : b.stuff, () => grid(b, across.length - 1, section.length - 1, at, color, skin, {
    size: [w, d * 2],
    shade: (u, v) => {
      const [Y, , dark] = section[round(v * (section.length - 1))]
      return (dark > 0.5 ? 0.66 : 0.94 + 0.12 * (Y / h))
    },
  }))
  if (!q) return
  if (c.trade !== 'Broker' && q.some(0.85)) {
    // Selvages: they lie on the top fold and turn down over its front.
    const list = q.pick([linen, weld, crimson, sable, green].filter((n) => n !== color))
    const from = section.findIndex((p) => p[1] > 0.3 || p[0] > h * 0.99 && p[1] > -0.45)
    const run = section.map((p, j) => [p, j]).filter(([[Y, Z]]) => Y > h - t * 0.9 && Z > -0.44)
    for (const i of [3, across.length - 4]) strip(b, run.map(([[Y, Z], j]) => {
      const p = at(i / (across.length - 1), j / (section.length - 1))
      return [p[0], p[1] + (Z > 0.44 && Y < h - t * 0.3 ? 0.0004 : 0.0015), p[2] + (Z > 0.3 ? 0.0016 : 0)]
    }), 0.009, list, [1, 0, 0], 0.0004)
    q.tell('A selvage in another colour runs down each edge.')
  }
  const top = (X, f) => {
    const Z = f * d, rise = f > 0.34 ? h - ((f - 0.34) / 0.16) * t * 0.3 : h * (1.02 - 0.04 * abs(f))
    return place(X, rise + sag(X, h, Z), Z)
  }
  const front = (X, k) => place(X, k * h, d * 0.53)
  // Two tapes round it, where a shop ties its pieces.
  if (tapes) for (const X of tapes) strip(b, [...path(16, (t) => { const p = top(X, -0.48 + 0.96 * t); return [p[0], p[1] + 0.0022, p[2]] }), front(X, 0.86), front(X, 0.45), front(X, 0.04)], 0.014, cream, [1, 0, 0], 0.0007)
  onCloth(c, top, front, w, color, { edge: false, tied: !tapes })
}

// A bolt stood on end. Cloth is wound on a flat board, so it is broad from
// the front and thin from the side.
export function boltCloth(c, x, y, z, h, rad, color, lean = 0, { flat = 0.56 } = {}) {
  const { b, r } = c, phase = r() * 6
  of(b, b.near ? clothStuff(c) : b.stuff, () => revolve(b, x, y, z, [[0, rad * 0.9, 0.6], [0.012, rad], [h * 0.3, rad * 1.03], [h * 0.7, rad * 0.99],
    [h - 0.012, rad], [h, rad * 0.88, 0.8], [h - 0.006, rad * 0.62, 0.55], [h + 0.004, rad * 0.55, 1.1],
    [h - 0.004, rad * 0.28, 0.5], [h + 0.006, 0.016, 0.9]], color, 'cloth', 14, { lean, fold: 0.022, phase, sz: flat }))
  b.box(x + lean * h, y + h + 0.012, z, rad * 1.1, 0.026, 0.016, oak, null, 'wood')
  const a0 = between(r, -0.7, -0.1)
  grid(b, 5, 8, (u, v) => {
    const a = a0 + u * 1.2, k = rad + 0.004 + 0.02 * u * u + 0.005 * sin(v * 9 + phase) * u
    return [x + sin(a) * k + lean * v * h, y + 0.006 + v * (h - 0.02) - 0.04 * u * v, z + cos(a) * k * flat + 0.004]
  }, color, 'cloth', { size: [rad * 1.2, h], shade: (u) => 1.18 - 0.34 * u * u })
  if (!b.near) return
  const q = b.near
  // The outside of the cloth at angle a, with the loose outer end over it.
  const face = (a, v, out = 0.002) => {
    const u = (atan2(sin(a - a0), cos(a - a0))) / 1.2
    const flap = u > 0 && u < 1.12 ? (rad + 0.004 + 0.02 * min(1, u) ** 2 + 0.005 * sin(v * 9 + phase) * u) : 0
    const fall = u > 1 ? (u - 1) / 0.12 : 0
    const under = rad * 1.02 * (1 + 0.022 * sin(a * 5 + phase))
    const k = (flap ? max(under, flap - (flap - under) * fall) : under) + out
    return [x + sin(a) * k + lean * v * h, y + v * h, z + cos(a) * k * flat + (flap ? 0.004 * (1 - fall) : 0)]
  }
  const edge = (v) => face(a0 + 1.19, v - 0.04 * v, 0.0016)
  const list = q.pick([linen, weld, crimson, sable].filter((n) => n !== color))
  if (q.some(0.85)) {
    strip(b, path(22, (t) => edge(0.02 + 0.94 * t)), 0.007, list, [1, 0, 0], 0.0007)
    q.tell('The selvage down the outer edge is of another colour.')
  }
  if (q.some(0.6)) {
    const tape = q.r() < 0.5 ? linen : hemp
    for (const v of [0.18, 0.8]) {
      strip(b, path(72, (t) => face(t * TAU, v)), 0.011, tape, [0, 1, 0], 0.0007)
      const k = face(a0 + 0.55, v, 0.004)
      b.ball(...k, 0.01, 0.01, 0.006, tape, null, 8)
      for (const s of [-1, 1]) strip(b, [k, face(a0 + 0.55 + s * 0.14, v - 0.012 / h, 0.004), face(a0 + 0.55 + s * 0.2, v - 0.026 / h, 0.003)], 0.006, tape, [1, 0, 0], 0.0005)
    }
    q.tell('Two tapes are tied round to hold the cloth on its board.')
  }
  if (q.some(0.5)) {
    const at = face(-0.15, 0.55, 0.008)
    cord(b, [edge(0.66), [at[0], at[1] + 0.014, at[2]]], 0.001, 0xbc9763)
    on(b, at, [0, 0, 1], 0, () => seal(b, 0.0145, { lead: true, device: q.pick([0, 1, 2, 3]) }))
    q.tell('A lead cloth-seal hangs from the bolt on a cord.')
  }
  if (q.some(0.45)) {
    const at = [x + lean * h + rad * 0.2, y + h + 0.012, z + 0.0095]
    of(b, 'paper', () => b.box(...at, 0.034, 0.022, 0.0012, 0xcdbd93))
    on(b, [at[0], at[1], at[2] + 0.001], [0, 0, 1], 0, () => strokes(b, merchant(q.r), { size: 0.018, thick: 0.0012 }))
    q.tell('A merchant’s mark is stuck on the end of the board.')
  }
}

// A length over a rail: back along the board from the lip, then down. at(u, t)
// is the falling part as the street has it, so that nothing moves.
export function hungCloth(c, at, y, color, band) {
  const { b } = c, q = b.near
  const lip = at(0.5, 0), back = 0.003
  const cloth = (u, v) => {
    if (v >= 0.34) return at(u, (v - 0.34) / 0.66)
    const k = v / 0.34, end = at(u, 0)
    return [end[0], y + 0.004 * sin(u * 9) * k, back + (end[2] - back) * k]
  }
  const shade = (u) => 0.8 + 0.24 * sin(PI * 3 * u)
  const was = q.fine
  q.fine *= 0.5
  of(b, clothStuff(c), () => grid(b, 12, 30, cloth, color, 'cloth', { size: [0.353, lip[2] + 0.45], shade }))
  const lift = (p, out = 0.0014) => [p[0], p[1], p[2] + out]
  // The woven stripes near the foot.
  for (const [from, to] of [[0.69, 0.73], [0.9, 0.95]])
    grid(b, 12, 2, (u, v) => lift(at(u, from + (to - from) * v), 0.0009), band, 'cloth', { shade })
  const list = q.pick([linen, weld, crimson, sable].filter((n) => n !== color))
  for (const u of [0.035, 0.965]) strip(b, path(30, (v) => lift(cloth(u, v), 0.0016)), 0.008, list, [1, 0, 0], 0.0004)
  q.tell('A selvage in another colour runs down each edge.')
  for (let i = 0; i <= 70; i++) {
    const p = at(i / 70, 1), long = q.between(0.008, 0.02)
    b.rod(p, [p[0] + q.between(-0.003, 0.003), p[1] - long, p[2] + 0.001], 0.0007, i % 4 ? color : tone(color, 1.35), 3)
  }
  q.fine = was
  q.tell('The cut end is left in a short fringe.')
}
