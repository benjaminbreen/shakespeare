// A toad: it sits, breathes at the throat, blinks and takes a slow step. The
// body is one skin from sculpt.js, worked at ten times its size.
import * as T from 'three'
import { Model, skinned, ball, rod, eye, shade, mix, chance, lumps, ease, clamp, lerp, wander, placed, tau, V } from './kit.js'
import { field, surfaceSteps, thin, finishSkin } from '../sculpt.js'

const { sin, cos, PI, max, min, hypot, abs, floor } = Math

const TEN = 0.1 // metres for each unit the shapes are drawn in
const BONES = ['body', 'throat', 'armL', 'armR', 'legL', 'legR']
const PIVOTS = [[0, 0.22, 0], [0, 0.18, 0.3], [0.2, 0.2, 0.16], [-0.2, 0.2, 0.16], [0.18, 0.17, -0.24], [-0.18, 0.17, -0.24]]

const ell = (c, r, bone, tag, rot) => ({ type: 'ell', c, r, bone, tag, rot })
const cone = (a, b, ra, rb, bone, tag, k) => ({ type: 'cone', a, b, ra, rb, bone, tag, k })

// Facing +z, sitting with its front held up on straight arms.
function shapes() {
  const s = [
    ell([0, 0.235, -0.09], [0.24, 0.17, 0.29], 0, 'back', [-0.2, 0, 0]),
    ell([0, 0.245, 0.1], [0.21, 0.145, 0.2], 0, 'back', [-0.3, 0, 0]),
    // The wide flat head and blunt snout.
    ell([0, 0.3, 0.27], [0.185, 0.095, 0.15], 0, 'back', [-0.12, 0, 0]),
    ell([0, 0.285, 0.37], [0.11, 0.065, 0.075], 0, 'back'),
    ell([0, 0.225, 0.29], [0.15, 0.075, 0.12], 1, 'throat', [-0.2, 0, 0]),
  ]
  for (const d of [-1, 1]) {
    // The mounds the eyes sit in, and the gland behind each.
    s.push(ell([d * 0.12, 0.368, 0.265], [0.07, 0.052, 0.072], 0, 'back'))
    s.push(ell([d * 0.14, 0.352, 0.13], [0.052, 0.042, 0.1], 0, 'gland', [-0.15, d * 0.3, 0]))
    const arm = d > 0 ? 2 : 3, leg = d > 0 ? 4 : 5
    s.push(cone([d * 0.15, 0.21, 0.17], [d * 0.29, 0.12, 0.17], 0.065, 0.045, arm, 'limb', 0.026))
    s.push(cone([d * 0.29, 0.12, 0.17], [d * 0.25, 0.03, 0.3], 0.045, 0.026, arm, 'limb', 0.02))
    for (const [x, z] of [[-0.07, 0.11], [-0.01, 0.135], [0.05, 0.11], [0.085, 0.05]])
      s.push(cone([d * 0.25, 0.028, 0.3], [d * (0.25 + x), 0.012, 0.3 + z], 0.022, 0.011, arm, 'toe', 0.01))
    // The hind legs, folded close: thigh forward, shin back, long foot out.
    s.push(cone([d * 0.15, 0.19, -0.27], [d * 0.34, 0.14, -0.03], 0.098, 0.062, leg, 'limb', 0.03))
    s.push(cone([d * 0.34, 0.14, -0.04], [d * 0.27, 0.07, -0.34], 0.062, 0.036, leg, 'limb', 0.022))
    s.push(cone([d * 0.27, 0.06, -0.34], [d * 0.36, 0.022, -0.16], 0.036, 0.028, leg, 'limb', 0.018))
    for (const [x, z] of [[-0.02, 0.19], [0.05, 0.18], [0.11, 0.13], [0.14, 0.05]])
      s.push(cone([d * 0.36, 0.022, -0.16], [d * (0.36 + x), 0.01, -0.16 + z], 0.022, 0.01, leg, 'toe', 0.01))
  }
  return s
}

// Warts set on the skin of the back, the flanks and the thighs, found by
// going in from outside until the body is met.
function warts(f, list) {
  const rows = []
  for (let i = 0; i < 170; i++) {
    const a = chance(i) * tau, z = lerp(-0.34, 0.2, chance(i + 300))
    const up = lerp(-0.1, 1, chance(i + 600))
    const out = V(cos(a) * (1 - up * 0.6), up, sin(a) * 0.3).normalize()
    const from = V(0, 0.22, z).addScaledVector(out, 0.7)
    const p = f.cast(from.x, from.y, from.z, -out.x, -out.y, -out.z, 0.9)
    if (p[1] < 0.08) continue
    const near = f.nearest(...p)[0]?.s
    if (!near || near.tag === 'toe') continue
    const big = chance(i + 900) ** 2
    const r = 0.013 + 0.02 * big
    const sunk = p.map((v, j) => v - out.getComponent(j) * r * 0.35)
    rows.push(sunk.concat(r))
    list.push({ type: 'ell', c: sunk, r: [r, r, r], bone: near.bone, tag: 'wart', k: 0.007 })
  }
  return rows
}

