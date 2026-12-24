import { Vector3 } from 'three'
import { smooth } from '../lab/encounter.js'
import {
  aimShoe,
  bendLeg,
  hipJoint,
  landingLead,
  restingHeading,
  restingStance,
} from '../players/footing.js'

const { atan2, cos, hypot, min, sin, PI } = Math
const blend = (x, y, q) => x + (y - x) * q
const ramp = (v, l, h) => smooth((v - l) / (h - l))
const joint = new Vector3()
export const landTime = 0.259

// Keep the last supported pose through toe-off. The free gait uses a
// different phase and can be a whole step out of sync with the street.
const pushOff = new WeakMap()
export function rememberPushOff(m, { hips, limbs, spine, head }) {
  let from = pushOff.get(m)
  if (!from) {
    from = {
      seat: new Vector3(),
      hips: hips.quaternion.clone(),
      spine: spine.quaternion.clone(),
      head: head.quaternion.clone(),
      limbs: limbs.map(({ ankle, shoulder, wrist }) => ({
        foot: new Vector3(),
        shoe: ankle.quaternion.clone(),
        shoulder: shoulder.quaternion.clone(),
        wrist: wrist.quaternion.clone(),
      })),
    }
    pushOff.set(m, from)
  }
  from.seat.copy(hips.position)
  from.hips.copy(hips.quaternion)
  from.spine.copy(spine.quaternion)
  from.head.copy(head.quaternion)
  for (const [i, { thigh, knee, ankle, shoulder, elbow, wrist }] of limbs.entries()) {
    const a = from.limbs[i]
    // Record the ankle in body space. This lets the legs follow an arc
    // from the actual position of each foot, even when turning.
    a.foot.copy(ankle.position).applyQuaternion(knee.quaternion).add(knee.position)
    a.foot.applyQuaternion(thigh.quaternion).add(thigh.position)
    a.foot.applyQuaternion(hips.quaternion).add(hips.position)
    a.shoe.copy(ankle.quaternion)
    a.shoulder.copy(shoulder.quaternion)
    a.height = shoulder.position.y
    a.advance = shoulder.position.z
    a.bend = elbow.rotation.x
    a.wrist.copy(wrist.quaternion)
  }
}

// Away from the street the roaming rig has no planted feet. Shorten
// each leg around its current ankle as the body dips.
function compressRig({ hips, limbs, L }, amount) {
  hips.position.y -= amount
  for (const { thigh, knee, ankle } of limbs) {
    const u = thigh.rotation.x,
      v = u + knee.rotation.x
    const forward = -L * (sin(u) + sin(v))
    const down = L * (cos(u) + cos(v)) - amount
    const half = Math.acos(min(0.99999, hypot(down, forward) / (2 * L)))
    thigh.rotation.x = -atan2(forward, down) - half
    knee.rotation.x = 2 * half
    ankle.rotation.x += v - thigh.rotation.x - knee.rotation.x
  }
}

// Meet the ground with the opposite arm still forward. The upper body
// keeps moving as the knee takes the weight, then the next stride takes over.
function brace(limb, side, pace, dip, weight, settle = 0) {
  const { d, shoulder, elbow, wrist } = limb
  const lead = d * side
  const reach = -0.14 + lead * (0.15 + 0.47 * pace) + (0.41 - 0.18 * pace) * dip - lead * pace * settle
  const bend = -0.54 - 0.56 * pace - 0.18 * dip + (0.04 + 0.16 * pace) * lead
  const open = 0.52 - 0.22 * pace - 0.12 * dip
  shoulder.rotation.set(
    blend(shoulder.rotation.x, reach, weight),
    blend(shoulder.rotation.y, -d * 0.13, weight),
    blend(shoulder.rotation.z, d * open, weight),
  )
  elbow.rotation.set(blend(elbow.rotation.x, bend, weight), 0, 0)
  wrist.rotation.x = blend(wrist.rotation.x, 0.06 - dip * 0.16, weight)
  wrist.rotation.z = blend(wrist.rotation.z, -d * 0.1, weight)
}

