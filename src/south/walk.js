// The walk from Paul's Churchyard round the east end, along the south side
// of the cathedral, through the South Chain and down Paul's Wharf Hill to
// the river. Part of the City district: westWalk calls southWalk, and the
// district reaches it through `open`, `haze`, `update` and `dispose`.
import * as T from 'three'
import { Frame, stocks, lie } from '../places/craft.js'
import { lay, lift } from '../world/ground.js'
import { streets } from '../west/streets.js'
import * as plan from './plan.js'
import * as M from './masses.js'
import { bridgeHeight, northOpen, northName, northRoads, shoreHeight } from '../bridge/plan.js'
import { marketYards, riverHouses, waterfront } from '../bridge/city.js'
const { PI } = Math
const n = PI / 2,
  s = -n
const { fall, axis, fronts, ways, paulsHead, streetHeight } = plan

export const southName = p => northName(p) || plan.name(p)
// Where the City's level ground stops and the hillside takes over: a line
// of vertices of the City's ground plane (454 m in 124 squares).
const seam = -227 + 40 * (454 / 124)

// Paved ground off the City's plane: the streets, the yards and the wharf.
// Cross streets run on past the carts and gates that close them, as far as
// they are seen. [x, X, z, Z]
const paving = [
  ...northRoads,
  [-97, seam, -178, -128],
  [-105, -95, -197, -170],
  [-112.5, -104, -197.3, -190.7],
  [-161.75, -111.5, -197.3, -190.7],
  [-136.25, -131.75, -222, -150],
  [-131.75, -130, -222, -212],
  [-150.5, -147.3, -191, -185],
  [-167.25, -161.75, -235, -150],
  [-234, -161.5, -197.5, -190.5],
  [-241, -234, -252, -110],
  [plan.wharfEdge, -240.5, -204, -184],
]
const paved = (x, z) => paving.some(([a, b, c, d]) => x >= a && x <= b && z >= c && z <= d)

// The hillside has two sheets, earth south of the seam and paving a
// little above it on the streets. The sill of the tavern is level.
function* ground(group, cuts) {
  const xs = new Set()
  for (let x = seam; x > plan.wharfEdge; x -= 1) xs.add(+x.toFixed(3))
  for (const [a, b] of paving) xs.add(a).add(Math.min(b, seam))
  xs.add(plan.wharfEdge)
  const [south, north, , rear] = ways.paulshead
  const front = paulsHead.z
  xs.add(south).add(north)
  for (const offset of [-1.6, -1, 0, 1, 1.6]) xs.add(paulsHead.x + offset)
  for (const [a, b] of cuts) xs.add(a).add(b)
  const rows = [...xs].filter((x) => x <= seam && x >= plan.wharfEdge).sort((a, b) => b - a)
  const m = stocks()
  const pos = [], uv = [], colour = [], index = []
  const earth = new T.Color(0xc7b392)
  // The grade varies only with x. For each strip cut out just the house
  // foundations it crosses. A new doorway need never subdivide a street
  // on the far side of London. Keep the same world UVs between strips.
  const sites = [...cuts, [south, north, front, rear]]
  for (let i = 0; i < rows.length - 1; i++) {
    const x = rows[i], X = rows[i+1]
    const across = sites.filter(([a,b]) => x <= b && X >= a).sort((a,b) => a[2]-b[2])
    const y = fall(x)-.06, Y = fall(X)-.06
    let cursor = -470
    const fill = (end) => {
      if (end <= cursor) return
      const k = pos.length/3
      pos.push(x,y,cursor, X,Y,cursor, x,y,end, X,Y,end)
      uv.push(x/2.4,cursor/2.4, X/2.4,cursor/2.4, x/2.4,end/2.4, X/2.4,end/2.4)
      for (let j = 0; j < 4; j++) colour.push(earth.r,earth.g,earth.b)
      index.push(k,k+1,k+2, k+1,k+3,k+2)
    }
    for (const [, , a,b] of across) {
      fill(a)
      cursor = Math.max(cursor,b)
    }
    fill(230)
    if (i % 64 === 63) yield
  }
  const sheet = (material) => {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
    geo.setIndex(index)
    geo.computeVertexNormals()
    const mesh = new T.Mesh(geo, material)
    mesh.receiveShadow = true
    group.add(mesh)
    return mesh
  }
  sheet(m.earth).name = 'Hillside'
  yield
  // The paving, strip by strip.
  pos.length = uv.length = colour.length = index.length = 0
  const stone = new T.Color(0xe9ddcc)
  for (let i = 0; i < rows.length - 1; i++) {
    if (i % 64 === 63) yield
    const x = rows[i],
      X = rows[i + 1],
      mid = (x + X) / 2
    const spans = paving
      .filter(([a, b]) => mid >= a && mid <= b)
      .map(([, , c, d]) => [c, d])
      .sort((p, q) => p[0] - q[0])
    const merged = []
    for (const [c, d] of spans)
      if (merged.length && c <= merged.at(-1)[1]) merged.at(-1)[1] = Math.max(merged.at(-1)[1], d)
      else merged.push([c, d])
    const pave = (c, d) => {
      const k = pos.length / 3
      for (const [px, pz] of [
        [x, c],
        [x, d],
        [X, c],
        [X, d],
      ]) {
        pos.push(px, streetHeight(px, pz) - 0.002, pz)
        uv.push(px / 2.6, pz / 2.6)
        colour.push(stone.r, stone.g, stone.b)
      }
      index.push(k, k + 2, k + 1, k + 2, k + 3, k + 1)
    }
    for (const [a, b, z, Z] of cuts) {
      if (mid < a || mid > b) continue
      for (let j = merged.length - 1; j >= 0; j--) {
        const [c, d] = merged[j]
        if (z >= d || Z <= c) continue
        merged.splice(j, 1)
        if (z > c) merged.push([c, z])
        if (Z < d) merged.push([Z, d])
      }
    }
    for (const [c, d] of merged) {
      if (mid > south && mid < north && c < front && d > front) {
        pave(c, front - 0.6)
        pave(front - 0.6, front)
      } else pave(c, d)
    }
  }
  sheet(m.cobble).name = 'Paving'
}

