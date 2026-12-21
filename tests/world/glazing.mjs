import assert from 'node:assert/strict'
import { Group } from 'three'
import { Frame } from '../../src/places/craft.js'
import { building, frontage } from '../../src/places/building.js'
import { casement } from '../../src/places/glazing.js'
import { Skyline, swatches } from '../../src/west/skyline.js'

// The lit and unlit faces, skyline and light on the floor should all use
// the same leadwork even when a house changes detail during a walk.
const patterns = new Set()
for (let i = 0; i < 36; i++) {
  const o = {
    district: ['city', 'edge', 'village'][i % 3], seed: 156607 * i + 5167,
    width: 6.2, depth: 8.25, levels: 3, trade: 'house',
  }
  const entry = frontage(o)
  const tag = entry.leadwork[2]
  patterns.add(tag)
  for (const [Builder, quality] of [[Frame, 'near'], [Skyline, 'far']]) {
    const frame = new Builder(new Group())
    building(frame, { ...o, entry, quality })
    let panes = 0
    for (const [skin, { uv }] of frame.bins) {
      if (!['glass', 'glow', 'skyline'].includes(skin)) continue
      for (let j = 0; j < uv.length; j += 2) {
        // Flat colour, or a wall or roof swatch in the same mesh.
        if (skin === 'skyline' && (uv[j] === -1 || uv[j] >= swatches)) continue
        assert.ok(uv[j + 1] >= tag && uv[j + 1] < tag + 2, `${o.seed} ${quality} ${skin}`)
        panes++
      }
    }
    assert.ok(panes > 0)
  }
}
assert.equal(patterns.size, 6)

// A flat window may meet the adjacent house's wall at a corner.
function leaves(y, project) {
  const glass = []
  const design = { left: true, iron: true, open: true, rail: 2 / 3, kind: 1 }
  casement(design, 0, y, 0, 2, 1.5, 4, project, (a, b, c, d, colour, uv) => {
    if (uv) glass.push([a, b, c, d])
  })
  return glass
}
assert.deepEqual(leaves(3.8, 0), [])
assert.deepEqual(leaves(1, 0.41), [])
const [leaf] = leaves(3.8, 0.41)
assert.ok(leaf[1][2] > leaf[0][2] + 0.25)
console.log('Glazing matches in rooms, facades and skylines. Opening lights clear the street.')
