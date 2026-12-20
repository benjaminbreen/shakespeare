import * as T from 'three'
import { Batch, tint, tau } from '../players/geometry.js'
import { rings, sheet, sweep } from '../players/sculpt.js'

const { sin, cos, PI, abs } = Math
const russet = 0x8c4927,
  hemp = 0xd6a259,
  gold = 0xf7c055,
  cream = 0xffebbd,
  umber = 0x503426
const both = [-1, 1]
const dyes = [0xa0253c, 0x206563, 0x314671, 0xbd561b, 0x6d3048]
const loop = (count, point) => Array.from({ length: count + 1 }, (_, i) => point(i / count))

// A low, open marketing basket. Keep the slats in the same mesh as
// the stock, with the shallow ridges crossing alternate uprights.
function basket(b, bread, herbs = false) {
  const osier = bread ? 0xc88c44 : 0xeab265
  sheet(
    b,
    40,
    16,
    (u, v, i, j) => {
      const cross = j % 2 === 0 ? -0.0015 : 0.002 * sin(((i + j) * PI) / 2)
      return [
        (0.14 + 0.051 * v + cross) * sin(u * tau),
        -0.077 + 0.132 * v,
        (0.103 + 0.043 * v + cross) * cos(u * tau),
        j % 2 ? 0.95 + cross * 82 : 0.55,
      ]
    },
    osier,
    { wrap: true },
  )
  for (let i = 0; i < 20; i++) {
    const a = (i * tau) / 20
    b.rod(
      [0.14 * sin(a), -0.076, 0.103 * cos(a)],
      [0.19 * sin(a), 0.055, 0.146 * cos(a)],
      0.0038,
      0xaf6a34,
      5,
    )
  }
  rings(
    b,
    20,
    [
      [-0.078, 0.002],
      [-0.078, 0.143, 0.107],
      [-0.067, 0.147, 0.11],
    ],
    russet,
  )
  rings(
    b,
    24,
    [
      [0.042, 0.19, 0.146],
      [0.047, 0.198, 0.15],
      [0.058, 0.198, 0.151],
      [0.067, 0.19, 0.145],
      [0.055, 0.181, 0.141],
    ],
    osier,
  )
  for (const s of both) {
    sweep(
      b,
      loop(8, (t) => [
        s * (0.178 + 0.025 * sin(t * PI)),
        0.012 + 0.061 * sin(t * PI),
        0.048 * cos(t * PI),
        0.009,
      ]),
      hemp,
      6,
    )
  }
  b.ball(0, 0.04, 0, 0.354, 0.072, 0.26, bread ? 0x995822 : 0x785320)
  if (bread) {
    for (let j = 0; j < 5; j++) {
      const y = j < 3 ? 0.075 : 0.126,
        z = j < 3 ? (j - 1) * 0.075 : (j - 3.5) * 0.076
      b.local(0, y, z, 0.083 * sin(j * 2), () => {
        b.ball(0, 0, 0, 0.234, 0.084, 0.103, j % 2 ? 0xd38332 : 0xbf6525, null, 10)
        for (let i = -1; i <= 1; i++) {
          sweep(
            b,
            loop(4, (t) => [
              0.045 * i + 0.022 * (t - 0.5),
              0.039 - 0.003 * i * i - 0.006 * cos(PI * t) ** 2,
              0.026 * cos(t * PI),
              0.002 + 0.005 * sin(t * PI),
            ]),
            0xffc66b,
            4,
          )
        }
      })
    }
  } else {
    for (let i = 0; i < 15; i++) {
      const a = (i * tau) / 10
      const x = i < 10 ? 0.144 * sin(a) : 0.063 * sin(2 * a)
      const z = i < 10 ? 0.104 * cos(a) : 0.061 * cos(2 * a)
      const y = (i < 10 ? 0.067 : 0.109) + 0.012 * sin(i * 3.61)
      if (herbs && x < -0.016) {
        b.local(x, y, z, a, () => {
          b.ball(0, -0.006, 0, 0.061, 0.061, 0.061, cream)
          for (let n = 0; n < 6; n++) {
            const angle = (n * tau) / 6
            const Y = 0.09 + 0.038 * cos(3 * i + angle)
            const X = 0.057 * sin(angle),
              Z = 0.048 * cos(angle)
            b.rod([0, 0.015, 0], [X, Y, Z], 0.0038, 0x9ba343, 4, 0.002)
            b.oval(X, Y, Z, 0.041, 0.085, 0.025, [0x5b882f, 0x7d9b32, 0x426638][n % 3], [0.44, angle, 0.21])
          }
        })
        continue
      }
      b.ball(
        x,
        y,
        z,
        0.083,
        0.079,
        0.08,
        [0xdd4220, 0xadbb3e, 0xed8c27, 0xc62326][i % 4],
        [0, 0, 0.24 * cos(a)],
        8,
      )
      b.rod([x, y + 0.029, z], [x + 0.01 * sin(3 * a), y + 0.054, z + 0.009], 0.0033, umber, 4)
      if (i % 3 !== 0)
        b.oval(x + 0.018, y + 0.049, z + 0.007, 0.047, 0.009, 0.022, 0x4b7738, [0.17, a * 0.5, 0.25])
    }
  }
}

