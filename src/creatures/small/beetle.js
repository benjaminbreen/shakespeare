// A dor beetle walking: black with a blue sheen, grooved wing cases that it
// lifts now and then.
import * as T from 'three'
import { Model, blade, pictureSteps, fromLine, skinned, surf, rod, ball, limb, shade, mix, chance, lumps, ease, clamp, lerp, wander, placed, tau } from './kit.js'

const { sin, cos, PI, max, min, hypot, abs } = Math

const BIG = 1.3 // drawn larger than life
const black = 0x0c0d18, violet = 0x25205a
const at = (p) => p.map((v) => v * BIG)

// Half the breadth and the height of the back along the wing cases, rear to front.
const shell = (v) => ({
  z: lerp(-0.0125, 0.0022, v),
  w: 0.0072 * sin(PI * clamp(0.1 + 0.6 * v ** 0.75, 0, 0.62)) ** 0.8 * ease(-0.06, 0.12, v),
  h: 0.0062 * sin(PI * clamp(0.1 + 0.54 * v ** 0.8, 0, 0.6)) ** 0.7 * ease(-0.08, 0.16, v),
})

function* beetle() {
  const m = new Model(40)
  const cases = [-1, 1].map((d) => m.bone('case' + d, at([d * 0.0008, 0.0095, 0.0015])))
  const head = m.bone('head', at([0, 0.0058, 0.0085]))
  for (const [i, bone] of cases.entries()) {
    yield
    const d = i ? 1 : -1
    m.on(bone, (k) => {
      surf(
        k,
        (u, v) => {
          const { z, w, h } = shell(v)
          const a = u * 1.85
          // Seven fine grooves run the length of each case.
          const groove = 1 - 0.035 * cos(u * PI * 10) ** 8 * ease(1, 0.8, v)
          return at([d * (0.00015 + w * sin(a) * groove), 0.0042 + h * cos(a) * groove, z])
        },
        32,
        16,
        (u, v) => [mix(black, violet, ease(0.72, 1, u)).multiplyScalar(1 - 0.6 * cos(u * PI * 10) ** 10), 'bare'],
        { closed: false },
      )
    })
  }
  yield
  m.on(0, (k) => {
    // The body under the cases, with the brown wings folded on it.
    ball(k, at([0, 0.0046, -0.0048]), at([0.0058, 0.0032, 0.0068]), 16, 10, violet)
    ball(k, at([0, 0.0068, -0.0052]), at([0.0042, 0.0016, 0.0058]), 10, 6, 0x3a1e0c)
    // The broad collar behind the head.
    ball(k, at([0, 0.0064, 0.0048]), at([0.0068, 0.0042, 0.0037]), 24, 14, (u, v, p) => mix(black, violet, ease(0.0062 * BIG, 0.0042 * BIG, p[1])))
  })
  yield
  m.on(head, (k) => {
    ball(k, at([0, 0.0055, 0.0092]), at([0.0032, 0.0019, 0.0024]), 14, 10, black)
    // The flat shield over the mouth, and the jaws beyond it.
    ball(k, at([0, 0.0052, 0.0112]), at([0.0021, 0.0008, 0.0016]), 10, 6, black)
    for (const d of [-1, 1]) {
      ball(k, at([d * 0.0029, 0.0058, 0.0094]), at([0.0009, 0.00085, 0.0009]), 8, 5, 0x1a120c, { nap: 'eye' })
      limb(k, [at([d * 0.0012, 0.0047, 0.0114]), at([d * 0.002, 0.0045, 0.0128]), at([d * 0.0006, 0.0044, 0.0136])], [0.00065 * BIG, 0.0004 * BIG, 0.00012], 7, 0x140e0c)
      // Feelers ending in three little leaves.
      const tip = [d * 0.0057, 0.0062, 0.0128]
      limb(k, [at([d * 0.0022, 0.0052, 0.0108]), at([d * 0.0044, 0.0064, 0.0118]), at(tip)], [0.0003, 0.00026, 0.00026], 5, 0x2a1408)
      for (let i = 0; i < 3; i++) ball(k, at([tip[0] + d * 0.0005 + d * 0.00015 * i, tip[1] + 0.00012 * i, tip[2] + 0.0001 + 0.00052 * i]), at([0.0009, 0.00022, 0.00026]), 6, 4, 0x7a3c10, { rot: [0, d * -0.3 * (i - 1), 0] })
    }
  })
  const legs = []
  for (const d of [-1, 1]) {
    yield
    for (const [i, hip, knee, ankle, foot] of [
      [0, [0.0036, 0.0036, 0.0056], [0.0082, 0.005, 0.0086], [0.0098, 0.0022, 0.0118], [0.0104, 0.0004, 0.0146]],
      [1, [0.0044, 0.0032, 0.0012], [0.0104, 0.0052, 0.0018], [0.0128, 0.0022, 0], [0.0148, 0.0004, -0.0016]],
      [2, [0.004, 0.0032, -0.003], [0.0092, 0.0054, -0.0078], [0.0104, 0.0024, -0.0126], [0.0114, 0.0004, -0.0158]],
    ]) {
      const s = (p) => at([p[0] * d, p[1], p[2]])
      const name = `leg${d}${i}`
      m.bone(name, s(hip))
      legs.push({ name, d, i })
      m.on(name, (k) => {
        limb(k, [s(hip), s(knee), s(ankle)], [0.0012 * BIG, 0.00095 * BIG, 0.0007 * BIG], 6, black)
        limb(k, [s(ankle), s([lerp(ankle[0], foot[0], 0.55), 0.0006, lerp(ankle[2], foot[2], 0.55)]), s(foot)], [0.00045 * BIG, 0.0003 * BIG, 0.00018 * BIG], 5, 0x22160e)
        // Teeth along the shin, for digging, and the two claws.
        for (let j = 1; j <= 3; j++) {
          const p = knee.map((v, a) => lerp(v, ankle[a], j / 3.4))
          rod(k, [s(p), s([p[0] + 0.0015, p[1] + 0.0002, p[2] + (i ? -0.0006 : 0.0006)])], [0.0004 * BIG, 0.00005], 4, 1, black)
        }
        for (const c of [-1, 1]) rod(k, [s(foot), s([foot[0] + 0.0008, 0.0002, foot[2] + c * 0.0007])], [0.00018, 0.00004], 3, 1, 0x22160e)
      })
    }
  }
  return { ...m.done(), legs }
}

