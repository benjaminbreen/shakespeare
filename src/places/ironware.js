import { wheel } from '../things/fine/draw.js'
// The cutler's, smith's and fletcher's goods. Forms are chosen by where a
// thing stands and by its number, so the street and the close look agree.
// Marks, mends and wear are drawn only for a close look. Metres.
//
// A cutler's mark was registered with his company. A plain letter, star or
// crescent is drawn here: the dagger of London came later.
import { grid, tube, path, tone, ring, revolve, TAU } from './shapes.js'
import { wall, at, coat, line, strap } from './wheelwork.js'
import { by } from './silver.js'
import { of, tally, stitches, cord } from '../things/fine/details.js'

const { sin, cos, abs, max, min, floor, round, sqrt, atan2, hypot, PI } = Math
const iron = 0x4a4643, steel = 0xa9adb0, brass = 0xc89440, bone = 0xe4d6b6, oak = 0x7a4a2a, ash = 0xc79a5e

// ---- knives

// Colour, what it is made of, and what is said of it.
const hafts = [
  { color: bone, stuff: 'bone', says: 'The haft is bone, scraped smooth.' },
  { color: 0x3a2a1e, stuff: 'bone', says: 'The haft is dark horn, with paler streaks in it.' },
  { color: 0xc08f4c, stuff: 'wood', says: 'The haft is boxwood, close in the grain.' },
  { color: 0x2c1f19, stuff: 'wood', says: 'Small pieces of bone are let into the dark haft.', inlay: true },
  { color: 0x55301c, stuff: 'wood', says: 'The haft ends in a gilt cap.', cap: true },
]
const marks = [
  { says: 'star', lines: [[[-1, 0], [1, 0]], [[-0.5, -0.87], [0.5, 0.87]], [[0.5, -0.87], [-0.5, 0.87]]] },
  { says: 'crescent', lines: [[[0.5, -1], [-0.3, -0.7], [-0.6, 0], [-0.3, 0.7], [0.5, 1], [0, 0.55], [-0.15, 0], [0, -0.55], [0.5, -1]]] },
  { says: 'letter T', lines: [[[-0.7, -0.9], [0.7, -0.9]], [[0, -0.9], [0, 0.9]]] },
  { says: 'crowned letter I', lines: [[[0, -0.3], [0, 1]], [[-0.7, -0.6], [-0.7, -1.2], [-0.3, -0.8], [0, -1.3], [0.3, -0.8], [0.7, -1.2], [0.7, -0.6], [-0.7, -0.6]]] },
]
export function knife(b, x, y, z, turn, i) {
  const k = by(x, y, z, i), haft = hafts[floor(by(x, y, z, i + 7) * hafts.length)], kind = floor(by(x, y, z, i + 3) * 3)
  const long = 0.14 + 0.025 * k
  b.local(x, y, z, turn, () => {
    // Pointed, with the back straight, dropped to the point, or rounded.
    const end = (v) => (v <= 0.68 ? 1 : kind === 2 ? sqrt(max(0, 1 - ((v - 0.68) / 0.32) ** 2)) * 0.92 + 0.08 : 1 - ((v - 0.68) / 0.32) ** 1.7)
    const across = (u, v) => {
      const q = [0, 0.5, 1, 1, 0.5, 0, 0][round(u * 6)]
      const w = 0.021 * (kind === 2 ? 0.88 + 0.25 * v : 1)
      return kind === 1 && v > 0.68 ? w * (1 - end(v)) * 0.5 + w * end(v) * q : w * q * end(v)
    }
    grid(b, 6, 9, (u, v) => [-0.0105 + across(u, v), 0.004 + (u > 0.45 ? -1 : 1) * 0.0016 * (1 - [0, 0.5, 1, 1, 0.5, 0, 0][round(u * 6)]), -0.004 - long * v], steel, 'metal', { shade: (u, v) => (abs(u - 0.4) < 0.2 ? 1.22 : 0.86 + 0.08 * sin(v * 60)) })
    b.cyl(0, 0.0075, 0.003, 0.0118, 0.011, 0.014, haft.cap ? brass : 0x8d8a85, 12, [PI / 2, 0, 0], 'metal')
    of(b, haft.stuff, () => tube(b, path(6, (t) => [0, 0.0085, 0.009 + 0.09 * t]), (v) => 0.0083 + 0.0028 * v - (v > 0.95 ? 0.004 : 0), haft.color, 'base', 8, (u, v) => (haft.color === 0x3a2a1e ? 0.8 + 0.9 * max(0, sin(u * 13 + v * 9) - 0.6) : 0.93 + 0.1 * sin(v * 40 + u * 9))))
    b.cyl(0, 0.0085, 0.1, haft.cap ? 0.0108 : 0.0075, 0.006, haft.cap ? 0.012 : 0.006, haft.cap ? 0xd9a84e : haft.color, 10, [PI / 2, 0, 0], haft.cap ? 'metal' : 'base')
    if (haft.inlay) for (let j = 0; j < 4; j++) b.box(0, 0.0178 + 0.0003 * j, 0.025 + j * 0.019, 0.0055, 0.0018, 0.0055, bone, [0, PI / 4, 0])
    else for (const t of [0.035, 0.07]) b.ball(0, 0.0185, t, 0.0046, 0.0028, 0.0046, brass, null, 6)
    if (!b.near) return
    if (b.near.some(0.4)) b.near.tell(haft.says)
    // The cutler's mark, struck in the blade near the haft.
    const mark = b.near.pick(marks), s = 0.0048
    of(b, 'plain', () => {
      for (const seg of mark.lines) for (let j = 1; j < seg.length; j++) b.rod([-0.001 + seg[j - 1][0] * s, 0.0059, -0.026 + seg[j - 1][1] * s], [-0.001 + seg[j][0] * s, 0.0059, -0.026 + seg[j][1] * s], 0.00045, 0x2e2a26, 4)
    })
    if (b.near.some(0.6)) b.near.tell(`The cutler’s mark, a ${mark.says}, is struck into the blade.`)
    // Lines filed round the bolster.
    for (const t of [-0.001, 0.0065]) ring(b, 0, 0.0075, t, 0.0118, 0.0006, 0x57514a, 'base', 14, false)
    if (b.near.some(0.25)) {
      of(b, 'iron', () => { for (let j = 0; j < 9; j++) b.ball(b.near.between(-0.006, 0.006), 0.0055, -b.near.between(0.05, 0.11), 0.004 * b.near.r() + 0.001, 0.0008, 0.004 * b.near.r() + 0.001, 0x8a5030) })
      b.near.tell('A spot of rust has started on the blade.')
    }
  })
}

