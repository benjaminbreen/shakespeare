// A robin on a post or on the ground: it hops, bobs, cocks its head and puffs
// out its breast.
import * as T from 'three'
import { Model, skinned, still, surf, rod, ball, eye, limb, leaf, shade, mix, chance, lumps, ease, clamp, lerp, placed, turnTo, tau, V } from './kit.js'
import { sweep, hug, patch, feather } from '../plumage.js'

const { sin, cos, PI, max, min, hypot, abs, floor } = Math

// [y, z, half width, above, below], tail to bill.
const line = [
  [0.049, -0.038, 0.004, 0.004, 0.004],
  [0.05, -0.029, 0.0115, 0.0095, 0.0105],
  [0.052, -0.014, 0.0215, 0.0185, 0.022],
  [0.056, 0.002, 0.0265, 0.022, 0.028],
  [0.061, 0.0165, 0.0258, 0.022, 0.0295],
  [0.069, 0.0265, 0.0212, 0.0205, 0.0255],
  [0.0775, 0.0325, 0.017, 0.0175, 0.0195],
  [0.0845, 0.037, 0.0158, 0.0162, 0.0158],
  [0.0878, 0.0435, 0.0148, 0.0142, 0.0138],
  [0.0877, 0.0505, 0.0108, 0.0102, 0.01],
  [0.0862, 0.0555, 0.0048, 0.0045, 0.0045],
  [0.0856, 0.0605, 0.0025, 0.0023, 0.0022],
  [0.0848, 0.0668, 0.0003, 0.0003, 0.0003],
]
const olive = 0x6e5a34, red = 0xd85a1c, grey = 0x8a929a, belly = 0xe4ddcc, buff = 0xa89068

function paint(u, up, side, p) {
  if (u > 9.85) return { color: up > 0 ? 0x2a1e16 : 0x4a3626, nap: 'horn' }
  const [x, y, z] = p
  // The red covers the forehead, face, throat and breast, edged with grey.
  const within = (cz, cy, a, b) => hypot((z - cz) / a, (y - cy) / b)
  const d = min(within(0.053, 0.0852, 0.018, 0.0155), within(0.043, 0.064, 0.026, 0.025)) + 0.05 * (lumps(x * 500, y * 500, z * 500) - 0.5)
  const back = mix(olive, 0x584626, lumps(x * 260, y * 260, z * 260))
  let c = back
  c.lerp(new T.Color(buff), ease(0.1, -0.45, up) * ease(0.03, -0.005, z))
  c.lerp(new T.Color(belly), ease(-0.4, -0.85, up) * ease(-0.025, 0, z))
  c.lerp(new T.Color(grey), ease(1.45, 1.18, d))
  c.lerp(mix(red, 0xf08030, 0.5 * lumps(x * 380, y * 380, z * 380)), ease(1.1, 0.96, d))
  return { color: c, nap: 'down' }
}

const EYE = [0.0128, 0.0902, 0.0462]

