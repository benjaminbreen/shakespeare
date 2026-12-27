// Bread and pies.
import { of, on, strokes, scatter, fly, wasp } from '../../things/fine/details.js'
import { tube, path } from '../shapes.js'
import { TAU, lin, dim, mix, clamp, noise, spot, forms, stamp, limb, lump } from './kit.js'

const { sin, cos, abs, min, max, sqrt, hypot, round, floor, exp, PI } = Math

// ---- loaves
// A loaf is a crusted dome, pale where it lay on the oven floor. Its forms:
// a cross cut that has opened, a scored diamond, a ring of pricks, two torn
// apart with a pale kissing crust, a coarse cracked one, and a long one.
const R = 0.1, H = 0.112, MID = 0.038
const uneven = (a, seed) => 1 + 0.04 * sin(3 * a + seed) + 0.025 * sin(5 * a + seed * 2)
// The height of the crust over (x, z), for what lies on it.
function crustAt(x, z, long) {
  const c = min(1, hypot(x / (long ? 1.65 : 1), z / (long ? 0.66 : 1)) / R) ** (1 / 0.6)
  return MID + ((long ? 0.098 : H) - MID) * sqrt(max(0, 1 - c * c)) ** 0.9
}
const cutsOf = {
  cross: [[[-0.062, -0.012], [0, 0.002], [0.064, 0.014]], [[0.012, -0.062], [-0.002, 0.002], [-0.012, 0.064]]],
  diamond: [[[-0.052, 0.006], [0.004, -0.05]], [[-0.004, -0.05], [0.05, -0.006]], [[0.052, 0.002], [-0.004, 0.052]], [[0.004, 0.052], [-0.052, -0.002]]],
  long: [-0.08, -0.005, 0.07].map((o) => [[o - 0.02, -0.036], [o + 0.004, 0], [o + 0.03, 0.036]]),
  waist: [],
}
// An opened cut: two raised dark edges, the torn crumb falling from each to
// a pale floor.
function opened(part, line, wide, long, cross, fine) {
  const at = (u) => {
    const i = min(line.length - 2, floor(u * (line.length - 1))), t = u * (line.length - 1) - i
    const [a, c] = [line[i], line[i + 1]]
    return [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, c[0] - a[0], c[1] - a[1]]
  }
  const rows = [[-1.15, -0.004, 0x8a4c20], [-0.82, 0.0028, 0x7a3f16], [-0.6, 0.0016, 0xd9ad66], [-0.2, 0.0008, 0xeac98a], [0.2, 0.001, 0xe3bd7c], [0.6, 0.0018, 0xcf9f5c], [0.82, 0.0026, 0x864a1c], [1.15, -0.004, 0x8a4c20]].map(([w, y, c]) => [w, y, lin(c)])
  part([6, 36, 12][fine], rows.length - 1, (u, v) => {
    const [x0, z0, dx, dz] = at(u), len = hypot(dx, dz) || 1
    const [w, y, c] = rows[round(v * (rows.length - 1))]
    // The edges are ragged where the crust tore.
    const ragged = 1 + (fine ? 0.34 * noise(u * 0.9 + w, w * 0.3, line[0][0] * 9) : 0.1 * sin(u * 17))
    const open = wide * sin(PI * clamp(u, 0.02, 0.98)) ** 0.6 * ragged
    const x = x0 - (dz / len) * open * w, z = z0 + (dx / len) * open * w
    const lift = cross ? min(1, hypot(x, z) / 0.018) : 1
    return [x, crustAt(x, z, long) + (y > 0.0015 ? 0.0012 + (y - 0.0012) * lift : y) + 0.0004, z, fine ? dim(c, 1 + 0.2 * noise(x * 4, z * 4, v)) : c]
  })
}
const loafShape = forms((part, form, fine) => {
  const long = form === 'long', coarse = form === 'coarse', torn = form === 'torn'
  const sx = long ? 1.65 : 1, sz = long ? 0.66 : 1, high = long ? 0.098 : form === 'waist' ? 0.088 : H
  const floorC = lin(0xd8b47c), side = lin(coarse ? 0x8a5a2c : 0xb4722f), top = lin(coarse ? 0x6a3f1c : 0x7b421a)
  const crumb = lin(0xe2bd80), scorch = lin(0x2e1a0c)
  part([16, 72, 26][fine], [8, 30, 12][fine], (u, v) => {
    const a = u * TAU, p = (v - 0.5) * PI, s = sin(p)
    let r = R * abs(cos(p)) ** 0.6 * uneven(a, form.length)
    let y = s > 0 ? MID + (high - MID) * s ** 0.9 : MID * (1 - (-s) ** 0.45)
    // The flat loaf is slashed round its waist, and bursts there.
    if (form === 'waist') r *= 1 - 0.09 * exp(-(((y - 0.052) / 0.006) ** 2)) * (fine ? 1 : 0.6)
    if (fine && coarse) r *= 1 + 0.018 * noise(a * 0.5, y * 9, 3)
    let x = r * sin(a) * sx, z = r * cos(a) * sz
    if (fine) y += s > 0 ? 0.0016 * noise(x * 3, z * 3, 1) : 0
    const h = y / high
    let c = h < 0.34 ? mix(floorC, side, (h - 0.06) / 0.28) : mix(side, top, (h - 0.45) / 0.45)
    // Scorched on one side of the foot.
    c = mix(c, scorch, (0.3 - h) * 5 * max(0, noise(sin(a) * 0.03, 0, cos(a) * 0.03) + 0.35 * sin(a + form.length)))
    if (form === 'waist') c = mix(c, crumb, exp(-(((y - 0.052) / 0.005) ** 2)) * (0.8 + 0.4 * noise(a, y, 0)))
    c = dim(c, 1 + (coarse ? 0.3 : 0.18) * noise(x * 1.7, y, z * 1.7) + (fine ? 0.1 * noise(x * 8, y * 8, z * 8) : 0))
    // One side was torn from its neighbour: flat and pale.
    if (torn) {
      const out = x * 0.82 + z * 0.57, cut = R * 0.74
      if (out > cut && y > 0.008) {
        x -= (out - cut) * 0.82
        z -= (out - cut) * 0.57
        const rough = fine ? 0.004 * noise(x * 5, y * 9, z * 5) : 0
        x += rough * 0.82
        z += rough * 0.57
        c = dim(mix(crumb, side, (out - cut) < 0.004 ? 0.6 : 0), 1 + 0.18 * noise(x * 6, y * 6, z * 6))
      }
    }
    return [x, y, z, c]
  })
  const lines = cutsOf[form] || []
  for (const line of lines) opened(part, line, long ? 0.015 : form === 'diamond' ? 0.009 : 0.017, long, form === 'cross', fine)
  if (form === 'pricks')
    for (let i = 0; i < 13; i++) {
      const a = (i / 13) * TAU, x = sin(a) * 0.052, z = cos(a) * 0.052
      lump(part, [x, crustAt(x, z) - 0.0004, z], [0.0048, 0.0022, 0.0048], 6, 3, lin(0x3c1d08))
    }
  if (coarse) {
    // Cracks where the crust dried.
    for (const [ax, az, t] of [[-0.05, 0.02, 0.2], [0.012, -0.034, 1.9], [0.02, 0.036, 3.9]]) {
      let x = ax, z = az
      const pts = [0, 1, 2, 3, 4].map((i) => {
        if (i) (x += 0.013 * cos(t + 0.8 * sin(i * 2.3))), (z += 0.013 * sin(t + 0.8 * sin(i * 2.3)))
        return [x, crustAt(x, z) + 0.0006, z]
      })
      limb(part, pts, [0.0006, 0.0028, 0.0035, 0.0022, 0.0004], 5, lin(0xb98f58))
    }
  }
})
const marks = [
  [[[-0.5, 0], [0.5, 0]], [[0, -0.5], [0, 0.5]]],
  [[[-0.3, -0.5], [-0.3, 0.5]], [[0.1, -0.5], [0.45, -0.5], [0.45, 0.5], [0.1, 0.5]], [[0.1, 0], [0.45, 0]]],
  [[[-0.45, 0.5], [-0.45, -0.5], [0, 0.05], [0.45, -0.5], [0.45, 0.5]]],
  [[[0, -0.55], [0.5, 0], [0, 0.55], [-0.5, 0], [0, -0.55]], [[-0.18, 0], [0.18, 0]]],
  [[[-0.4, -0.5], [0.4, -0.5]], [[0, -0.5], [0, 0.5]], [[-0.3, 0.5], [0.3, 0.5]]],
]
// What the baker, the oven, the shelf and the mice have done to a loaf of
// this form, in the loaf's own frame and at its own size (R = 0.1).
function loafDetails(b, form, long) {
  const n = b.near
  if (n.some(0.6) && form !== 'pricks') {
    // Beside the cuts, towards the buyer, where it can be read.
    const x = long ? 0.036 : n.between(-0.03, 0.03), z = long ? 0.03 : 0.046
    const y = crustAt(x, z, long), e = 0.004
    const up = [(crustAt(x - e, z, long) - crustAt(x + e, z, long)) / (2 * e), 1, (crustAt(x, z - e, long) - crustAt(x, z + e, long)) / (2 * e)]
    const mark = n.pick(marks)
    on(b, [x, y + 0.0012, z], up, n.between(-0.4, 0.4), () => strokes(b, mark, { size: 0.022, thick: 0.0026, high: 0.001, color: 0x3a1c07, stuff: 'crust' }))
    // The Assize of Bread had each baker mark his loaves.
    n.tell('The baker’s own mark is pricked into the top.')
  }
  if (form === 'coarse') {
    for (let i = 0; i < 46; i++) {
      const a = i * 2.4, d = 0.075 * sqrt(n.r()), x = sin(a) * d, z = cos(a) * d
      of(b, 'grain', () => b.ball(x, crustAt(x, z) + 0.0002, z, 0.006, 0.0016, 0.0032, n.pick([0xc89a5c, 0xa87a3e, 0xd8b478]), [n.between(-0.3, 0.3), a * 3, n.between(-0.3, 0.3)]))
    }
    n.tell('Flecks of bran stand out on the crust.')
  }
  if (form === 'torn') n.tell('One side is pale and rough where it was torn from its neighbour in the oven.')
  if (n.some(0.22)) {
    // A mouse has had the edge: pale scoops with the marks of two teeth.
    const a = n.between(-0.6, 0.6), rad = R * uneven(a, form.length) * 0.978
    const sx = long ? 1.65 : 1, sz = long ? 0.66 : 1
    for (const [da, y, s] of [[-0.12, 0.028, 0.02], [0.02, 0.036, 0.026], [0.14, 0.027, 0.018]]) {
      const t = a + da, x = sin(t) * rad * sx, z = cos(t) * rad * sz
      of(b, 'crust', () => b.ball(x, y, z, s, s * 0.85, 0.012, 0xe6c48a, [0, t, 0]))
      for (const k of [-1, 1]) b.rod([x + cos(t) * k * 0.0035 + sin(t) * 0.0062, y + s * 0.3, z - sin(t) * k * 0.0035 + cos(t) * 0.0062], [x + cos(t) * k * 0.003 + sin(t) * 0.0068, y - s * 0.22, z - sin(t) * k * 0.003 + cos(t) * 0.0068], 0.0008, 0x9a6a34, 4)
    }
    scatter(b, n.r, { x: sin(a) * 0.125 * sx, z: cos(a) * 0.125 * sz, wide: 0.022, n: 14, size: 0.0028, color: 0xe2bd80 })
    n.tell('A mouse has nibbled the lower crust.')
  } else if (n.some(0.5)) scatter(b, n.r, { x: n.between(-0.06, 0.06), z: long ? 0.085 : 0.12, wide: 0.035, n: 12, size: 0.002 })
  if (n.level === 1 && n.some(0.08)) on(b, [-0.025, crustAt(-0.025, -0.02, long) + 0.001, -0.02], [0, 1, 0], n.r() * 6, () => fly(b))
}
function loaf(b, form, x, y, z, turn, size, color = 0xffffff, k = 1) {
  if (!b.near) return stamp(b, loafShape(form, 0), x, y, z, { turn, size, color, k })
  // A loaf on a table goes by another name, and is crust all the same.
  // One of a heap in a basket is built with less.
  const heaped = b.near.level < 0.45
  of(b, 'crust', () => stamp(b, loafShape(form, heaped ? 2 : 1), x, y, z, { turn, size, color, k }))
  if (heaped) return
  b.local(x, y, z, turn, () => {
    const was = b.frame
    b.frame = was.clone().scale({ x: size, y: size, z: size })
    loafDetails(b, form, form === 'long')
    b.frame = was
  })
}
const pickForm = (h, list) => list[floor(h * list.length)]
// A market loaf: a round cob or a long one.
export function bread(b, x, y, z, turn, k, long) {
  const form = long ? 'long' : pickForm(spot(b, x, y, z), ['cross', 'diamond', 'pricks', 'torn', 'cross', 'coarse'])
  // Its mark and its cuts are kept to the side the buyer sees.
  loaf(b, form, x, y, z, form === 'torn' ? 0.2 * sin(turn) : turn, 1, 0xffffff, k)
}
// A penny loaf of wheat, `r` across the half.
export function splitLoaf(b, x, y, z, r) {
  const h = spot(b, x, y, z)
  const form = pickForm(h, ['cross', 'diamond', 'pricks', 'waist', 'cross', 'torn', 'waist'])
  loaf(b, form, x, y, z, 0.5 * sin(h * 40), r / R * 0.98, 0xffffff, 0.95 + 0.14 * spot(b, x, y, z, 1))
}
// A great brown household loaf. `color` is the baker's own tone.
export function brownLoaf(b, x, y, z, rad, color) {
  const h = spot(b, x, y, z, 2)
  const form = pickForm(h, ['coarse', 'coarse', 'cross', 'torn', 'diamond'])
  loaf(b, form, x, y, z, form === 'torn' ? 0.25 * sin(h * 30) : h * 9, rad / R, 0xffffff, ((color >> 16) & 255) / 188)
}
// The fine white manchet: docked and slashed round the waist, or with a
// nipped crown, or cut across the top.
export function manchetLoaf(b, x, y, z, s, color) {
  const h = spot(b, x, y, z, 3)
  const size = 0.56 * s
  const k = 1.05 + ((color >> 16) & 255) / 900
  if (h < 0.34) {
    stamp(b, nipped(b.near ? 1 : 0), x, y, z, { size: s, k })
    return
  }
  loaf(b, h < 0.72 ? 'waist' : 'cross', x, y, z, h * 11, size, 0xffffff, k + 0.12)
}
const nipped = forms((part, fine) => {
  const rows = [[0, 0], [0.002, 0.038], [0.01, 0.048], [0.022, 0.052], [0.034, 0.047], [0.043, 0.031], [0.046, 0.024], [0.052, 0.025], [0.062, 0.018], [0.067, 0]]
  part(fine ? 24 : 9, rows.length - 1, (u, v) => {
    const a = u * TAU, j = round(v * (rows.length - 1)), [y, r] = rows[j]
    const q = r * (1 + (j > 5 ? 0.09 : 0.03) * sin(a * (j > 5 ? 5 : 3)))
    const c = lin(j < 2 ? 0xd9b478 : j === 5 || j === 6 ? 0xe4c48c : j > 6 ? 0x9a6228 : 0xc98a45)
    return [q * sin(a), y, q * cos(a), dim(c, 1 + 0.15 * noise(q * sin(a) * 3, y * 3, q * cos(a) * 3))]
  })
})

