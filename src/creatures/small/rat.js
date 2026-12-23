// A black rat at the foot of a wall: it sniffs along, sits up to wash its
// face, and is off if Will comes on it quickly. The brown rat had not yet
// reached England.
import * as T from 'three'
import { Model, skinned, surf, rod, ball, eye, limb, shade, mix, chance, lumps, ease, clamp, lerp, placed, turnTo, tau, V } from './kit.js'
import { sweep, hug } from '../plumage.js'

const { sin, cos, PI, max, min, hypot, abs, atan2 } = Math

// [y, z, half width, above, below], rump to nose.
const line = [
  [0.031, -0.088, 0.004, 0.005, 0.005],
  [0.035, -0.077, 0.021, 0.023, 0.022],
  [0.039, -0.055, 0.0315, 0.033, 0.029],
  [0.039, -0.031, 0.031, 0.031, 0.028],
  [0.037, -0.007, 0.027, 0.027, 0.025],
  [0.037, 0.017, 0.023, 0.024, 0.022],
  [0.041, 0.036, 0.0185, 0.0195, 0.017],
  [0.046, 0.05, 0.019, 0.0195, 0.017],
  [0.046, 0.064, 0.0165, 0.0165, 0.0145],
  [0.042, 0.078, 0.0112, 0.0115, 0.01],
  [0.0385, 0.09, 0.0065, 0.0068, 0.0058],
  [0.0372, 0.0968, 0.003, 0.0032, 0.0028],
  [0.037, 0.0985, 0.0003, 0.0003, 0.0003],
]
const dusk = 0x5c4e42, dark = 0x2e2620, grey = 0x968878, pink = 0xa8766a

