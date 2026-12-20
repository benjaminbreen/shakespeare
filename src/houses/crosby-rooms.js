// Movable furniture is a proposal. A long board and benches leave a
// passage from the west screen door to the hearth and the high end.
import { arch, panel, spill } from './crosby-craft.js'
import { pitcher as jug, beaker, turned } from '../places/turnery.js'
import { field } from '../places/joinery.js'
import { plate } from '../places/plate.js'
import { candleFlame } from '../places/wicks.js'

const { PI, cos, sin } = Math
const half = PI / 2
const both = [-1, 1]
const dark = 0x442619,
  oak = 0x79432a,
  elm = 0xa86c3f,
  gilt = 0xe4a747
const ivory = 0xffedc5,
  iron = 0x382d2a,
  brass = 0xb17e39

function pitcher(b, x, y, z, c) {
  jug(b, x, y, z, 1.21, c)
}
function candle(b, x, y, z) {
  turned(b,
    x,
    y,
    z,
    [
      [0, 0.093],
      [0.021, 0.094],
      [0.036, 0.048],
      [0.106, 0.022],
      [0.117, 0.037],
      [0.135, 0.019],
      [0.174, 0.021],
      [0.188, 0.065],
      [0.2, 0.068],
      [0.209, 0.025],
    ],
    brass, 'metal', 12,
  )
  b.cyl(x, y + 0.317, z, 0.028, 0.031, 0.235, ivory, 8)
  candleFlame(b, x, y + 0.433, z, 0.062)
}

function chest(b, w = 1.35) {
  b.box(0, 0.278, 0, w, 0.476, 0.597, oak, null, 'wood')
  for (const q of [-1,1]) field(b,q*w*.154,.289,.31,w*.234,.314,elm)
  b.box(0, 0.551, 0, w + 0.062, 0.071, 0.647, elm, null, 'wood')
  for (const s of both) {
    b.box(s * w * 0.343, 0.3, 0, 0.056, 0.576, 0.655, iron, null, 'metal')
    for (const h of [0.138, 0.31, 0.467]) b.ball(s * w * 0.343, h, 0.333, 0.022, 0.024, 0.018, brass)
  }
  b.box(0, 0.445, 0.322, 0.163, 0.157, 0.045, iron, [0, 0, PI / 4])
  b.box(0, 0.48, 0.344, 0.028, 0.16, 0.031, brass)
}

function board(b, w, height, depth, fine = false) {
  b.tabletop(w, depth, height, 'Crosby Place')
  b.box(0, height - 0.052, 0, w, 0.104, depth, elm, null, 'wood')
  b.box(0, 0.163, 0, w * 0.84, 0.081, 0.132, oak, null, 'wood')
  for (const s of both) {
    const dx = s * w * 0.37
    b.box(dx, 0.082, 0, 0.127, 0.106, depth * 0.94, dark, null, 'wood')
    for (const d of both) {
      const z = d * depth * 0.315
      if (fine)
        b.lathe(
          dx,
          0.084,
          z,
          [
            [0, 0.068],
            [0.12, 0.069],
            [0.14, 0.038],
            [0.23, 0.092],
            [0.38, 0.079],
            [0.47, 0.045],
            [0.52, 0.081],
            [height - 0.15, 0.069],
          ],
          oak,
          8,
        )
      else b.beam([dx, 0.114, z], [dx, height - 0.094, z * 0.57], 0.087, 0.088, oak)
    }
    b.box(dx, height - 0.129, 0, 0.109, 0.105, depth * 0.94, oak, null, 'wood')
  }
}

