import * as T from 'three'
import { Batch, group, tau } from '../players/geometry.js'

const { sin, cos, PI, abs, min, max, floor } = Math
const wood = 0x8f4826,
  pear = 0xb9723c,
  oak = 0x522a1a,
  gold = 0xd69838,
  brass = 0xf9d676
const ink = 0x221a18,
  flax = 0xdfc69a,
  paper = 0xf4e6c7,
  blue = 0x24475a,
  red = 0x982f22,
  sage = 0x3c624f
function piece(parent, draw, x = 0, y = 0, z = 0) {
  const g = group(parent, x, y, z),
    b = new Batch()
  draw(b)
  b.finish(g, {
    base: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.67, side: T.DoubleSide }),
  })
  return g
}
const mix = (x, y, t) => x + t * (y - x)
function ramp(t, a, b) {
  const v = min(1, max(0, (t - a) / (b - a)))
  return v * v * (3 - 2 * v)
}
const pulse = (t, a, b, c) => ramp(t, a, b) * (1 - ramp(t, b, c))
function strand(parent, color, r = 0.0016) {
  // Six-sided tube for a length of thread with two free endpoints.
  const n = 16,
    g = new T.BufferGeometry(),
    data = new T.BufferAttribute(new Float32Array((n + 1) * 6 * 3), 3),
    tri = []
  g.setAttribute('position', data)
  for (let j = 0; j < n; j++)
    for (let k = 0; k < 6; k++) {
      const a = j * 6 + k,
        b = j * 6 + ((k + 1) % 6)
      tri.push(a, b, a + 6, a + 6, b, b + 6)
    }
  g.setIndex(tri)
  const m = new T.Mesh(g, new T.MeshStandardMaterial({ color, side: T.DoubleSide }))
  parent.add(m)
  m.frustumCulled = false
  return (a, b, bow) => {
    for (let j = 0; j <= n; j++) {
      const u = j / n,
        v = 4 * u * (1 - u)
      const x = mix(a[0], b[0], u) + bow[0] * v
      const y = mix(a[1], b[1], u) + bow[1] * v
      const z = mix(a[2], b[2], u) + bow[2] * v
      for (let k = 0; k < 6; k++) {
        const h = (k * tau) / 6
        data.setXYZ(j * 6 + k, x + r * cos(h), y + 0.2 * r * cos(h), z + r * sin(h))
      }
    }
    data.needsUpdate = true
    g.computeVertexNormals()
  }
}
function codex(b, x, y, z, w, d, h, c, turn = 0) {
  b.local(x, y, z, turn, () => {
    b.box(0, h / 2, 0, w - 0.009, h - 0.009, d - 0.011, flax)
    for (let j = 0; j < 6; j++) b.box(0, h * (0.2 + j * 0.119), 0, w - 0.008, 0.0008, d - 0.01, 0xbf9b6d)
    for (const a of [0.003, h - 0.003]) b.box(0, a, 0, w, 0.006, d, c)
    b.box(0, h / 2, d * 0.5 - 0.006, w + 0.001, h, 0.014, c)
    for (let i of [-0.405, -0.343, 0.343, 0.405])
      b.box(i * w, h / 2, d * 0.5 - 0.006, 0.003, h + 0.001, 0.016, gold)
    for (let side of [-1, 1]) {
      b.box(0, h + 0.0004, side * (d * 0.5 - 0.016), w - 0.03, 0.001, 0.002, gold)
      b.box(side * (w * 0.5 - 0.016), h + 0.0004, 0, 0.002, 0.001, d - 0.03, gold)
    }
    b.box(0, h + 0.0004, 0, 0.038, 0.001, 0.038, gold, [0, PI / 4, 0])
    b.box(0, h + 0.001, 0, 0.03, 0.001, 0.03, c, [0, PI / 4, 0])
    b.cyl(0, h + 0.0016, 0, 0.012, 0.012, 0.001, gold, 8)
  })
}
function bobbin(b, x, z, h, c) {
  for (let a of [0.005, h - 0.005]) b.cyl(x, a, z, 0.027, 0.027, 0.01, pear, 18)
  b.cyl(x, h / 2, z, 0.021, 0.021, h - 0.01, c, 22)
  for (let j = 1; j < 10; j++)
    b.cyl(
      x,
      0.008 + (j * (h - 0.016)) / 10,
      z,
      0.0217,
      0.0217,
      0.0013,
      new T.Color(c).multiplyScalar(0.68),
      22,
    )
  b.cyl(x, h + 0.0005, z, 0.007, 0.007, 0.001, oak)
}
function linen(parent, Y) {
  const x = 0.007,
    z = 0.438,
    h = Y + 0.105
  const p = group(parent, 0, Y, 0)
  piece(p, (b) => {
    for (let i = 0; i < 3; i++) {
      const c = [blue, flax, red][i]
      b.local(0.417, 0.021 + 0.042 * i, 0.51, 0.12 - 0.06 * i, () => {
        b.box(0, 0, 0, 0.225, 0.041, 0.289, c)
        b.cyl(-0.11, 0, 0, 0.021, 0.021, 0.289, c, 14, [PI / 2, 0, 0])
        for (let a of [-1, 1]) for (let o of [0.116, 0.124]) b.box(0, 0, o * a, 0.226, 0.042, 0.003, brass)
      })
    }
    bobbin(b, -0.342, 0.407, 0.089, red)
    bobbin(b, -0.45, 0.479, 0.124, blue)
    bobbin(b, -0.389, 0.552, 0.105, gold)
    b.ball(-0.301, 0.03, 0.65, 0.167, 0.08, 0.111, 0x782835, null, 16)
    for (let j = 0; j < 13; j++) {
      const a = j * 2.38
      const tip = [-0.301 + 0.061 * sin(a), 0.083 + 0.02 * sin(j * 2), 0.65 + 0.041 * cos(a)]
      b.rod([-0.301 + 0.042 * sin(a), 0.041, 0.65 + 0.026 * cos(a)], tip, 0.00097, 0xd0c4a7)
      b.ball(...tip, 0.007, 0.007, 0.007, j % 2 ? brass : paper)
    }
  })
  // Emblem in a taut piece of linen. The needle adds the gold border.
  const hoop = piece(
    parent,
    (b) => {
      b.cyl(0, 0, 0, 0.147, 0.148, 0.024, pear, 64)
      b.cyl(0, 0.006, 0, 0.14, 0.14, 0.014, oak, 64)
      b.cyl(0, 0.013, 0, 0.135, 0.135, 0.0018, paper, 64)
      b.cyl(0, -0.01, 0, 0.135, 0.135, 0.003, paper, 64)
      for (let j = 0; j < 77; j++) {
        const a = (j * tau) / 77
        b.box(0.124 * sin(a), 0.0148, 0.124 * cos(a), 0.006, 0.001, 0.0022, blue, [0, a, 0])
      }
      for (let i = 0; i < 8; i++) {
        const a = (tau * i) / 8
        b.local(0, 0.015, 0, a, () => {
          b.rod([0, 0, 0.029], [0, 0, 0.099], 0.0018, sage)
          for (let d of [-1, 1]) b.ball(d * 0.012, 0, 0.059, 0.016, 0.005, 0.037, sage, [0, d * 0.69, 0])
          for (let k = 0; k < 5; k++)
            b.ball(
              0.01 * cos((tau * k) / 5),
              0.001,
              0.092 + 0.01 * sin((tau * k) / 5),
              0.018,
              0.004,
              0.018,
              i % 2 ? red : blue,
            )
          b.cyl(0, 0.004, 0.092, 0.005, 0.005, 0.003, gold)
        })
      }
      for (let j = 0; j < 7; j++)
        b.ball(0.022 * cos((j * tau) / 7), 0.016, 0.022 * sin((j * tau) / 7), 0.026, 0.006, 0.026, red)
      b.cyl(0, 0.019, 0, 0.015, 0.015, 0.004, gold)
    },
    x,
    h,
    z,
  )
  const dots = Array.from({ length: 8 }, (_, i) => {
    const a = -1.11 + i * 0.238
    return piece(
      hoop,
      (b) => b.box(0, 0, 0, 0.017, 0.0022, 0.0034, gold, [0, a + 0.1, 0]),
      0.113 * sin(a + 0.1),
      0.016,
      0.113 * cos(a + 0.1),
    )
  })
  const thread = strand(parent, 0xcd7a15, 0.00135)
  const needle = piece(parent, (b) => b.rod([0, -0.02, 0], [0, 0.04, 0], 0.0017, 0xdedfd1))
  const world = (u, y, v) => [
    x + u,
    h + y * cos(hoop.rotation.x) - v * sin(hoop.rotation.x),
    z + y * sin(hoop.rotation.x) + v * cos(hoop.rotation.x),
  ]
  return (t) => {
    const q = t / 1.48,
      index = min(7, floor(q)),
      u = q - index,
      a = -1.11 + index * 0.238
    hoop.rotation.x = -0.135 + 0.042 * sin(t * 1.2) - 0.05 * pulse(u, 0.61, 0.77, 1)
    const ang = a + (index === 7 ? -1.666 : 0.238) * ramp(u, 0.23, 0.71)
    const pull = pulse(u, 0.002, 0.31, 0.76)
    const [nx, ny, nz] = world(0.113 * sin(ang), 0.016, 0.113 * cos(ang))
    const anchor = world(0.113 * sin(a), 0.017, 0.113 * cos(a))
    const tip = [
      nx - 0.127 * pull,
      ny + 0.002 + 0.236 * pull + 0.02 * pulse(u, 0.75, 0.86, 1),
      nz - 0.083 * pull,
    ]
    needle.position.set(...tip)
    needle.rotation.z = 0.58 * pull
    thread(anchor, tip, [0.031 * pull, -0.061 * pull, 0.039 * pull])
    dots.forEach((d, i) => {
      d.visible = q > i + 0.68 && q < 7.71
    })
    return {
      body: [0.248 + 0.125 * (1 - pull), -0.084 * pull, -0.042 * pull],
      head: [0.34 - 0.08 * pull, 0.082 * sin(t * 0.57), -0.08],
      right: [tip[0] - 0.009, tip[1] + 0.027, tip[2], 'pinch', 0.19],
      left: [...world(0.135, -0.01, 0), 'under', -0.21],
    }
  }
}

