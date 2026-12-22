// Bodies as one smooth surface. An animal is described as a few dozen
// rounded shapes (ellipsoids and tapering capsules), each tied to a bone. The
// shapes are blended into one distance field, the field is meshed, and each
// vertex is weighted to the bones of the shapes nearest it, so a neck or a
// leg bends without a seam where the parts meet.
//
// Shapes: { type: 'ell', c: [x, y, z], r: [a, b, c], rot: [x, y, z] (radians,
// optional), bone, tag } or { type: 'cone', a: [x, y, z], b: [x, y, z],
// ra, rb, sx (side squash, optional), bone, tag }. A shape may give its own
// blend radius `k`, smaller where bone lies close under the skin; one with
// `cut` (about 0.5 to 3) presses a hollow or a groove instead of adding.
import * as T from 'three'
import { finishBuild } from '../world/build.js'

const { sqrt, exp, log, max, min, abs, floor, ceil, sign } = Math

export function prepare(s) {
  if (s.type === 'ell') {
    const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(...(s.rot || [0, 0, 0]), 'YXZ')).invert()
    s.m = m.elements
    const R = max(...s.r)
    s.lo = s.c.map((v) => v - R)
    s.hi = s.c.map((v) => v + R)
  } else {
    const sx = s.sx || 1
    s.A = [s.a[0] / sx, s.a[1], s.a[2]]
    s.B = [s.b[0] / sx, s.b[1], s.b[2]]
    const R = max(s.ra, s.rb)
    s.lo = [0, 1, 2].map((i) => min(s.a[i], s.b[i]) - R)
    s.hi = [0, 1, 2].map((i) => max(s.a[i], s.b[i]) + R)
  }
  return s
}

// Signed distance from (x, y, z) to one shape; negative inside.
export function dist(s, x, y, z) {
  if (s.type === 'ell') {
    const e = s.m
    const px = x - s.c[0],
      py = y - s.c[1],
      pz = z - s.c[2]
    const qx = e[0] * px + e[4] * py + e[8] * pz,
      qy = e[1] * px + e[5] * py + e[9] * pz,
      qz = e[2] * px + e[6] * py + e[10] * pz
    const [a, b, c] = s.r
    const k0 = sqrt((qx / a) ** 2 + (qy / b) ** 2 + (qz / c) ** 2)
    const k1 = sqrt((qx / (a * a)) ** 2 + (qy / (b * b)) ** 2 + (qz / (c * c)) ** 2)
    if (k1 < 1e-9) return -min(a, b, c)
    return (k0 * (k0 - 1)) / k1
  }
  // A capsule tapering from ra at a to rb at b (after Inigo Quilez).
  const sx = s.sx || 1
  const px = x / sx - s.A[0],
    py = y - s.A[1],
    pz = z - s.A[2]
  const bx = s.B[0] - s.A[0],
    by = s.B[1] - s.A[1],
    bz = s.B[2] - s.A[2]
  const l2 = bx * bx + by * by + bz * bz
  const rr = s.ra - s.rb,
    a2 = l2 - rr * rr,
    il2 = 1 / l2
  const yy = px * bx + py * by + pz * bz,
    zz = yy - l2
  const cx = px * l2 - bx * yy,
    cy = py * l2 - by * yy,
    cz = pz * l2 - bz * yy
  const x2 = cx * cx + cy * cy + cz * cz,
    y2 = yy * yy * l2,
    z2 = zz * zz * l2
  const k = sign(rr) * rr * rr * x2
  let d
  if (sign(zz) * a2 * z2 > k) d = sqrt(x2 + z2) * il2 - s.rb
  else if (sign(yy) * a2 * y2 < k) d = sqrt(x2 + y2) * il2 - s.ra
  else d = (sqrt(x2 * a2 * il2) + yy * rr) * il2 - s.ra
  return d * (sx < 1 ? sx : 1)
}

