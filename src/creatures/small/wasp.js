// A wasp at a windfall apple, working round the hole eaten in it.
import * as T from 'three'
import { Model, skinned, still, surf, rod, ball, eye, limb, leaf, blade, pictureSteps, shade, mix, chance, lumps, fromLine, ease, clamp, lerp, placed, tau, V } from './kit.js'

const { sin, cos, PI, max, min, hypot, abs, acos, atan2 } = Math

const BIG = 1.4 // the wasp is drawn larger than life
const R = 0.033 // the apple
const AT = [0, 0.03, 0]
const HOLE = V(0, 0.66, 0.75).normalize()

// How far the apple's skin is from its middle in a direction: a little flat,
// dimpled at stalk and eye, and eaten away about the hole.
function reach(d) {
  const top = Math.acos(clamp(d.y, -1, 1))
  let r = R * (1 + 0.04 * sin(atan2(d.z, d.x) * 5) * sin(top) - 0.16 * Math.exp(-((top / 0.33) ** 2)) - 0.1 * Math.exp(-(((PI - top) / 0.3) ** 2)) + 0.03 * sin(top))
  const a = acos(clamp(d.dot(HOLE), -1, 1))
  const ragged = 0.34 + 0.11 * (lumps(d.x * 7, d.y * 7, d.z * 7) - 0.5) * 2
  if (a < ragged) r -= R * 0.3 * (1 - (a / ragged) ** 2) ** 0.6 * (1 + 0.25 * (lumps(d.x * 17, d.y * 17, d.z * 17) - 0.5))
  return { r, hole: a / ragged }
}

function* apple() {
  const m = new Model(14)
  const P = V()
  m.on(0, (k) => {
    // The grid's pole is turned to the hole, so that its edge is finely cut.
    const q = new T.Quaternion().setFromUnitVectors(V(0, 0, 1), HOLE)
    surf(
      k,
      (u, v) => {
        const a = PI * v ** 1.35, b = u * tau
        P.set(sin(a) * cos(b), sin(a) * sin(b), cos(a)).applyQuaternion(q)
        return P.multiplyScalar(reach(P).r).add(V(...AT)).toArray()
      },
      40,
      30,
      (u, v, p) => {
        const d = V(p[0] - AT[0], p[1] - AT[1], p[2] - AT[2]).normalize()
        const { hole } = reach(d)
        if (hole < 0.9) {
          // Brown in the depth, the flesh yellowing towards the broken skin.
          const fresh = ease(0.45, 0.95, hole + 0.7 * (lumps(p[0] * 420, p[1] * 420, p[2] * 420) - 0.5))
          const flesh = mix(0x3c1e06, 0xc89444, fresh).lerp(new T.Color(0x7a4a14), ease(0.55, 0.75, lumps(p[0] * 1100, p[1] * 1100, p[2] * 1100)) * 0.8)
          return [flesh, 'slime']
        }
        if (hole < 1.13) return [0x6a3c10, 'bare']
        const flush = ease(0.35, 0.7, lumps(d.x * 2.2 + 3, d.y * 2.2, d.z * 2.2))
        const streak = lumps(atan2(d.z, d.x) * 14, d.y * 2, 5)
        const c = mix(0x928638, 0x7a2616, flush * (0.55 + 0.75 * streak))
        if (chance(Math.round(p[0] * 2600) * 7 + Math.round(p[1] * 2600) * 13 + Math.round(p[2] * 2600)) > 0.965) c.lerp(new T.Color(0xe8d8a0), 0.55)
        // Russet about the stalk and a bruise from the fall.
        c.lerp(new T.Color(0x8a6a34), ease(0.9, 0.99, d.y))
        c.lerp(new T.Color(0x5a3418), ease(0.82, 0.97, -d.x * 0.9 + d.z * 0.3 + 0.2 * lumps(p[0] * 300, p[1] * 300, p[2] * 300)) * 0.8)
        return [c, 'horn']
      },
      { closed: true },
    )
  })
  yield
  m.on(0, (k) => {
    rod(k, [[0, AT[1] + R * 0.8, 0], [0.001, AT[1] + R * 1.04, -0.002], [0.005, AT[1] + R * 1.24, -0.005]], [0.0013, 0.0009, 0.0011], 7, 8, 0x4a3418, { nap: 'horn' })
    leaf(k, [-0.01, 0.002, -0.022], [-0.085, 0.006, -0.05], 0.036, 0x7a6a24, { cup: 0.15, vein: 0xb8a050, n: 12, m: 8 })
  })
  return m.done()
}

