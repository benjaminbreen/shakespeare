export { sweepings, drift, washing, lantern, ivy, herbPot, silks, weeds }

// Shop fittings for the walk from Cheap to the bookstalls. These are
// conjectural details. The plot walls supply positions for the brackets.
import * as T from 'three'
import { Frame, wet, mul } from '../places/craft.js'
import { hornPanes } from '../places/wicks.js'
import { fabric, linen } from '../places/line-cloth.js'
import { rng } from '../motion.js'
import { streetGust } from '../world/air.js'
import { mark, fronted } from '../things/labels.js'
import { plants, wares } from '../things/catalogue.js'

const { sin, cos, PI, abs, max, min } = Math
const tau = 2 * PI,
  oak = 0x5c3720,
  cord = 0xad8850,
  iron = 0x38251f,
  brass = 0xdca147
const dye = [0x146767, 0x992e23, 0xd48722, 0x27536a, 0x7a2843]
const withered = [0x99732c, 0xcc7330, 0xb0531b, 0xf2b83c, 0xe09432, 0x924128, 0xd5a048]
const fresh = [0x466329, 0x627226, 0x73832a, 0x9c922f, 0x394e25]
const sides = [-1, 1]

// Each fitting sits in the coordinates of the building that bears it.
// The bracket and the light socket use the same transform.
function lantern(b, x, lamps) {
  b.local(x, 0, 0, 0, () => {
    const z = 0.89
    fronted(b, mark(b, 0, 2.354, z, 0.27, wares.lantern))
    b.box(0, 2.69, 0.09, 0.119, 0.606, 0.21, oak)
    b.beam([0, 2.5, 0], [0, 2.93, 0.565], 0.072, 0.081, iron, 'base')
    b.box(0, 2.936, 0.465, 0.092, 0.083, 1.19, iron)
    b.cyl(0, 2.933, 1.038, 0.055, 0.055, 0.131, brass, 6)
    b.cyl(0, 2.798, z, 0.019, 0.019, 0.205, iron, 5)
    b.cyl(0, 2.722, z, 0.064, 0.064, 0.071, iron, 6)
    b.cyl(0, 2.635, z, 0.055, 0.218, 0.144, iron, 6)
    for (const y of [2.16, 2.556]) {
      b.cyl(0, y, z, 0.18, 0.18, 0.055, iron, 6)
      b.cyl(0, y + 0.013, z, 0.185, 0.185, 0.009, brass, 6)
    }
    hornPanes(b, () => b.cyl(0, 2.354, z, 0.148, 0.148, 0.361, 0xffde81, 6, null, 'flame'))
    for (let j = 0; j < 6; j++) {
      const a = (j * tau) / 6
      b.cyl(0.148 * sin(a), 2.355, z + 0.148 * cos(a), 0.015, 0.015, 0.396, iron, 5)
    }
    b.cyl(0, 2.105, z, 0.15, 0.048, 0.077, iron, 6)
    b.ball(0, 2.06, z, 0.063, 0.083, 0.063, brass, null, 5)
    lamps?.push([new T.Vector3(0, 2.36, z).applyMatrix4(b.frame).toArray(), 2.15])
  })
}

// A folded blade catches more daylight on the outer half. The same detail
// works for shoots and the odd russet leaf on an otherwise green branch.
function leaf(b, p, a, w, l, c, tilt = 0.12) {
  const vertex = (x, y, z = 0) => [
    p[0] + x * cos(a) - y * sin(a),
    p[1] - x * sin(a) - y * cos(a),
    p[2] + z + y * tilt,
  ]
  for (const m of sides) {
    const u = w * m
    const edge = vertex(u * 0.88, l * 0.55)
    const root = vertex(0, 0)
    const centre = vertex(0, l * 0.43, w * 0.34)
    const tip = vertex(0.07 * w, l)
    b.face(root, vertex(u, l * 0.22), edge, centre, c, 'base', null, [0.73, 0.93, 1.18, 0.91])
    b.face(centre, edge, vertex(u * 0.68, l * 0.6), tip, c, 'base', null, [0.91, 1.18, 1.2, 0.86])
  }
}

