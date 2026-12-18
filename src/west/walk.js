import { dressing } from './dressing.js'
import { scaffold } from '../play/scaffold.js'
import { greyhoundWindow } from './print.js'
import { waterTub } from './water.js'
import * as T from 'three'
import { streets } from './streets.js'
import { cathedral, eastEnd, cathedralBlocks, pulpit } from './cathedral.js'
import { querne, querneBlocks, conduit, conduitBlocks } from './conduit.js'
import { gold } from './gold.js'
import { Frame } from '../places/craft.js'
import { southWalk, southName } from '../south/walk.js'

const n = Math.PI / 2,
  s = -n
const crossing = [-35, -74 - eastEnd]
const cross = [crossing[0] + 27.8, crossing[1] + 61.3]
export const greyhound = [27, -93]
export const westViews = {
  west: [3.65, -25.4, -0.26, -0.078],
  yard: [8.55, -83, -0.58, -0.18],
  sermon: [11.8, -127, -1.42, -0.17],
  chain: [-108.6, -195.6, -1.5708, 0.02],
  wharf: [-252, -194, 1.5708, -0.06],
  // The foot of Paul's Wharf stairs, where a wherry sets Will down.
  stairs: [-264.9, -194.3, 1.02, -0.1],
}
export function districtName({ x, z }) {
  const south = southName({ x, z })
  if (south) return south
  if (z < -77) return x > 18 ? 'Paul’s bookshops' : 'Paul’s Churchyard'
  if (z < -51)
    return Math.abs(x) < 5.5 ? 'St Michael le Querne' : x > 0 ? 'North of St Michael' : 'By St Michael'
  if (z < -33) return 'Little Conduit'
  return x < -3 && z > -10 ? 'Goldsmiths’ Row' : 'Cheapside'
}
export function landmarks({ x, z }) {
  const test = (X, Z, d) => Math.hypot(X - x, Z - z) < d
  if (test(...cross, 9)) return ['Recall the September sermon', 'hill']
  if (test(0, -46, 7.7) || test(0, -73.5, 5.45)) return ['St Michael and the water supply', 'water']
  if (z < -77 && x > -105 && (x < -10 || (z < -134 && x < 13))) return ['The lost cathedral', 'pauls']
  if (x < -5.5 && z > 10 && z < 35) return ['The painted woodmen', 'gold']
}
export function westWalk(site) {
  const { root, block, land, plot, tree, plants } = site
  // The way south to the river lays its sloping ground before any house is built.
  const south = southWalk(site)
  const stream = streets(site),
    { row } = stream
  const monuments = []
  function landmark(name, [x, z], a, draw, solids, range, show) {
    const g = new T.Group(),
      b = new Frame(g)
    g.name = name
    root.add(g)
    b.local(x, 0, z, a, () => draw(b))
    b.complete()
    monuments.push({ g, z, range, show })
    for (const [dx, dz, w, d] of solids) block(x + dx, z + dz, w, d)
  }
  landmark('Goldsmiths’ Row', [-8.18, 14.05], n, gold, [], 114)
  // The stationer occupies an older opening in the playable model.
  for (const [a, b] of [
    [-9.95, 1.11],
    [8.99, 38.05],
  ]) {
    block(-12.43, (a + b) / 2, 9.3, b - a)
    land.plot(-12.63, (a + b) / 2, b - a, 8.9, n)
  }
  landmark('Receiving tub', [6.95, -28], 0, waterTub, [[0, 0, 0.64, 0.64]], 75)
  landmark('Little Conduit', [0, -46], 0, conduit, conduitBlocks, 122)
  landmark('St Michael le Querne', [0, -51.5], 0, querne, querneBlocks, 152)
  block(0, -73.5, 10.7, 2.45, 'lintel')
  // The cathedral is drawn twice. North of the choir its south elevations
  // are in silhouette; from the south churchyard and the hill the copy with
  // their full detail is shown instead. Only one is ever drawn.
  const southward = (p) => p.x < -40 || (p.x < -14 && p.z < -38)
  landmark('St Paul’s', crossing, 0, cathedral, cathedralBlocks, Infinity, (p) => !southward(p))
  landmark('St Paul’s from the south', crossing, 0, (b) => cathedral(b, { south: true }), [], Infinity, southward)
  landmark('Paul’s Cross', cross, 0, pulpit, [], 125)
  for (let i = -4; i <= 4; i++) {
    const r = Math.sqrt(5.29 ** 2 - (Math.abs(i) * 1.12) ** 2)
    block(cross[0] + i * 1.12, cross[1], 1.14, 2 * r)
  }
  land.fill(3, -126, 61, 99, '#ca4500')
  land.way(
    [
      [-4, -37],
      [-5.8, -48],
      [-10, -57],
      [-10.3, -73],
      [-9, -83],
      [0, -87],
      [11, -88],
      [25, -91],
    ],
    4.5,
    0.65,
    true,
  )
  land.way(
    [
      [4.6, -37],
      [6, -47],
      [8.55, -53],
      [8.7, -73],
      [9.8, -79],
      [7, -93],
      [3, -99],
    ],
    5.9,
    0.73,
    true,
  )
  land.way(
    [
      [-9, -73.5],
      [9, -73.5],
    ],
    2.1,
    0.92,
  )
  land.way(
    [
      [0, -89],
      [0, -99],
      [-3, -110],
      [-5, -121],
      [-7, -132],
      [6, -136],
      [16, -148],
      [17, -166],
    ],
    4.2,
    0.37,
  )
  land.way(
    [
      [24, -80],
      [24, -94],
      [23, -115],
      [25, -137],
      [24, -166],
    ],
    4.6,
    0.54,
  )
  land.way(
    [
      [0, -107],
      [10, -103],
      [24, -93],
    ],
    2.4,
    0.28,
  )
  for (const [x, z, w, d] of [
    [0, -45, 4, 8],
    [0, -64, 8, 15],
    [...cross, 7.4, 7.4],
    [-21, -102, 6, 42],
    [-23, -74, 8, 7],
  ])
    land.spot(x, z, w, d, 0.94)

  plot(-8.18, 5.05, n, 7.88, 8.15, 3, 'stationer')
  plot(8.18, -1.7, s, 7.88, 8.15, 4, 'mercer')
  plot(...greyhound, s, 7.88, 7.7, 3, 'greyhound')
  landmark('Sheets at the White Greyhound', greyhound, s, greyhoundWindow, [], 78)
  for (const dir of [-1, 1]) block(greyhound[0] - 0.48, greyhound[1] + dir * 2.38, 0.89, 2.28, false)
  row('cheap.silver', -8.21, -21.7, n, 22, 4)
  row('cheap.drapers', 8.28, -16.48, s, 21.62, 4)
  row('cheap.north', 8.28, 14.65, s, 24.6, 4)
  row('cheap.bow', 8.2, 47.8, s, 34, 6)
  row('cheap.bread', -8.2, 54, n, 25, 4)
  row('cheap.corner', 8.3, -36.75, s, 12, 2)
  row('cheap.foster', -8.32, -39, n, 8.8, 2)
  // Ends 1.5 m short of the old line to open the alley round the east end.
  row('cheap.south', -14.6, -57.9, n, 23.2, 5)
  row('cheap.querne', 12.57, -60.43, s, 30.8, 6, 2)
  // Shallow enough to leave an alley behind them round the east end.
  row('cheap.lane', -24, -66, 0, 17.9, 3, 3, 3.3)
  row('yard.change', 20.4, -76, Math.PI, 16.1, 3, 3)
  row('yard.corner', 27.12, -82.6, s, 12.8, 3, 2)
  row('yard.books', 27.21, -109.4, s, 24.6, 5, 2)
  row('yard.north', 28.9, -141.6, s, 34, 7, 3)
  row('yard.west', 26, -176, s, 26.7, 5, 3)
  row('yard.end', 19, -185, 0, 17, 3, 4)
  row('yard.distant', 10, -192, 0, 48, 7, 3, 8, true)
  for (const m of [-1, 1]) {
    row('cheap.back' + m, 25 * m, 3, -m * n, 111, 16, 3, 8, true)
    row('cheap.end' + m, m * 5.5, 68, Math.PI, 10.78, 2, 4, 7, true)
    block(m * 24.1, 6, 2.4, 118)
  }
  // The alley round the east end of the choir opens south of this wall.
  block(-32.8, -55.15, 2.3, 28.3)
  // Close the blind backs of the last rendered plots.
  block(-27.5, -4, 9.2, 82)
  block(35.62, -116.5, 1.7, 81)
  block(29.75, -15.5, 13.5, 105)
  block(23.1, -60, 2, 32)
  row('yard.back', 39, -119, s, 128, 18, 3, 8, true)
  // The west end of this row stands on the way round to the south side,
  // beside the gated alley, so its last houses are drawn in full.
  row('south.back', -37, -16, n, 87, 12, 3, 8, true, [11])
  for (const [x, z, h, k] of [
    [18.8, -82.2, 8.6, 'oak'],
    [14, -114, 10, 'oak'],
    [21, -133, 7, 'oak'],
    [-11, -118, 5.6, 'oak'],
    [18.6, -172, 9, 'oak'],
  ]) {
    tree(x, z, h, k)
    land.spot(x, z, 2, 2, 0.6)
  }
  scaffold(site)
  const detail = dressing(site)
  plants.finish()
  stream.finish()
  return {
    update(p, instant = false) {
      stream.update(p, instant)
      south.update(p, instant)
      // A landmark shows within its range along the street, or by a rule of
      // its own. From the lower hill, the river and Bankside only the
      // cathedral stands high enough to be seen.
      for (const { g, z, range, show } of monuments)
        g.visible = (show ? show(p) : Math.abs(z - p.z) < range) && (range === Infinity || p.x > -150)
    },
    detail,
    stats: stream.stats,
    open: south.open,
    dispose: south.dispose,
  }
}
