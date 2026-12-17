// +X east, +Z south. The entrance to the Close and the entrance to
// Crosby Place are separate passages from Bishopsgate Street. See Gate.md.
import { Frame, mul } from '../places/craft.js'

const { PI, cos, sin } = Math
const half = PI / 2,
  sides = [-1, 1]
const ashlar = 0xf3e8d1,
  mould = 0xe9d4af,
  chalk = 0xffefd0,
  plinth = 0xad9c88,
  shadow = 0x574337
const oak = 0x5a3828,
  beam = 0x432a22,
  pine = 0x96603e,
  lead = 0x56616b,
  seam = 0x818b93
const bronze = 0xab7032,
  gold = 0xe8b356,
  iron = 0x38292a

// Two shallow segments meet at a point. Use the same curve for the
// ceiling of the passage, the outer mouldings and the heads of the lights.
function head(x, y, z, width, h, side, t) {
  const a = (t * PI) / 3
  return [x + side * width * (cos(a) - 0.5), y + (h * sin(a)) / sin(PI / 3), z]
}

function hood(b, x, y, z, width, h, weight, n, fill) {
  for (const side of sides)
    for (let i = 0; i < n; i++) {
      const arc = (step, edge, depth) => head(x, y, z + depth, width + edge * 2, h + edge, side, step / n)
      const p = arc(i, 0, 0),
        q = arc(i + 1, 0, 0)
      if (fill) b.face([p[0], y, z], [q[0], y, z], q, p, fill, 'base')
      const high = weight * 0.42
      b.face(
        p,
        q,
        arc(i + 1, weight, high),
        arc(i, weight, high),
        i % 2 ? mould : chalk,
        'base',
        null,
        [0.72, 0.72, 1, 1],
      )
      b.face(
        arc(i, weight, high),
        arc(i + 1, weight, high),
        arc(i + 1, weight, -0.065),
        arc(i, weight, -0.065),
        plinth,
        'base',
      )
    }
}

// A high transom separates the line of cusped heads from the lower lights.
function window(b, x, y, z, width, h, count, bright = false, stone = true) {
  const light = width / count,
    r = light * 0.32
  const frame = stone ? mould : beam,
    trim = stone ? chalk : pine
  b.box(x, y + h * 0.5, z + 0.024, width + 0.16, h + 0.14, 0.056, stone ? shadow : beam)
  for (let i = 0; i < count; i++) {
    const X = x - width / 2 + light * (i + 0.5)
    const pane = bright ? 0xb7bab0 : i % 2 ? 0x90b3ad : 0x77939d
    b.wall(
      [X - light * 0.49, z + 0.057],
      [X + light * 0.49, z + 0.057],
      y,
      y + h - (stone ? r : 0),
      pane,
      bright ? 'glow' : 'glass',
    )
    if (stone) hood(b, X, y + h - r, z + 0.068, light - 0.04, r, 0.056, 3, 0x72918c)
    if (i) b.box(X - light / 2, y + h * 0.5, z + 0.087, 0.075, h, 0.113, frame)
  }
  for (const s of sides)
    b.box(x + s * (width / 2 + 0.041), y + h / 2, z + 0.065, 0.102, h + 0.21, 0.142, frame)
  b.box(x, y + h + 0.085, z + 0.077, width + 0.35, 0.137, 0.19, trim)
  b.box(x, y - 0.058, z + 0.096, width + 0.37, 0.134, 0.242, trim)
  if (h > 1.4) b.box(x, y + h * 0.655, z + 0.095, width + 0.16, 0.07, 0.116, frame)
}

function lamp(b, x, y, z) {
  b.beam([x, y, z], [x, y + 0.26, z + 0.43], 0.048, 0.047, iron, 'base')
  b.box(x, y + 0.26, z + 0.29, 0.067, 0.067, 0.61, iron)
  b.cyl(x, y + 0.17, z + 0.51, 0.023, 0.023, 0.19, iron, 5)
  b.cyl(x, y, z + 0.51, 0.041, 0.18, 0.16, bronze, 6)
  b.cyl(x, y - 0.26, z + 0.51, 0.15, 0.15, 0.38, 0xffcd72, 6, null, 'flame')
  for (let k = 0; k < 6; k++) {
    const a = (k * PI) / 3
    b.cyl(x + 0.15 * sin(a), y - 0.26, z + 0.51 + 0.15 * cos(a), 0.014, 0.014, 0.39, bronze, 4)
  }
  b.cyl(x, y - 0.47, z + 0.51, 0.176, 0.176, 0.065, bronze, 6)
  b.cyl(x, y - 0.552, z + 0.51, 0.16, 0.034, 0.109, iron, 6)
}

