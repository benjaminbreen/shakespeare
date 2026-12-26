// Run with node tests/street-rooms.mjs. Check the actual batches before
// Frame.complete loads the browser's canvas textures.
import assert from 'node:assert/strict'
import { Group, Vector3 } from 'three'
import { streetLight } from '../src/houses/light.js'
import { Frame } from '../src/places/craft.js'
import { furnishStreet } from '../src/places/interiors.js'

const trades = ['house', 'inn', 'stationer', 'mercer', 'weaver', 'bakehouse',
  'goldsmith', 'fish', 'fruit', 'cloth', 'potter', 'grocer']
const plots = [
  [2.905, 3.01], [2.906, 8.9], [3.687, 8.9], [4.1, 5.21],
  [5.36, 6.023], [5.75, 6.6], [6.94, 8.65], [8.97, 10],
]
const overlaps = (a, b) =>
  Math.abs(a.x - b.x) < (a.w + b.w) / 2 - 1e-6 && Math.abs(a.z - b.z) < (a.d + b.d) / 2 - 1e-6

// `inward` moves the door in from the corner, as at a shop with a window on
// each side of it (places/building.js, layout).
function check(trade, width, depth, side, seed, inward = 0.25) {
  const b = new Frame(new Group()), blocks = [], lamps = []
  const doorWidth = width < 4 ? 1.1 : 1.24
  const doorX = side * (width / 2 - doorWidth / 2 - inward)
  const label = [trade, width, depth, side, seed, inward].join(' ')
  const item = furnishStreet(b, {
    trade, width, depth, doorX, doorWidth, seed,
    block: (x, z, w, d) => blocks.push({ x, z, w, d }),
    lamp: (x, y, z, power) => lamps.push([x, y, z, power]),
  })
  const inside = ([x, y, z]) => Math.abs(x) < width / 2 && y > 0 && y < 2.82 && z < 0 && z > -depth
  assert(item.title && item.detail && inside(item.focus) && inside(item.view), label + ' inspection')
  if (item.seller) {
    const [x, z] = item.seller
    const feet = { x, z, w: 0.45, d: 0.43 }
    assert(!blocks.some((p) => overlaps(p, feet)), label + ' space behind the counter')
  }
  for (const [x, z, angle] of item.seats || []) {
    assert(Number.isFinite(angle) && blocks.some((p) =>
      Math.abs(p.x - x) < p.w / 2 && Math.abs(p.z - z) < p.d / 2), label + ' missing seat')
  }
  assert(lamps.length && lamps.every((p) => inside(p) && p[3] > 0), label + ' lamps')
  assert(b.bins.size && blocks.length, label + ' empty room')

  // A quarter turn and a change of elevation put the room in the other
  // bank's coordinates. Its furniture and window light must turn with it.
  const viewAt = ([x, y, z]) => side > 0 ? [x, y, z] : [37 - z, y - 4, -5 + x]
  const field = streetLight({
    width, depth, doorX, windowX: -doorX, viewAt,
    lamps: lamps.map(([x,y,z,power]) => ({ pos: new Vector3(...viewAt([x,y,z])), power })),
  }, blocks.map(({x,z,w,d}) => [x,z,w,d]))
  const { data, width: nx, height: ny, depth: nz } = field.map.image
  const sample = (point) => {
    const unit = new Vector3(...viewAt(point)).sub(field.origin).multiply(field.scale)
    assert(unit.toArray().every((v) => v >= 0 && v < 1), label + ' field bounds')
    const i = 4 * (Math.floor(unit.x * nx) + nx * (Math.floor(unit.y * ny) + ny * Math.floor(unit.z * nz)))
    return data.subarray(i, i + 4)
  }
  assert.equal(data.length, 4 * nx * ny * nz)
  assert.deepEqual(field.door.toArray(), viewAt([doorX, 1.09, -0.41]))
  assert(sample([-doorX, 1.28, -0.75])[1] > sample([0, 1.28, -depth + 0.45])[1], label + ' casement')
  assert(sample([0, 1.2, -depth / 2])[3] > 240, label + ' inside')
  assert(sample(lamps[0])[2] > 50, label + ' candle')
  assert(sample([blocks[0].x, 0.1, blocks[0].z])[0] > 50, label + ' shade')
  field.map.dispose()
  for (const [surface, bin] of b.bins) {
    for (const attr of ['pos', 'norm', 'uv', 'color'])
      assert(bin[attr].length && bin[attr].every(Number.isFinite), label + ' ' + surface + ' ' + attr)
  }

  // Keep the door sweep and entry clear, with space to stand at the centre
  // of the room or in front of the back bench on very shallow plots.
  const door = { x: doorX, z: -0.8, w: doorWidth, d: 1.6 }
  const centre = { x: 0, z: -Math.min(depth / 2, depth - 2), w: 0.61, d: 0.61 }
  for (const [i, p] of blocks.entries()) {
    const piece = label + ' piece ' + i
    assert(p.w > 0 && p.d > 0 && Math.abs(p.x) + p.w / 2 <= width / 2 - 0.19, piece + ' sides')
    assert(p.z - p.d / 2 >= -depth + 0.19 && p.z + p.d / 2 <= -0.19, piece + ' front or rear')
    assert(!overlaps(p, door) && !overlaps(p, centre), piece + ' passage')
    for (let j = 0; j < i; j++) assert(!overlaps(p, blocks[j]), piece + ' overlaps ' + j)
  }
  b.accents.blaze?.dispose()
}

let count = 0
for (const trade of trades)
  for (const [width, depth] of plots)
    for (const side of [-1, 1]) {
      check(trade, width, depth, side, ++count * 30101)
      const spare = width - 1.38 - 1.24
      if (['house', 'inn'].includes(trade) || spare < 2.95) continue
      for (const small of [1.15, Math.min(spare * 0.49, 2.1)]) check(trade, width, depth, side, ++count * 30101, 0.69 + small)
    }
console.log(count, 'furnished rooms passed')