// Brown glass, with a few strong veins that fork.
function* wingPicture() {
  const veins = [[[0, 0.8], [0.3, 0.92], [0.72, 0.84], [0.98, 0.45]], [[0, 0.78], [0.35, 0.72], [0.7, 0.5], [0.86, 0.14]], [[0.2, 0.75], [0.45, 0.45], [0.56, 0.12]], [[0.05, 0.75], [0.24, 0.45], [0.3, 0.22]], [[0.52, 0.86], [0.7, 0.66], [0.94, 0.4]]]
  return yield* pictureSteps(96, (u, v) => {
    const d = min(...veins.map((p) => fromLine(u, v, p))), k = ease(0.024, 0.008, d)
    return [150 - 84 * k, 104 - 62 * k, 58 - 34 * k, 86 + 130 * k + 24 * lumps(u * 9, v * 9, 2)]
  })
}

export default {
  look: 'beetle',
  thing: {
    kind: 'Creature',
    name: 'Dor beetle',
    also: 'Geotrupes',
    note: 'A heavy black beetle with a blue shine that buries dung to lay its eggs in. At dusk it flies with a loud drone. Dor was already an English name for it.',
  },
  r: 0.03,
  tall: 0.025,
  clear: 0.3,
  near: 8.5,
  chance: (hour, rain) => (rain > 0.4 ? 0 : [1.2, 2.6, 0.6][hour]),
  *build() {
    const made = yield* beetle()
    yield
    const wing = blade([[0.0006, 0], [0.008, 0.0024], [0.019, 0.0004], [0.0262, -0.0065], [0.022, -0.0122], [0.011, -0.0098], [0.002, -0.0042]].map(([x, z]) => [x * BIG, z * BIG]), [0.0008, 0], [0, -0.013 * BIG, 0.027 * BIG, 0.003 * BIG], { camber: 0.0014 })
    const map = yield* wingPicture()
    return { beetle: made, wing, map, glass: new T.MeshPhongMaterial({ map, transparent: true, depthWrite: false, side: T.DoubleSide, specular: 0xb89a70, shininess: 60 }), sheen: new T.MeshPhongMaterial({ vertexColors: true, side: T.DoubleSide, specular: 0x46549a, shininess: 34, emissive: 0x030308 }) }
  },
  make(made, ctx) {
    const group = new T.Group()
    group.position.set(ctx.x, ctx.y, ctx.z)
    const { mesh, bone } = skinned(made.beetle, made.sheen)
    const creature = new T.Group()
    const under = shade(0.016, 0.022, 0.0005)
    creature.add(mesh, under)
    const wings = [-1, 1].map((d) => {
      const hinge = new T.Group(), w = new T.Mesh(made.wing, made.glass)
      hinge.position.set(...at([d * 0.0016, 0.0088, 0.0012]))
      w.scale.x = d
      hinge.add(w)
      hinge.visible = false
      creature.add(hinge)
      return { hinge, d }
    })
    group.add(creature)
    const w = wander(ctx, 0.35, { turn: 2, rest: [0.8, 4] })
    let lift = 0, next = 3 + ctx.rng() * 5
    const self = {
      group,
      bodies: [creature],
      centre: { x: 0, y: 0, z: 0 },
      face: ctx.face,
      doing: 'walking',
      step(t, dt, env) {
        // It lifts its wing cases only when it has stopped.
        if (t > next) {
          lift = 2.2
          next = t + (env.calm ? 4 : 8) + ctx.rng() * 7
        }
        const cue = this.cue
        lift = max(0, lift - dt)
        const open = cue ? cue.open || 0 : lift ? ease(2.2, 1.7, lift) * ease(0, 0.6, lift) : 0
        w.go(dt, cue ? (cue.walk ? 0.016 : 0) : open || env.calm ? 0 : 0.016)
        // Up off the ground, when it is to be seen to fly.
        const up = cue?.up || 0, sway = up * 0.1
        creature.position.set(w.x + 0.004 * up * sin(t * 1.9), w.y + 0.055 * up + 0.004 * up * sin(t * 2.7), w.z)
        creature.rotation.x = -0.35 * up
        creature.rotation.z = sway * sin(t * 2.3)
        under.position.y = 0.0005 - 0.05 * up
        for (const { hinge, d } of wings) {
          hinge.visible = open > 0.2
          // Unfolded from behind, then beating too fast to follow.
          const out = ease(0.2, 0.95, open), beat = ease(0.7, 1, open)
          hinge.scale.setScalar(0.45 + 0.55 * out)
          hinge.rotation.set(0.12 * out, d * 1.25 * (1 - out), d * (0.25 + beat * 0.62 * sin(t * 61 + d * 0.3)), 'YXZ')
        }
        creature.rotation.y = w.a
        const buzz = open > 0.8 ? 0.02 * sin(t * 50) : 0
        for (const d of [-1, 1]) bone['case' + d].rotation.set(-0.3 * open, -d * 0.25 * open, -d * (0.55 * open + buzz))
        bone.head.rotation.y = 0.12 * sin(t * 2.3) + (env.calm ? 0.2 * sin(t * 0.8) : 0)
        // Three feet down and three moving.
        const phase = w.step / 0.0095
        for (const leg of made.beetle.legs) {
          const q = phase * PI + ((leg.i + (leg.d > 0 ? 1 : 0)) % 2) * PI
          const on = w.moving ? 1 : 0
          bone[leg.name].rotation.y = -leg.d * 0.26 * sin(q) * on
          bone[leg.name].rotation.z = leg.d * 0.2 * max(0, cos(q)) * on + (env.calm && leg.i === 0 ? leg.d * 0.2 * max(0, sin(t * 2 + leg.d)) : 0)
        }
        this.doing = open > 0.3 ? 'lifting its wing cases' : w.moving ? 'walking' : env.calm ? 'feeling about' : 'stopped'
        placed(group, [w.x, w.y + 0.008, w.z], this.centre)
        this.face = w.a
      },
    }
    return self
  },
}
