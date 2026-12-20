// Bankside metres. East is +X, inland is +Z, the quay lip is Z=0.
// See README.md for the source maps and the distances we shortened.
export const bounds = { west: -85, east: 190, south: 122 }
export const streets = [
  { name: 'Bankside', points: [[-82, 4], [47, 4], [74, 4], [109, 4], [109, 12]] },
  { name: 'Rose Alley', points: [[0, 4], [0, 39]] },
  // Two walks round the house through the Little Rose yard. The alley
  // itself stopped at the property in 1593.
  { name: 'The Little Rose', points: [[0, 39], [-10, 39], [-14, 39], [-14, 64.5], [-2, 65], [-2, 71]] },
  { name: 'The Little Rose', points: [[0, 39], [0, 41], [14, 43], [14, 65], [-2, 65]] },
  { name: 'Bear Garden', points: [[-47, 4], [-47, 22], [-48, 52], [-50, 71]] },
  { name: 'Maiden Lane', points: [[-82, 71], [-50, 71], [0, 71], [47, 71], [74, 71]] },
  { name: 'Gravel Lane', points: [[-76, 4], [-76, 71], [-76, 119]] },
  { name: 'The yards', points: [[-76, 22], [-47, 22], [-16, 22], [-16, 38], [-10, 39]] },
  { name: 'The yards', points: [[14, 43], [16, 37], [16, 22], [47, 22], [74, 22]] },
  { name: 'The yards', points: [[47, 4], [47, 22], [47, 53], [47, 71]] },
  { name: 'Palace yards', points: [[74, 4], [74, 22], [73, 38], [74, 71], [74, 118]] },
  { name: 'Clink Street', points: [[74, 12], [109, 12], [143, 12], [151.5, 12]] },
  { name: 'St Saviour’s', points: [[109, 12], [109, 56], [109, 61], [151.5, 61]] },
  { name: 'The market', points: [[74, 71], [109, 61]] },
  { name: 'Long Southwark', points: [[151.5, 0], [151.5, 12], [151.5, 61], [151.5, 118]] },
  { name: 'Tooley Street', points: [[151.5, 12], [187, 12]] },
  { name: 'Stable yard', points: [[151.5, 78], [181, 78], [181, 12]] },
  { name: 'Winchester yard', points: [[92, 66], [92, 47], [92, 35.5], [88, 35.5]] },
  { name: 'The yards', points: [[133.5, 73], [131, 73], [131, 61]] },
  { name: 'The gardens', points: [[-76, 96], [-25, 96], [33, 98], [74, 96], [123, 96], [151.5, 96]] },
]
export const landmarks = [
  { name: 'The Rose', x: -2, z: 64 },
  { name: 'Bear Garden', x: -33, z: 46 },
  { name: 'Winchester House', x: 93, z: 43 },
  { name: 'St Saviour’s', x: 112, z: 41 },
  { name: 'Stable yard', x: 171, z: 75 },
  { name: 'Bridge foot', x: 151.5, z: 6 },
]

export function banksideName(x, z) {
  if (z < 0) return null
  if (Math.abs(x - 151.5) < 6.5) return z < 10 ? 'Bridge foot' : 'Long Southwark'
  if (z < 6) return null
  if (x > 158) return z < 22 ? 'Tooley Street' : z > 55 && z < 84 ? 'Stable yard' : 'Southwark'
  if (x > 58 && x < 78 && Math.abs(z - 71) < 4.8) return 'Dead Man’s Place'
  if (Math.abs(x - 74) < 4.5) return z < 68 ? 'Palace yards' : 'Southwark'
  if (x > 59 && x < 71 && z > 23 && z < 52) return 'Palace gardens'
  if (x > 74) {
    if (z < 14) return 'Clink Street'
    if (z < 51 && x < 108) return 'Winchester House'
    if (z < 57) return 'St Saviour’s'
    return z < 78 ? 'The market' : 'Southwark'
  }
  if (Math.abs(x + 76) < 4) return 'Gravel Lane'
  if (Math.abs(z - 71) < 4.8) return 'Maiden Lane'
  if (z > 75) return 'The gardens'
  if (x < -51) return 'The Pike Gardens'
  if (x < -17 && z > 20) return 'Bear Garden'
  if (Math.abs(x) < 16 && z > 38) return 'The Little Rose'
  if (z > 21 && Math.abs(x) < 4) return 'Rose Alley'
  return null
}

// Retain the offer in the alley for old saves and the play scripts.
export const roseDoor = (x, z) =>
  (z > 29.6 && z < 34 && Math.abs(x) < 1.5) || (z > 62 && z < 66.6 && Math.abs(x + 2) < 2.5)
