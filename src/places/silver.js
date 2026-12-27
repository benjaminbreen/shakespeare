// The goldsmith's small goods, spoons, chains, rings and loose stones, and
// the pewter pot. Forms are chosen by where a thing stands, so that it is the
// same seen closely. Metres.
//
// The knops are those named on English spoons of the time: maidenhead,
// apostle, seal top, acorn and lion.
import { Matrix4, Vector3 } from 'three'
import { turned } from './turnery.js'
import { grid, tube, path, tone, ring, tipped, TAU } from './shapes.js'
import { wall, at, coat, line, strap, etch } from './wheelwork.js'
import { wheel } from '../things/fine/draw.js'
import { of, merchant, seal } from '../things/fine/details.js'

const { sin, cos, abs, max, min, floor, ceil, round, hypot, atan2, sqrt, PI } = Math
// A number from 0 to 1 that belongs to a place.
export const by = (x, y, z, k = 0) => {
  const v = sin(x * 127.1 + y * 311.7 + z * 74.7 + k * 19.3) * 43758.5453
  return v - floor(v)
}
const gold = 0xd9a84e
const big = new Vector3(1.4, 1.4, 1.4)

// ---- spoons

const knops = ['maidenhead', 'apostle', 'seal', 'acorn', 'lion']
const told = {
  maidenhead: 'The end of the stem is a maiden’s head with long hair.',
  apostle: 'A tiny apostle with a halo stands at the end of the stem.',
  seal: 'The stem ends in a flat seal top.',
  acorn: 'The stem ends in an acorn.',
  lion: 'A small lion sits at the end of the stem.',
}
function knop(b, kind, color) {
  const y = 0.0085, z = -0.086
  if (kind === 'seal') {
    b.cyl(0, y, z, 0.0042, 0.0042, 0.006, color, 8, [PI / 2, 0, 0], 'metal')
    b.cyl(0, y, z - 0.0055, 0.0072, 0.0058, 0.005, gold, 8, [PI / 2, 0, 0], 'metal')
  } else if (kind === 'acorn') {
    b.ball(0, y, z - 0.001, 0.011, 0.01, 0.007, tone(gold, 0.8), null, 7, 'metal')
    b.ball(0, y, z - 0.007, 0.0095, 0.009, 0.013, gold, null, 7, 'metal')
  } else if (kind === 'maidenhead') {
    b.ball(0, y, z - 0.002, 0.0115, 0.008, 0.008, gold, null, 6, 'metal')
    b.ball(0, y + 0.002, z - 0.008, 0.009, 0.009, 0.01, gold, null, 7, 'metal')
    b.ball(0, y - 0.001, z - 0.0085, 0.013, 0.008, 0.009, tone(gold, 0.75), null, 6, 'metal')
  } else if (kind === 'apostle') {
    b.cyl(0, y, z - 0.007, 0.003, 0.0058, 0.016, gold, 6, [-PI / 2, 0, 0], 'metal')
    b.ball(0, y + 0.001, z - 0.018, 0.0064, 0.0064, 0.007, gold, null, 6, 'metal')
    b.cyl(0, y + 0.0035, z - 0.0205, 0.0062, 0.0062, 0.001, tone(gold, 1.15), 9, [0.5, 0, 0], 'metal')
  } else {
    b.ball(0, y, z - 0.004, 0.01, 0.009, 0.012, gold, null, 7, 'metal')
    b.ball(0, y + 0.0045, z - 0.01, 0.0085, 0.008, 0.008, gold, null, 7, 'metal')
    b.ball(0, y + 0.004, z - 0.009, 0.011, 0.0095, 0.004, tone(gold, 0.72), null, 6, 'metal')
  }
}
export function silverSpoon(c, x, y, z, turn, color) {
  const { b } = c
  const kind = knops[floor(by(x, y, z) * knops.length)]
  b.local(x, y, z, turn, () => {
    // A fig-shaped bowl, narrow where the stem joins it, and hollow.
    const wide = (t) => 0.023 * max(0, sin(PI * min(1, 0.05 + 0.935 * t))) ** 0.36 * (0.3 + 0.7 * min(1, t * 1.5))
    const bowl = (u, t, under) => {
      const q = u * 2 - 1
      const lift = 0.0125 - 0.0085 * (1 - q * q) * sin(PI * min(1, 0.08 + 0.86 * t))
      return [q * wide(t), lift - (under ? 0.0016 + 0.0028 * (1 - q * q) * sin(PI * t) : 0), 0.022 + 0.062 * t]
    }
    grid(b, 6, 8, (u, v) => bowl(u, v, false), color, 'metal', { shade: (u, v) => 0.8 + 0.36 * abs(u * 2 - 1) })
    grid(b, 6, 8, (u, v) => bowl(1 - u, v, true), tone(color, 0.82), 'metal')
    for (const q of [0, 1]) tube(b, path(b.near ? 30 : 8, (t) => bowl(q, t, false)), 0.001, tone(color, 1.12), 'metal', 3)
    // The stem has six sides, and thins towards the knop.
    const stem = [[0.0085, 0.025, 0.0042], [0.0085, -0.02, 0.0036], [0.0085, -0.086, 0.0029]]
    if (!b.near) tube(b, [[0, 0.01, 0.025], [0, 0.0085, -0.02], [0, 0.0085, -0.086]], (v) => 0.0042 - 0.0013 * v, color, 'metal', 6)
    else for (let k = 1; k < stem.length; k++) {
      const [y0, z0, r0] = stem[k - 1], [y1, z1, r1] = stem[k]
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU, c2 = ((i + 1) / 6) * TAU
        b.face([sin(c2) * r0, y0 + cos(c2) * r0, z0], [sin(a) * r0, y0 + cos(a) * r0, z0], [sin(a) * r1, y1 + cos(a) * r1, z1], [sin(c2) * r1, y1 + cos(c2) * r1, z1], tone(color, 0.86 + 0.28 * abs(cos((a + c2) / 2 + 0.6))), 'metal')
      }
    }
    b.ball(0, 0.0095, 0.024, 0.01, 0.0065, 0.01, color, null, 6, 'metal')
    const was = b.frame
    b.frame = was.clone().multiply(new Matrix4().makeTranslation(0, -0.0085 * 0.4, 0.086 * 0.4).scale(big))
    knop(b, kind, color)
    b.frame = was
    if (!b.near) return
    b.near.tell(told[kind])
    if (b.near.some(0.45)) {
      // The maker's mark struck in the bowl, where London spoons have it.
      of(b, 'plain', () => {
        b.ball(0, 0.0052, 0.038, 0.0062, 0.0008, 0.007, tone(color, 0.55))
        for (const [p, q] of [[[-0.0016, 0.0405], [0, 0.0355]], [[0, 0.0355], [0.0016, 0.0405]], [[-0.001, 0.0388], [0.001, 0.0388]]]) b.rod([p[0], 0.0058, p[1]], [q[0], 0.0058, q[1]], 0.00035, tone(color, 1.3), 4)
      })
      b.near.tell('A small mark is struck inside the bowl, near the stem.')
    }
  })
}

