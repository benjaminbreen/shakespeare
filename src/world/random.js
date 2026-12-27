// Notes which generators are drawn on, and where each stood, while something
// is made that may have to be made again just the same (things/stock.js).
let tape = null
export function taped(list, build) {
  const was = tape
  tape = list
  try {
    return build()
  } finally {
    tape = was
  }
}
export function rng(seed) {
  const next = () => {
    if (tape && !tape.some((t) => t[0] === next)) tape.push([next, seed])
    return (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  }
  next.read = () => seed
  next.restore = (value) => {
    seed = value >>> 0
  }
  return next
}
