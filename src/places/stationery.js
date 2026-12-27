// The stationer's and scrivener's goods: quires, pens, inkhorns, bonds, the
// writing slope, a folded letter and a shop book. Paper was made by hand, so
// its edges are uneven. No watermark is drawn, as it would not show. Metres.
import { grid, tube, path, tone, ring, soft, tipped } from './shapes.js'
import { turned } from './turnery.js'
import { disc } from './wheelwork.js'
import { by } from './silver.js'
import { of, merchant, strokes, on, tally, stitches } from '../things/fine/details.js'

const { sin, cos, abs, max, min, floor, ceil, round, hypot, PI } = Math
const TAU = PI * 2
const paper = 0xd8ccab, hemp = 0xbc9763, oak = 0x7d5434, brass = 0xbd8b3e, ink = 0x2b221d
// Brown-red for the most part, and a dark green.
const waxes = [0x4e1c14, 0x481a12, 0x401d13, 0x22301f]

// ---- writing

// A line of hand or print, `wide` across. `put` turns a place [across, down]
// into one on the sheet. Words are broken strokes, each drawn face by face.
export function script(b, put, wide, rand, { high = 0.0035, thick = 0.00055, color = ink, print = false, lift = [0, 0, 0] } = {}) {
  const at = (u, v) => { const p = put(u, v); return [p[0] + lift[0], p[1] + lift[1], p[2] + lift[2]] }
  let u = 0
  while (u < wide - 0.004) {
    const word = min(wide - u, 0.005 + 0.011 * rand()), steps = max(2, round(word / (print ? 0.0022 : 0.0018)))
    let last = [u, high * (rand() - 0.5)]
    for (let i = 1; i <= steps; i++) {
      const tall = print ? (i % 2 ? 0.5 : -0.5) * high : (i % 2 ? 0.45 : -0.45) * high * (rand() < 0.14 ? 2.6 : 1)
      const next = [u + (word * i) / steps + (print ? 0 : 0.0006), tall]
      b.face(at(last[0], last[1]), at(last[0] + thick, last[1]), at(next[0] + thick, next[1]), at(next[0], next[1]), color, 'base')
      last = next
    }
    u += word + 0.0022 + 0.0015 * rand()
  }
}
// A sheet lying flat whose edges are uneven as the mould left them. Drawn in
// strips, since a pile has many.
function leaf(b, x, y, z, w, d, color, seed, turn = 0) {
  const ca = cos(turn), sa = sin(turn), rough = (t, k) => 0.0017 * sin(t * 37 + seed + k) + 0.0011 * sin(t * 91 + seed * 2 + k)
  const at = (u, front) => {
    const X = (u - 0.5) * w + rough(u, 3) * (u === 1 ? 1 : 0), Z = (front ? d / 2 + rough(u, 2) : -d / 2 + rough(u, 1))
    return [x + X * ca + Z * sa, y, z - X * sa + Z * ca]
  }
  for (let i = 0; i < 16; i++) b.face(at(i / 16, true), at((i + 1) / 16, true), at((i + 1) / 16, false), at(i / 16, false), color, 'base')
}

// ---- quires