// ---- chains

export function goldChain(c, x, top, z, wide, drop, color) {
  const { b } = c
  // The loop is measured off so that each link lies through the next.
  const spot = (t) => { const a = t * 2 - 1; return [x + (a * wide) / 2, top - drop * (1 - a * a)] }
  const fine = path(60, spot), run = [0]
  for (let i = 1; i < fine.length; i++) run.push(run[i - 1] + hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]))
  const long = run.at(-1), n = max(4, round(long / 0.025)), step = long / n
  const w = b.near && b.near.some(0.5) ? 0.0105 : 0.0095
  for (let k = 0; k <= n; k++) {
    let i = 1
    while (i < run.length - 1 && run[i] < k * step) i++
    const [p, q] = [fine[i - 1], fine[i]], f = (k * step - run[i - 1]) / (run[i] - run[i - 1] || 1)
    const X = p[0] + (q[0] - p[0]) * f, Y = p[1] + (q[1] - p[1]) * f
    tipped(b, X, Y, z, 0, 0, atan2(q[1] - p[1], q[0] - p[0]), () => tipped(b, 0, 0, 0, (k % 2 ? 1.32 : 0.12) + 0.14 * sin(k * 2.7), 0, 0, () => {
      tube(b, path(b.near ? 20 : 6, (t) => [step * 0.66 * cos(t * TAU), w * sin(t * TAU), 0]), 0.0027, tone(color, k % 2 ? 0.88 : 1.04), 'metal', 3)
    }))
  }
  // Something hangs at the foot of some.
  const what = floor(by(x, top, z) * 3), y = top - drop - 0.012
  if (what === 0) return
  ring(b, x, y - 0.002, z + 0.003, 0.0075, 0.0018, color, 'metal', b.near ? 16 : 6)
  if (what === 1) {
    b.cyl(x, y - 0.022, z + 0.004, 0.019, 0.019, 0.006, color, 8, [PI / 2, 0, 0], 'metal')
    b.ball(x, y - 0.022, z + 0.008, 0.017, 0.02, 0.008, 0x7c1f2c, null, 8, 'metal')
    b.ball(x, y - 0.048, z + 0.004, 0.01, 0.013, 0.01, 0xe4ddcd, null, 6)
  } else {
    // A whistle.
    b.cyl(x + 0.012, y - 0.016, z + 0.004, 0.0062, 0.005, 0.052, color, 7, [0, 0, PI / 2 + 0.25], 'metal')
    b.ball(x - 0.014, y - 0.0232, z + 0.004, 0.019, 0.019, 0.017, color, null, 8, 'metal')
  }
  if (!b.near) return
  if (what === 1) {
    of(b, 'metal', () => {
      for (let i = 0; i < 12; i++) b.ball(x + 0.0165 * sin(i * TAU / 12), y - 0.022 + 0.0165 * cos(i * TAU / 12), z + 0.008, 0.0045, 0.0045, 0.004, color)
    })
    b.near.tell('A red stone and a pearl hang from the middle.')
  } else {
    of(b, 'plain', () => b.box(x + 0.026, y - 0.0065, z + 0.01, 0.006, 0.003, 0.004, 0x30200c, [0, 0, 0.25]))
    b.near.tell('A small whistle hangs from the middle.')
  }
}

