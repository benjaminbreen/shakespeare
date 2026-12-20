// The two river towns share one surface. Positions and velocities stay in
// world metres. Only the water shader and its wave sampler use quay axes.
import { clamp, delta, ease, smooth } from '../lab/encounter.js'
import { water, wharfEdge } from '../south/plan.js'
import { bridgeDeck, waterOpen } from '../bridge/plan.js'
import { backwater } from '../world/riverways.js'
import { frame } from '../world/thames.js'
import { level, surfaceAt, strokes, hulls } from '../thames-water.js'

const { atan2, sin, cos, hypot, max, min, sqrt, PI } = Math
const tau = PI * 2

// Reuse the wherry's blade ripples and spray, placing each pair where
// the hands break water. The two hands leave slightly different wakes.
function wash(s, t, strength, radius, reach) {
  const x = s.z - frame.z + reach * cos(s.angle)
  const z = frame.x - s.x - reach * sin(s.angle)
  const i = s.motion.swim.mark
  for (let j = 0; j < 2; j++) {
    const side = (2 * j - 1) * radius
    strokes[i + j].set(x - side * sin(s.angle), z - side * cos(s.angle), t - j * 0.046, strength * (1 - j * 0.15))
  }
  s.motion.swim.mark = 2 - i
}

// The hulls are ellipses in the water plane. A lens stops at the first
// obstruction. For the swimmer, resolve penetration along the normal so
// the rest of his stroke slides him down the planking.
export function hullContact(x, y, z, swimmer) {
  const padding = swimmer ? swimmer.r + 0.11 : 0.13
  for (const hull of hulls) {
    if (!hull || y > water + 1.3 * hull.h + 0.24) continue
    const dx = z - frame.z - hull.position.x, dz = frame.x - x - hull.position.z
    const l = hull.l + padding, w = hull.w + padding
    if (dx * dx + dz * dz > l * l) continue
    const a = sin(hull.rotation.y), b = cos(hull.rotation.y)
    const u = dx * b - dz * a, v = dx * a + dz * b
    const q = (u / w) ** 2 + (v / l) ** 2
    if (q >= 1) continue
    if (!swimmer) return true
    const nu = u / (w * w), nv = v / (l * l)
    const k = (sqrt(q) - q) / max(0.0001, nu * nu + nv * nv)
    // A dead-on impact with the bow would otherwise pin him in place.
    const du = q < 0.25 ? Math.sign(u || 1) * w * sqrt(1 - (v / l) ** 2) - u
      : nu * k + (Math.abs(u) < 0.15 ? Math.sign(u || 1) * 0.015 : 0)
    const dv = q < 0.25 ? 0 : nv * k
    swimmer.x += a * du - b * dv
    swimmer.z += b * du + a * dv
    return true
  }
  return false
}

