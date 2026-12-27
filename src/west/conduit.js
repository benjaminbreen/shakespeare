// Cheapside, west end. See Conduit.md for the sources and the limits of the survey.
// +Z is east. Querne's origin is at the centre of its east wall.
import { rng } from '../motion.js'
import { mark } from '../things/labels.js'
import { stock } from '../things/stock.js'
import { foods } from '../things/catalogue.js'
import { bookFor } from '../things/books.js'
import * as ware from '../things/fine/grocery.js'

const { PI, sin, cos, sqrt } = Math
const sides = [-1, 1]
const chalk = 0xe7dac1,
  rag = 0xdfd9ca,
  trim = 0xfff2d7,
  sill = 0xb7ab93,
  lead = 0x4e5255,
  oak = 0x613723,
  oakLight = 0x94603b,
  paint = 0x993e2b,
  bronze = 0x98703f,
  gilt = 0xe3b04d,
  ink = 0x302423

export const conduitBlocks = [
  [0, 0, 5.55, 10.38],
  [0, 5.24, 3.65, 0.98],
  ...sides.map((s) => [s * 2.84, 0, 0.79, 8.25]),
]

// Stow describes a way through the west end. Keep the gap between the piers clear.
export const querneBlocks = [
  [0, -10.38, 10.86, 20.76],
  [0, -24.16, 10.86, 1.84],
  [-6.33, -17.66, 2.18, 5.9],
  [-6.33, -24.12, 2.18, 1.76],
  [-5.73, -11.875, 1.05, 5.6],
  ...sides.flatMap((s) => [
    [s * 4.73, 0.22, 0.72, 0.68],
    [s * 4.73, -25.22, 0.72, 0.68],
    ...[0.32, 5.07, 9.82, 14.57].map((z) => [s * 5.49, -z, 0.55, 0.72]),
  ]),
]

// The arch rises steeply at the jamb and flattens towards a pointed crown.
// Use the same profile for glass, tracery, archivolts and the tunnel soffit.
function arch(b, x, y, z, r, h, thick, color, fill = null, skin = 'base') {
  for (const s of sides) {
    const point = (a, k, depth) => [
      x + s * (r + k) * (2 * cos(a) - 1),
      y + (h / 0.866025 + k) * sin(a),
      z + depth,
    ]
    const count = r < 0.54 ? 3 : 6
    for (let i = 0; i < count; i++) {
      const a = (i * PI) / (3 * count),
        u = ((i + 1) * PI) / (3 * count)
      const p = point(a, 0, 0),
        q = point(u, 0, 0),
        A = point(a, thick, thick * 0.52),
        B = point(u, thick, thick * 0.52)
      if (fill) b.face([p[0], y, z - 0.005], [q[0], y, z - 0.005], q, p, fill, skin, [1 / count, h / 1.34])
      b.face(p, q, B, A, color, 'base', null, [0.73, 0.73, 1, 1])
      if (thick > 0.09) b.face(A, B, point(u, thick, -0.14), point(a, thick, -0.14), sill, 'base')
    }
  }
}

