// Butcher's meat and what comes off the spit.
import { of, on, fly, seal } from '../../things/fine/details.js'
import { Euler, Matrix4 } from 'three'
import { tube, path, ring, grid } from '../shapes.js'
import { TAU, lin, dim, mix, clamp, noise, grain, spot, forms, stamp, limb, lump } from './kit.js'

const { sin, cos, abs, min, max, sqrt, hypot, round, floor, exp, PI } = Math
const wood = 0xb08a58

// ---- a joint of mutton
// A leg or a shoulder, hung from the shank: origin at the bone end, the rest
// below. A coat of fat lies over part of it, with a soft ragged edge.
const legRows = [[-0.085, 0.022], [-0.115, 0.031], [-0.155, 0.043], [-0.2, 0.072], [-0.25, 0.098], [-0.31, 0.112], [-0.37, 0.108], [-0.42, 0.088], [-0.45, 0.06], [-0.458, 0]]
const shoulderRows = [[-0.075, 0.022], [-0.1, 0.034], [-0.135, 0.062], [-0.175, 0.098], [-0.23, 0.112], [-0.29, 0.128], [-0.345, 0.122], [-0.385, 0.094], [-0.41, 0.056], [-0.418, 0]]
const shape = (form) => (form === 'leg' ? { rows: legRows, wide: 1, deep: 0.82 } : { rows: shoulderRows, wide: 1.08, deep: 0.55 })
// The skin of the joint at a height and an angle round it.
function skinAt(form, y, a, out = 0) {
  const { rows, wide, deep } = shape(form)
  let j = 1
  while (j < rows.length - 1 && rows[j][0] > y) j++
  const [y0, r0] = rows[j - 1], [y1, r1] = rows[j], r = r0 + (r1 - r0) * clamp((y0 - y) / (y0 - y1))
  return [(r + out) * sin(a) * wide * (1 + 0.04 * sin(y * 40)) + 0.012 * sin(a) * sin(PI * clamp(-y / 0.45)), y, (r + out) * cos(a) * deep]
}
const joints = forms((part, form, side, fine) => {
  const red = lin(0x8a2a24), deep = lin(0x611917), fat = lin(0xd8c092), bone = lin(0xd2c09c), pink = lin(0xb4685a)
  const { rows } = shape(form), at = side ? PI + 0.55 : 0.7
  part(fine ? 56 : 18, fine ? 44 : 10, (u, v) => {
    const a = u * TAU, y = rows[0][0] + (rows.at(-1)[0] - rows[0][0]) * v
    const [x, , z] = skinAt(form, y, a)
    // Deep red lean, with a few long faint streaks down the muscle.
    let c = mix(red, deep, 0.35 + 0.3 * sin(y * 9 + a))
    if (fine) c = mix(c, fat, max(0, grain(a * 11 + y * 4, y * 9, 1) - 0.66) * 0.7)
    // One broad sheet of fat over the top, soft at its edge.
    const cover = cos(a - at) - (side ? 0.95 : 0.78) + 0.07 * sin(y * 17 + a * 2) + 0.05 * sin(y * 41 - a * 3)
    c = mix(c, mix(fat, pink, 0.25 + max(0, 0.12 - cover) * 3), min(cover * 4, (y - rows[rows.length - 3][0] + 0.02) * 30))
    // The knuckle is wrapped in pale sinew.
    c = mix(c, fat, (y - rows[2][0]) / 0.05)
    return [x, y, z, c]
  })
  // The meat is closed about the shank.
  part(fine ? 56 : 18, 1, (u, v) => {
    const [x, y, z] = skinAt(form, rows[0][0], u * TAU)
    return [x * v, y + 0.004 * (1 - v), z * v, mix(fat, red, 0.2)]
  })
  limb(part, [[0, 0.002, 0], [0, -0.006, 0], [0, -0.022, 0], [0, -0.035, 0], [0, -0.095, 0]], [0.008, 0.022, 0.023, 0.013, 0.016], fine ? 20 : 8, bone)
})
function jointDetails(b, form, a0) {
  const n = b.near
  // The sawn end of the bone, with its marrow.
  of(b, 'bone', () => b.cyl(0, 0.0025, 0, 0.0115, 0.0115, 0.002, 0xd3bd97, 14))
  of(b, 'flesh', () => b.ball(0, 0.0036, 0, 0.0078, 0.0016, 0.0078, 0x96483c))
  if (n.some(0.7)) {
    const y = -0.075
    of(b, 'cord', () => {
      for (const d of [0, 0.006]) ring(b, 0, y - d, 0, 0.019, 0.0017, 0xb89a66, 'base', 18, true)
      tube(b, [[0.012, y, 0.015 * (cos(a0) || 1)], [0.02, y - 0.02, 0.028 * cos(a0)], [0.016, y - 0.05, 0.036 * cos(a0)]], 0.0017, 0xb89a66)
    })
    n.tell('A turn of hemp string is tied about the shank.')
  }
  if (n.some(0.4)) {
    // A wooden skewer holds the loose flap.
    const y = -0.34, p = skinAt(form, y, a0 - 0.6, -0.006), q = skinAt(form, y + 0.03, a0 + 0.55, -0.006)
    const mid = skinAt(form, y + 0.015, a0, 0.0035)
    for (const [s, e] of [[p, mid], [mid, q]]) b.rod(s, e, 0.0028, wood, 6)
    for (const [e, k] of [[p, -1], [q, 1]]) b.rod(e, [e[0] + k * 0.022, e[1] + k * 0.006, e[2] + 0.012 * cos(a0)], 0.0028, wood, 6, 0.0012)
    n.tell('A wooden skewer pins the flap of the meat.')
  } else if (n.some(0.35)) {
    // The caul, the fine net of fat from about the gut, laid over it.
    of(b, 'wax', () => {
      for (let i = 0; i < 8; i++) for (const way of [-1, 1]) {
        // Thin enough to see the meat between.
        const y = -0.19 - 0.026 * i
        tube(b, path(16, (t) => skinAt(form, y + way * (t - 0.5) * 0.085 + 0.005 * sin(t * 23 + i * way), a0 + (t - 0.5) * 1.7, 0.0003)), (v) => 0.0004 + 0.0007 * abs(sin(v * 31 + i * 2)) ** 3, 0xbfa77c, 'base', 4)
      }
    })
    n.tell('A lacy caul of fat is spread over the meat.')
  }
  if (n.some(0.3)) {
    const p = skinAt(form, -0.22, a0 + 0.35, 0.0006)
    on(b, p, [sin(a0 + 0.35), 0.15, cos(a0 + 0.35)], 0, () => seal(b, 0.015, { lead: true, device: n.pick([0, 2, 3]) }))
    n.tell('A small lead seal is pinned to it.')
  }
  if (n.level === 1 && n.some(0.1)) {
    on(b, skinAt(form, -0.3, a0 - 0.2), [sin(a0 - 0.2), 0.1, cos(a0 - 0.2)], n.r() * 6, () => fly(b))
    n.tell('A fly has found it.')
  }
}
export function legOfMutton(b, x, y, z, { turn, size = 1, k = 1 } = {}) {
  const form = spot(b, x, y, z) < 0.62 ? 'leg' : 'shoulder'
  // Laid on a board, its far side is uppermost.
  const laid = Array.isArray(turn), a0 = laid ? PI : 0
  // A shoulder is flatter, and does not lie so high.
  const lift = laid && form === 'shoulder' ? -0.026 * size : 0
  stamp(b, joints(form, laid ? 1 : 0, b.near ? 1 : 0), x, y + lift, z, { turn, size, k })
  if (!b.near) return
  const was = b.frame
  const t = typeof turn === 'number' ? [0, turn, 0] : turn || [0, 0, 0]
  // The same turn as the joint itself.
  b.local(x, y + lift, z, 0, () => turned(b, t, () => {
    b.frame = b.frame.clone().scale({ x: size, y: size, z: size })
    jointDetails(b, form, a0)
  }))
  b.frame = was
}
function turned(b, [rx, ry, rz], draw) {
  const saved = b.frame
  b.frame = saved.clone().multiply(new Matrix4().makeRotationFromEuler(new Euler(rx, ry, rz, 'YXZ')))
  draw()
  b.frame = saved
}

