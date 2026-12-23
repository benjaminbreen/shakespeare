// The fields: how the ground between the villages is divided, what stands on
// each piece in October, and what divides it from the next.
//
// The corners of the fields lie on a loose lattice, each pushed off its place,
// and a boundary runs from corner to corner with a crook in the middle. Some
// neighbours are thrown together into one larger piece. What a piece is used
// for follows the lie of the ground and the distance from London: gardens and
// cow pasture near the town, meadow by the water, corn on the slopes, woods
// and commons on the hills. See Sources.md for the evidence.
import { lie, beyond, bankside, toss, swell, smooth } from './lie.js'
import { placesNear } from './places.js'

const { floor, hypot, max, min, abs, cos, sin, sqrt, PI } = Math

// The lattice is turned, so that no field edge runs with the City's streets.
export const step = 102
const turn = 0.31, tc = cos(turn), ts = sin(turn)
const corners = new Map(), key = (i, j) => (i + 32768) * 65536 + (j + 32768)
export function corner(i, j) {
  const k = key(i, j)
  let p = corners.get(k)
  if (p) return p
  const u = (i + 0.62 * (toss(i, j, 1) - 0.5)) * step, v = (j + 0.62 * (toss(i, j, 2) - 0.5)) * step
  const x = u * tc - v * ts, z = u * ts + v * tc
  // Long bends, so that whole runs of fields swing together.
  p = [x + 46 * swell(x, z, 520, 21), z + 46 * swell(x, z, 520, 22)]
  if (corners.size > 60000) corners.clear()
  corners.set(k, p)
  return p
}

// What a piece of ground is. `hedged` is how likely its edges are to be a
// quick hedge; the rest are ditches, pales or nothing at all.
export const uses = ['pasture', 'meadow', 'stubble', 'plough', 'winter', 'fallow', 'wood', 'orchard', 'common', 'garden', 'marsh', 'hops', 'green']
const cells = new Map()
const root = (i, j) => {
  for (let k = 0; k < 3; k++) {
    const h = toss(i, j, 5)
    if (h < 0.2) i++
    else if (h < 0.33) j++
    else break
  }
  return [i, j]
}
export function field(i, j) {
  const k = key(i, j)
  let f = cells.get(k)
  if (f) return f
  const [ri, rj] = root(i, j)
  if (ri !== i || rj !== j) f = { ...field(ri, rj), i, j, ri, rj }
  else {
    const a = corner(i, j), b = corner(i + 1, j + 1), x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2
    const s = bankside(x, z), north = s.north, off = s.off, out = beyond(x, z), y = lie(x, z)
    const lot = toss(i, j, 6), own = toss(i, j, 7)
    // Broad tracts of wood, heath and open corn, each a mile or so across.
    const woody = swell(x, z, 640, 23) + 0.5 * swell(x, z, 260, 24) + 0.012 * max(0, y - 8)
    const heath = swell(x, z, 700, 25) + 0.4 * swell(x, z, 240, 26) + 0.01 * max(0, y - 14)
    const near = 1 - smooth(out, 60, 520)
    let village = null
    for (const p of placesNear(x, z, 210)) if (!p.gate && hypot(p.x - x, p.z - z) < 90 + 34 * p.size) village = p
    let use
    if (village) use = lot < 0.5 ? 'green' : lot < 0.8 ? 'orchard' : 'pasture'
    else if (off < 34 || (!north && y < -11.2 && off < 560 && lot < 0.66)) use = lot < 0.4 ? 'marsh' : lot < 0.75 ? 'meadow' : 'pasture'
    else if (near > 0.35 && lot < 0.4) use = north ? (lot < 0.16 ? 'garden' : 'pasture') : lot < 0.26 ? 'garden' : 'orchard'
    else if (woody > 0.52 && out > 200) use = 'wood'
    else if (heath > 0.62 && out > 260) use = 'common'
    else if (!north && z > 500 && y > -8 && lot < 0.1) use = 'hops'
    else {
      // Corn on the drier ground, grass on the wet clay.
      const corn = 0.5 + 0.35 * swell(x, z, 460, 27) - 0.3 * near
      if (lot < corn) use = own < 0.38 ? 'stubble' : own < 0.6 ? 'plough' : own < 0.86 ? 'winter' : 'fallow'
      else use = own < 0.24 ? 'meadow' : own < 0.93 ? 'pasture' : own < 0.97 ? 'orchard' : 'wood'
    }
    // Which way it was ploughed: with one of its longer sides.
    const c = corner(i + 1, j), d = corner(i, j + 1)
    const [e, g] = hypot(c[0] - a[0], c[1] - a[1]) > hypot(d[0] - a[0], d[1] - a[1]) ? [a, c] : [a, d]
    const l = hypot(g[0] - e[0], g[1] - e[1]) || 1
    f = { i, j, ri, rj, use, own, lot, village, dx: (g[0] - e[0]) / l, dz: (g[1] - e[1]) / l, stock: '' }
    if (use === 'pasture' || use === 'common' || (use === 'fallow' && own < 0.95) || (use === 'meadow' && own < 0.12)) {
      const h = toss(i, j, 8)
      f.stock = h < 0.36 ? '' : use === 'fallow' || use === 'common' ? 'sheep' : h < 0.66 ? 'sheep' : h < 0.93 ? 'cattle' : 'horses'
    }
  }
  if (cells.size > 60000) cells.clear()
  cells.set(k, f)
  return f
}