function windowBay(b, width, height, lights = 3, louvres = false) {
  const r = width / 2,
    crown = r * 0.89,
    spring = height - crown,
    shade = louvres ? 0x181f22 : 0x749397,
    skin = louvres ? 'base' : 'glass'
  b.wall([-r, 0.025], [r, 0.025], 0, spring, shade, skin)
  arch(b, 0, spring, 0.034, r, crown, 0.18, chalk, shade, skin)
  for (const s of sides) {
    b.box(s * (r + 0.08), spring / 2, 0.064, 0.17, spring, 0.22, chalk)
    b.box(s * (r + 0.195), spring / 2, 0.059, 0.052, spring, 0.14, sill)
    b.box(s * (r + 0.11), spring, 0.1, 0.39, 0.14, 0.24, trim)
  }
  if (louvres) {
    for (let y = 0.17; y < spring; y += 0.22)
      b.box(0, y, 0.05, width, 0.18, 0.105, 0x674c38, [-0.42, 0, 0], 'wood')
  }
  const pitch = width / lights
  for (let i = 0; i < lights; i++) {
    const x = -r + pitch * (i + 0.5)
    const rise =
      (crown * sqrt(Math.max(0, 1 - ((1 + (Math.abs(x) + pitch * 0.5) / r) * 0.5) ** 2))) / 0.866025
    const base = spring + rise - pitch * 0.39
    arch(b, x, base, 0.118, pitch * 0.473, pitch * 0.4, 0.054, trim)
    if (i) {
      const xx = x - pitch * 0.5,
        y = spring + (crown * sqrt(1 - ((1 + Math.abs(xx) / r) * 0.5) ** 2)) / 0.866025
      b.box(xx, y * 0.5, 0.082, 0.098, y, 0.119, chalk)
    }
    // A remnant of coloured glass at the springing of each light.
    if (!louvres) {
      b.box(x, base - 0.31, 0.044, 0.205, 0.205, 0.02, i % 2 ? 0xab6231 : 0x7f3742, [0, 0, 0.785])
      b.box(x, base - 0.31, 0.058, 0.075, 0.075, 0.02, gilt, [0, 0, 0.785])
    }
  }
  b.box(0, 0.02, 0.106, width + 0.65, 0.165, 0.35, trim)
  b.box(0, -0.097, 0.075, width + 0.45, 0.084, 0.23, sill)
  if (height > 3) b.box(0, spring * 0.7, 0.08, width, 0.094, 0.15, chalk)
}

function parapet(b, w, y, n, h = 0.48) {
  b.box(0, y - 0.12, 0, w, 0.12, 0.42, sill)
  b.box(0, y, 0.03, w, 0.14, 0.55, trim)
  b.box(0, y + 0.25, 0, w, 0.4, 0.32, rag, null, 'stone')
  const period = w / n
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * period - w / 2
    b.box(x, y + 0.445 + h / 2, 0, period * 0.63, h, 0.32, rag, null, 'stone')
    b.box(x, y + 0.445 + h, 0, period * 0.68, 0.104, 0.41, chalk)
  }
}

function ringWalls(b, width, depth, fn) {
  for (const s of sides) {
    b.local((s * width) / 2, 0, 0, (s * PI) / 2, () => fn(depth, s, 0))
    b.local(0, 0, (s * depth) / 2, s === 1 ? 0 : PI, () => fn(width, 0, s))
  }
}

function counterfort(b, h) {
  let y = 0
  for (const [fraction, w, d] of [
    [0.35, 0.65, 0.54],
    [0.33, 0.55, 0.435],
    [0.32, 0.43, 0.33],
  ]) {
    const size = fraction * h
    b.box(0, y + size * 0.5, d * 0.42, w, size, d, trim, null, 'stone')
    y += size
    b.box(0, y - 0.11, d * 0.5, w + 0.08, 0.1, d * 1.16, chalk)
    b.box(0, y, d * 0.51, w + 0.077, 0.135, d * 1.2, sill, [0.38, 0, 0])
  }
}

