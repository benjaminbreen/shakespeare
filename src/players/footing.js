// Street locomotion. Each shoe owns a point on the cobbles and a heading.
// Integrate the step in world space first, then
// solve both legs together under a common pelvis.
import { Euler, Quaternion, Vector3 } from 'three'

const { cos, sin, abs, hypot, atan2, sqrt, PI, max, min } = Math
const clip = (x, a = 0, b = 1) => max(a, min(b, x))
const mix = (a, b, k) => a + (b - a) * k
// Round the approach to a reach limit without ever passing through it.
const lower = (a, b, range) => min(a, b) - max(0, range - abs(a - b)) ** 2 / (4 * range)
const angle = (t) => atan2(sin(t), cos(t))
function ease(x) {
  const t = clip(x)
  return t * t * (3 - 2 * t)
}
const euler = new Euler()
const inverse = new Quaternion(),
  turn = new Quaternion(),
  joint = new Vector3()

// Share the same stance between the preview, street and touchdown poses.
// The ankle sits behind the centre of the sole when standing at ease.
export const restingLead = (d, side) => (d.kind === 'will' ? -0.026 : -0.041) + side * 0.049 * cos((d.personalSeed ?? d.slot) * 1.395)
export const restingStance = (d, side) => side * (0.029 + 0.017 * sin((d.personalSeed ?? d.slot) * 0.7) + 0.016 * d.weight)
export const restingHeading = (d, side) => side * (0.117 + 0.052 * sin((d.personalSeed ?? d.slot) * 7.7))

const ramp = (x, a, b) => ease((x - a) / (b - a))

// How a person carries themselves on foot, worked out once from their
// recipe. Both walking solvers read it every frame, so a field set later
// (a stick, a limp, a load) shows in the walk at once. Lengths are in
// figure units, which are metres for a person of 177.5 cm; angles are radians.
//   cadence  steps per second against the average. At a given speed a
//            higher cadence means shorter steps.
//   width    how much further apart the heel centres are than the hip joints
//   toeOut   outward turn of each toe while walking
//   arms     size of the arm swing, 1 for the average
//   elbow    bend held in the elbows while walking
//   lean     forward lean of the trunk at an easy walk. It grows with speed.
//   sway     sideways shift and tilt of the pelvis over the standing leg, 1 for the average
//   bounce   rise and fall of the pelvis, 1 for the average
//   knee     bend kept in the standing knee, 1 for the average
//   head     forward carriage of the head and neck
//   limp     share of the stance taken from the favoured leg, 0 for most people
//   favour   the favoured leg, -1 or 1 (a limb's d)
//   load     0 with free hands, 1 with a load carried in front. The City sets it.
export function bearing(d) {
  const hash = (k) => {
    const v = sin((d.seed ?? d.slot) * k + 0.37) * 43758.5453
    return v - Math.floor(v)
  }
  // Signed variation, -1 to 1, so two people of one age and build differ.
  const vary = (k) => 2 * hash(k) - 1
  const age = d.age ?? 30
  const old = ramp(age, 46, 76),
    young = 1 - ramp(age, 19, 32),
    child = 1 - ramp(age, 8, 17)
  const heavy = clip(d.weight || 0),
    light = clip(-(d.weight || 0))
  const stoop = clip(d.stoop || 0)
  const tall = clip(((d.height ?? 170) - 168) / 22, -1, 1)
  const wrapped = { cloak: 0.75, longcloak: 0.22, gown: 0.6 }[d.outer] ?? 1
  const limps = d.aid === 'crutch' || (d.kind !== 'will' && age >= 24 && hash(5.3) < 0.06 + 0.1 * old)
  return {
    // Children take quick light steps; the old, short ones.
    cadence: 1 + 0.1 * old + 0.04 * young + 0.14 * child + 0.04 * heavy - 0.045 * (d.legs || 0) - 0.035 * tall + 0.05 * vary(1.7),
    width: 0.012 + 0.05 * heavy + 0.035 * old - 0.015 * light + 0.012 * vary(2.9),
    toeOut: 0.09 + 0.07 * old + 0.05 * heavy + 0.035 * vary(3.1),
    // Arms swing less inside a cloak or a long gown, which they hold close.
    arms: clip(1 - 0.42 * old - 0.12 * heavy + 0.14 * young + 0.18 * vary(4.3), 0.45, 1.3) * wrapped,
    elbow: 0.2 + 0.14 * old + 0.05 * heavy + 0.05 * vary(6.1),
    // A porter under a knot bends forward to carry the load on his back.
    lean: 0.035 + 0.085 * old + 0.03 * stoop + 0.02 * vary(7.9) + (d.carry === 'knot' ? 0.12 : 0),
    sway: 1 + 0.7 * heavy + 0.35 * old - 0.25 * light + 0.15 * vary(10.1),
    bounce: clip(1 + 0.3 * young + 0.25 * child - 0.5 * old - 0.25 * heavy + 0.15 * vary(8.3), 0.4, 1.4),
    // Small differences between walkers survive even at a shared pace.
    recovery: 1 - 0.24 * old - 0.08 * heavy + 0.085 * vary(13.1),
    follow: 0.08 * vary(12.1),
    bias: 0.07 * vary(14.3),
    knee: 1 + 1.1 * old + 0.25 * heavy,
    head: 0.1 * old + 0.05 * stoop,
    limp: limps ? (d.aid === 'crutch' ? 0.3 : 0.12 + 0.1 * hash(9.7)) : 0,
    favour: hash(11.3) < 0.5 ? -1 : 1,
    load: 0,
  }
}

