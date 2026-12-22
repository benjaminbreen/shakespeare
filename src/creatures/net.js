// A finer way to mesh the shapes of sculpt.js, for the cloven-footed
// animals. A shape may have its own blend radius `k`, so a brow or a claw
// keeps its edge while the flank stays smooth, and may be marked `cut`, which
// hollows the body out instead of adding to it. The mesh has small cells
// where the kind asks for them (head and feet) and large ones on the flanks,
// and is then thinned to a set number of triangles by joining the vertices
// that change the outline least.
import { prepare, dist } from './sculpt.js'

const { sqrt, exp, log, max, min, abs, floor, ceil, hypot } = Math

// The blended field: negative inside, in metres.
export function blend(shapes, k = 0.02) {
  shapes = shapes.map(prepare)
  const ks = Float64Array.from(shapes, (s) => s.k || k)
  const far = Float64Array.from(ks, (v) => v * 4.5)
  // No point is deeper in a shape than this. dist() can say so near the
  // middle of a long ellipsoid.
  const deep = Float64Array.from(shapes, (s) => -(s.type === 'ell' ? min(...s.r) : max(s.ra, s.rb)))
  const cell = 0.08
  // Each cell lists the shapes within this much more than they can reach, so
  // that a point with none listed is at least so far from the body.
  const clear = 0.06
  const lo = [0, 1, 2].map((i) => min(...shapes.map((s, j) => s.lo[i] - far[j])) - cell)
  const hi = [0, 1, 2].map((i) => max(...shapes.map((s, j) => s.hi[i] + far[j])) + cell)
  const n = [0, 1, 2].map((i) => ceil((hi[i] - lo[i]) / cell))
  const none = []
  const buckets = Array.from({ length: n[0] * n[1] * n[2] }, () => none)
  shapes.forEach((s, j) => {
    const a = [0, 1, 2].map((i) => max(0, floor((s.lo[i] - far[j] - clear - lo[i]) / cell)))
    const b = [0, 1, 2].map((i) => min(n[i] - 1, floor((s.hi[i] + far[j] + clear - lo[i]) / cell)))
    const half = cell * 0.87
    for (let x = a[0]; x <= b[0]; x++)
      for (let y = a[1]; y <= b[1]; y++)
        for (let z = a[2]; z <= b[2]; z++) {
          // Leave out cells the shape cannot reach: a long limb's box is
          // mostly empty.
          if (dist(s, lo[0] + (x + 0.5) * cell, lo[1] + (y + 0.5) * cell, lo[2] + (z + 0.5) * cell) > far[j] + clear + half) continue
          const q = (x * n[1] + y) * n[2] + z
          if (buckets[q] === none) buckets[q] = [j]
          else buckets[q].push(j)
        }
  })
  function near(x, y, z) {
    const i = floor((x - lo[0]) / cell),
      j = floor((y - lo[1]) / cell),
      l = floor((z - lo[2]) / cell)
    if (i < 0 || j < 0 || l < 0 || i >= n[0] || j >= n[1] || l >= n[2]) return none
    return buckets[(i * n[1] + j) * n[2] + l]
  }
  function at(x, y, z) {
    let acc = 0,
      sum = 0,
      kk = 0,
      hollow = 1e9,
      least = 1e9
    for (const j of near(x, y, z)) {
      const d = dist(shapes[j], x, y, z)
      if (d >= far[j]) {
        if (d < least) least = d
        continue
      }
      const w = exp(-max(d, deep[j], -20 * ks[j]) / ks[j])
      if (shapes[j].cut) {
        acc -= w
        hollow = min(hollow, d)
      } else acc += w
      sum += w
      kk += w * ks[j]
    }
    // `least` is the nearest shape too far off to count in the sum: a fine one
    // may be closer than a broad one that does.
    let v = acc > 1e-6 ? (-kk / sum) * log(acc) : clear
    if (v > least) v = least
    // In a hollow the sum above says only that this is outside. How far
    // outside is about the depth below the hollow's own edge.
    return hollow < 1e9 && v > 0 ? min(v, abs(hollow) + 0.01) : v
  }
  // The outward direction, and the steepness in `g[3]`.
  const e = 0.003
  function slope(x, y, z, g) {
    const a = at(x + e, y - e, z - e),
      b = at(x - e, y - e, z + e),
      c = at(x - e, y + e, z - e),
      d = at(x + e, y + e, z + e)
    const gx = a - b - c + d,
      gy = -a - b + c + d,
      gz = -a + b - c + d
    const l = hypot(gx, gy, gz) || 1
    g[0] = gx / l
    g[1] = gy / l
    g[2] = gz / l
    g[3] = l / (4 * e)
    return g
  }
  const grad = (x, y, z, out = [0, 0, 0, 0]) => slope(x, y, z, out)
  // The shapes near a point with their distances, nearest first.
  function nearest(x, y, z) {
    const out = []
    for (const j of near(x, y, z)) if (!shapes[j].cut) out.push({ s: shapes[j], d: dist(shapes[j], x, y, z) })
    return out.sort((a, b) => a.d - b.d)
  }
  // March from (x, y, z) along (dx, dy, dz) to the surface.
  function cast(x, y, z, dx, dy, dz, most = 1.5) {
    let t = 0
    const inside = at(x, y, z) < 0
    for (let i = 0; i < 200 && t < most; i++) {
      const d = at(x + dx * t, y + dy * t, z + dz * t)
      if (inside ? d > 0 : d < 0) break
      t += max(0.0015, abs(d) * 0.7)
    }
    return [x + dx * t, y + dy * t, z + dz * t]
  }
  return { shapes, k, at, grad, slope, nearest, near, cast, bounds: { lo, hi } }
}

