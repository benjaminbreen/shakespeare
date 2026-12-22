// Street furniture in metres. The cart handles and counter face local +Z.
// Everything bakes into the surrounding street's ordinary Frame materials.
import { turned, pitcher, beaker } from './turnery.js'
import { orchard, cole, turnips } from './produce.js'
export { fish } from './produce.js'
import { fabric } from './line-cloth.js'
import { rng } from '../motion.js'
import { mul } from '../rose/fabric.js'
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
    // The outer edge is worn pale. A peg passes through the felloe
    // over each spoke. All these faces travel with the wheel.
    const outer = 0.045 * side
    b.face(a(0.476, outer), c(0.476, outer), c(0.489, outer), a(0.489, outer), 0xc89562,
      'wood', null, [0.63, 0.84, 1.19, 1.05])
    if (!(i % 2)) {
      b.beam(a(0.06, 0), a(0.49, 0), 0.039, 0.039, wood)
      b.face(point(i - 0.083, 0.511, outer), a(0.498, outer), point(i + 0.083, 0.511, outer),
        a(0.525, outer), iron, 'metal')
    }
  }
  const rot = [0, 0, PI / 2]
  b.cyl(x, 0.55, -0.44, 0.111, 0.111, 0.216, ash, 10, rot, 'wood')
  b.cyl(x + side * 0.084, 0.55, -0.44, 0.115, 0.115, 0.028, iron, 10, rot, 'metal')
  b.cyl(x + side * 0.104, 0.55, -0.44, 0.084, 0.1, 0.03, ash, 10, rot, 'wood')
  b.box(x + side * 0.151, 0.552, -0.44, 0.025, 0.166, 0.021, 0x594f41, [0.38, 0, 0], 'metal')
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
  const shade = [0.36, 0.77, 0.94, 1.29, 0.48, 1.13]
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
        [0.22, (profile[j + 1][0] - profile[j][0]) * h],
        [shade[j], shade[j] * 1.04, shade[j + 1] * 1.13, shade[j + 1] * 0.94],
      )
    }
  }
  // The harness can exchange the whole load at once. Keep every
  // bit of the sack, including its ties, in the cloth bin.
  const head = x + 0.9 * lean
  for (const t of [-0.011, 0.011])
    b.cyl(head, y + h * 0.9 + t, z, 0.071, 0.073, 0.019, 0x9b6a3b, 8, null, 'cloth')
  for (const t of [-1, 1]) {
    b.cyl(head + t * 0.021, y + h * 0.84, z + 0.103, 0.008, 0.006, 0.136, hemp, 5, [-0.59, 0, t * 0.35], 'cloth')
    const seam = t > 0 ? 3 : 9
    for (let j = 1; j < 4; j++) {
      const at = (row, i) => {
        const a = ring(row, seam), b = ring(row, seam + i)
        return [a[0] + (b[0] - a[0]) * 0.086, a[1], a[2] + (b[2] - a[2]) * 0.086 + 0.002 * t]
      }
      b.face(at(j, -1), at(j, 1), at(j + 1, 1), at(j + 1, -1), 0xa25531, 'cloth')
    }
  }
}

