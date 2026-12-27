// Fish, as they lie on a slab or hang in the smoke. Each is built one metre
// long, lying on its side with the head to +z, the back to -x and the upper
// flank to +y, and stamped at its own length.
import { of, on, fly } from '../../things/fine/details.js'
import { tube, path } from '../shapes.js'
import { TAU, lin, dim, mix, clamp, noise, grain, spot, forms, stamp, lump, limb, coarser } from './kit.js'

const { sin, cos, abs, min, max, sqrt, hypot, floor, exp, PI } = Math

// Along the fish from tail (0) to snout (1): half its depth and half its
// thickness.
const kinds = {
  herring: { len: 0.34, w: [0.022, 0.05, 0.096, 0.115, 0.108, 0.075, 0.008], h: 0.42, back: 0x2f4a54, flank: 0xa9bcc0, belly: 0xe9ebe0 },
  whiting: { len: 0.42, w: [0.018, 0.038, 0.085, 0.118, 0.125, 0.088, 0.012], h: 0.48, back: 0x6d6648, flank: 0xbcbcae, belly: 0xebe8da },
  cod: { len: 0.48, w: [0.028, 0.045, 0.1, 0.14, 0.16, 0.128, 0.03], h: 0.52, back: 0x55481f, flank: 0x9a8c58, belly: 0xe6dfc6 },
  mackerel: { len: 0.36, w: [0.016, 0.04, 0.092, 0.11, 0.1, 0.068, 0.006], h: 0.56, back: 0x1c4a44, flank: 0x86a8a8, belly: 0xe8eae2 },
  plaice: { len: 0.38, w: [0.04, 0.13, 0.27, 0.31, 0.27, 0.16, 0.03], h: 0.11, back: 0x5c5030, flank: 0x776a40, belly: 0x776a40 },
  eel: { len: 0.55, w: [0.004, 0.022, 0.034, 0.038, 0.038, 0.034, 0.01], h: 0.85, back: 0x2c3020, flank: 0x4c4a2a, belly: 0xbcae70 },
  red: { len: 0.4, w: [0.02, 0.042, 0.082, 0.1, 0.098, 0.07, 0.008], h: 0.4, back: 0x5a2a0c, flank: 0xb0671e, belly: 0xd69a42 },
}
const ends = [0, 0.1, 0.27, 0.47, 0.66, 0.83, 1]
const Z = (t) => -0.4 + 0.9 * t
function halfWidth(kind, t) {
  const { w } = kinds[kind]
  let j = 1
  while (j < ends.length - 1 && ends[j] < t) j++
  const u = clamp((t - ends[j - 1]) / (ends[j] - ends[j - 1])), k = u * u * (3 - 2 * u) * 0.5 + u * 0.5
  return w[j - 1] + (w[j] - w[j - 1]) * k
}
const thick = (kind, t) => halfWidth(kind, t) * kinds[kind].h * (t > 0.85 ? 1 - (t - 0.85) * 1.2 : 1)
// An eel lies in an S.
const bend = (kind, t) => (kind === 'eel' ? 0.11 * sin(t * PI * 2.6 + 0.6) * (1 - 0.5 * t) : 0)
// The upper skin, at `s` from the back (-1) to the belly (1).
const top = (kind, t, s, out = 0) => [bend(kind, t) + halfWidth(kind, t) * s, thick(kind, t) * sqrt(max(0, 1 - s * s)) + out, Z(t)]
const spots = [[0.2, -0.3, 0.028], [0.27, 0.5, 0.022], [0.38, -0.66, 0.026], [0.44, 0.14, 0.033], [0.52, 0.7, 0.024], [0.57, -0.28, 0.022], [0.66, 0.36, 0.03], [0.71, -0.6, 0.024]]
function hide(kind, t, s, y, fine) {
  const k = kinds[kind], back = lin(k.back), flank = lin(k.flank), belly = lin(k.belly)
  const x = halfWidth(kind, t) * s, z = Z(t)
  if (kind === 'plaice') {
    let c = mix(back, flank, grain(x * 22, z * 22, 1))
    // Dull orange spots in the skin, few and no two of a shape.
    if (fine && y > -0.3)
      for (const [t0, s0, r] of spots) {
        const d = hypot(x - halfWidth(kind, t0) * s0, z - Z(t0)) / r
        c = mix(c, lin(0x96541c), (1.15 - d + 0.7 * (grain(x * 90, z * 90, 7) - 0.5)) * 3)
      }
    return y < -0.4 ? lin(0xd8d2bc) : dim(c, 0.9 + 0.25 * grain(x * 60, z * 60, 3))
  }
  let c = s < -0.3 ? mix(back, flank, (s + 0.5) * 2.2) : mix(flank, belly, (s - 0.05) * 2)
  if (kind === 'mackerel') c = mix(c, lin(0x0a1c1a), s < 0.02 && t > 0.1 && t < 0.78 ? (sin(t * 62 + sin(s * 11) * 1.8) > 0.35 ? 0.9 : 0) : 0)
  if (kind === 'cod') {
    if (s < 0.2 && grain(x * 40, z * 40, 2) > 0.56) c = dim(c, 0.55)
    c = mix(c, lin(0xe8e2c8), exp(-(((s + 0.14 - 0.24 * exp(-(((t - 0.66) / 0.17) ** 2))) / 0.05) ** 2)))
  }
  if (kind === 'whiting') c = mix(c, lin(0x8a7440), exp(-(((s + 0.2) / 0.05) ** 2)))
  if (fine) {
    // Scales, row on row.
    const row = t * 62, col = s * 11 + (floor(row) % 2) * 0.5
    if (kind !== 'eel' && t < 0.74) c = dim(c, 0.9 + 0.22 * clamp((row % 1) * 1.5 - abs((col % 1 + 1) % 1 - 0.5)))
    c = dim(c, 1 + (kind === 'red' ? 0.3 : 0.1) * noise(x * 14, z * 9, 2))
  }
  return c
}
const bodies = forms((part, kind, fine, gill = 0) => {
  const k = kinds[kind], eel = kind === 'eel', flat = kind === 'plaice'
  const fin = dim(mix(lin(k.flank), lin(k.back), 0.55), 0.95), pale = mix(lin(k.flank), lin(k.belly), 0.3)
  part(fine ? (flat ? 76 : 36) : 6, fine ? (flat ? 76 : 48) : 6, (u, v) => {
    const a = u * TAU, t = v
    const s = sin(a), up = cos(a)
    let x = bend(kind, t) + halfWidth(kind, t) * s, y = thick(kind, t) * up
    if (fine && kind === 'red') y += 0.0035 * noise(x * 9, t * 40, 1) * (up > 0 ? 1 : 0)
    return [x, v === 0 || v === 1 ? 0 : y, Z(t), hide(kind, t, s, up, fine)]
  })
  // A fin: a thin fan from a short root, a few rays in it, and the board
  // showing through at its edge.
  const thin = lin(0x6e5a44)
  const fan = (root0, root1, tip0, tip1, y, color = fin, mid) => part(fine ? 12 : 2, fine ? 5 : 1, (u, v) => {
    const a = [root0[0] + (root1[0] - root0[0]) * u, root0[1] + (root1[1] - root0[1]) * u]
    const c = [tip0[0] + (tip1[0] - tip0[0]) * u, tip0[1] + (tip1[1] - tip0[1]) * u]
    if (mid) (c[0] += (mid[0] - (tip0[0] + tip1[0]) / 2) * (1 - abs(u * 2 - 1))), (c[1] += (mid[1] - (tip0[1] + tip1[1]) / 2) * (1 - abs(u * 2 - 1)))
    const ray = fine ? (round2(u * 12) % 3 ? 0.97 : 1.1) : 1
    return [a[0] + (c[0] - a[0]) * v, y * (1 - 0.7 * v), a[1] + (c[1] - a[1]) * v, dim(mix(color, thin, v * v * 0.8), ray)]
  })
  const edge = (t, s) => bend(kind, t) + halfWidth(kind, t) * s
  if (!fine && flat) return lump(part, [-0.03, thick(kind, 0.85), Z(0.85)], [0.03, 0.01, 0.03], 5, 2, lin(0x14100c))
  if (!eel) {
    // The tail, forked or round.
    const wide = flat ? 0.085 : 0.11, x0 = edge(0.03, 0)
    fan([x0 - 0.022, -0.385], [x0 + 0.022, -0.385], [x0 - wide, -0.53], [x0 + wide, -0.53], 0.008, fin, [x0, kind === 'cod' || flat ? -0.54 : -0.45])
  }
  if (flat) {
    for (const side of [-1, 1]) {
      part(fine ? 36 : 8, 2, (u, v) => {
        const t = 0.08 + 0.76 * u, out = 1 + v * 0.13 * sin(PI * clamp(u, 0.05, 0.95))
        return [edge(t, side * 0.96 * out), 0.004 - v * 0.002, Z(t) - v * 0.02, dim(mix(fin, thin, v * v * 0.8), fine && round2(u * 36) % 3 === 0 ? 1.12 : 0.97)]
      })
    }
  } else if (eel) {
    part(fine ? 40 : 10, 1, (u, v) => {
      const t = 0.02 + 0.6 * u
      return [edge(t, -0.9) - v * 0.01 * sin(PI * clamp(u, 0.04, 0.96)), 0.006, Z(t), dim(fin, 1 - 0.1 * v)]
    })
  } else {
    const dorsal = kind === 'cod' || kind === 'whiting' ? [[0.2, 0.34], [0.39, 0.53], [0.58, 0.72]] : kind === 'mackerel' ? [[0.3, 0.38], [0.6, 0.72]] : [[0.45, 0.62]]
    // Laid back along the body.
    for (const [t0, t1] of dorsal) fan([edge(t0, -0.85), Z(t0)], [edge(t1, -0.85), Z(t1)], [edge(t0, -1) - 0.004, Z(t0) - 0.055], [edge(t1, -1) - 0.02, Z(t1) - 0.075], 0.01)
    fan([edge(0.22, 0.85), Z(0.22)], [edge(0.36, 0.85), Z(0.36)], [edge(0.18, 1) + 0.002, Z(0.18) - 0.03], [edge(0.33, 1) + 0.018, Z(0.33) - 0.075], 0.008, pale)
  }
  // In the street there is only an eye besides.
  if (!fine) {
    const [x, y, z] = top(kind, eel ? 0.93 : 0.86, flat ? -0.3 : -0.2)
    lump(part, [x, y, z], [0.02, 0.01, 0.02], 5, 2, lin(0x14100c))
    return
  }
  // The breast fin lies back along the flank behind the gill.
  const pt = 0.69, px = edge(pt, 0.22), py = thick(kind, pt) * 0.98
  fan([px - 0.006, Z(pt)], [px + 0.008, Z(pt) - 0.006], [px - 0.002, Z(pt) - 0.085], [px + 0.028, Z(pt) - 0.08], py + 0.003, pale)
  // The edge of the gill cover: from the top of the head down behind the eye
  // and forward under the throat, darker than the skin about it.
  const plate = [[0.8, -0.8], [0.762, -0.5], [0.742, -0.12], [0.745, 0.24], [0.764, 0.54], [0.8, 0.76], [0.855, 0.9]]
  const along = (out, back = 0) => plate.map(([t, s]) => top(kind, t - back, s, out))
  if (!flat && !eel) {
    // Now and then it gapes, and a little red shows.
    if (gill) limb(part, along(0.0002, 0.008).slice(1, 5), [0.0003, 0.0022, 0.0022, 0.0003], 5, lin(0x6b1f1c))
    const shade = (u, v) => dim(hide(kind, 0.75, v * 1.7 - 0.8, 1, false), 0.4)
    limb(part, along(0.0012), [0.0007, 0.0024, 0.0033, 0.0034, 0.003, 0.0021, 0.0007], 6, shade)
  }
  // The eye, sunk nearly flush: a dull ring and a clouded dark pupil.
  const big = eel ? 0.007 : flat ? 0.013 : kind === 'cod' ? 0.018 : 0.0165
  const ring = lin(kind === 'red' ? 0x8a6420 : kind === 'cod' || flat || eel ? 0x8c7838 : 0x8a918c)
  const eyes = flat ? [[0.84, -0.4], [0.86, 0.1]] : [[eel ? 0.93 : 0.875, -0.22]]
  for (const [t, s] of eyes) {
    const [x, y, z] = top(kind, t, s, flat ? 0.004 : 0)
    lump(part, [x, y - big * 0.12, z], [big, big * 0.3, big], fine ? 16 : 7, fine ? 6 : 3, ring)
    lump(part, [x, y + big * 0.05, z + big * 0.06], [big * 0.74, big * 0.2, big * 0.74], fine ? 14 : 6, fine ? 5 : 3, (px, py) => mix(lin(0x0e1012), lin(0x4a5458), py / big * 2.5))
  }
  // A short mouth at the snout.
  limb(part, [top(kind, 0.998, 0.05, 0.001), top(kind, 0.978, 0.32, 0.001), top(kind, 0.962, 0.5, 0.0005)], [0.0006, 0.0016, 0.0005], 5, dim(lin(k.back), 0.5))
  if (kind === 'cod') limb(part, [top(kind, 0.93, 0.8), [edge(0.93, 1) + 0.025, 0.006, Z(0.93) + 0.004], [edge(0.93, 1) + 0.045, 0.003, Z(0.93) - 0.014]], [0.0026, 0.0015, 0.0004], 5, dim(lin(k.flank), 0.6))
})
const round2 = Math.round
const words = {
  herring: 'Three herrings are strung through the gills on a stick.',
  whiting: 'This is a whiting, silver with a sandy back.',
  cod: 'A cod, with a short beard under its chin and a pale line down its side.',
  mackerel: 'A mackerel, barred with dark wavy lines.',
  plaice: 'A plaice, flat, with orange spots on its upper side.',
  eel: 'An eel lies doubled on itself.',
}
function one(b, kind, x, y, z, turn, len, color, k) {
  stamp(b, bodies(kind, b.near ? 1 : 0, b.near && spot(b, x, y, z, 5) < 0.33 ? 1 : 0), x, y, z, { turn, size: len, color, k })
}
function catchOf(b, kind, len, color, k) {
  const n = b.near
  if (kind === 'herring') {
    const L = len * 0.7
    for (let i = -1; i <= 1; i++) coarser(b, 0.5, () => one(b, 'herring', i * L * 0.235, i ? 0 : 0.002, -0.004 * abs(i), 0.05 * i, L * (1 - 0.04 * abs(i)), color, k))
    const z = L * Z(0.8)
    b.rod([-L * 0.44, 0.012, z + 0.004], [L * 0.44, 0.012, z - 0.002], 0.0045, 0x9a7a48, 6)
  } else one(b, kind, 0, 0, 0, 0, len, color, k)
  if (!n) return
  n.tell(words[kind])
  if (kind !== 'herring' && n.some(0.35)) {
    // A strip of green rush put through the gill to carry it home.
    const t = 0.76, p = (s, up) => { const q = top(kind, t, s, up); return q.map((v) => v * len) }
    tube(b, [p(-0.6, 0.004), p(0.1, 0.01), p(0.9, 0.006), [p(1, 0)[0] + 0.022, -0.004, p(1, 0)[2] - 0.028], [p(1, 0)[0] + 0.05, -0.006, p(1, 0)[2] - 0.012]], 0.0022, 0x6e7a34)
    n.tell('A green rush is threaded through its gill.')
  }
  // Scales come off on the board.
  of(b, 'glaze', () => {
    for (let i = 0; i < 14; i++) b.ball(n.between(-0.5, 0.5) * len * 0.5, -thick(kind, 0.5) * len * 0.8, n.between(-0.45, 0.45) * len, 0.0042, 0.0007, 0.0042, 0xc8d4d0, [0, n.r() * 6, 0])
  })
  if (n.level === 1 && n.some(0.1)) {
    const [x, y, z] = top(kind, 0.45, 0.2)
    on(b, [x * len, y * len + 0.001, z * len], [0, 1, 0], n.r() * 6, () => fly(b))
    n.tell('A fly has settled on it.')
  }
}
const pickKind = (h) => ['herring', 'whiting', 'cod', 'mackerel', 'plaice', 'whiting', 'herring', 'mackerel', 'plaice', 'eel'][floor(h * 10)]