// A pile of unbound sheets, each quire a little askew. Printed ones carry two
// columns. Paper for writing on is blank.
export function quires(c, x, y, z, w, d, h, printed) {
  const { b, r } = c
  const n = max(2, ceil(h / 0.012)), t = h / n
  let X = x, Z = z, turn = 0, color = paper
  for (let i = 0; i < n; i++) {
    X = x + (r() - 0.5) * 0.014
    Z = z + (r() - 0.5) * 0.012
    color = tone(paper, 0.86 + 0.2 * r())
    turn = (r() - 0.5) * 0.09
    if (!b.near) {
      b.box(X, y + t * (i + 0.5), Z, w, t * 0.84, d, color, [0, turn, 0])
      continue
    }
    // Each quire is folded in half, one sheet within another.
    b.local(X, y + t * i, Z, turn, () => {
      tube(b, [[-w / 2, t * 0.46, -d / 2], [-w / 2, t * 0.46, d / 2]], t * 0.42, tone(color, 0.97), 'base', 8)
      for (let k = 0; k < 4; k++) leaf(b, b.near.between(-0.0015, 0.0015), t * (0.05 + 0.265 * k), b.near.between(-0.0012, 0.0012), w - 0.001 * k, d - 0.001 * k, tone(color, k % 2 ? 0.93 : 1.03), i * 5 + k)
    })
  }
  const top = y + h + (b.near ? -t * 0.1 : 0.0005)
  if (printed) {
    if (!b.near) for (let v = -d / 2 + 0.03; v < d / 2 - 0.02; v += 0.019) for (const s of [-1, 1]) b.box(X + s * w * 0.21, top, Z + v, w * 0.34, 0.0008, 0.0046, 0x5c5143)
    else b.local(X, top + 0.0003, Z, turn, () => {
      of(b, 'plain', () => {
        script(b, (u, v) => [-w * 0.3 + u, 0, -d / 2 + 0.02 + v], w * 0.6, b.near.r, { high: 0.009, thick: 0.0014, print: true })
        for (const s of [-1, 1]) for (let v = -d / 2 + 0.04; v < d / 2 - 0.022; v += 0.0105) script(b, (u, q) => [(s < 0 ? -w * 0.42 : w * 0.05) + u, 0, v + q], w * 0.37, b.near.r, { print: true })
        // A block of ornament where the text begins.
        for (let i = 0; i < 4; i++) b.box(-w * 0.39 + (i % 2) * 0.008, 0, -d / 2 + 0.042 + floor(i / 2) * 0.008, 0.0065, 0.0004, 0.0065, ink, [0, PI / 4, 0])
      })
    })
  }
  if (!b.near) return
  b.near.tell(printed ? 'The folded sheets are printed in two columns and left unbound.' : 'Each quire is folded once, and its edges are left rough.')
  b.local(X, top, Z, turn, () => {
    if (b.near.some(0.45)) {
      of(b, 'cord', () => {
        tube(b, [[-w / 2 - t * 0.4, 0.0015, 0.01], [w / 2 + 0.001, 0.0015, 0.008], [w / 2 + 0.0015, -h, 0.008]], 0.0011, hemp, 'base', 4)
        tube(b, [[0.012, 0.0022, -d / 2 - 0.001], [0.015, 0.0022, d / 2 + 0.001], [0.015, -h, d / 2 + 0.0015]], 0.0011, hemp, 'base', 4)
        for (const s of [-1, 1]) tube(b, path(12, (q) => [0.014 + s * 0.012 * sin(q * PI), 0.003 + 0.002 * sin(q * PI), 0.009 + 0.006 * sin(q * TAU)]), 0.0009, hemp, 'base', 4)
      })
      b.near.tell('The pile is tied across with twine.')
    } else if (b.near.some(0.4)) {
      of(b, 'plain', () => strokes(b, tally(3 + floor(b.near.r() * 6)).map((l) => l.map(([u, v]) => [u + w * 14, v + d * 17])), { size: 0.022, thick: 0.0011, high: 0.0005, color: 0x6a3a28 }))
      b.near.tell('A count is scored in the corner of the top sheet.')
    }
  })
}

// ---- pens and ink

