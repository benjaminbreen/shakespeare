import assert from 'node:assert/strict'
import { shelves, flats, wharves, shelfHeight } from '../../src/world/strand.js'
import { swimmable, southHeight, reachOpen } from '../../src/world/riverways.js'
import { frame, toWorld } from '../../src/world/thames.js'
import { water, stair } from '../../src/south/plan.js'
import { landings, bridgeZ } from '../../src/bridge/plan.js'
import { wherryCourse } from '../../src/thames-water.js'

assert.equal(shelves.length, flats.length+wharves.length)
for (const q of wharves) {
  let prev = q.y
  for (let d = .01; d < q.d; d+=.05) {
    const x = q.edge+q.dir*d
    assert(reachOpen(x,q.east,.28))
    assert(!swimmable(x,q.east))
    const h = shelfHeight(x,q.east)
    assert(h > water && Math.abs(h-prev) < .2)
    if (q.dir === 1) assert.equal(southHeight(x,q.east), h)
    prev = h
  }
  assert(swimmable(q.edge+q.dir*(q.d+.01),q.east))
}
for (const row of flats) {
  for (const [e,d] of row.slice(1,-1)) {
    const x = frame.x + d
    assert(swimmable(x+.1,e))
    assert(!swimmable(x-.1,e))
    assert(southHeight(x-.1,e) > water)
    assert(southHeight(x-.1,e) < southHeight(frame.x+.1,e))
  }
}
for (const z of [(stair.z+stair.Z)/2, ...landings.map(l => l.z)])
  for (let x = stair.foot-2; x < stair.x; x+=.2) assert.equal(shelfHeight(x,z),null)
for (let x = frame.x; x < stair.x; x+=.2) assert.equal(shelfHeight(x,bridgeZ),null)
// No new boards, mud or stakes in the wherryman's route.
for (const kind of ['out','along']) {
  const { path } = wherryCourse(kind)
  for (const p of path.getSpacedPoints(300))
    for (const dx of [-2,0,2]) assert.equal(shelfHeight(...toWorld(p.x+dx,p.z)), null)
}
console.log('Twelve quays and nine mud banks checked against the stairs, bridge and wherry routes')