function archway(b, width, depth, r, y, h) {
  const z = depth / 2,
    top = y + h + 0.32
  for (const s of sides) {
    const x = s * (width / 4 + r / 2)
    b.box(x, top / 2, 0, width / 2 - r, top, depth, ashlar, null, 'stone')
    // Connect the reveal through the full depth of the building.
    for (let i = 0; i < 8; i++) {
      const a = head(0, y, z, r * 2, h, s, i / 8)
      const c = head(0, y, z, r * 2, h, s, (i + 1) / 8)
      b.face(
        a,
        c,
        [c[0], c[1], -z],
        [a[0], a[1], -z],
        mul(mould, 0.76),
        'plaster',
        null,
        [0.93, 0.94, 0.69, 0.68],
      )
      for (const d of sides)
        b.face(
          [a[0], a[1], d * z],
          [c[0], c[1], d * z],
          [c[0], top, d * z],
          [a[0], top, d * z],
          i % 2 ? 0xc5b394 : 0xcbbda6,
          'base',
        )
    }
    b.local(0, 0, s * z, s > 0 ? 0 : PI, () => {
      hood(b, 0, y, 0.068, r * 2, h, 0.235, 8)
      hood(b, 0, y, 0.045, r * 2 + 0.56, h + 0.28, 0.103, 8)
      for (const side of sides) {
        const X = side * (r + 0.192)
        b.box(X, y / 2, 0.049, 0.38, y, 0.144, mould)
        b.box(X - side * 0.126, y / 2, 0.14, 0.072, y, 0.084, plinth)
        b.box(X + side * 0.128, y / 2, 0.14, 0.074, y, 0.085, chalk)
        b.box(X, y, 0.121, 0.56, 0.153, 0.32, chalk)
        b.box(X, 0.367, 0.134, 0.5, 0.734, 0.26, plinth)
        b.box(X, 0.756, 0.131, 0.55, 0.1, 0.29, mould)
      }
      b.box(0, y + h + 0.143, 0.14, 0.248, 0.248, 0.148, gold, [0, 0, PI / 4], 'metal')
    })
  }
  return top
}

function chime(b) {
  // Two transverse stocks carry the four bells inside a framed chamber.
  for (const s of sides)
    for (const t of sides) {
      const radius = 0.52 + 0.052 * s + 0.026 * t
      b.lathe(
        1.15 * s,
        9.11 + 0.12 * t,
        1.17 * t,
        [
          [0, radius],
          [0.09, radius],
          [0.12, radius * 0.91],
          [0.18, radius * 0.84],
          [0.46, radius * 0.68],
          [0.76, radius * 0.61],
          [0.84, radius * 0.49],
          [0.88, 0.084],
          [1.12, 0.076],
        ],
        bronze,
        12,
      )
      b.cyl(1.15 * s, 9.2 + 0.12 * t, 1.17 * t, radius * 1.012, radius * 1.012, 0.031, gold, 12)
      b.ball(1.15 * s, 9.08 + 0.12 * t, 1.17 * t, 0.167, 0.244, 0.167, iron, null, 6)
    }
  for (const z of sides) b.box(0, 10.22 + 0.12 * z, 1.17 * z, 4.91, 0.21, 0.29, oak, null, 'wood')
  for (let i = 0; i < 4; i++)
    b.local(0, 0, 0, i * half, () => {
      for (const x of [-2.34, 0, 2.34]) {
        b.box(x, 9.72, 2.34, 0.234, 2.55, 0.238, beam, null, 'wood')
        for (const s of sides)
          if (x * s <= 0) b.beam([x, 9.96, 2.34], [x + 0.76 * s, 10.75, 2.34], 0.138, 0.155, pine)
      }
      for (const y of [8.57, 10.86]) b.box(0, y, 2.34, 5.02, 0.215, 0.24, oak, null, 'wood')
      for (const y of [8.83, 9.04]) b.box(0, y, 2.34, 4.79, 0.126, 0.185, oak, [-0.37, 0, 0], 'wood')
      b.face(
        [-2.74, 10.93, 2.74],
        [2.74, 10.93, 2.74],
        [0.11, 13.26, 0.11],
        [-0.11, 13.26, 0.11],
        lead,
        'base',
      )
      for (let x = -2.7; x < 2.72; x += 0.54)
        b.beam([x, 10.93, 2.74], [x * 0.04, 13.27, 0.11], 0.049, 0.054, seam, 'base')
    })
  b.cyl(0, 13.29, 0, 0.28, 0.28, 0.17, seam, 8)
  b.cyl(0, 13.88, 0, 0.029, 0.055, 1.21, bronze, 7)
  b.ball(0, 13.55, 0, 0.39, 0.4, 0.39, gold)
  b.box(0.237, 14.19, 0, 0.515, 0.186, 0.04, gold, [0, 0.17, 0], 'metal')
  b.box(0.502, 14.19, -0.042, 0.201, 0.201, 0.042, gold, [0, 0.17, 0.785], 'metal')
}

