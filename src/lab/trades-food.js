import * as T from 'three'
import { Batch, group, vec, tau } from '../players/geometry.js'
import { rings, sweep } from '../players/sculpt.js'

const { cos, sin, PI, max, min, abs, pow, sqrt } = Math
const lerp = (a, b, s) => a + (b - a) * s
const smooth = (u) => ((u = max(0, min(1, u))), u * u * (3 - 2 * u))
const windowed = (t, a, b, c, d) => smooth((t - a) / (b - a)) * (1 - smooth((t - c) / (d - c)))
const rnd = (i) => (((sin(2358.74 * i + 84.712) * 3588.37) % 1) + 1) % 1
const cream = 0xecd6a4,
  clay = 0xb75b38,
  glaze = 0x2f6261,
  gold = 0xce9b51,
  blue = 0x22475a,
  walnut = 0x754027,
  linen = 0xe6d5b8
function model(root, x, y, z, build, rough = 0.76, metal = 0) {
  const b = new Batch(),
    o = group(root, x, y, z)
  build(b)
  b.finish(o, {
    base: new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: rough,
      metalness: metal,
      side: T.DoubleSide,
    }),
  })
  return o
}
function ellipse(b, x, y, z, r, h, col) {
  b.cyl(x, y, z, r, r, h, col, 32)
}
function spiral(b, x, y, z, h, r, w, c, n, skew = 0) {
  for (let i = 0; i < n; i++) {
    const a = (tau * i) / n
    b.ball(x + sin(a) * r, y, z + cos(a) * r, w, h, 0.003, c, [0, a, skew], 6)
  }
}
function handle(b, side, r, y, h, w, thickness, col) {
  const path = []
  for (let i = 0; i < 16; i++) {
    const a = (i / 15) * PI
    path.push([side * (r + w * pow(sin(a), 0.67)), y + cos(a) * h, 0, thickness * (0.95 + 0.07 * sin(7 * a))])
  }
  sweep(b, path, col, 12)
}
function crock(b, x, z, s, c, edge, grip = 1) {
  b.local(x, 0, z, 0, () => {
    b.lathe(
      0,
      0,
      0,
      [
        [0, 0.048],
        [0.006, 0.051],
        [0.012, 0.046],
        [0.045, 0.059],
        [0.087, 0.086],
        [0.122, 0.087],
        [0.147, 0.075],
        [0.174, 0.047],
        [0.2, 0.037],
        [0.218, 0.045],
        [0.224, 0.044],
        [0.224, 0.036],
        [0.212, 0.035],
        [0.202, 0.028],
        [0.17, 0.038],
        [0.15, 0],
      ].map(([h, r]) => [h * s, r * s]),
      c,
      40,
    )
    for (const [h, r, w] of [
      [0.015, 0.049, 0.006],
      [0.081, 0.086, 0.006],
      [0.09, 0.088, 0.004],
      [0.14, 0.081, 0.008],
      [0.152, 0.072, 0.004],
      [0.202, 0.039, 0.008],
    ]) {
      ellipse(b, 0, h * s, 0, s * r, w * s, edge)
    }
    spiral(b, 0, 0.114 * s, 0, 0.036 * s, 0.088 * s, 0.014 * s, edge, 20, 0.58)
    if (grip) handle(b, grip, 0.045 * s, 0.14 * s, 0.057 * s, 0.075 * s, 0.011 * s, c)
  })
}
function bowl(b, x, z, r, c, edge, top) {
  b.lathe(
    x,
    0,
    z,
    [
      [0, 0.44],
      [0.08, 0.45],
      [0.23, 0.69],
      [0.58, 0.98],
      [0.68, 1],
      [0.74, 0.99],
      [0.75, 0.945],
      [0.59, 0.89],
      [0.26, 0.63],
      [0.14, 0.4],
      [0.14, 0],
    ].map(([h, a]) => [h * r, a * r]),
    c,
    40,
  )
  ellipseBand(b, x, r * 0.72, z, r, 0.05 * r, edge)
  if (top) ellipse(b, x, r * 0.58, z, r * 0.89, r * 0.016, top)
}
function ellipseBand(b, x, y, z, r, h, col) {
  b.lathe(
    x,
    y,
    z,
    [
      [-h * 0.5, r * 0.986],
      [0, r],
      [h * 0.5, r * 0.996],
      [h * 0.51, r * 0.94],
    ],
    col,
    40,
  )
}
function board(b, flour = true) {
  for (let j = 0; j < 3; j++)
    b.box(0, 0.012, 0.307 + j * 0.17, 0.71, 0.024, 0.169, [0xba7943, 0xb57641, 0xb97943][j])
  for (let i = 0; i < 110; i++) {
    b.box(
      (rnd(i + 2) - 0.5) * 0.54,
      0.0241,
      0.232 + rnd(i) * 0.485,
      rnd(i + 56) * 0.155,
      0.0001,
      0.0004 + rnd(i + 6) * 0.0013,
      i % 2 ? 0xa56739 : 0xc98a52,
    )
  }
  for (const k of [-1, 1]) {
    b.box(0.368 * k, 0.012, 0.478, 0.026, 0.024, 0.512, 0x955732)
    for (const z of [0.268, 0.68]) ellipse(b, 0.368 * k, 0.024, z, 0.004, 0.0005, walnut)
  }
  if (flour) {
    for (let i = 0; i < 510; i++) {
      const u = tau * rnd(i + 13),
        v = pow(rnd(i), 0.6)
      const w = 0.0017 + 0.0075 * pow(rnd(i + 84), 5)
      b.ball(
        0.32 * v * sin(u),
        0.0244,
        0.467 + 0.224 * v * cos(u),
        w,
        w * 0.12,
        w * 0.75,
        i % 4 ? 0xefd9b0 : 0xffefd5,
        null,
        6,
      )
    }
  }
}
function loaves(b) {
  for (let i = 0; i < 3; i++) {
    const x = 0.527 + 0.088 * (i % 2),
      z = 0.48 + 0.149 * i
    b.local(x, 0, z, 0.56 * sin(i), () => {
      b.lathe(
        0,
        0,
        0,
        [
          [0, 0.07],
          [0.01, 0.098],
          [0.038, 0.108],
          [0.06, 0.094],
          [0.082, 0.061],
          [0.094, 0.02],
          [0.094, 0],
        ],
        i === 0 ? 0xaa4d1e : 0xcf7427,
        22,
        0.73,
      )
      for (const n of [-1, 0, 1])
        b.ball(n * 0.041, 0.09 - abs(n) * 0.009, 0, 0.016, 0.009, 0.057, cream, [0, -0.36, -n * 0.38], 10)
      for (let k = 0; k < 40; k++) {
        const a = k * 2.4
        b.oval(0.097 * cos(a), 0.056, 0.07 * sin(a), 0.005, 0.003, 0.003, 0xdeae65)
      }
    })
  }
}
function branch(b, x, y, z, angle, size) {
  b.local(x, y, z, angle, () => {
    b.rod([0, 0, 0], [0, 0.008, size], 0.002, 0x615725)
    for (let i = 1; i < 6; i++)
      for (const s of [-1, 1]) {
        b.oval(s * 0.019, 0.008, (i * size) / 7, 0.021, 0.009, 0.053, i % 2 ? 0x687137 : 0x405637, [
          -0.22,
          s * 0.81,
          0.12,
        ])
      }
    for (let i = 0; i < 8; i++)
      b.ball(
        sin(i * 2.4) * 0.006,
        0.015 + cos(i * 2.4) * 0.006,
        size - 0.026 + i * 0.006,
        0.012,
        0.011,
        0.013,
        i % 2 ? 0x82688c : 0xc38b9f,
      )
  })
}
// The outer surface and the hand contacts use the same measurements.
// Build fixed topology once, and recompute just the sampled surface at each frame.
function radial(parent, n, m, color, rough = 0.9) {
  const idx = []
  for (let j = 1; j <= m; j++)
    for (let i = 0; i < n; i++) {
      const a = n * (j - 1) + i,
        b = n * (j - 1) + ((i + 1) % n)
      idx.push(a, b, b + n, a, b + n, a + n)
    }
  const geometry = new T.BufferGeometry()
  const p = new T.BufferAttribute(new Float32Array((m + 1) * n * 3), 3)
  const colors = new T.BufferAttribute(new Float32Array((m + 1) * n * 3), 3)
  const base = new T.Color(color)
  for (let k = 0; k < p.count; k++) {
    const a = 1 + 0.051 * (rnd(k) - 0.5) - 0.25 * max(0, 1 - (Math.floor(k / n) * 7) / m)
    colors.setXYZ(k, base.r * a, base.g * a, base.b * a)
  }
  geometry.setAttribute('position', p)
  geometry.setAttribute('color', colors)
  geometry.setIndex(idx)
  const obj = new T.Mesh(
    geometry,
    new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: rough }),
  )
  obj.castShadow = obj.receiveShadow = true
  obj.frustumCulled = false
  parent.add(obj)
  return function update(f) {
    for (let j = 0; j <= m; j++)
      for (let i = 0; i < n; i++) {
        const t = (i * tau) / n
        p.setXYZ(j * n + i, ...f(t, j / m, j))
      }
    p.needsUpdate = true
    geometry.computeVertexNormals()
  }
}
function bakery(root, Y) {
  const bench = group(root, 0, Y, 0)
  model(bench, 0, 0, 0, (b) => {
    board(b)
    loaves(b)
    bowl(b, -0.535, 0.661, 0.135, glaze, cream, 0xffecc5)
    b.ball(-0.54, 0.08, 0.664, 0.215, 0.079, 0.182, 0xf5e5cb, null, 16)
    crock(b, -0.547, 0.369, 0.78, 0xa85d37, gold, -1)
  })
}
function knead(root, Y) {
  bakery(root, Y)
  const dough = radial(root, 44, 17, 0xedcb91)
  const h = Y + 0.025
  return (t) => {
    // Alternate the heel of each hand. Gather the far edge back on each
    // third stroke, briefly turn the dough, and compress it again.
    const phase = t * PI
    const press = (1 - cos(phase * 2)) * 0.5
    const fold = windowed(t % 4, 2.68, 3.16, 3.38, 3.99)
    const load = press * (1 - fold)
    const cx = 0.017 * sin(phase),
      cz = 0.389 + 0.054 * load - 0.022 * fold
    const high = 0.128 - 0.042 * load + 0.021 * fold
    const width = 0.148 + 0.014 * load - 0.03 * fold,
      deep = 0.1 + 0.054 * load
    dough((a, v) => {
      const r =
        pow(cos((((v - 0.17) / 0.83) * PI) / 2), 0.68) *
        (1 + 0.026 * cos(4 * a + v * 3) + 0.015 * sin(7 * a - v * 2))
      const ridge = fold * 0.029 * max(0, cos(a)) * sin(v * PI)
      return [cx + sin(a) * r * width, h + high * v + ridge, cz + cos(a) * r * deep - fold * 0.045 * v]
    })
    function palm(side) {
      const active = 0.5 + 0.5 * side * sin(phase)
      const l = fold * 0.021 + (0.011 + 0.042 * (1 - press)) * (1 - active)
      return [
        cx + side * width * (0.425 + 0.29 * fold),
        h + high * (0.9 - 0.24 * fold) + l,
        cz - (1 - active) * 0.052 + 0.055 * fold + 0.025 * sin(phase * 2),
        'flat',
        -side * (0.18 + 0.6 * fold),
      ]
    }
    return {
      body: [0.36 + 0.195 * load + 0.09 * fold, 0.076 * sin(phase), -0.072 * sin(phase)],
      head: [0.39 - 0.105 * load, 0.026 * sin(phase), 0.036 * sin(phase)],
      right: palm(-1),
      left: palm(1),
    }
  }
}
function pastry(root, Y) {
  const b0 = group(root, 0, Y, 0)
  model(b0, 0, 0, 0, (b) => {
    board(b)
    bowl(b, -0.544, 0.53, 0.142, 0x774b30, 0xb7854d)
    for (let i = 0; i < 7; i++) {
      const a = (i * PI) / 3,
        x = -0.544 + (i === 6 ? 0 : 0.086 * cos(a)),
        z = 0.53 + (i === 6 ? 0 : 0.086 * sin(a)),
        h = i === 6 ? 0.127 : 0.101
      b.ball(x, h, z, 0.086, 0.078, 0.086, [0xa52415, 0x9c3528, 0xb39326][i % 3], null, 12)
      b.rod([x, h + 0.035, z], [x - 0.005, h + 0.053, z], 0.0025, walnut)
      b.oval(x - 0.014, h + 0.05, z, 0.029, 0.006, 0.015, 0x5e713d, [0, 0.28, 0.28])
    }
    // A baked lattice tart waits near the board.
    b.lathe(
      0.558,
      0,
      0.58,
      [
        [0, 0.091],
        [0.01, 0.112],
        [0.048, 0.147],
        [0.055, 0.146],
        [0.066, 0.144],
        [0.062, 0.131],
        [0.053, 0.126],
        [0.052, 0],
      ],
      0xb46a32,
      46,
    )
    ellipse(b, 0.558, 0.055, 0.58, 0.128, 0.004, 0x912f24)
    for (let j = -3; j <= 3; j++) {
      const w = j * 0.032,
        l = 2 * sqrt(0.131 ** 2 - w * w)
      b.box(0.558 + w, 0.061, 0.58, 0.013, 0.008, l, 0xd99842)
      b.box(0.558, 0.066, 0.58 + w, l, 0.008, 0.013, 0xeab96c)
    }
    for (let i = 0; i < 34; i++)
      b.ball(
        0.558 + cos((i * tau) / 34) * 0.139,
        0.065,
        0.58 + sin((i * tau) / 34) * 0.139,
        0.02,
        0.016,
        0.02,
        0xeab565,
      )
  })
  const pin = group(b0, 0, 0, 0)
  const roller = model(pin, 0, 0, 0, (b) => {
    b.cyl(0, 0, 0, 0.038, 0.038, 0.332, 0xd09956, 36, [0, 0, PI / 2])
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4
      b.rod(
        [-0.14 * rnd(6 + i), 0.0375 * sin(a), 0.0375 * cos(a)],
        [0.16 * rnd(4 + i), 0.0375 * sin(a), 0.0375 * cos(a)],
        0.00087,
        i % 2 ? 0xae7742 : 0xe4b274,
      )
    }
    for (let s of [-1, 1]) {
      b.cyl(0.216 * s, 0, 0, 0.014, 0.014, 0.105, walnut, 18, [0, 0, PI / 2])
      for (let x of [0.156, 0.129]) b.cyl(x * s, 0, 0, 0.0385, 0.0385, 0.005, walnut, 32, [0, 0, PI / 2])
      b.ball(0.268 * s, 0, 0, 0.031, 0.039, 0.039, 0xa26437)
    }
  })
  const pastry = radial(b0, 48, 15, cream)
  return (t) => {
    const w = t * PI * 1.5
    const shift = 0.088 * sin(w)
    const tilt = 0.126 * sin(w * 0.5)
    const z = 0.412 + shift
    const base = 0.025
    const h = 0.034 - 0.003 * (0.5 + 0.5 * cos(w))
    pin.position.set(0, base + h + 0.034, z)
    pin.rotation.y = tilt
    roller.rotation.x = shift / 0.038
    pastry((a, v) => {
      const r = pow(max(0, 1 - v ** 4), 0.21) * (1 + 0.028 * sin(6 * a) + 0.022 * cos(3 * a))
      const x = sin(a) * r * 0.19,
        depth = 0.443 + cos(a) * r * 0.162
      const dent = (0.045 - h) * Math.exp(-(((depth - z + tilt * x) / 0.043) ** 2))
      return [x, base + v * (0.041 - dent), depth]
    })
    const palm = (s) => [
      0.209 * s * cos(tilt),
      Y + pin.position.y + 0.014,
      z - 0.209 * s * sin(tilt),
      'flat',
      -0.08 * s + tilt,
    ]
    return {
      body: [0.418 + 1.25 * shift, 0.71 * tilt, 0.034 * sin(w * 0.5)],
      head: [0.41 - 0.69 * shift, -0.06 * sin(w), -0.05 * cos(w * 0.5)],
      right: palm(-1),
      left: palm(1),
    }
  }
}