function ivy(b, x, r, span = 1.75) {
  b.local(x, 2.97, 0.24, 0, () => {
    mark(b, 0, -0.7, 0, 0.55, plants.ivy, 0.75)
    const rich = r() < 0.31
    const colours = rich ? [0xaa431d, 0xbf6825, 0xbc8922, 0x8e4422, 0x84702a] : fresh
    const angular = r() * 0.42
    const side = r() < 0.5 ? -1 : 1
    for (let j = 0; j < 3; j++) {
      const u = (j - 1) * 0.187
      const height = span * (j === 1 ? 1 : r() * 0.42 + 0.22)
      const n = Math.ceil(height / 0.158)
      const branch = (t) => [
        u + side * (0.07 * sin(t * 7 + j) + t * angular),
        -0.03 - t * height,
        0.09 + 0.095 * sin(j * 5 + t * 3),
      ]
      const start = branch(0)
      b.rod([u, 0, -0.27], start, 0.019, 0x625127, 4)
      for (let i = 0; i < n; i++) {
        const p = branch(i / n)
        stem(b, p, branch((i + 1) / n), 0.009, 0x685424)
        for (const m of sides) {
          const k = (1 - (i / n) * 0.44) * (0.65 + 0.42 * r())
          const c = colours[Math.floor(r() * colours.length)]
          leaf(b, p, m * (0.47 + 0.95 * r()), 0.094 * k, 0.215 * k, c, 0.09 + r() * 0.42)
        }
      }
    }
    // Short runners along the underside of the projecting floor.
    for (const m of sides) {
      const length = 0.47 + r() * 0.86
      let prior = [0, -0.025, 0.21]
      for (let i = 0; i < 6; i++) {
        const p = [
          (m * (i + 1) * length) / 6,
          -0.067 - 0.073 * sin(i + m * 1.04),
          0.175 + 0.04 * sin(i * 0.72),
        ]
        stem(b, prior, p, 0.012, 0x69562c)
        prior = p
        leaf(b, p, m * (0.5 + 0.98 * r()), 0.095, 0.19, colours[i % 5], 0.26)
        leaf(b, p, m * 2.11, 0.078, 0.144, colours[(i + 1) % 5], 0.45)
      }
    }
  })
}
function stem(b, p, q, w, c) {
  const a = Math.atan2(q[1] - p[1], q[0] - p[0])
  const edge = (point, d) => [point[0] - sin(a) * d, point[1] + cos(a) * d, point[2]]
  b.face(edge(p, w), edge(q, w), edge(q, -w), edge(p, -w), c, 'base')
}

// Pots stay inside the street edge already reserved by the
// wall collision. The soil stain softens the seam between pottery and stone.
function herbPot(b, x, r, land) {
  b.local(x, 0, 0.23, 0, () => {
    mark(b, 0, 0.36, 0, 0.3, plants.marigold)
    const shade = new T.Vector3().applyMatrix4(b.frame)
    land.spot(shade.x, shade.z, 0.38, 0.38, 0.73)
    const clay = r() < 0.5 ? 0xa94d29 : 0x75712b
    b.lathe(
      0,
      0,
      0,
      [
        [0, 0.106],
        [0.18, 0.158],
        [0.267, 0.167],
        [0.27, 0.184],
        [0.314, 0.184],
        [0.316, 0.158],
        [0.292, 0.153],
      ],
      clay,
      9,
    )
    b.cyl(0, 0.283, 0, 0.155, 0.155, 0.016, 0x39271e, 9)
    b.cyl(0, 0.245, 0, 0.17, 0.169, 0.012, 0xdb994f, 9)
    for (let j = 0; j < 7; j++) {
      const a = j * 2.4
      const k = 0.21 + r() * 0.29
      const tip = [0.146 * sin(a), 0.283 + k, 0.117 * cos(a)]
      stem(b, [0, 0.275, 0], tip, 0.008, 0x61711c)
      for (const m of sides) {
        leaf(b, [tip[0] * 0.67, tip[1] - 0.088, tip[2] * 0.67], m * 1.84, 0.036, 0.14, fresh[j % 5], 0.21)
        leaf(b, [tip[0], tip[1] - 0.045, tip[2]], m * 2.44, 0.026, 0.094, fresh[(2 + j) % 5], 0.23)
      }
      if (j % 2 === 0) {
        b.oval(...tip, 0.108, 0.065, 0.089, j % 4 ? 0xeb6620 : 0xf4b927)
        b.oval(tip[0], tip[1] + 0.027, tip[2], 0.057, 0.029, 0.057, 0xffdc4c)
      }
    }
  })
}

