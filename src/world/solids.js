// Tests against the solid boxes of a place. Nothing is imported here, so the
// animals, the crowd and the checks can use them without the whole game.

// Is any solid box in the way of a body of radius r at x, z. A lintel only
// stops what passes under it.
export function blocked(blocks, x, z, r, height = 0) {
  for (const b of blocks)
    if ((!b.top || b.top > height + 0.008) && b.high !== 'lintel' && x > b.x - r && x < b.X + r && z > b.z - r && z < b.Z + r &&
      (!b.parts || blocked(b.parts, x, z, r, height))) return true
  return false
}
// Would a solid box hide Will from a camera at x, y, z.
export function screened(blocks, x, y, z) {
  return blocks.some(
    (b) =>
      b.high &&
      (!b.top || y < b.top + 0.08) &&
      (b.high !== 'lintel' || y > (b.bottom ?? 2.22)) &&
      x > b.x - 0.21 &&
      x < b.X + 0.21 &&
      z > b.z - 0.21 &&
      z < b.Z + 0.21 &&
      (!b.parts || screened(b.parts, x, y, z)),
  )
}
