// Adapted from the Plague Simulator V2 portrait renderer.
import * as T from 'three'

const cache = new Map()
const unit = (id, make) => {
  if (!cache.has(id)) cache.set(id, make())
  return cache.get(id)
}
const spin = new T.Quaternion(), euler = new T.Euler(), composed = new T.Matrix4(), turn = new T.Matrix3(),
  centre = new T.Vector3(), extent = new T.Vector3(), paint = new T.Color()
export const tau = Math.PI * 2
export const tau4 = Math.PI / 2
export const vec = (...a) => new T.Vector3(...a)
export const tint = (c, f) => new T.Color(c).multiplyScalar(f)
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  parent.add(g)
  g.position.set(x, y, z)
  return g
}

// Bake repeated primitives into a single indexed mesh for each surface.
// The same batch can be attached to a moving limb or to a static city block.
export class Batch {
  constructor() {
    this.bins = new Map()
    this.frame = new T.Matrix4()
    // What the next pieces are made of. A figure's shader reads this to
    // tell velvet from linen, leather, metal and skin.
    this.kind = 0
  }
  local(x, y, z, angle, build) {
    const saved = this.frame
    this.frame = saved.clone().multiply(new T.Matrix4().makeRotationY(angle).setPosition(x, y, z))
    build()
    this.frame = saved
  }
  add(geometry, x, y, z, w, h, d, color, rotation, skin = 'base', uv = [1, 1]) {
    // Every box of every house comes through here, so the scratch objects
    // are kept and the vertices are turned without a Vector3 apiece.
    const q = spin
    if (rotation instanceof T.Quaternion) q.copy(rotation)
    else if (rotation) q.setFromEuler(Array.isArray(rotation) ? euler.set(rotation[0], rotation[1], rotation[2], 'YXZ') : new T.Euler(...rotation, 'YXZ'))
    else q.identity()
    const mat = composed.compose(centre.set(x, y, z), q, extent.set(w, h, d)).premultiply(this.frame)
    const norm = turn.getNormalMatrix(mat)
    if (!this.bins.has(skin))
      this.bins.set(skin, { pos: [], norm: [], color: [], uv: [], index: [], kind: [], shade: [] })
    const b = this.bins.get(skin),
      a = geometry.attributes,
      offset = b.pos.length / 3
    const c = paint.set(color),
      m = mat.elements,
      nm = norm.elements,
      P = a.position.array,
      N = a.normal.array,
      U = a.uv.array,
      su = uv[0],
      sv = uv[1],
      // Scenery makes its own bins without these two lists.
      kinds = b.kind,
      shades = b.shade
    for (let i = 0, j = 0, k = 0; i < a.position.count; i++, j += 3, k += 2) {
      const px = P[j], py = P[j + 1], pz = P[j + 2]
      const iw = 1 / (m[3] * px + m[7] * py + m[11] * pz + m[15])
      b.pos.push(
        (m[0] * px + m[4] * py + m[8] * pz + m[12]) * iw,
        (m[1] * px + m[5] * py + m[9] * pz + m[13]) * iw,
        (m[2] * px + m[6] * py + m[10] * pz + m[14]) * iw,
      )
      const nx = N[j], ny = N[j + 1], nz = N[j + 2]
      const tx = nm[0] * nx + nm[3] * ny + nm[6] * nz,
        ty = nm[1] * nx + nm[4] * ny + nm[7] * nz,
        tz = nm[2] * nx + nm[5] * ny + nm[8] * nz
      const unit = 1 / (Math.sqrt(tx * tx + ty * ty + tz * tz) || 1)
      b.norm.push(tx * unit, ty * unit, tz * unit)
      const ao = 0.86 + 0.14 * Math.min(1, Math.max(0, py + 0.55))
      b.color.push(c.r * ao, c.g * ao, c.b * ao)
      b.uv.push(U[k] * su, U[k + 1] * sv)
      kinds?.push(this.kind)
      shades?.push(1)
    }
    if (geometry.index) for (let i of geometry.index.array) b.index.push(i + offset)
    else for (let i = 0; i < a.position.count; i++) b.index.push(i + offset)
  }
  box(x, y, z, w, h, d, c, r, s, uv) {
    this.add(
      unit('box', () => new T.BoxGeometry()),
      x,
      y,
      z,
      w,
      h,
      d,
      c,
      r,
      s,
      uv,
    )
  }
  ball(x, y, z, w, h, d, c, r, n = 8) {
    this.add(
      unit('s' + n, () => new T.SphereGeometry(0.5, n, Math.max(4, n / 2))),
      x,
      y,
      z,
      w,
      h,
      d,
      c,
      r,
    )
  }
  oval(x, y, z, w, h, d, c, r) {
    this.add(
      unit('leaf', () => {
        const geo = new T.IcosahedronGeometry(0.5)
        geo.setAttribute('normal', geo.attributes.position.clone())
        geo.normalizeNormals()
        return geo
      }),
      x,
      y,
      z,
      w,
      h,
      d,
      c,
      r,
    )
  }
  cyl(x, y, z, rt, rb, h, c, n = 10, r, s) {
    const radius = Math.max(rt, rb),
      ratio = Math.round((rt / radius) * 100),
      base = Math.round((rb / radius) * 100)
    this.add(
      unit('c' + [ratio, base, n], () => new T.CylinderGeometry(ratio / 100, base / 100, 1, n)),
      x,
      y,
      z,
      radius,
      h,
      radius,
      c,
      r,
      s,
    )
  }
  rod(a, b, r, c, n = 6, top = r) {
    const v = vec(...a),
      t = vec(...b),
      point = v.clone().lerp(t, 0.5)
    const q = new T.Quaternion().setFromUnitVectors(vec(0, 1, 0), t.clone().sub(v).normalize())
    this.cyl(...point, top, r, v.distanceTo(t), c, n, q)
  }
  // Vary the section of clothing, jars, and carved mouldings over their height.
  lathe(x, y, z, profile, c, n = 12, depth = 1, fold = 0) {
    const positions = [],
      uv = [],
      idx = []
    profile.forEach(([py, r, off = 0], j) => {
      for (let i = 0; i <= n; i++) {
        const u = i / n,
          angle = u * tau,
          radius = r * (i % 2 ? 1 - fold : 1)
        positions.push(Math.sin(angle) * radius, py, Math.cos(angle) * radius + off)
        uv.push(u, j / (profile.length - 1))
        const k = j * (n + 1) + i
        if (j && i) idx.push(k - n - 2, k - n - 1, k, k - n - 2, k, k - 1)
      }
    })
    this.add(raw(positions, uv, idx), x, y, z, 1, 1, depth, c)
  }
  finish(parent, materials, cast = true) {
    for (const [key, b] of this.bins) {
      const geo = raw(b.pos, b.uv, b.index, b.norm)
      geo.setAttribute('color', new T.Float32BufferAttribute(b.color, 3))
      const mesh = new T.Mesh(geo, materials[key])
      mesh.castShadow = cast && key !== 'glow'
      mesh.receiveShadow = true
      parent.add(mesh)
    }
    this.bins.clear()
  }
}
export function raw(pos, uv, idx, norm) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  if (norm) g.setAttribute('normal', new T.Float32BufferAttribute(norm, 3))
  else g.computeVertexNormals()
  return g
}
