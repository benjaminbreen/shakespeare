// The island and the L of the victualling house follow the interpretation
// of MOLA's plan in Clegg, fig. 78. See Rose-records.md for what is known
// of the property. The street, upper work and banks are a possible setting.
import * as T from 'three'
import { Frame, mul, stocks, oak, dark, black, lime, plank } from './fabric.js'
import { at, metre, dist, mix, deck, contains, edge } from './plan.js'
import { raw } from '../players/geometry.js'
import { rng } from '../motion.js'

const { PI, sin, cos, atan2, floor, ceil } = Math
const tau = 2 * PI
const land = 0.6,
  water = 0.09
const plot = [
  [176, 52],
  [516, 184],
  [450, 439],
  [43, 342],
].map(metre)
// Keep the lane continuous past the east and west ditch junctions.
const dyke = [
  [-16.9, -22],
  [21.15, -6.94],
  [13.66, 23.17],
  [-32, 12.56],
]
const kerb = (x) => 20 + 0.232 * x
const woodgrain = [0x714c38, 0x563823, 0x4c3525, 0x704532, 0x895f3e]
const worn = [0x9e8670, 0xb5a087, 0xbba07a, 0xb4a694, 0x91806d, 0x95775b]
const ochres = [0x9d773b, 0xd9a848, 0xb2872e, 0xbc6934, 0xb2631c]
const greens = [0x716d32, 0x797632, 0x9b913d, 0x7e7934, 0xaa8837, 0x90934e]
const sample = (R, a) => a[floor(R() * a.length)]
const delta = (p, dx, dz) => [p[0] + dx, p[1] + dz]

function earth(group, rim, hole, col) {
  const vector = (points) => points.map(([x, z]) => new T.Vector2(x, z))
  const tri = T.ShapeUtils.triangulateShape(vector(rim), [vector(hole)])
  const vs = [...rim, ...hole]
  const g = raw(
    vs.flatMap((p) => at(p, land)),
    vs.flatMap(([x, z]) => [0.32 * x, 0.32 * z]),
    tri.flat(),
  )
  g.setAttribute(
    'color',
    new T.Float32BufferAttribute(
      vs.flatMap(() => new T.Color(col).toArray()),
      3,
    ),
  )
  const parcel = new T.Mesh(g, stocks().floor)
  parcel.receiveShadow = true
  group.add(parcel)
}

function bridge(b, R, start, end, width, y0, y1, large) {
  const n = ceil(dist(start, end) / 0.242)
  const mid = mix(start, end, 0.5)
  const len = dist(start, end),
    slope = atan2(y1 - y0, len)
  const rise = (z) => y0 + (z / len + 0.5) * (y1 - y0)
  b.local(mid[0], 0, mid[1], atan2(end[0] - start[0], end[1] - start[1]), () => {
    for (const side of [-1, 1]) {
      const x = side * (width * 0.5 - 0.09)
      b.box(x, rise(0) - 0.188, 0, 0.17, 0.211, len / cos(slope), dark, [-slope, 0, 0], 'wood')
      let prev
      for (const dz of [-0.434, 0, 0.44]) {
        const z = dz * len,
          h = rise(z)
        const post = [x, h + 0.91, z]
        b.post([x, z], dz === 0 ? h - 0.23 : water - 0.16, h + 1.04, 0.123, mul(oak, 0.86))
        b.box(x, h + 1.044, z, 0.121, 0.017, 0.122, plank)
        if (prev) {
          const a = [x, h + 0.089, z],
            c = [x, prev[1] - 0.821, prev[2]]
          b.beam(prev, post, 0.09, 0.114, plank)
          b.beam([x, prev[1] - 0.52, prev[2]], [x, h + 0.39, z], 0.063, 0.085, oak)
          if (large) b.beam(dz === 0 ? c : a, dz === 0 ? post : prev, 0.059, 0.075, oak)
        }
        prev = post
      }
    }
    b.box(0, rise(0) - 0.197, 0, 0.223, 0.257, len / cos(slope), dark, [-slope, 0, 0], 'wood')
    for (let i = 0; i < n; i++) {
      const z = ((i + 0.5) / n - 0.5) * len,
        h = rise(z)
      const rot = [-slope + (R() - 0.5) * 0.012, (R() - 0.5) * 0.009, 0]
      b.box(
        (R() - 0.5) * 0.025,
        h - 0.041,
        z,
        width + R() * 0.042,
        0.089,
        len / n / cos(slope) - 0.005,
        mul(0xa37850, 0.78 + 0.38 * R()),
        rot,
        'wood',
        [1.4, 0.75],
      )
      for (const d of [-1, 1])
        b.cyl(d * (width * 0.5 - 0.149), h + 0.006, z, 0.012, 0.013, 0.009, black, 6, rot)
    }
  })
}

