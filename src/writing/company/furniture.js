// Furniture for the rehearsal stage, and the materials and shaping tools it
// shares with the hand things in props.js. Everything is vertex-coloured, and
// the materials are this module's own: a material shared with another renderer
// breaks when either one is disposed.
import * as T from 'three'
import { Batch, tau } from '../../players/geometry.js'
import { sheet, sweep } from '../../players/sculpt.js'

const { sin, cos, abs, min, max, PI } = Math

let kit
const textures = new Set()
function materials() {
  if (kit) return kit
  const skin = (roughness, metalness = 0, more = {}) =>
    new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness, metalness, ...more })
  return (kit = {
    base: skin(0.94),
    wood: skin(0.62),
    leather: skin(0.55),
    metal: skin(0.36, 0.5),
    glass: skin(0.08, 0.1, { transparent: true, opacity: 0.3, depthWrite: false }),
    // Flames and lit horn give light and take none.
    glow: new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, toneMapped: false }),
  })
}
// A material with a drawing on it, made once and freed with the rest.
export function drawn(key, width, height, draw) {
  const all = materials()
  if (all[key]) return all[key]
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d'), width, height)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  textures.add(map)
  return (all[key] = new T.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.92 }))
}
export function disposeProps() {
  for (const m of Object.values(kit || {})) m.dispose()
  for (const t of textures) t.dispose()
  textures.clear()
  kit = undefined
}

// Small unevenness in the dye and the grain, so that no surface is one flat colour.
function mottle(b, amount) {
  for (const [key, bin] of b.bins) {
    if (key === 'glow' || key === 'glass') continue
    const a = key === 'metal' ? amount * 1.6 : amount
    for (let i = 0; i < bin.pos.length; i += 3) {
      const x = bin.pos[i],
        y = bin.pos[i + 1],
        z = bin.pos[i + 2]
      const k =
        1 + a * (sin(61 * x + 23 * y + 37 * z) * 0.6 + sin(173 * y - 131 * x + 97 * z) * 0.4)
      for (let j = 0; j < 3; j++) bin.color[i + j] *= k
    }
  }
}
// Add the batch to a group. A named part gets a mesh of its own.
export function pour(b, parent, name) {
  mottle(b, 0.09)
  const first = parent.children.length
  b.finish(parent, materials())
  for (const mesh of parent.children.slice(first)) {
    if (mesh.material === kit.glow || mesh.material === kit.glass)
      mesh.castShadow = mesh.receiveShadow = false
    if (name) mesh.name = name
  }
}
export function build(name, make) {
  const group = new T.Group(),
    b = new Batch()
  group.name = name
  make(b, group)
  pour(b, group)
  return group
}

// A turned or moulded shape about an upright axis. Each row of the profile is
// [height, radius, shade, depth radius]. A repeated row makes a sharp edge.
export function turn(b, x, y, z, profile, color, { skin = 'wood', n = 12, depth = 1, deform } = {}) {
  sheet(
    b,
    n,
    profile.length - 1,
    (u, v, i, j) => {
      const a = u * tau
      const [h, r, light = 1, rz = r * depth] = profile[j]
      const p = [x + r * sin(a), y + h, z + rz * cos(a), light]
      return deform ? deform(p, a, j) : p
    },
    color,
    { wrap: true, material: skin },
  )
}
// Flat faces with crisp edges, fanned from the first corner.
export function poly(b, points, color, skin = 'base') {
  const pos = []
  for (let i = 1; i < points.length - 1; i++) pos.push(...points[0], ...points[i], ...points[i + 1])
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2))
  g.computeVertexNormals()
  b.add(g, 0, 0, 0, 1, 1, 1, color, null, skin)
  g.dispose()
}
// A round cord, wire or stalk through [x, y, z] points, each with its own
// radius if it has a fourth number. sweep() only fills the plain bin, so it
// works in a batch of its own and is moved across.
export function cord(b, points, r, color, skin = 'base', sides = 5) {
  const own = new Batch()
  sweep(
    own,
    points.map((p) => [p[0], p[1], p[2], p[3] ?? r]),
    color,
    sides,
  )
  if (skin !== 'base') {
    own.bins.set(skin, own.bins.get('base'))
    own.bins.delete('base')
  }
  stamp(b, own, b.frame)
}
export function hoop(b, x, y, z, r, thick, color, skin = 'metal', rotation, n = 20, sides = 6) {
  const g = new T.TorusGeometry(r, thick, sides, n)
  b.add(g, x, y, z, 1, 1, 1, color, rotation, skin)
  g.dispose()
}
export function orb(b, x, y, z, w, h, d, color, skin = 'base', n = 10) {
  const g = new T.SphereGeometry(0.5, n, max(4, n >> 1))
  b.add(g, x, y, z, w, h, d, color, null, skin)
  g.dispose()
}

