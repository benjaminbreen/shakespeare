// Birds for the pot: hung by the feet, laid plucked on a board, or alive.
import { of, on } from '../../things/fine/details.js'
import { tube, path, ring } from '../shapes.js'
import { TAU, lin, dim, mix, clamp, noise, grain, white, spot, forms, model, stamp, limb, lump, coarser } from './kit.js'

const { sin, cos, abs, min, max, sqrt, floor, exp, round, PI } = Math

// ---- hung by the feet, the origin between them

const bodyRows = [[-0.14, 0], [-0.165, 0.38], [-0.21, 0.74], [-0.27, 0.96], [-0.33, 1], [-0.39, 0.88], [-0.44, 0.6], [-0.47, 0.3], [-0.48, 0]]
function bodyAt(s, y, a, out = 0) {
  let j = 1
  while (j < bodyRows.length - 1 && bodyRows[j][0] * s > y) j++
  const [y0, r0] = bodyRows[j - 1], [y1, r1] = bodyRows[j], r = r0 + (r1 - r0) * clamp((y0 * s - y) / ((y0 - y1) * s))
  return [(0.105 * s * r + out) * sin(a), y, (0.088 * s * r + out) * cos(a)]
}
const sizes = (goose) => {
  const s = goose ? 1.3 : 1, neck = goose ? 0.34 : 0.16
  return { s, neck, low: -0.46 * s - neck }
}
// A small feather lying on a surface: its root, its tip, and how broad.
function feather(part, root, tip, side, wide, tone) {
  part(2, 3, (u, v) => {
    const w = (u - 0.5) * wide * sin(PI * clamp(v * 0.82 + 0.14))
    const p = root.map((c, i) => c + (tip[i] - c) * v + side[i] * w)
    const shaft = u === 0.5
    return [p[0], p[1], p[2] + (shaft ? 0.0008 : 0), dim(white, (shaft ? 0.9 : tone) * (v > 0.9 ? 1.06 : 0.92 + 0.08 * v))]
  })
}
const birdShapes = forms((part, goose, plucked, fine) => {
  const { s, neck, low } = sizes(goose)
  part(fine ? 32 : 14, fine ? 30 : 8, (u, v) => {
    const y = bodyRows[0][0] * s + (bodyRows.at(-1)[0] - bodyRows[0][0]) * s * v, a = u * TAU
    let [x, , z] = bodyAt(s, y, a)
    let k = 1 + (plucked ? 0.07 : 0.16) * noise(x * 1.4, y * 1.4, z * 1.4) - 0.14 * max(0, -z / (0.09 * s))
    if (plucked && fine) {
      // The keel of the breast, and the pimples the quills left.
      const keel = exp(-((sin(a) * 5) ** 2)) * max(0, cos(a))
      x *= 1 - 0.05 * keel
      z *= 1 - 0.05 * keel
      k += 0.14 * (grain(x * 130, y * 130, z * 130) - 0.5)
    }
    return [x, y, z, dim(white, k)]
  })
  for (const d of [-1, 1]) {
    limb(part, [[d * 0.05 * s, -0.24 * s, 0], [d * 0.058 * s, -0.17 * s, 0.004], [d * 0.056 * s, -0.125 * s, 0]], [0.042 * s, 0.028 * s, 0.012 * s], fine ? 14 : 7, dim(white, 0.92))
    const wing = [[d * 0.07 * s, -0.445 * s, 0.01], [d * 0.107 * s, -0.385 * s, 0.012], [d * 0.118 * s, -0.3 * s, 0.006], [d * 0.109 * s, -0.22 * s, -0.012], [d * 0.085 * s, -0.14 * s, -0.035]]
    limb(part, wing, [0.012, 0.052 * s, 0.06 * s, 0.04 * s, 0.002], fine ? 16 : 8, (u, v) => dim(white, 0.9 + 0.08 * sin(u * TAU * 2 + v * 9)), 0.32)
    if (!plucked)
      // The flight feathers, row over row.
      for (const [at, wide, long] of [[-0.39, 0.048, 0.07], [-0.32, 0.056, 0.085], [-0.245, 0.042, 0.11]])
        part(fine ? 20 : 10, fine ? 4 : 2, (u, v) => {
          const w = u * 2 - 1, notch = round(u * (fine ? 20 : 10)) % (fine ? 4 : 2)
          const tip = v * long * s * (1 + (fine ? [0.1, -0.02, -0.28, -0.02][notch] : notch ? -0.28 : 0.08))
          const y = at * s + tip + 0.018 * s * w * w
          return [d * (0.126 - 0.02 * w * w - 0.016 * v * (at > -0.3 ? 1.6 : 0.5)) * s, y, w * wide * s + 0.004, dim(white, (v < 0.4 ? 0.62 + v : 1.02 - 0.56 * (v - 0.5)) * (notch === 2 ? 0.7 : 1))]
        })
  }
  part(fine ? 24 : 10, fine ? 4 : 2, (u, v) => {
    const w = u * 2 - 1, spread = 0.02 + v * (plucked ? 0.014 : 0.06), notch = round(u * (fine ? 24 : 10)) % 2
    const y = -0.165 * s + v * s * (plucked ? 0.04 : 0.085) * (1 - 0.3 * w * w) * (notch ? 0.82 : 1)
    return [w * spread * s, y, -0.035 * s - 0.02 * v * s + 0.012 * w * w, dim(white, (0.95 - 0.25 * v) * (fine && notch ? 0.8 : 1))]
  })
  limb(part, [[0, -0.43 * s, 0], [0, -0.47 * s - neck * 0.25, -0.006], [0, -0.46 * s - neck * 0.6, 0], [0.008, low + 0.015, 0.018], [0.018, low - 0.02, 0.035]],
    [0.044 * s, 0.025 * s, 0.018 * s, 0.019 * s, 0.022 * s], fine ? 16 : 9, (u, v) => dim(white, 0.94 + 0.08 * sin(v * 20)))
  lump(part, [0.02, low - 0.033, 0.043], [0.028 * s, 0.033 * s, 0.033 * s], fine ? 18 : 10, fine ? 12 : 6, white)
})
// Small feathers in overlapping rows over breast and neck, the tips upwards
// as it hangs.
const plumes = forms((part, goose) => {
  const { s } = sizes(goose)
  for (let row = 0; row < 9; row++) {
    const y = (-0.455 + row * 0.029) * s, many = 13 + (row > 1 && row < 7 ? 2 : 0)
    for (let i = 0; i < many; i++) {
      const a = -1.75 + (3.5 * (i + (row % 2) * 0.5)) / many, k = sin(row * 12.3 + i * 7.1)
      const root = bodyAt(s, y, a, 0.0015), tip = bodyAt(s, y + (0.064 + 0.016 * k) * s, a + 0.06 * k, 0.0046)
      feather(part, root, tip, [cos(a), 0, -sin(a)], 0.017 * s, 1 + 0.1 * k)
    }
  }
})
const trims = forms((part, goose, plucked, fine) => {
  const { s, low } = sizes(goose)
  const leg = lin(goose ? 0xc4722a : 0xb3934e), beak = lin(goose ? 0xd08130 : 0xbfa268), red = lin(0x8c2a20)
  for (const d of [-1, 1]) {
    const pts = [[d * 0.056 * s, -0.135 * s, 0], [d * 0.046 * s, -0.075 * s, 0.002], [d * 0.033, -0.012, 0.002], [d * 0.036, 0.006, 0.004]]
    const radii = [0.012 * s, 0.009 * s, 0.009 * s, 0.006]
    if (!fine) limb(part, pts, radii, 6, leg)
    else {
      // Scaled shanks: a ridge for each scale.
      const many = [], wide = []
      for (let i = 0; i <= 24; i++) {
        const t = (i / 24) * 3, j = min(2, floor(t)), q = t - j
        many.push(pts[j].map((c, k) => c + (pts[j + 1][k] - c) * q))
        wide.push((radii[j] + (radii[j + 1] - radii[j]) * q) * (i % 2 ? 1.14 : 0.95))
      }
      limb(part, many, wide, 10, (u, v) => dim(leg, round(v * 26) % 2 ? 1.14 : 0.8))
    }
    for (const [tx, tz] of [[-0.02, 0.03], [0.006, 0.042], [0.028, 0.02]]) {
      limb(part, [[d * 0.034, -0.008, 0.002], [d * 0.034 + tx * 0.6 * s, 0.006, tz * 0.6 * s], [d * 0.034 + tx * s, -0.004, tz * s]], [0.006, 0.0045, 0.0022], fine ? 8 : 4, leg)
      if (fine) limb(part, [[d * 0.034 + tx * s, -0.004, tz * s], [d * 0.034 + tx * 1.25 * s, -0.011, tz * 1.25 * s]], [0.0024, 0.0004], 6, lin(0x4a3418))
    }
    // The eye is shut: a pale lid with a dark line.
    lump(part, [0.02 + d * 0.026 * s, low - 0.03, 0.05], [0.0048, 0.0048, 0.0048], fine ? 12 : 6, fine ? 8 : 4, lin(0x8a7a62))
    lump(part, [0.02 + d * 0.0285 * s, low - 0.031, 0.052], [0.0045, 0.001, 0.0048], 8, 4, lin(0x1c120c))
  }
  limb(part, Array.from({ length: 13 }, (_, i) => [0.048 * cos(i / 12 * TAU), -0.028 + 0.004 * sin(i), 0.016 * sin(i / 12 * TAU)]), Array(13).fill(0.0045), fine ? 8 : 4, lin(0x9a7444))
  limb(part, [[0, -0.028, 0], [0, 0.015, 0], [0, 0.052, 0]], [0.0045, 0.0045, 0.0045], fine ? 8 : 4, lin(0x9a7444))
  const bill = goose ? 0.066 : 0.042
  limb(part, [[0.022, low - 0.044, 0.062], [0.024, low - 0.06, 0.068 + bill * 0.45], [0.025, low - 0.072, 0.068 + bill]], [(goose ? 0.018 : 0.012), (goose ? 0.012 : 0.006), 0.001], fine ? 14 : 7, beak, goose ? 1 : 0.8)
  if (goose) return
  part(fine ? 20 : 10, 1, (u, v) => {
    const a = 0.25 + u * 1.9, tooth = round(u * (fine ? 20 : 10)) % (fine ? 4 : 2) ? (fine ? 0.8 : 0.5) : (fine ? 0.35 : 1)
    const r = 0.031 + v * 0.02 * tooth * sin(PI * (0.1 + 0.8 * u))
    return [0.021, low - 0.033 + r * sin(a), 0.043 + r * cos(a) * 1.05, red]
  })
  for (const d of [-1, 1]) lump(part, [0.022 + d * 0.008, low - 0.078, 0.064], [0.006, 0.02, 0.011], 7, 5, red)
})
export function hungBird(b, x, y, z, color, goose, plucked, turn) {
  const g = goose ? 1 : 0, p = plucked ? 1 : 0, fine = b.near ? 1 : 0
  stamp(b, birdShapes(g, p, fine), x, y, z, { color, turn })
  stamp(b, trims(g, p, fine), x, y, z, { turn })
  const n = b.near
  if (!n) return
  const { s, neck, low } = sizes(goose)
  if (!plucked) stamp(b, plumes(g), x, y, z, { color, turn })
  b.local(x, y, z, turn || 0, () => {
    n.tell(plucked ? 'It has been plucked, and the skin is pimpled where the quills were.' : 'The feathers lie in overlapping rows down the breast.')
    if (!goose && !plucked && n.some(0.4)) {
      const at = -0.46 * s - neck * 0.55
      of(b, 'feather', () => ring(b, 0, at, -0.002, 0.0185, 0.0055, 0xd8d0bc, 'base', 16, true))
      n.tell('A pale ring of feathers goes round its neck.')
    }
    if (n.some(0.35)) {
      // A feather come loose, caught on the string.
      of(b, 'feather', () => {
        b.ball(0.05, -0.05, 0.016, 0.014, 0.055, 0.003, color, [0, 0.3, 0.9])
        b.rod([0.03, -0.035, 0.016], [0.07, -0.065, 0.017], 0.0007, 0x8a7a62, 4)
      })
      n.tell('A loose feather has caught on the cord.')
    }
    if (goose && n.some(0.4)) {
      // A price chalked on a split of wood tied to one foot.
      of(b, 'wood', () => b.box(-0.07, -0.085, 0.022, 0.032, 0.046, 0.004, 0xc8a870, [0, 0, 0.12]))
      b.rod([-0.066, -0.063, 0.022], [-0.04, -0.03, 0.012], 0.0009, 0x9a7444, 4)
      for (let i = 0; i < 4; i++) b.rod([-0.081 + i * 0.0068, -0.074, 0.0246], [-0.0806 + i * 0.0068, -0.097, 0.0246], 0.0011, 0xeeeadc, 4)
      n.tell('A tally of strokes is chalked on a slip of wood tied by one foot.')
    }
  })
}

