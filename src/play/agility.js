import { clamp, delta, smooth } from '../lab/encounter.js'
import { airborne, contact, landTime, rememberPushOff } from './jumpPose.js'
import { traverse } from './traverse.js'
import { gripPose } from './gripPose.js'
import { onDeck } from './route.js'
const { sin, cos, atan2, hypot, min, max, abs, exp, PI, sqrt } = Math
const blend = (x, y, q) => x + (y - x) * q
const ramp = (v, l, h) => smooth((v - l) / (h - l))

// Drive the free knee up first. In a running flight interval both feet
// can be loose, so follow the knee that is already coming through.
function leadingSide(s, speed) {
  const [a, b] = s.feet?.legs || []
  if (a && b && speed > 0.35) {
    if (a.planted !== b.planted) return a.planted ? b.side : a.side
    return a.thigh.rotation.x < b.thigh.rotation.x ? a.side : b.side
  }
  return -s.motion.side
}

// Test the corridor covered while the feet would clear a chest. This
// changes the pose only. Actual contact still comes from the solid deck.
function crossingChest(s, direction, speed, hurdles) {
  if (speed < 0.4 || s.y > 0.1) return false
  const dx = sin(direction),
    dz = cos(direction)
  return hurdles.some((b) => {
    if (b.top >= 1) return false
    const x = b.x - s.x,
      z = b.z - s.z
    const along = x * dx + z * dz
    return (
      along > 0 &&
      along < 0.55 * speed + 0.5 * (b.w * abs(dx) + b.d * abs(dz)) &&
      abs(x * dz - z * dx) < 0.5 * (b.w * abs(dz) + b.d * abs(dx)) + 0.1
    )
  })
}

// Look ahead to the point on the downward arc that intersects each
// board. Passing above a chest is not the same as landing on its lid.
function timeToGround(s, surfaces, vy) {
  const time = (level) => (vy + sqrt(vy * vy + 35.6 * (s.y - level))) / 17.8
  let timeLeft = time(0)
  if (vy < 0) {
    for (const b of surfaces) {
      if (b.top > s.y) continue
      const t = time(b.top)
      if (t < timeLeft && t < 0.23 && onDeck(b, s.x + s.vx * t, s.z + s.vz * t)) timeLeft = t
    }
  }
  return timeLeft
}

const pivotTime = 0.251
const loadPulse = (elapsed, peak, end) => ramp(elapsed, 0, peak) * (1 - ramp(elapsed, peak, end))

