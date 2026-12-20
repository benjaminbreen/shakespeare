// Thomas Wood's rebus on Cheapside. See Gold.md for the evidence and the
// stationer's bay. Each shop has its own door below the shared frame.
import { glazing, paneUV } from '../places/glazing.js'
import { mul } from '../places/craft.js'
import { rng } from '../motion.js'
import { mark } from '../things/labels.js'
import { wares } from '../things/catalogue.js'

const oak = 0x573525,
  shadow = 0x341e1b,
  heart = 0x874634,
  red = 0x983629,
  leaf = 0xeab358,
  edge = 0xffdb87,
  bronze = 0xab692f,
  blue = 0x214661,
  iron = 0x3a3130
const both = [-1, 1]
const { PI, hypot } = Math
const board = (b, x, y, z, w, h, d, c, m = 'wood') => b.box(x, y, z, w, h, d, c, null, m)
function panel(b, x, y, z, w, h, c, m = 'wood', shade, uv) {
  b.wall([x - w / 2, z], [x + w / 2, z], y, y + h, c, m, shade, uv)
}

// The figures are shallow, modelled reliefs. A raised ridge catches the light
// as the player moves. The drawing coordinates are centimetres from the sill.
function casting(b, hand, wear) {
  const p = (x, y, z) => [hand * x * 0.01, y * 0.01, z * 0.01]
  const flat = (colour, z, a, c, d, e) =>
    b.face(p(...a, z), p(...c, z), p(...d, z), p(...e, z), mul(colour, wear), 'metal')
  function ridge(colour, z, h, ...line) {
    const c = mul(colour, wear)
    let prev
    line.forEach(([x, y, r], i) => {
      const [x0, y0] = line[i - 1] || line[i],
        [x1, y1] = line[i + 1] || line[i]
      const d = r / hypot(x1 - x0, y1 - y0),
        u = (y1 - y0) * d,
        v = (x0 - x1) * d
      const slice = [p(x + u, y + v, z), p(x, y, z + h), p(x - u, y - v, z)]
      if (prev) {
        b.face(prev[0], slice[0], slice[1], prev[1], c, 'metal', null, [0.54, 0.58, 0.95, 1])
        b.face(prev[1], slice[1], slice[2], prev[2], c, 'metal', null, [1.16, 1.23, 0.86, 0.88])
      }
      prev = slice
    })
  }
  const jewel = (x, y, z, r, c) => flat(c, z, [x - r, y], [x, y - r], [x + r, y], [x, y + r])
  return { ridge, jewel, flat }
}

