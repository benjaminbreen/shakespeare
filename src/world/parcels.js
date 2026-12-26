// Data for the City's plotted streets. The map can read the same plan
// before the first visit without building façades, doors or a scene.
import { friday, bread } from '../south/ward.js'
import { rng } from './random.js'
import { fronts, paulsHead } from '../south/plan.js'

const { PI } = Math
const n = PI / 2, s = -n

// Collinear lots with fixed endpoints. Changing a roof or a trade has
// no effect on the plot or the random sequence of a neighbour. A far row
// stands behind the walk: it has no doors on it, takes no ground and is
// drawn as roofs alone. `close` lists lots of a far row that the walk
// does pass, whose strips are drawn in full when Will is near.
// A depth in metres varies by 9% either way. In a confined yard give
// the two limits instead, optionally per plot where the boundary turns.
// Keep the same random draw so shopfronts, trades and addresses stay put.
export function divideRow(seed, id, x, z, a, length, n, levels = 3, depth = 7.6, far = false, { close = [], endTrim = 0, omit = [], gaps } = {}) {
  let hash = seed
  for (const c of id) hash = (Math.imul(31, hash) + c.charCodeAt(0)) | 0
  const r = rng(hash),
    span = Array.from({ length: n }, () => 0.84 + r() * 0.32)
  const k = length / span.reduce((a, b) => a + b, 0)
  const strips = []
  let u = -length / 2,
    strip
  const s = Math.sin(a),
    c = Math.cos(a)
  // Open cross streets between bays. Redistribute their frontages on
  // each side of each opening, retaining the old coordinates for save IDs.
  // For a row running east or west each gap is [bays before, z, width].
  // A gap at zero reserves space before the first shop.
  let oldU = u, scale = k, first = 0
  if (gaps?.[0][0] === 0) u = (z - gaps[0][1]) / s + gaps[0][2] / 2
  for (let i = 0; i < n; i++) {
    if (gaps && i === first) {
      const gap = gaps.find(([after]) => after > i)
      first = gap ? gap[0] : n
      const end = gap ? (z - gap[1]) / s - gap[2] / 2 : length / 2
      scale = (end - u) / span.slice(i, first).reduce((a,b) => a+b, 0)
    }
    if (i % 4 === 0) {
      strip = { id: id + '.' + i, lots: [], far }
      strips.push(strip)
    }
    if (close.includes(i)) strip.close = true
    const key = (hash + Math.imul(156607, i + 1)) | 0
    const detail = rng(key)
    const limit = typeof depth === 'function' ? depth(i) : depth
    // Trim a party wall where two rows meet without shifting any of
    // the plot centres. Saved door and household IDs use those centres.
    const pitch = span[i] * scale
    const w = pitch - 0.06 - (i === 0 || i === n - 1 ? endTrim : 0),
      d = Array.isArray(limit) ? limit[0] + (limit[1] - limit[0]) * detail() : limit * (0.91 + 0.18 * detail()),
      h = levels + (detail() < 0.37 ? 1 : 0)
    const v = 0.29 * detail()
    const middle = u + (pitch - 0.06) / 2
    const X = x + c * middle + s * v,
      Z = z - s * middle + c * v
    const oldMiddle = oldU + (span[i] * k - 0.06) / 2
    const oldX = x + c * oldMiddle + s * v, oldZ = z - s * oldMiddle + c * v
    const previousId = gaps && ['city', key, Math.round(oldX * 100), Math.round(oldZ * 100)].join('.')
    oldU += span[i] * k
    u += pitch
    if (i + 1 === first && first < n) u += gaps.find(([after]) => after === first)[2]
    // Leave a passage without renumbering the rest of a saved street.
    if (omit.includes(i)) continue
    strip.lots.push({ id, i, previousId, key, detail, X, Z, a, s, c, w, d, h, far, accessible: !far || close.includes(i) })
  }
  return strips
}

