// The hand-built heart of the City, as the layers of the surveyed streets
// need to know it (layers.js).
//
// Cheapside, St Paul's and the hill down to Paul's Wharf were built by
// hand. Each house there is placed by a row of world/parcels.js, and the
// place keeps its own list of solid blocks and its own rule for where a
// body may stand. The survey (plots.js) holds no plots on that ground and
// few of its streets, so a layer that reads the survey alone takes the
// heart for open country.
//
// heart() answers for that ground the questions the survey's plan answers
// everywhere else: which lots stand, what is solid, and where the streets
// are. Its `plan` is the survey's plan and the heart joined into one, for
// a layer to use in place of the survey's.
import { divideRow, hillRows, riverHouses, wardRows, cheapRows, poultryRows, cornhillRows, yardRows } from '../world/parcels.js'

const { abs, cos, sin, floor, max, min } = Math

// The ground plots.js leaves to the hand-built streets.
export const handBuilt = (x, z) => !(x >= 41 || z <= -260 || z >= 157 || (x < -116 && z > 32))
// The part of it where the place's own rule says where a body may stand.
// In the six metres round the edge the quarter's rule takes over (open()
// in city.js), and the layers go on leaving that rim alone.
export const inHeart = (x, z) => x < 35 && x > -236 && z > -254 && z < 151 && !(x < -110 && z > 26)

// The street a row stands on, where back premises depend on it
// (outbuildings.js). The rest are named for the heart as a whole.
const streets = [['thames.', 'Thames Street'], ['river.', 'Thames Street'], ['vintry.', 'Thames Street'], ['eastcheap.', 'Little Eastcheap']]
const name = 'The heart of the City'

