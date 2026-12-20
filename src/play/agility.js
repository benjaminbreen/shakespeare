import { clamp, delta, smooth } from '../lab/encounter.js'
import { restingLead, restingStance, restingHeading } from '../players/footing.js'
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

const landTime = 0.259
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
    for (const b of grips.decks()) {
      if ((!b.overhead || s.y >= b.top - 0.13) && onDeck(b, s.x, s.z)) return b.top
    }
    return 0
  }
  function jump() {
    if (grips.jump()) return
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
    if (!ladders.length || a().climb || a().air || a().squat) return null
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
      climb(m.climb, dt)
      return
    }
    if (age > 0.26 && grips.drive(ix, iz, dt)) return
    const speed = hypot(s.vx, s.vz),
      requested = hypot(ix, iz)
    const moving = requested > 0.01
    const toward = moving ? atan2(ix, iz) : s.angle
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
      else if (crossingChest(s, toward, pace, hurdles)) m.leap = 'hurdle'
      else if (pace > 3.15) m.leap = 'bound'
      else m.leap = pace > 0.4 ? 'skip' : 'spring'
      m.load = m.squat = m.air ? 0.001 : blend(0.098, 0.058, ramp(pace, 0, 4.5))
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
        if (grips.roll()) return
        m.land = landTime
        m.impact = clamp(-m.vy * 0.144, 0.28, 1.24)
        m.air = false
        m.vy = 0
        sound('land', s)
        pushOff.delete(m)
      } else m.untilGround = timeToGround(s, grips.decks(), m.vy)
    } else m.grace = 0.106
    // The first part of a reversal still travels in the old direction.
    // Turn the shoulders first, let the hips catch up, then push away.
    if (moving && speed > 3.24 && alignment < -0.32 && !m.cool && !m.air && !m.squat && age > 1.25) {
      m.skid = 0.251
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
      const q = 1 - m.skid / 0.251,
        brake = (1 - q) ** 2,
        push = ramp(q, 0.41, 1) * 0.72
      s.vx = m.sx * brake + ix * push
      s.vz = m.sz * brake + iz * push
      const angle = delta(toward, m.initial)
      const turn = abs(angle) > 2.84 ? m.pivot * abs(angle) : angle
      s.angle += clamp(delta(m.initial + turn * ramp(q, 0.04, 1), s.angle), -dt * 19, dt * 19)
    } else {
      const response = age < 0.155 ? 3.7 : age < 0.39 ? 6.6 : m.air ? (moving ? 5.1 : 1.7) : moving ? 15 : 12
      const control = smooth((age - 0.082) / 0.345)
      const alpha = 1 - exp(-response * dt)
      s.vx = blend(s.vx, ix * control, alpha)
      s.vz = blend(s.vz, iz * control, alpha)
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
    s.freeFeet = !!(m.air || m.skid)
    m.compress = 0
    if (m.squat) {
      const elapsed = 1 - m.squat / (m.load || 0.055)
      m.compress = (m.leap === 'spring' ? 0.09 : 0.063) * loadPulse(elapsed, 0.47, 1)
    } else if (m.land) {
      m.compress = 0.101 * m.impact * loadPulse(landTime - m.land, 0.082, 0.246)
    }
  }
  function debug() {
    const m = a()
    return {
      y: s.y,
      vy: m.vy,
      speed: s.speed,
      angle: s.angle,
      leap: !m.skid && (m.air || m.squat || m.land) ? m.leap : null,
      lead: m.side,
      grip: m.grip && {
        target: m.grip.edge?.name,
        progress: m.grip.q,
        angle: m.grip.angle,
        stride: m.grip.stride,
      },
      guide: grips.guide(),
      action: m.grip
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

// Wind-up and landing reuse the walk solver. Away from Cheapside the
// simpler roaming rig has no foot anchors, so shorten each leg around
// its current ankle instead.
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

// Keep the last supported pose through toe-off. The free gait uses a
// different phase, so fading straight from that would swap feet on lift.
const pushOff = new WeakMap()
function rememberPushOff(m, { hips, limbs, spine, head }) {
  let pose = pushOff.get(m)
  if (!pose) {
    pose = { legs: [{}, {}] }
    pushOff.set(m, pose)
  }
  pose.y = hips.position.y
  pose.x = hips.position.x
  pose.z = hips.position.z
  pose.pitch = spine.rotation.x
  pose.twist = spine.rotation.y
  pose.look = head.rotation.x
  for (let i = 0; i < limbs.length; i++) {
    const { thigh, knee, ankle, shoulder, elbow } = limbs[i]
    const leg = pose.legs[i]
    leg.thigh = thigh.rotation.x
    leg.knee = knee.rotation.x
    leg.ankle = ankle.rotation.x
    leg.roll = thigh.rotation.z
    leg.reach = shoulder.rotation.x
    leg.yaw = shoulder.rotation.y
    leg.open = shoulder.rotation.z
    leg.bend = elbow.rotation.x
  }
}
function contact(actor, s) {
  const m = s.motion
  const load = !!m.squat
  const dip = (m.compress || 0) * 10
  const w = load ? ramp(1 - m.squat / (m.load || 0.055), 0, 0.68) : ramp(m.land, 0, 0.218)
  const { spine, head, limbs } = actor
  if (!s.feet && m.compress) compressRig(actor, m.compress)
  const heavy = m.leap === 'loaded'
  const run = ramp(s.speed, 1.2, 4.7)
  const lean = 0.08 + 0.14 * run + (heavy ? 0.16 : 0.37) * dip
  spine.rotation.x = blend(spine.rotation.x, lean, w)
  spine.rotation.y *= 1 - w * 0.64
  head.rotation.x = blend(head.rotation.x, -0.53 * lean + (load ? -0.07 : 0.058), w)
  const arms = load ? w * (1 - 0.72 * run) : w
  for (const { d, shoulder, elbow } of limbs) {
    const side = d * m.side
    const reach = load ? 0.52 + 0.29 * side * run : -0.33 + 0.65 * dip + 0.23 * side * run
    const open = load ? 0.27 : 0.93 - 0.41 * dip
    shoulder.rotation.x = blend(shoulder.rotation.x, reach, arms)
    shoulder.rotation.z = blend(shoulder.rotation.z, d * open, arms)
    elbow.rotation.set(blend(elbow.rotation.x, -0.49 - 0.36 * dip, arms), 0, 0)
  }
}

// Local forward is +Z. The shin and elbow each bend about a single hinge.
export function actionPose(actor, s) {
  const m = s.motion
  if (!m) return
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
function freePose(actor, s, vy) {
  const m = s.motion
  if (!m.climb && !m.air && !m.skid) {
    if (m.land || m.squat) contact(actor, s)
    // On a raised surface the next step may take us over an edge
    // without a deliberate jump. Keep both arms as well as the legs.
    if (m.squat || s.y > 0.05) rememberPushOff(m, actor)
    return
  }
  const { hips, spine, head, height, limbs, L, hip } = actor
  const r = m.climb
  const skid = m.skid ? sin(PI * (1 - m.skid / 0.251)) ** 0.58 : 0
  const grip = r?.weight || 0
  const stride = r?.stride || 0
  const leap = m.air ? m.leap : null
  const spring = leap === 'spring',
    bound = leap === 'bound',
    hurdle = leap === 'hurdle',
    loaded = leap === 'loaded',
    launch = leap === 'launch',
    dismount = leap === 'dismount',
    falling = dismount || leap === 'drop'
  const variation = m.accent === 1 ? 1 : m.accent === 2 ? -1 : 0
  const w = r ? grip : m.air ? ramp(m.hang, 0, falling ? 0.157 : 0.169) : 1
  const from = m.air && w < 1 ? pushOff.get(m) : null
  // Arms lead, then knees crest. Reach for the ground only as it nears.
  const rise = ramp(m.hang, 0.065, 0.304)
  const fall = ramp(-vy, -0.72, 4.3)
  const extend = m.air ? 1 - ramp(m.untilGround ?? 0.4, 0.01, 0.202) : 0
  const tuck = (m.air ? 1 - extend : 0) * (0.54 + 0.46 * rise)
  const tilt = spring ? 0.074 : hurdle ? 0.35 : bound ? 0.286 : falling ? 0.016 : loaded ? 0.057 : 0.196
  const twist = spring || loaded ? 0.045 : falling ? -0.11 : bound ? 0.29 : 0.184
  const y = hip - 0.046 - 0.161 * skid - 0.052 * grip + (m.air ? 0.034 - 0.034 * tuck : 0)
  const run = ramp(s.speed, 1.2, 4.7)
  const lean = m.air
    ? blend(0.064 + tilt * tuck, 0.08 + 0.14 * run, extend)
    : 0.06 - 0.22 * skid + 0.061 * grip
  const bank = m.side * (0.321 * skid + tuck * (launch || falling ? -0.185 : hurdle ? 0.135 : 0.046))
  if (from) hips.position.z = from.z * (1 - w)
  hips.position.y = blend(from?.y ?? hips.position.y, y, w)
  hips.position.x = blend(
    from?.x ?? hips.position.x,
    skid * m.side * 0.084 + grip * 0.027 * sin(stride * PI),
    w,
  )
  spine.rotation.x = blend(from?.pitch ?? spine.rotation.x, lean, w)
  spine.rotation.y = blend(
    from?.twist ?? spine.rotation.y,
    m.side * (twist * tuck - 0.56 * skid) + 0.099 * grip * sin(stride * PI),
    w,
  )
  spine.rotation.z = blend(spine.rotation.z, bank, w)
  head.rotation.x = blend(
    from?.look ?? head.rotation.x,
    m.air ? -0.61 * lean - 0.145 * (1 - rise) + 0.11 * fall : 0.116 * skid - 0.318 * grip,
    w,
  )
  head.rotation.y = blend(head.rotation.y, m.side * (0.419 * skid - 0.71 * twist * tuck), w)
  head.rotation.z = blend(head.rotation.z, -0.62 * bank, w)
  for (const [i, limb] of limbs.entries()) {
    const { thigh, knee, ankle, d, shoulder, elbow, wrist } = limb
    const start = from?.legs[i]
    const lead = d === m.side
    let forward = lead ? 0.103 + skid * 0.352 : -0.079 - skid * 0.126
    let drop = y - 0.082
    let spread = 0.05 + 0.171 * skid
    let reach = 0.16 + skid * (lead ? -0.32 : 0.45)
    let bend = -0.39
    let open = 0.19 + skid * 0.87,
      roll = -d * 0.14
    let toe = 0.018
    if (m.air) {
      // Start with a walking skip. The knee leading through the jump
      // opposes the arm that reaches forward.
      forward = lead ? 0.245 : -0.29
      let lift = lead ? 0.312 : 0.201
      toe = lead ? 0.1 : 0.62
      reach = lead ? 0.655 : -0.96
      bend = lead ? -0.55 : -1.24
      open = 0.33 + 0.34 * fall
      if (spring) {
        // Both feet leave together. Scoop the hands up, then open them.
        forward = lead ? 0.018 : -0.125
        lift = lead ? 0.25 : 0.185
        toe = lead ? 0.19 : 0.376
        reach = (lead ? -1.24 : -1.59) + 0.67 * fall + 0.19 * variation
        bend = -0.68 + 0.23 * rise
        open = 0.46 + 0.34 * rise + 0.19 * variation
      } else if (bound) {
        // A sprint opens into a long split stride, heel tucked behind.
        forward = lead ? 0.23 + 0.226 * rise : -0.536
        lift = lead ? 0.376 : 0.267
        toe = lead ? 0.22 - 0.315 * rise : 0.85
        reach = lead ? 0.928 : -1.19
        bend = lead ? -0.594 : -1.225
        open = 0.252 + 0.42 * fall
      } else if (hurdle) {
        // Clear timber by gathering both heels under the seat.
        forward = lead ? 0.145 : -0.184
        lift = lead ? 0.456 : 0.398
        spread += 0.074
        reach = lead ? 0.546 : -0.723
        open = lead ? 0.897 : 0.467
      } else if (loaded) {
        forward = lead ? 0.023 : -0.164
        lift = lead ? 0.161 : 0.135
        spread += 0.077
        toe = lead ? 0.116 : 0.34
      } else if (launch || falling) {
        // Balance with one arm high on release from a ladder. On a long
        // descent, uncurl into a wider stance before impact.
        forward = lead ? 0.23 : -0.322
        lift = launch ? (lead ? 0.36 : 0.28) : 0.127
        lift *= 1 - 0.44 * fall
        spread += 0.092
        reach = dismount && lead ? -1.99 + 1.4 * fall : lead ? 0.235 : -0.702
        bend = lead ? -0.37 : -0.655
        open = (lead ? 1.36 : 0.904) + 0.21 * fall
      }
      // The trailing foot folds later, swinging underneath for contact.
      forward = blend(lead ? -0.012 : -0.279, forward, ramp(m.hang, 0.041, lead ? 0.24 : 0.31))
      forward = blend(forward, restingLead(actor.profile, d), extend)
      drop -= (lift + 0.023 * variation) * tuck
      toe *= 1 - extend
      spread = blend(spread, d * restingStance(actor.profile, d), extend)
      reach = blend(reach + 0.097 * variation, -0.33 + 0.23 * d * m.side * run, extend)
      bend = blend(bend, -0.49, extend)
      open = blend(open + 0.054 * variation, 0.93, extend)
    } else if (r) {
      // Each hand/foot dwells on one step while its partner passes it.
      const step = (offset) => {
        const low = Math.floor((stride + offset) / 2) * 2 - offset
        const lift = clamp(stride - low - 1)
        return { dy: (low + 2 * smooth(lift) - stride) * 0.28, arc: sin(PI * lift) }
      }
      const foot = step(d === 1 ? 0 : 1),
        hand = step(d === 1 ? 1 : 0)
      forward = (0.29 + 0.17 * foot.dy - 0.097 * foot.arc) / height
      drop = y - 0.095 - (foot.dy + 0.1 * foot.arc + 0.238) / height
      const hook = Math.min(2.86 - s.y, 1.57 + hand.dy + 0.083 * hand.arc)
      const h = hook / height - y - shoulder.position.y
      const z = (0.46 + 0.16 * hook - 0.122 * hand.arc) / height - 0.07
      const a = elbow.position.length(),
        b = wrist.position.length()
      const len = clamp(hypot(h, z), 0.12, a + b - 0.003)
      bend = -Math.acos(clamp((len * len - a * a - b * b) / (2 * a * b), -1, 1))
      reach = -atan2(z, -h) - atan2(b * sin(bend), a + b * cos(bend)) - 0.106
      open = 0.105
      roll = 0
    }
    spread *= d
    const distance = hypot(drop, spread)
    const half = Math.acos(min(0.999, hypot(distance, forward) / (2 * L)))
    const thighPitch = -atan2(forward, distance) - half
    thigh.rotation.set(
      blend(start?.thigh ?? thigh.rotation.x, thighPitch, w),
      0,
      blend(start?.roll ?? thigh.rotation.z, atan2(spread, drop), w),
      'ZXY',
    )
    knee.rotation.set(blend(start?.knee ?? knee.rotation.x, 2 * half, w), 0, 0)
    ankle.rotation.x = blend(start?.ankle ?? ankle.rotation.x, toe - thighPitch - 2 * half, w)
    if (m.air) ankle.rotation.y = blend(ankle.rotation.y, restingHeading(actor.profile, d), extend)
    ankle.rotation.z = -thigh.rotation.z
    shoulder.rotation.set(
      blend(start?.reach ?? shoulder.rotation.x, reach, w),
      blend(start?.yaw ?? shoulder.rotation.y, roll, w),
      blend(start?.open ?? shoulder.rotation.z, d * open, w),
    )
    elbow.rotation.set(blend(start?.bend ?? elbow.rotation.x, bend, w), 0, 0)
    wrist.rotation.z = blend(wrist.rotation.z, d * grip * 0.6, w)
  }
}
