// Both towns ask the same questions about the reach. Paths and water
// overlap in plan under London Bridge, but have different heights.
import { frame } from './thames.js'
import { shelfHeight } from './strand.js'
import { wharfEdge, onStair, water, coping, riverFront } from '../south/plan.js'
import { beyond, bankside } from '../country/lie.js'
import { bridgeDeck, bridgeHeight, waterOpen, shoreHeight } from '../bridge/plan.js'

// Atlas eastings of the two ends of the reach through London. Beyond them
// the river winds away through the country (src/country/).
export const westWater = -840
export const eastWater = 620

// South bank jetties, in Bankside metres.
export function pier(x, z, r = 0) {
  return z <= .25 + r && z >= -8 + r && Math.min(Math.abs(x), Math.abs(x - 29)) <= 1.53 - r
}

export function swimmable(x, z, below = false) {
  if (beyond(x, z) > 0) return bankside(x, z).inside > 1.1
  if (x <= frame.x || x >= coping || z < westWater || z > eastWater) return false
  if (pier(z - frame.z, frame.x - x) || onStair(x, z) || shoreHeight(x, z) !== null || shelfHeight(x, z) !== null) return false
  return (below || !bridgeDeck(x, z)) && waterOpen(x, z)
}

export function reachOpen(x, z, r = 0) {
  if (beyond(x, z) > 0) return bankside(x, z).inside > 0
  if (bridgeDeck(x, z, r)) return true
  // Overlap the landward clearance margin only along actual open quays.
  if (x >= wharfEdge && x <= wharfEdge + .5)
    return (z > -204+r && z < -184-r) || (z > -140+r && z < 22-r) ||
      (z >= westWater && z <= eastWater && (z < riverFront.west || z > riverFront.east))
  return x > frame.x && x < wharfEdge && z >= westWater && z <= eastWater && waterOpen(x, z, r)
}

export function southHeight(x, z) {
  const road = bridgeHeight(x, z)
  if (road !== null) return road
  if (x <= frame.x) return frame.y
  return pier(z - frame.z, frame.x - x) ? frame.y + .063 : shelfHeight(x,z) ?? water
}