// ---- The mesh: a tree of cells, small where `cell(x, y, z)` says so, joined
// across the changes of size (dual contouring, after Ju and others).

const corner = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => [c >> 2, (c >> 1) & 1, c & 1])
const edgeEnds = [[0, 4], [1, 5], [2, 6], [3, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 1], [2, 3], [4, 5], [6, 7]]
const cellFace = [[0, 4, 0], [1, 5, 0], [2, 6, 0], [3, 7, 0], [0, 2, 1], [4, 6, 1], [1, 3, 1], [5, 7, 1], [0, 1, 2], [2, 3, 2], [4, 5, 2], [6, 7, 2]]
const cellEdge = [[0, 1, 2, 3, 0], [4, 5, 6, 7, 0], [0, 4, 1, 5, 1], [2, 6, 3, 7, 1], [0, 2, 4, 6, 2], [1, 3, 5, 7, 2]]
const faceFace = [
  [[4, 0, 0], [5, 1, 0], [6, 2, 0], [7, 3, 0]],
  [[2, 0, 1], [6, 4, 1], [3, 1, 1], [7, 5, 1]],
  [[1, 0, 2], [3, 2, 2], [5, 4, 2], [7, 6, 2]],
]
const faceEdge = [
  [[1, 4, 0, 5, 1, 1], [1, 6, 2, 7, 3, 1], [0, 4, 6, 0, 2, 2], [0, 5, 7, 1, 3, 2]],
  [[0, 2, 3, 0, 1, 0], [0, 6, 7, 4, 5, 0], [1, 2, 0, 6, 4, 2], [1, 3, 1, 7, 5, 2]],
  [[1, 1, 0, 3, 2, 0], [1, 5, 4, 7, 6, 0], [0, 1, 5, 0, 4, 1], [0, 3, 7, 2, 6, 1]],
]
const edgeEdge = [
  [[3, 2, 1, 0, 0], [7, 6, 5, 4, 0]],
  [[5, 1, 4, 0, 1], [7, 3, 6, 2, 1]],
  [[6, 4, 2, 0, 2], [7, 5, 3, 1, 2]],
]
const edgeSide = [[3, 2, 1, 0], [7, 5, 6, 4], [11, 10, 9, 8]]
const orders = [[0, 0, 1, 1], [0, 1, 0, 1]]

