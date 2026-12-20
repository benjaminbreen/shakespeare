// Casks and pikes left about the walks outside the City, where Will can
// pick them up as he does in Cheapside. Each place's town takes them as
// its `goods` (src/town/). Bankside's are given in its own numbers.
import { toWorld } from '../world/thames.js'

export const cityGoods = [
  ['barrel', 4.67, -27.4],
  ['broom', 5.11, -27.46],
  ['barrel', 5.36, -28.35],
  ['barrel', 4.8, 11.75],
  ['club', 5.23, 11.72],
  ['barrel', -5.3, 13.94],
  ['broom', -4.86, 13.94],
  ['barrel', 10, -87.7],
  ['broom', 10.44, -87.7],
  ['barrel', 17, -108],
  ['club', 17.43, -108],
  ['barrel', -12.2, -55],
  ['broom', -11.76, -55],
  ['barrel', 10.9, -58],
  ['club', 11.33, -58],
  // Append new positions so a traveller saved holding a prop keeps it.
  ['barrel', -5.65, 7.86],
  ['pike', -5.21, 7.86],
  ['barrel', 4.54, -19.38],
  ['pike', 4.98, -19.38],
  ['barrel', 22.01, -112.75],
  ['pike', 22.45, -112.75],
  ['barrel', -64.2, -107],
  ['pike', -63.76, -107],
  ['barrel', -123.14, -195.64],
  ['pike', -122.7, -195.64],
  ['barrel', -220.9, -192.62],
  ['pike', -220.46, -192.62],
  ['barrel', -248.21, -197.95],
  ['pike', -247.77, -197.95],
]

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
  if (place.id === 'city') return cityGoods
  const bank = place.id === 'bank'
  return (positions[place.id] || []).flatMap(([x, z]) => [
    ['barrel', ...(bank ? toWorld(x, z) : [x, z])],
    ['pike', ...(bank ? toWorld(x + 0.45, z) : [x + 0.45, z])],
  ])
}