// The street each row of houses stands on, by the start of its name.
const rowStreets = [
  ['cheap.', 'Cheapside'], ['poultry.', 'Poultry'], ['cornhill.', 'Cornhill'], ['bishop.', 'Bishopsgate Street'],
  ['yard.change', 'Old Change'], ['yard.', 'Paul’s Churchyard'], ['south.', 'South Churchyard'],
  ['carter.', 'Carter Lane'], ['knight.', 'Knightrider Street'], ['hill.', 'St Andrew’s Hill'],
  ['thames.', 'Thames Street'], ['river.', 'Thames Street'], ['vintry.', 'Thames Street'], ['eastcheap.', 'Little Eastcheap'],
]
export const streetOf = (id) => rowStreets.find(([start]) => id.startsWith(start))?.[1]

export function cheapRows(row) {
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
  // Keep the paved alley between the rear of this row and the Querne.
  row('yard.change', 19.4, -76, Math.PI, 13.8, 3, 3, [4.9, 5.1])
  row('yard.corner', 27.12, -82.6, s, 12.8, 3, 2, [8.25, 9.1])
  row('yard.books', 27.21, -109.4, s, 24.6, 5, 2, [8.25, 9.1])
  row('yard.north', 28.9, -141.6, s, 34, 7, 3, [7.12, 7.56])
  row('yard.west', 26, -173.9, s, 22.9, 5, 3, [8.83, 9.72])
  row('yard.end', 17.4, -185, 0, 13.8, 3, 4, [8.2, 8.9])
  row('yard.distant', 10, -195, 0, 48, 7, 3, 8, true)
}

export function yardRows(row) {
  // The bookshops back directly onto Paternoster Row.
  // The last house turns to face the lane beside the school gate.
  row('south.back', -37, -2, n, 37, 5, 3, 7.2, true)
  row('south.return', -40.51, -60.32, Math.PI, 6.18, 1, 3, 6.36)
}

export function poultryRows(row) {
  for (const m of [-1,1]) {
    // Behind the shops stand the two old boundary walls. The last
    // frontage on the south side has the school gate round the corner.
    const rear = [7.75, 8.14]
    row('cheap.back'+m, 24.5*m, 11.6, -m*n, 111, 17, 3,
      i => m < 0 && i === 16 ? [6.7,6.95] : rear, false, { endTrim: .24,
        gaps: m < 0 ? [[4,bread,5],[15,friday,4.3]] : [[1,-36,4],[5,-13,4],[8,9,4],[11,28.8,5],[15,53,4.6]] })
    row('poultry.side'+m, 24.5*m, 95, -m*n, 56, 9, 2, rear, false, m<0
      ? { omit:[8], gaps:[[3,105,4],[4,96,3],[5,86,4]] }
      : { omit:[0,4,5,6,7,8], gaps:[[1,72,1],[4,90,4.5]] })
    row('poultry.shop'+m, 6.45*m, 86, -m*n, 26, 4, 3, [9.75,10.4])
    row('cornhill.shop'+m, 7.4*m, 113.3, -m*n, 16.6, 3, 3, [9.1,9.5], false, m>0 ? { gaps:[[1,110,3]] } : {})
    // A short row turns the rear lanes back into the square.
    row('poultry.return'+m, 15*m, 127.7, PI, 12.4, 3, 2, [5.14,5.43])
  }
}

export function cornhillRows(row) {
  row('cornhill.east', 0, 146, PI, 47.6, 8, 3, [9.1,10.8], false, { omit:[3,4] })
  row('cornhill.south', -24.55, 127.56, n, 9.05, 2, 3, [8.95,10])
  row('cornhill.southeast', -24.55, 143.02, n, 5.77, 1, 3, [8.95,10])
  // Turn the corner into Bishopsgate. Both ends meet the gate's returns.
  row('bishop.west',29.35,130.4,0,8.99,2,3,6.9)
  row('bishop.east',29.35,141.6,PI,8.99,2,3,[8.25,9.4])
  // Houses on the far side of the bend, behind the playable roofs.
  row('cornhill.distant',4,165,PI,99,14,3,6,true)
  row('poultry.distant1',43,84.5,-n,69,12,3,7,true)
  row('poultry.distant-1',-43,99.5,n,39,7,3,7,true)
}

