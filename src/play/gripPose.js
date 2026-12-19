// The moving root is a point on the route. Pose everything in its local
// frame, where +Z is forward, so the same grips work on any face of a deck.
import { Euler, MathUtils, Matrix4, Quaternion, Vector3 } from 'three'

const { abs, acos, cos, hypot, max, min, PI, sin, sqrt } = Math
const { clamp, smoothstep: ease, lerp: mix } = MathUtils
const pulse = (t, a, b, c) => ease(t, a, b) * (1 - ease(t, b, c))
const angles = new Euler()
const rot = new Quaternion()
const axis = new Vector3(1, 0, 0)
const vector = new Vector3()
const frame = new Matrix4()
const turn = (x, y, z) => rot.setFromEuler(angles.set(x, y, z, 'XYZ'))
const pose = (joint, w, x, y, z) => joint.quaternion.slerp(turn(x, y, z), w)

const inverseArm = new Quaternion()
const inverseChest = new Quaternion()
const upAxis = new Vector3(0, 1, 0)
const wristTurn = new Quaternion()
const across = new Vector3()
const up = new Vector3()
const front = new Vector3()

// A hand rests across the lip, thumb inwards. Solve both arm segments
// backwards from that palm, letting the elbow swing out past the ribs.
function grip(a, limb, weight, span, lift, curl, bar = false, yaw = 0) {
  if (weight <= 0) return
  const { shoulder, elbow, wrist, grasp, d } = limb
  const pitch = bar ? 0.9 : 0.29 + 0.17 * ease(a.y, 0.65, 1.55)
  const h = sin(pitch),
    z = cos(pitch)
  const arm = elbow.position.length(),
    fore = wrist.position.length()
  const palmDepth = (bar ? -0.026 : 0.013) - 0.069 * z - 0.53 * lift
  const aim = vector.set(
    a.x + span + palmDepth * sin(yaw),
    a.y + (bar ? 0.047 : 0.026) + lift - 0.069 * h,
    a.z + palmDepth * cos(yaw),
  )
  aim.applyQuaternion(inverseChest).sub(shoulder.position)
  const length = clamp(aim.length(), abs(arm - fore) + 0.004, arm + fore - 0.001)
  aim.normalize()
  front.set(0.85 * d, -0.47, -0.57 + 0.68 * ease(aim.y, 0.1, 0.88))
  across.crossVectors(aim, front).normalize()
  front.crossVectors(across, aim)
  const along = (length * length + arm * arm - fore * fore) / (2 * length)
  up.copy(aim)
    .multiplyScalar(-along)
    .addScaledVector(front, -sqrt(max(0, arm * arm - along * along)))
    .normalize()
  front.crossVectors(across, up)
  rot.setFromRotationMatrix(frame.makeBasis(across, up, front))
  shoulder.quaternion.slerp(rot, weight)
  const bend = -acos(clamp((length * length - arm * arm - fore * fore) / (2 * arm * fore), -1, 1))
  pose(elbow, weight, bend, 0, 0)
  across.set(0, d * z, -d * h)
  up.set(0, -h, -z)
  front.set(-d, 0, 0)
  rot.setFromRotationMatrix(frame.makeBasis(across, up, front))
  if (yaw) rot.premultiply(wristTurn.setFromAxisAngle(upAxis, yaw))
  inverseArm.multiplyQuaternions(shoulder.quaternion, elbow.quaternion).invert()
  wrist.quaternion.slerp(rot.premultiply(inverseChest).premultiply(inverseArm), weight)
  grasp?.(mix(0.12, curl, weight), 1 - weight)
}

// The foot can rise above the waist during a pull-up. Project the knee
// axis onto the plane across the shin so it never flips at that point.
const leg = new Quaternion()
function shoe(l, L, w, drop, forward, out, pitch, open = 0) {
  const { thigh, knee, ankle, d } = l
  const aim = vector.set(d * out, -drop, forward)
  const half = acos(clamp(aim.length() / (2 * L), 0.22, 0.9999))
  aim.normalize()
  across.set(cos(open), 0, -d * sin(open))
  front.crossVectors(aim, across).normalize()
  across.crossVectors(front, aim)
  up.copy(aim).multiplyScalar(-cos(half)).addScaledVector(front, -sin(half))
  front.crossVectors(across, up)
  leg.setFromRotationMatrix(frame.makeBasis(across, up, front))
  thigh.quaternion.slerp(leg, w)
  leg.multiply(rot.setFromAxisAngle(axis, 2 * half)).invert()
  knee.quaternion.slerp(rot, w)
  ankle.quaternion.slerp(leg.multiply(turn(pitch, d * (0.12 + 0.46 * open), 0)), w)
}