// Plate 36. A low arch within a square surround, a soot-blackened back
// and several returns. The andirons hold the billets above the ash.
function hearth(b) {
  b.box(0, 0.09, 0.473, 3.15, 0.18, 0.963, 0x82715d, null, 'stone')
  b.box(0, 0.907, 0.078, 2.65, 1.51, 0.16, 0x34211c, null, 'brick')
  b.box(0, 1.98, 0.151, 3.08, 0.585, 0.32, 0xdab88a, null, 'stone')
  for (const s of both) {
    b.box(s * 1.338, 1.12, 0.18, 0.428, 2.18, 0.4, 0xd6ae7a)
    b.box(s * 1.519, 1.19, 0.281, 0.079, 2.33, 0.302, ivory)
    for (let k = 0; k < 3; k++)
      b.box(s * (1.106 + 0.08 * k), 0.92, 0.402, 0.062, 1.48, 0.12, k === 1 ? brass : ivory)
  }
  for (let k = 0; k < 3; k++)
    arch(b, 2.212 + k * 0.16, 1.65, 0.182 + k * 0.092, 0.408, 0.065, k === 1 ? brass : ivory)
  for (const h of [2.19, 2.32]) b.box(0, h, 0.279, 3.26, 0.091, 0.409, 0xe0c794)
  for (const s of both) {
    const x = s * 0.817
    b.box(x, 0.31, 0.541, 0.06, 0.058, 0.612, iron, null, 'metal')
    for (const side of both) {
      b.rod([x, .43, .794], [x + .126 * side, .202, .844], .028, iron, 7)
      b.cyl(x + .126 * side, .2, .844, .032, .044, .042, iron, 8)
    }
    b.cyl(x, .233, .276, .026, .036, .12, iron, 8)
    b.cyl(x, .555, .794, .032, .041, .51, iron, 8, null, 'metal')
    turned(b, x, .708, .794, [[0,0],[.002,.059],[.023,.064],[.041,.035],[.085,.036],
      [.111,.08],[.16,.096],[.215,.077],[.247,.03],[.267,.04],[.28,0]], brass, 'metal', 12)
  }
  for (let j = 0; j < 4; j++)
    b.box(
      0.14 * cos(j),
      0.385 + Math.floor(j / 2) * 0.095,
      0.354 + (j % 2) * 0.228,
      1.791,
      0.093,
      0.152,
      0x45211a,
      [0, 0.065 * sin(j), 0.016 * cos(j)],
      'wood',
    )
  for (let i = 0; i < 26; i++) {
    b.box(
      0.63 * cos(i * 0.7),
      0.22 + 0.081 * cos(2 * i),
      0.532 + 0.102 * sin(i),
      0.096,
      0.066,
      0.129,
      i % 2 ? 0xff5622 : 0xff992a,
      [0, i, 0.282],
      'flame',
    )
  }
  for (let k = 0; k < 2; k++) {
    b.wall(
      [-0.91 + k * 0.086, 0.49 + k * 0.216],
      [0.87, 0.45 + k * 0.235],
      0.23,
      1.54 - k * 0.81,
      0xffffff,
      'coals',
      undefined,
      [1, 1],
    )
  }
}

function lights(b, lamps, x, z, level, count) {
  b.cyl(x, level + 1.12, z, 0.018, 0.018, 2.24, iron, 5)
  const point = (i, h) => [
    x + 0.641 * cos((i * 2 * PI) / count),
    level + h,
    z + 0.641 * sin((i * 2 * PI) / count),
  ]
  for (let i = 0; i < count; i++) {
    const p = point(i, 0)
    b.beam(p, point(i + 1, 0), 0.063, 0.051, brass, 'metal')
    if (i % 2 === 0) b.rod(p, [x, level + 0.873, z], 0.014, iron, 5)
    candle(b, ...p)
  }
  lamps.push([[x, level + 0.318, z], 3.1])
}

function wallCarpet(b, width, h) {
  b.box(0, h / 2, 0.043, width, h, 0.052, 0xffffff, null, 'brocade', [3, 2])
  for (const d of both) b.box(d * (width / 2 - 0.069), h / 2, 0.078, 0.073, h, 0.029, gilt)
  for (const k of [0.04, h - 0.039]) b.box(0, k, 0.078, width, 0.078, 0.029, gilt)
  for (let i = 0; i < width; i += 0.108) b.cyl(i - width / 2, -0.026, 0.072, 0.011, 0.03, 0.095, brass, 4)
}