// Cloth hanging in folds from a straight line a to b, given as [x, z].
export function drape(b, a, c, top, bottom, color, { folds = 6, deep = 0.035, shift = 0, squeeze } = {}) {
  const [x0, z0] = a,
    [x1, z1] = c
  const length = Math.hypot(x1 - x0, z1 - z0)
  const nx = -(z1 - z0) / length,
    nz = (x1 - x0) / length
  sheet(
    b,
    folds * 6,
    8,
    (u, v) => {
      const down = 1 - v
      const at = squeeze ? squeeze(u, v) : u
      const wave = sin(at * folds * tau + shift + 0.7 * sin(down * 3 + at * 9))
      const out = wave * deep * (0.45 + 0.55 * down)
      return [
        x0 + (x1 - x0) * at + nx * out,
        bottom + (top - bottom) * v + 0.008 * down ** 8 * cos(at * folds * tau * 0.5 + shift),
        z0 + (z1 - z0) * at + nz * out,
        0.78 + 0.27 * wave * (nz >= 0 ? 1 : -1),
      ]
    },
    color,
  )
}
// Threads hanging along a path of [x, y, z] points.
export function fringe(b, path, length, color, pitch = 0.016) {
  for (let s = 1; s < path.length; s++) {
    const p = path[s - 1],
      q = path[s]
    const n = max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) / pitch))
    for (let i = 0; i < n; i++) {
      const at = (t) => [0, 1, 2].map((k) => p[k] + (q[k] - p[k]) * t)
      const l = at((i + 0.08) / n),
        r = at((i + 0.86) / n),
        m = at((i + 0.47) / n)
      m[1] -= length * (1 + 0.16 * sin(i * 7.3 + s * 3))
      poly(b, [l, m, r], color)
    }
  }
}

const oak = 0x80522c,
  oakDark = 0x533219,
  oakPale = 0x9a6a3b,
  madder = 0x8a2a22,
  tawny = 0x9a5a26,
  linen = 0xd9cbaa,
  gilt = 0xb98d3d,
  iron = 0x3b3634

// A leg turned between two square blocks left for the joints. `lean` is how
// far the foot stands out from the head.
function leg(b, x, z, height, r, lean = [0, 0]) {
  const [lx, lz] = lean
  const at = (h) => [x + lx * (1 - h / height), z + lz * (1 - h / height)]
  const block = (from, to) => {
    const [cx, cz] = at((from + to) / 2)
    b.box(cx, (from + to) / 2, cz, r * 2, to - from, r * 2, oak, null, 'wood')
  }
  block(0.035, 0.15)
  block(height - 0.11, height)
  const span = height - 0.26
  const shape = [
    [0, 0.85], [0.04, 1.06, 1.1], [0.09, 0.62, 0.55], [0.16, 0.7], [0.3, 1.05, 1.05],
    [0.45, 1.12], [0.7, 0.72, 0.9], [0.86, 0.58, 0.75], [0.91, 1.02, 1.15], [0.96, 0.6, 0.55], [1, 0.85],
  ]
  sheet(
    b,
    10,
    shape.length - 1,
    (u, v, i, j) => {
      const [t, k, light = 1] = shape[j]
      const h = 0.15 + span * t,
        [cx, cz] = at(h)
      return [cx + r * k * sin(u * tau), h, cz + r * k * cos(u * tau), light]
    },
    oak,
    { wrap: true, material: 'wood' },
  )
  const [fx, fz] = at(0.018)
  turn(b, fx, 0, fz, [[0, r * 0.7], [0.012, r, 1.1], [0.036, r * 0.66, 0.6]], oak, { n: 10 })
}
function board(b, x, y, z, w, h, d, color = oakPale) {
  b.box(x, y, z, w, h, d, color, null, 'wood')
}

function stool(b) {
  for (const x of [-1, 1])
    for (const z of [-1, 1]) leg(b, x * 0.145, z * 0.085, 0.425, 0.027, [x * 0.025, z * 0.02])
  for (const z of [-1, 1]) {
    board(b, 0, 0.385, z * 0.092, 0.29, 0.065, 0.022, oak)
    board(b, 0, 0.093, z * 0.102, 0.31, 0.04, 0.022, oak)
    board(b, 0, 0.358, z * 0.098, 0.25, 0.008, 0.012, oakDark)
  }
  for (const x of [-1, 1]) {
    board(b, x * 0.153, 0.385, 0, 0.022, 0.065, 0.17, oak)
    board(b, x * 0.166, 0.093, 0, 0.022, 0.04, 0.19, oak)
  }
  board(b, 0, 0.424, 0, 0.38, 0.016, 0.245, oakDark)
  board(b, 0, 0.446, 0, 0.42, 0.028, 0.28)
}

