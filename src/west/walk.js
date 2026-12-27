import { prepareQuarter } from '../london/city.js'
import { quarter } from '../london/plots.js'
import { cheapRows, yardRows, greyhound, cityShops, goldsmiths } from '../world/parcels.js'
import { eastPeople } from './east-people.js'
import { eastWalk } from './east.js'
import { eastOpen, eastName } from '../world/east.js'
import { dressing } from './dressing.js'
import { scaffold } from '../play/scaffold.js'
import { greyhoundWindow } from './print.js'
import { waterTub } from './water.js'
import * as T from 'three'
import { streets } from './streets.js'
import { cathedralSteps, cathedralBlocks, pulpit } from './cathedral.js'
import { querne, querneBlocks, conduit, conduitBlocks } from './conduit.js'
import { gold } from './gold.js'
import { Frame } from '../places/craft.js'
import { southWalk, southName } from '../south/walk.js'
import { vantage } from '../world/vantage.js'

const n = Math.PI / 2,
  s = -n
// The crossing of St Paul's under its tower, and Paul's Cross in the churchyard.
import { crossing } from '../world/sites.js'
export { crossing }
export const cross = [crossing[0] + 27.8, crossing[1] + 61.3]
export { greyhound }
export { westViews } from '../world/sites.js'
export function districtName({ x, z }) {
  const road=quarter('city').street(x,z,2)
  if(road)return road
  if(x>36 || z< -254 || z>153 || (x< -110 && z>26)) {
    if(z< -367)return x>100?'Holborn':'West of the Fleet'
    if(z< -296)return 'Without the wall'
    if(z>371)return 'Without Aldgate'
    if(z>220 && x< -140)return 'Tower Hill'
    if(x>180)return z>55?'Moorfields':'Middlesex'
    return 'The City'
  }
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
  if (test(0, -46, 7.7) || test(0, -73.5, 5.45)) return ['St Michael and the conduit', 'water']
  if (z > -253 && z < -77 && x < 36 && x > -105 && (x < -10 || (z < -134 && x < 13))) return ['St Paul’s Cathedral', 'pauls']
  if (x < -5.5 && x > -11 && z > 10 && z < 35) return ['The painted woodmen', 'woodmen']
}
export function* westWalk(site) {
  const { root, block, land, plot, tree, plants } = site
  // The way south to the river lays its sloping ground before any house is built.
  const south = yield* southWalk(site)
  const extension = yield* prepareQuarter(root, "city", { blocks: site.blocks, seed: site.seed, surface: land.surface, register: site.register, doors: site.doors, springs: [[6.95, -28], [0, -46]] })
  const { row } = streets(site)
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
  const { x: rowX, z: rowZ } = goldsmiths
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

  for (const shop of cityShops) {
    yield
    yield* plot(...shop)
  }
  yield
  yield* south.tavern()
  yield
  yield* landmark('Sheets at the White Greyhound', greyhound, s, greyhoundWindow, [], 78)
  for (const dir of [-1, 1]) block(greyhound[0] - 0.48, greyhound[1] + dir * 2.38, 0.89, 2.28, false)
  cheapRows(row)
  yield
  const east = yield* eastWalk(site, row)
  // The alley round the east end of the choir opens south of this wall.
  block(-32.8, -55.15, 2.3, 28.3)
  yardRows(row)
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
  return {
    *arrive(p) {
      yield* extension.arrive(p)
      south.update(p, true)
      yield
    },
    update(p, instant = false) {
      extension.update(p, instant)
      east(p)
      south.update(p, instant)
      // A landmark shows within its range along the street, or by a rule of
      // its own. From the lower hill, the river and Bankside only the
      // cathedral stands high enough to be seen.
      const pad = vantage.flight ? 95 : 0
      for (const { g, z, range, show } of monuments)
        g.visible = (show ? show(p) : Math.abs(z - p.z) < range + pad) && (range === Infinity || p.x > -150 - pad)
    },
    detail(t,p) {
      detail(t,p)
      people(t,p)
    },
    // Continue to the end of the visible shop fronts. The market crowd
    // and its destinations still use the original simulation limits.
    open: (x, z, r = 0.28) =>
      extension.open(x,z,r) || eastOpen(x, z, r) ||
      (x >= 10.42 + r && x <= 26 - r && z >= -185 + r && z <= -163.1) ||
      south.open(x, z, r),
    // The whole place's rule for open ground, for the quarter's layers.
    ways: (rule, indoors) => extension.ways(rule, indoors),
    dispose() { extension.dispose(); south.dispose() },
  }
}