// Position and velocity are world metres. During a grab or climb the
// point of contact drives the body. On release, gravity takes over.
//
// `terrain` is what the place offers to climb, all optional:
//   ladders   boxes { x, z, w, d, top } with a ladder up the face towards +z
//   hurdles   low boxes Will hurdles rather than skips over at speed
//   course    the decks, ropes and rules for traverse.js (setCourse)
export function agility(s, terrain, sound, indoors) {
  const { ladders = [], hurdles = [], course } = terrain || {}
  const grips = traverse(s, sound)
  if (course) grips.setCourse(course)
  const blank = () => ({
    vy: 0,
    air: false,
    hang: 0,
    queue: 0,
    grace: 0.1,
    squat: 0,
    land: 0,
    skid: 0,
    cool: 0,
    climb: null,
    side: 1,
    compress: 0,
  })
  s.motion ??= blank()
  s.y ??= 0
  function reset() {
    s.motion = blank()
    s.y = 0
    s.freeFeet = false
  }
  const a = () => s.motion
  function floor() {
    if (s.storey || a().swim) return 0
    for (const b of grips.decks()) {
      if ((!b.overhead || s.y >= b.top - 0.13) && onDeck(b, s.x, s.z)) return b.top
    }
    return 0
  }
  function jump() {
    if (a().swim || a().climb?.storey || (!s.storey && grips.jump())) return
    const m = a()
    if (m.climb) {
      // A jump off a ladder always pushes away from its face.
      const b = ladders[m.climb.i]
      s.z = max(s.z, b.z + b.d / 2 + 0.44)
      m.side = m.climb.rung % 2 ? 1 : -1
      m.leap = 'dismount'
      m.climb = null
      m.air = true
      m.grace = m.queue = m.hang = 0
      m.vy = 3.3
      s.vz = 2.8
      s.angle = 0
      return
    }
    if (!m.squat) m.queue = 0.155
  }
  function ladder() {
    if (!ladders.length || a().climb || a().air || a().squat || a().swim) return null
    for (let i = 0; i < ladders.length; i++) {
      const b = ladders[i],
        edge = b.z + b.d / 2
      const down = s.y >= b.top - 0.04
      if (abs(s.x - b.x) > 1.14 || abs(s.z - (edge + (down ? -0.41 : 0.87))) > (down ? 0.86 : 1.12)) continue
      return [
        down ? 'Climb down' : 'Climb ladder',
        () => {
          if (a().climb || a().air) return
          s.react = null
          s.vx = s.vz = 0
          s.motion = blank()
          a().climb = { i, down, startX: s.x, startZ: s.z, angle: s.angle, t: 0, rung: 0 }
        },
      ]
    }
  }
  function climb(l, dt) {
    const b = ladders[l.i]
    const e = b.z + b.d / 2
    l.t += dt * (l.down ? 1.24 : 1)
    const seat = ramp(l.t, 0, 0.25)
    const q = l.down ? 1 - clamp((l.t - 0.25) / 2.08) : clamp((l.t - 0.25) / 2.08)
    const h = clamp(q / 0.84),
      stride = h * 9
    const end = ramp(q, 0.83, 1)
    const t = PI * stride
    const rise = h - 0.011 * sin(t * 2)
    s.x = blend(l.startX, b.x + 0.043 * sin(t), seat)
    s.z = blend(l.startZ, e + 0.863 - 0.476 * rise - 0.984 * end, seat)
    s.y = b.top * rise + 0.082 * sin(PI * end)
    s.angle = l.angle + delta(PI, l.angle) * seat
    s.vx = s.vz = 0
    s.freeFeet = true
    if (l.rung !== Math.floor(stride)) {
      sound('rung', s)
      l.rung = Math.floor(stride)
    }
    l.weight = seat * (1 - end)
    l.stride = stride
    if (l.t >= 2.33) {
      s.y = l.down ? 0 : b.top
      a().climb = null
      a().land = 0.16
      a().impact = 0.46
      s.freeFeet = false
    }
  }
  function drive(ix, iz, age, dt) {
    const m = a()
    if (m.climb) {
      if (m.climb.storey) m.climb.step(s, dt, sound)
      else climb(m.climb, dt)
      return
    }
    if (!s.storey && age > 0.26 && grips.drive(ix, iz, dt)) return
    const speed = hypot(s.vx, s.vz),
      requested = hypot(ix, iz)
    const moving = requested > 0.01
    // Something took away a good part of the way he made on the last step:
    // a wall, a load or a person is holding him.
    const held = m.made && hypot(m.made[0] - s.vx, m.made[1] - s.vz) > 0.3 * max(0.5, hypot(m.made[0], m.made[1]))
    m.made = null
    const toward = moving ? atan2(ix, iz) : s.angle
    // Keep the heading the player chose. Only the part of the drive
    // going into a load is limited by the footing available to push it.
    if (m.push && !m.air && !m.queue && !m.squat) {
      const { nx, nz, gap } = m.push
      const limit = 1.31 + 0.124 * requested + 4 * gap
      const excess = min(0, ix * nx + iz * nz + limit)
      ix -= nx * excess
      iz -= nz * excess
    }
    // After a blow, let the checking foot take weight before pushing into
    // the load again. Backing out or steering past stays responsive.
    if (m.bump) {
      const { time, nx, nz, force } = m.bump
      const since = s.clock - time
      const pressure = min(0, ix * nx + iz * nz)
      const check = (1 - ramp(since, 0.075 * force, 0.1 + 0.18 * force)) * min(1, force * 2)
      ix -= nx * pressure * check
      iz -= nz * pressure * check
      if (since > 0.55) m.bump = null
    }
    const heading = speed > 0.21 ? atan2(s.vx, s.vz) : s.angle
    const alignment = cos(toward - heading)
    const foot = floor()
    m.land = max(0, m.land - dt)
    m.cool = max(0, m.cool - dt)
    if (!m.air && !m.squat && s.y > foot + 0.05) {
      m.lastLip = grips.below(0.18)
      m.leap = 'drop'
      m.side = leadingSide(s, speed)
      m.air = true
      m.hang = m.land = m.skid = m.vy = 0
    }
    // Buffer a press just before landing and allow a short late take-off.
    if (m.queue > 0 && m.grace > 0 && age > 0.26) {
      const pace = max(speed, requested)
      m.queue = m.land = m.skid = 0
      m.side = leadingSide(s, speed)
      m.accent = ((m.accent ?? -1) + 1) % 3
      if (s.carryingBarrel) m.leap = 'loaded'
      else if (s.y > 1) m.leap = 'launch'
      else if (!s.storey && crossingChest(s, toward, pace, hurdles)) m.leap = 'hurdle'
      else if (pace > 3.15) m.leap = 'bound'
      else m.leap = pace > 0.4 ? 'skip' : 'spring'
      // Take a little longer to gather from rest. Keep a running takeoff
      // short enough to jump on the current stride.
      m.load = m.squat = m.air ? 0.001 : blend(0.126, 0.078, ramp(pace, 0, 4.5))
    }
    m.queue = max(0, m.queue - dt)
    if (m.squat > 0) {
      m.squat = max(0, m.squat - dt)
      if (!m.squat) {
        m.lastLip = null
        m.air = true
        m.vy = indoors() ? 3.5 : s.carryingBarrel ? 4.91 : 6.05
        m.hang = 0
        m.grace = 0
        sound('launch', s)
      }
    }
    if (m.air) {
      m.hang += dt
      m.grace = max(0, m.grace - dt)
      s.y += m.vy * dt - 8.9 * dt * dt
      m.vy -= 17.8 * dt
      if (s.y <= foot + 0.001 && m.vy < 0) {
        m.lastLip = null
        s.y = foot
        if (!s.storey && grips.roll()) return
        m.land = landTime
        m.impact = clamp(-m.vy * 0.144, 0.28, 1.24)
        m.air = false
        m.vy = 0
        sound('land', s)
      } else m.untilGround = timeToGround(s, s.storey ? [] : grips.decks(), m.vy)
    } else m.grace = 0.106
    // The first part of a reversal still travels in the old direction.
    // Turn the shoulders first, let the hips catch up, then push away.
    if (moving && speed > 3.24 && alignment < -0.32 && !m.cool && !m.air && !m.squat && age > 1.25) {
      m.skid = pivotTime
      m.cool = 0.42
      m.initial = heading
      m.pivot = delta(toward, heading) > 0 ? 1 : -1
      m.side = m.pivot
      m.sx = s.vx
      m.sz = s.vz
      sound('scuff', s)
    }
    if (m.skid > 0 && age < 0.8) m.skid = 0
    if (m.skid > 0) {
      m.skid = max(0, m.skid - dt)
      const q = 1 - m.skid / pivotTime,
        brake = (1 - q) ** 2,
        push = ramp(q, 0.41, 1) * 0.72
      s.vx = m.sx * brake + ix * push
      s.vz = m.sz * brake + iz * push
      const angle = delta(toward, m.initial)
      const turn = abs(angle) > 2.84 ? m.pivot * abs(angle) : angle
      s.angle += clamp(delta(m.initial + turn * ramp(q, 0.04, 1), s.angle), -dt * 19, dt * 19)
    } else {
      // On his feet he takes up the pace asked of him in under a tenth of
      // a second, and stops nearly as quickly. Held against something he
      // gathers way more slowly: at the quick rate one step would give him
      // enough to strike the wall afresh on every step.
      const response = age < 0.155 ? 3.7 : age < 0.39 ? 6.6 : m.air ? (moving ? 5.1 : 1.7) : moving ? (held ? 15 : 26) : 20
      const control = smooth((age - 0.082) / 0.345)
      const alpha = 1 - exp(-response * dt)
      s.vx = blend(s.vx, ix * control, alpha)
      s.vz = blend(s.vz, iz * control, alpha)
      if (!m.air) m.made = [s.vx, s.vz]
      const turnSpeed = m.air ? 7.5 : 13.1
      if (m.turnBack) {
        const q = ramp(m.hang, 0, 0.33)
        s.angle = m.turnBack.angle + m.turnBack.dir * PI * q
        if (q === 1 || !m.air) m.turnBack = null
      } else if (moving && !['swing', 'throw', 'lift'].includes(s.props?.phase))
        s.angle += clamp(delta(toward, s.angle), -dt * turnSpeed, dt * turnSpeed)
    }
    // Keep the ordinary planted solver active through the wind-up and
    // from the first frame of impact. Running can resume on that foot.
    s.freeFeet = !!m.air
    m.compress = 0
    if (m.skid) {
      m.compress = 0.113 * loadPulse(1 - m.skid / pivotTime, 0.43, 1)
    } else if (m.squat) {
      const elapsed = 1 - m.squat / (m.load || 0.055)
      m.compress = (m.leap === 'spring' ? 0.104 : 0.063) * loadPulse(elapsed, 0.49, 1.05)
    } else if (m.land) {
      // A runner can step through a light landing. A long drop needs both knees.
      const running = ramp(speed, 1.7, 4.8) * (1 - ramp(m.impact, 0.94, 1.23))
      m.compress = (0.107 - 0.035 * running) * m.impact * loadPulse(landTime - m.land, 0.095, landTime)
    }
  }
  function debug() {
    const m = a()
    return {
      y: s.y,
      vy: m.vy,
      speed: s.speed,
      angle: s.angle,
      bump: m.bump,
      pushing: m.push?.weight || 0,
      leap: !m.skid && (m.air || m.squat || m.land) ? m.leap : null,
      lead: m.side,
      grip: m.grip && {
        target: m.grip.edge?.name,
        progress: m.grip.q,
        angle: m.grip.angle,
        stride: m.grip.stride,
      },
      guide: grips.guide(),
      action: m.swim && !m.air ? (m.swim.exit ? 'climb-out' : 'swim') : m.grip
        ? m.grip.kind
        : m.climb
          ? 'climb'
          : m.skid
            ? 'skid'
            : m.air
              ? 'air'
              : m.land
                ? 'land'
                : m.squat
                  ? 'crouch'
                  : s.speed > 3
                    ? 'run'
                    : s.speed > 0.21
                      ? 'walk'
                      : 'idle',
    }
  }
  return {
    drive,
    reset,
    jump,
    ladder,
    floor,
    debug,
    drop: grips.drop,
    guide: grips.guide,
    setCourse: grips.setCourse,
  }
}