function* bird() {
  const m = new Model(30)
  const trunk = m.bone('trunk', [0, 0.04, 0])
  const head = m.bone('head', [0, 0.072, 0.028], 'trunk')
  const tail = m.bone('tail', [0, 0.052, -0.03], 'trunk')
  const wings = [-1, 1].map((d) => m.bone('wing' + d, [d * 0.018, 0.068, 0.018], 'trunk'))
  const neck = (p, s) => {
    const k = ease(4.8, 6.6, s)
    return k >= 1 ? [[head, 1]] : k <= 0 ? [[trunk, 1]] : [[head, k], [trunk, 1 - k]]
  }
  m.on(neck, (k) => sweep(k, line, { around: 36, fine: (i) => (i > 9 ? 2 : 3), feathers: 40, paint }))
  yield
  m.on(head, (k) => {
    for (const d of [-1, 1]) {
      // A thin pale ring of lid round a large dark eye.
      ball(k, [d * EYE[0], EYE[1], EYE[2]], [0.0022, 0.0038, 0.0038], 14, 8, 0xc07848, { nap: 'bare' })
      eye(k, [d * (EYE[0] + 0.0008), EYE[1], EYE[2]], 0.0031, 0x080606, { out: [d, 0.6, 0.55], n: 14 })
      ball(k, [d * 0.0022, 0.0868, 0.0572], [0.0006, 0.0007, 0.0016], 6, 4, 0x140e0a, { nap: 'horn' })
    }
    // The line of the gape.
    rod(k, [[0, 0.0849, 0.0668], [0, 0.0852, 0.063], [0, 0.0851, 0.059]], 0.0003, 5, 5, 0x140c08, { nap: 'horn' })
  })
  for (const [i, d] of [[0, -1], [1, 1]]) {
    yield
    m.on(wings[i], (k) => {
      patch(k, (p, q) => hug(line, lerp(4.7, 1.3, p), lerp(0.55 - 0.3 * p, lerp(1.72, 1.15, p), q), -0.002 + ease(0, 0.2, p) * (0.0028 + 0.0028 * sin(PI * q))), {
        rows: 14, cols: 8, feather: 0.007, side: d, s: 3,
        paint: (p, q) => {
          // A faint buff bar where the coverts end.
          const bar = ease(0.07, 0.02, abs(p - 0.5 + 0.1 * q)) * ease(0.25, 0.5, q)
          return { color: mix(mix(olive, 0x4e3c20, ease(0.4, 1, q) * p), 0xc09a60, bar * 0.8), nap: 'feather' }
        },
      })
      for (let j = 0; j < 4; j++)
        feather(k, { root: [0.0215 - 0.003 * j, 0.063 + 0.0028 * j, -0.008], tip: [0.008 - 0.001 * j, 0.052 + 0.0042 * j, -0.05 + 0.005 * j], up: [0.8, 0.6, 0], width: 0.0095, sag: 0.04, color: 0x5a4626, end: 0x3a2c1c, side: d, long: 4 })
    })
  }
  yield
  m.on(tail, (k) => {
    for (let i = 0; i < 9; i++) {
      const f = (i / 8) * 2 - 1
      feather(k, { root: [f * 0.005, 0.054 - 0.001 * abs(f), -0.028], tip: [f * 0.0135, 0.058 - 0.003 * abs(f), -0.078 + 0.005 * f * f], width: 0.01, sag: 0.02, camber: 0.2, color: 0x7a5630, end: 0x4a3620, long: 5 })
    }
  })
  yield
  // Thin brown legs, three toes forward and one back.
  m.on(0, (k) => {
    for (const d of [-1, 1]) {
      limb(k, [[d * 0.009, 0.038, 0.004], [d * 0.0098, 0.022, -0.004], [d * 0.0108, 0.0028, 0.006]], [0.0026, 0.0011, 0.0009], 8, 0x5a4030)
      for (const [x, z] of [[0.0045, 0.0165], [0, 0.0195], [-0.004, 0.0155], [0.001, -0.0095]]) {
        const tip = [d * (0.0108 + x), 0.0006, 0.006 + z]
        limb(k, [[d * 0.0108, 0.0028, 0.006], [d * (0.0108 + x * 0.6), 0.0022, 0.006 + z * 0.6], tip], [0.0008, 0.00065, 0.00035], 6, 0x4a3426, { knob: 0 })
      }
    }
  })
  return m.done()
}

const POST = 0.36
function post() {
  const m = new Model(8)
  m.on(0, (k) => {
    const wood = (u, v, p) => {
      const grain = lumps(u * 60, p[1] * 14, 4)
      const moss = ease(0.55, 0.75, lumps(p[0] * 90, p[1] * 50, p[2] * 90)) * ease(POST * 0.5, 0, abs(p[1] - 0.05))
      return [mix(mix(0x514434, 0x8a7a62, grain), 0x52602a, moss), 'horn']
    }
    surf(
      k,
      (u, v) => {
        const a = u * tau, r = 0.043 * (1 + 0.07 * sin(a * 3 + 1) + 0.025 * sin(a * 17)) * (1 - 0.06 * v)
        // The sawn top has weathered to a shallow ragged crown.
        const y = v < 0.84 ? (v / 0.84) * (POST - 0.006) : POST - 0.006 + 0.006 * sin(((v - 0.84) / 0.16) * PI * 0.5)
        const w = v < 0.84 ? 1 : max(0.001, cos(((v - 0.84) / 0.16) * PI * 0.5))
        return [cos(a) * r * w, y + (v >= 0.84 ? 0.0016 * sin(a * 7) * w : 0), -sin(a) * r * w]
      },
      48,
      19,
      (u, v, p) => (v > 0.86 ? [mix(0x8a785c, 0x5c4c38, 0.5 + 0.5 * sin(hypot(p[0], p[2]) * 1400)), 'horn'] : wood(u, v, p)),
      { closed: true },
    )
  })
  return m.done()
}