export function heart({ plan, blocks, seed, surface = null, doors = null, springs = [] }) {
  // 1. The lots, as plots.js records its own: centred on the footprint,
  // with (s, c) pointing from the centre to the street.
  const lots = []
  const row = (id, ...args) => {
    const street = streets.find(([start]) => id.startsWith(start))?.[1] || name
    for (const strip of divideRow(seed, id, ...args))
      for (const l of strip.lots) {
        const x = l.X - (l.s * l.d) / 2, z = l.Z - (l.c * l.d) / 2
        // A far house stands only on the hand-built ground, and there only
        // where the survey has put nothing (west/streets.js).
        if (l.far && (!handBuilt(x, z) || plan.obstruction(x, z, min(l.w, l.d) / 2 - 0.3))) continue
        const c = cos(l.a), s = sin(l.a), a = l.w / 2, b = l.d / 2
        lots.push({
          x, z, width: l.w, depth: l.d, angle: l.a, c, s, a, b,
          rx: abs(c) * a + abs(s) * b, rz: abs(c) * b + abs(s) * a,
          seed: l.key >>> 0, levels: l.h, heart: true, street,
        })
      }
  }
  for (const rows of [hillRows, riverHouses, wardRows, cheapRows, poultryRows, cornhillRows, yardRows]) rows(row)

  // 2. What is solid: the lots, and the place's own blocks. The place adds
  // blocks while it is being built, so they are binned again whenever
  // their number has changed.
  const cell = 8, key = (i, j) => i * 4096 + j
  const lotBins = new Map(), blockBins = new Map()
  // The ground that holds any of it, to answer quickly everywhere else.
  const reach = { x: Infinity, X: -Infinity, z: Infinity, Z: -Infinity }
  const put = (bins, x, X, z, Z, item) => {
    reach.x = min(reach.x, x)
    reach.X = max(reach.X, X)
    reach.z = min(reach.z, z)
    reach.Z = max(reach.Z, Z)
    for (let i = floor(x / cell); i <= floor(X / cell); i++)
      for (let j = floor(z / cell); j <= floor(Z / cell); j++) {
        const list = bins.get(key(i, j))
        if (list) list.push(item)
        else bins.set(key(i, j), [item])
      }
  }
  for (const l of lots) put(lotBins, l.x - l.rx, l.x + l.rx, l.z - l.rz, l.z + l.rz, l)
  let counted = -1, walk = null, paths = null, rooms = null
  function refresh() {
    if (counted === blocks.length) return
    counted = blocks.length
    blockBins.clear()
    // A lintel bars the way overhead; the ground under it is a passage.
    for (const b of blocks) if (b.bottom === undefined) put(blockBins, b.x, b.X, b.z, b.Z, b)
    paths?.fill(0)
  }
  function obstruction(x, z, r = 0.28) {
    refresh()
    // A negative r asks for a point well inside something.
    const m = max(r, 0)
    if (x < reach.x - m || x > reach.X + m || z < reach.z - m || z > reach.Z + m) return null
    for (let i = floor((x - m) / cell); i <= floor((x + m) / cell); i++)
      for (let j = floor((z - m) / cell); j <= floor((z + m) / cell); j++) {
        const k = key(i, j)
        for (const b of blockBins.get(k) || []) if (x > b.x - r && x < b.X + r && z > b.z - r && z < b.Z + r) return b
        for (const l of lotBins.get(k) || []) {
          const u = x - l.x, v = z - l.z
          if (abs(u * l.c - v * l.s) < l.a + r && abs(u * l.s + v * l.c) < l.b + r) return l
        }
      }
    return null
  }

  // A hand-built house stands a hand's breadth beyond its lot at the back:
  // its block is the outside of its walls. Each lot's back is moved out to
  // the back of its own block, so that a layer measuring from the lot meets
  // open ground there, as it does behind a surveyed house.
  function fit() {
    refresh()
    const blockAt = (x, z) => {
      for (const b of blockBins.get(key(floor(x / cell), floor(z / cell))) || []) if (x > b.x && x < b.X && z > b.z && z < b.Z) return true
      return false
    }
    for (const l of lots) {
      let grow = 0
      for (const u of [-0.6 * l.a, 0, 0.6 * l.a]) {
        let t = 0
        while (t < 0.6) {
          const v = -l.b - t - 0.03
          if (!blockAt(l.x + l.c * u + l.s * v, l.z - l.s * u + l.c * v)) break
          t += 0.05
        }
        grow = max(grow, t)
      }
      // Something else stands against the back wall: no room there anyway.
      if (!grow || grow >= 0.6) continue
      l.x -= (l.s * grow) / 2
      l.z -= (l.c * grow) / 2
      l.depth += grow
      l.b += grow / 2
      l.rx = abs(l.c) * l.a + abs(l.s) * l.b
      l.rz = abs(l.c) * l.b + abs(l.s) * l.a
      put(lotBins, l.x - l.rx, l.x + l.rx, l.z - l.rz, l.z + l.rz, l)
    }
  }

  // 3. Where the streets are: all the ground a body may stand on, by the
  // place's rule, outside the houses. The place gives the rule when it has
  // one (ways). It is asked once for each square metre.
  const X0 = -238, Z0 = -256, NX = 275, NZ = 409
  const trodden = (i, j) => {
    if (i < 0 || j < 0 || i >= NX || j >= NZ) return false
    const k = i * NZ + j
    if (!paths[k]) {
      const x = X0 + i + 0.5, z = Z0 + j + 0.5
      paths[k] = inHeart(x, z) && walk(x, z, 0) && !obstruction(x, z, 0) ? 2 : 1
    }
    return paths[k] === 2
  }
  // The name of the street within r of a point, as plan.street gives it.
  // Until the place has given its rule the whole heart is taken for
  // street, so that nothing is built there on a guess.
  function street(x, z, r = 2) {
    if (x > 35 + r || x < -236 - r || z < -254 - r || z > 151 + r) return null
    if (!walk) return inHeart(x, z) ? name : null
    refresh()
    const i0 = floor(x - r - X0), i1 = floor(x + r - X0), j0 = floor(z - r - Z0), j1 = floor(z + r - Z0)
    for (let i = i0; i <= i1; i++)
      for (let j = j0; j <= j1; j++) {
        if (!trodden(i, j)) continue
        // The nearest point of that square metre.
        const u = max(X0 + i, min(x, X0 + i + 1)) - x, v = max(Z0 + j, min(z, Z0 + j + 1)) - z
        if (u * u + v * v <= r * r + 1e-9) return name
      }
    return null
  }
  // What a foot meets on the heart's streets: 'stone', 'dirt' or 'grass',
  // and null off them. The place's ground sheet is painted for the level
  // ground north of the hill; beyond it the streets are taken for paved.
  function footing(x, z) {
    if (!walk || !street(x, z, 0)) return null
    return surface && x > -80 && z > -196 ? surface(x, z) : 'stone'
  }

  return {
    lots,
    // The place's own solid boxes. What a layer builds to stay on this
    // ground is added here before the town opens, marked "set".
    blocks,
    // The doors of the houses that have one, as places/entries.js keeps
    // them: x, z and a at the middle of the front, doorX, windowX, width.
    get doors() {
      return doors?.() ?? []
    },
    // Where water runs in the street: [x, z].
    springs,
    // Whether a point is inside a house or a shop.
    indoors: (x, z) => !!rooms?.(x, z),
    obstruction,
    street,
    footing,
    // (x, z, r) is true where a body of radius r may stand. The place
    // gives this when it is built, so its blocks are all standing, and
    // with it which points are indoors.
    ways(rule, indoors) {
      walk = rule
      rooms = indoors
      paths = new Uint8Array(NX * NZ)
      fit()
    },
    get ready() {
      return !!walk
    },
    plan: {
      ...plan,
      plots: plan.plots.concat(lots),
      obstruction: (x, z, r = 0.28) => plan.obstruction(x, z, r) || obstruction(x, z, r),
      street: (x, z, r = 2) => plan.street(x, z, r) || street(x, z, r),
    },
  }
}

// A layer's context with the heart joined to the survey: one plan, and a
// solid test that counts the heart's houses. Without a heart, unchanged.
export function whole(context) {
  const h = context.heart
  if (!h) return context
  const solid = context.solid
  return { ...context, plan: h.plan, solid: (x, z, r = 0.28) => solid(x, z, r) || !!h.obstruction(x, z, r) }
}
