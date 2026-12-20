// Carts and pack horses on a place's carriageway. A place hands over its
// routes (see README.md); this keeps a small pool of teams, sends them along
// the routes, stops them for anyone in the way and tells the street's sim
// where they stand so people walk round them and Will cannot pass through.
import * as T from 'three'
import { herd } from './rig.js'
import { horse, horseKind, rider, bridle } from './horse.js'
import { cart as buildCart, loads } from './cart.js'
import { cartHarness, packHarness } from './harness.js'
import { leader } from './carter.js'
import { distant } from '../cheap/distant.js'
import { rng } from '../motion.js'

const { sin, cos, abs, max, min, hypot, atan2, ceil, floor, sqrt } = Math
const clamp = (x, a = 0, b = 1) => max(a, min(b, x))
const angle = (a) => atan2(sin(a), cos(a))

// A route as a smooth line, measured along its length.
export function course(points) {
  const dense = []
  const P = points
  const cr = (a, b, c, d, t) =>
    0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t)
  for (let i = 0; i < P.length - 1; i++) {
    const p0 = P[max(0, i - 1)],
      p1 = P[i],
      p2 = P[i + 1],
      p3 = P[min(P.length - 1, i + 2)]
    const n = max(1, ceil(hypot(p2[0] - p1[0], p2[1] - p1[1]) / 0.25))
    for (let k = 0; k < n; k++) {
      const t = k / n
      dense.push([cr(p0[0], p1[0], p2[0], p3[0], t), cr(p0[1], p1[1], p2[1], p3[1], t)])
    }
  }
  dense.push(P.at(-1))
  const run = [0]
  for (let i = 1; i < dense.length; i++)
    run.push(run[i - 1] + hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]))
  const length = run.at(-1)
  function point(s) {
    s = clamp(s, 0, length)
    let lo = 0,
      hi = run.length - 1
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1
      if (run[m] <= s) lo = m
      else hi = m
    }
    const f = (s - run[lo]) / (run[hi] - run[lo] || 1)
    return [dense[lo][0] + (dense[hi][0] - dense[lo][0]) * f, dense[lo][1] + (dense[hi][1] - dense[lo][1]) * f]
  }
  function at(s) {
    const [x, z] = point(s)
    const [x0, z0] = point(s - 0.6),
      [x1, z1] = point(s + 0.6)
    return { x, z, a: atan2(x1 - x0, z1 - z0) }
  }
  // How far along the line its nearest point to (x, z) lies.
  function closest(x, z) {
    let best = 0,
      most = Infinity
    for (let i = 0; i < dense.length; i++) {
      const d = hypot(dense[i][0] - x, dense[i][1] - z)
      if (d < most) {
        most = d
        best = run[i]
      }
    }
    return best
  }
  return { length, at, point, closest }
}

const pick = (r, list) => list[floor(r() * list.length)]

