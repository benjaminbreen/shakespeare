// Test the same merged meshes and room light fields that the renderer reads.
import assert from 'node:assert/strict'
import { Group, Vector3 } from 'three'
import { Frame } from '../../src/places/craft.js'
import { cutBoards } from '../../src/places/oak.js'
import { raw } from '../../src/players/geometry.js'
import { streetLight } from '../../src/houses/light.js'

const b = new Frame(new Group())
b.boards = []
b.local(30, 3.2, -19, Math.PI / 2, () => {
  b.box(0, 1, 0, .125, 2, .125, 0xffffff, null, 'wood')
  b.face([0, 0, 0], [3, 0, 0], [3, 0, -.25], [0, 0, -.25], 0xffddbb)
  // A small peg has no bevel and must keep its original UVs.
  b.face([0, 0, 0], [.01, 0, 0], [.01, .01, 0], [0, .01, 0], 0x442211)
})
const bin = b.bins.get('wood')
const geometry = raw(bin.pos, bin.uv, bin.index, bin.norm)
const peg = geometry.attributes.uv.array.slice(-8)
cutBoards(geometry, b.boards)
const { uv, edges } = geometry.attributes
assert.equal(geometry.index.count, 48)
assert.equal(edges.count, 32)
assert(uv.array.every(Number.isFinite))
assert.deepEqual(uv.array.slice(-8), peg)
assert(edges.array.slice(-16).every(n => n === 65535))
// U runs up a post, along a plank. Packed edge lengths are local metres.
assert.equal(uv.getX(0), uv.getX(1))
assert.equal(uv.getY(0), uv.getY(2))
assert.equal(uv.getX(24), uv.getX(27))
assert.equal(uv.getY(24), uv.getY(25))
for (const [i, length, width] of [[0, 2, .125], [24, 3, .25]]) {
  for (let j = i; j < i + 4; j++) {
    assert.equal(edges.getX(j) + edges.getZ(j), 4096 * length)
    assert.equal(edges.getY(j) + edges.getW(j), 4096 * width)
  }
}
geometry.dispose()

// A chamber above street level with windows on two walls.
const viewAt = ([x,y,z]) => [18 - z, y + 3.2, x - 19]
const windows = [[-2,1.6,-.5],[3.45,1.4,-5,true]]
const lamp = new Vector3(...viewAt([-1.4,1,-6]))
const field = streetLight({
  viewAt, width: 8, depth: 7, windows, doorX: 1.2, swing: .4,
  lamps: [{pos: lamp, power: 2}],
}, [])
const { width, height, depth, data } = field.map.image
function channel(point, c) {
  const v = new Vector3(...point).sub(field.origin).multiply(field.scale)
  const n = Math.floor(v.x * width) + width * (Math.floor(v.y * height) + height * Math.floor(v.z * depth))
  return data[n * 4 + c]
}
assert.deepEqual(field.windows.map(w => w.slice(3)), [[4.25,3.07,3.33], [3.33,3.07,4.25]])
for (const point of windows) assert(channel(viewAt(point), 1) > 200)
assert(channel(lamp.toArray(), 2) > 150)
assert(channel(lamp.toArray(), 1) < 5)
assert.deepEqual(field.door.toArray(), viewAt([1.2,1.09,-.41]))
assert.equal(field.open, .4)
field.map.dispose()
console.log('Room grain, edges, both windows and lamplight passed')