function bench(b) {
  board(b, 0, 0.438, 0, 1.1, 0.044, 0.27)
  board(b, 0, 0.408, 0, 1.02, 0.018, 0.22, oakDark)
  for (const x of [-1, 1])
    for (const z of [-1, 1]) leg(b, x * 0.47, z * 0.075, 0.415, 0.027, [x * 0.02, z * 0.035])
  for (const z of [-1, 1]) board(b, 0, 0.375, z * 0.085, 0.9, 0.06, 0.022, oak)
  for (const x of [-1, 1]) board(b, x * 0.48, 0.095, 0, 0.024, 0.04, 0.2, oak)
  board(b, 0, 0.095, 0, 0.94, 0.035, 0.026, oak)
}

function chest(b) {
  board(b, 0, 0.27, 0, 0.89, 0.37, 0.39, oakDark)
  for (const x of [-1, 1])
    for (const z of [-1, 1]) board(b, x * 0.43, 0.228, z * 0.19, 0.075, 0.456, 0.055, oak)
  for (const z of [-1, 1]) {
    for (const y of [0.11, 0.425]) board(b, 0, y, z * 0.2, 0.8, 0.06, 0.028, oak)
    for (const x of [-0.14, 0.14]) board(b, x, 0.267, z * 0.2, 0.05, 0.27, 0.028, oak)
    for (const x of [-0.275, 0, 0.275]) {
      board(b, x, 0.267, z * 0.197, 0.19, 0.22, 0.012, oakPale)
      // A carved lozenge in each panel.
      const f = z * 0.2045
      const tip = [x, 0.267, z * 0.215]
      const ring = [[x, 0.362, f], [x + 0.065, 0.267, f], [x, 0.172, f], [x - 0.065, 0.267, f]]
      ring.forEach((p, i) => {
        const face = [p, ring[(i + 1) % 4], tip]
        poly(b, z > 0 ? face.reverse() : face, i % 2 ? oak : oakPale, 'wood')
      })
    }
  }
  for (const x of [-1, 1]) {
    for (const y of [0.11, 0.425]) board(b, x * 0.45, y, 0, 0.026, 0.06, 0.34, oak)
    board(b, x * 0.443, 0.267, 0, 0.012, 0.25, 0.32, oakPale)
  }
  board(b, 0, 0.464, 0, 0.93, 0.016, 0.43, oakDark)
  board(b, 0, 0.486, 0, 0.95, 0.028, 0.45)
  b.box(0, 0.395, 0.22, 0.1, 0.1, 0.008, iron, null, 'metal')
  b.box(0, 0.45, 0.228, 0.035, 0.07, 0.006, iron, null, 'metal')
  b.box(0, 0.38, 0.2255, 0.012, 0.026, 0.004, 0x0c0908)
  for (const x of [-0.04, 0.04])
    for (const y of [0.36, 0.43]) orb(b, x, y, 0.225, 0.012, 0.012, 0.008, 0x6a615a, 'metal', 6)
}

