// The same thing drawn again, finely, for a close look.
//
// Goods in the street are drawn with few triangles, because there are
// thousands of them. When Will looks closely at one it is drawn a second time
// by the same function, with the batch's own box, cylinder, ball and skin of
// points changed for these. So it is the same thing in the same place, with
// round rims, softened edges and a surface that can be seen into. The skin
// of points goes through a curve, and keeps the corners that were sharp.
//
//   finely(b, near, draw)   draws into b.bins with b.near set
//
// A function that draws can ask for more where there is a `b.near`: stitches,
// a maker's mark, the pins in a paper. `b.near.r()` is a random number that
// belongs to this one thing. `b.stuff = 'felt'` says what the next pieces are
// made of (stuffs.js), and means nothing in the street.
import { Color, Matrix3, Matrix4, Quaternion, Euler, Vector3 } from 'three'
import { raw } from '../../players/geometry.js'
import { rng } from '../../world/random.js'
import { numberOf, usual } from './stuffs.js'

const { sin, cos, abs, min, max, round, ceil, hypot, sqrt, acos, PI } = Math
const TAU = PI * 2
const clamp = (v, a, b) => max(a, min(b, v))
const v = new Vector3(), q = new Quaternion(), m4 = new Matrix4(), m3 = new Matrix3(), e = new Euler(), ink = new Color()

export class Near {
  // `level` is 1 for the thing itself and less for what lies about it. `fine`
  // is how finely it is cut, which is less for a heap of many pieces: `n` is
  // the number of triangles it has in the street.
  constructor(kind, seed, level = 1, n = 0) {
    this.kind = kind
    this.level = level
    this.fine = level * min(1, sqrt(1500 / (n || 1)))
    this.r = rng((abs(Math.sin(seed * 12.9898) * 43758.5453) * 65536) >>> 0)
    this.r()
    this.pieces = 0
    this.seen = []
  }
  // What can be seen on this one and no other. The words of the close look
  // take it up, so say only what has just been drawn.
  tell(words) {
    if (this.level === 1 && !this.seen.includes(words)) this.seen.push(words)
  }
  // True for a share of things.
  some(share) {
    return this.r() < share
  }
  between(a, b) {
    return a + (b - a) * this.r()
  }
  pick(list) {
    return list[Math.floor(this.r() * list.length)]
  }
}

// ---- the batch's lists. `at` is where a point is on its own piece, in
// metres, with x along the grain; `web` is the same on a cloth, warp and
// weft; `stuff` is what it is made of, and a number for the piece.

function binOf(b, skin) {
  let bin = b.bins.get(skin)
  if (!bin) b.bins.set(skin, (bin = { pos: [], norm: [], color: [], uv: [], index: [], kind: [], shade: [], at: [], stuff: [] }))
  return bin
}
const stuffOf = (b, skin) => numberOf(b.stuff || usual(b.near.kind, skin))

function matrix(b, x, y, z, w, h, d, rotation) {
  if (rotation instanceof Quaternion || rotation?.isQuaternion) q.copy(rotation)
  else if (rotation) q.setFromEuler(e.set(rotation[0], rotation[1], rotation[2], 'YXZ'))
  else q.identity()
  m4.compose(v.set(x, y, z), q, new Vector3(w, h, d)).premultiply(b.frame)
  m3.getNormalMatrix(m4)
}
// Points, their normals, places and triangles, through the matrix just set.
function put(b, skin, pos, norm, at, web, index, color, shade) {
  const bin = binOf(b, skin), first = bin.pos.length / 3, stuff = stuffOf(b, skin), piece = (++b.near.pieces * 0.618034) % 1
  ink.set(color)
  for (let i = 0; i < pos.length; i += 3) {
    v.set(pos[i], pos[i + 1], pos[i + 2]).applyMatrix4(m4)
    bin.pos.push(v.x, v.y, v.z)
    v.set(norm[i], norm[i + 1], norm[i + 2]).applyMatrix3(m3).normalize()
    bin.norm.push(v.x, v.y, v.z)
    const k = 0.95 * (shade ? shade[i / 3] : 1)
    bin.color.push(ink.r * k, ink.g * k, ink.b * k)
    bin.at.push(at[i], at[i + 1], at[i + 2])
    const j = (i / 3) * 2
    bin.uv.push(web ? web[j] : at[i], web ? web[j + 1] : at[i + 1] + at[i + 2])
    bin.stuff.push(stuff, piece)
  }
  for (const i of index) bin.index.push(i + first)
}

