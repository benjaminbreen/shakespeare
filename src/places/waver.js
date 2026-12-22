import { S } from '../settings.js'
const { sin, exp, floor } = Math
const fract = (x) => x - floor(x)

// The brightness of one flame about 1. Three waves that never line up give
// a slow waver, and now and then the flame dips for a moment as a draught
// catches it. Each flame has its own seed, so no two move together.
export function waver(t, seed) {
  const k = S.light.flicker
  if (!k) return 1
  const a = seed * 61.7
  const slow = 0.5 * sin(t * 2.3 + a) + 0.3 * sin(t * 5.9 + a * 1.7) + 0.2 * sin(t * 13.1 + a * 2.9)
  const beat = t * 0.45 + seed * 9,
    n = floor(beat),
    chance = fract(sin(n * 127.1 + seed * 311.7) * 43758.5453)
  const dip = chance > 0.7 ? exp(-((beat - n - 0.5) ** 2) * 90) * (0.4 + 0.7 * fract(chance * 17)) : 0
  return Math.max(0.3, 1 + k * 0.12 * (0.8 * slow - dip))
}