// A knife, or a wedding pair, in a sheath hung by a thong. The top of the
// thong is at y.
export function sheathed(b, x, y, z, i) {
  const pair = by(x, y, z, i) < 0.32
  const leather = [0x6d4426, 0x3a2a20, 0x8a3b28, 0x4a3020][floor(by(x, y, z, i + 1) * 4)]
  const haft = hafts[floor(by(x, y, z, i + 2) * hafts.length)]
  const top = y - 0.14, long = 0.18 + 0.025 * by(x, y, z, i + 4), wide = pair ? 0.026 : 0.019
  cord(b, [[x - 0.008, top + 0.006, z + 0.002], [x, y, z], [x + 0.008, top + 0.006, z + 0.002]], 0.0022, leather)
  for (const s of pair ? [-1, 1] : [0]) {
    const X = x + s * 0.0095
    of(b, haft.stuff, () => tube(b, path(5, (t) => [X + s * t * 0.004, top + 0.088 * t - 0.004, z]), (v) => (pair ? 0.0075 : 0.0088) * (0.9 + 0.22 * v - (v > 0.93 ? 0.3 : 0)), haft.color, 'base', 7))
    b.cyl(X + s * 0.004, top + 0.086, z, 0.0062, 0.009, 0.008, haft.cap ? 0xd9a84e : brass, 9, null, 'metal')
  }
  const half = (v) => wide * (1 - 0.46 * v) * (v > 0.93 ? sqrt(max(0.04, 1 - ((v - 0.93) / 0.07) ** 2)) : 1)
  const skin = (v, a) => [x + cos(a) * half(v), top - long * v, z + sin(a) * 0.0078 * (1 - 0.3 * v)]
  of(b, 'leather', () => grid(b, 10, 10, (u, v) => skin(v, u * TAU), leather, 'base', { round: true }))
  // The throat and the tip are bound in metal.
  grid(b, 10, 1, (u, v) => { const p = skin(0.01 + 0.07 * v, u * TAU); return [x + (p[0] - x) * 1.1, p[1], z + (p[2] - z) * 1.18] }, brass, 'metal', { round: true })
  grid(b, 10, 4, (u, v) => { const p = skin(0.86 + 0.14 * v, u * TAU); return [x + (p[0] - x) * 1.12, p[1], z + (p[2] - z) * 1.2] }, brass, 'metal', { round: true })
  if (!b.near) return
  if (pair) b.near.tell('Two knives share the one sheath.')
  const front = (v, q, off = 0.0008) => [x + q * half(v), top - long * v, z + 0.0078 * (1 - 0.3 * v) * sqrt(max(0, 1 - q * q)) + off]
  const deep = tone(leather, 0.55), pale = tone(leather, 1.45)
  const pattern = floor(b.near.r() * 3)
  of(b, 'plain', () => {
    for (const q of [-0.7, 0.7]) tube(b, path(14, (t) => front(0.12 + 0.72 * t, q)), 0.0006, deep, 'base', 3)
    if (pattern === 0) for (const k of [-1, 1]) tube(b, path(36, (t) => front(0.14 + 0.68 * t, 0.62 * k * sin(t * PI * 8), 0.0009)), 0.00055, pale, 'base', 3)
    else if (pattern === 1) for (let j = 0; j < 7; j++) {
      const v = 0.17 + j * 0.1
      for (let n = 0; n < 6; n++) b.ball(...front(v + 0.022 * cos(n * TAU / 6), 0.3 * sin(n * TAU / 6)), 0.0018, 0.0018, 0.001, pale)
      b.ball(...front(v, 0), 0.0022, 0.0022, 0.0012, deep)
    } else for (let j = 0; j < 11; j++) tube(b, [front(0.14 + j * 0.062, -0.62), front(0.17 + j * 0.062, 0), front(0.14 + j * 0.062, 0.62)], 0.0006, j % 2 ? pale : deep, 'base', 3)
  })
  b.near.tell(['The leather is tooled with crossing wavy lines.', 'Small rosettes are stamped down the sheath.', 'The sheath is tooled in a row of points, from throat to tip.'][pattern])
  if (b.near.some(0.3)) stitches(b, path(20, (t) => front(0.1 + 0.76 * t, 0.9, 0.0006)), { thick: 0.00045, long: 0.003, color: 0xc9b58c })
}