// Vertical dials. The south face has a fan of hour lines. The eastern face
// uses parallel marks, with a style supported clear of the plate.
function dial(b, side = 1.7, east = false) {
  const span = side * 0.88
  b.box(0, 0, 0, side + 0.18, side + 0.18, 0.22, trim)
  b.box(0, 0, 0.13, side + 0.086, side + 0.086, 0.087, 0x473832)
  b.box(0, 0, 0.184, side, side, 0.055, 0xd89a4b)
  b.box(0, 0, 0.218, span, span, 0.042, 0x22424b)
  if (east) {
    // Align the style with the polar axis at London's latitude.
    const latitude = (51.5 * PI) / 180,
      g = 0.163
    const p = (x, y, z) => [x * cos(latitude) - y * sin(latitude), x * sin(latitude) + y * cos(latitude), z]
    for (let i = -4; i <= 4; i++) {
      const offset = g * Math.tan((i * PI) / 12)
      b.beam(p(-0.409, offset, 0.248), p(0.409, offset, 0.248), 0.018, 0.018, gilt, 'metal')
    }
    for (const s of sides) b.rod(p(s * 0.35, 0, 0.25), p(s * 0.35, 0, 0.25 + g), 0.026, ink)
    b.rod(p(-0.35, 0, 0.25 + g), p(0.35, 0, 0.25 + g), 0.023, ink)
  } else {
    const y = span * 0.31,
      L = span * 0.435
    for (let i = -6; i <= 6; i++) {
      const a = Math.atan2(0.623 * sin((i * PI) / 12), cos((i * PI) / 12))
      const p = (f) => [L * f * sin(a), y - L * f * cos(a), 0.244]
      b.beam(p(0.2), p(0.94), 0.02, 0.015, gilt, 'metal')
      b.rod(p(1.035), p(1.14), 0.029, trim)
    }
    b.rod([0, y, 0.24], [0, y - 0.626, 0.74], 0.04, ink)
    b.rod([0, y - 0.626, 0.74], [0, y - 0.626, 0.24], 0.021, ink)
    b.cyl(0, y, 0.268, 0.093, 0.093, 0.08, gilt, 12, [PI / 2, 0, 0])
  }
}

// Four walls share a course height. Map each run separately so the
// blocks keep their shape where a broad wall turns into a narrow pier.
function ashlar(b, z, width, depth, low, high, colour) {
  const bottom = low < 1 ? 0.86 : 0.94
  const top = high < 4 ? 0.94 : 1
  b.local(0, 0, z, 0, () =>
    ringWalls(b, width, depth, (w) => {
      b.wall([-w / 2, 0], [w / 2, 0], low, high, colour, 'stone', [bottom, bottom, top, top])
    }),
  )
}

function wayThrough(b) {
  // A continuously open passage. The two end arches and intermediate ribs
  // share a centreline with the collision gap at z=-22.
  const r = 1.24,
    y = 2.53
  for (const s of sides) {
    ashlar(b, s * 2.12, 10.4, 1.76, 0, 3.56, rag)
    b.wall([-5.2, s * (r - 0.002)], [5.2, s * (r - 0.002)], 0, y, 0xa39a89, 'stone', [0.86, 0.86, 0.61, 0.61])
    b.box(0, 0.17, s * (r - 0.03), 10.54, 0.34, 0.15, 0x857767, null, 'stone')
    b.box(0, y, s * (r - 0.056), 10.51, 0.16, 0.2, sill)
    for (let i = 0; i < 6; i++) {
      const p = (i, x) => [x, y + sin((i * PI) / 18) * 1.155, s * r * (2 * cos((i * PI) / 18) - 1)]
      b.face(p(i, -5.2), p(i, 5.2), p(i + 1, 5.2), p(i + 1, -5.2), 0xb2a697, 'stone')
      for (const x of [-5.2, 5.2]) {
        const a = p(i, x),
          u = p(i + 1, x)
        b.face(a, u, [x, 3.56, u[2]], [x, 3.56, a[2]], rag, 'stone')
      }
    }
  }
  b.box(0, 0.012, 0, 10.77, 0.026, 2.45, sill, null, 'stone', [6, 2])
  for (const x of [-5.24, -1.82, 1.82, 5.24])
    b.local(x, 0, 0, x < 0 ? -PI / 2 : PI / 2, () => {
      arch(b, 0, y, 0, r - 0.09, 1.01, 0.18, chalk)
      for (const s of sides) {
        b.box(s * r, y / 2, 0, 0.195, y, 0.23, chalk)
        b.box(s * r, y, 0, 0.32, 0.2, 0.34, trim)
        b.box(s * r, 0.27, 0, 0.29, 0.54, 0.38, sill)
      }
    })
}