function channels(b, R) {
  for (let i = 0; i < 4; i++) {
    const next = (i + 1) % 4
    const reach = (u, v) => mix(mix(plot[i], plot[next], u), mix(dyke[i], dyke[next], u), v)
    const p = (u, v, h) => at(reach(u, v), h)
    for (const [a, z, lit, shade] of [
      [0, 0.31, 0.37, 0.95],
      [0.31, 0.68, 0.95, 0.91],
      [0.68, 1, 0.91, 0.28],
    ])
      b.face(p(0, a, water), p(1, a, water), p(1, z, water), p(0, z, water), 0x465a51, 'base', null, [
        lit,
        lit,
        shade,
        shade,
      ])
    const len = dist(plot[i], plot[next])
    for (let k = 0; k < floor(len * 4); k++) {
      let u = R(),
        v = 0.08 + R() * 0.82
      const e = 0.003 + R() * 0.02
      b.face(
        p(u, v, water + 0.009),
        p(u + e, v, water + 0.009),
        p(u + e, v + 0.001, water + 0.009),
        p(u, v + 0.002 + R() * 0.006, water + 0.009),
        sample(R, [0x728074, 0x977b45, 0x4e706d, 0x96a19a]),
        'base',
      )
    }
    for (const bank of [0, 1]) {
      const start = reach(0, bank),
        end = reach(1, bank)
      b.wall(start, end, water - 0.08, land + 0.013, 0x5c4731, 'floor', [0.29, 0.35, 0.75, 0.92])
      const n = ceil(dist(start, end) / (1.35 + 0.29 * R()))
      for (let j = 0; j < n; j++) {
        const p = reach(j / n, bank),
          q = reach((j + 1) / n, bank)
        const point = reach(j / n, bank ? 0.982 : 0.018)
        if (i === 2 || R() > 0.3) {
          b.post(point, water - 0.035, land + 0.024 + R() * 0.145, 0.12, sample(R, woodgrain))
          const top = land - 0.05 + R() * 0.066
          for (let k = 0; k < 3; k++) {
            b.bar(p, q, top - 0.097 - k * 0.182, 0.176, 0.069, mul(k === 0 ? plank : oak, 0.56 + R() * 0.34))
          }
        }
      }
    }
  }
}

function reed(b, R, x, z, y, height = 0.42) {
  for (let u = 0; u < 8; u++) {
    const a = tau * R(),
      q = 0.14 * R(),
      dx = cos(a),
      dz = sin(a),
      X = x + q * dx,
      Z = z + q * dz,
      r = 0.023
    const h = height * (0.44 + R() * 0.73),
      w = h * (0.21 + R() * 0.71)
    b.face(
      [X - dz * r, y, Z + dx * r],
      [X + dz * r, y, Z - dx * r],
      [X + w * dx, y + h, Z + w * dz],
      [X + w * dx * 0.27, y + h * 0.49, Z + w * dz * 0.28],
      sample(R, greens),
      'base',
      null,
      [0.22, 0.25, 1.27, 0.88],
    )
  }
}
function banks(b, R) {
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    for (let k = 0; k < 96; k++) {
      const t = R(),
        v = R() < 0.5 ? 0.031 : 0.977
      const [x, z] = mix(mix(plot[i], plot[j], t), mix(dyke[i], dyke[j], t), v)
      if ((i === 2 && x < -0.5 && x > -5) || (i === 0 && x < 3 && x > -3)) continue
      reed(b, R, x, z, water - 0.032, 0.51 + R() * 0.59)
    }
  }
}

