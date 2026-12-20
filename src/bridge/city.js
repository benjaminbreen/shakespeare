import { washing } from '../west/dressing.js'
import { rng } from '../motion.js'
// Riverside plots use the same door registration, slope cuts and streaming
// as Paul's Wharf. Along a block the returns stop before the corner houses.
import { both, hall, kentish, tone } from '../south/kit.js'
import { fall, wharfEdge } from '../south/plan.js'
import { cart, gate } from '../south/hill.js'
import { stall } from '../places/goods.js'

const { PI } = Math
const n = PI / 2
const depth = [6.8, 7.5]

export function riverHouses(row) {
  function frontage(id, x, z, Z, a, levels = 3) {
    row(id, x, (z + Z) / 2, a, Z - z, Math.round((Z - z) / 6.6), levels, depth)
  }
  frontage('fish.upper', -161.42, -171.75, -8.8, -n)
  frontage('fish.east', -161.42, -1.2, 22, -n)
  row('grass.south.west', -122.65, -8.79, 0, 61.55, 9, 3, depth)
  row('grass.south.east', -130.5, -1.19, PI, 45.88, 7, 3, depth)
  frontage('market.lower', -99.35, -.9, 139.6, n, 2)
  for (const [street, z, Z] of [['market',-8.4,67.1],['lombard',72.25,132.18]])
    frontage(street+'.north', -91.68, z, Z, -n)
  for (const [street,z,Z] of [['stocks',67.22,72.22],['grass',132.22,139.79]]) {
    row(street+'.west',-59.66,z,0,48.35,7,3,depth)
    row(street+'.east',-59.66,Z,PI,48.35,7,3,depth)
  }
  // Returns seal the two corners without blocking the way round them.
  row('grass.end', -91.95, 139.85, PI, 15.8, 2, 3, depth)
  for (const [id, z, Z] of [
    ['bread', -162.5, -119.25],
    ['vintry', -114.75, -65.25],
    ['dowgate', -58.75, -8.9],
    ['eastcheap', -1.1, 17.2],
  ]) {
    frontage(id + '.upper', -167.55, z, Z, n)
    // The south side of this block begins with St Peter's.
    frontage(id + '.lower', -233.8, Math.max(z, -133.8), Z, -n)
  }
  // Lanes down to the river. The street runs alongside the gable ends
  // of the corner houses for the last eight metres on either side.
  for (const [id, z, Z] of [
    ['bread', -119, -115],
    ['dowgate', -65, -59],
    ['fish', -8.7, -1.3],
    ['botolph', 17.5, 22],
  ]) {
    row(id + '.west', -200.6, z - 0.15, 0, 49.6, 8, 2, depth)
    if (id !== 'botolph') row(id + '.east', -200.6, Z + 0.15, PI, 49.6, 8, 3, depth)
  }
  row('botolph.east', -201.5, 22.4, PI, 78.7, 12, 3, depth)
  frontage('river.hithe', -241.18, -139.7, -123.25, n, 2)
  frontage('river.vintry', -241.18, -110.75, -66.25, n)
  frontage('river.fishmongers', -241.18, -28.75, -8.9, n)
  frontage('river.billingsgate', -241.18, 14.3, 21.6, n)
  // Roofs beyond the built front as the river turns away downstream.
  for (const [i, x] of [-258.7, -249.1, -239.5].entries())
    row('river.beyond' + i, x, 47, -n, 49, 8, 3, 8, true)
}

function magnus(b, solid) {
  // At the east corner of the bridge stood the parish church of St
  // Magnus. This is a pre-Fire City church type, not Wren's later one.
  const glazing = ({ len, floor }) => [0.18, 0.5, 0.82].map(t => ({
    u: len * t, y: floor + 2.05, w: 2, h: 4.4, lights: 2, head: 'point', label: true,
  }))
  hall(b, [-251.4, -241.3, 3.9, 14], 8.6, {
    wall: tone.rag, skin: 'stone', quoins: tone.dressing, ridge: 'z',
    roof: { c: tone.slate, pitch: 0.8, ends: 'coped' },
    faces: { n: glazing, s: glazing, e: glazing },
  })
  kentish(b, -243.9, 1.3, 5.05, 19.5, { turret: 'se', door: 'w' })
  hall(b, [-251.4, -246.5, -1.1, 3.85], 6.1, {
    wall: tone.rag, skin: 'stone', roof: { c: tone.oldTile },
    faces: { w: ({ floor }) => [{ u: 2.45, y: floor, w: 2.45, h: 3.85, head: 'point', fill: 'door' }] },
  })
  solid([-251.4, -241.3, -1.1, 14])
}

