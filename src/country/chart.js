// The country as the paper map and the glass in the compass show it: field
// edges, woods, roads, the river and the houses of the villages. They are
// read off the same lists the ground is made from and kept as paths in the
// map's own numbers, north then east. Each part is worked out when it first
// comes into view.
import { project, trace } from '../world/geography.js'
import { thames, beyond, toss, city, bank } from './lie.js'
import { placesNear, roadsIn } from './places.js'
import { around } from './fields.js'
import { village } from './villages.js'

const { floor, cos, sin, hypot, max, min, PI } = Math

export const square = 512
function chain(path, points, closed = false, step = 40) {
  for (const [i, p] of trace(points, step).entries()) path[i ? 'lineTo' : 'moveTo'](...project(...p))
  if (closed) path.closePath()
}
const rect = (b) => [[b.x, b.z], [b.X, b.z], [b.X, b.Z], [b.x, b.Z], [b.x, b.z]]

// London's own ground, and all that is not. Fill or clip `outside` by the
// even-odd rule.
let inside = null, outside = null
export function limits() {
  if (inside) return { inside, outside }
  inside = new Path2D()
  chain(inside, rect(city), true, 8)
  chain(inside, rect(bank), true, 8)
  outside = new Path2D(inside)
  outside.rect(-1e6, -1e6, 2e6, 2e6)
  return { inside, outside }
}

const kinds = { wood: 'wood', orchard: 'garden', garden: 'garden', hops: 'garden', meadow: 'grass', marsh: 'grass', stubble: 'corn', plough: 'corn', winter: 'corn', fallow: 'corn', common: 'heath' }
const squares = new Map()
function part(i, j) {
  const k = i + ',' + j
  let t = squares.get(k)
  if (t) return t
  const x0 = i * square, z0 = j * square, has = (x, z) => x >= x0 && x < x0 + square && z >= z0 && z < z0 + square
  t = { trees: [], mills: [] }
  for (const name of ['wood', 'garden', 'grass', 'corn', 'heath', 'hedge', 'ditch', 'roof', 'great', 'pond']) t[name] = new Path2D()
  const { list, lines } = around(x0, z0, x0 + square, z0 + square, 90)
  for (const { f, ring } of list) {
    const x = ring.reduce((n, p) => n + p[0], 0) / 8, z = ring.reduce((n, p) => n + p[1], 0) / 8, kind = kinds[f.use]
    if (!kind || !has(x, z)) continue
    chain(t[kind], ring, true)
    if (kind === 'wood' || f.use === 'orchard' || f.use === 'common')
      for (let n = 0, most = kind === 'wood' ? 11 : f.use === 'orchard' ? 9 : 2; n < most; n++) {
        // Within the ring, towards one of its corners.
        const [a, b] = ring[n % 8], u = 0.2 + 0.62 * toss(f.i * 11 + n, f.j, 201), X = x + (a - x) * u, Z = z + (b - z) * u
        if (beyond(X, Z) > 8) t.trees.push([...project(X, Z), kind === 'wood' ? 1 : 0.6])
      }
  }
  for (const e of lines) {
    if (e.kind === 'none' || e.kind === 'balk' || !has(...e.m)) continue
    chain(t[e.kind === 'ditch' ? 'ditch' : 'hedge'], [e.a, e.m, e.b])
    if (e.kind === 'hedge' && e.own < 0.5 && beyond(...e.m) > 8) t.trees.push([...project(...e.m), 0.75])
  }
  for (const p of placesNear(x0 + square / 2, z0 + square / 2, square * 0.71)) {
    if (p.gate || !has(p.x, p.z)) continue
    const v = village(p)
    const block = (path, x, z, a, w, d, front = false) => {
      const at = (u, q) => [x - sin(a) * q + cos(a) * u, z - cos(a) * q - sin(a) * u], lo = front ? 0 : -d / 2
      chain(path, [at(-w / 2, lo), at(w / 2, lo), at(w / 2, lo + d), at(-w / 2, lo + d)], true)
    }
    for (const q of v.lots) block(t.roof, q.x, q.z, q.a, q.width, q.depth, true)
    for (const q of v.sheds) block(t.roof, q.x, q.z, q.a, q.w, q.d)
    if (v.church) block(t.great, v.church.x, v.church.z, v.church.turn, v.church.w, v.church.d)
    if (v.pond) {
      const [n, e] = project(v.pond.x, v.pond.z)
      t.pond.moveTo(n + v.pond.r, e)
      t.pond.arc(n, e, v.pond.r, 0, 2 * PI)
    }
    for (const q of v.trees) t.trees.push([...project(q.x, q.z), q.species === 'apple' ? 0.5 : 0.9])
    if (v.mill) t.mills.push(project(v.mill.x, v.mill.z))
  }
  if (squares.size > 500) squares.clear()
  squares.set(k, t)
  return t
}