function maidenLane(b, R, plan) {
  // The compacted lane is locally metalled at the two approaches. Leave
  // most of it as earth. A few ruts trail off toward either edge of view.
  const L = (x, v, h = 0.612) => [x, h, kerb(x) + v]
  const W = (x) => 5.82 + 0.34 * sin(x * 0.78) + 0.18 * cos(0.38 * x)
  for (let i = -62; i < 62; i++) {
    const dx = i + 1
    b.face(
      L(i, 0.016),
      L(dx, 0.016),
      L(dx, W(dx)),
      L(i, W(i)),
      0xbb9168,
      'floor',
      [0.38, 1.87],
      [0.71, 0.75, 0.94, 0.91],
    )
    b.face(
      L(i, W(i)),
      L(dx, W(dx)),
      L(dx, W(dx) + 0.83),
      L(i, W(i) + 0.83),
      0xb29865,
      'floor',
      [0.38, 0.45],
      [0.94, 0.93, 0.62, 0.61],
    )
    for (const side of [-1, 1]) {
      const rut = (x) => 2.83 + side * 0.767 + 0.44 * cos(x * 0.35) + 0.18 * sin(0.48 * x + side)
      const span = (x) => 0.051 + 0.031 * sin(x * 0.77 + side)
      b.face(
        L(i, rut(i) - span(i), 0.624),
        L(dx, rut(dx) - span(dx), 0.624),
        L(dx, rut(dx) + span(dx), 0.624),
        L(i, rut(i) + span(i), 0.624),
        mul(0x80634b, 0.69 + R() * 0.57),
        'floor',
      )
    }
  }
  for (let i = 0; i < 1600; i++) {
    const x = (R() - 0.62) * 61,
      v = 0.13 + R() * 5.86,
      z = kerb(x) + v
    if (i % 2 === 0) {
      const r = 0.015 + R() ** 2 * 0.082
      b.oval(x, 0.609, z, r * 1.52, r * 0.73, r, mul(sample(R, worn), 0.61 + 0.41 * R()), [
        0.31,
        tau * R(),
        0.04,
      ])
    } else {
      const a = R() * tau,
        u = sin(a) * 0.075,
        v = cos(a) * 0.075
      b.face(
        [x, 0.632, z],
        [x + 0.18 * v, 0.637, z - 0.18 * u],
        [x + u, 0.631, z + v],
        [x - 0.24 * v, 0.623, z + 0.24 * u],
        sample(R, ochres),
        'base',
      )
    }
  }
  for (const [x0, z0, cols] of [
    [-3.52, 19.4, 11],
    [-21, 15.2, 7],
  ]) {
    b.local(x0, 0, z0, -0.228, () => {
      for (let j = 0; j < 8; j++)
        for (let i = -cols; i <= cols; i++) {
          if (R() < j * 0.078) continue
          const w = 0.16 + R() * 0.044,
            d = 0.091 + R() * 0.039
          b.box(
            (i + 0.47 * (j % 2)) * 0.219,
            0.591,
            0.022 + j * 0.148,
            w,
            0.076 + 0.023 * R(),
            d,
            mul(sample(R, worn), 0.68 + 0.32 * R()),
            [R() * 0.053, 0.11 - R() * 0.22, R() * 0.065],
            'floor',
          )
        }
    })
  }
  for (let i = 0; i < 258; i++) {
    const x = R() * 85 - 42
    reed(b, R, x, kerb(x) + 6.14 + R() * 1.65, 0.57, 0.12 + R() * 0.49)
  }
  // Patchy ground cover, deliberately outside the footprint.
  for (let i = 0; i < 1970; i++) {
    const x = R() * 40 - 27,
      z = R() * 30 - 15
    if (
      !contains(plot, x, z) ||
      contains(plan.outer, x, z) ||
      edge([x, z], plan.outer) < 0.52 ||
      (x < -15 && z > 4) ||
      (x > -6 && x < 2 && z > 12) ||
      (x < 1 && x > -2 && z < 0)
    )
      continue
    if (i % 4 === 1) reed(b, R, x, z, 0.56, 0.17 + 0.25 * R())
    else b.oval(x, 0.581, z, R() * 0.27, 0.063, R() * 0.19, sample(R, worn))
  }
}

