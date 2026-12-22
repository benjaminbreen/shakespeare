import * as T from 'three'
import { orchard } from '../places/produce.js'
import { heightAt } from '../world/ground.js'
import { rng } from '../motion.js'
import { Batch, raw, tint } from '../players/geometry.js'
import { wind, breeze, gustGLSL } from '../world/air.js'
import { mark } from '../things/labels.js'
import { foods } from '../things/catalogue.js'
import { S } from '../settings.js'
import { prepareCreatures } from '../creatures/index.js'
import { herd } from '../creatures/rig.js'
import { dogSteps, walk } from '../creatures/beasts.js'
import { finishBuild } from '../world/build.js'

const { sin, cos, PI, abs, max, min, sqrt, exp, hypot, atan2, floor } = Math
const tau = PI * 2,
  sides = [-1, 1]
const unit = (x) => min(1, max(0, x))
const ease = (x) => unit(x) ** 2 * (3 - 2 * unit(x))
const lerp = (a, b, t) => a + (b - a) * t
const vec = (x, y, z) => new T.Vector3(x, y, z)
const dist = (p, q) => hypot(p.x - q.x, p.z - q.z)

// A rigid section stores its vertices relative to its own joint. This means
// we need no inverse transforms at bind time, and the flock costs one draw.
function rig(root, name, radius) {
  const pos = [],
    norm = [],
    col = [],
    idx = [],
    bones = [],
    weights = [],
    joints = []
  const top = new T.Bone()
  function joint(parent, x = 0, y = 0, z = 0, draw = null) {
    const bone = new T.Bone()
    parent.add(bone)
    bone.position.set(x, y, z)
    if (!draw) return bone
    const b = new Batch()
    draw(b)
    const data = b.bins.get('base')
    if (!data) return bone
    const offset = pos.length / 3
    pos.push(...data.pos)
    norm.push(...data.norm)
    col.push(...data.color)
    for (const i of data.index) idx.push(i + offset)
    for (let i = 0; i < data.pos.length; i += 3) {
      weights.push(1, 0, 0, 0)
      joints.push(bones.length, 0, 0, 0)
    }
    bones.push(bone)
    return bone
  }
  function bake() {
    const geometry = raw(pos, null, idx, norm)
    geometry.setAttribute('color', new T.Float32BufferAttribute(col, 3))
    geometry.setAttribute('skinIndex', new T.Uint16BufferAttribute(joints, 4))
    geometry.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
    const mat = new T.MeshPhongMaterial({
      side: T.DoubleSide,
      vertexColors: true,
      specular: 0x14100e,
      shininess: 12,
    })
    const mesh = new T.SkinnedMesh(geometry, mat)
    mesh.name = name
    mesh.castShadow = mesh.receiveShadow = true
    mesh.add(top)
    root.add(mesh)
    mesh.bind(
      new T.Skeleton(
        bones,
        bones.map(() => new T.Matrix4()),
      ),
      new T.Matrix4(),
    )
    mesh.boundingSphere = new T.Sphere(vec(0, 0, 0), radius)
    return mesh
  }
  return { top, joint, bake }
}

// Patch, the piebald cur of Cheapside: the same cur as in every other street
// (src/creatures/dogs-cats.js), in a coat of his own. story.js says where he
// is and what he does: run, sniff, bark or sit.
function* cur(root) {
  const rig = herd(root, 'Piebald dog')
  const m = yield* dogSteps(rig, rig.top, 42, 'cur', 1, patchCoat)
  const mesh = rig.bake(0.95)
  let sit = 0,
    sniff = 0,
    bark = 0,
    wag = 0,
    yaw = 0
  const move = (t, dt, dog) => {
    if (!dog) {
      mesh.visible = false
      return
    }
    mesh.visible = true
    const { x, z, a, speed, action } = dog
    mesh.position.set(x, heightAt(x, z), z)
    mesh.rotation.y = a
    const k = 1 - exp(-dt * 9)
    sit = lerp(sit, action === 'sit' ? 1 : 0, k * 0.68)
    sniff = lerp(sniff, action === 'sniff' ? 1 : 0, k)
    bark = lerp(bark, action === 'bark' ? 1 : 0, k * 1.25)
    const run = unit(speed * 4)
    yaw = lerp(yaw, 0.131 * sin(2.72 * t) * (1 - run), k)
    m.sit = ease(sit)
    m.yelp = bark * max(0, sin(11 * t)) ** 2
    walk(m, t, dt, speed, sniff, yaw)
    const { head, tail, tail1, tail2 } = m.named
    // Nose to one side and the other on a scent, and a tilt of the head.
    head.rotation.x += 0.042 * sniff * sin(t * 9.4)
    head.rotation.y += 0.28 * sin(1.7 * t) * (1 - run) * (1 - sniff)
    head.rotation.z = 0.12 * sin(1.38 * t) * (1 - run)
    wag += dt * (7 + unit(speed) * 3 + 4 * bark)
    tail.rotation.y += 0.42 * sin(wag)
    tail1.rotation.y += 0.3 * sin(wag - 0.6)
    tail2.rotation.y += 0.3 * sin(wag - 1.23)
  }
  return { mesh, move }
}
const patchCoat = { base: 0xd0c5b0, under: 0xd6cdbd, back: 0xc6b9a1, second: 0x5f3d28, patch: 0.36, points: false, ticks: 0, brindle: 0, white: false, rough: false, ears: 0x51331f }