// A goose feather from its point at (x, y, z) to its tip: a long narrow blade,
// gently curved, broader on one side. Some are stripped and cut, some not yet.
export function goose(c, x, y, z, u, v, w) {
  const { b } = c, long = hypot(u - x, v - y, w - z), bend = 0.045 * long
  const run = [u - x, v - y], len = hypot(...run) || 1, side = [run[1] / len, -run[0] / len]
  const span = (a, q, t) => a + (q - a) * t
  // The curve lies flat, in the plane of the blade.
  const at = (t) => [span(x, u, t) + side[0] * bend * sin(PI * t), span(y, v, t) + side[1] * bend * sin(PI * t), span(z, w, t)]
  const form = floor(by(x, v, z) * 3), from = [0.36, 0.2, 0.62][form]
  const shade = [0xece6d6, 0xd9d3c4, 0xc7c0b2][floor(by(x, v, z, 1) * 3)]
  tube(b, path(9, at), (t) => 0.0024 * (1 - 0.78 * t), 0xe3d8b4, 'base', 5, (a, t) => (t < 0.05 ? 0.35 : 1))
  for (const k of [-1, 1]) grid(b, 2, 16, (s, t) => {
    const q = from + (1 - from) * t, p = at(min(1, q))
    // Rounded to a point, and widest above the middle.
    const full = sin(PI * min(1, 0.05 + 0.95 * t ** 0.85)) ** 0.5
    const out = s * (k > 0 ? 0.012 : 0.0058) * full, back = s * 0.012 * full
    return [p[0] + k * side[0] * out + (run[0] / len) * back, p[1] + k * side[1] * out + (run[1] / len) * back, p[2] + 0.0006]
  }, shade, 'base', { shade: (s) => 1 - 0.12 * s })
  if (!b.near) return
  // Fine lines of the barbs.
  of(b, 'plain', () => {
    for (const k of [-1, 1]) for (let i = 1; i < 12; i++) {
      const t = i / 14, q = from + (1 - from) * t, p = at(q), out = (k > 0 ? 0.012 : 0.0058) * sin(PI * min(1, 0.05 + 0.95 * t ** 0.85)) ** 0.5 * 0.85
      const to = [p[0] + (k * side[0] + run[0] / len) * out, p[1] + (k * side[1] + run[1] / len) * out, p[2] + 0.001]
      b.face([p[0], p[1], p[2] + 0.001], [p[0] + (run[0] / len) * 0.0006, p[1] + (run[1] / len) * 0.0006, p[2] + 0.001], to, to, tone(shade, 0.8), 'base')
    }
  })
  if (form === 1) return
  // The cut point, split, and black with ink.
  of(b, 'glaze', () => b.rod(at(0.001), at(0.05), 0.0027, 0x1a1210, 6, 0.0025))
  if (b.near.some(0.4)) {
    for (let i = 0; i < 5; i++) {
      const t = from - 0.03 - i * 0.035
      if (t > 0.1) { const m = at(t), s = i % 2 ? 1 : -1; b.rod(m, [m[0] + side[0] * s * 0.004 + (run[0] / len) * 0.005, m[1] + side[1] * s * 0.004 + (run[1] / len) * 0.005, m[2] + 0.001], 0.00045, shade, 3) }
    }
    b.near.tell('The barbs are stripped from the lower shaft, leaving small stubs.')
  }
}

// An inkhorn: one curved ox horn, its point let into a wooden block.
export function inkhorn(c, x, y, z) {
  const { b, r } = c
  const slight = r() < 0.6, horn = [0x3b3128, 0x6b5136, 0x8a7450][floor(r() * 3)]
  const tall = slight ? 0.098 : 0.082, lean = slight ? 0.026 : 0.038
  // t runs from the mouth down to the point, which is inside the block.
  const curve = (t) => [x - lean * sin((1 - t) * 1.75), y + 0.012 + (tall - 0.012) * (1 - t), z]
  const thick = (t) => 0.0205 * (1 - t) ** 0.75 + 0.0022
  const mouth = curve(0)
  b.box(x, y + 0.009, z, slight ? 0.084 : 0.062, 0.018, slight ? 0.056 : 0.048, oak, null, 'wood')
  disc(b, x, y + 0.022, z, 0.0105, 0.0135, 0.01, tone(oak, 0.82), 16, null, 'wood')
  of(b, 'bone', () => tube(b, path(16, curve), thick, horn, 'glaze', 12, (u, v) => 0.82 + 0.3 * v + 0.05 * sin(u * 37)))
  // The brass rim follows the lie of the mouth.
  const near0 = curve(0.04), way = [mouth[0] - near0[0], mouth[1] - near0[1]], l = hypot(...way), up = [way[0] / l, way[1] / l, 0]
  on(b, mouth, up, 0, () => {
    disc(b, 0, -0.001, 0, 0.0235, 0.0232, 0.011, brass, 24)
    disc(b, 0, 0.0052, 0, 0.0165, 0.0165, 0.002, 0x140f0c, 20, null, 'glaze')
    if (b.near) of(b, 'metal', () => { for (let i = 0; i < 8; i++) b.ball(sin(i * TAU / 8) * 0.0228, -0.001, cos(i * TAU / 8) * 0.0228, 0.0032, 0.0032, 0.0032, 0xe0b060) })
  })
  // The stopper lies by it, on a short thong tied round the rim.
  const stop = [x + 0.03, y + 0.008, z + 0.036]
  of(b, 'wood', () => disc(b, stop[0], stop[1], stop[2], 0.009, 0.0115, 0.016, 0x8a6238, 16, null, 'wood'))
  of(b, 'leather', () => {
    const tie = [mouth[0] + 0.0228, mouth[1] - 0.003, z]
    tube(b, path(16, (t) => [tie[0] + (stop[0] - tie[0]) * t + 0.008 * sin(t * PI), stop[1] + 0.008 + (tie[1] - stop[1] - 0.008) * (1 - t) ** 2.2, tie[2] + (stop[2] - tie[2]) * t]), 0.0016, 0x4a3020, 'base', 4)
  })
  if (!b.near) return
  b.near.tell('The horn stands with its point in a block, the stopper beside it.')
  if (b.near.some(0.55)) {
    of(b, 'glaze', () => {
      for (let i = 0; i < 6; i++) { const t = 0.05 + i * 0.07, p = curve(t); b.ball(p[0] + 0.002, p[1], p[2] + thick(t), 0.0045 - i * 0.0004, 0.008, 0.0015, 0x14100e) }
      b.ball(x + 0.02, y + 0.0182, z + 0.016, 0.016, 0.0008, 0.011, 0x14100e, [0, 0.6, 0])
    })
    b.near.tell('Ink has run down the side and made a blot.')
  }
}

