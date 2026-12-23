// Dogs and cats about a place. A dog noses about a spot it keeps to, or
// follows its owner (a drover, say) and noses about when he stops; it gets
// out of the way of Will, of anyone running and of carts and horses. A cat
// sits on a sill or a roof, watches who passes and flicks its tail. All of a
// place's dogs and cats are one skinned mesh.
import { herd } from './rig.js'
import { dogSteps, catSteps, walk } from './beasts.js'
import { finishBuild } from '../world/build.js'
import { blocked } from '../world/solids.js'
import { rng } from '../motion.js'
import { mouthful } from './mouth.js'
import { stir } from '../london/stir.js'
import { track } from './tether.js'

const { sin, cos, PI, abs, max, min, hypot, atan2 } = Math
const clamp = (x, a = 0, b = 1) => max(a, min(b, x))
const angle = (a) => atan2(sin(a), cos(a))

// plan: { seed, ground, dogs: [{ at: [x, z], r, n, kind }], cats: [{ at:
// [x, y, z], a }] }. Followers are added with follow(owner) before bake().
// Optional: coarse (above 1 for lighter bodies) and free(x, z) to judge open
// ground instead of the place's boxes. A place may give a dog a task:
// d.task = { goal: [x, z], pace, mode, until } overrides its own choices
// until the clock passes `until`; d.off hides a dog and stops it.
export function pets(root, plan) {
  return finishBuild(preparePets(root, plan))
}

