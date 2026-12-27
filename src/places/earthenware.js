// The potter's goods: jugs, bottles, chafing dishes, pipkins, dishes and
// porringers. The outline and colour come from the shop's own numbers. The
// marks of making and use are drawn only for a close look. Metres.
//
// The wares are the common London ones: white-bodied green ware from the
// Surrey and Hampshire border, red earthenware, and Rhenish stoneware. Slip
// is kept to plain trailed lines.
import { turned } from './turnery.js'
import { wheel } from '../things/fine/draw.js'
import { grid, tube, path, tone, ring, TAU } from './shapes.js'
import { wall, at, coat, line, strap, curve } from './wheelwork.js'
import { of, scatter, strokes, tally, on } from '../things/fine/details.js'

const { sin, cos, abs, max, min, floor, round, PI } = Math
const pick = (r, a) => a[floor(r() * a.length)]

export const greens = [0x4f6b32, 0x64793a, 0x3f5c38, 0x6d7030], browns = [0x6e4226, 0x8a5830, 0x5c3a28], reds = [0x9c5535, 0xab6a40, 0x8d4a32]
const buff = 0xcdb48c, redclay = 0xc08d68
const clayOf = (color) => (greens.includes(color) ? buff : redclay)

// The body of a pot with the glaze stopping short of the foot.
function body(b, x, y, z, shape, color, s, bare, n = 12) {
  const clay = clayOf(color)
  if (!b.near) {
    let k = 1
    while (k < shape.length - 1 && shape[k][0] < bare) k++
    of(b, 'clay', () => turned(b, x, y, z, shape.slice(0, k + 1), clay, 'glaze', n, s))
    turned(b, x, y, z, shape.slice(k), color, 'glaze', n, s)
    return
  }
  // Sides are named, to keep a whole pot light.
  wheel(b, x, y, z, shape, color, 'glaze', s, s, s, null, 52)
  const R = wall(shape), Rs = (h) => R(h / s) * s
  // The bare foot, its upper edge uneven where the dipping stopped, with a
  // run or two of glaze down it.
  const phase = b.near.r() * 6, runs = Array.from({ length: 2 + floor(b.near.r() * 3) }, () => [b.near.between(-1.7, 1.7), b.near.between(0.5, 0.95)])
  const edge = (a) => {
    let h = bare * (1 + 0.22 * sin(a * 3 + phase) + 0.12 * sin(a * 7 + phase * 2))
    for (const [w, deep] of runs) h *= 1 - deep * Math.exp(-(((a - w) / 0.09) ** 2))
    return max(0.0015, h) * s
  }
  // Stood well off the glaze beneath, or that shows through in islands.
  of(b, 'clay', () => coat(b, x, y, z, Rs, 0.0006, edge, clay, { nu: 48, nv: 10, off: 0.0028, from: -PI, to: PI }))
  for (const [w, deep] of runs) if (deep > 0.72) of(b, 'glaze', () => b.ball(...at(x, y, z, Rs, w, edge(w), 0.0022), 0.006 * s, 0.009 * s, 0.004 * s, tone(color, 0.8), [0, w, 0]))
  b.near.tell('The glaze stops short of the foot and has run down in drips.')
  // Fingers that held it by the foot to dip it.
  if (b.near.some(0.4)) {
    const a = b.near.between(-0.8, 0.8)
    of(b, 'clay', () => { for (let i = 0; i < 3; i++) b.ball(...at(x, y, z, Rs, a + i * 0.19, bare * s * (0.42 + 0.06 * i), 0.0027), 0.009 * s, 0.013 * s, 0.001, tone(clay, 0.82), [0, a + i * 0.19, 0.25]) })
    b.near.tell('The potter’s fingers are printed in the bare clay by the foot.')
  }
}
// Where another pot leaned on it in the kiln: a pale patch of no shape, with
// a thin dark edge where the glaze broke.
function scar(b, x, y, z, R, h, a, s, color) {
  const phase = b.near.r() * 6
  const rim = (t) => 1 + 0.28 * sin(t * 3 + phase) + 0.17 * sin(t * 5 + phase * 2) + 0.1 * sin(t * 9)
  const spot = (t, q, off) => at(x, y, z, R, a + (cos(t) * 0.009 * s * q * rim(t)) / R(h), h + sin(t) * 0.0065 * s * q * rim(t), off)
  of(b, 'clay', () => grid(b, 20, 3, (u, v) => spot(u * TAU, 1 - v, 0.0011), tone(clayOf(color), 0.92), 'glaze', { round: true }))
  of(b, 'glaze', () => tube(b, path(20, (t) => spot(t * TAU, 1.04, 0.0009)), 0.0006, tone(color, 0.45), 'base', 3))
  b.near.tell('A rough scar shows where another pot touched it in the kiln.')
}
// A chip out of the lip, showing the clay.
function chip(b, x, y, z, rim, h, a, color) {
  const phase = b.near.r() * 6, R = () => rim
  of(b, 'clay', () => coat(b, x, y, z, R, (w) => h - 0.0085 * max(0, 1 - ((w - a) / 0.15) ** 2) * (1 + 0.25 * sin(w * 60 + phase)), h + 0.0006, tone(clayOf(color), 1.08), { nu: 16, nv: 2, off: 0.0009, from: a - 0.15, to: a + 0.15 }))
  b.near.tell('A chip in the lip shows the clay under the glaze.')
}
function slip(b, x, y, z, R, h, amp, waves) {
  const phase = b.near.r() * 6
  of(b, 'glaze', () => line(b, x, y, z, R, (t) => [t * TAU, h + amp * sin(t * TAU * waves + phase)], 0.0019, 0xd7b468, 56, 'base', 0.0002))
  b.near.tell('A line of pale slip is trailed round the shoulder.')
}

