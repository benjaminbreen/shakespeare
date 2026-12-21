// Pigs, hens and geese loose in a place. A place hands over flocks, each a
// kind, a number and a patch of ground; the animals wander inside it, root or
// peck, and scatter from anyone running, from Will coming close and from a
// cart. All of them in one place are one skinned mesh, so one draw.
import { herd, loft, card } from './rig.js'
import { tint } from '../players/geometry.js'
import { rng } from '../motion.js'

const { sin, cos, PI, abs, max, min, hypot, atan2, floor } = Math
const clamp = (x, a = 0, b = 1) => max(a, min(b, x))
const angle = (a) => atan2(sin(a), cos(a))
const sides = [-1, 1]
// An ellipsoid given by its half sizes (Batch.ball takes whole sizes).
const ball = (b, x, y, z, rx, ry, rz, c, rot, n) => b.ball(x, y, z, 2 * rx, 2 * ry, 2 * rz, c, rot, n)

// Pigs of the time were long-legged, long-snouted and bristled, more like a
// wild boar than a modern pig, and came in many colours: sandy, red-brown,
// black, and spotted or belted. Town pigs foraged in lanes and yards.
const pigCoats = [
  { body: 0xb08a68, dark: 0x6e5038, spot: null },
  { body: 0x8a5a3c, dark: 0x553422, spot: null },
  { body: 0x3a302c, dark: 0x221c1a, spot: null },
  { body: 0xc9a88a, dark: 0x7d6048, spot: 0x3a302c },
  { body: 0x3a302c, dark: 0x221c1a, belt: 0xcab59c },
]
// Hens were small and of mixed colour; most geese were grey or grey and white.
const henCoats = [0x8a5a32, 0xb87a3e, 0x2f2a26, 0xd9cdb4, 0x6e6252, 0xa8642e]
const gooseCoats = [
  { body: 0xd8d2c6, back: 0xc4bcae },
  { body: 0x9a958c, back: 0x7a756c },
  { body: 0xd8d2c6, back: 0x8e887e },
]

function pig(rig, r) {
  const c = pigCoats[floor(r() * pigCoats.length)]
  const size = 0.85 + r() * 0.3
  const root = rig.joint(rig.top)
  root.scale.setScalar(size)
  const paint = (z, x, y) => {
    if (c.belt && z > 0.02 && z < 0.2) return c.belt
    if (c.spot && sin(z * 23 + x * 5) * cos(y * 7 + z * 9) > 0.55) return c.spot
    return y < -0.4 ? tint(c.body, 0.85) : c.body
  }
  const body = rig.joint(root, 0, 0.44, 0, (b) => {
    loft(
      b,
      [
        [-0.36, 0.02, 0.02, 0.02],
        [-0.33, 0.02, 0.1, 0.12, 0.85],
        [-0.22, 0.03, 0.15, 0.17, 0.8],
        [0.0, 0.03, 0.155, 0.18, 0.82],
        [0.18, 0.04, 0.14, 0.18, 0.85],
        [0.3, 0.05, 0.11, 0.15, 0.9],
        [0.36, 0.05, 0.06, 0.08],
      ],
      paint,
      12,
    )
    // A ridge of bristle along the back.
    for (let k = 0; k < 6; k++) {
      const z = -0.25 + k * 0.1
      card(b, [0, 0.2, z], [0, 0.25, z - 0.04], 0.025, 0.01, c.dark, [1, 0, 0])
    }
    // A curl of tail.
    b.rod([0, 0.05, -0.34], [0, -0.02, -0.4], 0.012, c.dark, 4)
  })
  const head = rig.joint(body, 0, 0.06, 0.34, (b) => {
    ball(b, 0, 0, 0.06, 0.08, 0.09, 0.1, c.body, null, 8)
    b.rod([0, -0.02, 0.1], [0, -0.05, 0.27], 0.035, tint(c.body, 0.95), 8, 0.05)
    b.cyl(0, -0.05, 0.275, 0.036, 0.036, 0.012, 0x8e6a5c, 8, null)
    for (const s of sides) {
      ball(b, s * 0.06, 0.08, 0.05, 0.045, 0.012, 0.06, c.dark, [0.6, s * 0.4, s * 0.5], 6)
      ball(b, s * 0.05, 0.03, 0.13, 0.008, 0.008, 0.008, 0x121010, null, 4)
    }
  })
  const legs = []
  for (const [x, z] of [
    [0.08, 0.2],
    [-0.08, 0.2],
    [0.08, -0.22],
    [-0.08, -0.22],
  ])
    legs.push(
      rig.joint(body, x, -0.08, z, (b) => {
        b.rod([0, 0, 0], [0, -0.33, 0.01], 0.022, tint(c.body, 0.9), 5, 0.035)
        b.cyl(0, -0.345, 0.015, 0.02, 0.022, 0.03, 0x2a2420, 5)
      }),
    )
  return { kind: 'pig', root, body, head, legs, size, low: 0.44, speed: 0.45, run: 2.2, reach: 0.5 }
}