function binder(parent, Y) {
  const p = group(parent, 0, Y, 0)
  const z = 0.427
  piece(p, (b) => {
    codex(b, 0.414, 0, 0.475, 0.304, 0.197, 0.062, sage, 0.06)
    codex(b, 0.407, 0.064, 0.469, 0.263, 0.181, 0.045, red, -0.08)
    codex(b, 0.436, 0.111, 0.459, 0.268, 0.179, 0.058, 0x592923, 0.09)
    bobbin(b, -0.358, 0.431, 0.1, flax)
    b.box(0, 0.018, z + 0.068, 0.52, 0.036, 0.35, wood)
    b.box(0, 0.038, z + 0.068, 0.489, 0.006, 0.31, pear)
    for (const s of [-1, 1]) {
      b.cyl(0.224 * s, 0.231, z - 0.021, 0.015, 0.016, 0.42, oak, 14)
      for (let j = 0; j < 23; j++)
        b.cyl(0.224 * s, 0.236 + j * 0.008, z - 0.021, 0.017, 0.017, 0.0025, pear, 12)
      b.cyl(0.224 * s, 0.437, z - 0.021, 0.023, 0.019, 0.014, pear)
      b.cyl(0.224 * s, 0.341, z - 0.021, 0.029, 0.028, 0.026, wood, 8)
      b.cyl(0.224 * s, 0.394, z - 0.021, 0.027, 0.027, 0.021, wood, 8)
    }
    b.box(0, 0.37, z - 0.021, 0.514, 0.031, 0.037, pear)
    for (let i = 0; i < 11; i++) {
      b.box(0, 0.048 + 0.008 * i, z + 0.083, 0.324, 0.0077, 0.183, i % 3 ? paper : flax)
      b.cyl(0, 0.048 + 0.008 * i, z - 0.008, 0.004, 0.004, 0.324, i % 3 ? flax : paper, 12, [0, 0, PI / 2])
    }
    for (let j = 0; j < 5; j++) {
      const x = -0.112 + j * 0.056
      b.rod([x, 0.04, z - 0.016], [x, 0.391, z - 0.021], 0.0039, flax)
      for (let o of [-0.003, 0.003]) b.box(x + o, 0.37, z - 0.021, 0.004, 0.039, 0.046, flax)
      for (let k = 0; k < 9; k++)
        b.rod(
          [x - 0.008, 0.049 + 0.008 * k, z - 0.011],
          [x + 0.008, 0.052 + 0.008 * k, z - 0.012],
          0.0012,
          0x8f643c,
        )
    }
    b.box(0, 0.009, 0.803, 0.341, 0.018, 0.137, blue, [0, 0.06, 0])
    b.box(0.018, 0.023, 0.819, 0.375, 0.009, 0.119, 0x833526, [0, 0.133, 0])
  })
  const thread = strand(parent, 0xecd596, 0.00195)
  const book = piece(
    p,
    (b) => {
      b.box(0, 0, 0.092, 0.324, 0.002, 0.18, paper)
      for (let i = 0; i < 3; i++)
        b.box(0, -0.001, 0.088 - i * 0.001, 0.324, 0.001, 0.184 - i * 0.002, flax, [0.01 * i, 0, 0])
    },
    0,
    0.135,
    z - 0.005,
  )
  const needle = piece(p, (b) => b.rod([0, 0, 0.041], [-0.016, 0, -0.035], 0.0019, 0xb6ad8c))
  return (t) => {
    const i = min(4, floor(t / 1.8)),
      q = t / 1.8 - i,
      x = -0.105 + i * 0.056
    const pull = pulse(q, 0.19, 0.54, 0.99)
    const next = ramp(q, 0.55, 0.99)
    const dx = mix(x, i === 4 ? -0.105 : x + 0.056, next) - 0.127 * pull
    const y = 0.135 + 0.109 * pull + 0.032 * pulse(q, 0.64, 0.78, 0.99)
    const dz = z - 0.05 - 0.072 * pull
    needle.position.set(dx, y, dz)
    thread([x, 0.135, z - 0.018], [dx, y, dz], [0.02 * pull, -0.07 * pull, 0.009])
    book.rotation.x = -0.11 - 0.15 * pulse(q, 0.62, 0.88, 1)
    return {
      body: [0.265 + 0.081 * (1 - pull), -0.105 * pull, -0.036 * pull],
      head: [0.41 - 0.097 * pull, 0.157 * sin(t * 0.65 - 1.7), 0.042],
      right: [dx, Y + y, dz, 'pinch', 0.21],
      left: [0.152, Y + 0.136 - 0.057 * sin(book.rotation.x), z + 0.058, 'flat', -0.24, book.rotation.x],
    }
  }
}