// A penknife for quills, lying with its blade to +x.
export function penknife(b, x, y, z) {
  const horn = by(x, y, z) < 0.5
  of(b, horn ? 'bone' : 'wood', () => tube(b, path(6, (t) => [x - 0.002 + 0.085 * t, y + 0.008, z]), (v) => 0.0062 - 0.0012 * sin(v * PI) + (v < 0.1 ? -0.002 : 0), horn ? bone : 0x8a5a30, 'base', 7))
  b.cyl(x + 0.087, y + 0.008, z, 0.0062, 0.0062, 0.008, brass, 9, [0, 0, PI / 2], 'metal')
  // A short blade, hooked a little at the point.
  grid(b, 2, 7, (u, v) => [x + 0.09 + 0.048 * v, y + 0.008 - (u - 0.5) * 0.001 * (1 - v), z + (u - 0.42) * 0.012 * (1 - v ** 3) - 0.004 * v ** 3], steel, 'metal', { shade: (u) => 0.85 + 0.45 * u })
  if (!b.near) return
  of(b, 'plain', () => { for (const [dx, dz] of [[0.098, 0], [0.102, 0.002], [0.102, -0.002]]) b.ball(x + dx, y + 0.0092, z + dz, 0.0022, 0.0008, 0.0022, 0x302a24) })
  b.near.tell('A small mark is punched in the little blade.')
  if (b.near.some(0.5)) of(b, 'plain', () => b.ball(x + 0.125, y + 0.0087, z - 0.001, 0.015, 0.0006, 0.005, 0x1d1a24))
}

// ---- the smith