function rail(b, R, a, c, style = 0) {
  const n = ceil(dist(a, c) / 2.36)
  for (let i = 0; i < n; i++) {
    const p = mix(a, c, i / n),
      q = mix(a, c, (i + 1) / n)
    b.post(p, 0.58, 1.64 + R() * 0.17, 0.126, dark)
    for (const y of [1.03, 1.42]) b.bar(p, q, y, 0.086, 0.088, oak)
    if (style)
      for (let j = 0; j < 9; j++) {
        b.post(mix(p, q, (j + 0.5) / 9), 0.601, 1.49 + R() * 0.17, 0.172, sample(R, woodgrain))
      }
  }
  b.post(c, 0.57, 1.79, 0.13, dark)
}

function cottage(b, R, W, D, h, finish, ridge, beam = 0x4c3329) {
  const z = D / 2,
    x = W / 2,
    H = h + ridge
  b.box(0, 0.184, 0, W + 0.076, 0.378, D + 0.07, 0xd9b69f, null, 'brick', [W / 1.76, 0.47])
  for (const s of [-1, 1]) {
    const lip = z + 0.263
    b.wall([-x, s * z], [x, s * z], 0.36, h, finish, 'plaster', [0.72, 0.81, 0.83, 0.92])
    b.wall([s * x, -z], [s * x, z], 0.36, h, finish, 'plaster', [0.63, 0.76, 0.93, 0.9])
    const g = (a) => [s * x, a ? H : h, a ? 0 : -z]
    b.face(g(0), [s * x, h, z], g(1), [s * x, h + ridge * 0.5, -z * 0.5], finish, 'plaster')
    b.post([s * x, 0], h, H, 0.134, beam)
    b.bar([s * x, -z], [s * x, z], h, 0.15, 0.164, beam)
    b.face(
      [-x - 0.23, h - 0.18, s * lip],
      [x + 0.23, h - 0.18, s * lip],
      [x + 0.23, H, 0],
      [-x - 0.23, H, 0],
      0xc48265,
      'shingles',
      [W * 0.49, D * 0.37],
    )
    b.beam([-x - 0.23, h - 0.19, s * lip], [x + 0.23, h - 0.19, s * lip], 0.119, 0.098, beam)
    for (const k of [-1, 1]) {
      b.post([x * k, z * s], 0.28, h, 0.153, beam)
      b.beam([k * (x + 0.23), h - 0.16, s * lip], [k * (x + 0.23), H, 0], 0.12, 0.104, beam)
    }
    for (const y of [0.39, h]) b.bar([-x, s * z], [x, s * z], y, 0.16, 0.145, beam)
  }
  b.bar([-x - 0.29, 0], [x + 0.29, 0], H, 0.137, 0.168, 0x964f33)
}

