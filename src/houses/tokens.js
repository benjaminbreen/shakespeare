// The mouth of the purse, the middle of the folded sheet and the grip of
// the standing cup are the three origins used to pose the wearer's hands.
import * as T from 'three'
import { finish as F, finishObject, objectFinish } from '../things/surfaces.js'
import { Batch, tau } from '../players/geometry.js'
import { rings, sheet, sweep } from '../players/sculpt.js'
import { crescent } from './jewels.js'

const { sin, cos, abs, PI } = Math
const gilt = 0xf4bf59,
  silver = 0xe3dfcc
const surface = (roughness, metalness = 0) =>
  new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness, metalness })
const wax = surface(0.36), wine = surface(0.14)
let goods
const leaf = new T.BoxGeometry(1, 1, 1, 8, 6, 1)

export function pouch() {
  const bag = new T.Group(),
    b = new Batch()
  bag.name = 'Leather purse'
  b.kind = F.hide
  // Soft sides gathered on a slack drawstring. Run the lining down
  // inside the mouth so the hand can draw the packet straight out.
  const sections = [
    [-0.14, 0, 0, 0.32],
    [-0.136, 0.037, 0.013, 0.61],
    [-0.123, 0.062, 0.022, 0.8],
    [-0.102, 0.076, 0.03, 1],
    [-0.069, 0.079, 0.032, 1],
    [-0.035, 0.077, 0.029, 0.89],
    [-0.016, 0.072, 0.023, 0.72],
    [-0.006, 0.076, 0.025, 1.1],
    [0, 0.078, 0.028, 1.42],
    [0, 0.075, 0.025, 0.94],
    [-0.016, 0.07, 0.021, 0.28],
    [-0.054, 0.072, 0.022, 0.075],
    [-0.111, 0.065, 0.021, 0.03],
    [-0.135, 0, 0, 0.03],
  ]
  function hide(a, j, extra = 0) {
    const [y, rx, rz, light] = sections[j]
    const t = Math.max(0, 1 + 15 * y)
    const fold = rx ? (sin(11 * a + 31 * y) + 0.5 * cos(7 * a)) * (0.19 + t) : 0
    return [
      sin(a) * (rx + 0.002 * fold + extra),
      y + t * 0.002 * cos(5 * a),
      cos(a) * (rz + 0.004 * fold + extra),
      light * (0.96 + 0.17 * fold),
    ]
  }
  sheet(b, 44, sections.length - 1, (u, v, i, j) => hide(u * tau, j), 0x83412a, { wrap: true })
  for (const sign of [-1, 1]) {
    sheet(
      b,
      1,
      6,
      (u, v, i, j) => {
        const [y, z] = [
          [-0.027, -0.022],
          [0.019, -0.023],
          [0.029, -0.024],
          [0.032, -0.029],
          [0.029, -0.034],
          [0.019, -0.035],
          [-0.025, -0.03],
        ][j]
        return [sign * 0.041 + (u - 0.5) * 0.019, y, z]
      },
      0x552716,
    )
    // A welt follows the join. Short slanting lines flank it on the face.
    sweep(
      b,
      sections.slice(0, 9).map((_, j) => [...hide((sign * PI) / 2, j).slice(0, 3), 0.0017]),
      0xc08049,
      5,
    )
    for (let i = 0; i < 8; i++) {
      const h = 2 + i * 0.46
      sheet(
        b,
        3,
        1,
        (u, v) => {
          const row = h + 0.33 * u + 0.065 * v
          const a = sign * (0.84 + u * 0.43)
          const j = Math.floor(row)
          const start = hide(a, j, 0.0009),
            end = hide(a, j + 1, 0.0009)
          return start.map((x, k) => T.MathUtils.lerp(x, end[k], row - j))
        },
        0x492014,
      )
    }
  }
  b.kind = F.twine
  const cord = 0xd5a66c
  for (let i = -4; i < 4; i++) {
    const a = (i + 0.5) * 0.38
    const points = [-0.156, -0.098, 0, 0.098, 0.156].map((offset) => [
      ...hide(a + offset, 6, abs(offset) > 0.1 ? -0.003 : 0.0025).slice(0, 3),
      0.0016,
    ])
    sweep(b, points, cord, 5)
  }
  for (const sign of [-1, 1]) {
    const x = sign * 0.009
    sweep(
      b,
      [
        [x * 1.5, -0.014, 0.023, 0.002],
        [x * 0.26, -0.017, 0.03, 0.002],
        [x, -0.025, 0.033, 0.002],
        [1.8 * x, -0.034, 0.035, 0.002],
        [1.9 * x, -0.043, 0.036, 0.002],
        [1.6 * x, -0.053 + 0.7 * x, 0.036, 0.002],
      ],
      cord,
      5,
    )
    b.ball(1.6 * x, -0.053 + 0.7 * x, 0.036, 0.009, 0.011, 0.009, gilt, null, 6)
    b.cyl(1.6 * x, -0.063 + 0.7 * x, 0.036, 0.002, 0.0045, 0.012, cord, 7)
  }
  b.ball(0, -0.017, 0.03, 0.011, 0.009, 0.009, cord)
  finishObject(b, bag, (goods ??= objectFinish()))
  return bag
}