// ---- laid plucked on a board, the legs drawn towards +z

const dressed = forms((part, form, fine) => {
  const shadeAt = (x, y, z) => dim(white, 0.82 + 3 * max(0, y) + 0.08 * noise(x * 1.5, y, z * 1.5) + (fine ? 0.13 * (grain(x * 140, y * 140, z * 140) - 0.5) : 0))
  const long = form === 'long' ? 1.12 : 1, broad = form === 'long' ? 0.92 : 1
  part(fine ? 40 : 16, fine ? 30 : 10, (u, v) => {
    const a = u * TAU, r = sin(PI * v) ** 0.65 * (1.06 - 0.22 * v)
    const up = max(0, cos(a)), x = 0.1 * broad * r * sin(a), y = 0.066 * r * cos(a) * (cos(a) > 0 ? 1.12 : 1), z = (-0.14 + 0.27 * v) * long
    return [x, 0.068 + y - 0.008 * exp(-((sin(a) * 4) ** 2)) * up * r, z, shadeAt(x, y, z)]
  })
  for (const d of [-1, 1]) {
    const crease = (u, v) => dim(white, 0.95 - (fine ? 0.14 * exp(-(((v - 0.62) / 0.035) ** 2)) : 0))
    limb(part, [[d * 0.05, 0.075, 0.02], [d * 0.08, 0.085, 0.072], [d * 0.066, 0.095, 0.122], [d * 0.04, 0.088, 0.17], [d * 0.033, 0.084, 0.19]], [0.015, 0.038, 0.026, 0.012, 0.009], fine ? 18 : 8, crease)
    limb(part, [[d * 0.033, 0.084, 0.188], [d * 0.026, 0.078, 0.225], [d * 0.022, 0.068, 0.24]], [0.008, 0.007, 0], fine ? 10 : 6, [0.8, 0.62, 0.3])
    limb(part, [[d * 0.07, 0.078, -0.1], [d * 0.104, 0.07, -0.05], [d * 0.108, 0.055, 0.005], [d * 0.088, 0.048, 0.045]], [0.012, 0.024, 0.016, 0.003], fine ? 14 : 7, dim(white, 0.9), 0.7)
  }
  limb(part, [[0, 0.06, -0.125], [0, 0.04, -0.162], [0.02, 0.022, -0.182]], [0.032, 0.018, 0.012], fine ? 12 : 7, dim(white, 0.9))
})
export function layBird(b, x, y, z, color, turn) {
  const form = spot(b, x, y, z) < 0.5 ? 'long' : 'round'
  stamp(b, dressed(form, b.near ? 1 : 0), x, y, z, { color, turn })
  const n = b.near
  if (!n) return
  b.local(x, y, z, turn, () => {
    if (n.some(0.75)) {
      // Trussed: a skewer through the thighs, thread round the legs.
      b.rod([-0.125, 0.074, 0.07], [0.125, 0.078, 0.07], 0.003, 0xa88a58, 6, 0.0012)
      of(b, 'cord', () => { for (const d of [0, 0.006]) tube(b, path(24, (t) => [0.043 * cos(t * TAU), 0.083 + 0.0125 * sin(t * TAU), 0.186 + d]), 0.0019, 0xb09460) })
      n.tell('It is trussed with a wooden skewer and thread.')
    }
    if (n.some(0.3)) {
      for (let i = 0; i < 5; i++) of(b, 'feather', () => b.rod([0.015 + i * 0.008, 0.028, -0.18], [0.02 + i * 0.016, 0.014 + 0.004 * i, -0.215 - 0.004 * (i % 2)], 0.0018, 0xd8d0bc, 4, 0.0004))
      n.tell('A few tail feathers were left on.')
    }
  })
}