function chair(b) {
  // The step is painted boards, a gilt line round a red field.
  board(b, 0, 0.061, 0, 1.1, 0.122, 1.0, 0x5d2019)
  board(b, 0, 0.129, 0, 1.085, 0.014, 0.985, 0x6e2a1f)
  board(b, 0, 0.138, 0, 0.93, 0.004, 0.83, gilt)
  board(b, 0, 0.1385, 0, 0.89, 0.005, 0.79, 0x5a2a1c)
  for (const z of [-0.501, 0.501]) {
    board(b, 0, 0.105, z, 1.08, 0.018, 0.006, gilt)
    for (let i = -4; i <= 4; i++)
      poly(b, [[i * 0.115, 0.084, z], [i * 0.115 - 0.033, 0.052, z], [i * 0.115, 0.02, z], [i * 0.115 + 0.033, 0.052, z]], tawny)
  }
  b.local(0, 0.14, -0.1, 0, () => {
    for (const x of [-1, 1]) {
      leg(b, x * 0.3, 0.23, 0.44, 0.038)
      board(b, x * 0.3, 0.71, -0.23, 0.065, 1.42, 0.065, oak)
      board(b, x * 0.3, 0.57, 0.23, 0.05, 0.26, 0.05, oak)
      // The arm sweeps down to a scroll.
      cord(
        b,
        [[x * 0.3, 0.72, -0.21], [x * 0.305, 0.685, -0.06], [x * 0.31, 0.68, 0.1], [x * 0.31, 0.71, 0.23], [x * 0.31, 0.7, 0.29, 0.024]],
        0.032,
        oakPale,
        'wood',
        8,
      )
      orb(b, x * 0.31, 0.695, 0.29, 0.07, 0.07, 0.055, oakPale, 'wood')
      turn(b, x * 0.3, 1.42, -0.23, [[0, 0.036], [0.012, 0.042, 1.2], [0.028, 0.018, 0.7], [0.052, 0.034], [0.08, 0.028], [0.105, 0.008], [0.13, 0]], gilt, { skin: 'metal' })
      board(b, x * 0.3, 0.1, 0, 0.035, 0.045, 0.43, oak)
    }
    board(b, 0, 0.1, 0.02, 0.57, 0.04, 0.035, oak)
    board(b, 0, 0.39, 0.23, 0.57, 0.08, 0.035, oak)
    board(b, 0, 0.39, -0.23, 0.57, 0.08, 0.035, oak)
    for (const x of [-1, 1]) board(b, x * 0.3, 0.39, 0, 0.035, 0.08, 0.43, oak)
    board(b, 0, 0.435, 0, 0.62, 0.03, 0.5, oakDark)
    turn(b, 0, 0.45, 0.005, [[0, 0.33, 0.7, 0.265], [0.022, 0.34, 1, 0.272], [0.038, 0.29, 1.08, 0.23], [0.044, 0, 1.1, 0]], madder, { skin: 'base', n: 24, deform: square })
    fringe(b, [[-0.3, 0.447, 0.262], [0.3, 0.447, 0.262]], 0.075, gilt)
    for (const x of [-0.31, 0.31]) fringe(b, [[x, 0.447, -0.2], [x, 0.447, 0.262]], 0.065, gilt)
    for (let i = -5; i <= 5; i++) nail(b, i * 0.054, 0.456, 0.277)
    // Back: a cloth panel between two rails, under a carved cresting.
    board(b, 0, 0.66, -0.235, 0.54, 0.05, 0.04, oak)
    board(b, 0, 1.31, -0.235, 0.54, 0.075, 0.04, oak)
    board(b, 0, 0.985, -0.245, 0.5, 0.6, 0.018, oakDark)
    b.box(0, 0.985, -0.228, 0.47, 0.58, 0.022, madder)
    for (let i = -4; i <= 4; i++)
      for (const y of [0.715, 1.255]) nail(b, i * 0.055, y, -0.215)
    for (let j = -4; j <= 4; j++)
      for (const x of [-0.215, 0.215]) nail(b, x, 0.985 + j * 0.06, -0.215)
    fringe(b, [[-0.23, 0.69, -0.214], [0.23, 0.69, -0.214]], 0.055, gilt)
    // A worked rose: two rows of five rounded petals.
    for (const [r, color, turned, z] of [[0.125, 0xd2a048, 0, -0.215], [0.075, 0xecc474, PI / 5, -0.214]])
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * tau + turned
        const at = (k, d) => [r * k * sin(a + d), 1 + r * k * cos(a + d), z]
        poly(b, [[0, 1, z], at(0.72, 0.62), at(0.96, 0.34), at(0.9, 0), at(0.96, -0.34), at(0.72, -0.62)], color, 'leather')
      }
    orb(b, 0, 1.0, -0.212, 0.05, 0.05, 0.02, 0x6d1d17)
    const crest = [[-0.27, 1.345], [-0.19, 1.39], [-0.12, 1.38], [-0.075, 1.45], [0, 1.49], [0.075, 1.45], [0.12, 1.38], [0.19, 1.39], [0.27, 1.345]]
    for (const z of [-0.222, -0.25])
      {
      const face = crest.map(([x, y]) => [x, y, z])
      poly(b, z > -0.23 ? face.reverse() : face, oakPale, 'wood')
    }
    cord(b, crest.map(([x, y]) => [x, y, -0.236]), 0.016, gilt, 'metal', 6)
    orb(b, 0, 1.415, -0.215, 0.065, 0.065, 0.025, gilt, 'metal')
  })
}
const nail = (b, x, y, z) => orb(b, x, y, z, 0.019, 0.019, 0.012, 0xd9ac52, 'metal', 6)
// Push a round section out towards a rectangle, for cushions.
function square(p, a) {
  const k = 1 / max(abs(sin(a)), abs(cos(a))) ** 0.75
  p[0] *= k
  p[2] = 0.005 + (p[2] - 0.005) * k
  return p
}

