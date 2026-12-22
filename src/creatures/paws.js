// How dogs and cats go on their feet. Each leg has four bones: in front the
// shoulder and upper arm (u), the forearm (l), the pastern (p) and the toes
// (t); behind, the thigh (u), the shank (l), the hock down to the pads (p)
// and the toes (t). A foot is put where it should be, and the leg above is
// bent to reach it: elbows and hocks to the back, stifles to the front. So a
// planted foot stays where it is while the body goes over it.
//
// Lengths are in the model's own frame, before the animal's size.
import { clamp, smooth } from './body.js'

const { sin, cos, PI, max, min, hypot, atan2, acos } = Math
const tau = PI * 2
const mix = (a, b, t) => a + (b - a) * t
export const feet = ['LF', 'RF', 'LH', 'RH']

// The bones of a leg, from its joints on the left side: the top joint, the
// elbow or stifle, the wrist or hock, and the ball of the foot, each [x, y, z].
export function pawBones(out, fore, hind) {
  for (const [name, at] of [
    ['F', fore],
    ['H', hind],
  ])
    for (const [s, side] of [
      [1, 'L'],
      [-1, 'R'],
    ]) {
      let up = 'trunk'
      ;['u', 'l', 'p', 't'].forEach((k, i) => {
        out[side + name + k] = [up, s * at[i][0], at[i][1], at[i][2]]
        up = side + name + k
      })
    }
}
const angle = (y, z) => atan2(z, y)

// Bend the legs of `m` to reach its feet. The trunk must have been placed.
// `at(name)` gives { y, z, heel, toe }: where the ball of the foot is, how far
// the foot is rolled up on it (radians; below 0 it lies back on the heel) and
// the tilt of the toes. The shoulder blade slides on the ribs with the fore
// foot, by `m.gait.slide` of the way the foot goes.
export function reach(m, at) {
  const bones = m.named,
    rest = m.at,
    trunk = bones.trunk
  const o = rest.trunk
  const pitch = trunk.rotation.x
  const cp = cos(pitch),
    sp = sin(pitch)
  for (const name of feet) {
    const foot = at(name)
    const a = rest[name + 'u'],
      b = rest[name + 'l'],
      c = rest[name + 'p'],
      d = rest[name + 't']
    let ry = a[1] - o[1],
      rz = a[2] - o[2]
    if (name[1] === 'F') {
      const go = foot.z - d[2]
      rz += m.gait.slide * go + (m.sit ? m.sit * m.gait.sit.slide : 0)
      ry -= 0.35 * m.gait.slide * Math.abs(go)
      bones[name + 'u'].position.set(a[0] - o[0], ry, rz)
    }
    const y0 = trunk.position.y + ry * cp - rz * sp,
      z0 = trunk.position.z + ry * sp + rz * cp
    // The wrist or hock, back up from the ball of the foot.
    const py = d[1] - c[1],
      pz = d[2] - c[2]
    const ch = cos(foot.heel),
      sh = sin(foot.heel)
    const wy = foot.y - (py * ch - pz * sh),
      wz = foot.z - (py * sh + pz * ch)
    const l1 = hypot(b[1] - a[1], b[2] - a[2]),
      l2 = hypot(c[1] - b[1], c[2] - b[2])
    const dy = wy - y0,
      dz = wz - z0
    const far = min(max(hypot(dy, dz), Math.abs(l1 - l2) + 0.004), (l1 + l2) * 0.9985)
    const way = angle(dy, dz)
    const bend = acos(clamp((l1 * l1 + far * far - l2 * l2) / (2 * l1 * far), -1, 1))
    const upper = way + (name[1] === 'F' ? bend : -bend)
    const ey = l1 * cos(upper),
      ez = l1 * sin(upper)
    const lower = angle(far * cos(way) - ey, far * sin(way) - ez)
    const ru = upper - angle(b[1] - a[1], b[2] - a[2]),
      rl = lower - angle(c[1] - b[1], c[2] - b[2])
    bones[name + 'u'].rotation.x = ru - pitch
    bones[name + 'l'].rotation.x = rl - ru
    bones[name + 'p'].rotation.x = foot.heel - rl
    bones[name + 't'].rotation.x = foot.toe - foot.heel
  }
}