// ---- curves

// A line of points of any width made `k` times as close, by a curve through
// them. Where the line turns sharply the corner is kept.
export function closer(line, k, round = false) {
  const n = line.length - 1, size = line[0].length
  if (k < 2 || n < 1) return line
  const gap = [], way = []
  for (let i = 0; i < n; i++) {
    const a = line[i], c = line[i + 1], d = hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2])
    gap.push(d)
    way.push(d > 1e-7 ? [(c[0] - a[0]) / d, (c[1] - a[1]) / d, (c[2] - a[2]) / d] : null)
  }
  const slope = line.map((p, i) => {
    const l = i ? i - 1 : round ? n - 1 : -1, r = i < n ? i : round ? 0 : -1
    if (l < 0 || r < 0) return null
    const a = way[l], c = way[r]
    if (!a || !c) return null
    const turn = a[0] * c[0] + a[1] * c[1] + a[2] * c[2]
    const keep = clamp((turn - 0.12) / 0.34, 0, 1)
    if (!keep) return null
    const g0 = gap[l], g1 = gap[r], A = line[i ? i - 1 : n - 1], C = line[i < n ? i + 1 : 1]
    return p.map((s, j) => keep * (((s - A[j]) / g0) * g1 + ((C[j] - s) / g1) * g0) / (g0 + g1))
  })
  const out = []
  for (let i = 0; i < n; i++) {
    const a = line[i], c = line[i + 1], g = gap[i], sa = slope[i], sc = slope[i + 1]
    // A long straight side is not bent by a small moulding at its end.
    const before = i ? gap[i - 1] : round ? gap[n - 1] : g, after = i < n - 1 ? gap[i + 1] : round ? gap[0] : g
    const bendA = min(1, (1.4 * before) / (g || 1)) ** 2, bendC = min(1, (1.4 * after) / (g || 1)) ** 2
    for (let s = 0; s < k; s++) {
      const t = s / k, t2 = t * t, t3 = t2 * t
      const h1 = 2 * t3 - 3 * t2 + 1, h2 = t3 - 2 * t2 + t, h3 = 3 * t2 - 2 * t3, h4 = t3 - t2
      // Beside a corner the line runs straight into it.
      const p = new Array(size)
      for (let j = 0; j < size; j++) {
        const flat = (c[j] - a[j]) / (g || 1)
        p[j] = h1 * a[j] + h2 * g * (sa ? flat + (sa[j] - flat) * bendA : flat) + h3 * c[j] + h4 * g * (sc ? flat + (sc[j] - flat) * bendC : flat)
      }
      out.push(p)
    }
  }
  out.push(line[n].slice())
  return out
}
// How many parts to cut a step of `long` metres into.
const cuts = (b, long, most = 8) => clamp(round((long / 0.0028) * b.near.fine), 1, most)

// ---- pieces