// Close and distant walkers take the same number of steps per metre.
export function stepRate(v, run, b, profile, stopping = false) {
  return ((stopping ? 2.95 : 1.722) + 0.46 * v - 0.58 * run) * mix(b.cadence * (1 + 0.08 * b.load), 1, run) +
    0.035 * sin((profile.personalSeed ?? profile.slot) * 1.91)
}

export function supportTime(v, rate, lateral = 0, walk = 1 - ease((v - 2.45) / 1.04)) {
  return clip(((0.653 + 0.182 * walk - 0.24 * abs(lateral)) * rate) / max(0.02, v), 0.455, 1.11)
}

// The leading shoe reaches the same spot in flight and on the first
// grounded frame. At a standstill both feet return to their resting spots.
export function landingLead(d, side, front, speed) {
  const run = ramp(speed, 1.9, 4.8)
  return mix(restingLead(d, side), front ? 0.151 + 0.092 * run : -0.147 - 0.162 * run, ramp(speed, 0.4, 1.72))
}

function begin(actor, state, dt) {
  const { root, hips, profile: d, height: h } = actor
  const yaw = root.rotation.y,
    x = root.position.x,
    z = root.position.z
  const legs = actor.limbs.map(({ thigh, knee, ankle, d: side }) => {
    const stance = thigh.position.x + restingStance(d, side)
    const lead = restingLead(d, side)
    const heading = restingHeading(d, side)
    return {
      thigh,
      knee,
      ankle,
      side,
      stance,
      lead,
      heading,
      x: x + h * (cos(yaw) * stance + sin(yaw) * lead),
      z: z + h * (-sin(yaw) * stance + cos(yaw) * lead),
      yaw: yaw + heading,
      planted: true,
      travel: 0,
      pitch: 0,
      lift: 0,
      age: 1,
    }
  })
  const f = {
    root,
    hips,
    legs,
    x,
    z,
    phase: PI / 2,
    next: 0,
    beat: 1,
    step: 0,
    energy: 0,
    hit: 0,
    turn: 0,
    forward: 0,
    rate: 2,
    hurry: 1,
    run: 0,
    cy: 2 * actor.L + 0.048,
  }
  // Leave the rear foot in swing. Restarting with two planted shoes
  // would stop the stride for a beat even when running through a jump.
  if (state.landing && state.speed > 0.4) {
    const run = ramp(state.speed, 1.9, 4.8)
    f.x -= dt * state.vx
    f.z -= dt * state.vz
    f.energy = ramp(state.speed, 0.4, 1.72)
    f.run = run
    f.forward = f.energy
    f.rate = 2.67 + 0.99 * run
    for (const a of legs) {
      const front = a.side === state.landing
      const advance = landingLead(d, a.side, front, state.speed) - a.lead
      a.x += h * sin(yaw) * advance
      a.z += h * cos(yaw) * advance
      if (front) {
        a.age = 0
        a.landing = -0.052 * f.energy
      } else {
        liftFoot(f, a, 0.93 + 0.6 * run, false)
        a.travel = 0.31 + 0.04 * run
        a.x -= dt * state.vx
        a.z -= dt * state.vz
      }
    }
    f.beat = 0.32 + 0.14 * run
    f.phase = f.next * PI * 0.5 + PI * f.beat
  }
  return f
}

