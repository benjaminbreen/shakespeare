// The Thames between Paul's Wharf and Bankside, and where Bankside stands
// in the City's numbers.
//
// London is drawn in one set of numbers, the City's: +X north, +Z east,
// 1 unit a metre, height 0 the paving of Cheapside (src/south/plan.js).
// Bankside was drawn first and keeps numbers of its own inside its files:
// its quay runs along its x, east is +x, north is -z, and its river lies
// at height -0.74. `frame` sets those numbers down in the City's. Its
// group is turned a quarter turn and moved there (src/places/bankside.js),
// and anything that passes a point across the edge of Bankside uses
// toLocal and toWorld.
//
// Nothing here touches three.js, so the tests can load it.
import { wharfEdge, water, axis, riverWidth } from '../south/plan.js'

const { PI, max, min } = Math
const smooth = (x, a, b) => {
  const u = max(0, min(1, (x - a) / (b - a)))
  return u * u * (3 - 2 * u)
}

// Water from the City's wharf edge to Bankside's quay, in metres.
export const width = riverWidth
// The height of the river in Bankside's own numbers.
const level = -0.74

export const frame = {
  // The City's x of Bankside's quay line (its z = 0).
  x: wharfEdge - width,
  // How far Bankside's heights lie below the City's.
  y: water - level,
  // The City's z of Bankside's x = 0. Its west stairs, at its x = 2.5, lie
  // 40 m downstream of Paul's Wharf stair (src/south/Route.md).
  z: axis + 40 - 2.5,
  // The turn of Bankside's group about the vertical.
  turn: -PI / 2,
}

// A point of the City's numbers in Bankside's, and back.
export const toLocal = (x, z) => [z - frame.z, frame.x - x]
export const toWorld = (x, z) => [frame.x - z, frame.z + x]
// A solid box { x, X, z, Z } from Bankside's numbers to the City's. A box
// with parts keeps them, turned the same way when asked for.
export function boxToWorld(b) {
  const box = { ...b, x: frame.x - b.Z, X: frame.x - b.z, z: frame.z + b.x, Z: frame.z + b.X }
  if (b.parts) {
    // A door replaces its leaf, and a room adds or removes furniture.
    // The unchanged parts keep their transformed collision boxes.
    const sources = [], parts = []
    Object.defineProperty(box, 'parts', {
      get() {
        const list = b.parts
        sources.length = parts.length = list.length
        for (let i = 0; i < list.length; i++) if (sources[i] !== list[i]) {
          sources[i] = list[i]
          parts[i] = boxToWorld(list[i])
        }
        return parts
      },
    })
  }
  return box
}
// A heading of the game (0 faces -z) from Bankside's numbers to the
// City's, and the turn of a figure about the vertical.
export const yawToWorld = (a) => a + PI / 2
export const turnToWorld = (a) => a + frame.turn

// The middle of the river. North of it the City's rules apply to a point,
// south of it Bankside's.
export const midstream = wharfEdge - width / 2
export const shoreAt = (x) => (x > midstream ? 'city' : 'bank')

// From how far north the river and Bankside are drawn: the south side of
// the cathedral, where the street first looks down the hill.
export const riverInSight = (x) => x < -95

// How thick the air is, as a share of the City's haze. It is 1 north of
// the cathedral's east end, so Cheapside keeps its haze, thins down the
// hill so that the far bank reads from above, stays thin over the water,
// and thickens a little again in Bankside's lane.
export const haze = (x) => 1 - 0.56 * smooth(-x, 50, 112) + 0.26 * smooth(-x, -frame.x - 8, -frame.x + 14)
