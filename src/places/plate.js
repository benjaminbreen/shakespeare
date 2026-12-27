// Plate on the lowered shop shutter and along Goldsmiths’ Row. The foot,
// stem and raised bowl share rings, so the same window glints across them.
// The partly gilt London cup in Gold.md suggests the lip and cover.
//
// Each sort has a few forms, chosen by where it stands. The engraving, marks
// and wear are drawn only for a close look. A coconut cup in gilt mounts and
// a figure on a cover are both things the period's inventories have.
import { Matrix4 } from 'three'
import { turned } from './turnery.js'
import { tone, ring, grid } from './shapes.js'
import { wall, at, coat, line, etch, strap } from './wheelwork.js'
import { by } from './silver.js'
import { of, merchant } from '../things/fine/details.js'

const { sin, cos, abs, max, floor, PI } = Math
const TAU = PI * 2
const gold = 0xe0a840

// Heights, radii, shade and alternating facets. A sunk centre leaves a
// narrow, raised boss on the charger and a dark hollow inside an open cup.
const charger = [
  [0.028, 0.182, 0.63], [0.034, 0.184, 1.4], [0.027, 0.157, 0.72, 0.64],
  [0.022, 0.137, 1.13], [-0.012, 0.108, 0.44], [-0.008, 0.051, 1.28],
  [0.011, 0.037, 0.87, 0.49], [0.018, 0, 1.48],
]
const salts = [
  { shape: [
    [0, 0.089, 0.54], [0.009, 0.092, 1.24], [0.037, 0.053, 0.95],
    [0.047, 0.065, 0.54], [0.071, 0.116, 0.75, 0.67], [0.124, 0.14, 0.85],
    [0.139, 0.151, 1.4], [0.132, 0.133], [0.085, 0.091, 0.39], [0.072, 0, 0.58],
  ], band: 0.105, foot: [0.037, 0.053] },
  // A drum on three ball feet.
  { shape: [[0.033, 0.004, 0.4], [0.032, 0.09, 0.54], [0.036, 0.106, 1.3], [0.05, 0.097, 0.8], [0.115, 0.094], [0.128, 0.107, 1.4], [0.14, 0.108, 1.2], [0.134, 0.09], [0.1, 0.072, 0.35], [0.094, 0, 0.5]], band: 0.082, feet: true },
  // A waisted one.
  { shape: [[0, 0.104, 0.54], [0.012, 0.106, 1.3], [0.032, 0.076], [0.075, 0.055, 0.7], [0.115, 0.07], [0.14, 0.098, 0.9], [0.156, 0.104, 1.4], [0.149, 0.09], [0.125, 0.045, 0.35], [0.12, 0, 0.5]], band: 0.075, foot: [0.02, 0.09] },
]
const stem = [[0, 0.081, 0.62], [0.012, 0.081, 1.32], [0.038, 0.023, 0.93],
  [0.089, 0.013, 0.65], [0.106, 0.038, 1.53], [0.134, 0.022, 0.54]]
const cups = {
  bell: { shape: [...stem, [0.17, 0.079, 0.83, 0.63], [0.228, 0.093, 0.89], [0.298, 0.114, 1.34], [0.292, 0.101, 0.56], [0.197, 0.054, 0.26], [0.178, 0, 0.1]], band: 0.235, rim: 0.292 },
  // A wine cup with a broad shallow bowl.
  wine: { shape: [...stem, [0.17, 0.05, 0.8], [0.21, 0.11, 0.85], [0.235, 0.132], [0.268, 0.14, 1.35], [0.262, 0.128, 0.55], [0.22, 0.09, 0.3], [0.2, 0, 0.1]], band: 0.235, rim: 0.265 },
  thistle: { shape: [...stem, [0.155, 0.062, 0.8], [0.19, 0.086], [0.212, 0.07, 0.75], [0.25, 0.069], [0.3, 0.099, 1.34], [0.294, 0.088, 0.5], [0.215, 0.055, 0.25], [0.195, 0, 0.1]], band: 0.248, rim: 0.295 },
}
const covered = [...stem, [0.159, 0.076, 0.78, 0.45], [0.265, 0.112, 1.05],
  [0.287, 0.12, 0.57], [0.298, 0.125, 1.49], [0.344, 0.066, 0.67, 0.67], [0.35, 0.022, 1.3], [0.356, 0, 1.1]]