// ---- jugs and bottles

// Heights and radii for a full-sized pot; where the handle leaves the neck
// and meets the belly; and the height of the bare foot.
const jugs = {
  baluster: { shape: [[0, 0.01, 0.5], [0, 0.05, 0.45], [0.012, 0.052, 0.7], [0.03, 0.051], [0.072, 0.077], [0.12, 0.088], [0.163, 0.07], [0.2, 0.045, 0.85], [0.224, 0.043], [0.253, 0.053, 1.25], [0.254, 0.045], [0.23, 0.037, 0.3], [0.19, 0, 0.1]], neck: 0.228, belly: 0.116, bare: 0.052, lip: 0.052 },
  squat: { shape: [[0, 0.01, 0.5], [0, 0.058, 0.45], [0.012, 0.066, 0.7], [0.052, 0.092], [0.088, 0.093], [0.132, 0.062, 0.85], [0.152, 0.055], [0.184, 0.062, 1.25], [0.185, 0.054], [0.165, 0.048, 0.3], [0.11, 0, 0.1]], neck: 0.168, belly: 0.078, bare: 0.036, lip: 0.061 },
  tall: { shape: [[0, 0.01, 0.5], [0, 0.06, 0.45], [0.01, 0.063, 0.7], [0.03, 0.051, 0.8], [0.09, 0.049], [0.16, 0.05], [0.206, 0.053], [0.226, 0.059, 1.25], [0.227, 0.051], [0.2, 0.046, 0.3], [0.1, 0, 0.1]], neck: 0.19, belly: 0.07, bare: 0.028, lip: 0.058 },
}
const handled = (j, neck, belly, reach = 0.05) => {
  const R = wall(j), a = R(neck), c = R(belly), far = max(a, c) + reach
  return [[a - 0.004, neck], [far + 0.014, neck + 0.028], [far, belly + (neck - belly) * 0.3], [c - 0.004, belly]]
}
for (const k in jugs) { const j = jugs[k]; j.pts = handled(j.shape, j.neck, j.belly, k === 'tall' ? 0.036 : 0.03) }

export function jug(c, x, y, z, s, side) {
  const { b, r } = c
  const color = pick(r, r() < 0.62 ? greens : reds)
  const form = pick(r, ['baluster', 'baluster', 'squat', 'tall']), j = jugs[form]
  body(b, x, y, z, j.shape, color, s, j.bare)
  const pts = j.pts.map(([u, v]) => [u * s, v * s])
  strap(b, x, y, z, side, pts, 0.0125 * s, 0.0065 * s, color, 'glaze', { n: b.near ? 9 : 7, m: b.near ? 8 : 6 })
  // The lip pinched out into a spout, away from the handle.
  const top = j.shape.reduce((m, p) => max(m, p[0]), 0)
  grid(b, 4, 2, (u, v) => {
    const a = (u - 0.5) * 0.9, q = v, out = j.lip * s + 0.009 * s * sin(PI * u) * q
    const w = -side * PI / 2 + a
    return [x + sin(w) * (j.lip * s * 0.86 + (out - j.lip * s * 0.86) * q), y + top * s - (1 - q) * 0.004 * s + 0.002 * s * q * sin(PI * u), z + cos(w) * (j.lip * s * 0.86 + (out - j.lip * s * 0.86) * q)]
  }, color, 'glaze')
  if (!b.near) return
  const R = wall(j.shape), Rs = (h) => R(h / s) * s
  // Pressed on with the thumb at the foot of the handle.
  const end = pts[3]
  of(b, 'glaze', () => {
    b.ball(x + side * (end[0] + 0.007 * s), y + end[1], z, 0.01 * s, 0.022 * s, 0.026 * s, tone(color, 0.62))
    for (const k of [-1, 1]) b.ball(x + side * (end[0] + 0.005 * s), y + end[1] + k * 0.012 * s, z, 0.01 * s, 0.008 * s, 0.03 * s, color)
  })
  if (b.near.some(0.3)) slip(b, x, y, z, Rs, (j.belly + 0.028) * s, 0.006 * s, form === 'tall' ? 5 : 9)
  if (b.near.some(0.3)) scar(b, x, y, z, Rs, j.belly * s * b.near.between(0.95, 1.25), b.near.between(-0.6, 0.6), s, color)
  if (b.near.some(0.28)) chip(b, x, y, z, (j.lip - 0.002) * s, top * s, b.near.between(-0.7, 0.7), color)
}

