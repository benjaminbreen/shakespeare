import * as T from 'three'
import { bladeTrail } from './thames-water.js'
const V = (...v) => new T.Vector3(...v),
  down = V(0, -1, 0)
const bones = (root, key) => {
  const group = []
  root.traverse((n) => {
    if (n.isBone && n.name === key) group.push(n)
  })
  return group
}

// The deck of a wherry is above the waterline. Bring both seated pairs
// of feet up to it, leaving their hips fixed on the thwarts.
export function footrest(person) {
  const legs = bones(person.root, 'Thigh')
  return () => {
    for (const leg of legs) {
      const knee = leg.children[0],
        shoe = knee.children[0]
      const y = leg.parent.position.y - 0.08 - 0.154,
        z = 0.525
      const half = Math.acos(Math.min(1, Math.hypot(z, y) / (2 * (person.L || 0.438))))
      leg.rotation.x = -Math.atan2(z, y) - half
      knee.rotation.x = 2 * half
      shoe.rotation.x = -knee.rotation.x - leg.rotation.x
    }
  }
}
// Solve in the rower's chest coordinates, so the hands follow the oars
// through the drive as well as the recovery.
export function pull(ferryman, blades) {
  const arms = bones(ferryman.root, 'Shoulder')
  const arm = new T.Quaternion(), forearm = new T.Quaternion(), grip = new T.Quaternion()
  const a = 0.309,
    b = 0.254
  return (t, moving) => {
    const phase = t * 2.36
    const pull = Math.sin(phase)
    const water = T.MathUtils.smoothstep(pull, -0.21, 0.39)
    const catchGrip = T.MathUtils.smoothstep(moving, 0.08, 0.97)
    blades[0].parent.updateMatrix()
    for (let i = 0; i < 2; i++) {
      const side = i ? -1 : 1
      const blade = blades[i]
      blade.rotation.set(
        // Square the blades for the drive and feather them on the return.
        side * 1.35 * (1 - water) * moving,
        side * (-moving * 0.4 * Math.cos(phase) + (1 - moving) * 1.402),
        -side * (0.31 + moving * (0.18 * water - 0.077 + pull * 0.028)),
        'YZX',
      )
      bladeTrail(blade, i, t, moving)
      if (catchGrip === 0) continue
      const upper = arms.find((arm) => arm.position.x * side < 0)
      if (!upper) continue
      const lower = upper.children[0],
        hand = lower.children[0],
        chest = upper.parent
      arm.copy(upper.quaternion)
      forearm.copy(lower.quaternion)
      grip.copy(hand.quaternion)
      const target = chest.worldToLocal(blade.localToWorld(V(-side * 0.55, 0, 0)))
      const direction = target.clone().sub(upper.position).normalize()
      const wrist = target.clone().addScaledVector(direction, -0.062)
      wrist.y += 0.028
      const axis = wrist.clone().sub(upper.position)
      const d = Math.min(a + b - 0.001, Math.max(0.07, axis.length()))
      axis.normalize()
      const bend = V(-side * 0.57, -1, -0.71)
      bend.addScaledVector(axis, -bend.dot(axis)).normalize()
      const axisLen = (a * a - b * b + d * d) / (2 * d)
      const elbow = axis
        .clone()
        .multiplyScalar(axisLen)
        .addScaledVector(bend, Math.sqrt(Math.max(0, a * a - axisLen * axisLen)))
      const fore = axis.clone().multiplyScalar(d).sub(elbow)
      upper.quaternion.setFromUnitVectors(down, elbow.normalize())
      lower.quaternion
        .setFromUnitVectors(down, fore.normalize())
        .premultiply(upper.quaternion.clone().invert())
      const handDir = target.sub(wrist).normalize()
      hand.quaternion
        .setFromUnitVectors(down, handDir)
        .premultiply(upper.quaternion.clone().multiply(lower.quaternion).invert())
      upper.quaternion.slerp(arm, 1 - catchGrip)
      lower.quaternion.slerp(forearm, 1 - catchGrip)
      hand.quaternion.slerp(grip, 1 - catchGrip)
    }
  }
}