// A round of sealing wax lying on y = 0, its edge squeezed out unevenly, with
// a device pressed in the middle. About 25 mm across and 6 mm thick.
function waxSeal(b, color, seed, rad = 0.0125, high = 0.006) {
  const profile = [[1.0, 0], [1.04, 0.45], [0.92, 0.82], [0.78, 1], [0.66, 0.9], [0.6, 0.66], [0, 0.66]]
  const edge = (a, q) => 1 + q * (0.09 * sin(a * 3 + seed) + 0.055 * sin(a * 5 + seed * 2) + 0.03 * sin(a * 11))
  of(b, 'wax', () => grid(b, 30, profile.length - 1, (u, v) => {
    const a = u * TAU, [q, h] = profile[Math.round(v * (profile.length - 1))], k = rad * q * edge(a, q > 0.7 ? 1 : 0)
    return [sin(a) * k, high * h, cos(a) * k]
  }, color, 'base', { round: true }))
  const Y = high * 0.66 + 0.0003, k = rad * 0.4, device = floor(seed) % 3
  const bar = (a, d) => of(b, 'wax', () => b.rod([a[0] * k, Y, a[1] * k], [d[0] * k, Y, d[1] * k], rad * 0.07, tone(color, 1.25), 5))
  if (device === 0) bar([-1, 0], [1, 0]), bar([0, -1], [0, 1])
  else if (device === 1) for (let i = 0; i < 6; i++) bar([0, 0], [sin(i * TAU / 6), cos(i * TAU / 6)])
  else bar([-0.7, 0.8], [0, -0.9]), bar([0, -0.9], [0.7, 0.8]), bar([-0.4, 0.2], [0.4, 0.2])
}

// A pot with a pierced top, for the sand that dries the ink.
export function pounce(c, x, y, z) {
  const { b } = c
  of(b, 'wood', () => turned(b, x, y, z, [[0, 0.03, 0.6], [0.008, 0.033, 1.2], [0.03, 0.019, 0.8], [0.052, 0.028], [0.06, 0.03, 1.3], [0.056, 0.024, 0.6], [0.052, 0, 0.8]], 0x9d6030, 'glaze', 12))
  for (let i = 0; i < 7; i++) b.cyl(x + (i ? 0.012 * sin(i * TAU / 6) : 0), y + 0.0535, z + (i ? 0.012 * cos(i * TAU / 6) : 0), 0.0022, 0.0022, 0.0012, 0x17100a, 6)
  if (!b.near) return
  of(b, 'grain', () => { for (let i = 0; i < 40; i++) { const a = b.near.r() * TAU, q = 0.034 + 0.016 * b.near.r(); b.ball(x + sin(a) * q, y + 0.001, z + cos(a) * q, 0.0022, 0.0016, 0.0022, tone(0xcdb78a, b.near.between(0.8, 1.2))) } })
  b.near.tell('A little sand is spilt round the sand box.')
}

// ---- bonds

