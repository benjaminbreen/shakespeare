// Bodies as one smooth surface. An animal is described as a few dozen
// rounded shapes (ellipsoids and tapering capsules), each tied to a bone. The
// shapes are blended into one distance field, the field is meshed, and each
// vertex is weighted to the bones of the shapes nearest it, so a neck or a
// leg bends without a seam where the parts meet.
//
// Shapes: { type: 'ell', c: [x, y, z], r: [a, b, c], rot: [x, y, z] (radians,
// optional), bone, tag } or { type: 'cone', a: [x, y, z], b: [x, y, z],
// ra, rb, sx (side squash, optional), bone, tag }.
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
  // A coarse grid of which shapes can touch each cell, for fast lookups.
  const cell = 0.1
  const lo = [0, 1, 2].map((i) => min(...shapes.map((s) => s.lo[i])) - reach - cell)
  const hi = [0, 1, 2].map((i) => max(...shapes.map((s) => s.hi[i])) + reach + cell)
  const n = [0, 1, 2].map((i) => ceil((hi[i] - lo[i]) / cell))
  const buckets = Array.from({ length: n[0] * n[1] * n[2] }, () => [])
  shapes.forEach((s, j) => {
    const a = [0, 1, 2].map((i) => max(0, floor((s.lo[i] - reach - lo[i]) / cell)))
    const b = [0, 1, 2].map((i) => min(n[i] - 1, floor((s.hi[i] + reach - lo[i]) / cell)))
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
  function at(x, y, z) {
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
  // Settle each vertex on the true surface, then its normal, bones, tag and
  // occlusion.
  const count = pos.length / 3
  const norm = new Float32Array(count * 3),
    bones = new Array(count * 4).fill(null),
    weights = new Float32Array(count * 4),
    tags = new Array(count),
    ao = new Float32Array(count)
  const g = [0, 0, 0]
  const chunk = ceil(count / 17)
  for (let i = 0; i < count; i++) {
    if (i % chunk === 0) yield
    let x = pos[i * 3],
      y = pos[i * 3 + 1],
      z = pos[i * 3 + 2]
    // One step along the gradient settles a surface-nets vertex, which is
    // already within a fraction of a cell of the surface.
    f.grad(x, y, z, g)
    const d = f.at(x, y, z)
    x -= g[0] * d
    y -= g[1] * d
    z -= g[2] * d
    pos[i * 3] = x
    pos[i * 3 + 1] = y
    pos[i * 3 + 2] = z
    f.grad(x, y, z, g)
    norm.set(g, i * 3)
    const near = f.nearest(x, y, z)
    tags[i] = near[0]?.s.tag
    // Bones by the summed nearness of their shapes.
    const by = new Map()
    const d0 = near[0]?.d ?? 0
    for (const { s, d } of near) {
      const w = exp(-(d - d0) / 0.022)
      if (w < 0.01) break
      by.set(s.bone, (by.get(s.bone) || 0) + w)
    }
    const top = [...by].sort((a, b) => b[1] - a[1]).slice(0, 4)
    const sum = top.reduce((a, [, w]) => a + w, 0) || 1
    top.forEach(([b, w], k) => {
      bones[i * 4 + k] = b
      weights[i * 4 + k] = w / sum
    })
    // How open the surface is: the field a little way out along the normal.
    let o = 0
    for (const e of [0.03, 0.09]) o += min(1, max(0, f.at(x + g[0] * e, y + g[1] * e, z + g[2] * e) / e))
    ao[i] = o / 2
  }
  return { pos: new Float32Array(pos), norm, index, bones, weights, tags, ao, count }
}
