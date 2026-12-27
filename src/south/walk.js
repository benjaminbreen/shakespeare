// The walk from Paul's Churchyard round the east end, along the south side
// of the cathedral, through the South Chain and down Paul's Wharf Hill to
// the river. Part of the City district: westWalk calls southWalk, and the
// district reaches it through `open`, `haze`, `update` and `dispose`.
import { chunked, inReach } from '../world/chunks.js'
import * as T from 'three'
import { BARE, Frame, stocks, lie } from '../places/craft.js'
import { lay, lift } from '../world/ground.js'
import { hillRows, riverHouses, wardRows, carterHouse } from '../world/parcels.js'
import { streets } from '../west/streets.js'
import * as plan from './plan.js'
import * as M from './masses.js'
import { ward, wardPaving, kept } from './ward.js'
import { bridgeHeight, northOpen, northName, northRoads, shoreHeight } from '../bridge/plan.js'
import { shelfHeight } from '../world/strand.js'
import { marketYards, waterfront } from '../bridge/city.js'
const { PI } = Math
const { fall, axis, ways, paulsHead, streetHeight } = plan

export const southName = p => northName(p) || (p.x < plan.coping && shelfHeight(p.x,p.z) !== null
  ? (p.z < -90 ? 'Queenhithe' : 'Dowgate') : plan.name(p))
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

// How far the stones are lost in gravel and mud at a point: by the lane it
// belongs to, evenly mixed where two meet. The hill to the wharf has the
// carts, and is middling.
function lostAt(x, z) {
  let n = 0, sum = 0
  for (const q of wardPaving) if (x >= q[0] && x <= q[1] && z >= q[2] && z <= q[3]) {
    sum += 1 - kept[q[4]]
    n++
  }
  return n ? sum / n : 0.42
}
// The lanes of the ward are laid in squares. How far a point lies inside the
// edge of the lane itself, so that the corners of the squares can be lost in
// the earth and the lane keeps an even line.
const squares = new Set(wardPaving), others = paving.filter((q) => !squares.has(q))
// Each stretch of a lane, with the box beyond which it no longer counts. Tens
// of thousands of points are asked about and nearly all are near one or none.
const stretches = ward.flatMap(([, width, points]) => points.slice(1).map(([c, d], i) => {
  const [a, b] = points[i], reach = width / 2 + 1, far = reach + 1
  return { a, b, dx: c - a, dz: d - b, long: (c - a) ** 2 + (d - b) ** 2 || 1, reach, x: Math.min(a, c) - far, X: Math.max(a, c) + far, z: Math.min(b, d) - far, Z: Math.max(b, d) + far }
}))
function rimAt(x, z) {
  for (const q of others) if (x >= q[0] && x <= q[1] && z >= q[2] && z <= q[3]) return 9
  let rim = -1
  for (const q of stretches) {
    if (x < q.x || x > q.X || z < q.z || z > q.Z) continue
    const u = x - q.a, v = z - q.b, t = Math.min(1, Math.max(0, (u * q.dx + v * q.dz) / q.long))
    rim = Math.max(rim, q.reach - Math.hypot(u - q.dx * t, v - q.dz * t))
  }
  return rim
}