export function parchmentBond(c, x, y, z, turn, lay) {
  const { b, r } = c
  const w = 0.08 + 0.03 * r(), h = 0.1 + 0.05 * r()
  const col = tone(paper, 0.88 + 0.17 * r()), wax = waxes[floor(r() * waxes.length)], two = r() < 0.3
  const tags = two ? [-0.022, 0.024] : [0.012]
  const teeth = 3 + floor(r() * 2), amp = 0.0024 + 0.0014 * r()
  const seed = r() * 6
  b.local(x, y, z, turn, () => {
    // Lying down, or facing out from the foot of its tag.
    const sealAt = (X, Y, Z, up, k) => {
      if (!b.near) return b.cyl(X, Y + (up ? 0.003 : 0), Z, 0.0125, 0.0132, 0.006, wax, 10, up ? null : [PI / 2, 0, 0])
      on(b, [X, Y, up ? Z : Z - 0.003], up ? [0, 1, 0] : [0, 0, 1], 0.3 * k, () => waxSeal(b, wax, seed + k * 2))
    }
    const strip = tone(col, 0.86)
    if (lay) {
      soft(b, 0, 0.008, 0, w, 0.016, h, col, 'base', { e1: 0.4, e2: 0.12, n: 8, m: 2 })
      // Each tag comes out of the fold, goes over the edge and lies on the
      // table, with its seal resting at the end of it.
      tags.forEach((s, k) => {
        const run = [[h * 0.36, 0.0168], [h * 0.5 + 0.001, 0.0168], [h * 0.5 + 0.006, 0.012], [h * 0.5 + 0.009, 0.002], [h * 0.5 + 0.03, 0.0012]]
        for (let i = 1; i < run.length; i++) b.face([s - 0.0065, run[i][1], run[i][0]], [s + 0.0065, run[i][1], run[i][0]], [s + 0.0065, run[i - 1][1], run[i - 1][0]], [s - 0.0065, run[i - 1][1], run[i - 1][0]], strip, 'base')
        sealAt(s, 0.0006, h * 0.5 + 0.036, true, k)
      })
      if (!b.near) return
      // The last fold, with the indented edge showing on top.
      indented(b, (u, v) => [(u - 0.5) * w * 0.96, 0.0172 + 0.0006 * v, -h * 0.46 + v * h * 0.4], teeth, amp, tone(col, 1.05))
      of(b, 'plain', () => {
        script(b, (u, v) => [-w * 0.36 + u, 0.0182, -h * 0.02 + v], w * 0.72, b.near.r)
        script(b, (u, v) => [-w * 0.3 + u, 0.0182, h * 0.1 + v], w * 0.5, b.near.r)
      })
    } else {
      // Hung by a thread, the written face out.
      const top = -0.018, belly = (u, v) => 0.006 + 0.004 * sin(v * PI) * (u - 0.5)
      indented(b, (u, v) => [(u - 0.5) * w, top - v * h, belly(u, v)], teeth, amp, col)
      if (!b.near) for (let i = 0; i < 4; i++) b.box(-0.004, -0.044 - i * 0.017, 0.0078, w * 0.66, 0.0035, 0.001, 0x6a5e4e)
      else of(b, 'plain', () => {
        script(b, (u, v) => [-w * 0.42 + u, top - 0.02 - v, belly(u / w + 0.08, 0.15) + 0.0006], w * 0.84, b.near.r, { high: 0.008, thick: 0.0012 })
        for (let k = 1; 0.026 + k * 0.0095 < h - 0.012; k++) script(b, (u, v) => [-w * 0.42 + u, top - 0.026 - k * 0.0095 - v, belly(u / w + 0.08, (0.026 + k * 0.0095) / h) + 0.0006], w * (0.6 + 0.24 * b.near.r()), b.near.r)
      })
      // The tag passes through a slit in the folded foot and hangs from it.
      tags.forEach((s, k) => {
        const foot = top - h, Z = belly(s / w + 0.5, 1)
        b.box(s, foot - 0.014, Z, 0.012, 0.052, 0.0016, strip)
        b.box(s, foot + 0.012, Z + 0.0012, 0.015, 0.0022, 0.0008, tone(col, 0.5))
        sealAt(s, foot - 0.048, Z, false, k)
      })
      b.rod([0, 0.004, 0], [0, -0.022, 0], 0.0025, hemp, 3)
    }
    if (!b.near) return
    if (b.near.some(0.6)) b.near.tell('One edge is cut in a wavy line, to be matched with its other half.')
    b.near.tell(two ? 'Two seals hang from it, one for each party.' : 'The seal is on a strip of parchment, not on the sheet itself.')
  })
}
// A sheet whose upper edge is indented. place(u, v) has v from the top.
function indented(b, place, teeth, amp, color) {
  grid(b, 72, 4, (u, v) => {
    const p = place(u, v), bite = (1 - v) ** 4 * amp * sin(u * teeth * TAU)
    const q = place(u, min(1, v + 0.1)), d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], len = hypot(...d) || 1
    return p.map((s, i) => s + (d[i] / len) * bite)
  }, color, 'base')
}