// The streets of the walk as rows of houses. Each stands at the height of
// its door and steps down the hill (west/streets.js). Rows only seen from a
// distance are drawn coarse and have no walls to walk into.
function houses(row) {
  const { chainWest, hillEast: east, hillWest: west } = fronts
  // The south churchyard: houses against the choir, the precinct opposite.
  row('south.wall', -58.4, -107.5, s, 61, 13, 2, [4.85,5.04])
  row('south.precinct', -66.2, -90, n, 59, 11, 3, [8.8,10.1])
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
  row('river.w', -259.3, -340, s, 50, 9, 3, 9, true)
  // Back houses on the hill, to fill the roofline seen from above.
  row('hill.back.w', -150, -218, 0, 26, 5, 3, 7.6, true)
  row('hill.back.w2', -212, -228, 0, 24, 5, 3, 7.6, true)
}

// How far off a row's roofs are drawn for someone on the river.
const fromWater = (strip) => (strip.id.startsWith('river.') ? 260 : 70)

export function* southWalk(site) {
  const { root, block, blocks, land, plots, seed } = site
  const owner = {}
  lay(owner, {
    ...plan.patch,
    at(x, z) {
      const y = bridgeHeight(x, z) ?? shoreHeight(x, z)
      return y === null ? plan.patch.at(x, z) : { y, weight: 1 }
    },
  })
  // The wear at the foot of walls follows the hillside.
  const flat = lie.value,
    lies = new Float32Array(1024)
  for (let i = 0; i < 1024; i++) lies[i] = fall(-512 + i / 2)
  const slope = new T.DataTexture(lies, 1024, 1, T.RedFormat, T.FloatType)
  slope.needsUpdate = true
  lie.value = slope
  function dispose() {
    lift(owner)
    if (lie.value === slope) lie.value = flat
    slope.dispose()
  }
  if (site.cleanup) site.cleanup.cancel = dispose
  // The City's ground plane stops at the seam. South of it the hillside
  // takes over, and footsteps there sound on paving or earth.
  land.trim((x) => x < seam + 0.01)
  const surface = land.surface
  land.surface = (x, z) => (x < seam ? (paved(x, z) ? 'stone' : 'dirt') : surface(x, z))
  // Paint the paving of the flat part of the churchyard on the City's plane.
  for (const [x, X, z, Z] of [ways.alley, ways.east, ways.yard, ways.turn, ways.transept])
    land.fill((x + X) / 2, (z + Z) / 2, X - x, Z - z, '#e0b000')

  // Two groups: the churchyard, seen from the yard by St Michael's, and the
  // hill and river, only ever seen from south of the cathedral.
  const near = new T.Group(),
    far = new T.Group()
  near.name = 'South churchyard'
  far.name = 'Paul’s Wharf Hill'
  root.add(near, far)
  const solid = ([x, X, z, Z], high = true) => block((x + X) / 2, (z + Z) / 2, X - x, Z - z, high)
  const cuts = []
  function register(q) {
    site.register(q)
    if (q.x > seam) return
    const c = Math.cos(q.a), s = Math.sin(q.a)
    const x = q.x - s * q.depth / 2, z = q.z - c * q.depth / 2
    const w = (Math.abs(c) * q.width + Math.abs(s) * q.depth) / 2
    const d = (Math.abs(s) * q.width + Math.abs(c) * q.depth) / 2
    cuts.push([x - w, x + w, z - d, z + d])
  }
  const street = { register, block, land, plots, seed, chimneys: [] }
  const stream = streets({ root: near, ...street }),
    hill = streets({ root: far, ...street })
  const choose = (id, ...rest) => (id.startsWith('south.') ? stream : hill).row(id, ...rest)
  houses(choose)
  riverHouses(choose)
  yield

  const market = new T.Group()
  market.name = 'Market yards'
  near.add(market)
  const awnings = new Frame(market)
  marketYards(awnings, solid, seed)
  awnings.complete()
  yield
  // Masses round the cathedral.
  const yard = new Frame(near)
  M.school(yard, solid)
  M.southDoor(yard, solid)
  yield
  M.cloister(yard, solid)
  yield
  // The wall closing the yard by St Michael's; its solid is the City's.
  M.yardWall(yard)
  // Close the blind back of the row south of Cheapside where the way opens,
  // with a gate across the alley between that row and the wall.
  solid([-37.37, -32, -60.2, -59.2])
  M.gate(yard, () => {}, -37, -33.2, -59.75)
  yard.complete()
  yield
  // Masses down the hill.
  const b = new Frame(far)
  M.paulsHead(b, solid, register)
  M.bakehouse(b, solid)
  M.southChain(b, solid)
  yield
  // The chain is low enough to clear with a jump.
  block(plan.chain[0], axis, 0.3, 3.2, false)
  blocks.at(-1).top = 0.62
  M.doctorsCommons(b, solid)
  M.derbyHouse(b, solid)
  M.woodmongers(b, solid)
  yield
  M.stBenet(b, solid)
  M.stPeter(b, solid)
  M.huntington(b, solid)
  M.scropes(b, solid)
  yield
  M.wharf(b, solid)
  M.baynards(b, solid)
  yield
  waterfront(b, solid)
  yield
  // The carts stop traffic but leave space for pedestrians to pass
  // on either side. Leave a footpath beside the Knightrider gate.
  M.cart(b, solid, -134, -182, PI / 2)
  M.blind(b, register, -136.25, -131.75, -221, -214.3)
  M.gate(b, solid, -167.25, -163.25, -180.3)
  M.cart(b, solid, -164.5, -206.2, PI / 2)
  M.gate(b, solid, -150.5, -147.3, -186.5)
  M.cart(b, solid, -237.5, -176.2, 0)
  M.cart(b, solid, -237.5, -213.2, 0.2)
  b.complete()
  yield
  // The hillside goes with the churchyard, so the cut in the City's ground never shows from there.
  yield* ground(near, cuts)
  yield
  yield* stream.prepare()
  yield* hill.prepare()

  return {
    // Keep the order of the City doors. Add the walk-in gable after
    // the churchyard shops, with the seed of the original street front.
    tavern() {
      const { x, z, width, depth, y, seed } = paulsHead
      return site.plot(x, z, PI, width, depth, 2, 'paulshead', false, 'city', false, { y, seed, parent: far })
    },
    // Beyond the last stop on each cross street Will can walk the
    // remaining shop fronts, including the turn round the blind house.
    open: (x, z, r = 0.28) =>
      northOpen(x, z, r) ||
      (x >= -136.25 + r && x <= -131.75 - r && z >= -214 && z <= -163.85 - r) ||
      (x >= -132.65 + r && x <= -130 - r && z >= -221.9 + r && z <= -212.2) ||
      (x >= -167.25 + r && x <= -161.75 - r && z >= -214.3 + r && z <= -171.65 - r) ||
      (x >= -241 + r && x <= -234 - r && z >= -246.4 + r && z <= -139.85 - r) ||
      plan.open(x, z, r),
    update(p, instant = false) {
      near.visible = p.x < -40 || (p.x < -14 && p.z < -38)
      market.visible = p.x > -212 && p.z > -72
      far.visible = p.x < -40 || (p.z > 35 && p.x < 20)
      stream.update(p, instant)
      // From the water the river front hides the streets behind it, except
      // up the hill from close by the stair.
      if (far.visible) hill.update(p, instant, p.x < plan.wharfEdge - 1 ? fromWater : null)
    },
    stats: () => [stream.stats(), hill.stats()],
    dispose,
  }
}
