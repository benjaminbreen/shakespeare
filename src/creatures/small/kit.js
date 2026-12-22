// What the small creatures are built from. Everything is a grid wrapped or
// laid out from a function of two numbers, so a silhouette is as smooth as
// the grid is fine. Points go into a plumage.js Skin, so the birds' parts
// (sweep, patch, feather) can be used beside these, and everything is drawn
// by the animals' coat material. Metres, +z the way the creature faces.
import * as T from 'three'
import { Skin } from '../plumage.js'
import { coatMaterial, naps } from '../coat.js'

const { sin, cos, PI, max, min, abs, floor, hypot, sqrt } = Math
export const tau = PI * 2
export const clamp = (v, a = 0, b = 1) => max(a, min(b, v))
export const lerp = (a, b, t) => a + (b - a) * t
export const ease = (a, b, x) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export const mix = (a, b, t) => new T.Color(a).lerp(new T.Color(b), clamp(t))
// A steady chance value from any number, for flecks and mottling.
export const chance = (n) => {
  const v = sin(n * 127.1 + 311.7) * 43758.5453
  return v - floor(v)
}
// Smooth noise in space, 0 to 1, about one lump in each unit.
export function lumps(x, y, z) {
  const i = floor(x), j = floor(y), k = floor(z)
  const s = (t) => t * t * (3 - 2 * t)
  const u = s(x - i), v = s(y - j), w = s(z - k)
  const at = (a, b, c) => chance(a + 57 * b + 113 * c)
  return lerp(
    lerp(lerp(at(i, j, k), at(i + 1, j, k), u), lerp(at(i, j + 1, k), at(i + 1, j + 1, k), u), v),
    lerp(lerp(at(i, j, k + 1), at(i + 1, j, k + 1), u), lerp(at(i, j + 1, k + 1), at(i + 1, j + 1, k + 1), u), v),
    w,
  )
}
export const V = (x, y, z) => new T.Vector3(x, y, z)

// A skin that knows which bone each of its points hangs from. Bone 0 is the
// creature itself. `grain` scales the coat pattern: larger is finer.
export class Model {
  constructor(grain = 1) {
    this.skin = new Skin()
    this.bones = [['root', [0, 0, 0], null]]
    this.ties = []
    this.skin.grain = grain
  }
  bone(name, pivot, parent = 'root') {
    this.bones.push([name, pivot, parent])
    return this.bones.length - 1
  }
  index(name) {
    return this.bones.findIndex((b) => b[0] === name)
  }
  // Everything `draw` adds hangs from one bone, or as `tie(point)` says:
  // a list of [bone, weight].
  on(bone, draw) {
    const from = this.skin.count
    draw(this.skin)
    const id = typeof bone === 'string' ? this.index(bone) : bone
    for (let i = from; i < this.skin.count; i++)
      this.ties[i] = typeof id === 'function' ? id(this.skin.pos.slice(i * 3, i * 3 + 3), this.skin.s[i]) : [[id, 1]]
    return this
  }
  geometry() {
    const k = this.skin, n = k.count
    const g = new T.BufferGeometry()
    const set = (name, data, size) => g.setAttribute(name, new T.Float32BufferAttribute(data, size))
    set('position', k.pos, 3)
    set('normal', k.norm, 3)
    set('color', k.color, 3)
    set('coat', k.coat, 3)
    set('nap', k.nap, 4)
    const flow = new Float32Array(n * 4)
    for (let i = 0; i < n; i++) flow.set([k.flow[i * 3], k.flow[i * 3 + 1], k.flow[i * 3 + 2], 1], i * 4)
    set('flow', flow, 4)
    const bone = new Uint16Array(n * 4), weight = new Float32Array(n * 4)
    for (let i = 0; i < n; i++)
      (this.ties[i] || [[0, 1]]).slice(0, 4).forEach(([b, w], j) => {
        bone[i * 4 + j] = b
        weight[i * 4 + j] = w
      })
    g.setAttribute('skinIndex', new T.BufferAttribute(bone, 4))
    g.setAttribute('skinWeight', new T.BufferAttribute(weight, 4))
    g.setIndex(k.index)
    g.computeBoundingSphere()
    return g
  }
  // What is kept once: the geometry and where its bones are.
  done() {
    return { geometry: this.geometry(), bones: this.bones }
  }
}

