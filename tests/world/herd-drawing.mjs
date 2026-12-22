// What a herd draws of its animals (src/creatures/thin.js): the near ones
// whole, the far ones with fewer triangles, the hidden ones not at all, and
// the near ones whole again when Will comes back.
import assert from 'node:assert/strict'
import { Group } from 'three'
import { livestock } from '../../src/creatures/livestock.js'

const kinds = ['pig', 'hen', 'goose']
const stock = livestock(new Group(), { seed: 3, ground: () => 0, flocks: kinds.map((kind) => ({ kind, n: 3, at: [0, 0], r: 1 })) })
const { geometry } = stock.mesh
const total = geometry.index.count
const corners = geometry.attributes.position.count
// Some corners belong to no triangle from the start.
const used = new Set(geometry.index.array).size
let t = 0
// The triangles drawn with Will at (x, 0), once every far animal is ready.
const drawn = (x) => {
  for (let i = 0; i < 12; i++) stock.update((t += 1 / 60), 1 / 60, { x, z: 0, speed: 0 })
  const n = Math.min(total, geometry.drawRange.count)
  assert.equal(n % 3, 0)
  for (let i = 0; i < n; i++) assert.ok(geometry.index.array[i] < corners, 'a triangle points at no corner')
  return n / 3
}
const whole = drawn(3)
assert.equal(whole, total / 3, 'animals beside Will are not drawn whole')
const far = drawn(45)
assert.ok(far > whole * 0.2 && far < whole * 0.6, `far animals draw ${far} of ${whole} triangles`)
for (const a of stock.animals) a.off = a.kind !== 'pig'
const pigs = drawn(45)
assert.ok(pigs > 0 && pigs < far * 0.8, 'hidden animals are still drawn')
for (const a of stock.animals) a.off = false
assert.equal(drawn(3), whole, 'the animals were not drawn whole again')
// Every corner of a whole animal is there once Will is back: none is lost in
// the remaking of the list.
assert.equal(new Set(geometry.index.array).size, used)
console.log(`Herd drawing: ${whole} triangles near, ${far} far, ${pigs} with only the pigs out`)
