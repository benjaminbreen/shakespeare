// Luke uses the tapered, iron-bound tankard on the steps of the Little Conduit.
// See Conduit.md. The vessel stays with him after delivery.
import * as T from 'three'
import { Batch, group, vec } from '../players/geometry.js'
import { business } from '../town/trade.js'

const { sin, cos, max, min, sqrt, PI } = Math
const ease = T.MathUtils.smoothstep
const iron = 0x3f3932,
  oak = 0xa46332,
  brass = 0xdcaa55
const northTap = vec(2.864, 0.765, -48.19)
const receiver = vec(6.95, 0.406, -28)

// Open tub at the receiving end of the round. The caller places it in
// the street so it remains there when Luke is elsewhere.
export function waterTub(b) {
  b.lathe(
    0,
    0,
    0,
    [
      [0, 0.249],
      [0.502, 0.302],
      [0.502, 0.278],
      [0.358, 0.268],
    ],
    oak,
    18,
  )
  b.cyl(0, 0.376, 0, 0.269, 0.269, 0.064, 0x597475, 18, null, 'metal')
  for (let i = 0; i < 18; i++) {
    const a = (i * PI) / 9
    b.rod([0.249 * sin(a), 0, 0.249 * cos(a)], [0.301 * sin(a), 0.502, 0.301 * cos(a)], 0.0045, 0x603821, 4)
  }
  for (const y of [0.074, 0.365, 0.47]) {
    const r = 0.257 + y * 0.106
    b.lathe(
      0,
      y,
      0,
      [
        [-0.015, r - 0.002],
        [0.015, r + 0.002],
        [0.015, r - 0.009],
      ],
      iron,
      18,
    )
  }
}

function tankard(actor) {
  const cargo = group(actor.spine),
    material = new T.MeshPhongMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      shininess: 11,
      specular: 0x392619,
    })
  cargo.name = 'Water bearer · shoulder tankard'
  cargo.scale.setScalar(1 / actor.height)
  const b = new Batch()
  b.lathe(
    0,
    0,
    0,
    [
      [-0.265, 0.001],
      [-0.265, 0.131],
      [0.265, 0.057],
      [0.265, 0.047],
      [0.176, 0.05],
      [0.176, 0.001],
    ],
    oak,
    14,
  )
  for (let i = 0; i < 14; i++) {
    const a = (i * PI) / 7,
      p = (r) => [r * sin(a), 0, r * cos(a)]
    const low = p(0.13),
      high = p(0.057)
    low[1] = -0.261
    high[1] = 0.262
    b.rod(low, high, 0.0029, i % 2 ? 0x663b22 : 0x78401f, 4)
  }
  for (const y of [-0.24, -0.13, 0.15, 0.25]) {
    const r = 0.098 - y * 0.14
    b.cyl(0, y, 0, r - 0.002, r + 0.002, 0.023, iron, 14)
    b.oval(r, y, 0, 0.011, 0.011, 0.011, brass)
  }
  b.rod([0.076, 0.121, 0], [0.146, 0.127, 0], 0.013, iron)
  b.rod([0.146, 0.127, 0], [0.13, 0.246, 0], 0.014, iron)
  b.rod([0.13, 0.246, 0], [0.051, 0.242, 0], 0.012, iron)
  b.cyl(0, 0.182, 0, 0.049, 0.049, 0.006, 0x342519)
  b.finish(cargo, { base: material })
  const cap = group(cargo, 0, 0.265, 0.055)
  b.cyl(0, 0.006, -0.055, 0.06, 0.06, 0.013, iron, 14)
  b.cyl(0, 0.014, -0.055, 0.043, 0.043, 0.007, 0xba7939, 14)
  b.rod([-0.033, 0, 0], [0.033, 0, 0], 0.008, brass)
  b.finish(cap, { base: material })
  const water = group(cargo, 0, 0.184, 0)
  b.cyl(0, 0, 0, 0.046, 0.046, 0.007, 0x78a7ab, 14)
  b.finish(water, { base: material })
  const stream = group(actor.root)
  b.cyl(0, 0, 0, 0.018, 0.011, 1, 0xaad5d9, 6)
  b.finish(stream, { base: material }, false)
  stream.visible = false
  function dispose() {
    stream.removeFromParent()
    stream.traverse((o) => o.geometry?.dispose())
    cargo.removeFromParent()
    cargo.traverse((o) => o.geometry?.dispose())
    material.dispose()
  }
  return { cargo, cap, water, stream, dispose }
}