// The animals' coat, with its relief made shallow. The depths in coat.js suit
// a horse seen from a few metres; from arm's length on something a few
// centimetres long they turn hair and feathers into black speckle.
let shared = null
export function coat() {
  if (shared) return shared
  shared = coatMaterial({ marked: false })
  const dress = shared.onBeforeCompile
  shared.onBeforeCompile = (s) => {
    dress(s)
    s.fragmentShader = s.fragmentShader.replace(/float deep=([^;]*);/, 'float deep=.1*($1);').replace('float shade=1.-.20*under', 'float shade=1.-.10*under')
  }
  shared.customProgramCacheKey = () => 'animal-coat-small'
  return shared
}

// One creature on stage, from what done() kept.
export function skinned({ geometry, bones }, material = coat()) {
  const mesh = new T.SkinnedMesh(geometry, material)
  const made = bones.map(([name]) => Object.assign(new T.Bone(), { name }))
  const where = new Map(bones.map(([name, p], i) => [name, { p, i }]))
  bones.forEach(([name, p, parent], i) => {
    if (!parent) return mesh.add(made[i])
    const up = where.get(parent)
    made[i].position.set(p[0] - up.p[0], p[1] - up.p[1], p[2] - up.p[2])
    made[up.i].add(made[i])
  })
  mesh.updateMatrixWorld(true)
  mesh.bind(new T.Skeleton(made))
  mesh.frustumCulled = false
  mesh.receiveShadow = true
  const bone = Object.fromEntries(made.map((b) => [b.name, b]))
  for (const b of made) b.rest = b.position.clone()
  return { mesh, bone }
}
export function still({ geometry }, material = coat()) {
  const mesh = new T.Mesh(geometry, material)
  mesh.receiveShadow = true
  return mesh
}

// ---- Shapes.

// Kinds of covering the coat material does not already name.
Object.assign(naps, {
  wart: [0, 0.75, 0, 0.55], // damp pebbled skin
  slime: [0, 0.35, 0, 0.82], // wet skin with a fine grain
})

// One point, pushed straight into the skin.
function put(k, p, n, color, nap, flow) {
  const grain = k.grain || 1
  k.point(p, n, color, undefined, [p[0] * grain, p[1] * grain, p[2] * grain], nap, flow, 0, 0)
}

// A grid of points from at(u, v), u round or across and v along, both 0 to 1.
// paint(u, v, p) gives a colour or [colour, nap]. Normals come from the
// function itself. `closed` joins u round, and the outward side is found.
export function surf(k, at, nu, nv, paint, { nap = 'bare', closed = true, turn = null } = {}) {
  const from = k.count, e = 1e-3
  const A = V(), B = V(), N = V(), C = V()
  const rows = []
  let out = 0
  for (let j = 0; j <= nv; j++) {
    const v = j / nv, ring = []
    for (let i = 0; i <= nu; i++) {
      const u = i / nu, p = at(u, v)
      const w = clamp(v, 0.004, 0.996)
      A.set(...at(u + e, w)).sub(C.set(...at(u - e, w)))
      B.set(...at(u, w + e)).sub(C.set(...at(u, w - e)))
      N.crossVectors(A, B)
      if (N.lengthSq() < 1e-24) N.set(0, 1, 0)
      N.normalize()
      ring.push({ p, n: N.toArray(), u, v, along: B.normalize().toArray() })
    }
    const mid = [0, 1, 2].map((a) => ring.reduce((s, q) => s + q.p[a], 0) / ring.length)
    for (const q of ring) out += q.n[0] * (q.p[0] - mid[0]) + q.n[1] * (q.p[1] - mid[1]) + q.n[2] * (q.p[2] - mid[2])
    rows.push(ring)
  }
  // A closed shape faces away from its middle; a sheet faces up.
  const flip = turn ?? (closed ? out < 0 : rows[nv >> 1][nu >> 1].n[1] < 0)
  for (const ring of rows)
    for (const q of ring) {
      const c = paint(q.u, q.v, q.p)
      const [color, kind] = Array.isArray(c) ? c : [c, nap]
      put(k, q.p, flip ? q.n.map((x) => -x) : q.n, color, kind, [0, 0, 0])
    }
  k.weave(from, nv, nu, flip)
}

