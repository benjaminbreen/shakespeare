export { sweepings, drift, washing, lantern, silks, weeds }

// Shop fittings for the walk from Cheap to the bookstalls. These are
// conjectural details. The plot walls supply positions for the brackets.
import * as T from 'three'
import { Frame, wet, mul } from '../places/craft.js'
import { hornPanes } from '../places/wicks.js'
import { fabric, linen } from '../places/line-cloth.js'
import { rng } from '../motion.js'
import { streetGust } from '../world/air.js'
import { mark, fronted } from '../things/labels.js'
import { stock } from '../things/stock.js'
import { grid, tube } from '../places/shapes.js'
import { wares } from '../things/catalogue.js'
import { ivy, vine } from '../places/climber.js'
import { herbPot } from '../places/pots.js'
import { against, fallenLeaf, flyingLeaf, leafTone, round } from '../places/leaf-fall.js'

const { sin, cos, PI, abs, floor, max, min } = Math
const tau = 2 * PI,
  oak = 0x5c3720,
  cord = 0xad8850,
  iron = 0x38251f,
  brass = 0xdca147
const dye = [0x146767, 0x992e23, 0xd48722, 0x27536a, 0x7a2843]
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

// A pole with dyed stuffs folded over it. Bands of warp colour follow the
// fold instead of crossing the gaps between neighbouring lengths of cloth.
function silks(b, x, r, hue) {
  b.local(x, 0, 0, 0, () => {
    for (const m of sides) {
      b.rod([m * 0.49, 2.86, -0.05], [m * 0.49, 2.86, 0.48], 0.036, oak)
      b.ball(m * 0.49, 2.86, 0.485, 0.091, 0.09, 0.085, brass, null, 5)
    }
    b.rod([-0.6, 2.858, 0.397], [0.6, 2.858, 0.397], 0.036, oak)
    for (let j = 0; j < 2; j++) stock(b, 'hung', () => {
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
      // Close by it is one smooth length, with its bands woven in and a fringe
      // of twisted threads.
      if (b.near) {
        for (let k = 0; k < bands.length - 1; k++) {
          const low = bands[k], tall = bands[k + 1] - low
          grid(b, 24, max(1, Math.round(tall * 24)), (s, q) => point(s, low + tall * q), k === 1 || k === 5 || k === 8 ? edge : tint, 'cloth')
        }
        for (let i = 0; i < 46 * b.near.fine; i++) {
          const s = (i + 0.5) / (46 * b.near.fine), q = point(s, 0.999)
          tube(b, [q, [q[0] + 0.003 * sin(i * 2.3), q[1] - 0.024, q[2]], [q[0] + 0.005 * sin(i * 4.1), q[1] - 0.045 - 0.008 * sin(i * 1.7), q[2] + 0.002]], 0.0011, edge)
        }
        b.near.tell('It is striped across in the weaving, and the ends of the warp are left as a fringe.')
        return
      }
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
    }, { trade: 'Mercer', wealth: 0.7, color: dye[(hue + j) % dye.length] })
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

function drift(root, r, clusters) {
  const count = clusters ? clusters.reduce((sum, q) => sum + q[4], 0) : 75
  const mesh = new T.InstancedMesh(flyingLeaf(), new T.MeshLambertMaterial({ side: T.DoubleSide }), count)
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
      showers.push([x + w * (r() - 0.5), z + d * (r() - 0.5), r() * tau, r() * 3 + 1.3, r() * 0.045 + 0.05])
      mesh.setColorAt(id, colour.set(leafTone(id)))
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
        mesh.setColorAt(shown, colour.set(leafTone(i)))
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

// Straw with a few leaves in it, on uneven clusters along cart ruts and at the
// base of shop posts. Keep the centre of the street readable.
function sweepings(b, land, x, z, r, n = 23) {
  land.spot(x, z, 0.62, 0.78, 0.33)
  const a = tau * r(),
    ca = cos(a),
    sa = sin(a)
  for (let i = 0; i < n; i++) {
    const u = (r() - 0.5) * 2.16,
      v = (r() - 0.5) * 1.18
    const X = x + ca * u - sa * v,
      Z = z + sa * u + ca * v
    if (i % 4 === 1) {
      fallenLeaf(b, X, -0.002, Z, r)
      continue
    }
    // Broken wheat straw: a stalk 4 to 5 mm thick, bent where it was trodden.
    const k = 0.034 + r() * 0.1
    const w = 0.0019 + r() * 0.0008
    const yaw = a + (r() - 0.5) * 1.61, bend = 0.5 * sin(i * 2.7)
    const straw = [0xe6bd6e, 0xc79a58, 0xb08a52, 0xd8b06a][i % 4]
    for (const [from, to, turn] of [[-1, 0.15, 0], [0.15, 1, bend]]) {
      const C = cos(yaw + turn), S = sin(yaw + turn)
      // Both halves meet at the bend.
      const ox = X + 0.15 * k * (cos(yaw) - C), oz = Z - 0.15 * k * (sin(yaw) - S)
      const at = (t, v, h) => [ox + t * k * C + v * S, -0.004 + h, oz - t * k * S + v * C]
      b.face(at(from, -w, 0.003), at(from, w, 0.004), at(to, w, 0.007), at(to, -w, 0.006), straw, 'base', null, [0.8, 1.05, 1.05, 0.8])
    }
  }
}

// What grows at the foot of a wall: a tuft of grass, or a rosette of
// dock or plantain with creased leaves that arch over and touch the ground.
function weeds(b, x, z, r) {
  const own = rng(1 + floor(r() * 1e9))
  for (let i = 0; i < 51; i++) r() // the street's own sequence goes on as before
  const broad = own() < 0.45, n = broad ? 7 + floor(own() * 3) : 17
  const green = fresh[floor(own() * 5)], spin = own() * tau
  for (let i = 0; i < n; i++) {
    const a = spin + (broad ? i * 2.4 : own() * tau), c = cos(a), s = sin(a)
    const X = x + (own() - 0.5) * (broad ? 0.025 : 0.09), Z = z + (own() - 0.5) * (broad ? 0.025 : 0.2)
    const long = broad ? 0.085 + own() * 0.075 : 0.08 + own() * 0.12
    const rise = broad ? 0.35 + own() * 0.7 : 0.9 + own() * 0.55
    const half = broad ? long * 0.17 : 0.0024 + own() * 0.0012
    const colour = own() < 0.2 ? 0xa39a52 : green
    // Along the leaf: distance out, height, half its width and shade.
    const list = (broad ? [[0, 0.16, 0.5], [0.33, 0.8, 0.84], [0.68, 1, 1.04], [1, 0.04, 1.1]] : [[0, 1, 0.45], [0.5, 0.8, 0.9], [1, 0.1, 1.2]])
      .map(([t, w, k]) => {
        const lift = Math.sin(rise) * t - (broad ? 0.62 : 0.4) * t * t
        const out = long * t * Math.cos(rise * (1 - 0.55 * t))
        return { o: [X + c * out, Math.max(-0.004, long * lift) - (t ? 0 : 0.012), Z + s * out], w: w * half, k }
      })
    for (let q = 1; q < list.length; q++) {
      const [p, e] = [list[q - 1], list[q]]
      const side = (m, g) => [m.o[0] - s * m.w * g, m.o[1] + (broad ? 0.42 * m.w : 0), m.o[2] + c * m.w * g]
      if (!broad) b.face(side(p, -1), side(p, 1), side(e, 1), side(e, -1), colour, 'base', null, [p.k, p.k, e.k, e.k])
      // The two halves of the blade fold up from the midrib.
      else for (const g of [-1, 1]) b.face(p.o, side(p, g), side(e, g), e.o, colour, 'base', null,
        g > 0 ? [p.k * 1.1, p.k, e.k, e.k * 1.12] : [p.k * 0.92, p.k * 0.8, e.k * 0.8, e.k * 0.92])
    }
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
        // Kept to the corner post, clear of the shop window.
        if (kind === 'ivy') {
          const post = w * (0.5 - abs(u)) + 0.12
          ivy(b, { x: pos, z: 0.09, high: len, wide: 0.4, edge: u > 0 ? [-0.3, post] : [-post, 0.3], seed: Math.round(abs(z) * 10) })
        }
        if (kind === 'vine') vine(b, { x: pos, z: 0.09, arms: [[len, -0.42 * w - pos, 0.42 * w - pos]], seed: Math.round(abs(z) * 10) })
        if (kind === 'pot') herbPot(b, pos, land)
        if (kind === 'braid') garland(b, pos, r)
        if (kind === 'cloth') silks(b, pos, r, len)
      }
      against(b, 0, 0.14, 0, 16, r, { long: w * 0.95, out: 0.6 })
    })
    weeds(b, x - s * 0.39, z + s * 0.45 * w, r)
    sweepings(b, land, x - s * 0.9, z + s * 0.41 * w, r, 19)
  }

  // Two open shop doors on Cheap and a bookshop across the close.
  shop(-8, 5, [
    ['lantern', 0.184],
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
    ['pot', 0.46],
  ])

  yield
  shop(-8, -13, [
    ['cloth', 0.29, 3],
  ])
  shop(-8, -19, [
    ['lantern', 0.28],
    ['pot', 0.42],
  ])
  shop(-8, -24, [
    ['cloth', -0.11, 1],
  ])
  yield
  shop(-8, -30, [
    ['lantern', 0.124],
    ['braid', 0.317],
    ['braid', 0.385],
    ['pot', -0.441],
  ])
  shop(8, -25, [
    ['lantern', 0.288],
  ])
  yield
  shop(8, -34, [
    ['lantern', 0.33],
    ['braid', 0.068],
    ['braid', 0.129],
    ['pot', 0.281],
  ])
  shop(8, -40, [
    ['pot', -0.427],
  ])
  shop(-8, -41, [
    ['cloth', 0.26, 0],
  ])

  yield
  shop(8, -14, [
    ['pot', 0.286],
  ])
  shop(8, -8, [
    ['braid', 0.33],
    ['braid', 0.245],
    ['lantern', -0.36],
  ])
  shop(8, 6, [
    ['cloth', 0.314, 1],
  ])
  yield
  shop(8, 12, [
    ['lantern', 0.34],
    ['pot', 0.419],
  ])
  shop(8, 18, [
    ['ivy', 0.462, 2.7],
    ['pot', 0.397],
  ])
  shop(8, 24, [
    ['cloth', -0.264, 4],
    ['lantern', 0.32],
  ])
  shop(8, 34, [])

  yield
  shop(-14.4, -49, [
    ['lantern', 0.283],
  ])
  shop(-14.4, -59, [
    ['ivy', 0.46, 2.8],
    ['pot', 0.414],
  ])
  shop(-14.4, -69, [
    ['cloth', -0.15, 3],
    ['lantern', 0.382],
  ])
  yield
  shop(12.5, -48, [
    ['cloth', 0.251, 1],
  ])
  shop(12.5, -58, [
    ['lantern', 0.31],
    ['pot', 0.4],
  ])
  shop(12.5, -63, [
    ['pot', 0.447],
  ])
  shop(12.5, -73, [
    ['cloth', 0.254, 0],
    ['ivy', -0.46, 2.6],
  ])

  yield
  shop(27, -83, [
    ['vine', 0.45, 2.62],
    ['pot', 0.377],
  ])
  shop(27, -87, [['lantern', 0.34]])
  shop(27, -104, [
    ['lantern', 0.39],
    ['pot', -0.42],
  ])
  shop(27, -109, [
    ['ivy', 0.462, 2.8],
    ['pot', 0.42],
  ])
  yield
  shop(27, -119, [
    ['lantern', 0.348],
  ])
  shop(28.7, -137, [
    ['ivy', 0.46, 2.7],
    ['lantern', -0.36],
  ])
  shop(28.7, -151, [
    ['lantern', 0.293],
    ['pot', 0.39],
  ])

  yield
  // Old ivy climbs the two high returns at the junction, on the gable end,
  // clear of the scaffold and the shop shutters. The shop fronts themselves
  // have little: a shopkeeper would cut it from his window.
  for (const [x, z] of [
    [-8, -30],
    [8, -34],
  ]) {
    const s = Math.sign(x)
    const lot = fronts.filter((q) => abs(q.x - x) < 0.89).sort((a, b) => abs(a.z - z) - abs(b.z - z))[0]
    if (lot && abs(lot.z - z) < 4.8) {
      const end = lot.z + (s * lot.w) / 2
      // From the corner post it spreads over the head of the side window.
      frame(z).local(lot.x + s * 0.45, 0, end, s === 1 ? 0 : PI,
        () => ivy(frame(z), { z: 0.05, high: 3.8, wide: 1.25, lean: 0.75, edge: [-0.36, 4], clear: [[0.42, 0.85, 2.3, 2.2]], seed: 30 + s }))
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
  // Leaves lie thick under the oaks of the churchyard and the close.
  for (const [x, z] of [[18.8, -82.2], [14, -114], [21, -133], [-11, -118]]) {
    for (let i = 0; i < 5; i++) land.spot(x + (r() - 0.5) * 6, z + (r() - 0.5) * 7, 0.62, 0.78, 0.33)
    round(frame(z), x, z, 220, r, { near: 0.5, far: 4 })
  }
  // Elsewhere the wind has gathered a few in the ruts.
  for (const [x, z] of [[-6, -97], [2, -90], [5, -82], [11, -86], [5, -88], [17, -94], [-12, -109],
    [3, -29], [-1, -32], [1, -34], [-4, -36], [3, 6], [5, -6], [-2, 14]]) {
    land.spot(x, z, 0.62, 0.78, 0.33)
    round(frame(z), x, z, 26, r, { near: 0, far: 1.5 })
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