export function contact(actor, s) {
  const m = s.motion
  const load = !!m.squat
  if (!load && s.y <= 0.05) pushOff.delete(m)
  if (!s.feet && m.compress) compressRig(actor, m.compress)
  const { spine, head, limbs } = actor
  const dip = (m.compress || 0) * 10
  const pace = ramp(s.speed, 0.4, 4.7)
  // The knees can dip and straighten in just three steps of the
  // simulation. Let the chest follow through rather than snapping back.
  const windup = 1 - m.squat / (m.load || 1)
  const since = landTime - m.land
  const weight = load ? ramp(windup, 0, 1) : 1 - ramp(since, 0.018, landTime)
  // The knees take the first shock. The ribs continue down over the
  // planted foot and the free arm already starts the following stride.
  const absorb = ramp(since, 0, 0.11) * (1 - ramp(since, 0.11, landTime))
  const recover = ramp(since, 0.012, 0.21)
  const exertion = load ? 0.23 - 0.156 * pace : (0.32 - 0.107 * pace) * m.impact * absorb
  const lean = 0.085 + 0.16 * pace + (m.leap === 'loaded' ? 0.5 : 1) * exertion
  spine.rotation.x = blend(spine.rotation.x, lean, weight)
  const turn = m.side * pace * (load ? 0.126 : 0.16 - 0.3 * recover)
  spine.rotation.y = blend(spine.rotation.y, turn, weight)
  spine.rotation.z *= 1 - weight
  head.rotation.x = blend(head.rotation.x, -0.68 * lean + (load ? -0.077 : 0.083 + 0.066 * absorb), weight)
  head.rotation.y = blend(head.rotation.y, -0.56 * turn, weight)
  for (const limb of limbs) {
    if (!load) brace(limb, m.side, pace, dip, weight, 1.02 * recover)
    else {
      // A standing jump needs a backswing. A runner already has one.
      const { d, shoulder, elbow } = limb
      const swing = ramp(windup, 0, 0.8) * (1 - 0.9 * pace)
      const reach = 0.56 + 0.22 * d * m.side * pace - 0.34 * ramp(windup, 0.54, 1)
      shoulder.rotation.x = blend(shoulder.rotation.x, reach, swing)
      shoulder.rotation.z = blend(shoulder.rotation.z, d * 0.25, swing)
      elbow.rotation.set(blend(elbow.rotation.x, -0.4 - 0.24 * dip, swing), 0, 0)
    }
  }
}

