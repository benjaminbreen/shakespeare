import { Vector3 } from 'three'
// The inner faces of a room, for a camera that stands outside it.
//
// shell = {
//   o, u, v       a point on the ground and the room's two level axes, [x, z]
//   left, right   the faces across u, measured from o
//   back, front   the faces across v
//   floor, top    heights in the world
//   wide          the same six for the whole open space the room is part of,
//                 when a side of it has no wall, as a bay has none to its hall
//   facets        walls at an angle, as half-planes { x, z, w } in world numbers,
//                 positive inside: the canted sides of a bay
//   tall(a, b)    whether something stands at the height of Will's chest at a
//                 point of the room, a along u and b along v, where it is known
// }
//
// A face is the surface seen from inside, or a little within it: the posts
// and panels on a wall must fall on the far side, or they are left standing
// when the wall is not drawn.
export function shell(at, faces) {
  const o = at(0, 0), i = at(1, 0), k = at(0, 1)
  return { o, u: [i[0] - o[0], i[1] - o[1]], v: [k[0] - o[0], k[1] - o[1]], ...faces }
}
// A shop or a house fitted out by interiors.js, whose posts stand the same
// distance from the outside of every house. The sides clear the painted cloths
// and the back what hangs there. The front clears the open door and the sill,
// and the top comes under the beams. A shop's front also clears the case
// behind its window (`front`).
// `solids` are its furniture as [i, k, width, depth, tall].
export const fitted = (at, width, depth, base, solids, front = -0.46) => shell(at, {
  left: 0.4 - width / 2, right: width / 2 - 0.4, back: 0.5 - depth, front, floor: base - 0.02, top: base + 2.59,
  tall: solids && ((a, b) => solids.some(([i, k, w, d, tall]) => tall && Math.abs(a - i) < w / 2 && Math.abs(b - k) < d / 2)),
})
const level = (x, z) => [x, z]
export const plain = (x, z, X, Z, floor, top) => shell(level, { left: x, right: X, back: z, front: Z, floor, top })

// Half-planes for a run of wall through these points, going round the room.
// The masonry and its mullions stand out nearly half a metre within the line.
function angled(points) {
  const n = points.length, x = points.reduce((s, p) => s + p[0], 0) / n, z = points.reduce((s, p) => s + p[1], 0) / n
  return points.slice(1).map((q, i) => {
    const p = points[i], l = Math.hypot(q[0] - p[0], q[1] - p[1])
    let a = (p[1] - q[1]) / l, b = (q[0] - p[0]) / l
    if (a * (x - p[0]) + b * (z - p[1]) < 0) [a, b] = [-a, -b]
    return { x: a, y: 0, z: b, w: -(a * p[0] + b * p[1]) - 0.46 }
  })
}

// A room of one of the great houses (src/houses/plan.js). Its box runs to the
// middle of each wall, so look for the face among the walls themselves.
export function chamberOf(house, q) {
  if (q.outside || q.open) return null
  if (q.key === 'stair') return house.well
  if (q.shell) return q.shell
  // Hangings, panels and the stone round a door stand out this far.
  const eye = q.floor + 1.2, trim = 0.24
  const face = (from, to, side) => {
    const [a, A, c, C] = from === 'x' ? ['x', 'X', 'z', 'Z'] : ['z', 'Z', 'x', 'X']
    let found = q[to]
    for (const b of house.walls) {
      if (b.kind !== 'wall' || b.y > eye || b.Y < eye + 0.4 || b[A] - b[a] > 0.8) continue
      if (Math.min(b[C], q[C]) - Math.max(b[c], q[c]) < 0.4) continue
      const inner = side > 0 ? b[A] : b[a]
      if (Math.abs(inner - q[to]) > 0.62) continue
      found = side > 0 ? Math.max(found, inner) : Math.min(found, inner)
    }
    return found + side * trim
  }
  const s = plain(face('x', 'x', 1), face('z', 'z', 1), face('x', 'X', -1), face('z', 'Z', -1), q.floor - 0.03, q.ceiling + 0.04)
  const stood = house.walls.filter((b) => b.kind !== 'wall' && b.kind !== 'door' && b.y < eye + 0.4 && b.Y > eye && b.X > s.left && b.x < s.right && b.Z > s.back && b.z < s.front)
  s.tall = (x, z) => stood.some((b) => !b.off && x > b.x && x < b.X && z > b.z && z < b.Z)
  if (q.sides) s.facets = angled(q.sides)
  const p = q.joins
  if (p) {
    const inside = (x, z) => x > p.x && x < p.X && z > p.z && z < p.Z
    const x = (q.x + q.X) / 2, z = (q.z + q.Z) / 2
    const all = chamberOf(house, p)
    s.wide = {
      left: Math.min(s.left, all.left), right: Math.max(s.right, all.right),
      back: Math.min(s.back, all.back), front: Math.max(s.front, all.front),
      floor: Math.min(s.floor, all.floor), top: Math.max(s.top, all.top),
    }
    // A side that opens into the other room has no wall to pass.
    if (inside(q.x, z)) s.left = -Infinity
    if (inside(q.X, z)) s.right = Infinity
    if (inside(x, q.z)) s.back = -Infinity
    if (inside(x, q.Z)) s.front = Infinity
  }
  return (q.shell = s)
}

// What stands at chest height in a furnished room: a press, a ladder, the
// hangings of a bed. Read once from the room's own meshes, on a grid.
export function tallIn(s, group) {
  const step = 0.12, low = s.floor + 1.05, high = s.floor + 1.85
  const wide = Math.ceil((s.right - s.left) / step), deep = Math.ceil((s.front - s.back) / step)
  if (!(wide > 0 && deep > 0 && wide * deep < 60000)) return () => false
  const cells = new Uint8Array(wide * deep)
  const v = [new Vector3(), new Vector3(), new Vector3()], p = new Vector3()
  const note = ({ x, y, z }) => {
    if (y < low || y > high) return
    const dx = x - s.o[0], dz = z - s.o[1]
    const i = Math.floor((dx * s.u[0] + dz * s.u[1] - s.left) / step), j = Math.floor((dx * s.v[0] + dz * s.v[1] - s.back) / step)
    if (i >= 0 && j >= 0 && i < wide && j < deep) cells[j * wide + i] = 1
  }
  group.updateWorldMatrix(true, true)
  group.traverse((o) => {
    const at = o.isMesh && !o.isInstancedMesh && !o.material.transparent && o.geometry.attributes.position
    if (!at) return
    const index = o.geometry.index, count = index ? index.count : at.count
    for (let k = 0; k + 2 < count; k += 3) {
      for (let n = 0; n < 3; n++) v[n].fromBufferAttribute(at, index ? index.getX(k + n) : k + n).applyMatrix4(o.matrixWorld)
      const [a, b, c] = v
      if (Math.min(a.y, b.y, c.y) > high || Math.max(a.y, b.y, c.y) < low) continue
      const n = Math.min(40, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / step))
      for (let i = 0; i <= n; i++)
        for (let j = 0; j <= n - i; j++) note(p.copy(a).multiplyScalar(n - i - j).addScaledVector(b, i).addScaledVector(c, j).divideScalar(n || 1))
    }
  })
  return (a, b) => {
    const i = Math.floor((a - s.left) / step), j = Math.floor((b - s.back) / step)
    return i >= 0 && j >= 0 && i < wide && j < deep && !!cells[j * wide + i]
  }
}
