// A moth about a lantern: it circles, bumps the glass and goes round again.
import * as T from 'three'
import { Model, skinned, rod, ball, eye, limb, blade, pictureSteps, fromLine, chance, lumps, ease, clamp, lerp, mix, tau, V } from './kit.js'

const { sin, cos, PI, max, min, hypot, abs, atan2 } = Math

// The wings of the right side, seen from above, x out and z forward.
const fore = [[0.001, 0.0055], [0.008, 0.0095], [0.0165, 0.0105], [0.0212, 0.0088], [0.0195, 0.0035], [0.014, -0.0028], [0.006, -0.0025], [0.0012, -0.0005]]
const hind = [[0.001, 0.0015], [0.007, 0.0012], [0.0135, -0.0025], [0.0128, -0.0085], [0.0075, -0.0118], [0.0028, -0.0095], [0.001, -0.0045]]
// The same fore wing after the candle: the tip gone and the edge eaten in.
const burnt = [[0.001, 0.0055], [0.008, 0.0095], [0.0132, 0.0103], [0.0141, 0.0082], [0.0128, 0.0066], [0.0149, 0.0052], [0.0138, 0.0036], [0.0158, 0.0021], [0.0146, -0.0002], [0.014, -0.0028], [0.006, -0.0025], [0.0012, -0.0005]]
const BOX = [0, -0.013, 0.023, 0.012]

const DARK = new T.Color(0x34261a), PALE = new T.Color(0xe6dcc4)

// A soft brown and grey: wavy lines across, a dot, and a pale fringe.
// `singed` is the place where the flame has had it.
function* paint(edge, singed) {
  const rim = [...edge, edge[0]]
  return yield* pictureSteps(128, (u, v) => {
    const x = lerp(BOX[0], BOX[2], u), z = lerp(BOX[1], BOX[3], v)
    const grain = lumps(u * 60, v * 60, 3), cloud = lumps(u * 9, v * 9, 8)
    let c = mix(0x8a745a, 0xbdae92, cloud)
    for (const [at, wide, dark] of [[0.0055, 0.0008, 0.85], [0.0105, 0.0006, 0.6], [0.015, 0.001, 0.9], [0.0182, 0.0004, 0.5]]) {
      const wave = at + 0.0011 * sin(z * 1500) + 0.0004 * sin(z * 4100 + at * 900)
      c.lerp(DARK, dark * ease(wide, wide * 0.3, abs(hypot(x * 1.0, (z - 0.002) * 0.5) - wave)))
      c.lerp(PALE, 0.4 * ease(wide, wide * 0.3, abs(hypot(x, (z - 0.002) * 0.5) - wave - 0.0009)))
    }
    c.lerp(DARK, ease(0.0012, 0.0006, hypot(x - 0.0112, z - (z > 0 ? 0.0055 : -0.0045))))
    const d = fromLine(x, z, rim)
    c.lerp(mix(0xcdbd9c, 0x6a5640, step(sin(atan2(z, x) * 90))), ease(0.0016, 0.0008, d))
    if (singed) {
      const burn = min(...singed.map(([a, b]) => hypot(x - a, z - b))) + 0.0014 * (lumps(u * 24, v * 24, 6) - 0.5)
      c.lerp(new T.Color(0x6a3c16), 0.85 * ease(0.0058, 0.0028, burn))
      c.lerp(new T.Color(0x0b0705), ease(0.0036, 0.0015, burn))
    }
    c.multiplyScalar(0.82 + 0.36 * grain)
    c.convertLinearToSRGB()
    return [c.r * 255, c.g * 255, c.b * 255]
  })
}
const step = (v) => (v > 0 ? 1 : 0)

function body() {
  const m = new Model(60)
  m.on(0, (k) => {
    ball(k, [0, 0, 0.0035], [0.0024, 0.0022, 0.0033], 14, 10, 0x9a8668, { nap: 'fur' })
    ball(k, [0, 0.0002, 0.0075], [0.0017, 0.0015, 0.0016], 12, 8, 0x8a745a, { nap: 'fur' })
    rod(k, [[0, 0, 0.001], [0, -0.0005, -0.005], [0, -0.0012, -0.0105]], [0.0022, 0.002, 0.0006], 14, 16, (u, v) => [mix(0xa8967a, 0x6a563e, ease(0.3, 0.7, sin(v * 34))), 'fur'], {})
    for (const d of [-1, 1]) {
      eye(k, [d * 0.0013, 0.0004, 0.0083], 0.00075, 0x140c06, { n: 8 })
      // Combed feelers.
      const tip = [d * 0.0085, 0.0032, 0.0138]
      rod(k, [[d * 0.0007, 0.0014, 0.0086], [d * 0.0042, 0.0032, 0.0122], tip], 0.00018, 5, 10, 0x5a452e, { nap: 'horn' })
      for (let i = 1; i < 12; i++) {
        const f = i / 12, at = [d * (0.0007 + 0.0078 * f), 0.0014 + 0.0018 * min(1, f * 1.6), 0.0086 + 0.0052 * f ** 0.8]
        rod(k, [at, [at[0] + d * 0.0009, at[1], at[2] - 0.0006]], 0.00009, 3, 1, 0x7a6448, { nap: 'horn' })
      }
      for (let i = 0; i < 3; i++)
        limb(k, [[d * 0.0014, -0.0012, 0.0055 - i * 0.0017], [d * 0.004, -0.0028, 0.0064 - i * 0.0032], [d * 0.0048, -0.0055, 0.0052 - i * 0.0034]], [0.00035, 0.00025, 0.00012], 4, 0x6a563e, { knob: 0 })
    }
  })
  return m.done()
}