// A step usually begins on the regular beat. When shoved or spun around,
// free the trailing or twisted foot early and take a shorter catch step.
function liftFoot(f, a, span, emergency) {
  a.planted = false
  a.travel = 0
  a.until = null
  a.span = span
  a.fromPitch = a.pitch
  a.rollOut = clip((a.toeSpeed || 0) * span / f.rate, 0, 5.4)
  a.run = f.run
  a.effort = clip(f.energy + 0.6 * f.hit + 0.47 * f.turn, 0.23)
  a.catch = emergency || f.hit > 0.19
  f.next = -a.side
  f.beat = 0
}

// Ease the first and last part of the arc, then let the foot pass through
// at speed. A long ease-out makes it kick beyond its landing point, then
// rise a second time to clear the cobbles just before contact.
export function arcTime(u) {
  const shoulder = 0.176
  const d = min(u, 1 - u)
  const t = d / shoulder
  const progress = (d < shoulder ? d * t * (0.5 + 0.15 * (1 - t) ** 2) : d - shoulder / 2) / (1 - shoulder)
  return u > 0.5 ? 1 - progress : progress
}

function swing(f, a, dt, run) {
  // While braking, carry the elevated heel through its arc instead of
  // turning it into a walking step halfway down.
  a.run = mix(a.run, run, 1 - Math.exp(-8 * dt))
  run = a.run
  const prev = a.travel
  const du = (dt * f.rate * f.hurry) / max(0.55, a.span)
  a.effort = mix(a.effort, clip(f.energy + f.hit * 0.41 + 0.52 * f.turn, 0.25), clip(dt * 8))
  // Commit to a contact tick as the shin unfolds. Otherwise an arc
  // ending just past a tick chases the hip for an extra frame and then
  // stops dead. Ease the remaining distance onto that tick.
  let time = (1 - prev) * a.span / (f.rate * f.hurry)
  if (prev > 0.56 && !a.catch && dt > 0 && dt < 0.034) {
    if (a.until == null) a.until = dt * Math.ceil(time / dt)
    time = a.until
    a.until = max(0, time - dt)
    a.travel = time < dt * 1.001 ? 1 : prev + (1 - prev) * dt / time
  } else {
    // A walker moving between pose update rates needs a fresh estimate.
    a.until = null
    a.travel = min(1, prev + du)
  }
  const u = a.travel,
    arc = sin(PI * u)
  // Predict where the hip will be halfway through the next support.
  // Replan the remaining arc as the person accelerates or changes course.
  time = max(0, time - dt)
  const x = a.goalX + f.vx * time,
    z = a.goalZ + f.vz * time
  // A collision just before heel strike cannot move the landing point
  // across the street. Limit retargeting as the foot approaches the ground.
  const progress = arcTime(prev)
  const toward = u === 1 ? 1 : (arcTime(u) - progress) / (1 - progress)
  const budget = dt * (2 + 5.5 * arc + 4.5 * run)
  const distance = max(0.0001, hypot(x - a.x, z - a.z))
  const step = lower(toward * distance, budget, 0.235 * budget) / distance
  a.x = mix(a.x, x, step)
  a.z = mix(a.z, z, step)
  a.yaw += angle(a.goalYaw - a.yaw) * toward
  // Lift the trailing heel promptly. As the knee comes forward, unfold
  // the shin and aim the shoe toward the ground before it bears weight.
  const lift = (0.046 + 0.19 * run) * f.recovery + 0.043 * Number(a.catch) * (1 - run)
  const fold = sin(PI * (u + (0.122 - 0.025 * run) * arc))
  // At speed the foot has upward velocity as it leaves the ground.
  // Carry that push into the first part of the arc as the knee folds.
  const push = 0.109 * run * arc * (1 - u) ** 4
  a.lift = (lift * fold * fold + push) * a.effort
  const kick = sin(PI * clip(u / (0.625 + run * 0.135))) ** 2
  // Finish rolling over the toe as it leaves the ground. Freezing the
  // angle at this point made the trailing knee straighten a second time.
  const roll = mix(a.rollOut, a.fromPitch * (2.98 + 1.16 * run), ease(u / 0.234)) * u * (1 - ease(u / 0.38))
  const heel = ease((u - 0.64) / 0.34)
  a.pitch =
    a.fromPitch * (1 - ease(u / 0.54)) + roll +
    a.effort * ((0.234 + 0.485 * run) * kick - (0.17 - 0.116 * run) * heel) * f.forward
  if (u >= 1) {
    a.planted = true
    a.age = 0
    a.landing = a.pitch
    a.lift = 0
    f.step = a.side
  }
}