// Local forward is +Z. The shin and elbow each bend about a single hinge.
export function actionPose(actor, s) {
  const m = s.motion
  if (!m || (m.swim && !m.air)) return
  if (m.grip) {
    // Catching the lip during a fall starts from the airborne posture.
    // The weight shifts to the reaching arm as the turn completes.
    const catching = m.grip.snatch && m.grip.q < 0.36
    if (catching) freePose(actor, s, m.grip.fallVelocity)
    gripPose(actor, s)
    if (!catching) rememberPushOff(m, actor)
    return
  }
  freePose(actor, s, m.vy)
}
// Keep the shoes in the street solver. Gather weight on the outside
// leg, look into the turn, then let the trailing arm catch up.
function pivot({ spine, head, limbs }, m) {
  const t = 1 - m.skid / pivotTime, side = m.pivot
  const check = loadPulse(t, 0.35, 0.82)
  const push = loadPulse(t, 0.66, 1)
  const lean = side * (0.19 * check + 0.16 * push)
  spine.rotation.x += -0.21 * check + 0.128 * push
  spine.rotation.z -= lean
  spine.rotation.y += side * (0.29 * check - 0.19 * push)
  head.rotation.z += 0.68 * lean
  head.rotation.y += side * (0.43 * loadPulse(t, 0.28, 0.73) - 0.12 * push)
  const spread = loadPulse(t, 0.45, 1)
  for (const { d, shoulder, elbow } of limbs) {
    const outside = d !== side
    shoulder.rotation.x = blend(shoulder.rotation.x, outside ? -0.33 : 0.46, 0.65 * spread)
    shoulder.rotation.z += d * (outside ? 0.46 : 0.27) * spread
    elbow.rotation.x = blend(elbow.rotation.x, outside ? -0.94 : -0.65, spread)
  }
}