export default {
  look: 'moth',
  lamp: true,
  thing: {
    kind: 'Creature',
    name: 'Moth',
    also: 'Lepidoptera',
    note: 'Moths come to any flame after dark. The moth that burns itself at the candle was a common saying for someone who cannot keep away from what will hurt them.',
  },
  r: 0.035,
  tall: 0.03,
  clear: 0.1,
  near: 8.5,
  chance: (hour, rain) => (rain > 0.4 ? 0 : [0, 1.6, 3][hour]),
  *build() {
    const made = body()
    yield
    const wings = []
    for (const edge of [fore, hind, burnt]) {
      const map = yield* paint(edge, edge === burnt ? burnt.slice(2, 9) : null)
      wings.push({ geometry: blade(edge, edge === hind ? [0.001, -0.001] : [0.001, 0.003], BOX, { camber: 0.0007 }), map, material: new T.MeshPhongMaterial({ map, side: T.DoubleSide, shininess: 6, specular: 0x222222, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.06 }) })
    }
    return { body: made, wings }
  },
  make(made, ctx) {
    const group = new T.Group()
    const lamp = ctx.lamp
    group.position.set(lamp.x, lamp.y, lamp.z)
    const moth = new T.Group()
    moth.add(skinned(made.body).mesh)
    const wings = []
    for (const d of [-1, 1])
      [d > 0 ? made.wings[2] : made.wings[0], made.wings[1]].forEach((w, i) => {
        const hinge = new T.Group()
        hinge.position.set(d * 0.001, 0.0012 - i * 0.0004, 0.0035)
        const mesh = new T.Mesh(w.geometry, w.material)
        mesh.scale.x = d
        mesh.position.z = -0.0035
        hinge.add(mesh)
        moth.add(hinge)
        wings.push({ hinge, d, i })
      })
    group.add(moth)
    let around = ctx.rng() * tau, way = ctx.rng() < 0.5 ? -1 : 1
    const self = {
      group,
      bodies: [moth],
      centre: { x: lamp.x, y: lamp.y, z: lamp.z },
      face: 0,
      doing: 'circling the lantern',
      step(t, dt, env) {
        // Quick ragged rounds, or a slow beat in one place to be looked at.
        const cue = this.cue, speed = cue ? 0 : env.calm ? 0.12 : 2.4 + 1.6 * sin(t * 1.3) * sin(t * 0.47)
        around += way * speed * dt
        if (cue) around += Math.atan2(sin(cue.at - around), cos(cue.at - around)) * (1 - Math.exp(-dt * 6))
        const out = cue ? 0.15 + 0.012 * sin(t * 1.9) : env.calm ? 0.2 : 0.2 + 0.07 * sin(t * 2.3) + 0.03 * sin(t * 7.1)
        const high = env.calm ? 0.004 * sin(t * 3) : 0.06 * sin(t * 1.7) + 0.02 * sin(t * 5.3)
        moth.position.set(sin(around) * out, high, cos(around) * out)
        const heading = cue ? cue.at + 0.35 + 0.12 * sin(t * 1.3) : around + (way * PI) / 2
        moth.rotation.set(cue ? -0.95 + 0.06 * sin(t * 2.1) : env.calm ? -0.25 : -0.15 + 0.2 * sin(t * 4), heading, way * (env.calm ? 0 : -0.35), 'YXZ')
        const beat = env.calm ? 0.12 + 0.34 * sin(t * 8) : 0.15 + 0.95 * sin(t * 58)
        for (const w of wings) w.hinge.rotation.z = w.d * (beat - w.i * 0.08)
        this.doing = env.calm ? 'beating slowly by the glass' : 'circling the lantern'
        this.centre.x = lamp.x + moth.position.x
        this.centre.y = lamp.y + moth.position.y
        this.centre.z = lamp.z + moth.position.z
        this.face = heading
      },
    }
    return self
  },
}