// A pole with dyed stuffs folded over it. Bands of warp colour follow the
// fold instead of crossing the gaps between neighbouring lengths of cloth.
function silks(b, x, r, hue) {
  b.local(x, 0, 0, 0, () => {
    mark(b, 0, 2.3, 0.3, 0.55, wares.silk, 0.3)
    for (const m of sides) {
      b.rod([m * 0.49, 2.86, -0.05], [m * 0.49, 2.86, 0.48], 0.036, oak)
      b.ball(m * 0.49, 2.86, 0.485, 0.091, 0.09, 0.085, brass, null, 5)
    }
    b.rod([-0.6, 2.858, 0.397], [0.6, 2.858, 0.397], 0.036, oak)
    for (let j = 0; j < 2; j++) {
      const high = 2.882,
        len = (j ? 0.96 : 1.46) + 0.39 * r(),
        w = j ? 0.398 : 0.441
      const u = (j - 0.5) * 0.479
      const point = (s, d) => [
        u + w * (s - 0.5) + 0.035 * d * d,
        high - d * len - 0.036 * sin(s * PI * d),
        0.432 + 0.034 * cos(s * 12 + 1.9 * d) + 0.055 * d * d,
      ]
      const tint = dye[(hue + j) % dye.length],
        edge = j ? 0xffd688 : 0xf2bd4c
      const bands = [0, 0.072, 0.086, 0.141, 0.444, 0.845, 0.86, 0.914, 0.952, 0.971, 1]
      for (let i = 0; i < 8; i++) {
        const a = i / 8,
          c = (i + 1) / 8
        for (let k = 0; k < bands.length - 1; k++) {
          const t = bands[k],
            v = bands[k + 1]
          const colour = k === 1 || k === 5 || k === 8 ? edge : k === 7 ? (i % 2 ? tint : edge) : tint
          fabric(b, [point(a, v), point(c, v), point(c, t), point(a, t)], colour,
            a * w, c * w, v * len * 0.72, t * len * 0.72)
        }
        const u = a + 0.033, q = point(a, 1), Q = point(u, 1)
        const d = 0.038 + r() * 0.025
        fabric(b, [[q[0], q[1] - d, q[2]], [Q[0], Q[1] - d, Q[2]], Q, q],
          edge, a * w, u * w, (len + d) * 0.72, len * 0.72)
      }
    }
  })
}

function garland(b, x, r) {
  b.local(x, 0, 0.26, 0, () => {
    const hook = 0x36261c
    b.rod([0, 2.74, -0.37], [0, 2.74, 0.13], 0.027, hook)
    b.rod([0, 2.74, 0.13], [0, 2.85, 0.13], 0.018, hook)
    b.rod([0, 2.72, 0.075], [0, 1.84, 0.083], 0.015, cord)
    for (let i = 0; i < 12; i++) {
      const angle = i * 2.4
      const p = [0.065 * sin(angle), 2.487 - i * 0.05, 0.083 + 0.051 * cos(angle)]
      const c = i % 3 ? 0xd1903b : 0xe6bd68
      b.oval(...p, 0.132, 0.145, 0.129, c)
      b.cyl(p[0], p[1] + 0.073, p[2], 0.008, 0.037, 0.064, c, 5)
    }
    for (let k = 0; k < 8; k++) {
      const a = 2.38 * k
      const p = [0.061 * cos(a), 2.593, 0.112 + 0.04 * sin(a)]
      leaf(b, p, (r() - 0.5) * 2, 0.042, 0.33 * r() + 0.22, fresh[k % 5], 0.43)
      b.rod([0, 2.693, 0.093], p, 0.01, 0x718336, 4)
    }
    b.rod([-0.06, 2.674, 0.103], [0.06, 2.674, 0.103], 0.025, 0xa32d1c, 5)
  })
}