// The City's carts and pack horses. Carts come in at the east end of the
// Poultry, go west along the middle of Cheapside past the Cross and the
// Little Conduit and leave by the lane north of St Michael, which led on to
// Paternoster Row and Newgate; others come the other way. Down the hill a cart
// comes in from Thames Street, stands on Paul's Wharf to load and goes out by
// Thames Street again, and a pack horse climbs from the wharf towards Carter
// Lane and back. No cart enters Paul's Churchyard: the chains kept them out.
const west = [
  [0.3, 128],
  [0.3, 100],
  [0.8, 70],
  [1.6, 35],
  [2.4, 5],
  [3.0, -6],
  [3.0, -16],
  [3.2, -28],
  [3.6, -34],
  [5.2, -40],
  [6.6, -46],
  [8.6, -53],
  [8.7, -60],
  [8.7, -71],
]
const wharf = [
  [-237.5, -179.5],
  [-237.5, -189],
  [-240.5, -193],
  [-247, -195.5],
  [-252, -199],
  [-256, -196],
  [-255, -191.5],
  [-249, -190.5],
  [-242, -193.5],
  [-238, -199],
  [-237.5, -210.5],
]
const climb = [
  [-237.5, -210.5],
  [-237.5, -200],
  [-233, -194.2],
  [-200, -194.2],
  [-170, -194.4],
  [-150, -194.2],
  [-138, -194.2],
]
// The City's animals, in the shape every place uses (src/creatures/README.md).
export const cityAnimals = {
  roads: [
    { id: 'cheap-west', kind: 'any', path: west, every: [35, 80], first: 4, stands: [{ at: 112, wait: [14, 30], chance: 0.5 }] },
    { id: 'cheap-east', kind: 'any', path: west.slice().reverse(), every: [40, 90], first: 20, stands: [{ at: 88, wait: [12, 26], chance: 0.4 }] },
    { id: 'wharf', kind: 'cart', path: wharf, every: [50, 100], first: 3, stands: [{ at: 33, wait: [25, 50], chance: 0.9 }], rate: [1, 0.5, 0] },
    { id: 'climb', kind: 'pack', path: climb, every: [60, 120], first: 30 },
    // Now and then a small flock goes west along Cheapside towards Newgate.
    { id: 'drove-west', kind: 'drove', beasts: 'sheep', path: west, every: [240, 480], first: 90, rate: [1, 0.3, 0] },
  ],
  // Gaps a cart and a team coming the other way cannot pass in together.
  narrows: [
    { x: 3, z: -11, r: 5.5 },
    { x: 5.5, z: -41, r: 6 },
    { x: 0.3, z: 88, r: 6 },
  ],
  // A late cart left standing on the wharf after dark.
  standing: [{ kind: 'cart', at: [-250.5, -198.5], a: Math.PI * 0.5, hours: [2] }],
  teams: { cart: 4, pack: 2, rider: 2 },
  // Hens and geese by the poulterers' stalls in the Poultry, and a few pigs
  // rooting in the dead end of the lane off the hill street.
  stock: [
    { kind: 'hen', n: 7, area: [-5.3, -3.3, 95, 104] },
    { kind: 'goose', n: 4, area: [3.3, 5.1, 97, 106] },
    { kind: 'pig', n: 3, area: [-167.2, -165.9, -190, -182] },
  ],
  // A stray nosing about the west end of Cheapside, and a cat on a sill.
  dogs: [{ at: [4.5, -33], r: 5, n: 1 }],
  cats: [{ at: [7.62, 0.63, -20.4], a: -Math.PI / 2 }],
}

// A direct visit and a walking approach use the same builders. Keep the
// prepared animals under the hidden street until the town takes ownership.
export function market(root, seed, prepared) {
  if (!prepared) return finishBuild(prepareMarket(root, seed))
  root.add(prepared.root)
  return prepared
}