// Cloth wrapped in canvas and tied about the girth. The smaller carrier
// has a light packet, with folded ends and a seal beneath the knot.
function bale(b, small, slot) {
  const w = small ? 0.14 : 0.203,
    h = small ? 0.064 : 0.132,
    d = small ? 0.089 : 0.144
  const accent = dyes[slot % 5]
  const round = (s) => Math.sign(s) * Math.pow(abs(s), 0.38)
  const section = (u, v, r = 1) => [w * r * round(sin(tau * u)), v * h, d * r * round(cos(tau * u))]
  const levels = [
    [-1, 0.01],
    [-1, 0.73],
    [-0.91, 0.96],
    [-0.72, 1],
    [-0.25, 1.02],
    [0.34, 1.03],
    [0.73, 0.995],
    [0.94, 0.92],
    [1, 0.76],
    [1, 0.01],
  ]
  sheet(
    b,
    28,
    levels.length - 1,
    (u, v, i, j) => {
      const [a, r] = levels[j],
        fold = sin(48 * u + v * 1.97)
      return [...section(u, a, r + 0.019 * fold), 0.9 + 0.087 * fold - 0.2 * (j < 2)]
    },
    small ? 0xf6dfaf : 0xd4b480,
    { wrap: true },
  )
  for (const s of both) {
    const x = w * s * 0.544
    sweep(
      b,
      loop(22, (u) => [
        x,
        h * 1.027 * round(sin(tau * u)),
        d * 1.025 * round(cos(tau * u)),
        small ? 0.004 : 0.008,
      ]),
      small ? russet : hemp,
      6,
      [1, 0, 0],
    )
    if (!small) {
      for (let j = 0; j < 3; j++) {
        const X = w * s * 1.001
        b.box(X, (j - 1) * 0.055, 0, 0.012, 0.043, 0.156, j === 1 ? gold : accent)
      }
    }
  }
  sweep(
    b,
    loop(26, (u) => [
      w * 1.027 * round(sin(tau * u)),
      h * 1.02 * round(cos(tau * u)),
      0,
      small ? 0.005 : 0.007,
    ]),
    small ? umber : hemp,
    6,
  )
  b.ball(-w * 0.544, h * 1.012, 0, 0.032, 0.024, 0.019, russet)
  for (const s of both) {
    sweep(
      b,
      loop(7, (t) => [-w * 0.544 + s * t * w * 0.43, h + 0.016 * sin(PI * t), s * 0.035 * t, 0.004]),
      russet,
      4,
    )
  }
  if (small) b.cyl(0.041, 0.068, 0.022, 0.021, 0.022, 0.009, 0xb52225, 9)
  else
    for (const y of [-0.09, 0.089]) {
      sheet(b, 28, 1, (u, v) => section(u, (y + v * 0.009) / h, 1.027), accent, { wrap: true })
    }
}