// One side of the field i, j: along the first number (0) or the second (1).
// It parts this field from the one before it on the other axis.
const edges = new Map()
export function edge(i, j, way) {
  const k = key(i, j) * 2 + way
  let e = edges.get(k)
  if (e !== undefined) return e
  const a = corner(i, j), b = way ? corner(i, j + 1) : corner(i + 1, j)
  const f = field(i, j), g = way ? field(i - 1, j) : field(i, j - 1)
  if (f.ri === g.ri && f.rj === g.rj) e = null
  else {
    const h = toss(i, j, 9 + way), len = hypot(b[0] - a[0], b[1] - a[1]) || 1
    const bow = (toss(i, j, 11 + way) - 0.5) * 0.13 * len
    const m = [(a[0] + b[0]) / 2 - ((b[1] - a[1]) / len) * bow, (a[1] + b[1]) / 2 + ((b[0] - a[0]) / len) * bow]
    const both = [f.use, g.use], has = (u) => both.includes(u)
    let kind
    if (has('green') && (f.use === g.use || h < 0.5)) kind = 'none'
    else if (has('marsh')) kind = h < 0.72 ? 'ditch' : h < 0.86 ? 'pale' : 'hedge'
    else if (f.use === 'common' && g.use === 'common') kind = 'none'
    else if (f.use === 'wood' && g.use === 'wood') kind = 'none'
    else if (has('wood') || has('common')) kind = h < 0.55 ? 'hedge' : 'bank'
    else if (has('garden') || has('orchard')) kind = h < 0.6 ? 'hedge' : 'pale'
    // Corn land still in open fields: a grass balk and nothing more.
    else if (['stubble', 'plough', 'winter', 'fallow'].includes(f.use) && ['stubble', 'plough', 'winter', 'fallow'].includes(g.use)) kind = h < 0.5 ? 'balk' : 'hedge'
    else kind = h < 0.8 ? 'hedge' : h < 0.9 ? 'pale' : 'bank'
    e = { id: k, i, j, way, a, m, b, len, kind, f, g, h, tall: 1.5 + 1.1 * toss(i, j, 13 + way) ** 2, own: toss(i, j, 15 + way) }
  }
  if (edges.size > 90000) edges.clear()
  edges.set(k, e)
  return e
}

const cellAt = (x, z) => [floor((x * tc + z * ts) / step), floor((-x * ts + z * tc) / step)]
// The fields and boundaries that touch a square of the ground.
export function around(x, z, X, Z, pad = 0) {
  const r = hypot(X - x, Z - z) / 2 + pad, cx = (x + X) / 2, cz = (z + Z) / 2
  const [i, j] = cellAt(cx, cz), n = Math.ceil((r + 90) / step)
  const list = [], lines = []
  for (let u = i - n; u <= i + n; u++)
    for (let v = j - n; v <= j + n; v++) {
      const p = corner(u, v)
      if (hypot(p[0] - cx, p[1] - cz) > r + 2 * step) continue
      list.push(outline(u, v))
      for (const way of [0, 1]) {
        const e = edge(u, v, way)
        if (e && max(e.a[0], e.b[0], e.m[0]) > x - pad && min(e.a[0], e.b[0], e.m[0]) < X + pad && max(e.a[1], e.b[1], e.m[1]) > z - pad && min(e.a[1], e.b[1], e.m[1]) < Z + pad) lines.push(e)
      }
    }
  return { list, lines }
}
// A field's eight points, with the crook of each side where it has a side.
const outlines = new Map()
function outline(i, j) {
  const k = key(i, j)
  let o = outlines.get(k)
  if (o) return o
  const a = corner(i, j), b = corner(i + 1, j), c = corner(i + 1, j + 1), d = corner(i, j + 1)
  const half = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]
  const s0 = edge(i, j, 0), s1 = edge(i + 1, j, 1), s2 = edge(i, j + 1, 0), s3 = edge(i, j, 1)
  const ring = [a, s0?.m || half(a, b), b, s1?.m || half(b, c), c, s2?.m || half(c, d), d, s3?.m || half(d, a)]
  o = { f: field(i, j), ring, sides: [s0, s0, s1, s1, s2, s2, s3, s3], box: [min(...ring.map((p) => p[0])), max(...ring.map((p) => p[0])), min(...ring.map((p) => p[1])), max(...ring.map((p) => p[1]))] }
  if (outlines.size > 30000) outlines.clear()
  outlines.set(k, o)
  return o
}
// Which of those fields a point is in, and how far it is from the nearest
// boundary that is really there.
const found = { f: null, off: 0 }
export function fieldAt(list, x, z) {
  found.f = null
  found.off = 1e9
  for (const o of list) {
    if (x < o.box[0] || x > o.box[1] || z < o.box[2] || z > o.box[3]) continue
    let inside = false, off = 1e9
    const p = o.ring
    for (let i = 0, j = 7; i < 8; j = i++) {
      const [a, b] = p[i], [c, d] = p[j]
      if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) inside = !inside
      if (!o.sides[j]) continue
      const u = a - c, v = b - d, t = max(0, min(1, ((x - c) * u + (z - d) * v) / (u * u + v * v || 1)))
      const q = (x - c - u * t) ** 2 + (z - d - v * t) ** 2
      if (q < off) off = q
    }
    if (!inside) continue
    found.f = o.f
    found.off = sqrt(off)
    return found
  }
  return found
}
