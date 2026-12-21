// Adapted from the Plague Simulator V2 portrait renderer.
import { BufferAttribute, BufferGeometry, Float32BufferAttribute } from 'three'
import { tau, vec } from './geometry.js'

// Area-weighted vertex normals on an indexed sheet. Accumulate directly
// into packed XYZ triples, both at tailoring time and for windblown cloth.
export function sheetNormals(geometry) {
  const { position, normal } = geometry.attributes
  const p = position.array, n = normal.array, index = geometry.index.array
  n.fill(0)
  for (let i = 0; i < index.length; i += 3) {
    const a = 3 * index[i], b = 3 * index[i + 1], c = 3 * index[i + 2]
    const ux = p[c] - p[b], uy = p[c + 1] - p[b + 1], uz = p[c + 2] - p[b + 2]
    const vx = p[a] - p[b], vy = p[a + 1] - p[b + 1], vz = p[a + 2] - p[b + 2]
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx
    n[a] += x
    n[a + 1] += y
    n[a + 2] += z
    n[b] += x
    n[b + 1] += y
    n[b + 2] += z
    n[c] += x
    n[c + 1] += y
    n[c + 2] += z
  }
  for (let i = 0; i < n.length; i += 3) {
    const x = n[i], y = n[i + 1], z = n[i + 2]
    const scale = 1 / (Math.sqrt(x * x + y * y + z * z) || 1)
    n[i] = x * scale
    n[i + 1] = y * scale
    n[i + 2] = z * scale
  }
  normal.needsUpdate = true
}

// A shaped sheet, optionally joined around a seam. Keep two UVs at the join
// but average the normals so light passes over the seam without a crease.
export function sheet(b, columns, rows, point, color, options) {
  const steps = sheetSteps(b, columns, rows, point, color, options)
  while (!steps.next().done);
}
// The same sheet made in steps: the caller is given the turn back after
// each `pace` points, so a large sheet (a face) can be spread over several
// frames. The result is the same as `sheet` makes in one go.
export function* sheetSteps(
  b,
  columns,
  rows,
  point,
  color,
  { wrap = false, reverse = false, material = 'base', uv = [1, 1], pace = Infinity } = {},
) {
  const pos = [],
    tex = [],
    index = [],
    light = []
  let done = 0
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= columns; i++) {
      const u = i / columns,
        v = j / rows
      const [x, y, z, value = 1, tu = u, tv = v] = point(u, v, i, j)
      pos.push(x, y, z)
      tex.push(tu, tv)
      light.push(value)
      const k = j * (columns + 1) + i
      if (i && j) index.push(k - columns - 2, k - columns - 1, k, k - columns - 2, k, k - 1)
    }
    done += columns + 1
    if (done >= pace && j < rows) {
      done = 0
      yield
    }
  }
  if (reverse) index.reverse()
  const shape = new BufferGeometry()
  shape.setAttribute('position', new Float32BufferAttribute(pos, 3))
  shape.setAttribute('uv', new Float32BufferAttribute(tex, 2))
  shape.setAttribute('normal', new BufferAttribute(new Float32Array(pos.length), 3))
  shape.setIndex(index)
  sheetNormals(shape)
  if (wrap) {
    const n = shape.attributes.normal,
      a = vec(),
      d = vec()
    for (let k = 0; k < n.count; k += columns + 1) {
      a.fromBufferAttribute(n, k)
        .add(d.fromBufferAttribute(n, k + columns))
        .normalize()
      n.setXYZ(k, a.x, a.y, a.z)
      n.setXYZ(k + columns, a.x, a.y, a.z)
    }
  }
  const offset = b.bins.get(material)?.color.length || 0
  if (b.panels) {
    const first = b.bins.get(material)?.index.length || 0
    b.panels.push({ first, offset: offset / 3, columns, rows, reverse, wrap })
  }
  b.add(shape, 0, 0, 0, 1, 1, 1, color, null, material, uv)
  const values = b.bins.get(material).color
  for (let i = 0; i < light.length; i++) {
    const k = offset + 3 * i
    values[k] *= light[i]
    values[k + 1] *= light[i]
    values[k + 2] *= light[i]
  }
}

// Each section runs around the vertical axis from the front to the right.
// Profiles are ordered from the lower face to the upper face.
export function rings(b, segments, profile, color, deform) {
  sheet(
    b,
    segments,
    profile.length - 1,
    (u, v, i, j) => {
      const a = u * tau,
        s = Math.sin(a),
        c = Math.cos(a)
      const [y, rx, rz = rx, x = 0, z = 0, light = 1] = profile[j]
      const p = [x + rx * s, y, z + rz * c, light]
      return deform ? deform(p, a, s, c, j, v) : p
    },
    color,
    { wrap: true },
  )
}

// Sweeping a section down a curved centreline lets an entire finger, plant
// stem or metal handle share one set of vertices at each bend.
export function sweep(b, sections, color, sides = 7, axis = [0, 0, 1]) {
  const pts = sections.map(([x, y, z]) => vec(x, y, z)),
    guide = vec(...axis)
  const frame = pts.map((p, j) => {
    const t = pts[Math.min(j + 1, pts.length - 1)]
      .clone()
      .sub(pts[Math.max(0, j - 1)])
      .normalize()
    if (Math.abs(t.dot(guide)) > 0.98) guide.set(0, 1, 0)
    const a = vec().crossVectors(guide, t).normalize(),
      d = vec().crossVectors(t, a)
    guide.copy(d)
    return [a, d]
  })
  sheet(
    b,
    sides,
    pts.length - 1,
    (u, v, i, j) => {
      const [a, d] = frame[j],
        [x, y, z, r, light = 1, depth = 1] = sections[j]
      const dx = r * Math.cos(u * tau),
        dz = r * depth * Math.sin(u * tau)
      return [x + a.x * dx + d.x * dz, y + a.y * dx + d.y * dz, z + a.z * dx + d.z * dz, light]
    },
    color,
    { wrap: true },
  )
}