const turned = new T.Euler()
// An ellipsoid, turned by `rot`. `shape(d)` may swell it along a direction.
export function ball(k, c, r, nu, nv, paint, { rot = null, shape = null, nap } = {}) {
  const q = rot && new T.Quaternion().setFromEuler(turned.set(...rot))
  const P = V()
  surf(
    k,
    (u, v) => {
      const a = v * PI, b = u * tau
      const d = [sin(a) * cos(b), sin(a) * sin(b), cos(a)]
      const s = shape ? shape(d) : 1
      P.set(d[0] * r[0] * s, d[1] * r[1] * s, d[2] * r[2] * s)
      if (q) P.applyQuaternion(q)
      return [P.x + c[0], P.y + c[1], P.z + c[2]]
    },
    nu,
    nv,
    typeof paint === 'function' ? paint : () => paint,
    { nap },
  )
}

// A tube along a smooth curve through `points`, with rounded ends. radius is
// a number, a list spread along it, or a function of 0 to 1. `flat` squashes
// its height.
export function rod(k, points, radius, nu, nv, paint, { nap, flat = 1, up = [0, 1, 0] } = {}) {
  const curve = new T.CatmullRomCurve3(points.map((p) => V(...p)), false, 'centripetal')
  const r =
    typeof radius === 'function'
      ? radius
      : Array.isArray(radius)
        ? (f) => {
            const x = clamp(f) * (radius.length - 1), i = min(radius.length - 2, floor(x))
            return lerp(radius[i], radius[i + 1], x - i)
          }
        : () => radius
  // Frames at fixed places along the curve, so that neighbouring points of
  // the grid never twist against each other.
  const m = max(8, nv)
  const frames = []
  const side = V(), T1 = V()
  let normal = V(...up)
  for (let i = 0; i <= m; i++) {
    T1.copy(curve.getTangent(i / m))
    normal.addScaledVector(T1, -normal.dot(T1))
    if (normal.lengthSq() < 1e-8) normal.set(1, 0, 0).addScaledVector(T1, -T1.x)
    normal.normalize()
    side.crossVectors(T1, normal).normalize()
    frames.push({ n: normal.clone(), s: side.clone(), t: T1.clone() })
  }
  const P = V()
  const length = curve.getLength()
  // The first and last part of v closes the ends with a dome.
  const cap = 0.09
  surf(
    k,
    (u, v) => {
      let f = clamp((v - cap) / (1 - 2 * cap)), round = 1, push = 0
      const end = v < cap ? v / cap : v > 1 - cap ? (1 - v) / cap : 1
      if (end < 1) {
        const a = (clamp(end) * PI) / 2
        round = sin(a)
        push = cos(a) * r(f) * (v < 0.5 ? -1 : 1)
      }
      const x = f * m, i = min(m - 1, floor(x)), g = x - i
      const a = frames[i], b = frames[i + 1]
      const c = cos(u * tau), s = sin(u * tau), R = r(f) * round
      curve.getPoint(f, P)
      return [
        P.x + lerp(a.s.x, b.s.x, g) * s * R + lerp(a.n.x, b.n.x, g) * c * R * flat + lerp(a.t.x, b.t.x, g) * push,
        P.y + lerp(a.s.y, b.s.y, g) * s * R + lerp(a.n.y, b.n.y, g) * c * R * flat + lerp(a.t.y, b.t.y, g) * push,
        P.z + lerp(a.s.z, b.s.z, g) * s * R + lerp(a.n.z, b.n.z, g) * c * R * flat + lerp(a.t.z, b.t.z, g) * push,
      ]
    },
    nu,
    nv + 4,
    typeof paint === 'function' ? paint : () => paint,
    { nap },
  )
  return length
}

// A limb of straight joints, each a tapering rod with a knob at the bend.
export function limb(k, points, radii, nu, color, { nap = 'horn', knob = 1.18 } = {}) {
  const paint = typeof color === 'function' ? color : () => color
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i], b = points[i + 1]
    const mid = a.map((x, j) => (x + b[j]) / 2)
    rod(k, [a, mid, b], [radii[i], (radii[i] + radii[i + 1]) * 0.47, radii[i + 1]], nu, 2, (u, v) => paint((i + v) / (points.length - 1), u), { nap })
    if (i && knob) ball(k, a, [1, 1, 1].map(() => radii[i] * knob), nu, 3, paint(i / (points.length - 1), 0), { nap })
  }
}

