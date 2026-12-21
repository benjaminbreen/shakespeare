// Ground the yard layers leave alone: the hand-built heart of each bank
// (the same ground plots.js keeps clear of surveyed lots), the river and
// its quays, everything past the edge of the survey, the open grounds that
// have a character of their own, and the places of note other layers have
// marked (context.spots). Shared by yards.js and outbuildings.js.
import { frame } from '../world/thames.js'

const { hypot } = Math

export function margins({ bank, spots }) {
  const core = bank
    ? (x, z) =>
        (x > frame.x - 126 && x < frame.x + 4 && z > frame.z - 89 && z < frame.z + 194) ||
        x > frame.x - 36 || x < frame.x - 322 || z < frame.z - 83 || z > frame.z + 433
    : (x, z) => !(x >= 41 || z <= -260 || z >= 157 || (x < -116 && z > 32)) || x < -236 || x > 428 || z < -838 || z > 618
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