// A skin of points, as grid() in places/shapes.js has it.
export function skin(b, nu, nv, fn, color, kind, { round: closed = false, shade, size } = {}) {
  const rows = []
  for (let j = 0; j <= nv; j++) {
    const row = []
    for (let i = 0; i <= nu; i++) row.push([...fn(i / nu, j / nv), shade ? shade(i / nu, j / nv) : 1])
    rows.push(row)
  }
  let wide = 0, tall = 0
  for (let j = 0; j <= nv; j += max(1, nv >> 2)) for (let i = 0; i < nu; i++) wide = max(wide, hypot(rows[j][i + 1][0] - rows[j][i][0], rows[j][i + 1][1] - rows[j][i][1], rows[j][i + 1][2] - rows[j][i][2]))
  for (let i = 0; i <= nu; i += max(1, nu >> 2)) for (let j = 0; j < nv; j++) tall = max(tall, hypot(rows[j + 1][i][0] - rows[j][i][0], rows[j + 1][i][1] - rows[j][i][1], rows[j + 1][i][2] - rows[j][i][2]))
  const most = max(1, Math.floor(sqrt((26000 * b.near.fine) / ((nu + 1) * (nv + 1)))))
  const ku = cuts(b, wide, min(8, most)), kv = cuts(b, tall, min(8, most))
  const across = rows.map((r) => closer(r, ku, closed))
  const NU = across[0].length - 1, columns = []
  for (let i = 0; i <= NU; i++) columns.push(closer(across.map((r) => r[i]), kv))
  const NV = columns[0].length - 1
  const pos = [], uv = [], index = [], tones = [], at = [], web = []
  // How long it is each way, along its middle.
  let W = size?.[0], H = size?.[1]
  if (!W) {
    const mid = across[across.length >> 1]
    W = mid.slice(1).reduce((s, p, i) => s + hypot(p[0] - mid[i][0], p[1] - mid[i][1], p[2] - mid[i][2]), 0)
    const up = columns[NU >> 1]
    H = up.slice(1).reduce((s, p, i) => s + hypot(p[0] - up[i][0], p[1] - up[i][1], p[2] - up[i][2]), 0)
  }
  for (let j = 0; j <= NV; j++)
    for (let i = 0; i <= NU; i++) {
      const p = columns[i][j]
      pos.push(p[0], p[1], p[2])
      at.push(p[0], p[1], p[2])
      tones.push(p[3])
      web.push((i / NU) * W, (j / NV) * H)
      uv.push(0, 0)
      if (!i || !j) continue
      const k = j * (NU + 1) + i
      index.push(k - NU - 2, k - NU - 1, k, k - NU - 2, k, k - 1)
    }
  const geo = raw(pos, uv, index), n = geo.attributes.normal
  if (closed)
    for (let j = 0; j <= NV; j++) {
      const a = j * (NU + 1), c = a + NU
      const s = [n.getX(a) + n.getX(c), n.getY(a) + n.getY(c), n.getZ(a) + n.getZ(c)], len = hypot(...s) || 1
      for (const k of [a, c]) n.setXYZ(k, s[0] / len, s[1] / len, s[2] / len)
    }
  // Where a row draws in to a point, its corners share one normal.
  for (const j of [0, NV]) {
    const a = j * (NU + 1), p = columns[0][j]
    if (columns.some((c) => hypot(c[j][0] - p[0], c[j][1] - p[1], c[j][2] - p[2]) > 1e-5)) continue
    const s = [0, 0, 0]
    for (let i = 0; i <= NU; i++) (s[0] += n.getX(a + i)), (s[1] += n.getY(a + i)), (s[2] += n.getZ(a + i))
    const len = hypot(...s)
    if (len > 1e-6) for (let i = 0; i <= NU; i++) n.setXYZ(a + i, s[0] / len, s[1] / len, s[2] / len)
  }
  matrix(b, 0, 0, 0, 1, 1, 1)
  put(b, kind, pos, n.array, at, web, index, color, tones)
}

// Turned on a wheel or a lathe: [height, radius, shade, colour] from the foot.
export function wheel(b, x, y, z, profile, color, kind, w = 1, h = 1, d = w, rotation = null, sides = 0, facets = null) {
  const n0 = profile.length - 1
  let R = 0
  for (const p of profile) R = max(R, abs(p[1]) * max(abs(w), abs(d)))
  const n = sides || clamp(round(((TAU * R) / 0.0024) * b.near.fine), 10, 84)
  const line = profile.map((p, i) => [p[1] * w, p[0] * h, 0, p[2] ?? 1, i])
  let long = 0
  for (let i = 0; i < n0; i++) long = max(long, hypot(line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1]))
  // A long straight side is cut finely as well as a short curved one.
  const dense = closer(line, clamp(cuts(b, long, 9), 3, 9)), last = dense.length
  const pos = [], norm = [], at = [], web = [], index = [], tones = [], tints = []
  let run = 0
  const side = dense.map((p, i) => {
    const a = dense[max(0, i - 1)], c = dense[min(last - 1, i + 1)]
    let nx = c[1] - a[1], ny = -(c[0] - a[0])
    const len = hypot(nx, ny)
    if (i) run += hypot(p[0] - dense[i - 1][0], p[1] - dense[i - 1][1])
    return { nx: len ? nx / len : 0, ny: len ? ny / len : 1, run }
  })
  for (let j = 0; j < last; j++) {
    const [rad, up, , tone, row] = dense[j], s = side[j]
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * TAU, sa = sin(a), ca = cos(a), cut = facets ? facets(a, row) : 1
      pos.push(sa * rad * cut, up, (ca * rad * cut * d) / w)
      norm.push(sa * s.nx, s.ny, ca * s.nx)
      at.push(up, sa * rad, ca * rad)
      web.push((i / n) * TAU * R, s.run)
      tones.push(tone)
      tints.push(row)
      if (!i || !j) continue
      const k = j * (n + 1) + i
      index.push(k - n - 2, k - n - 1, k, k - n - 2, k, k - 1)
    }
  }
  matrix(b, x, y, z, 1, 1, 1, rotation)
  const bin = binOf(b, kind), from = bin.color.length
  put(b, kind, pos, norm, at, web, index, color, tones)
  // Some rings may be of another colour: a gilt lip on a silver cup.
  if (profile.some((p) => p[4] !== undefined)) {
    const own = new Color()
    tints.forEach((row, i) => {
      const p = profile[round(row)]
      if (p[4] === undefined) return
      own.set(p[4])
      const k = 0.95 * tones[i]
      bin.color[from + i * 3] = own.r * k
      bin.color[from + i * 3 + 1] = own.g * k
      bin.color[from + i * 3 + 2] = own.b * k
    })
  }
}