function table(b) {
  for (const x of [-1, 1])
    for (const z of [-1, 1]) leg(b, x * 0.49, z * 0.23, 0.72, 0.042)
  for (const z of [-1, 1]) board(b, 0, 0.66, z * 0.23, 0.92, 0.1, 0.03, oak)
  for (const x of [-1, 1]) {
    board(b, x * 0.49, 0.66, 0, 0.03, 0.1, 0.4, oak)
    board(b, x * 0.49, 0.092, 0, 0.035, 0.05, 0.4, oak)
  }
  board(b, 0, 0.092, 0, 0.95, 0.045, 0.04, oak)
  board(b, 0, 0.74, 0, 1.15, 0.04, 0.62)
  carpet(b)
}
// A "carpet" for a table: knotted wool with a bordered field.
function carpet(b) {
  const W = 0.578,
    D = 0.314,
    fall = 0.3
  const field = 0x7c241d,
    blue = 0x2f3b4a,
    ochre = 0xb08138,
    cream = 0xc6b07f
  // Bands of the border, from the outer hem inwards.
  const bands = [[0.028, ochre], [0.012, blue], [0.06, cream], [0.012, blue], [0.03, ochre]]
  // The top, with its own border and three medallions.
  const flat = (x0, z0, x1, z1, y, c) => poly(b, [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], c)
  flat(-W, -D, W, D, 0.765, field)
  let inset = 0.018
  for (const [w, c, lift] of [[0.014, ochre, 1], [0.04, blue, 2], [0.012, cream, 3]]) {
    const x = W - inset,
      z = D - inset,
      y = 0.765 + lift * 0.0005
    flat(-x, z - w, x, z, y, c)
    flat(-x, -z, x, -z + w, y, c)
    flat(-x, -z + w, -x + w, z - w, y, c)
    flat(x - w, -z + w, x, z - w, y, c)
    inset += w
  }
  for (const [x, r] of [[0, 0.14], [-0.31, 0.085], [0.31, 0.085]])
    for (const [k, c, y] of [[1, blue, 0.7675], [0.68, ochre, 0.768], [0.34, field, 0.7685]])
      poly(b, [[x, y, r * k], [x + r * k, y, 0], [x, y, -r * k], [x - r * k, y, 0]], c)
  // The fall, one continuous cloth round the four sides.
  const corners = [[-W, D], [W, D], [W, -D], [-W, -D], [-W, D]]
  for (let s = 0; s < 4; s++) {
    const [x0, z0] = corners[s],
      [x1, z1] = corners[s + 1]
    const length = Math.hypot(x1 - x0, z1 - z0),
      nx = -(z1 - z0) / length,
      nz = (x1 - x0) / length
    const n = Math.round(length / 0.045)
    const point = (u, h) => {
      const t = h / fall
      const end = 2 * u - 1
      const corner = abs(end) ** 7
      const wave = sin(u * length * 22 + s * 2)
      const out = 0.004 + t * (0.014 * wave + 0.012 + 0.05 * corner)
      const slide = Math.sign(end) * corner * 0.05 * t
      return [
        x0 + (x1 - x0) * u + nx * out + ((x1 - x0) / length) * slide,
        0.765 - h - 0.004 * t * wave,
        z0 + (z1 - z0) * u + nz * out + ((z1 - z0) / length) * slide,
        0.9 + 0.13 * wave * t,
      ]
    }
    const strip = (from, to, color, rows = 1) =>
      sheet(b, n, rows, (u, v) => point(u, to - (to - from) * v), color)
    let h = fall
    for (const [w, c] of bands) {
      strip(h - w, h, c)
      h -= w
    }
    strip(0.02, h, field, 3)
    strip(0, 0.02, ochre)
    // Lozenges worked along the broad band.
    const count = Math.round(length / 0.085)
    for (let i = 0; i < count; i++) {
      const u = (i + 0.5) / count,
        du = 0.026 / length,
        mid = fall - 0.07
      const lift = ([x, y, z]) => [x + nx * 0.0025, y, z + nz * 0.0025]
      poly(b, [point(u, mid - 0.025), point(u - du, mid), point(u, mid + 0.025), point(u + du, mid)].map(lift), i % 2 ? field : blue)
    }
    const hem = []
    for (let i = 0; i <= n; i++) hem.push(point(i / n, fall).slice(0, 3))
    for (let i = 1; i < hem.length; i++) fringe(b, [hem[i - 1], hem[i]], 0.055, cream, 0.014)
  }
}

