// Casks and pikes left about the walks outside the City, where Will can
// pick them up as he does in Cheapside. Each place's town takes them as
// its `goods` (src/town/). Bankside's are given in its own numbers.
import { toWorld } from '../world/thames.js'

const positions = {
  bank: [[-2.98, 24.85], [2.78, 22.6], [22.05, 5.19], [-22.56, 4.93]],
  edge: [[-4.53, 11.7], [4.16, 16.3]],
  village: [[-4.35, 6.25], [4.03, -19.6]],
  hamlet: [[-5.78, 3.86], [6.12, 10.2]],
  helen: [[-24.2, 12.28], [5.08, 12.23], [-65.43, -1.61], [12.6, 29.1]],
  magpie: [[5.68, 13.32]],
}

// The goods of a place in world metres: a cask, and a pike leaning by it.
export function goods(place) {
  const bank = place.id === 'bank'
  return (positions[place.id] || []).flatMap(([x, z]) => [
    ['barrel', ...(bank ? toWorld(x, z) : [x, z])],
    ['pike', ...(bank ? toWorld(x + 0.45, z) : [x + 0.45, z])],
  ])
}
