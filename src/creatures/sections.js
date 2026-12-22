// Bodies from cross-sections. An animal is given as a few tubes (trunk, neck,
// head, jaw, legs, tail), each a list of stations with the width, height and
// depth of the body there, so the outline is set directly. Where tubes meet
// they are blended, and small lumps and hollows (cheek, brow, eye socket) are
// added or cut. Each tube is meshed as rings round its own line, so the
// triangles follow the body and a leg takes few of them. sculpt.js, which
// meshes on an even grid, serves the other kinds.
//
// Every tube lies near a plane x = constant. A station is
//   { p: [x, y, z], w, a, c, e, q, n, b }
// p the middle, w the half width in x, a and c the half depth on the two
// sides of the line, e how much wider the `a` side is than the other (0
// even), q the squareness (2 an ellipse, more is boxier), n how closely rings
// are set there (1 is even), b the bone, or { bone: weight }.
// For a tube running forward (+z) `a` is up; for one running down, `a` is
// forward; for one running back, `a` is down.
import * as T from 'three'

const { max, min, abs, exp, sin, cos, PI, pow, round, sign, sqrt } = Math
// Math.hypot is slow, and this is called some hundred thousand times.
const hypot = (a, b, c = 0) => sqrt(a * a + b * b + c * c)
const tau = PI * 2
const keys = ['x', 'y', 'z', 'w', 'a', 'c', 'e', 'q', 'n']

// A line of stations as many short pieces, by Catmull-Rom.
function prepare(tube, fine) {
  const st = tube.stations.map((s) => ({ x: s.p[0], y: s.p[1], z: s.p[2], w: s.w, a: s.a, c: s.c ?? s.a, e: s.e || 0, q: s.q || 2, n: s.n || 1, b: typeof s.b === 'string' ? { [s.b]: 1 } : s.b }))
  const names = [...new Set(st.flatMap((s) => Object.keys(s.b)))]
  const m = (st.length - 1) * fine + 1
  const d = { m, names }
  for (const k of keys) d[k] = new Float64Array(m)
  d.b = names.map(() => new Float64Array(m))
  for (let i = 0; i < m; i++) {
    const j = min(st.length - 2, Math.floor(i / fine)),
      f = i / fine - j
    const s0 = st[max(0, j - 1)],
      s1 = st[j],
      s2 = st[j + 1],
      s3 = st[min(st.length - 1, j + 2)]
    for (const k of keys) {
      const v = 0.5 * (2 * s1[k] + (s2[k] - s0[k]) * f + (2 * s0[k] - 5 * s1[k] + 4 * s2[k] - s3[k]) * f * f + (3 * s1[k] - s0[k] - 3 * s2[k] + s3[k]) * f * f * f)
      d[k][i] = k === 'w' || k === 'a' || k === 'c' ? max(0.0004, v) : v
    }
    names.forEach((name, q) => (d.b[q][i] = (s1.b[name] || 0) * (1 - f) + (s2.b[name] || 0) * f))
  }
  // The direction of the line and the way across it, in the plane of y and z.
  d.ty = new Float64Array(m)
  d.tz = new Float64Array(m)
  d.s = new Float64Array(m)
  for (let i = 0; i < m; i++) {
    const p = max(0, i - 1),
      q = min(m - 1, i + 1)
    let ty = d.y[q] - d.y[p],
      tz = d.z[q] - d.z[p]
    if (tube.dir) [ty, tz] = tube.dir
    const l = hypot(ty, tz) || 1
    d.ty[i] = ty / l
    d.tz[i] = tz / l
    if (i) d.s[i] = d.s[i - 1] + hypot(d.x[i] - d.x[i - 1], d.y[i] - d.y[i - 1], d.z[i] - d.z[i - 1])
  }
  // How far along a fixed direction each station stands.
  d.u = tube.dir && d.y.map((y, i) => y * d.ty[0] + d.z[i] * d.tz[0])
  let lo = [9, 9, 9],
    hi = [-9, -9, -9]
  for (let i = 0; i < m; i++) {
    const r = max(d.a[i], d.c[i])
    const box = [d.w[i] * (1 + abs(d.e[i])), r, r],
      at = [d.x[i], d.y[i], d.z[i]]
    for (let k = 0; k < 3; k++) {
      lo[k] = min(lo[k], at[k] - box[k])
      hi[k] = max(hi[k], at[k] + box[k])
    }
  }
  return { ...tube, ...d, lo, hi }
}