function hayLoad(b, r) {
  // Irregular, loose hay with cut ends overhanging the boards.
  const ring = (i, j) => {
    const a = (i * PI) / 10,
      amount = [0.67, 0.7, 1, 0.78, 0.4, 0.014][j]
    const rib = amount * (1 + 0.052 * sin(9 * a) + 0.045 * cos(5 * a))
    return [
      rib * (j === 2 ? 0.671 : 0.626) * Math.sign(cos(a)) * Math.abs(cos(a)) ** 0.58,
      [0.796, 1.218, 1.31, 1.61, 1.81, 1.84][j] + 0.055 * amount * sin(7 * a),
      -0.514 + rib * 1.003 * Math.sign(sin(a)) * Math.abs(sin(a)) ** 0.69,
    ]
  }
  for (let i = 0; i < 20; i++) {
    for (let j = 0; j < 5; j++) {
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
    for (let j = 0; j < 6; j++) {
      const [x, y, z] = ring(i + r(), j % 4 === 0 ? 3 : 2)
      const u = x * (1.035 + r() * 0.096),
        v = Math.max(-1.625, z + (r() - 0.5) * 0.12)
      const h = Math.max(1.132, y - 0.048 - 0.341 * r())
      b.face(
        [x - 0.014, y, z + 0.015],
        [x + 0.014, y, z - 0.015],
        [u, h, v],
        [u - 0.004, h, v + 0.005],
        pick(r, [0xf1c86b, 0xdca847, 0xb97a28]),
        'base',
      )
    }
  }
  // Take a section of the actual load for each lashing. Follow the
  // bulge over both rails, then meet at a point along the crown.
  for (const side of [-1, 1]) {
    const left = (j) => ring(10 - 2 * side, j)
    const right = (j) => ring(2 * side, j)
    const low = -0.514 + 0.64 * side
    const rope = [[-0.552, 1.081, low], left(2), left(3), left(4), ring(5 * side, 4),
      right(4), right(3), right(2), [0.552, 1.081, low]]
    for (let i = 1; i < rope.length; i++) b.rod(rope[i - 1], rope[i], 0.017, 0x945a2c, 5)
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
    for (const z of [-1.38, -0.52, 0.345]) {
      b.beam([s * 0.536, 0.69, z], [s * 0.596, 1.255, z], 0.059, 0.063, ash)
      b.box(s * 0.593, 1.227, z, 0.068, 0.032, 0.07, iron, [0, 0, -s * 0.105], 'metal')
      for (const h of [0.835, 1.12]) {
        const x = s * (0.57 + 0.106 * (h - 0.69))
        b.face([x, h - 0.014, z], [x, h, z - 0.014], [x, h + 0.014, z], [x, h, z + 0.014], iron, 'metal')
      }
    }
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
  const plain = dye === dyes[3] || dye === dyes[2]
  const fold = (i, j) => {
    const x = 3.16 * (i / (2 * n) - 0.5),
      t = j / 5
    const y = 2.567 - 0.339 * t - 0.043 * cos(PI * x / 3.16) - (0.074 + (i % 2) * 0.032) * sin(t * PI)
    const z = -0.708 + t * 1.409
    return [x, y, z]
  }
  for (let i = 0; i < 2 * n; i++) {
    const index = floor(i / 2)
    const colour = plain ? (index === 1 || index === n - 2 ? dye : 0xdec79e)
      : index % 2 ? linen : dye
    for (let j = 0; j < 5; j++)
      fabric(b, [fold(i, j), fold(i + 1, j), fold(i + 1, j + 1), fold(i, j + 1)], colour,
        i / n, (i + 1) / n, 0.116 * sin(PI * j / 5), 0.116 * sin(PI * (j + 1) / 5), [0.85, 0.83, 1, 1])
    const edge = (k, drop) => {
      const [x, y, z] = fold(k, 5)
      return [x, y - drop * (0.152 + (k % 2) * 0.023 + 0.048 * sin(k * PI / n) ** 2), z + drop * (0.015 + (k % 2) * 0.038)]
    }
    for (const [a, c, tint] of [
      [0, 0.55, colour],
      [0.55, 0.616, plain ? dye : 0xc99553],
      [0.616, 0.81, colour],
      [0.81, 0.91, plain ? dye : 0xe6ac55],
      [0.91, 1, colour],
    ])
      fabric(b, [edge(i, a), edge(i + 1, a), edge(i + 1, c), edge(i, c)], tint,
        i / n, (i + 1) / n, 0.218 * a, 0.218 * c, i % 2 ? [0.9, 0.72, 0.88, 1] : [0.72, 0.98, 1, 0.81])
  }
}

// Costards, pippins, a red streaked apple and russets, one kind to a crate.
const orchards = [[0xb5a53f, 0xc4933a], [0xc9a640, 0xbd6a33], [0xb2452e, 0xbf7a35], [0xa37a41, 0x9a7a3a]]

function greengrocer(b, r) {
  const crates = [0, 0xc4a64c, 0xf4ead2, 0x7d9a4c]
  const start = floor(4 * r())
  const kind = pick(r, orchards)
  for (let j = 0; j < 4; j++) {
    const x = (j - 1.5) * 0.654, type = (j + start) % 4
    b.box(x, 0.958, 0.347, 0.595, 0.118, 0.495, 0x604329)
    mark(b, x, 1.06, 0.347, 0.3, [foods.apples, foods.pears, foods.turnips, foods.coleworts][type])
    for (const s of sides) {
      b.box(x, 0.96, 0.347 + s * 0.258, 0.64, 0.139, 0.024, ash, null, 'wood')
      b.box(x + s * 0.302, 0.96, 0.347, 0.023, 0.139, 0.501, ash, null, 'wood')
      b.box(x + s * 0.259, 0.967, 0.627, 0.16, 0.047, 0.02, 0xd8ab75, [0, 0, s * 1.57], 'wood')
      for (const h of [0.923, 1.009])
        b.cyl(x + s * 0.259, h, 0.638, 0.007, 0.01, 0.004, iron, 5, [PI / 2, 0, 0])
    }
    const n = type === 3 ? 3 : 5
    for (let u = 0; u < n; u++)
      for (let v = 0; v < n - 1; v++) {
        const X = x + ((u + 0.5) / n - 0.5) * 0.563 + (r() - 0.5) * 0.021
        const Z = 0.108 + ((v + 0.47 + 0.1 * (u % 2) + 0.088 * sin(u * 23 + v * 4)) * 0.48) / (n - 1)
        const Y = 1.102 + 0.043 * r() - 0.18 * Math.hypot(X - x, Z - 0.347)
        const size = (0.52 + 0.104 * r()) / n
        const shade = r(), turn = r() * PI * 2
        const col = tint(type ? crates[type] : kind[shade * 7 % 1 < 0.6 ? 0 : 1], 0.72 + shade * 0.5)
        if (type < 2) orchard(b, X, Y, Z, size, col, type === 1, turn, r() < 0.31)
        else if (type === 3) cole(b, X, Y, Z, size * 1.02, col, turn, 0.3 * sin(turn * 3))
        else turnips(b, X, Y, Z, size * 1.02, col, turn, -0.75 - 0.3 * sin(turn * 3))
      }
  }
}

// A length of wool has a curved fold at the front and a strip of undyed
// selvedge where the two edges overlap. Keep the end returns on the same
// cloth batch as the counter.
export function foldedWool(b, x, y, z, w, h, d, color) {
  b.box(x, y, z - h * 0.27, w, h, d - 0.54 * h, color, null, 'cloth')
  const edge = (k, t) => [x + k * w / 2, y + 0.5 * h * cos(t * PI),
    z + d / 2 - h * 0.535 + h * 0.5 * sin(t * PI)]
  for (let i = 0; i < 5; i++) {
    const a = i / 5, c = a + 0.2
    b.face(edge(-1, a), edge(1, a), edge(1, c), edge(-1, c),
      i === 3 ? 0xe9cf94 : color, 'cloth', [w, 0.038], [1.14, 1.09, 0.74, 0.81])
  }
}

function drape(b, x, y, low, c) {
  const lip = 0.703
  const at = (u, t) => {
    const fold = sin(PI * (u * 3 + t * 0.22)) * 0.037
    return [x + (u - 0.5) * (0.353 - 0.018 * t), y - (y - low - fold * 0.42) * t, lip + 0.007 + (0.044 + fold) * t]
  }
  b.face([x - 0.176, y, 0.003], [x + 0.176, y, 0.003], at(1, 0), at(0, 0), c, 'cloth')
  const edge = [0, 0.36, 0.694, 0.722, 0.831, 0.91, 0.953, 1]
  for (let j = 0; j < 8; j++) {
    const u = j / 8, v = (j + 1) / 8
    for (let k = 1; k < edge.length; k++) {
      const top = edge[k - 1], base = edge[k]
      const gold = k === 3 || k === 6 || (k === 5 && j % 2 === 0)
      const f = 0.8 + 0.24 * sin(PI * 3 * u), g = 0.8 + 0.24 * sin(PI * 3 * v)
      fabric(b, [at(u, top), at(v, top), at(v, base), at(u, base)], gold ? 0xe8b258 : c,
        u, v, top * 0.147, base * 0.147, [f, g, g, f])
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
        foldedWool(b, 0, 0, 0, 0.581, 0.084, 0.46, c)
      })
    }
  }
  for (let j = 0; j < 3; j++) {
    const x = (j - 1) * 0.36, y = 0.914
    const c = [linen, dye, pick(r, dyes)][j]
    drape(b, x, y, 0.257 + r() * 0.32, c)
    const h = 0.75 + r() * 0.26
    const roll = pick(r, dyes)
    b.cyl(x, y + h / 2, 0.198, 0.132, 0.132, h, roll, 12, null, 'cloth')
    b.cyl(x, y + h, 0.198, 0.049, 0.049, 0.025, oak, 8, null, 'wood')
    // A short overlap at the outside edge and two ties hold the bolt.
    b.box(x + 0.031, y + h / 2, 0.331, 0.038, h, 0.013, tint(roll, 0.67), [0, 0.26, 0], 'cloth')
    b.box(x + 0.046, y + h / 2, 0.332, 0.008, h, 0.007, 0xe5bd84, null, 'cloth')
    for (const k of [0.13, h - 0.13]) {
      b.cyl(x, y + k, 0.198, 0.141, 0.141, 0.022, hemp, 12)
      b.rod([x + 0.04, y + k, 0.334], [x + 0.092, y + k - 0.077, 0.327], 0.0065, hemp, 4)
    }
    // Lead alnage seal on a woollen length. London Museum, 2001.71.
    if (j === 1) {
      b.cyl(x + 0.092, y + h - 0.214, 0.33, 0.023, 0.024, 0.006, 0x959490, 9, [PI / 2, 0, 0], 'metal')
      for (const t of [-1, 1])
        b.box(x + 0.092, y + h - 0.213, 0.334, t < 0 ? 0.033 : 0.005, t > 0 ? 0.033 : 0.005, 0.002, 0xd7cbbc)
    }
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
    for (const k of [0, 0.027, 0.054]) b.cyl(x, 2.031 + k, 0.59, 0.065, 0.065, 0.023, hemp, 8)
    b.rod([x - 0.044, 2.007, 0.643], [x + 0.044, 2.095, 0.65], 0.012, hemp, 5)
    b.rod([x + 0.051, 2.021, 0.645], [x - 0.046, 2.091, 0.645], 0.012, hemp, 5)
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
      orchard(b, X + sin(a) * radius * width * 0.8, y, 0.762 + cos(a) * radius * 0.243,
        0.132 + r() * 0.028, tint(dye, 0.71 + r() * 0.67), pear, a, !!(i % 3))
    }
  }
}