// Over each half-cycle one hand travels while the opposite palm stays
// fixed. Signed distance makes a reversal retrace the same arc.
const phase = (stride, lead) => {
  const u = stride / 0.2 + (lead ? 0.5 : 1.5)
  return u - 2 * Math.floor(u / 2)
}
const shimmy = (u) => (0.5 - u + 2 * ease(u, 1, 2)) * 0.2
const shiftWeight = (t) => ease(t, 0.47, 1.38) * ease(sin(1.93 * t - 2.4), -0.58, 0.68)
const glance = (t) => 0.41 * ease(t, 0.47, 1.38) * sin(1.75 * t)

// At a ledge the hands are measured from the root. Convert once to the
// frame of the waist, retaining the real size of the actor's arms.
const palm = new Vector3()
function edge(actor, g) {
  const { hips, spine, height } = actor
  inverseChest.multiplyQuaternions(hips.quaternion, spine.quaternion).invert()
  palm.copy(g.hand)
  // On a quick turn the intended edge can start behind Will. Lead the
  // turn with his hands and let them settle on the edge as he faces it.
  if (g.kind === 'reach') {
    const reach = hypot(palm.x, palm.z)
    palm.x = clamp(palm.x, -0.24, 0.24)
    palm.z = sqrt(max(0, reach * reach - palm.x * palm.x))
  }
  return palm.divideScalar(height).sub(hips.position)
}

// Four holds around the post. Carry on from the precise hand positions
// of the last shimmy, then take each palm off the old face in turn.
// Hold the angle of each loaded palm while the chest rotates beneath it.
const station = new Vector3()
function turnHands(at, l, g, height, offset, lift) {
  const { dir, inset, turn, q } = g
  const first = l.d === dir
  const close = first ? ease(q, 0.06, 0.18) : ease(q, 0.2, 0.43)
  const across = first ? ease(q, 0.43, 0.76) : ease(q, 0.76, 1)
  const home = l.d * 0.235
  const x = mix(home + offset - (dir * inset) / height, -dir * (first ? 0.022 : 0.172), close) * (1 - across)
  const z = (inset / height + dir * home) * across
  const yaw = dir * turn
  const rise = lift * (1 - ease(q, 0, 0.06)) + 0.059 * sin(PI * close) + 0.084 * sin(PI * across)
  station.copy(at)
  station.x += x * cos(yaw) + z * sin(yaw)
  station.z += z * cos(yaw) - x * sin(yaw)
  l.shoulder.position.y += 0.42 * rise
  grip(station, l, 1, 0, rise, 0.68 - rise * 7, false, yaw - (dir * across * PI) / 2)
}

// Leave the loaded hand pinned. The other comes away from the lip,
// closes on the ring of the key and draws it in under the chin.
function takeKey(at, l, g, height, span, lift) {
  const { q, across, depth, y } = g.pluck
  const reach = ease(q, 0.135, 0.42)
  const draw = ease(q, 0.44, 0.69)
  const grasp = ease(q, 0.33, 0.46) * (1 - ease(q, 0.7, 0.94))
  const back = 1 - ease(q, 0.7, 1)
  station.copy(at)
  station.x += mix(span, mix(across / height, l.d * 0.13, draw), reach * back)
  station.y += mix((y - g.edge.top) / height - 0.026, -0.33, draw) * reach * back
  station.z += mix(depth / height - 0.013, -0.21, draw) * reach * back - 0.11 * sin(PI * reach)
  grip(station, l, 1, 0, lift * (1 - reach), 0.68 + 0.42 * grasp)
}

