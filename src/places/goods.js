// Street furniture in metres. The cart handles and counter face local +Z.
// Everything bakes into the surrounding street's ordinary Frame materials.
import { fabric } from './line-cloth.js'
import { rng } from '../motion.js'
import { tint } from '../players/geometry.js'
import { mark } from '../things/labels.js'
import { foods, wares } from '../things/catalogue.js'

const { sin, cos, PI, floor } = Math
const sides = [-1, 1]
const iron = 0x493d36,
  hemp = 0xc2975d,
  oak = 0x885532,
  ash = 0xb78452
const dyes = [0xb04430, 0x26616b, 0x40537b, 0x8b3443, 0x637644, 0xc57f32]
const linen = 0xffe4ae
const pick = (r, items) => items[floor(r() * items.length)]
function random(seed) {
  const r = rng(seed ^ 0x6dc34ae1)
  r()
  r()
  r()
  return r
}

function wheel(b, side, r) {
  const x = side * 0.691
  const point = (i, radius, dx) => [
    x + dx,
    0.55 + radius * cos((i * PI) / 10),
    -0.44 + radius * sin((i * PI) / 10),
  ]
  for (let i = 0; i < 20; i++) {
    const a = (rad, dx) => point(i, rad, dx)
    const c = (rad, dx) => point(i + 1, rad, dx)
    const wood = tint(ash, 0.74 + r() * 0.3)
    for (const k of [-0.044, 0.044]) {
      b.face(a(0.473, k), c(0.473, k), c(0.536, k), a(0.536, k), wood)
      b.face(a(0.536, k), c(0.536, k), c(0.55, k), a(0.55, k), iron, 'metal')
    }
    b.face(a(0.55, -0.044), c(0.55, -0.044), c(0.55, 0.044), a(0.55, 0.044), iron, 'metal')
    b.face(a(0.473, -0.044), c(0.473, -0.044), c(0.473, 0.044), a(0.473, 0.044), oak)
    if (!(i % 2)) b.beam(a(0.06, 0), a(0.49, 0), 0.04, 0.04, wood)
  }
  const rot = [0, 0, PI / 2]
  b.cyl(x, 0.55, -0.44, 0.111, 0.111, 0.216, ash, 10, rot, 'wood')
  b.cyl(x + side * 0.084, 0.55, -0.44, 0.115, 0.115, 0.028, iron, 10, rot, 'metal')
  b.cyl(x + side * 0.126, 0.55, -0.44, 0.052, 0.052, 0.054, iron, 8, rot, 'metal')
}

function sack(b, x, y, z, h, r) {
  const colour = pick(r, [0xbd9765, 0xe1c390, 0xdbc193, 0xb89877])
  const lean = (r() - 0.5) * 0.16
  const profile = [
    [0, 0.185],
    [0.16, 0.255],
    [0.58, 0.243],
    [0.83, 0.126],
    [0.9, 0.056],
    [1, 0.096],
  ]
  const ring = (j, i) => {
    const [v, radius] = profile[j],
      a = (i * PI) / 6
    const rad = radius * (1 + (i % 2 ? -1 : 1) * (0.033 + 0.128 * v ** 4))
    return [
      x + lean * v + cos(a) * rad,
      y + v * h + (j === 5 ? 0.026 * sin(3 * a) : 0),
      z + sin(a) * rad * 1.12,
    ]
  }
  for (let i = 0; i < 12; i++) {
    for (let j = 0; j < 5; j++) {
      b.face(
        ring(j, i),
        ring(j, i + 1),
        ring(j + 1, i + 1),
        ring(j + 1, i),
        i === 3 ? tint(colour, 0.8) : colour,
        'cloth',
        undefined,
        [0.83, 0.91, 1, 0.94],
      )
    }
  }
  b.cyl(x + 0.9 * lean, y + h * 0.9, z, 0.079, 0.079, 0.04, 0x704a2a, 9, null, 'cloth')
}