function close(b) {
  // The 1696 agreement gives a passage near 2.5 m wide and 3.25 m high.
  // Assign 2.54 × 3.4 m between collision faces and below the oak beam.
  const top = archway(b, 10, 6, 1.54, 3.4, 1.1)
  b.box(0, (top + 8.37) / 2, 0, 10, 8.37 - top, 6, ashlar, null, 'stone')
  for (const z of [-1.84, 0, 1.18]) b.box(0, 3.54, z, 3.08, 0.28, 0.265, oak, null, 'wood')
  b.box(0, top - 0.028, 0, 10.26, 0.18, 6.19, mould)
  b.box(0, 8.38, 0, 10.34, 0.186, 6.26, lead)
  for (const s of sides) {
    // Open leaves lie against the reveals. The bracing rises from the hinge.
    const X = s * 1.475
    for (let i = 0; i < 7; i++)
      b.box(X, 1.638, 2.84 - 0.212 * i, 0.108, 3.19, 0.204, i % 2 ? 0x805232 : 0x73462c, null, 'wood')
    for (const y of [0.389, 1.58, 2.98]) {
      b.box(X - s * 0.09, y, 2.2, 0.092, 0.172, 1.52, beam, null, 'wood')
      b.box(X - s * 0.15, y, 2.279, 0.047, 0.104, 1.3, iron, null, 'metal')
      for (let i = 0; i < 6; i++)
        b.ball(X - s * 0.174, y, 2.868 - 0.23 * i, 0.047, 0.061, 0.061, bronze, null, 4)
    }
    b.beam([X - s * 0.08, 0.389, 2.86], [X - s * 0.08, 1.58, 1.528], 0.148, 0.148, oak)
    b.beam([X - s * 0.08, 1.58, 2.86], [X - s * 0.08, 2.98, 1.528], 0.148, 0.148, oak)
    b.local(0, 0, s * 3, s === 1 ? 0 : PI, () => {
      for (const side of sides) {
        const x = side * 3.43
        b.box(x, 0.26, 0.064, 3.116, 0.52, 0.146, plinth)
        b.box(x, 0.55, 0.077, 3.182, 0.109, 0.17, mould)
        for (let i = 0; i < 9; i++) {
          const dx = i % 2 ? 0.138 : 0.208
          b.box(side * (5 - dx), 0.78 + 0.461 * i, 0.02, dx * 2, 0.453, 0.092, i % 2 ? mould : chalk)
        }
        window(b, x, 2.988, 0, 1.041, 1.322, 2)
        if (s > 0) lamp(b, x, 2.55, 0)
      }
      for (let i = -2; i <= 2; i++) window(b, i * 1.92, 5.599, 0, 1.16, 2.055, 2, i === 0)
      b.box(0, 7.991, 0.052, 10.16, 0.1, 0.139, mould)
    })
    b.box(0, 8.29, s * 2.68, 10.31, 0.182, 0.36, oak, null, 'wood')
    b.face(
      [s * 5.16, 8.386, 3.111],
      [s * 5.16, 8.386, -3.111],
      [s * 2.36, 8.621, -2.39],
      [s * 2.36, 8.621, 2.39],
      lead,
      'base',
    )
    b.face(
      [-5.16, 8.386, s * 3.111],
      [5.16, 8.386, s * 3.111],
      [2.36, 8.621, s * 2.39],
      [-2.36, 8.621, s * 2.39],
      lead,
      'base',
    )
    for (let i = -3; i <= 3; i++) {
      b.beam([s * 5.16, 8.4, i * 0.87], [s * 2.36, 8.636, i * 0.66], 0.044, 0.044, seam, 'base')
      b.beam([i * 1.45, 8.4, s * 3.111], [i * 0.668, 8.636, s * 2.39], 0.044, 0.044, seam, 'base')
    }
  }
  chime(b)
}