function balance(parent, Y) {
  const p = group(parent, 0, Y, 0)
  const z = 0.446,
    axis = 0.422,
    arm = 0.185,
    drop = 0.237
  // A sliding tongue above the knife edge indicates equilibrium. The
  // three suspension cords on each pan stay vertical as the beam tilts.
  piece(p, (b) => {
    b.cyl(0, 0.013, z + 0.082, 0.098, 0.109, 0.026, oak, 16)
    b.cyl(0, 0.03, z + 0.082, 0.075, 0.09, 0.015, gold, 18)
    b.lathe(
      0,
      0,
      z + 0.082,
      [
        [0.036, 0.053],
        [0.058, 0.032],
        [0.071, 0.038],
        [0.091, 0.021],
        [0.293, 0.013],
        [0.298, 0.021],
        [0.304, 0.018],
        [axis, 0.011],
        [axis + 0.02, 0.019],
        [axis + 0.038, 0.005],
      ],
      gold,
      20,
    )
    b.rod([0, axis, z - 0.018], [0, axis, z + 0.085], 0.008, brass)
    for (const s of [-1, 1]) {
      b.box(s * 0.024, axis + 0.055, z + 0.04, 0.005, 0.138, 0.015, oak)
      b.rod([s * 0.024, axis + 0.119, z + 0.04], [0, axis + 0.15, z + 0.04], 0.005, gold)
    }
    for (let i = -2; i < 3; i++) b.box(i * 0.009, axis + 0.11, z + 0.03, 0.002, 0.017, 0.002, brass)
    for (let j = 0; j < 14; j++) {
      const x = -0.49 + 0.105 * sin(j * 7.61),
        d = 0.43 + 0.121 * cos(j * 7.31),
        h = 0.003 + 0.003 * j
      b.cyl(x, h * 0.5, d, 0.02, 0.02, h, j % 3 ? brass : 0xbeb9a2, 20)
      b.cyl(x, h + 0.0004, d, 0.0175, 0.0175, 0.001, j % 3 ? gold : 0x999892, 20)
      b.box(x, h + 0.001, d, 0.017, 0.001, 0.003, 0xe6d4a7, [0, j, 0])
    }
    codex(b, 0.492, 0, 0.665, 0.249, 0.179, 0.048, blue, -0.27)
    b.lathe(
      0.425,
      0,
      0.37,
      [
        [0, 0.055],
        [0.027, 0.079],
        [0.108, 0.071],
        [0.155, 0.03],
        [0.173, 0.029],
        [0.205, 0.05],
        [0.198, 0.023],
      ],
      red,
      32,
      0.86,
      0.16,
    )
    for (let k = 0; k < 3; k++) b.cyl(0.425, 0.154 + 0.005 * k, 0.37, 0.033, 0.033, 0.006, brass)
    for (let j = 0; j < 2; j++) {
      const pt = [0.463 + j * 0.015, 0.08, 0.394 + j * 0.016]
      b.rod([0.431, 0.161, 0.397], pt, 0.0022, brass)
      b.cyl(...pt, 0.005, 0.012, 0.027, gold)
    }
    for (let i = 0; i < 5; i++)
      b.cyl(-0.288, 0.0025 + i * 0.005, 0.291, 0.025, 0.025, 0.005, i % 2 ? gold : brass, 24)
    for (let i = 0; i < 3; i++)
      b.cyl(0.385 + i * 0.052, 0.019 + i * 0.009, 0.512, 0.019, 0.022, 0.038 + 0.018 * i, gold, 12)
  })
  const beam = piece(
    p,
    (b) => {
      for (const s of [-1, 1]) {
        b.rod([s * arm, 0, 0], [0, 0, 0], 0.005, gold, 8, 0.014)
        b.ball(s * arm, 0, 0, 0.022, 0.024, 0.022, brass)
        b.rod([0, 0, 0], [s * arm * 0.84, 0.026, 0], 0.0028, brass)
        b.rod([s * arm * 0.84, 0.026, 0], [s * arm, 0, 0], 0.0028, brass)
      }
      b.rod([0, 0.117, 0.002], [0, 0, 0], 0.0018, red, 6, 0.005)
      b.cyl(0, 0, -0.014, 0.021, 0.021, 0.013, brass, 14, [PI / 2, 0, 0])
    },
    0,
    axis,
    z,
  )
  const pans = [-1, 1].map((side) =>
    piece(
      p,
      (b) => {
        for (let j = 0; j < 3; j++) {
          const a = (j * tau) / 3 + 0.38
          b.rod([0, drop, 0], [sin(a) * 0.075, 0.024, cos(a) * 0.075], 0.00175, brass)
        }
        b.lathe(
          0,
          0,
          0,
          [
            [0, 0.006],
            [0.002, 0.039],
            [0.009, 0.058],
            [0.022, 0.076],
            [0.026, 0.078],
            [0.024, 0.072],
            [0.012, 0.055],
            [0.005, 0.036],
            [0.004, 0],
          ],
          gold,
          32,
        )
        for (let j = 0; j < 32; j++) {
          const a = (j * tau) / 32,
            c = ((j + 1) * tau) / 32
          b.rod(
            [sin(a) * 0.077, 0.026, cos(a) * 0.077],
            [sin(c) * 0.077, 0.026, cos(c) * 0.077],
            0.0021,
            brass,
          )
        }
      },
      arm * side,
      axis - drop,
      z,
    ),
  )
  const coin = piece(p, (b) => {
    b.cyl(0, 0, 0, 0.025, 0.025, 0.004, brass, 24)
    b.cyl(0, 0.0022, 0, 0.022, 0.022, 0.001, gold, 24)
    b.ball(0, 0.003, 0, 0.021, 0.003, 0.03, brass)
  })
  const weight = piece(p, (b) => {
    b.lathe(
      0,
      0,
      0,
      [
        [0, 0.024],
        [0.005, 0.025],
        [0.043, 0.019],
        [0.048, 0.013],
        [0.049, 0.007],
        [0.063, 0.006],
        [0.065, 0.009],
        [0.072, 0.008],
        [0.074, 0],
      ],
      gold,
      16,
    )
    b.cyl(0, 0.012, 0, 0.024, 0.024, 0.004, brass, 16)
  })
  // The beam follows each transfer, then settles. At the end both
  // objects return to their starting points to permit a seamless loop.
  return (t) => {
    const impulse = (a) => {
      const dt = max(0, t - a)
      return ramp(dt, 0, 0.32) + 0.37 * sin((dt - 0.16) * 14) * Math.exp(-2.25 * dt) * ramp(dt, 0.125, 0.24)
    }
    const a = 0.252 * (impulse(2.1) - impulse(4.78) + impulse(6.7) - impulse(8.77))
    beam.rotation.z = a
    const hands = pans.map((pan, j) => {
      const side = j ? 1 : -1
      const x = side * arm * cos(a),
        y = axis - drop + side * arm * sin(a)
      pan.position.set(x, y, z)
      const [grab, place, lift, release] = j ? [3.17, 4.78, 6.7, 8.25] : [0.69, 2.1, 8.77, 10.05]
      const f = ramp(t, grab, place) - ramp(t, lift, release)
      const carrying =
        pulse(t, grab, (grab + place) / 2, place) + pulse(t, lift, (lift + release) / 2, release)
      const v = mix(0.291, z - 0.018, f) - 0.082 * carrying
      const u = mix(side * (j ? 0.272 : 0.288), x, f)
      const b = mix(j ? 0 : 0.027, y + (j ? 0.006 : 0.009), f) + 0.12 * carrying
      const obj = j ? weight : coin
      obj.position.set(u, b, v)
      obj.rotation.z = side * carrying * 0.44
      const up =
        1 -
        ramp(t, grab - 0.55, grab) +
        ramp(t, place, place + 0.55) -
        ramp(t, lift - 0.46, lift) +
        ramp(t, release, release + 0.55)
      return [
        mix(u, side * 0.321, up),
        Y + b + (j ? 0.059 : 0.031) + up * (0.116 + 0.033 * sin(3 * t)),
        mix(v, 0.288, up),
        'pinch',
        -side * 0.18,
      ]
    })
    const bend =
      pulse(t, 0, 0.68, 1.53) +
      pulse(t, 2.32, 3.17, 4.2) +
      pulse(t, 7.55, 8.25, 9.02) +
      pulse(t, 9.12, 10.05, 10.7)
    const look = sin(t * 0.98 - PI / 2)
    return {
      body: [0.3 + 0.144 * bend, 0.094 * look, 0.052 * look],
      head: [0.237 + 0.127 * bend, 0.238 * look, 0.06 * sin(t * 1.7)],
      right: hands[0],
      left: hands[1],
    }
  }
}