function* rat() {
  const m = new Model(2.4)
  const fore = m.bone('fore', [0, 0.028, -0.038])
  const head = m.bone('head', [0, 0.042, 0.038], 'fore')
  const hang = (p, s) => {
    const a = ease(2.2, 5, s), b = ease(5.4, 7.2, s)
    return [[0, 1 - a], [fore, a * (1 - b)], [head, a * b]].filter(([, w]) => w > 0.001)
  }
  m.on(hang, (k) => {
    sweep(k, line, {
      around: 26,
      fine: () => 3,
      paint: (u, up, side, p) => {
        const n = lumps(p[0] * 330, p[1] * 330, p[2] * 130)
        const c = mix(mix(grey, dusk, ease(-0.7, -0.05, up)), dark, ease(0.35, 0.95, up) * 0.8)
        c.multiplyScalar(0.72 + 0.56 * n)
        if (u > 11.2) return { color: pink, nap: 'wet' }
        return { color: c, nap: u > 9.5 ? 'hair' : 'fur' }
      },
    })
  })
  yield
  m.on(head, (k) => {
    for (const d of [-1, 1]) {
      // Large, thin, round ears, cupped and turned out.
      const q = new T.Quaternion().setFromEuler(new T.Euler(-0.25, d * 0.55, -d * 0.3))
      const at = V(d * 0.0158, 0.0715, 0.046), P = V()
      for (const [back, color] of [[0, 0x8a605a], [-0.0009, 0x3a2a26]])
        surf(
          k,
          (u, v) => {
            const a = u * tau, r = v
            P.set(sin(a) * 0.0108 * r, cos(a) * 0.0125 * r, -0.0042 * (1 - r * r) + back * (1 - r ** 6)).applyQuaternion(q)
            return P.add(at).toArray()
          },
          18,
          5,
          (u, v) => [mix(color, 0x4a3430, ease(0.75, 1, v)), 'bare'],
          { closed: false, turn: back < 0 },
        )
      eye(k, [d * 0.0138, 0.0532, 0.067], 0.0042, 0x070505, { out: [d, 0.6, 0.4] })
      // Whiskers.
      for (let i = 0; i < 6; i++) {
        const y = 0.0355 + i * 0.0012, z = 0.087 - i * 0.0015
        rod(k, [[d * 0.0062, y, z], [d * (0.022 + 0.003 * (i % 3)), y + 0.002 * (i - 2), z + 0.001], [d * (0.036 + 0.008 * chance(i + d)), y + 0.0045 * (i - 3), z - 0.012]], [0.00024, 0.00007], 3, 5, 0x9a8e82, { nap: 'horn' })
      }
      ball(k, [d * 0.0018, 0.0384, 0.0978], [0.0008, 0.0007, 0.0008], 6, 4, 0x2a1410, { nap: 'wet' })
    }
  })
  yield
  // Loose hairs standing out along the back and flanks, so that the outline
  // is furred and not smooth.
  m.on(hang, (k) => {
    for (let i = 0; i < 750; i++) {
      const u = 0.5 + chance(i) * 9.3, a = (chance(i + 1000) - 0.5) * 4.4
      const root = hug(line, u, a, -0.0004), out = hug(line, u, a, 0.0032 + 0.003 * chance(i + 2000))
      const tip = [out[0], out[1], out[2] - 0.006 - 0.004 * chance(i + 3000)]
      const n = V(root[0], root[1] - 0.036, 0).normalize().toArray()
      const at = k.count, color = mix(dusk, chance(i + 4000) > 0.72 ? grey : dark, chance(i + 5000))
      for (const p of [[root[0], root[1], root[2] - 0.0006], [root[0], root[1], root[2] + 0.0006], tip]) k.point(p, n, color, color, [0, 0, 0], 'bare', [0, 0, 0], u, 0)
      k.index.push(at, at + 1, at + 2)
    }
  })
  yield
  // Arms on the front half, with hands.
  const arms = [-1, 1].map((d) => {
    const bone = m.bone('arm' + d, [d * 0.015, 0.03, 0.028], 'fore')
    m.on(bone, (k) => {
      limb(k, [[d * 0.015, 0.031, 0.028], [d * 0.022, 0.014, 0.022], [d * 0.0168, 0.0045, 0.04]], [0.0085, 0.0046, 0.0026], 10, (f) => (f > 0.7 ? 0x6a4a42 : dusk), { nap: 'hair', knob: 1 })
      for (let i = 0; i < 4; i++) {
        const a = (i - 1.5) * 0.45 + d * 0.1
        limb(k, [[d * 0.0168, 0.0042, 0.04], [d * 0.0168 + sin(a) * 0.006, 0.0034, 0.04 + cos(a) * 0.006], [d * 0.0168 + sin(a) * 0.0105, 0.0009, 0.04 + cos(a) * 0.0105]], [0.0015, 0.001, 0.0006], 4, pink, { knob: 0 })
      }
    })
    return bone
  })
  for (const d of [-1, 1]) {
    yield
    const bone = m.bone('leg' + d, [d * 0.022, 0.032, -0.05])
    m.on(bone, (k) => {
      // The haunch, the shin folded under it and the long hind foot.
      ball(k, [d * 0.0218, 0.031, -0.05], [0.0115, 0.021, 0.026], 14, 10, (u, v, p) => [mix(dusk, dark, ease(0.03, 0.058, p[1])).multiplyScalar(0.72 + 0.56 * lumps(p[0] * 330, p[1] * 330, p[2] * 130)), 'fur'], { rot: [0.5, 0, 0] })
      limb(k, [[d * 0.026, 0.018, -0.036], [d * 0.028, 0.008, -0.062], [d * 0.0265, 0.0032, -0.046]], [0.0068, 0.0038, 0.003], 8, dusk, { nap: 'hair', knob: 1 })
      limb(k, [[d * 0.0265, 0.0032, -0.06], [d * 0.027, 0.0028, -0.034]], [0.0028, 0.0024], 7, 0x7a544a, { nap: 'bare' })
      for (let i = 0; i < 4; i++) {
        const a = (i - 1.5) * 0.35 + d * 0.15
        limb(k, [[d * 0.027, 0.0028, -0.034], [d * 0.027 + sin(a) * 0.009, 0.0026, -0.034 + cos(a) * 0.009], [d * 0.027 + sin(a) * 0.015, 0.0009, -0.034 + cos(a) * 0.015]], [0.0016, 0.0011, 0.0006], 4, pink, { knob: 0 })
      }
    })
  }
  yield
  // The tail, longer than the body, ringed and nearly bare, in five lengths.
  const path = [[0, 0.033, -0.082], [0.002, 0.014, -0.112], [0.01, 0.0042, -0.145], [0.03, 0.0036, -0.178], [0.058, 0.0028, -0.202], [0.092, 0.0022, -0.212]]
  const thick = [0.0062, 0.0044, 0.0035, 0.0027, 0.0018, 0.0006]
  const tail = []
  for (let i = 0; i < 5; i++) tail.push(m.bone('tail' + i, path[i], i ? 'tail' + (i - 1) : 'root'))
  const curve = new T.CatmullRomCurve3(path.map((p) => V(...p)))
  const pts = Array.from({ length: 21 }, (_, i) => curve.getPoint(i / 20).toArray())
  // Each point of the tail is shared between the two joints it lies between.
  const near = (p) => {
    let best = 0, d = 9
    pts.forEach((q, i) => {
      const e = hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])
      if (e < d) [best, d] = [i, e]
    })
    const x = clamp(best / 4 - 0.5, 0, 4), i = min(3, Math.floor(x)), f = x - i
    return [[tail[i], 1 - f], [tail[i + 1], f]]
  }
  m.on(near, (k) => rod(k, pts, thick, 10, 60, (u, v) => [mix(0x6a4e48, 0x3a2c28, 0.5 + 0.5 * sin(v * 420)).multiplyScalar(u > 0.25 && u < 0.75 ? 1.2 : 0.9), 'bare']))
  return m.done()
}