function flue(b, x, z, h) {
  const w = 0.72,
    d = 0.57
  for (const s of [-1, 1]) {
    b.wall([x - w * 0.5, z + s * d * 0.5], [x + w * 0.5, z + s * d * 0.5], 0.07, h, 0xf0ccad, 'brick')
    b.wall([x + s * w * 0.5, z - d * 0.5], [x + s * w * 0.5, z + d * 0.5], 0.07, h, 0xf0ccad, 'brick')
  }
  for (const y of [h - 0.42, h - 0.125, h]) b.box(x, y, z, w + 0.147, 0.1, d + 0.135, 0x83472f)
  b.box(x, h + 0.052, z, w - 0.11, 0.023, d - 0.12, black)
}

function panes(b, x, y, z, width, h, detail = false) {
  b.box(x, y, z, width + 0.14, h + 0.142, 0.077, dark)
  b.box(x, y, z + 0.046, width, h, 0.038, 0x3e4646)
  for (const d of [-1, 1]) b.box(x, y + h * d * 0.5, z + 0.084, width + 0.13, 0.069, 0.106, oak)
  if (detail) {
    const n = ceil(width / 0.154),
      r = h / 5
    for (let i = 0; i < n; i++) {
      const x0 = x - width * 0.5 + (i * width) / n,
        x1 = x0 + width / n
      for (let j = 0; j < 5; j++) {
        const y0 = y - h * 0.5 + j * r
        b.face(
          [(x0 + x1) * 0.5, y0 + 0.01, z + 0.07],
          [x1 - 0.004, y0 + r * 0.5, z + 0.07],
          [(x0 + x1) * 0.5, y0 + r - 0.01, z + 0.07],
          [x0 + 0.004, y0 + r * 0.5, z + 0.07],
          j % 2 ? 0x6a726c : 0x7c8379,
          'base',
        )
      }
    }
  }
  for (let k = -1; k <= 1; k++) b.box(x + k * width * 0.25, y, z + 0.103, 0.054, h, 0.091, 0x67402c)
}