export function horseshoe(b, place, r, flat) {
  const k = by(...place), calkins = k < 0.7, broad = 0.012 + 0.004 * by(...place, 1), narrow = 0.9 + 0.16 * by(...place, 2)
  // A place on the shoe: `a` round from the toe, `out` from the middle of the
  // bar and `up` off its face.
  const put = (a, out, up) => {
    const R = r + out, X = place[0] + R * sin(a) * narrow, along = 1.12 * R * cos(a)
    return flat ? [X, place[1] + 0.008 + up, place[2] - along] : [X, place[1] + along, place[2] + up]
  }
  const wideAt = (v) => broad - 0.0035 * abs(v * 2 - 1)
  const section = [[-1, -1], [-1, 1], [-0.3, 1], [0, 0.15], [0.3, 1], [1, 1], [1, -1], [-1, -1]]
  grid(b, 7, 22, (u, v) => {
    const j = round(u * 7), s = abs(v * 2 - 1), [across, high] = section[j]
    const heel = calkins && s > 0.93 ? 0.004 : 0
    return put(-2.55 + 5.1 * v, across * wideAt(v), (j === 3 && (s < 0.12 || s > 0.86) ? 1 : high) * 0.0052 + (high < 0 ? -heel : 0))
  }, iron, 'base', { shade: (u, v) => (round(u * 7) === 3 ? 0.62 : 0.95 + 0.14 * sin(v * 47)) })
  // The sawn ends, closed.
  for (const v of [0, 1]) {
    const heel = calkins ? -0.004 : 0
    const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([across, high]) => put(-2.55 + 5.1 * v, across * wideAt(v), high * 0.0052 + (high < 0 ? heel : 0)))
    b.face(...(v === (flat ? 0 : 1) ? q : [...q].reverse()), iron, 'base')
  }
  // Square holes for the nails, in the groove.
  const holes = [-1.9, -1.35, -0.8, 0.8, 1.35, 1.9]
  of(b, 'plain', () => {
    for (const a of holes) {
      // Just under the rims of the groove, so that it shows.
      const p = put(a, 0, 0.0027)
      b.box(p[0], p[1], p[2], 0.0054, flat ? 0.0012 : 0.0054, flat ? 0.0054 : 0.0012, 0x080605)
    }
  })
  if (!b.near) return
  if (b.near.some(0.45)) b.near.tell('The nail holes are square, set in a groove round the shoe.')
  // Blows of the hammer on the face.
  of(b, 'iron', () => {
    for (let i = 0; i < 24; i++) {
      const v = b.near.r(), a = -2.5 + 5 * v, side = i % 2 ? 0.66 : -0.66
      const p = put(a, side * wideAt(v), 0.0048)
      b.ball(p[0], p[1], p[2], 0.006, flat ? 0.0012 : 0.006, flat ? 0.006 : 0.0012, tone(iron, b.near.between(0.75, 1.35)))
    }
  })
  if (b.near.some(0.3)) {
    const a = b.near.pick(holes), p = put(a, 0, 0.004), q = put(a, 0.004, 0.022)
    b.rod(p, q, 0.0017, 0x8d8a85, 4)
    b.box(q[0], q[1], q[2], 0.0065, 0.0045, 0.0065, 0x8d8a85, [0.3, 0.6, 0])
    b.near.tell('A nail has been left standing in one hole.')
  } else if (calkins && b.near.some(0.6)) b.near.tell('The heels are turned down to grip the road.')
}