export default {
  look: 'rat',
  hug: true,
  thing: {
    kind: 'Creature',
    name: 'Black rat',
    also: 'Rattus rattus',
    note: 'The rat of Elizabethan London was the black rat, a good climber with large ears and a long tail. The brown rat did not reach England until the eighteenth century.',
  },
  r: 0.1,
  tall: 0.09,
  clear: 0.12,
  near: 8.5,
  chance: (hour, rain) => (rain > 0.8 ? 0 : [0, 1.6, 2.6][hour]),
  *build() {
    const made = yield* rat()
    yield
    return made
  },
  make(made, ctx) {
    const group = new T.Group()
    group.position.set(ctx.x, ctx.y, ctx.z)
    // Along the wall.
    group.rotation.y = ctx.face + PI / 2
    const { mesh, bone } = skinned(made)
    const creature = new T.Group()
    creature.add(mesh, shade(0.045, 0.1, 0.001))
    group.add(creature)
    const ux = sin(group.rotation.y), uz = cos(group.rotation.y)
    const fits = (z) => ctx.free(ctx.x + ux * z, ctx.z + uz * z, 0.05)
    let z = 0, goal = 0, heading = 0, mode = 'sniffing', left = 1.5, sit = 0, wash = 0, run = 0, ran = 0, going = 1
    const self = {
      group,
      bodies: [creature],
      centre: { x: 0, y: 0, z: 0 },
      face: ctx.face,
      doing: 'sniffing',
      step(t, dt, env) {
        left -= dt
        const wx = ctx.x + ux * z, wz = ctx.z + uz * z
        const d = hypot(env.will.x - wx, env.will.z - wz)
        if (mode !== 'fled' && mode !== 'running' && !env.calm && env.will.speed > 2 && d < 4) {
          mode = 'running'
          going = (env.will.x - wx) * ux + (env.will.z - wz) * uz > 0 ? -1 : 1
        }
        if (mode === 'running') {
          const next = z + going * 2.4 * dt
          // Into a hole where the way is shut, or away far enough to stop.
          if (!fits(next + going * 0.08)) {
            run = max(0, (this.shrink ?? 1) - dt * 5)
            this.shrink = run
            if (!run) this.vanished = this.gone = true
          } else {
            z = next
            ran += 2.4 * dt
            if (ran > 6) {
              mode = 'fled'
              this.gone = true
            }
          }
        } else if (this.cue) {
          mode = 'listening'
          left = 1
        } else if (env.calm) {
          mode = 'washing'
          left = 1
        } else if (left <= 0 && mode !== 'fled') {
          mode = mode === 'washing' ? 'sniffing' : ['washing', 'sniffing', 'walking'][Math.floor(ctx.rng() * 3)]
          left = mode === 'washing' ? 3 + ctx.rng() * 3 : 1.5 + ctx.rng() * 2.5
          if (mode === 'walking') {
            goal = clamp(z + (ctx.rng() - 0.5) * 0.8, -0.5, 0.5)
            if (!fits(goal)) mode = 'sniffing'
          }
        }
        if (mode === 'walking') {
          z += clamp(goal - z, -dt * 0.12, dt * 0.12)
          going = goal > z ? 1 : -1
          if (abs(goal - z) < 0.002) mode = 'sniffing'
        }
        heading = turnTo(heading, going > 0 ? 0 : PI, dt * (mode === 'running' ? 20 : 4))
        const running = mode === 'running', walking = mode === 'walking'
        sit += ((mode === 'washing' ? 1 : 0) - sit) * (1 - Math.exp(-dt * 5))
        wash = ease(0.6, 1, sit)
        const stride = t * (running ? 26 : 13)
        const bound = running ? abs(sin(stride * 0.5)) * 0.02 : 0
        const wz2 = ctx.z + uz * z, wx2 = ctx.x + ux * z
        creature.position.set(0, ctx.ground(wx2, wz2) - ctx.y + bound, z)
        creature.rotation.set(running ? 0.16 * sin(stride * 0.5) : 0, heading, 0, 'YXZ')
        creature.scale.setScalar(this.shrink ?? 1)
        const rub = sin(t * 17)
        bone.fore.rotation.x = -0.85 * sit
        bone.head.rotation.x = sit * (0.95 + 0.14 * wash * sin(t * 8.5)) + (1 - sit) * (walking ? 0.08 : 0.18 * max(0, sin(t * 2.3)))
        bone.head.rotation.y = (1 - sit) * 0.35 * sin(t * 1.1) + 0.1 * wash * sin(t * 4)
        bone.head.position.z = bone.head.rest.z + (1 - sit) * 0.0007 * sin(t * 40)
        // Stopped, up on its toes, with one forefoot lifted and its head round.
        const still = this.cue ? (this.still = min(1, (this.still || 0) + dt * 4)) : (this.still = max(0, (this.still || 0) - dt * 3))
        if (still) {
          bone.fore.rotation.x -= 0.16 * still
          bone.head.rotation.x += (-0.12 - bone.head.rotation.x) * still
          bone.head.rotation.y += (clamp(this.cue?.turn ?? 0, -0.8, 0.8) - bone.head.rotation.y) * still
        }
        for (const s of [-1, 1]) {
          const swing = walking || running ? sin(stride + (s > 0 ? 0 : running ? 0.4 : PI)) : 0
          bone['arm' + s].rotation.x = -sit * 0.75 - wash * (0.45 + 0.32 * rub) + swing * (running ? 0.8 : 0.4)
          bone['arm' + s].rotation.z = -s * wash * 0.32
          if (still && s === (this.cue?.foot ?? 1)) bone['arm' + s].rotation.x += -0.95 * still + 0.03 * still * sin(t * 6)
          bone['leg' + s].rotation.x = -swing * (running ? 0.6 : 0.28)
        }
        for (let i = 0; i < 5; i++) bone['tail' + i].rotation.y = (running ? 0.25 * sin(stride - i) : 0.07 * sin(t * 0.8 - i * 0.9)) - (running ? [0, 0.1, 0.2, 0.25, 0.25][i] : 0)
        bone.tail0.rotation.x = running ? 0.4 : 0
        this.doing = running ? 'running off' : sit > 0.6 ? 'washing its face' : walking ? 'creeping along the wall' : 'sniffing'
        placed(group, [0, creature.position.y + 0.04 + 0.02 * sit, z], this.centre)
        this.face = group.rotation.y + heading
      },
    }
    return self
  },
}
