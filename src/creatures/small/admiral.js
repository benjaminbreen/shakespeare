// A red admiral on flowering ivy, opening and shutting its wings in the sun.
import * as T from 'three'
import { Model, skinned, still, surf, rod, ball, eye, limb, leaf, blade, pictureSteps, fromLine, shade, mix, chance, lumps, ease, clamp, lerp, placed, tau, V } from './kit.js'
import { rng } from '../../world/random.js'

const { sin, cos, PI, max, min, hypot, abs, atan2 } = Math

// The right pair, seen from above: x out, z forward.
const fore = [[0.0015, 0.006], [0.011, 0.0155], [0.0225, 0.0222], [0.0305, 0.0225], [0.0318, 0.017], [0.0278, 0.0128], [0.029, 0.0063], [0.0245, -0.0012], [0.012, -0.0022], [0.0018, 0.0002]]
const hind = [[0.0015, 0.0018], [0.012, 0.0012], [0.021, -0.0035], [0.0232, -0.0112], [0.019, -0.0185], [0.0105, -0.022], [0.0045, -0.018], [0.0012, -0.006]]
const BOX = [0, -0.0235, 0.033, 0.0245]

const rgb = (hex) => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255]
const blend = (a, b, t) => a.map((v, i) => lerp(v, rgb(b)[i], clamp(t)))
const spot = (x, z, cx, cz, rx, rz = rx) => ease(1.15, 0.8, hypot((x - cx) / rx, (z - cz) / rz))

// One wing's picture: `hindwing` or not, the upper side or the under.
function* paint(hindwing, under) {
  const edge = [...(hindwing ? hind : fore), (hindwing ? hind : fore)[0]]
  return yield* pictureSteps(128, (u, v) => {
    const x = lerp(BOX[0], BOX[2], u), z = lerp(BOX[1], BOX[3], v)
    const grain = lumps(u * 110, v * 110, 2), cloud = lumps(u * 14, v * 14, hindwing ? 5 : 9)
    const d = fromLine(x, z, edge), out = hypot(x, z)
    let c
    if (under && hindwing) {
      // Bark and dead leaves: the closed wings are hard to find.
      c = blend(rgb(0x221a14), 0x5a4a3a, ease(0.3, 0.75, cloud))
      c = blend(c, 0x141012, ease(0.55, 0.75, lumps(u * 26, v * 26, 4)))
      c = blend(c, 0x8a7a64, 0.8 * ease(0.62, 0.8, lumps(u * 40, v * 40, 8)))
      c = blend(c, 0xb0a084, spot(x, z, 0.012, -0.0015, 0.003, 0.0016))
    } else {
      c = rgb(under ? 0x2a1e18 : 0x1c1412)
      // Warmer, hairy, near the body.
      c = blend(c, 0x4a2c1a, ease(0.012, 0.002, out) * 0.8)
      if (!hindwing) {
        const band = fromLine(x + 0.0006 * (lumps(u * 30, v * 30, 1) - 0.5), z, [[0.0128, 0.0175], [0.0165, 0.012], [0.0195, 0.0065], [0.0232, 0.0004]])
        c = blend(c, under ? 0xd8502c : 0xe8481c, ease(0.0029, 0.002, band))
        for (const [cx, cz, rx, rz] of [[0.0235, 0.0185, 0.0024, 0.0017], [0.0207, 0.016, 0.0012, 0.0016], [0.0282, 0.0188, 0.001, 0.0012], [0.0264, 0.0149, 0.00075, 0.00075], [0.0262, 0.0108, 0.0007, 0.0007], [0.0252, 0.0076, 0.0006, 0.0006]])
          c = blend(c, 0xf4f0e8, spot(x, z, cx, cz, rx, rz))
        if (under) c = blend(c, 0x3a5a9a, spot(x, z, 0.012, 0.0085, 0.0025, 0.0014))
      } else {
        // The red border, with a dot in each cell of it, and a blue patch.
        const outer = fromLine(x, z, hind.slice(2, 7))
        c = blend(c, 0xe4481c, ease(0.0048, 0.0036, outer))
        for (const [cx, cz] of [[0.0196, -0.0072], [0.0186, -0.0133], [0.0147, -0.0176]]) c = blend(c, 0x140c0a, spot(x, z, cx, cz, 0.00095))
        c = blend(c, 0x5a82c8, spot(x, z, 0.0072, -0.0188, 0.0019, 0.0013))
      }
    }
    // A fringe chequered black and white.
    const chequer = sin(atan2(z - 0.004, x - 0.006) * 46) > 0.45
    c = blend(c, chequer ? 0xe0d8c8 : 0x140e0c, ease(0.0011, 0.0007, d))
    if (!under) c = blend(c, 0x6a86b8, 0.6 * ease(0.0006, 0.0002, abs(d - 0.0024)) * (hindwing ? 0 : ease(0.02, 0.026, x)))
    const k = 0.84 + 0.32 * grain
    return [c[0] * k, c[1] * k, c[2] * k]
  })
}

