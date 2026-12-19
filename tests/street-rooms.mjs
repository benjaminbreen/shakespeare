// Run with node tests/street-rooms.mjs. Check the actual batches before
// Frame.complete loads the browser's canvas textures.
import assert from 'node:assert/strict'
import { Group } from 'three'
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

function check(trade, width, depth, side, seed) {
  const b = new Frame(new Group()), blocks = [], lamps = []
  const doorWidth = width < 4 ? 1.1 : 1.24
  const doorX = side * (width / 2 - doorWidth / 2 - 0.25)
  const label = [trade, width, depth, side, seed].join(' ')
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
    for (const side of [-1, 1]) check(trade, width, depth, side, ++count * 30101)
console.log(count, 'furnished rooms passed')
