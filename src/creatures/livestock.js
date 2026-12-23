// Pigs, hens and geese loose in a place. A place hands over flocks, each a
// kind, a number and a patch of ground; the animals wander inside it, root or
// peck, and scatter from anyone running, from Will coming close and from a
// cart. All of them in one place are one skinned mesh, so one draw.
import { herd } from './rig.js'
import { pig } from './pigs.js'
import { hen, goose } from './poultry.js'
import { rng } from '../motion.js'

const { sin, cos, PI, abs, max, min, hypot, atan2 } = Math
const clamp = (x, a = 0, b = 1) => max(a, min(b, x))
const angle = (a) => atan2(sin(a), cos(a))

const makers = { pig, hen, goose }

// plan: { seed, ground(x, z), flocks: [{ kind, n, area: [x0, x1, z0, z1] }],
//   free(x, z) optional: false where an animal may not step }
// A flock may give a spot instead of an area: at: [x, z] and r, its reach.
// A place may move an animal to another area (set a.area, a.x, a.z), hide
// it with a.off, or draw it to food with a.lure = { x, z, until }.
// Built an animal at a step; livestock() makes them all at once.
export function livestock(root, plan) {
  const steps = livestockSteps(root, plan)
  for (;;) {
    const { done, value } = steps.next()
    if (done) return value
  }
}
export function* livestockSteps(root, plan) {
  const r = rng(plan.seed ^ 913)
  const rig = herd(root, 'Livestock')
  const animals = []
  for (const f of plan.flocks)
    for (let i = 0; i < f.n; i++) {
      // Every few hens have a cock among them (`cock`, how many), or the flock
      // has one.
      const m = makers[f.kind](rig, r, f.kind === 'hen' ? i % (f.cock || f.n) === 0 && f.n > 2 : undefined)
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
      yield
    }
  // Any of them near one another, for a close look at one.
  for (const a of animals) a.mates = animals.filter((b) => b.kind === a.kind)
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
    // Scatter from the nearest threat close enough to matter. In a close view
    // it stands its ground until a thing is all but on it.
    const bold = a.heed || a.cue ? 0.45 : 1
    let near = null,
      worst = 0
    for (const p of threats) {
      const d = hypot(p.x - a.x, p.z - a.z)
      const fear = ((p.reach + a.reach) * bold) / max(0.2, d)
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
    if (t < a.until || a.cue?.still || a.cue?.to) return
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
    // Watched closely (src/ideas/observe.js), it stands with its head up.
    const watched = !!a.heed
    a.heed = null
    if (a.cue?.still) a.goal = null
    if (watched && a.mode !== 'flee') {
      a.goal = null
      a.mode = 'feed'
      a.until = Math.max(a.until, t + 2)
    }
    // What a close look asks of it, or of one beside it: to walk out of the
    // way, to turn about on the spot, or to make its noise (src/ideas/stages/beasts.js).
    const sent = a.mode !== 'flee' && a.cue?.to
    if (sent) {
      const there = hypot(sent[0] - a.x, sent[1] - a.z) < 0.3
      a.goal = there ? null : sent
      a.mode = there ? 'feed' : 'walk'
    }
    if (a.cue?.face !== undefined) {
      const turn = clamp(angle(a.cue.face - a.a) * 3, -1, 1) * (a.cue.quick || 0.8) * dt
      a.a += turn
      a.phase += abs(turn) * (a.bird ? 1.6 : 0.7)
    }
    if (a.cue?.sound && emit) emit(a.cue.sound, { x: a.x, z: a.z })
    if (a.cue) a.cue.sound = null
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
        want = (a.mode === 'flee' ? a.run : sent ? a.speed * 1.8 : a.speed) * clamp(1 - abs(turn) / 2) * clamp(d / 0.4, 0.3, 1)
      }
    }
    a.v += (want - a.v) * clamp(dt * (a.mode === 'flee' ? 8 : 3))
    const wasX = a.x,
      wasZ = a.z
    a.x += sin(a.a) * a.v * dt
    a.z += cos(a.a) * a.v * dt
    // Stay in the patch, unless drawn out of it to food or put to flight. One
    // that has been out walks back: it goes no farther, and is not put back.
    const [x0, x1, z0, z1] = a.area
    const slack = a.lure || a.mode === 'flee' ? a.slack || 0 : 0
    a.x = clamp(a.x, min(x0 - slack, wasX), max(x1 + slack, wasX))
    a.z = clamp(a.z, min(z0 - slack, wasZ), max(z1 + slack, wasZ))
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
    const dip = watched || a.cue?.dip !== undefined ? a.cue?.dip || 0 : a.mode === 'feed' ? 1 : 0
    a.dip += (dip - a.dip) * clamp(dt * 4)
  }
  function pose(a, t) {
    const g = plan.ground(a.x, a.z)
    a.root.position.set(a.x, g + (a.flap ? a.flap * 0.12 * abs(sin(t * 9)) : 0), a.z)
    a.root.rotation.y = a.a
    const round = a.cue?.face !== undefined ? clamp(abs(angle(a.cue.face - a.a)) * 2) * 0.55 : 0
    const swing = a.v > 0.02 || round > 0.02 ? sin(a.phase * PI * 2) : 0
    const k = clamp(max(a.v / a.speed, round))
    a.pose(a, t, swing, k)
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
      rig.near(will.x, will.z)
    },
    things(cards) {
      if (!mesh.visible) return []
      return animals.filter((a) => !a.off).map((a) => ({ x: a.x, y: plan.ground(a.x, a.z) + a.low * a.size, z: a.z, r: a.kind === 'pig' ? 0.35 : 0.2, head: a.kind === 'pig' ? a.named?.head : null, body: a.again ? a : null, beast: a, thing: cards[a.kind] }))
    },
    dispose() {
      mesh.skeleton.dispose()
      mesh.geometry.dispose()
      mesh.material.dispose()
    },
  }
}
