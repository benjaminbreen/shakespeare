// The two entrances lead to the inner room and to the narrow passage
// alongside it. See the site notes for which parts of this plan are guesses.
import { mul } from '../places/craft.js'
import { blaze } from '../places/hearth.js'
import { arch } from '../houses/crosby-craft.js'
import { vineMaterials, paintedCloth } from './vine.js'
import { cask, reckon, wineService } from './vintner.js'

const dark = 0x45231b,
  oak = 0x783923,
  wax = 0xb2763c,
  red = 0x873333,
  green = 0x28574b
const gold = 0xddab54,
  ivory = 0xffdfab
const { PI, cos, sin } = Math

function frame(m) {
  const { b, o, box, post } = m
  function stud(x) {
    post(x, 0, 0, 2.91, 0.164, dark)
    for (const y of [0.18, 0.28, 1.85, 2.04, 2.11]) box(x, y, 0, 0.208, 0.055, 0.226, oak)
    for (const s of [-1, 1]) {
      box(x, 1.1, s * 0.093, 0.072, 1.51, 0.036, oak)
      box(x, 1.1, s * 0.111, 0.014, 1.49, 0.019, wax)
      b.ball(x, 1.95, s * 0.093, 0.087, 0.095, 0.049, wax, null, 8)
    }
  }
  function panel(x, w) {
    box(x, 1.45, 0, w, 2.9, 0.122, 0xe1b680, 'plaster')
    box(x, 0.61, 0, w, 1.22, 0.151, dark)
    const n = Math.round(w / 0.41)
    for (const s of [-1, 1]) {
      for (let i = 0; i < n; i++) {
        const u = x + w * ((i + 0.5) / n - 0.5)
        box(u, 0.64, s * 0.08, w / n - 0.05, 0.96, 0.041, oak)
        box(u, 0.64, s * 0.105, w / n - 0.104, 0.87, 0.035, 0x8d4d2e)
        box(u, 0.64, s * 0.127, 0.086, 0.086, 0.011, wax, 'wood', [0, 0, 0.785])
      }
      for (const y of [0.117, 1.196, 1.253, 2.298])
        box(x, y, s * 0.085, w, 0.068, 0.092, y > 1.22 ? oak : dark)
    }
    stud(x - w / 2)
    stud(x + w / 2)
    for (const s of [-1, 1])
      b.beam([x + s * w * 0.47, 1.31, 0], [x + s * w * 0.23, 2.3, 0], 0.116, 0.178, dark)
  }
  const z = -6.73
  for (const [x, w] of [
    [-2.81, 3.52],
    [1.84, 1.56],
    [4.38, 0.44],
  ]) {
    b.local(x, 0, z, 0, () => panel(0, w))
    o.block(x, z, w, 0.21, true)
  }
  box(0, 2.59, z, 9.1, 0.61, 0.175, dark)
  for (const s of [-1, 1]) {
    for (const [y, c] of [
      [2.285, oak],
      [2.347, wax],
      [2.608, wax],
      [2.679, oak],
    ])
      box(0, y, z + s * 0.103, 9.1, 0.04, 0.083, c)
    b.wall(
      [-s * 4.5, z + s * 0.094],
      [s * 4.5, z + s * 0.094],
      2.36,
      2.59,
      0xffffff,
      'vine',
      undefined,
      [7, 1],
    )
  }
  for (const [centre, w] of [
    [0, 1.98],
    [3.39, 1.45],
  ]) {
    b.local(centre, 0, z, 0, () => {
      arch(b, w, 2.046, 0.278, 0, 0.15, dark)
      for (const s of [-1, 1]) {
        arch(b, w - 0.056, 2.054, 0.276, s * 0.082, 0.042, wax, 'wood')
        box(0, 0.019, s * 0.022, w, 0.016, 0.17, oak)
      }
    })
    o.block(centre, z, w, 0.176, 'lintel')
  }
  // Narrow service hatch at a standing person's eye height. The low
  // sill and split shutters leave a clear view of the table beyond.
  b.local(2.39, 0, -9.8, -PI / 2, () => {
    panel(-1.95, 2.12)
    panel(1.95, 2.12)
    box(0, 0.557, 0, 1.79, 1.114, 0.172, oak)
    box(0, 2.46, 0, 1.79, 0.963, 0.158, 0xf4d49b, 'plaster')
    for (const y of [1.12, 1.965]) box(0, y, 0, 1.92, 0.089, 0.32, dark)
    for (const s of [-1, 1]) {
      box(s * 0.661, 1.55, 0, 0.39, 0.82, 0.068, green)
      for (const y of [1.28, 1.85]) box(s * 0.666, y, 0, 0.39, 0.055, 0.112, dark)
      box(s * 0.47, 1.55, 0, 0.051, 0.82, 0.144, wax)
    }
    for (let i = -3; i <= 3; i++) box(i * 0.112, 1.874, 0, 0.023, 0.148, 0.032, oak)
    for (let i = -2; i <= 2; i++) box(i * 0.31, 0.588, 0, 0.272, 0.851, 0.219, dark)
  })
  o.block(2.39, -9.8, 0.208, 6.03, true)
  for (const z of [-2.2, -5.02, -8.2, -10.94]) {
    box(0, 2.838, z, 9.1, 0.215, 0.214, dark)
    box(0, 2.706, z, 9.1, 0.058, 0.235, oak)
    for (const s of [-1, 1]) {
      b.beam([s * 4.402, 1.952, z], [s * 3.51, 2.809, z], 0.121, 0.156, oak)
      post(s * 4.42, z, 0, 2.81, 0.131, dark)
    }
  }
}