// Rotate the whole shoe into the floor plane after knee bend and hip roll.
// On a slope the shoe also rolls across its length to meet the ground.
// Given the pelvis, the angles are measured in the body's frame even
// while the pelvis turns and tilts over the standing leg.
export function aimShoe(thigh, knee, ankle, pitch, yaw, roll = 0, hips = null) {
  inverse.multiplyQuaternions(thigh.quaternion, knee.quaternion)
  if (hips) inverse.premultiply(hips.quaternion)
  ankle.quaternion.setFromEuler(euler.set(pitch, yaw, roll, 'YXZ')).premultiply(inverse.invert())
}

// The hip joint in the body's frame once the pelvis has turned and tilted.
export function hipJoint(hips, thigh, out) {
  return out.copy(thigh.position).applyQuaternion(hips.quaternion).add(hips.position)
}

// Turn and tilt the pelvis for a walk. It turns forward on the side of
// the leading leg, against the shoulders, and drops a little on the side
// of the swinging leg. `lead` is the right foot's distance ahead of the
// left and `stance` runs from -1 (all weight on the left) to 1.
export function pelvis(hips, lead, stance, amount, sway) {
  hips.rotation.y = clip(-0.13 * lead, -0.085, 0.085) * amount
  hips.rotation.z = 0.042 * sway * stance * amount
}

// Bend a leg so its ankle reaches a point given from the hip joint in the
// body's frame: `x` across, `down` below the joint and `z` ahead.
const reach = new Vector3()
export function bendLeg(hips, thigh, knee, x, down, z, L) {
  reach.set(x, -down, z).applyQuaternion(turn.copy(hips.quaternion).invert())
  const across = reach.x,
    drop = -reach.y,
    ahead = reach.z
  const length = hypot(drop, across)
  const bend = Math.acos(clip(hypot(length, ahead) / (2 * L), 0.05, 0.99999))
  thigh.rotation.set(-atan2(ahead, length) - bend, 0, atan2(across, drop), 'ZXY')
  knee.rotation.set(2 * bend, 0, 0)
}

function solveLeg(leg, hips, L, yaw) {
  const { thigh, knee, ankle, tx, tz } = leg
  bendLeg(hips, thigh, knee, tx, hips.position.y + leg.jy - leg.ty, tz, L)
  aimShoe(thigh, knee, ankle, leg.pitch + leg.tilt, angle(leg.yaw - yaw), leg.roll, hips)
}