// Solve each elbow from the handle. Keep its hinge on X so the ordinary
// gait can take the arm back the instant Luke lets go.
function hold(limb, point, grip) {
  if (grip < 0.001) return
  const { d, wrist, shoulder, elbow } = limb
  const hand = new T.Quaternion().setFromEuler(new T.Euler(-1.48, -0.37 * d, 0.17 * d, 'YXZ'))
  const aim = point.sub(shoulder.position).sub(vec(-0.019 * d, -0.074, 0.006).applyQuaternion(hand))
  const a = elbow.position.length(),
    b = wrist.position.length()
  const r = T.MathUtils.clamp(aim.length(), Math.abs(a - b) + 0.002, a + b - 0.001)
  aim.normalize()
  const axis = vec()
    .crossVectors(aim, vec(0.77 * d, -0.89, -0.43))
    .normalize()
  const bend = vec().crossVectors(axis, aim)
  const x = (a * a + r * r - b * b) / (2 * r)
  const upper = aim
    .multiplyScalar(x)
    .addScaledVector(bend, sqrt(max(0, a * a - x * x)))
    .normalize()
    .negate()
  const q = new T.Quaternion().setFromRotationMatrix(
    new T.Matrix4().makeBasis(axis, upper, vec().crossVectors(axis, upper)),
  )
  const angle = -Math.acos(T.MathUtils.clamp((r * r - a * a - b * b) / (2 * a * b), -1, 1))
  shoulder.quaternion.slerp(q, grip)
  elbow.rotation.x += (angle - elbow.rotation.x) * grip
  elbow.rotation.z *= 1 - grip
  q.multiply(new T.Quaternion().setFromAxisAngle(vec(1, 0, 0), angle))
  wrist.quaternion.slerp(hand.premultiply(q.invert()), grip)
}