// ---- beef

// A forequarter hung hock up: origin at the hock, ribs on +z.
const quarterRows = [[0, 0, 0, 0], [-0.015, 0.038, 0.03, 0], [-0.08, 0.046, 0.038, 0.004], [-0.17, 0.09, 0.07, 0.012], [-0.27, 0.152, 0.098, 0.02], [-0.38, 0.166, 0.092, 0.012], [-0.48, 0.138, 0.07, 0], [-0.58, 0.148, 0.068, -0.012], [-0.69, 0.16, 0.066, -0.018], [-0.79, 0.15, 0.058, -0.02], [-0.87, 0.118, 0.044, -0.012], [-0.91, 0.07, 0.028, 0], [-0.925, 0, 0, 0.01]]
function quarterAt(y) {
  let j = 1
  while (j < quarterRows.length - 1 && quarterRows[j][0] > y) j++
  const a = quarterRows[j - 1], c = quarterRows[j], t = clamp((a[0] - y) / (a[0] - c[0]))
  return a.map((v, i) => v + (c[i] - v) * t)
}
function face(x, y) {
  const [, w, d, lean] = quarterAt(y), s = (x - lean) / (w || 1)
  return d * sqrt(max(0, 1 - s * s)) ** 0.85
}
const quarters = forms((part, form, fine) => {
  const red = lin(0x7d211c), deep = lin(0x4a0e0e), fat = lin(0xdcc498), bone = lin(0xe9dcc0), yellow = lin(0xd8b46a)
  const suet = form === 'fat' ? yellow : fat
  part(fine ? 48 : 20, fine ? 60 : 12, (u, v) => {
    const a = u * TAU, y = -0.925 * v
    const [, w, d, lean] = quarterAt(y)
    const x = lean + w * sin(a) * (1 + 0.06 * (1 - abs(sin(a)))), z = d * cos(a)
    // Fat in one layer over the back and round the edges.
    const back = -cos(a) + (form === 'fat' ? 0.52 : 0.4) + 0.06 * sin(y * 21) + 0.03 * sin(y * 53 + a)
    let c = mix(red, deep, 0.5 + 0.35 * sin(y * 7 + x * 9))
    if (fine) c = mix(c, fat, max(0, grain(x * 75 + y * 6, y * 9, z * 20) - 0.68) * 0.75)
    c = mix(c, suet, back * 4)
    c = mix(c, fat, (y + 0.11) / 0.06)
    return [x, y, z, c]
  })
  // The ribs show through the inner face, no two alike.
  for (let k = 0; k < 7; k++) {
    const y0 = -0.42 - 0.062 * k
    const pts = Array.from({ length: fine ? 11 : 6 }, (_, i, all) => {
      const t = i / ((fine ? 10 : 5)), [, w, , lean] = quarterAt(y0)
      const x = lean - w * (0.6 - 0.05 * sin(k * 2)) + w * (1.42 + 0.08 * sin(k * 5)) * t, y = y0 - (0.045 + 0.006 * sin(k)) * t * t
      return [x, y, face(x, y) - 0.0042]
    })
    const radii = pts.map((_, i) => 0.003 + 0.0085 * sin(PI * clamp(i / (pts.length - 1) * 0.9 + 0.05)))
    limb(part, pts, radii, fine ? 10 : 5, (u, v) => mix(bone, red, 0.66 + 0.015 * k + 0.25 * abs(v - 0.45)))
  }
  limb(part, [[0, 0.012, 0], [0, 0.008, 0], [0, -0.04, 0]], [0, 0.022, 0.02], fine ? 18 : 8, bone)
})
function beefDetails(b, form) {
  const n = b.near
  of(b, 'flesh', () => b.ball(0, 0.0125, 0, 0.024, 0.004, 0.024, 0xb8665c))
  if (form === 'fat') n.tell('A thick yellow fat covers it, the sign of a beast well fed at grass.')
  if (n.some(0.4)) {
    const x = -0.075, y = -0.23
    on(b, [x, y, face(x, y) + 0.001], [-0.3, 0.1, 1], 0, () => seal(b, 0.016, { lead: true, device: n.pick([0, 1, 2]) }))
    n.tell('A lead seal is fixed near the top.')
  }
  if (n.some(0.45)) {
    // A spreader of wood to hold the ribs open while it cools.
    const y = -0.63
    const [, w, , lean] = quarterAt(y)
    b.rod([lean - w * 0.75, y + 0.012, face(lean - w * 0.75, y) + 0.004], [lean, y - 0.006, face(lean, y) + 0.009], 0.0042, wood, 7)
    b.rod([lean, y - 0.006, face(lean, y) + 0.009], [lean + w * 0.82, y + 0.014, face(lean + w * 0.82, y) + 0.004], 0.0042, wood, 7)
    n.tell('A stick is set across the ribs to hold them apart.')
  }
  if (n.level === 1 && n.some(0.12)) {
    on(b, [0.05, -0.46, face(0.05, -0.46) + 0.004], [0, 0, 1], n.r() * 6, () => fly(b))
    n.tell('A fly walks on the meat.')
  }
}
export function sideOfBeef(b, x, y, z, { turn, size = 1, k = 1 } = {}) {
  const form = spot(b, x, y, z) < 0.3 ? 'fat' : 'lean'
  stamp(b, quarters(form, b.near ? 1 : 0), x, y, z, { turn, size, k })
  if (!b.near) return
  b.local(x, y, z, typeof turn === 'number' ? turn : 0, () => {
    const was = b.frame
    b.frame = was.clone().scale({ x: size, y: size, z: size })
    beefDetails(b, form)
    b.frame = was
  })
}

