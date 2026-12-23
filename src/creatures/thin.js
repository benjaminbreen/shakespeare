// What a herd draws of each of its animals. A herd is one mesh, so without
// this every animal in it would be drawn whole, near or far, hidden or not.
// Here the list of triangles is made up afresh as Will moves about: the near
// ones whole, the far ones with their corners gathered into fewer, and
// nothing of those that are hidden or too small to see. The corners
// themselves are never copied.
import * as T from 'three'

const { max, min, abs, hypot, floor } = Math

// Distances and the size of the gathered corners go by the length of the
// animal: at 14 lengths off, where the gathered ones take over, a corner
// moves by two pixels at the most.
const FAR = 14
const GONE = 120
const CELL = 0.065

// The triangles from `from` to `to` in `full`, with all the corners that lie
// in one small cube, on one bone, near in colour and facing the same way, made
// one. Without the facing, the two sides of a leg would meet and it would go.
function gather(geometry, full, from, to, cell) {
  const { position, normal, color, skinIndex, skinWeight } = geometry.attributes
  const cells = new Map(), of = new Map(), sums = []
  for (let i = from; i < to; i++) {
    const v = full[i]
    if (of.has(v)) continue
    let most = 0
    for (let k = 1; k < 4; k++) if (skinWeight.getComponent(v, k) > skinWeight.getComponent(v, most)) most = k
    const x = position.getX(v), y = position.getY(v), z = position.getZ(v)
    const shade = floor(color.getX(v) * 2.5) * 9 + floor(color.getY(v) * 2.5) * 3 + floor(color.getZ(v) * 2.5)
    const a = normal.getX(v), b = normal.getY(v), c = normal.getZ(v), side = max(abs(a), abs(b), abs(c))
    const facing = side === abs(a) ? (a > 0 ? 0 : 1) : side === abs(b) ? (b > 0 ? 2 : 3) : c > 0 ? 4 : 5
    const key = `${facing},${floor(x / cell)},${floor(y / cell)},${floor(z / cell)},${skinIndex.getComponent(v, most)},${shade}`
    let at = cells.get(key)
    if (at === undefined) {
      cells.set(key, (at = sums.length))
      sums.push([0, 0, 0, 0, -1, Infinity])
    }
    const s = sums[at]
    s[0] += x
    s[1] += y
    s[2] += z
    s[3]++
    of.set(v, at)
  }
  // The corner nearest the middle of each cube stands for all of them.
  for (const [v, c] of of) {
    const s = sums[c]
    const d = hypot(position.getX(v) - s[0] / s[3], position.getY(v) - s[1] / s[3], position.getZ(v) - s[2] / s[3])
    if (d < s[5]) {
      s[5] = d
      s[4] = v
    }
  }
  const out = [], seen = new Set()
  for (let i = from; i < to; i += 3) {
    const a = of.get(full[i]), b = of.get(full[i + 1]), c = of.get(full[i + 2])
    if (a === b || b === c || a === c) continue
    const low = min(a, b, c)
    const key = low === a ? `${a},${b},${c}` : low === b ? `${b},${c},${a}` : `${c},${a},${b}`
    if (seen.has(key)) continue
    seen.add(key)
    out.push(sums[a][4], sums[b][4], sums[c][4])
  }
  return new full.constructor(out)
}

// `bodies` are { root, from }, in the order they were built. Returns
// near(x, z), to be called as Will moves.
export function thinning(mesh, top, bodies) {
  const { geometry } = mesh
  const full = geometry.index.array.slice()
  const list = geometry.index
  list.setUsage(T.DynamicDrawUsage)
  const { position } = geometry.attributes
  // The bones of each animal: they are bound one animal after another.
  const { skeleton } = mesh
  const owner = skeleton.bones.map((bone) => {
    let b = bone
    while (b.parent && b.parent.parent !== mesh) b = b.parent
    return b
  })
  const moved = new T.Matrix4()
  // As three.js has it, but for the animals that are drawn.
  skeleton.update = () => {
    const { bones, boneInverses, boneMatrices } = skeleton
    for (const b of bodies) {
      if (!b.level) continue
      for (const i of b.bones) moved.multiplyMatrices(bones[i].matrixWorld, boneInverses[i]).toArray(boneMatrices, i * 16)
    }
    if (skeleton.boneTexture) skeleton.boneTexture.needsUpdate = true
  }
  const box = new T.Box3(), p = new T.Vector3(), size = new T.Vector3()
  bodies.forEach((b, i) => {
    b.to = bodies[i + 1]?.from ?? full.length
    box.makeEmpty()
    for (let k = b.from; k < b.to; k++) box.expandByPoint(p.fromBufferAttribute(position, full[k]))
    b.long = b.to > b.from ? box.getSize(size).length() : 0
    b.level = 1
    b.bones = owner.flatMap((o, k) => (o === b.root ? [k] : []))
  })
  return function near(x, z) {
    let changed = false, made = false
    for (const b of bodies) {
      const { root, long } = b
      const d = hypot(root.position.x - x, root.position.z - z) / max(0.01, long * root.scale.x)
      // 0 not drawn, 1 whole, 2 gathered. A little give at each border, so
      // that an animal standing on one does not change to and fro.
      // `out`: another stands in for it (src/ideas/stages/understudy.js).
      let level = root.userData.out || root.scale.x < 1e-3 || d > GONE * (b.level ? 1.05 : 0.95) ? 0 : d > FAR * (b.level === 2 ? 0.9 : 1.1) ? 2 : 1
      if (level === 2 && !b.few) {
        // One in a frame, so that no frame is held up.
        if (made) level = 1
        else {
          b.few = gather(geometry, full, b.from, b.to, long * CELL)
          made = true
        }
      }
      if (level !== b.level) {
        // A hidden animal is taken out of the scene's sums as well.
        if (!level) root.removeFromParent()
        else if (!b.level) top.add(root)
        b.level = level
        changed = true
      }
    }
    if (!changed) return
    let n = 0
    for (const b of bodies) {
      if (!b.level) continue
      const part = b.level === 2 ? b.few : full.subarray(b.from, b.to)
      list.array.set(part, n)
      n += part.length
    }
    geometry.setDrawRange(0, n)
    list.clearUpdateRanges()
    list.addUpdateRange(0, n)
    list.needsUpdate = true
  }
}