// The blended field of a list of shapes, with `k` the blend radius in metres.
export function field(shapes, k = 0.016) {
  shapes = shapes.map(prepare)
  const reach = k * 4.5
  const plain = shapes.every((s) => !s.k && !s.cut)
  // A shape with a small radius of its own counts for nothing sooner.
  for (const s of shapes) s.far = plain ? reach : (s.k || k) * 5
  // A coarse grid of which shapes can touch each cell, for fast lookups.
  const cell = plain ? 0.1 : 0.07
  const lo = [0, 1, 2].map((i) => min(...shapes.map((s) => s.lo[i])) - reach - cell)
  const hi = [0, 1, 2].map((i) => max(...shapes.map((s) => s.hi[i])) + reach + cell)
  const n = [0, 1, 2].map((i) => ceil((hi[i] - lo[i]) / cell))
  const buckets = Array.from({ length: n[0] * n[1] * n[2] }, () => [])
  shapes.forEach((s, j) => {
    const a = [0, 1, 2].map((i) => max(0, floor((s.lo[i] - s.far - lo[i]) / cell)))
    const b = [0, 1, 2].map((i) => min(n[i] - 1, floor((s.hi[i] + s.far - lo[i]) / cell)))
    for (let x = a[0]; x <= b[0]; x++)
      for (let y = a[1]; y <= b[1]; y++) for (let z = a[2]; z <= b[2]; z++) buckets[(x * n[1] + y) * n[2] + z].push(j)
  })
  const near = (x, y, z) => {
    const i = floor((x - lo[0]) / cell),
      j = floor((y - lo[1]) / cell),
      l = floor((z - lo[2]) / cell)
    if (i < 0 || j < 0 || l < 0 || i >= n[0] || j >= n[1] || l >= n[2]) return []
    return buckets[(i * n[1] + j) * n[2] + l]
  }
  // With mixed blend radii the sum is read back as a distance through their
  // average, weighted by how much each shape counts here.
  const box = new Float64Array(shapes.length * 6)
  shapes.forEach((s, j) => {
    for (let i = 0; i < 3; i++) {
      box[j * 6 + i] = s.lo[i] - s.far
      box[j * 6 + 3 + i] = s.hi[i] + s.far
    }
  })
  function mixed(x, y, z) {
    let acc = 0,
      sum = 0,
      soft = 0
    const list = near(x, y, z)
    for (let i = 0; i < list.length; i++) {
      const j = list[i],
        o = j * 6
      if (x < box[o] || y < box[o + 1] || z < box[o + 2] || x > box[o + 3] || y > box[o + 4] || z > box[o + 5]) continue
      const s = shapes[j]
      const d = dist(s, x, y, z)
      if (d >= s.far) continue
      const own = s.k || k
      const e = exp(-max(d, -0.6) / own)
      acc += s.cut ? -s.cut * min(e, 40) : e
      if (!s.cut) {
        const c = min(e, 1e3)
        sum += c
        soft += c * own
      }
    }
    if (acc > 1e-9) return (-soft / sum) * log(acc)
    // Wholly inside a cut: outside the body, but not far from it.
    if (sum > 0) return min(reach, (3 * soft) / sum)
    // Out of reach of them all: no further off than the shortest reach here,
    // so that a march towards a thin tendon does not step over it.
    let least = reach
    for (let i = 0; i < list.length; i++) least = min(least, shapes[list[i]].far)
    return least
  }
  function at(x, y, z) {
    if (!plain) return mixed(x, y, z)
    let acc = 0
    for (const j of near(x, y, z)) {
      const d = dist(shapes[j], x, y, z)
      if (d < reach) acc += exp(-max(d, -0.6) / k)
    }
    return acc > 0 ? -k * log(acc) : reach
  }
  function grad(x, y, z, out = [0, 0, 0], e = 0.004) {
    out[0] = at(x + e, y, z) - at(x - e, y, z)
    out[1] = at(x, y + e, z) - at(x, y - e, z)
    out[2] = at(x, y, z + e) - at(x, y, z - e)
    const l = Math.hypot(...out) || 1
    out[0] /= l
    out[1] /= l
    out[2] /= l
    return out
  }
  // The shapes near a point with their distances, nearest first.
  function nearest(x, y, z) {
    return near(x, y, z)
      .filter((j) => !shapes[j].cut)
      .map((j) => ({ s: shapes[j], d: dist(shapes[j], x, y, z) }))
      .sort((a, b) => a.d - b.d)
  }
  // March out from (x, y, z) along (dx, dy, dz) to the surface.
  function cast(x, y, z, dx, dy, dz, most = 1.5) {
    let t = 0
    let inside = at(x, y, z) < 0
    for (let i = 0; i < 200 && t < most; i++) {
      const d = at(x + dx * t, y + dy * t, z + dz * t)
      if (inside ? d > 0 : d < 0) break
      t += max(0.002, abs(d) * 0.8)
    }
    return [x + dx * t, y + dy * t, z + dz * t]
  }
  return { shapes, k, at, grad, nearest, cast, bounds: { lo, hi } }
}