// ---- the writing slope

export function writingSlope(c, x, z, w, d) {
  const { b, r } = c
  const y = c.low, hb = 0.13, hf = 0.045
  const a = [x - w / 2, x + w / 2]
  const wood = [0x8a5b36, 0x6e4a2e, 0x9c6e42][floor(r() * 3)], form = floor(r() * 3)
  b.face([a[0], y + hf, z + d / 2], [a[1], y + hf, z + d / 2], [a[1], y + hb, z - d / 2], [a[0], y + hb, z - d / 2], wood, 'wood')
  b.face([a[0], y, z + d / 2], [a[1], y, z + d / 2], [a[1], y + hf, z + d / 2], [a[0], y + hf, z + d / 2], wood, 'wood')
  b.face([a[0], y, z - d / 2], [a[1], y, z - d / 2], [a[1], y + hb, z - d / 2], [a[0], y + hb, z - d / 2], wood, 'wood')
  for (const u of a) b.face([u, y, z + d / 2], [u, y, z - d / 2], [u, y + hb, z - d / 2], [u, y + hf, z + d / 2], tone(wood, 0.8), 'wood')
  // A moulding about the front, or lines of a paler and a darker wood.
  if (form === 1) for (const [py, h] of [[0.005, 0.01], [hf - 0.004, 0.008]]) b.box(x, y + py, z + d / 2 + 0.002, w + 0.008, h, 0.006, tone(wood, 1.15), null, 'wood')
  if (form === 2) for (const [py, col] of [[0.012, 0xc9a56c], [0.031, 0x2e1f16]]) b.box(x, y + py, z + d / 2 + 0.0006, w - 0.03, 0.0035, 0.001, col, null, 'wood')
  const tilt = Math.atan2(hb - hf, d)
  tipped(b, x, y + (hf + hb) / 2 + 0.004, z, tilt, 0, 0, () => {
    const W = w * 0.6, D = d * 0.72
    if (!b.near) {
      b.box(0, 0, 0, W, 0.003, D, paper)
      for (let v = -D / 2 + 0.03; v < D / 2 - 0.06; v += 0.019) b.box(0, 0.002, v, W * (r() < 0.25 ? 0.5 : 0.74), 0.0008, 0.0046, 0x5c5143)
    } else {
      leaf(b, 0, 0.0016, 0, W, D, paper, 3)
      of(b, 'plain', () => {
        const lines = 7 + floor(b.near.r() * 8)
        for (let i = 0; i < lines; i++) script(b, (u, v) => [-W * 0.4 + u, 0.0021, -D / 2 + 0.022 + i * 0.0115 + v], W * (i === lines - 1 ? 0.35 : 0.8), b.near.r)
      })
      b.near.tell('A letter lies on it, written part of the way down.')
    }
    b.box(0, 0.006, d / 2 - 0.012, w, 0.014, 0.014, wood, null, 'wood')
    goose(c, w * 0.1, 0.008, d * 0.2, w * 0.42, 0.03, -d * 0.2)
    if (!b.near) return
    // Ink that has been spilt on the lid.
    of(b, 'glaze', () => {
      const X = -w * 0.39, Z = b.near.between(-0.04, 0.06)
      b.ball(X, -0.002, Z, 0.024, 0.0012, 0.018, 0x1e1613, [0, 0.7, 0])
      for (let i = 0; i < 12; i++) b.ball(X + b.near.between(-0.03, 0.03), -0.0018, Z + b.near.between(-0.035, 0.035), 0.004 * b.near.r() + 0.0015, 0.0008, 0.004, 0x1e1613)
    })
    b.near.tell('Old ink blots stain the lid beside the paper.')
  })
  if (!b.near) return
  // The lock and its plate, and nails at the corners.
  of(b, 'iron', () => {
    b.box(x, y + hf - 0.015, z + d / 2 + 0.0016, 0.03, 0.022, 0.002, 0x3c3835)
    b.box(x, y + hf - 0.017, z + d / 2 + 0.003, 0.0035, 0.009, 0.001, 0x0c0908)
    b.ball(x, y + hf - 0.012, z + d / 2 + 0.003, 0.006, 0.006, 0.001, 0x0c0908)
    for (const u of [-1, 1]) for (const v of [0.01, hf - 0.008]) b.ball(x + u * (w / 2 - 0.012), y + v, z + d / 2 + 0.001, 0.0065, 0.0065, 0.004, 0x55504a)
  })
}