const leather = [0x964b2c, 0x42635c, 0x512e24, 0x773c39, 0x77523b]
function books(b, w, n, seed) {
  const next = rng(seed)
  for (let i = 0; i < n; i++) {
    const x = w * ((i + 0.5) / n - 0.5),
      volume = next() > 0.44
    b.local(x, 0, next() * 0.08 - 0.04, (next() - 0.5) * 0.45, () => {
      const count = 1 + Math.floor(next() * 3)
      const a = 0.16 + next() * 0.078,
        d = 0.207 + next() * 0.105
      let top = 0
      for (let j = 0; j < count; j++) {
        const h = volume ? 0.043 + next() * 0.032 : 0.024,
          cover = leather[Math.floor(next() * 5)]
        b.local(0, top, 0, (next() - 0.5) * 0.17, () => {
          b.box(0, h * 0.5, 0, a, h - 0.005, d, 0xf6dfb4)
          // Bound volumes and stitched pamphlets lie flat. The longer side gives the size.
          mark(b, 0, h * 0.5, 0, Math.max(a, d) * 0.5, bookFor(seed * 31 + i * 7.1 + j * 1.7, volume ? d * 0.9 : 0.19, 'stall'))
          if (volume) {
            b.box(0, h, 0, a + 0.017, 0.009, d + 0.012, cover)
            b.box(-a * 0.5, h / 2, 0, 0.018, h, d + 0.012, cover)
            if (j === count - 1) b.box(0, h + 0.005, 0, 0.046, 0.003, 0.046, bronze, [0, 0.785, 0])
          }
        })
        top += h + 0.006
      }
      if (!volume) {
        b.box(0, top, -0.063, a * 0.7, 0.003, 0.017, ink)
        for (let j = 0; j < 6; j++)
          b.box(0, top, j * 0.014 - 0.022, a * (0.42 + next() * 0.27), 0.002, 0.004, 0x6c5747)
      }
    })
  }
}

// Stallboards are hinged shutters. A narrow pentice runs down to the edge
// of the board, leaving the archway entirely open at both ends.
function stall(b, w, seed, small = false) {
  const projection = small ? 0.62 : 1.5,
    height = small ? 2.33 : 2.52
  if (!small) {
    b.box(0, 1.09, 0.09, w, 2.18, 0.14, 0x49372a, null, 'wood')
    b.box(0, 0.47, projection * 0.67, w, 0.92, projection * 0.66, oak, null, 'wood')
    for (const h of [1.24, 1.82]) {
      b.box(0, h, 0.312, w, 0.059, 0.386, oakLight, null, 'wood')
      booksAt(0.328, h + 0.034, w, seed + h)
    }
    for (const s of sides)
      b.box(s * (w * 0.5 - 0.06), 1.27, projection * 0.48, 0.095, 2.49, projection, oak, null, 'wood')
  }
  for (const s of sides) {
    const x = s * (w * 0.5 - 0.09)
    if (!small) b.post([x, projection], 0, height, 0.12, paint)
    else b.post([x, 0.072], 0.23, height + 0.36, 0.11, oak)
    b.beam([x, 0.32, small ? 0.092 : projection * 0.78], [x, 0.92, projection + 0.33], 0.083, 0.08, oak)
    b.beam(
      [x, height - 0.51, small ? 0.092 : projection * 0.96],
      [x, height, projection + 0.29],
      0.085,
      0.08,
      oakLight,
    )
  }
  const d = projection + 0.48
  b.box(
    0,
    height + 0.24,
    d / 2 - 0.024,
    w + 0.072,
    0.112,
    Math.hypot(d, 0.48),
    0xefc2a5,
    [Math.atan(0.48 / d), 0, 0],
    'shingles',
  )
  b.box(0, height - 0.01, d - 0.05, w + 0.084, 0.18, 0.131, oak, null, 'wood')
  b.box(0, height - 0.095, d - 0.04, w + 0.15, 0.04, 0.159, paint)
  b.box(0, 0.94, projection, w + 0.026, 0.086, 0.86, oakLight, null, 'wood')
  b.box(0, 0.836, projection + 0.285, w, 0.124, 0.093, oak, null, 'wood')
  b.box(0, 0.872, projection + 0.402, w, 0.197, 0.027, seed % 2 ? paint : 0x305357, null, 'cloth')
  booksAt(projection + 0.063, 0.985, w, seed)
  // Small stacks set out face-up, alongside stitched pamphlets.
  function booksAt(z, y, width, key) {
    b.local(0, y, z, 0, () => books(b, width - 0.16, Math.floor(width / 0.393), key * 173))
  }
}