export function* prepareMarket(parent, seed) {
  const root = new T.Group()
  parent.add(root)
  const life = yield* prepareCreatures(root, { seed, ground: heightAt, ...cityAnimals })
  yield
  const pup = yield* cur(root)
  yield
  const birds = flock(root, rng(seed ^ 76572))
  yield
  const westBirds = flock(
    root,
    rng(seed ^ 84133),
    [
      [1, -31],
      [-2.4, -34.4],
      [-0.57, -37],
      [2, -36],
      [-0.5, -25],
    ],
    7,
  )
  yield
  const yardBirds = flock(
    root,
    rng(seed ^ 44125),
    [
      [4, -92],
      [10, -94],
      [12.1, -104],
      [6, -87],
      [3, -104],
    ],
    10,
  )
  yield
  const stands = new T.Group()
  root.add(stands)
  const r = rng(seed ^ 224147)
  provisions(stands, r)
  cloth(stands)
  grain(root, r)
  const shadows = contact(root, [...birds.birds, ...westBirds.birds, ...yardBirds.birds])
  return {
    root,
    flocks: [birds, westBirds, yardBirds],
    life,
    // The street's sim, so carts stand in people's way, its sound and its
    // solid boxes.
    attach(sim, effect, blocks) {
      life.attach(sim, effect, blocks)
    },
    things: () => life.things(),
    update(t, dt, p, dog, alarm, people = [], period = 0) {
      life.update(t, dt, p, people, period, dog)
      pup.move(t, dt, dog)
      for (const [flock, z] of [
        [birds, 5],
        [westBirds, -31],
        [yardBirds, -94],
      ]) {
        if (abs(p.z - z) < 65) flock.move(t, dt, p, dog, alarm, people, period)
        else flock.mesh.visible = false
      }
      stands.visible = period === 0
      shadows(dog, period === 2)
    },
    dispose() {
      life.dispose()
      pup.mesh.skeleton.dispose()
      for (const f of [birds, westBirds, yardBirds]) f.mesh.skeleton.dispose()
    },
  }
}