// `finest` is the smallest cell; cell(x, y, z) returns the size wanted there.
function* net(f, finest, cell) {
  const { lo, hi } = f.bounds
  const span = max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2])
  let S = 1
  while (S * finest < span) S *= 2
  const seen = new Map()
  const corners = (i, j, l) => {
    const key = (i * 2048 + j) * 2048 + l
    let v = seen.get(key)
    if (v === undefined) seen.set(key, (v = f.at(lo[0] + i * finest, lo[1] + j * finest, lo[2] + l * finest)))
    return v
  }
  const pos = []
  const v = new Float64Array(8)
  function leaf(i, j, l, s) {
    let mask = 0
    for (let c = 0; c < 8; c++) {
      const q = corner[c]
      v[c] = corners(i + q[0] * s, j + q[1] * s, l + q[2] * s)
      if (v[c] < 0) mask |= 1 << c
    }
    if (mask === 0 || mask === 255) return s > 1 && beside(i, j, l, s) ? split(i, j, l, s) : null
    let x = 0,
      y = 0,
      z = 0,
      n = 0
    for (const [p, q] of edgeEnds) {
      if (v[p] < 0 === v[q] < 0) continue
      const t = v[p] / (v[p] - v[q])
      const a = corner[p],
        b = corner[q]
      x += a[0] + (b[0] - a[0]) * t
      y += a[1] + (b[1] - a[1]) * t
      z += a[2] + (b[2] - a[2]) * t
      n++
    }
    const w = pos.length / 3
    pos.push(lo[0] + (i + (x / n) * s) * finest, lo[1] + (j + (y / n) * s) * finest, lo[2] + (l + (z / n) * s) * finest)
    return { s, mask, v: w, c: null }
  }
  // A large cell the surface only dips into has no corner to show it. Next to
  // smaller cells that would leave a gap, so it is divided as they are.
  const beside = (i, j, l, s) => {
    const x = lo[0] + (i + s / 2) * finest,
      y = lo[1] + (j + s / 2) * finest,
      z = lo[2] + (l + s / 2) * finest
    const h = s * finest
    if (abs(f.at(x, y, z)) > h) return false
    const least = h * 0.99
    return cell(x + h, y, z) < least || cell(x - h, y, z) < least || cell(x, y + h, z) < least || cell(x, y - h, z) < least || cell(x, y, z + h) < least || cell(x, y, z - h) < least
  }
  const split = (i, j, l, s) => {
    const h = s / 2
    const c = [null, null, null, null, null, null, null, null]
    let any = false
    for (let q = 0; q < 8; q++) {
      const o = corner[q]
      const kid = leaf(i + o[0] * h, j + o[1] * h, l + o[2] * h, h)
      if (kid) {
        c[q] = kid
        any = true
      }
    }
    return any ? { s, c } : null
  }
  let work = 0
  function* grow(i, j, l, s) {
    const size = s * finest
    if (lo[0] + i * finest > hi[0] || lo[1] + j * finest > hi[1] || lo[2] + l * finest > hi[2]) return null
    const x = lo[0] + (i + s / 2) * finest,
      y = lo[1] + (j + s / 2) * finest,
      z = lo[2] + (l + s / 2) * finest
    if (size < 0.07) {
      if (abs(f.at(x, y, z)) > size * 1.7 + 0.006) return null
    } else if (size < 0.15 && !anyNear(x, y, z, size / 2)) return null
    if (s === 1 || size <= cell(x, y, z) * 1.01) return leaf(i, j, l, s)
    const h = s / 2
    const c = [null, null, null, null, null, null, null, null]
    let any = false
    for (let q = 0; q < 8; q++) {
      const o = corner[q]
      const kid = h * finest < 0.07 ? twig(i + o[0] * h, j + o[1] * h, l + o[2] * h, h) : yield* grow(i + o[0] * h, j + o[1] * h, l + o[2] * h, h)
      if (kid) {
        c[q] = kid
        any = true
      }
      if (work > 5000) {
        work = 0
        yield
      }
    }
    return any ? { s, c } : null
  }
  // The same for the small cells, without the cost of a generator for each.
  function twig(i, j, l, s) {
    const size = s * finest
    const x = lo[0] + (i + s / 2) * finest,
      y = lo[1] + (j + s / 2) * finest,
      z = lo[2] + (l + s / 2) * finest
    work++
    if (abs(f.at(x, y, z)) > size * 1.7 + 0.006) return null
    if (s === 1 || size <= cell(x, y, z) * 1.01) return leaf(i, j, l, s)
    const h = s / 2
    const c = [null, null, null, null, null, null, null, null]
    let any = false
    for (let q = 0; q < 8; q++) {
      const o = corner[q]
      const kid = twig(i + o[0] * h, j + o[1] * h, l + o[2] * h, h)
      if (kid) {
        c[q] = kid
        any = true
      }
    }
    return any ? { s, c } : null
  }
  const anyNear = (x, y, z, r) => {
    for (const a of [-r, 0, r]) for (const b of [-r, 0, r]) for (const c of [-r, 0, r]) if (f.near(x + a, y + b, z + c).length) return true
    return false
  }
  const root = yield* grow(0, 0, 0, S)
  yield
  const index = []
  const tri = (a, b, c) => a !== b && b !== c && a !== c && index.push(a, b, c)
  function edge(n, dir) {
    let least = 1e9,
      flip = false,
      crossed = false
    const q = [0, 0, 0, 0]
    for (let i = 0; i < 4; i++) {
      const [a, b] = edgeEnds[edgeSide[dir][i]]
      const m1 = (n[i].mask >> a) & 1,
        m2 = (n[i].mask >> b) & 1
      if (n[i].s < least) {
        least = n[i].s
        flip = m1 === 1
        crossed = m1 !== m2
      }
      q[i] = n[i].v
    }
    if (!crossed) return
    if (flip) {
      tri(q[0], q[3], q[1])
      tri(q[0], q[2], q[3])
    } else {
      tri(q[0], q[1], q[3])
      tri(q[0], q[3], q[2])
    }
  }
  function edgeProc(n, dir) {
    if (!n[0] || !n[1] || !n[2] || !n[3]) return
    if (!n[0].c && !n[1].c && !n[2].c && !n[3].c) return edge(n, dir)
    for (const m of edgeEdge[dir]) edgeProc([0, 1, 2, 3].map((i) => (n[i].c ? n[i].c[m[i]] : n[i])), m[4])
  }
  function faceProc(n, dir) {
    if (!n[0] || !n[1] || (!n[0].c && !n[1].c)) return
    for (const m of faceFace[dir]) faceProc([0, 1].map((i) => (n[i].c ? n[i].c[m[i]] : n[i])), m[2])
    for (const m of faceEdge[dir]) {
      const o = orders[m[0]]
      edgeProc([0, 1, 2, 3].map((i) => (n[o[i]].c ? n[o[i]].c[m[i + 1]] : n[o[i]])), m[5])
    }
  }
  function* cellProc(n, deep) {
    if (!n || !n.c) return
    for (let i = 0; i < 8; i++) yield* cellProc(n.c[i], deep + 1)
    for (const m of cellFace) faceProc([n.c[m[0]], n.c[m[1]]], m[2])
    for (const m of cellEdge) edgeProc([n.c[m[0]], n.c[m[1]], n.c[m[2]], n.c[m[3]]], m[4])
    if (deep === 2) yield
  }
  yield* cellProc(root, 0)
  return { pos, index }
}