function southDoor(b) {
  b.wall([-0.9, 0.031], [0.9, 0.031], 0, 2.23, oak, 'wood')
  arch(b, 0, 2.23, 0.032, 0.9, 0.74, 0.21, trim, oak, 'wood')
  for (let i = -4; i <= 4; i++)
    b.box(i * 0.197, 1.11, 0.048, 0.185, 2.22, 0.06, i % 2 ? oak : 0x754931, null, 'wood')
  for (const s of sides) {
    b.box(s * 0.99, 1.12, 0.116, 0.19, 2.24, 0.285, chalk)
    b.box(s * 1.032, 2.23, 0.132, 0.35, 0.19, 0.29, trim)
    for (const y of [0.35, 1.76, 2.12]) {
      b.box(s * 0.593, y, 0.096, 0.69, 0.061, 0.037, ink)
      b.box(s * 0.36, y, 0.109, 0.124, 0.124, 0.04, ink, [0, 0, 0.785])
    }
    b.oval(s * 0.125, 1.04, 0.126, 0.115, 0.146, 0.089, bronze)
    b.local(1.97 * s, 0, 0, 0, () => stall(b, 1.55, 50 + s, true))
    b.beam([s * 1.06, 2.15, 0.14], [s * 1.06, 2.88, 0.88], 0.109, 0.11, oak)
  }
  b.box(0, 3.084, 0.51, 2.52, 0.12, 1.31, 0xd8bfad, [0.29, 0, 0], 'shingles')
  b.box(0, 2.88, 1.13, 2.59, 0.174, 0.14, oak, null, 'wood')
  b.box(0, 0.061, 0.38, 2.34, 0.13, 0.72, sill, null, 'stone')
}

function tower(b) {
  b.box(0, 15.1, 0, 6, 11.6, 6, 0xe5dfd3, null, 'stone')
  ringWalls(b, 6.03, 6.03, (w, s, e) => {
    for (const y of [11.04, 15.67]) {
      b.box(0, y, 0, w + 0.21, 0.245, 0.26, sill)
      b.box(0, y + 0.135, 0, w + 0.4, 0.117, 0.423, chalk)
    }
    if (s < 0) b.local(0, 13.45, 0.038, 0, () => dial(b, 2.34))
    else b.local(0, 11.98, 0.04, 0, () => windowBay(b, 1.36, 2.56, 2))
    b.local(0, 16.41, 0.036, 0, () => windowBay(b, 2.49, 3.73, 2, true))
    parapet(b, w, 20.79, 4, 0.73)
    for (const k of sides) b.box(k * 2.74, 15.25, 0, 0.4, 11.3, 0.27, rag, null, 'stone')
  })
  // Low lead roof within the battlement and a weather vane without a spire.
  b.box(0, 21.078, 0, 5.94, 0.3, 5.94, lead)
  for (const s of sides)
    for (const t of sides) {
      b.cyl(s * 2.86, 21.61, t * 2.86, 0.32, 0.36, 1.68, chalk, 8)
      b.cyl(s * 2.86, 22.49, t * 2.86, 0.39, 0.39, 0.177, sill, 8)
      b.cyl(s * 2.86, 22.99, t * 2.86, 0.048, 0.3, 0.98, trim, 8)
    }
  b.rod([0, 21.12, 0], [0, 25.12, 0], 0.076, lead, 7, 0.031)
  b.oval(0, 23.88, 0, 0.4, 0.44, 0.4, gilt)
  b.oval(0, 25.12, 0, 0.21, 0.23, 0.21, gilt)
  b.face([0, 24.26, 0], [0, 24.94, 0], [0.35, 24.8, 0.86], [0.61, 24.56, 1.45], gilt, 'metal')
}