const pots = [
  { rows: [[0.034, 0.02], [0.036, 0.06], [0.05, 0.092], [0.08, 0.115], [0.115, 0.125], [0.15, 0.122], [0.18, 0.111], [0.196, 0.104], [0.203, 0.107], [0.215, 0.119], [0.219, 0.119], [0.217, 0.112], [0.2, 0.099], [0.15, 0.113], [0.08, 0.1], [0.05, 0.001]], ear: 0.112 },
  // Deeper, with the belly low.
  { rows: [[0.034, 0.02], [0.037, 0.066], [0.052, 0.102], [0.082, 0.123], [0.112, 0.116], [0.16, 0.098], [0.198, 0.094], [0.215, 0.098], [0.232, 0.112], [0.237, 0.111], [0.233, 0.104], [0.214, 0.088], [0.15, 0.092], [0.08, 0.102], [0.05, 0.001]], ear: 0.098 },
  // Wide and low.
  { rows: [[0.034, 0.02], [0.037, 0.08], [0.052, 0.116], [0.08, 0.134], [0.11, 0.135], [0.14, 0.128], [0.162, 0.126], [0.182, 0.136], [0.187, 0.134], [0.182, 0.127], [0.14, 0.116], [0.08, 0.106], [0.05, 0.001]], ear: 0.128 },
]
export function kettle(b, x, y, z, size) {
  const form = pots[floor(by(x, y, z) * pots.length)]
  // Iron for the most part, and some of the older brass.
  const brassy = by(x, y, z, 1) < 0.2, color = brassy ? 0x8a6a34 : iron, skin = brassy ? 'metal' : 'base'
  const top = max(...form.rows.map((p) => p[0])), inside = form.rows.findIndex((p) => p[0] === top) + 1
  const shape = form.rows.map(([h, r], j) => [h * size, r * size, j > inside ? 0.45 : 1])
  of(b, brassy ? 'metal' : 'iron', () => b.near ? wheel(b, x, y, z, shape, color, skin, 1, 1, 1, null, 48) : revolve(b, x, y, z, shape, color, skin, 14))
  const R = wall(shape), H = top * size
  coat(b, x, y, z, R, H * 0.62, H * 0.62 + 0.007 * size, tone(color, 1.12), { skin, off: 0.0015, nu: b.near ? 24 : 14, nv: 1 })
  for (let i = 0; i < 3; i++) b.rod([x + 0.082 * size * cos(i * 2.1), y, z + 0.082 * size * sin(i * 2.1)], [x + 0.066 * size * cos(i * 2.1), y + 0.065 * size, z + 0.066 * size * sin(i * 2.1)], 0.007 * size, color, 7, 0.013 * size, skin)
  // Two ears, and a bail of wrought iron leaning back from them.
  const ear = form.ear * size, eh = H - 0.022 * size
  for (const e of [-1, 1]) tube(b, path(7, (t) => [x + e * (ear - 0.004 * size + 0.02 * size * sin(t * PI)), y + eh + 0.042 * size * t, z]), 0.0055 * size, color, skin, 5)
  const bail = (t) => {
    const a = t * PI, rise = 0.13 * size * sin(a) ** 0.7
    return [x - cos(a) * (ear + 0.01 * size), y + eh + 0.026 * size + rise * 0.87, z - rise * 0.5]
  }
  of(b, 'iron', () => {
    tube(b, path(b.near ? 24 : 12, bail), 0.0045 * size, iron, 'base', 4)
    if (b.near) for (const q of [0, PI]) tube(b, path(28, (t) => {
      const p = bail(0.36 + 0.28 * t), a = t * TAU * 4 + q
      return [p[0], p[1] + 0.0045 * size * cos(a), p[2] + 0.0045 * size * sin(a)]
    }), 0.0026 * size, 0x625c56, 'base', 3)
  })
  if (!b.near) return
  if (b.near.some(0.4)) b.near.tell('The grip of the handle is twisted, so that it will not turn in the hand.')
  const patched = !brassy && b.near.some(0.35)
  if (patched) {
    // A patch riveted over a hole.
    const a = b.near.between(-0.6, 0.5), h = H * b.near.between(0.34, 0.48), wide = 0.26
    of(b, 'iron', () => {
      coat(b, x, y, z, R, h - 0.022 * size, h + 0.022 * size, 0x6b5a4a, { off: 0.0022, nu: 8, nv: 6, from: a - wide, to: a + wide })
      for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [0, 1]]) b.ball(...at(x, y, z, R, a + u * wide * 0.78, h + v * 0.015 * size, 0.0028), 0.0075 * size, 0.0075 * size, 0.0075 * size, 0x9a948c)
    })
    b.near.tell('A patch is riveted over a hole in its side.')
  }
  if (b.near.some(0.6)) {
    // The seam left by the two halves of the mould.
    for (const a of [-1.15, 1.15]) line(b, x, y, z, R, (t) => [a, 0.042 * size + t * (H - 0.058 * size)], 0.0022 * size, tone(color, 1.25), 12, skin, 0.0006)
    b.near.tell('A ridge down each side shows where the halves of the mould met.')
  }
  if (b.near.some(0.35)) {
    const phase = b.near.r() * 6
    of(b, 'plain', () => coat(b, x, y, z, R, 0.036 * size, (a) => H * (0.27 + 0.05 * sin(a * 4 + phase) + 0.03 * sin(a * 11)), 0x191615, { off: 0.0012, nu: 30, nv: 2 }))
    b.near.tell('It is black with soot underneath.')
  }
  if (!brassy && b.near.some(0.4)) {
    of(b, 'iron', () => { for (let i = 0; i < 34; i++) { const a = b.near.between(-1.6, 1.6), h = H * (i % 3 ? b.near.between(0.84, 0.95) : b.near.between(0.68, 0.84)); const w = (0.005 * size * b.near.r() + 0.0015) / R(h), t = 0.003 * size * b.near.r() + 0.001; b.face(at(x, y, z, R, a - w, h, 0.0008), at(x, y, z, R, a, h - t, 0.0008), at(x, y, z, R, a + w, h, 0.0008), at(x, y, z, R, a, h + t, 0.0008), tone(0x7a4a2e, b.near.between(0.8, 1.2)), 'base') } })
    b.near.tell('Rust has begun under the rim.')
  }
}