// A mesh, with a colour at every point if it has `tints`. Each triangle is
// bent to meet its neighbours smoothly (Vlachos and others, Curved PN
// Triangles, 2001).
export function mesh(b, geometry, tints, x, y, z, w, h, d, color, rotation, kind = 'base', k = 1) {
  const { position: P, normal: N } = geometry.attributes, list = geometry.index?.array || Array.from({ length: P.count }, (_, i) => i)
  const S = [abs(w), abs(h), abs(d)], get = (a, i) => [a.getX(i), a.getY(i), a.getZ(i)]
  // Enough to make the longest edge short, within reason for the whole.
  let long = 0
  for (let i = 0; i < min(list.length, 900); i += 3) {
    const a = get(P, list[i]), c = get(P, list[i + 1])
    long = max(long, hypot((a[0] - c[0]) * S[0], (a[1] - c[1]) * S[1], (a[2] - c[2]) * S[2]))
  }
  const n = clamp(min(round((long / 0.0034) * b.near.fine), Math.floor(sqrt((10000 * b.near.fine) / (list.length / 3)))), 1, 7)
  const pos = [], norm = [], at = [], index = [], own = tints ? [] : null
  const dot = (a, c) => a[0] * c[0] + a[1] * c[1] + a[2] * c[2]
  for (let t = 0; t < list.length; t += 3) {
    const I = [list[t], list[t + 1], list[t + 2]], p = I.map((i) => get(P, i)), m = I.map((i) => get(N, i)), first = pos.length / 3
    // The control point a third of the way from corner i to corner j.
    const third = (i, j) => { const g = dot([p[j][0] - p[i][0], p[j][1] - p[i][1], p[j][2] - p[i][2]], m[i]); return [0, 1, 2].map((q) => (2 * p[i][q] + p[j][q] - g * m[i][q]) / 3) }
    const [c21, c12, c32, c23, c13, c31] = [third(0, 1), third(1, 0), third(1, 2), third(2, 1), third(2, 0), third(0, 2)]
    const mid = [0, 1, 2].map((q) => { const E = (c21[q] + c12[q] + c32[q] + c23[q] + c13[q] + c31[q]) / 6, V = (p[0][q] + p[1][q] + p[2][q]) / 3; return E + (E - V) / 2 })
    for (let j = 0; j <= n; j++)
      for (let i = 0; i <= n - j; i++) {
        const u = i / n, v1 = j / n, o = 1 - u - v1, X = [0, 0, 0], M = [0, 0, 0]
        for (let q = 0; q < 3; q++) {
          X[q] = n === 1 ? o * p[0][q] + u * p[1][q] + v1 * p[2][q]
            : p[0][q] * o ** 3 + p[1][q] * u ** 3 + p[2][q] * v1 ** 3 + 3 * (c21[q] * o * o * u + c12[q] * o * u * u + c31[q] * o * o * v1 + c13[q] * o * v1 * v1 + c23[q] * u * v1 * v1 + c32[q] * u * u * v1) + 6 * mid[q] * o * u * v1
          M[q] = o * m[0][q] + u * m[1][q] + v1 * m[2][q]
        }
        pos.push(...X)
        norm.push(...M)
        at.push(X[0] * S[0], X[1] * S[1], X[2] * S[2])
        own?.push(...[0, 1, 2].map((q) => o * tints[I[0] * 3 + q] + u * tints[I[1] * 3 + q] + v1 * tints[I[2] * 3 + q]))
      }
    const row = (j) => first + j * (n + 1) - (j * (j - 1)) / 2
    for (let j = 0; j < n; j++) for (let i = 0; i < n - j; i++) {
      index.push(row(j) + i, row(j) + i + 1, row(j + 1) + i)
      if (i < n - j - 1) index.push(row(j) + i + 1, row(j + 1) + i + 1, row(j + 1) + i)
    }
  }
  matrix(b, x, y, z, w, h, d, rotation)
  const bin = binOf(b, kind), from = bin.color.length
  put(b, kind, pos, norm, at, null, index, color)
  own?.forEach((q, i) => (bin.color[from + i] *= q * k))
}