// A merchant's small hanging balance, suspended from the front crossbar.
const pan = [[0, 0, 0.4], [0.002, 0.057], [0.019, 0.111], [0.053, 0.159],
  [0.062, 0.162, 1.39], [0.061, 0.15], [0.011, 0.053, 0.67], [0.011, 0, 0.52]]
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
    turned(b, u, h - 0.361, z, pan, brass, 'metal', 14)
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

// One ivy leaf of about length l at p, hanging along t and turned out
// along n. It is folded at the midrib and has two side lobes.
function ivyLeaf(b, p, n, t, l, c, shade) {
  const s = [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]]
  const k = l / (Math.hypot(...s) || 1)
  const at = (along, across, out = 0) =>
    [0, 1, 2].map((i) => p[i] + t[i] * along * l + s[i] * across * k + n[i] * out * l)
  const stem = at(-0.42, 0), mid = at(0.02, 0, 0.13), tip = at(0.62, 0)
  for (const side of sides) {
    const ear = at(-0.36, side * 0.34), lobe = at(0.08, side * 0.56), notch = at(0.17, side * 0.27)
    b.face(mid, stem, ear, lobe, c, 'base', null, shade)
    b.face(mid, lobe, notch, tip, side > 0 ? c : mul(c, 1.13), 'base', null, shade)
  }
}