export function querne(b) {
  ashlar(b, -9.5, 10.4, 19, 0, 3.56, rag)
  b.local(0, 0, -22, 0, () => wayThrough(b))
  ashlar(b, -12.5, 10.4, 25, 3.56, 9.56, rag)
  b.box(0, 9.69, -12.5, 10.3, 0.36, 24.91, lead)
  for (const s of sides) {
    b.local(s * 5.2, 0, 0, (s * PI) / 2, () => {
      // Positive local X on the south elevation runs from west to east.
      const here = (z, y, fn) => b.local(s * z, y, 0, 0, fn)
      for (const [z, w] of [
        [10.38, 20.76],
        [24.12, 1.76],
      ])
        here(z, 0, () => {
          b.box(0, 0.372, 0.045, w, 0.74, 0.17, sill, null, 'stone')
          b.box(0, 0.797, 0.088, w, 0.111, 0.213, chalk)
        })
      here(s < 0 ? 9.5 : 12.5, 0, () => parapet(b, s < 0 ? 19 : 25, 9.46, s < 0 ? 11 : 15))
      for (let i = 0; i < 4; i++) {
        here((i + 0.5) * 4.75, 3.61, () => windowBay(b, 2.73, 5.13))
        // Leave room for the door's pentice and stallboards below the sill.
        const start = s < 0 && (i === 2 || i === 3) ? 3.29 : 0
        here(0.32 + i * 4.75, start, () => counterfort(b, 8.95 - start))
      }
      if (s === -1) {
        here(22, 4.18, () => windowBay(b, 2.49, 4.67))
        here(11.875, 0, () => southDoor(b))
        here(24.14, 0, () => stall(b, 1.56, 783))
        for (let i = 0; i < 3; i++) here(19.67 - i * 1.955, 0, () => stall(b, 1.925, 784 + i))
      } else here(22, 3.81, () => windowBay(b, 2.92, 4.93))
    })
    b.local(0, 0, s > 0 ? 0 : -25, s > 0 ? 0 : PI, () => {
      b.box(0, 0.46, 0, 10.45, 0.92, 0.275, sill, null, 'stone')
      b.box(0, 0.94, 0.067, 9.6, 0.165, 0.32, chalk)
      for (const k of sides) b.local(k * 4.73, 0, 0, 0, () => counterfort(b, 9.18))
      if (s > 0) {
        b.local(0, 3.33, 0, 0, () => windowBay(b, 4.54, 5.65, 5))
        b.local(3.46, 6.61, 0.05, 0, () => dial(b, 1.42, true))
        parapet(b, 10.4, 9.46, 7)
      } else {
        for (const [x, w] of [
          [2.2, 2.77],
          [-3.15, 2.36],
        ])
          b.local(x, 3.71, 0, 0, () => windowBay(b, w, 4.9))
        b.local(-3, 0, 0, 0, () => parapet(b, 4.4, 9.46, 3))
      }
    })
  }
  b.local(-2.2, 0, -22, 0, () => tower(b))
}

// The water bearer's tall, tapered three-gallon tankard. The little handle
// and the hinged mouth are quite different from an open household bucket.
const tankard = (b, open) => stock(b, 'tankard', () => bearersTankard(b, open))
function bearersTankard(b, open = false) {
  if (b.near) return ware.tankard(b, 0, 0, 0, 0.131, 0.057, 0.53, oakLight, open)
  b.cyl(0, 0.265, 0, 0.057, 0.131, 0.53, oakLight, 10, null, 'wood')
  for (const y of [0.027, 0.142, 0.419, 0.519]) {
    const r = 0.137 - y * 0.14
    b.cyl(0, y, 0, r - 0.002, r + 0.002, 0.024, lead)
  }
  b.cyl(0, 0.533, 0, 0.054, 0.054, 0.01, open ? 0x23474b : bronze)
  b.rod([-0.101, 0.406, 0], [-0.143, 0.498, 0], 0.012, ink)
  b.rod([-0.143, 0.498, 0], [-0.06, 0.521, 0], 0.012, ink)
  if (open) b.cyl(0.083, 0.573, 0, 0.056, 0.056, 0.009, bronze, 9, [0, 0, 1.04])
}