function settle(m, x, z, w, a) {
  const { b, box, block } = m
  block(
    x,
    z,
    w,
    0.568,
    () => {
      box(0, 0.457, 0, w, 0.081, 0.53, oak)
      box(0, 0.345, 0, w, 0.138, 0.447, dark)
      for (const side of [-1, 1]) {
        for (const v of [-1, 1]) box(side * (w / 2 - 0.088), 0.231, v * 0.2, 0.11, 0.462, 0.114, oak)
        box(side * (w / 2 - 0.063), 0.652, 0, 0.071, 0.315, 0.46, dark)
        box(side * (w / 2 - 0.059), 0.79, 0, 0.119, 0.06, 0.573, wax)
        b.ball(side * (w / 2 - 0.05), 1.406, -0.246, 0.116, 0.122, 0.119, wax, null, 8)
      }
      box(0, 0.914, -0.236, w, 0.854, 0.078, dark)
      const n = Math.round(w / 0.426)
      for (let i = 0; i < n; i++) {
        const u = ((i + 0.5) / n - 0.5) * w
        box(u, 0.932, -0.195, w / n - 0.052, 0.674, 0.044, wax)
        box(u, 0.932, -0.16, w / n - 0.086, 0.634, 0.036, oak)
        box(u, 0.932, -0.13, 0.156, 0.156, 0.035, dark, 'wood', [0, 0, PI / 4])
        b.ball(u, 0.932, -0.109, 0.071, 0.071, 0.028, wax, null, 7)
      }
      for (const y of [0.559, 1.286, 1.354]) box(0, y, -0.216, w + 0.035, 0.053, 0.16, oak)
    },
    a,
  )
}

// Tables, the game of points and men. The player's dice remain where
// they fell and the position can be examined from either end.
function tables({ b, box, band }) {
  box(0, 0.878, 0, 0.856, 0.041, 0.61, dark)
  for (const s of [-1, 1]) {
    box(s * 0.205, 0.901, 0, 0.386, 0.017, 0.574, 0xd89a58)
    for (const e of [-1, 1]) {
      box(0.209 * s, 0.92, 0.288 * e, 0.411, 0.05, 0.021, oak)
      box(0.409 * s, 0.92, 0.14 * e, 0.02, 0.05, 0.575 / 2, oak)
      for (let k = 0; k < 6; k++) {
        const x = (0.051 + k * 0.061) * s,
          z = 0.276 * e
        b.face(
          [x - 0.028, 0.912, z],
          [x + 0.028, 0.912, z],
          [x + 0.003, 0.912, 0.053 * e],
          [x - 0.003, 0.912, 0.053 * e],
          k % 2 ? red : green,
          'base',
        )
        const count = s > 0 === e > 0 ? [0, 0, 0, 0, 0, 2][k] : [5, 0, 0, 3, 0, 0][k]
        for (let i = 0; i < count; i++)
          band(x, 0.924, z - e * (0.033 + i * 0.054), 0.026, 0.018, e * s > 0 ? ivory : dark, 12)
      }
    }
  }
  for (const [x, z, n] of [
    [0.251, -0.059, 3],
    [0.143, 0.091, 5],
  ]) {
    box(x, 0.934, z, 0.041, 0.041, 0.041, ivory, 'base')
    for (let i = 0; i < n; i++)
      band(
        x + (i ? (i % 2 ? -0.011 : 0.011) : 0),
        0.955,
        z + (i ? (i === 1 || i === 4 ? -0.011 : 0.011) : 0),
        0.0037,
        0.002,
        dark,
        6,
      )
  }
}