// Short quill strokes. The nib leaves a wider line on a downstroke.
function address(b) {
  const ink = 0x483022
  const letters = {
    T: '09 39 79 98|58 49 30 11 23',
    o: '35 15 01 20 44 35 65',
    m: '05 10 35 30 55 50 71',
    y: '05 11 32 45 3-1 1-4 0-2 52',
    f: '04 54|68 59 37 1-3 0-4 0-2 31',
    r: '05 10 25 35 44',
    i: '15 10 32|18 28',
    e: '02 34 25 14 01 10 42',
    n: '05 10 35 30 41',
    d: '35 15 01 20 47 39 24 30 52',
    a: '45 25 01 10 45 40 62',
    t: '28 10 31|04 44',
    C: '76 88 79 49 16 01 20 52',
    u: '15 01 10 45 40 61',
    w: '15 10 34 40 65 54 74',
    h: '18 10 34 45 50 31',
    s: '55 34 23 41 30 01',
    p: '05 15 0-4|13 45 51 30 12',
    ' ': '',
  }
  for (const [line, left, base] of [
    ['To my friend', -0.049, 0.013],
    ['at Court', -0.025, -0.001],
    ['wth speede', -0.012, -0.019],
  ]) {
    let at = left
    for (const ch of line) {
      let advance = 3
      for (const stroke of letters[ch].split('|')) {
        if (!stroke) continue
        const points = stroke.split(' ').map((pair) => {
          const x = Number(pair[0]),
            y = Number(pair.slice(1))
          advance = Math.max(x, advance)
          return [at + 0.00112 * (x + y * 0.23), base + 0.00115 * y + at * 0.047]
        })
        sheet(
          b,
          points.length - 1,
          1,
          (u, v, i) => {
            const [x, y] = points[i]
            const prev = points[Math.max(0, i - 1)],
              next = points[Math.min(points.length - 1, i + 1)]
            const a = Math.atan2(next[1] - prev[1], next[0] - prev[0])
            const w = (v - 0.5) * (0.00059 - 0.00036 * sin(a) + 0.00043 * abs(sin(a)))
            return [-(x - w * sin(a)), y + w * cos(a), -0.0027]
          },
          ink,
        )
      }
      at += 0.00112 * (advance + 0.6)
    }
  }
}

function impression(b) {
  // A dam of wax squeezed up around the edge of the signet.
  const layers = [
    [0.0016, 0.013, 0.44],
    [0.0049, 0.0144, 0.73],
    [0.0066, 0.0132, 1.18],
    [0.0067, 0.0107, 1.13],
    [0.0053, 0.0103, 0.56],
    [0.0053, 0, 0.78],
  ]
  sheet(
    b,
    32,
    layers.length - 1,
    (u, v, i, j) => {
      const a = tau * u
      const [z, r, value] = layers[j]
      const w = j < 3 ? sin(5 * a) + 0.7 * cos(8 * a) + 0.6 * sin(3 * a) : 0
      return [cos(a) * (r + w * 0.0009), sin(a) * (r + w * 0.0008), z + 0.0005 * w, value]
    },
    0xc71e19,
    { wrap: true },
  )
  crescent(b, 0, -0.00045, 0.00554, 0.0085, 0x770f14)
  crescent(b, 0, 0, 0.00592, 0.0085, 0xff7251)
}

export function packet(sealed = true) {
  const letter = new T.Group(),
    b = new Batch()
  b.kind = F.paper
  letter.name = sealed ? 'The crescent in red wax' : 'A paper lock'
  b.add(leaf, 0, 0, -0.00155, 0.125, 0.08, 0.0019, 0xfff4d9)
  b.add(leaf, 0, -0.0004, 0.00025, 0.126, 0.078, 0.0017, 0xe1c391)
  // Vertical join between two folded ends of the same sheet.
  b.add(leaf, 0.03, 0, 0.0016, 0.065, 0.079, 0.0013, 0xf9eccb)
  b.box(0.003, 0, 0.0024, 0.0048, 0.079, 0.0004, 0xc69c64)
  b.add(leaf, -0.029, 0, 0.002, 0.065, 0.08, 0.002, 0xfff9df)
  address(b)
  if (!sealed) {
    for (const x of [-0.022, 0.022]) b.box(x, 0, 0.0031, 0.002, 0.02, 0.00045, 0x5d391c)
    sheet(
      b,
      8,
      1,
      (u, v) => [
        (u - 0.5) * 0.048,
        (v - 0.5) * 0.016,
        0.0024 + 0.0024 * sin(PI * u) ** 0.46,
        0.54 + 0.42 * sin(PI * u),
      ],
      0xffdfa0,
    )
  }
  // A gentle cockle in the paper carries the ink and tab along with it.
  const bin = b.bins.get('base')
  for (let i = 0; i < bin.pos.length; i += 3) {
    const x = bin.pos[i],
      y = bin.pos[i + 1]
    bin.pos[i] += y * 0.019 + 0.00032 * sin(277 * y)
    bin.pos[i + 1] += x * 0.013 + 0.00024 * sin(320 * x)
    bin.pos[i + 2] += x * y * 0.36
    const wear = 1 + 0.026 * cos(x * 379 + y * 63) - 0.078 * ((y / 0.04) ** 6 + (x / 0.063) ** 8)
    for (let j = 0; j < 3; j++) bin.color[i + j] *= wear
  }
  finishObject(b, letter, (goods ??= objectFinish()))
  if (sealed) {
    b.local(0, -0.005, 0, 0, () => impression(b))
    b.finish(letter, { base: wax })
  }
  return letter
}