// The streets of the walk as rows of houses. Each stands at the height of
// its door and steps down the hill (west/streets.js). Rows only seen from a
// distance are drawn coarse and have no walls to walk into.
export function hillRows(row) {
  const { chainWest, hillEast: east, hillWest: west } = fronts
  // The south churchyard: houses against the choir, the precinct opposite.
  row('south.wall', -58.4, -107.5, s, 61, 13, 2, [4.85,5.04])
  // The eastern gable leaves a two-metre walk round the school.
  row('south.precinct', -66.2, -90, n, 59, 11, 3, [8.8,10.1], false, { gaps: [[0,-61,2]] })
  row('south.corner', -81.5, -127.8, PI, 30, 6, 3)
  row('south.yard', -96.8, -149, n, 41, 8, 3, [8.8,10.3])
  row('south.gate', -105.2, -180.55, n, 20.1, 4, 3, 6.85)
  row('south.cloister', -103.9, chainWest - 0.2, 0, 14.8, 3, 3, [8.45,9.8])
  // Paul's Wharf Hill, Carter Lane to Knightrider Street. Sermon Lane
  // opens on the east between the two rows there.
  row('hill.e1', -141.95, east, PI, 10.7, 2, 2)
  row('hill.e2', -155.95, east, PI, 10.9, 2, 2, 7.38)
  row('hill.w1', -149, west, 0, 24.8, 5, 3, 7.4)
  // Carter Lane, a house or two each way, then on into the distance.
  const crossStreet = [8.9,10.1]
  row('carter.se', -136.6, -175.1, n, 14.2, 3, 3, crossStreet)
  row('carter.ne', -131.4, -171, s, 14, 3, 3, crossStreet, false, { endTrim: .48 })
  row('carter.sw', -136.6, -209.8, n, 8.4, 2, 3, crossStreet)
  row('carter.nw', -130.15, -216.75, s, 9.5, 2, 3, crossStreet)
  row('carter.far.n', -131.4, -152, s, 24, 5, 3, 7.6, true)
  row('carter.far.s', -136.6, -154, n, 28, 6, 3, 7.6, true)
  // Knightrider Street.
  row('knight.ne', -161.4, -177.25, s, 10.5, 2, 3, crossStreet)
  row('knight.nw', -161.4, -209.8, s, 8.4, 2, 3, crossStreet)
  row('knight.far.w', -161.4, -224.5, s, 20, 4, 3, 7.6, true)
  // Below the brow.
  row('hill.e3', -203.9, east, PI, 15.8, 3, 2, crossStreet)
  row('hill.e4', -231.4, east, PI, 4.8, 1, 2, 6.96)
  row('hill.w3', -208.4, west, 0, 20.8, 4, 3, crossStreet)
  // Thames Street.
  // Only the first two plots back onto the woodmongers’ stacks.
  row('thames.ne', -233.9, -170.4, s, 24.8, 5, 3, i => i < 2 ? [5.04,5.18] : crossStreet)
  row('thames.nw', -233.9, -224.25, s, 15.5, 3, 3, crossStreet)
  row('thames.se', -241.1, -150.75, n, 21.5, 4, 3, 9)
  row('thames.sw', -241.1, -236.25, n, 19.5, 4, 3, 9)
  row('thames.far.nw', -233.9, -242.5, s, 20, 4, 3, 7.6, true)
  // The river front either side, seen from the wharf and the water.
  row('river.burley', -259.3, -240, s, 27, 5, 3, 9, true)

  // Back houses on the hill, to fill the roofline seen from above.
  row('hill.back.w', -150, -218, 0, 26, 5, 3, 7.6, true)
  row('hill.back.w2', -212, -228, 0, 24, 5, 3, 7.6, true)
}

