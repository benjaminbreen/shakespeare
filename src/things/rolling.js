// The movement step for round things: a cask that stands, tips and rolls
// on its bilge, a ball that bounces, a biased bowl, a ninepin that falls.
// A kind opts in with `roll` in physical.js; every other kind keeps the
// skid and rock of src/play/impacts.js, which this step also uses for a
// body standing upright.
//
// Fixed step. Contacts are solved by impacts.js after this step, so the
// change of velocity they made shows here at the start of the next one:
// that is how a body learns it was struck, kicked or knocked over.
//
// Fields kept on the body, besides those of field.js:
//
//   mode    'stand', 'tip', 'lie', 'roll' (a ball on the ground), 'air',
//           'sink' (falling into water) or 'float'
//   lift    height of the bottom above the ground, for a body in the air
//   vy      vertical speed
//   tilt    0 upright, π/2 on its side; `yaw` is then the axis direction
//   roll    turn about the axis of a lying body, for drawing
//   q       orientation of a ball or bowl as [x, y, z, w]
//   head    direction of travel of a bowl
//   side    which way a bowl's bias draws it, ±1
//   chock   a lying cask held by a wedge until it is struck
//   len     the standing height, kept while `h` is the lying height
//
// Hooks a builder may give the body (all optional):
//
//   lay(x, z, out)   extra ground: out.gx, out.gz (added rise over run, for
//                    the camber of a street), out.rough (added rolling
//                    resistance) and out.trough (0 to 1, in a channel)
//   water(x, z)      the height of open water here, or null
//   event(p, kind, amount)  'struck', 'land', 'bounce', 'rolling', 'splash', 'freed'
import { heightAt } from '../world/ground.js'

const G = 9.81
const { abs, hypot, min, max, sin, cos, atan2, sqrt, sign, PI } = Math
const lay = { gx: 0, gz: 0, rough: 0, trough: 0 }
const half = PI / 2

export const rolls = (p) => !!p.type?.roll

// Set the fields a body needs, once, when it is first registered.
export function prepare(p) {
  p.followGround = false
  // field.js starts every body facing 0; a builder may give `axis`.
  if (!p.restored && p.axis != null) p.yaw = p.axis
  p.len ??= p.h
  p.vy ??= 0
  p.lift ??= 0
  p.tilt ??= 0
  p.roll ??= 0
  p.spin ??= 0
  p.pvx = p.vx
  p.pvz = p.vz
  p.q ??= [0, 0, 0, 1]
  p.side ??= 1
  p.head ??= p.yaw
  p.clock = 0
  p.noted = 0
  const kind = p.type.roll
  p.mode ??= kind === 'ball' || kind === 'bowl' ? 'roll' : p.tilt > 0.7 ? 'lie' : 'stand'
  if (p.mode === 'lie') lieDown(p)
  p.y = heightAt(p.x, p.z) + p.lift + (p.mode === 'lie' ? 0 : 0)
}

// Radius of the circle that stands for a lying cylinder in the contact
// tests, which know only circles and squares.
function lieDown(p) {
  p.tilt = half
  p.h = 2 * p.r
  p.round = max(p.r, p.len * 0.46)
}
function standUp(p) {
  p.tilt = 0
  p.h = p.len
  p.round = p.r
}

// The rise of the ground and of the layer's camber, as acceleration.
function gravity(p) {
  const x = p.x, z = p.z, e = 0.3
  const sx = (heightAt(x + e, z) - heightAt(x - e, z)) / (2 * e)
  const sz = (heightAt(x, z + e) - heightAt(x, z - e)) / (2 * e)
  lay.gx = lay.gz = lay.rough = lay.trough = 0
  p.lay?.(x, z, lay)
  lay.gx = -G * (sx + lay.gx)
  lay.gz = -G * (sz + lay.gz)
  return lay
}

// Change a speed by an acceleration and a resistance that cannot reverse it.
function resist(v, a, res, dt) {
  if (abs(v) < 0.015 && abs(a) <= res) return 0
  const s = v !== 0 ? sign(v) : sign(a)
  const next = v + (a - s * res) * dt
  return next * s < 0 && abs(a) <= res ? 0 : next
}

function emit(p, kind, amount) {
  p.event?.(p, kind, amount)
}

