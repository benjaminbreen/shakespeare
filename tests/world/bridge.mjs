import assert from 'node:assert/strict'
import { fall, stair, water, wharfEdge } from '../../src/south/plan.js'
import { frame } from '../../src/world/thames.js'
import {
  bay,
  bridgeCeiling,
  bridgeDeck,
  bridgeHalf,
  bridgeHeight,
  bridgeScreen,
  bridgeZ,
  landings,
  northName,
  northOpen,
  shoreHeight,
  spans,
  waterOpen,
} from '../../src/bridge/plan.js'

const near = (a, b) => assert(Math.abs(a - b) < 1e-5, a + ' differs from ' + b)
near(bridgeHeight(frame.x, bridgeZ), frame.y + 0.028)
near(bridgeHeight(wharfEdge, bridgeZ), fall(wharfEdge))
assert.equal(bridgeHeight(frame.x, bridgeZ + bridgeHalf + 0.01), null)
for (let x = frame.x; x < wharfEdge; x += 0.1) {
  assert(bridgeDeck(x, bridgeZ, 0.3))
  const y = bridgeHeight(x, bridgeZ)
  assert(Math.abs(bridgeHeight(x + 0.1, bridgeZ) - y) < 0.022)
  assert(!bridgeScreen(x, y + 1.65, bridgeZ))
  assert(!bridgeScreen(x, water - 0.3, bridgeZ))
}

// Every arch is clear at its centre. The protective timbers project
// beyond the stone pier and the water opens again beyond their tips.
for (let i = 0; i < spans; i++) {
  const x = frame.x + bay * (i + 0.5)
  assert(bridgeCeiling(x, bridgeZ) > water + 0.8)
  for (let z = -9; z <= 9; z += 0.25) assert(waterOpen(x, bridgeZ + z, 0.3))
  if (!i) continue
  const pier = frame.x + bay * i
  assert(!waterOpen(pier, bridgeZ))
  assert(!waterOpen(pier, bridgeZ - 7))
  assert(waterOpen(pier, bridgeZ + 9))
}

for (const { z, name, approach = -237.5 } of landings) {
  near(shoreHeight(stair.foot, z), water + 0.2)
  near(shoreHeight(wharfEdge, z), fall(wharfEdge))
  assert.equal(northName({ x: stair.foot, z }), name)
  assert.equal(shoreHeight(stair.foot - 0.05, z), null)
  for (let x = stair.foot; x <= approach; x += 0.1) assert(northOpen(x, z, 0.3))
}
console.log('London Bridge approaches, deck, arches and wharf stairs pass')