function hen(rig, r) {
  const col = henCoats[floor(r() * henCoats.length)]
  const cock = r() < 0.12
  const size = (cock ? 1.15 : 1) * (0.9 + r() * 0.2)
  const root = rig.joint(rig.top)
  root.scale.setScalar(size)
  const body = rig.joint(root, 0, 0.17, 0, (b) => {
    ball(b, 0, 0, 0, 0.07, 0.075, 0.1, col, [-0.2, 0, 0], 8)
    ball(b, 0, 0.015, -0.08, 0.045, 0.05, 0.05, tint(col, 0.85), null, 6)
    // Tail feathers, long and dark on a cock.
    const tail = cock ? 0x1e2a26 : tint(col, 0.8)
    for (const s of [-1, 0, 1]) card(b, [s * 0.015, 0.03, -0.1], [s * 0.03, cock ? 0.14 : 0.1, cock ? -0.2 : -0.14], 0.035, 0.02, tail, [1, 0, 0])
  })
  const wings = sides.map((s) =>
    rig.joint(body, s * 0.06, 0.02, 0, (b) => ball(b, s * 0.005, 0, -0.02, 0.012, 0.05, 0.08, tint(col, 0.9), null, 6)),
  )
  const head = rig.joint(body, 0, 0.06, 0.08, (b) => {
    ball(b, 0, 0.03, 0.01, 0.032, 0.035, 0.035, cock ? 0xb8642a : col, null, 6)
    b.rod([0, 0.025, 0.04], [0, 0.018, 0.065], 0.008, 0xd6b25a, 4, 0.001)
    // Comb and wattles.
    ball(b, 0, 0.065, 0.015, 0.006, cock ? 0.025 : 0.012, 0.025, 0xb02a22, null, 5)
    ball(b, 0, 0.0, 0.035, 0.006, cock ? 0.018 : 0.01, 0.008, 0xb02a22, null, 4)
    for (const s of sides) ball(b, s * 0.026, 0.035, 0.03, 0.005, 0.005, 0.005, 0x151010, null, 4)
  })
  const legs = sides.map((s) =>
    rig.joint(body, s * 0.03, -0.04, 0.0, (b) => {
      b.rod([0, 0, 0], [0, -0.13, 0.005], 0.007, 0xc9a24a, 4)
      for (const a of [-0.5, 0, 0.5]) b.rod([0, -0.13, 0.005], [sin(a) * 0.035, -0.13, cos(a) * 0.035], 0.004, 0xc9a24a, 3)
    }),
  )
  return { kind: 'hen', root, body, head, legs, wings, size, low: 0.17, speed: 0.35, run: 2.6, reach: 0.25, bird: true }
}