// Items hung to air over the alley. Use loose hems and uneven widths.
function washing(b, x, z, X, Z, height, r) {
  const l = Math.hypot(X - x, Z - z)
  for (const u of [0.25, 0.5, 0.75]) {
    const m = mark(b, x + (X - x) * u, height - 0.4, z + (Z - z) * u, 0.5, wares.washing)
    if (m) Object.assign(m, { face: Math.atan2(z - Z, X - x), both: true })
  }
  const p = (u) => [x + (X - x) * u, height - 0.054 * l * sin(PI * u), z + (Z - z) * u]
  for (let i = 0; i < 14; i++) b.rod(p(i / 14), p((i + 1) / 14), 0.016, cord, 5)
  for (let i = 0; i < 4; i++) {
    const k = 0.14 + i * 0.176
    const w = 0.54 + r() * 0.44
    const h = 0.414 + r() * 0.546
    const shirt = i === 1 || i === 3
    const dye = i === 2 ? 0xba5e38 : i === 0 ? 0xf0d8a8 : 0xffeed0
    linen(b, p, k, min(w / l, 0.163), i === 3 ? 1.1 : h + (shirt ? 0.14 : 0.062),
      dye, i ? mul(dye, 0.58) : 0x8f3f31, shirt)
  }
}

// Triangular creases catch the light as leaves turn over in flight.
function drift(root, r, clusters) {
  const g = new T.BufferGeometry()
  g.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [
        0, 0.032, -0.76, -0.35, 0.055, -0.28, -0.55, 0, 0.28, -0.26, 0.114, 0.45, 0, 0.094, 0.59, 0.29, 0.124,
        0.46, 0.61, 0.012, 0.22, 0.31, 0.054, -0.264, 0.03, 0.17, 0.019,
      ],
      3,
    ),
  )
  const index = []
  for (let i = 0; i < 8; i++) index.push(8, i, (i + 1) % 8)
  g.setIndex(index)
  g.computeVertexNormals()
  const count = clusters ? clusters.reduce((sum, q) => sum + q[4], 0) : 75
  const mesh = new T.InstancedMesh(g, new T.MeshLambertMaterial({ side: T.DoubleSide }), count)
  root.add(mesh)
  mesh.name = 'October gusts'
  mesh.frustumCulled = false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const dummy = new T.Object3D(),
    colour = new T.Color()
  const groups = clusters || [
    [0, -32, 11, 15, 14],
    [-0.2, -4, 12, 30, 14],
    [0.7, 18, 10, 17, 7],
    [-10.4, -61, 3, 14, 5],
    [8.2, -66, 4, 13, 5],
    [12, -91, 20, 18, 12],
    [10, -116, 22, 28, 18],
  ]
  const showers = [], shownIds = new Int16Array(count)
  for (const [x, z, w, d, n] of groups)
    for (let i = 0; i < n; i++) {
      const id = showers.length
      showers.push([x + w * (r() - 0.5), z + d * (r() - 0.5), r() * tau, r() * 3 + 1.3, r() * 0.078 + 0.044])
      mesh.setColorAt(id, colour.set(withered[id % withered.length]))
      shownIds[id] = id
    }
  return (t, p) => {
    let shown = 0
    for (let i = 0; i < showers.length; i++) {
      const [x, z, a, s, k] = showers[i]
      const distance = (x - p.x) ** 2 + (z - p.z) ** 2
      if (distance >= 47 * 47) continue
      const u = (a + t * (0.111 + 0.015 * s)) % 1
      const q = t * s + a
      const gust = streetGust(t, x, z)
      const lift = 0.96 + 0.74 * gust
      const wind = 0.76 * sin(q * 0.48) + 0.55 * sin(0.67 * q + a)
      let X = x + wind + lift * (u - 0.5) * 2 + gust * 1.28
      let Z = z + 0.68 * cos(q * 0.71) + u * 1.6 + gust * 0.61
      let Y = max(0.026, (1 - u) * 6.19 + 0.26 * cos(1.46 * q) + 0.37 * wind + 0.41 * gust)
      const dx = X - p.x,
        dz = Z - p.z
      const push = max(0, 1 - (dx * dx + dz * dz + Y * Y) * 0.71)
      X += dx * push
      Z += dz * push
      Y += 0.24 * push
      dummy.position.set(X, Y, Z)
      dummy.rotation.set(0.34 * q + 0.61 * sin(q), q * 0.78, a + q * 0.47)
      const size = k * min(1, u * 9, (1 - u) * 9) * (1 - 0.44 * wet.value)
      dummy.scale.setScalar(size * min(1, (47 * 47 - distance) / 500))
      dummy.updateMatrix()
      if (shownIds[shown] !== i) {
        mesh.setColorAt(shown, colour.set(withered[i % withered.length]))
        mesh.instanceColor.needsUpdate = true
        shownIds[shown] = i
      }
      mesh.setMatrixAt(shown++, dummy.matrix)
    }
    mesh.count = shown
    mesh.visible = shown > 0
    if (shown) mesh.instanceMatrix.needsUpdate = true
  }
}