function silk(b, slot) {
  const col = dyes[slot % 5]
  const axis = [0, 0, PI * 0.5]
  b.cyl(0, 0, 0, 0.072, 0.072, 0.421, col, 18, axis)
  for (const s of both) {
    b.cyl(s * 0.214, 0, 0, 0.029, 0.029, 0.019, 0x965630, 10, axis)
    for (const k of [0.142, 0.158]) {
      b.cyl(s * k, 0, 0, 0.073, 0.073, 0.007, gold, 18, axis)
    }
  }
  const fold = (u, v) => [
    (u - 0.5) * 0.27,
    -v * 0.298 + 0.007 * cos(11 * u) * v,
    0.072 + 0.013 * sin(4 * PI * u + 0.56 * v) + 0.035 * v * v,
  ]
  sheet(b, 16, 8, (u, v) => [...fold(u, v), 0.79 + 0.2 * cos(4 * PI * u + 0.56 * v)], col)
  for (const h of [0.072, 0.858, 0.899, 0.932]) {
    sheet(
      b,
      16,
      1,
      (u, v) => {
        const [x, y, z] = fold(u, h + 0.02 * v)
        return [x, y, z + 0.001]
      },
      gold,
    )
  }
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 4; i++) {
      const [x, y, z] = fold(0.12 + 0.25 * i, 0.207 + j * 0.236)
      b.oval(x, y, z + 0.003, 0.033, 0.052, 0.008, 0xf2ad46)
      b.oval(x, y, z + 0.009, 0.017, 0.031, 0.006, col)
    }
}

// Goldsmith’s sample after the 1593 Standing Cup and Cover,
// Cleveland Museum of Art 1968.241. Heights are measured from the foot.
function cup(b) {
  const silver = 0xdad7ce
  b.lathe(
    0,
    0,
    0,
    [
      [0, 0.003],
      [0, 0.035],
      [0.006, 0.035],
      [0.008, 0.032],
      [0.012, 0.026],
      [0.016, 0.019],
      [0.022, 0.012],
      [0.031, 0.008],
      [0.052, 0.008],
      [0.056, 0.015],
      [0.061, 0.019],
      [0.066, 0.015],
      [0.07, 0.01],
      [0.078, 0.012],
      [0.083, 0.021],
      [0.09, 0.029],
      [0.102, 0.034],
      [0.136, 0.036],
      [0.145, 0.037],
      [0.15, 0.036],
      [0.155, 0.032],
      [0.166, 0.019],
      [0.168, 0.012],
      [0.173, 0.007],
      [0.182, 0.005],
      [0.186, 0.012],
      [0.189, 0.011],
      [0.192, 0.001],
    ],
    silver,
    20,
  )
  for (const [y, r, h] of [
    [0.004, 0.0355, 0.004],
    [0.026, 0.011, 0.005],
    [0.056, 0.017, 0.004],
    [0.069, 0.013, 0.003],
    [0.119, 0.036, 0.007],
    [0.141, 0.037, 0.004],
    [0.15, 0.037, 0.005],
    [0.166, 0.02, 0.003],
    [0.185, 0.013, 0.005],
  ]) {
    b.cyl(0, y, 0, r, r, h, gold, 18)
  }
  for (let i = 0; i < 14; i++) {
    b.local(0, 0, 0, (tau * i) / 14, () => {
      b.oval(0, 0.106, 0.034, 0.006, 0.017, 0.003, 0xc88029, [0.04, 0, 0.29])
      b.oval(0, 0.13, 0.036, 0.006, 0.014, 0.003, gold, [0, 0, -0.32])
    })
  }
  b.ball(0, 0.19, 0, 0.006, 0.006, 0.006, gold)
}

// A small glazed shop pot, pinched where the fingers wrap around it.
// The strip of tied cloth meets the same inspection grip as a cup lid.
function drugJar(b) {
  const blue = 0x22456b,
    ivory = 0xf4e6c6
  b.lathe(
    0,
    0,
    0,
    [
      [0, 0.002],
      [0, 0.039],
      [0.008, 0.043],
      [0.016, 0.042],
      [0.024, 0.029],
      [0.058, 0.026],
      [0.074, 0.048],
      [0.088, 0.051],
      [0.132, 0.051],
      [0.144, 0.041],
      [0.153, 0.037],
      [0.16, 0.041],
    ],
    ivory,
    18,
  )
  for (const y of [0.087, 0.095, 0.126, 0.133]) b.cyl(0, y, 0, 0.0516, 0.0516, 0.003, blue, 18)
  for (let i = 0; i < 12; i++)
    b.local(0, 0, 0, (i * tau) / 12, () => {
      b.oval(0, 0.11, 0.0504, 0.009, 0.023, 0.004, blue, [0, 0, 0.51])
      b.ball(0.008, 0.115, 0.05, 0.005, 0.005, 0.005, hemp)
    })
  b.cyl(0, 0.161, 0, 0.043, 0.049, 0.019, 0xe3bb7a, 14)
  b.cyl(0, 0.168, 0, 0.041, 0.045, 0.005, russet, 14)
  b.ball(0, 0.173, 0, 0.086, 0.018, 0.086, 0xeac692)
}