export function riverHouses(row) {
  const depth = [6.8, 7.5]
  function frontage(id, x, z, Z, a, levels = 3, gaps) {
    row(id, x, (z + Z) / 2, a, Z - z, Math.round((Z - z) / 6.6), levels, depth, false, { gaps })
  }
  frontage('fish.upper', -161.42, -171.75, -8.8, -n, 3, [[5,-137.5,4.4],[8,-117,5],[17,-62,4.7]])
  frontage('fish.east', -161.42, -1.2, 22, -n)
  row('grass.south.west', -122.65, -8.79, 0, 61.55, 9, 3, depth)
  row('grass.south.east', -130.5, -1.19, PI, 45.88, 7, 3, depth)
  frontage('market.lower', -99.35, -.9, 139.6, n, 2, [[2,126,6],[10,71,4],[15,39.8,4.6]])
  for (const [street, z, Z] of [['market',-8.4,67.1],['lombard',72.25,132.18]])
    frontage(street+'.north', -91.68, z, Z, -n, 3, street === 'market' ? [[7,bread,4.6]] : [[6,115,5]])
  for (const [street,z,Z] of [['stocks',67.22,72.22],['grass',132.22,139.79]]) {
    row(street+'.west',-59.66,z,0,48.35,7,3,depth)
    row(street+'.east',-59.66,Z,PI,48.35,7,3,depth)
  }
  // Returns seal the two corners without blocking the way round them.
  row('grass.end', -88.1, 139.85, PI, 7.8, 2, 3, depth)
  for (const [id, z, Z] of [
    ['bread', -162.5, -119.25],
    ['vintry', -114.75, -65.25],
    ['dowgate', -58.75, -8.9],
    ['eastcheap', -1.1, 17.2],
  ]) {
    frontage(id + '.upper', -167.55, z, Z, n)
    // The south side of this block begins with St Peter's.
    frontage(id + '.lower', -233.8, Math.max(z, -133.8), Z, -n)
  }
  // Lanes down to the river. The street runs alongside the gable ends
  // of the corner houses for the last eight metres on either side.
  for (const [id, z, Z] of [
    ['bread', -119, -115],
    ['dowgate', -65, -59],
    ['fish', -8.7, -1.3],
    ['botolph', 17.5, 22],
  ]) {
    row(id + '.west', -200.6, z - 0.15, 0, 49.6, 8, 2, depth)
    if (id !== 'botolph') row(id + '.east', -200.6, Z + 0.15, PI, 49.6, 8, 3, depth)
  }
  row('botolph.east', -201.5, 22.4, PI, 78.7, 12, 3, depth, false, { omit:[0,2,3,10,11] })
  frontage('river.hithe', -241.18, -139.7, -123.25, n, 2)
  frontage('river.vintry', -241.18, -110.75, -66.25, n)
  frontage('river.fishmongers', -241.18, -28.75, -8.9, n)
  frontage('river.billingsgate', -241.18, 14.3, 21.6, n)
}