// A shoulder turns each wing out from a narrow, swept-back fold. The
// two slate bars stay on the wing as the bird spreads its primaries.
function wing(b, s, pale, light, dark) {
  const sections = [
    [0, -0.043, 0.012, 0],
    [0.057, -0.064, 0.032, 0.006],
    [0.103, -0.074, 0.033, 0.006],
    [0.117, -0.078, 0.03, 0.006],
    [0.148, -0.082, 0.03, 0.004],
    [0.159, -0.081, 0.027, 0.004],
    [0.19, -0.078, 0.025, 0],
    [0.223, -0.061, 0.016, -0.008],
  ]
  for (let i = 1; i < sections.length; i++) {
    const [x, l, h, y] = sections[i - 1],
      [X, L, H, Y] = sections[i]
    const points = [x * s, y, l, x * s, y, h, X * s, Y, H, X * s, Y, L]
    const face = raw(points, [0, 0, 0, 1, 1, 1, 1, 0], [0, 1, 2, 0, 2, 3])
    b.add(face, 0, 0, 0, 1, 1, 1, i === 3 || i === 5 ? dark : i === 1 ? pale : light)
    face.dispose()
  }
  for (let i = 0; i < 7; i++) {
    const a = i / 6,
      w = 0.023
    const x = lerp(0.162, 0.175, a),
      X = lerp(0.228, 0.295, a) + 0.016 * sin(a * PI)
    const z = lerp(-0.061, 0.019, a),
      Z = lerp(-0.076, -0.007, a)
    const face = raw(
      [s * x, -0.005, z - w, s * x, -0.005, z, s * X, -0.027, Z, s * X, -0.026, Z - w * 0.73],
      [0, 0, 0, 1, 1, 1, 1, 0],
      [0, 1, 2, 0, 2, 3],
    )
    b.add(face, 0, 0, 0, 1, 1, 1, tint(dark, 0.96 + 0.12 * (i % 3)))
    face.dispose()
  }
}
function rockDove(rig, r) {
  const { top, joint } = rig
  const base = joint(top)
  const tone = r(),
    light = tone > 0.91 ? 0xc2b9ae : tone > 0.71 ? 0x8e7164 : tone > 0.22 ? 0x8d9ba6 : 0x606675
  const dark = tone > 0.91 ? 0x706459 : tone > 0.71 ? 0x523b34 : 0x2c303d
  const plum = 0x68476d,
    leg = 0xb05846
  const body = joint(base, 0, 0.119, 0, (b) => {
    b.ball(0, 0, 0, 0.114, 0.12, 0.217, light, [-0.28, 0, 0], 8)
    b.oval(0, 0.021, 0.039, 0.113, 0.117, 0.118, tint(plum, 0.79))
    b.oval(0, -0.006, -0.048, 0.102, 0.074, 0.112, tint(light, 1.35))
    b.box(0, -0.028, -0.116, 0.068, 0.015, 0.123, dark, [0.07, 0, 0])
    b.box(0, -0.021, -0.113, 0.069, 0.005, 0.091, tint(light, 0.69), [0.07, 0, 0])
  })
  const crown = joint(body, 0, 0.025, 0.047, (b) => {
    b.ball(0, 0.023, 0.012, 0.086, 0.109, 0.094, 0x386a65, [0.38, 0, 0], 7)
    b.ball(0, 0.042, 0.023, 0.069, 0.078, 0.079, 0x476375, null, 6)
    b.ball(0, 0.071, 0.034, 0.069, 0.069, 0.08, dark, null, 8)
    b.rod([0, 0.066, 0.068], [0, 0.057, 0.106], 0.011, 0x4d3d38, 5, 0.002)
    b.oval(0, 0.071, 0.075, 0.021, 0.014, 0.021, 0xf1d9b9)
    for (const s of sides) {
      b.oval(0.03 * s, 0.073, 0.047, 0.011, 0.017, 0.016, 0xff9d3b)
      b.oval(0.034 * s, 0.073, 0.047, 0.006, 0.009, 0.009, 0x161922)
      b.oval(0.033 * s, 0.025, 0.031, 0.017, 0.054, 0.048, 0x309085, [0.37, 0, s * 0.23])
    }
  })
  const wings = sides.map((s) =>
    joint(body, s * 0.051, 0.019, 0.048, (b) => wing(b, s, tint(light, 1.11), light, dark)),
  )
  const legs = sides.map((s) =>
    joint(base, s * 0.019, 0.061, -0.003, (b) => {
      b.rod([0, 0, 0], [0, -0.028, -0.017], 0.005, leg, 4, 0.0035)
      b.rod([0, -0.028, -0.017], [0, -0.06, 0.002], 0.004, leg, 4, 0.003)
      for (const k of [-1, 0, 1])
        b.rod([0, -0.058, 0.002], [k * 0.016, -0.059, 0.03 - 0.008 * abs(k)], 0.0027, leg, 4, 0.0008)
    }),
  )
  const freq = 5.25 + r() * 0.93,
    phase = r() * tau
  base.scale.setScalar(0.97 + r() * 0.21)
  function pose(o, t, u) {
    const airborne = o.flight !== null
    const lift = airborne ? ease(u * 13) * ease((1 - u) * 9) : 0
    const span = airborne ? ease(u * 27) * ease((1 - u) * 22) : 0
    const amble = airborne ? 0 : unit(o.speed * 7)
    const peck = airborne
      ? 0
      : max(0, sin(t * 3.6 + phase)) ** 5 * ease(2.18 * sin(1.31 * t + phase)) * (1 - amble)
    const beat = sin(tau * freq * t + phase),
      sway = 0.5 + 0.5 * cos(t * 9 + phase)
    const walk = tau * o.step
    const bob = 0.01 * (1 - abs(cos(walk))) * amble
    base.position.set(o.x, o.y, o.z)
    base.rotation.set(0, o.a, airborne ? lift * sin(t * 3.9 + phase) * 0.25 : 0, 'YXZ')
    body.position.y = 0.119 + bob - peck * 0.006 + lift * 0.012 * beat
    body.rotation.x = 0.25 * peck + lift * (0.174 - 0.44 * cos(PI * u) - 0.561 * ease(12 * (u - 0.85)))
    crown.rotation.x = 1.548 * peck + 0.89 * lift + 0.137 * amble * sin(walk * 2) - 0.073 * sway
    crown.rotation.y = (1 - lift) * (1 - peck) * (sin(t * 2.36 + phase) * 0.38 + 0.31 * sin(t * 3.91))
    crown.position.z = 0.047 + lift * 0.013 + amble * 0.021 * cos(walk * 2)
    for (let j = 0; j < 2; j++) {
      const s = sides[j]
      const flap = beat * (1 - 0.75 * ease(4.3 * (u - 0.25)) * ease(6 * (0.68 - u)))
      wings[j].rotation.set(
        -1.523 * (1 - span),
        1.432 * s * (1 - span),
        s * (0.28 + flap * 0.895) * span,
        'ZYX',
      )
      wings[j].scale.x = 0.695 + 0.305 * span
      wings[j].scale.z = 0.72 + 0.28 * span
      legs[j].rotation.x = lift * 1.32 - 0.49 * amble * s * sin(walk)
      legs[j].position.y = 0.061 + 0.014 * amble * max(0, s * cos(walk))
    }
  }
  return pose
}
const marketGround = [
  [3.23, 9.31],
  [-2.94, -3.18],
  [2.37, 1.61],
  [-2.05, 15.41],
  [1.61, -6.29],
  [2.35, 21.1],
  [-2.83, 4.71],
]
function flock(root, r, grounds = marketGround, count = 15) {
  const model = rig(root, 'Cheapside • pigeons', 32)
  const birds = Array.from({ length: count }, (_, i) => {
    const j = count !== 15 ? (i % 2 === 0 ? 0 : 1) : i < 6 ? 0 : i < 10 ? 1 : i < 13 ? 3 : 4
    const [x, z] = grounds[j],
      a = ((i * 0.382) % 1) * tau,
      v = 0.43 + r() * 0.58
    return {
      x: x + sin(a) * v,
      y: 0,
      z: z + cos(a) * v,
      a: a + PI,
      home: j,
      step: r(),
      speed: 0,
      flight: null,
      safe: -1,
      pose: rockDove(model, r),
    }
  })
  const mesh = model.bake()
  // For the playtests: each flock's birds, under its first ground.
  if (location.search.includes('check')) (window.pigeons = window.pigeons || {})[grounds[0].join()] = birds
  // How fast Will is going, from 0 at a walk (2.1 m/s) to 1 at a run (5.2 m/s).
  const haste = (who) => unit(((who.speed ?? hypot(who.vx || 0, who.vz || 0)) - 2.7) / 2.3)
  // How near Will may come to a bird before it flies. At a walk he gets
  // close. When he runs at a bird it takes fright from about four metres.
  const fright = (bird, who) => {
    const run = haste(who),
      going = hypot(who.vx || 0, who.vz || 0)
    if (!run || !going) return 1.54 * S.motion.birds
    const d = dist(bird, who) || 1
    const toward = ((bird.x - who.x) * who.vx + (bird.z - who.z) * who.vz) / (d * going)
    return (1.54 + 2.6 * run * unit(toward * 1.5)) * S.motion.birds
  }
  const near = (bird, who, alarm, dog, crowd) => {
    if (alarm && dist(bird, alarm) < 8.2) return alarm
    if (dog && dist(bird, dog) < 1.74) return dog
    if (dist(bird, who) < fright(bird, who)) return who
    for (const q of crowd) if (dist(bird, q) < 0.79) return q
    return null
  }
  function depart(o, source, who, alarm, dog, crowd, t) {
    let best,
      score = -1
    for (let j = 0; j < 14; j++) {
      const home = floor(r() * grounds.length)
      const [cx, cz] = grounds[home]
      const goal = { x: cx + (r() - 0.5) * 1.61, z: cz + (r() - 0.5) * 1.89, home }
      if (home === o.home || (grounds === marketGround && abs(goal.x) > 3.82)) continue
      const d = dist(goal, o)
      if (d < 3.14) continue
      let value = abs(d - 7.5) * -0.34 + r() * 2 + 5
      value += unit(dist(goal, source) * 0.165)
      if (near(goal, who, alarm, dog, crowd)) value -= 4.19
      for (const v of birds) {
        const point = v.flight?.goal || v
        const space = dist(point, goal)
        if (space < 0.52) value -= 4.4
        if (space < 2) value -= 0.35
      }
      if (!best || value > score) {
        best = goal
        score = value
      }
    }
    const goal = best || { x: grounds[2][0], z: grounds[2][1], home: 2 }
    const span = dist(o, goal)
    o.flight = {
      goal,
      x: o.x,
      z: o.z,
      a: o.a,
      start: t,
      height: 1.93 + r() * 0.99 + min(1.42, span * 0.11),
      duration: 1.36 + span * 0.109 + r() * 0.28,
      bend: (r() - 0.5) * 2.4,
    }
  }
  function move(t, dt, p, dog, alarm, people, period) {
    mesh.visible = period !== 2
    if (!mesh.visible) return
    // A runner who frightens one bird frightens the birds feeding with it
    // and any others close to him. They go up in the same moment.
    const startled =
      haste(p) > 0.5 ? birds.filter((o) => !o.flight && t > o.safe && dist(o, p) < fright(o, p)) : []
    const rush = startled.length ? 4.6 * S.motion.birds : 0
    for (const o of birds) {
      const threat =
        near(o, p, alarm, dog, people) ||
        (rush && (dist(o, p) < rush || startled.some((v) => v.home === o.home)) ? p : null)
      if (!o.flight && threat && t > o.safe) depart(o, threat, p, alarm, dog, people, t)
      let u = 0
      if (o.flight) {
        const f = o.flight
        u = unit((t - f.start) / f.duration)
        const k = 0.66 * u + 0.34 * ease(u),
          v = sin(PI * k)
        const x = lerp(f.x, f.goal.x, k) + v * f.bend
        const z = lerp(f.z, f.goal.z, k)
        const a = atan2(f.goal.x - f.x + cos(PI * k) * PI * f.bend, f.goal.z - f.z)
        o.a = f.a + atan2(sin(a - f.a), cos(a - f.a)) * ease(u * 9)
        o.x = x
        o.z = z
        o.y = f.height * v * (1.21 - 0.42 * k)
        if (u >= 1) {
          o.flight = null
          o.home = f.goal.home
          o.speed = 0
          o.y = 0
          o.safe = t + 0.53
        }
      } else {
        if (r() < 0.88 * dt) {
          const [X, Z] = grounds[o.home]
          const crowded = birds.some((v) => v !== o && !v.flight && dist(v, o) < 0.358)
          o.goal = crowded
            ? o.a + 2.35
            : hypot(o.x - X, o.z - Z) > 1.04
              ? atan2(X - o.x, Z - o.z)
              : o.a + 3 * r() - 1.5
          o.speed = r() < 0.42 ? 0 : 0.128 + r() * 0.187
        }
        if (o.goal !== undefined) o.a += atan2(sin(o.goal - o.a), cos(o.goal - o.a)) * (1 - exp(-dt * 5))
        const stride = o.speed * dt,
          X = o.x + stride * sin(o.a),
          Z = o.z + stride * cos(o.a)
        if (
          (grounds !== marketGround || (abs(X) < 4.09 && Z > -8.03)) &&
          hypot(X - grounds[o.home][0], Z - grounds[o.home][1]) < 1.58
        ) {
          o.x = X
          o.z = Z
          o.step = (o.step + stride * 5.9) % 1
        } else {
          o.speed = 0
        }
      }
      o.pose(o, t, u)
    }
  }
  return { mesh, move, birds }
}