function bed(b) {
  const L = 0.93,
    D = 0.48,
    top = 1.83
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      b.box(x * L, 0.3, z * D, 0.09, 0.6, 0.09, oak, null, 'wood')
      turn(b, x * L, 0.6, z * D, [[0, 0.046], [0.03, 0.052, 1.15], [0.07, 0.027, 0.6], [0.2, 0.046], [0.34, 0.03], [0.4, 0.026], [1.12, 0.022], [1.16, 0.038, 1.1], [1.24, 0.03]], oak, { n: 10 })
      turn(b, x * L, 1.92, z * D, [[0, 0.03], [0.02, 0.045, 1.2], [0.05, 0.02], [0.08, 0]], gilt, { skin: 'metal', n: 10 })
    }
  for (const z of [-1, 1]) {
    board(b, 0, 0.36, z * D, 1.86, 0.11, 0.05, oak)
    board(b, 0, 1.88, z * D, 1.95, 0.075, 0.07, oakPale)
  }
  for (const x of [-1, 1]) {
    board(b, x * L, 0.36, 0, 0.05, 0.11, 0.9, oak)
    board(b, x * L, 1.88, 0, 0.07, 0.075, 0.96, oakPale)
  }
  board(b, 0, 1.915, 0, 1.9, 0.015, 0.99, oakDark)
  // Headboard, mattress, coverlet and pillow.
  board(b, -L, 0.72, 0, 0.035, 0.56, 0.88, oakPale)
  b.box(0, 0.48, 0, 1.8, 0.13, 0.9, linen)
  b.box(0.2, 0.556, 0, 1.4, 0.05, 0.92, 0x6f2a22)
  b.box(-0.45, 0.583, 0, 0.12, 0.022, 0.921, 0xe7dbbc)
  turn(b, -0.69, 0.56, 0.12, [[0, 0.1, 0.75, 0.24], [0.04, 0.17, 0.95, 0.33], [0.1, 0.15, 1.08, 0.3], [0.135, 0, 1.1, 0]], 0xeee4ca, { skin: 'base', n: 18 })
  // Curtains, drawn all round but for the gap at the head.
  const hang = (a, c, folds, shift) =>
    drape(b, a, c, top, 0.17, tawny, { folds, deep: 0.032, shift })
  const front = D + 0.005
  hang([-L + 0.03, front], [-0.73, front], 2, 1)
  // The free edge is pulled back as it falls.
  drape(b, [-0.39, front], [L - 0.03, front], top, 0.17, tawny, {
    folds: 9,
    deep: 0.032,
    squeeze: (u, v) => u + 0.035 * sin(PI * (1 - v)) * (1 - u) ** 3,
  })
  hang([L - 0.03, -D], [-L + 0.03, -D], 12, 0)
  hang([L, D - 0.03], [L, -D + 0.03], 6, 2)
  hang([-L, -D + 0.03], [-L, D - 0.03], 6, 3)
  // Rings' tape and the valance.
  const ring = [[-L - 0.045, D + 0.045], [L + 0.045, D + 0.045], [L + 0.045, -D - 0.045], [-L - 0.045, -D - 0.045], [-L - 0.045, D + 0.045]]
  for (let s = 0; s < 4; s++) {
    const [x0, z0] = ring[s],
      [x1, z1] = ring[s + 1]
    const nx = Math.sign(z0 - z1),
      nz = Math.sign(x1 - x0)
    const count = Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.16)
    for (let i = 0; i < count; i++) {
      const at = (t, y, o = 0) => [x0 + ((x1 - x0) * (i + t)) / count + nx * o, y, z0 + ((z1 - z0) * (i + t)) / count + nz * o]
      // Scalloped tabs, alternately red and tawny.
      poly(b, [at(0, 1.875), at(0, 1.73), at(0.2, 1.69), at(0.5, 1.672), at(0.8, 1.69), at(1, 1.73), at(1, 1.875)], i % 2 ? madder : 0x751f1b)
      orb(b, ...at(0.5, 1.765, 0.006), 0.05, 0.065, 0.012, gilt, 'metal', 6)
      fringe(b, [at(0, 1.73, 0.002), at(0.2, 1.69, 0.002), at(0.5, 1.672, 0.002), at(0.8, 1.69, 0.002), at(1, 1.73, 0.002)], 0.05, gilt, 0.02)
    }
    cord(b, [[x0, 1.862, z0], [x1, 1.862, z1]], 0.01, gilt, 'metal', 5)
  }
}