// The stones of the great hall framed an oriel facing the court. Use
// three faces and deep bars to give it parallax from the street.
function oriel(b, x, z, w, h) {
  const u = w / 2,
    d = w * 0.37
  b.box(x, h / 2, z + d * 0.49, w * 0.57, h, d * 0.97, ashlar, null, 'stone')
  const segments = [
    [-u, 0],
    [-0.57 * u, d],
    [0.57 * u, d],
    [u, 0],
  ]
  for (let i = 0; i < 3; i++) {
    const p = segments[i],
      q = segments[i + 1]
    b.along([x + p[0], z + p[1]], [x + q[0], z + q[1]], 0, (span) => {
      b.wall([-span / 2, 0], [span / 2, 0], 0, h, ashlar, 'stone')
      for (let j = 0; j < 2; j++)
        window(b, 0, 0.98 + j * h * 0.449, 0, span - 0.232, h * 0.37, i === 1 ? 3 : 2, j === 0)
      for (const y of [0.61, h * 0.515, h - 0.164]) b.box(0, y, 0.04, span + 0.126, 0.188, 0.23, mould)
      b.box(span / 2 - 0.028, h / 2, 0.085, 0.17, h + 0.152, 0.168, plinth)
    })
  }
  b.box(x - u + 0.122, h / 2, z + 0.057, 0.218, h, 0.164, plinth)
}

function cap(b, w, d, y, h, colour = lead, skin = 'base') {
  for (const s of sides) {
    b.face(
      [-w / 2, y, (s * d) / 2],
      [w / 2, y, (s * d) / 2],
      [w / 2, y + h, 0],
      [-w / 2, y + h, 0],
      colour,
      skin,
    )
    b.box(0, y, (s * d) / 2, w, 0.17, 0.139, colour === lead ? seam : beam)
    if (colour === lead)
      for (let j = 1; j < w; j += 0.87) {
        const x = j - w / 2
        b.beam([x, y, (s * d) / 2], [x, y + h, 0], 0.055, 0.055, seam, 'base')
      }
    b.face(
      [(s * w) / 2, y, d / 2],
      [(s * w) / 2, y, -d / 2],
      [(s * w) / 2, y + h, -0.03],
      [(s * w) / 2, y + h, 0.03],
      skin === 'tiles' ? 0xdeb581 : ashlar,
      skin === 'tiles' ? 'plaster' : 'stone',
    )
  }
  b.box(0, y + h, 0, w + 0.05, 0.142, 0.155, colour === lead ? seam : oak)
}

function stack(b, x, z, y) {
  b.box(x, y + 0.69, z, 1.27, 1.45, 0.758, 0xeabfaa, null, 'brick')
  b.box(x, y + 1.418, z, 1.44, 0.19, 0.933, mould)
  for (const s of sides) {
    b.cyl(x + 0.311 * s, y + 2.323, z, 0.277, 0.277, 1.74, 0x9f4831, 8)
    for (const a of [1.66, 2.923, 3.13]) b.cyl(x + 0.311 * s, y + a, z, 0.324, 0.327, 0.113, 0xc46c47, 8)
    b.cyl(x + 0.311 * s, y + 3.206, z, 0.18, 0.18, 0.016, shadow, 8)
  }
}