// An open box of nails: square shanks and flat heads struck with four blows.
export function nailBox(b, x, y, z, w) {
  const W = w * 0.8, D = 0.27
  of(b, 'wood', () => {
    b.box(x, y + 0.006, z, W, 0.012, D, oak, null, 'wood')
    for (const s of [-1, 1]) {
      b.box(x + s * (W / 2 - 0.006), y + 0.043, z, 0.012, 0.062, D, tone(oak, 0.9), null, 'wood')
      b.box(x, y + 0.043, z + s * (D / 2 - 0.006), W - 0.024, 0.062, 0.012, oak, null, 'wood')
    }
    b.box(x, y + 0.03, z, W - 0.028, 0.038, D - 0.028, 0x2b2724)
  })
  // Drawn face by face, since there are so many.
  const nail = (u, v, h, a, long, color, lift = 0) => {
    const c = cos(a), sn = sin(a), dx = (c * long) / 2, dz = (sn * long) / 2, p = [x + u - dx, y + h, z + v - dz], q = [x + u + dx, y + h + lift, z + v + dz]
    const at_ = (o, side, up) => [o[0] - sn * side, o[1] + up, o[2] + c * side]
    const w = 0.0024, t = 0.0008, H = 0.0048
    b.face(at_(p, -w, w), at_(p, w, w), at_(q, t, t), at_(q, -t, t), color, 'base')
    b.face(at_(p, w, w), at_(p, w, -w), at_(q, t, -t), at_(q, t, t), tone(color, 0.7), 'base')
    b.face(at_(p, -w, -w), at_(p, -w, w), at_(q, -t, t), at_(q, -t, -t), tone(color, 0.8), 'base')
    const back = [p[0] - c * 0.0024, p[1], p[2] - sn * 0.0024]
    b.face(at_(back, -H, H), at_(back, H, H), at_(back, H, -H), at_(back, -H, -H), tone(color, 1.3), 'base')
    b.face(at_(back, -H, H), at_(p, -H, H), at_(p, H, H), at_(back, H, H), tone(color, 1.5), 'base')
    b.face(at_(p, -H, -H), at_(p, H, -H), at_(p, H, H), at_(p, -H, H), color, 'base')
  }
  of(b, 'iron', () => {
    for (let k = 0; k < 9; k++) nail(W * 0.32 * sin(k * 2.4), 0.085 * cos(k * 3.1), 0.058, k * 2.1, 0.06, tone(iron, 0.9 + 0.3 * by(x, k, z)), 0.012)
    if (!b.near) return
    for (let k = 0; k < 90; k++) nail(b.near.between(-1, 1) * (W / 2 - 0.045), b.near.between(-1, 1) * (D / 2 - 0.045), 0.051 + 0.012 * b.near.r(), b.near.between(-0.6, 0.6) + (b.near.some(0.3) ? 1.4 : 0), b.near.between(0.042, 0.064), tone(b.near.some(0.08) ? 0x7a4a30 : iron, b.near.between(0.75, 1.35)), b.near.between(-0.004, 0.008))
  })
  if (!b.near) return
  b.near.tell('Each nail has a square shank and a head beaten flat.')
  if (b.near.some(0.55)) {
    of(b, 'plain', () => {
      for (const [p, q] of tally(3 + floor(b.near.r() * 7))) b.rod([x - 0.05 + p[0] * 0.028, y + 0.044 - p[1] * 0.028, z + D / 2 + 0.0004], [x - 0.05 + q[0] * 0.028, y + 0.044 - q[1] * 0.028, z + D / 2 + 0.0004], 0.0011, 0xd8d0bc, 4)
    })
    b.near.tell('A count is chalked on the front of the box.')
  }
  if (b.near.some(0.4)) {
    of(b, 'iron', () => {
      tube(b, [[x + W * 0.12, y + 0.078, z + D / 2 - 0.006], [x + W * 0.2, y + 0.078, z + D / 2 - 0.004], [x + W * 0.23, y + 0.084, z + D / 2 - 0.022], [x + W * 0.21, y + 0.09, z + D / 2 - 0.034]], 0.0024, 0x8d8a85, 'base', 4)
      b.box(x + W * 0.12, y + 0.078, z + D / 2 - 0.006, 0.0035, 0.009, 0.009, 0x8d8a85)
    })
    b.near.tell('One bent nail lies on the edge.')
  }
}

