import assert from 'node:assert/strict'
import { roads, route, snap, walkNetwork } from '../../src/world/routes.js'
import { layStreets } from '../../src/world/streets.js'
import { crossings, fromAtlas, regions, toAtlas } from '../../src/world/atlas.js'
import { stops, landing } from '../../src/world/sites.js'
import { toWorld, midstream } from '../../src/world/thames.js'
import { bridgeZ } from '../../src/bridge/plan.js'
import { divideRow, hillRows, poultryRows, riverHouses } from '../../src/world/parcels.js'

const gap = ([n, e], [N, E]) => Math.hypot(n - N, e - E)
const cheap = regions.city.start
for (const { name, points } of roads) {
  for (const p of points) {
    const walk = route(cheap, p)
    assert(walk && gap(walk.points.at(-1), p) < 1e-6, 'No public approach at ' + name + ' ' + p)
    const measured = walk.points.slice(1).reduce((d, q, i) => d + gap(q, walk.points[i]), 0)
    assert(Math.abs(measured - walk.distance) < 1e-6)
  }
}
for (const q of stops) {
  if (regions[q.id].inset) continue
  assert(gap(landing(q), snap(landing(q))) < 4, 'No street by ' + q.name)
}

// Survey, pavement and player clearance share the bends and the road
// width. A distant cart track past the gate remains visible scenery.
for (const district of new Set(roads.map(r => r.district))) {
  const painted = []
  const open = layStreets(district, { way: (points, width) => painted.push({ points, width }) })
  const lines = roads.filter(r => r.district === district && r.width && !r.survey)
  assert.equal(lines.length, painted.length)
  lines.forEach(({ name, points, width }, i) => {
    assert.equal(width, painted[i].width)
    for (const point of points) {
      const local = fromAtlas(district, ...point)
      assert(painted[i].points.some(p => gap(local, p) < 1e-6), 'Missing pavement on ' + name)
      assert(open(...local, .29), 'Closed road on ' + name)
    }
  })
}
const open = layStreets('hamlet', { way() {} })
assert(open(5.4, -44, .29))
assert(!open(5.4, -51, .29))
assert(!open(8, -44, .29))

const south = toWorld(109, 12)
const stoke = toAtlas('village', 0, 3)
const journey = route(south, stoke)
let index = -1
for (const gate of [[midstream, bridgeZ], ...crossings.filter(g=>!g.lane).map(g => toAtlas(g.a, ...g.from))]) {
  const next = journey.points.findIndex(p => gap(p, gate) < 1e-6)
  assert(next > index, 'Missing crossing ' + gate)
  index = next
}
const aroundWall=route([42.5,407.5],toAtlas('edge',0,4))
assert.deepEqual(aroundWall.names,['Houndsditch','Spital Fields'])
assert(aroundWall.points.some(p=>gap(p,[170,175])<1e-6))
assert(Math.abs(journey.distance - route(stoke, south).distance) < 1e-6)
assert(route(south, cheap).names.includes('London Bridge'))
assert(!route([-252, -194], [24, -93]).names.includes('London Bridge'))
assert.deepEqual(route([1, -30], [-164.5, -137.5]).names, ['Friday Street'])
assert.deepEqual(route([0, 39.8], [-237.5, -117]).names, ['Bread Street', 'Bread Street Hill'])
assert.deepEqual(route([-62, -66], [-95.5, 39.8]).names, ['Watling Street'])
assert.deepEqual(route([-112, -79], [-237.5, -62]).names, ['Basing Lane', 'Bow Lane', 'Dowgate Street'])

// Households keep the saved IDs from before the cross streets opened.
for (const rows of [hillRows, poultryRows, riverHouses]) rows((...args) => {
  const options = args.at(-1)
  if (!options?.gaps) return
  const lots = values => divideRow(1593, ...values).flatMap(strip => strip.lots)
  const oldLots = lots([...args.slice(0, -1), { ...options, gaps: undefined }])
  const ids = oldLots.map(q => ['city', q.key, Math.round(q.X * 100), Math.round(q.Z * 100)].join('.'))
  assert.deepEqual(lots(args).map(q => q.previousId), ids)
})

// The two new roads can meet in the middle of their lines. A corner
// reached by two routes must take the shorter walk. Gaps stay gaps.
const net = walkNetwork([
  { name: 'a', points: [[-4, 0], [4, 0]] },
  { name: 'b', points: [[0, -6], [0, 6]] },
  { name: 'c', points: [[-2, 0], [-2, 7], [0, 6]] },
  { name: 'd', points: [[3, 0], [5, 0]] },
  { name: 'e', points: [[8, 0], [10, 0]] },
])
assert.deepEqual(net.snap([0.15, 3]), [0, 3])
assert.equal(net.route([-3, 0], [0, 4]).distance, 7)
assert.deepEqual(net.route([0, 4], [-3, 0]).names, ['b', 'a'])
assert.equal(net.route([0, 2], [0, 5]).distance, 3)
assert.equal(net.route([0, 2], [0, 2]).distance, 0)
assert.equal(net.route([0, 0], [5, 0]).distance, 5)
assert.equal(net.route([0, 0], [8, 0]), null)
console.log(roads.length, 'street lines connected. Clink Street to Stoke Newington', journey.distance.toFixed(1), 'm.')

// The longer surveyed roads have their own sloping pavement and
// oriented plots. They must also be clear around gates and corners.
const { quarter } = await import('../../src/london/plots.js')
for(const district of ['city','bank']) {
  const plan=quarter(district)
  assert(plan.plots.length>(district==='bank'?150:1800))
  for(const r of roads.filter(q=>q.district===district)){
    if(r.survey)assert(plan.roads.some(q=>q.points===r.points))
    for(let i=1;i<r.points.length;i++){
      const [a,b]=r.points[i-1],[c,d]=r.points[i],n=Math.ceil(Math.hypot(a-c,b-d)*4)
      for(let j=0;j<=n;j++){
        const x=a+(c-a)*j/n,z=b+(d-b)*j/n
        assert(!plan.obstruction(x,z,.31),r.name+' blocked at '+x+','+z)
        if(r.survey)assert(plan.street(x,z,0))
      }
    }
  }
}