function longTable(b) {
  board(b, 4.63, 0.829, 1.13, true)
  for (const s of both) b.local(0, 0, s * 0.922, 0, () => board(b, 4.07, 0.44, 0.338))
  // A cloth rolled partway off the board, pewter, treen and crumbs.
  b.box(1.38, 0.843, 0, 1.06, 0.024, 1.22, ivory, null, 'cloth')
  for (const s of both) {
    b.box(1.38, 0.641, s * 0.598, 1.06, 0.411, 0.026, ivory, null, 'cloth')
    b.box(1.38, 0.502, s * 0.61, 1.06, 0.027, 0.012, 0x476374)
  }
  for (let i = 0; i < 5; i++) {
    const x = -1.17 + i * 0.63,
      z = i % 2 ? 0.29 : -0.31,
      ht = i === 4 ? 0.856 : 0.83
    turned(b,x,ht,z,[[0,.071,.28],[.009,.118,.64],[.03,.141],[.036,.165],[.041,.165,1.18],
      [.04,.138],[.02,.115,.57],[.015,.092],[.014,.001]],0xbfb5a1,'metal',16)
    beaker(b,x+.212,ht,z+.082,i%2 ? 0x979896 : 0x93462a,i%2)
    const side = z>0 ? 1 : -1
    b.box(x-.193,ht+.007,z+.055*side,.022,.012,.239,0x704026,[0,-.053,0])
    b.oval(x-.186,ht+.011,z-.088*side,.054,.016,.085,0x99603c)
  }
  // The salt stands farther up the board, above the trenchers.
  plate(b,.445,.83,.021,.81,0xc7ae82,2)
  pitcher(b, 1.74, 0.86, 0.12, 0xa36a32)
  candle(b, -1.78, 0.829, 0.04)
}

function truckle(b) {
  b.box(0, 0.296, 0, 1.26, 0.198, 1.97, oak, null, 'wood')
  b.box(0, 0.469, 0, 1.176, 0.214, 1.937, 0xd4b78d, null, 'cloth')
  b.box(0, 0.582, 0.264, 1.27, 0.065, 1.49, 0x46645d, null, 'cloth')
  for (const s of both) {
    b.box(0.623 * s, 0.436, 0.264, 0.042, 0.31, 1.49, 0x365850, null, 'cloth')
    for (const d of both) b.box(0.574 * s, 0.238, 0.932 * d, 0.108, 0.416, 0.108, oak, null, 'wood')
  }
  b.ball(0, 0.592, -0.713, 0.996, 0.183, 0.441, ivory)
  b.box(0, 0.639, -0.39, 1.24, 0.055, 0.221, ivory, null, 'cloth')
}

function handwork(b, books = 5) {
  board(b, 2.34, 0.875, 1.02)
  for (let i = 0; i < books; i++) {
    b.box(-0.44 + 0.12 * cos(i * 0.8), 0.889 + 0.005 * i, 0.138 * sin(i), 0.641, 0.004, 0.396, ivory, [
      0,
      i * 0.083,
      0,
    ])
    b.box(
      0.774,
      0.94 + i * 0.064,
      0,
      0.312,
      0.055,
      0.401,
      i % 2 ? 0x843024 : 0x5b4635,
      [0, 0.09 * sin(i), 0],
      'wood',
    )
    b.box(0.774, 0.94 + i * 0.064, 0.02, 0.312, 0.034, 0.389, 0xd0b178, [0, 0.09 * sin(i), 0])
  }
  b.cyl(0.086, 0.963, 0.016, 0.069, 0.09, 0.134, iron, 8)
  b.rod([0.08, 0.976, 0.016], [0.24, 1.281, 0.119], 0.008, ivory, 5)
  b.oval(0.256, 1.312, 0.12, 0.067, 0.238, 0.036, ivory, [0.24, 0, -0.59])
  candle(b, -0.949, 0.88, 0.15)
}