const flasks = {
  bartmann: { shape: [[0, 0.01, 0.5], [0, 0.046, 0.5], [0.018, 0.058, 0.8], [0.07, 0.083], [0.12, 0.078], [0.165, 0.048], [0.19, 0.027, 0.8], [0.228, 0.023], [0.236, 0.031, 1.3], [0.25, 0.022], [0.244, 0, 0.3]], neck: 0.226, belly: 0.148, bare: 0.014 },
  plain: { shape: [[0, 0.01, 0.5], [0, 0.048, 0.5], [0.02, 0.06, 0.8], [0.09, 0.071], [0.155, 0.064], [0.195, 0.028, 0.8], [0.238, 0.019], [0.244, 0.028, 1.3], [0.257, 0.019], [0.252, 0, 0.3]], neck: 0.23, belly: 0.16, bare: 0.018 },
}
const stones = [0x8d6b47, 0x7a5a3c, 0x9b8260, 0x8a7c66]
// The bearded mask on the neck of a Rhenish bottle, and a medallion below.
// The face is pressed from one mould: a single low relief that dies away into
// the wall at its edges.
export function bearded(b, x, y, z, R, s, color) {
  const clay = tone(color, 1.1)
  const bump = (d, w) => Math.exp(-((d / w) ** 2))
  const clamp = (q) => max(0, min(1, q))
  // How far the face stands out at angle a and height h (of a whole pot), and
  // how dark it is there.
  const face = (a, h) => {
    const A = abs(a)
    let up = 0, dark = 0
    // Brows, eyes and nose.
    up += 0.0026 * bump(h - (0.1985 - 0.022 * (A - 0.3) ** 2), 0.0032) * clamp((0.66 - A) / 0.2) * clamp((A - 0.04) / 0.1)
    const eye = bump(A - 0.3, 0.1) * bump(h - 0.1905, 0.0028)
    up += 0.0014 * eye
    dark += 0.75 * bump(A - 0.3, 0.055) * bump(h - 0.1905, 0.0019) + 0.42 * bump(A - 0.3, 0.17) * bump(h - 0.1945, 0.0019)
    up += 0.0022 * bump(a, 0.07) * clamp((h - 0.179) / 0.003) * clamp((0.2 - h) / 0.004) + 0.0028 * bump(a, 0.13) * bump(h - 0.182, 0.0033)
    // Moustache and mouth.
    const lip = 0.1755 - 0.022 * a * a
    up += (0.0036 + 0.0005 * sin(a * 40)) * bump(h - lip, 0.0034) * clamp((0.66 - A) / 0.2)
    // Shadow under the nose and the moustache.
    dark += 0.35 * bump(A, 0.2) * bump(h - 0.1785, 0.0016) + 0.3 * bump(h - lip + 0.0048, 0.0018) * clamp((0.6 - A) / 0.2)
    dark += 0.75 * bump(a, 0.14) * bump(h - 0.1692, 0.0017)
    // The beard, combed in fine locks and coming to a blunt point.
    const down = clamp((0.168 - h) / 0.05), wide = 0.7 * (1 - down ** 1.7) + 0.08
    const in_ = clamp((wide - A) / 0.14) * clamp((0.168 - h) / 0.004) * clamp((h - 0.118) / 0.006)
    const lock = sin(a * 34 + 2.4 * sin(h * 260) + h * 90)
    up += in_ * (0.0021 + 0.0007 * lock)
    dark += in_ * 0.28 * max(0, -lock)
    return [up, dark]
  }
  of(b, 'glaze', () => {
    grid(b, 46, 58, (u, v) => {
      const a = (u - 0.5) * 1.6, h = 0.114 + 0.094 * v, [up] = face(a, h)
      return at(x, y, z, R, a, h * s, up * min(1.25, s) - 0.0007)
    }, clay, 'glaze', { shade: (u, v) => 1 - face((u - 0.5) * 1.6, 0.114 + 0.094 * v)[1] })
    // A round badge with a rose.
    for (const [rad, thick] of [[0.022, 0.0019], [0.016, 0.0011]]) line(b, x, y, z, R, (t) => [(rad * s * sin(t * TAU)) / R(0.085 * s), (0.085 + rad * cos(t * TAU)) * s], thick * s, clay, 22, 'base', 0.0006)
    const dab = (a, h, w, t, d, col) => b.ball(...at(x, y, z, R, a, h * s, 0.0004), w * s, t * s, d * s, col, [0, a, 0])
    for (let i = 0; i < 5; i++) dab((sin(i * TAU / 5) * 0.0075 * s) / R(0.085 * s), 0.085 + cos(i * TAU / 5) * 0.0075, 0.0085, 0.0085, 0.004, clay)
    dab(0, 0.085, 0.005, 0.005, 0.0065, tone(clay, 1.1))
  })
}
export function bottle(c, x, y, z, s, side) {
  const { b, r } = c
  const color = pick(r, stones)
  const form = pick(r, ['bartmann', 'bartmann', 'plain', 'costrel']), j = flasks[form === 'costrel' ? 'plain' : form]
  body(b, x, y, z, j.shape, color, s, j.bare)
  const R = wall(j.shape), Rs = (h) => R(h / s) * s
  if (form === 'costrel') {
    // Two ears to take a cord, for carrying.
    for (const k of [-1, 1]) strap(b, x, y, z, k, [[R(0.182) * s - 0.003, 0.182 * s], [0.07 * s, 0.184 * s], [0.076 * s, 0.14 * s], [R(0.138) * s - 0.003, 0.138 * s]], 0.01 * s, 0.0055 * s, color, 'glaze', { n: b.near ? 10 : 5, m: b.near ? 8 : 5 })
  } else {
    const pts = handled(j.shape, j.neck, j.belly, 0.018).map(([u, v]) => [u * s, v * s])
    // Set behind and to one side, clear of the face.
    b.local(x, y, z, side * 0.55, () => strap(b, 0, 0, 0, side, pts, 0.0085 * s, 0.0055 * s, color, 'glaze', { n: b.near ? 12 : 6, m: b.near ? 8 : 5 }))
  }
  if (form === 'bartmann') {
    if (b.near) {
      bearded(b, x, y, z, Rs, s, color)
      b.near.tell('A bearded face is moulded on the neck, and a rose badge on the belly.')
    } else for (const [h, w, t] of [[0.168, 0.026, 0.038], [0.085, 0.034, 0.034]]) b.oval(x, y + h * s, z + R(h) * s, w * s, t * s, 0.008 * s, tone(color, 1.2))
  }
  if (!b.near) return
  if (form === 'costrel') {
    of(b, 'cord', () => tube(b, path(20, (t) => {
      const q = t * 2 - 1
      return [x + q * 0.072 * s, y + (0.162 - 0.11 * (1 - q * q)) * s, z + (0.012 + 0.07 * (1 - q * q)) * s]
    }), 0.0026, 0x9a7a4c, 'base', 5, (a, v) => 0.85 + 0.3 * abs(sin(v * 60 + a * TAU))))
    b.near.tell('A hempen cord runs through its two ears, to carry it by.')
  }
  if (b.near.some(0.4)) {
    of(b, 'wood', () => b.cyl(x, y + 0.258 * s, z, 0.0125 * s, 0.0105 * s, 0.018 * s, 0x8a6238, 12))
    if (b.near.some(0.5)) {
      of(b, 'linen', () => coat(b, x, y + 0.262 * s, z, () => 0.0135 * s, -0.012 * s, 0.006 * s, 0xcdbf9e, { nu: 20, nv: 3, shade: (u) => 0.85 + 0.25 * sin(u * 50) }))
      of(b, 'cord', () => ring(b, x, y + 0.254 * s, z, 0.0145 * s, 0.0013, 0x8a6a42, 'base', 16, true))
      b.near.tell('The cork is tied over with a rag.')
    }
  }
  if (b.near.some(0.25) && form !== 'bartmann') scar(b, x, y, z, Rs, 0.09 * s, b.near.between(-0.6, 0.6), s, 0x6e4226)
}

