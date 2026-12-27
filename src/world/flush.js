// Faces that lie flush with each other flicker.
//
// A town is built of boxes, flat faces and round ends, and many of them meet in
// one plane: a post as thick as the rail it crosses, a kerb level with the
// paving, a lead roof level with the top of its tower. Which of the two is in
// front is then left to rounding, and changes with every step the player takes.
//
// So before a batch is made into a mesh, each pair of flat faces that lie in one
// plane and overlap is found, and one of them is moved out until there is `gap`
// between them. Where one is already a little in front it
// stays in front. Otherwise the smaller goes over the larger. A side of a box or
// the end of a drum takes the edges round it along, so that no crack opens.
//
// How wide the gap must be was measured against two walls in the game: 0.4 mm
// holds at 30 m, and at 90 m seen along the wall it takes over 1 mm.

// What lies flat on purpose, and has an offset or a shader of its own. A film
// that is seen through is left where it is too, by its material.
const films = new Set(['scatter', 'contactShade', 'flame', 'blaze'])
// Too small to be seen to flicker, in square metres.
const LEAST = 5e-5
// The most faces taken at once. It is as many as the sorting key has room for.
const MOST = 1 << 18
// How many gaps a face may be moved.
const FAR = 6
// Room for a city: 1.6 km either way, in tenths of a millimetre.
const NORMALS = 1 << 10, STEPS = 1 << 25

// For each face: how far out it lies and is to lie, its size, where its corners
// begin in its bin and how many they are, whether it is part of a solid, which way
// it looks (1 or -1 along the axis of its plane), which way it is to move, and
// four points in order round it.
let room = 0, depth, out, area, solid, side, aim, first, count, ring, low, high, keys
const bin = []
function grow(n) {
  if (n <= room) return
  const size = Math.min(MOST, Math.max(4096, n, room * 2))
  const more = (Kind, was, k = 1) => {
    const now = new Kind(size * k)
    if (was) now.set(was)
    return now
  }
  depth = more(Float64Array, depth)
  out = more(Float64Array, out)
  area = more(Float64Array, area)
  solid = more(Uint8Array, solid)
  side = more(Int8Array, side)
  aim = more(Int8Array, aim)
  first = more(Uint32Array, first)
  count = more(Uint8Array, count)
  ring = more(Float64Array, ring, 12)
  low = more(Float64Array, low, 3)
  high = more(Float64Array, high, 3)
  keys = more(Float64Array, keys)
  room = size
}

// The corners of a face in order round it, against the clock as it is seen.
const LOOP = [[0, 3, 6, 9], [0, 6, 9, 3]]

// Do two faces of one plane share more than a sliver?
function meet(a, b) {
  const x = a * 3, y = b * 3
  if (low[x] > high[y] || low[y] > high[x] || low[x + 1] > high[y + 1] || low[y + 1] > high[x + 1] || low[x + 2] > high[y + 2] || low[y + 2] > high[x + 2]) return false
  const A = bin[a].norm, B = bin[b].norm, p = first[a] * 3, q = first[b] * 3
  if (Math.abs(A[p] * B[q] + A[p + 1] * B[q + 1] + A[p + 2] * B[q + 2]) < 0.99999) return false
  for (const [i, j] of [[a, b], [b, a]]) {
    const N = bin[i].norm, p = first[i] * 3, c = i * 12, q = j * 12
    for (let k = 0; k < 4; k++) {
      const s = c + 3 * k, e = c + 3 * ((k + 1) & 3)
      const x = ring[e] - ring[s], y = ring[e + 1] - ring[s + 1], z = ring[e + 2] - ring[s + 2]
      // Square to this edge, in the plane, pointing inwards.
      let u = N[p + 1] * z - N[p + 2] * y, v = N[p + 2] * x - N[p] * z, w = N[p] * y - N[p + 1] * x
      const l = Math.hypot(u, v, w)
      if (l < 1e-9) continue
      const o = ring[s] * u + ring[s + 1] * v + ring[s + 2] * w + 0.001 * l
      let inside = false
      for (let m = 0; m < 12 && !inside; m += 3) inside = ring[q + m] * u + ring[q + m + 1] * v + ring[q + m + 2] * w > o
      if (!inside) return false
    }
  }
  return true
}

