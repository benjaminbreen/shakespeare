// Street displays use the same batches in an entire row of shopfronts.
// Check the actual vertices, including a second piece after a rotated dish.
import assert from 'node:assert/strict'
import { Group } from 'three'
import { Frame } from '../../src/places/craft.js'
import { cart, stall, fish } from '../../src/places/goods.js'
import { plate } from '../../src/places/plate.js'

function batch(make) {
  const b = new Frame(new Group())
  make(b)
  for (const [name, bin] of b.bins) {
    const vertices = bin.pos.length / 3
    assert(bin.index.length && bin.index.every((i) => Number.isInteger(i) && i >= 0 && i < vertices), name)
    for (const attr of ['pos', 'norm', 'color', 'uv']) {
      assert.equal(bin[attr].length, vertices * (attr === 'uv' ? 2 : 3), attr)
      assert(bin[attr].every(Number.isFinite), name + ' ' + attr)
    }
  }
  return b.bins
}

const plateBin = batch((b) => {
  const initial = b.frame.clone()
  for (const kind of [3, 2, 1, 0]) plate(b, kind, 1, 0, 1, 0xd6e6eb, kind)
  assert(b.frame.equals(initial))
})
assert.deepEqual([...plateBin.keys()], ['metal'])
const fishBin = batch((b) => {
  fish(b)
  b.local(0.2, 0, 0, Math.PI, () => fish(b, true))
})
assert.deepEqual([...fishBin.keys()], ['base'])
for (const produce of [false, true]) {
  const display = (b) => stall(b, 395, produce)
  const a = batch(display), b = batch(display)
  assert.deepEqual(a.get('bunting').pos, b.get('bunting').pos)
  assert.deepEqual(a.get('base').color, b.get('base').color)
}

// The shafts and wheels are reused on the horse cart. Keep the load
// inside the rails up to the top of the wheels so it stays on the bed.
for (const hay of [false, true]) {
  const cartBins = batch((b) => cart(b, 126, hay))
  const { pos } = cartBins.get(hay ? 'straw' : 'cloth')
  for (let i = 0; i < pos.length; i += 3)
    if (pos[i + 1] < 1.11) assert(Math.abs(pos[i]) < 0.635, 'load crosses wheel')
}
console.log('Market batches, repeated seeds, turned plate, fish and cart wheel clearance passed.')
