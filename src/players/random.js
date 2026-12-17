// Adapted from the Plague Simulator V2 portrait renderer.
export function random(seed) {
  return () => {
    let x = (seed += 0x6d2b79f5)
    x = Math.imul(x ^ (x >>> 15), x | 1)
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61)
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296
  }
}
export const pick = (roll, list) => list[Math.floor(roll() * list.length)]
