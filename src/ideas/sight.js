// Whether a small thing can be seen from a given side, by what is really
// drawn about it: a post, a shutter, a shelf or the goods beside it. The
// triangles near it are gathered once, and then lines are tried through them.
import { Matrix4, Vector3 } from 'three'

const { sin, cos, min, max, abs, hypot } = Math
const inverse = new Matrix4(), whole = new Matrix4(), v = new Vector3(), centre = new Vector3()
const most = { Int8Array: 127, Uint8Array: 255, Int16Array: 32767, Uint16Array: 65535 }

// The corners of every triangle within `reach` of (x, y, z), nine numbers to
// each. `leave` says which to pass over: the thing itself.
function gather(root, x, y, z, reach, leave) {
  const out = []
  const take = (mesh, matrix) => {
    const { geometry: g } = mesh, p = g.attributes.position
    if (!g.boundingSphere) g.computeBoundingSphere()
    centre.copy(g.boundingSphere.center).applyMatrix4(matrix)
    if (hypot(centre.x - x, centre.y - y, centre.z - z) > g.boundingSphere.radius * matrix.getMaxScaleOnAxis() + reach) return
    // Most of a street's meshes are large, so the test is made in their own
    // numbers, and only what is near is brought into the world's.
    const size = matrix.getMaxScaleOnAxis(), r = reach / size
    v.set(x, y, z).applyMatrix4(inverse.copy(matrix).invert())
    const data = p.isInterleavedBufferAttribute ? p.data.array : p.array
    const step = p.isInterleavedBufferAttribute ? p.data.stride : p.itemSize, off = p.offset || 0
    const k = p.normalized ? 1 / most[data.constructor.name] : 1
    const { x: cx, y: cy, z: cz } = v, index = g.index?.array
    const from = g.drawRange.start, to = min(from + g.drawRange.count, index ? index.length : p.count)
    const e = matrix.elements, corner = new Float64Array(9)
    for (let i = from; i + 2 < to; i += 3) {
      const a = (index ? index[i] : i) * step + off, b = (index ? index[i + 1] : i + 1) * step + off, c = (index ? index[i + 2] : i + 2) * step + off
      const ax = data[a] * k - cx, bx = data[b] * k - cx, dx = data[c] * k - cx
      if ((ax > r && bx > r && dx > r) || (ax < -r && bx < -r && dx < -r)) continue
      const az = data[a + 2] * k - cz, bz = data[b + 2] * k - cz, dz = data[c + 2] * k - cz
      if ((az > r && bz > r && dz > r) || (az < -r && bz < -r && dz < -r)) continue
      const ay = data[a + 1] * k - cy, by = data[b + 1] * k - cy, dy = data[c + 1] * k - cy
      if ((ay > r && by > r && dy > r) || (ay < -r && by < -r && dy < -r)) continue
      let n = 0
      for (const q of [a, b, c]) {
        const X = data[q] * k, Y = data[q + 1] * k, Z = data[q + 2] * k
        corner[n++] = e[0] * X + e[4] * Y + e[8] * Z + e[12]
        corner[n++] = e[1] * X + e[5] * Y + e[9] * Z + e[13]
        corner[n++] = e[2] * X + e[6] * Y + e[10] * Z + e[14]
      }
      if (!leave(corner)) out.push(...corner)
    }
  }
  root.traverseVisible((o) => {
    // People and beasts move out of the way of a close look, and what lets
    // light through hides nothing.
    if (!o.isMesh || o.isSkinnedMesh || !o.geometry?.attributes.position) return
    const m = Array.isArray(o.material) ? o.material[0] : o.material
    if (!m || m.transparent || m.visible === false || m.colorWrite === false) return
    if (!o.isInstancedMesh) return take(o, o.matrixWorld)
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, whole)
      whole.premultiply(o.matrixWorld)
      const { elements: e } = whole
      if (hypot(e[12] - x, e[14] - z) < reach + 2) take(o, whole.clone())
    }
  })
  return out
}