export function* tavern(m, hearth, bartmann) {
  const { b, box, R, block, o, post, candle, table, stool } = m
  yield* vineMaterials(b)
  yield
  frame(m)
  hearth({ ...m, liveFire: true })
  b.material('blaze', blaze())
  b.local(0, 0.169, m.K + 0.814, 0, () => {
    for (const z of [0.12, 0.347])
      b.wall([-0.635, z], [0.635, z], 0.072, z < 0.2 ? 0.814 : 0.571, 0xffffff, 'blaze', undefined, [1, 1])
    for (const x of [-0.52, 0.52]) {
      b.lathe(
        x,
        0,
        0.455,
        [
          [0, 0.048],
          [0.08, 0.045],
          [0.28, 0.022],
          [0.31, 0.051],
          [0.334, 0.031],
          [0.392, 0.021],
          [0.401, 0.039],
        ],
        0x302427,
        8,
      )
      b.ball(x, 0.427, 0.455, 0.052, 0.051, 0.052, 0x996437)
      b.rod([x, 0.13, -0.228], [x, 0.13, 0.45], 0.024, 0x332525, 6)
    }
    for (let i = 0; i < 3; i++)
      b.rod(
        [-0.596, 0.212 - 0.049 * i, 0.25 - 0.164 * i],
        [0.597, 0.145 + 0.032 * i, 0.25 - 0.12 * i],
        0.061,
        0x48251b,
        7,
      )
    for (let i = 0; i < 38; i++)
      b.oval(
        (R() - 0.5) * 1.22,
        0.018 + R() * 0.031,
        0.346 + R() * 0.197,
        0.027,
        0.016,
        0.021,
        i % 5 ? 0x513329 : 0xff6b19,
      )
  })
  yield
  // Broken rushes catch under the settles and along the edge of the bar.
  for (const [x, z] of [
    [-3.24, -2.935],
    [3.514, -2.548],
    [2.3, -4.308],
    [-2.251, -9.95],
    [0.32, -10.83],
    [3.865, -8.576],
  ]) {
    for (let i = 0; i < 29; i++)
      box(
        x + (R() - 0.5) * 0.86,
        0.013 + R() * 0.003,
        z + (R() - 0.5) * 0.87,
        0.009,
        0.003,
        0.047 + 0.224 * R(),
        i % 3 ? 0xa58248 : 0x786037,
        'base',
        [0, R() * PI, 0],
      )
  }
  paintedCloth(m, -4.275, -9.56, PI / 2, 3.11, 1.933)
  paintedCloth(m, 4.263, -3.51, -PI / 2, 2.44, 1.485)
  yield
  // Long bar. The customer sees the reckoning against the casks behind.
  block(-2.625, -3.577, 3.535, 0.844, () => {
    box(0, 0.487, 0, 3.393, 0.968, 0.668, dark)
    for (let i = -3; i <= 3; i++) {
      box(0.48 * i, 0.512, 0.341, 0.417, 0.747, 0.036, oak)
      box(0.48 * i, 0.512, 0.367, 0.356, 0.671, 0.019, wax)
      box(0.48 * i, 0.512, 0.385, 0.325, 0.645, 0.02, oak)
      box(0.48 * i, 0.512, 0.406, 0.147, 0.147, 0.024, green, 'wood', [0, 0, 0.785])
    }
    for (const y of [0.074, 0.93]) box(0, y, 0, 3.5, 0.088, 0.778, oak)
    for (const s of [-1, 1]) box(0, 1.002, s * 0.208, 3.522, 0.083, 0.413, 0x986036)
    box(0, 0.962, 0.395, 3.53, 0.023, 0.037, wax)
    for (const u of [-1.59, 1.59]) post(u, 0, 1.035, 2.83, 0.104, dark)
    box(0, 2.145, 0, 3.31, 0.184, 0.115, dark)
    b.wall([-1.56, 0.061], [1.56, 0.061], 2.069, 2.226, 0xffffff, 'vine', undefined, [3, 1])
    for (let i = -8; i <= 8; i++) {
      b.lathe(
        i * 0.181,
        2.23,
        0,
        [
          [0, 0.043],
          [0.034, 0.06],
          [0.14, 0.021],
          [0.25, 0.042],
          [0.32, 0.027],
          [0.48, 0.054],
        ],
        oak,
        8,
      )
    }
  })
  for (let i = 0; i < 3; i++) {
    const x = -3.848 + i * 1.133
    o.block(x, -5.946, 0.994, 1.255)
    cask(m, x, 0.01, -5.946)
  }
  yield
  reckon(m, -1.943, 1.045, -3.53)
  yield
  candle(-2.763, 1.045, -3.436, 0.214, 1.23)
  bartmann(m, -3.55, 1.044, -3.438)
  m.jug(-3.263, 1.045, -3.71, 1.38, green)
  m.cup(-3.267, 1.045, -3.349)
  m.herbs(-3.73, 2.292, -3.551)
  m.hang(-1.983, -5.297, 2.094, 1.738)
  m.cupboard(-4.063, -1.51, PI / 2)
  yield
  // The window table, with two stools left askew.
  settle(m, 3.976, -3.409, 2.69, -PI / 2)
  block(2.794, -3.302, 1.16, 2.597, () => {
    table(1.16, 2.597, 0.854, oak, true)
    tables(m)
    m.jug(0.181, 0.856, -0.883, 1.173, green)
    m.cup(0.028, 0.856, 0.684)
    m.bowl(0.252, 0.858, 0.852, 0.143, red)
    bartmann(m, -0.386, 0.856, 0.833)
    for (let i = 0; i < 7; i++)
      b.oval(
        0.27 + sin(i * 3) * 0.071,
        0.895 + R() * 0.066,
        0.85 + cos(i * 3) * 0.07,
        0.034,
        0.033,
        0.037,
        0xad7033,
      )
  })
  candle(2.45, 0.858, -4.272, 0.28, 1.69)
  // Keep the passage to the private room and serving hatch clear.
  const floor = { back: -6.3, front: -1.26 }
  stool(1.697, -2.717, 0.475, 0.432, 0.38, floor)
  stool(1.83, -4.251, 0.552, 0.432, -0.307, floor)
  m.hang(0.683, -5.44, 2.093, 1.916)
  // Window seat and a folded cloak left by the door.
  stool(2.6, -0.613, 2.514, 0.421)
  for (let i = 0; i < 5; i++)
    box(
      2.88 + 0.087 * sin(i),
      0.501 + 0.029 * i,
      -0.614,
      0.82,
      0.04,
      0.337,
      i === 3 ? gold : green,
      'cloth',
      [0, i * 0.058, 0],
    )
  yield
  // Table for the offer of service, beyond the screen.
  const x = -1.24,
    z = -9.028
  settle(m, x, -10.026, 2.396, 0)
  block(x, z, 2.397, 1.04, () => {
    table(2.397, 1.04, 0.84, oak, true)
    box(0, 0.845, 0, 1.941, 0.009, 0.977, 0xdac195, 'cloth')
    for (const s of [-1, 1])
      for (const u of [0.834, 0.891]) box(s * u, 0.851, 0, 0.018, 0.006, 0.976, red, 'cloth')
  })
  wineService(m, x, 0.857, z)
  // The glass can leave. Its damp edge stays on the cloth.
  for (let i = 0; i < 24; i++) {
    if (i === 4 || i === 13) continue
    const wet = (a) => [x + 0.342 + 0.034 * sin((a * PI) / 12), 0.854, z - 0.131 + 0.034 * cos((a * PI) / 12)]
    b.rod(wet(i), wet(i + 1), 0.00126, i % 4 ? 0xaf885c : 0xc6a878, 5)
  }
  candle(x + 0.759, 0.858, z - 0.207, 0.173, 1.26)
  stool(-2.946, z, 0.518, 0.454, 0.45)
  m.cupboard(-3.217, -12.318)
  m.hang(-2.835, -8.193, 2.029, 1.562)
  for (const s of [-1, 1]) {
    m.jug(s * 0.759, 1.442, -11.435, 0.856, red)
    b.cyl(s * 0.476, 1.692, -11.64, 0.172, 0.17, 0.031, 0xd2ac76, 20, [1.52, 0, 0])
  }
  b.wall([-1.055, -11.343], [1.055, -11.343], 1.542, 1.913, 0xffffff, 'vine', undefined, [1, 1])
  yield
  // Serving passage, washing place and return shelf outside the hatch.
  m.hang(3.718, -8.509, 2.02, 1.22)
  m.tub(3.81, -12.03)
  m.tub(3.071, -12.052, 0.856)
  m.herbs(3.975, 2.054, -11.688)
  m.crate(4.014, -7.755, 0.623, 0.918, 0.697)
  block(4.092, -10.072, 0.561, 1.758, () => {
    table(0.561, 1.758, 0.854)
    for (let i = 0; i < 4; i++) m.cup(0.045, 0.856, 0.214 * i - 0.116, i % 2 ? 0xcfc2a9 : oak)
    m.bowl(0, 0.856, -0.528, 0.232, 0x897539, 0xd9c9bc)
    m.jug(0.014, 0.856, 0.711, 0.811)
  })
  return {
    title: 'The reckoning',
    detail:
      'A penny for sugar and another for rosewater. Why should a customer take the house’s own cup all the way to the bar?',
    source: 'A London tavern trick in print, 1592',
    url: 'https://www.gutenberg.org/cache/epub/14462/pg14462.html',
    view: [-2.01, 1.63, -2.996],
    focus: [-2.019, 1.203, -3.54],
  }
}