function suspended(actor, g) {
  const { hips, spine, head, limbs, hip, L, satchel, height } = actor
  const { kind, side, q, angle = 0, omega = 0, stride = 0, speed = 0 } = g
  const corner = kind === 'corner'
  const t = corner ? g.t + g.hangTime : g.t
  const haul = corner ? ease(q, 0, 0.27) * (1 - ease(q, 0.72, 1)) : 0
  const leadTurn = corner ? g.dir * pulse(q, 0, 0.28, 0.88) : 0
  const slipBack = g.snatch ? pulse(q, 0.03, 0.51, 1) : 0
  const picking = g.pluck?.q ? Math.sign(g.pluck.across) || side : 0
  const glanceAtKey = picking ? picking * pulse(g.pluck.q, 0, 0.42, 1) : 0
  const jump = kind === 'reach',
    missed = kind === 'slip',
    swing = kind === 'swing'
  const rope = g.rope || swing
  const catchTime = jump ? ease(q, 0.51, 1) : 1
  const weight = jump && !g.fromSwing ? ease(q, 0, g.snatch ? 0.36 : 0.29) : 1
  const crossing = kind === 'window'
  const tuck = crossing ? ease(q, 0.21, 0.79) : 0
  const impact = jump || crossing ? 0 : pulse(t, 0, 0.11, 0.39)
  const flail = missed ? ease(q, 0.05, 0.85) : 0
  const run = clamp(speed, -1, 1) * (corner ? 1 - ease(q, 0, 0.38) : 1)
  const sway = sin(t * 3.6) * 0.013
  const rock = sin((PI * stride) / 0.2) * abs(run)
  // Waiting at a lip, alternate the braced foot and glance over a shoulder.
  // A shimmy takes over the same weight transfer as soon as Will moves.
  const rest = kind === 'hang' ? 1 - abs(run) : corner ? (1 - abs(speed)) * (1 - ease(q, 0, 0.22)) : 0
  const shift = rest * shiftWeight(t)
  const look = side * rest * glance(t)
  const cast = jump && g.fromSwing ? 1 - ease(q, 0, 0.51) : 0
  const wall = jump && !rope ? (1 - ease(hypot(g.hand.z, g.hand.x), 0.35, 0.79)) * (1 - catchTime) : 0
  // The legs lag the rope through the bottom, then drive out on the rise.
  const swingArc =
    0.73 * angle - 0.105 * omega + cast * (0.73 * (g.releaseAngle || 0) - 0.105 * (g.releaseOmega || 0))
  const drive = 0.55 * sin(swingArc)
  const dip = impact * 0.04 + flail * 0.063
  const stretch = min(1.94, g.hand.y / height) - 1.94
  const rise = rope ? 1.025 + 0.58 * (1 - cos(swingArc)) : 1.036 + sway + 0.021 * rock * rock
  const y =
    mix(hip - 0.01 + 0.13 * cast, rise + stretch * (jump ? 0 : 0.7) - dip, catchTime) +
    0.17 * haul +
    0.052 * abs(glanceAtKey)
  const z = drive - (rope ? 0 : 0.046 * catchTime + 0.045 * impact + 0.14 * wall) + 0.065 * haul
  const x = 0.043 * rock + 0.054 * run - side * (0.09 * flail + 0.052 * shift)
  hips.position.lerp(vector.set(x, y, z), weight)
  const pitch = mix(0.38, rope ? 0 : 0.15, catchTime) - 0.32 * tuck - swingArc - 0.38 * cast - 0.065 * impact - 0.27 * wall
  const twist =
    side * 0.32 * (1 - catchTime - cast) -
    0.14 * rock +
    side * 0.46 * flail +
    0.12 * look -
    0.27 * leadTurn +
    0.19 * glanceAtKey
  pose(spine, weight, pitch, twist, 0.074 * rock + side * (0.31 * flail + 0.093 * impact + 0.23 * slipBack))
  pose(
    head,
    weight,
    -pitch * 0.65 - 0.17 + 0.12 * impact + 0.23 * abs(glanceAtKey),
    look + 0.53 * run - twist * 0.72 - 0.63 * leadTurn + 0.65 * glanceAtKey,
    -0.1 * rock,
  )
  if (satchel) {
    satchel.rotation.x += weight * (0.2 * impact + 0.35 * sin(swingArc) + 0.11 * rock)
    if (corner) satchel.rotation.z += g.dir * 0.42 * pulse(q, 0.12, 0.65, 1)
  }

  const at = edge(actor, g)
  for (const l of limbs) {
    const { shoulder, elbow, wrist, d } = l
    const lead = d === side
    const u = phase(stride, lead)
    const offset = shimmy(u) / height
    const lift = 0.066 * sin(PI * max(0, u - 1)) ** 2 * abs(run)
    const release = missed ? ease(q, lead ? 0.24 : 0, lead ? 0.92 : 0.46) : 0
    const reach = jump ? ease(q, lead ? 0.21 : 0.41, lead ? 0.79 : 0.99) : 1
    const hand = reach * (1 - release)
    shoulder.position.y += weight * (0.029 * hand + (corner ? 0 : 0.42 * lift))
    const scoop = lead ? -1.02 : mix(0.91, -1.27, ease(q, 0.29, 0.72))
    const arm = missed ? (lead ? -1.96 : 0.62) : g.fromSwing ? -1.29 : scoop
    pose(
      shoulder,
      weight,
      mix(arm, -2.46, cast),
      -0.09 * d,
      d * (0.38 + 1.02 * flail + 0.46 * wall - 0.23 * cast),
    )
    pose(elbow, weight, lead ? -0.78 : -0.47, 0, 0)
    pose(wrist, weight, -0.14, d * 0.33, -d * 0.11)
    l.grasp?.(0.1, 0.8)
    const arc = jump ? 0.19 * pulse(q, 0.24, 0.74, 0.99) : 0
    if (corner) turnHands(at, l, g, height, offset, lift)
    else if (picking === d) takeKey(at, l, g, height, d * 0.235 + offset, lift)
    else
      grip(at, l, hand, d * (rope ? 0.195 : 0.235) + offset, lift + arc, (rope ? 1.1 : 0.68) - lift * 8, rope)

    const transfer = (0.42 - 0.38 * rock) * abs(run) + 0.77 * shift
    const brace = lead ? 0.93 - transfer : 0.16 + transfer
    const kick = sin(t * 17 + d * 1.57) * flail + side * d * slipBack
    const near = d === g.dir
    const sweep = corner ? pulse(q, near ? 0.1 : 0.25, near ? 0.48 : 0.64, 1) : 0
    const pump = 0.84 * sin(swingArc) + (lead ? 0.19 : -0.23)
    const drop = sqrt(max(0.03, (2 * L - (lead ? 0.15 : 0.042)) ** 2 - pump * pump))
    const driveKnee = crossing ? ease(q, lead ? 0.16 : 0.34, lead ? 0.74 : 0.96) : 0
    const step = crossing ? ease(q, lead ? 0.35 : 0.5, 1) : 0
    const forward = rope ? pump : mix(-0.12 + 0.316 * brace + 0.1 * sway - 0.15 * impact, 0.51 + 0.34 * step, driveKnee)
    const down = rope ? drop : mix(2 * L - 0.027 - 0.31 * brace - 0.052 * impact, 0.21 - 0.12 * step, driveKnee)
    shoe(
      l,
      L,
      weight,
      mix(mix(lead ? 0.52 : 0.43, drop, cast), down, catchTime) + 0.12 * kick - (near ? 0.17 : 0.07) * sweep,
      mix(mix(lead ? -0.45 : 0.38, pump, cast), forward, catchTime) +
        0.25 * kick -
        (lead ? 0 : 0.32 * wall) -
        (near ? 0.13 : 0.31) * sweep,
      mix(0.068, rope ? 0.03 : 0.096 + 0.076 * brace - d * 0.077 * run, catchTime) + 0.25 * sweep,
      mix(lead ? 0.91 : 0.02, rope ? (lead ? 0.09 : 0.62) : 0.62 - 0.97 * brace, catchTime),
      rope ? 0 : 0.95 * brace * catchTime * (1 - driveKnee) + 0.59 * wall,
    )
  }
}