function rider(b, hand, wear, variant) {
  const { ridge, jewel, flat } = casting(b, hand, wear)
  const mane = variant ? 0xb74a27 : 0x6e9081
  // Knotted tail, lifted forepaw and haunches.
  ridge(
    leaf,
    1,
    3,
    [-28, 27, 4],
    [-48, 28, 3],
    [-60, 44, 2.5],
    [-56, 58, 2],
    [-46, 60, 2],
    [-44, 53, 3],
    [-50, 49, 0.7],
  )
  ridge(mane, 2, 2, [-57, 44, 2], [-68, 52, 5], [-67, 64, 0.6])
  ridge(bronze, 1, 3, [-22, 21, 6], [-11, 13, 3], [-19, 6, 2.5], [-12, 4, 2])
  ridge(bronze, 1, 3, [21, 24, 7], [42, 15, 4], [45, 6, 2.5], [54, 5, 2])
  ridge(leaf, 2, 7, [-39, 26, 3], [-28, 24, 11], [-6, 23, 8], [20, 28, 13], [33, 42, 11], [40, 52, 6])
  ridge(leaf, 4, 6, [-17, 24, 8], [-31, 22, 7], [-36, 13, 3.5], [-49, 6, 3], [-41, 4, 2])
  ridge(edge, 4, 5, [23, 24, 7], [39, 32, 4.5], [52, 23, 3], [60, 25, 1])
  // Horn, mane, open jaw and tongue.
  ridge(mane, 4, 5, [20, 20, 3], [22, 36, 10], [32, 51, 11], [44, 56, 4])
  for (let i = 0; i < 3; i++) ridge(leaf, 5, 3, [30, 38 + i * 5, 4], [14 + i * 2, 36 + i * 9, 0.5])
  ridge(edge, 6, 3, [40, 52, 5], [32, 63, 3], [variant ? 17 : 32, 73, 0.3])
  ridge(leaf, 7, 6, [34, 47, 5], [44, 52, 8], [54, 48, 4], [63, 48, 4])
  ridge(edge, 6, 4, [39, 47, 5], [48, 39, 3], [59, 40, 1])
  ridge(0xe1452a, 7, 1, [47, 44, 1.5], [61, 42, 1], [68, 47, 0.4])
  jewel(47, 53, 14, 2.7, shadow)
  jewel(48, 54, 14.2, 1.1, edge)
  // The woodman sits astride the beast, holding a club and reins.
  ridge(red, 8, 2, [-15, 36, 4], [-7, 24, 10], [6, 33, 6])
  ridge(0x386446, 8, 4, [-9, 31, 7], [-3, 49, 10], [-5, 59, 8])
  ridge(leaf, 9, 4, [-10, 35, 6], [6, 29, 4], [1, 14, 3], [10, 13, 1])
  ridge(bronze, 5, 4, [-38, 80, 5], [-32, 67, 4], [-20, 45, 1])
  ridge(leaf, 8, 4, [-9, 55, 5], [-20, 48, 3.5], [-28, 58, 3.5])
  ridge(edge, 13, 0.8, [44, 42, 1], [31, 32, 1], [10, 41, 0.9])
  ridge(leaf, 9, 4, [0, 56, 5], [5, 45, 3], [16, 43, 3.5])
  ridge(bronze, 5, 6, [-17, 56, 2], [-11, 67, 7], [-4, 72, 6], [3, 72, 4])
  ridge(edge, 9, 5, [-6, 70, 5], [2, 66, 6], [8, 64, 0.8])
  flat(0x663321, 15, [-4, 64], [1, 51], [7, 57], [5, 62])
  jewel(3, 68, 15, 1.3, shadow)
  ridge(0x699254, 11, 4, [-13, 71, 2], [-4, 75, 4], [5, 72, 1])
}

// The leopard's face quarters alternate with covered cups and buckles.
function arms(b, wear) {
  const { ridge, jewel, flat } = casting(b, 1, wear)
  for (const s of both) {
    const colour = s < 0 ? red : blue
    flat(leaf, 4, [0, 0], [38 * s, 26], [42 * s, 86], [0, 86])
    flat(colour, 5, [0, 47], [36 * s, 47], [39 * s, 83], [0, 83])
    flat(s > 0 ? red : blue, 5, [0, 4], [35 * s, 27], [36 * s, 47], [0, 47])
    const x = s < 0 ? -19 : 15,
      y = s < 0 ? 65 : 30
    ridge(leaf, 6, 4, [x, y - 14, 4], [x, y - 3, 12], [x, y + 10, 10])
    for (const j of both) {
      jewel(x + j * 10, y + 9, 8, 5, leaf)
      jewel(x + j * 6, y + 2, 11, 2.4, iron)
      jewel(x + j * 3, y - 6, 11, 4, edge)
    }
    jewel(x, y - 3, 12, 2.7, shadow)
    const u = -x
    ridge(leaf, 6, 3, [u, y - 10, 2], [u, y - 3, 1.5], [u, y + 1, 6], [u, y + 6, 7])
    ridge(edge, 6, 3, [u, y + 7, 7], [u, y + 12, 0.5])
    ridge(leaf, 6, 2, [u - 6, y - 11, 1], [u + 6, y - 11, 1])
    for (const j of both) {
      jewel(u + j * 12, y + 7, 7, 4.5, leaf)
      jewel(u + j * 12, y + 7, 8, 2, blue)
    }
  }
}