// ---- what takes the place of the batch's own

const own = {
  round(n) {
    return n > 4 ? clamp(round(n * (1.4 + 1.2 * this.near.fine)), 12, 48) : n
  },
  box(x, y, z, w, h, d, c, r, s = 'base') {
    const W = [abs(w) / 2, abs(h) / 2, abs(d) / 2], least = min(...W)
    const soft = min(least * 0.55, s === 'wood' ? 0.0022 : s === 'metal' ? 0.0011 : 0.0017)
    const long = W.indexOf(max(...W)), other = [0, 1, 2].filter((k) => k !== long)
    const pos = [], norm = [], at = [], index = []
    const steps = (half) => [-half, -half + soft * 0.3, -half + soft, half - soft, half - soft * 0.3, half]
    const off = this.near.pieces * 0.37
    for (let k = 0; k < 3; k++)
      for (const sign of [-1, 1]) {
        const [i1, i2] = [(k + 1) % 3, (k + 2) % 3], A = steps(W[i1]), B = steps(W[i2]), first = pos.length / 3
        for (let j = 0; j < 6; j++)
          for (let i = 0; i < 6; i++) {
            const p = [0, 0, 0]
            p[k] = sign * W[k]
            p[i1] = A[i]
            p[i2] = B[j]
            const inner = p.map((t, m) => clamp(t, -W[m] + soft, W[m] - soft)), away = p.map((t, m) => t - inner[m])
            const len = hypot(...away) || 1, n = away.map((t) => t / len)
            const P = inner.map((t, m) => t + n[m] * soft)
            pos.push(...P)
            norm.push(...n)
            at.push(P[long] + off, P[other[0]] + off * 0.7, P[other[1]] - off * 0.4)
            if (!i || !j) continue
            const o = first + j * 6 + i
            if (sign > 0) index.push(o - 7, o - 6, o, o - 7, o, o - 1)
            else index.push(o - 7, o, o - 6, o - 7, o - 1, o)
          }
      }
    matrix(this, x, y, z, 1, 1, 1, r)
    put(this, s, pos, norm, at, null, index, c)
  },
  cyl(x, y, z, rt, rb, h, c, n = 10, r = null, s = 'base') {
    if (n === 4 && max(rt, rb) > 0.02) return own.add.call(this, prism(rt, rb, h), x, y, z, 1, 1, 1, c, r, s)
    const R = max(rt, rb), soft = min(R * 0.3, abs(h) * 0.3, 0.0016), H = h / 2
    const line = [[-H, 0], [-H, max(0, rb - soft)], [-H + soft * 0.3, max(0, rb - soft * 0.3)], [-H + soft, rb]]
    // A long staff bends the light along its length, so it has rings.
    if (h > R * 3) for (const t of [0.25, 0.5, 0.75]) line.push([-H + h * t, rb + (rt - rb) * t])
    line.push([H - soft, rt], [H - soft * 0.3, max(0, rt - soft * 0.3)], [H, max(0, rt - soft)], [H, 0])
    wheel(this, x, y, z, line.map(([a, q]) => [a, q]), c, s, 1, 1, 1, r, clamp(round(((TAU * R) / 0.0022) * this.near.fine), R < 0.0012 ? 5 : 8, 72))
  },
  rod(a, b, r, c, n = 6, top = r, s = 'base') {
    const p = new Vector3(...a), t = new Vector3(...b), long = p.distanceTo(t)
    if (long < 1e-6) return
    const turn = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), t.clone().sub(p).normalize()), mid = p.lerp(t, 0.5)
    own.cyl.call(this, mid.x, mid.y, mid.z, top, r, long, c, 8, turn, s)
  },
  ball(x, y, z, w, h, d, c, r, n = 8, s = 'base') {
    const R = max(w, h, d) / 2, N = clamp(round(((TAU * R) / 0.0036) * this.near.fine), 8, 52), M = max(5, N >> 1)
    const pos = [], norm = [], at = [], index = []
    for (let j = 0; j <= M; j++)
      for (let i = 0; i <= N; i++) {
        const a = (i / N) * TAU, p = (j / M) * PI, X = sin(p) * sin(a), Y = cos(p), Z = sin(p) * cos(a)
        pos.push(X * 0.5, Y * 0.5, Z * 0.5)
        norm.push(X, Y, Z)
        at.push(X * 0.5 * w, Y * 0.5 * h, Z * 0.5 * d)
        if (!i || !j) continue
        const k = j * (N + 1) + i
        index.push(k - N - 2, k, k - N - 1, k - N - 2, k - 1, k)
      }
    matrix(this, x, y, z, w, h, d, r)
    put(this, s, pos, norm, at, null, index, c)
  },
  oval(x, y, z, w, h, d, c, r) {
    own.ball.call(this, x, y, z, w, h, d, c, r)
  },
  lathe(x, y, z, profile, c, n = 12, depth = 1, fold = 0) {
    if (fold || profile.some((p) => p[2])) {
      const last = profile.length - 1
      return skin(this, own.round.call(this, n), last, (u, t) => {
        const [py, rad, off = 0] = profile[round(t * last)], a = u * TAU, k = rad * (1 - fold * (0.5 - 0.5 * cos(a * (n / 2))))
        return [x + sin(a) * k, y + py, z + (cos(a) * k + off) * depth]
      }, c, 'base', { round: true })
    }
    wheel(this, x, y, z, profile.map(([a, q]) => [a, q]), c, 'base', 1, 1, depth)
  },
  // Any other shape is cut finer and rounded out by its own normals.
  add(geometry, x, y, z, w, h, d, color, rotation, s = 'base') {
    mesh(this, geometry, null, x, y, z, w, h, d, color, rotation, s)
  },
  face(p, q1, r, s, c, kind = 'wood', uv, shading) {
    const len = (a, k) => hypot(a[0] - k[0], a[1] - k[1], a[2] - k[2]), U = len(p, q1), V = len(q1, r)
    const A = new Vector3(...q1).sub(new Vector3(...p)), B = new Vector3(...s).sub(new Vector3(...p)), N = A.cross(B).normalize()
    const long = V > U, off = this.near.pieces * 0.37
    const at = [[0, 0], [U, 0], [U, V], [0, V]].flatMap(([a, k]) => (long ? [k + off, a, off] : [a + off, k, off]))
    matrix(this, 0, 0, 0, 1, 1, 1)
    put(this, kind, [...p, ...q1, ...r, ...s], [0, 1, 2, 3].flatMap(() => [N.x, N.y, N.z]), at, [0, 0, U, 0, U, V, 0, V], [0, 1, 2, 0, 2, 3], c, shading)
  },
  beam(p, t, w, d, c, s = 'wood') {
    const a = new Vector3(...p), k = new Vector3(...t), way = k.clone().sub(a), long = way.length(), mid = a.lerp(k, 0.5)
    own.box.call(this, mid.x, mid.y, mid.z, long, w, d, c, new Quaternion().setFromUnitVectors(new Vector3(1, 0, 0), way.normalize()), s)
  },
  pole(x, y, z, r, h, c, rot, s = 'wood') {
    own.cyl.call(this, x, y + h / 2, z, r, r, h, c, 12, rot, s)
  },
  grain() {},
  strip() {},
  lay() {},
  tabletop() {},
}
function prism(rt, rb, h) {
  const pos = [], norm = [], uv = [], index = []
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU, c = ((i + 1) / 4) * TAU, m = (a + c) / 2, k = pos.length / 3
    pos.push(sin(a) * rb, -h / 2, cos(a) * rb, sin(c) * rb, -h / 2, cos(c) * rb, sin(c) * rt, h / 2, cos(c) * rt, sin(a) * rt, h / 2, cos(a) * rt)
    for (let j = 0; j < 4; j++) norm.push(sin(m), 0, cos(m)), uv.push(0, 0)
    index.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }
  return raw(pos, uv, index, norm)
}

const swapped = ['bins', 'frame', 'boards', 'near', 'stuff', 'fine']
export function finely(b, near, frame, draw) {
  const was = Object.fromEntries(swapped.map((k) => [k, b[k]])), mine = Object.keys(own).filter((k) => Object.hasOwn(b, k))
  if (mine.length) throw Error('This batch has a ' + mine[0] + ' of its own')
  Object.assign(b, own, { bins: new Map(), frame, boards: null, near, stuff: undefined, fine: true })
  try {
    draw()
    return b.bins
  } finally {
    for (const k of Object.keys(own)) delete b[k]
    Object.assign(b, was)
  }
}