// Pull the waist away from the boards to make room for the first knee.
// The near shoe stays on the plank while the trailing foot clears it.
function mantle(actor, g) {
  const { hips, hip, spine, head, limbs, L, height, satchel } = actor
  const { q, side, hangTime = 0 } = g
  const idle = 1 - ease(q, 0, 0.29)
  const shift = shiftWeight(hangTime) * idle
  const look = side * idle * glance(hangTime)
  const lever = pulse(q, 0.24, 0.68, 1)
  const bend = ease(q, 0.08, 0.67)
  const recover = ease(q, 0.72, 1)
  const w = 1 - ease(q, 0.8, 1)
  const lift = pulse(q, 0.05, 0.32, 0.79)
  const y = mix(1.036, 0.443, bend) + (hip - 0.443) * recover
  const z = -0.046 * (1 - recover) - 0.216 * pulse(q, 0.03, 0.47, 0.84)
  hips.position.lerp(vector.set(-side * (0.061 * lift + 0.052 * shift), y, z), w)
  const pitch = 0.15 + 0.85 * ease(q, 0.27, 0.62) - 0.91 * recover
  pose(spine, w, pitch, side * (0.3 * lever - 0.17 * lift) + 0.12 * look, side * 0.14 * lift)
  pose(head, w, -0.63 * pitch - 0.17 + 0.34 * lever, look - side * 0.21 * lift, -side * 0.16 * lift)
  if (satchel) satchel.rotation.x += 0.46 * lift - 0.18 * lever

  const at = edge(actor, g)
  for (const l of limbs) {
    const { shoulder, elbow, wrist, d } = l
    const lead = side === d
    const hand = 1 - (lead ? ease(q, 0.53, 0.71) : ease(q, 0.62, 0.8))
    const brace = lead ? 0.93 - 0.77 * shift : 0.16 + 0.77 * shift
    const set = lead ? ease(q, 0.31, 0.58) : ease(q, 0.52, 0.72)
    const step = lead ? ease(q, 0.57, 0.72) : ease(q, 0.68, 0.86)
    const drop =
      mix(2 * L - 0.027 - 0.31 * brace, max(0.07, -0.083 - at.y), set) - 0.068 * pulse(q, 0.79, 0.86, 0.95)
    const forward = -0.12 + 0.316 * brace - (lead ? 0 : 0.26 * lift)
    const plant = lead ? 0.245 : 0.22
    shoe(
      l,
      L,
      w,
      drop,
      mix(forward, at.z + plant, step),
      mix(0.096 + 0.076 * brace, 0.031, set) + d * side * 0.062 * lift,
      mix(0.62 - 0.97 * brace, 0, set) + (lead ? -0.24 : 0.43) * lift,
      (0.95 * brace + 0.32 * lift) * (1 - set),
    )
    shoulder.position.y += hand * 0.029
    pose(shoulder, w, lead ? -1.48 : 0.32, -0.19 * d, d * (lead ? 0.65 : 0.41))
    pose(elbow, w, lead ? -0.84 : -0.46, 0, 0)
    pose(wrist, w, 0, d * 0.27, 0)
    const span = d * 0.235 + shimmy(phase(g.stride || 0, lead)) / height
    grip(at, l, hand, span, 0, 0.68 - 0.52 * bend)
  }
}