function potter(root, Y) {
  const bench = group(root, 0, Y, 0)
  const z = 0.511,
    y = 0.207
  model(bench, 0, 0, 0, (b) => {
    b.lathe(
      0,
      0,
      z,
      [
        [0, 0.164],
        [0.02, 0.164],
        [0.03, 0.14],
        [0.04, 0.12],
        [0.11, 0.113],
        [0.13, 0.08],
        [0.145, 0.064],
        [0.169, 0.064],
      ],
      walnut,
      32,
    )
    ellipse(b, 0, 0.15, z, 0.068, 0.018, 0x42302a)
    ellipse(b, 0, 0.042, z, 0.124, 0.013, 0x392318)
    ellipse(b, 0, 0.102, z, 0.12, 0.009, 0x3d2921)
    ellipse(b, 0, 0.168, z, 0.091, 0.014, 0x34231a)
    for (let i = 0; i < 12; i++)
      b.box(0.106 * cos((i * PI) / 6), 0.074, z + 0.106 * sin((i * PI) / 6), 0.02, 0.052, 0.065, 0x93582c, [
        0,
        PI / 2 - (i * PI) / 6,
        0,
      ])
    crock(b, 0.505, 0.65, 1.37, clay, 0x89392b)
    crock(b, 0.55, 0.339, 0.97, 0x984128, 0xcb7a45)
    for (let i = 0; i < 3; i++)
      b.ball(
        0.282 + 0.048 * i,
        0.037,
        0.424 + 0.096 * i,
        0.105,
        0.084,
        0.086,
        0x974532,
        [0, 0.6 * i, 0.16],
        16,
      )
    bowl(b, -0.449, 0.434, 0.138, 0x74402c, 0xa1643d, 0xb07b50)
    b.oval(-0.415, 0.099, 0.471, 0.125, 0.052, 0.066, 0xce984b, [0, 0.92, 0.14])
    b.box(-0.38, 0.011, 0.713, 0.067, 0.022, 0.182, 0xc08a4f, [0, 0.92, 0.12])
    for (let i = 0; i < 90; i++) {
      const a = rnd(i) * tau,
        r = 0.239 + rnd(i + 4) * 0.064
      b.ball(
        r * sin(a),
        0.001,
        z + max(-0.226, r * cos(a)),
        0.006 + 0.01 * rnd(i + 24),
        0.002,
        0.008,
        0xa56238,
      )
    }
  })
  const wheel = model(bench, 0, y - 0.017, z, (b) => {
    ellipse(b, 0, 0, 0, 0.225, 0.034, 0xbb7e44)
    ellipse(b, 0, -0.01, 0, 0.2255, 0.007, 0x6f3b22)
    for (let i = 0; i < 10; i++)
      ellipseBand(b, 0, 0.0175, 0, 0.071 + i * 0.015, 0.0016, i % 2 ? 0x9a5d35 : 0xd1965e)
    for (let i = 0; i < 170; i++) {
      const a = i * 2.4,
        r = 0.188 * rnd(i + 3) ** 0.46
      b.ball(sin(a) * r, 0.017, cos(a) * r, 0.018 * rnd(i), 0.002, 0.013, i % 2 ? 0xc78254 : clay)
    }
    for (let i = 0; i < 4; i++)
      ellipse(b, 0.199 * sin((i * PI) / 2), 0.017, 0.199 * cos((i * PI) / 2), 0.006, 0.001, 0x73482e)
  })
  const pot = radial(bench, 42, 80, 0xb25c3f, 0.43)
  // Open the bowl, draw the walls up between the hands, then
  // compress and flare the rim. Sample the same wall for skin contact.
  return (t) => {
    const spin = t * tau * 1.25
    const gather = windowed(t, 0.21, 1.63, 5.26, 7.81)
    const pull = windowed(t, 1.55, 3.87, 4.77, 7.95)
    const flare = windowed(t, 4.53, 5.76, 6.36, 7.64)
    wheel.rotation.y = spin
    const high = 0.105 + 0.035 * gather + 0.102 * pull
    const radius = (v) => {
      const foot = 0.07 + 0.006 * cos(v * 41) * Math.exp(-v * 16)
      const belly = 0.125 - 0.027 * gather + 0.009 * pull
      const throat = 0.123 - 0.065 * pull - 0.023 * gather + 0.027 * flare
      const lip = 0.132 - 0.042 * pull - 0.027 * gather + 0.024 * flare
      return lerp(
        lerp(foot, belly, smooth(v / 0.494)),
        lerp(throat, lip, smooth((v - 0.857) / 0.127)),
        smooth((v - 0.46) / 0.399),
      )
    }
    pot((a, _, j) => {
      const outer = j <= 39
      const v = outer ? j / 39 : j === 40 ? 1.008 : 1 - (j - 41) / 39
      const inner = outer ? 0 : j === 40 ? 0.5 : 1
      const bottom = smooth(v / 0.09)
      const r = max(
        0,
        (radius(v) -
          0.014 * inner +
          0.0012 * sin(v * 117 + a - spin) +
          0.0014 * sin(3 * (a - spin) + 4 * v)) *
          (outer ? 1 : bottom),
      )
      return [r * sin(a), y + v * high + 0.019 * inner * (1 - min(v, 1)), z + r * cos(a)]
    })
    const rise = windowed(t, 1.26, 3.53, 5.5, 7.93)
    const level = 0.215 + 0.66 * rise + 0.085 * sin(t * PI * 0.75)
    function palm(s) {
      const v = level + 0.042 * s
      return [s * (radius(v) + 0.006), Y + y + v * high, z - 0.019, 'cup', -s * 0.13]
    }
    return {
      body: [
        0.352 - 0.14 * pull + 0.043 * sin((PI * t) / 2),
        0.063 * cos((t * PI) / 2),
        0.038 * sin(t * 0.5 * PI),
      ],
      head: [0.29 - 0.237 * pull, 0.04 * sin((PI * t) / 4), 0.08 * cos(t * 0.75 * PI)],
      right: palm(-1),
      left: palm(1),
    }
  }
}
function herbal(root, Y) {
  const bench = group(root, 0, Y, 0)
  const z = 0.394,
    x = -0.041
  model(bench, 0, 0, 0, (b) => {
    for (let i = 0; i < 3; i++) {
      const k = i - 1,
        x = 0.43 + 0.213 * sin(k * 1.42),
        z = 0.733 + 0.149 * (cos(k * 1.42) - 1)
      const s = 1.2 - 0.1 * i
      crock(b, x, z, s, linen, blue, 0)
      b.cyl(x, 0.224 * s, z, 0.04 * s, 0.033 * s, 0.03 * s, walnut, 16)
      ellipse(b, x, 0.239 * s, z, 0.047 * s, 0.011, gold)
    }
    bowl(b, -0.491, 0.68, 0.123, glaze, gold, 0x982d17)
    for (let i = 0; i < 58; i++) {
      const a = i * 2.4,
        r = 0.097 * sqrt(rnd(i))
      b.oval(
        -0.491 + sin(a) * r,
        0.085 + (0.09 - r) * 0.28,
        0.68 + cos(a) * r,
        0.008,
        0.006,
        0.04,
        [0xea8527, 0xba421e, 0x772317][i % 3],
        [0, 2.3 * a, 0],
      )
    }
    for (let i = 0; i < 7; i++) {
      const a = i * 0.68
      b.rod(
        [-0.546, 0.016, 0.336 + i * 0.017],
        [-0.327, 0.018, 0.397 + i * 0.017],
        0.007,
        i % 2 ? 0x98512b : 0xad7241,
        9,
      )
      b.ball(0.322 + 0.11 * sin(a), 0.032, 0.384 + cos(a) * 0.045, 0.056, 0.063, 0.049, 0xc29155, [
        0,
        1.2 * a,
        -0.19,
      ])
    }
    for (let i = 0; i < 6; i++)
      branch(b, -0.201 + i * 0.022, 0.004 + i * 0.003, 0.568, -0.61 + 0.201 * i, 0.22 + rnd(i) * 0.061)
  })
  model(
    bench,
    x,
    0,
    z,
    (b) => {
      b.lathe(
        0,
        0,
        0,
        [
          [0, 0.087],
          [0.009, 0.088],
          [0.013, 0.081],
          [0.018, 0.073],
          [0.03, 0.062],
          [0.049, 0.082],
          [0.073, 0.095],
          [0.127, 0.103],
          [0.138, 0.112],
          [0.152, 0.111],
          [0.156, 0.103],
          [0.155, 0.092],
          [0.091, 0.081],
          [0.073, 0.067],
          [0.055, 0.033],
          [0.053, 0],
        ],
        0x946532,
        34,
      )
      for (const h of [0.067, 0.122, 0.143])
        ellipseBand(b, 0, h, 0, h > 0.14 ? 0.113 : h > 0.1 ? 0.103 : 0.093, 0.007, 0xdeb772)
      spiral(b, 0, 0.096, 0, 0.039, 0.099, 0.012, 0xe5c27c, 30, 0.19)
      for (const k of [-1, 1]) {
        b.rod([k * 0.088, 0.104, 0], [k * 0.126, 0.104, 0], 0.019, 0x8f6430, 10, 0.012)
        b.ball(k * 0.124, 0.106, 0, 0.022, 0.033, 0.034, gold)
      }
      ellipse(b, 0, 0.074, 0, 0.067, 0.01, 0x677037)
    },
    0.47,
    0.47,
  )
  const pestle = model(
    bench,
    x,
    0,
    z,
    (b) => {
      b.lathe(
        0,
        0,
        0,
        [
          [0, 0],
          [0.009, 0.021],
          [0.026, 0.027],
          [0.041, 0.026],
          [0.082, 0.018],
          [0.138, 0.012],
          [0.215, 0.015],
          [0.237, 0.026],
          [0.256, 0.028],
          [0.27, 0.018],
          [0.274, 0],
        ],
        0xd39b54,
        24,
      )
      for (const h of [0.081, 0.22, 0.247])
        ellipse(b, 0, h, 0, h === 0.247 ? 0.0285 : 0.0185, 0.005, 0x815127)
    },
    0.48,
    0.29,
  )
  const herbs = model(bench, x, 0.081, z, (b) => {
    for (let i = 0; i < 55; i++) {
      const r = 0.062 * sqrt(rnd(i + 3)),
        a = i * 2.4
      b.oval(r * sin(a), 0.002, r * cos(a), 0.018, 0.008, 0.01, [0x899245, 0x465327, 0x788026][i % 3], [
        0.1,
        a,
        0.05,
      ])
    }
  })
  return (t) => {
    const wave = (t * PI) / 2,
      grind = windowed(t % 4, 0.05, 0.49, 2.21, 2.64)
    const a = t * tau
    const lift = (1 - grind) * (0.5 + 0.5 * sin(2 * a)) ** 1.57
    pestle.position.set(x + 0.035 * grind * cos(a), 0.068 + 0.062 * lift, z + 0.035 * grind * sin(a))
    pestle.rotation.set(-0.085 + 0.215 * grind * sin(a), 0, 0.36 - 0.165 * grind * cos(a))
    herbs.rotation.y = -0.63 * grind * sin(a)
    const hand = vec(0, 0.166, 0).applyQuaternion(pestle.quaternion).add(pestle.position)
    return {
      body: [
        0.26 + 0.061 * grind + 0.043 * cos(wave) - 0.045 * lift,
        -0.108 + 0.074 * grind * cos(a),
        0.031 * sin(a),
      ],
      head: [0.427 + 0.044 * lift, 0.013 * cos(a), -0.063 * cos(wave)],
      right: [hand.x, hand.y + Y, hand.z, 'grip'],
      left: [x + 0.122, Y + 0.111, z, 'cup', -0.24],
    }
  }
}