// The bush that was the sign of drink for sale: ivy tied at the stalks to
// hang from a pole, its head heavier on one side. y is the underside of the
// pole. The leaves are cut shapes in the plain skin, so a bush adds no draw
// to the cell that holds it. The shape is invented; see
// london/notes/street-furniture.md.
export function ivyBush(b, x, y, z, r, size = 1) {
  const green = [0x2f4a22, 0x3b5928, 0x4a6b2e, 0x35522a, 0x58752f]
  const dry = [0x7c6a2e, 0x8a5a28, 0x6b5030]
  const lean = (r() - 0.5) * 0.09
  const cx = x + lean, cy = y - 0.37 * size
  // The dark heart, where no light comes through.
  for (const [u, v, w, d] of [[0, 0.03, 0.01, 0.31], [0.07, -0.08, 0.02, 0.23], [-0.06, 0.09, -0.03, 0.2]])
    b.oval(cx + u * size, cy + v * size, z + w * size, d * size, d * size * 1.1, d * size, 0x1d2b16, [0.3, r() * 3, 0.2])
  const n = 76
  for (let i = 0; i < n; i++) {
    const k = (i + 0.5) / n
    const up = 1 - 2 * k, ring = Math.sqrt(1 - up * up), a = i * 2.39996 + r() * 0.7
    const out = [ring * Math.cos(a), up, ring * Math.sin(a)]
    // Narrow at the binding, full below, with sprigs standing proud.
    const reach = (0.19 + 0.085 * r() + (i % 17 === 0 ? 0.085 : 0)) * size
    const wide = (1 - 0.45 * Math.max(0, up)) * (out[0] * lean > 0 ? 1.14 : 0.94)
    const p = [cx + out[0] * reach * wide, cy + out[1] * reach * 1.12, z + out[2] * reach * wide]
    // Leaves hang tip down, a little out from the bunch.
    const t = [out[0] * 0.55 + (r() - 0.5) * 0.7, -0.8 + (r() - 0.5) * 0.5, out[2] * 0.55 + (r() - 0.5) * 0.7]
    const len = Math.hypot(...t)
    const d = (t[0] * out[0] + t[1] * out[1] + t[2] * out[2]) / len
    const face = out.map((v, j) => v - (d * t[j]) / len)
    const fl = Math.hypot(...face) || 1
    const c = i % 13 === 5 ? pick(r, dry) : pick(r, green)
    const low = 0.78 + 0.22 * Math.max(0, up)
    ivyLeaf(b, p, face.map((v) => v / fl), t.map((v) => v / len), (0.094 + 0.038 * r()) * size, c, [low, low, 1.08, 1.08])
  }
  // The stalks come together at the binding, which is corded to the pole.
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + r()
    b.rod([x + 0.015 * cos(a), y - 0.04, z + 0.015 * sin(a)],
      [cx + 0.14 * size * cos(a), cy + 0.04 * size * (i % 3), z + 0.14 * size * sin(a)], 0.009, 0x57422a, 4)
    if (i < 3)
      b.rod([x + 0.012 * cos(a), y - 0.05, z + 0.012 * sin(a)],
        [x + 0.075 * cos(a * 2), y + 0.07 + 0.03 * r(), z + 0.04 * sin(a * 2)], 0.007, 0x57422a, 4)
  }
  for (const dy of [-0.075, -0.045, -0.015]) b.cyl(x, y + dy, z, 0.042, 0.042, 0.022, 0xb59462, 8)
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
    b.local(j, 0, 0.139, side > 0 ? 0 : PI,
      () => pitcher(b, 0, 0, 0, 1.09, side > 0 ? clay : glaze, true))
    for (const u of [j - side * 0.22, -j]) beaker(b, u, 0, 0.122 + 0.07 * pottery(), pewter, true)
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