// ---- rings

const gems = [0x8a1f28, 0x2c4f7a, 0x2f6a44, 0x5c2f62, 0xd9d6cc]
export function ringRoll(c, x, y, z, w, metals) {
  const { b, r } = c
  b.cyl(x, y + 0.026, z, 0.022, 0.022, w, 0x3b1e22, 10, [0, 0, PI / 2], 'cloth')
  for (const k of [-1, 1]) b.cyl(x + k * w / 2, y + 0.026, z, 0.028, 0.028, 0.012, 0x7d5434, 8, [0, 0, PI / 2], 'wood')
  for (let u = -w / 2 + 0.03; u < w / 2 - 0.02; u += 0.036 + 0.02 * r()) {
    const color = metals(r), kind = floor(r() * 4), gem = gems[floor(r() * gems.length)]
    const lean = (r() - 0.5) * 0.5, swing = (r() - 0.5) * 0.35, roll = (r() - 0.5) * 0.45
    const thick = kind === 3 ? 0.0036 : 0.0027
    tipped(b, x + u, y + 0.026, z, roll, swing, lean, () => {
      tube(b, path(b.near ? 22 : 10, (t) => [0, 0.0242 * cos(t * TAU), 0.0242 * sin(t * TAU)]), thick, color, 'metal', 3)
      const top = 0.0262
      if (kind === 0) {
        // A table-cut stone in a square collet.
        b.cyl(0, top + 0.003, 0, 0.0085, 0.0062, 0.007, color, 4, [0, PI / 4, 0], 'metal')
        b.cyl(0, top + 0.0095, 0, 0.0046, 0.0075, 0.006, gem, 4, [0, PI / 4, 0], 'metal')
      } else if (kind === 1) {
        // A signet.
        b.cyl(0, top + 0.002, 0, 0.0095, 0.0075, 0.006, color, 10, null, 'metal')
      } else if (kind === 2) {
        // Two hands clasped.
        for (const s of [-1, 1]) {
          b.ball(s * 0.0034, top + 0.0022, s * 0.0015, 0.0095, 0.0055, 0.0075, color, null, 6, 'metal')
          b.ball(s * 0.0095, top + 0.001, 0, 0.0055, 0.007, 0.0095, tone(color, 0.75), null, 6, 'metal')
        }
      }
      if (!b.near) return
      if (kind === 1) {
        of(b, 'plain', () => {
          const lines = merchant(b.near.r)
          for (const seg of lines) for (let i = 1; i < seg.length; i++) b.rod([seg[i - 1][0] * 0.01, top + 0.0054, seg[i - 1][1] * 0.01], [seg[i][0] * 0.01, top + 0.0054, seg[i][1] * 0.01], 0.00048, tone(color, 0.4), 4)
        })
        b.near.tell('A signet ring has a mark cut in its face for sealing.')
      } else if (kind === 2) {
        of(b, 'plain', () => { for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.rod([s * 0.001, top + 0.0052, s * 0.0015 - 0.002 + i * 0.002], [-s * 0.002, top + 0.0046, s * 0.0015 - 0.002 + i * 0.002], 0.00035, tone(color, 0.45), 4) })
        b.near.tell('One ring is made as two clasped hands.')
      } else if (kind === 3 && b.near.some(0.7)) {
        of(b, 'plain', () => {
          for (let i = 0; i < 26; i++) { const a = -0.9 + i * 0.07; if (i % 6 !== 5) b.rod([-0.0012, 0.0272 * cos(a), 0.0272 * sin(a)], [0.0012, 0.0272 * cos(a + 0.028), 0.0272 * sin(a + 0.028)], 0.00035, tone(color, 0.45), 4) }
        })
        b.near.tell('A line of small lettering is cut round one plain ring.')
      }
    })
  }
}