const tilt = new Matrix4().makeRotationX(1.32)

export function plate(b, x, y, z, scale, color, type, width = 1) {
  const sides = type === 3 ? 12 : z < 0 ? 8 : 10
  const which = by(x, y, z)
  if (type === 3) {
    const saved = b.frame
    b.frame = saved.clone().multiply(tilt.setPosition(x, y + 0.18 * scale, z))
    turned(b, 0, 0, 0, charger, color, 'metal', sides, scale, scale, [1, 6])
    const chased = by(x, y, z, 1) < 0.45
    if (chased) for (let i = 0; i < (b.near ? 36 : 12); i++) {
      const n = b.near ? 36 : 12, a = (i / n) * TAU
      b.ball(sin(a) * 0.122 * scale, 0.012 * scale, cos(a) * 0.122 * scale, (b.near ? 0.013 : 0.026) * scale, 0.012 * scale, 0.032 * scale, color, [0, a, 0], 5, 'metal')
    }
    if (b.near) chargerDetails(b, scale, color, chased)
    b.frame = saved
    return
  }
  const sx = width * scale
  // On the near side the widest part is what was meant.
  const form = type === 0 ? (color === gold || color === 0xd9a84e) && by(x, y, z, 2) < 0.34 ? 'coconut' : ['bell', 'wine', 'thistle'][floor(which * 3)] : null
  if (type === 0 && form === 'coconut') return coconut(b, x, y, z, sx, scale, color, sides)
  const shape = type === 0 ? cups[form].shape : type === 1 ? covered : salts[floor(which * 3)].shape
  // Only a few rings are gilt. A single batch serves the whole shop.
  const gilt = [[1, 4, 9], [1, 4, 9], [1, 6], [1, 6]][type]
  turned(b, x, y, z, shape, color, 'metal', sides, sx, scale, gilt)
  const R = wall(shape), Rs = (h) => R(h / scale) * sx
  if (type === 2) {
    const salt = salts[floor(which * 3)]
    // Three feet, two to the front, standing clear of the drum's edge.
    if (salt.feet) for (const a of [1.05, -1.05, PI]) b.ball(x + sin(a) * 0.089 * sx, y + 0.02 * scale, z + cos(a) * 0.089 * sx, 0.04 * sx, 0.04 * scale, 0.04 * sx, gold, null, 7, 'metal')
    if (!b.near) return
    cupDetails(b, x, y, z, Rs, scale, color, { band: salt.band, mark: salt.band, lip: salt.feet ? 0.116 : 0.128, foot: salt.foot, gilt: false })
  } else if (type === 1) {
    finial(b, x, y + 0.352 * scale, z, scale, color, floor(by(x, y, z, 3) * 3))
    if (!b.near) return
    cupDetails(b, x, y, z, Rs, scale, color, { band: 0.235, mark: 0.225, lip: 0.264, foot: [0.028, 0.06], gilt: true, lid: true })
  } else if (b.near) {
    const f = cups[form]
    cupDetails(b, x, y, z, Rs, scale, color, { band: f.band, mark: f.band - 0.005, lip: f.rim - 0.016, foot: [0.028, 0.06], gilt: true })
  }
}