function butterfly() {
  const m = new Model(40)
  m.on(0, (k) => {
    ball(k, [0, 0.008, 0.001], [0.0027, 0.0027, 0.005], 18, 14, 0x3a2414, { nap: 'fur' })
    ball(k, [0, 0.0085, 0.0075], [0.0022, 0.002, 0.0019], 14, 10, 0x2a1a10, { nap: 'fur' })
    rod(k, [[0, 0.0076, -0.003], [0, 0.0072, -0.01], [0, 0.0082, -0.017]], [0.002, 0.0023, 0.0005], 14, 16, (u, v) => [mix(0x241810, 0x5a4428, ease(0.6, 0.95, sin(v * 38))), 'fur'])
    for (const d of [-1, 1]) {
      ball(k, [d * 0.0017, 0.0087, 0.0082], [0.0012, 0.0014, 0.0013], 12, 10, 0x241008, { nap: 'eye' })
      ball(k, [d * 0.0027, 0.0094, 0.0087], [0.00022, 0.00022, 0.00022], 6, 4, 0xe8eeff, { nap: 'eye' })
      // Long feelers with a club at the end, pale at the tip.
      rod(k, [[d * 0.0007, 0.0102, 0.0084], [d * 0.0055, 0.0158, 0.016], [d * 0.0102, 0.0185, 0.0232]], 0.00022, 5, 12, 0x1a120c, { nap: 'horn' })
      rod(k, [[d * 0.0102, 0.0185, 0.0232], [d * 0.0112, 0.019, 0.0248], [d * 0.0118, 0.0192, 0.0262]], [0.00025, 0.00065, 0.0003], 8, 6, (u, v) => [v > 0.66 ? 0xe8d8a0 : 0x1a120c, 'horn'])
      // Four legs walk; the front pair are tiny and held under the chin.
      for (const [z, fz] of [[0.0028, 0.008], [-0.001, -0.006]])
        limb(k, [[d * 0.0015, 0.0064, z], [d * 0.0062, 0.0078, (z + fz) / 2], [d * 0.0074, 0.0034, fz], [d * 0.0086, 0.0004, fz * 1.25]], [0.00045, 0.00033, 0.00024, 0.00013], 5, 0x2a1c12, { knob: 1.1 })
      rod(k, [[d * 0.0011, 0.0064, 0.005], [d * 0.0018, 0.0056, 0.0064], [d * 0.0008, 0.0066, 0.0074]], 0.00028, 5, 4, 0x3a2414, { nap: 'fur' })
    }
    // The tongue, down into a flower.
    rod(k, [[0, 0.0074, 0.0092], [0, 0.0066, 0.0125], [0, 0.0028, 0.013], [0, -0.0004, 0.0118]], 0.00018, 5, 12, 0x6a4420, { nap: 'horn' })
  })
  return m.done()
}

// Where the flower heads stand; the first is the butterfly's.
const HEADS = [[0.002, 0.3, 0.004], [-0.052, 0.27, -0.012], [0.05, 0.252, -0.02], [-0.018, 0.235, 0.045]]

