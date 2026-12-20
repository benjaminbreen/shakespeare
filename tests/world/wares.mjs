import assert from 'node:assert/strict'
import { Group, Vector3 } from 'three'
import { propAssets } from '../../src/play/propModels.js'
import { keepsake } from '../../src/play/filch.js'
import { wares } from '../../src/town/wares.js'
import { volume } from '../../src/writing/life/volume.js'
import { packet, pouch, cup } from '../../src/houses/tokens.js'

// Every face must stay inside one atlas tile, with a gutter between
// patterns even at the joins of wrapped sheets.
function check(mesh) {
  const { attributes, index } = mesh.geometry
  for (const a of Object.values(attributes)) assert(a.array.every(Number.isFinite))
  const tile = new Int32Array(attributes.uv.count)
  for (let i = 0; i < tile.length; i++) {
    const u = attributes.uv.getX(i) * 4,
      v = (1 - attributes.uv.getY(i)) * 4
    for (const t of [u, v]) {
      assert(t >= 0 && t < 4)
      assert(Math.abs(t - Math.round(t)) >= 0.03)
    }
    tile[i] = Math.floor(u) + 4 * Math.floor(v)
  }
  for (let j = 0; j < index.count; j += 3) {
    const a = tile[index.getX(j)]
    assert.equal(a, tile[index.getX(j + 1)])
    assert.equal(a, tile[index.getX(j + 2)])
  }
  return index.count / 3
}

const asset = propAssets(new Group())
const barrel = asset('barrel', 0).mesh.children[0]
assert.equal(barrel.geometry, asset('barrel', 3).mesh.children[0].geometry)
barrel.geometry.computeBoundingBox()
const size = barrel.geometry.boundingBox.getSize(new Vector3())
assert(Math.abs(size.y - 0.584) < 0.001)
assert(size.x <= 0.47 && size.z <= 0.47)
assert(check(barrel) <= 4752)
for (const kind of ['pike', 'club', 'broom']) check(asset(kind, 0).mesh)
for (const name of ['book', 'key', 'letter', 'purse', 'ring', 'silk']) {
  const prop = keepsake(name, 35)
  assert.equal(prop.children.length, 1)
  check(prop.children[0])
}
const actor = { spine: new Group(), height: 1 }
for (const job of ['bread', 'apple', 'porter', 'carrier', 'mercer', 'goldsmith', 'apothecary', 'sweep', 'ballad']) {
  const stock = wares(actor, job, 2)
  assert.equal(stock.children.length, 1)
  check(stock.children[0])
}
for (const m of [pouch(), packet(), cup()]) check(m.children[0])

// Rebinding should dye only the boards and back, preserving the page
// colour and brass clasps. Every gift uses a single draw.
const book = volume()
assert.equal(book.body.children.length, 1)
const mesh = book.body.children[0]
check(mesh)
const { color } = mesh.geometry.attributes
const original = color.array.slice()
book.bind('iliad')
assert.notDeepEqual(color.array, original)
assert.deepEqual(color.array.slice(0, 72), original.slice(0, 72))
assert.deepEqual(color.array.slice(-36), original.slice(-36))
book.bind('petrarch')
assert.deepEqual(color.array, original)
book.free()
console.log('Portable objects, trade stock, atlas gutters and binding changes passed.')