// What stands on the cover.
function finial(b, x, y, z, s, color, kind) {
  if (kind === 0) {
    // A little man in armour with a shield.
    for (const k of [-1, 1]) b.rod([x + k * 0.008 * s, y, z], [x + k * 0.004 * s, y + 0.022 * s, z], 0.0042 * s, gold, 5, undefined, 'metal')
    b.cyl(x, y + 0.034 * s, z, 0.008 * s, 0.01 * s, 0.026 * s, gold, 7, null, 'metal')
    b.ball(x, y + 0.055 * s, z, 0.015 * s, 0.017 * s, 0.015 * s, gold, null, 7, 'metal')
    b.cyl(x, y + 0.064 * s, z, 0.0025 * s, 0.01 * s, 0.009 * s, gold, 7, null, 'metal')
    b.rod([x + 0.019 * s, y, z], [x + 0.019 * s, y + 0.078 * s, z], 0.0018 * s, gold, 4, undefined, 'metal')
    // The arm that holds the staff, and the hand closed round it.
    b.rod([x + 0.006 * s, y + 0.043 * s, z], [x + 0.019 * s, y + 0.035 * s, z], 0.0036 * s, gold, 5, undefined, 'metal')
    b.ball(x + 0.019 * s, y + 0.035 * s, z, 0.009 * s, 0.009 * s, 0.009 * s, gold, null, 6, 'metal')
    b.rod([x - 0.006 * s, y + 0.043 * s, z], [x - 0.014 * s, y + 0.03 * s, z + 0.007 * s], 0.0036 * s, gold, 5, undefined, 'metal')
    b.cyl(x - 0.014 * s, y + 0.028 * s, z + 0.008 * s, 0.012 * s, 0.012 * s, 0.003 * s, gold, 9, [PI / 2, -0.35, 0], 'metal')
    b.near?.tell('A little armed man with a staff and shield stands on the cover.')
  } else if (kind === 1) {
    b.cyl(x, y + 0.008 * s, z, 0.006 * s, 0.014 * s, 0.018 * s, color, 8, null, 'metal')
    b.ball(x, y + 0.029 * s, z, 0.03 * s, 0.028 * s, 0.03 * s, gold, null, 8, 'metal')
    b.ball(x, y + 0.049 * s, z, 0.01 * s, 0.016 * s, 0.01 * s, color, null, 6, 'metal')
  } else {
    // A vase with a sprig.
    turned(b, x, y, z, [[0, 0.015], [0.008, 0.006, 0.7], [0.024, 0.018, 1.3], [0.038, 0.007, 0.7], [0.044, 0.011, 1.3], [0.045, 0]], gold, 'metal', 8, s)
    for (const [u, v] of [[-0.012, 0.064], [0, 0.072], [0.012, 0.062]]) b.rod([x, y + 0.042 * s, z], [x + u * s, y + v * s, z], 0.0016 * s, gold, 4, undefined, 'metal'), b.ball(x + u * s, y + v * s, z, 0.008 * s, 0.008 * s, 0.008 * s, color, null, 5, 'metal')
  }
}