// From a standstill, throw one hand down on the chest lid and fold both
// legs out to the other side. A gap calls for a full running split instead.
function vault(actor, g) {
  const { hips, spine, head, limbs, hip, L, satchel } = actor
  const { q, side, long } = g
  const w = pulse(q, 0, long ? 0.24 : 0.19, 1)
  const takeoff = pulse(q, 0, 0.18, 0.38)
  const tuck = pulse(q, 0.04, 0.49, 0.94)
  const weight = ease(q, 0, 0.2) * (1 - ease(q, 0.74, 1))
  const landing = ease(q, 0.57, 1)
  const y = hip - (long ? 0.085 : 0.22) * takeoff - 0.076 * landing
  const pitch = long ? 0.39 - 0.23 * landing : 0.19 + 0.67 * w
  hips.position.lerp(vector.set(long ? 0 : -side * 0.14 * tuck, y, 0), weight)
  pose(spine, weight, pitch, side * (long ? 0.42 : -0.38) * tuck, side * (long ? -0.13 : 0.52) * tuck)
  pose(
    head,
    weight,
    -0.68 * pitch + 0.17 * landing,
    -side * (long ? 0.31 : -0.32) * tuck,
    -0.32 * side * tuck,
  )
  if (satchel) satchel.rotation.z += side * 0.25 * tuck
  const at = long ? null : edge(actor, g)
  for (const l of limbs) {
    const { shoulder, elbow, wrist, d } = l
    const lead = d === side
    const backFoot = lead ? -0.51 : 0.46
    const spread = long ? 0.061 : -0.23 * d * side * tuck
    const advance = long ? backFoot : lead ? -0.25 : 0.25 * ease(q, 0.33, 0.56)
    shoe(
      l,
      L,
      weight,
      y - 0.08 - tuck * (long ? (lead ? 0.25 : 0.41) : 0.48),
      mix(advance, l.restZ, landing),
      spread,
      (lead ? 0.92 : -0.12) * tuck,
    )
    const open = long ? 0.38 + 0.87 * landing : lead ? 0.63 : 1.46
    pose(shoulder, weight, lead ? -1.33 : 0.82, -0.18 * d, d * open)
    pose(elbow, weight, lead ? -0.68 : -0.39, 0, 0)
    pose(wrist, weight, 0.13, 0.11 * d, -0.09 * d)
    if (lead && !long) grip(at, l, pulse(q, 0, 0.19, 0.53), d * 0.275, 0, 0.13)
  }
}