function front(b, width) {
  const top = 9.37
  b.box(0, top / 2, -2.45, width, top, 4.9, 0xe1b581, null, 'plaster')
  b.box(0, 1.425, 0.008, width, 2.85, 0.098, ashlar, null, 'stone')
  b.box(0, 0.295, 0.071, width, 0.59, 0.18, plinth)
  for (const y of [2.85, 5.98, 9.3]) b.box(0, y, 0.121, width + 0.037, 0.209, 0.283, beam, null, 'wood')
  const count = Math.round(width / 4),
    unit = width / count
  for (let i = 0; i < count; i++) {
    const x = -width / 2 + unit * (0.5 + i)
    for (const s of sides)
      b.box(x + s * (unit / 2 - 0.046), top * 0.5, 0.069, 0.098, top, 0.184, beam, null, 'wood')
    for (const y of [2.97, 6.11]) {
      window(b, x, y + 0.52, 0.084, unit * 0.613, 1.91, 3, i % 2 === 0, false)
      for (const s of sides) {
        const a = x + s * unit * 0.46
        b.beam([a, y + 0.02, 0.095], [x + s * unit * 0.31, y + 1.18, 0.095], 0.114, 0.139, oak)
        b.beam([a, y + 2.855, 0.095], [x + s * unit * 0.31, y + 1.9, 0.095], 0.114, 0.139, oak)
      }
    }
    window(b, x - 0.58, 1.09, 0.076, 1.475, 1.256, 2, false, false)
    const dx = x + 0.97
    b.box(dx, 1.185, 0.087, 1.292, 2.37, 0.112, beam, null, 'wood')
    const paint = [0x874729, 0x326866, 0x723132, 0x924f32][i]
    for (let j = 0; j < 7; j++)
      b.box(
        dx + (j - 3) * 0.151,
        1.125,
        0.171,
        0.146,
        2.21,
        0.046,
        mul(paint, 0.91 + (j % 2) * 0.15),
        null,
        'wood',
      )
    b.box(dx, 2.372, 0.157, 1.42, 0.146, 0.205, oak, null, 'wood')
    b.box(dx, 0.057, 0.182, 1.41, 0.126, 0.338, mould)
    for (const y of [0.43, 1.91]) {
      b.box(dx - 0.174, y, 0.206, 0.86, 0.081, 0.052, iron)
      b.box(dx + 0.24, y, 0.206, 0.107, 0.107, 0.052, iron, [0, 0, PI / 4])
      for (const shift of [-0.489, -0.222, 0.045]) b.box(dx + shift, y, 0.239, 0.035, 0.037, 0.018, bronze)
    }
    b.box(dx + 0.331, 1.083, 0.206, 0.188, 0.251, 0.059, iron)
    b.ball(dx + 0.331, 1.114, 0.261, 0.112, 0.121, 0.103, bronze)
    b.box(x - 0.58, 0.94, 0.178, 1.802, 0.118, 0.265, oak, null, 'wood')
    b.box(x - 0.58, 0.86, 0.163, 1.72, 0.044, 0.205, paint)
    b.local(x, 0, -2.45, half, () => cap(b, 5.65, unit - 0.018, top, 1.518, 0xdbbc93, 'tiles'))

    for (const s of sides) b.beam([x + unit * 0.5 * s, top, 0.385], [x, top + 1.5, 0.385], 0.162, 0.126, beam)
    b.box(x, top + 0.75, 0.393, 0.139, 1.5, 0.144, beam)
  }
}