function steelyard(b, solid) {
  // Stow puts the German merchants east of Dowgate and Cosin Lane.
  const gates = ({ len, floor }) => [0.17, 0.5, 0.83].flatMap(t => [
    { u: t * len, y: floor, w: 3.1, h: 3.8, fill: 'gate', head: 'four' },
    { u: t * len, y: floor + 4.8, w: 2.4, h: 2.55, lights: 3, transom: true },
  ])
  const footprint = [-251.4, -241.3, -57.75, -33.25]
  hall(b, footprint, 8.2, {
    wall: tone.brick, skin: 'brick', quoins: tone.dressing, ridge: 'z',
    roof: { c: tone.oldTile, pitch: 0.77, ends: 'coped' }, faces: { n: gates, s: gates },
  })
  solid(footprint)
  // One oak crane stands over a waiting bale.
  const x = wharfEdge + 1.15, z = -41.5, y = fall(x)
  b.cyl(x, y + 3, z, 0.22, 0.32, 6, tone.oak, 10, null, 'wood')
  b.box(x, y + 0.33, z, 1.5, 0.66, 1.5, tone.rag, null, 'stone')
  b.beam([x - 0.65, y + 5.9, z], [x + 4.2, y + 5.9, z], 0.26, 0.3, tone.oak)
  b.beam([x, y + 3.2, z], [x + 2.9, y + 5.9, z], 0.18, 0.22, tone.oak)
  b.beam([x + 4, y + 5.9, z], [x + 4, y + 2.1, z], 0.04, 0.04, tone.tar)
  b.box(x + 4, y + 1.52, z, 1.15, 1.1, 1, 0xaf8954, null, 'cloth')
  for (const side of both) {
    const rope = x + 4 + side * 0.35
    b.beam([rope, y + 1.98, z], [x + 4, y + 2.25, z], 0.04, 0.04, tone.tar)
    b.box(rope, y + 1.52, z, 0.06, 1.13, 1.03, tone.oak, null, 'wood')
  }
  solid([x - 0.75, x + 0.75, z - 0.75, z + 0.75])
  solid([x + 3.4, x + 4.6, z - 0.55, z + 0.55])
}

// Leave the central cartway and the strip beside each shop threshold free.
// Group the market fittings separately so the quay never draws them.
export function marketYards(b, solid, seed) {
  const random = rng(seed ^ 6183)
  for (const z of [8,25,48,58,91,121]) {
    const east = z%2 === 0
    const x = east ? -93.87 : -97.13
    b.local(x, fall(x), z, east ? -n : n, () => stall(b,seed+z,z<55))
    solid([x-.69,x+.69,z-1.53,z+1.53])
  }
  for (const z of [3,34,42,79,110])
    washing(b,-99.4,z,-91.4,z+1,fall(-95)+5.54+random(),random)
  for (const x of [-142,-116,-58]) {
    const z = x===-58 ? 69.7 : -5
    washing(b,x,z-3.8,x+.3,z+3.8,fall(x)+5.9,random)
  }
}
export function waterfront(b, solid) {
  magnus(b, solid)
  steelyard(b, solid)
  for (const [z, Z] of [[-140,-123],[-111,-66.25],[-29,-8.8],[14,22]]) {
    // Locked warehouse backs along the quays behind the Thames Street shops.
    const x = -251.4, g = fall(x)
    b.box(x + 1.28, g + 1.47, (z + Z) / 2, 2.56, 3, Z - z, tone.darkBrick, null, 'brick')
    b.box(x + 1.28, g + 3.12, (z + Z) / 2, 3.18, 0.24, Z - z, tone.oldTile, [0,0,0.23], 'tiles')
    for (let u = z + 3; u < Z - 1.3; u += 5.6) {
      b.box(x - 0.06, g + 1.14, u, 0.14, 2.31, 2.5, tone.greyOak, null, 'wood')
      for (const s of both) {
        b.box(x - 0.16, g + 1.13, u + s * 1.2, 0.2, 2.3, 0.15, tone.tar, null, 'wood')
        b.box(x - 0.16, g + 1.13 + s * 0.74, u, 0.1, 0.1, 2.34, tone.oak, null, 'wood')
      }
      b.box(x - 0.16, g + 2.34, u, 0.24, 0.18, 2.82, tone.oak, null, 'wood')
    }
    solid([x - 0.2, x + 2.5, z, Z])
  }
  gate(b, solid, wharfEdge, -251.4, -140)
  gate(b, solid, wharfEdge, -241, 22.1)
  cart(b, solid, -255, -136, PI / 2)
  cart(b, solid, -255, -52, PI / 2)
  for (const [x,z,angle] of [[-253.1,-113.5,0],[-253.1,-21,-PI/2],[-253.1,6,-PI/2]]) {
    b.local(x, fall(x), z, angle, () => stall(b, Math.round(z * 83), angle === 0))
    const w = angle ? 0.79 : 1.63, d = angle ? 1.63 : 0.79
    solid([x-w,x+w,z-d,z+d])
  }
}