// A round dark eye with its point of light.
export function eye(k, at, r, color = 0x0a0807, { out = null, n = 10 } = {}) {
  ball(k, at, [r, r, r], n, n * 0.7, color, { nap: 'eye' })
  // The catch light sits up and to the outer side.
  const d = V(...(out || [Math.sign(at[0]) || 1, 0.7, 0.6])).normalize().multiplyScalar(r * 0.93)
  ball(k, [at[0] + d.x, at[1] + d.y, at[2] + d.z], [r * 0.17, r * 0.17, r * 0.17], 6, 4, 0xf4f7ff, { nap: 'eye' })
}

// ---- Things every creature may want.

let soft = null
function blob() {
  if (soft) return soft
  const n = 32, data = new Uint8Array(n * n * 4)
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const d = hypot(x - 15.5, y - 15.5) / 15.5
      data.set([0, 0, 0, 255 * max(0, 1 - d * d) ** 1.6], (y * n + x) * 4)
    }
  soft = new T.DataTexture(data, n, n)
  soft.magFilter = soft.minFilter = T.LinearFilter
  soft.needsUpdate = true
  const material = new T.MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false, opacity: 0.55, polygonOffset: true, polygonOffsetFactor: -2 })
  soft = { geometry: new T.PlaneGeometry(2, 2).rotateX(-PI / 2), material }
  return soft
}
// The soft dark under a body, w wide and d long.
export function shade(w, d, y = 0.0015) {
  const b = blob()
  const m = new T.Mesh(b.geometry, b.material)
  m.scale.set(w, 1, d)
  m.position.y = y
  return m
}

// A picture painted by at(x, y) -> [r, g, b, a?] in sRGB bytes, x and y from
// 0 to 1. Made without a canvas, so it also works outside a browser.
export function* pictureSteps(n, at) {
  const data = new Uint8Array(n * n * 4)
  for (let j = 0; j < n; j++) {
    if (j % 12 === 11) yield
    for (let i = 0; i < n; i++) {
      const c = at((i + 0.5) / n, (j + 0.5) / n)
      data.set([c[0], c[1], c[2], c[3] ?? 255], (j * n + i) * 4)
    }
  }
  const t = new T.DataTexture(data, n, n)
  t.colorSpace = T.SRGBColorSpace
  t.magFilter = T.LinearFilter
  t.minFilter = T.LinearMipmapLinearFilter
  t.generateMipmaps = true
  t.anisotropy = 4
  t.needsUpdate = true
  return t
}

// A leaf on the ground or on a stem: from its stalk at `from` to its tip at
// `to`, `width` wide, cupped by `cup`. `edge(v)` shapes the outline.
export function leaf(k, from, to, width, color, { cup = 0.12, edge = (v) => sin(PI * v ** 0.8) ** 0.75, vein = null, rise = 0, n = 14, m = 8 } = {}) {
  const A = V(...from), D = V(...to).sub(A)
  const X = V().crossVectors(D, V(0, 1, 0)).normalize()
  const U = V().crossVectors(X, D).normalize()
  const L = D.length()
  const base = new T.Color(color), pale = new T.Color(vein ?? color).lerp(new T.Color(0xd8d49a), vein ? 0 : 0.3)
  surf(
    k,
    (u, v) => {
      const s = (clamp(u) - 0.5) * 2, w = (width / 2) * edge(clamp(v))
      const up = cup * w * s * s + rise * L * sin(PI * clamp(v))
      return [0, 1, 2].map((i) => A.getComponent(i) + D.getComponent(i) * v + X.getComponent(i) * s * w + U.getComponent(i) * up)
    },
    m,
    n,
    (u, v, p) => {
      const s = abs(u - 0.5) * 2
      // A midrib and ribs running out from it, with blotches between.
      const rib = max(ease(0.16, 0.02, s), ease(0.2, 0.04, abs(((v * 6 - s * 1.6) % 1) - 0.5)) * 0.55 * ease(0.9, 0.3, s))
      const spot = lumps(p[0] * 190, p[1] * 190, p[2] * 190)
      return base.clone().lerp(pale, rib).multiplyScalar(0.82 + 0.36 * spot)
    },
    { closed: false, nap: 'horn' },
  )
}