function goose(rig, r) {
  const c = gooseCoats[floor(r() * gooseCoats.length)]
  const size = 0.9 + r() * 0.2
  const root = rig.joint(rig.top)
  root.scale.setScalar(size)
  const body = rig.joint(root, 0, 0.26, 0, (b) => {
    ball(b, 0, 0, 0, 0.11, 0.1, 0.19, c.body, [-0.1, 0, 0], 10)
    ball(b, 0, -0.04, -0.03, 0.1, 0.07, 0.15, 0xe6e0d4, null, 8)
    ball(b, 0, 0.03, -0.17, 0.05, 0.04, 0.06, c.back, [0.4, 0, 0], 6)
  })
  const wings = sides.map((s) =>
    rig.joint(body, s * 0.095, 0.03, 0.0, (b) => ball(b, s * 0.01, 0, -0.04, 0.018, 0.07, 0.15, c.back, null, 6)),
  )
  const neck = rig.joint(body, 0, 0.05, 0.15, (b) => b.rod([0, 0, 0], [0, 0.22, 0.04], 0.04, c.body, 6, 0.028))
  const head = rig.joint(neck, 0, 0.22, 0.04, (b) => {
    ball(b, 0, 0.01, 0.02, 0.035, 0.035, 0.05, c.body, null, 6)
    b.rod([0, 0.0, 0.06], [0, -0.008, 0.11], 0.015, 0xd88a3a, 5, 0.006)
    for (const s of sides) ball(b, s * 0.028, 0.02, 0.03, 0.006, 0.006, 0.006, 0x151010, null, 4)
  })
  const legs = sides.map((s) =>
    rig.joint(body, s * 0.05, -0.07, 0.02, (b) => {
      b.rod([0, 0, 0], [0, -0.19, 0.01], 0.012, 0xd88a3a, 4)
      ball(b, 0, -0.19, 0.04, 0.03, 0.004, 0.035, 0xd88a3a, null, 5)
    }),
  )
  return { kind: 'goose', root, body, head, neck, legs, wings, size, low: 0.26, speed: 0.4, run: 1.8, reach: 0.35, bird: true }
}

const makers = { pig, hen, goose }