// ---- bacon

// A flitch: a flat side of pig, streaked on the face towards +z, rind behind.
// Origin at the middle of the top edge.
const widthAt = (t, form) => (form === 'broad' ? 0.162 : form === 'long' ? 0.128 : 0.145) + 0.02 * sin(t * 3.4 + 0.4) + 0.008 * sin(t * 13) - 0.04 * max(0, 0.16 - t) / 0.16
const edgeAt = (s, t, form) => [s * widthAt(t, form) + 0.008 * sin(t * 6), -0.7 * t * (form === 'long' ? 1.07 : 1) - (t === 1 ? 0.022 * sin(s * 4 + 1) : 0)]
const flitches = forms((part, form, fine) => {
  const smoked = form === 'long'
  const rind = lin(smoked ? 0x4a2a14 : 0x7a4c26), fat = lin(smoked ? 0xb48e58 : 0xd2bc90), pink = lin(smoked ? 0x6e3628 : 0x8c4c40), dark = lin(smoked ? 0x50241c : 0x6b3029)
  const bands = [[0, rind], [0.05, rind], [0.07, fat], [0.23, fat], [0.27, pink], [0.36, dark], [0.46, pink], [0.55, pink], [0.57, fat], [0.6, fat], [0.62, pink], [0.72, dark], [0.86, pink], [0.89, fat], [0.96, fat], [1, rind]]
  const colorAt = (at) => {
    let i = 1
    while (i < bands.length - 1 && bands[i][0] < at) i++
    return mix(bands[i - 1][1], bands[i][1], (at - bands[i - 1][0]) / (bands[i][0] - bands[i - 1][0]))
  }
  part(fine ? 60 : bands.length - 1, fine ? 48 : 10, (u, v) => {
    const i = round(u * (bands.length - 1)), at = fine ? u : bands[i][0]
    const wander = at > 0 && at < 1 ? 0.09 * sin(v * 9 + at * 8) + 0.04 * sin(v * 23 + at * 21) + (fine ? 0.02 * sin(v * 61 + at * 40) : 0) : 0
    const s = at * 2 - 1 + wander
    const [x, y] = edgeAt(s, v, form)
    let c = fine ? colorAt(at) : bands[i][1]
    if (fine) c = dim(c, 1 + 0.2 * noise(x * 4, y * 4, at))
    const salt = 1 + 0.16 * noise(x, y * 0.5, at) - (v === 0 || v === 1 ? 0.35 : 0)
    return [x, y, 0.036 - 0.012 * abs(at * 2 - 1) ** 4 + (fine ? 0.0022 * noise(x * 3, y * 3, 2) : 0), dim(c, salt)]
  })
  part(6, 10, (u, v) => {
    const [x, y] = edgeAt(u * 2 - 1, v, form)
    return [x, y, -0.036 + 0.01 * abs(u * 2 - 1) ** 4, dim(rind, 1 + 0.2 * noise(x, y, 0))]
  })
  const around = [
    ...Array.from({ length: 10 }, (_, i) => [-1, i / 10]), ...Array.from({ length: 6 }, (_, i) => [i / 3 - 1, 1]),
    ...Array.from({ length: 10 }, (_, i) => [1, 1 - i / 10]), ...Array.from({ length: 6 }, (_, i) => [1 - i / 3, 0]), [-1, 0],
  ]
  const depth = [[0.026, fat], [0.008, fat], [0.002, pink], [-0.012, pink], [-0.018, fat], [-0.026, rind]]
  part(around.length - 1, depth.length - 1, (u, v) => {
    const i = round(u * (around.length - 1)), [z, c] = depth[round(v * (depth.length - 1))]
    const [s, t] = around[i], [x, y] = edgeAt(s, t, form)
    return [x, y, z, dim(c, 1 + 0.12 * sin(i * 2.3))]
  })
  limb(part, [[-0.014, -0.02, 0.038], [-0.006, 0.035, 0], [0.008, 0.035, 0], [0.016, -0.02, 0.038]], [0.004, 0.004, 0.004, 0.004], 6, lin(0x9a7444))
})
function baconDetails(b, form) {
  const n = b.near
  if (form === 'long') n.tell('The rind and fat are browned from hanging in the smoke.')
  if (n.some(0.5)) {
    of(b, 'sugar', () => {
      for (let i = 0; i < 70; i++) {
        const [x, y] = edgeAt(n.between(-0.85, 0.85), n.r() ** 0.6 * 0.95 + 0.03, form), s = n.between(0.0018, 0.0042)
        b.ball(x, y, 0.036, s, s, s * 0.7, 0xe4e0d4, [n.r(), n.r(), n.r()])
      }
    })
    n.tell('Coarse grains of salt still cling to the face of it.')
  }
  if (n.some(0.5)) {
    // Slices already sold leave a fresh, straight cut across the foot.
    const [x0, y] = edgeAt(-0.9, 0.93, form), [x1] = edgeAt(0.9, 0.93, form)
    b.rod([x0, y, 0.037], [x1, y - 0.004, 0.037], 0.0014, 0x3a140e, 5)
    n.tell('A first cut is scored across the foot, ready for the knife.')
  }
  if (n.some(0.4)) {
    // What was paid and what is owed, cut as notches in the rind.
    const count = 3 + floor(n.r() * 6)
    for (let i = 0; i < count; i++) {
      const [x, y] = edgeAt(-0.97, 0.3 + i * 0.022 + (i % 5 === 4 ? 0.008 : 0), form)
      b.rod([x - 0.004, y, 0.0365], [x + 0.022, y + 0.006, 0.0372], 0.0013, 0xe8d8b0, 4)
    }
    n.tell('Short notches are cut down the rind to mark the weight.')
  }
}
export function baconFlitch(b, x, y, z, { turn, size = 1, k = 1 } = {}) {
  const h = spot(b, x, y, z), form = h < 0.34 ? 'long' : h < 0.67 ? 'broad' : 'side'
  stamp(b, flitches(form, b.near ? 1 : 0), x, y, z, { turn, size, k })
  if (b.near) b.local(x, y, z, typeof turn === 'number' ? turn : 0, () => baconDetails(b, form))
}

