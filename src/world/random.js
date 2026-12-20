export function rng(seed) {
  const next = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  next.read = () => seed
  next.restore = (value) => {
    seed = value >>> 0
  }
  return next
}