function inn(root, Y) {
  const bench = group(root, 0, Y, 0)
  const cupX = 0.094,
    cupZ = 0.405
  model(bench, 0, 0, 0, (b) => {
    crock(b, -0.54, 0.699, 1.3, 0x3e5751, gold, -1)
    bowl(b, 0.528, 0.677, 0.149, walnut, 0xae6d3a)
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6
      b.ball(
        0.526 + 0.093 * cos(a),
        0.096,
        0.672 + 0.086 * sin(a),
        0.083,
        0.078,
        0.084,
        i % 2 ? 0xc08e33 : 0x872d23,
        null,
        12,
      )
    }
    for (let i = 0; i < 3; i++) {
      b.local(0.377 + 0.106 * i, 0, 0.306 + (i % 2) * 0.139, 0, () => {
        b.lathe(
          0,
          0,
          0,
          [
            [0, 0.038],
            [0.005, 0.042],
            [0.011, 0.035],
            [0.033, 0.029],
            [0.092, 0.043],
            [0.099, 0.044],
            [0.1, 0.04],
            [0.008, 0.028],
            [0.008, 0],
          ],
          0x918574,
          24,
        )
        ellipseBand(b, 0, 0.085, 0, 0.042, 0.008, 0xc4b196)
      })
    }
    for (let i = 0; i < 8; i++) {
      const x = 0.354 + cos(i * 2.4) * 0.103,
        z = 0.779 + sin(i * 2.4) * 0.054
      ellipse(b, x, 0.0016 + i * 0.00029, z, 0.014, 0.003, i % 3 ? 0xb99558 : 0xaba08a)
    }
  })
  const jug = model(
    bench,
    0,
    0,
    0,
    (b) => {
      b.lathe(
        0,
        0,
        0,
        [
          [0, 0.06],
          [0.009, 0.064],
          [0.02, 0.054],
          [0.046, 0.063],
          [0.077, 0.083],
          [0.128, 0.095],
          [0.151, 0.091],
          [0.181, 0.075],
          [0.199, 0.058],
          [0.21, 0.046],
          [0.222, 0.041],
        ],
        glaze,
        38,
      )
      for (let h of [0.098, 0.162, 0.171, 0.194])
        ellipseBand(b, 0, h, 0, h > 0.19 ? 0.066 : h > 0.17 ? 0.082 : h > 0.16 ? 0.087 : 0.09, 0.005, gold)
      spiral(b, 0, 0.131, 0, 0.046, 0.095, 0.014, cream, 28, 0.31)
      // Draw the lip to one side to form a short pouring beak.
      rings(
        b,
        40,
        [
          [0.211, 0.046],
          [0.233, 0.043],
          [0.242, 0.049],
          [0.251, 0.051],
          [0.251, 0.043],
          [0.22, 0.036],
          [0.191, 0.047],
          [0.18, 0],
        ],
        0x1d4549,
        ([x, y, z, l], a, s, k, i) => {
          const pull = pow(max(0, s), 7) * smooth((y - 0.211) / 0.035)
          return [x + 0.029 * pull, y + 0.002 * pull, z, l]
        },
      )
      handle(b, -1, 0.053, 0.148, 0.066, 0.076, 0.012, glaze)
    },
    0.39,
  )
  const mug = model(bench, 0, 0, 0, (b) => {
    b.lathe(
      0,
      0,
      0,
      [
        [0, 0.048],
        [0.006, 0.05],
        [0.021, 0.048],
        [0.098, 0.045],
        [0.115, 0.047],
        [0.119, 0.047],
        [0.119, 0.04],
        [0.016, 0.043],
        [0.015, 0],
      ],
      0x8e4a29,
      32,
    )
    for (let h of [0.011, 0.026, 0.089, 0.112])
      ellipseBand(b, 0, h, 0, h < 0.045 ? 0.051 : 0.0477, 0.006, 0xc19358)
    handle(b, 1, 0.043, 0.067, 0.041, 0.047, 0.0095, walnut)
    spiral(b, 0, 0.058, 0, 0.04, 0.047, 0.016, 0xb8703d, 12, -0.41)
  })
  const liquid = radial(mug, 24, 6, 0xf3cd8c, 0.44)
  const flow = radial(bench, 16, 17, 0xd5802b, 0.34)
  return (t) => {
    const lift = windowed(t, 0.12, 1.56, 4.18, 5.57)
    const lean = windowed(t, 0.88, 1.99, 3.95, 4.88)
    const pouring = windowed(t, 1.7, 1.99, 3.96, 4.22)
    const raise = windowed(t, 5.62, 7.14, 8.16, 9.77)
    const sip = windowed(t, 6.94, 7.76, 8.03, 8.49)
    const full = smooth((t - 1.84) / 2.34) * (1 - smooth((t - 7.22) / 0.85))
    const lip = vec(lerp(-0.133, 0.063, lift), 0.253 + 0.126 * lift - 0.088 * lean, cupZ + 0.041 * (1 - lift))
    jug.rotation.z = -1.282 * lean
    jug.position.copy(lip).sub(vec(0.08, 0.253, 0).applyEuler(jug.rotation))
    const rightHand = vec(-0.128, 0.14, 0).applyEuler(jug.rotation).add(jug.position)
    const rim = vec(
      lerp(cupX, 0.012, raise),
      lerp(0.119, 1.535 - Y + 0.044 * sip, raise),
      lerp(cupZ - 0.047, 0.19 - 0.013 * sip, raise) + 0.121 * sin(raise * PI),
    )
    mug.rotation.x = -0.304 * raise - 0.745 * sip
    mug.position.copy(rim).sub(vec(0, 0.119, -0.047).applyEuler(mug.rotation))
    const leftHand = vec(0.09, 0.067, 0).applyEuler(mug.rotation).add(mug.position)
    const level = 0.017 + 0.083 * full
    liquid((a, v) => {
      const r = 0.041 * (1 - v)
      const z = r * cos(a)
      const h = min(
        0.116,
        max(0.014, level + z * Math.tan(mug.rotation.x) + 0.002 * sin(a * 5 + t * 23) * pouring),
      )
      return [r * sin(a), h, z]
    })
    flow((a, v) => {
      const r = pouring * 0.006 * (1.37 - 0.7 * v) * (1 + 0.044 * sin(9 * a + t * 15 + v * 5))
      return [
        lip.x + 0.031 * v + r * sin(a),
        lip.y - (lip.y - level + 0.005) * v * v * pouring,
        lip.z + 0.003 * sin(v * 9 + t * 17) * v * pouring + r * cos(a),
      ]
    })
    const body = 0.235 - 0.154 * lift - 0.168 * raise + 0.04 * cos(t * PI) * pouring
    return {
      body: [body, -0.075 * lift, 0.066 * lift],
      head: [0.49 - 0.324 * raise - 0.391 * sip, 0.08 * lift, -0.054 * lift],
      right: [rightHand.x, Y + rightHand.y, rightHand.z, 'grip', 0.02],
      left: [leftHand.x, Y + leftHand.y, leftHand.z, 'grip', -0.12, mug.rotation.x * 0.73],
      smile: 0.136 + 0.42 * windowed(t, 8.23, 8.45, 9.15, 9.93),
      blink: sip * 0.35,
    }
  }
}
export const trades = [
  {
    id: 'baker',
    title: 'Knead dough',
    job: 'Baker',
    seconds: 8,
    seated: false,
    beats: [
      [0, 'Press the dough'],
      [2.7, 'Fold it over'],
      [4, 'Work the other side'],
      [6.7, 'Gather the loaf'],
    ],
    build: knead,
  },
  {
    id: 'potter',
    title: 'Throw a pot',
    job: 'Potter',
    seconds: 8,
    seated: true,
    beats: [
      [0, 'Centre the clay'],
      [1.4, 'Draw up the wall'],
      [3.86, 'Shape the neck'],
      [4.58, 'Flare the lip'],
      [6.26, 'Open the bowl'],
    ],
    build: potter,
  },
  {
    id: 'herbal',
    title: 'Grind herbs',
    job: 'Apothecary',
    seconds: 8,
    seated: false,
    beats: [
      [0, 'Crush the leaves'],
      [0.42, 'Grind in a circle'],
      [2.51, 'Pound the mixture'],
      [4.26, 'Work it finer'],
      [6.52, 'Crush the last stems'],
    ],
    build: herbal,
  },
  {
    id: 'pastry',
    title: 'Roll pastry',
    job: 'Pastry cook',
    seconds: 8,
    seated: false,
    beats: [
      [0, 'Roll away'],
      [1, 'Flatten the edge'],
      [2.66, 'Change the angle'],
      [5.32, 'Even the surface'],
    ],
    build: pastry,
  },
  {
    id: 'inn',
    title: 'Pour ale',
    job: 'Innkeeper',
    seconds: 10,
    seated: false,
    beats: [
      [0, 'Lift the jug'],
      [1.72, 'Pour the ale'],
      [4.05, 'Set the jug down'],
      [5.62, 'Raise the cup'],
      [7.02, 'Taste the ale'],
      [8.21, 'Lower the cup'],
    ],
    build: inn,
  },
]
