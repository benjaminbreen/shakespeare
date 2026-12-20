// Ground contact in world metres. The normal always points from the
// obstacle to the approaching body. A square load presents a flat side,
// a barrel turns a glancing blow into a slide past its rim.
import { DT, clamp, smooth } from '../lab/encounter.js'
import { heightAt } from '../world/ground.js'

const { abs, hypot, max, min, exp, sin, cos } = Math
export const propRadius = (p) => (p.kind === 'barrel' ? 0.233 : p.kind === 'broom' ? 0.101 : 0.061)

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

function cargoBody(item, index) {
  const { kind, x, z, r, h, draw } = item
  const crate = kind === 'crate'
  return {
    kind, x, z, r, h, draw, slot: index, box: crate ? r : 0, round: crate ? 0 : r,
    // Same units as figure.mass. Approximate a partly filled cask by
    // volume. The planked boxes are lighter and drag on a broad base.
    mass: (crate ? 6.5 : 8.2) * r * r * h,
    vx: 0, vz: 0, yaw: 0, spin: 0, leanX: 0, leanZ: 0, wx: 0, wz: 0,
    active: false, cool: 0,
  }
}

// The base skids over the stones. The head rocks about the bottom hoop
// after the push, then settles under gravity even once the base stops.
function advance(p) {
  const speed = hypot(p.vx, p.vz)
  const friction = p.box ? 5.6 : 3.6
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

function rock(p, x, z, speed, tangent = 0) {
  p.active = true
  if (p.box || speed < 0.4) return
  const turn = min(2.9, speed * 0.94)
  p.wx = clamp(p.wx + x * turn, -3, 3)
  p.wz = clamp(p.wz + z * turn, -3, 3)
  p.spin = clamp(p.spin + clamp(tangent, -speed, speed) * 0.42 / p.r, -4, 4)
}

function draw(p) {
  if (hypot(p.vx, p.vz) < 0.001 && abs(p.spin) < 0.02 &&
      hypot(p.leanX, p.leanZ) < 0.001 && hypot(p.wx, p.wz) < 0.013) {
    p.vx = p.vz = p.wx = p.wz = p.leanX = p.leanZ = p.spin = 0
    p.active = false
  }
  p.draw(p.x, p.z, p.leanX, p.leanZ, p.yaw)
}

export function impacts(world, cargo = [], bounds, sound, wake, startle) {
  const { will, sim } = world
  const loads = cargo.map(cargoBody)
  if (loads.length) sim.cargo = loads
  const free = () => !will.away && !will.motion?.grip && !will.motion?.climb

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
    sound(p.kind === 'crate' ? 'crate' : 'cask', p, clamp(0.1 + speed * 0.26))
    p.cool = sim.clock + 0.34
  }
  function push(p, hit) {
    const { nx, nz } = hit
    const approach = (p.vx - will.vx) * nx + (p.vz - will.vz) * nz
    const tangent = (will.vx - p.vx) * nz - (will.vz - p.vz) * nx
    const fresh = approach > 0.48 && sim.clock - (p.touched ?? -1) > 0.6
    if (approach > 0.03) p.touched = sim.clock
    const loss = resolve(will, p, hit, fresh ? 0.18 : 0)
    if (p.draw) rock(p, -nx, -nz, fresh ? approach : 0, tangent)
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
    const p = target || loads[old?.slot]
    if (!p || p.touched == null) return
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
    m.push = { slot, kind, x, z, r, h, leanX, leanZ, nx, nz, gap, weight }
  }
  function confine(p) {
    function stopAt(hit) {
      const speed = resolve(p, null, hit, 0.12)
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
  }
  function collide(a, b, hit) {
    const loss = resolve(a, b, hit, 0.21)
    const gain = loss * a.mass / b.mass
    if (a.draw) rock(a, -hit.nx, -hit.nz, loss)
    else wake(a, a.vx, a.vz, a.vy)
    rock(b, -hit.nx, -hit.nz, gain)
    knock(b, gain + loss)
  }
  // Resolve the small, liftable casks before they make their own flight
  // and rolling step. Carried goods and tools flat on the ground are free.
  function portable(p) {
    const barrel = p.kind === 'barrel'
    if (!barrel && !p.lean) return
    const radius = propRadius(p)
    if (barrel) {
      p.r = radius
      p.mass = 0.29
    }
    if (free() && sim.clock >= p.ignore && abs(will.x - p.x) < 1 && abs(will.z - p.z) < 1) {
      const feet = heightAt(will.x, will.z) + (will.y || 0)
      const hit = contact(will.x - p.x, will.z - p.z, will.r + radius)
      if (hit && feet < p.y + radius && feet + will.d.height / 100 > p.y - radius) {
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
    for (const b of loads) {
      if (!p.active && !b.active) continue
      const hit = contact(p.x - b.x, p.z - b.z, radius + b.round, b.box, b.box)
      if (!hit || p.y - radius >= heightAt(b.x, b.z) + b.h) continue
      collide(p, b, hit)
    }
  }
  function step() {
    for (const p of loads) if (p.active) advance(p)
    const { items, index } = will.props
    for (let i = 0; i < items.length; i++) if (i !== index && !items[i].away) portable(items[i])
    if (!loads.length) return
    // Repeat separation along a row. If the last cask is against a wall,
    // the remaining correction goes back through the row to the player.
    let pressed
    for (let pass = 0; pass < 5; pass++) {
      for (let i = 0; i < loads.length; i++) {
        const p = loads[i]
        if (free() && (will.y || 0) < p.h) {
          const hit = contact(will.x - p.x, will.z - p.z, will.r + p.round, p.box, p.box)
          if (hit) {
            push(p, hit)
            pressed ??= p
          }
        }
        if (!p.active) continue
        for (let j = 0; j < loads.length; j++) {
          const b = loads[j]
          if (p === b || (b.active && j < i)) continue
          const hit = overlap(p, b)
          if (hit) collide(p, b, hit)
        }
        confine(p)
      }
    }
    brace(pressed)
    for (const p of loads) {
      for (const s of world.folk) {
        if (s.away || abs(s.x - p.x) > 1 || abs(s.z - p.z) > 1) continue
        const hit = contact(s.x - p.x, s.z - p.z, s.r + p.round, p.box, p.box)
        if (!hit) continue
        const speed = p.vx * hit.nx + p.vz * hit.nz
        if (speed > 1.3) startle(s, hit.nx, hit.nz, clamp(speed * 0.25, 0.42, 1), false)
        resolve(s, null, hit, 0)
      }
      if (p.active) draw(p)
    }
  }
  function screened(e) {
    for (const p of loads) {
      if (abs(e.x - p.x) > p.r + 0.16 || abs(e.z - p.z) > p.r + 0.16) continue
      if (e.y < heightAt(p.x, p.z) + p.h + 0.08 &&
          contact(e.x - p.x, e.z - p.z, p.round + 0.16, p.box, p.box)) return true
    }
    return false
  }
  const debug = () => loads.map(({ kind, x, z, r, h, vx, vz, leanX, leanZ, yaw, active }) =>
    ({ kind, x, z, r, h, vx, vz, leanX, leanZ, yaw, active }))
  return { step, stop, screened, debug }
}