// ---- the fletcher

const crests = [0x8f3527, 0x4f6a36, 0xb99232, 0x2e2927, 0x36516f]
// A sheaf of arrows laid along x, feathers to the left.
export function sheaf(b, x, y, z, count, length = 0.74) {
  const broad = by(x, y, z) < 0.35, crest = crests[floor(by(x, y, z, 1) * crests.length)], cock = [0xe9e2d2, 0x6b5a48, 0x8f3527][floor(by(x, y, z, 2) * 3)]
  const places = []
  // A long round stick costs much less as a tube seen closely.
  const stick = (p, q, r, color, n = 6) => (b.near ? tube(b, [p, q], r, color, 'base', 5) : b.rod(p, q, r, color, 4))
  for (let i = 0; i < count; i++) {
    const row = floor((sqrt(8 * i + 1) - 1) / 2), k = i - (row * (row + 1)) / 2
    const Z = z + (k - row / 2) * 0.017, Y = y + 0.012 + (4 - min(4, row)) * 0.014
    const slip = (by(x, i, z) - 0.5) * 0.018, from = x - length / 2 + slip, to = x + length / 2 + slip
    places.push([from, Y, Z])
    stick([from, Y, Z], [to, Y, Z], 0.0042, tone(ash, 0.92 + 0.16 * by(x, i, z, 1)))
    if (broad) for (const s of [-1, 1]) b.face([to + 0.046, Y, Z], [to - 0.004, Y + 0.001, Z + s * 0.012], [to + 0.01, Y + 0.0012, Z + s * 0.002], [to + 0.008, Y + 0.0012, Z], 0x6a655f, 'base')
    else b.rod([to, Y, Z], [to + 0.042, Y, Z], 0.0058, iron, 4, 0.0006)
    // Three goose feathers. The odd one, the cock feather, stands up.
    for (let v = 0; v < 3; v++) {
      const a = (v * TAU) / 3, up = cos(a) * 0.015, out = sin(a) * 0.015
      const color = v === 0 ? cock : i % 5 === 2 ? 0x9b9186 : 0xc4bdb0
      b.face([from + 0.022, Y, Z], [from + 0.128, Y, Z], [from + 0.1, Y + up * 0.75, Z + out * 0.75], [from + 0.034, Y + up, Z + out], color, 'base')
    }
    stick([from + 0.142, Y, Z], [from + 0.162, Y, Z], 0.0048, crest)
    if (!b.near) continue
    // Horn let into the nock, thread binding the feathers, and painted rings.
    stick([from - 0.006, Y, Z], [from + 0.014, Y, Z], 0.0047, 0x2f241a)
    of(b, 'cord', () => {
      for (const q of [0.022, 0.026, 0.03, 0.128, 0.132]) stick([from + q - 0.0012, Y, Z], [from + q + 0.0012, Y, Z], 0.0052, 0x6e2a22)
      if (b.near.level === 1) for (let q = 0.038; q < 0.12; q += 0.012) b.face([from + q, Y - 0.004, Z + 0.0046], [from + q + 0.0012, Y - 0.004, Z + 0.0046], [from + q + 0.0092, Y + 0.0045, Z + 0.003], [from + q + 0.008, Y + 0.0045, Z + 0.003], 0x6e2a22, 'base')
    })
    stick([from + 0.17, Y, Z], [from + 0.176, Y, Z], 0.0048, tone(crest, 1.3))
  }
  for (const s of [-0.16, 0.24]) {
    const X = x + s * length
    of(b, 'leather', () => tube(b, path(20, (t) => { const a = t * TAU; return [X, y + 0.043 + 0.043 * cos(a), z + 0.05 * sin(a)] }), 0.0042, 0x5e4128, 'base', 4))
  }
  if (!b.near) return
  b.near.tell(broad ? 'The heads are broad and barbed, for hunting.' : 'The heads are narrow bodkin points, made to go through armour.')
  b.near.tell('Silk thread binds the feathers, over a horn nock.')
}

