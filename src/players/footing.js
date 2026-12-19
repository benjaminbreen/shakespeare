// Street locomotion. Each shoe owns a point on the cobbles and a heading.
// Integrate the step in world space first, then
// solve both legs together under a common pelvis.
import { Euler, Quaternion } from 'three'

const { cos, sin, abs, hypot, atan2, sqrt, PI, max, min } = Math
const clip = (x, a = 0, b = 1) => max(a, min(b, x))
const mix = (a, b, k) => a + (b - a) * k
const angle = (t) => atan2(sin(t), cos(t))
function ease(x) {
  const t = clip(x)
  return t * t * (3 - 2 * t)
}
const euler = new Euler()
const inverse = new Quaternion()

// Share the same stance between the preview, street and touchdown poses.
// The ankle sits behind the centre of the sole when standing at ease.
export const restingLead = (d, side) => -0.041 + side * 0.049 * cos(d.slot * 1.395)
export const restingStance = (d, side) => side * (0.029 + 0.017 * sin(d.slot * 0.7) + 0.016 * d.weight)
export const restingHeading = (d, side) => side * (0.117 + 0.052 * sin(d.slot * 7.7))

function begin(actor) {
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
  return {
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
    run: 0,
    cy: 2 * actor.L + 0.048,
  }
}

// A step usually begins on the regular beat. When shoved or spun around,
// free the trailing or twisted foot early and take a shorter catch step.
function liftFoot(f, a, span, emergency) {
  a.planted = false
  a.travel = 0
  a.span = span
  a.fromPitch = a.pitch
  a.effort = clip(f.energy + 0.6 * f.hit + 0.47 * f.turn, 0.23)
  a.catch = emergency || f.hit > 0.19
  f.next = -a.side
  f.beat = 0
}

// Ease the first and last part of the arc, then let the foot pass through
// at speed. A long ease-out makes it kick beyond its landing point, then
// rise a second time to clear the cobbles just before contact.
export function arcTime(u) {
  const shoulder = 0.094
  const d = min(u, 1 - u)
  const progress = (d < shoulder ? (d * d) / (2 * shoulder) : d - shoulder / 2) / (1 - shoulder)
  return u > 0.5 ? 1 - progress : progress
}