// How far a point is outside a tube, about; and where along it (left in `on`).
let on = 0
function outside(t, x, y, z) {
  let best = 1e9,
    bi = 0,
    bf = 0,
    ax = 0
  const { m, y: Y, z: Z } = t
  if (t.dir) {
    // Stations stand in planes across a fixed direction.
    const u = y * t.ty[0] + z * t.tz[0]
    const at = t.u
    if (u <= at[0]) ax = at[0] - u
    else if (u >= at[m - 1]) {
      bi = m - 2
      bf = 1
      ax = u - at[m - 1]
    } else {
      let lo = 0,
        hi = m - 1
      while (hi - lo > 1) {
        const k = (lo + hi) >> 1
        if (at[k] <= u) lo = k
        else hi = k
      }
      bi = lo
      bf = (u - at[lo]) / (at[hi] - at[lo] || 1)
    }
  } else {
    for (let i = 0; i < m - 1; i++) {
      const dy = Y[i + 1] - Y[i],
        dz = Z[i + 1] - Z[i]
      const py = y - Y[i],
        pz = z - Z[i]
      const f = max(0, min(1, (py * dy + pz * dz) / (dy * dy + dz * dz || 1e-9)))
      const ey = py - dy * f,
        ez = pz - dz * f
      const q = ey * ey + ez * ez
      if (q < best) {
        best = q
        bi = i
        bf = f
      }
    }
  }
  const j = bi + 1,
    g = 1 - bf
  const ty = t.ty[bi] * g + t.ty[j] * bf,
    tz = t.tz[bi] * g + t.tz[j] * bf
  const ry = y - (Y[bi] * g + Y[j] * bf),
    rz = z - (Z[bi] * g + Z[j] * bf)
  const v = ry * tz - rz * ty
  if (!t.dir && ((bi === 0 && bf === 0) || (bi === m - 2 && bf === 1))) ax = abs(ry * ty + rz * tz)
  const u = x - (t.x[bi] * g + t.x[j] * bf)
  const h = v > 0 ? t.a[bi] * g + t.a[j] * bf : t.c[bi] * g + t.c[j] * bf
  const e = t.e[bi] * g + t.e[j] * bf,
    q = t.q[bi] * g + t.q[j] * bf
  const V = v / h
  const w = (t.w[bi] * g + t.w[j] * bf) * (1 + e * max(-1, min(1, V)))
  const U = abs(u / w),
    W = abs(V)
  on = bi + bf
  let d
  if (U + W < 0.02) d = -min(w, h)
  else if (abs(q - 2) < 0.02) {
    const k = hypot(U, W)
    d = ((k - 1) * k) / hypot(U / w, W / h)
  }
  else {
    const k = pow(pow(U, q) + pow(W, q), 1 / q)
    d = (k - 1) / (hypot(pow(U / k, q - 1) / w, pow(W / k, q - 1) / h) || 1)
  }
  return ax > 0 ? (d > 0 ? hypot(d, ax) : ax) : d
}
// Two distances joined with a fillet of about k.
const join = (a, b, k) => {
  const h = max(0, k - abs(a - b)) / k
  return min(a, b) - h * h * k * 0.25
}

