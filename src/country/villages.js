// How a village stands: houses along each of its roads, thick at the middle
// and thin at the ends, with a green, a pond and a church where the roads
// leave most room. Worked out from its place alone, so that it is always the
// same village. No three.js here.
import { lie, beyond, bankside, toss } from './lie.js'
import { placesNear, roadsFrom, stretches, roadOff } from './places.js'

const { ceil, floor, hypot, atan2, max, min, abs, sin, cos, PI, sqrt } = Math

export const spread = 190
const made = new Map()
export function village(p) {
  if (p.gate) return null
  let v = made.get(p.id)
  if (v) return v
  const si = floor(p.x * 3.7), sj = floor(p.z * 3.7)
  let n = 0
  const r = () => toss(si + n * 7, sj - n * 13, 900 + n++)
  const ways = roadsFrom(p).map((road) => {
    const pts = road.a === p ? road.points : road.points.slice().reverse()
    return { road, pts, bearing: atan2(pts[3][0] - pts[0][0], pts[3][1] - pts[0][1]) }
  }).sort((a, b) => a.bearing - b.bearing)
  const near = stretches(p.x - spread, p.z - spread, p.x + spread, p.z + spread, 4)
  const lots = [], solids = [], trees = [], hedges = [], sheds = []
  // The widest angle between two roads holds the green, the pond and church.
  let green = r() * 2 * PI, wide = 2 * PI
  if (ways.length) {
    wide = 0
    ways.forEach((w, i) => {
      const next = ways[(i + 1) % ways.length].bearing + (i === ways.length - 1 ? 2 * PI : 0), gap = next - w.bearing
      if (gap > wide) { wide = gap; green = w.bearing + gap / 2 }
    })
  }
  // A box on the ground: its middle, half sizes and turn.
  const clash = (x, z, a, b, turn, room) => {
    const reach = hypot(a, b)
    for (const q of solids) {
      if (hypot(q.x - x, q.z - z) > reach + hypot(q.a, q.b) + room) continue
      // Compare on the axes of both.
      const s = sin(turn), c = cos(turn), S = sin(q.turn), C = cos(q.turn), dx = q.x - x, dz = q.z - z, k = abs(c * C + s * S), m = abs(s * C - c * S)
      if (abs(dx * c - dz * s) < a + k * q.a + m * q.b + room && abs(dx * s + dz * c) < b + k * q.b + m * q.a + room &&
        abs(dx * C - dz * S) < q.a + k * a + m * b + room && abs(dx * S + dz * C) < q.b + k * b + m * a + room) return true
    }
    return false
  }
  const fits = (x, z, a, b, turn, room, road) => {
    if (clash(x, z, a, b, turn, room)) return false
    const s = sin(turn), c = cos(turn)
    // Look every couple of metres, so that no path slips between.
    const n = ceil(a / 1.2), m = ceil(b / 1.2)
    for (let i = -n; i <= n; i++) for (let j = -m; j <= m; j++) {
      const u = i / n, w = j / m, X = x + u * a * c + w * b * s, Z = z - u * a * s + w * b * c
      if (roadOff(near, X, Z) < road) return false
      if (abs(i) === n && abs(j) === m && (beyond(X, Z) < 4 || bankside(X, Z).off < 7)) return false
    }
    return true
  }
  const put = (x, z, a, b, turn, extra) => {
    const q = { x, z, a, b, turn, top: 6, ...extra }
    solids.push(q)
    return q
  }
  v = { place: p, lots, solids, trees, hedges, sheds, church: null, pond: null, well: null, mill: null, green, ways }
  made.set(p.id, v)

  if (p.size > 1)
    for (const d of [34, 42, 50, 28, 62, 74]) {
      // The altar end looks east (+z). The tower stands at the other.
      const x = p.x + sin(green) * d, z = p.z + cos(green) * d
      if (!fits(x, z, 6.6, 13.5, PI, 3, 2.5)) continue
      v.church = { x, z, turn: PI, w: 12, d: 25, seed: floor(r() * 1e5) }
      put(x, z, 5.6, 12.6, PI, { church: true, top: 14 })
      // The churchyard: a hedge or wall round it, and yews.
      for (const [dx, dz] of [[-10, 6], [10, -8]]) trees.push({ species: 'elm', x: x + dx, z: z + dz, h: 10 + 4 * r(), k: r() })
      break
    }
  for (let i = 0; i < 6 && !v.pond; i++) {
    const d = 15 + 5 * i, x = p.x + sin(green + (i % 2 ? 0.35 : -0.35)) * d, z = p.z + cos(green + (i % 2 ? 0.35 : -0.35)) * d
    if (p.size > 1 && r() < 0.9 && fits(x, z, 6, 6, 0, 1, 1.5)) {
      v.pond = { x, z, r: 4.2 + 1.8 * r() }
      put(x, z, 5.4, 5.4, 0, { pond: true, top: 0 })
    }
  }
  for (let i = 0; i < 8 && !v.well; i++) {
    const t = green + (r() - 0.5) * 2, x = p.x + sin(t) * (7 + i), z = p.z + cos(t) * (7 + i)
    if (fits(x, z, 1, 1, 0, 1.5, 1)) {
      v.well = { x, z, turn: t }
      put(x, z, 0.75, 0.75, 0, { top: 1 })
    }
  }

  const most = [0, 7, 15, 26][p.size], far = [0, 62, 104, 150][p.size]
  // Both sides of every road at once, working outwards.
  const fronts = []
  for (const w of ways) if (!w.road.path) for (const side of [-1, 1]) fronts.push({ w, side, s: 13 + 7 * r() })
  if (!fronts.length) for (const w of ways) for (const side of [-1, 1]) fronts.push({ w, side, s: 13 + 7 * r() })
  const spot = (pts, s) => {
    for (let i = 1; i < pts.length; i++) {
      const [x, z] = pts[i - 1], [X, Z] = pts[i], L = hypot(X - x, Z - z)
      if (s <= L) return [x + ((X - x) * s) / L, z + ((Z - z) * s) / L, (X - x) / L, (Z - z) / L]
      s -= L
    }
    return null
  }
  while (fronts.length && lots.length < most) {
    fronts.sort((a, b) => a.s - b.s)
    const f = fronts[0]
    if (f.s > far) break
    const inn = p.size > 1 && !lots.some((l) => l.inn) && lots.length > 1
    const width = inn ? 11 + 2 * r() : 5.6 + 5.4 * r() ** 1.4, depth = inn ? 7 : 5 + 1.6 * r(), high = p.size === 3 && f.s < 70 ? r() < 0.75 : r() < 0.34
    const levels = inn || high ? 2 : 1, at = spot(f.w.pts, f.s + width / 2)
    if (!at) { fronts.shift(); continue }
    const [x, z, dx, dz] = at, set = f.w.road.width / 2 + (inn ? 2.4 : 2 + 4.2 * r() ** 2)
    // The front looks at the road.
    const fx = x - dz * f.side * set, fz = z + dx * f.side * set, turn = atan2(dz * f.side, -dx * f.side)
    const cx = fx - sin(turn) * depth / 2, cz = fz - cos(turn) * depth / 2
    if (fits(cx, cz, width / 2, depth / 2, turn, 1.1, 0.9)) {
      const lot = { x: fx, z: fz, a: turn, width, depth, levels, inn, seed: floor(r() * 2 ** 30) }
      lots.push(lot)
      put(cx, cz, width / 2, depth / 2, turn, { top: levels * 2.7 + 2 })
      // A garden behind with fruit trees, and at a farm a barn across it.
      const back = (u, w) => [fx - sin(turn) * (depth + w) + cos(turn) * u, fz - cos(turn) * (depth + w) - sin(turn) * u]
      if (r() < 0.34) {
        const [bx, bz] = back((r() - 0.5) * 8, 10 + 4 * r()), t = turn + (r() < 0.5 ? 0 : PI / 2), w = 9 + 4 * r()
        if (fits(bx, bz, w / 2, 3.1, t, 1, 1)) {
          sheds.push({ x: bx, z: bz, a: t, w, d: 6, h: 3.1, thatch: r() < 0.75, big: true })
          put(bx, bz, w / 2, 3, t, { top: 5 })
        }
      } else for (let k = 0; k < 3; k++) {
        const [tx, tz] = back((k - 1) * 4.5 + r() * 2, 6 + 7 * r())
        if (r() < 0.6 && !clash(tx, tz, 0.5, 0.5, 0, 1.6)) trees.push({ species: 'apple', x: tx, z: tz, h: 3.6 + 1.6 * r(), k: r() })
      }
      const rim = 15 + 3 * r()
      for (let u = -width / 2 - 1; u < width / 2 + 2; u += 3.2) {
        const [hx, hz] = back(u, rim)
        hedges.push({ x: hx, z: hz, turn: turn + PI / 2, h: 1.6 + 0.4 * r(), tone: r(), form: r() })
      }
    }
    f.s += width + (r() < 0.42 ? 1.4 : 4 + 15 * r() * (0.4 + f.s / far))
  }
  // A great tree on the green.
  for (let i = 0; i < 5; i++) {
    const t = green + (r() - 0.5) * 1.8, d = 14 + 22 * r(), x = p.x + sin(t) * d, z = p.z + cos(t) * d
    if (!clash(x, z, 1, 1, 0, 3.2) && roadOff(near, x, z) > 2.5) trees.push({ species: i ? ['ash', 'elm', 'oak', 'willow'][i - 1] : 'elm', x, z, h: 11 + 5 * r(), k: r() })
    if (i && r() < 0.4) break
  }
  // A mill on the best rise near by.
  if (p.size > 1 && r() < 0.5) {
    let best = -1e9
    for (let i = 0; i < 14; i++) {
      const t = r() * 2 * PI, d = 118 + 62 * r(), x = p.x + sin(t) * d, z = p.z + cos(t) * d, y = lie(x, z)
      if (y > best && y > -9 && beyond(x, z) > 40 && bankside(x, z).off > 40 && roadOff(near, x, z) > 11) {
        best = y
        v.mill = { x, z, turn: -0.9 + 0.5 * r(), phase: r() * 6 }
      }
    }
    if (v.mill) put(v.mill.x, v.mill.z, 1.9, 1.9, 0, { top: 4 })
  }
  // Drop what fell on a road or a house.
  for (const list of [trees, hedges])
    for (let i = list.length - 1; i >= 0; i--) if (roadOff(near, list[i].x, list[i].z) < 1.8 || beyond(list[i].x, list[i].z) < 4 || (list === hedges && clash(list[i].x, list[i].z, 1.2, 1.2, 0, 0.4))) list.splice(i, 1)
  return v
}
// Whether a round body stands clear of a village's walls.
export function within(q, x, z, r) {
  const dx = x - q.x, dz = z - q.z, s = sin(q.turn), c = cos(q.turn)
  return abs(dx * c - dz * s) < q.a + r && abs(dx * s + dz * c) < q.b + r
}