export function airborne(actor, s, vy) {
  const { hips, spine, head, limbs, hip, profile, L } = actor
  const { motion: m, speed } = s
  const { leap, side, hang } = m
  const spring = leap === 'spring',
    bound = leap === 'bound',
    hurdle = leap === 'hurdle',
    loaded = leap === 'loaded',
    launch = leap === 'launch',
    dismount = leap === 'dismount'
  const falling = dismount || leap === 'drop'
  const variation = m.accent === 1 ? 1 : m.accent === 2 ? -1 : 0
  const from = pushOff.get(m)
  const drive = ramp(speed, 0.4, 1.72)
  const run = ramp(speed, 1.9, 4.8)
  const pace = ramp(speed, 0.4, 4.7)
  // The hands swing first. Knees crest in turn, then the leading shin
  // unfolds. Only prepare for impact once the landing surface is in reach.
  const rise = ramp(hang, 0.043, 0.334)
  const fall = ramp(-vy, -1.46, 5.2)
  const extend = 1 - ramp(m.untilGround ?? 0.4, 0, 0.228)
  const flight = ramp(hang, 0, hang + (m.untilGround ?? 0.4))
  const cast = sin(PI * flight)
  const driveKnee = sin(PI * ramp(hang, 0.04, 0.355))
  const tuck = (0.48 + 0.52 * rise) * (1 - 0.35 * fall)
  const tilt = spring ? 0.092 : hurdle ? 0.39 : bound ? 0.295 : falling ? 0.03 : loaded ? 0.05 : 0.202
  const twist = spring || loaded ? 0.075 : falling ? -0.12 : bound ? 0.32 : 0.224
  const lean = blend(0.058 + tilt * tuck + 0.047 * (fall - driveKnee), 0.085 + 0.16 * pace, extend)
  const bank = side * (launch || falling ? -0.174 : hurdle ? 0.135 : 0.057) * tuck * (1 - extend)
  const turn = side * blend(twist * (1 - 0.46 * fall), 0.16 * pace, extend)
  const unwind = from ? 1 - ramp(hang, 0, 0.158) : 0
  hips.position.set(-side * 0.019 * cast, hip - blend(0.008 + tuck * 0.041, 0.011 + 0.031 * run, extend), 0)
  hips.rotation.set(0, -0.36 * turn - side * 0.086 * pace * cast, bank * 0.52)
  spine.rotation.set(lean, turn, bank)
  head.rotation.set(-0.68 * lean - 0.15 * (1 - rise) + 0.083 * fall, -0.56 * turn, -0.88 * bank)
  if (unwind) {
    hips.position.lerp(from.seat, unwind)
    hips.quaternion.slerp(from.hips, unwind)
    spine.quaternion.slerp(from.spine, unwind)
    head.quaternion.slerp(from.head, unwind)
  }
  for (const [i, limb] of limbs.entries()) {
    const { thigh, knee, ankle, d, shoulder, elbow, wrist } = limb
    const start = from?.limbs[i]
    const lead = d === side
    let forward = lead ? 0.28 : -0.308
    let lift = lead ? 0.324 : 0.229
    let toe = lead ? 0.1 : 0.65
    let spread = 0.046
    let reach = lead ? 0.675 : -0.94
    let bend = lead ? -0.56 : -1.12
    let open = 0.393
    if (spring) {
      forward = lead ? 0.054 : -0.105
      lift = lead ? 0.266 : 0.178
      toe = lead ? 0.19 : 0.42
      reach = (lead ? -1.28 : -1.67) + 0.17 * variation
      bend = -0.83 + 0.39 * rise
      open = 0.43 + 0.16 * rise + 0.087 * variation
    } else if (bound) {
      forward = lead ? 0.48 : -0.536
      lift = lead ? 0.451 : 0.294
      toe = lead ? 0.42 - 0.54 * rise : 0.99
      reach = lead ? 0.84 : -1.08
      bend = lead ? -0.86 : -1.4
      open = 0.225
    } else if (hurdle) {
      forward = lead ? 0.169 : -0.177
      lift = lead ? 0.505 : 0.441
      spread += 0.074
      reach = lead ? 0.55 : -0.743
      open = lead ? 0.793 : 0.431
    } else if (loaded) {
      forward = lead ? 0.023 : -0.164
      lift = lead ? 0.161 : 0.135
      spread += 0.077
      toe = lead ? 0.116 : 0.34
    } else if (launch || falling) {
      forward = lead ? 0.23 : -0.322
      lift = launch ? (lead ? 0.36 : 0.28) : 0.127
      spread += 0.092
      reach = dismount && lead ? -1.99 + 1.4 * fall : lead ? 0.235 : -0.702
      bend = lead ? -0.37 : -0.655
      open = lead ? 1.36 : 0.904
    }

    // Land in mid-stride. The front shoe finds its planted point while
    // the other heel is still lifted behind it, ready to pass underneath.
    // Will's heel comes up higher behind him at a run than other people's.
    const trailing = lead ? 0 : drive, higher = profile.kind === 'will' ? run : 0
    const landing = landingLead(profile, d, lead, speed) + trailing * (0.056 + 0.07 * run + 0.02 * higher)
    const pitch = lead ? -0.052 * drive : trailing * (0.18 + 0.48 * run)
    // The leading knee rises before the shin unfolds. The other shoe
    // leaves the ground toe last, then the heel folds towards the seat.
    const stride = ramp(hang, 0.064, lead ? 0.396 : 0.287)
    const fold = ramp(hang, 0.034, lead ? 0.234 : 0.32)
    const stretch = extend + (1 - extend) * fall * (lead ? 0.43 : 0.24)
    const sweep = (lead ? -0.082 * driveKnee : 0.118 * fall) * pace
    const footZ = blend(blend(lead ? 0.007 : -0.276, forward, stride) + sweep, landing, stretch)
    const clearance = (lift + 0.022 * variation) * ((lead ? 0.43 : 0.24) * (1 - fold) + fold)
        + (lead ? 0.044 * driveKnee : 0.066 * fall) * pace
    const footY = 0.079 + blend(clearance, trailing * (0.086 + 0.262 * run + 0.068 * higher), stretch)
    const footX = thigh.position.x + blend(d * spread, restingStance(profile, d), extend)
    const legDrive = start ? ramp(hang, 0, lead ? 0.167 : 0.183) : 1
    hipJoint(hips, thigh, joint)
    bendLeg(
      hips,
      thigh,
      knee,
      blend(start?.foot.x ?? footX, footX, legDrive) - joint.x,
      joint.y - blend(start?.foot.y ?? footY, footY, legDrive),
      blend(start?.foot.z ?? footZ, footZ, legDrive) - joint.z,
      L,
    )
    const heading = blend(d * 0.085, restingHeading(profile, d), extend)
    aimShoe(thigh, knee, ankle, blend(toe, pitch, stretch), heading, 0, hips)
    if (legDrive < 1) ankle.quaternion.slerp(start.shoe, 1 - legDrive)

    // The hands keep travelling through the top of the arc. Let the
    // elbows open on descent before bracing for impact.
    reach += (spring ? 0.8 : lead ? -0.41 : 0.39) * fall + 0.082 * variation
    reach += (lead ? 0.16 : -0.23) * driveKnee * pace
    bend += 0.24 * fall + (lead ? 0.21 : -0.1) * cast * pace
    open += 0.24 * fall + 0.038 * variation + 0.078 * cast
    shoulder.rotation.set(reach, -d * 0.136, d * open)
    elbow.rotation.set(min(-0.085, bend), 0, 0)
    wrist.rotation.set(-0.21 + 0.38 * fall, d * 0.063, -d * 0.17)
    brace(limb, side, pace, 0, extend)
    const swing = start ? 1 - ramp(hang, 0, spring ? 0.256 : lead ? 0.224 : 0.205) : 0
    if (start) {
      const height = start.height + (lead ? 0.009 : 0.024) * rise
      shoulder.position.y = blend(height, shoulder.position.y, extend)
      shoulder.position.z = blend(start.advance, (lead ? -0.024 : 0.024) * cast, 1 - swing)
    }
    if (swing) {
      shoulder.quaternion.slerp(start.shoulder, swing)
      elbow.rotation.x = blend(elbow.rotation.x, start.bend, swing)
      wrist.quaternion.slerp(start.wrist, swing)
    }
  }
}