export function* furnish(b, house, lamps) {
  function object(x, z, y, angle, width, depth, h, work) {
    b.local(x, y, z, angle, () => work(b))
    const across = Math.abs(sin(angle)) > 0.9
    house.box(x, z, across ? depth : width, across ? width : depth, y, y + h, 'furniture')
  }
  // N. The three rams appear on Crosby’s tomb. The north
  // wall and its finish were gone before the measured views.
  b.local(-40.585, 0.04, 12, 0, () => {
    panel(b, 8.2, 1.26, 14, true)
    b.box(0, 5.21, 0.038, 8.218, 7.55, 0.051, 0xefd4a5, null, 'plaster')
    b.wall([-1.52, 0.073], [1.52, 0.073], 4.043, 7.082, 0xffffff, 'arms', undefined, [1, 1])
    for (const d of both) {
      b.box(1.57 * d, 5.56, 0.131, 0.121, 3.219, 0.184, oak, null, 'wood')
      b.box(1.53 * d, 5.56, 0.237, 0.041, 3.221, 0.035, gilt)
      b.box(0, d * 1.57 + 5.56, 0.138, 3.25, 0.129, 0.183, oak, null, 'wood')
      b.box(0, d * 1.53 + 5.56, 0.238, 3.221, 0.041, 0.035, gilt)
      b.local(d * 2.95, 4.28, 0.058, 0, () => arch(b, 2.29, 0, 2.918, 0.03, 0.109, 0xe9bb7e))
      for (const x of [1.81, 4.06]) b.box(d * x, 4.19, 0.108, 0.104, 1.65, 0.093, 0xdfb27b)
    }
    for (const h of [1.334, 3.355, 7.72, 8.84]) b.box(0, h, 0.141, 8.212, 0.139, 0.193, oak, null, 'wood')
    for (let i = -7; i <= 7; i++) {
      b.box(i * 0.527, 8.26, 0.089, 0.327, 0.327, 0.1, 0x73231e, [0, 0, PI / 4])
      b.cyl(i * 0.527, 8.26, 0.152, 0.069, 0.126, 0.082, gilt, 8, [PI / 2, 0, 0])
    }
  })
  yield
  // N. Nothing between the west screen and the door at the high end.
  object(-36.95, 16.25, 0.04, -half, 3.15, 0.945, 0.29, () => b.local(0, 0, -0.48, 0, () => hearth(b)))
  lamps.push([[-37.02, 0.667, 16.25], 4.07])
  object(-39.37, 22.93, 0.04, half, 4.63, 2.15, 0.83, longTable)
  lamps.push([[-39.33, 1.316, 24.71], 1.21])
  for (const z of [18.61, 24.7]) {
    lights(b, lamps, -40.91, z, 3.41, 8)
    b.cyl(-40.91, 7.4, z, 0.014, 0.014, 3.77, iron, 5)
  }
  b.local(-44.7, 0.04, 24.08, half, () => panel(b, 7.91, 1.43, 13))
  b.local(-36.47, 0.04, 22.96, -half, () => panel(b, 10.09, 1.39, 18))
  b.local(-36.47, 1.62, 22.9, -half, () => wallCarpet(b, 7.18, 2.01))
  b.local(-44.7, 1.62, 24.08, half, () => wallCarpet(b, 6.96, 2.01))
  for (let i = 0; i < 4; i++) spill(b, -44.31, 20.61 + i * 1.98, 1.73, 4.63, 0.046)
  for (const x of [-37.35, -41.12]) {
    b.beam([x, 3.04, 12], [x, 3.04, 13.1], 0.051, 0.052, brass, 'metal')
    b.rod([x, 3.04, 13.1], [x, 2.95, 13.1], 0.028, brass, 5)
  }
  yield
  // Linen and iron-bound coffers along the south side of the passage.
  for (const x of [-42.5, -39.79]) {
    object(x, 31.56, 0.04, PI, 1.41, 0.65, 0.587, chest)
    for (let i = 0; i < 4; i++)
      b.box(
        x,
        0.653 + 0.071 * i,
        31.56,
        0.641 + sin(i) * 0.046,
        0.08,
        0.419,
        ivory,
        [0, 0.035 * i, 0],
        'cloth',
      )
  }
  b.local(-41, 0.04, 32.11, PI, () => panel(b, 7.23, 1.61, 11))
  b.local(-40.4, 1.71, 32.11, PI, () => wallCarpet(b, 4.56, 1.24))
  candle(b, -42.96, 0.63, 31.6)
  lamps.push([[-42.96, 1.08, 31.6], 1.32])

  yield
  // The north lodging and the work left out by its occupants.
  for (const x of [-37.37, -40.98]) object(x, 10.31, 0.04, PI, 1.29, 2.03, 0.671, truckle)
  object(-37.03, 7.21, 0.04, -half, 1.41, 0.65, 0.587, chest)
  object(-40.74, 5.81, 0.04, 0, 1.41, 0.65, 0.587, chest)
  pitcher(b, -40.96, 0.63, 5.81, 0x704936)
  candle(b, -40.24, 0.63, 5.81)
  lamps.push([[-40.24, 1.1, 5.81], 1.61])
  b.local(-39.2, 0.04, 11.6, PI, () => panel(b, 5.42, 1.11, 9))
  b.box(-39.21, 1.97, 11.48, 5.36, 0.118, 0.126, elm, null, 'wood')
  for (let i = 0; i < 8; i++) b.box(-41.33 + i * 0.61, 1.978, 11.361, 0.055, 0.064, 0.184, oak, [0.23, 0, 0])
  for (const [x, colour] of [
    [-40.72, 0x724634],
    [-38.28, ivory],
    [-37.07, 0x495858],
  ]) {
    b.box(x, 1.52, 11.291, 0.379, 0.897, 0.127, colour, null, 'cloth')
    for (const d of both)
      b.box(x + d * 0.184, 1.574, 11.213, 0.133, 0.739, 0.128, colour, [0.129, 0, d * 0.071], 'cloth')
    b.cyl(x, 1.953, 11.294, 0.109, 0.133, 0.088, 0xd4c9b4, 8)
  }
  object(-39.4, 11.04, 0.04, PI, 0.901, 0.515, 0.657, () => {
    board(b, 0.901, 0.657, 0.515)
    candle(b, 0.162, 0.66, 0.063)
    pitcher(b, -0.18, 0.661, 0.047, 0x759292)
  })
  lamps.push([[-39.56, 1.178, 10.943], 1.429])
  for (let j = 0; j < 6; j++) b.box(-40.52, 3.649, 5.64 + 1.12 * j, 8.36, 0.149, 0.117, oak, null, 'wood')
  b.local(-44.69, 0.04, 7.12, half, () => panel(b, 3.64, 1.24, 6))
  for (const h of [0, 4])
    for (let i = 0; i < 6; i++) {
      const x = -50.83 + i * 1.092
      b.box(x, h * 1.26 + 3.65, 11.72, 0.137, 0.177, 5.41, oak, null, 'wood')
    }
  yield
  // Parlour. Leave the postern and the stair door in view from one another.
  for (const level of [0.04, 4.04]) {
    b.local(-51.1, level, 11.75, half, () => panel(b, 5.16, 1.21, 10, true))
    b.local(-51.1, level + 1.36, 11.72, half, () => wallCarpet(b, 4.77, 1.88))
    b.local(-49.07, level, 14.4, PI, () => panel(b, 3.32, 0.71, 6))
    spill(b, -50.33, 13.89, 0.08, 2.43, level + 0.005, -2.57)
  }
  object(-49.17, 12.26, 0.04, 0, 2.34, 1.02, 0.891, handwork)
  lamps.push([[-50.119, 1.375, 12.41], 1.26])
  object(-49.07, 13.71, 0.04, 0, 1.31, 0.35, 0.41, () => board(b, 1.31, 0.41, 0.35))
  yield
  // Great chamber. The old carved ceiling had gilded pendants. A simple
  // cusped canopy over the floor distinguishes it from the flat parlour.
  for (let i = 0; i < 5; i++) {
    const z = 9.31 + i * 1.19
    b.local(-48.11, 0, z, 0, () => {
      arch(b, 5.91, 7.29, 1.46, 0, 0.183, oak, 'wood')
      arch(b, 5.91, 7.21, 1.46, -0.11, 0.052, gilt)
      for (const s of both) {
        const x = 1.51 * s
        b.lathe(
          x,
          7.45,
          0,
          [
            [0, 0.039],
            [0.073, 0.134],
            [0.162, 0.079],
            [0.288, 0.191],
            [0.74, 0.069],
          ],
          gilt,
          7,
        )
        b.box(x, 8.17, 0, 0.107, 0.146, 1.19, oak, null, 'wood')
      }
    })
  }
  object(-50.14, 11.88, 4.04, 0, 1.36, 2.35, 2.39, () => {
    truckle(b)
    for (const x of both)
      for (const z of both)
        b.lathe(
          x * 0.61,
          0,
          z * 1.04,
          [
            [0, 0.057],
            [0.81, 0.069],
            [1.11, 0.051],
            [1.22, 0.082],
            [1.99, 0.046],
            [2.32, 0.079],
          ],
          oak,
          8,
        )
    b.box(0, 2.335, 0, 1.54, 0.122, 2.48, oak, null, 'wood')
    b.box(0, 2.173, 0, 1.51, 0.221, 2.412, 0xffffff, null, 'brocade', [3, 0.41])
    for (const z of both) b.box(0, 1.36, z * 1.03, 1.18, 1.74, 0.064, 0xffffff, null, 'brocade', [1, 2])
    b.box(0.642, 1.346, -0.73, 0.061, 1.76, 0.56, 0xffffff, null, 'brocade', [0.5, 2])
  })
  object(-46.59, 12.38, 4.04, half, 2.34, 1.02, 0.891, () => handwork(b, 3))
  object(-46.5, 9.64, 4.04, 0, 1.41, 0.65, 0.587, chest)
  lamps.push([[-46.44, 5.37, 13.33], 2.02])
  yield
  // Kitchen. A central path links both doors. Smoke discolours the breast.
  object(-33.76, 26.02, 0.04, 0, 3.17, 0.96, 1.45, () =>
    b.local(0, 0, -0.47, 0, () => {
      hearth(b)
      b.box(0, 2.95, 0.307, 2.49, 1.13, 0.604, 0xba8354, null, 'brick')
      b.box(0, 2.435, 0.472, 3.21, 0.13, 0.82, dark, null, 'wood')
      b.rod([-1.08, 1.37, 0.783], [1.08, 1.37, 0.783], 0.035, iron)
      for (const s of both) b.rod([0, 1.37, 0.783], [s * 0.252, 0.89, 0.783], 0.016, iron)
      b.lathe(
        0,
        0.584,
        0.783,
        [
          [0, 0.152],
          [0.093, 0.281],
          [0.229, 0.298],
          [0.324, 0.262],
          [0.34, 0.275],
          [0.31, 0.241],
        ],
        iron,
      )
    }),
  )
  lamps.push([[-33.74, 0.91, 26.69], 3.1])
  object(-29.95, 27.51, 0.04, 0, 3.23, 1.19, 0.86, () => board(b, 3.23, 0.86, 1.19))
  pitcher(b, -28.84, 0.9, 27.74, 0x975623)
  for (let i = 0; i < 6; i++) {
    b.ball(-30.67 + 0.46 * cos(i), 0.986 + 0.033 * i, 27.46 + 0.321 * sin(i), 0.511, 0.22, 0.339, 0xe1a056, [
      0,
      0.55 * i,
      0,
    ])
    b.box(-29.39 + i * 0.23, 2.62, 25.72, 0.14, 0.09, 0.308, iron)
    b.rod([-29.39 + i * 0.23, 2.67, 25.82], [-29.5 + i * 0.23, 2.21, 25.82], 0.028, dark, 5)
    b.ball(-29.5 + i * 0.23, 2.113 + 0.09 * sin(i), 25.82, 0.287, 0.269, 0.138, brass)
  }
  for (const z of [33.37, 34.25, 35.31]) {
    const x = -28.15,
      h = 0.86
    b.lathe(
      x,
      0.02,
      z,
      [
        [0, 0.33],
        [h / 2, 0.417],
        [h, 0.33],
      ],
      elm,
      14,
      1,
      0.026,
    )
    for (const d of both) b.cyl(x, h / 2 + d * 0.25, z, 0.387, 0.384, 0.073, iron, 14)
    b.cyl(x, h, z, 0.333, 0.333, 0.064, oak, 14)
    house.box(x, z, 0.781, 0.78, 0, 0.891, 'furniture')
  }
  yield
  // Open shelves against the kitchen’s east wall.
  b.local(-27.4, 0, 28.88, -half, () => {
    for (const x of [-1.47, 1.47]) b.box(x, 1.28, 0.294, 0.135, 2.51, 0.43, oak, null, 'wood')
    for (const h of [0.29, 0.81, 1.36, 1.91, 2.4]) {
      b.box(0, h, 0.278, 3.241, 0.072, 0.51, elm, null, 'wood')
      for (let i = -3; i <= 3; i++) {
        const x = i * 0.365
        if (Math.cos(h * 8 + i) > 0.6) pitcher(b, x, h + 0.04, 0.272, i % 2 ? brass : 0x876144)
        else if (Math.sin(h * 3 + i) > -0.49)
          for (let j = 0; j < 4; j++)
            b.cyl(x, h + 0.074 + 0.061 * j, 0.296, 0.157, 0.131, 0.072, 0xb7ada4, 12)
      }
    }
  })
  house.box(-27.69, 28.88, 0.551, 3.24, 0, 2.47, 'furniture')
  // A linen line across the back of the small wash yard.
  b.rod([-36, 2.47, 35.78], [-27.4, 2.36, 35.78], 0.017, oak, 5)
  for (let i = 0; i < 4; i++) {
    const x = -34.86 + i * 1.613
    b.box(x, 1.826, 35.79, 1.19, 1.281, 0.035, ivory, [0, 0, -0.012], 'cloth')
    b.box(x, 1.27, 35.77, 1.194, 0.042, 0.014, 0x507380)
    house.box(x, 35.79, 1.184, 0.055, 1.18, 2.41, 'cloth')
  }
}