function lump(b) {
  const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(...(b.rot || [0, 0, 0]), 'YXZ')).invert().elements
  const R = max(...b.r)
  return { ...b, m: Array.from(m), k: b.k || 0.01, lo: b.c.map((v) => v - R), hi: b.c.map((v) => v + R) }
}
function inLump(b, x, y, z) {
  const e = b.m
  const px = x - b.c[0],
    py = y - b.c[1],
    pz = z - b.c[2]
  const qx = (e[0] * px + e[4] * py + e[8] * pz) / b.r[0],
    qy = (e[1] * px + e[5] * py + e[9] * pz) / b.r[1],
    qz = (e[2] * px + e[6] * py + e[10] * pz) / b.r[2]
  const k0 = hypot(qx, qy, qz),
    k1 = hypot(qx / b.r[0], qy / b.r[1], qz / b.r[2])
  return k1 < 1e-6 ? -min(...b.r) : (k0 * (k0 - 1)) / k1
}
// Both sides of a list of lumps given for the left.
export const bothSides = (list) => list.flatMap((b) => (b.c[0] ? [b, { ...b, c: [-b.c[0], b.c[1], b.c[2]], rot: b.rot && [b.rot[0], -b.rot[1], -b.rot[2]] }] : [b]))
// The same tube on the other side, with its bones renamed from L to R.
const other = (bone) => bone.replace(/^L/, 'R')
export const mirrored = (t) => ({
  ...t,
  twin: t,
  name: other(t.name),
  stations: t.stations.map((s) => ({
    ...s,
    p: [-s.p[0], s.p[1], s.p[2]],
    b: typeof s.b === 'string' ? other(s.b) : Object.fromEntries(Object.entries(s.b).map(([n, v]) => [other(n), v])),
  })),
})