// Mesh a field by surface nets at cell size h. Each vertex gets up to four
// bones, weighted by how near each bone's shapes are, the tag of its nearest
// shape and an occlusion term for shading the creases.
export function surface(f, h = 0.02) {
  return finishBuild(surfaceSteps(f, h))
}

// A horse template can take hundreds of milliseconds to build. Work in
// strips of the grid, keeping the same order of additions and vertices.
export function* surfaceSteps(f, h = 0.02) {
  const { lo, hi } = f.bounds
  const n = [0, 1, 2].map((i) => ceil((hi[i] - lo[i]) / h) + 1)
  const [nx, ny, nz] = n
  const acc = new Float64Array(nx * ny * nz)
  const id = (i, j, l) => (i * ny + j) * nz + l
  const reach = f.k * 4.5
  // Splat each shape into the cells it can reach.
  let samples = 0
  const spans = f.shapes.map((s) => {
    const a = [0, 1, 2].map((i) => max(0, floor((s.lo[i] - reach - lo[i]) / h)))
    const b = [0, 1, 2].map((i) => min(n[i] - 1, ceil((s.hi[i] + reach - lo[i]) / h)))
    const slice = (b[1] - a[1] + 1) * (b[2] - a[2] + 1)
    samples += (b[0] - a[0] + 1) * slice
    return { s, a, b, slice }
  })
  // A few of the larger shapes account for most of the samples.
  const batch = ceil(samples / 8)
  let done = 0
  for (const { s, a, b, slice } of spans) {
    for (let i = a[0]; i <= b[0]; i++) {
      if (done >= batch) {
        done = 0
        yield
      }
      done += slice
      const x = lo[0] + i * h
      for (let j = a[1]; j <= b[1]; j++) {
        const y = lo[1] + j * h
        for (let l = a[2]; l <= b[2]; l++) {
          const d = dist(s, x, y, lo[2] + l * h)
          if (d < reach) acc[id(i, j, l)] += exp(-max(d, -0.6) / f.k)
        }
      }
    }
  }
  // Inside where acc > 1. Each corner as a distance, for interpolation.
  yield
  const field = new Float32Array(acc.length)
  for (let i = 0; i < acc.length; i++) field[i] = acc[i] > 0 ? -f.k * log(acc[i]) : reach
  const verts = new Int32Array(nx * ny * nz).fill(-1)
  const pos = []
  const cx = [0, 1, 0, 1, 0, 1, 0, 1],
    cy = [0, 0, 1, 1, 0, 0, 1, 1],
    cz = [0, 0, 0, 0, 1, 1, 1, 1]
  const step = [0, ny * nz, nz, ny * nz + nz, 1, ny * nz + 1, nz + 1, ny * nz + nz + 1]
  const ea = [0, 2, 4, 6, 0, 1, 4, 5, 0, 1, 2, 3],
    eb = [1, 3, 5, 7, 2, 3, 6, 7, 4, 5, 6, 7]
  const v = new Float64Array(8)
  function sliceVertices(i) {
    for (let j = 0; j < ny - 1; j++)
      for (let l = 0; l < nz - 1; l++) {
        const base = (i * ny + j) * nz + l
        let mask = 0
        for (let c = 0; c < 8; c++) {
          v[c] = field[base + step[c]]
          if (v[c] < 0) mask |= 1 << c
        }
        if (mask === 0 || mask === 255) continue
        let sx = 0,
          sy = 0,
          sz = 0,
          cnt = 0
        for (let e = 0; e < 12; e++) {
          const p = ea[e],
            q = eb[e]
          if (v[p] < 0 === v[q] < 0) continue
          const t = v[p] / (v[p] - v[q])
          sx += cx[p] + (cx[q] - cx[p]) * t
          sy += cy[p] + (cy[q] - cy[p]) * t
          sz += cz[p] + (cz[q] - cz[p]) * t
          cnt++
        }
        verts[base] = pos.length / 3
        pos.push(lo[0] + (i + sx / cnt) * h, lo[1] + (j + sy / cnt) * h, lo[2] + (l + sz / cnt) * h)
      }
  }
  const strip = ceil((nx - 1) / 4)
  for (let i = 0; i < nx - 1; i++) {
    if (i % strip === 0) yield
    sliceVertices(i)
  }
  // Quads across each edge where the sign changes.
  yield
  const index = []
  const quad = (a, b, c, d, flip) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return
    if (flip) index.push(a, c, b, a, d, c)
    else index.push(a, b, c, a, c, d)
  }
  const X = ny * nz,
    Y = nz
  function sliceQuads(i) {
    for (let j = 1; j < ny - 1; j++)
      for (let l = 1; l < nz - 1; l++) {
        const o = (i * ny + j) * nz + l
        const inside = field[o] < 0
        if (inside !== field[o + X] < 0) quad(verts[o - Y - 1], verts[o - 1], verts[o], verts[o - Y], !inside)
        if (inside !== field[o + Y] < 0) quad(verts[o - X - 1], verts[o - X], verts[o], verts[o - 1], !inside)
        if (inside !== field[o + 1] < 0) quad(verts[o - X - Y], verts[o - Y], verts[o], verts[o - X], !inside)
      }
  }
  for (let i = 1; i < nx - 1; i++) {
    if (i === floor(nx / 2)) yield
    sliceQuads(i)
  }
  return yield* finishSkin(f, pos, index)
}

