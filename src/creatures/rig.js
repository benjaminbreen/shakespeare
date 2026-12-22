// One skinned mesh for a whole herd. Every rigid part of every animal is a
// bone, and its vertices are stored relative to that bone, so no inverse
// bind matrices are needed and a street of horses, carts and hens costs one
// draw. The same idea draws the dog and the pigeons in src/cheap/market.js.
import * as T from 'three'
import { Batch, raw, tint } from '../players/geometry.js'
import { coatMaterial, naps, kinds } from './coat.js'
import { thinning } from './thin.js'

const { sin, cos, PI, max, pow, abs } = Math
const tau = PI * 2

export function herd(root, name) {
  const pos = [],
    norm = [],
    col = [],
    idx = [],
    bones = [],
    weights = [],
    joints = [],
    inverses = [],
    // What each vertex is covered in: see coat.js.
    coat = [],
    nap = [],
    flow = [],
    // Second colours, for the bodies that have them.
    marks = [],
    // How strongly the coat is dappled, 0 to 1: a grey horse's.
    dapple = []
  // Rigid parts take their covering from the Batch's kind number.
  const cover = (data) => {
    for (const v of data.coat || data.pos) coat.push(v)
    const n = data.pos.length / 3
    for (let i = 0; i < n; i++) {
      if (data.nap) nap.push(data.nap[i * 4], data.nap[i * 4 + 1], data.nap[i * 4 + 2], data.nap[i * 4 + 3])
      else nap.push(...(naps[kinds[data.kind?.[i] || 0]] || naps.bare))
      if (data.flow) flow.push(data.flow[i * 3], data.flow[i * 3 + 1], data.flow[i * 3 + 2])
      else flow.push(0, 0, 0)
      dapple.push(data.dapple ? data.dapple[i] : 0)
    }
  }
  const top = new T.Bone()
  let total = 0
  // Each bone set on `top` begins an animal; what is added until the next is
  // that animal's. See thin.js.
  const bodies = []
  let thin = null
  // A bone under `parent` at (x, y, z). `draw(b)` fills a Batch in the
  // bone's own frame. Every bin of the batch goes into the one mesh.
  function joint(parent, x = 0, y = 0, z = 0, draw = null) {
    const bone = new T.Bone()
    parent.add(bone)
    bone.position.set(x, y, z)
    if (parent === top) bodies.push({ root: bone, from: idx.length })
    if (!draw) return bone
    const b = new Batch()
    draw(b)
    const index = bones.length
    let any = false
    for (const data of b.bins.values()) {
      if (!data.pos.length) continue
      any = true
      const offset = pos.length / 3
      pos.push(...data.pos)
      norm.push(...data.norm)
      col.push(...data.color)
      cover(data)
      for (const i of data.index) idx.push(i + offset)
      for (let i = 0; i < data.pos.length; i += 3) {
        weights.push(1, 0, 0, 0)
        joints.push(index, 0, 0, 0)
      }
    }
    if (any) {
      bones.push(bone)
      inverses.push(new T.Matrix4())
    }
    return bone
  }
  // A bone whose vertices are given in a shared model frame rather than its
  // own: `rest` is the bone's matrix in that frame at rest. Skinned bodies
  // blend between such bones, so a neck can bend without a seam.
  const bound = new Map()
  function bind(bone, rest) {
    if (bound.has(bone)) return bound.get(bone)
    const index = bones.length
    bones.push(bone)
    inverses.push(rest.clone().invert())
    bound.set(bone, index)
    bone.userData.rest = rest.clone()
    return index
  }
  // Add a skinned surface: positions in the model frame, up to four
  // [bone, weight] pairs a vertex. The bones must have been bound. `coat`,
  // `nap`, `flow` and `dapple` say what covers it (coat.js); left out, it is
  // bare. `mark` (four bytes) and `edge` (three numbers) give a second colour
  // and where it goes: see "Markings" in coat.js.
  function skin(data) {
    const offset = pos.length / 3
    if (data.mark) marks.push([offset, data.mark, data.edge])
    for (const v of data.pos) pos.push(v)
    for (const v of data.norm) norm.push(v)
    for (const v of data.color) col.push(v)
    cover(data)
    for (const i of data.index) idx.push(i + offset)
    for (let v = 0; v < data.pos.length / 3; v++) {
      for (let k = 0; k < 4; k++) {
        const b = data.bones[v * 4 + k]
        joints.push(b ? bound.get(b) : 0)
        weights.push(b ? data.weights[v * 4 + k] : 0)
      }
    }
  }
  // Draw rigid parts in a bound bone's own frame, landing in the model frame;
  // or, given `frame`, in that frame of the model.
  function on(bone, draw, frame = null) {
    const rest = bone.userData.rest
    const b = new Batch()
    b.frame = (frame || rest).clone()
    draw(b)
    for (const data of b.bins.values()) {
      if (!data.pos.length) continue
      const n = data.pos.length / 3
      skin({ ...data, bones: Array.from({ length: n * 4 }, (_, i) => (i % 4 ? null : bone)), weights: Array.from({ length: n * 4 }, (_, i) => (i % 4 ? 0 : 1)) })
    }
  }
  function bake(radius = 400) {
    const geometry = raw(pos, null, idx, norm)
    geometry.setAttribute('color', new T.Float32BufferAttribute(col, 3))
    geometry.setAttribute('skinIndex', new T.Uint16BufferAttribute(joints, 4))
    geometry.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
    geometry.setAttribute('coat', new T.Float32BufferAttribute(coat, 3))
    geometry.setAttribute('nap', new T.BufferAttribute(Uint8Array.from(nap, (v) => 255 * v), 4, true))
    // Four bytes to a vertex: the way the hair lies, then the dapples.
    const lie = new Int8Array((flow.length / 3) * 4)
    for (let i = 0; i < flow.length / 3; i++) {
      for (let k = 0; k < 3; k++) lie[i * 4 + k] = 127 * flow[i * 3 + k]
      // A full 1 is what a body without this number reads as: no dapples.
      lie[i * 4 + 3] = 127 * Math.min(0.98, dapple[i])
    }
    geometry.setAttribute('flow', new T.InterleavedBufferAttribute(new T.InterleavedBuffer(lie, 4), 4, 0, true))
    if (marks.length) {
      const n = pos.length / 3
      const mark = new Uint8Array(n * 4).map((_, i) => (i % 4 === 3 ? 255 : 0)),
        edge = new Float32Array(n * 3)
      for (const [at, m, e] of marks) {
        mark.set(m, at * 4)
        edge.set(e, at * 3)
      }
      geometry.setAttribute('mark', new T.BufferAttribute(mark, 4, true))
      geometry.setAttribute('edge', new T.BufferAttribute(edge, 3))
    }
    const mat = coatMaterial()
    const mesh = new T.SkinnedMesh(geometry, mat)
    mesh.name = name
    mesh.castShadow = mesh.receiveShadow = true
    mesh.add(top)
    root.add(mesh)
    mesh.bind(
      new T.Skeleton(bones, inverses),
      new T.Matrix4(),
    )
    mesh.boundingSphere = new T.Sphere(new T.Vector3(), radius)
    mesh.computeBoundingSphere = () => {}
    // The buffers hold copies. These lists live as long as the mesh (the
    // closure above keeps them), and were fifty megabytes among the herds.
    total = pos.length / 3
    for (const list of [pos, norm, col, idx, joints, weights, coat, nap, flow, marks, dapple]) list.length = 0
    return mesh
  }
  // Draw the animals as they need to be for someone at (x, z), in the numbers
  // the roots stand in.
  const near = (x, z) => (thin ??= thinning(top.parent, top, bodies))(x, z)
  return { top, joint, bind, skin, on, bake, near, count: () => total || pos.length / 3 }
}