// plan: { seed, ground(x, z), flocks: [{ kind, n, area: [x0, x1, z0, z1] }],
//   free(x, z) optional: false where an animal may not step }
// A flock may give a spot instead of an area: at: [x, z] and r, its reach.
// A place may move an animal to another area (set a.area, a.x, a.z), hide
// it with a.off, or draw it to food with a.lure = { x, z, until }.
export function livestock(root, plan) {
  const r = rng(plan.seed ^ 913)
  const rig = herd(root, 'Livestock')
  const animals = []
  for (const f of plan.flocks)
    for (let i = 0; i < f.n; i++) {
      const m = makers[f.kind](rig, r)
      const area = f.area || [f.at[0] - (f.r || 2), f.at[0] + (f.r || 2), f.at[1] - (f.r || 2), f.at[1] + (f.r || 2)]
      const [x0, x1, z0, z1] = area
      const a = {
        ...m,
        area,
        x: x0 + r() * (x1 - x0),
        z: z0 + r() * (z1 - z0),
        a: r() * PI * 2,
        v: 0,
        goal: null,
        mode: 'feed',
        until: r() * 4,
        phase: r(),
        dip: 0,
        flap: 0,
        seed: r(),
        box: { x: 0, z: 0, a: 0, w: 0.17 * m.size, l: 0.36 * m.size, room: 0.05, speed: 0, top: 0.8 },
      }
      animals.push(a)
    }
  const mesh = rig.bake(1000)
  mesh.frustumCulled = false
  let emit = null
  const movers = []
  const pick = (a) => {
    const [x0, x1, z0, z1] = a.area
    a.goal = [x0 + r() * (x1 - x0), z0 + r() * (z1 - z0)]
  }
  function think(a, t, threats) {
    if (a.lure && t > a.lure.until) a.lure = null
    // Scatter from the nearest threat close enough to matter.
    let near = null,
      worst = 0
    for (const p of threats) {
      const d = hypot(p.x - a.x, p.z - a.z)
      const fear = (p.reach + a.reach) / max(0.2, d)
      if (fear > 1 && fear > worst) {
        worst = fear
        near = p
      }
    }
    if (near) {
      if (a.mode !== 'flee' && emit && r() < (a.kind === 'pig' ? 0.5 : 0.8)) emit(a.kind === 'pig' ? 'grunt' : a.kind, { x: a.x, z: a.z })
      a.mode = 'flee'
      a.until = t + 0.8 + r() * 0.8
      const away = atan2(a.x - near.x, a.z - near.z) + (r() - 0.5) * 0.8
      a.goal = [a.x + sin(away) * 2.5, a.z + cos(away) * 2.5]
      return
    }
    // Drawn to food on the ground: go to it and feed there.
    if (a.lure) {
      const d = hypot(a.lure.x - a.x, a.lure.z - a.z)
      if (d > 0.5) {
        if (a.mode !== 'walk' || t > a.until) {
          a.mode = 'walk'
          const k = (0.25 + r() * 0.3) / d
          a.goal = [a.lure.x + (a.x - a.lure.x) * k, a.lure.z + (a.z - a.lure.z) * k]
          a.until = t + 4
        }
      } else if (a.mode !== 'feed') {
        a.mode = 'feed'
        a.until = t + 2
      }
      return
    }
    if (t < a.until) return
    // Between flights, feed in one spot for a while, then walk a few steps.
    if (a.mode === 'feed' || a.mode === 'flee') {
      a.mode = 'walk'
      pick(a)
      const d = hypot(a.goal[0] - a.x, a.goal[1] - a.z)
      if (d > 3) a.goal = [a.x + ((a.goal[0] - a.x) * 3) / d, a.z + ((a.goal[1] - a.z) * 3) / d]
      a.until = t + 6
    } else {
      a.mode = 'feed'
      a.until = t + 3 + r() * (a.kind === 'pig' ? 9 : 5)
      if (emit && r() < 0.15) emit(a.kind === 'pig' ? 'grunt' : a.kind, { x: a.x, z: a.z })
    }
  }
  function step(a, t, dt) {
    let want = 0
    if (a.goal && a.mode !== 'feed') {
      const dx = a.goal[0] - a.x,
        dz = a.goal[1] - a.z
      const d = hypot(dx, dz)
      if (d < 0.15) {
        a.goal = null
        if (a.mode === 'walk') a.until = 0
      } else {
        const turn = angle(atan2(dx, dz) - a.a)
        a.a += clamp(turn, -dt * 5, dt * 5)
        want = (a.mode === 'flee' ? a.run : a.speed) * clamp(1 - abs(turn) / 2) * clamp(d / 0.4, 0.3, 1)
      }
    }
    a.v += (want - a.v) * clamp(dt * (a.mode === 'flee' ? 8 : 3))
    const wasX = a.x,
      wasZ = a.z
    a.x += sin(a.a) * a.v * dt
    a.z += cos(a.a) * a.v * dt
    // Stay in the patch, unless drawn out of it to food or put to flight.
    const [x0, x1, z0, z1] = a.area
    const slack = a.lure || a.mode === 'flee' ? a.slack || 0 : 0
    a.x = clamp(a.x, x0 - slack, x1 + slack)
    a.z = clamp(a.z, z0 - slack, z1 + slack)
    // With plan.free(x, z), never into a wall: stop and choose again.
    if (plan.free && (a.x !== wasX || a.z !== wasZ) && !plan.free(a.x, a.z)) {
      a.x = wasX
      a.z = wasZ
      a.v = 0
      a.goal = null
      a.until = 0
    }
    const fly = a.bird && a.mode === 'flee' && a.v > 1
    a.flap += ((fly ? 1 : 0) - a.flap) * clamp(dt * 10)
    a.phase += (a.v * dt) / (a.bird ? 0.09 : 0.32) / a.size
    const dip = a.mode === 'feed' ? 1 : 0
    a.dip += (dip - a.dip) * clamp(dt * 4)
  }
  function pose(a, t) {
    const g = plan.ground(a.x, a.z)
    a.root.position.set(a.x, g + (a.flap ? a.flap * 0.12 * abs(sin(t * 9)) : 0), a.z)
    a.root.rotation.y = a.a
    const swing = a.v > 0.02 ? sin(a.phase * PI * 2) : 0
    const k = clamp(a.v / a.speed)
    if (a.kind === 'pig') {
      a.legs.forEach((l, i) => (l.rotation.x = swing * 0.45 * k * (i === 0 || i === 3 ? 1 : -1)))
      // Rooting: the snout down and working at the ground.
      a.head.rotation.x = a.dip * (0.75 + 0.12 * sin(t * 6 + a.seed * 9)) - 0.1 * (1 - a.dip)
      a.head.rotation.y = a.dip * 0.2 * sin(t * 1.7 + a.seed * 5)
      a.body.position.y = a.low + abs(swing) * 0.012 * k
    } else {
      a.legs.forEach((l, i) => (l.rotation.x = (i ? swing : -swing) * 0.6 * k * (1 - a.flap)))
      // Pecking: quick jabs at the ground with pauses between.
      const jab = a.dip * max(0, sin(t * (a.kind === 'hen' ? 7 : 3) + a.seed * 20)) ** 4
      const bob = a.kind === 'hen' ? 0.15 * sin(a.phase * PI * 2) * k : 0
      if (a.neck) {
        a.neck.rotation.x = a.dip * 1.3 + jab * 0.3 - 0.1
        a.head.rotation.x = -a.dip * 0.6
      } else a.head.rotation.x = a.dip * 0.5 + jab * 1.2 + bob
      a.body.rotation.x = a.dip * (a.neck ? 0.15 : 0.5) + jab * 0.15
      for (const [i, w] of a.wings.entries()) w.rotation.z = (i ? -1 : 1) * a.flap * (0.6 + 0.6 * sin(t * 30))
    }
  }
  return {
    mesh,
    animals,
    movers,
    attach(effect) {
      emit = effect
    },
    // people: the street's sim people; teams: the boxes of carts and horses.
    // more: further threats a place adds, { x, z, reach }, such as dogs.
    update(t, dt, will, people = [], boxes = [], more = null) {
      // Hidden when Will is far from every flock.
      let near = 1e9
      for (const a of animals) if (!a.off) near = min(near, hypot(will.x - a.x, will.z - a.z))
      mesh.visible = near < 100
      movers.length = 0
      if (!mesh.visible) return
      dt = min(dt, 0.1)
      const threats = [{ x: will.x, z: will.z, reach: 0.9 + 0.6 * clamp((will.speed || 0) / 2) }]
      for (const p of people) if (p.index && !p.away && (p.speed || 0) > 1.8) threats.push({ x: p.x, z: p.z, reach: 1 })
      for (const b of boxes) if (b.l > 0.5 && b.speed > 0.2) threats.push({ x: b.x, z: b.z, reach: b.l + 1 })
      if (more) threats.push(...more)
      for (const a of animals) {
        if (a.off) {
          a.root.scale.setScalar(1e-5)
          continue
        }
        if (a.root.scale.x !== a.size) a.root.scale.setScalar(a.size)
        think(a, t, threats)
        step(a, t, dt)
        pose(a, t)
        if (a.kind === 'pig') {
          Object.assign(a.box, { x: a.x, z: a.z, a: a.a, speed: a.v })
          movers.push(a.box)
        }
      }
    },
    things(cards) {
      if (!mesh.visible) return []
      return animals.filter((a) => !a.off).map((a) => ({ x: a.x, y: a.low * a.size, z: a.z, r: a.kind === 'pig' ? 0.35 : 0.2, thing: cards[a.kind] }))
    },
    dispose() {
      mesh.skeleton.dispose()
      mesh.geometry.dispose()
      mesh.material.dispose()
    },
  }
}
