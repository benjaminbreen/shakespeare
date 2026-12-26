// Ground contact in world metres. The normal always points from the
// obstacle to the approaching body. A square load presents a flat side,
// a barrel turns a glancing blow into a slide past its rim.
import { DT, clamp, smooth } from '../lab/encounter.js'
import { physical } from '../things/physical.js'
import { objectField } from '../things/field.js'
import { heightAt } from '../world/ground.js'
import { rollStep, settled } from '../things/rolling.js'
import { stir } from '../london/stir.js'

const { abs, hypot, max, min, exp, sin, cos } = Math
export const propRadius = p => physical[p.kind].carry.radius

function contact(x, z, r, w = 0, d = 0) {
  if (abs(x) >= r + w - 1e-7 || abs(z) >= r + d - 1e-7) return
  const u = x - clamp(x, -w, w), v = z - clamp(z, -d, d)
  const gap = hypot(u, v)
  if (gap > 1e-7) {
    if (gap < r - 1e-7) return { nx: u / gap, nz: v / gap, depth: r - gap }
  } else if (w - abs(x) < d - abs(z)) {
    return { nx: x < 0 ? -1 : 1, nz: 0, depth: w + r - abs(x) }
  } else return { nx: 0, nz: z < 0 ? -1 : 1, depth: d + r - abs(z) }
}

function overlap(a, b) {
  return contact(a.x - b.x, a.z - b.z, a.round + b.round, a.box + b.box, a.box + b.box)
}

// A solid wall absorbs the whole normal speed. Between two free bodies
// the impulse and any overlap are divided by their relative masses.
function resolve(a, b, { nx, nz, depth }, restitution) {
  const share = b ? b.mass / (a.mass + b.mass) : 1
  const closing = ((b?.vx || 0) - a.vx) * nx + ((b?.vz || 0) - a.vz) * nz
  const impulse = max(0, closing) * (1 + restitution)
  a.x += nx * depth * share
  a.z += nz * depth * share
  a.vx += nx * impulse * share
  a.vz += nz * impulse * share
  if (b) {
    b.x -= nx * depth * (1 - share)
    b.z -= nz * depth * (1 - share)
    b.vx -= nx * impulse * (1 - share)
    b.vz -= nz * impulse * (1 - share)
  }
  return impulse * share
}

// The base skids over the stones. The head rocks about the bottom hoop
// after the push, then settles under gravity even once the base stops.
// Round kinds that roll (physical.js `roll`) take their own step in
// things/rolling.js, which uses this one while they stand.
const advance = p => p.type.roll ? rollStep(p, DT, skid) : skid(p)
function skid(p) {
  const speed = hypot(p.vx, p.vz)
  const friction = p.type.friction
  const drag = max(0, 1 - friction * DT / max(0.001, speed)) * exp(-DT * 0.8)
  p.x += p.vx * DT
  p.z += p.vz * DT
  p.vx *= drag
  p.vz *= drag
  p.yaw += p.spin * DT
  p.spin *= exp(-DT * 5.5)
  p.wx -= (p.leanX * 212 + p.wx * 10.5) * DT
  p.wz -= (p.leanZ * 212 + p.wz * 10.5) * DT
  p.leanX += p.wx * DT
  p.leanZ += p.wz * DT
}