export function glove(b, x, y, z, angle, color) {
  const g = new Batch()
  {
    const b = g
    turn(b, 0, 0, 0, [[0, 0.036, 0.8, 0.04], [0.008, 0.04, 1, 0.043], [0.016, 0.026, 1, 0.029], [0.019, 0, 1, 0]], color, { skin: 'leather', n: 10 })
    for (let i = 0; i < 4; i++) {
      const fx = -0.026 + i * 0.0172
      const l = [0.052, 0.068, 0.064, 0.046][i]
      cord(b, [[fx, 0.01, -0.03], [fx * 1.12, 0.009, -0.03 - l * 0.6], [fx * 1.22, 0.008, -0.03 - l, 0.006]], 0.0085, color, 'leather', 6)
    }
    cord(b, [[0.026, 0.01, -0.004], [0.052, 0.01, -0.025], [0.064, 0.008, -0.05, 0.007]], 0.011, color, 'leather', 6)
    // The deep gauntlet cuff, embroidered at its edge.
    poly(b, [[-0.058, 0.006, 0.095], [0.058, 0.006, 0.095], [0.033, 0.012, 0.028], [-0.033, 0.012, 0.028]], color, 'leather')
    cord(b, [[-0.056, 0.008, 0.092], [0, 0.014, 0.1], [0.056, 0.008, 0.092]], 0.005, gilt, 'metal', 5)
  }
  const m = new T.Matrix4().makeRotationY(angle).scale(new T.Vector3(1.3, 1.3, 1.3))
  stamp(b, g, m.setPosition(x, y, z))
}
// A felt hat standing on its brim, crown upwards, brim at y = 0.
export function felt(b, color, band, brim = 0.135) {
  turn(b, 0, 0, 0, [[0.006, 0.078, 0.45], [-0.004, brim * 0.8, 0.6], [-0.006, brim, 0.8], [0.002, brim, 1.05], [0.006, brim * 0.8], [0.012, 0.082, 0.7]], color, { skin: 'base', n: 28 })
  turn(b, 0, 0, 0, [[0.004, 0.08], [0.055, 0.077], [0.1, 0.069], [0.122, 0.056, 1.05], [0.132, 0.034, 1.1], [0.134, 0, 1.1]], color, { skin: 'base', n: 24 })
  turn(b, 0, 0, 0, [[0.012, 0.0845], [0.016, 0.086, 1.2], [0.036, 0.0845], [0.04, 0.0815]], band, { skin: 'leather', n: 24 })
}