// ---- loose stones

export function stoneTray(m) {
  const { b, box } = m
  const x0 = 0, seed = by(b.frame.elements[12], 1, b.frame.elements[14])
  box(0, 0.016, 0, 0.267, 0.033, 0.34, 0xbd8b3e, 'metal')
  box(0, 0.034, 0, 0.246, 0.009, 0.319, [0x5d1e2b, 0x1f2c25, 0x222335][floor(seed * 3)], 'cloth')
  // A string of pearls, none quite like the next.
  for (let i = 0; i < 26; i++) {
    const t = (i * TAU) / 26, s = 0.014 + 0.007 * by(i, 2, seed)
    of(b, 'glaze', () => b.ball(x0 + 0.082 * cos(t) + 0.006 * sin(t * 3), 0.0395 + s / 2, 0.11 * sin(t), s, s * (0.85 + 0.2 * by(i, 5, seed)), s, tone(0xd9d0c2, 0.9 + 0.14 * by(i, 7, seed)), null, 6))
  }
  const colors = [0x8d1c30, 0x0f6650, 0x24466e, 0x8d1c30, 0x5c2f62]
  for (let k = 0; k < 7; k++) {
    const X = 0.03 * sin(k * 2.4) + (k % 2 ? 0.008 : -0.006), Z = -0.072 + k * 0.024
    const s = 0.012 + 0.008 * by(k, 3, seed), color = colors[floor(by(k, 4, seed) * colors.length)], turn = by(k, 9, seed) * 3
    // Table cut: a flat top and sloping sides.
    b.cyl(X, 0.0385 + s * 0.35, Z, s * 0.55, s, s * 0.7, color, k % 3 ? 4 : 6, [0, turn, 0], 'metal')
    if (k % 3 === 0) b.cyl(X, 0.0385 + s * 0.12, Z, s * 1.12, s * 1.12, s * 0.24, gold, 6, [0, turn, 0], 'metal')
  }
  if (!b.near) return
  if (b.near.some(0.7)) {
    of(b, 'paper', () => {
      // A paper of small stones, turned open.
      for (const [k, [px, pz]] of [[-0.035, -0.015], [0.02, -0.02], [0.03, 0.03], [-0.025, 0.032]].entries()) b.face([0.072, 0.0395, 0.138], [0.072 + px, 0.0405 + (k % 2) * 0.003, 0.138 + pz], [0.072 + [0.02, 0.03, -0.025, -0.035][k], 0.0405 + ((k + 1) % 2) * 0.003, 0.138 + [-0.02, 0.03, 0.032, -0.015][k]], [0.072, 0.0395, 0.138], tone(0xd8ccab, 0.9 + k * 0.05), 'base')
    })
    of(b, 'metal', () => { for (let i = 0; i < 11; i++) b.cyl(0.072 + b.near.between(-0.016, 0.016), 0.0425, 0.138 + b.near.between(-0.014, 0.014), 0.0022, 0.0038, 0.003, 0x8d1c30, 6, [0, b.near.r() * 3, 0]) })
    b.near.tell('A folded paper of tiny red stones lies open at the corner.')
  }
  of(b, 'cord', () => tube(b, path(16, (t) => [-0.082 - 0.03 * sin(t * PI), 0.043 - 0.002 * t, 0.002 + 0.09 * t]), 0.0008, 0xb89a6a, 'base', 4))
  if (b.near.some(0.5)) {
    of(b, 'metal', () => {
      for (let i = 0; i < 14; i++) b.ball(-0.11 + 0.002 * (i % 2), 0.0395, -0.14 + i * 0.008, 0.004, 0.004, 0.004, gold)
    })
    b.near.tell('The tray has a row of small gilt beads along one side.')
  }
}