// ---- pies
// A raised coffin: walls leaning out, a pinched rim, and a lid of one of
// four kinds, or no lid but a lattice over the filling.
const lidAt = (r) => 0.094 + 0.018 * (1 - (r / 0.131) ** 2)
const coffin = forms((part, form, fine) => {
  const pale = lin(0xbf8a48), gold = lin(0xc08236), brown = lin(0x7c4317), dark = lin(0x2a170a)
  const nip = form === 'leaves' || form === 'fish' ? 12 : form === 'lattice' ? 18 : 9
  const open = form === 'lattice'
  part(fine ? 72 : 24, fine ? 10 : 4, (u, v) => {
    const a = u * TAU, y = v * 0.092
    const r = 0.136 + 0.016 * v + 0.004 * sin(PI * v) + 0.0012 * sin(a * nip) * v
    let c = mix(pale, gold, v * 1.4)
    c = mix(c, brown, (v - 0.72) * 2 + 0.9 * max(0, noise(sin(a) * 0.05, y * 2, cos(a) * 0.05)))
    return [r * sin(a), y, r * cos(a), dim(c, (v ? 1 : 0.6) * (1 + 0.14 * noise(a * 0.11, y * 3, 0)))]
  })
  part(fine ? nip * 10 : nip * 4, fine ? 8 : 4, (u, v) => {
    const a = u * TAU, pinch = sin(a * nip), t = v * PI
    const r = 0.153 - 0.016 * (1 - cos(t)) / 2 * 1.5 + 0.004 * pinch * sin(t)
    const y = 0.09 + 0.019 * sin(t) * (1 + 0.22 * pinch)
    return [r * sin(a), y, r * cos(a), dim(mix(gold, brown, 0.35 + 0.65 * sin(t) * (0.55 + 0.5 * pinch)), 1 + 0.06 * pinch)]
  })
  part(fine ? 56 : 20, fine ? 10 : 4, (u, v) => {
    const a = u * TAU, r = 0.131 * (1 - v)
    const x = r * sin(a), z = r * cos(a)
    if (open) return [x, 0.084 + 0.003 * noise(x * 4, 0, z * 4), z, dim(lin(0x7a2a0c), 1 + 0.5 * noise(x * 9, 0, z * 9))]
    return [x, lidAt(r) + (fine ? 0.0012 * noise(x * 3, 1, z * 3) : 0), z, dim(mix(brown, gold, v * 2.2), 1.04 + 0.16 * noise(x, 0, z))]
  })
  // A leaf of paste, out from the middle.
  const leaf = (turn, from, to, wide) => part(fine ? 14 : 5, 4, (u, v) => {
    const w = v * 2 - 1, long = from + (to - from) * u, half = wide * sin(PI * u) ** 0.75 * w
    const x = long * sin(turn) + half * cos(turn), z = long * cos(turn) - half * sin(turn)
    const rib = w ? 0 : 1
    return [x, lidAt(hypot(x, z)) + 0.0015 + (1 - w * w) * 0.006 * sin(PI * u) - rib * 0.002, z, dim(gold, rib ? 0.75 : 1.26)]
  })
  const vent = (x, z) => part(12, 3, (u, v) => {
    const a = u * TAU, r = [0.022, 0.015, 0.0095, 0][round(v * 3)]
    const y = [0.111, 0.119, 0.114, 0.1135][round(v * 3)]
    return [x + r * sin(a), y, z + r * cos(a), v > 0.5 ? dark : mix(gold, brown, 0.3)]
  })
  if (form === 'leaves') {
    vent(0, 0)
    for (const turn of [0.5, 2.6, 4.7]) leaf(turn, 0.028, 0.092, 0.024)
  }
  if (form === 'rose') {
    // Two rows of petals round a boss.
    for (let i = 0; i < 5; i++) lump(part, [sin((i / 5) * TAU) * 0.03, 0.114, cos((i / 5) * TAU) * 0.03], [0.022, 0.008, 0.022], fine ? 14 : 6, fine ? 8 : 3, (x, y) => dim(gold, 1.05 + 40 * y))
    for (let i = 0; i < 5; i++) lump(part, [sin((i / 5 + 0.1) * TAU) * 0.013, 0.12, cos((i / 5 + 0.1) * TAU) * 0.013], [0.012, 0.007, 0.012], fine ? 10 : 5, 4, dim(gold, 1.2))
    lump(part, [0, 0.124, 0], [0.007, 0.006, 0.007], 8, 4, brown)
    for (const turn of [1.0, 3.1, 5.2]) leaf(turn, 0.05, 0.105, 0.018)
  }
  if (form === 'bird') {
    // The head and neck of what is inside, and its wings laid on the lid.
    limb(part, [[-0.012, 0.104, -0.014], [-0.012, 0.135, -0.004], [-0.004, 0.158, 0.006], [0.01, 0.162, 0.018]], [0.022, 0.012, 0.01, 0.013], fine ? 14 : 7, gold)
    lump(part, [0.014, 0.162, 0.024], [0.016, 0.015, 0.02], fine ? 16 : 7, fine ? 10 : 4, dim(gold, 1.1))
    limb(part, [[0.018, 0.162, 0.038], [0.022, 0.157, 0.052], [0.025, 0.152, 0.062]], [0.008, 0.004, 0.0005], 7, brown)
    lump(part, [0.027, 0.167, 0.032], [0.0025, 0.0025, 0.0025], 6, 4, dark)
    for (const d of [-1, 1]) for (const [t, to] of [[1.5, 0.098], [1.95, 0.108], [2.4, 0.1]]) leaf(d * t, 0.03, to, 0.014)
    vent(0, -0.07)
  }
  if (form === 'fish') {
    const y = (x, z) => lidAt(hypot(x, z)) + 0.001
    part(fine ? 30 : 10, fine ? 12 : 5, (u, v) => {
      const x = -0.07 + 0.145 * u, w = v * 2 - 1, half = 0.033 * sin(PI * clamp(u * 0.92 + 0.06)) ** 0.8
      return [x, y(x, w * half) + 0.014 * (1 - w * w) * sin(PI * u) ** 0.5, w * half, dim(gold, 1.22 - 0.25 * abs(w) + (fine ? 0.12 * sin(u * 60 + abs(w) * 9) : 0))]
    })
    part(2, 4, (u, v) => {
      const x = -0.062 - 0.036 * v, z = (u * 2 - 1) * (0.006 + 0.03 * v)
      return [x, y(x, z) + 0.004 - 0.002 * abs(u * 2 - 1), z, dim(gold, u === 0.5 ? 0.85 : 1.15)]
    })
    lump(part, [0.052, 0.126, 0.012], [0.004, 0.003, 0.004], 8, 4, dark)
    limb(part, [[0.038, y(0.038, -0.024) + 0.01, -0.02], [0.03, y(0.03, 0) + 0.0155, 0], [0.038, y(0.038, 0.024) + 0.01, 0.02]], [0.0012, 0.0016, 0.0012], 5, brown)
  }
  if (open) {
    for (let k = -3; k <= 3; k++) for (const [dx, dz, lift] of [[0.766, 0.643, 0], [-0.643, 0.766, 0.0035]]) {
      const off = k * 0.036, half = sqrt(max(0, 0.133 ** 2 - off * off))
      part(1 * (fine ? 12 : 3), 4, (u, v) => {
        const s = (u * 2 - 1) * half, w = (v * 2 - 1) * 0.0075
        const x = dx * s - dz * (off + w), z = dz * s + dx * (off + w)
        const arch = 1 - (2 * abs(v - 0.5)) ** 2
        return [x, 0.09 + 0.007 * (1 - (s / 0.133) ** 2) + lift * 0.6 + 0.004 * arch, z, dim(mix(brown, gold, 0.6 + 0.6 * arch), 1 + 0.1 * noise(x * 3, lift, z * 3))]
      })
    }
  }
})
const initials = [
  [[[-0.6, -0.5], [-0.6, 0.5]], [[0.1, -0.5], [0.1, 0.5]], [[0.55, -0.5], [0.1, 0], [0.55, 0.5]]],
  [[[-0.7, 0.5], [-0.7, -0.5], [-0.3, -0.5], [-0.3, 0], [-0.7, 0]], [[0.15, -0.5], [0.15, 0.5], [0.6, 0.5]]],
  [[[-0.6, -0.5], [-0.35, 0.5], [-0.1, -0.5]], [[0.2, -0.5], [0.7, -0.5]], [[0.45, -0.5], [0.45, 0.5]]],
]
function pieDetails(b, form) {
  const n = b.near
  const words = { leaves: 'Three leaves of paste lie round the steam hole.', rose: 'A rose of paste is set in the middle of the lid.', bird: 'A bird’s head of paste stands up from the lid to show what was baked.', fish: 'A fish of paste lies on the lid.', lattice: 'Strips of paste cross over the dark filling.' }
  n.tell(words[form])
  if (form !== 'lattice' && form !== 'fish' && n.some(0.45)) {
    const mark = n.pick(initials)
    on(b, [-0.04, lidAt(0.076) + 0.0012, 0.064], [0, 1, 0.3], n.between(-0.2, 0.2), () => strokes(b, mark, { size: 0.026, thick: 0.0024, high: 0.0012, color: 0x54290c, stuff: 'crust' }))
    n.tell('Letters are cut into the lid, so that a customer may know his own.')
  }
  if (n.some(0.45)) {
    // Gravy that boiled over the rim and set on the wall.
    const a = n.between(-0.8, 0.8)
    of(b, 'glaze', () => {
      for (const [da, long] of [[0, 0.046], [0.11, 0.026], [-0.09, 0.016]]) {
        const t = a + da, at = (y) => (0.1375 + (0.0165 * y) / 0.092 + 0.004 * sin((PI * y) / 0.092)) 
        tube(b, path(6, (q) => { const y = 0.098 - long * q, r = q ? at(y) : 0.149; return [sin(t) * r, y, cos(t) * r] }), (v) => 0.0026 * (1 - v * 0.6) + (v > 0.82 ? 0.0012 : 0), 0x5a2a0a, 'base', 7)
      }
      b.ball(sin(a) * 0.146, 0.106, cos(a) * 0.146, 0.03, 0.008, 0.016, 0x5a2a0a, [0, a, 0])
    })
    n.tell('Gravy has boiled over the rim and set on the side.')
  }
  if (n.some(0.35)) {
    // Where the cook's thumb went to raise the wall.
    for (let i = 0; i < 2; i++) {
      const a = -0.9 + i * 0.3 + n.between(-0.1, 0.1)
      of(b, 'crust', () => b.ball(sin(a) * 0.1445, 0.04 + i * 0.008, cos(a) * 0.1445, 0.018, 0.024, 0.004, 0x9a6a32, [0, a, 0]))
    }
  }
  if (n.level === 1 && n.some(form === 'lattice' ? 0.3 : 0.07)) {
    const sweet = form === 'lattice'
    on(b, [0.06, sweet ? 0.101 : lidAt(0.075), 0.045], [0, 1, 0], n.r() * 6, () => (sweet ? wasp(b) : fly(b)))
    n.tell(sweet ? 'A wasp is walking on the pastry.' : 'A fly has settled on the lid.')
  }
}
export function pie(b, x, y, z, turn, k = 1, size = 1) {
  const h = spot(b, x, y, z)
  const form = pickForm(h, ['leaves', 'rose', 'lattice', 'bird', 'leaves', 'fish', 'rose'])
  const face = form === 'fish' || form === 'bird' ? 0.45 * sin(turn) : turn
  stamp(b, coffin(form, b.near ? 1 : 0), x, y, z, { turn: face, k, size })
  if (!b.near) return
  b.local(x, y, z, form === 'lattice' ? turn : 0.3 * sin(turn * 3), () => {
    const was = b.frame
    b.frame = was.clone().scale({ x: size, y: size, z: size })
    pieDetails(b, form)
    b.frame = was
  })
}