export function* preparePets(root, plan) {
  const r = rng(plan.seed * 389 + 5)
  r()
  const rig = herd(root, 'Dogs and cats')
  const dogs = [],
    cats = []
  let n = 0
  function* addDog(spot, owner = null) {
    const m = yield* dogSteps(rig, rig.top, plan.seed * 17 + ++n * 101, spot?.kind || null, plan.coarse || 1)
    const [x, z] = spot ? spot.at : [owner.x, owner.z]
    const d = {
      m,
      spot,
      owner,
      x,
      z,
      a: r() * PI * 2,
      v: 0,
      goal: null,
      mode: 'nose',
      until: r() * 3,
      head: 0,
      // Whether it can stand at a place (src/ideas/stages/beasts.js).
      free: (x, z) => free(x, z),
    }
    // Some have found something: a bone, or a loaf off a stall.
    const pick = m.seed * 7.3 - Math.floor(m.seed * 7.3)
    if (pick < 0.4 && m.named.head) {
      const found = [pick < 0.27 ? 'bone' : 'loaf', m.mouth, pick < 0.27 ? 0.85 : 0.6]
      d.mouth = mouthful(rig, m.named.head, ...found)
      // Made again for a close view, it still has it, until it puts it down.
      const again = m.again
      m.again = function* (rig) {
        const n = yield* again(rig)
        if (d.mouth.full) {
          const own = mouthful(rig, n.named.head, ...found)
          n.keep = () => void (own.full && !d.mouth.full && own.hide())
        }
        return n
      }
    }
    dogs.push(d)
    return d
  }
  for (const spot of plan.dogs || []) for (let i = 0; i < (spot.n || 1); i++) yield* addDog(spot)
  for (const spot of plan.cats || []) {
    const m = yield* catSteps(rig, rig.top, plan.seed * 23 + ++n * 97, plan.coarse || 1)
    m.root.position.set(...spot.at)
    m.root.rotation.y = spot.a || 0
    // And now and then a cat has a fish.
    const c = { m, spot, look: 0, flick: 0 }
    if (m.seed * 5.7 - Math.floor(m.seed * 5.7) < 0.3) c.mouth = mouthful(rig, m.named.head, 'fish', m.mouth, 0.55)
    cats.push(c)
  }
  for (const f of plan.followers || []) yield* addDog(null, f)
  const mesh = dogs.length || cats.length ? rig.bake(1000) : null
  if (mesh) mesh.frustumCulled = false
  let emit = null,
    solids = () => []
  const free = (x, z) => {
    if (plan.free) return plan.free(x, z)
    const b = solids() || []
    return !b.length || !blocked(b, x, z, 0.25)
  }
  function choose(d) {
    // A new place to nose at, near the spot or near the owner.
    const [cx, cz] = d.owner ? [d.owner.x - sin(d.owner.a) * 2, d.owner.z - cos(d.owner.a) * 2] : d.spot.at
    // On a chain he goes round the stake and not across it.
    if (d.tether) {
      const from = atan2(d.x - cx, d.z - cz)
      for (let k = 0; k < 6; k++) {
        const a = from + (r() < 0.5 ? -1 : 1) * (0.5 + 0.8 * r()), g = [cx + sin(a) * track, cz + cos(a) * track]
        if (free(...g)) return g
      }
      return [d.x, d.z]
    }
    const R = d.owner ? 2.5 : d.spot.r || 5
    for (let k = 0; k < 6; k++) {
      const a = r() * PI * 2,
        q = R * Math.sqrt(r())
      const g = [cx + sin(a) * q, cz + cos(a) * q]
      if (free(...g)) return g
    }
    return [cx, cz]
  }
  // A start, and what was in the mouth is on the ground.
  function letFall(d, t) {
    const k = d.m.size
    d.mouth.drop(t, d.x + sin(d.a) * 0.45 * k, plan.ground(d.x, d.z) + 0.5 * k, d.z + cos(d.a) * 0.45 * k, d.a, d)
  }
  // Snatch it back once things are quiet.
  function fetch(d, t) {
    const m = d.mouth
    if (m.full || t - m.since < 2.5) return
    const p = m.piece
    if (!p) return m.take()
    if (t - m.since > 40) return m.take(t + 60)
    if (p.held) return
    if (hypot(p.x - d.x, p.z - d.z) < 0.55) m.take()
    else if (!d.task) d.task = { goal: [p.x, p.z], pace: 1.1, mode: 'fetch', near: 0.45, until: t + 3 }
  }
  // A crash or a shout close by is enough to make a dog drop its find.
  const off = stir.on((e) => {
    if (e.kind !== 'noise' || e.loud < 0.6 || e.by === 'drop') return
    for (const d of dogs) if (d.mouth?.full && !d.off && hypot(e.x - d.x, e.z - d.z) < 3) d.scare = true
  })
  function think(d, t, threats) {
    // A task the place has set: chase, fetch, go to food.
    if (d.task) {
      if (t < d.task.until) {
        d.goal = d.task.goal
        d.mode = d.task.mode || 'task'
        return
      }
      d.task = null
      d.mode = 'nose'
      d.until = 0
    }
    // Out of the way of whatever comes too close.
    let worst = null,
      most = 0
    for (const p of threats) {
      const dist = hypot(p.x - d.x, p.z - d.z)
      const fear = p.reach / max(0.2, dist)
      if (fear > 1 && fear > most) {
        most = fear
        worst = p
      }
    }
    if (d.mouth && (d.scare || most > 1.5)) letFall(d, t)
    d.scare = false
    if (worst) {
      if (d.mode !== 'shy' && emit && r() < 0.25) emit('bark', { x: d.x, z: d.z })
      d.mode = 'shy'
      d.until = t + 1 + r()
      // Off to the side of the threat's way, rather than straight ahead of it.
      const away = atan2(d.x - worst.x, d.z - worst.z)
      const side = worst.a !== undefined ? worst.a + (angle(away - worst.a) > 0 ? PI / 2 : -PI / 2) : away
      for (const a of [side, away, side + 0.6, side - 0.6]) {
        const g = [d.x + sin(a) * (worst.reach + 1), d.z + cos(a) * (worst.reach + 1)]
        if (free(...g)) {
          d.goal = g
          break
        }
      }
      return
    }
    if (d.owner) {
      // Keep up with the owner, then nose about near him while he stands.
      const far = hypot(d.owner.x - d.x, d.owner.z - d.z)
      if (far > 3.5 || (d.owner.speed > 0.2 && far > 2.2)) {
        d.mode = 'follow'
        d.goal = [d.owner.x - sin(d.owner.a) * 1.6 + cos(d.owner.a) * 0.7, d.owner.z - cos(d.owner.a) * 1.6 - sin(d.owner.a) * 0.7]
        return
      }
    }
    if (t < d.until) return
    if (d.mode === 'sniff') {
      d.mode = 'nose'
      d.goal = choose(d)
      d.until = t + 8
    } else {
      d.mode = 'sniff'
      d.goal = null
      d.until = t + 2 + r() * 5
    }
  }
  function move(d, t, dt) {
    let want = 0
    // Watched closely, it stands where it is and looks back.
    const eye = d.heed
    d.heed = null
    if (eye) {
      d.goal = d.cue?.goal || null
      d.until = max(d.until, t + 1.5)
      if (d.mode !== 'watched') d.mode = 'watched'
      // Round to him, if he is behind it (src/ideas/stages/beasts.js).
      const to = d.cue?.face ?? null
      if (to !== null) {
        const turn = angle(to - d.a)
        d.a += clamp(turn * 3, -2, 2) * dt
        d.shift = 0.3 * clamp(abs(turn) * 4)
      }
    } else if (d.mode === 'watched') {
      d.mode = 'sniff'
      d.shift = 0
    }
    if (d.goal) {
      const dx = d.goal[0] - d.x,
        dz = d.goal[1] - d.z
      const dist = hypot(dx, dz)
      if (dist < (d.task?.near || 0.2)) {
        d.goal = null
        if (d.mode === 'nose' || d.mode === 'shy') d.until = 0
      } else {
        const turn = angle(atan2(dx, dz) - d.a)
        const quick = eye ? 2.4 : 4
        d.a += clamp(turn * (eye ? 3 : 60), -dt * quick, dt * quick)
        const pace = (eye && d.cue?.pace) || d.task?.pace || (d.mode === 'shy' ? 2.2 : d.mode === 'follow' ? max(1.1, (d.owner?.speed || 0) * 1.4) : 0.7)
        want = pace * clamp(1 - abs(turn) / 2) * clamp(dist / 0.5, 0.3, 1)
      }
    }
    d.v += (want - d.v) * clamp(dt * 4)
    let nx = d.x + sin(d.a) * d.v * dt,
      nz = d.z + cos(d.a) * d.v * dt
    if (d.tether) {
      const [cx, cz] = d.spot.at, far = hypot(nx - cx, nz - cz) || 1, to = clamp(far, 0.62, track + 0.16) / far
      nx = cx + (nx - cx) * to
      nz = cz + (nz - cz) * to
    }
    // Into a solid only if already in one (and so getting out of it).
    if (d.v < 0.01 || free(nx, nz) || !free(d.x, d.z)) {
      d.x = nx
      d.z = nz
    } else {
      d.goal = null
      d.v = 0
      d.until = 0
    }
    const m = d.m
    m.root.position.set(d.x, plan.ground(d.x, d.z), d.z)
    m.root.rotation.y = d.a
    // Nose down while sniffing and on the scent, up when trotting.
    const down = d.mode === 'sniff' ? 1 : d.mode === 'nose' ? 0.45 : 0
    d.head += (down - d.head) * clamp(dt * 3)
    const to = eye ? clamp(angle(atan2(eye[0] - d.x, eye[2] - d.z) - d.a), -0.9, 0.9) : 0
    d.look = (d.look || 0) + (to - (d.look || 0)) * clamp(dt * 4)
    walk(m, t, dt, max(d.v, eye ? d.shift || 0 : 0), d.head * 0.9, eye || abs(d.look) > 0.05 ? d.look : d.mode === 'sniff' ? 0.4 * sin(t * 0.9 + m.seed * 6) : 0)
    // The teeth hold what it carries.
    if (d.mouth?.full && m.named.jaw) m.named.jaw.rotation.x = 0.14
    if (eye && d.cue?.sound && emit) {
      emit(d.cue.sound, { x: d.x, z: d.z })
      d.cue.sound = null
    }
    // The tail wags while it noses about.
    m.named.tail.rotation.y += (d.mode === 'shy' || eye ? 0 : 0.35) * sin(t * 9 + m.seed * 5)
  }
  return {
    mesh,
    dogs,
    cats,
    attach(effect, blocks) {
      emit = effect
      if (blocks) solids = typeof blocks === 'function' ? blocks : () => blocks
    },
    // threats: { x, z, reach, a } for Will, runners and moving teams.
    update(t, dt, will, threats) {
      if (!mesh) return
      let near = 1e9
      for (const d of dogs) if (!d.off) near = min(near, hypot(will.x - d.x, will.z - d.z))
      for (const c of cats) near = min(near, hypot(will.x - c.spot.at[0], will.z - c.spot.at[2]))
      mesh.visible = near < 90
      if (!mesh.visible) return
      dt = min(dt, 0.1)
      for (const d of dogs) {
        if (d.off) {
          d.m.root.scale.setScalar(1e-5)
          continue
        }
        // A follower is out of sight with its owner, and comes back at his heel.
        if (d.owner?.away) {
          d.m.root.scale.setScalar(1e-5)
          d.x = d.owner.x
          d.z = d.owner.z
          d.mode = 'follow'
          continue
        }
        d.m.root.scale.setScalar(d.m.size)
        if (!d.heed) think(d, t, threats)
        // It puts down what it has, for a hand held out to it.
        if (d.heed && d.cue?.free && d.mouth?.full) {
          letFall(d, t)
          if (d.mouth.full) d.mouth.hide()
        }
        d.scare &&= !d.heed
        if (d.mouth && d.mode !== 'shy' && !d.heed) fetch(d, t)
        move(d, t, dt)
      }
      for (const c of cats) {
        // Watch Will while he is near; otherwise look about now and then.
        const dx = will.x - c.spot.at[0],
          dz = will.z - c.spot.at[2]
        const turn = angle(atan2(dx, dz) - (c.spot.a || 0))
        // Crowded, a cat opens its mouth; left alone, it finds another.
        if (c.mouth?.full && hypot(dx, dz) < 1.3 && abs(will.y ?? 0) < 9 && c.spot.at[1] - plan.ground(c.spot.at[0], c.spot.at[2]) < 1.6 && will.speed > 2) {
          const a = c.spot.a || 0
          c.mouth.drop(t, c.spot.at[0] + sin(a) * 0.12, c.spot.at[1] + 0.2, c.spot.at[2] + cos(a) * 0.12, a, c)
        } else if (c.mouth && !c.mouth.full && hypot(dx, dz) > 12 && t - c.mouth.since > 30) c.mouth.take()
        const eye = c.heed
        c.heed = null
        const round = eye ? angle(atan2(eye[0] - c.spot.at[0], eye[2] - c.spot.at[2]) - (c.spot.a || 0)) : turn
        const want = eye || (hypot(dx, dz) < 8 && abs(turn) < 1.8) ? clamp(round, -1.1, 1.1) : 0.6 * sin(t * 0.13 + c.m.seed * 9) ** 5
        c.look += (want - c.look) * clamp(dt * 2.5)
        c.m.named.neck.rotation.y = c.look * 0.4
        c.m.named.head.rotation.y = c.look * 0.6
        c.m.named.head.rotation.x = 0.08 * sin(t * 0.4 + c.m.seed * 3)
        c.m.named.tail.rotation.y = 0.12 * sin(t * 2.3 + c.m.seed * 7) ** 7
      }
      rig.near(will.x, will.z)
    },
    things(cards) {
      if (!mesh?.visible) return []
      return [
        ...dogs.filter((d) => !d.owner?.away && !d.off).map((d) => ({ x: d.x, y: plan.ground(d.x, d.z) + 0.45 * d.m.size, z: d.z, r: 0.35, head: d.m.named?.head, body: d.m, beast: d, thing: cards[d.card] || cards.cur })),
        ...cats.map((c) => ({ x: c.spot.at[0], y: c.spot.at[1] + 0.15, z: c.spot.at[2], r: 0.2, head: c.m.named.head, body: c.m, beast: c, thing: cards.cat })),
      ]
    },
    dispose() {
      off()
      if (!mesh) return
      mesh.removeFromParent()
      mesh.skeleton.dispose()
      mesh.geometry.dispose()
      mesh.material.dispose()
    },
  }
}
