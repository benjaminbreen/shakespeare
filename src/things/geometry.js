// A movable piece can share a draw call with a whole building. Keep its
// original vertex ranges, so each move is exact and uploads only those
// ranges. The pivot is the lowest point of the rim as it rocks.
import { Matrix4, Quaternion, Vector3 } from 'three'
import { read, changed } from '../world/pack.js'

const up = new Vector3(0, 1, 0), v = new Vector3(), pivot = new Vector3(), shift = new Vector3()
const spin = new Quaternion(), rotation = new Quaternion(), mat = new Matrix4()

export function objectGeometry(parts, x, z, y = 0) {
  const ranges = parts.map(({ geo, start, end }) => {
    const { position, normal } = geo.attributes
    const p = read(position, start, end - start)
    const n = read(normal, start, end - start)
    for (let i = 0; i < p.length; i += 3) {
      p[i] -= x
      p[i + 1] -= y
      p[i + 2] -= z
    }
    return { start, p, n, position, normal }
  })
  let px = x, pz = z, py = y, lx = 0, lz = 0, angle = 0
  return function draw(X, Z, leanX = 0, leanZ = 0, yaw = 0, Y = y) {
    const turned = lx !== leanX || lz !== leanZ || angle !== yaw
    if (!turned && px === X && pz === Z && py === Y) return
    px = X
    pz = Z
    py = Y
    lx = leanX
    lz = leanZ
    angle = yaw
    spin.setFromAxisAngle(up, yaw)
    rotation.copy(spin)
    shift.set(X, Y, Z)
    const lean = Math.hypot(leanX, leanZ)
    if (lean) {
      rotation.setFromAxisAngle(v.set(leanZ / lean, 0, -leanX / lean), lean).multiply(spin)
      const e = mat.makeRotationFromQuaternion(rotation).elements
      let low = Infinity
      for (const { p } of ranges) for (let i = 0; i < p.length; i += 3) {
        const bottom = e[1] * p[i] + e[5] * p[i + 1] + e[9] * p[i + 2]
        if (bottom < low) {
          low = bottom
          pivot.fromArray(p, i)
        }
      }
      shift.add(v.copy(pivot).applyQuaternion(spin)).sub(pivot.applyQuaternion(rotation))
    }
    for (const { start, p, n, position, normal } of ranges) {
      for (let i = 0, j = start; i < p.length; i += 3, j++) {
        v.fromArray(p, i).applyQuaternion(rotation).add(shift)
        position.setXYZ(j, v.x, v.y, v.z)
        if (turned) {
          v.fromArray(n, i).applyQuaternion(rotation)
          normal.setXYZ(j, v.x, v.y, v.z)
        }
      }
      changed(position, start, p.length / 3)
      if (turned) changed(normal, start, p.length / 3)
    }
  }
}