const yellow = 0xf4c418, black = 0x120e08
const s = (p) => p.map((v) => v * BIG)

// Stands with its feet at y = 0, head to +z.
function* wasp() {
  const m = new Model(30)
  const abdomen = m.bone('abdomen', s([0, 0.0042, -0.0012]))
  const head = m.bone('head', s([0, 0.0046, 0.0046]))
  m.on(abdomen, (k) => {
    rod(k, [s([0, 0.0044, 0.0004]), s([0, 0.0042, -0.0012]), s([0, 0.004, -0.0022])], 0.00055 * BIG, 10, 4, black, { nap: 'horn' })
    // Six rings, each with its black band broken by a point and two dots.
    rod(
      k,
      [s([0, 0.004, -0.0022]), s([0, 0.0044, -0.0046]), s([0, 0.0038, -0.0076]), s([0, 0.0022, -0.0102]), s([0, 0.0012, -0.0112])],
      [0.0009, 0.0024, 0.0028, 0.0027, 0.0022, 0.0013, 0.0002].map((r) => r * BIG),
      22,
      38,
      (u, v) => {
        const ring = v * 6, f = ring % 1
        const side = abs(((u + 0.5) % 1) - 0.5) * 2 // 0 on the back, 1 beneath
        const point = 0.34 * max(0, 1 - side * 4.5) + 0.2 * max(0, 1 - abs(side - 0.36) * 9)
        const dark = f < 0.3 + point || v < 0.1
        return [dark ? black : mix(yellow, 0xd89a10, f * 0.6), 'horn']
      },
    )
    rod(k, [s([0, 0.0012, -0.0112]), s([0, 0.0005, -0.0122])], [0.00018, 0.00002], 5, 2, black)
  })
  yield
  m.on(0, (k) => {
    ball(k, s([0, 0.0047, 0.0022]), s([0.0022, 0.0021, 0.0028]), 18, 14, (u, v, p) => {
      const x = abs(p[0]) / BIG, y = p[1] / BIG, z = p[2] / BIG
      // Two yellow stripes on the back and patches on the sides.
      const mark = (y > 0.0058 && x > 0.0009 && x < 0.0014) || hypot((z - 0.0006) * 1.4, y - 0.0046) < 0.00065 && x > 0.0012 || (z < 0.0005 && y > 0.0059 && x < 0.0012)
      return [mark ? yellow : black, mark ? 'horn' : 'fur']
    })
  })
  yield
  m.on(head, (k) => {
    ball(k, s([0, 0.0046, 0.0058]), s([0.0021, 0.0019, 0.0013]), 22, 18, (u, v, p) => {
      const x = p[0] / BIG, y = p[1] / BIG, z = p[2] / BIG
      // A yellow face with a black anchor down it.
      const face = z > 0.0062 && y < 0.0058 && !(abs(x) < 0.00022 && y > 0.0041) && !(hypot(x, (y - 0.0042) * 1.6) < 0.0005)
      return [face ? yellow : black, face ? 'horn' : 'fur']
    })
    for (const d of [-1, 1]) {
      ball(k, s([d * 0.00172, 0.0048, 0.0059]), s([0.00072, 0.00145, 0.00092]), 10, 8, 0x0e0806, { nap: 'eye' })
      ball(k, s([d * 0.00232, 0.0054, 0.0063]), [0.00022, 0.0003, 0.00022], 6, 4, 0xdfe8ff, { nap: 'eye' })
      limb(k, [s([d * 0.0006, 0.0054, 0.007]), s([d * 0.0014, 0.0068, 0.0084]), s([d * 0.0026, 0.0064, 0.0106]), s([d * 0.0032, 0.005, 0.012])], [0.00026, 0.0003, 0.00026, 0.0002].map((r) => r * BIG), 6, black, { knob: 1.1 })
      // Jaws.
      rod(k, [s([d * 0.0009, 0.0033, 0.0066]), s([d * 0.0007, 0.0027, 0.0073]), s([d * 0.0001, 0.0028, 0.0074])], [0.0004 * BIG, 0.0003 * BIG, 0.0001], 6, 4, 0xc89414)
    }
  })
  const legs = []
  for (const d of [-1, 1]) {
    yield
    for (const [i, hip, knee, ankle, foot] of [
      [0, [0.0012, 0.0034, 0.0036], [0.0042, 0.0045, 0.0058], [0.005, 0.0017, 0.0072], [0.0056, 0.0001, 0.0092]],
      [1, [0.0014, 0.0032, 0.0022], [0.0052, 0.0047, 0.0022], [0.0064, 0.0016, 0.0014], [0.0078, 0.0001, 0.0008]],
      [2, [0.0012, 0.0032, 0.001], [0.0046, 0.0048, -0.0028], [0.0058, 0.0018, -0.0058], [0.0066, 0.0001, -0.0086]],
    ]) {
      const q = (p) => s([p[0] * d, p[1], p[2]])
      const name = `leg${d}${i}`
      m.bone(name, q(hip))
      legs.push({ name, d, i })
      m.on(name, (k) => {
        limb(k, [q(hip), q(knee)], [0.00055, 0.00036].map((r) => r * BIG), 6, (f) => (f < 0.55 ? black : 0xd89c14))
        limb(k, [q(knee), q(ankle), q(foot)], [0.00034, 0.00024, 0.00013].map((r) => r * BIG), 6, 0xe0a818, { knob: 1.2 })
      })
    }
  }
  return { ...m.done(), legs }
}

