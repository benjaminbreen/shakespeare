// London Bridge and its approaches in City metres. The bridge runs north
// (+x). The deck, arches, landings, map and walking rules share this plan.
import { fall, wharfEdge, water, riverWidth, stair } from '../south/plan.js'
import { wardPaving } from '../south/ward.js'
import { frame } from '../world/thames.js'

export const bridgeZ = -5
export const bridgeHalf = 2.9
export const spans = 10
export const bay = riverWidth / spans
export const siding = 4.75
export const shopRows = [[1, 2, 2], [2.5, 4.2, 3], [6, 8, 4], [8.5, 9.5, 2]]
export const stoneGate = [0.19, 0.78]
export const nonsuch = [4.4, 5.6]
const gates = [stoneGate, nonsuch]

// The stone piers are broad and stand on wider timber starlings, pointed
// up and down stream, which choke the stream through each arch. A
// waterman steered between the starlings, not the piers.
export const pierHalf = 1.25
export const starlingHalf = 2.05
export const starlingReach = 8.4
// The fifth opening from Southwark has no stone arch. A fixed timber
// floor and the drawbridge leaf span it; the leaf runs from the pier to
// the south face of Nonsuch House.
export const drawbridge = 4
export const leaf = [drawbridge + pierHalf / bay, nonsuch[0]]
// Timber footings in the stream, in bridge metres from Southwark (x) and
// east of the roadway (z): Peter Morice's two waterwheels in the mouths
// of the first two arches from the City, his water house upstream of the
// bridge foot, and the City's corn mills on the starlings at Southwark.
// Each keeps clear of the middle of its arch.
export const footings = [
  { name: 'wheel', x: [bay * 9.5 + 0.62, bay * 10 - pierHalf], z: [-8.3, -4.9] },
  { name: 'wheel', x: [bay * 8.5 + 0.45, bay * 9 - starlingHalf - 0.05], z: [-8.3, -4.9] },
  { name: 'water house', x: [bay * 9.15, bay * 10 - 1.5], z: [-14.2, -9.45] },
  { name: 'mills', x: [bay * 0.66, bay * 1.34], z: [-13.6, -9.6] },
  { name: 'chapel', x: [bay * 6 - 3.05, bay * 6 + 3.2], z: [4, 7.95] },
]

const south = frame.y + 0.028
const north = fall(wharfEdge)
const crown = water + 5.8

// Screen the camera at shop fronts and under the gates. A swimmer
// below sees the underside of the arch instead.
export function bridgeScreen(x, y, z) {
  const dz = Math.abs(z - bridgeZ)
  if (x < frame.x || x > wharfEdge || dz > 7.2) return false
  const h = y - bridgeHeight(x, bridgeZ)
  if (h < -0.75) return false
  const t = (x - frame.x) / bay
  for (const [a, b] of gates)
    if (t >= a && t <= b) return dz >= bridgeHalf - 0.1 || h > 3.1
  if (dz < bridgeHalf - 0.1) return false
  for (const [a, b] of shopRows) if (t >= a && t <= b) return true
  return h < 1.05 && dz < bridgeHalf + 0.4
}
export const landings = [
  { z: -117, name: 'Queenhithe' },
  { z: -31, name: 'Old Swan stairs' },
  // Northing of the actual street end in the extended river wards.
  { z: -595.6, name: 'Temple Stairs', approach: -222.3 },
  { z: -318, name: 'Blackfriars Stairs', approach: -250 },
  { z: 77, name: 'Billingsgate', approach: -255 },
  { z: 264, name: 'Tower Stairs', approach: -252 },
]
export const landingHalf = 1.8

// In each direction the apron overlaps the paving, so a disc can cross
// the join without a gap. Keep the off-deck result distinct from water.
export function bridgeDeck(x, z, r = 0) {
  return x >= frame.x - 1 + r && x <= wharfEdge + 1 - r && Math.abs(z - bridgeZ) <= bridgeHalf - r
}

export function bridgeHeight(x, z) {
  if (!bridgeDeck(x, z)) return null
  return Math.min(
    south + (crown - south) * Math.max(0, x - frame.x) / (2.5 * bay),
    crown,
    north + (crown - north) * Math.max(0, wharfEdge - x) / (2 * bay),
  )
}

// Intrados of a stone arch: pointed, struck from two centres. Its crown is
// 87 cm below the deck. The first and last bays are shallower where the
// street meets each bank. Under the drawbridge the timber floor is flat.
const centres = 0.6
export function pointed(t) {
  const u = Math.min(1, Math.abs(t))
  return Math.sqrt(Math.max(0, (1 + centres) ** 2 - (u + centres) ** 2)) / Math.sqrt(1 + 2 * centres)
}
export function bridgeCeiling(x, z) {
  if (x < frame.x || x > wharfEdge || Math.abs(z - bridgeZ) > siding) return null
  const t = ((x - frame.x) % bay - bay / 2) / (bay / 2 - pierHalf)
  if (Math.abs(t) > 1 + 1e-8) return water - 1
  const deck = bridgeHeight(x, bridgeZ)
  if (Math.floor((x - frame.x) / bay) === drawbridge) return deck - 0.95
  const clearance = Math.max(0.18, deck - water - 1.65)
  return deck - 0.87 - clearance * (1 - pointed(t))
}

