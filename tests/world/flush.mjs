// Faces that lie in one plane are moved apart before a batch is drawn, so that
// they do not flicker (src/world/flush.js).
import assert from 'node:assert/strict'
import { Group } from 'three'
import { Frame } from '../../src/rose/fabric.js'

const white = 0xffffff
const near = (a, b, what) => assert.ok(Math.abs(a - b) < 1e-6, `${what}: ${a}, not ${b}`)
// The furthest any corner of a piece reaches along an axis. A box has 24 corners.
function reach(b, skin, from, count, axis, way = 1) {
  const { pos } = b.bins.get(skin)
  let most = -Infinity
  for (let i = from; i < from + count; i++) most = Math.max(most, way * pos[3 * i + axis])
  return most
}
const frame = () => new Frame(new Group())

// A post let into a wall comes out in front of it, whichever was made first.
for (const postFirst of [true, false]) {
  const b = frame()
  const post = () => b.box(0, 1, 0.05, 0.2, 2, 0.1, white, null, 'wood')
  if (postFirst) post()
  b.box(0, 1.5, 0, 4, 3, 0.2, white, null, 'stone')
  if (!postFirst) post()
  assert.ok(b.part() > 0)
  near(reach(b, 'stone', 0, 24, 2), 0.1, 'the wall stays')
  near(reach(b, 'wood', 0, 24, 2), 0.101, 'the post comes out')
  // Its other sides follow the front, so there is no crack at the edge.
  assert.equal([...b.bins.get('wood').pos].filter((v, i) => i % 3 === 2 && Math.abs(v - 0.101) < 1e-6).length, 12)
  // What has been moved once is left alone the next time.
  assert.equal(b.part(), 0)
}

// A face drawn on a wall with its back to the street is seen too, and moves the
// way the wall looks. The inside of the bridge gate is made so.
{
  const b = frame()
  b.box(0, 1.5, 0, 4, 3, 0.2, white, null, 'stone')
  b.face([-1, 0.2, -0.1], [1, 0.2, -0.1], [1, 2, -0.1], [-1, 2, -0.1], white, 'plaster')
  b.part()
  near(reach(b, 'plaster', 0, 4, 2, -1), 0.101, 'the lining')
}

// Two walls back to back in one plane, one of them with a patch on it.
for (const patch of [-1, 0, 1]) {
  const b = frame()
  const wall = (x, X, y, Y, way) => b.face(...(way > 0 ? [[x, y, 0], [X, y, 0], [X, Y, 0], [x, Y, 0]] : [[X, y, 0], [x, y, 0], [x, Y, 0], [X, Y, 0]]), white, 'plaster')
  wall(-2, 2, 0, 3, 1)
  wall(-1, 3, 0, 2.5, -1)
  if (patch) wall(...(patch > 0 ? [-1.9, -1.2] : [2.2, 2.9]), 1, 2, patch)
  b.part()
  const { pos } = b.bins.get('plaster')
  assert.ok(Math.abs(pos[2] - pos[14]) > 0.0009, 'the two walls are apart')
}

// A chest on a floor does not stop the rug beside it from being parted.
{
  const b = frame()
  b.face([-3, 0, 3], [3, 0, 3], [3, 0, -3], [-3, 0, -3], white, 'plaster')
  b.box(-1, 0.4, 0, 1, 0.8, 0.5, white, null, 'wood')
  b.face([0, 0, 1], [2, 0, 1], [2, 0, -1], [0, 0, -1], white, 'cloth')
  b.part()
  near(reach(b, 'plaster', 0, 4, 1), 0, 'the floor')
  near(reach(b, 'cloth', 0, 4, 1), 0.001, 'the rug')
}

// In a row of equal pieces that overlap, none is moved far, and it holds across
// the whole of London.
for (const at of [0, 1400]) {
  const b = frame()
  b.box(0, 40, 0, 1, 1, 0.47, white, null, 'stone')
  for (let i = 0; i < 30; i++) b.local(at + 2 * i, 0.1 * i, 0, 0, () => b.box(0, 0, 0, 2.05, 1.1, 0.47, white, null, 'stone'))
  b.part()
  const out = Array.from({ length: 30 }, (_, i) => reach(b, 'stone', 24 * (i + 1), 24, 2))
  for (let i = 1; i < 30; i++) assert.ok(Math.abs(out[i] - out[i - 1]) > 0.0009, 'neighbours are apart')
  assert.ok(Math.max(...out) < 0.2391)
}

// Six boards nailed one over another do not come out level with the iron strap
// 5 mm in front of them. The brace on the leaves of a town gate is made so.
{
  const b = frame()
  for (let k = 0; k < 6; k++) b.box(0, 1 + 0.02 * k, 0.05, 2, 0.14, 0.04, white, null, 'wood')
  b.box(0, 1, 0.06, 0.1, 2, 0.03, white, null, 'metal')
  b.part()
  const boards = Array.from({ length: 6 }, (_, k) => reach(b, 'wood', 24 * k, 24, 2))
  assert.ok(reach(b, 'metal', 0, 24, 2) - Math.max(...boards) > 0.0009, 'the strap is in front of the boards')
}

// The lead on a round tower shows at the top of its walls.
{
  const b = frame()
  b.cyl(0, 2, 0, 3, 3, 4, white, 14, null, 'stone')
  b.cyl(0, 3.95, 0, 2.7, 2.7, 0.1, white, 14, null, 'plaster')
  b.part()
  const { pos } = b.bins.get('plaster')
  near(reach(b, 'stone', 0, b.bins.get('stone').pos.length / 3, 1), 4, 'the tower')
  near(reach(b, 'plaster', 0, pos.length / 3, 1), 4.001, 'the lead')
}

// Faces a little apart already, side by side, or not in one plane are not touched.
{
  const b = frame()
  b.box(0, 1, 0, 1, 2, 0.2, white, null, 'stone')
  b.box(1, 1, 0, 1, 2, 0.2, white, null, 'stone')
  b.box(0, 1, 0.003, 0.4, 1, 0.2, white, null, 'wood')
  b.box(0.2, 1, 0.5, 0.4, 1, 0.2, white, [0, 0.3, 0], 'wood')
  const before = JSON.stringify([...b.bins.values()].map((v) => v.pos))
  b.part()
  assert.equal(JSON.stringify([...b.bins.values()].map((v) => v.pos)), before)
}
console.log('Faces in one plane are moved apart, and nothing else is.')
