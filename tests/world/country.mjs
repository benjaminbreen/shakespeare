// The country outside London (src/country/), with nothing drawn: it is the
// same whichever way it is come at, its roads are clear from end to end, and
// it goes on.
import assert from 'node:assert/strict'

const from = '../../src/country/'
const { beyond, bankside, lie } = await import(from + 'lie.js')
const { placesNear, roadsIn, gates, county } = await import(from + 'places.js')
const { around, fieldAt } = await import(from + 'fields.js')
const { growth, scarecrows } = await import(from + 'growth.js')
const { village, dish } = await import(from + 'villages.js')
const { stopped } = await import(from + 'solids.js')
const { walked } = await import(from + 'ways.js')
const { hypot, max, abs } = Math

// Every road and path within two and a half kilometres can be walked.
const roads = roadsIn(-2500, -2500, 2500, 2500)
let metres = 0
const blocked = []
for (const { a, b, points } of roads)
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1], dx = points[i][0] - x, dz = points[i][1] - z, l = hypot(dx, dz)
    for (let s = 0; s < l; s++) {
      const u = x + (dx * s) / l, v = z + (dz * s) / l
      if (beyond(u, v) < 1) continue
      metres++
      if (stopped(u, v, 0.3)) blocked.push(`${a.name} to ${b.name} at ${u.toFixed(0)}, ${v.toFixed(0)}`)
      if (bankside(u, v).off < 0.4) blocked.push(`${a.name} to ${b.name} is in the river at ${u.toFixed(0)}, ${v.toFixed(0)}`)
    }
  }
assert(metres > 40000, 'Only ' + metres + ' m of road')
assert.deepEqual(blocked.slice(0, 5), [])

// Each street that leaves London goes somewhere.
for (const [name] of gates) assert(roads.some((r) => r.a.name === name || r.b.name === name), name + ' stops at the edge of London')

// Villages stand clear of the river and of London, and of their own houses.
const near = placesNear(0, 0, 4000).filter((p) => !p.gate)
assert(near.length > 40)
let houses = 0
for (const p of near) {
  const v = village(p)
  houses += v.lots.length
  assert(v.lots.length, p.name + ' has no houses')
  for (const q of v.lots) {
    assert(beyond(q.x, q.z) > 2, p.name + ' has a house in London')
    assert(bankside(q.x, q.z).off > 3, p.name + ' has a house in the river')
    for (const o of v.lots) if (o !== q) assert(hypot(o.x - q.x, o.z - q.z) > 2, p.name + ' has two houses in one place')
  }
  if (v.pond) {
    const { x, z, r } = v.pond, rim = lie(x + r + 5.6, z)
    assert(dish(x, z, lie(x, z)) < v.pond.y - 0.3, 'The pond at ' + p.name + ' has no bed')
    // The hollow meets the ground round it without a step.
    assert(abs(dish(x + r * 1.16 + 5.6, z, rim) - rim) < 1e-6)
  }
}
assert(houses > 500)

// Trees keep off the roads and out of the houses. A scarecrow stands in winter corn.
let trees = 0
for (const [x, z] of [[-1000, -300], [700, -300], [900, 200], [-1500, 100]]) {
  const g = growth(x, z, x + 256, z + 256)
  trees += g.trees.length
  assert(g.hedges.length > 20)
  for (const q of g.trees) assert(walked(q.x, q.z).people < 0.2 || !roadsIn(q.x, q.z, q.x, q.z, 0).some((r) => r.points.some((p) => hypot(p[0] - q.x, p[1] - q.z) < 0.6)), 'A tree stands in the road')
}
assert(trees > 60)
const men = scarecrows(-1500, -1500, 1500, 1500)
assert(men.length > 3 && men.length < 120, men.length + ' scarecrows')
for (const q of men) assert.equal(fieldAt(around(q.x - 1, q.z - 1, q.x + 1, q.z + 1).list, q.x, q.z).f.use, 'winter')

// A jump clears a rail fence. Nothing clears a hedge.
{
  const g = growth(-1000, -300, -488, 212), hedge = g.hedges[5], fence = growth(400, -500, 912, 12).fences[5] || g.fences[5]
  assert(stopped(hedge.x, hedge.z, 0.2, 0) && stopped(hedge.x, hedge.z, 0.2, 1))
  assert(stopped(fence.x, fence.z, 0.2, 0) && !stopped(fence.x, fence.z, 0.2, 0.75))
}

// The same ground, asked for in another order by a second copy of it.
{
  const again = await import(from + 'growth.js?again'), here = [[-1000, -300], [6400, 3200], [-9000, 5120]]
  for (const [x, z] of here.reverse()) assert.deepEqual(again.growth(x, z, x + 128, z + 128), growth(x, z, x + 128, z + 128))
  // A tile cut in four holds what it held whole.
  const count = (l) => [l.trees.length, l.hedges.length, l.fences.length, l.stacks.length], whole = count(growth(640, -384, 768, -256)), parts = [0, 0, 0, 0]
  for (const [i, j] of [[0, 0], [64, 0], [0, 64], [64, 64]]) count(growth(640 + i, -384 + j, 704 + i, -320 + j)).forEach((n, k) => (parts[k] += n))
  assert.deepEqual(parts, whole)
}

// It goes on: forty kilometres out in each direction there are fields,
// villages and roads, and the numbers still hold.
for (const [x, z] of [[40000, 300], [-40000, -300], [900, 40000], [900, -40000]]) {
  const out = placesNear(x, z, 3000)
  assert(out.length > 4 && out.every((p) => p.name && village(p).lots.length), 'No villages at ' + x + ', ' + z)
  assert(roadsIn(x - 1500, z - 1500, x + 1500, z + 1500).length > 3, 'No roads at ' + x + ', ' + z)
  assert(growth(x, z, x + 256, z + 256).hedges.length + growth(x, z, x + 256, z + 256).trees.length > 10)
  assert(Number.isFinite(lie(x, z)) && county(x, z))
}
assert.equal(county(-960, -170), 'Surrey')
assert.equal(county(905, -235), 'Middlesex')
assert.equal(county(-1240, 1980), 'Kent')

console.log(`${near.length} villages and ${houses} houses near London, ${roads.length} roads, ${(metres / 1000).toFixed(0)} km of them clear, ${men.length} scarecrows.`)
