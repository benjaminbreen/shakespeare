import * as T from 'three'
import { makePerson } from '../players.js'
import { Batch } from '../players/geometry.js'
const { PI, cos, sin, abs, hypot, max, min } = Math
const v = (...a) => new T.Vector3(...a)
const down = v(0, -1, 0)
const clamp = (n, l = 0, h = 1) => max(l, min(h, n))
const smooth = (n, l, h) => T.MathUtils.smoothstep(n, l, h)

// A grip is built about the point touched by a tool, or by the pad of
// the palm. The wrist position is derived from it and guides the arm.
function handShape(type, side, skin) {
  const b = new Batch(),
    thumb = -side
  const tone = new T.Color(skin)
  const shade = (n) => tone.clone().multiplyScalar(n)
  function pad(x, y, z, w, h, d, paint = tone, r) {
    b.ball(x, y, z, w, h, d, paint, r, 16)
  }
  function finger(points, width = 0.009) {
    for (let j = 0; j < points.length; j++) {
      const p = points[j]
      const a = width * (1.08 - (0.24 * j) / (points.length - 1)),
        c = shade(0.98 + 0.04 * j)
      pad(...p, 2 * a, 2 * a, 2 * a, c)
      if (j) b.rod(points[j - 1], p, a * 1.08, c, 9, a)
    }
  }
  let joint
  if (type === 'pinch' || type === 'grip') {
    const grip = type === 'grip',
      x = side
    joint = v(0.055 * x, 0.009, -0.082)
    pad(0.05 * x, 0.008, -0.046, 0.062, 0.077, 0.09, tone, [0.04, -side * 0.24, 0])
    pad(0.046 * x, 0.016, -0.021, 0.049, 0.076, 0.057)
    if (grip) {
      for (let i = 0; i < 4; i++) {
        const y = 0.027 - 0.018 * i,
          k = 0.004 * i
        finger(
          [
            [0.048 * x, y, -0.022],
            [0.033 * x, y, 0.017 - k],
            [0.014 * x, y, 0.024 - k],
            [-0.005 * x, y, 0.024 - k],
            [-0.019 * x, y, 0.011 - k],
          ],
          0.01 - i * 0.0006,
        )
      }
      finger(
        [
          [0.044 * x, 0.025, -0.045],
          [0.014 * x, 0.025, -0.025],
          [-0.012 * x, 0.016, -0.016],
          [-0.021 * x, 0.014, 0.001],
        ],
        0.013,
      )
    } else {
      // Pen between thumb and first finger, supported by the middle finger.
      finger(
        [
          [0.055 * x, 0.032, -0.032],
          [0.04 * x, 0.037, -0.004],
          [0.018 * x, 0.029, 0.014],
          [0.007 * x, 0.011, 0.009],
          [0.009 * x, 0.003, 0.003],
        ],
        0.0098,
      )
      finger(
        [
          [0.052 * x, 0.017, -0.02],
          [0.038 * x, 0.009, 0.017],
          [0.021 * x, -0.009, 0.017],
          [0.005 * x, -0.01, 0.006],
        ],
        0.0096,
      )
      for (let i = 0; i < 2; i++) {
        const y = -0.006 - i * 0.016
        finger(
          [
            [0.054 * x, y, -0.027],
            [0.049 * x, y, 0.005],
            [0.033 * x, y - 0.009, 0.012],
            [0.018 * x, y - 0.008, -0.003],
            [0.019 * x, y, -0.018],
          ],
          0.009 - i * 0.001,
        )
      }
      finger(
        [
          [0.038 * x, 0.022, -0.057],
          [0.018 * x, 0.024, -0.041],
          [-0.004 * x, 0.019, -0.027],
          [-0.011 * x, 0.009, -0.014],
          [-0.009 * x, 0.002, -0.002],
        ],
        0.0115,
      )
    }
  } else {
    joint = v(0, 0.033, -0.074)
    pad(0, 0.024, -0.033, 0.078, 0.049, 0.099, tone, [0.17, 0, 0])
    pad(0, 0.022, -0.007, 0.082, 0.042, 0.049)
    for (let i = 0; i < 4; i++) {
      const x = thumb * (0.028 - i * 0.018)
      const len = [0.071, 0.08, 0.074, 0.057][i]
      finger(
        [
          [x, 0.022, -0.012],
          [x * 1.07, 0.021, 0.012],
          [x * 1.25, 0.014, len * 0.67],
          [x * 1.31, 0.009, len],
        ],
        0.0098 - i * 0.0005,
      )
      pad(
        x * 1.31,
        0.017,
        len - 0.006,
        0.011,
        0.003,
        0.016,
        tone.clone().lerp(new T.Color(0xffdecb), 0.25),
        [0.18, 0, 0],
      )
    }
    finger(
      [
        [0.021 * thumb, 0.023, -0.052],
        [0.041 * thumb, 0.018, -0.029],
        [0.054 * thumb, 0.014, -0.016],
        [0.064 * thumb, 0.01, 0.005],
      ],
      0.012,
    )
  }
  pad(...joint, 0.052, 0.051, 0.059, shade(0.95))
  const g = new T.Group()
  b.finish(g, { base: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.83 }) })
  return { g, joint }
}
function hands(actor, seated) {
  const material = new T.MeshStandardMaterial({ color: actor.profile.skin, roughness: 0.8 })
  const arms = actor.limbs.map((l) => {
    const group = new T.Group()
    actor.root.add(group)
    const wristBand = new T.Mesh(new T.CylinderGeometry(0.023, 0.022, 1, 14), material)
    wristBand.castShadow = true
    actor.root.add(wristBand)
    return { l, group, wristBand, cache: new Map() }
  })
  function reach(arm, target) {
    const { l, group, cache, wristBand } = arm
    const { d, shoulder, elbow, wrist } = l
    const [x, y, z, style = 'flat', yaw = -d * 0.19, tilt = 0] = target
    const grip = ['flat', 'under', 'cup', 'pinch', 'grip'].includes(style) ? style : 'flat'
    const shape = grip === 'under' || grip === 'cup' ? 'flat' : grip
    if (!cache.has(shape)) {
      const item = handShape(shape, d, actor.profile.skin)
      group.add(item.g)
      cache.set(shape, item)
    }
    for (const [name, item] of cache) item.g.visible = name === shape
    const { joint } = cache.get(shape)
    group.rotation.set(tilt, yaw, grip === 'under' ? PI : grip === 'cup' ? -d * PI * 0.5 : 0, 'YXZ')
    group.position.set(x, y, z)
    const targetW = joint.clone().applyQuaternion(group.quaternion).add(group.position)
    const parent = shoulder.parent
    // The rig can twist and lean, so solve in its moving chest coordinates.
    const toShoulder = targetW
      .clone()
      .sub(actor.hips.position)
      .sub(parent.position)
      .applyQuaternion(parent.quaternion.clone().invert())
      .sub(shoulder.position)
    const a = elbow.position.length(),
      b = wrist.position.length()
    const length = clamp(toShoulder.length(), abs(a - b) + 0.002, a + b - 0.0005)
    const axis = toShoulder.normalize()
    const outward = v(d * 0.84, -0.79, -0.64)
    outward.addScaledVector(axis, -outward.dot(axis)).normalize()
    const along = (a * a + length * length - b * b) / (2 * length)
    const radius = Math.sqrt(max(0, a * a - along * along))
    const upper = axis.clone().multiplyScalar(along)
    if (seated) {
      // The elbow traces a circle about the shoulder-to-wrist line.
      // Choose the closest point on that circle above the edge of the desk.
      const up = v(0, 1, 0).applyQuaternion(parent.quaternion.clone().invert())
      const center = actor.hips.position.y + parent.position.y + up.dot(shoulder.position) + up.dot(upper)
      const lift = 0.817 - center
      if (radius * up.dot(outward) < lift) {
        up.addScaledVector(axis, -up.dot(axis))
        const rise = clamp(lift / max(0.00001, radius * up.length()), -1, 1)
        up.normalize()
        outward
          .crossVectors(up, axis)
          .multiplyScalar(d * Math.sqrt(1 - rise * rise))
          .addScaledVector(up, rise)
      }
    }
    upper.addScaledVector(outward, radius)
    const fore = axis.clone().multiplyScalar(length).sub(upper)
    shoulder.quaternion.setFromUnitVectors(down, upper.normalize())
    elbow.quaternion
      .setFromUnitVectors(down, fore.normalize())
      .premultiply(shoulder.quaternion.clone().invert())
    const end = axis
      .multiplyScalar(length)
      .add(shoulder.position)
      .applyQuaternion(parent.quaternion)
      .add(parent.position)
      .add(actor.hips.position)
    const bridge = targetW.clone().sub(end)
    const error = bridge.length()
    wristBand.visible = error > 0.005
    if (wristBand.visible) {
      wristBand.scale.y = error + 0.015
      wristBand.position.copy(end).lerp(targetW, 0.5)
      wristBand.quaternion.setFromUnitVectors(v(0, 1, 0), bridge.normalize())
    }
    return error
  }
  return (right, left) => max(reach(arms[0], right), reach(arms[1], left))
}
// Lay a long garment over the knees instead of swinging it through
// the tabletop. All trim uses the same warp as the cloth beneath it.
function seatFolds(a) {
  if (!a.gown) return
  const mesh = a.root.getObjectByName('Costume')
  const { position, skinIndex } = mesh.geometry.attributes
  const index = mesh.skeleton.bones.indexOf(a.gown)
  for (let k = 0; k < position.count; k++) {
    if (skinIndex.getX(k) !== index) continue
    const x = position.getX(k),
      z = position.getZ(k),
      below = a.hip - position.getY(k)
    const front = smooth(z, -0.14, 0.12)
    const curve = smooth(below, -0.068, 0.44)
    const r = 1 - smooth(abs(x), 0.15, 0.36)
    const height = min(below + 0.095, 0.454)
    const side = 1 - smooth(z, -0.16, -0.04)
    position.setXYZ(
      k,
      x * (1 - 0.15 * curve),
      a.hip -
        below +
        min(below + 0.034, 0.39) * front * smooth(below, -0.072, -0.004) +
        0.04 * curve * r * front +
        0.07 * side * curve,
      z +
        (0.26 + 0.048 * r) * curve * front +
        side * curve * 0.16 +
        0.065 * smooth(height, 0.01, 0.21) * front * (1 - curve),
    )
  }
  mesh.geometry.computeVertexNormals()
}
export function worker(parent, d, seated) {
  const a = makePerson(d.kind, d.slot, d, true, true)
  parent.add(a.root)
  // The character and bench share a scaled local workspace.
  a.root.scale.setScalar(1)
  const reach = hands(a, seated)
  if (seated) seatFolds(a)
  const { hips, head, spine, limbs, L } = a
  function animate(t, pose) {
    const { body = [0.24, 0, 0], head: h = [0.32, 0, 0], left, right } = pose
    const breath = sin(t * 2.32 + d.slot)
    a.update(t, 0.25, 0, seated ? 'sit' : 'idle', 0, {
      reacting: true,
      reset: true,
      blink: pose.blink || 0,
      smile: pose.smile ?? 0.08,
      gaze: pose.gaze ?? 0.16 * sin(2 * t),
      jaw: pose.jaw || 0,
      brow: pose.brow ?? -0.14,
      emotion: pose.emotion || '',
    })
    const sink = pose.dip || 0
    hips.position.set(pose.shift || 0, (seated ? 0.543 : a.hip - 0.012) - sink, seated ? -0.09 : 0)
    spine.rotation.set(body[0] + 0.009 * breath, body[1] || 0, body[2] || 0)
    head.rotation.set(h[0] + 0.012 * breath, h[1] || 0, h[2] || 0)
    if (a.gown) {
      a.gown.rotation.set(seated ? 0 : 0.015 * sin(1.7 * t), body[1] * 0.19 || 0, 0)
      a.gown.scale.setScalar(1)
      a.gown.position.set(0, 0, seated ? 0 : 0.01)
    }
    for (const { d: side, thigh, knee, ankle } of limbs) {
      const z = seated ? (side < 0 ? 0.346 : 0.469) : 0.087 * side
      const x = (seated ? 0.028 : 0.081) * side - hips.position.x
      const y = hips.position.y - 0.079
      const lim = hypot(y, x)
      const half = Math.acos(clamp(hypot(lim, z) / (2 * L), 0, 1))
      thigh.rotation.set(-Math.atan2(z, lim) - half, 0, Math.atan2(x, y), 'ZXY')
      knee.rotation.set(2 * half, 0, 0)
      ankle.quaternion
        .multiplyQuaternions(thigh.quaternion, knee.quaternion)
        .invert()
        .multiply(new T.Quaternion().setFromAxisAngle(v(0, 1, 0), side * 0.153))
    }
    return reach(right, left)
  }
  return { animate, actor: a }
}