// The ground under a shoe, measured from the ground under the body: its
// height at the point the shoe pivots on, and its slope along and across
// the shoe. `ground(x, z)` is the street's height in metres. Without it,
// or on level ground, all three are zero and the shoe stands as before.
function underfoot(a, ground, base, pivot, h) {
  a.rise = a.tilt = a.roll = 0
  if (!ground) return
  const fx = sin(a.yaw),
    fz = cos(a.yaw),
    k = 0.11 * h
  a.rise = ground(a.x + fx * pivot * h, a.z + fz * pivot * h) - base
  const along = ground(a.x + fx * k, a.z + fz * k) - ground(a.x - fx * k, a.z - fz * k)
  const across = ground(a.x + fz * k, a.z - fx * k) - ground(a.x - fz * k, a.z + fx * k)
  // Toes down on a falling slope; the outer edge up where the ground rises.
  if (along) a.tilt = -Math.atan(along / (2 * k))
  if (across) a.roll = Math.atan(across / (2 * k))
}

// Call after the person's update, which sets the chest afresh each frame:
// the pelvis turn here is taken back out of the chest.
export function plantFeet(actor, state, dt) {
  const { root, height: h, L, profile } = actor
  const b = actor.bearing ?? (actor.bearing = bearing(profile))
  const { x, y, z } = root.position,
    yaw = root.rotation.y,
    c = cos(yaw),
    s = sin(yaw)
  // The body stands at the ground under its centre. Each shoe is set on
  // the ground under itself, which on a slope lies higher or lower.
  const ground = state.ground,
    base = ground ? ground(x, z) : 0
  let f = state.feet
  if (!f || f.root !== root || hypot(x - f.x, z - f.z) > 0.6 || dt > 0.16) f = state.feet = begin(actor, state, dt)
  const { legs, hips } = f
  f.step = 0
  const m = clip(dt * 21),
    catchUp = clip(dt * 29)
  const actualX = dt > 0 ? (x - f.x) / dt : 0,
    actualZ = dt > 0 ? (z - f.z) / dt : 0
  const turning = clip(abs(angle(yaw - (f.yaw ?? yaw))) / max(0.001, dt) / 6)
  f.x = x
  f.z = z
  f.yaw = yaw
  const speed = hypot(actualX, actualZ)
  const bounded = min(1, 5.35 / max(speed, 0.01))
  f.vx = actualX * bounded
  f.vz = actualZ * bounded
  f.hit = mix(f.hit, state.hit || 0, m)
  const v = min(5.35, speed) / h
  const run = ease((v - 1.86) / 1.79)
  f.run = mix(f.run, run, m)
  f.recovery = mix(b.recovery, 1, f.run) * (1 - 0.09 * b.load)
  f.energy = mix(f.energy, ease(v / 0.89), m)
  const lateral = (c * f.vx - s * f.vz) / max(0.4, speed)
  f.forward = mix(f.forward, (s * f.vx + c * f.vz) / max(0.4, speed), m)
  f.turn = mix(f.turn, turning, m)
  const stopping = v < 0.1 && (f.beat < 1 || legs.some((leg) => !leg.planted))
  // A brisk walk stays near 2½ steps per second. Gain speed through
  // stride length and a distinct flight interval before raising cadence.
  // Each person has their own cadence at a walk; a load shortens the step.
  const rate = clip(
    stepRate(v, run, b, profile, stopping) +
      0.33 * abs(lateral) +
      f.hit * 1.58 +
      turning * 1.81,
    1.65,
    4.68,
  )
  f.rate = mix(f.rate, rate, catchUp)
  const walk = 1 - ease((v - 2.45) / 1.04)
  const span = 2 - supportTime(v, rate, lateral, walk)
  // A limp: the favoured leg bears weight alone for a shorter time, so
  // the sound leg swings through quickly and the favoured one slowly.
  const limp = b.limp * f.energy * (1 - f.run) * (1 - f.hit)
  f.hurry = 1 + limp * (f.next === b.favour ? 1 : -0.6)
  f.beat = min(1, f.beat + dt * f.rate * f.hurry)
  const fromRest = f.energy < 0.5
  const drive = clip(v / 0.78)
  const reach = min(((2 - span) * 0.5) / rate, 0.42 / max(v, 0.01))
  const pressing = f.hit > 0.1
  const coverage = clip(0.8 * drive + f.hit)
  let target,
    priority = -1
  const grounded = Number(legs[0].planted) + Number(legs[1].planted)
  for (const a of legs) {
    // Heels land either side of the line of travel, never across it.
    const width = mix(a.stance, a.thigh.position.x + a.side * (0.5 * b.width + 0.01 * b.load + 0.055 * f.hit), coverage)
    // Aim for a heel strike a little nearer the body than half a stride.
    // The foot is already rolling forward as the hip passes over it.
    const lead = mix(a.lead, -f.forward * (0.096 + 0.047 * f.run), drive)
    a.goalX = x + (width * c + lead * s) * h + f.vx * reach
    a.goalZ = z + (-width * s + lead * c) * h + f.vz * reach
    a.goalYaw = yaw + mix(a.heading, b.toeOut * a.side, drive) + 0.21 * lateral
    // Brake on the first available shoe. An airborne runner brings the
    // leading heel down early. Keep the last contact through the turn,
    // letting the sole scuff over the street if the hips get too far away.
    if (state.skid > 0.041) {
      if (!grounded && a.travel > 0.56 && (1 - a.travel) * a.span > 0.083 * f.rate * f.hurry)
        a.until = min(a.until ?? Infinity, 0.083)
      if (grounded === 1 && a.planted) {
        const tx = x + width * c * h, tz = z - width * s * h
        const offset = hypot(tx - a.x, tz - a.z)
        const slide = min(clip((offset - 0.113 * h) / 0.24) * min(1, dt * 60), dt * 3 / max(0.001, offset))
        a.x = mix(a.x, tx, slide)
        a.z = mix(a.z, tz, slide)
        continue
      }
    }
    const dx = (a.x - x) / h,
      dz = (a.z - z) / h
    const error = hypot(a.goalX - a.x, a.goalZ - a.z) / h
    const twist = abs(angle(a.goalYaw - a.yaw))
    const stretch = hypot(c * dx - s * dz - a.thigh.position.x, s * dx + c * dz)
    a.urgent = stretch > 0.476 + 0.04 * walk * (1 - abs(lateral)) || twist > 0.64
    if (!a.planted) continue
    const alternate = a.side === f.next
    const turn = twist > 0.37
    const activity = v > 0.1 || turn || error > (pressing ? 0.073 : 0.049)
    const ready = (f.beat >= 1 || (stopping && grounded === 2)) && activity && (grounded === 2 || span > 1)
    const emergency = a.urgent && (grounded === 2 || f.beat > 0.405 || stretch > 0.424)
    if (!ready && !emergency) continue
    const score = error + 0.18 * twist + (alternate ? 0.09 : 0) + (a.urgent ? 0.42 : 0)
    if (score > priority) {
      target = a
      priority = score
    }
  }
  if (target) liftFoot(f, target, fromRest ? min(span, 0.82) : span, target.urgent && f.beat < 0.89)
  const stridePhase = (f.next === 1 ? PI / 2 : -PI / 2) + PI * f.beat
  // Follow the footfalls without snapping the shoulders to a new angle
  // whenever contact occurs a fraction of a frame early or late.
  const advance = f.beat < 1 ? PI * dt * f.rate * f.hurry : 0
  const error = angle(stridePhase - f.phase - advance)
  f.phase = angle(f.phase + advance + clip(error * (1 - Math.exp(-14 * dt)), -dt * 8, dt * 8))
  let weight = 0
  for (const a of legs) {
    if (!a.planted) swing(f, a, dt, f.run)
    else {
      a.age += dt
      const heel = (a.landing || 0) * (1 - ease(a.age / (0.066 - 0.033 * f.run)))
      const distance = ((x - a.x) * s + (z - a.z) * c) / h
      const u = clip((distance - (0.158 - 0.078 * f.run)) / 0.48)
      const toe = u * u * (2.94 - 1.93 * u + 0.155 * u * u)
      // Complete the roll even if the body suddenly stops. Flattening
      // a trailing foot here pulls the hips sharply down before it can lift.
      const pitch = heel + toe * (0.713 + 0.086 * f.run)
      a.toeSpeed = (pitch - a.pitch) / max(dt, 0.001)
      a.pitch = pitch
    }
    // An abrupt turn can rotate the chest by half a circle during a
    // single step. Let the supporting foot pivot around the sole centre.
    const twist = angle(a.yaw - yaw)
    if (abs(twist) > 0.545) {
      const old = a.yaw
      a.yaw = yaw + Math.sign(twist) * 0.545
      if (a.planted) {
        a.x += h * 0.057 * (sin(old) - sin(a.yaw))
        a.z += h * 0.057 * (cos(old) - cos(a.yaw))
      }
    }
    weight -= a.side * (a.planted ? 0 : sin(PI * a.travel))
  }
  const shift = mix(hips.position.x, weight * ((0.029 - 0.011 * f.run) * b.sway + 0.015 * f.hit), clip(f.energy + f.turn))
  f.shift = mix(f.shift ?? shift, shift, 1 - Math.exp(-31 * dt))
  hips.position.x = f.shift
  // The pelvis turns with the leading leg and drops on the side of the
  // swinging one. The chest turns back the other way and stays level.
  const ahead = (a) => ((a.x - x) * s + (a.z - z) * c) / h
  const left = legs[0].side < 0 ? legs[0] : legs[1]
  const right = left === legs[0] ? legs[1] : legs[0]
  const single = left.planted === right.planted ? null : left.planted ? left : right
  const other = single === left ? right : left
  const arc = single ? sin(PI * other.travel) : 0
  const walking = f.energy * (1 - f.run)
  pelvis(hips, ahead(right) - ahead(left), single ? single.side * arc : 0, f.energy * (1 - 0.6 * f.run) * (1 - f.hit), b.sway)
  actor.spine.rotation.y -= hips.rotation.y
  // A limping walker leans over the favoured leg while it carries them.
  const favoured = single?.side === b.favour ? limp * arc : 0
  actor.spine.rotation.z -= 0.8 * hips.rotation.z + 0.5 * b.favour * favoured
  const stepSize = ease((v - 0.7) / 1.6)
  // At a walk the standing leg sets the height of the pelvis: it rises
  // over the leg at mid-stance and falls as the weight passes between
  // the feet. A run keeps its own rhythm.
  // The next contact comes earlier in a walk and later in a run.
  // Keep the weight transfer aligned through a jog and let a loaded
  // knee absorb the impact before the pelvis starts up again.
  const strike = span - 1 - 0.5 * dt * f.rate
  f.strike = mix(f.strike ?? strike, strike, m)
  const cycle = 2 * (f.phase - PI * (0.5 + f.strike))
  const runBob = -0.03 * cos(cycle - 0.93)
  let plantedLimit = Infinity
  const nominal = 2 * L + 0.06
  // Carry the weight across the change of foot. A heel rising behind
  // the body must not produce a second upward jolt before contact.
  const walkDrop = (0.017 + 0.031 * stepSize) * (0.5 + 0.5 * cos(cycle - 0.24))
  let hipY =
    mix(hips.position.y, nominal + mix(0.018 - walkDrop, -0.013 + runBob, f.run), f.energy) -
    0.079 * f.hit -
    // A stoop to the ground (`crouch`) goes further than any step's dip.
    clip(state.dip || 0, 0, 0.12 + (state.crouch || 0))
  for (const a of legs) {
    // Roll around the shoe tip or heel. Its world position stays fixed
    // while the rest of the foot tips up or down.
    const pivot = a.pitch >= 0 ? 0.19 : -0.076
    underfoot(a, ground, base, pivot, h)
    // The heel-to-toe roll and the slope together turn the shoe about its pivot.
    const pitch = a.pitch + a.tilt
    const off = pivot * (1 - cos(pitch)) + 0.079 * sin(pitch)
    const dx = (a.x - x) / h + sin(a.yaw) * off,
      dz = (a.z - z) / h + cos(a.yaw) * off
    // Measure each shoe from its own hip joint.
    hipJoint(hips, a.thigh, joint)
    a.jx = joint.x
    a.jy = joint.y - hips.position.y
    a.jz = joint.z
    a.tx = c * dx - s * dz - a.jx
    a.tz = s * dx + c * dz - a.jz
    a.ty = 0.079 * cos(pitch) + pivot * sin(pitch) + a.lift - y / h + a.rise / h
    // The same height measured from the shoe's own ground, for its shadow.
    a.sole = 0.079 * cos(a.pitch) + pivot * sin(a.pitch) + a.lift - y / h
    // The supporting foot determines pelvis height. A swinging foot
    // has room to lift instead of dragging the entire body down.
    const free = a.planted ? 0 : ease(7 * a.travel) * ease(7 * (1 - a.travel))
    if (free) {
      const reach = hypot(a.tx, a.tz)
      const amount = 1 - free * max(0, 1 - 0.565 / max(0.001, reach))
      a.tx *= amount
      a.tz *= amount
    }
    const available = sqrt(max(0, (2 * L - 0.003) ** 2 - a.tx ** 2 - a.tz ** 2))
    if (a.planted) {
      // The knee gives as the foot takes the weight, then straightens
      // until it is almost straight under the body.
      const beats = a.age * f.rate
      const loading = ease(beats / 0.17) * (1 - ease((beats - 0.2) / 0.28))
      const favoured = a.side === b.favour ? 1 + 2 * limp : 1
      // Even a few millimetres short of full reach bends the knee by
      // degrees, so the margin is the bend itself.
      const flex = mix(0.107, b.knee * favoured * (0.1 + 0.2 * loading), walking)
      const leg = 2 * L * cos(flex / 2)
      plantedLimit = min(plantedLimit, sqrt(max(0, leg ** 2 - a.tx ** 2 - a.tz ** 2)) + a.ty - a.jy)
    } else if (a.travel > 0.7) {
      // Anticipate the next heel strike when a catch step shifts the beat.
      const gx = (a.goalX - x) / h,
        gz = (a.goalZ - z) / h
      const side = c * gx - s * gz - a.jx
      const lead = s * gx + c * gz - 0.009 * f.forward - a.jz
      const below = ground ? (ground(a.goalX, a.goalZ) - base) / h : 0
      const landing = 0.087 + below - a.jy + sqrt(max(0, (2 * L - 0.003) ** 2 - side ** 2 - lead ** 2))
      hipY = lower(hipY, landing + (0.84 * (1 - a.travel) * a.span) / f.rate, 0.015)
    }
    // Begin absorbing the landing before the heel hits. Even with the
    // shin out in front, a runner keeps some flex in the leading knee.
    const absorb = f.run ** 2 * (0.005 * ease((a.travel - 0.72) / 0.24) + 0.011 * ease((a.travel - 0.91) / 0.09))
    a.extend = available - 0.024 * sin(PI * a.travel) ** 2 - absorb
  }
  // A springy walker dips further between the feet; an old one rises
  // less over the standing leg.
  const dip = walking * (max(0, b.bounce - 1) * 0.016 * (1 - arc) + max(0, 1 - b.bounce) * 0.016 * arc)
  const low = nominal - 0.179
  const limit = 0.53 + 0.28 * f.run + 1.24 * f.hit + (state.dip ? 1.5 : 0)
  const targetY = clip(hipY, max(low, f.cy - dt * limit), f.cy + dt * limit)
  f.cy = lower(plantedLimit - dip, targetY, 0.001 + 0.014 * f.energy)
  hips.position.y = f.cy
  for (const a of legs) {
    if (!a.planted) {
      const height = f.cy + a.jy - a.ty
      const extra = height - lower(height, a.extend, (0.052 + 0.038 * f.run) * sin(PI * a.travel) + 0.005)
      a.sole += extra
      a.ty += extra
    }
    solveLeg(a, hips, L, yaw)
  }
  return f
}