// Mesh an animal. `coarse` divides the rings and the sides: 1 is the full
// body, 3 the light one for the streets. A step (yield) every thirty
// vertices. Lumps marked `fine` are left out of light bodies. `scale` is
// about how large the animal is beside a dog, for how far parts reach.
export function* sculpted({ tubes, lumps = [], scale = 1 }, coarse = 1) {
  const all = []
  for (const t of tubes) all.push(prepare(t, coarse > 1.5 ? 3 : 4))
  const bumps = lumps.filter((b) => !b.fine || coarse < 1.5).map(lump)
  yield
  const reach = 0.035 * scale
  const near = (b, x, y, z, r) => x > b.lo[0] - r && x < b.hi[0] + r && y > b.lo[1] - r && y < b.hi[1] + r && z > b.lo[2] - r && z < b.hi[2] + r
  // Distance to the surface of the body, or of one group of its tubes.
  const at = (x, y, z, group) => {
    let d = 0.2
    for (const t of all) {
      if (t.group !== group || !near(t, x, y, z, reach)) continue
      d = join(d, outside(t, x, y, z), t.k || 0.014 * scale)
    }
    for (const b of bumps) {
      if (b.group !== group || !near(b, x, y, z, 0.02 * scale)) continue
      const q = inLump(b, x, y, z)
      d = b.cut ? -join(-d, q, b.k) : join(d, q, b.k)
    }
    return d
  }
  const grad = (x, y, z, group, g, e = 0.0022 * scale) => {
    // Four points of a tetrahedron.
    const a = at(x + e, y - e, z - e, group),
      b = at(x - e, y - e, z + e, group),
      c = at(x - e, y + e, z - e, group),
      d = at(x + e, y + e, z + e, group)
    g[0] = a - b - c + d
    g[1] = -a - b + c + d
    g[2] = -a + b - c + d
    const l = hypot(g[0], g[1], g[2]) || 1
    g[0] /= l
    g[1] /= l
    g[2] /= l
    return l / (4 * e)
  }
  const pos = [],
    norm = [],
    index = [],
    bones = [],
    weights = [],
    tags = [],
    ao = [],
    flow = [],
    along = [],
    coat = [],
    hidden = [],
    // Surface that a nearer part covers as well.
    double = []
  const g = [0, 0, 0]
  const groups = [...new Set(all.map((t) => t.group))]
  let work = 0
  // The body is the same on both sides, so half of it is worked out and the
  // rest is copied across: from vertex `i`, turned over.
  const swap = (bone) => bone && (bone[0] === 'L' ? 'R' + bone.slice(1) : bone[0] === 'R' ? 'L' + bone.slice(1) : bone)
  const copy = (i, tag) => {
    for (const list of [pos, norm, flow, coat]) list.push(-list[i * 3], list[i * 3 + 1], list[i * 3 + 2])
    for (const list of [ao, along, hidden, double]) list.push(list[i])
    for (let k = i * 4; k < i * 4 + 4; k++) {
      bones.push(swap(bones[k]))
      weights.push(weights[k])
    }
    tags.push(tag)
  }
  const bases = new Map()
  for (const [n, t] of all.entries()) {
    const R = max(t.least?.[0] || 4, round((t.rings || 12) / pow(coarse, t.thrift ?? 0.75)))
    const N = max(t.least?.[1] || 5, round((t.sides || 10) / pow(coarse, t.thrift ?? 0.75)))
    // Rings spaced by length and by how closely each station asks for them.
    const run = new Float64Array(t.m)
    for (let i = 1; i < t.m; i++) run[i] = run[i - 1] + (t.s[i] - t.s[i - 1]) * (t.n[i] + t.n[i - 1])
    const base = pos.length / 3
    bases.set(tubes[n], base)
    const twin = bases.get(t.twin)
    const middle = t.x.every((x) => x === 0)
    let i = 0
    // Rings, and a point to close each end.
    for (let r = 0; r <= R + 1; r++) {
      if (r === R) i = 0
      const cap = r === R ? 0 : r > R ? R - 1 : -1
      const want = (run[t.m - 1] * (cap < 0 ? r : cap)) / (R - 1)
      while (i < t.m - 2 && run[i + 1] < want) i++
      const f = min(1, max(0, (want - run[i]) / (run[i + 1] - run[i] || 1)))
      const v = (k) => t[k][i] * (1 - f) + t[k][i + 1] * f
      const x = v('x'),
        y = v('y'),
        z = v('z'),
        w = v('w'),
        a = v('a'),
        c = v('c'),
        e = v('e'),
        q = v('q'),
        s = v('s')
      const ty = v('ty'),
        tz = v('tz')
      for (let j = 0; j < (cap < 0 ? N : 1); j++) {
        const o = (tau * j) / N
        const S = cap < 0 ? sin(o) : 0,
          C = cap < 0 ? cos(o) : 0
        if (twin !== undefined || (middle && j > N / 2)) {
          const row = cap < 0 ? r * N + ((N - j) % N) : R * N + (r - R)
          copy((twin ?? base) + row, typeof t.tag === 'function' ? t.tag(s, S, C) : t.tag)
          continue
        }
        const V = sign(C) * pow(abs(C), 2 / q),
          U = sign(S) * pow(abs(S), 2 / q)
        const h = V > 0 ? a * V : c * V
        let px = x + w * (1 + e * V) * U,
          py = y + h * tz,
          pz = z - h * ty
        // Out to the blended surface, unless well inside another part.
        if (cap >= 0) {
          // Out along the line to where the body ends.
          const out = (cap ? 1 : -1) * 0.3 * min(w, a + c)
          py += ty * out
          pz += tz * out
        }
        let d = at(px, py, pz, t.group)
        const deep = d < -(t.sink || 0.016 * scale)
        if (!deep)
          for (let n = 0; n < 3 && abs(d) > 0.0003 * scale; n++) {
            const l = grad(px, py, pz, t.group, g)
            const step = max(-0.014 * scale, min(0.014 * scale, d / max(0.5, l)))
            px -= g[0] * step
            py -= g[1] * step
            pz -= g[2] * step
            d = at(px, py, pz, t.group)
          }
        if (t.floor !== undefined && py < t.floor) py = t.floor
        // A part kept whole has its own surface under the legs, to show when
        // a leg swings far from where it was made.
        const under = deep && t.whole
        hidden.push(deep && !under)
        grad(px, py, pz, t.group, g)
        if (under) {
          const e = 0.002 * scale
          for (let k = 0; k < 3; k++) {
            const a = [px, py, pz],
              b = [px, py, pz]
            a[k] += e
            b[k] -= e
            g[k] = outside(t, ...a) - outside(t, ...b)
          }
          const l = hypot(g[0], g[1], g[2]) || 1
          for (let k = 0; k < 3; k++) g[k] /= l
        }
        pos.push(px, py, pz)
        norm.push(g[0], g[1], g[2])
        // How open the surface is, for shading the creases.
        let open = 0
        for (const far of [0.012 * scale, 0.045 * scale]) {
          let d = 1
          for (const k of groups) d = min(d, at(px + g[0] * far, py + g[1] * far, pz + g[2] * far, k))
          open += min(1, max(0, d / far))
        }
        ao.push(under ? 0.7 : open / 2)
        // Bones by the nearness of the tubes, so where two parts share a
        // surface both move alike. Legs do not pull on each other.
        const by = new Map()
        let first = null
        const list = []
        for (const o of all) {
          if (o.group !== t.group || !near(o, px, py, pz, 0.03 * scale)) continue
          const d = outside(o, px, py, pz)
          list.push([d, o, on])
          if (!first || d < first[0]) first = list.at(-1)
        }
        if (!first) list.push((first = [0, t, i + f]))
        const own = list.find((o) => o[1] === t)
        double.push(!t.whole && own && own[0] - first[0] > (coarse > 1.5 ? 0.0095 : 0.009) * scale ? 1 : 0)
        let ly = 0,
          lz = 0
        for (const [d, o, k] of list) {
          if (o !== first[1] && o.limb && first[1].limb) continue
          const n = min(o.m - 2, Math.floor(k)),
            u = k - n
          // The hair lies along the tubes, going from one way to the other
          // where they meet.
          const l = exp(-(d - first[0]) / (0.016 * scale)) * (o.lie || 1)
          ly += l * o.ty[n]
          lz += l * o.tz[n]
          const w = exp(-(d - first[0]) / ((o.limb || first[1].limb ? 0.02 : 0.009) * scale))
          if (w < 0.02) continue
          o.names.forEach((name, q) => {
            const v = w * (o.b[q][n] * (1 - u) + o.b[q][n + 1] * u)
            if (v > 0) by.set(name, (by.get(name) || 0) + v)
          })
        }
        const top = [...by].sort((a, b) => b[1] - a[1]).slice(0, 4)
        const sum = top.reduce((a, [, w]) => a + w, 0) || 1
        for (let k = 0; k < 4; k++) {
          bones.push(top[k] ? top[k][0] : null)
          weights.push(top[k] ? top[k][1] / sum : 0)
        }
        tags.push(typeof t.tag === 'function' ? t.tag(s, S, C) : t.tag)
        along.push(s)
        const m = hypot(ly, lz) || 1
        ly /= m
        lz /= m
        const dot = ly * g[1] + lz * g[2]
        const fx = -g[0] * dot,
          fy = ly - g[1] * dot,
          fz = lz - g[2] * dot
        const l = hypot(fx, fy, fz)
        if (l > 0.05) flow.push(fx / l, fy / l, fz / l)
        else flow.push(0, 0, 0)
        // Where the coat's noise is read: across from the tube's own line and
        // on along it, so that the hair does not swirl round the origin.
        coat.push(px - x, py - y + ty * s, pz - z + tz * s)
        if (++work % 30 === 0) yield
      }
    }
    for (let j = 0; j < N; j++) {
      const k = (j + 1) % N,
        first = base + R * N,
        last = base + (R - 1) * N
      if (!(hidden[first] && hidden[base + j])) index.push(first, base + j, base + k)
      if (!(hidden[first + 1] && hidden[last + j])) index.push(first + 1, last + k, last + j)
    }
    // Quads between the rings. Those buried inside another part are left out,
    // and those where the other part has the same surface.
    const spare = (a, b, c) => (hidden[a] && hidden[b] && hidden[c]) || (double[a] && double[b] && double[c])
    for (let r = 0; r < R - 1; r++)
      for (let j = 0; j < N; j++) {
        const a = base + r * N + j,
          b = base + r * N + ((j + 1) % N),
          c = b + N,
          d = a + N
        if (!spare(a, b, c)) index.push(a, c, b)
        if (!spare(a, c, d)) index.push(a, d, c)
      }
  }
  yield
  // Leave out the vertices no triangle uses.
  const use = new Int32Array(pos.length / 3).fill(-1)
  let n = 0
  for (const i of index) if (use[i] < 0) use[i] = n++
  const pick = (list, k, out) => {
    for (let i = 0; i < use.length; i++) if (use[i] >= 0) for (let q = 0; q < k; q++) out[use[i] * k + q] = list[i * k + q]
    return out
  }
  return {
    count: n,
    index: index.map((i) => use[i]),
    pos: pick(pos, 3, new Float32Array(n * 3)),
    norm: pick(norm, 3, new Float32Array(n * 3)),
    flow: pick(flow, 3, new Float32Array(n * 3)),
    ao: pick(ao, 1, new Float32Array(n)),
    along: pick(along, 1, new Float32Array(n)),
    coat: pick(coat, 3, new Float32Array(n * 3)),
    weights: pick(weights, 4, new Float32Array(n * 4)),
    bones: pick(bones, 4, new Array(n * 4)),
    tags: pick(tags, 1, new Array(n)),
  }
}