// Hammered plate. Vary the reflection across each facet and pick out a few
// edges in gold. Radii and heights in these profiles are fractions of a metre.
const silver = 0xe4e6de
function turn(b, x, y, z, scale, profile, tilt = 0) {
  const count = tilt ? 12 : 8
  const rim = (r, h, i) => {
    const a = (2 * PI * i) / count
    const side = r * Math.cos(a),
      back = r * Math.sin(a)
    return [
      x + side * scale,
      y + (h * Math.cos(tilt) - back * Math.sin(tilt)) * scale,
      z + (back * Math.cos(tilt) + h * Math.sin(tilt)) * scale,
    ]
  }
  const light = [0.63, 1.42, 0.69, 1.1, 0.75, 0.67, 1.35, 0.82]
  for (let j = 1; j < profile.length; j++) {
    const [u, v] = profile[j - 1],
      [r, h, colour] = profile[j]
    for (let i = 0; i < count; i++) {
      const f = light[i % 8]
      b.face(rim(u, v, i + 1), rim(u, v, i), rim(r, h, i), rim(r, h, i + 1), colour, 'metal', null, [
        f * 0.64,
        f * 0.72,
        f * 1.19,
        f,
      ])
    }
  }
  const [r, h, colour] = profile[profile.length - 1]
  b.face(
    rim(r * 1.43, h, 0),
    rim(r * 1.43, h, count / 4),
    rim(r * 1.43, h, count / 2),
    rim(r * 1.43, h, count * 0.75),
    colour,
    'metal',
  )
}
function display(b, width, n) {
  const r = rng(1511 * n + 61)
  for (const y of [1.0, 1.5]) for (const u of [-0.28, 0.28]) mark(b, u * width, y, -0.1, Math.min(0.3, width * 0.24), wares.plate)
  const cloth = [0x711f2e, 0x183e45, 0x713429, 0x4d293b, 0x203353][n % 5]
  panel(b, 0, 0.8, -0.53, width, 1.62, cloth, 'cloth', [0.77, 0.93, 0.22, 0.17])
  board(b, 0, 0.87, -0.09, width, 0.094, 0.97, oak)
  board(b, 0, 1.39, -0.32, width, 0.06, 0.41, heart)
  panel(b, 0, 1.38, -0.106, width, 0.018, leaf, 'metal')
  const clothWidth = width * (0.53 + r() * 0.32)
  board(b, 0, 0.921, 0.076, clothWidth, 0.012, 0.64, cloth, 'cloth')
  panel(b, 0, 0.46, 0.4, clothWidth, 0.467, cloth, 'cloth', [0.88, 0.86, 1.4, 1.6])
  for (const y of [0.48, 0.52]) panel(b, 0, y, 0.402, clothWidth, 0.015, leaf)
  for (const s of both) {
    const u = s * (width / 2 - 0.08)
    b.beam([u, 0.434, 0], [u, 0.855, 0.346], 0.067, 0.071, oak)
    b.wall([(s * width) / 2, -0.54], [(s * width) / 2, -0.026], 0.78, 2.25, shadow, 'wood')
  }
  for (const top of [true, false]) {
    const count = Math.max(3, Math.floor(width / (top ? 0.39 : 0.33)))
    for (let i = 0; i < count; i++) {
      const x = width * ((i + 0.5) / count - 0.5),
        y = top ? 1.42 : 0.927,
        z = top ? -0.305 : 0.18
      const c = r() < 0.28 ? edge : silver
      const s = 0.73 + 0.32 * r()
      if (top && (n + i) % 2) {
        turn(
          b,
          x,
          y + 0.18 * s,
          z,
          s,
          [
            [0.18, 0.02],
            [0.168, 0.023, leaf],
            [0.142, 0.024, c],
            [0.117, -0.01, c],
            [0.009, -0.01, c],
          ],
          1.32,
        )
      } else if (!top && (n + i) % 4 === 0) {
        turn(b, x, y, z, s, [
          [0.092, 0],
          [0.066, 0.049, leaf],
          [0.14, 0.122, c],
          [0.14, 0.133, edge],
          [0.074, 0.066, c],
          [0.01, 0.066, silver],
        ])
      } else {
        const covered = (n + i + Number(top)) % 3 !== 0
        const radius = 0.083 + r() * 0.041
        const end = covered
          ? [
              [0.034, 0.372, c],
              [0.009, 0.414, edge],
            ]
          : [
              [radius * 0.62, 0.22, bronze],
              [0.006, 0.22, c],
            ]
        turn(b, x, y, z, s, [
          [0.08, 0],
          [0.017, 0.05, c],
          [0.024, 0.141, leaf],
          [radius * 0.72, 0.189, c],
          [radius, 0.31, c],
          [radius + 0.004, 0.326, leaf],
          ...end,
        ])
      }
    }
  }
}