// ---- pewter

const tin = 0x9a9890
const pots = [
  { shape: [[0, 0.063, 0.6], [0.008, 0.066, 1.25], [0.02, 0.055, 0.8], [0.05, 0.057], [0.1, 0.053], [0.148, 0.05], [0.156, 0.054, 1.3], [0.155, 0.047, 0.8], [0.1, 0.046, 0.3], [0.04, 0, 0.2]], bands: [0.035, 0.118] },
  { shape: [[0, 0.05, 0.6], [0.006, 0.054, 1.25], [0.018, 0.05, 0.75], [0.045, 0.064], [0.075, 0.062], [0.112, 0.046, 0.8], [0.13, 0.045], [0.158, 0.052, 1.3], [0.156, 0.045, 0.8], [0.11, 0.04, 0.3], [0.05, 0, 0.2]], bands: [0.104] },
  { shape: [[0, 0.06, 0.6], [0.008, 0.063, 1.25], [0.018, 0.056, 0.75], [0.075, 0.05], [0.155, 0.055], [0.165, 0.058, 1.3], [0.163, 0.051, 0.8], [0.1, 0.045, 0.3], [0.04, 0, 0.2]], bands: [0.07, 0.082] },
]
// An ale pot, its foot at y.
export function pewterPot(b, x, y, z) {
  const k = by(x, y, z), form = pots[floor(k * pots.length)], lidded = by(x, y, z, 1) < 0.5, side = by(x, y, z, 2) < 0.5 ? -1 : 1
  const color = tone(tin, 0.9 + 0.2 * by(x, y, z, 3))
  const top = form.shape.reduce((m, p) => max(m, p[0]), 0), rim = wall(form.shape)(top)
  turned(b, x, y, z, form.shape, color, 'metal', b.near ? 24 : 10)
  const R = wall(form.shape)
  for (const h of form.bands) coat(b, x, y, z, R, h, h + 0.006, tone(color, 1.14), { skin: 'metal', off: 0.0012, nu: b.near ? 36 : 10, nv: 1 })
  const reach = R(top * 0.75) + 0.034
  strap(b, x, y, z, side, [[R(top * 0.85) - 0.003, top * 0.85], [reach + 0.012, top * 0.93], [reach, top * 0.32], [R(top * 0.2) - 0.003, top * 0.2]], 0.008, 0.0045, color, 'metal', { n: b.near ? 16 : 6, m: b.near ? 8 : 5 })
  if (lidded) {
    turned(b, x, y + top + 0.001, z, [[0, rim + 0.002, 0.8], [0.006, rim + 0.001, 1.3], [0.014, rim * 0.72, 0.8], [0.024, rim * 0.6], [0.03, rim * 0.18, 1.2], [0.032, 0, 1]], color, 'metal', b.near ? 24 : 10)
    // Hinged at the handle, with a thumbpiece to lift it.
    b.cyl(x + side * (rim + 0.008), y + top + 0.004, z, 0.0055, 0.0055, 0.022, tone(color, 0.85), 8, [PI / 2, 0, 0], 'metal')
    const t = floor(by(x, y, z, 4) * 3), tx = x + side * (rim + 0.01)
    b.rod([tx, y + top + 0.006, z], [tx + side * 0.004, y + top + 0.024, z], 0.0036, color, 6)
    if (t === 0) b.box(tx + side * 0.004, y + top + 0.031, z, 0.005, 0.016, 0.022, color, [0, 0, -side * 0.25], 'metal')
    else if (t === 1) b.ball(tx + side * 0.005, y + top + 0.029, z, 0.013, 0.013, 0.013, color, null, 7, 'metal')
    else for (const s of [-1, 1]) b.ball(tx + side * 0.005, y + top + 0.029, z + s * 0.0065, 0.012, 0.015, 0.011, color, null, 6, 'metal')
  }
  if (!b.near) return
  const open = !lidded
  if (open && b.near.some(0.55)) {
    // An inch of ale left in it.
    const h = top - 0.026
    of(b, 'glaze', () => b.cyl(x, y + h, z, R(h) - 0.005, R(h) - 0.005, 0.002, 0x6a3d17, 28))
    of(b, 'sugar', () => { for (let i = 0; i < 34; i++) { const a = b.near.between(-1.4, 1.4) + PI, d = (R(h) - 0.009) * b.near.between(0.62, 1); b.ball(x + sin(a) * d, y + h + 0.001, z + cos(a) * d, 0.006 + 0.005 * b.near.r(), 0.004, 0.006, 0xd8c9a0) } })
    b.near.tell('A little ale is left in the bottom, with froth round the side.')
  }
  if (b.near.some(0.6)) {
    // The touch: the maker's own small mark.
    const a = b.near.between(-0.5, 0.5), h = top * 0.82
    of(b, 'plain', () => {
      b.ball(...at(x, y, z, R, a, h, -0.0004), 0.012, 0.014, 0.0014, tone(color, 0.6), [0, a, 0])
      etch(b, x, y, z, R, a, h, [[[0, -0.5], [0.4, 0], [0, 0.5], [-0.4, 0], [0, -0.5]], [[0, -0.22], [0, 0.22]], [[-0.18, 0], [0.18, 0]]], 0.01, 0.0004, tone(color, 1.3), 'base', 0.0012)
    })
    b.near.tell('The maker’s touchmark is stamped near the lip.')
  }
  if (b.near.some(0.4)) {
    const a = b.near.between(-0.7, 0.7), h = top * b.near.between(0.3, 0.6)
    // A dent, seen as a shadowed hollow with a bright lower edge.
    b.ball(...at(x, y, z, R, a, h, -0.0022), 0.022, 0.017, 0.005, tone(color, 0.55), [0, a, 0.4], 8, 'metal')
    line(b, x, y, z, R, (t) => [a + ((t - 0.5) * 0.02) / R(h), h - 0.008 + 0.006 * (2 * t - 1) ** 2], 0.0009, tone(color, 1.35), 8, 'metal', 0.0004)
    b.near.tell('It has a dent in its side.')
  }
  if (b.near.some(0.35)) {
    of(b, 'plain', () => etch(b, x, y, z, R, side * -0.45, top * 0.55, merchant(b.near.r), 0.026, 0.0006, tone(color, 0.45)))
    b.near.tell('A house mark is scratched on the side, against thieves.')
  }
}