// Where two parts of the skin pass through one cell they share its vertex,
// and thinning would fold them together there. Give each its own.
function parted({ pos, index }) {
  const n = pos.length / 3
  const uses = new Map()
  const key = (a, b) => (a < b ? a * n + b : b * n + a)
  for (let i = 0; i < index.length; i++) {
    const k = key(index[i], index[i - (i % 3) + ((i + 1) % 3)])
    uses.set(k, (uses.get(k) || 0) + 1)
  }
  const shared = new Set()
  for (const [k, c] of uses)
    if (c > 2) {
      shared.add(k % n)
      shared.add(floor(k / n))
    }
  if (!shared.size) return
  const round = new Map([...shared].map((v) => [v, []]))
  for (let i = 0; i < index.length; i++) round.get(index[i])?.push(i)
  // One vertex at a time, as parting one may settle the next.
  for (const [v, corners] of round) {
    const beside = new Map()
    for (const i of corners)
      for (const q of [1, 2]) {
        const u = index[i - (i % 3) + ((i + q) % 3)]
        if (!beside.has(u)) beside.set(u, [])
        beside.get(u).push(i)
      }
    // Walk round from triangle to triangle over the edges that only two share.
    const left = new Set(corners)
    let first = true
    while (left.size) {
      const fan = [left.values().next().value]
      left.delete(fan[0])
      const ends = new Map()
      const follow = (from) => {
        for (let k = from; k < fan.length; k++)
          for (const q of [1, 2]) {
            const u = index[fan[k] - (fan[k] % 3) + ((fan[k] + q) % 3)]
            const pair = beside.get(u)
            if (pair.length === 2) for (const j of pair) left.delete(j) && fan.push(j)
            else ends.has(u) ? ends.delete(u) : ends.set(u, q)
          }
      }
      follow(0)
      // A strip that starts at one crowded edge and stops at another goes on
      // with the strip beyond it, one that runs the same way round.
      while (ends.size) {
        const [u, q] = ends.entries().next().value
        const j = beside.get(u).find((j) => left.has(j) && index[j - (j % 3) + ((j + 3 - q) % 3)] === u)
        if (j === undefined) break
        left.delete(j)
        fan.push(j)
        follow(fan.length - 1)
      }
      if (!first) {
        for (const i of fan) index[i] = pos.length / 3
        pos.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2])
      }
      first = false
    }
  }
}

// ---- Thinning.