// The jolt of the last contact. A shove from Will carries a kick for a
// ball; any hard jolt can knock a standing body over or free a chock.
function struck(p, dvx, dvz, dv) {
  const t = p.type
  const byWill = p.byWill
  p.byWill = false
  if (t.roll === 'ball' || t.roll === 'bowl') {
    if (p.mode === 'air' || dv < 0.5) return
    const extra = byWill ? t.kick - 1 : 0
    p.vx += dvx * extra
    p.vz += dvz * extra
    const pop = (byWill ? t.pop : t.pop * 0.4) * dv * (1 + extra)
    if (pop > 0.45) {
      p.vy = pop
      p.mode = 'air'
    }
    if (dv > 1) emit(p, 'struck', dv * (1 + extra))
    return
  }
  if (p.mode === 'stand' && t.tip && dv > t.tip) {
    topple(p, atan2(dvx, dvz), dv)
    // A light pin is carried back by the blow as it falls.
    const carry = min(1, 0.6 * t.tip / max(0.2, p.mass * 10))
    p.baseVx = dvx * carry
    p.baseVz = dvz * carry
    emit(p, 'struck', dv)
    return
  }
  if (p.chock && dv > 0.25) {
    p.chock = false
    emit(p, 'freed', dv)
  }
  if (dv > 1.2) emit(p, 'struck', dv)
}

export function topple(p, angle, speed) {
  p.mode = 'tip'
  p.tipA = angle
  p.tipW = min(5, (speed * 0.85) / max(0.3, p.len))
  p.pivX = p.x + sin(angle) * p.r
  p.pivZ = p.z + cos(angle) * p.r
  p.baseVx = p.baseVz = 0
  p.spin = 0
  p.leanX = p.leanZ = p.wx = p.wz = 0
}

// Set a body upright at a spot, as a pin is set up again.
export function stand(p, x, z, yaw = 0) {
  standUp(p)
  p.mode = p.type.roll === 'ball' || p.type.roll === 'bowl' ? 'roll' : 'stand'
  p.x = x
  p.z = z
  p.yaw = yaw
  p.vx = p.vz = p.vy = p.pvx = p.pvz = p.spin = p.lift = 0
  p.leanX = p.leanZ = p.wx = p.wz = 0
  p.chock = false
  p.y = heightAt(x, z)
}

// The cylinder pivots on the rim of its base. Its centre swings out by
// half its height and in by its radius.
function tipping(p, dt) {
  const h2 = p.len / 2, r = p.r
  const arm = h2 * sin(p.tilt) - r * cos(p.tilt)
  p.tipW += (G * arm / (1.33 * (r * r + h2 * h2))) * dt
  p.tilt += p.tipW * dt
  // The foot skids on while the body falls.
  const base = hypot(p.baseVx, p.baseVz)
  if (base > 0) {
    const slow = max(0, 1 - ((p.type.slide ?? 4) * dt) / base)
    p.baseVx *= slow
    p.baseVz *= slow
    p.pivX += p.baseVx * dt
    p.pivZ += p.baseVz * dt
  }
  const x0 = p.x, z0 = p.z
  if (p.tilt <= 0) {
    // Not shoved hard enough: it rocks back onto its base.
    standUp(p)
    p.mode = 'stand'
    p.x = p.pivX - sin(p.tipA) * r
    p.z = p.pivZ - cos(p.tipA) * r
    p.vx = p.vz = 0
    emit(p, 'land', abs(p.tipW) * p.len * 0.4)
    p.tipW = 0
    return
  }
  const t = min(half, p.tilt)
  const out = -r * cos(t) + h2 * sin(t)
  p.x = p.pivX + sin(p.tipA) * out
  p.z = p.pivZ + cos(p.tipA) * out
  p.round = r + (max(r, p.len * 0.46) - r) * (t / half)
  if (p.tilt >= half) {
    const fall = p.tipW
    lieDown(p)
    p.mode = 'lie'
    p.yaw = p.tipA
    p.roll = 0
    // The hoops land and the cask rocks a little on its bilge.
    p.vx = (p.x - x0) / dt * 0.15 + p.baseVx
    p.vz = (p.z - z0) / dt * 0.15 + p.baseVz
    p.spin = 0
    emit(p, 'land', fall * p.len * 0.5)
    p.tipW = 0
    return
  }
  p.vx = (p.x - x0) / dt
  p.vz = (p.z - z0) / dt
}