// ---- the shop book

// A strap and buckle, blind lines on the board and a marker. Drawn in the
// book's own frame: w across, h thick, d deep, the fore-edge to +z.
export function ledgerFittings(b, w, h, d) {
  const hide = 0x4a2e1c, X = -w * 0.12
  b.box(X, h + 0.0022, d * 0.18, 0.022, 0.0028, d * 0.66, hide)
  b.box(X, h / 2, d / 2 + 0.0015, 0.022, h + 0.008, 0.003, hide)
  b.box(X, h * 0.46, d / 2 + 0.004, 0.03, 0.018, 0.003, brass, null, 'metal')
  b.box(w * 0.14, h * 0.62, d / 2 + 0.012, 0.009, 0.0016, 0.03, 0x8a2a22, [0.35, 0.15, 0])
  if (!b.near) return
  b.box(X, h * 0.46, d / 2 + 0.0058, 0.019, 0.009, 0.001, hide)
  b.rod([X - 0.012, h * 0.46, d / 2 + 0.006], [X + 0.012, h * 0.46, d / 2 + 0.006], 0.0012, 0xd9a84e, 6)
  of(b, 'plain', () => {
    const Y = h + 0.0006, deep = 0x3a2316
    for (const k of [0.008, 0.016]) {
      for (const s of [-1, 1]) {
        b.box(0, Y, s * (d / 2 - k), w - k * 2, 0.0004, 0.0012, deep)
        b.box(s * (w / 2 - k), Y, 0, 0.0012, 0.0004, d - k * 2, deep)
      }
    }
    for (const s of [-1, 1]) b.box(w * 0.14, Y, 0, 0.0012, 0.0004, hypot(w * 0.5, d * 0.6), deep, [0, s * Math.atan2(w * 0.5, d * 0.6), 0])
  })
  stitches(b, [[X - 0.008, h + 0.004, -d * 0.12], [X - 0.008, h + 0.004, d * 0.49]], { color: 0xc9b58c })
  stitches(b, [[X + 0.008, h + 0.004, -d * 0.12], [X + 0.008, h + 0.004, d * 0.49]], { color: 0xc9b58c })
  b.near.tell('The book is shut with a strap and brass buckle, over a ruled board.')
  b.near.tell('A red strip of cloth marks the place.')
}

// ---- a letter

// Folded into itself and sealed, lying flat on y = 0.
export function foldedLetter(b, x, y, z, turn) {
  b.local(x, y, z, turn, () => {
    const w = 0.15, d = 0.092, col = 0xf0d9a8
    b.box(0, 0.004, 0, w, 0.008, d, col, null, 'base')
    // The two ends turned in, to a point under the seal.
    for (const s of [-1, 1]) b.face([s * w / 2, 0.0083, -d / 2], [s * w / 2, 0.0083, d / 2], [s * 0.004, 0.0093, 0.003], [s * 0.004, 0.0093, -0.003], tone(col, s < 0 ? 0.92 : 1.06), 'base')
    if (!b.near) {
      b.cyl(0, 0.0105, 0, 0.0125, 0.0132, 0.004, waxes[0], 10)
      return
    }
    of(b, 'cord', () => {
      tube(b, path(16, (t) => [-w / 2 - 0.001 + (w + 0.002) * t, 0.0098 + 0.0006 * sin(t * PI), 0.004 * sin(t * 5)]), 0.0011, 0x2f6a58, 'base', 4)
      for (const k of [-1, 1]) tube(b, path(8, (t) => [w / 2 + 0.002 + 0.022 * t, 0.0098 - 0.0088 * min(1, t * 2), k * 0.012 * t]), 0.0008, 0x2f6a58, 'base', 3)
    })
    on(b, [0, 0.0087, 0], [0, 1, 0], 0.4, () => waxSeal(b, waxes[0], b.near.r() * 6, 0.0125, 0.004))
    of(b, 'plain', () => {
      script(b, (u, v) => [-w * 0.33 + u, 0.0095, d * 0.31 + v], w * 0.62, b.near.r, { high: 0.0075, thick: 0.001 })
      script(b, (u, v) => [-w * 0.16 + u, 0.0095, d * 0.43 + v], w * 0.34, b.near.r, { high: 0.005 })
    })
    b.near.tell('It is addressed by hand, and tied through with green silk under the seal.')
  })
}