function hayLoad(b, r) {
  // Irregular, loose hay with cut ends overhanging the boards.
  const ring = (i, j) => {
    const a = (i * PI) / 10,
      amount = [0.81, 1, 0.78, 0.4, 0.014][j]
    const rib = amount * (1 + 0.052 * sin(9 * a) + 0.045 * cos(5 * a))
    return [
      rib * 0.692 * Math.sign(cos(a)) * Math.abs(cos(a)) ** 0.58,
      [0.8, 1.31, 1.61, 1.81, 1.84][j] + 0.055 * amount * sin(7 * a),
      -0.514 + rib * 1.003 * Math.sign(sin(a)) * Math.abs(sin(a)) ** 0.69,
    ]
  }
  for (let i = 0; i < 20; i++) {
    for (let j = 0; j < 4; j++) {
      b.face(
        ring(i, j),
        ring(i + 1, j),
        ring(i + 1, j + 1),
        ring(i, j + 1),
        tint(0xffebad, 0.76 + r() * 0.34),
        'straw',
        [0.19, 0.38],
        [0.78, 0.8, 1, 1],
      )
    }
    for (let j = 0; j < 5; j++) {
      const [x, y, z] = ring(i + r(), 1)
      const u = x * (1.04 + r() * 0.075),
        v = Math.max(-1.625, z + (r() - 0.5) * 0.12)
      const h = y - 0.069 - 0.2 * r()
      b.face(
        [x - 0.029, y, z + 0.036],
        [x + 0.029, y, z - 0.036],
        [u, h, v],
        [u - 0.004, h, v + 0.005],
        pick(r, [0xf1c86b, 0xdca847, 0xb97a28]),
        'base',
      )
    }
  }
}

export function cart(b, seed, hay = false) {
  const r = random(seed)
  mark(b, 0, 0.7, -0.3, 1.25, wares.cart)
  mark(b, 0, 1.15, -0.52, 0.7, hay ? foods.hay : foods.sack)
  const paint = pick(r, [oak, ash, 0x975335, 0x6b5943, 0x6b7760])
  b.box(0, 0.55, -0.44, 1.41, 0.112, 0.11, oak, null, 'wood')
  b.box(0, 0.731, -0.52, 1.11, 0.068, 1.86, oak, null, 'wood')
  for (const s of sides) {
    wheel(b, s, r)
    b.beam([s * 0.422, 0.645, -1.454], [s * 0.365, 0.69, 1.355], 0.094, 0.082, oak)
    b.rod([s * 0.365, 0.69, 1.326], [s * 0.36, 0.698, 1.62], 0.038, ash, 8, 0.031)
    b.beam([s * 0.42, 0.016, 0.62], [s * 0.384, 0.672, 0.365], 0.085, 0.08, oak)
    for (const z of [-1.38, -0.52, 0.345])
      b.beam([s * 0.536, 0.69, z], [s * 0.596, 1.255, z], 0.059, 0.063, ash)
    for (let i = 0; i < 3; i++) {
      const y = 0.83 + i * 0.148
      b.box(s * (0.503 + i * 0.015), y, -0.52, 0.035, 0.126, 1.85, tint(paint, 0.9 + r() * 0.2), null, 'wood')
      b.box(0, y, -0.52 + s * 0.899, 1.014 + i * 0.029, 0.126, 0.035, paint, null, 'wood')
    }
  }
  if (hay) hayLoad(b, r)
  else
    for (const x of [-0.24, 0.24])
      for (let i = 0; i < 3; i++) sack(b, x, 0.762, -1.1 + i * 0.57, 0.57 + r() * 0.32, r)
}