// What a point of the skin hangs on: the tag of the nearest shape, and up to
// four [bone, weight] by the summed nearness of their shapes.
export function hang(f, x, y, z) {
  const near = f.nearest(x, y, z)
  const by = new Map()
  const d0 = near[0]?.d ?? 0
  for (const { s, d } of near) {
    const w = exp(-(d - d0) / 0.022)
    if (w < 0.01) break
    by.set(s.bone, (by.get(s.bone) || 0) + w)
  }
  const top = [...by].sort((a, b) => b[1] - a[1]).slice(0, 4)
  const sum = top.reduce((a, [, w]) => a + w, 0) || 1
  return { tag: near[0]?.s.tag, hold: top.map(([b, w]) => [b, w / sum]) }
}

// The normal of each vertex from the faces round it, larger faces counting more.
function meshNormals(pos, index) {
  const out = new Float32Array(pos.length)
  for (let t = 0; t < index.length; t += 3) {
    const a = index[t] * 3,
      b = index[t + 1] * 3,
      c = index[t + 2] * 3
    const ux = pos[b] - pos[a],
      uy = pos[b + 1] - pos[a + 1],
      uz = pos[b + 2] - pos[a + 2]
    const wx = pos[c] - pos[a],
      wy = pos[c + 1] - pos[a + 1],
      wz = pos[c + 2] - pos[a + 2]
    for (const o of [a, b, c]) {
      out[o] += uy * wz - uz * wy
      out[o + 1] += uz * wx - ux * wz
      out[o + 2] += ux * wy - uy * wx
    }
  }
  for (let o = 0; o < out.length; o += 3) {
    const l = Math.hypot(out[o], out[o + 1], out[o + 2]) || 1
    for (let k = 0; k < 3; k++) out[o + k] /= l
  }
  return out
}