// Scatter on uneven clusters along cart ruts, at the base of shop posts
// and downwind of the yard trees. Keep the centre of the street readable.
function sweepings(b, land, x, z, r, n = 23, leaves = false) {
  land.spot(x, z, 0.62, 0.78, 0.33)
  const a = tau * r(),
    ca = cos(a),
    sa = sin(a)
  for (let i = 0; i < n; i++) {
    const u = (r() - 0.5) * 2.16,
      v = (r() - 0.5) * 1.18
    const X = x + ca * u - sa * v,
      Z = z + sa * u + ca * v
    const brown = leaves || i % 4 === 1
    const k = brown ? 0.045 + r() * 0.068 : 0.044 + r() * 0.163
    const w = brown ? k * (0.41 + 0.23 * r()) : 0.005 + r() * 0.007
    const yaw = a + (r() - 0.5) * (brown ? 6 : 1.61),
      C = cos(yaw),
      S = sin(yaw)
    const point = (u, v, h) => [X + u * C + v * S, -0.004 + h, Z - u * S + v * C]
    const c = brown ? withered[Math.floor(r() * withered.length)] : i % 3 === 1 ? 0xf3c76c : 0xc8934c
    if (brown) {
      const tip = point(k, 0, 0.021 * r())
      const heel = point(-k * 0.87, 0, 0.008)
      for (const m of sides)
        b.face(
          heel,
          point(-0.4 * k, m * w, 0.003),
          point(0.26 * k, 0.71 * w * m, 0.011),
          tip,
          c,
          'scatter',
          [X, Z],
          [0.56, 0.89, m < 0 ? 0.86 : 1.17, 1],
        )
    } else {
      b.face(
        point(-k, -w * 0.18, 0),
        point(-k, w * 0.24, 0.002),
        point(k, w * 0.55, 0.008),
        point(k, -w * 0.42, 0.009),
        c,
        'base',
      )
    }
  }
}

function weeds(b, x, z, r) {
  for (let i = 0; i < 13; i++) {
    const X = x + 0.1 * (r() - 0.5),
      Z = z + 0.31 * (r() - 0.5)
    const a = tau * r(),
      h = 0.059 + r() * 0.138,
      u = 0.157 * cos(a),
      v = 0.16 * sin(a)
    b.face(
      [X - 0.013, -0.009, Z - 0.011],
      [X + 0.012, -0.009, Z - 0.012],
      [X + u, h, Z + v],
      [X + u * 0.38, h * 0.77, Z + v * 0.39],
      fresh[i % 5],
      'base',
      null,
      [0.43, 0.4, 1.2, 1],
    )
  }
}