export default {
  look: 'robin',
  thing: {
    kind: 'Bird',
    name: 'Robin',
    also: 'Erithacus rubecula',
    note: 'Country people called it robin redbreast or ruddock. It sings through the autumn when most birds are silent, and it was said to cover the unburied dead with leaves.',
  },
  r: 0.08,
  tall: 0.12,
  clear: 0.2,
  near: 8.5,
  chance: (hour, rain) => (rain > 0.6 ? 0 : [3, 2, 0][hour]),
  *build() {
    const made = yield* bird()
    yield
    return { bird: made, post: post() }
  },
  make(made, ctx) {
    const group = new T.Group()
    group.position.set(ctx.x, ctx.y, ctx.z)
    group.rotation.y = ctx.face
    const perched = ctx.rng() < 0.6
    const { mesh, bone } = skinned(made.bird)
    const creature = new T.Group()
    creature.add(mesh)
    const under = shade(perched ? 0.028 : 0.035, perched ? 0.035 : 0.045, 0.0008)
    creature.add(under)
    group.add(creature)
    if (perched) group.add(still(made.post), shade(0.1, 0.1))
    const top = perched ? POST : 0
    // Where it stands and which way it looks, within its own patch.
    const at = { x: 0, z: 0, a: 0.6 }, to = { x: 0, z: 0, a: 0.6 }, from = { ...at }
    let hop = 1, rest = 1 + ctx.rng() * 2, gaze = 0, tilt = 0, look = 1, puff = 0, puffAt = 4, bob = 0, flick = 0
    const self = {
      group,
      head: bone.head,
      bodies: [creature],
      centre: { x: 0, y: 0, z: 0 },
      face: ctx.face,
      doing: 'watching',
      step(t, dt, env) {
        // Toward Will, if it has been asked to sit for him.
        const toWill = Math.atan2(env.will.x - ctx.x, env.will.z - ctx.z) - group.rotation.y
        rest -= dt
        if (hop >= 1 && rest <= 0 && !env.calm) {
          Object.assign(from, at)
          const reach = perched ? 0.012 : 0.5
          const a = ctx.rng() * tau, d = perched ? reach * ctx.rng() : 0.05 + 0.06 * ctx.rng()
          let x = at.x + sin(a) * d, z = at.z + cos(a) * d
          const wx = ctx.x + x * cos(group.rotation.y) + z * sin(group.rotation.y)
          const wz = ctx.z - x * sin(group.rotation.y) + z * cos(group.rotation.y)
          if (hypot(x, z) > reach || (!perched && !ctx.free(wx, wz, 0.05))) {
            x = at.x * 0.4
            z = at.z * 0.4
          }
          to.x = x
          to.z = z
          to.a = perched ? at.a + (ctx.rng() - 0.5) * 2.2 : Math.atan2(x - at.x, z - at.z)
          hop = 0
          rest = 0.6 + ctx.rng() * 3
          if (ctx.rng() < 0.3) bob = 1
          if (ctx.rng() < 0.3) flick = 1
        }
        let high = 0
        if (hop < 1) {
          hop = min(1, hop + dt / 0.22)
          at.x = lerp(from.x, to.x, hop)
          at.z = lerp(from.z, to.z, hop)
          at.a = turnTo(from.a, to.a, abs(hop * PI))
          high = sin(PI * hop) * (perched ? 0.012 : 0.022)
        }
        if (env.calm) at.a = turnTo(at.a, toWill - 0.6, dt * 2.5)
        if (!perched) {
          const wx = ctx.x + at.x * cos(group.rotation.y) + at.z * sin(group.rotation.y)
          const wz = ctx.z - at.x * sin(group.rotation.y) + at.z * cos(group.rotation.y)
          creature.position.y = ctx.ground(wx, wz) - ctx.y
        } else creature.position.y = top
        creature.position.x = at.x
        creature.position.z = at.z
        creature.position.y += high
        under.position.y = 0.0008 - high
        creature.rotation.y = at.a
        // The head moves in quick jerks and holds still between them.
        look -= dt
        if (look <= 0) {
          gaze = (ctx.rng() - 0.5) * 2
          tilt = (ctx.rng() - 0.5) * 0.7
          look = 0.4 + ctx.rng() * 1.4
        }
        if (env.calm) {
          gaze = clamp(Math.atan2(sin(toWill - at.a), cos(toWill - at.a)), -1.15, 1.15)
          tilt = 0.28 * sin(t * 0.9)
        }
        const quick = 1 - Math.exp(-dt * 22)
        bone.head.rotation.y += (gaze - bone.head.rotation.y) * quick
        bone.head.rotation.z += (tilt - bone.head.rotation.z) * quick
        puffAt -= dt
        if (puffAt <= 0) puffAt = 6 + ctx.rng() * 7
        const full = env.calm ? 0.65 + 0.35 * sin(t * 1.3) : puffAt < 2 ? sin((puffAt / 2) * PI) : 0
        puff += (full - puff) * (1 - Math.exp(-dt * 6))
        bone.trunk.scale.set(1 + 0.1 * puff, 1 + 0.07 * puff, 1)
        bone.head.scale.setScalar(1 - 0.05 * puff)
        bob = max(0, bob - dt * 2.4)
        flick = max(0, flick - dt * 4)
        const b = sin(min(1, bob) * PI * 2) ** 2 * (bob > 0 ? 1 : 0)
        bone.trunk.rotation.x = 0.24 * b - 0.12 * puff
        bone.trunk.position.y = bone.trunk.rest.y - 0.006 * b + 0.0004 * sin(t * 9)
        bone.head.rotation.x = -0.18 * b
        bone.tail.rotation.x = -0.35 * sin(flick * PI) + 0.06 * sin(t * 1.1)
        for (const d of [-1, 1]) bone['wing' + d].rotation.set(0, d * 0.12 * sin(flick * PI), d * (0.2 * sin(flick * PI) + 0.05 * puff))
        this.doing = env.calm ? 'turning to look' : hop < 1 ? 'hopping' : puff > 0.4 ? 'puffing its breast' : b > 0.1 ? 'bobbing' : 'watching'
        placed(group, [at.x, creature.position.y + 0.06, at.z], this.centre)
        this.face = group.rotation.y + at.a + bone.head.rotation.y * 0.3
      },
    }
    return self
  },
}
