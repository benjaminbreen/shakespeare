import { eastPeople } from './east-people.js'
import { eastWalk } from './east.js'
import { eastOpen, eastName } from '../world/east.js'
import { dressing } from './dressing.js'
import { scaffold } from '../play/scaffold.js'
import { greyhoundWindow } from './print.js'
import { waterTub } from './water.js'
import * as T from 'three'
import { streets } from './streets.js'
import { cathedralSteps, eastEnd, cathedralBlocks, pulpit } from './cathedral.js'
import { querne, querneBlocks, conduit, conduitBlocks } from './conduit.js'
import { gold } from './gold.js'
import { Frame } from '../places/craft.js'
import { southWalk, southName } from '../south/walk.js'

const n = Math.PI / 2,
  s = -n
// The crossing of St Paul's under its tower, and Paul's Cross in the churchyard.
export const crossing = [-35, -74 - eastEnd]
export const cross = [crossing[0] + 27.8, crossing[1] + 61.3]
export const greyhound = [27, -93]
export const westViews = {
  west: [3.65, -25.4, -0.26, -0.078],
  yard: [8.55, -83, -0.58, -0.18],
  sermon: [11.8, -127, -1.42, -0.17],
  chain: [-108.6, -195.6, -1.5708, 0.02],
  wharf: [-252, -194, 1.5708, -0.06],
  queenhithe: [-254, -117, -n, .125],
  // The foot of Paul's Wharf stairs, where a wherry sets Will down.
  stairs: [-264.9, -194.3, 1.02, -0.1],
}
export function districtName({ x, z }) {
  const south = southName({ x, z })
  if (south) return south
  const east = eastName({x,z})
  if (east) return east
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
  if (x < -5.5 && x > -11 && z > 10 && z < 35) return ['The painted woodmen', 'gold']
}
export function* westWalk(site) {
  const { root, block, land, plot, tree, plants } = site
  // The way south to the river lays its sloping ground before any house is built.
  const south = yield* southWalk(site)
  const stream = streets(site),
    { row } = stream
  const monuments = []
  function* landmark(name, [x, z], a, draw, solids, range, show) {
    const g = new T.Group(),
      b = new Frame(g)
    g.name = name
    root.add(g)
    yield* b.localSteps(x, 0, z, a, function* () {
      const work = draw(b)
      if (work?.next) yield* work
    })
    yield
    b.complete()
    monuments.push({ g, z, range, show })
    for (const [dx, dz, w, d] of solids) block(x + dx, z + dz, w, d)
  }
  // The bookshop projects a little farther into the street than the
  // shared frame. Leave a footway behind the scaffolding at its east end.
  const rowX = -8.87, rowZ = 14.05
  function goldsmith(u, shop) {
    const z = rowZ - u
    site.register({ ...shop, x: rowX, z, a: n, trade: 'goldsmith', name: 'Goldsmith’s shop' })
    // The display case projects into the shop and a little into the street.
    block(rowX - 0.1, z - shop.windowX, 1.02, shop.width - 1.54)
  }
  yield* landmark('Goldsmiths’ Row', [rowX, rowZ], n, (b) => gold(b, goldsmith), [], 114)
  // The stationer occupies an older opening in the playable model.
  for (const [a, b] of [
    [-9.95, 1.11],
    [8.99, 38.05],
  ]) {
    land.plot(rowX - 4.45, (a + b) / 2, b - a, 8.9, n)
  }
  yield* landmark('Receiving tub', [6.95, -28], 0, waterTub, [[0, 0, 0.64, 0.64]], 75)
  yield* landmark('Little Conduit', [0, -46], 0, conduit, conduitBlocks, 122)
  yield* landmark('St Michael le Querne', [0, -51.5], 0, querne, querneBlocks, 152)
  block(0, -73.5, 10.7, 2.45, 'lintel')
  // The cathedral is drawn twice. North of the choir its south elevations
  // are in silhouette; from the south churchyard and the hill the copy with
  // their full detail is shown instead. Only one is ever drawn.
  const southward = (p) => p.x < -40 || (p.x < -14 && p.z < -38)
  yield
  yield* landmark('St Paul’s', crossing, 0, cathedralSteps, cathedralBlocks, Infinity, (p) => !southward(p))
  yield
  yield* landmark('St Paul’s from the south', crossing, 0, (b) => cathedralSteps(b, { south: true }), [], Infinity, southward)
  yield
  yield* landmark('Paul’s Cross', cross, 0, pulpit, [], 125)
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
  // Kennels down the middle of Cheapside into the Poultry, and of the
  // lanes behind its rows (see places/Surfaces.md).
  land.kennel([[0.2, -36], [0, 10], [0.15, 58], [0.34, 102], [-0.5, 128]])
  for (const m of [-1, 1]) land.kennel([[m * 19.7, -43], [m * 20.3, 31], [m * 19.8, 70], [m * 19.3, 125]], 0.45)

  yield
  yield* plot(-8.18, 5.05, n, 7.88, 8.15, 3, 'stationer')
  yield
  yield* plot(8.18, -1.7, s, 7.88, 8.15, 4, 'mercer')
  yield
  yield* plot(...greyhound, s, 7.88, 7.7, 3, 'greyhound')
  yield
  yield* south.tavern()
  yield
  yield* landmark('Sheets at the White Greyhound', greyhound, s, greyhoundWindow, [], 78)
  for (const dir of [-1, 1]) block(greyhound[0] - 0.48, greyhound[1] + dir * 2.38, 0.89, 2.28, false)
  // Take the yards as far as the paving in the two rear lanes.
  const highStreet = [8.45, 8.97]
  row('cheap.silver', -8.21, -21.7, n, 22, 4, 3, highStreet)
  row('cheap.drapers', 8.28, -16.48, s, 21.62, 4, 3, highStreet)
  row('cheap.north', 8.28, 14.65, s, 24.6, 4, 3, highStreet)
  row('cheap.bow', 8.2, 47.8, s, 34, 6, 3, highStreet)
  row('cheap.bread', -8.2, 54, n, 25, 4, 3, highStreet)
  row('cheap.corner', 8.3, -36.75, s, 12, 2, 3, highStreet)
  row('cheap.foster', -8.88, -39, n, 8.8, 2, 3, [8.1, 8.35])
  // Stop both runs before the returns. Even the deepest plots must
  // leave room for the shops facing the alley and the churchyard.
  row('cheap.south', -14.6, -55.6, n, 18.6, 5)
  row('cheap.querne', 12.57, -57.1, s, 24.1, 6, 2)
  row('cheap.lane', -23.1, -69.02, Math.PI, 16.2, 3, 3, i => i === 2 ? [7.9, 9.1] : [3.74, 3.86])
  row('yard.change', 19.4, -76, Math.PI, 13.8, 3, 3, [6.4, 6.58])
  row('yard.corner', 27.12, -82.6, s, 12.8, 3, 2, [8.25, 9.1])
  row('yard.books', 27.21, -109.4, s, 24.6, 5, 2, [8.25, 9.1])
  row('yard.north', 28.9, -141.6, s, 34, 7, 3, [7.12, 7.56])
  row('yard.west', 26, -173.9, s, 22.9, 5, 3, [8.83, 9.72])
  row('yard.end', 17.4, -185, 0, 13.8, 3, 4, [8.2, 8.9])
  row('yard.distant', 10, -195, 0, 48, 7, 3, 8, true)
  yield
  const east = yield* eastWalk(site, row)
  // The alley round the east end of the choir opens south of this wall.
  block(-32.8, -55.15, 2.3, 28.3)
  // Close the blind backs of the last rendered plots.
  block(37.7, -116.5, 1.7, 81)
  row('yard.back', 39, -119, s, 128, 18, 3, 8, true)
  // The last house turns to face the lane beside the school gate.
  row('south.back', -37, -12.8, n, 80.6, 11, 3, 8, true)
  row('south.return', -40.51, -60.32, Math.PI, 6.18, 1, 3, 6.36)
  for (const [x, z, h, k] of [
    [18.8, -82.2, 8.6, 'oak'],
    [14, -114, 10, 'oak'],
    [21, -133, 7, 'oak'],
    [-11, -118, 5.6, 'oak'],
    [18.6, -172, 9, 'oak'],
  ]) {
    yield
    tree(x, z, h, k)
    land.spot(x, z, 2, 2, 0.6)
  }
  scaffold(site)
  yield
  const detail = yield* dressing(site)
  const people = eastPeople(root,site.seed)
  yield
  yield* plants.finishSteps()
  yield* stream.prepare()
  return {
    update(p, instant = false) {
      east(p)
      stream.update(p, instant)
      south.update(p, instant)
      // A landmark shows within its range along the street, or by a rule of
      // its own. From the lower hill, the river and Bankside only the
      // cathedral stands high enough to be seen.
      for (const { g, z, range, show } of monuments)
        g.visible = (show ? show(p) : Math.abs(z - p.z) < range) && (range === Infinity || p.x > -150)
    },
    detail(t,p) {
      detail(t,p)
      people(t,p)
    },
    stats: stream.stats,
    // Continue to the end of the visible shop fronts. The market crowd
    // and its destinations still use the original simulation limits.
    open: (x, z, r = 0.28) =>
      eastOpen(x, z, r) ||
      (x >= 10.42 + r && x <= 26 - r && z >= -185 + r && z <= -163.1) ||
      south.open(x, z, r),
    dispose: south.dispose,
  }
}