// Old ivy in flower, grown into a bush over a dead stake.
function* ivy() {
  const m = new Model(12)
  const r = rng(29)
  const stem = (k, pts, thick, color = 0x5a4a2c) => rod(k, pts, [thick, thick * 0.6], 5, 4, color, { nap: 'horn' })
  m.on(0, (k) => stem(k, [[-0.01, 0, -0.01], [0.012, 0.11, -0.02], [-0.004, 0.2, -0.012]], 0.009, 0x6a5a44))
  for (const [i, h] of HEADS.entries()) {
    yield
    m.on(0, (k) => {
      const fork = [h[0] * 0.35, 0.12 + 0.02 * i, h[2] * 0.3 - 0.01]
      const neck = [h[0], h[1] - 0.026, h[2]]
      stem(k, [fork, [lerp(fork[0], h[0], 0.7), lerp(fork[1], neck[1], 0.55), lerp(fork[2], h[2], 0.7)], neck], 0.0034, 0x6a6a2c)
      // A round head of small green-gold flowers, each with its five
      // stamens standing out, on stalks from one point.
      for (let j = 0; j < 10; j++) {
        const u = 1 - (j / 10) * 1.15, a = j * 2.4
        const q = Math.sqrt(max(0, 1 - u * u))
        const dir = [q * cos(a), u, q * sin(a)]
        const at = neck.map((v, n) => v + dir[n] * (n === 1 ? 0.0235 : 0.0205))
        rod(k, [neck, neck.map((v, n) => lerp(v, at[n], 0.55)), at], 0.0006, 3, 0, 0x8a9a3a, { nap: 'horn' })
        ball(k, at, [0.0036, 0.0031, 0.0036], 6, 4, mix(0x9aa02c, 0xc8b840, chance(i * 31 + j)), { nap: 'horn' })
        for (let s = 0; s < 3; s++) {
          const b = (s / 3) * tau + j
          ball(k, [at[0] + cos(b) * 0.0034 + dir[0] * 0.002, at[1] + dir[1] * 0.0022 + 0.0006, at[2] + sin(b) * 0.0034 + dir[2] * 0.002], [0.0008, 0.0008, 0.0008], 3, 2, 0xe8d870, { nap: 'horn' })
        }
      }
    })
  }
  // Dark leaves with pale veins; flowering ivy has plain pointed ones.
  for (let i = 0; i < 28; i++) {
    if (i % 7 === 0) yield
    m.on(0, (k) => {
      const a = i * 2.39996, y = 0.04 + 0.2 * ((i * 0.618) % 1)
      const out = 0.035 + 0.04 * r()
      const from = [cos(a) * out * 0.3, y, sin(a) * out * 0.3]
      const to = [cos(a) * out, y + 0.012 + 0.03 * r(), sin(a) * out]
      const tip = [cos(a + 0.3) * (out + 0.038), to[1] - 0.008 - 0.022 * r(), sin(a + 0.3) * (out + 0.038)]
      stem(k, [from, from.map((v, n) => (v + to[n]) / 2 + (n === 1 ? 0.006 : 0)), to], 0.0011, 0x6a6a2c)
      leaf(k, to, tip, 0.033 + 0.018 * r(), mix(0x23401a, 0x4a6a24, r() * r()), { cup: 0.14, vein: 0x8aa04a, rise: 0.12, n: 7, m: 4, edge: (v) => sin(PI * v ** 0.62) ** 0.85 })
    })
  }
  return m.done()
}