// Settle each vertex of a mesh on the true surface, then find its normal,
// bones, tag and occlusion. `steps` is how many pauses it makes. `near` is for
// a mesh already close to the surface: it settles along the mesh's own
// normals, which saves finding the field's twice.
export function* finishSkin(f, pos, index, steps = 17, near = false) {
  const count = pos.length / 3
  const norm = new Float32Array(count * 3),
    bones = new Array(count * 4).fill(null),
    weights = new Float32Array(count * 4),
    tags = new Array(count),
    ao = new Float32Array(count)
  const g = [0, 0, 0]
  const own = near && meshNormals(pos, index)
  const chunk = ceil(count / steps)
  for (let i = 0; i < count; i++) {
    if (i % chunk === 0) yield
    let x = pos[i * 3],
      y = pos[i * 3 + 1],
      z = pos[i * 3 + 2]
    // One step along the gradient settles a surface-nets vertex, which is
    // already within a fraction of a cell of the surface.
    if (near) for (let k = 0; k < 3; k++) g[k] = k || x ? own[i * 3 + k] : 0
    else f.grad(x, y, z, g)
    const d = f.at(x, y, z)
    x -= g[0] * d
    y -= g[1] * d
    z -= g[2] * d
    pos[i * 3] = x
    pos[i * 3 + 1] = y
    pos[i * 3 + 2] = z
    f.grad(x, y, z, g)
    norm.set(g, i * 3)
    const { tag, hold } = hang(f, x, y, z)
    tags[i] = tag
    hold.forEach(([b, w], k) => {
      bones[i * 4 + k] = b
      weights[i * 4 + k] = w
    })
    // How open the surface is: the field a little way out along the normal.
    let o = 0
    for (const e of [0.03, 0.09]) o += min(1, max(0, f.at(x + g[0] * e, y + g[1] * e, z + g[2] * e) / e))
    ao[i] = o / 2
  }
  return { pos: new Float32Array(pos), norm, index, bones, weights, tags, ao, count }
}

// ---- Meshing part of a body at its own fineness.

// Mesh the part of a field inside a box, with cells of size h. `frame` turns
// the box to lie along a head or a limb; `keep(x, y, z)` drops what another
// patch covers. `half` makes only the side where x is above nought, for a body
// the same on both sides: its edge lies exactly on x = 0. Returns bare
// positions and triangles for thin() and finishSkin().
export function* patchSteps(f, h, { lo, hi, frame = null, keep = null, half = false, pauses = 3 }) {
  if (half) lo = [-h / 2, lo[1], lo[2]]
  const n = [0, 1, 2].map((i) => ceil((hi[i] - lo[i]) / h) + 1)
  const [nx, ny, nz] = n
  const m = (frame || new T.Matrix4()).elements
  const X = ny * nz,
    Y = nz
  const values = new Float32Array(nx * ny * nz)
  const world = (a, b, c) => [m[0] * a + m[4] * b + m[8] * c + m[12], m[1] * a + m[5] * b + m[9] * c + m[13], m[2] * a + m[6] * b + m[10] * c + m[14]]
  const point = (i, j, l) => world(lo[0] + i * h, lo[1] + j * h, lo[2] + l * h)
  // Every corner is measured: hollows make the field too steep to skip parts
  // by their distance, and away from the shapes it costs next to nothing.
  const pause = ceil(nx / pauses)
  for (let i = 0, o = 0; i < nx; i++) {
    if (i && i % pause === 0) yield
    for (let j = 0; j < ny; j++) for (let l = 0; l < nz; l++) values[o++] = f.at(...point(i, j, l))
  }
  yield
  const step = [0, X, Y, X + Y, 1, X + 1, Y + 1, X + Y + 1]
  const ea = [0, 2, 4, 6, 0, 1, 4, 5, 0, 1, 2, 3],
    eb = [1, 3, 5, 7, 2, 3, 6, 7, 4, 5, 6, 7]
  const verts = new Int32Array(nx * ny * nz).fill(-1)
  const pos = []
  const v = new Float64Array(8)
  for (let o = 0; o < values.length; o++) {
    if (o % Y === nz - 1 || floor((o % X) / Y) === ny - 1 || o >= X * (nx - 1)) continue
    let mask = 0
    for (let c = 0; c < 8; c++) if ((v[c] = values[o + step[c]]) < 0) mask |= 1 << c
    if (mask === 0 || mask === 255) continue
    let sx = 0,
      sy = 0,
      sz = 0,
      cnt = 0
    for (let e = 0; e < 12; e++) {
      const p = ea[e],
        q = eb[e]
      if (v[p] < 0 === v[q] < 0) continue
      const t = v[p] / (v[p] - v[q])
      sx += (p & 1) + ((q & 1) - (p & 1)) * t
      sy += ((p >> 1) & 1) + (((q >> 1) & 1) - ((p >> 1) & 1)) * t
      sz += (p >> 2) + ((q >> 2) - (p >> 2)) * t
      cnt++
    }
    const i = floor(o / X),
      j = floor((o % X) / Y),
      l = o % Y
    const p = world(lo[0] + (i + sx / cnt) * h, lo[1] + (j + sy / cnt) * h, lo[2] + (l + sz / cnt) * h)
    if (half && i === 0) p[0] = 0
    if (keep && !keep(...p)) continue
    verts[o] = pos.length / 3
    pos.push(...p)
  }
  const index = []
  const quad = (a, b, c, d, flip) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return
    if (flip) index.push(a, c, b, a, d, c)
    else index.push(a, b, c, a, c, d)
  }
  for (let o = X + Y + 1; o < X * (nx - 1); o++) {
    const inside = values[o] < 0
    if (inside !== values[o + X] < 0) quad(verts[o - Y - 1], verts[o - 1], verts[o], verts[o - Y], !inside)
    if (inside !== values[o + Y] < 0) quad(verts[o - X - 1], verts[o - X], verts[o], verts[o - 1], !inside)
    if (inside !== values[o + 1] < 0) quad(verts[o - X - Y], verts[o - Y], verts[o], verts[o - X], !inside)
  }
  return { pos, index }
}