// A coconut shell held in gilt straps on a silver-gilt foot.
function coconut(b, x, y, z, sx, s, color, sides) {
  turned(b, x, y, z, [...stem, [0.15, 0.052, 0.7], [0.163, 0.066, 1.3], [0.17, 0, 0.3]], color, 'metal', sides, sx, s)
  const nut = [[0.162, 0.05, 0.7], [0.185, 0.09], [0.22, 0.103], [0.252, 0.095], [0.278, 0.08]]
  of(b, 'wood', () => turned(b, x, y, z, nut, 0x4a2b1a, 'glaze', sides, sx, s))
  turned(b, x, y, z, [[0.272, 0.083, 0.7], [0.286, 0.086, 1.3], [0.312, 0.098, 1.1], [0.314, 0.094, 1.4], [0.305, 0.086, 0.5], [0.24, 0.06, 0.25], [0.23, 0, 0.1]], color, 'metal', sides, sx, s)
  const R = wall(nut), Rs = (h) => R(h / s) * sx
  for (let i = 0; i < 3; i++) {
    const a = (i - 1) * 1.55
    coat(b, x, y, z, Rs, 0.164 * s, 0.276 * s, color, { skin: 'metal', off: 0.0018, nu: 1, nv: b.near ? 16 : 5, from: a - 0.07, to: a + 0.07 })
  }
  if (!b.near) return
  of(b, 'wood', () => { for (let i = 0; i < 30; i++) { const a = b.near.between(-1.5, 1.5), h = b.near.between(0.18, 0.262) * s; line(b, x, y, z, Rs, (t) => [a + t * 0.06, h + t * 0.012 * s], 0.0005, 0x2a1710, 3, 'base', 0.0001) } })
  of(b, 'metal', () => {
    for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) b.ball(...at(x, y, z, Rs, (i - 1) * 1.55, (0.18 + k * 0.028) * s, 0.0024), 0.0055 * s, 0.0055 * s, 0.003, tone(color, 1.2), [0, (i - 1) * 1.55, 0])
    for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU; b.rod([x + sin(a) * 0.0845 * sx, y + 0.272 * s, z + cos(a) * 0.0845 * sx], [x + sin(a + 0.05) * 0.0835 * sx, y + 0.262 * s, z + cos(a + 0.05) * 0.0835 * sx], 0.0022 * s, color, 4) }
  })
  b.near.tell('The bowl is a coconut shell, held in gilt straps.')
  const lip = (h) => wall([[0.286, 0.086], [0.312, 0.098]])(h / s) * sx
  hallmarks(b, x, y, z, lip, 0.298 * s, color)
}

// Four small stamps: a lion, a leopard's head, a letter for the year and the
// maker's own.
function hallmarks(b, x, y, z, R, h, color) {
  const a0 = b.near.between(-0.55, -0.2), dark = tone(color, 0.5)
  of(b, 'plain', () => {
    for (let i = 0; i < 4; i++) {
      const a = a0 + (i * 0.0095) / R(h)
      b.ball(...at(x, y, z, R, a, h, -0.0002), 0.0072, 0.0086, 0.0012, dark, [0, a, 0])
      const device = [[[[-0.3, 0.3], [-0.1, -0.3], [0.3, -0.2]], [[-0.1, 0], [0.3, 0.3]]], [[[-0.25, -0.25], [0.25, -0.25], [0, 0.3], [-0.25, -0.25]]], [[[-0.2, 0.3], [-0.2, -0.3], [0.2, -0.1], [-0.2, 0]]], [[[0, -0.3], [0, 0.3]], [[-0.25, 0], [0.25, 0]]]][i]
      etch(b, x, y, z, R, a, h, device, 0.006, 0.0003, tone(color, 1.35), 'base', 0.001)
    }
  })
  b.near.tell('Four small hallmarks are stamped in a row near the rim.')
}