function picture(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')
  draw(g, w, h)
  const tx = new T.CanvasTexture(c)
  tx.colorSpace = T.SRGBColorSpace
  tx.anisotropy = 4
  return tx
}
function line(g, col, w, fn) {
  g.beginPath()
  fn()
  g.strokeStyle = col
  g.lineWidth = w
  g.stroke()
}
function broadside(g, w, h, block = false) {
  const fg = block ? '#b68a57' : '#30241c'
  g.fillStyle = block ? '#392619' : '#ead7a4'
  g.fillRect(0, 0, w, h)
  g.fillStyle = fg
  for (let i = 0; i < 2; i++) {
    const d = i * 9 + 12
    g.lineWidth = 3 - i
    g.strokeStyle = fg
    g.strokeRect(d, d, w - d * 2, h - d * 2)
  }
  for (let i = 0; i < 18; i++) {
    const x = 36 + i * 26
    g.save()
    g.translate(x, 43)
    g.rotate(0.785)
    g.fillRect(-6, -6, 12, 12)
    g.restore()
  }
  g.font = '53px Fell, Georgia, serif'
  g.textAlign = 'center'
  g.fillText('THE  CROW.', w / 2, 116)
  g.save()
  g.translate(253, 346)
  g.scale(1.01, 0.98)
  for (let r of [188, 176, 172]) line(g, fg, r === 188 ? 8 : 2, () => g.arc(0, 0, r, 0, tau))
  for (let i = 0; i < 62; i++) {
    const a = (i * tau) / 62
    line(g, fg, 2, () => {
      g.moveTo(129 * sin(a), 129 * cos(a))
      g.lineTo(170 * sin(a), 170 * cos(a))
    })
  }
  const crow = new Path2D(
    'M-152 -52 Q-144 -86 -93 -91 Q-55 -144 3 -76 Q77 -50 128 81 L54 34 L127 114 L89 100 L124 139 L76 115 L21 48 L-10 85 L19 96 L-55 94 L-26 84 L-6 38 L-28 31 L-65 74 L-45 86 L-110 79 L-79 72 L-54 21 Q-90 -9 -89 -63 Z',
  )
  g.fill(crow)
  g.strokeStyle = block ? '#392619' : '#ead7a4'
  g.lineWidth = 4
  g.stroke(
    new Path2D(
      'M-79 -78 Q-60 -89 -54 -77 Q-64 -65 -79 -78 M-36 -39 Q17 -60 93 52 M-32 -28 Q-15 6 55 19 M-15 -41 L55 11 M9 -36 L65 16 M-110 65 L50 95',
    ),
  )
  g.restore()
  for (let i = 0; i < 9; i++) {
    const len = i === 8 ? 247 : 419 - (i % 2) * 9
    for (let j = 0; j < len; j += 5)
      g.fillRect(46 + j, 560 + i * 16, 2 + 2 * abs(cos(j * 83 + i * 8)), 9 - 3 * sin(j + i))
  }
}
function printer(parent, Y) {
  const p = group(parent, 0, Y, 0)
  const x = -0.012,
    z = 0.293,
    w = 0.231,
    d = 0.285
  piece(p, (b) => {
    b.box(x, 0.017, z + d / 2, w + 0.064, 0.034, d + 0.062, wood)
    b.box(x, 0.049, z + d / 2, w + 0.011, 0.033, d + 0.012, oak)
    for (let i = 0; i < 4; i++) {
      const h = 0.005 + i * 0.01
      b.box(0.398, h, 0.516, 0.25, 0.01, 0.32, flax, [0, 0.085 * sin(i * 3.9), 0])
      b.box(0.398, h + 0.004, 0.516, 0.249, 0.002, 0.318, paper, [0, 0.085 * sin(i * 3.9), 0])
    }
    b.local(0.398, 0, 0.516, 0.021, () => {
      for (const side of [-1, 1]) {
        b.rod([0, 0.044, 0.168 * side], [0, 0.005, 0.168 * side], 0.003, wood)
        b.rod([0.132 * side, 0.044, 0], [0.132 * side, 0.005, 0], 0.003, wood)
        b.rod([0, 0.045, 0], [0.033 * side, 0.048, -0.042], 0.0025, wood)
      }
      b.rod([0, 0.044, 0.168], [0, 0.044, -0.168], 0.003, wood)
      b.rod([0.132, 0.044, 0], [-0.132, 0.044, 0], 0.003, wood)
      b.ball(0, 0.049, 0, 0.019, 0.014, 0.017, wood)
    })
    b.box(-0.436, 0.016, 0.535, 0.294, 0.032, 0.219, oak, [0, -0.11, 0])
    b.ball(-0.443, 0.033, 0.543, 0.211, 0.005, 0.158, ink, null, 22)
    for (let j = 0; j < 2; j++) {
      const xx = -0.56 + j * 0.12
      b.lathe(
        xx,
        0,
        0.746,
        [
          [0, 0],
          [0.012, 0.062],
          [0.069, 0.074],
          [0.118, 0.031],
          [0.128, 0.032],
          [0.157, 0.022],
          [0.171, 0.024],
          [0.171, 0],
        ],
        j ? red : sage,
        20,
      )
    }
  })
  const stamp = picture(512, 728, (g, W, H) => broadside(g, W, H, true))
  const woodcut = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshStandardMaterial({ map: stamp }))
  woodcut.rotation.x = -PI * 0.5
  woodcut.position.set(x, 0.066, z + d / 2)
  p.add(woodcut)
  const tex = picture(512, 728, broadside)
  function paperMesh(side, color, map) {
    const mesh = new T.Mesh(
      new T.PlaneGeometry(w + 0.014, d + 0.014, 6, 28),
      new T.MeshStandardMaterial({ side, color, map }),
    )
    mesh.position.set(x, 0.069, z - 0.007)
    mesh.receiveShadow = true
    mesh.frustumCulled = false
    p.add(mesh)
    return mesh
  }
  const face = paperMesh(T.BackSide, 0xffffff, tex)
  const back = paperMesh(T.FrontSide, paper, null)
  const pad = piece(p, (b) => {
    b.lathe(
      0,
      0,
      0,
      [
        [0, 0.05],
        [0.009, 0.053],
        [0.024, 0.046],
        [0.029, 0.032],
        [0.038, 0.018],
        [0.106, 0.017],
        [0.116, 0.021],
        [0.131, 0.021],
        [0.142, 0.009],
        [0.142, 0],
      ],
      wood,
      24,
    )
    b.cyl(0, 0.014, 0, 0.052, 0.052, 0.006, gold, 24)
    b.cyl(0, 0.005, 0, 0.052, 0.052, 0.007, flax, 22)
  })
  return (t) => {
    const place = ramp(t, 3.97, 5.16) - ramp(t, 8.6, 9.77)
    const pass = min(t, 3.97) + max(0, t - 9.77)
    const a = (pass / 4.5) * tau
    const px = mix(-0.019 + 0.064 * sin(a * 3), -0.225, place)
    const pz = mix(0.423 + 0.088 * cos(a), 0.336, place)
    const py = 0.069 * (1 - place) + 0.114 * sin(PI * place)
    pad.position.set(px, py, pz)
    const pull = ramp(t, 5.79, 7.22) - ramp(t, 7.91, 8.86)
    const angle = 1.53 * pull
    const width = w + 0.014,
      depth = d + 0.014
    for (let j = 0; j <= 28; j++)
      for (let i = 0; i <= 6; i++) {
        const u = i / 6,
          v = j / 28
        const theta = angle + 0.45 * (1 - v) * sin(pull * PI) + 0.058 * (1 - v) * pull
        const px = width * (u - 0.5),
          py = v * depth * sin(theta),
          pz = v * depth * cos(theta) + 0.015 * pull * (u - 0.5) ** 2
        for (let mesh of [face, back]) {
          const { position } = mesh.geometry.attributes
          position.setXYZ(j * 7 + i, px, py, pz)
        }
      }
    for (let mesh of [face, back]) {
      mesh.geometry.attributes.position.needsUpdate = true
      mesh.geometry.computeVertexNormals()
    }
    const raise = ramp(t, 4.96, 5.75) - ramp(t, 8.71, 9.5)
    const bend = 0.45 - 0.2 * pull - 0.145 * place + 0.136 * raise
    return {
      body: [bend, -0.076 * place, 0.067 * sin(a * 3) * (1 - place)],
      head: [0.31 - 0.182 * pull, 0.096 * sin(a * 3), -0.06 * pull],
      right: [px, Y + py + 0.07, pz, 'grip', 0.051],
      left: [
        0.116,
        Y + 0.089 + 0.025 * (1 - raise) + depth * sin(angle) * raise,
        mix(0.299, z - 0.01 + depth * cos(angle), raise),
        'pinch',
        -0.12,
      ],
    }
  }
}