function awning(b, dye, r) {
  const n = r() < 0.5 ? 9 : 11
  const fold = (i, j) => {
    const x = 3.16 * (i / (2 * n) - 0.5),
      t = j / 5
    const y = 2.567 - 0.339 * t - (0.074 + (i % 2) * 0.032) * sin(t * PI)
    const z = -0.708 + t * 1.409
    return [x, y, z]
  }
  for (let i = 0; i < 2 * n; i++) {
    const colour = floor(i / 2) % 2 ? linen : dye
    for (let j = 0; j < 5; j++)
      fabric(b, [fold(i, j), fold(i + 1, j), fold(i + 1, j + 1), fold(i, j + 1)], colour,
        i / n, (i + 1) / n, 0.116 * sin(PI * j / 5), 0.116 * sin(PI * (j + 1) / 5))
    const edge = (k, drop) => {
      const [x, y, z] = fold(k, 5)
      return [x, y - drop * (0.162 + (k % 2) * 0.057), z + drop * (0.015 + (k % 2) * 0.038)]
    }
    for (const [a, c, tint] of [
      [0, 0.78, colour],
      [0.78, 0.87, 0xe6ac55],
      [0.87, 1, colour],
    ])
      fabric(b, [edge(i, a), edge(i + 1, a), edge(i + 1, c), edge(i, c)], tint,
        i / n, (i + 1) / n, 0.218 * a, 0.218 * c)
  }
}

function greengrocer(b, r) {
  const crates = [0xbc3823, 0xc7c455, 0xeac084, 0x6f983f]
  const start = floor(4 * r())
  for (let j = 0; j < 4; j++) {
    const x = (j - 1.5) * 0.654,
      type = (j + start) % 4
    b.box(x, 0.96, 0.347, 0.595, 0.125, 0.495, tint(crates[type], 0.36))
    mark(b, x, 1.06, 0.347, 0.3, [foods.apples, foods.pears, foods.turnips, foods.coleworts][type])
    for (const s of sides) {
      b.box(x, 0.96, 0.347 + s * 0.258, 0.64, 0.139, 0.024, ash, null, 'wood')
      b.box(x + s * 0.302, 0.96, 0.347, 0.023, 0.139, 0.501, ash, null, 'wood')
    }
    const n = type === 3 ? 3 : 5
    for (let u = 0; u < n; u++)
      for (let v = 0; v < n - 1; v++) {
        const X = x + ((u + 0.5) / n - 0.5) * 0.573 + 0.016 * r()
        const Z = 0.108 + ((v + 0.5) * 0.48) / (n - 1)
        const Y = 1.122 + 0.02 * r() - 0.23 * Math.hypot(X - x, Z - 0.347)
        const size = (0.55 + 0.086 * r()) / n
        b.oval(X, Y, Z, size, size, size, tint(crates[type], 0.65 + r() * 0.64), [r(), r(), r()])
        if (type === 1) b.oval(X + 0.012, Y + 0.052, Z, 0.079, 0.098, 0.077, 0xb9bc50, [0, r(), -0.24])
        if (type < 2 && r() < 0.51)
          b.oval(X + 0.03, Y + (type ? 0.096 : 0.054), Z, 0.074, 0.012, 0.032, 0x54662f, [0, r(), 0.45])
        if (type >= 2)
          for (let k = 0; k < 4; k++) {
            const a = (k * PI) / 2 + r() * 0.5,
              d = type === 3 ? 0.11 : 0.052
            b.face(
              [X, Y + 0.056, Z],
              [X + d * cos(a - 0.6), Y + 0.098, Z + d * sin(a - 0.6)],
              [X + d * cos(a), Y + 0.139 + r() * 0.05, Z + d * sin(a)],
              [X + d * cos(a + 0.6), Y + 0.104, Z + d * sin(a + 0.6)],
              pick(r, [0x5a783f, 0x88a756, 0x50714b]),
              'base',
            )
          }
      }
  }
}