// Short runs turn at the broader courts. The door faces stay square
// to the plot so corner rooms and roof access work as in the old rows.
export function wardRows(row) {
  function side(id, a, b, z, facing, count, levels = 3) {
    row(id, (a+b)/2, z, facing, b-a, count, levels, [5.5, 6.35])
  }
  function across(id, x, a, b, facing, count, levels = 3) {
    row(id, x, (a+b)/2, facing, b-a, count, levels, id.startsWith('watling.') ? [4.6, 5.1] : [5.5, 6.35])
  }
  side('friday.school', -43.4, -34, -36.6, 0, 2, 2)
  side('friday.chepe', -56, -34, -30.9, PI, 4)
  side('friday.turn', -68, -56.2, -32.3, PI, 2, 2)
  across('friday.pens', -86.7, -86, -49, n, 6)
  across('friday.tailors', -92.5, -94, -86.25, n, 1, 2)
  across('friday.yard', -104, -109, -94.25, n, 2)
  across('friday.west', -86, -106, -96, s, 2, 2)
  across('friday.lower', -111.5, -117, -109.3, n, 1)
  side('friday.corner', -153.5, -126, -134.7, PI, 5)
  side('friday.gable', -153.5, -145.5, -140.1, 0, 1)

  side('bread.cheap', -49, -34, 43, PI, 3, 2)
  side('bread.bakers', -46, -34, 34.4, 0, 2)
  across('bread.oven', -53, 12, 25, s, 2, 2)
  across('bread.bow', -60, -6.5, 11.7, s, 3)
  across('bread.lane', -61.7, -24, -7, s, 3)
  row('bread.red', -92.5, -20.9, PI, 10, 2, 3, [4.05, 4.45])
  side('bread.white', -96, -84, -30.5, 0, 2, 2)
  across('bread.green', -101, -55, -37.3, s, 3)
  across('bread.backs', -111.5, -54, -30, n, 4, 2)
  across('bread.vintners', -106, -78, -55.2, s, 4)
  across('bread.basing', -116, -60, -54.5, n, 1)
  across('bread.cellars', -124, -89, -80, n, 2, 2)
  across('bread.lime', -110, -94, -82, s, 2)
  across('bread.rising', -116, -101, -94.4, s, 1)
  side('bread.south', -153.5, -143, -120.4, 0, 2)
  side('bread.hill', -153.5, -143, -113.4, PI, 2)

  across('watling.west', -67.9, -24.5, -15, s, 2)
  across('watling.south', -77.1, -8.2, 15, n, 5)
  across('watling.east', -78.9, 15.3, 34, n, 3, 2)
  across('watling.north', -71.7, 16, 34, s, 3)
  side('watling.yard', -83.5, -73, 43.5, PI, 2)
  side('bow.south', -153.5, -125, -64.8, 0, 5)
  side('bow.north', -153.5, -124, -57.1, PI, 5, 2)
}

export const greyhound = [27, -93]
export const cityShops = [
  [-8.18, 5.05, n, 7.88, 8.15, 3, 'stationer'],
  [8.18, -1.7, s, 7.88, 8.15, 4, 'mercer'],
  [...greyhound, s, 7.88, 7.7, 3, 'greyhound'],
]
export const tavernNeighbour = [(-131.6 - 122.8) / 2, paulsHead.z, PI, 8.8, paulsHead.depth]
export const carterHouse = [-141.15, -136.65, -222, -215.3]
export const goldsmiths = {
  x: -8.87, z: 14.05, depth: 8.9,
  // The stationer occupies the gap between the two ranges.
  // Each range gives the ends, houses, shops and first shop number.
  ranges: [[-24, 5.06, 7, 10, 1], [12.94, 24, 2, 3, 12]],
}

// Opposite corners of a plot measured from the centre of its frontage.
// Every row faces a cardinal direction in the City's own coordinates.
export function previewLots(seed) {
  const boxes = []
  function add(x, z, a, width, depth) {
    const c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a))
    const x0 = x - c * width / 2, x1 = x + c * width / 2 - s * depth
    const z0 = z + s * width / 2, z1 = z - s * width / 2 - c * depth
    boxes.push([Math.min(x0, x1), Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1)])
  }
  function plot(...args) {
    for (const strip of divideRow(seed, ...args))
      for (const lot of strip.lots)
        if (lot.accessible) add(lot.X, lot.Z, lot.a, lot.w, lot.d)
  }
  for (const rows of [hillRows, riverHouses, wardRows, cheapRows, poultryRows, cornhillRows, yardRows]) rows(plot)
  for (const shop of cityShops) add(...shop)
  add(paulsHead.x, paulsHead.z, PI, paulsHead.width, paulsHead.depth)
  add(...tavernNeighbour)
  boxes.push(carterHouse.slice())
  for (const [start, end, , shops] of goldsmiths.ranges) {
    const width = (end - start) / shops
    for (let i = 0; i < shops; i++) {
      const u = start + (i + 0.5) * width
      add(goldsmiths.x, goldsmiths.z - u, n, width, goldsmiths.depth)
    }
  }
  return boxes
}
