// The ground built by hand, as ground.js wants it: made from a place's own
// list of solid blocks, its register of doors and its rule for where a body
// may stand.
//
//   blocks()         the place's solid boxes, still growing as it is built
//   holds(x, z)      whether a point is on this ground
//   doors()          the houses with a door: x, z, a, width, depth, doorX, …
//   walk(x, z)       the place's rule, which need not know of the blocks
//   indoors(x, z)    inside a house or a shop
//   footing(x, z)    'stone', 'dirt' or 'grass'
const { floor, hypot, max } = Math
const BIN = 8
const key = (i, j) => i * 4096 + j

export function byHand({ blocks, holds, doors, walk, indoors, footing, lots = [], ...rest }) {
  const bins = new Map()
  let counted = -1
  // Blocks are added until the place is finished, so they are binned again
  // whenever their number has changed. A lintel bars the way overhead only.
  function refresh() {
    const list = blocks()
    if (counted === list.length) return
    counted = list.length
    bins.clear()
    for (const b of list) {
      if (b.bottom !== undefined) continue
      for (let i = floor(b.x / BIN); i <= floor(b.X / BIN); i++)
        for (let j = floor(b.z / BIN); j <= floor(b.Z / BIN); j++) {
          const k = key(i, j)
          if (bins.has(k)) bins.get(k).push(b)
          else bins.set(k, [b])
        }
    }
  }
  function at(x, z, r, but) {
    refresh()
    const m = max(r, 0)
    for (let i = floor((x - m) / BIN); i <= floor((x + m) / BIN); i++)
      for (let j = floor((z - m) / BIN); j <= floor((z + m) / BIN); j++)
        for (const b of bins.get(key(i, j)) || [])
          if (x > b.x - r && x < b.X + r && z > b.z - r && z < b.Z + r && !but?.(b)) return b
    return null
  }
  // The shells of houses and the great walls, whose faces walls.js has.
  const wall = (b) => !!b.parts || (b.high && !b.set && !b.booth && b.top === undefined && max(b.X - b.x, b.Z - b.z) > 1.05)
  return Object.assign({
    get blocks() { return blocks() },
    holds, doors, indoors, footing, lots,
    solid: (x, z, r = 0.28) => holds(x, z) && !!at(x, z, r),
    low: (x, z, r = 0.28) => holds(x, z) && !!at(x, z, r, wall),
    way: (x, z) => holds(x, z) && walk(x, z) && !at(x, z, 0) && !indoors(x, z),
    // Something low and small, by which people set things down.
    *fittings(x0, X0, z0, Z0) {
      refresh()
      const seen = new Set()
      for (let i = floor(x0 / BIN); i <= floor(X0 / BIN); i++)
        for (let j = floor(z0 / BIN); j <= floor(Z0 / BIN); j++)
          for (const b of bins.get(key(i, j)) || []) {
            if (seen.has(b) || b.parts || b.set) continue
            seen.add(b)
            const x = (b.x + b.X) / 2, z = (b.z + b.Z) / 2, w = b.X - b.x, d = b.Z - b.z
            if (max(w, d) > 5 || x < x0 || x >= X0 || z < z0 || z >= Z0) continue
            yield { x, z, r: hypot(w, d) / 2 }
          }
    },
  }, rest)
}
