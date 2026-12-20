import assert from 'node:assert/strict'
import { toAtlas, fromAtlas, regions, yardGate, crossings } from '../../src/world/atlas.js'
import { stops, waymarks } from '../../src/world/sites.js'
import { journeys } from '../../src/world/journey.js'
import { mapBook } from '../../src/world/map-book.js'
import { makeSave, memoryStore } from '../../src/world/save.js'
for(const id in regions) {
  const p=fromAtlas(id,...toAtlas(id,-32,15))
  assert(Math.hypot(p[0]+32,p[1]-15)<1e-8)
}
for(const g of [...crossings,yardGate]) {
  const [x,z]=toAtlas(g.a,...g.from)
  const [X,Z]=toAtlas(g.b,...g.to)
  assert(Math.hypot(x-X,z-Z)<1e-8)
}
assert.equal(stops.length, waymarks.size)
for (const a of stops) for(const b of stops) {
  if(a===b) continue
  const paths=journeys(a.id,a.point,b)
  assert(paths.length, a.uid+' to '+b.uid)
  assert(paths.every(p=>p.minutes>0 && Number.isFinite(p.minutes)))
  if(a.id==='windsor'||b.id==='windsor') {
    assert.equal(paths.length,1)
    assert.equal(paths[0].minutes,240)
    assert.equal(paths[0].points.length,0)
  } else if((a.id==='bank') !== (b.id==='bank')){
    assert.equal(paths.length,2)
    assert(paths[0].names.includes('London Bridge'))
    assert(paths[1].boatAt>0)
  }
}
const store=makeSave(memoryStore())
store.section('map').write({notes:[{point:[228,-286],text:'Gallery'}]},1592)
const old=mapBook(1592,store)
assert.deepEqual(old.notes[0].point,toAtlas('windsor',14,19))
old.mark([228,-286],'Smithfield')
assert.deepEqual(mapBook(1592,store).notes[1].point,[228,-286])
const book=mapBook(1593,store)
const cheap=waymarks.get('city.start')
book.follow(cheap)
assert(book.mark(cheap.point,'The book I seek'))
const copy=mapBook(1593,store)
assert.equal(copy.target,cheap)
assert(!copy.visit('edge',cheap.point))
assert(copy.visit('city',cheap.point))
assert(!copy.target)
assert.equal(copy.notes[0].text,'The book I seek')
assert.equal(mapBook(1594,store).notes.length,0)
copy.mark(cheap.point,'',copy.notes[0])
assert.equal(mapBook(1593,store).notes.length,0)
console.log('All map crossings, pairs of stops, discoveries and saved notes passed.')

// The old axis grid is a local frame. Ensure the drawing stays invertible
// and north always lies on the City side of the projected river.
const { project, unproject, trace } = await import('../../src/world/geography.js')
const { frame } = await import('../../src/world/thames.js')
const { wharfEdge } = await import('../../src/south/plan.js')
const { roads } = await import('../../src/world/streets.js')
const { sheetFor } = await import('../../src/world/survey.js')
const { shelves } = await import('../../src/world/strand.js')
const check = ([a,b]) => {
  const [n,e] = project(a,b)
  const [x,z] = unproject(n,e)
  assert(Math.hypot(x-a,z-b)<.001)
  const [u,v]=project(a+.2,b), [p,q]=project(a,b+.2)
  assert((u-n)*(q-e)-(v-e)*(p-n)>.02, 'Fold or pinched geography')
}
for(const r of roads)trace(r.points,1).forEach(check)
for(const poly of shelves)poly.forEach(check)
const sheet=sheetFor(1593)
assert(sheet.houses.length>670)
for(const {box:[a,b,c,d]} of sheet.houses){check([a,c]);check([b,d])}
for(const q of stops)check(q.point)
for(let e=-300;e<=100;e+=2){
  const a=project(wharfEdge,e), b=project(frame.x,e)
  assert(a[0]-b[0]>80 && a[0]-b[0]<125)
}
assert(project(wharfEdge,-194)[0] - project(wharfEdge,-5)[0]>30)
// A single broad upper reach from the Fleet to Paul's, falling
// towards the Pool below London Bridge.
assert(Math.abs(project(wharfEdge,-194)[0]-project(wharfEdge,-360)[0])<12)
assert(project(wharfEdge,-5)[0]-project(wharfEdge,300)[0]>50)
for(let e=-825;e<=590;e+=5){
  check([wharfEdge,e])
  check([frame.x,e])
  assert(project(wharfEdge,e)[0]-project(frame.x,e)[0]>80)
}
const following=mapBook(1593,store)
following.follow(cheap)
following.visit('city',[cheap.point[0]+5,cheap.point[1]])
assert.equal(following.target,cheap)
following.visit('city',cheap.point)
assert(!following.target)
console.log('London projection and inverse passed along every street, pier and inland plot.')