export function* dressing({ root, land, plots, seed, lamps }) {
  const r = rng(seed ^ 0x7f946)
  const sectors = []
  // Each group stays cheap to cull. Distances are in street metres.
  for (const [low, high] of [
    [-20, 55],
    [-76, -20],
    [-169, -76],
  ]) {
    const group = new T.Group()
    group.name = 'Street · shop fittings'
    root.add(group)
    sectors.push({ low, high, group, b: new Frame(group) })
  }
  const frame = (z) => sectors[z < -76 ? 2 : z < -20 ? 1 : 0].b

  // Fronts run along Z. Match the nearest address in the appropriate
  // terrace, so fittings follow changes to the spacing of the plots.
  const fronts = plots.map(([cx, z, w, d]) => ({ x: cx - Math.sign(cx) * d * 0.5, z, w }))
  function shop(X, Z, items) {
    const face = fronts.filter((q) => abs(q.x - X) < 0.89).sort((a, b) => abs(a.z - Z) - abs(b.z - Z))[0]
    if (!face || abs(face.z - Z) > 4.8) return
    const { x, z, w } = face
    const s = Math.sign(x)
    const b = frame(z)
    b.local(x, 0, z, (-s * PI) / 2, () => {
      for (const [kind, u, len] of items) {
        const pos = w * u
        if (kind === 'lantern') lantern(b, pos, lamps)
        if (kind === 'ivy') ivy(b, pos, r, len)
        if (kind === 'pot') herbPot(b, pos, r, land)
        if (kind === 'braid') garland(b, pos, r)
        if (kind === 'cloth') silks(b, pos, r, len)
      }
    })
    weeds(b, x - s * 0.39, z + s * 0.45 * w, r)
    sweepings(b, land, x - s * 0.9, z + s * 0.41 * w, r, 19)
  }

  // Two open shop doors on Cheap and a bookshop across the close.
  shop(-8, 5, [
    ['lantern', 0.184],
    ['ivy', 0.446, 1.8],
    ['pot', 0.43],
  ])
  yield
  shop(8, -2, [
    ['lantern', 0.205],
    ['cloth', 0.395, 0],
    ['pot', -0.448],
  ])
  shop(27, -93, [
    ['lantern', 0.44],
    ['ivy', -0.455, 1.36],
    ['pot', 0.46],
  ])

  yield
  shop(-8, -13, [
    ['cloth', 0.29, 3],
    ['ivy', 0.47, 2.27],
  ])
  shop(-8, -19, [
    ['lantern', 0.28],
    ['pot', 0.42],
  ])
  shop(-8, -24, [
    ['cloth', -0.11, 1],
    ['ivy', 0.43, 1.9],
  ])
  yield
  shop(-8, -30, [
    ['lantern', 0.124],
    ['braid', 0.317],
    ['braid', 0.385],
    ['pot', -0.441],
  ])
  shop(8, -25, [
    ['ivy', -0.362, 1.86],
    ['lantern', 0.288],
  ])
  yield
  shop(8, -34, [
    ['lantern', 0.33],
    ['ivy', 0.457, 2.21],
    ['braid', 0.068],
    ['braid', 0.129],
    ['pot', 0.281],
  ])
  shop(8, -40, [
    ['ivy', -0.387, 1.6],
    ['pot', -0.427],
  ])
  shop(-8, -41, [
    ['ivy', -0.42, 1.48],
    ['cloth', 0.26, 0],
  ])

  yield
  shop(8, -14, [
    ['ivy', 0.242, 1.79],
    ['pot', 0.286],
  ])
  shop(8, -8, [
    ['braid', 0.33],
    ['braid', 0.245],
    ['lantern', -0.36],
  ])
  shop(8, 6, [
    ['cloth', 0.314, 1],
    ['ivy', -0.449, 1.88],
  ])
  yield
  shop(8, 12, [
    ['lantern', 0.34],
    ['pot', 0.419],
  ])
  shop(8, 18, [
    ['ivy', 0.438, 2.38],
    ['pot', 0.397],
  ])
  shop(8, 24, [
    ['cloth', -0.264, 4],
    ['lantern', 0.32],
  ])
  shop(8, 34, [['ivy', 0.396, 2.18]])

  yield
  shop(-14.4, -49, [
    ['lantern', 0.283],
    ['ivy', -0.447, 1.92],
  ])
  shop(-14.4, -59, [
    ['ivy', 0.424, 2.23],
    ['pot', 0.414],
  ])
  shop(-14.4, -69, [
    ['cloth', -0.15, 3],
    ['lantern', 0.382],
  ])
  yield
  shop(12.5, -48, [
    ['cloth', 0.251, 1],
    ['ivy', -0.417, 1.79],
  ])
  shop(12.5, -58, [
    ['lantern', 0.31],
    ['pot', 0.4],
  ])
  shop(12.5, -63, [
    ['ivy', 0.426, 1.92],
    ['pot', 0.447],
  ])
  shop(12.5, -73, [
    ['cloth', 0.254, 0],
    ['ivy', -0.46, 1.97],
  ])

  yield
  shop(27, -83, [
    ['ivy', 0.362, 1.71],
    ['pot', 0.377],
  ])
  shop(27, -87, [['lantern', 0.34]])
  shop(27, -104, [
    ['lantern', 0.39],
    ['pot', -0.42],
  ])
  shop(27, -109, [
    ['ivy', 0.421, 2.51],
    ['pot', 0.42],
  ])
  yield
  shop(27, -119, [
    ['lantern', 0.348],
    ['ivy', -0.442, 1.8],
  ])
  shop(28.7, -137, [
    ['ivy', 0.444, 1.6],
    ['lantern', -0.36],
  ])
  shop(28.7, -151, [
    ['lantern', 0.293],
    ['pot', 0.39],
  ])

  yield
  // Tendrils trail down the two high returns at the junction. Anchor on
  // the gable end, clear of the scaffold and the shop shutters.
  for (const [x, z] of [
    [-8, -30],
    [8, -34],
  ]) {
    const s = Math.sign(x)
    const lot = fronts.filter((q) => abs(q.x - x) < 0.89).sort((a, b) => abs(a.z - z) - abs(b.z - z))[0]
    if (lot && abs(lot.z - z) < 4.8) {
      const end = lot.z + (s * lot.w) / 2
      frame(z).local(lot.x + s * 1.12, 2.61, end, s === 1 ? 0 : PI, () => ivy(frame(z), 0, r, 2.41))
    }
  }

  // These lines span back passages rather than the processional street.
  washing(frame(-29), 10, -26, 13, -31.63, 5.07, r)
  washing(frame(-46), -10, -42.93, -16, -47.37, 5.32, r)
  washing(frame(30), 10.7, 26.94, 14, 31.31, 4.88, r)
  washing(frame(-124), 28, -118.16, 29, -128.4, 5.72, r)

  yield
  for (const [x, z] of [
    [4.5, 9.3],
    [-5.2, -22],
    [-5.9, -28.8],
    [5.73, -36],
    [5.55, -12],
    [-4.9, 16.47],
    [-4.93, -3.37],
    [2.2, -41],
    [-3.1, -46],
    [3.2, -44.4],
  ]) {
    for (let i = 0; i < 3; i++) sweepings(frame(z), land, x + (r() - 0.5) * 2, z + (r() - 0.5) * 3, r, 31)
  }
  for (const [x, z] of [
    [18.8, -82.2],
    [14, -114],
    [21, -133],
    [-11, -118],
    [-6, -97],
    [2, -90],
    [5, -82],
    [11, -86],
    [5, -88],
    [17, -94],
    [-12, -109],
    [3, -29],
    [-1, -32],
    [1, -34],
    [-4, -36],
    [3, 6],
    [5, -6],
    [-2, 14],
  ]) {
    for (let i = 0; i < 5; i++)
      sweepings(frame(z), land, x + (r() - 0.5) * 6, z + (r() - 0.5) * 7, r, 9, true)
  }
  for (const q of sectors) {
    yield
    q.b.complete()
  }
  const animate = drift(root, r)
  return (t, p) => {
    if (!p) return
    for (const q of sectors) q.group.visible = p.z < q.high + 41 && p.z > q.low - 41
    animate(t, p)
  }
}