export function cup() {
  const vessel = new T.Group(),
    b = new Batch()
  vessel.name = 'Standing cup'
  b.kind = F.metal
  const circle = (profile, color) => rings(b, 36, profile, color)
  circle(
    [
      [-0.065, 0],
      [-0.065, 0.042],
      [-0.061, 0.042],
      [-0.06, 0.04],
      [-0.057, 0.04],
      [-0.055, 0.037],
      [-0.052, 0.031],
      [-0.049, 0.019],
      [-0.043, 0.013],
      [-0.038, 0.01],
      [-0.027, 0.009],
      [-0.012, 0.009],
      [-0.007, 0.013],
      [0, 0.014],
      [0.007, 0.013],
      [0.011, 0.009],
      [0.026, 0.009],
      [0.034, 0.011],
      [0.04, 0.017],
      [0.043, 0.019],
    ],
    gilt,
  )
  circle(
    [
      [0.041, 0.012],
      [0.045, 0.023],
      [0.05, 0.032],
      [0.058, 0.04],
      [0.068, 0.044],
      [0.08, 0.046],
      [0.101, 0.046],
      [0.115, 0.045],
      [0.124, 0.046],
      [0.13, 0.047],
      [0.131, 0.044],
      [0.128, 0.0435],
      [0.075, 0.0435],
      [0.062, 0.037],
      [0.055, 0.028],
      [0.049, 0.019],
      [0.046, 0],
    ],
    silver,
  )
  for (const [y, r] of [
    [-0.04, 0.013],
    [0.033, 0.013],
    [0.041, 0.021],
    [0.085, 0.047],
    [0.092, 0.047],
    [0.119, 0.0468],
    [0.129, 0.048],
  ])
    circle(
      [
        [y - 0.002, r - 0.003],
        [y - 0.0016, r],
        [y + 0.0016, r],
        [y + 0.002, r - 0.003],
      ],
      gilt,
    )
  for (let j = 0; j < 30; j++) {
    const a = (tau * j) / 30
    b.oval(0.039 * sin(a), -0.057, 0.039 * cos(a), 0.0062, 0.006, 0.0062, silver)
  }
  for (let j = 0; j < 10; j++) {
    const a = (tau * j) / 10
    for (const sign of [-1, 1]) {
      sheet(
        b,
        2,
        8,
        (u, v) => {
          const angle = a + sign * (0.25 * sin(PI * v) + (u - 0.5) * 0.124 * sin(PI * v))
          const r = 0.0468 - 0.014 * (1 - v) ** 2.6
          return [r * sin(angle), 0.05 + v * 0.032, r * cos(angle), u ? 1 : 0.43]
        },
        gilt,
      )
    }
    b.oval(0.0456 * sin(a), 0.105, 0.0456 * cos(a), 0.009, 0.017, 0.0038, gilt, [0, a, 0])
    // A fine double curve between each pair of bosses.
    for (const sign of [-1, 1]) {
      sheet(
        b,
        12,
        1,
        (u, v) => {
          const angle = a + (u * tau) / 10
          const y = 0.105 + sign * 0.0075 * sin(u * PI) + (v - 0.5) * 0.0017
          const r = 0.0464 - 0.065 * (y - 0.101)
          return [r * sin(angle), y, r * cos(angle)]
        },
        sign < 0 ? 0xcd9245 : gilt,
      )
    }
  }
  finishObject(b, vessel, (goods ??= objectFinish()))
  // The inside of the bowl is cylindrical at the waterline. Shear the
  // surface to meet the wall at every angle and keep it below the lip.
  circle(
    [
      [0, 0.0437, 0.0437, 0, 0, 2.7],
      [0, 0.042, 0.042, 0, 0, 1.6],
      [0, 0.035, 0.035, 0, 0, 0.95],
      [0, 0, 0, 0, 0, 0.42],
    ],
    0x931425,
  )
  b.finish(vessel, { base: wine }, false)
  const liquid = vessel.children.at(-1)
  liquid.name = 'Claret'
  liquid.matrixAutoUpdate = false
  vessel.level = () => {
    vessel.updateWorldMatrix(true, false)
    const e = vessel.matrixWorld.elements
    const x = -e[1] / e[5],
      z = -e[9] / e[5]
    const y = Math.min(0.1068, 0.1298 - 0.0437 * Math.hypot(x, z))
    liquid.matrix.set(1, 0, 0, 0, x, 1, z, y, 0, 0, 1, 0, 0, 0, 0, 1)
    liquid.matrixWorldNeedsUpdate = true
  }
  vessel.level()
  return vessel
}