function victuals(b, R) {
  // Southwest corner at (87,347), skewed with the frontage. A 2.70 m
  // deep range containing the c. 4 m remnant and chimney bay. The return
  // is 2.60 m wide. The upstairs and the two roof ridges are conjectural.
  const corner = metre([87, 347]),
    tilt = atan2(-18, 66)
  b.local(corner[0], land, corner[1], tilt, () => {
    b.local(3.153, 0, -1.35, 0, () => cottage(b, R, 6.306, 2.7, 3.56, 0xf1d39b, 1.51))
    b.local(5.006, 0, -4.23, PI * 0.5, () => cottage(b, R, 3.055, 2.6, 3.45, 0xd8c095, 1.53))
    flue(b, 4.12, -1.32, 6.24)
    for (const x of [0.49, 2.74, 3.9, 5.18]) b.post([x, 0], 0.29, 3.5, 0.142, dark)
    for (const y of [2.42, 2.55]) b.box(3.15, y, 0, 6.42, 0.102, 0.198, oak)
    for (const d of [0, 1]) {
      b.beam([3.92 + d * 1.25, 0.385, 0.011], [5.14 + d * 1.15, 2.41, 0.011], 0.127, 0.144, dark)
    }
    b.box(3.32, 1.16, 0.073, 0.98, 2.31, 0.12, dark)
    for (let k = 0; k < 7; k++)
      b.box(
        2.923 + k * 0.133,
        1.096,
        0.143,
        0.125,
        2.185,
        0.068,
        mul(0x6e3928, 0.81 + R() * 0.36),
        null,
        'wood',
      )
    for (let y of [0.35, 1.84]) b.box(3.16, y, 0.192, 0.606, 0.054, 0.036, black)
    b.ball(3.662, 1.163, 0.191, 0.083, 0.083, 0.079, black)
    b.box(3.31, 0.083, 0.268, 1.15, 0.161, 0.286, 0xa18b6d)
    for (let i = 0; i < 7; i++) b.box(0.36 + i * 0.91, 2.97, 0.024, 0.097, 0.776, 0.117, oak)
    panes(b, 1.568, 1.55, 0.055, 1.587, 1.019, true)
    b.box(1.573, 0.987, 0.23, 2.12, 0.074, 0.49, plank)
    b.box(1.573, 2.103, 0.382, 2.04, 0.076, 0.705, oak, [0.26, 0, 0], 'wood')
    for (let x of [0.69, 2.43]) b.beam([x, 1.631, 0.064], [x, 2.011, 0.672], 0.065, 0.071, plank)
    b.local(6.32, 0, -1.33, PI * 0.5, () => {
      panes(b, 0, 1.55, 0.04, 1.15, 0.963, true)
      b.box(0, 2.48, 0, 2.67, 0.134, 0.166, oak)
      for (let u of [-0.89, 0.89]) b.post([u, 0.023], 0.39, 3.54, 0.11, oak)
    })
    b.local(6.32, 0, -4.22, PI * 0.5, () => {
      panes(b, 0.24, 1.56, 0.033, 1, 0.913, true)
      b.box(0, 2.48, 0, 3.1, 0.134, 0.166, oak)
    })
    // A closed bench, two wooden casks and empty earthenware.
    for (const [x, z, s] of [
      [7.27, -1.46, 1],
      [7.114, -0.764, 0.83],
      [0.52, 0.71, 0.9],
    ]) {
      b.lathe(
        x,
        0,
        z,
        [
          [0, 0],
          [0, 0.27],
          [0.16, 0.29],
          [0.46, 0.33],
          [0.74, 0.297],
          [0.94, 0.27],
          [0.94, 0.25],
          [0.924, 0.25],
          [0.924, 0],
        ].map(([u, r]) => [u * s, r * s]),
        0x86592f,
        14,
      )
      for (let h of [0.087, 0.262, 0.681, 0.856]) {
        const r = (0.343 - 0.111 * Math.abs(h - 0.47)) * s
        b.cyl(x, h * s, z, r, r, 0.043, 0x43392d, 16)
      }
    }
    b.box(7, 0.881, -3.93, 0.944, 0.069, 2.13, plank, null, 'wood')
    for (let x of [6.623, 7.327]) for (let z of [-3.09, -4.781]) b.post([x, z], 0, 0.862, 0.084, oak)
    for (const [z, s] of [
      [-4.25, 1],
      [-3.98, 0.86],
      [-3.76, 0.71],
    ]) {
      b.lathe(
        6.942,
        0.921,
        z,
        [
          [0, 0.055],
          [0.021, 0.071],
          [0.108, 0.104],
          [0.168, 0.095],
          [0.222, 0.05],
          [0.28, 0.041],
          [0.291, 0.055],
          [0.301, 0.044],
          [0.291, 0],
        ].map(([h, r]) => [h * s, r * s]),
        s === 1 ? 0x65562f : 0x9a5329,
      )
    }
  })
  bridge(b, R, [-20.05, 11.79], [-20.95, 15.29], 1.24, 0.668, 0.61, false)
}