function cisternTap(b, fill) {
  // A shallow arched niche above a latten cock.
  b.wall([-0.573, 0.014], [0.573, 0.014], 0.47, 1.876, 0x7b8175, 'stone')
  arch(b, 0, 1.874, 0.037, 0.577, 0.676, 0.123, chalk, 0x7b8175, 'stone')
  for (const s of sides) b.box(s * 0.627, 1.17, 0.076, 0.135, 1.42, 0.193, chalk)
  b.box(0, 1.5, 0.115, 0.496, 0.496, 0.09, sill, [0, 0, PI / 4])
  b.cyl(0, 1.5, 0.183, 0.189, 0.157, 0.137, bronze, 10, [PI / 2, 0, 0])
  b.rod([0, 1.5, 0.18], [0, 1.5, 0.669], 0.055, gilt, 8, 0.042)
  b.rod([0, 1.34, 0.669], [0, 1.5, 0.669], 0.047, bronze)
  b.rod([0, 1.5, 0.434], [0, 1.713, 0.434], 0.026, bronze)
  b.rod([-0.08, 1.706, 0.434], [0.08, 1.706, 0.434], 0.033, gilt)
  // A narrow lip to catch spillage and a raised stone for setting down a vessel.
  b.box(0, 0.317, 0.599, 1.56, 0.245, 0.941, sill, null, 'stone')
  b.box(0, 0.462, 0.599, 1.4, 0.054, 0.851, 0x53777a, null, 'metal')
  b.box(0, 0.473, 1.036, 1.596, 0.144, 0.136, chalk)
  for (const s of sides) b.box(s * 0.747, 0.473, 0.557, 0.14, 0.144, 0.905, chalk)
  if (fill) {
    b.box(0, 0.5, 0.669, 0.41, 0.066, 0.35, chalk)
    b.local(0, 0.533, 0.669, 0, () => tankard(b, true))
  }
  const water = fill ? 1.068 : 0.489
  b.rod([0, 1.343, 0.67], [0, water, 0.67], 0.022, 0x9ec1c4, 6, 0.014)
  if (!fill) {
    for (const t of [0.058, 0.139, 0.24]) {
      for (let i = 0; i < 9; i++) {
        const p = (a) => [t * cos(a), 0.494, 0.666 + t * 0.866 * sin(a)]
        b.rod(p(i * 0.623), p((i + 1) * 0.623), 0.006, 0xb5d4d3, 4)
      }
    }
  }
}