// Thin a mesh to about `target` triangles by joining the pairs of vertices
// that change its shape least (after Garland and Heckbert), so flat parts
// get large triangles and a nostril small ones. `care(x, y, z)` above 1
// keeps more there; no edge is made longer than `longest`. With `half`, what
// lies on x = 0 stays on it.
export function* thin({ pos, index }, target, { care = null, longest = 1, pauses = 4, half = false } = {}) {
  const count = pos.length / 3
  const Q = new Float64Array(count * 10)
  const faces = Array.from({ length: count }, () => [])
  const live = new Uint8Array(index.length / 3).fill(1)
  const stamp = new Int32Array(count)
  const n = [0, 0, 0]
  const cross = (a, b, c, p = null) => {
    // Twice the area times the normal of a face, with vertex `p[0]` moved.
    const at = (i, k) => (p && i === p[0] ? p[1 + k] : pos[i * 3 + k])
    const ux = at(b, 0) - at(a, 0),
      uy = at(b, 1) - at(a, 1),
      uz = at(b, 2) - at(a, 2)
    const wx = at(c, 0) - at(a, 0),
      wy = at(c, 1) - at(a, 1),
      wz = at(c, 2) - at(a, 2)
    n[0] = uy * wz - uz * wy
    n[1] = uz * wx - ux * wz
    n[2] = ux * wy - uy * wx
    return Math.hypot(...n)
  }
  const plane = (i, a, b, c, d, w) => {
    const o = i * 10
    Q[o] += w * a * a
    Q[o + 1] += w * a * b
    Q[o + 2] += w * a * c
    Q[o + 3] += w * a * d
    Q[o + 4] += w * b * b
    Q[o + 5] += w * b * c
    Q[o + 6] += w * b * d
    Q[o + 7] += w * c * c
    Q[o + 8] += w * c * d
    Q[o + 9] += w * d * d
  }
  const uses = new Map()
  for (let t = 0; t < index.length; t += 3) {
    const v = [index[t], index[t + 1], index[t + 2]]
    const area = cross(...v)
    for (const i of v) faces[i].push(t / 3)
    if (area < 1e-12) continue
    const [a, b, c] = n.map((x) => x / area)
    const d = -(a * pos[v[0] * 3] + b * pos[v[0] * 3 + 1] + c * pos[v[0] * 3 + 2])
    for (const i of v) plane(i, a, b, c, d, area)
    for (let k = 0; k < 3; k++) {
      const p = v[k],
        q = v[(k + 1) % 3]
      const key = min(p, q) * count + max(p, q)
      const u = uses.get(key)
      if (u) u.times++
      else uses.set(key, { p, q, a, b, c, times: 1 })
    }
  }
  yield
  // An open edge stays where it is: a plane through it, square to its face.
  for (const { p, q, a, b, c, times } of uses.values()) {
    if (times !== 1) continue
    const e = [0, 1, 2].map((k) => pos[q * 3 + k] - pos[p * 3 + k])
    const s = [e[1] * c - e[2] * b, e[2] * a - e[0] * c, e[0] * b - e[1] * a]
    const l = Math.hypot(...s) || 1
    const [x, y, z] = s.map((k) => k / l)
    const d = -(x * pos[p * 3] + y * pos[p * 3 + 1] + z * pos[p * 3 + 2])
    for (const i of [p, q]) plane(i, x, y, z, d, 200 * l * l)
  }
  // A heap of edges by cost. Stale entries are skipped when they come up.
  const heap = []
  const less = (a, b) => a.cost < b.cost
  const push = (e) => {
    let i = heap.push(e) - 1
    while (i > 0) {
      const up = (i - 1) >> 1
      if (!less(heap[i], heap[up])) break
      ;[heap[i], heap[up]] = [heap[up], heap[i]]
      i = up
    }
  }
  const pop = () => {
    const first = heap[0],
      last = heap.pop()
    if (heap.length) {
      heap[0] = last
      let i = 0
      for (;;) {
        let k = i * 2 + 1
        if (k >= heap.length) break
        if (k + 1 < heap.length && less(heap[k + 1], heap[k])) k++
        if (!less(heap[k], heap[i])) break
        ;[heap[i], heap[k]] = [heap[k], heap[i]]
        i = k
      }
    }
    return first
  }
  const q = new Float64Array(10)
  const error = (x, y, z) =>
    q[0] * x * x + 2 * q[1] * x * y + 2 * q[2] * x * z + 2 * q[3] * x + q[4] * y * y + 2 * q[5] * y * z + 2 * q[6] * y + q[7] * z * z + 2 * q[8] * z + q[9]
  const weigh = (a, b) => {
    for (let k = 0; k < 10; k++) q[k] = Q[a * 10 + k] + Q[b * 10 + k]
    const A = [pos[a * 3], pos[a * 3 + 1], pos[a * 3 + 2]],
      C = [pos[b * 3], pos[b * 3 + 1], pos[b * 3 + 2]]
    const long = Math.hypot(A[0] - C[0], A[1] - C[1], A[2] - C[2])
    let p = A.map((x, k) => (x + C[k]) / 2)
    const det = q[0] * (q[4] * q[7] - q[5] * q[5]) - q[1] * (q[1] * q[7] - q[5] * q[2]) + q[2] * (q[1] * q[5] - q[4] * q[2])
    const size = q[0] + q[4] + q[7]
    if (abs(det) > 1e-3 * size * size * size) {
      const r = [-q[3], -q[6], -q[8]]
      const s = [
        (r[0] * (q[4] * q[7] - q[5] * q[5]) - q[1] * (r[1] * q[7] - q[5] * r[2]) + q[2] * (r[1] * q[5] - q[4] * r[2])) / det,
        (q[0] * (r[1] * q[7] - q[5] * r[2]) - r[0] * (q[1] * q[7] - q[5] * q[2]) + q[2] * (q[1] * r[2] - r[1] * q[2])) / det,
        (q[0] * (q[4] * r[2] - r[1] * q[5]) - q[1] * (q[1] * r[2] - r[1] * q[2]) + r[0] * (q[1] * q[5] - q[4] * q[2])) / det,
      ]
      if (Math.hypot(s[0] - p[0], s[1] - p[1], s[2] - p[2]) < long) p = s
    }
    const area = Q[a * 10] + Q[a * 10 + 4] + Q[a * 10 + 7] + Q[b * 10] + Q[b * 10 + 4] + Q[b * 10 + 7]
    if (half && (A[0] === 0 || C[0] === 0)) p[0] = 0
    // A little for length too, so flat parts thin evenly.
    let cost = max(0, error(...p)) + area * long * long * 2e-3
    if (care) cost *= care(...p)
    if (long > longest) cost += 1e3
    push({ cost, a, b, p, sa: stamp[a], sb: stamp[b] })
  }
  for (const { p, q: r } of uses.values()) weigh(p, r)
  yield
  const ring = (i) => {
    const s = new Set()
    for (const t of faces[i]) for (let k = 0; k < 3; k++) s.add(index[t * 3 + k])
    s.delete(i)
    return s
  }
  let left = index.length / 3
  const pause = ceil(max(1, left - target) / (pauses * 2))
  let since = 0
  while (left > target && heap.length) {
    const { cost, a, b, p, sa, sb } = pop()
    if (cost >= 1e3) break
    if (stamp[a] !== sa || stamp[b] !== sb) continue
    const ra = ring(a),
      rb = ring(b)
    let shared = 0
    for (const i of ra) if (rb.has(i)) shared++
    const both = faces[a].filter((t) => index[t * 3] === b || index[t * 3 + 1] === b || index[t * 3 + 2] === b)
    if (shared !== both.length) continue
    // No face may turn over.
    let ok = true
    for (const [i, list] of [
      [a, faces[a]],
      [b, faces[b]],
    ])
      for (const t of list) {
        if (both.includes(t)) continue
        const v = [index[t * 3], index[t * 3 + 1], index[t * 3 + 2]]
        const was = cross(...v)
        const [x, y, z] = n
        const now = cross(...v, [i, ...p])
        if (n[0] * x + n[1] * y + n[2] * z < 0.35 * was * now) ok = false
      }
    if (!ok) continue
    for (const t of both) {
      live[t] = 0
      left--
      for (let k = 0; k < 3; k++) {
        const i = index[t * 3 + k]
        if (i !== a && i !== b) faces[i] = faces[i].filter((x) => x !== t)
      }
    }
    for (const t of faces[b])
      if (live[t]) {
        for (let k = 0; k < 3; k++) if (index[t * 3 + k] === b) index[t * 3 + k] = a
        faces[a].push(t)
      }
    faces[a] = faces[a].filter((t) => live[t])
    faces[b] = []
    for (let k = 0; k < 3; k++) pos[a * 3 + k] = p[k]
    for (let k = 0; k < 10; k++) Q[a * 10 + k] += Q[b * 10 + k]
    stamp[a]++
    stamp[b] = -1
    for (const i of ring(a)) weigh(a, i)
    if (++since > pause) {
      since = 0
      yield
    }
  }
  // Close up the lists.
  const to = new Int32Array(count).fill(-1)
  const outPos = [],
    outIndex = []
  for (let t = 0; t < live.length; t++) {
    if (!live[t]) continue
    for (let k = 0; k < 3; k++) {
      const i = index[t * 3 + k]
      if (to[i] < 0) {
        to[i] = outPos.length / 3
        outPos.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2])
      }
      outIndex.push(to[i])
    }
  }
  return { pos: outPos, index: outIndex }
}