function crosby(b) {
  // Bishopsgate's older houses remain in front of the great court.
  b.local(-56, 0, 13.25, -half, () => front(b, 16.5))
  b.local(-56, 0, 32.75, -half, () => front(b, 8.5))
  b.local(-53.55, 0, 25, -half, () => {
    const apex = archway(b, 7, 4.9, 2.17, 2.83, 1.33)
    b.box(0, apex + 1.646, 0, 7, 3.292, 4.9, ashlar, null, 'stone')
    b.box(0, apex + 0.168, 0, 7.22, 0.29, 5.068, mould)
    for (const y of [apex + 0.32, apex + 3.17]) b.box(0, y, 0, 7.37, 0.12, 5.33, chalk)
    cap(b, 7.23, 5.18, apex + 3.31, 1.08)
    window(b, 0, apex + 0.871, 2.456, 3.98, 1.91, 6, true)
    // Openwork leaves keep the player at the threshold but give a
    // view straight through to the doors at the screens end of the hall.
    for (let i = -9; i <= 9; i++) {
      const height = 2.118 + 0.325 * cos((i * PI) / 20)
      b.box(i * 0.226, height / 2, 2.4, 0.047, height, 0.056, iron)
      b.cyl(i * 0.226, height + 0.059, 2.4, 0.005, 0.066, 0.163, i % 3 === 0 ? gold : bronze, 4)
    }
    for (const a of [0.14, 0.464, 1.868]) b.box(0, a, 2.432, 4.46, 0.064, 0.06, iron)
    for (const s of sides) {
      b.box(s * 0.068, 1.124, 2.459, 0.09, 2.247, 0.079, iron)
      lamp(b, s * 2.995, 3.2, 2.45)
    }
  })
  b.box(-47.56, 0.014, 21, 7.25, 0.033, 22, 0xd7cfb8, null, 'cobble', [2.73, 8])
  // Great parlour and upper chamber, north side of the court.
  b.box(-43.69, 4.93, 8.114, 15.24, 9.86, 6.228, ashlar, null, 'stone')
  b.local(-43.69, 0, 5, PI, () => {
    for (const y of [0.48, 4.47, 8.878, 9.786]) b.box(0, y, 0.026, 15.32, 0.188, 0.38, mould)
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 2.974
      window(b, x, 1.61, 0, 1.96, 2.249, 3, i === 2)
      window(b, x, 5.18, 0, 2.134, 2.909, 3, true)
    }
    for (let j = -2.5; j <= 2.5; j++) {
      const x = j * 2.974
      b.box(x, 4.5, 0.071, 0.303, 9, 0.238, mould)
      b.box(x, 0.58, 0.125, 0.41, 1.156, 0.363, plinth)
      b.box(x, 1.197, 0.126, 0.445, 0.11, 0.414, chalk)
      b.box(x, 8.698, 0.116, 0.343, 0.215, 0.273, chalk)
    }
    for (let j = 0; j < 16; j++) b.box((j - 7.5) * 0.954, 9.35, 0.013, 0.652, 0.573, 0.079, plinth)
  })
  b.local(-43.69, 0, 8.11, 0, () => cap(b, 15.28, 6.217, 9.857, 1.345))
  oriel(b, -47.51, 11.23, 3.23, 8.8)
  stack(b, -48.57, 7.12, 10.17)
  // Hall with high lights and the projecting window at the dais end.
  b.box(-40.025, 5.514, 21.5, 8.05, 11.028, 20.61, ashlar, null, 'stone')
  b.local(-40.025, 0, 21.5, half, () => cap(b, 20.652, 8.183, 11.01, 1.68))
  for (const s of sides)
    b.local(-40.025 + s * 4.025, 0, 21.5, s * half, () => {
      for (const y of [0.37, 3.58, 9.968, 10.907]) b.box(0, y, 0.089, 20.72, 0.189, 0.239, mould)
      for (let j = -3; j <= 3; j++) {
        if (s === -1 && j === -2) continue
        window(b, -s * j * 2.816, 4.29, 0, 1.964, 4.409, 3, j % 3 === 0)
      }
      if (s < 0) {
        oriel(b, -5.634, 0, 3.13, 9.39)
        b.box(3.45, 1.54, 0.038, 2.191, 3.08, 0.253, oak, null, 'wood')
        hood(b, 3.45, 3.08, 0.167, 2.191, 0.701, 0.147, 5, oak)
        for (const side of sides) b.box(3.45 + side * 1.16, 1.57, 0.138, 0.171, 3.14, 0.211, mould)
        b.box(3.45, 1.536, 0.176, 0.082, 3.075, 0.112, beam)
        for (const y of [0.57, 2.29]) b.box(3.45, y, 0.202, 2.156, 0.093, 0.073, iron)
        lamp(b, 1.517, 3.13, 0)
      }
    })
  b.local(-36.04, 0, 8.062, half, () => {
    window(b, 0, 1.56, 0.016, 2.183, 2.27, 3)
    window(b, 0, 5.1, 0.016, 3.26, 3.137, 5, true)
    for (const y of [0.48, 4.47, 8.878, 9.786]) b.box(0, y, 0.046, 6.127, 0.188, 0.352, mould)
    for (const s of sides) b.box(2.602 * s, 4.52, 0.057, 0.341, 9.04, 0.374, mould)
  })
  stack(b, -41.64, 11.72, 10.86)
  b.box(-43.64, 4.05, 34.36, 15.22, 8.1, 5.287, 0xce9072, null, 'brick')
  b.local(-43.64, 0, 34.36, 0, () => cap(b, 15.255, 5.38, 8.1, 1.15))
  b.local(-47.57, 0, 31.716, PI, () => window(b, 0, 2.215, 0.166, 3.19, 4.288, 4))
}

export function gate({ root, block, lamps, chimneys }) {
  const b = new Frame(root)
  b.local(-53.34, 0, 0, -half, () => close(b))
  for (const s of sides) {
    block(-53.34, s * 3.135, 6.594, 3.73)
    lamps.push([[-56.855, 2.29, 3.43 * s], 1.41])
  }
  block(-53.34, 0, 6, 2.54, 'lintel')
  block(-46, 21, 20.18, 32.08)
  crosby(b)
  lamps.push([[-56.51, 2.94, 22.005], 1.52], [[-56.51, 2.94, 27.995], 1.52], [[-44.56, 2.87, 23.017], 2.12])
  chimneys.push([-48.259, 13.4, 7.12], [-41.951, 14.08, 11.72])
  b.complete()
}