function mercer(b, dye, r) {
  for (const x of [-0.944, 0.944]) {
    const count = 4 + floor(r() * 4)
    mark(b, x, 0.95 + count * 0.042, 0.306, 0.38, wares.cloth)
    for (let j = 0; j < count; j++) {
      const c = pick(r, dyes)
      b.local(x, 0.947 + j * 0.084, 0.306, (r() - 0.5) * 0.154, () => {
        b.box(0, 0, 0, 0.581, 0.084, 0.46, c, null, 'cloth')
        b.wall([-0.29, 0.231], [0.29, 0.231], -0.018, -0.005, linen, 'cloth')
      })
    }
  }
  for (let j = 0; j < 3; j++) {
    const x = (j - 1) * 0.36,
      y = 0.914,
      low = 0.26 + r() * 0.34
    const c = [linen, dye, pick(r, dyes)][j]
    b.face(
      [x - 0.178, y, 0.003],
      [x + 0.178, y, 0.003],
      [x + 0.178, y, 0.706],
      [x - 0.178, y, 0.706],
      c,
      'cloth',
    )
    b.wall([x - 0.178, 0.706], [x + 0.178, 0.706], low, y, c, 'cloth')
    for (const a of [0.027, 0.05, 0.109])
      b.wall([x - 0.178, 0.708], [x + 0.178, 0.708], low + a, low + a + 0.012, 0xe8a74c, 'cloth')
    const h = 0.75 + r() * 0.26
    b.cyl(x, y + h / 2, 0.198, 0.132, 0.132, h, pick(r, dyes), 12, null, 'cloth')
    b.cyl(x, y + h, 0.198, 0.049, 0.049, 0.025, oak, 8, null, 'wood')
    for (const k of [0.13, h - 0.13]) b.cyl(x, y + k, 0.198, 0.136, 0.136, 0.022, hemp, 12)
  }
}

export function stall(b, seed, produce = true) {
  const r = random(seed),
    dye = pick(r, dyes)
  for (const s of sides) {
    const x = s * 1.424
    b.post([x, -0.62], 0, 2.492, 0.081, oak)
    b.post([x, 0.59], 0, 2.151, 0.081, oak)
    b.beam([x, 2.44, -0.62], [x, 2.102, 0.59], 0.081, 0.08, oak)
    b.beam([x, 1.71, 0.59], [x * 0.74, 2.15, 0.59], 0.056, 0.057, ash)
    b.bar([x, -0.644], [x, 0.641], 0.77, 0.098, 0.078, oak)
    b.post([x, 0], 0, 0.82, 0.075, oak)
    const y = s > 0 ? 2.181 : 2.493
    b.bar([-1.562, 0.617 * s], [1.562, 0.617 * s], y, 0.084, 0.093, ash)
    for (const k of [0, 0.034]) b.cyl(x, 2.044 + k, 0.59, 0.065, 0.065, 0.032, hemp, 8)
  }
  for (let j = 0; j < 4; j++)
    b.box(0, 0.864, 0.075 + j * 0.176, 2.742, 0.081, 0.174, tint(ash, 0.84 + 0.2 * r()), null, 'wood')
  for (const z of [0.03, 0.59]) b.bar([-1.463, z], [1.463, z], 0.754, 0.14, 0.091, oak)
  awning(b, dye, r)
  if (produce) {
    greengrocer(b, r)
    balance(b, 0, 2.18, 0.613)
  } else mercer(b, dye, r)
}

// Used both on the fishmonger's shutter and on the stone slab inside.
export function fish(b) {
  b.ball(0, 0, 0.055, 0.138, 0.089, 0.416, 0x9bb4b1, null, 10)
  b.oval(-0.042, 0.027, 0.055, 0.058, 0.045, 0.381, 0x385961)
  b.oval(0, 0.018, -0.181, 0.042, 0.018, 0.181, 0x587777)
  b.oval(0.037, 0.026, 0.046, 0.052, 0.038, 0.287, 0xd8dac5, [0, 0, -0.33])
  b.oval(-0.042, 0.033, -0.029, 0.054, 0.022, 0.086, 0x48737c, [0, 0.431, 0])
  for (let i = 0; i < 5; i++)
    b.oval(-0.006, 0.042, 0.117 - 0.041 * i, 0.031, 0.009, 0.011, 0x58777f, [0, 0.391, 0])
  for (const j of sides)
    b.oval(j * 0.034, 0.015, -0.223, 0.041, 0.02, 0.142, 0x5c7674, [0, -j * 0.64, 0])
  b.ball(0, 0.035, 0.203, 0.024, 0.017, 0.024, 0x2a181a, null, 6)
}