// Carved beasts on the buttresses. The identifications follow the text
// accompanying Howlett's engraving. The carving and paint are conjectural.
function beast(b, kind) {
  const eagle = kind === 'eagle',
    dragon = kind === 'dragon',
    coat = eagle ? 0x5b5646 : dragon ? 0xb34533 : 0xeedbb3
  b.oval(0, 0.38, -0.034, 0.41, 0.66, 0.438, coat)
  b.rod([0, 0.49, 0], [0, 0.798, 0.052], 0.131, coat, 8, 0.112)
  b.oval(0, 0.813, 0.111, 0.263, 0.24, 0.335, coat)
  b.rod([0, 0.794, 0.193], [0, 0.748, 0.39], 0.089, eagle ? gilt : coat, 6, eagle ? 0.012 : 0.067)
  for (const s of sides) {
    b.oval(s * 0.126, 0.838, 0.151, 0.049, 0.05, 0.045, ink)
    b.rod([s * 0.158, 0.311, 0.003], [s * 0.155, 0.065, 0.13], 0.063, coat)
    b.oval(s * 0.155, 0.069, 0.16, 0.13, 0.134, 0.229, gilt)
    if (eagle || dragon) {
      for (let i = 0; i < 4; i++) {
        const y = 0.85 - i * 0.121
        b.rod(
          [s * 0.108, 0.513 - i * 0.055, -0.111],
          [s * (0.453 - i * 0.024), y, -0.189],
          0.091,
          coat,
          5,
          0.012,
        )
      }
    } else {
      b.rod([s * 0.069, 0.875, 0.087], [s * 0.179, 1.041, -0.097], 0.044, gilt)
      b.rod([s * 0.179, 1.041, -0.097], [s * 0.2, 1.227, -0.239], 0.044, gilt, 5, 0.004)
      b.rod([s * 0.155, 0.46, 0.117], [s * 0.202, 0.459, 0.286], 0.044, coat)
    }
  }
  // Shield beneath the paws.
  b.face(
    [-0.185, 0.541, 0.25],
    [0.185, 0.541, 0.25],
    [0.15, 0.244, 0.309],
    [-0.15, 0.244, 0.309],
    0x235563,
    'base',
  )
  b.face(
    [-0.15, 0.244, 0.309],
    [0.15, 0.244, 0.309],
    [0, 0.125, 0.318],
    [-0.015, 0.137, 0.317],
    0x235563,
    'base',
  )
  b.box(0, 0.366, 0.299, 0.13, 0.13, 0.027, gilt, [0.137, 0, PI / 4])
}

export function conduit(b) {
  b.box(0, 0.077, 0, 5.42, 0.154, 10.289, 0xb8b39f, null, 'stone')
  b.box(0, 0.19, 0, 5.006, 0.121, 9.92, 0xd7d0bd, null, 'stone')
  ashlar(b, 0, 4.39, 8.939, 0.235, 3.397, 0xe5e2d6)
  b.box(0, 3.43, 0, 4.382, 0.118, 8.923, lead)
  ringWalls(b, 4.39, 8.939, (w, s, e) => {
    b.box(0, 0.464, 0.06, w, 0.426, 0.241, 0xaca899, null, 'stone')
    b.box(0, 0.696, 0.088, w, 0.101, 0.31, trim)
    b.box(0, 2.765, 0.058, w, 0.089, 0.226, sill)
    b.box(0, 3.014, 0.045, w, 0.406, 0.103, 0x42625c, null, 'wood')
    for (let i = 0; i < Math.round(w / 0.52); i++) {
      const x = -w / 2 + ((i + 0.5) * w) / Math.round(w / 0.52)
      b.box(x, 3.017, 0.111, 0.201, 0.201, 0.057, i % 2 ? bronze : gilt, [0, 0, PI / 4])
      b.box(x, 3.017, 0.139, 0.108, 0.108, 0.042, i % 2 ? paint : 0x234550, [0, 0, PI / 4])
    }
    parapet(b, w, 3.22, s === 0 ? 5 : 10, 0.37)
    if (e === 1) {
      cisternTap(b, false)
      for (const x of [-1.42, -1.06, 1.14]) b.local(x, 0.25, 0.34, 0.51 * x, () => tankard(b))
    } else if (s) {
      for (const k of sides) {
        b.local(k * 2.19, 0, 0, 0, () => cisternTap(b, k * s < 0))
        for (let i = 0; i < 3; i++)
          b.local(k * (0.585 + i * 0.319), 0.154, 0.382, 0.36 * i * k, () => tankard(b))
      }
    }
  })
  for (const s of sides)
    for (const k of [-1, 0, 1]) {
      b.local(s * 2.155, 0, k * 4.438, s * (PI / 2 - (k * PI) / 4), () => {
        counterfort(b, 3.906)
        b.box(0, 3.982, 0.116, 0.629, 0.137, 0.614, trim)
        b.cyl(0, 4.146, 0.116, 0.281, 0.237, 0.226, 0x604c3d, 8)
        b.local(0, 4.25, 0.116, 0, () => beast(b, ['eagle', 'antelope', 'dragon'][k * s + 1]))
      })
    }
}