// Which faces of a run lie beside a given one. They are listed by place along the
// run's longer way, in short lengths, so that a long wall of small pieces does not
// have each compared with all. A short run is not worth the sorting. A face as long as many lengths is beside them all.
function places(run) {
  const all = []
  if (run.length < 60) return { add: (i) => all.push(i), beside: () => all }
  let axis = 0, from = 0, long = 0
  for (let m = 0; m < 3; m++) {
    let a = Infinity, b = -Infinity
    for (const i of run) (a = Math.min(a, low[i * 3 + m])), (b = Math.max(b, high[i * 3 + m]))
    if (b - a > long) (axis = m), (from = a), (long = b - a)
  }
  const step = long / Math.min(400, run.length), cells = new Map(), wide = []
  const ends = (i) => [Math.floor((low[i * 3 + axis] - from) / step), Math.floor((high[i * 3 + axis] - from) / step)]
  return {
    add(i) {
      all.push(i)
      const [a, b] = ends(i)
      if (b - a > 12) return wide.push(i)
      for (let c = a; c <= b; c++) cells.has(c) ? cells.get(c).push(i) : cells.set(c, [i])
    },
    beside(i) {
      const [a, b] = ends(i)
      if (b - a > 12) return all
      const list = wide.slice()
      for (let c = a; c <= b; c++) if (cells.has(c)) list.push(...cells.get(c))
      return list
    },
  }
}

// Most walls are drawn from both sides, so a flat face may lie on a larger solid
// with its back to the street. It is then to move the way the solid looks. Two flat
// faces back to back move one way. But a floor stays a floor when a chest stands on
// it, and so does any face with another beside it that looks its own way.
function turn(run, gap) {
  let ways = 0
  for (const i of run) ways |= (aim[i] = side[i]) > 0 ? 1 : 2
  if (ways !== 3) return ways
  const close = gap + 2e-4, near = places(run)
  for (const i of run) near.add(i)
  const free = (i) => !near.beside(i).some((j) => j !== i && side[j] === side[i] && Math.abs(depth[i] - depth[j]) <= close && meet(i, j))
  for (const i of run) {
    if (solid[i]) continue
    for (const j of near.beside(i)) {
      if (side[i] === side[j] || aim[i] === aim[j] || Math.abs(depth[i] - depth[j]) > close || !meet(i, j)) continue
      if (solid[j]) {
        if (area[j] > area[i] * 0.9 && free(i)) aim[i] = side[j]
      } else {
        const back = aim[i] < 0 ? i : j
        if (free(back)) aim[back] = 1
        else if (free(i + j - back)) aim[i + j - back] = -1
      }
    }
  }
  return ways
}

function shift(i, by) {
  const { pos: P, norm: N } = bin[i], s = first[i] * 3, own = count[i] * 3
  by *= side[i] * aim[i]
  const x = N[s] * by, y = N[s + 1] * by, z = N[s + 2] * by
  if (!solid[i]) {
    for (let k = s; k < s + own; k += 3) (P[k] += x), (P[k + 1] += y), (P[k + 2] += z)
    return
  }
  // The rest of the box or drum was made just before or after.
  const was = P.slice(s, s + own), near = own === 12 ? 60 : own * 4
  for (let k = Math.max(0, s - near), end = Math.min(P.length, s + own + near); k < end; k += 3)
    for (let c = 0; c < own; c += 3)
      if (Math.abs(P[k] - was[c]) < 1e-9 && Math.abs(P[k + 1] - was[c + 1]) < 1e-9 && Math.abs(P[k + 2] - was[c + 2]) < 1e-9) {
        P[k] += x
        P[k + 1] += y
        P[k + 2] += z
        break
      }
}

