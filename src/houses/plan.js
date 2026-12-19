// Storeys have independent floors and obstacles. Walking remembers the last
// supporting surface. Looking up a room for a lamp or the camera never moves Will.
const { abs, min, max } = Math
const inside = (b, x, z, r = 0) => x >= b.x - r && x <= b.X + r && z >= b.z - r && z <= b.Z + r

// Clip an eye-to-eye segment to a solid. Clothes, door leaves and masonry
// all stop the eye, but each carries a different amount of the voice.
function intersects(a, b, wall) {
  let lo = 0,
    hi = 1
  for (const axis of ['x', 'z', 'y']) {
    const from = a[axis],
      d = b[axis] - from
    const left = wall[axis] - from,
      right = wall[axis.toUpperCase()] - from
    if (abs(d) < 1e-7) {
      if (left > 0 || right < 0) return false
      continue
    }
    lo = max(lo, (d > 0 ? left : right) / d)
    hi = min(hi, (d > 0 ? right : left) / d)
    if (lo > hi) return false
  }
  return true
}

export function housePlan() {
  const rooms = [],
    stairs = [],
    walls = []
  const house = {
    rooms,
    stairs,
    walls,
    anchors: {},
    level: 0,
    message: '',
    progress: 0,
    box(x, z, w, d, y = 0, Y = 20, kind = 'wall') {
      const b = { x: x - w / 2, X: x + w / 2, y, Y, z: z - d / 2, Z: z + d / 2, kind }
      walls.push(b)
      return b
    },
    room(key, name, x, z, X, Z, floor = 0.04, ceiling = 4) {
      const q = { key, name, x, z, X, Z, floor, ceiling, outside: key === 'kitchen-court' }
      rooms.push(q)
      return q
    },
    stair(x, z, y, X, Z, Y, width) {
      const dx = X - x,
        dz = Z - z,
        len = dx * dx + dz * dz
      stairs.push((u, v) => {
        const t = ((u - x) * dx + (v - z) * dz) / len
        if (t < 0 || t > 1 || abs((u - x) * dz - (v - z) * dx) > (width * Math.sqrt(len)) / 2) return
        const floor = y + t * (Y - y)
        return { key: 'stair', name: 'Stairs', floor, ceiling: floor + 3.18 }
      })
    },
    roomAt(x, z) {
      for (const stair of stairs) {
        const q = stair(x, z)
        if (q) return q
      }
      let found,
        diff = Infinity
      for (const q of rooms) {
        if (!inside(q, x, z)) continue
        const d = abs(house.level - q.floor)
        if (d < diff) {
          found = q
          diff = d
        }
      }
      // Bridge the depth of an upper door reveal between adjacent rooms.
      if (house.level > 0.4 && diff > 0.4) {
        for (const q of rooms) if (abs(q.floor - house.level) < 0.36 && inside(q, x, z, 0.28)) return q
      }
      return found
    },
    permits(x, z, r) {
      const y = house.roomAt(x, z)?.floor ?? 0.001
      if (abs(y - house.level) > 0.38) return false
      for (const b of walls)
        if (!b.off && b.y < y + 1.74 && b.Y > y + 0.13 && inside(b, x, z, r)) return false
      return true
    },
    screens(e) {
      for (const b of walls)
        if (!b.off && e.y >= b.y - 0.08 && e.y <= b.Y + 0.08 && inside(b, e.x, e.z, 0.11)) return true
      for (const q of rooms)
        if (q.floor > 0.5 && abs(e.y - q.floor) < 0.22 && inside(q, e.x, e.z)) return true
      return false
    },
    perception(a, b) {
      let sight = true,
        sound = 'clear'
      for (const q of rooms) {
        if (q.floor <= min(a.y, b.y) || q.floor >= max(a.y, b.y)) continue
        const t = (q.floor - a.y) / (b.y - a.y)
        if (inside(q, a.x + t * (b.x - a.x), a.z + t * (b.z - a.z))) return { sight: false, sound: 'none' }
      }
      for (const w of walls) {
        if (w.off || !intersects(a, b, w)) continue
        sight = false
        if (w.kind === 'door') sound = 'muffled'
        else if (w.kind !== 'cloth' && w.kind !== 'furniture') return { sight, sound: 'none' }
      }
      return { sight, sound }
    },
  }
  return house
}