// The projection bends long east-west edges. Keep both sheets within
// a few metres of their next vertex, including the strips behind houses.
function subdivide(start, end, emit) {
  for (let z = start; z < end; z += 2.5) emit(z, Math.min(z + 2.5, end))
}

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
  const earth = new T.Color(BARE)
  // The grade varies only with x. For each strip cut out just the house
  // foundations it crosses. A new doorway need never subdivide a street
  // on the far side of London. Keep the same world UVs between strips.
  // A wall stands a little back from the edge of its plot, so the earth
  // runs in under its foot. Without this the sky shows through the gap.
  const under = 0.34
  const sites = [...cuts.map(([a, b, c, d]) => [a + under, b - under, c + 0.12, d - 0.12]), [south, north, front, rear]]
  // Limit the extra cuts for the projection to the five-metre band
  // containing each house. A single global grid would also subdivide
  // hundreds of metres of distant ground for every new doorstep.
  const grade = [plan.wharfEdge]
  for (let x = seam; x > plan.wharfEdge; x -= 4) grade.push(x)
  for (let west = -470; west < 230; west += 5) {
    const east = west + 5
    const band = sites.filter(([, , a, b]) => a < east && b > west).sort((a,b) => a[2]-b[2])
    const ends = new Set(grade)
    for (const [a,b] of band) ends.add(Math.max(plan.wharfEdge, a)).add(Math.min(seam, b))
    const lines = [...ends].sort((a,b) => b-a)
    for (let i = 1; i < lines.length; i++) {
      const x = lines[i - 1], X = lines[i]
      const y = fall(x)-.06, Y = fall(X)-.06
      let cursor = west
      const soil = end => {
        if (end <= cursor) return
        const k = pos.length/3
        pos.push(x,y,cursor, X,Y,cursor, x,y,end, X,Y,end)
        uv.push(x/2.4,cursor/2.4, X/2.4,cursor/2.4, x/2.4,end/2.4, X/2.4,end/2.4)
        for (let j = 0; j < 4; j++) colour.push(earth.r,earth.g,earth.b)
        index.push(k,k+1,k+2, k+1,k+3,k+2)
      }
      for (const [a,b,c,d] of band) {
        if (x > b || X < a) continue
        soil(c)
        cursor = Math.max(cursor,d)
      }
      soil(east)
    }
    if (west % 100 === 0) yield
  }
  const sheet = (material) => {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
    if (material === m.cobble) {
      // An edge but no kennel, and how poor the way is (craft.js).
      const verge = new Float32Array(pos.length / 3 * 4)
      for (let i = 0; i < pos.length; i += 3) verge.set([0, -1, rimAt(pos[i], pos[i + 2]), 2 + 32 * lostAt(pos[i], pos[i + 2])], i / 3 * 4)
      geo.setAttribute('verge', new T.BufferAttribute(verge, 4))
    }
    geo.setIndex(index)
    geo.computeVertexNormals()
    const mesh = new T.Mesh(geo, material)
    mesh.receiveShadow = true
    group.add(mesh)
    return mesh
  }
  // The same trodden ground as the streets beyond the hill (craft.js).
  sheet(m.ground).name = 'Hillside'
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
    const stoneStrip = (c, d) => {
      const k = pos.length / 3
      for (const [px, pz] of [
        [x, c],
        [x, d],
        [X, c],
        [X, d],
      ]) {
        pos.push(px, streetHeight(px, pz) - 0.002, pz)
        uv.push(px / 1.9, pz / 1.9)
        colour.push(stone.r, stone.g, stone.b)
      }
      index.push(k, k + 2, k + 1, k + 2, k + 3, k + 1)
    }
    const pave = (c, d) => subdivide(c, d, stoneStrip)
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

// How far off a row's roofs are drawn for someone on the river.
function fromWater(id) {
  const range = id.startsWith('river.') ? 260 : 70
  return { range, from: x => x < plan.wharfEdge - 1 ? range : undefined }
}

export function* southWalk(site) {
  const { root, block, blocks, land, plots, seed } = site
  const owner = {}
  lay(owner, {
    ...plan.patch,
    at(x, z) {
      const y = bridgeHeight(x, z) ?? shoreHeight(x, z) ?? shelfHeight(x, z)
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
  const street = { register, land, plots, seed, fronts: site.fronts }
  const stream = streets({ root: near, ...street }),
    hill = streets({ root: far, sight: fromWater, ...street })
  const choose = (id, ...rest) => (id.startsWith('south.') ? stream : hill).row(id, ...rest)
  hillRows(choose)
  riverHouses(choose)
  wardRows(streets({ root, ...street }).row)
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
  M.blind(b, register, ...carterHouse)
  M.gate(b, solid, -167.25, -163.25, -180.3)

  M.gate(b, solid, -150.5, -147.3, -186.5)
  M.cart(b, solid, -237.5, -176.2, 0)

  b.complete()
  // The river front runs the whole length of the City. In one piece it was
  // drawn entire from anywhere south of Cheapside.
  const lengths = b.g.children.filter((o) => o.isMesh).flatMap((o) => chunked(o))
  yield
  // The hillside goes with the churchyard, so the cut in the City's ground never shows from there.
  yield* ground(near, cuts)
  yield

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
    update(p) {
      near.visible = p.x < -40 || (p.x < -14 && p.z < -38)
      market.visible = p.x > -212 && p.z > -72
      far.visible = p.x < -40 || (p.z > 35 && p.x < 20)
      // Beyond this the haze has taken them.
      if (far.visible) inReach(lengths, p.x, p.z, 340)
    },
    dispose,
  }
}