// A lean-to over the plate, with a lead cap and an oak lip. Leave the
// woodmen above it clear. The player can catch the edge over the display.
function pentice(b, width, stain) {
  const lip = 1.24
  const l = -width / 2,
    r = width / 2
  b.face([l, 2.656, 0.32], [r, 2.656, 0.32], [r, 2.42, lip], [l, 2.42, lip], 0x978b7d, 'metal')
  for (let i = 0; i <= 5; i++) {
    const x = l + 0.038 + (width - 0.076) * i / 5
    b.beam([x, 2.651, 0.32], [x, 2.416, lip], 0.036, 0.035, i % 5 ? 0x796b5f : oak)
  }
  for (const x of [l + 0.045, r - 0.045])
    b.beam([x, 2.013, 0.06], [x, 2.389, 1.096], 0.057, 0.062, oak)
  board(b, 0, 2.372, lip - 0.039, width, 0.095, 0.078, stain)
  panel(b, 0, 2.382, lip + 0.002, width, 0.012, leaf, 'metal')
}

function shop(b, w, n) {
  const s = n % 2 ? 1 : -1,
    x = s * (w / 2 - 0.75)
  const stain = [0x76604a, 0x755034, 0x526350, 0x8f412b, 0x4d4740][n % 5]
  const doorWidth = 1.1, doorHeight = 2.19
  const windowX = -s * 0.64,
    width = w - 1.58,
    awningWidth = width + 0.19
  const glass = glazing(n * 15323, true)
  const leadwork = paneUV(glass, width, 0.49, 4)
  board(b, x, 0.018, 0.05, 1.23, 0.046, 0.47, 0xdabf96, 'stone')
  b.local(windowX, 0, 0, 0, () => {
    pentice(b, awningWidth, stain)
    board(b, 0, 0.415, -0.184, width + 0.09, 0.83, 0.36, stain)
    board(b, 0, 0.114, -0.13, width + 0.1, 0.23, 0.4, 0xdac7a9, 'stone')
    if (n === 3 || n === 10) {
      board(b, 0, 1.535, -0.061, width + 0.055, 1.522, 0.14, stain)
      for (let j = 1; j < 8; j++) panel(b, width * (j / 8 - 0.5), 0.83, 0.012, 0.013, 1.37, shadow)
      for (const y of [1.07, 1.97]) board(b, 0, y, 0.04, width, 0.1, 0.066, oak)
      b.beam([-0.43 * width, 1.12, 0.035], [0.43 * width, 1.92, 0.035], 0.09, 0.074, oak)
    } else display(b, width, n)
    // Inside the shop the plate sits in a deep boarded case. The light
    // over the shelves shines through a row of small leaded panes.
    board(b, 0, 1.015, -0.566, width + 0.07, 2.03, 0.059, stain)
    for (let i = -1; i <= 1; i++) {
      const u = i * width / 3
      panel(b, u, 0.166, -0.597, width / 3 - 0.052, 1.754, heart)
      panel(b, u, 0.202, -0.602, width / 3 - 0.107, 1.682, oak)
    }
    for (const y of [0.1, 0.873, 2.001]) board(b, 0, y, -0.602, width + 0.05, 0.096, 0.098, oak)
    panel(b, 0, 2.045, -0.556, width, 0.49, 0xffdfa3, 'glow', undefined, leadwork)
    for (let i = -2; i <= 2; i++) board(b, i * width / 4, 2.28, -0.579, 0.048, 0.49, 0.079, oak)
    for (const d of both) board(b, d * width / 2, 1.272, -0.323, 0.069, 2.545, 0.554, oak)
  })
  for (const u of [x + s * 0.63, x - s * 0.63, -s * (w / 2 - 0.077)]) {
    b.post([u, -0.233], 0.05, 2.44, 0.16, oak)
    board(b, u, 1.31, -0.036, 0.157, 2.56, 0.29, oak)
    board(b, u, 2.19, 0.035, 0.226, 0.113, 0.238, heart)
    b.beam([u, 2.08, 0.05], [u, 2.61, 0.513], 0.137, 0.123, heart)
    board(b, u, 0.218, 0.01, 0.212, 0.43, 0.26, 0xdac7ac, 'stone')
    panel(b, u, 0.48, 0.114, 0.037, 1.54, stain)
  }
  panel(b, 0, 2.24, 0.035, w, 0.31, 0xd8b997, 'glass', undefined, paneUV(glass, w, 0.31, 8))
  board(b, 0, 2.238, -0.048, w, 0.099, 0.362, oak)
  for (let i = 1; i < 8; i++) panel(b, w * (i / 8 - 0.5), 2.25, 0.058, 0.055, 0.31, oak)
  return { doorX: x, doorWidth, doorHeight, stain, windowX, awningWidth, leadwork, coveredWindow: true }
}