// Walking, going over into a trot and then a gallop. In a walk the feet fall
// left hind, left fore, right hind, right fore; in a trot each hind foot with
// the fore foot across from it. In a gallop the hind feet drive one just after
// the other, then the fore feet catch the body, and all four are gathered
// under it in the air. `g.run` is the speed where that begins and is full,
// and how far the body rocks and rises. `g` is the model's gait: see `breeds` in dogs-cats.js.
// A place may also set m.sit and m.yelp, from 0 to 1, before a step: how far
// the dog has sat down (the breeds with g.sit) and how wide it barks.
export function pawGait(m) {
  const g = m.gait
  m.phase = 0
  m.graze = 0
  m.trot = 0
  m.run = 0
  m.sit = 0
  m.yelp = 0
  // Which feet are down, for the check of the walk.
  m.planted = {}
  const step = { y: 0, z: 0, heel: 0, toe: 0 }
  m.step = (_, t, dt, speed, graze, look) => {
    const v = speed / m.size
    m.graze += (graze - m.graze) * clamp(dt * 2.5)
    m.trot += (smooth(g.trot[0], g.trot[1], v) - m.trot) * clamp(dt * 4)
    const k = smooth(0, 0.3, v),
      q = m.trot
    if (g.run) m.run += (smooth(g.run[0], g.run[1], v) - m.run) * clamp(dt * 6)
    const b = m.run
    const stride = g.stride * (1 + 0.5 * q) * (1 + 0.25 * max(0, v - g.trot[1])) * (1 + 0.45 * b)
    // At a run the feet are down for less of the stride, as far as they reach.
    const duty = min(mix(mix(0.62, 0.46, q), 0.34, b), (2 * g.reach * (1 + 0.3 * b)) / stride)
    m.phase = (m.phase + (v * dt) / stride) % 1
    const beat = { LH: 0, LF: mix(mix(0.22, 0.5, q), 0.47, b), RH: mix(0.5, 0.1, b), RF: mix(mix(0.72, 1, q), 0.59, b) }
    const two = m.phase * tau * 2
    // The back rises and falls twice a stride and rolls a little.
    const trunk = m.named.trunk
    const down = g.down * k + m.graze * g.stoop
    const sit = g.sit ? m.sit * (1 - k) : 0,
      yelp = m.yelp
    trunk.position.y = m.at.trunk[1] - down + (0.004 + 0.008 * q) * k * sin(two + 0.6)
    trunk.rotation.x = m.graze * g.tip + 0.012 * k * sin(two) - 0.09 * yelp
    trunk.position.z = m.at.trunk[2]
    // One rock and one leap to a gallop's stride: the fore end up as the hind
    // feet drive, down as the fore feet land.
    const rock = b ? -b * g.run[2] * sin(m.phase * tau + 0.35) : 0
    if (b) {
      trunk.rotation.x += rock
      trunk.position.y += b * g.run[3] * cos((m.phase - 0.97) * tau)
    }
    if (sit > 0) {
      trunk.position.y -= sit * g.sit.drop
      trunk.position.z += sit * g.sit.on
      trunk.rotation.x += sit * g.sit.tip
    }
    trunk.rotation.z = 0.02 * k * sin(m.phase * tau)
    trunk.rotation.y = 0.025 * k * sin(m.phase * tau + 0.8)
    const D = stride * duty * k
    reach(m, (name) => {
      const fore = name[1] === 'F'
      const rest = m.at[name + 't']
      const u = (m.phase - beat[name] + 2) % 1
      // Standing, no two feet are quite level.
      const stand = (1 - k) * g.stand * sin(m.seed * 40 + (fore ? 1 : 3) + (name[0] === 'L' ? 0 : 2.4))
      let z, y, heel, toe
      m.planted[name] = u < duty
      if (u < duty) {
        const f = u / duty
        z = D * (0.5 - f)
        y = 0
        heel = g.push[fore ? 0 : 1] * smooth(0.55, 1, f) - g.land * (1 - smooth(0, 0.35, f))
        toe = 0
      } else {
        const f = (u - duty) / (1 - duty)
        z = D * (0.5 - 0.5 * cos(PI * f)) - D * 0.5
        const up = sin(PI * f) ** 1.3
        y = g.lift[fore ? 0 : 1] * (1 + 0.4 * q + 0.9 * b) * up * (1.15 - 0.3 * f)
        const push = g.push[fore ? 0 : 1]
        heel = mix(push, -g.land, smooth(0.45, 1, f)) + g.fold[fore ? 0 : 1] * sin(PI * min(1, f * 1.15)) ** 1.5
        toe = heel * 0.55 * sin(PI * f) ** 0.5
      }
      step.z = rest[2] + z + stand + (fore ? g.set[0] : g.set[1]) * k
      step.y = rest[1] + y * k
      step.heel = heel * k
      step.toe = toe * k
      if (sit > 0 && !fore) {
        // The hind feet come forward and lie flat from the hock.
        step.z += sit * g.sit.foot
        step.y += 0.025 * sin(PI * sit)
        step.heel += sit * g.sit.heel
      }
      return step
    })
    // The head nods with the fore feet, or goes down to the ground.
    const still = 1 - k
    const neck = m.named.neck,
      head = m.named.head
    neck.rotation.x = g.carry * k + 0.045 * k * sin(two + 1) + m.graze * g.bow + 0.02 * still * sin(t * 0.6 + m.seed * 5)
    // A running dog holds its head level while the body rocks.
    neck.rotation.x += sit * (g.sit?.neck || 0) - 0.16 * yelp - 0.75 * rock + 0.12 * b
    neck.rotation.y = look * (1 - m.graze) + m.graze * 0.18 * sin(t * 1.7 + m.seed * 8)
    head.rotation.x = m.graze * g.nod - 0.03 * k * sin(two + 1) + 0.05 * sin(t * 0.7 + m.seed * 9) * still * (1 - m.graze)
    head.rotation.y = 0.12 * sin(t * 0.43 + m.seed * 11) ** 3 * still
    head.rotation.x += sit * (g.sit?.head || 0) - 0.14 * yelp
    if (m.named.jaw) m.named.jaw.rotation.x = g.pant * smooth(0.25, 0.9, q) * (0.8 + 0.2 * sin(t * 15)) + 0.5 * yelp
    // The tail swings from its root to its tip.
    const beatT = m.phase * tau
    const c = m.curl || [0, 0, 0]
    m.named.tail.rotation.set(c[0] * (1 - 0.6 * b) + 0.05 * k * sin(two) - rock + sit * (g.sit?.tail || 0), 0.14 * k * (1 - 0.7 * b) * sin(beatT), 0)
    if (m.named.tail1) m.named.tail1.rotation.set(c[1], 0.16 * k * sin(beatT - 0.7) + 0.05 * sin(t * 1.1 + m.seed * 7), 0)
    if (m.named.tail2) m.named.tail2.rotation.set(c[2], 0.2 * k * sin(beatT - 1.4) + 0.12 * sin(t * 1.1 + m.seed * 7 - 0.8), 0)
    if (m.named.earL)
      for (const [e, s] of [
        ['earL', 1],
        ['earR', -1],
      ])
        m.named[e].rotation.set(0.05 * k * sin(two + 2), 0, s * (0.05 * k * sin(two) + 0.12 * max(0, sin(t * 0.9 + m.seed * 6 + s * 1.3)) ** 24))
  }
  return m
}
