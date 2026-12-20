// The market's road. Walkable links are computed from the actual cart,
// cross, shutter, door and furniture footprints (src/town/road.js). A
// change of layout invalidates the graph.
import { road } from '../town/road.js'
export { distance, point, routes, walkTo } from '../town/road.js'
const { abs } = Math

// Posts at box corners stand only in the market's own rectangle. Two more
// rows stand either side of the conduit and the Cross, and the junctions
// carry routes on west to the churchyard and the booksellers.
const market = {
  area: (x, z) => abs(z) < 35 && abs(x) < 12,
  posts: [
    [-8.18, 5.05],
    [8.18, -1.7],
  ].flatMap(([x, z]) => [-2, -0.4, 0, 1.8].map((d) => [x + d, z])),
  junctions: {
    cheap: [
      [0, -30],
      [4.3, -37],
      [-4.7, -37],
    ],
    conduit: [
      [-4.7, -44],
      [4.8, -44],
      [-5, -49],
      [5, -49],
    ],
    north: [
      [7.92, -51],
      [8.45, -68],
      [8.45, -73.5],
      [8.3, -79],
    ],
    south: [
      [-9.6, -52],
      [-9.62, -64],
      [-10, -73.5],
      [-9.6, -79],
    ],
    passage: [
      [-8.1, -73.5],
      [0, -73.5],
      [6, -73.5],
    ],
    churchyard: [
      [-3, -79],
      [9, -84],
      [-13, -89],
      [-2, -90],
      [-14, -98],
      [-3, -102],
      [12, -101],
      [-7, -105],
      [0, -117],
      [5, -132],
      [17, -140],
      [18, -167],
    ],
    books: [
      [20, -89],
      [24, -93],
      [27, -93],
      [29, -93],
      [23, -101],
      [24, -123],
    ],
  },
}
export const lanes = (solids, paths = true) => road(solids, paths && market)