// Join vertices until `most` triangles are left, always the pair that moves
// the surface least (quadric error, after Garland and Heckbert). `care(x, y,
// z)` above 1 keeps more triangles somewhere.
function* thin(mesh, most, care) {
  const { pos, index } = mesh
  const n = pos.length / 3
  let left = index.length / 3
  if (left <= most) return mesh
  const Q = new Float64Array(n * 10)
  const T = Int32Array.from(index)
  const live = new Uint8Array(left).fill(1)
  const of = Array.from({ length: n }, () => [])
  const addPlane = (v, a, b, c, d, w) => {
    const o = v * 10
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
  for (let t = 0; t < left; t++) {
    if (t % 3000 === 2999) yield
    const a = T[t * 3] * 3,
      b = T[t * 3 + 1] * 3,
      c = T[t * 3 + 2] * 3
    const ux = pos[b] - pos[a],
      uy = pos[b + 1] - pos[a + 1],
      uz = pos[b + 2] - pos[a + 2],
      wx = pos[c] - pos[a],
      wy = pos[c + 1] - pos[a + 1],
      wz = pos[c + 2] - pos[a + 2]
    let nx = uy * wz - uz * wy,
      ny = uz * wx - ux * wz,
      nz = ux * wy - uy * wx
    const l = hypot(nx, ny, nz) || 1e-12
    nx /= l
    ny /= l
    nz /= l
    const w = l * care(pos[a], pos[a + 1], pos[a + 2])
    const d = -(nx * pos[a] + ny * pos[a + 1] + nz * pos[a + 2])
    for (let k = 0; k < 3; k++) {
      const v = T[t * 3 + k]
      of[v].push(t)
      addPlane(v, nx, ny, nz, d, w)
      // A little pull towards where the vertex was keeps flat ground in
      // even triangles.
      const o = v * 3,
        s = w * 0.004
      addPlane(v, 1, 0, 0, -pos[o], s)
      addPlane(v, 0, 1, 0, -pos[o + 1], s)
      addPlane(v, 0, 0, 1, -pos[o + 2], s)
    }
  }
  yield
  // A heap of pairs, cheapest first. Stale pairs are passed over.
  const heap = [] // indices into the pair lists
  const pa = [],
    pb = [],
    cost = [],
    when = [],
    px = [],
    py = [],
    pz = []
  const stamp = new Int32Array(n)
  const up = (i) => {
    const h = heap[i]
    while (i > 0) {
      const p = (i - 1) >> 1
      if (cost[heap[p]] <= cost[h]) break
      heap[i] = heap[p]
      i = p
    }
    heap[i] = h
  }
  const down = () => {
    const h = heap[0]
    let i = 0
    for (;;) {
      let c = i * 2 + 1
      if (c >= heap.length) break
      if (c + 1 < heap.length && cost[heap[c + 1]] < cost[heap[c]]) c++
      if (cost[heap[c]] >= cost[h]) break
      heap[i] = heap[c]
      i = c
    }
    heap[i] = h
  }
  const q = new Float64Array(10)
  const err = (x, y, z) =>
    q[0] * x * x + 2 * q[1] * x * y + 2 * q[2] * x * z + 2 * q[3] * x + q[4] * y * y + 2 * q[5] * y * z + 2 * q[6] * y + q[7] * z * z + 2 * q[8] * z + q[9]
  function pair(a, b) {
    for (let i = 0; i < 10; i++) q[i] = Q[a * 10 + i] + Q[b * 10 + i]
    const c00 = q[4] * q[7] - q[5] * q[5],
      c01 = q[2] * q[5] - q[1] * q[7],
      c02 = q[1] * q[5] - q[2] * q[4]
    const det = q[0] * c00 + q[1] * c01 + q[2] * c02
    const A = a * 3,
      B = b * 3
    let x = (pos[A] + pos[B]) / 2,
      y = (pos[A + 1] + pos[B + 1]) / 2,
      z = (pos[A + 2] + pos[B + 2]) / 2
    const span = hypot(pos[A] - pos[B], pos[A + 1] - pos[B + 1], pos[A + 2] - pos[B + 2])
    if (abs(det) > 1e-14) {
      const c11 = q[0] * q[7] - q[2] * q[2],
        c12 = q[1] * q[2] - q[0] * q[5],
        c22 = q[0] * q[4] - q[1] * q[1]
      const X = -(c00 * q[3] + c01 * q[6] + c02 * q[8]) / det,
        Y = -(c01 * q[3] + c11 * q[6] + c12 * q[8]) / det,
        Z = -(c02 * q[3] + c12 * q[6] + c22 * q[8]) / det
      if (hypot(X - x, Y - y, Z - z) < span) {
        x = X
        y = Y
        z = Z
      }
    }
    const i = pa.length
    pa.push(a)
    pb.push(b)
    px.push(x)
    py.push(y)
    pz.push(z)
    cost.push(max(0, err(x, y, z)))
    when.push(stamp[a] + stamp[b])
    heap.push(i)
    up(heap.length - 1)
  }
  for (let t = 0; t < left; t++) {
    for (let k = 0; k < 3; k++) {
      const a = T[t * 3 + k],
        b = T[t * 3 + ((k + 1) % 3)]
      if (a < b) pair(a, b)
    }
    if (t % 3000 === 2999) yield
  }
  const gone = new Uint8Array(n)
  const mark = new Int32Array(n)
  let round = 0
  const turned = (v, x, y, z, other) => {
    for (const t of of[v]) {
      if (!live[t]) continue
      const k = T[t * 3] === v ? 0 : T[t * 3 + 1] === v ? 1 : 2
      const b = T[t * 3 + ((k + 1) % 3)],
        c = T[t * 3 + ((k + 2) % 3)]
      if (b === other || c === other) continue
      const B = b * 3,
        C = c * 3,
        V = v * 3
      const ex = pos[C] - pos[B],
        ey = pos[C + 1] - pos[B + 1],
        ez = pos[C + 2] - pos[B + 2]
      const f = (X, Y, Z) => {
        const ux = X - pos[B],
          uy = Y - pos[B + 1],
          uz = Z - pos[B + 2]
        return [ey * uz - ez * uy, ez * ux - ex * uz, ex * uy - ey * ux]
      }
      const m = f(pos[V], pos[V + 1], pos[V + 2]),
        w = f(x, y, z)
      const lm = hypot(...m),
        lw = hypot(...w)
      if (lw < 1e-10 || m[0] * w[0] + m[1] * w[1] + m[2] * w[2] < 0.25 * lm * lw) return true
      // Nor a sliver.
      if (lw < 0.12 * (ex * ex + ey * ey + ez * ez)) return true
    }
    return false
  }
  let turns = 0
  while (left > most && heap.length) {
    const i = heap[0]
    const end = heap.pop()
    if (heap.length) {
      heap[0] = end
      down()
    }
    const a = pa[i],
      b = pb[i]
    if (gone[a] || gone[b] || stamp[a] + stamp[b] !== when[i]) continue
    if (++turns % 900 === 0) yield
    // Joining must not pinch the surface: the two may share two neighbours.
    round++
    let shared = 0
    for (const t of of[a]) if (live[t]) for (let k = 0; k < 3; k++) mark[T[t * 3 + k]] = round
    round++
    for (const t of of[b])
      if (live[t])
        for (let k = 0; k < 3; k++) {
          const v = T[t * 3 + k]
          if (mark[v] === round - 1 && v !== a && v !== b) {
            shared++
            mark[v] = round
          }
        }
    if (shared !== 2) continue
    if (turned(a, px[i], py[i], pz[i], b) || turned(b, px[i], py[i], pz[i], a)) continue
    pos[a * 3] = px[i]
    pos[a * 3 + 1] = py[i]
    pos[a * 3 + 2] = pz[i]
    for (let j = 0; j < 10; j++) Q[a * 10 + j] += Q[b * 10 + j]
    gone[b] = 1
    stamp[a]++
    const keep = of[a].filter((t) => live[t])
    for (const t of of[b]) {
      if (!live[t]) continue
      let both = false
      for (let k = 0; k < 3; k++) if (T[t * 3 + k] === a) both = true
      if (both) {
        live[t] = 0
        left--
        continue
      }
      for (let k = 0; k < 3; k++) if (T[t * 3 + k] === b) T[t * 3 + k] = a
      keep.push(t)
    }
    of[a] = keep.filter((t) => live[t])
    of[b] = []
    round++
    for (const t of of[a])
      for (let k = 0; k < 3; k++) {
        const v = T[t * 3 + k]
        if (v !== a && mark[v] !== round) {
          mark[v] = round
          pair(a, v)
        }
      }
  }
  // Close up the lists.
  const to = new Int32Array(n).fill(-1)
  const p2 = [],
    i2 = []
  for (let t = 0; t < live.length; t++) {
    if (!live[t]) continue
    for (let k = 0; k < 3; k++) {
      const v = T[t * 3 + k]
      if (to[v] < 0) {
        to[v] = p2.length / 3
        p2.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2])
      }
      i2.push(to[v])
    }
  }
  return { pos: p2, index: i2 }
}