// A fish on the slab of a shop, about 0.45 long, its middle at the origin.
export function slabFish(b) {
  const kind = pickKind(spot(b, 0, 0, 0))
  const len = kinds[kind].len * 1.05
  // Its underside rests on the slab, 0.04 below the origin.
  b.local(0, -0.041 + thick(kind, 0.47) * len * (kind === 'herring' ? 0.7 : 1), 0.02, 0, () => catchOf(b, kind, len, 0xffffff, 1))
}
// A red herring, hung by the tail. Its root is at z = -0.212.
export function redHerring(b) {
  const h = spot(b, 0, 0, 0)
  one(b, 'red', 0, 0, 0.012, 0, 0.45 * (0.94 + 0.1 * h), 0xffffff, 0.85 + 0.3 * spot(b, 0, 0, 0, 1))
  const n = b.near
  if (!n) return
  n.tell('The smoke has turned it gold and brown, and wrinkled the skin.')
  // Twine round the root of the tail.
  of(b, 'cord', () => { for (let i = 0; i < 3; i++) tube(b, path(14, (t) => [0.012 * cos(t * TAU), 0.007 * sin(t * TAU), -0.175 - i * 0.006]), 0.0014, 0xb89a62) })
}
// A fish on a market board, `len` long, lying at angle `a`. Most on a stall
// are of one sort.
export function marketFish(b, x, y, z, a, len, color) {
  const stall = pickKind(spot(b, 0, 0, 0, 2)), kind = spot(b, x, y, z) < 0.3 ? pickKind(spot(b, x, y, z, 1)) : stall
  const k = 0.9 + 0.25 * ((color & 255) / 190 - 0.5)
  b.local(x, y, z, a, () => coarser(b, 0.6, () => catchOf(b, kind, len * kinds[kind].len / 0.4, 0xffffff, k)))
}

