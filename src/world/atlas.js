// A point on the London plan is [north, east], in game metres from Cheap.
// A district can be built in its own axes. The player, roads, map, saved
// points and travellers all use the same conversion at its boundary.
// Bankside's art is already rotated into City axes by thames.js.
const quarter = Math.PI / 2
export const regions = {
  city: { name: 'City of London', start: [2.64, 13.02, -.079, .051], turn: 0 },
  bank: { name: 'Bankside', turn: 0 },
  helen: { name: 'St Helen’s', start: [-32.5, 2.84, .992, -.119], turn: quarter },
  edge: { name: 'Spital Fields', start: [-1.15, 4.25, .63, -.03], turn: quarter },
  hamlet: { name: 'Shacklewell', start: [-2.47, 7, .311, .05], turn: quarter },
  village: { name: 'Stoke Newington', start: [-1.91, 4.64, .438, -.075], turn: quarter },
  magpie: { name: 'The Magpie', start: [0, 12, 0, .085], turn: 0 },
  // A separate sheet west of London. No playable land between the two.
  windsor: { name: 'Windsor Castle', start: [14, 19, .42, .06], turn: quarter, inset: true },
}

// Add a district by pinning its first threshold to an existing road.
// A second road into it must agree with the first, even round a loop.
export const crossings = [
  { id: 'cornhill', a: 'city', b: 'helen', from: [41, 136, -quarter], to: [-62, 41, 0] },
  { id: 'fields', a: 'helen', b: 'edge', from: [-62, -41, 0], to: [0, 51, 0] },
  { id: 'shacklewell', a: 'edge', b: 'hamlet', from: [-1.8, -50, 0], to: [1, 50, 0], rural: true },
  { id: 'stoke', a: 'hamlet', b: 'village', from: [5.4, -50, 0], to: [0, 50, 0], rural: true },
  { id: 'ditch', a: 'city', b: 'edge', from: [170, 175, 0], to: [39, 4, quarter], lane: true },
]
export const yardGate = { id: 'green', a: 'helen', b: 'magpie', from: [-68.4, 23.91], to: [0, 16] }

const centres = { city: [0, 0], bank: [0, 0], windsor: [326, -855] }
const rotate = (id, x, z) => regions[id].turn ? [-z, x] : [x, z]

export function toAtlas(id, x, z) {
  const [n, e] = rotate(id, x, z)
  return [centres[id][0] + n, centres[id][1] + e]
}
export function fromAtlas(id, n, e) {
  const [x, z] = centres[id]
  return regions[id].turn ? [e - z, x - n] : [n - x, e - z]
}
export function between(a, b, x, z) {
  return fromAtlas(b, ...toAtlas(a, x, z))
}
// North-up compass angle, including the district’s axes.
export const bearing = (id, yaw) => yaw + regions[id].turn - quarter

for (const { a, b, from, to } of [...crossings, yardGate]) {
  const [n, e] = toAtlas(a, ...from)
  const [x, z] = rotate(b, ...to)
  centres[b] ??= [n - x, e - z]
  const [N, E] = toAtlas(b, ...to)
  if (Math.hypot(n - N, e - E) > .001) throw Error('Roads disagree at ' + b)
}

// Local collision extents, extended by each street plan, pier and threshold.
export const bounds = {
  magpie: [-8, 8, -16, 16],
  windsor: [-43, 36, -12, 24],
  helen: [-68.18, 44.9, -36.2, 36.7],
  city: [-31.6, 36, -165, 36.3],
  other: [-37, 37, -36, 36],
}
export function rectangle(id, x, X, z, Z) {
  const [n, e] = toAtlas(id, x, z), [N, E] = toAtlas(id, X, Z)
  return [Math.min(n,N), Math.max(n,N), Math.min(e,E), Math.max(e,E)]
}