// ---- from the spit
// Roast skin: gold where it was basted, dark where it stood nearest the fire.
const spitGoose = forms((part, form, fine) => {
  const under = lin(0x6a2e0c), gold = lin(0xb4681f), top = lin(0x6e300a), char = lin(0x2c1204), bone = lin(0xd6bc8e), twine = lin(0x6e5026)
  const skin = (x, y, z, k = 1) => {
    let c = y > 0 ? mix(gold, top, y / 0.085) : mix(gold, under, -y / 0.07)
    c = mix(c, char, (noise(x * 0.7, y * 0.7, z * 0.7) - 0.35) * 1.5 + (y > 0.078 ? 0.35 : 0))
    return dim(c, k * (1 + 0.2 * noise(x, y, z) + (fine ? 0.12 * noise(x * 7, y * 7, z * 7) : 0)))
  }
  const girth = (t) => sin(PI * t) ** 0.6 * (0.84 + 0.2 * sin(PI * min(1, t * 0.9)))
  // Creases where the legs and wings join, and the pimples the quills left.
  const crease = (x, y, z) => fine ? -0.06 * exp(-(((z + 0.075 - abs(x) * 0.3) / 0.008) ** 2)) - 0.05 * exp(-(((z - 0.07 + y * 0.5) / 0.007) ** 2)) + 0.014 * noise(x * 6, y * 6, z * 6) + 0.012 * sin(z * 420) * (abs(z - 0.11) < 0.04 ? 1 : 0) : 0
  part(fine ? 56 : 18, fine ? 40 : 11, (u, v) => {
    const a = u * TAU, r = girth(v), z = -0.165 + 0.335 * v
    const up = max(0, cos(a)), keel = 1 - 0.09 * exp(-((sin(a) * 4) ** 2)) * up
    // The breast stands up in a ridge along the keel bone.
    const ridge = exp(-((sin(a) * 2.6) ** 2)) * up * sin(PI * clamp(v * 0.9 + 0.04))
    let x = 0.102 * r * sin(a) * (1 - 0.13 * up), y = 0.087 * r * cos(a) * (1 + 0.16 * up * v) * keel * (1 + 0.3 * ridge)
    const k = 1 + crease(x, y, z)
    x *= k
    y *= k
    return [x, y, z, skin(x, y, z, 1 - 3 * max(0, 1 - k))]
  })
  const n = fine ? 18 : 8
  for (const s of [-1, 1]) {
    const leg = (u, v) => dim(mix(gold, top, v * 1.4), 0.9 + 0.2 * sin(u * TAU) + (v > 0.82 ? -0.35 : 0))
    limb(part, [[0.052 * s, -0.015, -0.012], [0.084 * s, -0.004, -0.054], [0.082 * s, 0.022, -0.11], [0.054 * s, 0.05, -0.165], [0.042 * s, 0.062, -0.19]], [0.015, 0.046, 0.033, 0.016, 0.011], n, leg)
    limb(part, [[0.043 * s, 0.061, -0.188], [0.033 * s, 0.072, -0.212], [0.031 * s, 0.075, -0.222], [0.03 * s, 0.076, -0.228]], [0.009, 0.008, 0.013, 0], 7, bone)
    // The wing, folded, its tip burnt.
    limb(part, [[0.064 * s, 0.018, 0.108], [0.094 * s, 0.006, 0.072], [0.106 * s, -0.01, 0.028], [0.099 * s, -0.016, -0.012], [0.082 * s, -0.012, -0.048]], [0.006, 0.022, 0.019, 0.01, 0.003], n, (u, v) => mix(skin(0.1 * s, 0.02, 0.03 - v * 0.1, 0.9 + 0.3 * sin(u * TAU)), char, (v - 0.6) * 2.6), 0.7)
  }
  limb(part, [[0, -0.008, 0.155], [0, -0.022, 0.168], [0, -0.036, 0.174], [0, -0.048, 0.172]], [0.022, 0.012, 0.008, 0.006], n, (u, v) => skin(u * 0.02, 0.02, 0.17 + v * 0.03, 0.85 + 0.2 * sin(u * TAU * 5 + v * 9)))
  limb(part, [[0, -0.01, -0.15], [0, -0.004, -0.172], [0, 0.008, -0.192]], [0.028, 0.02, 0], 8, skin(0, -0.02, -0.17))
  for (const z of [-0.045, 0.075]) {
    const r = girth((z + 0.165) / 0.335)
    const many = fine ? 64 : 24, v0 = (z + 0.165) / 0.335
    limb(part, Array.from({ length: many + 1 }, (_, i) => {
      const a = i / many * TAU, up = max(0, cos(a)), ridge = exp(-((sin(a) * 2.6) ** 2)) * up * sin(PI * clamp(v0 * 0.9 + 0.04))
      return [0.104 * r * sin(a) * (1 - 0.13 * up), 0.089 * r * cos(a) * (1 + 0.16 * up * v0) * (1 + 0.3 * ridge), z]
    }), Array(many + 1).fill(0.0018), fine ? 6 : 4, twine)
  }
})
export function roastGoose(b, x, y, z) {
  // Turned a little on the spit, so that more than its end is seen.
  const turn = 0.75
  if (!b.near) return stamp(b, spitGoose('goose', 0), x, y, z, { turn })
  of(b, 'roast', () => stamp(b, spitGoose('goose', 1), x, y, z, { turn }))
  const n = b.near
  b.local(x, y, z, turn, () => {
    // A few sage leaves tucked into the neck.
    of(b, 'leaf', () => {
      for (let i = 0; i < 6; i++) {
        const a = i * 0.62 - 1.55
        b.ball(sin(a) * 0.014, -0.05 + cos(a) * 0.01, 0.174 + 0.002 * (i % 3), 0.011, 0.003, 0.028, i % 2 ? 0x4a5424 : 0x5c642e, [n.between(-0.1, 0.5), a * 0.9, n.between(-0.4, 0.4)])
      }
    })
    n.tell('Sage leaves are tucked in at the neck.')
    if (n.some(0.8)) {
      for (const s of [-1, 1]) b.rod([s * 0.03, -0.018, -0.1], [s * 0.125, -0.03, -0.112], 0.003, wood, 6, 0.001)
      b.rod([-0.03, -0.018, -0.1], [0.03, -0.018, -0.1], 0.003, wood, 6)
    }
    of(b, 'glaze', () => {
      for (let i = 0; i < 6; i++) {
        const t = -0.11 + i * 0.045 + n.between(-0.01, 0.01), s = (i % 2 ? 1 : -1) * n.between(0.02, 0.05), h = n.between(0.008, 0.02), yy = -0.068 + abs(s) * 0.2
        b.rod([s, yy, t], [s, yy - h, t], 0.0011, 0xc8881c, 5, 0.0018)
        b.ball(s, yy - h - 0.002, t, 0.0046, 0.0062, 0.0046, 0xd29420)
      }
    })
    n.tell('Fat hangs from the underside in drops.')
  })
}

