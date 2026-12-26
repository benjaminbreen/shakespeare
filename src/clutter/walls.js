// The foot of every wall, for whatever is put against it: the earth banked
// there (footings.js) and the things people leave there (planner.js).
//
// A run is a line of samples along one exposed face of a building, about
// half a metre apart: { x, z, s } with s the distance along it, and for the
// whole run its outward normal (nx, nz) and its direction (tx, tz). A face
// that stands against another house, or inside one, gives none. A run ends
// at a door, a passage or the corner.
//
//   lots      rectangles { x, z, a, b, c, s, rx, rz } as plots.js has them
//   blocks()  the solid boxes of ground built by hand, or null
//   indoors   whether a point there is inside a house
//
// Of a run, q is the wall's own rectangle. q.lot is the lot it came from.
// q.house marks a wall of a house built by hand (a block with parts, or one
// marked room), and q.thin a garden wall or
// a hedge.
const { abs, ceil, floor, max, min, hypot } = Math
const BIN = 8
const key = (i, j) => i * 65536 + j

const box = (b) => ({
  x: (b.x + b.X) / 2, z: (b.z + b.Z) / 2, a: (b.X - b.x) / 2, b: (b.Z - b.z) / 2, c: 1, s: 0,
  rx: (b.X - b.x) / 2, rz: (b.Z - b.z) / 2,
})

export function walls({ lots = [], blocks = null, indoors = null }) {
  let bins = null
  // The survey's houses and great buildings as they are planned, and the
  // blocks of hand-built ground. A house with a door there is a shell with
  // its walls as parts, so its doorway is left open.
  function index() {
    bins = new Map()
    const put = (q) => {
      for (let i = floor((q.x - q.rx) / BIN); i <= floor((q.x + q.rx) / BIN); i++)
        for (let j = floor((q.z - q.rz) / BIN); j <= floor((q.z + q.rz) / BIN); j++) {
          const k = key(i, j)
          if (bins.has(k)) bins.get(k).push(q)
          else bins.set(k, [q])
        }
    }
    for (const q of lots) if (q.rx) put({ x: q.x, z: q.z, a: q.a, b: q.b, c: q.c, s: q.s, rx: q.rx, rz: q.rz, lot: q })
    for (const b of blocks?.() ?? []) {
      if (b.bottom !== undefined || b.top !== undefined || b.booth || b.set) continue
      if (b.parts) b.parts.forEach((p, i) => i !== 5 && p.high && put({ ...box(p), house: b }))
      // Not a tree, a post or a table.
      else if (b.high && max(b.X - b.x, b.Z - b.z) > 1.05) put({ ...box(b), house: b.room ? b : undefined, thin: min(b.X - b.x, b.Z - b.z) < 1.2 })
    }
  }
  const near = (x, z) => bins.get(key(floor(x / BIN), floor(z / BIN))) || []
  function hit(x, z, r, but) {
    for (const q of near(x, z)) {
      if (q === but) continue
      const u = x - q.x, v = z - q.z
      if (abs(u * q.c - v * q.s) < q.a + r && abs(u * q.s + v * q.c) < q.b + r) return q
    }
    return null
  }
  // The outward side of a wall sample is open ground.
  const open = (x, z, nx, nz, q) => {
    const X = x + nx * 0.14, Z = z + nz * 0.14
    return !hit(X, Z, 0.01, q) && !indoors?.(X, Z)
  }
  // Gives null now and then, where a caller with little time may stop.
  function* runs(x0, X0, z0, Z0) {
    if (!bins) index()
    const seen = new Set()
    let n = 0
    for (let i = floor(x0 / BIN); i <= floor(X0 / BIN); i++)
      for (let j = floor(z0 / BIN); j <= floor(Z0 / BIN); j++)
        for (const q of bins.get(key(i, j)) || []) {
          if (seen.has(q)) continue
          seen.add(q)
          if (++n % 12 === 0) yield null
          // Its four faces: the outward normal in the house's own axes, and
          // half the length of the face.
          for (const [nu, nv, out, half] of [[0, 1, q.b, q.a], [0, -1, q.b, q.a], [1, 0, q.a, q.b], [-1, 0, q.a, q.b]]) {
            if (half < 0.3) continue
            const nx = q.c * nu + q.s * nv, nz = -q.s * nu + q.c * nv
            // Along the face, turned a quarter from the normal.
            const tx = nz, tz = -nx
            const steps = ceil((2 * half) / 0.5), step = (2 * half) / steps
            let run = null
            const found = []
            const close = () => {
              if (run && run.at.length > 1) found.push(run)
              run = null
            }
            for (let k = 0; k <= steps; k++) {
              const s = -half + k * step
              const x = q.x + nx * out + tx * s, z = q.z + nz * out + tz * s
              // The corners belong to both faces: look just inside them.
              const e = k === 0 ? 0.05 : k === steps ? -0.05 : 0
              const inside = x >= x0 - 0.5 && x <= X0 + 0.5 && z >= z0 - 0.5 && z <= Z0 + 0.5
              if (!inside || !open(x + tx * e, z + tz * e, nx, nz, q)) {
                close()
                continue
              }
              run ??= { q, nx, nz, tx, tz, front: nv > 0 && !!q.lot, from: k === 0, to: false, at: [] }
              run.at.push({ x, z, s })
              if (k === steps) run.to = true
            }
            close()
            for (const r of found) {
              r.length = hypot(r.at[0].x - r.at.at(-1).x, r.at[0].z - r.at.at(-1).z)
              yield r
            }
          }
        }
  }
  return {
    runs,
    hit: (x, z, r = 0) => {
      if (!bins) index()
      return hit(x, z, r)
    },
    // The place has been built since: read its blocks again.
    refresh() {
      bins = null
    },
  }
}