// ---- chafing dish

const chaferShape = [[0, 0.01], [0, 0.074, 0.55], [0.012, 0.076], [0.03, 0.04, 0.85], [0.062, 0.034], [0.085, 0.07, 0.8], [0.112, 0.112], [0.132, 0.114, 1.35], [0.126, 0.096, 0.6], [0.098, 0.05, 0.4], [0.094, 0, 0.5]]
export function chafing(c, x, y, z, s) {
  const { b, r } = c
  const color = pick(r, [...greens, ...browns])
  const knobs = r() < 0.6 ? 3 : 4, form = floor(r() * 3), holes = floor(r() * 3)
  body(b, x, y, z, chaferShape, color, s, 0.01)
  const broken = b.near && b.near.some(0.2) ? floor(b.near.r() * knobs) : -1
  for (let i = 0; i < knobs; i++) {
    const a = i * TAU / knobs + 0.3, X = x + 0.106 * s * sin(a), Z = z + 0.106 * s * cos(a)
    if (i === broken) {
      of(b, 'clay', () => b.cyl(X, y + 0.133 * s, Z, 0.01 * s, 0.013 * s, 0.006 * s, clayOf(color), 9, [0.15, 0, 0.1]))
      b.near.tell('One knob has broken off and left a stump of bare clay.')
    } else if (form === 1) {
      b.cyl(X, y + 0.146 * s, Z, 0.009 * s, 0.018 * s, 0.03 * s, color, 4, [0, a + PI / 4, 0], 'glaze')
    } else if (form === 2) {
      b.ball(X, y + 0.14 * s, Z, 0.028 * s, 0.024 * s, 0.028 * s, color, null, 6)
      b.ball(X, y + 0.156 * s, Z, 0.016 * s, 0.018 * s, 0.016 * s, color, null, 5)
    } else b.ball(X, y + 0.142 * s, Z, 0.03 * s, 0.032 * s, 0.03 * s, color, null, 6)
  }
  for (const k of [-1, 1]) strap(b, x, y, z, k, [[0.104 * s, 0.122 * s], [0.152 * s, 0.132 * s], [0.152 * s, 0.092 * s], [0.098 * s, 0.098 * s]], 0.012 * s, 0.006 * s, color, 'glaze', { n: b.near ? 10 : 5, m: b.near ? 8 : 5 })
  // Holes in the stem to let the coals breathe.
  for (let i = -1; i <= 1; i++) {
    const a = i * 0.72, X = x + sin(a) * 0.036 * s, Z = z + cos(a) * 0.036 * s
    if (holes === 2) b.local(X, y + 0.047 * s, Z, a, () => b.cyl(0, 0, 0, 0.011 * s, 0.011 * s, 0.004, 0x1e130c, 3, [PI / 2, 0, 0]))
    else b.local(X, y + 0.047 * s, Z, a, () => b.oval(0, 0, 0, (holes ? 0.008 : 0.016) * s, (holes ? 0.028 : 0.022) * s, 0.006, 0x1e130c))
  }
  if (!b.near) return
  of(b, 'clay', () => {
    for (let i = 0; i < 3; i++) line(b, x, y, z, wall(chaferShape.map(([h, q]) => [h, q])), (t) => [t * TAU, (0.106 + i * 0.006) * s], 0.0006, tone(color, 0.62), 60, 'base', 0)
  })
  if (b.near.some(0.4)) {
    // Ash left from trying it.
    of(b, 'grain', () => scatter(b, b.near.r, { x, y: y + 0.096 * s, z, wide: 0.046 * s, n: 34, size: 0.006, color: 0x8b857c, stuff: 'grain' }))
    of(b, 'wood', () => { for (let i = 0; i < 5; i++) b.ball(x + b.near.between(-0.03, 0.03) * s, y + 0.101 * s, z + b.near.between(-0.03, 0.03) * s, 0.018 * s, 0.012 * s, 0.013 * s, 0x231d19, [b.near.r(), b.near.r() * 6, 0]) })
    b.near.tell('A little ash and charcoal lie in the bowl.')
  }
  if (b.near.some(0.3)) scar(b, x, y, z, (h) => wall(chaferShape)(h / s) * s, 0.112 * s, b.near.between(-0.5, 0.5), s, color)
}