// Move apart the faces of one run, all of which are to move the same way.
function part(run, gap) {
  const most = gap * FAR
  let moved = 0
  run.sort((i, j) => Math.round(depth[i] * 1e4) - Math.round(depth[j] * 1e4) || area[j] - area[i])
  const near = places(run)
  for (const i of run) {
    const list = near.beside(i)
    let front = depth[i]
    for (let m = 0; m < list.length; m++) {
      const j = list[m]
      if (out[j] + gap <= front + 1e-7 || depth[j] < depth[i] - gap - most) continue
      // In a row of like pieces that overlap, every other one stays where it is.
      const like = depth[i] - depth[j] < 1e-5 && area[i] > area[j] * 0.7
      if ((like && out[j] >= front + gap - 1e-7) || !meet(i, j)) continue
      front = out[j] + gap
      m = -1
    }
    near.add(i)
    if (front - depth[i] < 1e-7 || front - depth[i] > most) continue
    out[i] = front
    moved++
  }
  return moved
}

function settle(n, gap) {
  const order = keys.subarray(0, n).sort()
  // As far as a face may be moved, and a gap more, so that none is moved level
  // with one it was not compared with.
  const reach = Math.ceil(gap * (FAR + 1) * 1e4)
  let moved = 0
  for (let a = 0; a < n; ) {
    // A run of faces that look one way, each close behind the next.
    let b = a + 1, last = Math.floor(order[a] / MOST)
    for (; b < n; b++) {
      const next = Math.floor(order[b] / MOST)
      if (next - last > reach || Math.floor(next / STEPS) !== Math.floor(last / STEPS)) break
      last = next
    }
    if (b - a > 1) {
      const all = []
      for (let k = a; k < b; k++) all.push(order[k] % MOST)
      const ways = turn(all, gap)
      if (ways & 1) moved += part(ways === 3 ? all.filter((i) => aim[i] > 0) : all, gap)
      if (ways & 2) {
        const back = ways === 3 ? all.filter((i) => aim[i] < 0) : all
        for (const i of back) depth[i] = out[i] = -depth[i]
        moved += part(back, gap)
      }
    }
    a = b
  }
  if (moved) for (let i = 0; i < n; i++) if (out[i] > depth[i]) shift(i, out[i] - depth[i])
  bin.length = 0
  return moved
}

