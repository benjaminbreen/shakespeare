// Public walking lines, in atlas metres. Each parish supplies its lines in
// its builder's frame. The graph finds junctions where two streets cross.
// Keep door thresholds, stair feet and alleys outside private interiors.
import { toAtlas, crossings, yardGate } from './atlas.js'
import { streets } from '../bankside/plan.js'
import { frame, midstream, toWorld } from './thames.js'
import { axis, junctions, wharfEdge } from '../south/plan.js'
import { ward, kept } from '../south/ward.js'
import { bridgeZ, landings } from '../bridge/plan.js'
import { survey } from '../london/plan.js'
import { borough } from '../london/borough.js'

export const roads = []
const paving = new Map()
function street(district, project) {
  return (name, ...points) => {
    const road = {
      district, name, points: points.map(([x, z]) => project ? project(x, z) : toAtlas(district, x, z)),
    }
    roads.push(road)
    // Special surfaces such as stairways and the bridge have their own
    // geometry. On ordinary ground use the same line for paving and access.
    return {
      pave(width, stone, carts = false, { before, after } = {}) {
        road.width = width
        if (!paving.has(district)) paving.set(district, [])
        paving.get(district).push({ points, width, stone, carts, before, after })
      },
    }
  }
}

// A road painted beyond the last gate is scenery. Only the playable length
// opens new ground. The district still checks all walls and door leaves.
export function layStreets(district, land) {
  const segments = []
  for (const { points, width, stone, carts, before, after } of paving.get(district) || []) {
    const trail = points.slice()
    if (before) trail.unshift(before)
    if (after) trail.push(after)
    land.way(trail, width, stone, carts)
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1], [X, Z] = points[i]
      const dx = X - x, dz = Z - z
      if (dx || dz) segments.push({
        x, z, dx, dz, radius: width / 2, length2: dx * dx + dz * dz,
        first: i === 1, last: i === points.length - 1,
      })
    }
  }
  return (x, z, r = .28) => {
    for (const s of segments) {
      if (r > s.radius) continue
      const u = x - s.x, v = z - s.z
      const offset = (u * s.dx + v * s.dz) / s.length2
      if ((s.first && offset < -1e-8) || (s.last && offset > 1 + 1e-8)) continue
      const t = Math.max(0, Math.min(1, offset))
      if ((u - t * s.dx) ** 2 + (v - t * s.dz) ** 2 <= (s.radius - r) ** 2) return true
    }
    return false
  }
}

// Southwark lots use coordinates relative to the quay. Will and the
// physical bridge already stand in the same frame as the City.
const bank = street('bank', toWorld)
for (const line of streets) bank(line.name, ...line.points)
bank('Water stairs', [0, 4], [0, -5])
bank('Water stairs', [29, 4], [29, -5])
bank('The Crow', [0, 12], [-3.4, 12])
bank('Winchester cellars', [73 + 3/16, 35], [77.3, 35])
street('bank')('London Bridge', [frame.x, bridgeZ], [midstream, bridgeZ])

const city = street('city')
const fish = junctions.knight[0], thames = junctions.thames[0]
const quay = wharfEdge + 2.9, market = -95.5, stocks = 69.7, grace = 136
city('London Bridge', [midstream, bridgeZ], [wharfEdge, bridgeZ])
city('New Fish Street', [wharfEdge, bridgeZ], [fish, bridgeZ])
city('The quays', [quay, -138], [quay, 20])
for (const { z, name, approach } of landings)
  city(name, [junctions.foot[0], z], [approach ? wharfEdge : thames, z])
city('Dowgate', [quay, -62], [thames, -62])
city('Bread Street Hill', [thames, -117], [fish, -117])
city('Dowgate Street', [thames, -62], [fish, -62])
city('Botolph Lane', [thames, 20], [fish, 20])
// The returns around the two west gates leave a passage on one side.
city('Thames Street', [thames, -211], [thames, -180], [-240, -180], [-240, -172], [thames, -172], [thames, 20])
city('Knightrider Street', [fish, -203], [fish, -194], [-162.7, -194], [-162.7, -177], [fish, -177], [fish, -150])
city('Old Fish Street', [fish, -150], [fish, -117])
city('Knightrider Street', [fish, -117], [fish, -62])
city('Candlewick Street', [fish, -62], [fish, -28])
city('Great Eastcheap', [fish, -28], [fish, bridgeZ])
city('Little Eastcheap', [fish, bridgeZ], [fish, 20])
city('Gracechurch Street', [fish, bridgeZ], [market, bridgeZ])
city('Market yards', [market, bridgeZ], [market, stocks])
city('Lombard Street', [market, stocks], [market, 115])
city('Walbrook Street', [market, stocks], [0, stocks]).pave(4.55, .66, true)
city('Gracechurch Street', [market, grace], [0, grace]).pave(7.1, .87, true)

// Keep the west passage clear of the South Chain and the carts.
city('Paul’s Wharf', junctions.foot, junctions.thames)
city('Paul’s Wharf Hill', junctions.thames, junctions.carter)
city('Carter Lane', [-134, -212], [-134, -185])
city('Paul’s Chain', junctions.carter, [-121, axis], [-113.5, axis - 2.18], [-110.5, axis - 2.18])
city('South churchyard', [-110.5, axis - 2.18], [-106, -194], [-100, -194], [-100, -175], [-86, -171], [-86, -134],
  [-62, -134], [-62, -66], [-37, -66], [-34, -70.5], [-10, -70.5])