// ---- pipkin

const pip = [[0, 0.01, 0.5], [0, 0.045, 0.5], [0.012, 0.059, 0.8], [0.045, 0.071], [0.074, 0.064], [0.092, 0.049, 0.75], [0.099, 0.047], [0.112, 0.057, 1.25], [0.113, 0.049], [0.101, 0.042, 0.45], [0.072, 0.056, 0.32], [0.035, 0.05, 0.22], [0.022, 0, 0.18]]
const lid = [[0, 0.052, 0.7], [0.006, 0.058, 1.2], [0.016, 0.042], [0.025, 0.014, 0.75], [0.033, 0.011], [0.04, 0.017, 1.25], [0.046, 0.011], [0.048, 0]]
export function pipkin(c, x, y, z, s, side) {
  const { b, r } = c
  const color = pick(r, r() < 0.7 ? reds : greens)
  const tall = r() < 0.35, lidded = r() < 0.33
  const w = s * (tall ? 0.9 : 1), h = s * (tall ? 1.3 : 1), base = y + 0.028 * s
  const shape = pip.map(([u, q, k]) => [u * h / w, q, k])
  body(b, x, base, z, shape, color, w, 0.012)
  for (let i = 0; i < 3; i++) b.rod([x + 0.034 * w * sin(i * 2.1), base + 0.012 * s, z + 0.034 * w * cos(i * 2.1)], [x + 0.05 * w * sin(i * 2.1), y, z + 0.05 * w * cos(i * 2.1)], 0.012 * s, color, 6, 0.007 * s, 'glaze')
  // The handle is hollow, and open at the end.
  const from = [side * 0.05 * w, 0.076 * h], way = [side * 0.082 * s, 0.038 * s], L = Math.hypot(...way), n = [-way[1] / L, way[0] / L]
  const rows = [[0, 0.013], [0.5, 0.0145], [1, 0.018], [1.07, 0.0195], [1.06, 0.0135], [0.7, 0.0105], [0.45, 0]]
  grid(b, 9, rows.length - 1, (u, v) => {
    const [t, rad] = rows[round(v * (rows.length - 1))], a = u * TAU, out = cos(a) * rad * s
    return [x + from[0] + way[0] * t + n[0] * out, base + from[1] + way[1] * t + n[1] * out, z + 0.012 * s * t + sin(a) * rad * s]
  }, color, 'glaze', { round: true, shade: (u, v) => (v > 0.7 ? 0.3 : v > 0.55 ? 1.2 : 1) })
  if (lidded) turned(b, x + 0.002, base + 0.11 * h, z, lid, tone(color, 0.9), 'glaze', 12, w)
  if (!b.near) return
  const R = wall(shape), Rs = (v) => R(v / w) * w
  if (b.near.some(0.3)) {
    // An old one, black from the embers, more on one side.
    const phase = b.near.r() * 6
    of(b, 'plain', () => {
      coat(b, x, base, z, Rs, 0.0004, (a) => h * (0.03 + 0.022 * max(0, cos(a - 0.6)) + 0.007 * sin(a * 5 + phase) + 0.004 * sin(a * 13)), 0x231c18, { nu: 60, nv: 5, off: 0.0012 })
      for (let i = 0; i < 26; i++) {
        const a = b.near.between(-1.4, 1.4), v = h * b.near.between(0.035, 0.066)
        b.ball(...at(x, base, z, Rs, a, v, 0.0002), 0.007 * s, 0.009 * s, 0.002, 0x3a2c22, [0, a, 0])
      }
      for (let i = 0; i < 3; i++) b.ball(x + 0.048 * w * sin(i * 2.1), y + 0.006 * s, z + 0.048 * w * cos(i * 2.1), 0.017 * s, 0.014 * s, 0.017 * s, 0x2a211c)
    })
    b.near.tell('The base and feet are black with soot.')
  } else if (b.near.some(0.3)) slip(b, x, base, z, Rs, 0.066 * h, 0.004 * s, 8)
  if (lidded) {
    of(b, 'glaze', () => ring(b, x + 0.002, base + 0.11 * h + 0.0145 * w, z, 0.036 * w, 0.001, tone(color, 0.6), 'base', 36, true))
    b.near.tell('Its lid has a turned knob.')
  } else if (b.near.some(0.25)) chip(b, x, base, z, 0.055 * w, 0.112 * h, b.near.between(-0.8, 0.8), color)
  if (b.near.some(0.25)) scar(b, x, base, z, Rs, 0.052 * h, b.near.between(-0.5, 0.5), s * 0.8, color)
}