// No scene objects on motion.swim. A crossing may outlive either town,
// or be saved between the catch and the kick.
export function swimming(s, site, floor, height, sound, release) {
  const depth = 1.25 * height

  function drive(ix, iz, age, dt) {
    const m = s.motion, w = m.swim
    s.freeFeet = true
    if (w.exit) {
      const step = w.exit
      const q = (step.time += dt) / step.duration
      s.y = step.from * (1 - smooth(q))
      // The hands take his weight first. Bring both boots over the lip
      // through the normal wall solver, even if movement was released.
      const d = (smooth((q - 0.47) / 0.46) - smooth((q - dt / step.duration - 0.47) / 0.46)) * 0.4 / dt
      s.vx = sin(s.angle) * d
      s.vz = cos(s.angle) * d
      if (site.swimmable(s.x + s.vx * dt, s.z + s.vz * dt)) s.vx = s.vz = 0
      if (q >= 1) {
        m.swim = null
        m.grace = 0.1
        s.freeFeet = false
        sound('land', s, 0.42)
      }
      return
    }
    const speed = hypot(ix, iz)
    if (speed > 0.01) s.angle += clamp(delta(atan2(ix, iz), s.angle), -6 * dt, 6 * dt)
    if (m.air) {
      // Keep the land jump's momentum and arc all the way to the water.
      m.hang += dt
      s.y += (m.vy - 8.9 * dt) * dt
      m.vy -= 17.8 * dt
      m.untilGround = (m.vy + sqrt(m.vy * m.vy + 35.6 * max(0, s.y))) / 17.8
      s.vx = ease(s.vx, ix, speed ? 5.1 : 1.7, dt)
      s.vz = ease(s.vz, iz, speed ? 5.1 : 1.7, dt)
      return
    }
    w.age += dt
    // Pull, coast, kick. Come to a tread without tying the pose to a
    // button, so the last pull still carries him forward on release.
    const pace = clamp((speed - 2.14) / 3.04)
    const stroke = 1 + 0.18 * cos(tau * (w.cycle - 0.33)) + 0.09 * cos(2 * tau * (w.cycle - 0.22))
    const rate = (1.85 + 1.34 * pace) * stroke / max(speed, 2.14)
    s.vx = ease(s.vx, ix * rate, 5.4, dt)
    s.vz = ease(s.vz, iz * rate + backwater(s.z), 5.4, dt)
    w.glide = ease(w.glide, smooth(s.speed / 1.6), 5, dt)
    w.cycle += dt * (0.49 + w.glide * (0.29 + 0.27 * pace))
  }

  function land(w, rise) {
    const m = s.motion
    s.y -= rise
    if (m.air && s.y >= 0) {
      // Jumped over a channel onto another landing.
      m.swim = null
      return
    }
    m.air = false
    m.vy = s.vx = s.vz = 0
    w.exit = { time: 0, duration: 0.56 + max(0, rise) * 0.24, from: s.y }
    w.age = max(w.age, 0.42)
    sound('swim', s, 0.34)
  }

  // Resolve the lip after collision, before measuring actual travel.
  // A tall quay is a wall from below. Keep the component along the wall
  // so that holding diagonally will find steps without snagging.
  function footing(t) {
    const m = s.motion
    if (s.storey || m.climb || m.grip || m.swim?.exit) return
    let w = m.swim
    if (!w) {
      // The shops and parapets stand above open arches. A walker stays
      // between the parapets even where the water below is open.
      if (s.x > frame.x && s.x < wharfEdge && bridgeDeck(s.oldX, s.oldZ) && !bridgeDeck(s.x, s.z)) {
        s.z = s.oldZ
        s.vz = 0
        return
      }
      if (!site.swimmable(s.x, s.z)) return
      const afloat = site.swimmable(s.oldX, s.oldZ)
      if (!afloat) s.y += floor(s.oldX, s.oldZ, 0.016) - water
      w = m.swim = { age: afloat ? 2 : 0, cycle: 0, glide: 0, mark: 0 }
      if (m.squat) {
        m.vy = 6.05
        m.air = true
        sound('launch', s)
      }
      if (!m.air && !afloat) {
        m.hang = m.vy = 0
        m.leap = 'drop'
        m.air = true
      }
      m.queue = m.grace = m.land = m.squat = m.skid = 0
      m.push = m.bump = s.react = null
      s.freeFeet = true
      release()
    }
    hullContact(s.x, water + s.y, s.z, s)
    if (!site.swimmable(s.x, s.z, true) || !waterOpen(s.x, s.z, s.r)) {
      const rise = floor(s.x, s.z, 0.016) - water
      if (waterOpen(s.x, s.z, s.r) && (rise <= 1.12 || (m.air && s.y >= rise))) return land(w, rise)
      if (site.swimmable(s.oldX, s.z, true) && waterOpen(s.oldX, s.z, s.r)) {
        s.x = s.oldX
        s.vx = 0
      } else if (site.swimmable(s.x, s.oldZ, true) && waterOpen(s.x, s.oldZ, s.r)) {
        s.z = s.oldZ
        s.vz = 0
      } else {
        s.x = s.oldX
        s.z = s.oldZ
        s.vx = s.vz = 0
      }
    }
    if (m.air) {
      if (s.y > 0 || m.vy > 0) return
      w.force = clamp(-m.vy / 9, 0.4, 1.3)
      wash(s, t, 0.78 + 0.92 * w.force, 0.23, 0)
      wash(s, t, 0.72 + 0.62 * w.force, 0.38, -0.26)
      sound('swim', s, 0.5 + 0.41 * w.force)
      m.air = false
      m.vy = 0
    }
    if (w.cycle >= 1) {
      w.cycle -= 1
      wash(s, t, 0.21 + 0.48 * w.glide, 0.25, 0.51 * w.glide)
      if (w.glide > 0.1) sound('swim', s, 0.23 * w.glide)
    }
    const shore = !site.swimmable(s.x + 0.77 * sin(s.angle), s.z + 0.77 * cos(s.angle), true)
    w.brace = ease(w.brace || 0, shore ? 1 : 0, 12)
    const wave = surfaceAt(s.z - frame.z, frame.x - s.x, t) - level
    const plunge = min(1, w.age / 0.36)
    const dip = (w.force || 0) * sin(PI * min(1, w.age / 0.69)) * 0.28
    const breath = (0.029 + 0.035 * w.glide) * cos(tau * (w.cycle - 0.41))
    s.y = (-depth + wave + breath - dip) * (1 - (1 - plunge) ** 2)
  }
  return { drive, footing }
}
