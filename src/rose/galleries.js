import * as T from 'three'
import { Frame, dark, black, oak, plank, green, yellow, red, lime, mul, profile } from './fabric.js'
import { at, dist, mix, tiers, deck, gBay, ground, along, col } from './plan.js'
import { rng } from '../motion.js'
const { sin, cos, PI } = Math
// Lower access follows the two parallel brick walls at the west.
export function steps(b, plan) {
  for (const [idx, d] of plan.doors.entries()) {
    const n = idx ? 8 : 7,
      h = ground(...d.up)
    const point = (t) => d.cut(mix(d.up, d.loc, t))
    for (let j = 0; j < n; j++) {
      const y = h + ((deck - h) * (j + 1)) / n,
        [a, c] = point(j / n),
        [l, r] = point((j + 1) / n)
      b.face(
        at(a, y),
        at(c, y),
        at(r, y),
        at(l, y),
        idx && j === 0 ? 0x9a9488 : mul(plank, 1 + 0.11 * sin(j * 4)),
      )
      b.wall(a, c, y - (deck - h) / n, y, oak, 'wood')
      b.bar(a, c, y - 0.022, 0.05, 0.057, idx && j === 0 ? 0xaeaaa2 : 0xb48155)
      for (const [u, v] of [
        [a, l],
        [c, r],
      ])
        b.wall(u, v, 0, y - 0.01, 0xe0cdc0, 'brick')
    }
    for (let s = 0; s < 2; s++) {
      const a = point(0.025)[s],
        c = point(1)[s]
      b.beam(at(a, h + 0.14), at(c, deck + 0.04), 0.12, 0.107, oak)
      b.post(c, 0, deck + 0.98, 0.16, oak)
      if (idx) {
        b.post(a, h, h + 0.84, 0.085, oak)
        b.beam(at(a, h + 0.78), at(c, deck + 0.77), 0.083, 0.083, plank)
        b.bar(c, d.cut(d.end)[s], 0.72, 1.21, 0.17, 0x995342)
      }
    }
  }
}
export function turn(b, p, y, c = plank) {
  // Dimensions of the damaged oak turning, London Museum SBH88[281]<96>.
  b.lathe(
    p[0],
    y,
    p[1],
    [
      [0, 0.014],
      [0.024, 0.014],
      [0.024, 0.025],
      [0.051, 0.024],
      [0.063, 0.03],
      [0.084, 0.028],
      [0.106, 0.017],
      [0.198, 0.014],
      [0.284, 0.029],
      [0.303, 0.03],
      [0.326, 0.021],
      [0.365, 0.016],
      [0.38, 0.024],
      [0.416, 0.024],
      [0.416, 0.014],
      [0.435, 0.014],
    ],
    c,
    8,
  )
}
function bench(b, plan, i, j, u, y, row) {
  const a = plan.point(i, 0.075, u),
    c = plan.point(i, 0.925, u)
  const seatY = y + 0.43
  b.bar(a, c, seatY - 0.035, 0.07, 0.275, mul(plank, 1 + row * 0.036))
  b.bar(a, c, seatY - 0.099, 0.067, 0.15, oak)
  for (const t of [0.09, 0.91]) {
    const p = mix(a, c, t)
    b.post(p, y, seatY - 0.05, 0.115, oak)
    b.beam(
      at(mix(a, c, t), y + 0.11),
      at(mix(a, c, t < 0.5 ? t + 0.085 : t - 0.085), y + 0.373),
      0.06,
      0.062,
      dark,
    )
  }
  plan.benches.push({ a, b: c, y, tier: j, bay: i })
}
function passage(b, p, q, y, h, c) {
  b.bar(p, q, y + 0.062, 0.125, 0.18, dark)
  b.bar(p, q, h - 0.16, 0.32, 0.186, oak)
  b.wall(p, q, y + 0.045, h - 0.1, c, 'plaster', [0.62, 0.67, 0.81, 0.78])
}
function wall(b, plan, i, j) {
  const p = plan.outer[i],
    q = plan.outer[(i + 1) % 15],
    y = tiers[j],
    h = tiers[j + 1],
    w = dist(p, q),
    entry = i === 8 && j === 0,
    rear = i === 0 && j === 0
  const frame = (u, v, y, h) => passage(b, mix(p, q, u), mix(p, q, v), y, h, lime)
  if (entry || rear) {
    const open = (entry ? 2.15 : 1.3) / w / 2
    frame(0, 0.5 - open, y, h)
    frame(0.5 + open, 1, y, h)
    frame(0.5 - open, 0.5 + open, y + (entry ? 2.61 : 2.19), h)
    b.along(p, q, y, () => {
      for (const d of [-1, 1]) {
        b.box(w * d * open, 1.32, 0, 0.185, 2.66, 0.29, dark)
        b.box(d * open * w, 0.08, 0, 0.22, 0.16, 0.34, black)
        if (entry) {
          b.box(d * w * (open * 1.5), 1.242, -0.158, w * open - 0.05, 2.49, 0.101, 0x693c2a, null, 'wood')
          for (const y of [0.36, 1.28, 2.12])
            b.box(d * w * open * 1.5, y, -0.222, w * open, 0.06, 0.04, black)
        }
      }
      b.box(0, 2.58, 0, w * open * 2 + 0.35, 0.219, 0.36, dark)
      if (rear) {
        for (let k = 0; k < 7; k++) b.box((k - 3) * 0.182, 1.124, 0, 0.179, 2.244, 0.08, plank, null, 'wood')
        for (const u of [0.21, 1.78]) b.box(0, u, 0, 1.36, 0.12, 0.16, dark)
        b.box(0, 2.42, -0.62, 2.84, 0.16, 1.44, oak, [0.18, 0, 0], 'wood')
        for (const v of [-1, 1]) b.box(v * 1.25, 0.94, -1.17, 0.133, 2.93, 0.139, oak)
      }
    })
  } else if (j === 1 && gBay(i)) {
    const open = Math.min(0.28, 1.18 / w),
      l = 0.5 - open,
      r = 0.5 + open
    frame(0, l, y, h)
    frame(r, 1, y, h)
    frame(l, r, y, y + 1.03)
    frame(l, r, y + 2.31, h)
    b.along(p, q, y, () => {
      for (const x of [-open * w, 0, open * w]) b.box(x, 1.664, 0, 0.117, 1.4, 0.188, dark)
      for (const yy of [1.041, 2.32]) b.box(0, yy, 0, 2 * w * open + 0.298, 0.099, 0.292, oak)
      for (let k = -6; k <= 6; k++) b.box((k * open * w) / 7, 1.675, 0, 0.043, 1.244, 0.071, oak)
      b.box(0, 1.744, 0, open * w * 2, 0.056, 0.11, plank)
    })
  } else frame(0, 1, y, h)
  b.post(p, y, h, 0.267, dark)
}
export function galleries(parent, p) {
  const b = new Frame(parent),
    { point, ring, levels, eave } = p
  const R = rng(149)
  p.stairs = []
  // Hypothetical internal stair flights at the western entrance.
  for (let j = 0; j < levels - 1; j++) {
    const i = j === 0 ? 12 : 10,
      lo = tiers[j],
      hi = tiers[j + 1],
      to = (t, v) => point(i, j === 0 ? t : 1 - t, v),
      n = 19
    const a = to(0.067, 0.766),
      c = to(0.93, 0.766)
    p.stairs.push({ a, c, y: lo, h: hi })
    for (let k = 0; k < n; k++) {
      const m = (k / n) * 0.863 + 0.067,
        r = ((k + 1) / n) * 0.863 + 0.067
      const y = lo + ((hi - lo) * (k + 1)) / n
      b.face(at(to(m, 0.59), y), at(to(m, 0.94), y), at(to(r, 0.94), y), at(to(r, 0.59), y), plank)
      b.wall(to(m, 0.59), to(m, 0.94), y - (hi - lo) / n, y, oak, 'wood')
      if (k % 3 === 0) b.post(to(m, 0.59), y - 0.17, y + 0.72, 0.08, oak)
    }
    for (const v of [0.59, 0.94]) {
      b.beam(at(to(0.067, v), lo), at(to(0.93, v), hi), 0.237, 0.16, oak)
      b.beam(at(to(0.067, v), lo + 0.87), at(to(0.93, v), hi + 0.87), 0.092, 0.131, plank)
    }
  }
  for (let i = 0; i < 15; i++) {
    const p1 = ring(i, 0),
      p2 = ring(i + 1, 0),
      o1 = ring(i, 1),
      o2 = ring(i + 1, 1),
      bay = gBay(i)
    const dd = p.doors[i === 8 ? 0 : 1]
    if (![8, 11].includes(i)) b.wall(p1, p2, -0.07, 0.39, 0xcdb8a4, 'brick')
    else {
      const [a, c] = dd.cut(dd.loc)
      b.wall(p1, a, 0, deck, 0xdabaae, 'brick')
      b.wall(c, p2, 0, deck, 0xdabaae, 'brick')
    }
    b.wall(o1, o2, -0.045, deck, 0xe2d0c1, 'brick')
    for (let j = 0; j < levels; j++) {
      const y = tiers[j],
        h = tiers[j + 1],
        lo = -0.03 * j
      const a = ring(i, lo),
        c = ring(i + 1, lo),
        w = dist(a, c)
      wall(b, p, i, j)
      const stairAbove = (i === 12 && j === 1) || (i === 10 && j === 2)
      const stairs = (i === 12 && j === 0) || (i === 10 && j === 1 && levels === 3)
      const n = 17
      for (let l = 0; l < n; l++) {
        const m = lo + ((1 - lo) * l) / n,
          r = lo + ((1 - lo) * (l + 0.99)) / n
        const range =
          stairAbove && m > 0.55
            ? [
                [0, 0.06],
                [0.943, 1],
              ]
            : [[0, 1]]
        for (const [s, e] of range)
          b.face(
            at(point(i, s, m), y),
            at(point(i, e, m), y),
            at(point(i, e, r), y),
            at(point(i, s, r), y),
            mul(plank, 0.65 + 0.28 * R()),
          )
      }
      if (!stairAbove)
        for (let k = 0; k < 6; k++) {
          const t = k / 6
          b.bar(
            point(i, t, lo),
            point(i, t, 1),
            y - 0.134,
            0.249,
            k === 0 ? 0.246 : 0.096,
            k === 0 ? oak : dark,
          )
        }
      if (!bay) continue
      if (j === 0) {
        const cladding = (u, v) => {
          const n = Math.max(2, Math.round(((v - u) * w) / 0.19))
          for (let k = 0; k < n; k++) {
            b.wall(
              mix(a, c, u + ((v - u) * k) / n),
              mix(a, c, u + ((v - u) * (k + 0.99)) / n),
              0.35,
              y + 0.76,
              mul(oak, 0.73 + 0.53 * R()),
              'wood',
              [0.6, 0.6, 1, 1],
              [0.1, 0.8],
            )
          }
          for (const k of [0.376, y - 0.126, y + 0.747])
            b.bar(mix(a, c, u), mix(a, c, v), k, 0.133, 0.193, k > y ? plank : dark)
        }
        if (i === 8 || i === 11) {
          const center = i === 8 ? 0.5 : 0.43,
            f = (i === 8 ? 2.03 : 1.47) / w / 2
          cladding(0, center - f)
          cladding(center + f, 1)
        } else cladding(0, 1)
      } else {
        b.wall(a, c, y - 0.316, y + 0.267, 0x883f30, 'wood')
        for (const [h, d, k] of [
          [-0.27, 0.14, oak],
          [-0.152, 0.046, yellow],
          [-0.08, 0.112, red],
          [0.064, 0.128, oak],
          [0.22, 0.08, plank],
          [0.304, 0.083, oak],
          [0.784, 0.123, plank],
          [0.849, 0.026, 0xc7995f],
        ]) {
          b.bar(a, c, y + h, d, 0.235, k)
        }
        for (let k = 1; k < 8; k++) b.post(mix(a, c, k / 8), y + 0.304, y + 0.77, 0.062, oak)
        if (j === 1 && [2, 3, 12, 13].includes(i)) {
          for (let k = 0; k < 12; k++) turn(b, mix(a, c, (k + 0.5) / 12), y + 0.323, 0xc5975d)
        } else {
          for (let k = 0; k < 8; k++) {
            const l = mix(a, c, k / 8),
              r = mix(a, c, (k + 1) / 8)
            b.beam(at(l, y + 0.327), at(r, y + 0.747), 0.044, 0.066, green)
            b.beam(at(l, y + 0.747), at(r, y + 0.327), 0.044, 0.066, green)
          }
        }
      }
      b.post(a, y - 0.18, h, 0.238, oak)
      for (const [v, d] of [
        [y + 0.11, 0.329],
        [y + 0.293, 0.28],
        [y + 0.83, 0.275],
        [h - 0.53, 0.265],
        [h - 0.372, 0.302],
        [h - 0.249, 0.354],
      ]) {
        b.post(a, v - 0.055, v + 0.055, d, v > h - 0.5 ? plank : dark)
      }
      b.bar(a, c, h - 0.144, 0.263, 0.283, oak)
      for (const u of [0, 1]) {
        const post = u ? a : c
        b.beam(at(post, h - 0.883), at(mix(post, u ? c : a, 0.167), h - 0.197), 0.14, 0.135, plank)
      }
      b.beam(at(a, h - 1.06), at(mix(a, o1, 0.284), h - 0.193), 0.139, 0.144, oak)
      if ((i === 8 || i === 11) && !j) continue
      if (stairAbove || stairs) continue
      const rows = j === 2 ? 2 : 3
      for (let k = 0; k < rows; k++) bench(b, p, i, j, 0.154 + 0.166 * k, y, k)
    }
    // Two pitched planes, a thick cut straw edge, exposed ties and rafters.
    const e = (k) => ring(k, -0.183),
      r = (k) => ring(k, 0.46),
      out = (k) => ring(k, 1.116)
    const h = eave + 2.935
    for (const [fn, u] of [
      [e, -1],
      [out, 1],
    ]) {
      const A = fn(i),
        C = fn(i + 1),
        E = r(i),
        F = r(i + 1)
      b.face(
        at(A, eave + 0.315),
        at(C, eave + 0.315),
        at(F, h),
        at(E, h),
        mul(0xc69a53, 0.88 + R() * 0.2),
        'straw',
      )
      b.face(at(A, eave - 0.025), at(C, eave - 0.025), at(F, h - 0.31), at(E, h - 0.31), 0x916338, 'straw')
      b.wall(A, C, eave - 0.026, eave + 0.324, 0xb38448, 'straw')
      b.bar(A, C, eave - 0.075, 0.105, 0.147, dark)
      for (let k = 0; k < 12; k++)
        b.beam(at(mix(A, C, k / 12), eave - 0.047), at(mix(E, F, k / 12), h - 0.362), 0.086, 0.072, oak)
      for (let k = 0; k < 118; k++) {
        const foot = mix(A, C, R())
        b.beam(
          at(mix(foot, mix(E, F, k / 118), 0.002), eave + 0.275),
          at(foot, eave - R() * 0.075),
          0.015,
          0.021,
          mul(0xc38e53, 0.55 + R() * 0.84),
          'straw',
        )
      }
    }
    b.bar(r(i), r(i + 1), h, 0.25, 0.32, 0xaa7a43, 'straw')
    b.bar(o1, p1, eave - 0.077, 0.237, 0.228, oak)
  }
  steps(b, p)
  b.complete()
}