function lights(b, w, h, panes, tint, projected, n) {
  const glass = glazing(n * 15323, true)
  const z = projected ? 0.255 : 0.069
  const w2 = w / 2
  if (projected) {
    for (const s of both) {
      const a = [s * w2, z],
        c = [s * (w2 + 0.26), 0.016]
      b.wall(a, c, 0, h, tint, 'glass', undefined, paneUV(glass, 0.35, h, 1))
      b.post(c, -0.056, h + 0.039, 0.083, oak)
      for (const y of [0, h * glass.rail, h]) b.bar(a, c, y, 0.088, 0.091, heart)
    }
  } else {
    panel(b, 0, -0.055, 0.023, w + 0.178, h + 0.12, shadow)
  }
  panel(b, 0, 0, z, w, h, tint, 'glass', [0.83, 1.07, 0.82, 0.65], paneUV(glass, w, h, panes))
  for (let i = 0; i <= panes; i++) {
    const x = w * (i / panes - 0.5),
      outer = i === 0 || i === panes
    if (outer || (projected && i === panes / 2)) b.post([x, z], -0.055, h + 0.052, 0.098, oak)
    else panel(b, x, 0, z + 0.009, 0.06, h, oak)
    panel(
      b,
      x - 0.014,
      0.008,
      z + (outer || (projected && i === panes / 2) ? 0.052 : 0.016),
      0.013,
      h - 0.008,
      0xe0ae70,
    )
  }
  panel(b, 0, h * glass.rail, z + 0.023, w, 0.069, oak)
  for (const y of [0, h]) {
    board(b, 0, y, z / 2, w + 0.192, 0.112, z + 0.169, oak)
    panel(b, 0, y + 0.008, z + 0.087, w + 0.183, 0.024, 0xd49555)
  }
}

const levels = [
  [3.05, 5.91, 0.53],
  [5.91, 8.58, 0.76],
  [8.58, 11.01, 0.94],
]