export default {
  look: 'admiral',
  thing: {
    kind: 'Creature',
    name: 'Red admiral',
    also: 'Vanessa atalanta',
    note: 'A butterfly feeding on ivy, which flowers in autumn when little else does. The name red admiral is later than Shakespeare’s day.',
  },
  r: 0.045,
  tall: 0.33,
  clear: 0.2,
  near: 8.5,
  chance: (hour, rain) => (rain > 0.2 || hour !== 0 ? 0 : 3),
  *build() {
    const body = butterfly()
    yield
    const bush = yield* ivy()
    yield
    const wings = []
    for (const hindwing of [false, true]) {
      const geometry = blade(hindwing ? hind : fore, hindwing ? [0.0015, -0.002] : [0.0015, 0.003], BOX, { around: 40, out: 3, camber: 0.0006 })
      const faces = []
      // blade() faces down where the outline runs forwards, so each side is
      // drawn by its own material.
      const up = geometry.attributes.normal.getY(geometry.index.getX(0)) > 0
      for (const under of [false, true]) {
        const map = yield* paint(hindwing, under)
        faces.push({ map, material: new T.MeshPhongMaterial({ map, side: under === up ? T.BackSide : T.FrontSide, specular: 0x241c18, shininess: 12, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.05 }) })
        yield
      }
      wings.push({ geometry, faces })
    }
    return { body, bush, wings }
  },
  make(made, ctx) {
    const group = new T.Group()
    group.position.set(ctx.x, ctx.y, ctx.z)
    group.rotation.y = ctx.face
    group.add(still(made.bush), shade(0.12, 0.12))
    const creature = new T.Group()
    creature.add(skinned(made.body).mesh)
    const hinges = []
    for (const d of [-1, 1])
      made.wings.forEach((w, i) => {
        const hinge = new T.Group()
        hinge.position.set(d * 0.0012, 0.0096 - i * 0.0005, 0.002)
        const flip = new T.Group()
        flip.scale.x = d
        for (const f of w.faces) flip.add(new T.Mesh(w.geometry, f.material))
        hinge.add(flip)
        creature.add(hinge)
        hinges.push({ hinge, d, i })
      })
    const top = [HEADS[0][0], HEADS[0][1] + 0.0025, HEADS[0][2]]
    creature.position.set(...top)
    group.add(creature)
    let open = 0.2, goal = 1.4, wait = 1.5, turn = 0.5, to = 0.5
    const self = {
      group,
      bodies: [creature],
      centre: { x: 0, y: 0, z: 0 },
      face: ctx.face,
      doing: 'feeding',
      step(t, dt, env) {
        wait -= dt
        if (wait <= 0) {
          // Shut, or spread to the sun. Calm, it shows itself spread for longer.
          goal = goal > 0.7 ? 1.42 - (env.calm ? 0.45 : 0) : 0.05 + 0.2 * ctx.rng()
          wait = goal > 0.7 ? 0.7 + ctx.rng() : (env.calm ? 3.2 : 1.2) + ctx.rng() * 2
          if (ctx.rng() < 0.25 && !env.calm) to = turn + (ctx.rng() - 0.5) * 2
        }
        open += (goal - open) * (1 - Math.exp(-dt * 3.5))
        turn += clamp(to - turn, -dt * 0.6, dt * 0.6)
        for (const w of hinges) w.hinge.rotation.z = w.d * (open - w.i * 0.02)
        creature.rotation.set(-0.12, turn, 0.04 * sin(t * 1.3), 'YXZ')
        // To a hand held out to it, in a flutter.
        const go = this.cue?.k || 0
        creature.position.set(...top)
        if (go) {
          creature.position.lerp(group.worldToLocal(this.cue.to), go)
          creature.position.y += 0.05 * sin(PI * go)
          if (go < 1) {
            creature.position.x += 0.012 * sin(t * 13) * sin(PI * go)
            creature.position.y += 0.008 * sin(t * 31) * sin(PI * go)
            for (const w of hinges) w.hinge.rotation.z = w.d * (0.55 + 0.75 * sin(t * 43) - w.i * 0.02)
          }
          creature.rotation.y = lerp(turn, this.cue.turn - group.rotation.y, go)
        }
        this.doing = open > 1.1 ? 'closing its wings' : open < 0.5 ? 'spreading its wings' : 'feeding'
        placed(group, [creature.position.x, creature.position.y + 0.012, creature.position.z], this.centre)
        this.face = group.rotation.y + turn
      },
    }
    return self
  },
}
