import { survey, mix } from '../rose/plan.js'

export function playhousePlan(rose) {
  const { PI, sin, cos } = Math
  const plan = survey()
  const outer = rose
    ? plan.outer.map(([x, z]) => [x * 0.875, 50 + z * 0.875])
    : Array.from({ length: 12 }, (_, i) => [-33 + 8 * sin((i * PI) / 6), 37 + 8 * cos((i * PI) / 6)])
  const inner = rose
    ? plan.inner.map(([x, z]) => [x * 0.875, 50 + z * 0.875])
    : outer.map(([x, z]) => mix([x, z], [-33, 37], 0.28))
  return { outer, inner }
}

// Bankside metres. East is +X, inland is +Z, the quay lip is Z=0.
// See README.md for the source maps and the distances we shortened.
export const core = { west: -85, east: 190, south: 122 }
export const bounds = { west: -85, east: 435, south: 324 }

// A narrow strip of foreshore continues beyond the built-up Borough.
// Its inland edge follows the same palings as the visible bank.
export function towpath(x) {
  return 5.7 + 1.25*Math.sin(x*.083) + .7*Math.sin(.17*x)
}
// The causeway winds between the fishponds, the playhouse and the
// dwelling plots. Its two drains and their plank bridges follow this line.
const maiden = [[-82,71],[-76,71],[-63,68.9],[-55,68.65],[-50,69.4],[-36,73.1],[-26,73.1],
  [-15,72.4],[-2,71],[7,71.35],[17,73.4],[29,73.15],[47,71],[57,70.3],[68,71.7],[74,71]]
export function maidenAt(x) {
  for (let j = 1; j < maiden.length; j++) {
    const [X,Z] = maiden[j]
    if (x > X) continue
    const [u,v] = maiden[j-1]
    return v + (Z-v) * (x-u) / (X-u)
  }
  return maiden.at(-1)[1]
}
export const streets = [
  { name: 'Bankside', points: [[-82,4],[47,4],[74,4],[109,4],[109,12]] },
  { name: 'Rose Alley', points: [[0,4],[0,21],[-.6,27],[0,33],[0,39]] },
  // Rose Alley ended at the property. Both walks pass through the yard.
  { name: 'The Little Rose', width: 2.4, points: [[0,39],[-10,39],[-14,40.5],[-14,47],[-13.7,55],[-14,64.5],[-2,65],[-2,71]] },
  { name: 'The Little Rose', width: 2.1, points: [[0,39],[0,41],[8,42],[14,43],[12.6,51.8],[14,61],[14,65],[5.2,64.1],[-2,65]] },
  { name: 'Bear Garden', points: [[-47,4],[-48.4,13],[-47,22],[-45.7,29.5],[-46.3,39],[-48,47],[-48.5,57],[-50,64],[-50,69.4]] },
  { name: 'Maiden Lane', points: maiden },
  { name: 'Gravel Lane', points: [[-76,4],[-73.8,12],[-76,22],[-74.3,34.8],[-73.5,42],[-74.1,56],[-76,71],
    [-79.4,86],[-77,96],[-74,108],[-76,119]] },
  { name: 'The yards', points: [[-76,22],[-66,20],[-57,20.1],[-47,22],[-35,23],[-25,22],[-16,22],[-16,34],[-14.5,37],[-10,39]] },
  { name: 'The yards', points: [[14,43],[16,37],[16,22],[27.6,20.3],[37,21.8],[47,22],[57,23],[65,22],[74,22]] },
  { name: 'The yards', points: [[47,4],[45.8,13.2],[47,22],[48,29],[46.6,39],[44.2,46],[44.9,55],[47,63],[47,71]] },
  { name: 'Palace yards', points: [[74,4],[74,12],[75.7,19],[74,22],[73.1875,35],[73,38],[75.1,47],[74.4,58],
    [73.3,65],[74,71],[75.7,83.2],[74,96],[72,109],[74,118]] },
  { name: 'Clink Street', points: [[74,12],[88,10.9],[98,11.2],[109,12],[123,13.7],[134,13],[143,12],[151.5,12]] },
  { name: 'St Saviour’s', points: [[109,12],[107.5,20],[107.3,31],[109.4,40],[109,55],[109,61],[119,60],[130,61.5],[131,61],
    [141,59.2],[151.5,61]] },
  { name: 'The market', points: [[74,71],[83.4,66.6],[92,66],[101,64.8],[109,61]] },
  { name: 'Long Southwark', points: [[151.5,0],[151.5,12],[149.7,25.5],[149.3,41.8],[152.7,53],[151.5,61],[151.5,78],
    [153.1,88],[151.5,96],[149.3,107],[150.7,118]] },
  { name: 'Tooley Street', points: [[151.5,12],[163,12.8],[174,12.5],[181,12],[187,12]] },
  { name: 'Stable yard', points: [[151.5,78],[160,76.6],[169,78],[181,78],[183.3,63],[182.8,52],[180,41.8],[182,21],[181,12]] },
  { name: 'Winchester yard', points: [[92,66],[92,47],[93.6,41],[92,35.5],[88,35.5]] },
  { name: 'The yards', width: 2.1, points: [[133.5,73],[131,73],[131,61]] },
  { name: 'The gardens', points: [[-77,96],[-66,97],[-55,95.1],[-44,95.5],[-32,98.8],[-22,98],[-17,97],[-4,95.5],
    [4,94],[15.5,95],[29,97.7],[38,98],[53,94],[62,95.4],[74,96],[87,96.8],[102,95.5],[115,92.3],[125,94.2],[138,96.7],[151.5,96]] },
  // Shorter footways use gaps in the palings and individual bridges.
  { name: 'Pike Gardens', width: 1.7, points: [[-73.5,42],[-65,42],[-62.6,43.1],[-62.4,52],[-62.9,61.8],[-61.5,63.15],[-55,63.15],[-50,64]] },
  { name: 'Bear yard', width: 1.9, points: [[-35,23],[-35,26],[-35,29.6],[-34.1,36],[-31.7,41],[-31,44.8],[-31,47.5],
    [-27,50],[-26.4,54.9],[-29,58],[-33,63],[-33,maidenAt(-33)]] },
  { name: 'Bear yard', width: 2.3, points: [[-48,47],[-42,48.3],[-31,47.5],[-23,46],[-20,47],[-14,47]] },
  { name: 'The gardens', width: 1.9, points: [[-2,71],[-2,77],[1.3,83],[0,89],[-4,95.5]] },
  { name: 'The gardens', width: 2.1, points: [[-50,69.4],[-50,77.6],[-47,87],[-44,95.5]] },
  { name: 'The gardens', width: 1.7, points: [[14,65],[14,maidenAt(14)],[14,79],[16,86],[15.5,92],[15.5,95]] },
  { name: 'Churchyard', width: 2.2, points: [[107.5,20],[116,21.5],[126,19.2],[134,18.9],[141,16.7],[149.7,25.5]] },
  { name: 'Stable passage', width: 1.8, points: [[149.3,41.8],[157,41.3],[162,41.8],[169.8,41.5],[180,41.8]] },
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
  if (Math.abs(x + 76) < 4.8) return 'Gravel Lane'
  if (Math.abs(z - maidenAt(x)) < 4.5) return 'Maiden Lane'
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