// ---- The whole of it.

// The bones that move a point, as [[name, weight], ...], by how near the
// shapes of each lie.
function held(near, give) {
  const by = new Map()
  const d0 = near[0]?.d ?? 0
  for (const { s, d } of near) {
    const w = exp(-(d - d0) / give)
    if (w < 0.01) break
    by.set(s.bone, (by.get(s.bone) || 0) + w)
  }
  const top = [...by].sort((a, b) => b[1] - a[1]).slice(0, 4)
  const sum = top.reduce((a, [, w]) => a + w, 0) || 1
  for (const q of top) q[1] /= sum
  return top
}

// Thinning and settling can leave a triangle facing away from the skin it
// covers, which shows as a dark wedge. Such a triangle trades its long edge
// for the other diagonal of the pair, where that faces better. If it is still
// folded, one of its edges is closed up. Returns the triangles left.
function mend(pos, norm, index) {
  const facing = (a, b, c) => {
    const A = a * 3,
      B = b * 3,
      C = c * 3
    const ux = pos[B] - pos[A],
      uy = pos[B + 1] - pos[A + 1],
      uz = pos[B + 2] - pos[A + 2],
      wx = pos[C] - pos[A],
      wy = pos[C + 1] - pos[A + 1],
      wz = pos[C + 2] - pos[A + 2]
    const x = uy * wz - uz * wy,
      y = uz * wx - ux * wz,
      z = ux * wy - uy * wx
    const mx = norm[A] + norm[B] + norm[C],
      my = norm[A + 1] + norm[B + 1] + norm[C + 1],
      mz = norm[A + 2] + norm[B + 2] + norm[C + 2]
    return (x * mx + y * my + z * mz) / ((hypot(x, y, z) || 1e-12) * (hypot(mx, my, mz) || 1))
  }
  const count = pos.length / 3
  const edges = new Map()
  const note = (t) => {
    for (let k = 0; k < 3; k++) edges.set(index[t + k] * count + index[t + ((k + 1) % 3)], t + k)
  }
  for (let t = 0; t < index.length; t += 3) note(t)
  const folded = []
  for (let round = 0; round < 3; round++) {
    folded.length = 0
    for (let t = 0; t < index.length; t += 3) {
      const now = facing(index[t], index[t + 1], index[t + 2])
      if (now > 0.45) continue
      let best = now + 0.1,
        found = null
      for (let k = 0; k < 3; k++) {
        const a = index[t + k],
          b = index[t + ((k + 1) % 3)],
          c = index[t + ((k + 2) % 3)]
        const i = edges.get(b * count + a)
        if (i === undefined) continue
        const o = i - (i % 3)
        const d = index[o + (((i % 3) + 2) % 3)]
        if (d === c || edges.has(c * count + d) || edges.has(d * count + c)) continue
        const v = min(facing(a, d, c), facing(d, b, c))
        if (v > best && min(now, facing(index[o], index[o + 1], index[o + 2])) < v) {
          best = v
          found = [a, b, c, d, o]
        }
      }
      if (!found) {
        if (now < 0.1) folded.push(t)
        continue
      }
      const [a, b, c, d, o] = found
      edges.delete(a * count + b)
      edges.delete(b * count + a)
      index.set([a, d, c], t)
      index.set([d, b, c], o)
      note(t)
      note(o)
    }
  }
  let shut = 0
  for (const t of folded) {
    const corners = [index[t], index[t + 1], index[t + 2]]
    if (corners[0] === corners[1] || facing(...corners) > 0.1) continue
    // The triangles round each corner, and the corners next to it.
    const round = corners.map(() => [])
    for (let i = 0; i < index.length; i++) {
      const k = corners.indexOf(index[i])
      if (k >= 0 && index[i - (i % 3)] !== index[i - (i % 3) + 1]) round[k].push(i - (i % 3))
    }
    const next = round.map((r) => new Set(r.flatMap((o) => [index[o], index[o + 1], index[o + 2]])))
    let best = -2,
      found = null
    for (let k = 0; k < 3; k++)
      for (let q = 0; q < 3; q++) {
        if (k === q) continue
        // Two corners may be joined only if they share just the two others
        // that lie across their edge, or the skin would pinch.
        const from = corners[k],
          to = corners[q]
        if ([...next[k]].filter((v) => next[q].has(v)).length !== 4) continue
        let worst = 1
        for (const o of round[k]) {
          const c = [index[o], index[o + 1], index[o + 2]]
          if (!c.includes(to)) worst = min(worst, facing(...c.map((v) => (v === from ? to : v))))
        }
        if (worst > best) {
          best = worst
          found = [k, from, to]
        }
      }
    if (!found || best < 0) continue
    const [k, from, to] = found
    for (const o of round[k]) {
      const c = [index[o], index[o + 1], index[o + 2]]
      if (c.includes(to)) {
        index.fill(0, o, o + 3)
        shut++
      } else index.set(c.map((v) => (v === from ? to : v)), o)
    }
  }
  return shut ? index.filter((_, i) => index[i - (i % 3)] !== index[i - (i % 3) + 1]) : index
}