function willow(b, R, x, z, s) {
  b.local(x, land, z, R() * tau, () => {
    const limb = (a, c, r, k) =>
      b.rod(
        a.map((v) => v * s),
        c.map((v) => v * s),
        r * s,
        0x574230,
        6,
        k * s,
      )
    const knob = [0.28, 2.91, -0.18]
    limb([0, -0.13, 0], [0.42, 1.79, -0.07], 0.421, 0.246)
    limb([0.42, 1.79, -0.07], knob, 0.261, 0.18)
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8 + R() * 0.31,
        dx = cos(a),
        dz = sin(a)
      limb([dx * 0.77, -0.026, dz * 0.77], [0.16, 0.78, -0.03], 0.171, 0.137)
      const k = [0.39 + dx * 0.834, 3.92 + R() * 0.46, -0.24 + dz * 0.83]
      const crown = [0.41 + dx * 2.26, 4.19 + R() * 2.51, -0.21 + dz * 2.23]
      limb(knob, k, 0.144, 0.084)
      limb(k, crown, 0.084, 0.042)
      const shade = sample(R, greens)
      for (let j = 0; j < 5; j++) {
        const X = (crown[0] + R() * 1.66 - 0.83) * s,
          Y = (crown[1] + R() * 1.83 - 0.9) * s,
          Z = (crown[2] + R() * 1.67 - 0.84) * s
        b.oval(X, Y, Z, (1.25 + R()) * s, (1.45 + R()) * s, (1.42 + R()) * s, mul(shade, 0.65 + R() * 0.59), [
          R() * 0.51,
          a,
          R() * 0.62,
        ])
        for (let l = 0; l < 6; l++) {
          const u = X + (R() - 0.5) * 1.66 * s,
            v = Z + (R() - 0.5) * 1.66 * s
          const deep = (0.58 + R() * 1.79) * s,
            r = 0.088 * s
          const leaf = mul(shade, 0.78 + 0.62 * R())
          b.face(
            [u - r, Y, v],
            [u + r, Y, v + 0.072],
            [u + 0.03, Y - deep, v + 0.136],
            [u - r * 0.61, Y - 0.54 * deep, v + 0.071],
            leaf,
            'base',
            null,
            [0.78, 0.86, 1.34, 1.12],
          )
          b.face(
            [u, Y, v - r],
            [u, Y, v + r],
            [u + 0.04, Y - deep, v + 0.13],
            [u + 0.025, Y - 0.58 * deep, v - r * 0.36],
            leaf,
            'base',
            null,
            [0.69, 0.87, 1.23, 0.89],
          )
        }
      }
    }
  })
}

function garden(b, R, x, z, s) {
  const h = 3.2 + R() * 3.2
  b.rod([x, 0.36, z], [x + 0.11 * s, h * s, z], 0.27 * s, 0x4a3526, 6, 0.136 * s)
  const tone = sample(R, [0x53602c, 0x9f742d, 0xad6436, 0x717837, 0x636b38, 0x9c842c])
  for (let j = 0; j < 11; j++) {
    const a = R() * tau,
      u = (j / 11) * 1.97 * s,
      T = cos(a),
      U = sin(a)
    const c = 2.72 * s + 0.84 * R()
    b.oval(
      x + T * u,
      0.71 + (h + 1) * s - u + R() * 1.35,
      z + U * u,
      c,
      c * 1.23,
      c,
      mul(tone, 0.65 + 0.71 * R()),
      [0.32 * R(), a, 0.39 * R()],
    )
  }
}