const olive = 0x6a5a30, umber = 0x3e3018, sand = 0x9a8450, cream = 0xc8b88a
function colour(p, n, tag, bumps) {
  const [x, y, z] = p
  const big = lumps(x * 9, y * 9, z * 9), fine = lumps(x * 45, y * 45, z * 45)
  const c = mix(olive, umber, ease(0.45, 0.75, big))
  c.lerp(new T.Color(sand), ease(0.55, 0.8, lumps(x * 17 + 5, y * 17, z * 17)) * 0.8)
  // Each wart is dark round its foot and pale or rusty on top.
  for (const [wx, wy, wz, r] of bumps) {
    const d = hypot(x - wx, y - wy, z - wz) / r
    if (d > 1.7) continue
    c.lerp(new T.Color(umber), ease(1.7, 1.25, d) * ease(0.85, 1.15, d) * 0.7)
    c.lerp(mix(0x8a5a28, 0xb09458, chance(r * 9000)), ease(1.1, 0.6, d) * 0.8)
  }
  // The belly and throat are pale and speckled.
  const under = ease(0.05, -0.55, n[1]) * ease(0.22, 0.14, y - 0.06 * ease(0.15, 0.35, z)) + (tag === 'throat' ? ease(0.3, 0.2, y) : 0)
  c.lerp(mix(cream, 0x6a5a3a, ease(0.6, 0.78, fine) * 0.8), clamp(under))
  if (tag === 'toe') c.lerp(new T.Color(0x8a6a40), 0.5)
  // A dark line from the snout through the eye and under the gland.
  const line = abs(y - (0.318 - 0.1 * (z - 0.28) * (z > 0.28 ? 1 : -0.6)))
  if (abs(x) > 0.06 && z > 0.02) c.lerp(new T.Color(0x241a0c), ease(0.028, 0.01, line))
  // The wide mouth.
  const mouth = abs(y - (0.262 + 0.2 * (0.36 - z) * (z < 0.36 ? -0.35 : 0)))
  if (z > 0.2) c.lerp(new T.Color(0x20140a), ease(0.012, 0.004, mouth))
  return c.multiplyScalar(0.82 + 0.36 * fine)
}