// On its side a cask rolls freely across its axis and skids along it.
// A pin, narrower at one end, rolls round in a curve.
function lying(p, dt) {
  const t = p.type
  const g = gravity(p)
  const a = p.yaw, dx = sin(a), dz = cos(a), nx = cos(a), nz = -sin(a)
  let vn = p.vx * nx + p.vz * nz
  let vd = p.vx * dx + p.vz * dz
  const gn = g.gx * nx + g.gz * nz, gd = g.gx * dx + g.gz * dz
  const k = 1 / (1 + (t.inertia ?? 0.7))
  // The bottom of a kennel holds a cask that rolls across it.
  // Cobbles take more from a fast cask than a slow one.
  const res = t.rolling + 0.05 * abs(vn) + g.rough + g.trough * 1.6
  if (p.chock) vn = vd = 0
  else {
    vn = resist(vn, gn * k, res, dt)
    vn -= vn * abs(vn) * 0.01 * dt
    vd = resist(vd, gd, t.slide ?? 4, dt)
  }
  p.pinned = vn === 0 && vd === 0
  p.vx = nx * vn + dx * vd
  p.vz = nz * vn + dz * vd
  if (t.roll === 'pin') p.spin += (vn * 0.9 - p.spin) * min(1, dt * 3)
  p.yaw += p.spin * dt
  p.spin *= 1 - min(1, dt * 1.5)
  p.x += p.vx * dt
  p.z += p.vz * dt
  p.roll += (vn / p.r) * dt
  p.y = heightAt(p.x, p.z)
  if (abs(vn) > 0.7) noteRolling(p, dt, abs(vn))
}

function noteRolling(p, dt, speed) {
  p.clock += dt
  if (p.clock - p.noted < 1) return
  p.noted = p.clock
  emit(p, 'rolling', speed)
}

// Turn the orientation of a ball by its roll over the ground.
function turn(p, ax, az, angle) {
  const s = sin(angle / 2), c = cos(angle / 2)
  const bx = ax * s, bz = az * s
  const [x, y, z, w] = p.q
  // (b, c) * (x, y, z, w) with b = (bx, 0, bz)
  const nx = c * x + bx * w + 0 * z - bz * y
  const ny = c * y - bx * z + bz * x
  const nz = c * z + bz * w + bx * y - 0 * x
  const nw = c * w - bx * x - bz * z
  const l = hypot(nx, ny, nz, nw) || 1
  p.q[0] = nx / l
  p.q[1] = ny / l
  p.q[2] = nz / l
  p.q[3] = nw / l
}

// A ball in flight, bouncing, or rolling on the ground. A bowl has a bias
// that draws it to one side, more strongly as it slows.
function ball(p, dt) {
  const t = p.type
  if (p.mode === 'air') {
    p.vy -= G * dt
    const speed = hypot(p.vx, p.vz, p.vy)
    const drag = 1 - min(0.5, 0.012 * speed * dt)
    p.vx *= drag
    p.vz *= drag
    p.x += p.vx * dt
    p.z += p.vz * dt
    p.lift += p.vy * dt
    const v = hypot(p.vx, p.vz)
    if (v > 0.01) turn(p, p.vz / v, -p.vx / v, (v / p.r) * dt * 0.6)
    const ground = heightAt(p.x, p.z)
    if (p.lift <= 0) {
      p.lift = 0
      const down = -p.vy
      if (down > 0.9) {
        p.vy = down * t.bounce
        // The leather grips the stones at each bounce.
        p.vx *= 0.86
        p.vz *= 0.86
        emit(p, 'bounce', down * p.mass * 60)
      } else p.vy = 0
      if (p.vy < 0.5) {
        p.vy = 0
        p.mode = 'roll'
      }
    }
    p.y = ground + p.lift
    p.pinned = false
    return
  }
  const g = gravity(p)
  const k = 1 / (1 + (t.inertia ?? 0.67))
  let v = hypot(p.vx, p.vz)
  const res = t.rolling * (1 + 0.06 * v) + g.rough
  let ax = g.gx * k, az = g.gz * k
  if (t.roll === 'bowl' && v > 0.04) {
    // The bias pulls across the line of travel. Its turning grows as the
    // bowl loses speed, so the path hooks at the end.
    const pull = t.bias * (0.55 + 0.9 / (0.35 + v))
    ax += (-p.vz / v) * pull * p.side
    az += (p.vx / v) * pull * p.side
  }
  const along = v > 0.015 ? (ax * p.vx + az * p.vz) / v : hypot(ax, az)
  if (v < 0.015 && hypot(ax, az) <= res) {
    p.vx = p.vz = 0
    p.pinned = true
  } else {
    p.pinned = false
    // Resistance opposes the motion; the rest of the slope accelerates it.
    const ux = v > 0.015 ? p.vx / v : ax / (hypot(ax, az) || 1)
    const uz = v > 0.015 ? p.vz / v : az / (hypot(ax, az) || 1)
    p.vx += (ax - ux * res) * dt
    p.vz += (az - uz * res) * dt
    const w = hypot(p.vx, p.vz)
    // Friction stops a body; it never turns it round.
    if (p.vx * ux + p.vz * uz < 0 && along <= res) {
      p.vx = p.vz = 0
    } else if (w > 0) {
      const drag = 1 - min(0.5, 0.01 * w * dt)
      p.vx *= drag
      p.vz *= drag
    }
  }
  p.x += p.vx * dt
  p.z += p.vz * dt
  v = hypot(p.vx, p.vz)
  if (v > 0.005) {
    turn(p, p.vz / v, -p.vx / v, (v / p.r) * dt)
    p.roll += (v / p.r) * dt
    p.head = atan2(p.vx, p.vz)
  }
  p.y = heightAt(p.x, p.z)
  if (v > 0.6) noteRolling(p, dt, v)
}