// The stalls share their exact footprints with goods.js. A finger of light
// between the folds is enough to make the weave read from across the lane.
function swatch() {
  const n = 256,
    data = new Uint8Array(n * n * 8)
  for (let j = 0, k = 0; j < 2 * n; j++)
    for (let i = 0; i < n; i++) {
      const x = abs(i / n - 0.5) * 2,
        y = (j % n) / n
      const v = ((y * 3) % 1) - 0.5
      // Paired sprays, an ogee border and a seeded fruit on watered silk.
      const curve = 0.71 * sin(PI * (v + 0.5)) ** 1.4
      const fruit = hypot(x * 3, (v - 0.02) * 4.6)
      const pod = abs(curve - x) < 0.044 || abs(curve - x + 0.082) < 0.011
      const fleck = abs(sin(i * 1.7 + j * 1.6)) * 0.042 + 0.02 * cos((tau * j) / 4)
      let gold = pod || abs(x - 0.835) < 0.016 || abs(x - 0.947) < 0.039
      if (abs(y - 0.044) < 0.008 || abs(y - 0.931) < 0.008) gold = true
      if (fruit < 1.04) {
        gold = fruit > 0.91 || hypot((i % 13) - 6, (j % 7) - 3) < 2.1
      } else if (x < curve && abs(x - curve + 0.19) < 0.06 + 0.112 * cos(28 * v + 3 * x)) gold = true
      if (abs(v - 0.281) < 0.043 && x < 0.134 - 0.06 * cos(52 * x)) gold = true
      const k0 = 0.92 + fleck + 0.053 * cos(tau * (x * 4 + sin(y * tau)))
      const c = gold ? [255, 196, 89] : j < n ? [151, 30, 41] : [34, 70, 101]
      for (let i = 0; i < 3; i++) data[k++] = min(255, c[i] * k0)
      data[k++] = 255
    }
  const tex = new T.DataTexture(data, n, n * 2)
  tex.generateMipmaps = true
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.magFilter = T.LinearFilter
  tex.anisotropy = 4
  tex.colorSpace = T.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}