function freePose(actor, s, vy) {
  const m = s.motion
  if (m.skid) return pivot(actor, m)
  if (!m.climb && !m.air) {
    if (m.land || m.squat) contact(actor, s)
    // On a raised surface the next step may take us over an edge
    // without a deliberate jump. Keep both arms as well as the legs.
    if (m.squat || s.y > 0.05) rememberPushOff(m, actor)
    return
  }
  if (m.air) return airborne(actor, s, vy)
  const { hips, spine, head, height, limbs, L, hip } = actor
  const r = m.climb
  const w = r.weight, stride = r.stride
  const y = hip - 0.046 - 0.052 * w
  hips.position.y = blend(hips.position.y, y, w)
  hips.position.x = blend(hips.position.x, w * 0.027 * sin(stride * PI), w)
  spine.rotation.x = blend(spine.rotation.x, 0.06 + 0.061 * w, w)
  spine.rotation.y = blend(spine.rotation.y, 0.099 * w * sin(stride * PI), w)
  spine.rotation.z *= 1 - w
  head.rotation.x = blend(head.rotation.x, -0.318 * w, w)
  head.rotation.y *= 1 - w
  head.rotation.z *= 1 - w
  for (const { thigh, knee, ankle, d, shoulder, elbow, wrist } of limbs) {
    // Each hand/foot dwells on one step while its partner passes it.
    const step = (offset) => {
      const low = Math.floor((stride + offset) / 2) * 2 - offset
      const lift = clamp(stride - low - 1)
      return { dy: (low + 2 * smooth(lift) - stride) * 0.28, arc: sin(PI * lift) }
    }
    const foot = step(d === 1 ? 0 : 1),
      hand = step(d === 1 ? 1 : 0)
    const forward = (0.29 + 0.17 * foot.dy - 0.097 * foot.arc) / height
    const drop = y - 0.095 - (foot.dy + 0.1 * foot.arc + 0.238) / height
    const hook = Math.min(2.86 - s.y, 1.57 + hand.dy + 0.083 * hand.arc)
    const h = hook / height - y - shoulder.position.y
    const z = (0.46 + 0.16 * hook - 0.122 * hand.arc) / height - 0.07
    const a = elbow.position.length(),
      b = wrist.position.length()
    const len = clamp(hypot(h, z), 0.12, a + b - 0.003)
    const bend = -Math.acos(clamp((len * len - a * a - b * b) / (2 * a * b), -1, 1))
    const reach = -atan2(z, -h) - atan2(b * sin(bend), a + b * cos(bend)) - 0.106
    const spread = 0.05 * d
    const distance = hypot(drop, spread)
    const half = Math.acos(min(0.999, hypot(distance, forward) / (2 * L)))
    const thighPitch = -atan2(forward, distance) - half
    thigh.rotation.set(
      blend(thigh.rotation.x, thighPitch, w),
      0,
      blend(thigh.rotation.z, atan2(spread, drop), w),
      'ZXY',
    )
    knee.rotation.set(blend(knee.rotation.x, 2 * half, w), 0, 0)
    ankle.rotation.x = blend(ankle.rotation.x, 0.018 - thighPitch - 2 * half, w)
    ankle.rotation.z = -thigh.rotation.z
    shoulder.rotation.set(
      blend(shoulder.rotation.x, reach, w),
      shoulder.rotation.y * (1 - w),
      blend(shoulder.rotation.z, d * 0.105, w),
    )
    elbow.rotation.set(blend(elbow.rotation.x, bend, w), 0, 0)
    wrist.rotation.z = blend(wrist.rotation.z, d * w * 0.6, w)
  }
  rememberPushOff(m, actor)
}