function plots(b, R) {
  // Keep the plots to the south and east open. The riverside roofs at
  // the back of the scene stand for a built-up frontage at a distance.
  function house(x, z, a, high = true) {
    const w = 4.23 + R() * 1.82,
      d = 4.72 + R() * 1.41
    const h = high ? 4.92 + R() * 1.2 : 2.79 + R() * 0.99
    const c = sample(R, [lime, 0xecba77, 0xd3a77b, 0xb9754d, 0xd3b79a, 0xbc9b74])
    b.local(x, land, z, a, () => {
      cottage(b, R, w, d, h, c, 1.83 + R() * 0.76)
      flue(b, w * 0.29, -0.37, h + 2.71)
      b.box(-w * 0.29, 1.21, d * 0.5 + 0.056, 1.11, 2.38, 0.086, oak)
      panes(b, w * 0.174, 1.57, d * 0.5, 1.22, 0.91)
      if (high) {
        for (let s of [-1, 1]) {
          panes(b, w * 0.231 * s, h - 0.99, d * 0.5, 1.52, 1.15)
          b.bar([-w * 0.5, d * 0.5 * s], [w * 0.5, d * 0.5 * s], 2.76, 0.22, 0.17, dark)
          b.bar([w * 0.5 * s, -d * 0.5], [w * 0.5 * s, d * 0.5], 2.76, 0.22, 0.17, dark)
        }
      }
      b.post([0, d * 0.5], 0.39, h, 0.126, oak)
    })
  }
  for (let i = -7; i < 8; i++) {
    if (i === 0) continue
    const x = 7.49 * i + R() * 0.25,
      z = -42 + 0.27 * x + 2.14 * R()
    house(x, z, -0.32 + R() * 0.1, R() > 0.14)
    if (i % 3) house(x + 3.52, z - 8, 0.41, R() > 0.37)
    if (i % 2 === 0) house(x - 0.85, z + 9, -0.2, false)
  }
  for (let i = -3; i < 5; i++) {
    const x = 36 + R() * 5 - i * 1.42
    if (i !== 3) house(x, -12 + i * 9, PI * 1.5 - 0.21, i % 3 === 0)
  }
  for (let i = 0; i < 4; i++) house(-44 - i * 3, -24 + i * 8, PI * 0.32, i % 2 === 0)
  for (const [p, q] of [
    [
      [-41, 2],
      [-26, -25],
    ],
    [
      [-15, -24],
      [-4, -20],
    ],
    [
      [6, -16],
      [24, -9],
    ],
    [
      [23, -5],
      [17, 21],
    ],
    [
      [-41, 18],
      [-16, 24],
    ],
    [
      [15, 31],
      [38, 36],
    ],
    [
      [-9, 25.45],
      [12, 30.36],
    ],
  ])
    rail(b, R, p, q)
  for (const x of [-16.7, 23.55, 41.9]) {
    rail(b, R, [x, kerb(x) + 7.41], [x - 5, kerb(x) + 31])
    for (let i = 0; i < 12; i++) {
      const v = (i % 4) * 3.44,
        u = 3.24 + floor(i / 4) * 4.33
      garden(b, R, x + u - v * 0.23, kerb(x) + 10 + v + 0.232 * u, 0.46 + R() * 0.3)
    }
  }
  for (let i = 0; i < 14; i++) {
    const z = -25 + 2.91 * i
    garden(b, R, 26 + R() * 4, z, 0.77 + R() * 0.42)
    garden(b, R, -35 + R() * 2, z - 3, 0.71 + R() * 0.52)
  }
  for (let i = 0; i < 15; i++) {
    const x = -32 + R() * 60
    if (Math.abs(x) > 3) garden(b, R, x, -23 + x * 0.29 - R() * 4, 0.78 + R() * 0.45)
  }
}

export function estate(group, plan) {
  const R = rng(871593)
  const b = new Frame(group)
  earth(group, plot, plan.outer, 0x99815b)
  earth(
    group,
    [
      [-142, -145],
      [142, -145],
      [142, 142],
      [-142, 142],
    ],
    dyke,
    0x7b773d,
  )
  channels(b, R)
  banks(b, R)
  maidenLane(b, R, plan)
  bridge(b, R, plan.doors[0].end, [-3.52, 19.4], 2.1, deck, land, true)
  const [a, c] = plan.doors[0].cut(plan.doors[0].end)
  b.bar(a, c, deck - 0.024, 0.059, 0.271, plank)
  bridge(b, R, [0.31, -10.36], [1.86, -15.14], 1.71, 0.619, 0.619, false)
  victuals(b, R)
  for (const [x, z, s] of [
    [-24, 5, 1.23],
    [-20.13, -3.58, 0.81],
    [-13, -15, 0.94],
    [9.99, 15.92, 1.1],
    [19.62, 5.4, 0.83],
    [23.62, -2.37, 0.96],
    [-35, 11, 1.16],
  ])
    willow(b, R, x, z, s)
  for (const [x, z, s] of [
    [-12, 11.08, 0.69],
    [-15.78, -2, 0.94],
    [9.59, 14.06, 0.49],
    [-15.24, 3.94, 0.72],
    [17.9, 18.4, 0.87],
    [-18.5, 23.3, 1.11],
  ])
    garden(b, R, x, z, s)
  b.complete()
  const distant = new Frame(group)
  plots(distant, R)
  distant.complete({}, false)
}