// A joint from the spit: a leg, a piece of loin with its ribs, or a piece
// boned, rolled and tied. It lies on y = 0 with the carving end to +x.
const spitJoints = forms((part, form, fine) => {
  const brown = lin(0x8a421a), dark = lin(0x3a1606), gold = lin(0xbc7430), fat = lin(0xd8a860), bone = lin(0xd9c29a)
  const roasted = (x, y, z, k = 1) => {
    let c = mix(brown, gold, noise(x * 1.3, y, z * 1.3) * 0.9)
    c = mix(c, dark, (noise(x * 2.1, y * 2.1, z * 2.1) - 0.25) * 1.3 + max(0, y - 0.11) * 14)
    return dim(c, k * (1 + (fine ? 0.16 * noise(x * 8, y * 8, z * 8) : 0)))
  }
  if (form === 'leg') {
    part(fine ? 80 : 16, fine ? 60 : 9, (u, v) => {
      const a = u * TAU, x = -0.11 + 0.23 * v
      const r = 0.068 * sin(PI * clamp(v * 0.9 + 0.03)) ** 0.6 * (1.1 - 0.55 * v * v) * (v === 1 ? 0.2 : 1) * (v === 0 ? 0 : 1)
      let y = 0.064 + r * cos(a) * 0.94, z = r * 1.22 * sin(a)
      y = max(0.002, y - 0.018 * v)
      // The fat was scored in diamonds before it went to the fire.
      const scored = cos(a) > 0.2 && v > 0.1 && v < 0.75 ? min(abs(((x + z) / 0.026 % 1 + 1) % 1 - 0.5), abs(((x - z) / 0.026 % 1 + 1) % 1 - 0.5)) : 1
      const c = fine && scored < 0.085 ? mix(fat, brown, scored * 8) : roasted(x, y, z)
      return [x, y, z, c]
    })
    limb(part, [[0.085, 0.048, 0], [0.13, 0.05, 0], [0.165, 0.056, 0], [0.18, 0.058, 0]], [0.02, 0.011, 0.01, 0.014], fine ? 14 : 6, (u, v) => mix(dark, bone, (v - 0.1) * 2.5))
  } else if (form === 'loin') {
    part(fine ? 50 : 18, fine ? 30 : 8, (u, v) => {
      const a = u * TAU, x = -0.115 + 0.23 * v, end = v === 0 || v === 1
      const scallop = (1 + 0.1 * abs(sin(v * PI * 5))) * (1 - 0.12 * v) * (1 + (fine ? 0.1 * grain(x * 40, a * 3, 1) - 0.05 : 0))
      const y = end ? 0.05 : 0.05 + 0.052 * cos(a) * (cos(a) > 0 ? scallop : 0.92), z = end ? 0 : 0.072 * sin(a) * scallop
      const lean = v === 0 || v === 1 || v < 0.04 || v > 0.96
      return [x + (end ? (v ? -0.004 : 0.004) : 0), y, z, lean ? mix(lin(0x9a5438), fat, noise(y * 6, z * 6, 2) * 1.4) : roasted(x, y, z)]
    })
    for (let k = 0; k < 5; k++) {
      const x = -0.092 + k * 0.046
      limb(part, [[x, 0.072, -0.02], [x - 0.002, 0.103, -0.05], [x, 0.122 - 0.004 * k, -0.072], [x + 0.004 * sin(k * 2), 0.13 - 0.005 * k, -0.09 + 0.004 * sin(k)]], [0.015, 0.0085, 0.0062, 0.0072], fine ? 10 : 5, (u, v) => mix(dark, bone, (v - 0.3) * 1.6))
    }
  } else {
    part(fine ? 56 : 18, fine ? 40 : 12, (u, v) => {
      const a = u * TAU, x = -0.12 + 0.24 * v, end = v === 0 || v === 1
      // Drawn in where each string goes round.
      const waist = 1 - 0.09 * max(0, cos(v * PI * 10)) ** 6
      const r = end ? 0 : 0.062 * waist * (v < 0.05 || v > 0.95 ? 0.86 : 1)
      return [x, 0.06 + r * cos(a), r * 1.1 * sin(a), v < 0.05 || v > 0.95 ? mix(lin(0x8c4830), fat, sin(a * 2 + hypot(r, a) * 3) * 0.8) : roasted(x, r * cos(a) + 0.06, r * sin(a))]
    })
    for (let k = 0; k < 5; k++) {
      const x = -0.096 + k * 0.048
      limb(part, Array.from({ length: 17 }, (_, i) => [x, 0.06 + 0.0575 * cos((i / 16) * TAU), 0.063 * sin((i / 16) * TAU)]), Array(17).fill(0.002), 4, lin(0xc0a474))
    }
  }
})
// A thin slice, ragged at the edge and turned up on one side.
const slice = forms((part) => {
  const brown = lin(0x6e2e0e), pink = lin(0xa86450), fat = lin(0xc8a878)
  const R = (a) => 0.036 * (1 + 0.1 * sin(a * 3) + 0.06 * sin(a * 7 + 1) + 0.04 * sin(a * 13))
  const at = (a, q) => {
    const x = R(a) * q * sin(a) * 1.15, z = R(a) * q * cos(a) * 0.8
    return [x, 0.0035 + 0.011 * max(0, x / 0.036 - 0.25) ** 2 + 0.0008 * sin(x * 260 + z * 190), z]
  }
  part(40, 5, (u, v) => {
    const q = 1 - v, [x, y, z] = at(u * TAU, q)
    return [x, y, z, q > 0.82 ? brown : mix(pink, fat, (grain(x * 190, z * 190, 3) - 0.62) * 3)]
  })
  part(40, 1, (u, v) => {
    const [x, y, z] = at(u * TAU, 1)
    return [x, y - 0.0028 * (1 - v), z, brown]
  })
})
export function roastJoint(b, x, y, z, turn, size) {
  const h = spot(b, x, y, z), form = h < 0.36 ? 'leg' : h < 0.68 ? 'loin' : 'rolled'
  const at = turn * 0.6 + (h * 7 % 1 - 0.5) * 0.5
  if (!b.near) return stamp(b, spitJoints(form, 0), x, y, z, { turn: at, size })
  of(b, 'roast', () => stamp(b, spitJoints(form, 1), x, y, z, { turn: at, size }))
  const n = b.near
  b.local(x, y, z, at, () => {
    b.frame = b.frame.clone().scale({ x: size, y: size, z: size })
    if (form === 'loin') n.tell('The rib ends stand up from the loin, charred at the tips.')
    if (form === 'rolled') n.tell('It is rolled and tied round with five strings.')
    if (form === 'leg') n.tell('The fat is scored in diamonds.')
    // Gravy gathered in one pool under the front of it.
    of(b, 'glaze', () => grid(b, 40, 3, (u, v) => {
      const a = u * TAU, r = (1 - v) * (1 + 0.22 * sin(a * 3 + 1) + 0.14 * sin(a * 5 + 2) + 0.08 * sin(a * 8))
      return [-0.012 + 0.092 * r * sin(a), 0.0006 + 0.0012 * min(1, v * 3), 0.05 + 0.032 * r * cos(a)]
    }, 0x5a2a06))
    if (n.some(0.5)) {
      // A sprig of rosemary laid on top.
      const y0 = form === 'loin' ? 0.104 : form === 'rolled' ? 0.123 : 0.117, z0 = 0.012
      tube(b, [[-0.07, y0 - 0.008, z0], [-0.03, y0 + 0.002, z0 + 0.004], [0.02, y0, z0 + 0.012]], 0.0016, 0x5e4a26)
      of(b, 'leaf', () => {
        for (let i = 0; i < 26; i++) {
          const t = i / 26, s = i % 2 ? 1 : -1
          b.ball(-0.065 + t * 0.09, y0 - 0.004 + 0.006 * sin(t * 3), z0 + 0.012 * t + s * 0.006, 0.0035, 0.002, 0.016, i % 3 ? 0x4c5c34 : 0x6a7848, [0.15, s * 0.9, 0])
        }
      })
      n.tell('A sprig of rosemary is laid along the top.')
    } else if (n.some(0.6)) {
      // A slice already cut lies by it.
      of(b, 'flesh', () => stamp(b, slice(), 0.083, 0.0022, 0.084, { turn: 0.5 }))
      n.tell('A slice has been cut and lies on the dish.')
    }
    if (n.level === 1 && n.some(0.1)) on(b, [0.02, form === 'loin' ? 0.108 : 0.126, -0.004], [0, 1, 0], n.r() * 6, () => fly(b))
  })
}