export function impacts(world, { scene, bounds, memory, ground = heightAt }, sound, wake, startle) {
  const { will, sim } = world
  const field = objectField(scene, bounds, memory)
  const { nearby, bulky, byId, active } = field
  sim.cargoAt = bulky
  const free = () => !will.away && !will.motion?.grip && !will.motion?.climb
  const feet = () => ground(will.x, will.z) + (will.y || 0)

  function rock(p, x, z, speed, tangent = 0) {
    field.wake(p)
    if (speed < 0.4 || !(p.type.rock || p.type.spin)) return
    p.spin = clamp(p.spin + clamp(tangent, -speed, speed) * 0.42 / p.r, -4, 4)
    if (!p.type.rock) return
    const turn = min(2.9, speed * 0.94)
    p.wx = clamp(p.wx + x * turn, -3, 3)
    p.wz = clamp(p.wz + z * turn, -3, 3)
  }
  function draw(p) {
    if (p.type.roll ? settled(p) : hypot(p.vx, p.vz) < 0.001 && abs(p.spin) < 0.02 &&
        hypot(p.leanX, p.leanZ) < 0.001 && hypot(p.wx, p.wz) < 0.013) {
      p.vx = p.vz = p.wx = p.wz = p.leanX = p.leanZ = p.spin = 0
      p.active = false
    }
    field.update(p)
  }

  // Ignore the small acceleration into a surface from a held key. A
  // separate timer keeps a second contact from restarting the catch step.
  function check(kind, nx, nz, loss) {
    const m = will.motion
    if (!m || loss < 0.28 || m.air || m.squat || (m.bump && sim.clock - m.bump.time < 0.32)) return
    const force = clamp(0.12 + loss * 0.245)
    m.bump = { time: sim.clock, kind, nx, nz, force }
    m.skid = 0
    sound('thud', will, force * 0.81)
  }
  function stop(x, z, kind) {
    const length = hypot(x, z)
    if (length < 1e-7 || !free()) return
    const nx = x / length, nz = z / length
    const speed = -will.vx * nx - will.vz * nz
    if (speed <= 0) return
    // Walking into a wall while running can rebuild 1.15 m/s every tick.
    const fresh = speed > 1.26 && !will.motion?.air && !will.motion?.bump
    const loss = speed * (fresh ? 1.24 : 1)
    will.vx += nx * loss
    will.vz += nz * loss
    if (fresh) check(kind, nx, nz, loss)
  }
  function knock(p, speed) {
    if (speed < 0.74 || p.cool > sim.clock) return
    sound(p.type?.sound || 'cask', p, clamp(0.1 + speed * 0.26))
    p.cool = sim.clock + 0.34
  }
  function push(p, hit) {
    const { nx, nz } = hit
    const approach = (p.vx - will.vx) * nx + (p.vz - will.vz) * nz
    const tangent = (will.vx - p.vx) * nz - (will.vz - p.vz) * nx
    const fresh = approach > 0.48 && sim.clock - (p.touched ?? -1) > 0.6
    if (approach > 0.03) p.touched = sim.clock
    const loss = resolve(will, p, hit, fresh ? 0.18 : 0)
    if (p.type?.roll) p.byWill = true
    if (p.type) rock(p, -nx, -nz, fresh ? approach : 0, tangent)
    else wake(p, p.vx, p.vz, p.vy)
    if (!fresh) return
    check(p.kind, nx, nz, loss)
    knock(p, approach)
  }
  // Keep a hand on the same load through brief gaps as it slides ahead.
  // The arms let go as the body turns away or the player stops pressing.
  function brace(target) {
    const m = will.motion
    if (!m) return
    const old = m.push
    const p = target || byId.get(old?.slot)
    if (!p || p.touched == null) {
      m.push = null
      return
    }
    const hit = contact(will.x - p.x, will.z - p.z, will.r + p.round + 0.5, p.box, p.box)
    if (!hit || !free() || m.air || m.skid) {
      m.push = null
      return
    }
    const { nx, nz } = hit
    const gap = max(0, 0.5 - hit.depth)
    const facing = -(nx * sin(will.angle) + nz * cos(will.angle))
    const age = sim.clock - (m.bump?.time ?? -1)
    const pressure = !will.handsBusy && sim.clock - p.touched < 0.05 && age > 0.12
      ? smooth((facing - 0.66) / 0.3) : 0
    const last = old?.slot === p.slot ? old.weight : 0
    const weight = m.squat ? last * m.squat / (m.squat + DT) : last + clamp(pressure - last, -DT * 7, DT * 6.5)
    if (!weight && (sim.clock - p.touched > 0.45 || facing < 0.1)) {
      m.push = null
      return
    }
    const { slot, kind, x, z, r, h, leanX, leanZ } = p
    m.push = { slot, kind, x, z, r, h: p.y + h - ground(will.x, will.z), leanX, leanZ, nx, nz, gap, weight }
  }
  function confine(p) {
    const { bounds } = p
    function stopAt(hit) {
      const speed = resolve(p, null, hit, p.type.bounce ?? 0.12)
      rock(p, -hit.nx, -hit.nz, speed)
      knock(p, speed)
    }
    const x = clamp(p.x, bounds.minX + p.r, bounds.maxX - p.r) - p.x
    const z = clamp(p.z, bounds.minZ + p.r, bounds.maxZ - p.r) - p.z
    if (x) stopAt({ nx: Math.sign(x), nz: 0, depth: abs(x) })
    if (z) stopAt({ nx: 0, nz: Math.sign(z), depth: abs(z) })
    for (const b of world.road.nearby(p)) {
      const w = (b.X - b.x) / 2, d = (b.Z - b.z) / 2
      const hit = contact(p.x - b.x - w, p.z - b.z - d, p.round, w + p.box, d + p.box)
      if (hit) stopAt(hit)
    }
    // Walls the place's own layout does not hold, such as the houses of
    // the surveyed streets, come from the builder of the object.
    p.walls?.(p, stopAt)
  }
  function collide(a, b, hit) {
    const bounce = a.type?.bounce != null && b.type.bounce != null ? min(a.type.bounce, b.type.bounce) : 0.21
    const loss = resolve(a, b, hit, bounce)
    const gain = loss * a.mass / b.mass
    if (a.type) rock(a, -hit.nx, -hit.nz, loss)
    else wake(a, a.vx, a.vz, a.vy)
    rock(b, -hit.nx, -hit.nz, gain)
    knock(b, gain + loss)
  }
  // A stall can be assembled where a crate was left after dark. Check
  // the new footprints once, waking only the pieces they displace.
  function layout() {
    for (const p of byId.values()) confine(p)
  }
  function strike(tool, touch) {
    const impulse = physical[tool].carry.impulse
    if (!impulse) return
    for (const p of nearby(will.x, will.z)) {
      if (!touch(p, p.y + p.h)) continue
      const angle = Math.atan2(p.x - will.x, p.z - will.z)
      const speed = impulse / (0.36 + p.mass)
      p.vx += sin(angle) * speed
      p.vz += cos(angle) * speed
      rock(p, sin(angle), cos(angle), speed, tool === 'pike' ? 0 : 0.8)
      knock(p, speed + 0.63)
      if (p.kind === 'crate') stir.emit({ kind: 'struck', x: p.x, z: p.z, t: sim.clock, body: p, by: 'will' })
    }
  }
  // Resolve the small, liftable casks before they make their own flight
  // and rolling step. Carried goods and tools flat on the ground are free.
  function portable(p) {
    const barrel = p.kind === 'barrel'
    if (!barrel && !p.lean) return
    const radius = propRadius(p)
    if (barrel) {
      p.r = radius
      p.mass = physical[p.kind].carry.mass
    }
    if (free() && sim.clock >= p.ignore && abs(will.x - p.x) < 1 && abs(will.z - p.z) < 1) {
      const bottom = feet()
      const hit = contact(will.x - p.x, will.z - p.z, will.r + radius)
      if (hit && bottom < p.y + radius && bottom + will.d.height / 100 > p.y - radius) {
        if (barrel) {
          push(p, hit)
        } else {
          const speed = max(0, -will.vx * hit.nx - will.vz * hit.nz)
          wake(p, -hit.nx * speed * 0.41, -hit.nz * speed * 0.41)
          if (speed > 0.64) sound('wood', p, min(0.48, speed * 0.14))
        }
      }
    }
    if (!barrel) return
    for (const b of nearby(p.x, p.z)) {
      if (!p.active && !b.active) continue
      const hit = contact(p.x - b.x, p.z - b.z, radius + b.round, b.box, b.box)
      if (!hit || p.y - radius >= b.y + b.h || p.y + radius < b.y) continue
      collide(p, b, hit)
    }
  }
  function step() {
    for (const p of active) advance(p)
    const { items, index } = will.props
    for (let i = 0; i < items.length; i++) if (i !== index && !items[i].away) portable(items[i])
    if (!byId.size) {
      if (will.motion?.push) will.motion.push = null
      return
    }
    // A resting cask only wakes when a person or a moving neighbour
    // reaches it. Repeat separation for chains pressed against a wall.
    const close = nearby(will.x, will.z)
    const bottom = close.length && free() ? feet() : Infinity
    let pressed
    for (let pass = 0; pass < 5; pass++) {
      for (const p of close) {
        if (bottom >= p.y + p.h || bottom < p.y - 0.42) continue
        const hit = contact(will.x - p.x, will.z - p.z, will.r + p.round, p.box, p.box)
        if (hit) {
          push(p, hit)
          if (p.type.brace && p.h > 0.55) pressed ??= p
        }
      }
      if (!active.size) break
      for (const p of active) {
        for (const b of nearby(p.x, p.z)) {
          if (p === b || (b.active && b.id < p.id)) continue
          const hit = overlap(p, b)
          if (hit && p.y < b.y + b.h && b.y < p.y + p.h) collide(p, b, hit)
        }
        confine(p)
      }
    }
    if (pressed || will.motion?.push) brace(pressed)
    for (const s of world.folk) {
      if (s.away) continue
      for (const p of bulky(s.x, s.z)) {
        const hit = contact(s.x - p.x, s.z - p.z, s.r + p.round, p.box, p.box)
        if (!hit) continue
        // A ball or bowl in the air can strike a person anywhere below the head.
        const feet = ground(s.x, s.z)
        if (p.type.roll ? p.y > feet + 1.65 || p.y + p.h < feet - 0.2 : abs(feet - p.y) > 0.42) continue
        const speed = p.vx * hit.nx + p.vz * hit.nz
        if (speed > 1.3) startle(s, hit.nx, hit.nz, clamp(speed * 0.25, 0.42, 1), false)
        resolve(s, null, hit, 0)
      }
    }
    for (const p of active) draw(p)
  }
  function screened(e) {
    for (const p of nearby(e.x, e.z)) {
      if (e.y >= p.y - 0.08 && e.y < p.y + p.h + 0.08 &&
          contact(e.x - p.x, e.z - p.z, p.round + 0.16, p.box, p.box)) return true
    }
    return false
  }
  function pointed(out) {
    for (const p of byId.values()) {
      if (p.held || p.gone) continue
      const mid = p.h / 2, open = p.casing
      const m = { x: p.x + mid * p.leanX, y: p.y + mid + (p.bed || 0), z: p.z + mid * p.leanZ,
        r: (p.type.roll ? p.round : p.r) + 0.045, tall: max(0, mid - p.r), thing: open?.card ?? p.card ?? physical[p.kind].card, body: p }
      // What an opened crate holds may be worth a look.
      if (open?.look) {
        m.look = open.look
        m.y = p.y + p.h * 0.52
        m.tall = 0
      }
      out.push(m)
    }
  }
  const debug = () => Array.from(byId.values(), ({ id, kind, x, y, z, r, h, vx, vz, leanX, leanZ, yaw, active }) =>
    ({ id, kind, x, y, z, r, h, vx, vz, leanX, leanZ, yaw, active }))
  // `scene` and `field` let a street layer register and move its own loose
  // things (src/london/loose.js).
  return { step, stop, strike, layout, screened, pointed, debug, nearby, remember: field.remember, dispose: field.unbind, scene, field }
}