export const hyp = (x, y, z) => sqrt(x * x + y * y + z * z)

// A point of a creature's own frame, in the axes of the thing it hangs on.
const at = V()
export function placed(group, p, out) {
  group.updateMatrix()
  at.set(...p).applyMatrix4(group.matrix)
  out.x = at.x
  out.y = at.y
  out.z = at.z
  return out
}
// An angle eased towards another the short way round.
export const turnTo = (a, b, step) => a + clamp(Math.atan2(sin(b - a), cos(b - a)), -step, step)

// A flat wing or petal in the XZ plane, spread from `root` to a smooth
// outline through `points` ([x, z] pairs). The picture is laid flat on it, so
// that box = [x0, z0, x1, z1] is the whole of the picture. It bellies by
// `camber` across its middle.
export function blade(points, root, box, { around = 40, out = 4, camber = 0 } = {}) {
  const curve = new T.CatmullRomCurve3(points.map(([x, z]) => V(x, 0, z)), true, 'centripetal')
  const pos = [], uv = [], index = [], p = V()
  for (let i = 0; i <= around; i++) {
    curve.getPoint(i / around, p)
    for (let j = 0; j <= out; j++) {
      const f = j / out, x = lerp(root[0], p.x, f), z = lerp(root[1], p.z, f)
      pos.push(x, camber * sin(PI * f), z)
      uv.push((x - box[0]) / (box[2] - box[0]), (z - box[1]) / (box[3] - box[1]))
    }
  }
  for (let i = 0; i < around; i++)
    for (let j = 0; j < out; j++) {
      const a = i * (out + 1) + j, b = a + out + 1
      if (j) index.push(a, b, a + 1)
      index.push(a + 1, b, b + 1)
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

// How far a point is from a line through `points`, for painting wings.
export function fromLine(x, y, points) {
  let best = 9
  for (let i = 0; i < points.length - 1; i++) {
    const [ax, ay] = points[i], [bx, by] = points[i + 1]
    const t = clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1))
    best = min(best, hypot(x - ax - (bx - ax) * t, y - ay - (by - ay) * t))
  }
  return best
}

// A creature that walks about near where it was put: it sets off for a spot,
// stops, and thinks of another. Positions are from where it was put.
export function wander(ctx, reach, { turn = 2.5, rest = [1, 4] } = {}) {
  const w = { x: 0, z: 0, a: ctx.face, y: 0, moving: 0, step: 0 }
  let goal = null, wait = rest[0] * ctx.rng()
  w.go = (dt, speed) => {
    w.moving = 0
    if (!goal) {
      wait -= dt
      if (wait > 0 || !speed) return w
      for (let i = 0; i < 6 && !goal; i++) {
        const a = ctx.rng() * tau, d = reach * (0.3 + 0.7 * ctx.rng())
        if (ctx.free(ctx.x + sin(a) * d, ctx.z + cos(a) * d, 0.04)) goal = [sin(a) * d, cos(a) * d]
      }
      wait = rest[0] + ctx.rng() * (rest[1] - rest[0])
      return w
    }
    const dx = goal[0] - w.x, dz = goal[1] - w.z, d = hypot(dx, dz), to = Math.atan2(dx, dz)
    const off = Math.atan2(sin(to - w.a), cos(to - w.a))
    w.a = turnTo(w.a, to, dt * turn)
    const pace = speed * clamp(1 - abs(off))
    const nx = w.x + sin(w.a) * pace * dt, nz = w.z + cos(w.a) * pace * dt
    if (d < 0.012 || !ctx.free(ctx.x + nx, ctx.z + nz, 0.03)) goal = null
    else {
      w.x = nx
      w.z = nz
      // Turning on the spot also moves the feet.
      w.moving = pace > speed * 0.2 ? pace : speed * 0.4
      w.step += w.moving * dt
    }
    w.y = ctx.ground(ctx.x + w.x, ctx.z + w.z) - ctx.y
    return w
  }
  return w
}