function dwelling(b, w, n) {
  const r = rng(15323 * n),
    half = w * 0.5
  const wear = 0.83 + 0.3 * r()
  panel(b, 0, 2.698, 0.598, w - 0.09, 0.926, 0x3c302d, 'wood', [0.88, 0.75, 0.45, 0.46])
  b.local(0, 2.73, 0.601, 0, () => arms(b, wear))
  for (const s of both) {
    b.local(s * (half * 0.5 + 0.12), 2.74, 0.6, 0, () => rider(b, -s, wear, n % 2))
    board(b, s * (half - 0.063), 3.13, 0.609, 0.116, 1, 0.099, heart)
    panel(b, s * (half - 0.065), 2.7, 0.661, 0.026, 0.921, bronze, 'metal')
  }
  levels.forEach(([low, top, z], j) => {
    const first = j === 0
    const y = low + (first ? 0.8 : 0.585),
      h = top - y - 0.342
    const tint = [0xc6c5be, 0xe9d1af, 0xd4d7d4, 0xaaabb3][Math.floor(r() * 4)]
    const width = w * (first ? 0.63 : 0.74)
    b.local(0, y, z, 0, () => lights(b, width, h, w > 5 ? 10 : 8, tint, first, n))
    const count = w > 5 ? 14 : 10
    for (let i = 1; i < count; i++) {
      const x = w * (i / count - 0.5),
        atSide = Math.abs(x) > width / 2 + (first ? 0.3 : 0.07)
      panel(b, x, low + 0.09, z + 0.008, 0.093, (atSide ? top : y) - low - 0.1, heart)
      if (!atSide) panel(b, x, y + h, z + 0.009, 0.093, top - y - h - 0.051, heart)
    }
    for (const s of both) {
      const x = s * (half - 0.084)
      b.post([x, z], low, top, 0.164, oak)
      panel(b, x, low + 0.143, z + 0.085, 0.05, top - low - 0.248, heart)
      if (first)
        b.beam(
          [s * (half - 0.15), y + 0.1, z + 0.04],
          [s * (half - 0.56), y + h - 0.08, z + 0.04],
          0.107,
          0.09,
          oak,
        )
      if (!first) {
        // Painted lozenges over the jetty.
        for (let k = 0; k < count / 2; k++) {
          const u = (s * (k + 0.5) * w) / count
          const cy = low + 0.339,
            f = z + 0.019
          b.face(
            [u - 0.132, cy, f],
            [u, cy - 0.143, f],
            [u + 0.132, cy, f],
            [u, cy + 0.143, f],
            j === 1 ? red : bronze,
            'wood',
          )
        }
      }
    }
    // A simply suggested rear window across the yard.
    panel(b, 0, y, -8.914, w * 0.61, h, 0xbcb5a2, 'glass', undefined, paneUV(glazing(n * 15323, true), w * 0.61, h, 6))
    for (let i = -3; i <= 3; i++) panel(b, i * w * 0.102, y, -8.921, 0.089, h, oak)
  })
  roof(b, half, n, r)
}