// ---- dishes and porringers

// Each has a foot, a wall sloping up, a broad thin rim and a sunk floor.
const flat = [[0, 0.01, 0.5], [0, 0.064, 0.5], [0.005, 0.072, 0.8], [0.03, 0.106], [0.036, 0.131, 1.3], [0.039, 0.131, 1.2], [0.038, 0.104], [0.035, 0.097, 1.25], [0.013, 0.076, 0.6], [0.011, 0.07, 0.85], [0.011, 0, 0.95]]
const dishes = [
  { shape: flat, rise: 0.019, top: 0.039, inner: [[0.07, 0.011], [0.076, 0.013], [0.097, 0.035], [0.104, 0.038], [0.131, 0.039]] },
  // Deeper.
  { shape: [[0, 0.01, 0.5], [0, 0.056, 0.5], [0.007, 0.065, 0.8], [0.045, 0.1], [0.053, 0.123, 1.3], [0.056, 0.122, 1.2], [0.054, 0.101], [0.05, 0.093, 1.25], [0.016, 0.068, 0.6], [0.013, 0.06, 0.85], [0.013, 0, 0.95]], rise: 0.025, top: 0.056, inner: [[0.06, 0.013], [0.068, 0.016], [0.093, 0.05], [0.101, 0.054], [0.122, 0.056]] },
  // Broad in the rim.
  { shape: [[0, 0.01, 0.5], [0, 0.058, 0.5], [0.005, 0.065, 0.8], [0.024, 0.086], [0.029, 0.134, 1.3], [0.032, 0.133, 1.2], [0.031, 0.089], [0.028, 0.082, 1.25], [0.011, 0.064, 0.6], [0.01, 0.058, 0.85], [0.01, 0, 0.95]], rise: 0.017, top: 0.032, inner: [[0.058, 0.01], [0.064, 0.011], [0.082, 0.028], [0.089, 0.031], [0.134, 0.032]] },
]
const bowls = [
  { shape: [[0, 0.01, 0.5], [0, 0.038, 0.5], [0.012, 0.055], [0.05, 0.078], [0.062, 0.078, 1.35], [0.056, 0.068, 0.8], [0.022, 0.048, 0.5], [0.018, 0, 0.6]], rise: 0.04, rim: 0.078, top: 0.056 },
  { shape: [[0, 0.01, 0.5], [0, 0.043, 0.5], [0.01, 0.063], [0.035, 0.074], [0.048, 0.067, 0.85], [0.063, 0.074, 1.35], [0.056, 0.064, 0.8], [0.022, 0.05, 0.5], [0.018, 0, 0.6]], rise: 0.042, rim: 0.072, top: 0.056 },
]
// What is under the top of a stack is seen only at its rim, and is cut less
// finely.
function under(b, x, y, z, shape, color, s, top) {
  // Their insides are hidden, so a few rings will do.
  // Bowls nest closely, so both are cut alike or their walls show through.
  const bowl = shape.length < 11
  if (b.near && !top && !bowl) wheel(b, x, y, z, [0, 2, 3, 4, 5, 6, 7].map((i) => shape[i]), color, 'glaze', s, s, s, null, 28)
  else if (b.near) wheel(b, x, y, z, shape, color, 'glaze', s, s, s, null, bowl ? 44 : 56)
  else turned(b, x, y, z, shape, color, 'glaze', 12, s)
}
// One dish of a stack, or one leaning on the shelf.
export function dish(b, x, y, z, s, color, form = 0, top = true) {
  const d = dishes[form % dishes.length]
  under(b, x, y, z, d.shape, color, s, top)
  if (!b.near || !top) return
  const R = wall(d.shape), height = (rad) => {
    const p = d.inner
    for (let i = 1; i < p.length; i++) if (rad <= p[i][0]) return p[i - 1][1] + ((p[i][1] - p[i - 1][1]) * max(0, rad - p[i - 1][0])) / (p[i][0] - p[i - 1][0])
    return p.at(-1)[1]
  }
  const round_ = (rad, wave, thick, col, waves = 0, n = 100) => tube(b, path(n, (t) => {
    const a = t * TAU, q = rad + wave * sin(a * waves)
    return [x + sin(a) * q * s, y + (height(q) + thick * 0.45) * s, z + cos(a) * q * s]
  }), thick * s, col, 'base', 4)
  of(b, 'glaze', () => {
    if (b.near.some(0.4)) {
      round_(0.045, 0.007, 0.0016, 0xd7b468, 11)
      if (b.near.some(0.6)) round_(0.116, 0, 0.0014, 0xd7b468)
      b.near.tell('A wavy line of pale slip is trailed round the inside.')
    } else {
      for (const rad of [0.04, 0.046]) round_(rad, 0, 0.0008, tone(color, 0.7), 0, 60)
    }
    // Three points of the little stand that held the next one in the kiln.
    if (b.near.some(0.45)) {
      const a0 = b.near.r() * 6
      for (let i = 0; i < 3; i++) of(b, 'clay', () => b.ball(x + sin(a0 + i * TAU / 3) * 0.034 * s, y + d.inner[0][1] * s + 0.0008, z + cos(a0 + i * TAU / 3) * 0.034 * s, 0.009 * s, 0.002, 0.006 * s, buff, [0, a0 + i, 0]))
      b.near.tell('Three small scars mark the middle, where it was stacked in the kiln.')
    }
  })
  if (b.near.some(0.3)) chip(b, x, y, z, d.shape[4][1] * s, d.top * s, b.near.between(-0.6, 0.6), color)
}
function porringer(b, x, y, z, s, color, form, turn, top) {
  const d = bowls[form]
  under(b, x, y, z, d.shape, color, s, top)
  // A handle at the rim, a loop or a flat ear.
  b.local(x, y, z, turn, () => strap(b, 0, 0, 0, 1, [[(d.rim - 0.004) * s, (d.top + 0.004) * s], [(d.rim + 0.036) * s, (d.top + 0.012) * s], [(d.rim + 0.034) * s, (d.top - 0.028) * s], [(d.rim - 0.012) * s, (d.top - 0.026) * s]], (form ? 0.012 : 0.008) * s, 0.0048 * s, color, 'glaze', { n: b.near ? 12 : 5, m: b.near ? 8 : 4 }))
}
// Straw laid between, and a price chalked on the foot of the lowest.
function packing(b, x, y, z, s, n, rise, rad, lip, R) {
  if (n > 1 && b.near.some(0.3)) {
    of(b, 'straw', () => {
      // In tufts at the sides, where one rim sits in the next.
      for (let i = 0; i < 5; i++) {
        const side = (i % 2 ? 1 : -1) * b.near.between(0.7, 1.7), h = y + (rise * floor(b.near.r() * (n - 1)) + lip) * s
        for (let k = 0; k < 6; k++) {
          const a = side + b.near.between(-0.2, 0.2), in_ = rad * s * 0.82, out = rad * s * b.near.between(1.04, 1.3), turn = b.near.between(-0.3, 0.3)
          b.rod([x + sin(a) * in_, h + 0.001, z + cos(a) * in_], [x + sin(a + turn) * out, h - b.near.between(0, 0.014), z + cos(a + turn) * out], 0.0006, tone(0xb99a5c, b.near.between(0.8, 1.15)), 4)
        }
      }
    })
    b.near.tell('Straw is laid between them.')
  }
  if (R && b.near.some(0.35)) {
    const many = 2 + floor(b.near.r() * 6), a0 = b.near.between(-0.5, 0.2)
    of(b, 'plain', () => {
      for (const stroke of tally(many)) line(b, x, y, z, R, (t) => [a0 + ((stroke[0][0] + (stroke[1][0] - stroke[0][0]) * t) * 0.02) / rad, (0.02 - (stroke[0][1] + (stroke[1][1] - stroke[0][1]) * t) * 0.016) * s], 0.0009, 0xd8d0bc, 3, 'base', 0.0004)
    })
    b.near.tell('A price is scored in chalk on the lowest.')
  }
}
export function pile(c, x, y, z, n, s, kind) {
  const { b, r } = c
  const color = pick(r, r() < 0.5 ? browns : reds), green = pick(r, greens), small = kind === 'porringers', form = floor(r() * (small ? 2 : 3))
  let top = y, X = x, Z = z
  for (let i = 0; i < n; i++) {
    // Bowls sit inside one another, with little room to stray.
    X = x + (r() - 0.5) * (small ? 0.002 : 0.012)
    Z = z + (r() - 0.5) * (small ? 0.002 : 0.012)
    const own = i % 4 === 1 ? green : tone(color, 0.92 + 0.16 * r())
    const turn = (r() < 0.5 ? 0 : PI) + (r() - 0.5) * 1.4
    top = y + i * (small ? bowls[form].rise : dishes[form].rise) * s
    if (small) porringer(b, X, top, Z, s, own, form, turn, i === n - 1)
    else dish(b, X, top, Z, s, own, form, i === n - 1)
  }
  if (!b.near) return
  const d = small ? bowls[form] : dishes[form]
  if (small) {
    if (b.near.some(0.35)) chip(b, X, top, Z, (d.rim - 0.001) * s, 0.062 * s, b.near.between(-0.7, 0.7), color)
    else if (b.near.some(0.5)) {
      const R = wall(d.shape)
      slip(b, X, top, Z, (h) => R(h / s) * s, 0.042 * s, 0.004 * s, 10)
    }
  }
  const R = wall(d.shape)
  packing(b, x, y, z, s, n, d.rise, small ? d.rim : 0.132, small ? 0.062 : d.top, small && ((h) => R(h / s) * s))
}