export default {
  look: 'toad',
  thing: {
    kind: 'Creature',
    name: 'Toad',
    also: 'Bufo bufo',
    note: 'Out after dark and in the wet. It was commonly held that a toad was venomous, and that an old one carried in its head a stone that was proof against poison.',
  },
  r: 0.06,
  tall: 0.05,
  clear: 0.25,
  near: 8.5,
  chance: (hour, rain) => (rain > 0.25 ? 4 : [0, 1.5, 2.2][hour]),
  *build() {
    const list = shapes()
    const plain = field(list.map((q) => ({ ...q })), 0.02)
    const bumps = warts(plain, list)
    yield
    const body = field(list, 0.02)
    const fine = yield* surfaceSteps(body, 0.0215)
    // Join the points where the skin is smooth, keeping them on the warts.
    const less = yield* thin({ pos: Array.from(fine.pos), index: fine.index }, 6200, { longest: 0.07, pauses: 6 })
    const skin = yield* finishSkin(body, less.pos, less.index, 8)
    yield
    const m = new Model(60)
    BONES.forEach((name, i) => i && m.bone(name, PIVOTS[i].map((v) => v * TEN), name === 'throat' ? 'root' : 'root'))
    m.bones[0][1] = [0, 0, 0]
    const id = BONES.map((name) => (name === 'body' ? 0 : m.index(name)))
    const k = m.skin
    for (let i = 0; i < skin.count; i++) {
      const p = [0, 1, 2].map((j) => skin.pos[i * 3 + j]), n = [0, 1, 2].map((j) => skin.norm[i * 3 + j])
      const c = colour(p, n, skin.tags[i], bumps).multiplyScalar(0.55 + 0.45 * skin.ao[i])
      const at = p.map((v) => v * TEN)
      k.point(at, n, c, undefined, at.map((v) => v * 90), 'wart', [0, 0, 0], 0, 0)
      m.ties[i] = [0, 1, 2, 3].filter((j) => skin.weights[i * 4 + j] > 0).map((j) => [id[skin.bones[i * 4 + j]], skin.weights[i * 4 + j]])
      if (i % 1500 === 1499) yield
    }
    k.index.push(...skin.index)
    // Eyes: gold round a level black slit, with lids that come down.
    const lids = [-1, 1].map((d) => m.bone('lid' + d, [d * 0.0138, 0.0392, 0.0272]))
    for (const [i, d] of [-1, 1].entries()) {
      const c = [d * 0.0138, 0.0392, 0.0272], R = 0.0055
      const out = V(d * 0.82, 0.35, 0.45).normalize()
      const fwd = V(0, 0, 1).addScaledVector(out, -out.z).normalize(), up = V().crossVectors(fwd, out).multiplyScalar(d < 0 ? -1 : 1).normalize()
      m.on(0, (k) =>
        ball(k, c, [R, R, R], 22, 16, (u, v, p) => {
          const q = V(p[0] - c[0], p[1] - c[1], p[2] - c[2]).normalize()
          const x = q.dot(fwd), y = q.dot(up), front = q.dot(out)
          if (front > 0.55 && hypot(x / 0.56, y / 0.26) < 1) return [0x070503, 'eye']
          if (front > 0.45 && hypot(x, y) < 0.78) return [mix(0xd8941c, 0xf0c848, lumps(p[0] * 2400, p[1] * 2400, p[2] * 2400)).multiplyScalar(1 - 0.5 * ease(0.62, 0.78, hypot(x, y))), 'eye']
          return [0x2a2010, 'eye']
        }),
      )
      m.on(0, (k) => {
        const g = V(...c).addScaledVector(out, R * 0.95).addScaledVector(up, R * 0.28).addScaledVector(fwd, R * 0.22)
        ball(k, g.toArray(), [R * 0.1, R * 0.1, R * 0.1], 8, 5, 0xf4f7ff, { nap: 'eye' })
      })
      // The upper lid rests rolled back above the eye.
      m.on(lids[i], (k) => ball(k, c, [R * 1.09, R * 1.09, R * 1.09], 14, 10, (u, v, p) => [mix(olive, umber, lumps(p[0] * 900, p[1] * 900, p[2] * 900)), 'wart'], { shape: (q) => (q[1] > 0.66 ? 1 : 0.86) }))
      m.on(0, (k) => ball(k, [d * 0.0042, 0.0318, 0.0436], [0.0009, 0.0007, 0.0009], 6, 4, 0x140e06, { nap: 'wet' }))
    }
    return m.done()
  },
  make(made, ctx) {
    const group = new T.Group()
    group.position.set(ctx.x, ctx.y, ctx.z)
    const { mesh, bone } = skinned(made)
    const creature = new T.Group()
    creature.add(mesh, shade(0.045, 0.055, 0.0006))
    group.add(creature)
    const w = wander(ctx, 0.3, { turn: 0.9, rest: [5, 14] })
    let blink = 1 + ctx.rng() * 3, gulp = 0
    const self = {
      group,
      bodies: [creature],
      centre: { x: 0, y: 0, z: 0 },
      face: ctx.face,
      doing: 'sitting',
      step(t, dt, env) {
        w.go(dt, env.calm ? 0 : 0.014)
        // A step is a slow lurch with the body lifted and set down.
        const stride = (w.step / 0.022) * PI
        const on = w.moving ? 1 : 0
        const hop = abs(sin(stride)) * on
        creature.position.set(w.x, w.y + 0.0035 * hop, w.z)
        creature.rotation.set(-0.04 * hop, w.a, 0.05 * sin(stride) * on, 'YXZ')
        for (const [name, q] of [['armL', 0], ['armR', PI], ['legL', PI], ['legR', 0]]) {
          bone[name].rotation.x = on * 0.3 * sin(stride + q)
          bone[name].position.y = bone[name].rest.y + on * 0.0025 * max(0, cos(stride + q))
        }
        // The throat beats quickly, and now and then fills.
        gulp = max(0, gulp - dt)
        if (ctx.rng() < dt * 0.08) gulp = 0.7
        const beat = max(0, sin(t * (env.calm ? 6 : 8))) * 0.5 + sin((gulp / 0.7) * PI)
        bone.throat.scale.set(1 + 0.05 * beat, 1 + 0.17 * beat, 1 + 0.05 * beat)
        bone.throat.position.y = bone.throat.rest.y - 0.0009 * beat
        blink -= dt
        if (blink < -0.45) blink = env.calm ? 1.6 + ctx.rng() : 3 + ctx.rng() * 5
        const shut = this.cue ? this.cue.shut : blink < 0 ? sin(clamp(-blink / 0.45) * PI) : 0
        for (const d of [-1, 1]) {
          bone['lid' + d].rotation.z = -d * 1.05 * shut
          bone['lid' + d].position.y = bone['lid' + d].rest.y - 0.0014 * shut
        }
        this.doing = shut > 0.3 ? 'blinking' : on ? 'taking a step' : gulp > 0 ? 'swallowing' : 'breathing'
        placed(group, [w.x, w.y + 0.026, w.z], this.centre)
        this.face = w.a
      },
    }
    return self
  },
}