// An arch is navigable even where there is a shop on the deck above it.
// The timber starlings widen at the waterline and taper at each end.
export function waterOpen(x, z, r = 0) {
  const u = x - frame.x, v = z - bridgeZ
  for (const f of footings)
    if (u > f.x[0] - r && u < f.x[1] + r && v > f.z[0] - r && v < f.z[1] + r) return false
  const dz = Math.abs(v)
  if (dz > starlingReach + r) return true
  const i = Math.round(u / bay)
  if (i <= 0 || i >= spans) {
    if (dz >= siding + r) return true
    const ceiling = bridgeCeiling(x, bridgeZ)
    return ceiling === null || ceiling > water + 0.4
  }
  return Math.abs(u - i * bay) > Math.min(starlingHalf, 0.45 * (starlingReach - dz)) + r
}

export function shoreHeight(x, z) {
  if (x < stair.foot || x > wharfEdge + 0.5) return null
  for (const landing of landings) {
    if (Math.abs(z - landing.z) > landingHalf) continue
    if (x >= wharfEdge) return fall(x)
    const u = Math.min(1, (wharfEdge - x) / (wharfEdge - stair.X))
    return fall(wharfEdge) * (1 - u) + (water + 0.2) * u
  }
  return null
}

// Each [south, north, west, east, name] is a piece of public ground.
// Sections of the upper street overlap where the name changes.
export const northRoads = [
  [-241, -234, -178, 22, 'Thames Street'],
  [-167.25, -161.75, -176, -149, 'Knightrider Street'],
  [-167.25, -161.75, -151, -116, 'Old Fish Street'],
  [-167.25, -161.75, -118, -60, 'Knightrider Street'],
  [-167.25, -161.75, -62, -27, 'Candlewick Street'],
  [-167.25, -161.75, -29, -5, 'Great Eastcheap'],
  [-167.25, -161.75, -6, 22, 'Little Eastcheap'],
  [-236, -165, -119, -115, 'Bread Street Hill'],
  [-236, -165, -65, -59, 'Dowgate Street'],
  [wharfEdge, -165, bridgeZ - 3.7, bridgeZ + 3.7, 'New Fish Street'],
  [-236, -165, 17.5, 22, 'Botolph Lane'],
  [wharfEdge, -239, -123, -111, 'Queenhithe'],
  [wharfEdge, -239, -66, -58, 'Dowgate'],
  [wharfEdge, -239, -33, -29, 'Old Swan Lane'],
  [wharfEdge, -251.5, -140, 22, 'The quays'],
  // Cornhill and the river were originally drawn on different east-west
  // scales. The bend through the yards reconciles the two street grids.
  [-164, -93, -8.5, -1.5, 'Gracechurch Street'],
  [-99, -92, -8.5, 70, 'Market yards'],
  [-99, -92, 68, 139.5, 'Lombard Street'],
  [-96, -22, 67.4, 72, 'Walbrook Street'],
  [-96, -19, 132.5, 139.5, 'Gracechurch Street'],
  ...wardPaving,
]

// Collision checks repeat for each nearby pedestrian. Test only the
// strips that cross the current eight-metre band, in street-name order.
const bands = new Map()
const band = x => Math.floor(x / 8)
for (const street of northRoads) {
  for (let i = band(street[0]); i <= band(street[1]); i++) {
    if (!bands.has(i)) bands.set(i, [])
    bands.get(i).push(street)
  }
}
const noRoads = []

export function northOpen(x, z, r = 0.28) {
  if (x < wharfEdge + r) return shoreHeight(x, z) !== null
  if (x <= -222 && landings.some(q => q.approach && x <= q.approach && Math.abs(z-q.z) <= landingHalf-r)) return true
  if (x > -19 || z < -178 || z > 139.5) return false
  for (const [a, b, c, d] of bands.get(band(x)) || noRoads)
    if (x >= a + r && x <= b - r && z >= c + r && z <= d - r) return true
  return false
}

export function northName({ x, z }) {
  if (x < wharfEdge) {
    if (bridgeDeck(x, z)) return 'London Bridge'
    if (shoreHeight(x, z) !== null) return landings.find((q) => Math.abs(z - q.z) <= landingHalf).name
    return null
  }
  for (const [a, b, c, d, name] of bands.get(band(x)) || noRoads)
    if (x >= a && x <= b && z >= c && z <= d) return name
  return null
}