// `bins` are the lists of a Batch (players/geometry.js), by skin. Only what was
// added since the last call is looked at. `mats` are the materials of its own, by
// skin. Returns how many faces were moved.
export function partFlush(bins, gap = 0.001, mats = {}) {
  let n = 0, moved = 0, ox = 0, oy = 0, oz = 0
  // Two faces are near enough to compare when the room round them touches.
  const around = (gap * (FAR + 1)) / 2 + 1e-4
  // Take one face: its first corner and how many it has in `b`. Its four points
  // are in the ring already.
  const take = (b, s, own, whole) => {
    const N = b.norm, p = s * 3, r = n * 12, k = n * 3
    const nx = N[p], ny = N[p + 1], nz = N[p + 2]
    const ax = ring[r + 6] - ring[r], ay = ring[r + 7] - ring[r + 1], az = ring[r + 8] - ring[r + 2]
    const bx = ring[r + 9] - ring[r + 3], by = ring[r + 10] - ring[r + 4], bz = ring[r + 11] - ring[r + 5]
    const size = ((ay * bz - az * by) * nx + (az * bx - ax * bz) * ny + (ax * by - ay * bx) * nz) / 2
    if (!(size > LEAST)) return
    // A bent face has no one plane.
    if (Math.abs(ax * nx + ay * ny + az * nz) > 1e-4 || Math.abs(bx * nx + by * ny + bz * nz) > 1e-4) return
    if (!n) (ox = ring[r]), (oy = ring[r + 1]), (oz = ring[r + 2])
    // Faces that look opposite ways are listed together.
    let u = Math.round(nx * 500), v = Math.round(ny * 500), w = Math.round(nz * 500)
    const look = u < 0 || (u === 0 && (v < 0 || (v === 0 && w < 0))) ? -1 : 1
    if (look < 0) (u = -u), (v = -v), (w = -w)
    const d = look * ((ring[r] - ox) * nx + (ring[r + 1] - oy) * ny + (ring[r + 2] - oz) * nz)
    const step = Math.round(d * 1e4) + STEPS / 2
    if (step < 0 || step >= STEPS) return
    for (let m = 0; m < 3; m++) {
      const e = ring[r + m], f = ring[r + 3 + m], g = ring[r + 6 + m], h = ring[r + 9 + m]
      low[k + m] = Math.min(e, f, g, h) - around
      high[k + m] = Math.max(e, f, g, h) + around
    }
    const way = (u * 31 + v * 1021 + w * 65537) & (NORMALS - 1)
    depth[n] = out[n] = d
    area[n] = size
    solid[n] = whole ? 1 : 0
    side[n] = look
    first[n] = s
    count[n] = own
    bin[n] = b
    keys[n] = (way * STEPS + step) * MOST + n
    if (++n < MOST) return
    moved += settle(n, gap)
    n = 0
  }
  for (const [name, b] of bins) {
    if (films.has(name) || (mats[name]?.transparent && !mats[name].depthWrite)) continue
    const { index, pos: P, norm: N } = b
    // Lists already joined into one (places/skins.js) have been through here.
    if (!index.push) continue
    let i = b.parted || 0
    b.parted = index.length
    while (i + 5 < index.length) {
      const s = index[i], t = index[i + 1], u = index[i + 2]
      grow(n + 1)
      const flat = t === s + 1 && u === s + 2 && index[i + 3] === s && index[i + 4] === u && index[i + 5] === s + 3
      if (flat || (t === s + 2 && u === s + 1 && index[i + 3] === t && index[i + 4] === s + 3 && index[i + 5] === u)) {
        i += 6
        // The sides of a box are laid out in two rows, other faces as a loop.
        const c = LOOP[flat ? 0 : 1], p = s * 3, r = n * 12
        for (let k = 0; k < 4; k++) for (let m = 0; m < 3; m++) ring[r + 3 * k + m] = P[p + c[k] + m]
        take(b, s, 4, !flat)
        continue
      }
      // The end of a drum: a middle for each slice, then the points of its rim.
      const rim = Math.min(s, t), slices = rim - u
      if (Math.abs(s - t) === 1 && slices > 4 && slices < 65 && index[i + 3 * slices - 1] === u + slices - 1 && index[i + 3 * slices - 3] === s + slices - 1) {
        i += 3 * slices
        // A square within it stands for the round.
        const c = u * 3, e = rim * 3, f = (rim + Math.round(slices / 4)) * 3, r = n * 12
        const nx = N[c], ny = N[c + 1], nz = N[c + 2]
        const ex = P[e] - P[c], ey = P[e + 1] - P[c + 1], ez = P[e + 2] - P[c + 2]
        const fx = P[f] - P[c], fy = P[f + 1] - P[c + 1], fz = P[f + 2] - P[c + 2]
        const way = (ny * ez - nz * ey) * fx + (nz * ex - nx * ez) * fy + (nx * ey - ny * ex) * fz < 0 ? -1 : 1
        for (let k = 0; k < 4; k++) {
          const x = k === 0 || k === 3 ? 0.8 : -0.8, y = k < 2 ? 0.8 * way : -0.8 * way
          ring[r + 3 * k] = P[c] + ex * x + fx * y
          ring[r + 3 * k + 1] = P[c + 1] + ey * x + fy * y
          ring[r + 3 * k + 2] = P[c + 2] + ez * x + fz * y
        }
        take(b, u, 2 * slices + 1, true)
        continue
      }
      i += 3
    }
  }
  return n ? moved + settle(n, gap) : moved
}