export function waterBearer(actor) {
  const { root, spine, head, limbs, height } = actor
  const social = business(actor, 'local')
  const { cargo, cap, water, stream, dispose } = tankard(actor)
  const shoulder = limbs.find((l) => l.d === 1).shoulder.position
  let loaded = false,
    full,
    work = 0,
    pouring = 0
  const nearTap = () => root.position.distanceToSquared(northTap) < 2.5
  function setLoaded(value) {
    loaded = !!value
  }
  function face(t, action, phase) {
    const f = social.face(t, action, phase)
    if (action === 'work' || action === 'walk') {
      const strain =
        action === 'work' ? ease(phase, 3.42, 4.04) * (1 - ease(phase, 4.22, 5.06)) : loaded ? 0.37 : 0.09
      f.jaw = 0.081 + 0.129 * (1 + sin(t * 4.7)) * strain
      f.brow = -0.21 - 0.73 * strain
      f.smile = -0.29 * strain
      f.blink = 0.46 * strain
    }
    return f
  }
  function pose(t, dt, speed = 0, action = 'idle', phase = t, weight = 1, side = -1) {
    const working = action === 'work',
      filling = working && nearTap(),
      delivering = working && root.position.distanceToSquared(receiver) < 2.5
    social.pose(t, dt, speed, working ? 'idle' : action, phase, weight, side)
    const damp = 1 - Math.exp(-max(0.001, dt) * 13)
    const reach = filling ? ease(phase, 0.28, 1.34) * (1 - ease(phase, 3.64, 4.59)) : 0
    const send = delivering ? ease(phase, 0.21, 1.19) * (1 - ease(phase, 2.29, 3.33)) : 0
    work += (reach * weight - work) * damp
    pouring += (send * weight - pouring) * damp
    const target = filling ? ease(phase, 3.68, 5.16) : delivering ? 1 - ease(phase, 0.12, 1.14) : +loaded
    full ??= target
    full += (target - full) * damp
    const effort = work + pouring,
      haul = 4 * full * (1 - full)
    const sway = sin(t * 4.12),
      breath = cos(t * 3.19)
    spine.rotation.x += weight * (0.077 * full + 0.057 * haul) + 0.778 * work + 0.31 * pouring
    spine.rotation.z += weight * (0.113 * full + 0.068 * haul) - 0.044 * work
    spine.rotation.y += weight * (0.094 * full - 0.184 * haul) + 0.146 * pouring
    head.rotation.x += weight * (-0.084 * full + 0.097 * haul) + 0.17 * effort
    head.rotation.z += weight * (0.151 * full - 0.066 * haul)
    head.rotation.y -= 0.14 * full * weight

    // On the empty leg the iron loop hangs from one hand. Swing out
    // clear of the sleeve, then tuck the full vessel onto the shoulder.
    const travel = vec(0.359, -0.132 + 0.024 * sway, 0.157 + 0.052 * sway * min(1, speed))
    const high = vec(shoulder.x + 0.043, shoulder.y + 0.167, 0.043)
    travel.lerp(high, full)
    travel.x += 0.081 * haul
    travel.z += 0.299 * haul
    travel.y += 0.081 * haul
    const inverse = spine.quaternion.clone().invert().multiply(actor.hips.quaternion.clone().invert())
    const shoulderSpace = (p) => p.sub(actor.hips.position).applyQuaternion(inverse)
    const tap = northTap
      .clone()
      .sub(root.position)
      .applyQuaternion(root.quaternion.clone().invert())
      .divideScalar(height)
    const pour = shoulderSpace(vec(0.031, 1.078 + 0.025 * breath, 0.386).divideScalar(height))
    cargo.position.copy(travel).lerp(shoulderSpace(tap), work).lerp(pour, pouring)
    cargo.rotation.set(0.12 + 0.121 * sway + full * (0.996 - 0.088 * sway), 0, -0.085 + 0.03 * breath)
    cargo.quaternion.slerp(inverse, work)
    const tip = 1.05 + 1.04 * ease(phase, 1.04, 1.68) * (1 - ease(phase, 2.03, 2.69))
    cargo.quaternion.slerp(
      new T.Quaternion().setFromAxisAngle(vec(1, 0, 0), tip).premultiply(inverse),
      pouring,
    )
    cap.rotation.x = 1.97 * min(1, effort * 1.58)
    water.position.y = 0.185 + 0.069 * (filling ? ease(phase, 1.4, 3.51) : full)
    const flow = delivering ? ease(tip, 1.64, 1.91) * ease(pouring, 0.72, 0.97) : 0
    stream.visible = flow > 0.04
    if (stream.visible) {
      const mouth = vec(0, 0.265, 0.028)
        .multiplyScalar(cargo.scale.x)
        .applyQuaternion(cargo.quaternion)
        .add(cargo.position)
        .applyQuaternion(inverse.clone().invert())
        .add(actor.hips.position)
      const end = receiver
        .clone()
        .sub(root.position)
        .applyQuaternion(root.quaternion.clone().invert())
        .divideScalar(height)
      const run = mouth.clone().sub(end)
      stream.quaternion.setFromUnitVectors(vec(0, 1, 0), run.clone().normalize())
      stream.scale.set(flow, run.length(), flow)
      stream.position.copy(mouth).lerp(end, 0.5)
    }
    for (const limb of limbs) {
      const loop = limb.d === 1
      const p = loop ? vec(0.136, 0.187, 0) : vec(-0.088, 0.093 - 0.194 * pouring, -0.032)
      p.multiplyScalar(cargo.scale.x).applyQuaternion(cargo.quaternion).add(cargo.position)
      hold(limb, p, loop ? 1 : min(1, 1.37 * effort + 0.51 * haul * weight))
    }
  }
  return { pose, face, setLoaded, cargo, dispose }
}
