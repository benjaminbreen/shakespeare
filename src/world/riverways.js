// Both towns ask the same questions about the reach. Paths and water
// overlap in plan under London Bridge, but have different heights.
import { frame } from './thames.js'
import { shelfHeight } from './strand.js'
import { wharfEdge, onStair, water, coping, riverFront } from '../south/plan.js'
import { bridgeDeck, bridgeHeight, waterOpen, shoreHeight } from '../bridge/plan.js'

// Atlas eastings. Beyond the built-up riverfront the low south bank
// still lets Will climb out and walk back to Bankside.
export const westWater = -640
export const eastWater = 510

// Ease a swimmer back into the playable reach before either end. The
// central reach has no drift, so aiming at a landing stays predictable.
export function backwater(z) {
  const d = Math.min(z-westWater, eastWater-z)
  if (d >= 12) return 0
  const u = Math.min(1, 1 - d/12)
  return (z-westWater < 12 ? 4.8 : -4.8) * u*u*(3-2*u)
}

// South bank jetties, in Bankside metres.
export function pier(x, z, r = 0) {
  return z <= .25 + r && z >= -8 + r && Math.min(Math.abs(x), Math.abs(x - 29)) <= 1.53 - r
}

export function swimmable(x, z, below = false) {
  if (x <= frame.x || x >= coping || z < westWater - 2 || z > eastWater + 2) return false
  if (pier(z - frame.z, frame.x - x) || onStair(x, z) || shoreHeight(x, z) !== null || shelfHeight(x, z) !== null) return false
  return (below || !bridgeDeck(x, z)) && waterOpen(x, z)
}

export function reachOpen(x, z, r = 0) {
  if (bridgeDeck(x, z, r)) return true
  // Overlap the landward clearance margin only along actual open quays.
  if (x >= wharfEdge && x <= wharfEdge + .5)
    return (z > -204+r && z < -184-r) || (z > -140+r && z < 22-r) ||
      (z >= westWater+r && z <= eastWater-r && (z < riverFront.west || z > riverFront.east))
  return x > frame.x && x < wharfEdge && z >= westWater + r && z <= eastWater - r && waterOpen(x, z, r)
}

export function southHeight(x, z) {
  const road = bridgeHeight(x, z)
  if (road !== null) return road
  if (x <= frame.x) return frame.y
  return pier(z - frame.z, frame.x - x) ? frame.y + .063 : shelfHeight(x,z) ?? water
}