// A length of the river outside London: the water, its two banks, and the
// strokes an engraver rules along it.
const lengths = new Map()
function length(j) {
  let t = lengths.get(j)
  if (t) return t
  t = { water: new Path2D(), banks: new Path2D(), waves: new Path2D() }
  const north = [], south = []
  for (let k = 0; k <= 32; k++) {
    const z = j * square + (k * square) / 32
    // London keeps the reach between its own two ends.
    const e = z > city.z && z < city.Z ? (z - city.z < city.Z - z ? city.z : city.Z) : z, { x, half } = thames(e)
    north.push([x + half, e])
    south.push([x - half, e])
  }
  chain(t.water, [...north, ...south.reverse()], true)
  south.reverse()
  chain(t.banks, north)
  chain(t.banks, south)
  for (let r = 1; r < 9; r++)
    for (let z = j * square + 40 * toss(r, j, 203); z < (j + 1) * square; z += 46 + 40 * toss(r, floor(z), 204)) {
      const run = []
      for (let u = 0; u <= 1; u += 0.25) {
        const e = z + u * (16 + 18 * toss(floor(z), r, 205)), { x, half } = thames(e)
        run.push([x + half * ((r * 2) / 9 - 1) + 0.9 * sin(e * 0.3 + r), e])
      }
      if (beyond(...run[0]) > 0 && beyond(...run[4]) > 0) chain(t.waves, run)
    }
  if (lengths.size > 200) lengths.clear()
  lengths.set(j, t)
  return t
}

const ways = new Map()
function way(r) {
  let t = ways.get(r.id)
  if (!t) {
    t = { path: new Path2D(), width: r.width, foot: !!r.path }
    chain(t.path, r.points)
    ways.set(r.id, t)
  }
  return t
}

// What there is within `reach` metres of a point of the ground. With `plain`
// only the river, the roads and the names, for a sheet of the whole county.
export function chart(x, z, across, down = across, plain = false) {
  const x0 = x - down, x1 = x + down, z0 = z - across, z1 = z + across, out = { parts: [], river: [], roads: [], names: [] }
  if (!plain)
    for (let i = floor((x0 - 60) / square); i <= floor((x1 + 60) / square); i++)
      for (let j = floor((z0 - 60) / square); j <= floor((z1 + 60) / square); j++) {
        // Nothing of a square that lies wholly inside London is drawn.
        const a = i * square, b = j * square
        if (max(beyond(a, b), beyond(a + square, b), beyond(a, b + square), beyond(a + square, b + square)) > 0) out.parts.push(part(i, j))
      }
  for (let j = floor(z0 / square); j <= floor(z1 / square); j++)
    if (!(j * square >= city.z && (j + 1) * square <= city.Z)) out.river.push(length(j))
  out.roads = roadsIn(x0, z0, x1, z1).map(way)
  for (const p of placesNear(x, z, hypot(across, down) + 60)) if (!p.gate) out.names.push({ name: p.name, size: p.size, at: project(p.x, p.z), point: [p.x, p.z] })
  return out
}
// How much wider the glass should look in open country, 0 in a street.
export const spread = (x, z) => { const d = beyond(x, z); return max(0, min(1, (d + 10) / 60)) }