// Narrow horizontal strips alternate over and under the upright withies.
// All the strips use the ordinary wood batch, including the turned lip.
function hamper(b, x, y, z, w, d) {
  const n = 20
  const ring = (j, k) => {
    const a = j * PI * 2 / n
    const scale = 0.832 + 0.026 * k + ((j + k) % 2) * 0.034
    return [x + w * scale * cos(a), y + 0.031 * k, z + d * scale * sin(a)]
  }
  for (let i = 0; i < n; i++) {
    const p = ring(i, 0), q = ring(i, 6)
    b.rod(p, q, 0.011, 0xaf7436, 4)
    for (let j = 0; j < 6; j++)
      b.face(ring(i, j), ring(i + 1, j), ring(i + 1, j + 1), ring(i, j + 1),
        j % 2 === 0 ? 0xc49050 : 0xe7b770, 'wood', [0.17, 0.03], [0.52, 0.67, 1.1, 1.11])
    b.rod(q, ring(i + 1, 6), 0.017, 0xc7904d, 5)
  }
  b.ball(x, y + 0.115, z, 1.82 * w, 0.086, 1.76 * d, 0x59311b, null, 10)
}

function apple(b, x, y, z, size, c, pear, angle) {
  const top = (pear ? 0.78 : 0.447) * size
  b.ball(x, y, z, size, 0.918 * size, size, c, [0, angle, 0.058], 7)
  if (pear) b.ball(x, y + size * 0.35, z, size * 0.686, 0.84 * size, size * 0.68, c, [0, angle, -0.14], 6)
  const tip = [x + 0.014 * sin(angle), y + top + 0.029, z + 0.014 * cos(angle)]
  b.rod([x, y + top - 0.016, z], tip, 0.005, 0x5c3520, 4)
  if (angle > 0) {
    const dx = 0.093 * cos(angle), dz = 0.093 * sin(angle)
    b.face(tip, [x + dx * 0.52 - 0.23 * dz, tip[1] + 0.02, z + dz * 0.52 + 0.23 * dx],
      [x + dx, tip[1] + 0.009, z + dz],
      [x + dx * 0.52 + 0.23 * dz, tip[1] - 0.011, z + dz * 0.52 - 0.23 * dx],
      0x739348, 'base', null, [0.6, 1.15, 0.85, 0.67])
  }
}