// def: { shapes, k, finest, cell(x, y, z), most: [near, far] (triangles),
//   care(x, y, z), soft (how gradually one bone gives way to the next, in
//   metres), relief(x, y, z) (metres to raise the surface on the tags listed
//   in `rough`), ragged(x, y, z, tag) (metres to add when choosing whose
//   ground a point is, for uneven edges), flow(x, y, z, tag, normal) (which
//   way the hair lies, if not as lie() in body.js has it) }.
// Returns { f, body } for template() in body.js, and hold(x, y, z), the bones
// that move a point, for hair and wool set on the skin.
export function* mesh(def, coarse = 1) {
  const f = blend(def.shapes, def.k)
  yield
  const far = coarse > 1
  // `wider` makes every cell of the far body so many times larger.
  const wider = (far && def.wider) || 1
  const grid = yield* net(f, def.finest * wider, wider === 1 ? def.cell : (x, y, z) => def.cell(x, y, z) * wider)
  parted(grid)
  yield
  const { pos, index } = yield* thin(grid, def.most[far ? 1 : 0], def.care)
  const count = pos.length / 3
  const P = new Float32Array(pos)
  const norm = new Float32Array(count * 3),
    bones = new Array(count * 4).fill(null),
    weights = new Float32Array(count * 4),
    tags = new Array(count),
    ao = new Float32Array(count),
    flow = def.flow ? new Float32Array(count * 3) : undefined
  const g = [0, 0, 0, 0]
  const soft = typeof def.soft === 'function' ? def.soft : () => def.soft || 0.022
  for (let i = 0; i < count; i++) {
    if (i % 500 === 499) yield
    let x = pos[i * 3],
      y = pos[i * 3 + 1],
      z = pos[i * 3 + 2]
    f.slope(x, y, z, g)
    const d = max(-0.012, min(0.012, f.at(x, y, z) / max(0.5, g[3])))
    x -= g[0] * d
    y -= g[1] * d
    z -= g[2] * d
    f.slope(x, y, z, g)
    const near = f.nearest(x, y, z)
    tags[i] = near[0]?.s.tag
    if (def.ragged) {
      let least = 1e9
      for (const { s, d } of near) {
        if (d > near[0].d + 0.03) break
        const v = d + def.ragged(x, y, z, s.tag)
        if (v < least) {
          least = v
          tags[i] = s.tag
        }
      }
    }
    if (def.relief) {
      // The relief dies away where a smooth part begins.
      const open = near.find((q) => !def.rough.includes(q.s.tag))
      const full = (far ? 0.45 : 1) * (open ? max(0, min(1, (open.d - near[0].d) / 0.022)) : 1)
      const relief = (a, b, c) => full * def.relief(a, b, c)
      const r = full > 0 ? relief(x, y, z) : 0
      if (r) {
        // Turn the normal with the slope of the relief.
        const e = 0.004
        const sx = (relief(x + e, y, z) - r) / e,
          sy = (relief(x, y + e, z) - r) / e,
          sz = (relief(x, y, z + e) - r) / e
        x += g[0] * r
        y += g[1] * r
        z += g[2] * r
        const along = sx * g[0] + sy * g[1] + sz * g[2]
        const nx = g[0] - (sx - g[0] * along),
          ny = g[1] - (sy - g[1] * along),
          nz = g[2] - (sz - g[2] * along)
        const l = hypot(nx, ny, nz) || 1
        g[0] = nx / l
        g[1] = ny / l
        g[2] = nz / l
      }
    }
    if (flow) {
      const d = def.flow(x, y, z, tags[i])
      const k = d[0] * g[0] + d[1] * g[1] + d[2] * g[2]
      const a = d.map((v, q) => v - g[q] * k)
      const l = hypot(...a)
      if (l > 0.05) for (let q = 0; q < 3; q++) flow[i * 3 + q] = a[q] / l
    }
    P[i * 3] = x
    P[i * 3 + 1] = max(0.001, y)
    P[i * 3 + 2] = z
    norm[i * 3] = g[0]
    norm[i * 3 + 1] = g[1]
    norm[i * 3 + 2] = g[2]
    held(near, soft(x, y, z)).forEach(([b, w], k) => {
      bones[i * 4 + k] = b
      weights[i * 4 + k] = w
    })
    // How open the surface is, from how far off the nearest shape is a
    // little way out along the normal.
    let o = 0
    for (const e of [0.03, 0.09]) {
      const ax = x + g[0] * e,
        ay = y + g[1] * e,
        az = z + g[2] * e
      let least = e
      for (const j of f.near(ax, ay, az)) if (!f.shapes[j].cut) least = min(least, dist(f.shapes[j], ax, ay, az))
      o += max(0, least / e)
    }
    ao[i] = o / 2
  }
  yield
  const skin = Array.from(mend(P, norm, Int32Array.from(index)))
  const hold = (x, y, z) => held(f.nearest(x, y, z), soft(x, y, z))
  return { f, flow, hold, raw: grid.index.length / 3, body: { pos: P, norm, index: skin, bones, weights, tags, ao, count } }
}