function stall(b) {
  for (const x of [-0.45, 0.45]) {
    board(b, x, 0.73, 0, 0.07, 0.07, 0.56, oak)
    for (const z of [-0.22, 0.22])
      for (const k of [-1, 1])
        b.rod([x + k * 0.13, 0.015, z * 1.18], [x + k * 0.02, 0.73, z], 0.022, oakDark, 6)
    for (const z of [-0.245, 0.245]) board(b, x, 0.25, z, 0.2, 0.035, 0.025, oak)
    board(b, x, 0.25, 0, 0.03, 0.035, 0.49, oak)
  }
  board(b, 0, 0.778, 0, 1.3, 0.03, 0.62)
  // Striped cloth over the board and hanging in front and behind.
  const red = 0x93372a
  const stripes = 17
  for (let i = 0; i < stripes; i++) {
    const c = i % 2 ? linen : red
    const x0 = -0.66 + (1.32 * i) / stripes,
      x1 = -0.66 + (1.32 * (i + 1)) / stripes
    sheet(b, 4, 12, (u, v) => {
      const x = x0 + (x1 - x0) * u
      const wave = sin(x * 26)
      const s = v * 0.93
      // Up the front, across the top and a little way down the back.
      if (s < 0.24) {
        const t = 1 - s / 0.24
        return [x, 0.797 - t * (0.24 + 0.008 * cos(x * 43)), 0.315 + t * (0.014 + 0.022 * wave), 0.9 + 0.15 * wave * t]
      }
      if (s < 0.855) return [x, 0.797, 0.315 - (s - 0.24), 1]
      return [x, 0.797 - (s - 0.855) * 1.6, -0.315 - 0.004, 0.85]
    }, c)
  }
  // Gloves in pairs.
  glove(b, -0.48, 0.8, 0.08, 0.15, 0xc49a66)
  glove(b, -0.31, 0.809, 0.05, -0.3, 0xc49a66)
  glove(b, -0.46, 0.8, -0.16, 1.4, 0x5a2f1c)
  // Laces and points, tipped with metal, in loose bundles.
  const colors = [0x8a2a22, 0x2e3f4d, 0xc08a2f, 0x3f4a2c, 0xe4d8ba, 0x2b2320]
  colors.forEach((c, i) => {
    const x = -0.14 + i * 0.045
    for (const k of [-1, 0, 1]) {
      const at = x + k * 0.008
      const pts = [[at, 0.806, 0.22 - 0.006 * k], [at + 0.012, 0.81, 0.13], [x - 0.004, 0.814, 0.06], [at - 0.012, 0.808, -0.02], [at + 0.004, 0.806, -0.07]]
      cord(b, pts, 0.0045, c, 'base', 4)
      for (const p of [pts[0], pts[4]]) orb(b, ...p, 0.012, 0.012, 0.028, 0xc9b280, 'metal', 6)
    }
    b.box(x - 0.004, 0.815, 0.06, 0.034, 0.012, 0.014, 0x54301c)
  })
  // A small looking-glass on its stand.
  b.local(0.24, 0.797, 0.02, -0.25, () => {
    turn(b, 0, 0, 0, [[0, 0.05], [0.012, 0.045, 1.1], [0.02, 0.012], [0.05, 0.01], [0.06, 0.018]], oakPale)
    hoop(b, 0, 0.14, 0, 0.078, 0.013, oakPale, 'wood')
    turn(b, 0, 0.065, 0, [[0, 0.012], [0.012, 0.006]], gilt, { skin: 'metal', n: 8 })
    const disc = []
    for (let i = 0; i < 20; i++) disc.push([0.074 * cos((i / 20) * tau), 0.14 + 0.074 * sin((i / 20) * tau), 0.002])
    poly(b, disc, 0xb9c6c4, 'metal')
    poly(b, [[-0.045, 0.15, 0.0028], [-0.025, 0.128, 0.0028], [0.022, 0.18, 0.0028], [0.004, 0.19, 0.0028]], 0xe8efe9, 'metal')
  })
  // A paper of pins and a few coloured ribbon rolls.
  for (let i = 0; i < 3; i++) {
    const x = 0.44 + i * 0.075,
      c = colors[[0, 2, 1][i]]
    b.cyl(x, 0.822, 0.18, 0.034, 0.034, 0.045, c, 14)
    b.cyl(x, 0.846, 0.18, 0.012, 0.012, 0.004, oakPale, 8, null, 'wood')
  }
  glove(b, 0.5, 0.8, -0.08, -1.2, 0xd6bf96)
  // Two posts and a rail with hats on pegs.
  for (const x of [-0.6, 0.6]) {
    board(b, x, 0.73, -0.345, 0.045, 1.46, 0.045, oak)
    orb(b, x, 1.475, -0.345, 0.06, 0.06, 0.06, oak, 'wood')
  }
  board(b, 0, 1.27, -0.345, 1.2, 0.09, 0.025, oakPale)
  for (const [x, c, band, tip] of [[-0.3, 0x3a302a, madder, 0.12], [0.3, 0x8a5a30, 0x2b2320, -0.1]]) {
    b.rod([x, 1.27, -0.34], [x, 1.31, -0.24], 0.012, oakDark, 6)
    const g = new Batch()
    felt(g, c, band)
    stamp(b, g, new T.Matrix4().makeRotationFromEuler(new T.Euler(1.25, 0, tip)).setPosition(x, 1.24, -0.285))
  }
}
// Put one batch into another, turned and moved.
export function stamp(into, from, matrix) {
  const normal = new T.Matrix3().getNormalMatrix(matrix),
    v = new T.Vector3()
  for (const [key, a] of from.bins) {
    if (!into.bins.has(key))
      into.bins.set(key, { pos: [], norm: [], color: [], uv: [], index: [], kind: [], shade: [] })
    const b = into.bins.get(key),
      offset = b.pos.length / 3
    for (let i = 0; i < a.pos.length; i += 3) {
      v.fromArray(a.pos, i).applyMatrix4(matrix)
      b.pos.push(v.x, v.y, v.z)
      v.fromArray(a.norm, i).applyMatrix3(normal).normalize()
      b.norm.push(v.x, v.y, v.z)
    }
    for (const list of ['color', 'uv', 'kind', 'shade']) for (const n of a[list]) b[list].push(n)
    for (const i of a.index) b.index.push(i + offset)
  }
}

const makers = { stool, chair, table, bed, bench, stall, chest }
export const furniture = {
  stool: { name: 'a stool', seat: [0, 0.46, 0], r: 0.24 },
  chair: { name: 'a chair of state', seat: [0, 0.634, -0.09], r: 0.75 },
  table: { name: 'a table', top: 0.77, r: 0.62 },
  bed: { name: 'a bed', r: 1.0 },
  bench: { name: 'a form', seat: [0, 0.46, 0], r: 0.56 },
  stall: { name: 'a stall', top: 0.8, r: 0.75 },
  chest: { name: 'a chest', seat: [0, 0.5, 0], r: 0.5 },
}
export function makeFurniture(id) {
  return build(furniture[id].name, makers[id])
}