// ---- alive, sitting, facing +z

const hens = forms((part, fine) => {
  lump(part, [0, 0.1, -0.01], [0.085, 0.085, 0.12], fine ? 24 : 12, fine ? 16 : 8, (x, y, z) => dim(white, 0.9 + 1.4 * y + 0.12 * noise(x, y, z)), {
    bump: (x, y, z) => (z < 0 ? max(0, y) * -z * 18 : 0),
  })
  limb(part, [[0, 0.13, 0.06], [0, 0.19, 0.095], [0, 0.232, 0.108]], [0.05, 0.03, 0.026], fine ? 16 : 8, white)
  lump(part, [0, 0.24, 0.112], [0.027, 0.028, 0.032], fine ? 16 : 8, fine ? 10 : 5, white)
  part(fine ? 16 : 8, fine ? 4 : 2, (u, v) => {
    const w = u * 2 - 1, spread = v * 0.045, notch = fine && round(u * 16) % 2
    return [w * spread, 0.14 + v * 0.11 * (1 - 0.3 * w * w) * (notch ? 0.86 : 1), -0.1 - v * 0.045, dim(white, (0.85 - 0.25 * v) * (notch ? 0.8 : 1))]
  })
})
const henPlumes = model((part) => {
  const on = (p, a, out) => [(0.085 + out) * cos(p) * sin(a), 0.1 + (0.085 + out) * sin(p), -0.01 + (0.12 + out) * cos(p) * cos(a)]
  // Over the back and sides, each row laid towards the tail.
  for (let row = 0; row < 6; row++) {
    const p = -0.45 + row * 0.33
    for (let i = 0; i < 18; i++) {
      const a = ((i + (row % 2) * 0.5) / 18) * TAU, k = sin(row * 9.7 + i * 4.3)
      if (row > 4 && i % 2) continue
      const da = a < PI ? 0.42 : -0.42
      if (abs(cos(a)) > 0.99) continue
      feather(part, on(p, a, 0.001), on(p - 0.1, a + da * 1.2, 0.004), [0, 1, 0], 0.019, 1 + 0.1 * k)
    }
  }
  // The hackles round the neck.
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU
    feather(part, [0.028 * sin(a), 0.215, 0.103 + 0.028 * cos(a)], [0.054 * sin(a), 0.157 - 0.006 * (i % 2), 0.072 + 0.054 * cos(a)], [cos(a), 0, -sin(a)], 0.018, 1.1 - 0.2 * (i % 2))
  }
})
const henTrim = forms((part, fine) => {
  limb(part, [[0, 0.238, 0.14], [0, 0.23, 0.158], [0, 0.222, 0.17]], [0.01, 0.005, 0.0004], fine ? 10 : 6, lin(0xbf9a58))
  part(fine ? 20 : 8, 1, (u, v) => [0, 0.262 + v * (round(u * (fine ? 20 : 8)) % (fine ? 4 : 2) ? (fine ? 0.02 : 0.026) : 0.008), 0.088 + 0.048 * u, lin(0x8c2a20)])
  lump(part, [0, 0.212, 0.138], [0.006, 0.013, 0.007], 6, 4, lin(0x8c2a20))
  for (const d of [-1, 1]) {
    // A ring of bare skin, the yellow eye and its black.
    if (fine) lump(part, [d * 0.0245, 0.247, 0.123], [0.0028, 0.0078, 0.0078], 12, 8, lin(0xa8503a))
    lump(part, [d * 0.026, 0.247, 0.124], [0.0045, 0.0055, 0.0055], fine ? 12 : 6, fine ? 8 : 4, fine ? lin(0xd8941c) : lin(0x1c120c))
    if (fine) lump(part, [d * 0.0295, 0.247, 0.125], [0.0016, 0.0028, 0.0028], 10, 6, lin(0x0c0806))
  }
})
export function sittingHen(b, x, y, z, color, turn) {
  coarser(b, 0.45, () => {
    const fine = b.near ? 1 : 0
    stamp(b, hens(fine), x, y, z, { color, turn })
    stamp(b, henTrim(fine), x, y, z, { turn })
    const n = b.near
    if (!n) return
    stamp(b, henPlumes, x, y, z, { color, turn })
    n.tell('A red comb and a ringed eye show on each hen.')
    b.local(x, y, z, turn, () => {
      if (n.some(0.35)) {
        of(b, 'bone', () => b.ball(0.085, 0.022, 0.07, 0.036, 0.036, 0.048, 0xe2cfa8, [0, 0.8, PI / 2]))
        n.tell('One hen has laid an egg in the straw.')
      }
    })
  })
}
