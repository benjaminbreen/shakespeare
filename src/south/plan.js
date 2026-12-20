// The way from the south churchyard of St Paul's down to Paul's Wharf, in
// the City's own coordinates: +X north, +Z east, 1 unit a metre, height 0
// the paving of Cheapside. See Route.md for the evidence and for what the
// blockout invents. Nothing here touches three.js, so the tests can load it.

// The street runs due south from the South Chain along this line.
export const axis = -194
export const chain = [-111.5, axis]

// Distance south of the crossing (-X) and the height of the street there.
// The first point is where the churchyard starts to fall, just south of the
// transept door. The rest follow the leg table in Route.md: the South Chain,
// both edges of Carter Lane, Knightrider Street and Thames Street, the brow,
// and the head of the stair.
const knots = [
  [84, 0],
  [111.5, -1.2],
  [131.5, -2.1],
  [136.5, -2.3],
  [161.5, -3.6],
  [167.5, -3.8],
  [201.5, -6.4],
  [233.5, -10.2],
  [241.5, -10.2],
  [259.5, -10.6],
]
// The fall is drawn straight between the points, then averaged over three
// metres either way so a change of grade is a curve, never a kink. The
// average keeps each leg's fall and never steepens a leg.
const soften = 3
const area = [0]
for (let i = 1; i < knots.length; i++) {
  const [a, y] = knots[i - 1],
    [b, Y] = knots[i]
  area.push(area[i - 1] + ((y + Y) / 2) * (b - a))
}
function line(u) {
  if (u <= knots[0][0]) return 0
  for (let i = 1; i < knots.length; i++) {
    const [a, y] = knots[i - 1],
      [b, Y] = knots[i]
    if (u <= b) return y + ((Y - y) * (u - a)) / (b - a)
  }
  return knots.at(-1)[1]
}
// The area under the straight profile from the first point to u.
function under(u) {
  if (u <= knots[0][0]) return 0
  for (let i = 1; i < knots.length; i++) {
    const [a, y] = knots[i - 1],
      [b] = knots[i]
    if (u <= b) return area[i - 1] + ((y + line(u)) / 2) * (u - a)
  }
  const [b, Y] = knots.at(-1)
  return area.at(-1) + Y * (u - b)
}
// Height of the hillside at a distance north (x). It depends on x alone, so
// the street is level across and the lanes that cross it are level along.
export function fall(x) {
  const u = -x
  if (u <= knots[0][0] - soften) return 0
  return (under(u + soften) - under(u - soften)) / (2 * soften)
}

// The northern gable of the Paul's Head. The road falls 42 cm across
// the front, but the boards and the sill are level with the door centre.
export const paulsHead = {
  x: -117.7,
  z: axis + 3,
  y: fall(-117.7),
  width: 9.4,
  depth: 13,
  seed: 59313,
}

// Flatten just the paving at the jambs. Keep the rest of Paul's Chain
// on its old grade, including the approach from either end of the hill.
export function streetHeight(x, z) {
  const dx = Math.abs(x - paulsHead.x)
  const dz = z - paulsHead.z
  if (dx > paulsHead.width / 2 || dz < -0.6 || dz > paulsHead.depth) return fall(x)
  if (dz > 0) return paulsHead.y
  const u = Math.min(1, Math.max(0, (1.6 - dx) / 0.6)) * (1 + dz / 0.6)
  return fall(x) * (1 - u) + paulsHead.y * u
}

// The common stair: three metres wide, down from the wharf edge to a
// landing at the water. Invented for the game, following Route.md's
// suggestion of 2–3 m of drop over 4–6 m.
export const wharfEdge = -259.5
export const coping = wharfEdge - 1.25
export const water = -13.1
export const stair = { x: wharfEdge, X: -264.5, foot: -266, z: axis - 1.5, Z: axis + 1.5, low: -12.95 }
function stairAt(x) {
  if (x >= stair.x) return fall(stair.x)
  if (x <= stair.X) return stair.low
  const k = (stair.x - x) / (stair.x - stair.X)
  return fall(stair.x) + (stair.low - fall(stair.x)) * k
}
export const onStair = (x, z) => x < stair.x && x >= stair.foot - 0.5 && z >= stair.z && z <= stair.Z
// The landing at the foot of the stair, where Will may hail a wherry, and
// where the wherry lies: bow out, its stern against the landing.
export const landing = (x, z) => x < stair.X + 0.9 && onStair(x, z)
export const mooring = { x: stair.foot - 3.1, y: water, z: axis }