// Apples and pears are heaped into three wicker baskets. The grocer
// measures pepper and ginger out of open sacks beside the fruit.
export function quayWares(b, x, w, fruit, seed) {
  const r = random(seed)
  const width = Math.min(w * 0.131, 0.495)
  for (const j of [-1, 0, 1]) {
    const X = x + j * w * 0.298
    if (j === 0 && !fruit) {
      for (const dir of sides) {
        const at = X + dir * width * 0.48
        const h = dir > 0 ? 0.363 : 0.285
        const a = width * 0.39
        b.lathe(at, 0.868, 0.78, [[0, a * 0.77], [0.089, a], [h - 0.073, a * 0.942],
          [h - 0.044, a * 1.043], [h, a], [h, a * 0.87], [h - 0.042, a * 0.83]], 0xd6b081, 12, 1.18, 0.119)
        b.cyl(at, 0.856 + h, 0.78, a * 0.801, a * 0.8, 0.043, dir > 0 ? 0x42251c : 0x94602c, 10)
        for (let i = 0; i < 23; i++) {
          const phase = i * 2.4, d = a * 0.15 * Math.sqrt(i)
          b.oval(at + sin(phase) * d, 0.893 + h - d * 0.118, 0.78 + cos(phase) * d,
            0.032, 0.026, dir > 0 ? 0.031 : 0.063, dir > 0 ? 0x573727 : 0xe8ad59, [0, phase, 0])
        }
        b.rod([at, 0.885 + h, 0.78], [at + dir * 0.076, 1.057 + h, 0.693], 0.015, ash, 5, 0.009)
      }
      continue
    }
    const pear = j === 1
    const dye = pear ? 0xb8bc50 : j === 0 ? 0xb8281b : 0xd88927
    hamper(b, X, 0.867, 0.763, width, 0.325)
    mark(b, X, 1.102, 0.763, width, pear ? foods.pears : foods.apples)
    for (let i = 0; i < 17; i++) {
      const a = i * 2.4, radius = Math.sqrt(i / 17)
      const y = 1.187 - radius * 0.159 + r() * 0.032
      apple(b, X + sin(a) * radius * width * 0.8, y, 0.762 + cos(a) * radius * 0.243,
        0.132 + r() * 0.028, tint(dye, 0.71 + r() * 0.67), pear, i % 3 ? a : -a)
    }
  }
}

// A merchant's small hanging balance, suspended from the front crossbar.
export function balance(b, x, y, z) {
  const brass = 0xc99039, thread = 0xe3c58e
  b.rod([x, y, z], [x, y - 0.201, z], 0.008, iron, 5)
  b.rod([x - 0.304, y - 0.195, z], [x + 0.304, y - 0.207, z], 0.012, brass)
  b.ball(x, y - 0.199, z, 0.056, 0.054, 0.055, 0xe1be64, null, 6)
  for (const i of sides) {
    const u = x + 0.261 * i, h = y - 0.2 - i * 0.005
    for (let j = 0; j < 3; j++) {
      const a = j * PI * 2 / 3
      b.rod([u, h, z], [u + 0.153 * sin(a), h - 0.308, z + 0.153 * cos(a)], 0.0035, thread, 4)
    }
    b.lathe(u, h - 0.361, z, [[0, 0], [0.002, 0.057], [0.019, 0.111], [0.053, 0.159],
      [0.062, 0.162], [0.061, 0.15], [0.011, 0.053], [0.011, 0]], brass, 12)
    b.cyl(u, h - 0.304, z, 0.164, 0.163, 0.01, 0xf6c365, 12, null, 'metal')
  }
}

export function garland(b, x, y, z, seed, clock) {
  const r = random(seed)
  const end = [x, y - 0.147, z]
  b.rod([x, y, z], end, 0.008, hemp, 4)
  mark(b, x, y - 0.334, z, 0.17, foods.herbs)
  for (let i = 0; i < 18; i++) {
    const a = i * 2.4, d = 0.03 + 0.127 * r()
    const h = 0.173 + r() * 0.198, u = sin(a), v = cos(a)
    const at = (t, w) => [x + u * d * t + w * v, end[1] - h * t, z + v * d * t - w * u]
    const c = pick(r, [0x71822f, 0x98ae52, 0x596831, 0x678849])
    fabric(b, [at(1, 0), at(0.67, 0.032), at(0.13, 0.001), end], c, 0, 0.04, h * 0.43, 0,
      [0.59, 1.22, 0.82, 0.42], clock)
    fabric(b, [at(0.67, -0.032), at(1, 0), end, at(0.13, -0.001)], c, 0, 0.04, h * 0.43, 0,
      [0.85, 0.5, 0.45, 0.83], clock)
  }
  b.cyl(x, end[1] - 0.01, z, 0.046, 0.045, 0.024, 0xad5530, 7)
}