// ---- skate

// The outline of one wing: how far out it reaches at each place along.
// A rounded diamond: full sides, and the wing tips blunt.
const span = (t) => max(0, 1 - abs(t < 0.55 ? (t - 0.55) / 0.55 : (t - 0.55) / 0.45) ** 1.35) ** 0.85
// The upper skin of a skate at `t` from its tail end and `s` across.
function skateAt(t, s) {
  const wide = 0.018 + 0.235 * span(t)
  // Thick along the middle, thinning to nothing at the edge of the wings.
  const body = max(0, 1 - abs(s) ** 1.3) ** 1.7 * sin(PI * clamp(t * 0.84 + 0.1))
  return [wide * s, 0.003 + 0.068 * body, -0.19 + 0.42 * t]
}
const skates = forms((part, fine) => {
  const top = lin(0x6e5a3a), dark = lin(0x3e2e1c), pale = lin(0xc8bc9c), thorn = lin(0xd8ceac)
  const at = skateAt
  part(fine ? 48 : 10, fine ? 40 : 10, (u, v) => {
    const s = u * 2 - 1, [x, y, z] = at(v, s)
    let c = mix(top, dark, grain(x * 30, z * 30, 1) - 0.3)
    c = mix(c, pale, (grain(x * 55, z * 55, 5) - 0.68) * 3)
    c = mix(c, pale, (abs(s) - 0.86) * 4)
    return [x, y, z, fine ? dim(c, 0.85 + 0.3 * grain(x * 140, z * 140, 2)) : c]
  })
  // The white underside, round the same outline.
  part(fine ? 24 : 8, fine ? 32 : 8, (u, v) => {
    const [x, , z] = at(v, 1 - u * 2)
    return [x, 0.0015, z, dim(pale, 0.7)]
  })
  // The tail, thin, with its thorns.
  limb(part, [[0, 0.018, -0.17], [0.006, 0.012, -0.25], [0.02, 0.01, -0.33], [0.045, 0.008, -0.4]], [0.022, 0.012, 0.008, 0.002], fine ? 12 : 5, mix(top, dark, 0.3))
  const prick = (x, y, z, s) => limb(part, [[x, y, z], [x, y + s, z - s * 0.8]], [s * 0.55, 0.0003], 5, thorn)
  for (let i = 0; i < (fine ? 12 : 4); i++) {
    const t = 0.12 + i * (fine ? 0.045 : 0.13)
    prick(0, at(t, 0)[1] - 0.001, at(t, 0)[2], 0.009)
  }
  for (const [x, y, z] of [[0.006, 0.022, -0.24], [0.016, 0.018, -0.3], [0.03, 0.016, -0.355]]) prick(x, y, z, 0.008)
  // Eyes, and the holes it breathes by behind them.
  for (const d of [-1, 1]) {
    const [, y, z] = at(0.76, d * 0.22), x = d * 0.026
    lump(part, [x, y + 0.002, z], [0.012, 0.008, 0.014], fine ? 14 : 6, 4, mix(top, pale, 0.4))
    lump(part, [x + d * 0.002, y + 0.008, z + 0.003], [0.0055, 0.004, 0.0065], 8, 4, lin(0x14100a))
    lump(part, [x * 1.15, y - 0.001, z - 0.02], [0.0036, 0.002, 0.006], 8, 4, lin(0x3a2c1a))
  }
})
export function skate(b, x, y, z, turn) {
  stamp(b, skates(b.near ? 1 : 0), x, y, z, { turn })
  const n = b.near
  if (!n) return
  n.tell('Thorns run down its back and along the tail.')
}