// ---- puddings

// One length of a filled gut, hanging: its top at the origin.
const links = forms((part, form, fine) => {
  const skin = lin({ black: 0x33140f, white: 0xc9ac7c, red: 0x87402c }[form])
  const n = fine ? 14 : 5
  const pts = Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n
    return [0.011 * sin(PI * t), -0.091 * t, 0]
  })
  const radii = pts.map((_, i) => {
    const t = i / n
    return i === 0 || i === n ? 0.003 : 0.022 * sin(PI * clamp(t, 0.06, 0.94)) ** 0.42 * (fine ? 1 + 0.05 * sin(i * 4.3) : 1)
  })
  limb(part, pts, radii, fine ? 28 : 7, (u, v) => {
    const k = 1 + 0.16 * noise(u * 0.11, v * 0.13, 1) + (fine ? 0.1 * noise(u, v * 0.6, 2) : 0)
    // Suet and meal show through the skin.
    const fleck = fine && grain(u * 14, v * 14, 4) > 0.76
    return dim(fleck ? mix(skin, lin(form === 'white' ? 0x7a6a3a : 0xd9c094), 0.6) : skin, k * (v < 0.08 || v > 0.92 ? 0.75 : 1))
  })
})
export function puddingString(b, x, top, z, count) {
  const h = spot(b, x, top, z), form = ['red', 'black', 'white', 'mixed'][floor(h * 4)]
  const fine = b.near ? 1 : 0
  b.rod([x, top, z], [x, top - 0.01, z], 0.002, 0x9a8258, 4)
  for (let i = 0; i < count; i++) {
    const one = form === 'mixed' ? (i % 2 ? 'white' : 'black') : form
    const y = top - 0.008 - i * 0.092, dx = 0.006 * sin(i * 2.4 + h * 9)
    stamp(b, links(one, fine), x + dx, y, z, { turn: i * PI + 0.5 * sin(i * 3 + h * 20) })
    if (i) b.cyl(x + dx, y + 0.0015, z, 0.0065, 0.0065, 0.004, 0x9a8258, 6)
  }
  const n = b.near
  if (!n) return
  n.tell(form === 'black' ? 'These are blood puddings, dark in their skins.' : form === 'white' ? 'These are white puddings, with the meal showing through the skin.' : form === 'mixed' ? 'Black and white puddings are strung by turns.' : 'Flecks of suet show through the skins.')
  // The loose ends of the string.
  const end = top - 0.008 - count * 0.092
  for (let i = 1; i < count; i++) if (n.some(0.6)) {
    const y = top - 0.006 - i * 0.092, dx = 0.006 * sin(i * 2.4 + h * 9)
    tube(b, [[x + dx, y, z + 0.006], [x + dx + 0.012, y - 0.006, z + 0.012], [x + dx + 0.015, y - 0.022, z + 0.012]], 0.0012, 0x9a8258)
  }
  tube(b, [[x, end + 0.004, z], [x + 0.006, end - 0.012, z + 0.004], [x + 0.002, end - 0.028, z]], 0.0013, 0x9a8258)
  if (n.some(0.35)) {
    const i = 1 + floor(n.r() * (count - 1)), y = top - 0.05 - i * 0.092, dx = 0.006 * sin(i * 2.4 + h * 9)
    b.rod([x + dx - 0.03, y + 0.004, z + 0.012], [x + dx + 0.038, y - 0.006, z + 0.012], 0.0022, wood, 6, 0.0006)
    n.tell('A wooden prick is run through one of them.')
  }
}