function roof(b, half, n, r) {
  const eave = 11.01,
    top = eave + 2.488,
    front = 1.148,
    back = -8.9
  const tile = [0xffddc2, 0xffd2b8, 0xf5ded1][n % 3]
  for (const s of both) {
    const x = s * half
    b.face([x, eave, front], [x, eave, back], [0, top, back], [0, top, front], tile, 'tiles', [4.25, 1.77])
    for (const z of [0.947, back]) {
      b.face(
        [x, eave, z],
        [0, eave, z],
        [0, (top + eave) * 0.5, z],
        [0, top, z],
        0xeec596,
        'plaster',
        null,
        [0.63, 1, 0.72, 0.79],
      )
    }
    b.beam([x - s * 0.085, eave + 0.058, front], [0, top - 0.028, front], 0.218, 0.152, heart)
    b.beam([x - s * 0.085, eave + 0.086, front + 0.077], [0, top, front + 0.077], 0.041, 0.022, 0xda9d50)
    b.beam([x * 0.84, eave + 0.24, 0.956], [x * 0.169, eave + 2.015, 0.956], 0.121, 0.079, oak)
    b.post([x * 0.39, 0.965], eave, eave + 1.411, 0.108, oak)
  }
  b.post([0, 0.977], eave + 1.19, top, 0.147, oak)
  b.local(0, eave + 0.312, 0.947, 0, () => lights(b, 1.03, 0.911, 3, 0xc9bda6, false, n))
  b.rod([0, top, front], [0, top, back], 0.086, 0xae5c3b)
  board(b, 0, top + 0.024, front, 0.107, 0.631, 0.118, oak)
  b.cyl(0, top + 0.271, front, 0.038, 0.105, 0.196, leaf, 6, null, 'metal')
  // Offset the stacks above the valleys so they break up the silhouette.
  const stack = top + 0.16 + r() * 1.08,
    x = half - 0.423,
    z = -6.2 + 3.1 * r()
  board(b, x, (eave + stack) / 2, z, 0.61, stack - eave, 0.696, 0xecc6ab, 'brick')
  board(b, x, stack, z, 0.749, 0.162, 0.806, 0xb1623e)
  board(b, x, stack + 0.078, z, 0.55, 0.029, 0.59, iron)
}

function* range(b, start, end, houses, shops, offset, register) {
  const w = end - start,
    x = (start + end) / 2
  // A continuous back wall with one partition between each pair of bays.
  board(b, x, 1.525, -8.855, w, 3.05, 0.09, 0xf6dab0, 'plaster')
  for (let i = 0; i <= shops; i++) {
    const u = start + (i * w) / shops
    board(b, u, 1.525, -4.45, 0.105, 3.05, 8.89, 0xe8c690, 'plaster')
  }
  for (const s of both) {
    board(b, x + s * (w / 2 - 0.04), 1.3, -0.251, 0.08, 2.6, 0.662, oak)
  }
  board(b, end - 0.077, 1.29, -0.018, 0.15, 2.58, 0.273, oak)
  board(b, x, 2.611, -0.115, w, 0.18, 1.38, oak)
  board(b, x, 3.142, -0.026, w, 0.958, 1.238, red)
  for (const y of [2.667, 3.646]) {
    board(b, x, y, 0.572, w, 0.112, 0.258, heart)
    panel(b, x, y + 0.008, 0.708, w, 0.026, leaf, 'metal')
  }
  for (const [low, top, z] of levels) {
    board(b, x, (low + top) / 2, (z - 8.9) / 2, w, top - low, z + 8.9, 0xf6dab0, 'plaster')
    for (const side of both) {
      const u = x + side * (w / 2 - 0.082)
      for (let j = 1; j <= 5; j++) b.post([u, z - j * 1.74], low, top, 0.126, oak)
      board(b, u, top - 0.045, (z - 8.9) / 2, 0.163, 0.161, z + 8.9, oak)
    }
    board(b, x, top, z - 0.081, w, 0.231, 0.743, oak)
    panel(b, x, top + 0.01, z + 0.294, w, 0.031, bronze, 'metal')
    board(b, x, top, -8.87, w, 0.176, 0.175, oak)
  }
  const width = w / shops
  for (let i = 0; i < shops; i++) {
    if (i % 2 === 0) yield
    const u = start + (i + 0.5) * width
    b.local(u, 0, 0, 0, () => {
      const front = shop(b, width, i + offset)
      register(u, { ...front, width, depth: 8.9, seed: 1511 * (i + offset) + 61 })
    })
  }
  for (let i = 0; i < houses; i++) {
    if (i % 2 === 0) yield
    b.local(start + ((i + 0.5) * w) / houses, 0, 0, 0, () => dwelling(b, w / houses, i + offset))
  }
}

export function* gold(b, register) {
  yield* range(b, -24, 5.06, 7, 10, 1, register)
  // The caller sets an eighth house with a playable shop at x = 9.
  yield* range(b, 12.94, 24, 2, 3, 12, register)
}