// ---- The ponds, which lie in hollows of the ground (ground.js).

const basins = new Map(), none = []
// The ponds that may touch a square of 64 metres.
function basinsAt(x, z) {
  const i = floor(x / 64), j = floor(z / 64), key = i * 65536 + j
  let list = basins.get(key)
  if (!list) {
    list = none
    for (const p of placesNear(i * 64 + 32, j * 64 + 32, 46 + 60)) {
      const q = !p.gate && village(p).pond
      if (!q) continue
      if (q.y === undefined) {
        q.y = 1e9
        for (let k = 0; k < 16; k++) q.y = min(q.y, lie(q.x + cos(k * PI / 8) * q.r, q.z + sin(k * PI / 8) * q.r))
      }
      list = [...list, q]
    }
    if (basins.size > 4000) basins.clear()
    basins.set(key, list)
  }
  return list
}
// How far a point is beyond a pond's edge, which is not quite round.
const brink = (q, x, z) => {
  const dx = x - q.x, dz = z - q.z, a = Math.atan2(dz, dx)
  return hypot(dx, dz) - q.r * (1 + 0.1 * sin(a * 2 + q.x) + 0.05 * sin(a * 5 + q.z))
}
// The ground with the hollow taken out of it, and how muddy its edge is.
export function dish(x, z, y) {
  for (const q of basinsAt(x, z)) {
    const off = brink(q, x, z)
    if (off > 5.5) continue
    if (off < 0) return q.y - 0.06 - 0.5 * min(1, -off / 2.2)
    const k = min(1, off / 5.5), s = k * k * (3 - 2 * k)
    return (q.y - 0.06 + 0.16 * min(1, off / 1.4)) * (1 - s) + y * s
  }
  return y
}
export function muddy(x, z) {
  let most = 0
  for (const q of basinsAt(x, z)) most = max(most, 1 - max(0, min(1, (brink(q, x, z) - 0.7) / 1.9)))
  return most
}
