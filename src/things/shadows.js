import { Matrix4 } from 'three'
import { contact } from '../inn.js'

// The soft shade under the whole piece and the tighter shadows at its
// feet share a single instanced plane. Offsets are in the object's frame.
export function floorShadows(parent, name, patterns) {
  const count = patterns.reduce((n, parts) => n + parts.length, 0)
  const batch = contact(parent, 1, 1, 0, count)
  batch.name = name
  const base = new Matrix4(), tilt = new Matrix4(), result = new Matrix4()
  let next = 0
  return patterns.map(parts => {
    const first = next
    next += parts.length
    const local = parts.map(([x, z, w, d = w]) => new Matrix4().makeScale(w, 1, d).setPosition(x, 0, z))
    return (x, y, z, angle, slope) => {
      base.makeRotationY(angle)
      if (slope) base.premultiply(tilt.makeRotationFromQuaternion(slope))
      base.setPosition(x, y, z)
      for (let i = 0; i < local.length; i++) batch.setMatrixAt(first + i, result.multiplyMatrices(base, local[i]))
      batch.instanceMatrix.needsUpdate = true
      batch.boundingSphere = null
    }
  })
}

export function fourFeet(width, depth, x, z, size) {
  return [[0, 0, width, depth], [x, z, size], [x, -z, size], [-x, z, size], [-x, -z, size]]
}