function cameo(g, w, h) {
  g.fillStyle = '#eadfb9'
  g.fillRect(0, 0, w, h)
  g.save()
  g.translate(w / 2, h / 2)
  function oval(x, y, a, b, c, angle = 0) {
    g.fillStyle = c
    g.beginPath()
    g.ellipse(x, y, a, b, angle, 0, tau)
    g.fill()
  }
  function path(data, c) {
    g.fillStyle = c
    g.fill(new Path2D(data))
  }
  const metal = '#eaba60',
    dark = '#33201a',
    white = '#fff5d9'
  for (let [r, c] of [
    [0.99, '#4c2c1e'],
    [0.965, metal],
    [0.924, '#6e3c22'],
    [0.89, metal],
    [0.875, '#12678a'],
  ])
    oval(0, 0, 228 * r, 291 * r, c)
  for (let j = 0; j < 75; j++) oval(212 * sin((tau * j) / 75), 270 * cos((tau * j) / 75), 4.5, 4.5, metal)
  g.beginPath()
  g.ellipse(0, 0, 198, 253, 0, 0, tau)
  g.clip()
  for (let j = 0; j < 95; j++) oval(198 * sin(7.23 * j), 245 * cos(4.77 * j), 0.9, 1.5, '#72a6b1')
  oval(10, 252, 209, 156, '#2b2328')
  for (let s of [-1, 1]) {
    for (let j = 0; j < 9; j++) g.fillRect(s * (17 + j * 13), 137 + j * 3, 4, 144)
    for (let k = 1; k <= 8; k++)
      line(g, '#624044', 3, () => {
        g.moveTo(0, 156 + k * 12)
        g.lineTo(182 * s, 111 + k * 12)
      })
  }
  oval(0, 109, 151, 64, '#ad9069')
  for (let i = 0; i < 51; i++)
    oval(
      135 * sin((i * tau) / 51),
      110 + 43 * cos((i * tau) / 51),
      12,
      29,
      white,
      -0.63 * sin((i * tau) / 51),
    )
  oval(0, 91, 89, 39, '#bb8765')
  oval(1, -58, 108, 140, dark)
  for (let i = 0; i < 33; i++)
    oval(
      96 * sin((i * tau) / 33),
      -53 + 127 * cos((i * tau) / 33),
      14,
      27,
      i % 2 ? '#764329' : '#53301e',
      0.8 * cos(i * 4),
    )
  oval(-3, -33, 90, 116, '#f0bd93')
  oval(-12, -27, 77, 103, '#f9cea2')
  path(
    'M-98 -51 L-102 -129 Q-90 -178 -15 -176 Q49 -182 97 -139 L92 -29 Q63 -59 49 -116 Q-68 -81 -64 -126 Q-97 -115 -98 -51',
    '#52321f',
  )
  for (let s of [-1, 1]) {
    g.save()
    g.translate(-7 + 38 * s, -45)
    line(g, dark, 6, () => {
      g.moveTo(-22, -15)
      g.quadraticCurveTo(0, -29, 21, -15)
    })
    oval(0, 1, 21, 7, dark)
    oval(0, 3, 19, 6, '#eddec9')
    oval(-2, 1, 7, 7, '#56351e')
    oval(-3, 1, 4, 6, '#201714')
    oval(-5, -2, 1.8, 2, '#fff6d3')
    g.restore()
  }
  path('M-10 -38 Q-14 -4 -22 5 Q-13 11 -1 7 L-15 6', '#bf775b')
  path('M-50 21 Q-22 10 -10 19 Q9 12 38 18 Q2 39 -50 21', '#a94536')
  path('M-94 -5 Q-78 41 -18 50 Q63 49 86 -24 Q79 79 22 88 L-8 119 Q-83 83 -94 -5', '#744732')
  path('M-55 25 Q-32 5 -10 13 Q24 -3 38 23 L1 18 L-9 23 L-26 17', '#56361e')
  for (let k = -5; k <= 6; k++)
    line(g, '#b67340', 2, () => {
      g.moveTo(k * 8, 49 - abs(k) * 3)
      g.lineTo(k * 6 - 6, 91 - abs(k) * 3)
    })
  g.restore()
}
function limner(parent, Y) {
  const p = group(parent, 0, Y, 0)
  const x = 0.012,
    z = 0.464,
    y = 0.121,
    tilt = -0.583
  const desk = group(p, x, y, z)
  desk.rotation.x = tilt
  piece(desk, (b) => {
    b.box(0, -0.018, 0, 0.279, 0.034, 0.31, wood)
    b.box(0, 0, 0, 0.261, 0.005, 0.292, pear)
    b.box(0, 0.011, -0.144, 0.279, 0.023, 0.018, oak)
    for (const s of [-1, 1]) {
      b.box(0.123 * s, 0.004, 0, 0.002, 0.002, 0.276, gold)
      b.ball(0.115 * s, 0.006, 0.134, 0.011, 0.008, 0.011, brass)
    }
  })
  const tx = picture(466, 600, cameo)
  const portrait = new T.Mesh(new T.PlaneGeometry(0.187, 0.241), new T.MeshStandardMaterial({ map: tx }))
  portrait.rotation.set(-PI / 2, PI, 0, 'YXZ')
  portrait.position.set(0, 0.004, -0.004)
  portrait.receiveShadow = true
  desk.add(portrait)
  const world = (u, v, depth) => [
    x + u,
    Y + y + depth * cos(tilt) - v * sin(tilt),
    z + depth * sin(tilt) + v * cos(tilt),
  ]
  const dots = Array.from({ length: 8 }, (_, i) => {
    const f = (i - 3.5) / 4
    return piece(
      desk,
      (b) => {
        b.cyl(0, 0, 0, 0.0041, 0.0043, 0.002, brass, 14)
        b.ball(0, 0.001, 0, 0.005, 0.003, 0.005, gold)
      },
      0.061 * f,
      0.0057,
      -0.091 + 0.016 * f * f,
    )
  })
  const palette = [red, blue, brass, sage, paper, ink]
  piece(p, (b) => {
    for (const s of [-1, 1]) {
      b.box(s * 0.09, 0.089, 0.589, 0.029, 0.179, 0.033, oak)
      b.rod([0.09 * s, 0.011, 0.384], [0.09 * s, 0.147, 0.562], 0.008, wood)
    }
    b.cyl(-0.257, 0.009, 0.404, 0.123, 0.116, 0.018, wood, 32)
    b.cyl(-0.257, 0.017, 0.404, 0.117, 0.117, 0.004, pear, 32)
    for (let i = 0; i < 6; i++) {
      const u = -0.257 + 0.079 * sin((i * tau) / 6),
        v = 0.404 + 0.079 * cos((i * tau) / 6)
      b.cyl(u, 0.029, v, 0.031, 0.026, 0.022, paper, 16)
      b.cyl(u, 0.04, v, 0.026, 0.026, 0.003, palette[i], 16)
      b.ball(u, 0.041, v, 0.038, 0.018, 0.032, palette[i], null, 12)
    }
    codex(b, 0.432, 0.002, 0.491, 0.249, 0.179, 0.036, 0x742434, 0.13)
    b.lathe(
      0.276,
      0,
      0.682,
      [
        [0, 0.047],
        [0.019, 0.059],
        [0.094, 0.069],
        [0.141, 0.042],
        [0.154, 0.051],
        [0.159, 0.051],
        [0.157, 0.044],
        [0.119, 0.039],
      ],
      blue,
      24,
    )
    b.cyl(0.276, 0.134, 0.682, 0.044, 0.044, 0.002, ink, 22)
    b.cyl(0.276, 0.146, 0.682, 0.049, 0.048, 0.006, gold, 24)
    for (let i = 0; i < 5; i++) {
      const x = 0.276 + 0.061 * sin(8 * i),
        z = 0.682 + 0.068 * cos(8 * i)
      b.rod([0.276, 0.045, 0.682], [x, 0.26 + 0.028 * i, z], 0.004, i % 2 ? pear : oak)
      b.rod([x, 0.26 + 0.028 * i, z], [x, 0.282 + 0.028 * i, z], 0.004, palette[i], 7, 0.0004)
    }
    for (let i = 0; i < 3; i++) {
      const x = -0.44 + 0.128 * i
      b.cyl(x, 0.041, 0.687, 0.039, 0.035, 0.082, palette[i], 18)
      b.cyl(x, 0.083, 0.687, 0.044, 0.044, 0.013, pear, 18)
      b.cyl(x, 0.046, 0.687, 0.039, 0.039, 0.028, flax, 18)
    }
  })
  const brush = piece(parent, (b) => {
    b.cyl(0, 0.116, 0, 0.003, 0.005, 0.183, pear)
    b.cyl(0, 0.029, 0, 0.005, 0.005, 0.018, brass)
    b.cyl(0, 0.014, 0, 0.0045, 0.00035, 0.027, 0x402312)
    b.cyl(0, 0.004, 0, 0.002, 0.00019, 0.009, gold)
  })
  // Start and finish over the shell containing the yellow pigment.
  const dip = [-0.257 + 0.079 * sin(tau / 3), Y + 0.048, 0.404 + 0.079 * cos(tau / 3)]
  const reset = [dip[0], dip[1] + 0.068, dip[2]]
  return (t) => {
    const q = clamp01((t - 2) / 4.8) * 8
    const i = min(7, floor(q)),
      u = q - i
    const x = mix(dots[i].position.x, dots[min(7, i + 1)].position.x, ramp(u, 0.42, 0.96))
    const v = mix(dots[i].position.z, dots[min(7, i + 1)].position.z, ramp(u, 0.42, 0.96))
    const hit = world(x, v, 0.008 + 0.019 * pulse(u, 0.41, 0.69, 1))
    const lift = ramp(t, 0.81, 2) - ramp(t, 6.78, 8.44)
    const rise = sin(PI * lift)
    const tip = hit.map((v, j) => mix(mix(reset[j], dip[j], pulse(t, 0, 0.52, 1.51)), v, lift))
    tip[1] += 0.075 * rise + 0.002 * sin(13 * t)
    tip[0] -= 0.042 * pulse(t, 7.2, 7.92, 8.65)
    const dir = new T.Vector3(-0.66 + 0.15 * rise, 0.73 + 0.18 * rise, -0.67 + 0.07 * sin(t * 3)).normalize()
    brush.position.set(...tip)
    brush.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir)
    dots.forEach((o, j) => (o.visible = q > j + 0.28 && t < 8.53))
    return {
      body: [0.269 + 0.085 * lift - 0.129 * rise, -0.16 + 0.118 * lift, -0.045 - 0.048 * lift],
      head: [0.32 - 0.11 * rise, -0.225 + 0.226 * lift, -0.121 * lift],
      left: [...world(0.126, -0.063, 0.01), 'cup', -0.2],
      right: [tip[0] + dir.x * 0.071, tip[1] + dir.y * 0.071, tip[2] + dir.z * 0.071, 'pinch', 0.34],
    }
  }
}
const clamp01 = (u) => max(0, min(1, u))
export const trades = [
  {
    id: 'sew',
    title: 'Embroider linen',
    job: 'Seamstress',
    seconds: 11.84,
    seated: true,
    beats: [
      [0, 'Draw the thread'],
      [1.48, 'Pass the needle'],
      [4.44, 'Work around the flowers'],
      [8.88, 'Stitch the border'],
      [10.36, 'Finish the row'],
    ],
    build: linen,
  },
  {
    id: 'bind',
    title: 'Sew a binding',
    job: 'Bookbinder',
    seconds: 9,
    seated: true,
    beats: [
      [0, 'Pierce a gathering'],
      [0.9, 'Pull the thread taut'],
      [3.6, 'Sew around the cords'],
      [7.2, 'Finish at the last cord'],
    ],
    build: binder,
  },
  {
    id: 'weigh',
    title: 'Weigh coins',
    job: 'Clerk',
    seconds: 10.7,
    seated: false,
    beats: [
      [0, 'Take a coin'],
      [0.7, 'Load the pan'],
      [2.18, 'Watch the beam tilt'],
      [3.18, 'Add a weight'],
      [4.83, 'Read the balance'],
      [6.7, 'Lift the weight'],
      [8.77, 'Recover the coin'],
    ],
    build: balance,
  },
  {
    id: 'print',
    title: 'Pull a woodcut',
    job: 'Printer',
    seconds: 10.3,
    seated: false,
    beats: [
      [0, 'Rub the paper'],
      [4, 'Set the burnisher aside'],
      [5.1, 'Take the corner'],
      [5.8, 'Peel the print back'],
      [7.2, 'Inspect the woodcut'],
      [7.92, 'Lower the sheet'],
    ],
    build: printer,
  },
  {
    id: 'paint',
    title: 'Paint a miniature',
    job: 'Limner',
    seconds: 9,
    seated: true,
    beats: [
      [0, 'Load the brush'],
      [0.82, 'Approach the vellum'],
      [2, 'Add gold to the doublet'],
      [4.4, 'Pick out the last buttons'],
      [6.8, 'Judge the likeness'],
    ],
    build: limner,
  },
]
