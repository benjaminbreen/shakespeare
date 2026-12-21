// Ground the yard layers leave alone: the hand-built heart of each bank
// (the same ground plots.js keeps clear of surveyed lots), the river and
// its quays, everything past the edge of the survey, the open grounds that
// have a character of their own, and the places of note other layers have
// marked (context.spots). Shared by yards.js, outbuildings.js and
// undergrowth.js.
//
// Where the quarter knows the heart of the City (context.heart, heart.js)
// the layers build there as anywhere, and only its rim is left alone.
import { frame } from '../world/thames.js'
import { handBuilt, inHeart } from './heart.js'

const { hypot } = Math

// The heart and the edges alone, without the open grounds and the spots.
export function edges({ bank, heart }) {
  if (bank)
    return (x, z) =>
      (x > frame.x - 126 && x < frame.x + 4 && z > frame.z - 89 && z < frame.z + 194) ||
      x > frame.x - 36 || x < frame.x - 322 || z < frame.z - 83 || z > frame.z + 433
  return (x, z) => (handBuilt(x, z) && !(heart && inHeart(x, z))) || x < -236 || x > 428 || z < -838 || z > 618
}

export function margins({ bank, spots, heart }) {
  const core = edges({ bank, heart })
  const open = bank
    ? []
    : [
        [184, 268, -338, -300], // Smithfield
        [-186, -104, 246, 344], // Tower Hill
        [185, 500, 56, 210], // Moorfields and Finsbury
      ]
  // pad is how far to keep from a spot's edge.
  return (x, z, pad = 2) =>
    core(x, z) ||
    open.some(([a, A, b, B]) => x > a && x < A && z > b && z < B) ||
    spots.some((s) => hypot(s.x - x, s.z - z) < (s.r || 6) + pad)
}

// The same, for a layer that asks many times while it is being made: the
// spots pushed so far are binned in 32 m squares, and later ones are not
// seen. pad may be at most most.
export function marginsNow({ bank, spots, heart }, most = 3) {
  const fixed = margins({ bank, spots: [], heart })
  const bins = new Map()
  const key = (i, j) => i * 8192 + j
  for (const s of spots) {
    const r = (s.r || 6) + most
    for (let i = Math.floor((s.x - r) / 32); i <= Math.floor((s.x + r) / 32); i++)
      for (let j = Math.floor((s.z - r) / 32); j <= Math.floor((s.z + r) / 32); j++) {
        const k = key(i, j)
        if (!bins.has(k)) bins.set(k, [])
        bins.get(k).push(s)
      }
  }
  return (x, z, pad = 2) => {
    if (fixed(x, z)) return true
    const near = bins.get(key(Math.floor(x / 32), Math.floor(z / 32)))
    return !!near && near.some((s) => hypot(s.x - x, s.z - z) < (s.r || 6) + pad)
  }
}