// A body drawn from cross-sections along +Z. Each ring is [z, y, w, h, k],
// an ellipse of half width w and half height h about (0, y), squared off by
// k (1 round, 0.6 boxy). `paint(z, x, y)` colours a quad from where it lies,
// with x and y the unit position round the ring (y up).
export function loft(b, rings, paint, n = 16, axis = 'z') {
  const bucket = b.bins.get('base') || { pos: [], norm: [], color: [], uv: [], index: [], kind: [], shade: [] }
  b.bins.set('base', bucket)
  const ring = (j) => {
    const [z, y, w, h, k = 1, x0 = 0] = rings[j]
    const pts = []
    for (let i = 0; i <= n; i++) {
      const a = (tau * i) / n
      const s = sin(a),
        c = cos(a)
      const e = k
      const px = w * Math.sign(s) * pow(abs(s), e),
        py = h * Math.sign(c) * pow(abs(c), e)
      pts.push([x0 + px, y + py, z, s, c])
    }
    return pts
  }
  const all = rings.map((_, j) => ring(j))
  const v = new T.Vector3()
  const place = (p) => (axis === 'z' ? v.set(p[0], p[1], p[2]) : v.set(p[0], -p[2], p[1]))
  // Normals by finite differences round and along the body.
  const normal = (j, i) => {
    const a = all[j][(i + 1) % n],
      c = all[j][(i - 1 + n) % n]
    const u = all[Math.min(all.length - 1, j + 1)][i],
      d = all[max(0, j - 1)][i]
    const t1 = new T.Vector3(a[0] - c[0], a[1] - c[1], a[2] - c[2])
    const t2 = new T.Vector3(u[0] - d[0], u[1] - d[1], u[2] - d[2])
    let nrm = t2.cross(t1)
    if (nrm.lengthSq() < 1e-12) nrm = new T.Vector3(all[j][i][3], all[j][i][4], 0)
    nrm.normalize()
    // Point outward.
    const p = all[j][i]
    const out = new T.Vector3(p[3], p[4], 0)
    if (nrm.dot(out) < 0) nrm.negate()
    return axis === 'z' ? nrm : new T.Vector3(nrm.x, -nrm.z, nrm.y)
  }
  const m = b.frame
  const nm = new T.Matrix3().getNormalMatrix(m)
  for (let j = 1; j < all.length; j++)
    for (let i = 0; i < n; i++) {
      const p = all[j - 1][i],
        q = all[j - 1][i + 1],
        r = all[j][i + 1],
        s = all[j][i]
      const zz = (p[2] + s[2]) / 2
      const a = (tau * (i + 0.5)) / n
      const c = new T.Color(typeof paint === 'function' ? paint(zz, sin(a), cos(a), j) : paint)
      const shade = 1
      const offset = bucket.pos.length / 3
      for (const [pt, jj, ii] of [
        [p, j - 1, i],
        [q, j - 1, (i + 1) % n],
        [r, j, (i + 1) % n],
        [s, j, i],
      ]) {
        place(pt).applyMatrix4(m)
        bucket.pos.push(v.x, v.y, v.z)
        const nn = normal(jj, ii).applyMatrix3(nm).normalize()
        bucket.norm.push(nn.x, nn.y, nn.z)
        bucket.color.push(c.r * shade, c.g * shade, c.b * shade)
        bucket.uv.push(0, 0)
        bucket.kind?.push(b.kind || 0)
        bucket.shade?.push(1)
      }
      bucket.index.push(offset, offset + 1, offset + 2, offset, offset + 2, offset + 3)
    }
}

// A flat card from a to b, `w` wide at a and `w2` at b, turned to face `side`.
// Used for hair: manes, forelocks, tails and the feather at a heavy horse's heel.
export function card(b, a, c, w, w2, color, side = [1, 0, 0]) {
  const A = new T.Vector3(...a),
    C = new T.Vector3(...c)
  const along = C.clone().sub(A).normalize()
  const across = new T.Vector3(...side).cross(along).normalize()
  const p = [
    A.clone().addScaledVector(across, -w / 2),
    A.clone().addScaledVector(across, w / 2),
    C.clone().addScaledVector(across, w2 / 2),
    C.clone().addScaledVector(across, -w2 / 2),
  ]
  const geo = raw(
    p.flatMap((q) => q.toArray()),
    [0, 0, 1, 0, 1, 1, 0, 1],
    [0, 1, 2, 0, 2, 3],
  )
  b.add(geo, 0, 0, 0, 1, 1, 1, color)
  geo.dispose()
}

export { tint }