// Over the quay edge, down to the water, then afloat on the stream.
function water(p, dt, surface) {
  if (p.mode !== 'sink' && p.mode !== 'float') {
    p.mode = 'sink'
    p.vy = min(0, p.vy)
    p.floatT = 0
  }
  if (p.mode === 'sink') {
    p.vy -= G * dt
    p.x += p.vx * dt
    p.z += p.vz * dt
    p.y += p.vy * dt
    if (p.y <= surface - p.r * 0.6) {
      emit(p, 'splash', min(1, abs(p.vy) * sqrt(p.mass) * 0.6))
      if (!p.type.floats) {
        p.gone = true
        p.vx = p.vz = p.vy = 0
        p.pinned = true
        return
      }
      p.mode = 'float'
      p.vy = 0
      p.vx *= 0.3
      p.vz *= 0.3
      if (p.type.roll === 'drum' || p.type.roll === 'pin') {
        lieDown(p)
        p.yaw = p.tipA ?? p.yaw
      }
    }
    p.pinned = false
    return
  }
  // The tide carries it slowly. It bobs on the small waves.
  p.floatT += dt
  const [cx, cz] = p.current ?? [0, 0.22]
  p.vx += (cx - p.vx) * min(1, dt * 0.4)
  p.vz += (cz - p.vz) * min(1, dt * 0.4)
  p.x += p.vx * dt
  p.z += p.vz * dt
  p.yaw += 0.05 * dt * sin(p.floatT * 0.3)
  p.roll += 0.4 * dt * sin(p.floatT * 0.7)
  p.y = surface - p.r * 0.55 + 0.035 * sin(p.floatT * 1.9 + p.x)
  p.pinned = p.floatT > 30
}

// One step. `skid` is the plain step of impacts.js, used while upright.
export function rollStep(p, dt, skid) {
  if (p.gone) return
  const dvx = p.vx - p.pvx, dvz = p.vz - p.pvz
  const dv = hypot(dvx, dvz)
  if (dv > 0.25 && p.mode !== 'sink' && p.mode !== 'float') struck(p, dvx, dvz, dv)
  else p.byWill = false
  // The rocking of impacts.js belongs to a body standing on its base.
  if (p.mode !== 'stand') p.leanX = p.leanZ = p.wx = p.wz = 0
  const surface = p.water?.(p.x, p.z)
  if (surface != null && (p.mode === 'sink' || p.mode === 'float' || p.y - p.lift > surface + 0.2 || p.mode === 'air'))
    water(p, dt, surface)
  else if (p.mode === 'sink' || p.mode === 'float') {
    // Washed against the stairs or the quay: it lies where it grounds.
    p.mode = p.type.roll === 'ball' || p.type.roll === 'bowl' ? 'roll' : 'lie'
    if (p.mode === 'lie') lieDown(p)
    p.y = heightAt(p.x, p.z)
  } else {
    const kind = p.type.roll
    if (kind === 'ball' || kind === 'bowl') ball(p, dt)
    else if (p.mode === 'tip') tipping(p, dt)
    else if (p.mode === 'lie') lying(p, dt)
    else {
      skid(p)
      p.pinned = true
      p.y = heightAt(p.x, p.z)
    }
  }
  p.pvx = p.vx
  p.pvz = p.vz
}

// Whether the body may sleep: still, and held still by friction.
export function settled(p) {
  if (p.gone) return true
  if (p.mode === 'tip' || p.mode === 'air' || p.mode === 'sink') return false
  if (p.mode === 'float') return p.pinned
  const still = hypot(p.vx, p.vz) < 0.02 && abs(p.spin) < 0.03 &&
    hypot(p.leanX, p.leanZ) < 0.001 && hypot(p.wx, p.wz) < 0.013
  if (!still || !p.pinned) return false
  p.pvx = p.pvz = p.vy = 0
  return true
}

// Kinetic and potential energy per unit mass, for tests: a closed body on
// a slope never gains it.
export function energy(p) {
  const k = 1 + (p.type.inertia ?? (p.type.roll === 'drum' || p.type.roll === 'pin' ? 0.7 : 0.67))
  return 0.5 * (p.vx * p.vx + p.vz * p.vz) * (p.mode === 'air' ? 1 : k) + 0.5 * p.vy * p.vy + G * p.y
}