// Smoky glass with dark veins.
function* wingPicture() {
  return yield* pictureSteps(96, (u, v) => {
    const veins = [[[0, 0.55], [0.55, 0.8], [0.95, 0.66]], [[0, 0.5], [0.45, 0.58], [0.9, 0.45]], [[0.1, 0.48], [0.5, 0.34], [0.8, 0.24]], [[0.35, 0.68], [0.5, 0.36]], [[0.62, 0.74], [0.7, 0.36]]]
    const d = min(...veins.map((l) => fromLine(u, v, l)))
    const vein = ease(0.035, 0.012, d)
    return [lerp(150, 60, vein), lerp(108, 36, vein), lerp(56, 14, vein), lerp(105, 225, vein)]
  })
}

export default {
  look: 'wasp',
  thing: {
    kind: 'Creature',
    name: 'Wasp',
    also: 'Vespula',
    note: 'Wasps gather on windfall apples in autumn, when the nest is breaking up and there are no more grubs to feed. Only the young queens live through the winter.',
  },
  r: 0.04,
  tall: 0.08,
  clear: 0.12,
  near: 8.5,
  chance: (hour, rain) => (rain > 0.2 ? 0 : [1.6, 1.8, 0][hour]),
  *build() {
    const fruit = yield* apple()
    yield
    const insect = yield* wasp()
    const map = yield* wingPicture()
    const box = [0, -0.0018, 0.0128, 0.0022]
    const wing = blade([[0.0002, 0], [0.004, 0.0013], [0.009, 0.002], [0.0124, 0.0006], [0.0108, -0.0012], [0.005, -0.0014], [0.0012, -0.0006]].map(([x, z]) => [x * BIG, z * BIG]), [0.001, 0], box.map((v) => v * BIG), { around: 28, out: 3 })
    return { fruit, insect, wing, map, glass: new T.MeshPhongMaterial({ map, transparent: true, depthWrite: false, side: T.DoubleSide, specular: 0xaaaaaa, shininess: 70 }) }
  },
  make(made, ctx) {
    const group = new T.Group()
    group.position.set(ctx.x, ctx.y, ctx.z)
    group.rotation.y = ctx.face
    group.add(still(made.fruit), shade(0.045, 0.045))
    const { mesh, bone } = skinned(made.insect)
    const creature = new T.Group()
    creature.add(mesh)
    const wings = [-1, 1].map((d) => {
      const hinge = new T.Group()
      hinge.position.set(...s([d * 0.0009, 0.0068, 0.0028]))
      const w = new T.Mesh(made.wing, made.glass)
      w.scale.x = d
      hinge.add(w)
      creature.add(hinge)
      return { hinge, d }
    })
    group.add(creature)
    const side = V(1, 0, 0), over = V().crossVectors(HOLE, side).normalize()
    let round = 2.2 + ctx.rng(), goal = round, wait = 2, feed = 0
    const M = new T.Matrix4(), up = V(), fwd = V(), right = V(), foot = V()
    const self = {
      group,
      bodies: [creature],
      centre: { x: 0, y: 0, z: 0 },
      face: ctx.face,
      doing: 'eating the apple',
      step(t, dt, env) {
        // Round the rim of the hole by short runs, head to the middle.
        wait -= dt
        if (wait <= 0 && !env.calm) {
          goal = round + (ctx.rng() - 0.5) * 2
          wait = 2 + ctx.rng() * 4
        }
        const going = clamp(goal - round, -dt * 1.1, dt * 1.1)
        round += going
        const moving = abs(goal - round) > 0.02
        // A place on the skin so many radians out from the middle of the hole.
        const out = 0.52
        up.copy(HOLE).multiplyScalar(cos(out)).addScaledVector(side, sin(out) * cos(round)).addScaledVector(over, sin(out) * sin(round))
        foot.copy(up).multiplyScalar(reach(up).r + 0.0004).add(V(...AT))
        fwd.copy(HOLE).addScaledVector(up, -HOLE.dot(up)).normalize()
        right.crossVectors(up, fwd)
        creature.position.copy(foot)
        creature.quaternion.setFromRotationMatrix(M.makeBasis(right, up, fwd))
        feed += dt
        const chew = moving ? 0 : ease(-0.2, 0.6, sin(feed * 0.9))
        creature.rotateX(0.16 * chew)
        bone.head.rotation.x = chew * (0.34 + 0.07 * sin(t * 13))
        bone.head.rotation.y = 0.12 * sin(t * 1.7)
        bone.abdomen.rotation.x = -0.1 - 0.06 * sin(t * (env.calm ? 5 : 9)) + 0.18 * chew
        const flick = env.calm ? ease(0.6, 0.95, sin(t * 1.6)) : ease(0.9, 1, sin(t * 0.8))
        for (const w of wings) w.hinge.rotation.set(0.05 + flick * 0.1, w.d * (PI / 2 - 0.16 - flick * 0.55), w.d * flick * (0.5 + 0.2 * sin(t * 40)), 'YXZ')
        for (const leg of made.insect.legs) {
          const q = t * 22 + ((leg.i + (leg.d > 0 ? 1 : 0)) % 2) * PI
          bone[leg.name].rotation.y = moving ? 0.22 * sin(q) : 0
          // Calm, it stops to wipe its feelers with its front feet.
          const wipe = env.calm && leg.i === 0 ? ease(0, 0.5, sin(t * 0.7)) : 0
          bone[leg.name].rotation.x = -wipe * (0.7 + 0.15 * sin(t * 9 + leg.d))
          bone[leg.name].rotation.z = -leg.d * wipe * 0.3 + (moving ? leg.d * 0.14 * max(0, cos(q)) : 0)
        }
        this.doing = env.calm ? 'cleaning itself' : moving ? 'walking round the hole' : chew > 0.3 ? 'eating the apple' : 'resting on the apple'
        placed(group, [foot.x, foot.y + 0.003, foot.z], this.centre)
        this.face = group.rotation.y + atan2(fwd.x, fwd.z)
      },
    }
    return self
  },
}