// How far the City's river front is built either way along the bank, as
// z. Beyond these the north bank is a far waterfront (src/reach.js).
export const riverFront = { west: -340, east: 60 }

// Water from the wharf edge to Bankside's quay, in metres. The real river
// here was about 250 m across. Both shores were first drawn with a river
// of about 100 m, and this figure keeps the piles of Bankside's far
// waterfront on the line of the wharf (src/world/thames.js).
export const riverWidth = 97.9

// The one ground patch for world/ground.js. It claims everything south of
// the line where the fall begins, as far as the middle of the river, so it
// never shares a spot with another. Bankside lays the other half.
export const patch = {
  bounds: { x: wharfEdge - riverWidth / 2, X: -(knots[0][0] - soften), z: -1e4, Z: 1e4 },
  // Past the edge of the wharf the ground is the river, so that a camera
  // behind Will on the stair may stand out over the water.
  at(x, z) {
    const y = onStair(x,z) ? stairAt(x) : x < coping ? water :
      x < wharfEdge ? fall(wharfEdge)+.24 : streetHeight(x,z)
    return { y, weight: 1 }
  },
}

// Fronts of the houses on each street, and the open ground Will may walk.
// [x, X, z, Z] with x < X and z < Z. Rectangles overlap where they join.
export const fronts = {
  chainEast: axis + 3,
  chainWest: axis - 3,
  hillEast: axis + 3.25,
  hillWest: axis - 3.25,
  carter: [-136.25, -131.75],
  knight: [-167.25, -161.75],
  thames: [-241, -234],
}
export const ways = {
  // An alley between the buttresses of the east end and the backs of the
  // houses of the lane south of Cheapside, then the open ground past the
  // east end with St Paul's School on the east side.
  alley: [-36, -13.9, -72.6, -68.9],
  east: [-66, -33, -72.6, -60.3],
  // The south churchyard, between the houses against the choir and the
  // houses of the precinct's south side.
  yard: [-66, -58.5, -139.5, -60.3],
  turn: [-82, -58.5, -139.5, -128],
  // Before the south transept and its door.
  transept: [-97, -80.6, -178, -128],
  // South of the cloister to the gate.
  cloister: [-105, -95, -197, -170],
  gate: [-112.5, -104, -197, -191],
  chain: [-163, -111.5, fronts.chainWest, fronts.chainEast],
  // Overlap the street so a body with a radius can cross the sill.
  paulshead: [paulsHead.x - paulsHead.width / 2, paulsHead.x + paulsHead.width / 2, paulsHead.z - 1, paulsHead.z + paulsHead.depth],
  carter: [-136.25, -131.75, -214, -183],
  knight: [-167.25, -161.75, -206, -180],
  hill: [-235.5, -160, fronts.hillWest, fronts.hillEast],
  thames: [-241, -234, -213, -176],
  wharf: [wharfEdge, -239.5, -204, -184],
  stair: [stair.foot, -258.5, stair.z, stair.Z],
}
// True where Will may stand, r metres clear of every edge. Neighbouring
// ways overlap by a metre or more, so he can pass from one to the next.
export function open(x, z, r = 0.28) {
  for (const k in ways) {
    const [a, b, c, d] = ways[k]
    if (x >= a + r && x <= b - r && z >= c + r && z <= d - r) return true
  }
  return false
}

// Street names for the place label. Route.md: in 1593 Paul's Chain is only
// the stretch above Carter Lane, and the street below is Paul's Wharf Hill.
export function name({ x, z }) {
  if (x > -31.6) return null
  if (x > -111.5) return 'South churchyard'
  if (x > fronts.carter[1]) return 'Paul’s Chain'
  if (x > fronts.carter[0]) return 'Carter Lane'
  if (x > fronts.knight[1]) return 'Paul’s Wharf Hill'
  if (x > fronts.knight[0]) return 'Knightrider Street'
  if (x > fronts.thames[1]) return 'Paul’s Wharf Hill'
  if (x > fronts.thames[0]) return 'Thames Street'
  return 'Paul’s Wharf'
}

// The junctions, for Route.md, the tests and the travel views.
export const junctions = {
  door: [-80.5, -158],
  chain: [-111.5, axis],
  carter: [-134, axis],
  knight: [-164.5, axis],
  brow: [-201.5, axis],
  thames: [-237.5, axis],
  head: [wharfEdge, axis],
  foot: [-265.4, axis],
}