// plan: { seed, routes, narrows, night, ground, teams: { cart, pack } }
// A route is { kind: 'cart' | 'pack' | 'any', path: [[x, z], …], every: [lo, hi]
// seconds between departures, stands: [{ at: metres along, wait: [lo, hi],
// chance }], rate: [morning, dusk, night] }.
export function traffic(root, plan) {
  const ground = plan.ground
  const r = rng(plan.seed * 977 + 31)
  r()
  const group = new T.Group()
  group.name = 'Traffic'
  root.add(group)
  const rig = herd(group, 'Traffic • horses and carts')
  const teams = []
  const counts = plan.teams || { cart: 4, pack: 2 }
  let n = 0
  for (const kind of ['cart', 'pack'])
    for (let i = 0; i < counts[kind]; i++) {
      const seed = plan.seed * 31 + 1013 * ++n
      teams.push(makeTeam(kind, seed, n))
    }
  const mesh = rig.bake(2000)
  mesh.frustumCulled = false
  const far = distant(group, teams.length, ground)
  const routes = plan.routes.map((d) => ({ ...d, line: course(d.path), next: d.first ?? 5 + r() * 10 }))
  function makeTeam(kind, seed, i) {
    const tr = rng(seed)
    tr()
    const spec = horseKind(seed, kind)
    const model = horse(rig, rig.top, spec)
    const load = kind === 'cart' ? loads[(i + floor(tr() * 2)) % loads.length] : tr() < 0.6 ? 'panniers' : 'sacks'
    if (kind === 'cart') cartHarness(rig, model, seed)
    else packHarness(rig, model, seed, load)
    const wagon = kind === 'cart' ? buildCart(rig, rig.top, seed, load, spec) : null
    const man = leader(group, 600 + (seed % 380), kind === 'pack' ? pick(tr, ['porter', 'player']) : 'porter')
    man.visible = false
    const size = spec.height / 1.55
    return {
      kind,
      spec,
      model,
      load,
      gait: rider(model),
      wagon,
      man,
      size,
      route: null,
      s: 0,
      v: 0,
      cruise: (kind === 'cart' ? 1.05 : 1.25) * (0.92 + tr() * 0.16),
      state: 'off',
      until: 0,
      stand: null,
      x: 0,
      z: 0,
      a: 0,
      hide: true,
      clatter: 0,
      boxes: [],
      man_: { x: 0, z: 0, a: 0, speed: 0 },
    }
  }
  // Every bone of a team out of sight: its root scaled to nothing.
  function show(t, on) {
    t.model.root.visible = on
    t.model.root.scale.setScalar(on ? t.spec.height / 1.55 : 1e-5)
    if (t.wagon) t.wagon.root.scale.setScalar(on ? 1 : 1e-5)
    t.man.visible = on
    t.hide = !on
  }
  for (const t of teams) show(t, false)

  let sim = null,
    emit = null
  const movers = []
  let period = 0,
    clock = 0
  const tug = new T.Vector3(),
    hand = new T.Vector3()

  function launch(t, route, start = 0) {
    t.route = route
    t.s = start
    t.v = 0
    t.off = 0
    t.wait = 0
    t.state = 'go'
    t.stand = null
    t.stands = (route.stands || []).filter((q) => r() < (q.chance ?? 1)).map((q) => ({ ...q }))
    const p = route.line.at(t.s)
    Object.assign(t, p)
    show(t, true)
    t.gait.reset()
    t.fresh = true
  }
  function retire(t) {
    t.route = null
    t.state = 'off'
    show(t, false)
  }
  // The night's one standing cart.
  function park(t, spot) {
    t.route = null
    t.state = 'night'
    t.v = 0
    t.x = spot.at[0]
    t.z = spot.at[1]
    t.a = spot.a
    show(t, true)
    t.gait.reset()
    t.fresh = true
  }
  // How far the way ahead is clear, from the horse's nose, for a team going
  // at heading a. People, the dog and other teams all count.
  function clearAhead(t, people, dog, shift = 0) {
    const f = [sin(t.a), cos(t.a)],
      left = [cos(t.a), -sin(t.a)]
    const nose = [t.x + f[0] * 1.3 * t.size + left[0] * shift, t.z + f[1] * 1.3 * t.size + left[1] * shift]
    const half = (t.kind === 'pack' ? 0.62 : 0.5) * t.size
    let clear = 9
    t.why = ''
    const test = (x, z, rad, wideLeft = 0, why = '') => {
      const dx = x - nose[0],
        dz = z - nose[1]
      const along = dx * f[0] + dz * f[1],
        lat = dx * left[0] + dz * left[1]
      if (along < -0.6 || along > 6) return
      if (lat > half + rad + 0.18 + wideLeft || lat < -half - rad - 0.18) return
      if (along - rad < clear) {
        clear = along - rad
        t.why = why
      }
    }
    for (const p of people) if (!p.away) test(p.x, p.z, p.r || 0.28, 0.75, 'person ' + p.index)
    if (dog && dog.speed !== undefined) test(dog.x, dog.z, 0.3, 0.75, 'dog')
    for (const o of teams)
      if (o !== t && !o.hide)
        for (const b of o.boxes) {
          // The nearest point of the other's box, roughly: test its ends and middle.
          for (const k of [-1, 0, 1]) test(b.x + sin(b.a) * b.l * k, b.z + cos(b.a) * b.l * k, b.w, 0, 'team')
        }
    return clear
  }
  // Wait outside a narrow place while a team coming the other way is in it.
  function held(t) {
    for (const q of plan.narrows || []) {
      const ahead = [t.x + sin(t.a) * 5, t.z + cos(t.a) * 5]
      const inside = hypot(t.x - q.x, t.z - q.z) < q.r
      if (inside || hypot(ahead[0] - q.x, ahead[1] - q.z) > q.r) continue
      for (const o of teams)
        if (o !== t && !o.hide && o.state !== 'off' && hypot(o.x - q.x, o.z - q.z) < q.r + 2 && cos(o.a - t.a) < 0.3) return true
    }
    return false
  }
  function drive(t, dt, people, dog) {
    const route = t.route
    const line = route.line
    // Stand to load or unload where the route says.
    const stand = t.stands.find((q) => !q.done && q.at > t.s - 0.2)
    let target = t.cruise
    if (t.state === 'stand') {
      target = 0
      if (clock > t.until) {
        t.state = 'go'
        if (t.stand) t.stand.done = true
        t.stand = null
      }
    }
    if (stand && t.state === 'go') {
      const gap = stand.at - t.s
      target = min(target, sqrt(max(0, 2 * 0.5 * gap)))
      if (gap < 0.05) {
        t.state = 'stand'
        t.stand = stand
        t.until = clock + stand.wait[0] + r() * (stand.wait[1] - stand.wait[0])
      }
    }
    const end = line.length - t.s
    target = min(target, sqrt(max(0, 2 * 0.6 * end)) + 0.05)
    let clear = clearAhead(t, people, dog)
    // Someone standing in the way and not moving off: after a short wait the
    // carter leads the team a little to one side to pass, if that side is
    // clear, and back to the line of the route afterwards.
    t.off ??= 0
    // Will in the way is waited on longer: he may mean to stop the cart.
    t.wait = clear < 2.5 && t.why.startsWith('person') ? (t.wait || 0) + dt : 0
    const patience = t.why === 'person 0' ? 10 : 2.5
    let aim = 0
    if (t.wait > patience || (t.off && clear < 4)) {
      aim = t.off
      let best = clear
      for (const o of [0, -1.2, 1.2]) {
        const c = clearAhead(t, people, dog, o - t.off)
        if (c > best + 0.5 || (c > 3 && abs(o) < abs(aim))) {
          best = c
          aim = o
        }
      }
      clear = clearAhead(t, people, dog)
    }
    t.off += clamp(aim - t.off, -0.5 * dt, 0.5 * dt)
    // Stop short of anyone in front, never closer than 0.6 m.
    target = min(target, sqrt(max(0, 2 * 1.1 * (clear - 0.6))))
    if (held(t)) target = 0
    t.blocked = clear < 1.4 || target < 0.05
    t.v += clamp(target - t.v, -2.2 * dt, 0.55 * dt)
    if (t.v < 0.02 && target < 0.02) t.v = 0
    t.s = min(line.length, t.s + t.v * dt)
    const p = line.at(t.s)
    t.x = p.x + cos(p.a) * t.off
    t.z = p.z - sin(p.a) * t.off
    t.a = p.a
    if (end < 0.05) t.arrived = true
  }
  // The boxes the sim keeps people out of.
  function boxes(t) {
    const out = (t.boxes.length = 0, t.boxes)
    if (t.hide) return out
    const room = t.v < 0.1 ? 0.3 : 0.15
    const c = t.size
    const w = t.kind === 'pack' ? 0.64 * c : 0.4 * c
    out.push({ x: t.x + sin(t.a) * 0.18 * c, z: t.z + cos(t.a) * 0.18 * c, a: t.a, w, l: 1.12 * c, room, speed: t.v, top: 2 })
    if (t.wagon) {
      const wg = t.wagon
      const mid = (wg.back + wg.nose) / 2,
        half = (wg.nose - wg.back) / 2
      out.push({ x: wg.x + sin(wg.a) * mid, z: wg.z + cos(wg.a) * mid, a: wg.a, w: wg.halfWidth, l: half, room, speed: t.v, top: 2 })
    }
    out.push({ x: t.man_.x, z: t.man_.z, a: t.a, w: 0.2, l: 0.2, room: 0.05, speed: t.v, top: 2 })
    return out
  }
  function place(t, dt, will, detail) {
    const body = { x: t.x, z: t.z, a: t.a, speed: t.v, ground }
    if (t.fresh) t.gait.reset()
    const steps = t.gait.update(clock, dt, body, detail)
    // Shafts ride in the tugs of the cart saddle.
    if (t.wagon) {
      t.model.trunk.updateWorldMatrix(true, false)
      tug.set(0, -0.1, 0.3).applyMatrix4(t.model.trunk.matrixWorld)
      const w = t.wagon.follow(tug, ground, t.fresh ? t.a : null)
      t.wagon.x = w.x
      t.wagon.z = w.z
      t.wagon.a = w.a
    }
    t.fresh = false
    // The leader walks at the near side of the head, a hand on the bridle.
    const c = t.size
    const lx = t.x + cos(t.a) * 0.78 * c + sin(t.a) * 0.95 * c,
      lz = t.z - sin(t.a) * 0.78 * c + cos(t.a) * 0.95 * c
    t.man_.x = lx
    t.man_.z = lz
    t.man_.a = t.a
    t.man_.speed = t.v
    const d = hypot(will.x - t.x, will.z - t.z)
    const near = d < 26
    t.man.visible = near
    t.far = !near && d < 93
    if (near) {
      bridle(t.model, hand, 1)
      const turn = angle(atan2(will.x - lx, will.z - lz) - t.a)
      const look = d < 6 && abs(turn) < 1.4 ? { yaw: clamp(turn, -1, 1), pitch: 0 } : t.v < 0.05 ? { yaw: -0.9, pitch: 0.05 } : null
      t.man.update(clock, dt, lx, ground(lx, lz), lz, t.a, t.v, hand, look)
    }
    // Sounds: each hoof as it lands, the tyres on the stones, a snort.
    if (emit && d < 20) {
      for (const e of steps) {
        if (e === 'snort') emit('snort', { x: t.x + sin(t.a) * 1.3, z: t.z + cos(t.a) * 1.3 })
        else if (e.wx !== undefined) emit('hoof', { x: e.wx, z: e.wz })
      }
      if (t.wagon && t.v > 0.15 && clock > t.clatter) {
        t.clatter = clock + 0.32 + 0.12 * r()
        emit('wheel', { x: t.wagon.x, z: t.wagon.z })
      }
    }
  }
  return {
    group,
    mesh,
    teams,
    movers,
    attach(s, effect) {
      sim = s
      emit = effect
      if (sim) sim.movers = movers
    },
    update(t, dt, will, people, dog, hour) {
      clock = t
      if (hour !== period) {
        period = hour
        // A change of the hour clears the street; at night one cart stands.
        for (const team of teams) retire(team)
        if (period === 2 && plan.night) {
          const team = teams.find((q) => q.kind === 'cart')
          if (team) park(team, plan.night)
        }
        for (const route of routes) route.next = t + 2 + r() * 8
      }
      // Departures.
      for (const route of routes) {
        const rate = route.rate?.[period] ?? [1, 0.4, 0][period]
        if (!rate || t < route.next) continue
        const start = route.line.at(0)
        if (hypot(will.x - start.x, will.z - start.z) < 16) {
          route.next = t + 3
          continue
        }
        const free = teams.filter((q) => q.state === 'off' && (route.kind === 'any' || q.kind === route.kind))
        if (free.length) launch(free[floor(r() * free.length)], route)
        const [lo, hi] = route.every || [30, 70]
        route.next = t + (lo + r() * (hi - lo)) / rate
      }
      const crowd = sim ? sim.people : people
      movers.length = 0
      for (const team of teams) {
        if (team.state === 'off') continue
        if (team.state === 'held' && team.v) {
          team.x += sin(team.a) * team.v * dt
          team.z += cos(team.a) * team.v * dt
        }
        if (team.route) {
          drive(team, dt, crowd, dog)
          // Gone from the end of the route, once Will is not close by.
          if (team.arrived) {
            const end = team.route.line.at(team.route.line.length)
            if (hypot(will.x - end.x, will.z - end.z) > 12) {
              team.arrived = false
              retire(team)
              continue
            }
          }
        }
        const d = hypot(will.x - team.x, will.z - team.z)
        // Far teams are drawn but not walked leg by leg; beyond sight, hidden.
        const visible = d < 140
        if (visible === team.hide) show(team, visible)
        if (!visible) continue
        // Near teams are walked leg by leg every frame, far ones every fourth.
        team.tick = (team.tick || 0) + 1
        team.lag = (team.lag || 0) + dt
        if (d < 45 || team.tick % 4 === 0 || team.fresh) {
          place(team, team.lag, will, 1)
          team.lag = 0
        }
        movers.push(...boxes(team))
      }
      // Leaders too far to model are drawn with the far walkers.
      far(
        teams.filter((q) => q.far && !q.hide).map((q, i) => ({ x: q.man_.x, z: q.man_.z, angle: q.a, speed: q.v, index: i, d: q.man.profile })),
        will,
        t,
        26,
      )
      if (plan.extra) movers.push(...plan.extra())
    },
    // What the pointer can name.
    things(cards) {
      const out = []
      for (const t of teams) {
        if (t.hide) continue
        const c = t.size
        out.push({ x: t.x + sin(t.a) * 0.2 * c, y: 1.25 * c, z: t.z + cos(t.a) * 0.2 * c, r: 0.75 * c, tall: 0.45, thing: t.kind === 'cart' ? cards.carthorse : cards.packhorse })
        if (t.wagon) {
          const p = t.wagon.point(0, 0.6, -0.1)
          out.push({ x: p.x, y: p.y, z: p.z, r: 1.0, thing: cards[t.load] || cards.cart })
        }
        if (t.man.visible) out.push({ x: t.man_.x, y: 1.0, z: t.man_.z, r: 0.3, tall: 0.75, thing: t.kind === 'cart' ? cards.carter : cards.packman })
      }
      return out
    },
    debug() {
      return teams.map((t) => ({ kind: t.kind, coat: t.spec.coat, size: t.spec.kind, load: t.load, state: t.state, x: +t.x.toFixed(2), z: +t.z.toFixed(2), a: +t.a.toFixed(2), v: +t.v.toFixed(2), s: +t.s.toFixed(1), route: t.route?.id, blocked: !!t.blocked, why: t.why }))
    },
    // For the checks and the review stills: put a team somewhere and hold it.
    pose(i, x, z, a, v = 0) {
      const t = teams[i]
      t.route = null
      t.state = 'held'
      t.x = x
      t.z = z
      t.a = a
      t.v = v
      if (t.hide) show(t, true)
      t.fresh = true
    },
    // For the checks: a route's number, how far along it a spot lies, the
    // point in front of a horse's nose, and whether a spot is inside a team.
    route: (id) => routes.findIndex((q) => q.id === id),
    along: (i, x, z) => routes[i].line.closest(x, z),
    nose(i) {
      const t = teams[i]
      return { x: t.x + sin(t.a) * 1.3 * t.size, z: t.z + cos(t.a) * 1.3 * t.size }
    },
    inside(x, z) {
      return movers.some((m) => {
        const dx = x - m.x,
          dz = z - m.z
        const u = dx * cos(m.a) - dz * sin(m.a),
          v = dx * sin(m.a) + dz * cos(m.a)
        return abs(u) < m.w && abs(v) < m.l
      })
    },
    launch(i, routeIndex, s = 0) {
      launch(teams[i], routes[routeIndex], s)
    },
    dispose() {
      mesh.skeleton.dispose()
      mesh.geometry.dispose()
      mesh.material.dispose()
      for (const t of teams) t.man.dispose()
      group.removeFromParent()
    },
  }
}