// Strapwork and leaves cut in the bowl, lobes chased on the foot, a mark in a
// shield, and wear.
export function cupDetails(b, x, y, z, R, s, color, { band, mark, lip, foot, gilt, lid }) {
  const dark = tone(color, 0.48)
  const engraved = b.near.some(0.55)
  if (b.near.some(0.6)) hallmarks(b, x, y, z, R, lip * s, color)
  if (engraved) {
    const h = band * s, amp = 0.016 * s, waves = 7 + floor(b.near.r() * 4)
    of(b, 'plain', () => {
      for (const k of [-1.35, 1.35]) line(b, x, y, z, R, (t) => [t * TAU, h + k * amp], 0.0007, dark, 40, 'base', 0)
      for (const k of [-1, 1]) line(b, x, y, z, R, (t) => [t * TAU, h + k * amp * sin(t * TAU * waves)], 0.0007, dark, 68, 'base', 0)
      for (let i = -4; i <= 4; i++) {
        const a = ((i + 0.5) * PI) / waves
        for (const k of [-1, 1]) line(b, x, y, z, R, (t) => [a + (k * t * 0.008 * s) / R(h), h + amp * 0.55 * sin(t * PI) * (i % 2 ? 1 : -1)], 0.00065, dark, 5, 'base', 0)
      }
    })
    b.near.tell('Interlaced strapwork and small leaves are engraved round it.')
  } else if (b.near.some(0.7)) {
    // A shield with the owner's mark.
    const h = mark * s, size = 0.036 * s
    of(b, 'plain', () => {
      etch(b, x, y, z, R, 0, h, [[[-0.55, -0.6], [0.55, -0.6], [0.5, 0.1], [0, 0.68], [-0.5, 0.1], [-0.55, -0.6]]], size, 0.0007, dark)
      etch(b, x, y, z, R, 0, h, merchant(b.near.r), size * 0.82, 0.0006, dark)
    })
    b.near.tell('A merchant’s mark is engraved in a shield on the front.')
  }
  if (foot && b.near.some(0.55)) {
    const [fh, fr] = foot
    for (let i = 0; i < 16; i++) {
      // Low gadroons, raised out of the foot itself.
      const a = (i / 16) * TAU, h = fh * 0.7 * s
      grid(b, 6, 6, (u, v) => {
        const U = u * 2 - 1, V = v * 2 - 1
        return at(x, y, z, R, a + U * 0.17, h + V * 0.011 * s, 0.0032 * s * Math.sqrt(max(0, 1 - U * U) * max(0, 1 - V * V)) - 0.0003)
      }, color, 'metal')
    }
    b.near.tell('The foot is chased with raised lobes.')
  }
  // Only gilding wears to show another colour.
  if (color !== gold && color !== 0xd9a84e) return
  if (b.near.some(0.3)) {
    const a = b.near.pick([-0.75, 0.7]), h = (lip - 0.02) * s
    of(b, 'metal', () => coat(b, x, y, z, R, (w) => h - 0.026 * s * Math.sqrt(max(0, 1 - ((w - a) / 0.24) ** 2)), (w) => h + 0.014 * s * Math.sqrt(max(0, 1 - ((w - a) / 0.24) ** 2)), 0xc9c3b0, { nu: 14, nv: 4, off: 0.0009, from: a - 0.24, to: a + 0.24 }))
    b.near.tell('The gilding is worn pale where a thumb has held it.')
  }
}

function chargerDetails(b, s, color, chased) {
  const dark = tone(color, 0.48)
  if (chased) b.near.tell('A ring of raised lobes is chased round the middle.')
  if (b.near.some(0.6)) {
    // Arms or a mark in the middle of the dish, on the raised boss.
    const lines = merchant(b.near.r), size = 0.036 * s, Y = 0.0195 * s
    of(b, 'plain', () => {
      for (const seg of lines) for (let i = 1; i < seg.length; i++) b.rod([seg[i - 1][0] * size, Y, seg[i - 1][1] * size], [seg[i][0] * size, Y, seg[i][1] * size], 0.0007, dark, 4)
      ring(b, 0, 0.014 * s, 0, 0.031 * s, 0.0008, dark, 'base', 40, true)
    })
    b.near.tell('An owner’s mark is engraved in the middle.')
  }
  of(b, 'plain', () => {
    for (const r of [0.166, 0.176]) ring(b, 0, 0.0315 * s, 0, r * s, 0.0006, dark, 'base', 84, true)
    if (b.near.some(0.6)) {
      const a0 = b.near.between(2.6, 3.4)
      for (let i = 0; i < 4; i++) {
        const a = a0 + i * 0.066
        b.cyl(sin(a) * 0.1705 * s, 0.0323 * s, cos(a) * 0.1705 * s, 0.0036, 0.0036, 0.001, dark, 8)
        b.box(sin(a) * 0.1705 * s, 0.0329 * s, cos(a) * 0.1705 * s, 0.004, 0.0008, 0.0012, tone(color, 1.3), [0, a + i, 0])
      }
      b.near.tell('Four small hallmarks are stamped on the rim.')
    }
  })
}