function broom(b) {
  b.cyl(0, 0.721, 0, 0.012, 0.016, 1.442, 0x96542c, 8)
  for (let i = 0; i < 38; i++) {
    const a = (tau * i) / 38,
      r = 0.067 + 0.045 * sin(i * 2.41)
    const x = r * cos(a),
      z = 0.67 * r * sin(a)
    sweep(
      b,
      [
        [x, 0.004 + 0.014 * cos(a * 3), z, 0.004],
        [x * 0.8, 0.102, z * 0.9, 0.009],
        [0.031 * cos(a), 0.254, 0.028 * sin(a), 0.013],
        [0.025 * cos(a), 0.315 + 0.029 * sin(3 * a), 0.02 * sin(a), 0.006],
      ],
      i % 3 ? 0xa17b39 : 0x695727,
      4,
    )
  }
  for (const y of [0.204, 0.231, 0.27]) b.cyl(0, y, 0, 0.047, 0.051, 0.016, 0xc88940, 10)
}

// A rough press impression. The bars suggest stanzas without inventing
// a title or passing off a modern line of verse as a surviving ballad.
function broadside(b) {
  const ink = 0x432a22
  const leaf = (u, v, front = 0) => [
    (u - 0.5) * 0.319,
    (v - 0.5) * 0.246,
    0.015 * cos(u * 2 * PI) + 0.012 * (1 - v) ** 2 + front,
  ]
  sheet(b, 16, 6, (u, v) => [...leaf(u, v), 0.93 - 0.07 * sin(tau * u)], cream)
  const line = (u, v, w, h) =>
    sheet(b, Math.max(1, Math.ceil(w * 18)), 1, (a, j) => leaf(u + a * w, v + j * h, 0.0019), ink)
  for (const k of [0.06, 0.925, 0.957]) line(0.05, k, 0.9, 0.006)
  // A block for the device above three columns of broken lines.
  const emblem = (a, r) => leaf(0.5 + cos(a) * r * 0.732, 0.801 + sin(a) * r, 0.0018)
  sheet(b, 40, 1, (u, v, i) => emblem(tau * u, v ? (i % 2 ? 0.091 : 0.116) : 0.067), ink, { wrap: true })
  sheet(b, 32, 1, (u, v, i) => emblem(tau * u, v ? 0.055 : 0.043), ink, { wrap: true })
  for (let i = 0; i < 2; i++) {
    const x = 0.1 + 0.5 * i
    line(x, 0.794, 0.302, 0.013)
    for (let k = 0; k < 11; k++) {
      line(x + 0.027 * k, 0.821, 0.018, 0.031 + 0.025 * abs(cos(k * 1.23)))
      line(x + 0.027 * k, 0.722, 0.014, 0.032 + 0.021 * abs(sin(k * 2.49)))
    }
  }
  for (let i = 0; i < 3; i++) {
    const x = 0.078 + 0.294 * i
    for (let j = 0; j < 15; j++) {
      if (j % 5 !== 4) {
        const y = 0.642 - 0.039 * j
        const split = 0.067 + 0.037 * sin(i + j * 0.85)
        line(x, y, split, 0.013)
        line(x + split + 0.013, y, 0.121 + 0.028 * cos(i + j * 0.55), 0.013)
      }
    }
  }
}

const builders = {
  bread: (b) => basket(b, true),
  apple: (b, slot, style) => basket(b, false, !!style.herbs),
  porter: (b, s) => bale(b, false, s),
  carrier: (b, s) => bale(b, true, s),
  mercer: silk,
  goldsmith: cup,
  apothecary: drugJar,
  sweep: broom,
  ballad: broadside,
}

// The goods a person of this trade carries, hung from the spine.
export function wares(actor, job, slot, style = {}) {
  const build = builders[job]
  if (!build) return null
  const b = new Batch()
  build(b, slot, style)
  const metal = job === 'goldsmith'
  const material = new T.MeshPhongMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    shininess: metal ? 44 : 7,
    specular: metal ? 0x6d5c41 : 0x0c0807,
  })
  const cargo = new T.Group()
  b.finish(cargo, { base: material })
  cargo.name = 'Wares · ' + job
  if (metal || job === 'apothecary' || job === 'sweep') cargo.scale.setScalar(1 / actor.height)
  actor.spine.add(cargo)
  return cargo
}