// ---- the butcher's block

// A section of elm on three legs, its bark left on, the top hacked, and a
// cleaver struck into it. It stands on the ground at (x, z).
const stumps = forms((part, fine) => {
  const bark = lin(0x4a3522), wood = lin(0xa67e52), ring = lin(0x76522e)
  const R = (a) => 0.3 * (1 + 0.05 * sin(a * 3 + 1) + 0.03 * sin(a * 7))
  part(fine ? 52 : 12, fine ? 8 : 1, (u, v) => {
    const a = u * TAU, ridge = fine ? 0.012 * (grain(a * 9, v * 2, 1) - 0.5) : 0
    const r = R(a) * (1.05 - 0.05 * v) + ridge
    return [r * sin(a), 0.46 + 0.32 * v, r * cos(a), dim(bark, 0.7 + 0.7 * (fine ? grain(a * 14, v * 3, 2) : 0.5))]
  })
  part(fine ? 52 : 12, fine ? 24 : 3, (u, v) => {
    const a = u * TAU, q = 1 - v, r = R(a) * q
    const x = r * sin(a), z = r * cos(a)
    // Rings of growth, about a heart that is off the middle.
    const d = hypot(x - 0.03, z + 0.02)
    let c = q > 0.93 ? bark : sin(d * 190 + 3 * grain(x * 9, z * 9, 0)) > 0.55 ? ring : wood
    if (!fine) c = q > 0.93 ? bark : wood
    // Worn hollow and stained where the work is done.
    const used = max(0, 1 - hypot(x + 0.02, z - 0.06) / 0.2)
    return [x, 0.78 - 0.014 * used, z, dim(c, 1 - 0.25 * used + (fine ? 0.2 * grain(x * 90, z * 90, 4) - 0.1 : 0))]
  })
})
const cleaver = forms((part, fine) => {
  const iron = lin(0x6e7276), edge = lin(0xc4c8c8), haft = lin(0x5a3c22)
  // The blade in the y, z plane, its edge downwards.
  const n = fine ? 20 : 5
  for (const d of [-1, 1]) part(n, fine ? 8 : 3, (u, v) => {
    const z = -0.1 + 0.2 * u
    const low = -0.02 * sin(PI * u), high = 0.13 + 0.012 * u
    return [d * 0.005 * min(1, v * 4 + 0.08), low + (high - low) * v, z, dim(v < 0.2 ? edge : iron, 0.9 + 0.2 * (fine ? grain(z * 60, v * 20, 3) : 0.5))]
  })
  part(n, 1, (u, v) => [0.005 * (v * 2 - 1), 0.13 + 0.012 * u, -0.1 + 0.2 * u, iron])
  for (const z of [-0.1, 0.1]) part(1, 1, (u, v) => [0.005 * (u * 2 - 1), v * (z > 0 ? 0.142 : 0.13), z, iron])
  limb(part, [[0, 0.11, -0.095], [0, 0.112, -0.13], [0, 0.11, -0.21], [0, 0.104, -0.235]], [0.012, 0.018, 0.016, 0.019], fine ? 14 : 6, haft)
})
export function choppingBlock(b, x, z) {
  const fine = b.near ? 1 : 0
  for (const t of [0, 2.1, 4.2]) b.rod([x + 0.2 * cos(t), 0.48, z + 0.2 * sin(t)], [x + 0.32 * cos(t), 0, z + 0.32 * sin(t)], 0.038, 0x5e4632, 6, 0.046)
  stamp(b, stumps(fine), x, 0, z, {})
  stamp(b, cleaver(fine), x + 0.06, 0.775, z - 0.03, { turn: [-0.3, 0.5, 0] })
  const n = b.near
  if (!n) return
  n.tell('A cleaver stands struck into the hacked top.')
  b.local(x, 0.776, z, 0, () => {
    // The cuts of many days, crossing where they fell.
    of(b, 'wood', () => {
      for (let i = 0; i < 34; i++) {
        const cx = n.between(-0.14, 0.1), cz = n.between(-0.08, 0.18), a = n.between(-0.5, 0.5) + 1.2, l = n.between(0.015, 0.05)
        const used = max(0, 1 - hypot(cx + 0.02, cz - 0.06) / 0.2), y = -0.014 * used + 0.0006
        // A thin sliver of dark, laid flat.
        const wx = -sin(a) * 0.0013, wz = cos(a) * 0.0013
        b.face([cx - cos(a) * l, y, cz - sin(a) * l], [cx + wx, y, cz + wz], [cx + cos(a) * l, y, cz + sin(a) * l], [cx - wx, y, cz - wz], 0x4a2e18, 'base')
      }
    })
    if (n.some(0.7)) {
      of(b, 'sugar', () => {
        for (let i = 0; i < 45; i++) {
          const a = n.r() * TAU, d = 0.09 * sqrt(n.r()), s = n.between(0.003, 0.007)
          b.ball(-0.1 + sin(a) * d, -0.006, 0.1 + cos(a) * d, s, s * 0.7, s, 0xd8d4c6, [n.r(), n.r(), 0])
        }
      })
      n.tell('Salt is strewn across one side.')
    }
    if (n.some(0.5)) {
      of(b, 'bone', () => {
        b.rod([-0.02, 0.004, 0.17], [0.06, 0.004, 0.19], 0.011, 0xd8c8a4, 10, 0.009)
        for (const [px, pz] of [[-0.022, 0.17], [0.064, 0.191]]) b.ball(px, 0.004, pz, 0.028, 0.02, 0.028, 0xd8c8a4)
      })
      n.tell('A knuckle bone has been left on it.')
    }
  })
}