// A goose feather cut ready to glue, lying along z.
export function vane(b, x, y, z, turn, color) {
  b.local(x, y, z, turn, () => {
    for (const s of [-1, 1]) grid(b, 1, 8, (u, v) => [s * u * (s > 0 ? 0.016 : 0.009) * sin(PI * min(1, 0.1 + 0.88 * v)) ** 0.7, 0.002 - 0.0012 * u, -0.075 + 0.15 * v + u * 0.012], color, 'base', { shade: (u, v) => 0.92 + 0.14 * (round(v * 8) % 2) })
    b.rod([0, 0.0026, -0.082], [0, 0.0026, 0.078], 0.0012, 0xe3d8b4, 4)
  })
}
// A bow stave stood against the front, its back of pale sapwood and its
// belly of darker heart. `h` is its height and k the way it bends.
export function stave(b, x, z, y, h, k) {
  const tall = h * (0.95 + 0.09 * by(x, y, z)), turn = k * 0.85
  const mid = (t) => [x + 0.05 * sin(PI * t) * k, y + tall * t, z]
  const thick = (t) => 0.008 + 0.009 * sin(PI * min(1, max(0, t))) ** 0.8
  const around = (a, t) => {
    const p = mid(t), r = thick(t), c = cos(a), s = sin(a)
    // Flat on the back, round on the belly.
    const u = c * r, v = s > 0 ? min(s, 0.55) * r : s * r * 1.15
    return [p[0] + u * cos(turn) + v * sin(turn), p[1], p[2] - u * sin(turn) + v * cos(turn)]
  }
  const pale = tone(0xd6ae74, 0.92 + 0.16 * by(x, y, z, 1)), heart = tone(0x8a4a24, 0.9 + 0.2 * by(x, y, z, 2))
  of(b, 'wood', () => {
    grid(b, 5, 8, (u, v) => around(u * PI, v), pale, 'base', { shade: (u, v) => 0.95 + 0.08 * sin(u * 17 + v * 30) })
    grid(b, 5, 8, (u, v) => around(PI + u * PI, v), heart, 'base', { shade: (u, v) => 0.92 + 0.14 * sin(u * 23 + v * 11) })
  })
  // Horn tips, grooved for the string.
  for (const end of [0, 1]) {
    const p = mid(end), s = end ? 1 : -1
    of(b, 'bone', () => b.cyl(p[0] - k * 0.004, p[1] + s * 0.018, p[2], end ? 0.003 : 0.0095, end ? 0.0095 : 0.003, 0.036, 0x3a2c1c, 8, [0, 0, end ? k * 0.14 : -k * 0.14]))
  }
  // A linen string looped on the upper horn and wound about the stave.
  const top = mid(1)
  of(b, 'cord', () => {
    ring(b, top[0] - k * 0.005, top[1] + 0.012, top[2], 0.01, 0.0018, 0xd9ceb2, 'base', 10, true)
    tube(b, path(b.near ? 60 : 14, (t) => {
      const q = 1 - 0.34 * t, p = mid(q), a = t * TAU * 3 + 1.2, r = thick(q) + 0.004
      return [p[0] + r * sin(a), p[1], p[2] + r * cos(a)]
    }), 0.0017, 0xd9ceb2, 'base', 3)
  })
  if (!b.near) return
  b.near.tell('The pale sapwood and dark heartwood meet along the side.')
  if (b.near.some(0.6)) {
    const t = b.near.between(0.35, 0.65), p = around(PI * 0.6, t)
    of(b, 'wood', () => {
      b.ball(p[0], p[1], p[2], 0.009, 0.016, 0.006, tone(pale, 0.55), [0, turn, 0])
      b.ball(p[0], p[1], p[2] + 0.002, 0.004, 0.007, 0.005, tone(pale, 0.35), [0, turn, 0])
    })
    b.near.tell('A knot in the wood has been left standing proud.')
  }
}
