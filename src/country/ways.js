// The country's roads as the town's people and beasts need to know them: how
// many go by at a point, and which roads pass near one. No three.js here.
import { beyond } from './lie.js'
import { placesNear, stretches, roadsIn } from './places.js'
import { village } from './villages.js'

const { floor, hypot, max, min } = Math

// People to a hundred square metres at the height of a dry morning. The roads
// into London are busiest near it, with people walking in to market.
const cell = 32, bins = new Map()
function near(x, z) {
  const i = floor(x / cell), j = floor(z / cell), key = i * 65536 + j
  let q = bins.get(key)
  if (!q) {
    if (bins.size > 1500) bins.clear()
    const x0 = i * cell, z0 = j * cell
    q = { roads: stretches(x0, z0, x0 + cell, z0 + cell, 12), village: placesNear(x0 + cell / 2, z0 + cell / 2, 190).filter((p) => !p.gate).sort((a, b) => hypot(a.x - x0, a.z - z0) - hypot(b.x - x0, b.z - z0))[0] || null }
    bins.set(key, q)
  }
  return q
}
const nobody = { people: 0, name: '' }
export function walked(x, z) {
  const out = beyond(x, z)
  if (out <= 0) return nobody
  const q = near(x, z), v = q.village, d = v ? hypot(v.x - x, v.z - z) : 1e9
  let off = 1e9, on = null
  for (const s of q.roads) {
    const u = x - s.x, w = z - s.z, t = max(0, min(1, (u * s.dx + w * s.dz) / s.l2)), k = hypot(u - t * s.dx, w - t * s.dz) - s.half
    if (k < off) { off = k; on = s.road }
  }
  if (v && d < 30 + 26 * v.size && off < 5) return { people: v.size > 2 ? 1.1 : 0.75, name: v.name }
  if (off > 0.3) return nobody
  if (on.path) return { people: 0.22, name: 'The fields' }
  const town = Math.exp(-out / 520), gate = on.a.gate || on.b.gate
  return { people: (gate ? 0.32 : 0.2) + (gate ? 0.75 : 0.3) * town, name: 'The road' }
}

// Points every four metres along a line.
function fine(P) {
  const out = []
  let carry = 0
  for (let i = 1; i < P.length; i++) {
    const [x, z] = P[i - 1], [X, Z] = P[i], d = hypot(X - x, Z - z)
    let u = carry
    while (u <= d) {
      out.push([x + ((X - x) * u) / d, z + ((Z - z) * u) / d])
      u += 4
    }
    carry = u - d
  }
  out.push([...P.at(-1)])
  return out
}
// A road as src/london/animals/survey.js describes its own.
const known = new Map()
let serial = 1e4
function described(r) {
  let q = known.get(r.id)
  if (!q) {
    q = { i: serial++, name: r.a.name + ' to ' + r.b.name, width: r.width, pts: r.points, fine: fine(r.points), length: r.length, kind: r.path ? 'none' : r.width >= 4 ? 'cart' : 'pack', great: !!(r.a.gate || r.b.gate) && r.width > 4.6, box: r.box, country: true }
    known.set(r.id, q)
  }
  return q
}
export function roadsNear(x, z, R) {
  const out = []
  for (const r of roadsIn(x - R, z - R, x + R, z + R)) {
    let d = Infinity
    const q = described(r)
    for (const p of q.fine) d = min(d, Math.abs(p[0] - x) + Math.abs(p[1] - z))
    if (d < R * 1.2) out.push({ r: q, d })
  }
  return out
}
// The roads that beasts are driven along, to London and away from it.
export function droveways(reach, north) {
  const out = []
  for (const r of roadsIn(-reach, -reach, reach, reach)) {
    if (r.path || r.width < 4 || beyond(...r.points[floor(r.points.length / 2)]) < 1) continue
    const q = described(r), a = r.a.gate ? 0 : beyond(r.a.x, r.a.z), b = r.b.gate ? 0 : beyond(r.b.x, r.b.z), inward = a > b ? q.fine : q.fine.slice().reverse()
    if (r.a.north !== undefined && r.a.north !== north) continue
    const beasts = q.i % 3 ? 'sheep' : 'cattle'
    out.push({ id: 'c/' + r.id, path: inward, beasts, to: 'smithfield', length: q.length }, { id: 'c/' + r.id + '/out', path: inward.slice().reverse(), beasts, to: 'pasture', length: q.length })
  }
  return out
}
// Yards for hens, geese and pigs before the houses of a village, and the inn.
export function yardsNear(x, z, R, clear) {
  const out = []
  for (const p of placesNear(x, z, R + 160)) {
    if (p.gate) continue
    const v = village(p)
    for (const l of v.lots) {
      if (l.seed % 3 && !l.inn) continue
      const cx = l.x + Math.sin(l.a) * 1.2 + Math.cos(l.a) * (l.width / 2 + 1.6), cz = l.z + Math.cos(l.a) * 1.2 - Math.sin(l.a) * (l.width / 2 + 1.6)
      if (hypot(cx - x, cz - z) > R || !clear(cx, cz)) continue
      out.push((l.yard ||= { x: cx, z: cz, area: [cx - 1.5, cx + 1.5, cz - 1.5, cz + 1.5], lot: l, outside: true, lane: true }))
    }
  }
  return out
}
export function innsNear(x, z, R) {
  const out = []
  for (const p of placesNear(x, z, R + 160)) {
    if (p.gate) continue
    const l = village(p).lots.find((q) => q.inn)
    if (l && hypot(l.x - x, l.z - z) < R + 40) out.push((l.gate ||= { x: l.x + Math.sin(l.a) * 1.5 + Math.cos(l.a) * l.width * 0.32, z: l.z + Math.cos(l.a) * 1.5 - Math.sin(l.a) * l.width * 0.32, a: l.a + Math.PI / 2, name: 'the inn at ' + p.name }))
  }
  return out
}