// A bush of ivy over the serving ledge. The sill and both brackets sit
// against the wall, leaving the doorway and centre of the casement clear.
export function aleWindow(b, x, y, w, z, seed) {
  const r = random(seed)
  const side = seed & 8 ? 1 : -1
  const ink = 0x44271e
  const pottery = random(seed ^ 0xc0e8)
  const clay = pick(pottery, [0x935231, 0xa76740, 0x897244, 0xb47848])
  const glaze = pick(pottery, [0x617849, 0x557979, 0x81442d, 0xb77b35])
  const pewter = pick(pottery, [0xb8b6a5, 0xd2c4ae, 0xa29d8d])
  b.local(x, y, z, 0, () => {
    const len = Math.min(w, 2.149)
    b.box(0, -0.04, 0.137, len, 0.081, 0.279, oak, null, 'wood')
    b.box(0, -0.022, 0.277, len, 0.022, 0.022, 0xc48954, null, 'wood')
    for (const sign of sides) {
      const u = sign * len * 0.389
      b.beam([u, -0.076, 0.221], [u, -0.288, -0.061], 0.066, 0.063, ink)
      b.cyl(u, -0.046, 0.288, 0.015, 0.015, 0.014, hemp, 6, [PI / 2, 0, 0], 'metal')
    }
    if (w < 1.06) return
    const j = side * len * 0.31
    // A thrown body and a dipped shoulder, a turned lip and a dark mouth.
    b.lathe(j, 0, 0.139, [[0, 0.064], [0.017, 0.071], [0.029, 0.064],
      [0.109, 0.097], [0.163, 0.096]], clay, 12)
    b.lathe(j, 0, 0.139, [[0.163, 0.096], [0.179, 0.094], [0.24, 0.046],
      [0.281, 0.044], [0.29, 0.054], [0.303, 0.054], [0.305, 0.043], [0.274, 0.038]], glaze, 12)
    b.lathe(j, 0, 0.139, [[0.177, 0.095], [0.182, 0.094]], 0xe1b672, 12)
    b.cyl(j, 0.275, 0.139, 0.039, 0.039, 0.002, ink, 10)
    const h = (t) => [j + side * (0.047 + 0.082 * sin(PI * t) + 0.04 * t), 0.193 + 0.069 * cos(PI * t), 0.139]
    for (let i = 0; i < 5; i++) b.rod(h(i / 5), h((i + 1) / 5), 0.012, glaze, 5)
    const tall = pottery() > 0.5
    for (const u of [j - side * 0.22, -j]) {
      const height = tall ? 0.161 : 0.116
      const depth = 0.122 + 0.07 * pottery()
      b.lathe(u, 0, depth, [[0, 0.052], [0.012, 0.06], [0.024, 0.044], [height - 0.018, 0.058],
        [height - 0.009, 0.065], [height, 0.063], [height, 0.056], [height - 0.02, 0.053]], pewter, 10)
      b.cyl(u, height - 0.019, depth, 0.054, 0.054, 0.002, ink, 10)
    }
    const u = -side * len * 0.41
    b.rod([u, 1.397, -0.08], [u, 1.397, 0.391], 0.023, iron, 5)
    b.rod([u, 1.404, 0.36], [u, 1.182, 0.36], 0.009, hemp, 5)
    for (let j = 0; j < 42; j++) {
      const a = j * 2.4, rad = 0.127 + r() * 0.113
      const dx = cos(a), dz = sin(a)
      const y = 1.277 - r() * 0.246
      const point = (t, v) => [u + dx * t - dz * v, y - t * 0.73, 0.359 + dz * t + dx * v]
      b.face(point(rad, -0.086), point(rad, 0.086), point(0.031, 0.076), point(0.031, -0.076),
        pick(r, [0x687831, 0x829441, 0x56734c, 0x516032, 0xad732a]), 'ivy', [1, 1], [0.74, 1, 0.76, 0.67])
    }
  })
}