// A small sheet of nu by nv quads fixed to one bone: an ear, an eyelid.
// `at(u, v)` gives a point in the model frame and `color(u, v)` its colour;
// normals come from the sheet, turned over with `flip`. `round` joins the
// two ends of u. `marks(u, v)` gives a second colour as { mark, edge }.
export function sheet(rig, bone, nu, nv, at, color, { nap, flow = [0, 0, 0], flip = false, round = false, marks = null } = {}) {
  const pos = [],
    norm = [],
    col = [],
    naps = [],
    lie = [],
    index = [],
    mark = [],
    edge = []
  const a = new T.Vector3(),
    b = new T.Vector3()
  const e = 0.02
  // A row drawn in to a point has no triangles along it.
  const same = (i, j) => abs(pos[i * 3] - pos[j * 3]) + abs(pos[i * 3 + 1] - pos[j * 3 + 1]) + abs(pos[i * 3 + 2] - pos[j * 3 + 2]) < 1e-6
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const u = i / nu,
        v = j / nv
      const p = at(u, v)
      pos.push(...p)
      const u0 = round ? u - e : max(0, u - e),
        u1 = round ? u + e : min(1, u + e),
        v0 = max(0, v - e),
        v1 = min(1, v + e)
      const p0 = at(u0, v),
        p1 = at(u1, v),
        q0 = at(u, v0),
        q1 = at(u, v1)
      a.set(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2])
      b.set(q1[0] - q0[0], q1[1] - q0[1], q1[2] - q0[2])
      a.cross(b).normalize()
      if (flip) a.negate()
      norm.push(a.x, a.y, a.z)
      const c = color(u, v)
      col.push(c.r, c.g, c.b)
      naps.push(...nap)
      lie.push(...(typeof flow === 'function' ? flow(u, v) : flow))
      if (marks) {
        const m = marks(u, v)
        mark.push(...m.mark)
        edge.push(...m.edge)
      }
      if (i && j) {
        const k = j * (nu + 1) + i,
          l = k - nu - 1
        if (!same(k, k - 1)) index.push(k, flip ? l : k - 1, flip ? k - 1 : l)
        if (!same(l, l - 1)) index.push(l, flip ? l - 1 : k - 1, flip ? k - 1 : l - 1)
      }
    }
  const n = pos.length / 3
  rig.skin({
    pos,
    norm,
    color: col,
    index,
    nap: naps,
    flow: lie,
    mark: marks && mark,
    edge: marks && edge,
    bones: Array.from({ length: n * 4 }, (_, i) => (i % 4 ? null : bone)),
    weights: Array.from({ length: n * 4 }, (_, i) => (i % 4 ? 0 : 1)),
  })
}