function swing(f, a, dt, run) {
  const prev = a.travel
  const du = (dt * f.rate) / max(0.55, a.span)
  a.effort = mix(a.effort, clip(f.energy + f.hit * 0.41 + 0.52 * f.turn, 0.25), clip(dt * 8))
  a.travel = min(1, prev + du)
  const u = a.travel,
    arc = sin(PI * u)
  // Predict where the hip will be halfway through the next support.
  // Replan the remaining arc as the person accelerates or changes course.
  const time = ((1 - u) * a.span) / f.rate
  const x = a.goalX + f.vx * time,
    z = a.goalZ + f.vz * time
  // A collision just before heel strike cannot move the landing point
  // across the street. Limit retargeting as the foot approaches the ground.
  const progress = arcTime(prev)
  const toward = u === 1 ? 1 : (arcTime(u) - progress) / (1 - progress)
  const budget = dt * (2 + 6 * arc + 4 * run)
  const step = min(toward, budget / max(0.0001, hypot(x - a.x, z - a.z)))
  a.x = mix(a.x, x, step)
  a.z = mix(a.z, z, step)
  a.yaw += angle(a.goalYaw - a.yaw) * toward
  // Lift the trailing heel promptly. As the knee comes forward, unfold
  // the shin and aim the shoe toward the ground before it bears weight.
  const lift = 0.044 + 0.2 * run + 0.046 * Number(a.catch) * (1 - run)
  const fold = sin(PI * (u + (0.066 - 0.084 * run) * arc))
  a.lift = lift * fold * fold * a.effort
  const kick = sin(PI * clip(u / (0.61 + run * 0.095))) ** 2
  const heel = sin(PI * clip((u - 0.615) / 0.645)) ** 2
  a.pitch =
    a.fromPitch * (1 - ease(u / 0.49)) +
    a.effort * ((0.222 + 0.487 * run) * kick - (0.152 - 0.088 * run) * heel) * f.forward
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
export function aimShoe(thigh, knee, ankle, pitch, yaw, roll = 0) {
  inverse.multiplyQuaternions(thigh.quaternion, knee.quaternion).invert()
  ankle.quaternion.setFromEuler(euler.set(pitch, yaw, roll, 'YXZ')).premultiply(inverse)
}

function solveLeg(leg, hipY, L, yaw) {
  const { thigh, knee, ankle, tx, tz } = leg
  const dy = hipY - leg.ty
  const down = hypot(dy, tx)
  const bend = Math.acos(clip(hypot(down, tz) / (2 * L), 0.05, 0.99999))
  const roll = atan2(tx, dy),
    pitch = -atan2(tz, down) - bend
  thigh.rotation.set(pitch, 0, roll, 'ZXY')
  knee.rotation.set(2 * bend, 0, 0)
  aimShoe(thigh, knee, ankle, leg.pitch + leg.tilt, angle(leg.yaw - yaw), leg.roll)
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

export function plantFeet(actor, state, dt) {
  const { root, height: h, L, profile } = actor
  const { x, y, z } = root.position,
    yaw = root.rotation.y,
    c = cos(yaw),
    s = sin(yaw)
  // The body stands at the ground under its centre. Each shoe is set on
  // the ground under itself, which on a slope lies higher or lower.
  const ground = state.ground,
    base = ground ? ground(x, z) : 0
  let f = state.feet
  if (!f || f.root !== root || hypot(x - f.x, z - f.z) > 0.6 || dt > 0.16) f = state.feet = begin(actor)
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
  f.energy = mix(f.energy, ease(v / 0.89), m)
  const lateral = (c * f.vx - s * f.vz) / max(0.4, speed)
  f.forward = mix(f.forward, (s * f.vx + c * f.vz) / max(0.4, speed), m)
  f.turn = mix(f.turn, turning, m)
  const stopping = v < 0.1 && (f.beat < 1 || legs.some((leg) => !leg.planted))
  // A brisk walk stays near 2½ steps per second. Gain speed through
  // stride length and a distinct flight interval before raising cadence.
  const rate = clip(
    (stopping ? 2.95 : 1.722) +
      0.46 * v -
      0.58 * run +
      0.035 * sin(profile.slot * 1.91) +
      0.33 * abs(lateral) +
      f.hit * 1.58 +
      turning * 1.81,
    1.65,
    4.68,
  )
  f.rate = mix(f.rate, rate, catchUp)
  const walk = 1 - ease((v - 2.45) / 1.04)
  const support = ((0.653 + 0.182 * walk - 0.24 * abs(lateral)) * rate) / max(0.02, v)
  const span = 2 - clip(support, 0.455, 1.11)
  f.beat = min(1, f.beat + dt * f.rate)
  const fromRest = f.energy < 0.5
  const drive = clip(v / 0.78)
  const reach = min(((2 - span) * 0.5) / rate, 0.42 / max(v, 0.01))
  const pressing = f.hit > 0.1
  const coverage = clip(0.8 * drive + f.hit)
  let target,
    priority = -1
  const grounded = Number(legs[0].planted) + Number(legs[1].planted)
  for (const a of legs) {
    const width = mix(a.stance, a.thigh.position.x + (0.009 + 0.055 * f.hit) * a.side, coverage)
    // Aim for a heel strike a little nearer the body than half a stride.
    // The foot is already rolling forward as the hip passes over it.
    const lead = mix(a.lead, -f.forward * (0.066 + 0.014 * f.run), drive)
    a.goalX = x + (width * c + lead * s) * h + f.vx * reach
    a.goalZ = z + (-width * s + lead * c) * h + f.vz * reach
    a.goalYaw = yaw + mix(a.heading, 0.057 * a.side, drive) + 0.21 * lateral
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
  f.phase = angle(f.phase + clip(angle(stridePhase - f.phase), -dt * 18, dt * 18))
  let weight = 0
  for (const a of legs) {
    if (!a.planted) swing(f, a, dt, f.run)
    else {
      a.age += dt
      const heel = (a.landing || 0) * (1 - ease(a.age / (0.066 - 0.033 * f.run)))
      const distance = ((x - a.x) * s + (z - a.z) * c) / h
      const toe = ease((distance - 0.184) / 0.286)
      // Complete the roll even if the body suddenly stops. Flattening
      // a trailing foot here pulls the hips sharply down before it can lift.
      a.pitch = heel + toe * (0.459 + 0.08 * f.run)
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
  const shift = mix(hips.position.x, weight * (0.034 + 0.015 * f.hit), clip(f.energy + f.turn))
  hips.position.x = shift
  const stepSize = ease((v - 0.7) / 1.6)
  const bob = mix(
    -(0.008 + 0.019 * stepSize) * cos(2 * PI * (f.beat + 0.027)),
    0.026 * cos(2 * PI * (f.beat - 0.154)),
    f.run,
  )
  let plantedLimit = Infinity
  const nominal = 2 * L + 0.06
  let hipY =
    mix(hips.position.y, nominal + 0.007 - 0.02 * stepSize + 0.008 * f.run + bob, f.energy) -
    0.079 * f.hit -
    clip(state.dip || 0, 0, 0.12)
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
    a.tx = c * dx - s * dz - a.thigh.position.x - shift
    a.tz = s * dx + c * dz - hips.position.z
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
    if (a.planted) plantedLimit = min(plantedLimit, available + a.ty)
    else if (a.travel > 0.7) {
      // Anticipate the next heel strike when a catch step shifts the beat.
      const gx = (a.goalX - x) / h,
        gz = (a.goalZ - z) / h
      const side = c * gx - s * gz - a.thigh.position.x - shift
      const lead = s * gx + c * gz - 0.009 * f.forward
      const below = ground ? (ground(a.goalX, a.goalZ) - base) / h : 0
      const landing = 0.087 + below + sqrt(max(0, (2 * L - 0.003) ** 2 - side ** 2 - lead ** 2))
      hipY = min(hipY, landing + (0.82 * (1 - a.travel) * a.span) / f.rate)
    }
    a.extend = available - 0.014 * free
  }
  const low = nominal - 0.179
  f.cy = min(plantedLimit, clip(hipY, max(low, f.cy - dt * 1.84), f.cy + dt * 1.48))
  hips.position.y = f.cy
  for (const a of legs) {
    if (!a.planted && a.ty < f.cy - a.extend) {
      a.sole += f.cy - a.extend - a.ty
      a.ty = f.cy - a.extend
    }
    solveLeg(a, f.cy, L, yaw)
  }
  return f
}