function cloth(group) {
  const pos = [],
    uv = [],
    idx = [],
    drape = []
  function hang(x, z, n, s, offset, side, drop, width) {
    const start = pos.length / 3
    const count = 14,
      rows = 9
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= count; i++) {
        const f = i / count,
          v = j / rows
        const dx = (f - 0.5) * width
        const ripples = sin(f * PI * 5 + 0.31 * v)
        const a = side ? -s : 0
        const X = side ? 1.483 * s : 1.033 * s + dx
        const Z = side ? 0.19 + dx : 0.624
        const Y = side ? 2.255 - 0.245 * Z : 2.155
        const folds = 0.022 * ripples * (1 + v)
        const dirX = side ? 0 : n, dirZ = side ? a * n : 0
        pos.push(x + n * Z + dirX * folds, Y - v * drop - 0.024 * v * ripples - 0.038 * sin(f * PI),
          -n * X + z + dirZ * folds)
        // Keep a small gutter between the madder and blue swatches.
        uv.push(f, (side ? 0 : 0.5) + 0.494 - v * 0.488)
        const k = start + j * (count + 1) + i
        drape.push(dirX, dirZ, v * v, offset + f * 5 + v * 0.75)
        if (i && j) idx.push(k - 1, k - count - 2, k, k - count - 2, k - count - 1, k)
      }
  }
  for (const [x, z, n] of [
    [5.67, -12.15, -1],
    [-5.35, 16.52, 1],
  ]) {
    // The vertical samples cover only the outside posts.
    for (const s of sides) {
      hang(x, z, n, s, s, true, 1.52, 0.621)
      if (s === n) hang(x, z, n, s, 3 * s, false, 0.52, 0.503)
    }
  }
  const geo = raw(pos, uv, idx)
  geo.setAttribute('drape', new T.Float32BufferAttribute(drape, 4))
  // The crease is in the rest mesh. Bend it from its pinned edge in the
  // same gust as the surrounding awning, including in the shadow pass.
  const material = new T.MeshPhongMaterial({ map: swatch(), side: T.DoubleSide, specular: 0x321f12 })
  const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking })
  material.addEventListener('dispose', () => depth.dispose())
  material.onBeforeCompile = depth.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { wind, breeze })
    s.vertexShader = gustGLSL + 'uniform float wind; attribute vec4 drape;\n' + s.vertexShader.replace(
      '#include <begin_vertex>', `#include <begin_vertex>
      vec3 pin = (modelMatrix * vec4(position, 1.)).xyz;
      float gust = streetGust(wind, pin.xz);
      float wave = (.014 + .111 * gust) * drape.z *
        (1.12 + .48 * sin(wind * 2.41 - drape.w) + .24 * cos(wind * 6.11 + drape.w * .52));
      transformed += wave * vec3(drape.x, .21, drape.y);
      `)
  }
  const mesh = new T.Mesh(geo, material)
  mesh.customDepthMaterial = depth
  group.add(mesh)
  mesh.castShadow = mesh.receiveShadow = true
  mesh.name = 'Silk • display lengths'
}
function provisions(group, r) {
  const b = new Batch()
  b.root = group
  function braid(x, z, type) {
    const h = 2.237 - 0.261 * z
    mark(b, x, h - 0.3, z, 0.17, type ? foods.garlic : foods.onions, 0.2)
    const count = 6 + floor(r() * 4)
    const len = 0.059 * count + 0.072
    b.rod([x, h, z], [x, h - len, z], 0.009, 0x986839, 5)
    for (let i = 0; i < count; i++) {
      const a = 2.39 * i,
        g = h - 0.168 - i * 0.055
      const X = x + 0.037 * sin(a),
        Z = z + 0.037 * cos(a)
      const shade = tint(type ? 0xf6d896 : 0xe49c44, 0.75 + r() * 0.31)
      b.rod([X, g, Z], [x, g + 0.078, z], 0.012, 0x8f7744, 4, 0.005)
      b.ball(X, g, Z, 0.09, 0.079, 0.089, shade, [0.14, 0, 0], 7)
      b.rod([X, g + 0.028, Z], [X, g + 0.067, Z], 0.027, shade, 5, 0.006)
      b.rod([X, g - 0.031, Z], [X - 0.002, g - 0.051, Z + 0.009], 0.012, 0xb18d50, 4, 0.003)
    }
  }
  function herbs(x, z) {
    const y = 2.156 - 0.245 * z
    mark(b, x, y - 0.22, z, 0.2, foods.herbs)
    b.rod([x, y + 0.12, z], [x, y - 0.12, z], 0.013, 0x9e743e, 5)
    for (let i = 0; i < 16; i++) {
      const a = (tau * i) / 16,
        h = 0.226 + r() * 0.14
      const col = tint(i % 2 ? 0x658334 : 0x829345, 0.71 + r() * 0.62)
      const stem = [x, y - 0.06, z]
      const leaf = (f, k = 0) => [
        x + (0.097 * cos(a) + 0.036 * r()) * f + k * 0.04 * sin(a),
        y - h * f,
        z + 0.119 * sin(a) * f + k * 0.04 * cos(a),
      ]
      const points = [...stem, ...leaf(0.57, 1), ...leaf(1.18), ...leaf(0.73, -1)]
      const geo = raw(points, [0, 0, 1, 0, 1, 1, 0, 1], [0, 1, 2, 0, 2, 3])
      b.add(geo, 0, 0, 0, 1, 1, 1, col)
      geo.dispose()
    }
    b.cyl(x, y - 0.092, z, 0.045, 0.045, 0.036, 0xddbd67, 8)
  }
  function basket(x, z) {
    const straw = 0xc99553
    mark(b, x, 0.3, z, 0.33, foods.apples)
    b.cyl(x, 0.151, z, 0.29, 0.185, 0.298, 0x75431e, 14)
    for (let i = 0; i < 14; i++) {
      const a = (tau * i) / 14
      b.rod(
        [x + 0.182 * sin(a), 0.019, z + 0.182 * cos(a)],
        [x + 0.293 * sin(a), 0.323, z + 0.293 * cos(a)],
        0.009,
        straw,
        4,
      )
    }
    for (let j = 0; j < 10; j++) {
      const rad = 0.189 + j * 0.011
      b.cyl(x, 0.02 + j * 0.032, z, rad + 0.009, rad + 0.003, 0.025, tint(straw, 0.74 + 0.32 * r()), 14)
    }
    for (let k = 0; k < 19; k++) {
      const a = tau * k * 0.618,
        rad = 0.241 * sqrt(k / 19)
      orchard(b, x + rad * cos(a), 0.416 - rad * 0.34, z + rad * sin(a),
        0.106, r() > 0.54 ? 0xca4925 : 0xd7af45, false, a)
    }
  }
  for (const [x, z, n] of [
    [-5.48, -3.28, 1],
    [5.77, 21.3, -1],
  ])
    b.local(x, 0, z, n * PI * 0.5, () => {
      for (const s of sides) {
        braid(s * 1.293, 0.409, s > 0)
        braid(s * 1.301, 0.084, s < 0)
        herbs(s * 1.312, -0.196)
      }
      basket(0.862, 0.362)
    })
  const base = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  b.finish(group, { base })
}
function grain(root, r) {
  const b = new Batch(),
    plane = new T.PlaneGeometry(1, 1)
  // Grain and short pieces of straw remain around the carts after trading.
  for (const [x, z] of [
    [4.3, 9.2],
    [-4.3, -22.5],
  ]) {
    const s = Math.sign(x)
    for (let n = 0; n < 126; n++) {
      const a = r() * tau,
        w = r() ** 1.6
      const length = n % 7 ? 0.026 : 0.137
      const col = tint(n % 7 ? 0xf8cd7e : 0xb99656, 0.67 + r() * 0.44)
      b.add(
        plane,
        x - s * w * 1.41 + 0.37 * cos(a),
        -0.008,
        z + sin(a) * (0.45 + 1.54 * w),
        length,
        n % 7 ? 0.012 : 0.008,
        1,
        col,
        [-PI * 0.5, r() * PI, 0],
      )
    }
  }
  b.finish(root, { base: new T.MeshLambertMaterial({ vertexColors: true }) }, false)
  plane.dispose()
}
function contact(root, birds) {
  const data = []
  const n = 64
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const f = unit(1 - hypot(i / n - 0.5, j / n - 0.5) * 2)
      data.push(29, 14, 7, Math.round(f * f * 206))
    }
  const tex = new T.DataTexture(new Uint8Array(data), n, n)
  tex.magFilter = T.LinearFilter
  tex.needsUpdate = true
  const mat = new T.MeshBasicMaterial({ map: tex, depthWrite: false, transparent: true })
  const plane = new T.PlaneGeometry(1, 1).rotateX(-PI / 2)
  const mesh = new T.InstancedMesh(plane, mat, birds.length + 1)
  root.add(mesh)
  mesh.frustumCulled = false
  const scratch = new T.Object3D()
  return (dog, night) => {
    let i = 0
    const place = (x, z, a, w, d) => {
      scratch.position.set(x, 0.002, z)
      scratch.scale.set(w, 1, d)
      scratch.rotation.y = a
      scratch.updateMatrix()
      mesh.setMatrixAt(i++, scratch.matrix)
    }
    if (dog) place(dog.x, dog.z, dog.a, 0.493, 0.839)
    if (!night)
      for (const q of birds)
        if (q.y < 0.69) {
          const k = 1 - q.y / 0.69
          place(q.x, q.z, q.a, k * 0.233, k * 0.417)
        }
    mesh.count = i
    mesh.instanceMatrix.needsUpdate = true
  }
}