// During the roll support passes from the shoes to a shoulder, across
// the back and onto the opposite foot. Obtain the height from the posed
// skeleton instead of spinning the figure about a standing pivot.
const joint = new Vector3()
const trail = new Quaternion()
function floorOfRoll({ hips, head, spine, limbs, satchel }) {
  let low = -0.16
  const reset = () => {
    joint.set(0, 0, 0)
    trail.copy(hips.quaternion)
  }
  const ball = (bone, radius = 0) => {
    joint.add(vector.copy(bone.position).applyQuaternion(trail))
    trail.multiply(bone.quaternion)
    low = min(low, joint.y - radius)
  }
  const tip = (y, z, radius = 0, x = 0) => {
    low = min(low, joint.y + vector.set(x, y, z).applyQuaternion(trail).y - radius)
  }
  if (satchel) {
    reset()
    ball(satchel)
    tip(-0.075, -0.046, 0.054, 0.093)
    tip(0.057, -0.046, 0.054, 0.093)
    tip(-0.075, -0.046, 0.054, -0.093)
    tip(0.057, -0.046, 0.054, -0.093)
  }
  reset()
  ball(spine)
  tip(0.29, -0.04, 0.14)
  ball(head)
  tip(0.07, 0, 0.139)
  for (const l of limbs) {
    reset()
    ball(spine)
    ball(l.shoulder, 0.107)
    ball(l.elbow, 0.07)
    ball(l.wrist, 0.031)
    tip(-0.1, 0, 0.038)
    reset()
    ball(l.thigh, 0.128)
    ball(l.knee, 0.062)
    ball(l.ankle)
    tip(-0.079, 0.188)
    tip(-0.079, -0.068)
  }
  return -low
}

function roll(actor, { q, side }) {
  const { hips, spine, head, limbs, satchel } = actor
  const w = ease(q, 0, 0.19) * (1 - ease(q, 0.73, 1))
  const tuck = pulse(q, 0.08, 0.38, 0.83)
  const bank = pulse(q, 0.14, 0.356, 0.59)
  const pitch = 2 * PI * ease(q, 0.09, 0.77)
  hips.quaternion.setFromEuler(angles.set(pitch, 0, -side * 1.25 * bank, 'ZXY'))
  pose(spine, w, 1.12 - 0.21 * tuck, 0.28 * side * tuck, 0.13 * side * bank)
  pose(head, w, 0.73 * tuck, -side * 0.83 * bank, side * 0.52 * bank)
  hips.position.x += side * 0.15 * bank
  if (satchel) satchel.rotation.x += 0.47 * tuck
  for (const { thigh, knee, ankle, shoulder, elbow, wrist, grasp, d } of limbs) {
    const lead = d === side
    const reach = (lead ? 1 : 0.53) * pulse(q, 0.1, 0.225, 0.42)
    const kick = ease(q, 0.57, 0.76)
    pose(thigh, w, -1.66 - 0.49 * tuck + (lead ? -0.35 : 0.61) * (1 - tuck - 1.5 * kick), 0, d * 0.19)
    pose(knee, w, 2.15 + 0.26 * tuck - (lead ? 0.25 : 0.97) * kick, 0, 0)
    pose(ankle, w, -0.27 + 0.74 * tuck, 0.07 * d, -0.1 * d)
    pose(shoulder, w, -0.71 - 0.61 * reach, -d * 0.85 * tuck, d * (0.27 + 0.42 * kick))
    pose(elbow, w, -1.63 + 1.23 * reach, 0, 0)
    pose(wrist, w, 0.36 * reach, -d * 0.63, 0)
    grasp?.(0.75 * tuck, 0.68 * reach)
  }
  hips.position.y = mix(hips.position.y, floorOfRoll(actor), ease(w, 0, 0.42))
}

export function gripPose(actor, s) {
  const g = s.motion.grip
  if (g.kind === 'roll') return roll(actor, g)
  if (!g.hand) return
  if (g.kind === 'vault') return vault(actor, g)
  if (g.kind === 'mantle' || g.kind === 'lower') return mantle(actor, g)
  suspended(actor, g)
}