// A whole body from the finished half of it: the vertices off x = 0 again on
// the other side. `other(bone)` names the bone that answers to one there.
export function mirror(B, other) {
  const to = new Int32Array(B.count)
  let count = B.count
  for (let i = 0; i < B.count; i++) {
    if (abs(B.pos[i * 3]) > 1e-4) to[i] = count++
    else {
      to[i] = i
      B.pos[i * 3] = B.norm[i * 3] = 0
    }
  }
  const grow = (list, n) => {
    const out = new Float32Array(count * n)
    out.set(list)
    return out
  }
  const pos = grow(B.pos, 3),
    norm = grow(B.norm, 3),
    weights = grow(B.weights, 4),
    ao = grow(B.ao, 1)
  const bones = B.bones.concat(new Array((count - B.count) * 4).fill(null)),
    tags = B.tags.concat(new Array(count - B.count))
  for (let i = 0; i < B.count; i++) {
    const q = to[i]
    if (q === i) continue
    for (let k = 0; k < 3; k++) {
      pos[q * 3 + k] = k ? pos[i * 3 + k] : -pos[i * 3]
      norm[q * 3 + k] = k ? norm[i * 3 + k] : -norm[i * 3]
    }
    for (let k = 0; k < 4; k++) {
      const b = bones[i * 4 + k]
      bones[q * 4 + k] = b && other(b)
      weights[q * 4 + k] = weights[i * 4 + k]
    }
    tags[q] = tags[i]
    ao[q] = ao[i]
  }
  const index = [...B.index]
  for (let t = 0; t < B.index.length; t += 3) index.push(to[B.index[t]], to[B.index[t + 2]], to[B.index[t + 1]])
  return { pos, norm, index, bones, weights, tags, ao, count }
}
