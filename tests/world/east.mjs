import assert from 'node:assert/strict'
import { crossings, links, byGate, eastOpen } from '../../src/world/east.js'
import { lanes } from '../../src/cheap/course.js'

for (const crossing of crossings) {
  const from = links(crossing.a).find(g => g.id === crossing.id)
  const to = links(crossing.b).find(g => g.id === crossing.id)
  assert.equal(from.next, crossing.b)
  assert.equal(to.next, crossing.a)
  assert.equal(from.angle + to.angle, 0)
  for (const x of [-2.25, 0, 2.75]) for (const z of [-2.5, 0, 2.25]) {
    const p = [from.x+x, from.z+z], q = from.point(...p)
    const back = to.point(...q)
    assert(Math.hypot(back[0]-p[0], back[1]-p[1]) < 1e-6)
    assert(Math.abs(from.across(...p) - to.across(...q)) < 1e-6)
    assert(Math.abs(from.forward(...p) + to.forward(...q)) < 1e-6)
    assert(byGate([from], ...p) && byGate([to], ...q))
    const [a,b,c] = from.plane
    assert(Math.abs(a*p[0]+b*p[1]+c-from.forward(...p)) < 1e-6)
    assert.deepEqual(to.vector(...from.vector(x,z)).map(Math.abs), [Math.abs(x),Math.abs(z)])
  }
}
for (const x of [-20,0,20]) for(let z=35;z<125;z++) assert(eastOpen(x,z))
for (let x=-22;x<34;x++) assert(eastOpen(x,136))

// The accelerated sight test must give the same answer as checking
// every box, including open doors, small moves, and grid corners.
const door = { x: -1, X: 1, z: .1, Z: .3 }
const block = { x:-3, X:3, z:-6, Z:.4, parts: [door] }
const boxes = [block, { x:-12.2, X:-12.03, z:5, Z:8 }, { x: 6.02, X:12, z:-12, Z:-6 }]
const road = lanes(boxes,false)
for (const p of [0,1]) {
  if (p) block.parts.length = 0
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
    const a = { x:i*6, z:j*6 }
    for (const b of [{x:0,z:0},{x:0,z:-3},{x:6,z:-6},{x:a.x,z:10},{x:10,z:a.z},{x:-.01,z:6.01}])
      for (const r of [.01,.28,.8,1]) assert.equal(road.line(a,b,r),road.line(a,b,r,boxes))
  }
}
console.log('Roads, coordinate changes, paving and sightlines passed.')
