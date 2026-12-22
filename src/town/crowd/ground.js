// The ground a crowd walks on, worked out as it is needed and kept.
//
// `open(x, z)` is the place's own rule for where a body may stand. Its
// answers are kept for half-metre cells, in tiles that are asked again
// after a while, since stalls go up, carts stop and doors open. Over the
// cells lies a net of points, one to each eight-metre square that has any
// room, set where there is most room, with links to the points beside it
// that can be walked to. A crowd finds its way along the net, so any
// ground at all can hold one: a street, a market, a churchyard, a bridge.
const { abs, ceil, floor, hypot, min } = Math
const side = 32, tileSize = side / 2
export const square = 8
// Seconds a tile's answers stand, near Will and farther off.
const lasting = [5, 18]

// Offsets of a metre grid by distance, for measuring the room at a point.
const rings = []
for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) {
  const d = hypot(i, j)
  if (d && d <= 5) rings.push([i, j, d])
}
rings.sort((a, b) => a[2] - b[2])

export function ground({ open, busy }) {
  const tiles = new Map(), squares = new Map()
  let now = 0, midX = 0, midZ = 0
  function clear(x, z) {
    const i = floor(2 * x), j = floor(2 * z)
    const key = (i >> 5) * 131072 + (j >> 5)
    let tile = tiles.get(key)
    if (!tile) tiles.set(key, (tile = { cells: new Uint8Array(side * side), until: now + lasting[0] }))
    else if (tile.until < now) {
      tile.cells.fill(0)
      tile.until = now + lasting[abs(x - midX) + abs(z - midZ) < 45 ? 0 : 1] + (key & 3)
    }
    const k = (i & 31) * side + (j & 31)
    if (!tile.cells[k]) tile.cells[k] = open((i + 0.5) / 2, (j + 0.5) / 2) ? 1 : 2
    return tile.cells[k] === 1
  }
  function line(ax, az, bx, bz) {
    const d = hypot(bx - ax, bz - az), n = ceil(d / 0.42)
    for (let i = 1; i <= n; i++) if (!clear(ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n)) return false
    return true
  }
  // The point of one square, or null where there is no room or no reason
  // to be there. `room` is how far it is to the nearest wall, up to five
  // metres, and `area` the square metres of the square that can be stood on.
  function at(i, j) {
    const key = i * 65536 + j
    let p = squares.get(key)
    if (p !== undefined) return p
    p = null
    const x0 = i * square, z0 = j * square
    let some = false
    for (let k = 0; k < 9 && !some; k++) some = busy(x0 + 1 + 3 * (k % 3), z0 + 1 + 3 * floor(k / 3)) > 0
    if (some) {
      let best = -Infinity, area = 0, total = 0
      for (let u = 0; u < square; u++) for (let v = 0; v < square; v++) {
        const x = x0 + u + 0.25, z = z0 + v + 0.25
        if (!clear(x, z)) continue
        const people = busy(x, z)
        if (!people) continue
        area++
        total += people
        let room = 5
        for (const [a, b, d] of rings) if (!clear(x + a, z + b)) {
          room = d
          break
        }
        const score = min(room, 4.2) - 0.16 * hypot(u - 3.5, v - 3.5)
        if (score > best) {
          best = score
          p ??= { i, j, links: null, have: 0, want: 0 }
          p.x = x
          p.z = z
          p.room = room
        }
      }
      if (p) {
        p.area = area
        p.people = total / 100
        p.busy = total / area
      }
    }
    squares.set(key, p)
    return p
  }
  // The points that can be walked to from here.
  function links(p) {
    if (p.links) return p.links
    const near = []
    const add = (q) => {
      if (!q || near.some((l) => l.to === q) || !line(p.x, p.z, q.x, q.z)) return
      const d = hypot(q.x - p.x, q.z - p.z)
      if (d > 0.5) near.push({ to: q, d, x: (q.x - p.x) / d, z: (q.z - p.z) / d })
    }
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (a || b) add(at(p.i + a, p.j + b))
    // A narrow or crooked way may miss the squares beside it.
    if (near.length < 2)
      for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (a * a > 1 || b * b > 1) add(at(p.i + a, p.j + b))
    p.links = near
    return near
  }
  return {
    clear, line, at, links,
    get made() {
      return squares.size
    },
    known: (i, j) => squares.has(i * 65536 + j),
    // The clock, for how old an answer is, and where Will is.
    tick(t, x, z) {
      now = t
      midX = x
      midZ = z
    },
    // Something has been put here since: read the ground about it again.
    stale(x, z) {
      const tile = tiles.get((floor(2 * x) >> 5) * 131072 + (floor(2 * z) >> 5))
      if (tile) tile.until = -1
    },
    // The hour has changed what stands in the street.
    forget() {
      tiles.clear()
      squares.clear()
    },
    size: () => tiles.size,
  }
}