// The room a thing takes up, for one whose label gives only a middle and a
// size `r`: whatever is drawn wholly inside a little more than that. What it
// stands on is larger, and is left out.
export function sized(root, m) {
  const wide = m.r * 1.4, tall = (m.tall || m.r) * 1.4, face = m.face ?? 0, ca = cos(face), sa = sin(face)
  const outside = (c) => {
    for (let i = 0; i < 9; i += 3) if (hypot(c[i] - m.x, c[i + 2] - m.z) > wide || abs(c[i + 1] - m.y) > tall) return true
    return false
  }
  const c = gather(root, m.x, m.y, m.z, max(wide, tall), outside)
  if (!c.length) return { ...m, box: [m.r * 2, (m.tall || m.r) * 2, m.r * 2] }
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]
  for (let i = 0; i < c.length; i += 3) {
    const p = [c[i] * ca - c[i + 2] * sa, c[i + 1], c[i] * sa + c[i + 2] * ca]
    for (let k = 0; k < 3; k++) (lo[k] = min(lo[k], p[k])), (hi[k] = max(hi[k], p[k]))
  }
  const [u, y, w] = [0, 1, 2].map((k) => (lo[k] + hi[k]) / 2)
  return { ...m, x: u * ca + w * sa, y, z: w * ca - u * sa, box: [0, 1, 2].map((k) => max(0.02, hi[k] - lo[k])) }
}

// How far along the line from (x, y, z) by (dx, dy, dz) the first triangle is
// met, as a share of the line, or 1.
function first(tris, x, y, z, dx, dy, dz) {
  let best = 1
  for (let i = 0; i < tris.length; i += 9) {
    const ax = tris[i], ay = tris[i + 1], az = tris[i + 2]
    const ux = tris[i + 3] - ax, uy = tris[i + 4] - ay, uz = tris[i + 5] - az
    const wx = tris[i + 6] - ax, wy = tris[i + 7] - ay, wz = tris[i + 8] - az
    const px = dy * wz - dz * wy, py = dz * wx - dx * wz, pz = dx * wy - dy * wx
    const det = ux * px + uy * py + uz * pz
    if (abs(det) < 1e-12) continue
    const tx = x - ax, ty = y - ay, tz = z - az
    const p = (tx * px + ty * py + tz * pz) / det
    if (p < 0 || p > 1) continue
    const qx = ty * uz - tz * uy, qy = tz * ux - tx * uz, qz = tx * uy - ty * ux
    const q = (dx * qx + dy * qy + dz * qz) / det
    if (q < 0 || p + q > 1) continue
    const t = (wx * qx + wy * qy + wz * qz) / det
    if (t > 0 && t < best) best = t
  }
  return best
}

// For a thing at (x, y, z) that takes up `box` [across, up, deep] and faces
// `face`. The answer is a function of the side the eye stands on, how far
// above and how far off: { d, hidden }, the best distance no farther than
// `want`, and how much of the thing cannot be seen from there, 0 to 1. It
// comes no nearer than `least` to get past something.
export function sightOf(root, { x, y, z, box: [w, h, d], face = 0 }, reach = 2.4) {
  const ca = cos(face), sa = sin(face), gap = 0.012
  // What lies wholly in the room it takes up is the thing itself.
  const own = (c) => {
    for (let i = 0; i < 9; i += 3) {
      const X = c[i] - x, Z = c[i + 2] - z
      if (abs(c[i + 1] - y) > h / 2 + gap || abs(X * ca - Z * sa) > w / 2 + gap || abs(X * sa + Z * ca) > d / 2 + gap) return false
    }
    return true
  }
  const tris = gather(root, x, y, z, reach, own)
  // The middle of it, and points towards its edges.
  const points = []
  for (const u of [-0.4, 0, 0.4]) for (const s of [-0.36, 0.05, 0.42]) points.push([x + u * w * ca, y + s * h, z - u * w * sa])
  return (a, level, want, least = 0) => {
    const dx = sin(a) * cos(level) * want, dy = sin(level) * want, dz = cos(a) * cos(level) * want
    const hits = points.map((p) => first(tris, ...p, x + dx - p[0], y + dy - p[1], z + dz - p[2]))
    let best = null
    for (const k of [1, 0.8, 0.62, 0.48, 0.36, 0.27]) {
      const near = want * k
      if (best && near < max(0.26, least)) break
      const hidden = hits.reduce((n, t) => n + (t < k + 0.02), 0) / hits.length
      const score = 2.4 * hidden + 0.5 * (1 - k)
      if (!best || score < best.score) best = { d: near, hidden, score }
    }
    return best
  }
}