city('St Michael le Querne', [-10, -73.5], [8.65, -73.5])
city('Little Conduit', [1, -30], [-4.5, -37], [-5.76, -47], [-9.5, -54], [-10, -70.5], [-10, -73.5])
city('Little Conduit', [1, -30], [4.6, -38], [5.2, -47], [8.6, -53], [8.65, -73.5])
city('Paul’s Churchyard', [-10, -73.5], [-10, -81], [-3, -87], [12, -89], [24, -93])
city('Paul’s Churchyard', [8.65, -73.5], [9, -80], [12, -89], [9, -94], [0.25, -96.7], [0, -119], [11.8, -127], [23, -127])
city('Paul’s bookshops', [24, -81], [24, -93], [23, -127], [23, -161])

city('Cheapside', [1, -30], [2.8, -16], [2.8, -7], [2.6, 13], [0, 35], [0, stocks])
city('Poultry', [0, stocks], [0, 102]).pave(10.4, .93, true)
city('Cornhill', [0, 102], [0, grace]).pave(10.4, .93, true)
for (const sign of [-1, 1]) {
  const x = sign * 20
  city(sign > 0 ? 'North of Cheap' : 'Behind the goldsmiths', [x, -41], [x, 125]).pave(4.3, .5, true)
  if (sign > 0) city('Cheapside', [x, 28.8], [0, 28.8]).pave(2.7, .6)
}
for (const [name, width, points] of ward) city(name, ...points).pave(width, kept[name], width >= 4)
city('North of St Michael', [20, -41], [22.35, -48], [22.35, -65], [22.35, -70], [8.6, -70]).pave(2, .42)
for (const z of [stocks, 102, 125]) city(z === stocks ? 'Stocks Market' : 'Cornhill', [z === stocks ? 0 : -20, z], [20, z]).pave(4.6, .85)

// Always take both ends of a boundary from its definition. Moving a gate
// changes both of the connected streets together.
const gate = Object.fromEntries(crossings.map(g => [g.id, g]))
city('Bishopsgate Street', [0, grace], gate.cornhill.from).pave(10.4, .93, true)
const helen = street('helen')
helen('Bishopsgate Street', gate.cornhill.to, gate.fields.from)
  .pave(11.9, .92, true, { before: [-62, 84], after: [-62, -86] })
helen('The Magpie', [-62, yardGate.from[1]], [yardGate.from[0] + 1.5, yardGate.from[1]]).pave(2.1, .55)
helen('Crosby Place', [-62, 30], [-55, 30])
helen('Great St Helen’s', [-62, 0], [-47, 0], [-38, 2], [-23, 6], [-7, 8], [-2, 10.6], [10, 11.12], [16, 12.33], [16, 34])
  .pave(4.81, .68, true, { after: [19, 43] })
helen('The close', [-38, 2], [-27, -1], [-14, -0.11], [-4, 2.29], [-4, 9.56]).pave(2.42, .46)
helen('The close', [-27, -2], [-27, 6]).pave(1.91, .56)

const edge = street('edge')
edge('Spital Fields', gate.fields.to, [0.5, 28], [0, 4], [-1.2, -19], gate.shacklewell.from)
  .pave(7.82, .344, true, { before: [1, 80], after: [-2.5, -76] })
edge('Spital churchyard', [-0.8, -8], [2, -8], [10, -9]).pave(2.87, .16)
edge('Spital Fields', [-5, 3], [0, 3])
edge('Spital Fields', [0, 9.56], [5.65, 9.56])
edge('Spital Fields', [0,4],gate.ditch.to).pave(3,.42)

const hamlet = street('hamlet')
hamlet('Shacklewell', gate.shacklewell.to, [1.26, 22], [0, 7], [-2.5, -5], [-2.01, -14],
  [4, -26], [5.4, -39], gate.stoke.from).pave(4.22, 0, true, { before: [1, 78], after: [5.4, -74] })
hamlet('Shacklewell Green', [-2.3, -13], [12, -14], [25, -11], [35, -12]).pave(2.78, 0, true, { after: [45, -13] })
hamlet('Shacklewell Green', [-1, 5], [12, 4], [23, 8], [35, 7]).pave(2.65, .02)
hamlet('Shacklewell', [-7, 1.3], [0, 1.3])

const village = street('village')
village('Stoke Newington', gate.stoke.to, [-0.47, 24], [0, 3], [-1, -13], [-2, -34])
  .pave(5.8, .126, true, { before: [1.03, 84], after: [.18, -82] })
village('Stoke Newington', [-0.4, -6], [-17, -8], [-35, -7]).pave(3.68, .04, true, { after: [-46, -6] })
village('St Mary’s', [-1.3, -15.45], [8, -15.45]).pave(2.45, .21)
village('Stoke Newington', [-6, 1], [0, 1])
village('Stoke Newington', [-0.3, 10.28], [7, 10.28])

for (const [district,lines] of [['city',survey],['bank',borough]]) {
  for (const line of lines) roads.push({district, survey:true,...line})
}
