// What stops a body in the country: trunks, hedges, fences, gates, stacks and
// the walls of the villages. They are read off the same lists the pictures are
// made from. No three.js here.
import { growth, scarecrows, span } from './growth.js'
import { placesNear } from './places.js'
import { village, spread } from './villages.js'

const { floor, hypot, abs, sin, cos } = Math
const tile = 64, cell = 4, wide = tile / cell

// How high the feet must be to pass over each. A running jump clears a fence
// or a gate and never a hedge.
const over = { fence: 0.72, gate: 0.8, hedge: 2.4, stack: 4 }
const tiles = new Map()

function gather(i, j, grown) {
  const x0 = i * tile, z0 = j * tile, bins = Array.from({ length: wide * wide }, () => null)
  const put = (q) => {
    const reach = q.r ?? hypot(q.a, q.b)
    for (let u = floor((q.x - reach - 0.6 - x0) / cell); u <= floor((q.x + reach + 0.6 - x0) / cell); u++)
      for (let v = floor((q.z - reach - 0.6 - z0) / cell); v <= floor((q.z + reach + 0.6 - z0) / cell); v++)
        if (u >= 0 && v >= 0 && u < wide && v < wide) (bins[u * wide + v] ||= []).push(q)
  }
  const list = grown || growth(x0, z0, x0 + tile, z0 + tile)
  for (const t of list.trees) put({ x: t.x, z: t.z, r: t.species === 'hawthorn' || t.species === 'apple' ? 0.16 : 0.1 + t.h * 0.026, top: 9, tall: t.h * 0.3 })
  // A length lies along its own z when turned.
  for (const [kind, thick] of [['hedges', 0.42], ['fences', 0.09], ['gates', 0.09]])
    for (const q of list[kind]) {
      if (q.open) {
        // An open gate stands across the line of its hedge, at its hinge.
        put({ x: q.x - sin(q.turn) * span * 0.47, z: q.z - cos(q.turn) * span * 0.47, r: 0.12, top: 1.3, tall: 1.2 })
        continue
      }
      put({ x: q.x, z: q.z, a: thick, b: span / 2, turn: q.turn, top: over[kind.slice(0, -1)], tall: kind === 'hedges' ? q.h * 0.92 : 0 })
    }
  for (const q of list.stacks) put({ x: q.x, z: q.z, r: (q.poles ? 0.9 : 2.1) * q.size, top: over.stack, tall: 2.6 * q.size })
  for (const q of scarecrows(x0, z0, x0 + tile, z0 + tile)) put({ x: q.x, z: q.z, r: 0.2, top: 1.7, tall: 0 })
  for (const p of placesNear(x0 + tile / 2, z0 + tile / 2, spread + tile))
    if (!p.gate) for (const q of village(p).solids) if (!q.pond) put({ x: q.x, z: q.z, a: q.a, b: q.b, turn: q.turn, top: q.top, tall: q.top, wall: q.top > 1 })
  return bins
}
// Ready-made lists come from the plants, which have grown the same square.
export function ready(i, j, grown) {
  const key = i * 65536 + j
  if (!tiles.has(key)) tiles.set(key, gather(i, j, grown))
}
function at(x, z) {
  const i = floor(x / tile), j = floor(z / tile), key = i * 65536 + j
  let bins = tiles.get(key)
  if (!bins) {
    if (tiles.size > 260) for (const k of tiles.keys()) { tiles.delete(k); if (tiles.size < 200) break }
    tiles.set(key, (bins = gather(i, j)))
  }
  return bins[floor((x - i * tile) / cell) * wide + floor((z - j * tile) / cell)]
}
const touches = (q, x, z, r) => {
  const dx = x - q.x, dz = z - q.z
  if (q.r) return dx * dx + dz * dz < (q.r + r) ** 2
  const s = sin(q.turn), c = cos(q.turn)
  return abs(dx * c - dz * s) < q.a + r && abs(dx * s + dz * c) < q.b + r
}
export function stopped(x, z, r, y = 0) {
  const row = at(x, z)
  if (row) for (const q of row) if (y < q.top && touches(q, x, z, r)) return q
  return null
}
// The same without the walls of the villages, for what is put against them.
export function barred(x, z, r) {
  const row = at(x, z)
  return !!row && row.some((q) => !q.wall && touches(q, x, z, r))
}
// Whether something stands between a lens and Will: walls and hedges only.
export function hidden(x, z, y) {
  const row = at(x, z)
  if (row) for (const q of row) if (!q.r && y < q.tall && touches(q, x, z, 0.1)) return true
  return false
}
