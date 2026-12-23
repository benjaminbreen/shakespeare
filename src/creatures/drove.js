// A drover walking a few cattle or a small flock of sheep along a road, his
// dog at his heel. The beasts keep loosely ahead of him along the route,
// spread across it and apart from each other; they bunch and wait when
// someone stands in their way, step round Will, and graze when they stop.
// Each time a drove sets out it is drawn afresh: other beasts, another
// drover. People in the street's sim walk round the beasts.
import * as T from 'three'
import { herd } from './rig.js'
import { cow, sheep, walk, warm } from './beasts.js'
import { leaderSteps } from './carter.js'
import { course } from './traffic.js'
import { rng } from '../motion.js'

const { sin, cos, abs, max, min, hypot, atan2, floor } = Math
const clamp = (x, a = 0, b = 1) => max(a, min(b, x))
const angle = (a) => atan2(sin(a), cos(a))

// plan: { seed, ground, routes: [{ id, path, every, first, beasts: 'cattle' |
// 'sheep', n: [lo, hi], rate }] }. One drove is out at a time.
// Optional, for a place whose roads change as Will walks: setRoutes(list)
// replaces the routes (a route may bring its own `line`); coarse above 1
// gives lighter bodies. A place may set out.spread (1 usual, under 1 bunched,
// over 1 strung out) and send one beast off with b.away = [x, z]. With
// pass, a standing team does not stop the drove; the beasts go round it.
export function droves(root, plan) {
  const r = rng(plan.seed * 613 + 19)
  r()
  const group = new T.Group()
  group.name = 'Droves'
  root.add(group)
  const make = (d) => ({ ...d, line: d.line || course(d.path), next: d.first ?? 20 + r() * 30 })
  const routes = plan.routes.map(make)
  // The drover as others see him: his dog follows this.
  const owner = { x: 0, z: 0, a: 0, speed: 0, away: true }
  const movers = []
  let out = null,
    uses = 0,
    emit = null,
    period = 0
  // A drove is made in steps: the kind's body a strip at a time if it has
  // not been made yet, then a beast at each step, then the drover in his
  // own steps (see leaderSteps in carter.js). Made in one go, a drove held
  // the frame for about 140 ms. Nothing is put in the scene before the
  // last step, so a build that is dropped part way leaves nothing behind.
  let coming = null
  function setOut(route, at = 0, beasts_ = null) {
    coming = null
    const steps = setOutSteps(route, at, beasts_)
    while (!steps.next().done);
  }
  function* setOutSteps(route, at = 0, beasts_ = null) {
    const seed = plan.seed * 37 + 4241 * ++uses
    const tr = rng(seed)
    tr()
    const kind = beasts_ || route.beasts || (tr() < 0.5 ? 'cattle' : 'sheep')
    const [lo, hi] = route.n || (kind === 'cattle' ? [3, 6] : [8, 14])
    const count = lo + floor(tr() * (hi - lo + 1))
    yield* warm(kind === 'cattle' ? 'cow' : 'sheep', plan.coarse || 1)
    const rig = herd(group, 'Drove • ' + kind)
    const beasts = []
    for (let i = 0; i < count; i++) {
      const m = kind === 'cattle' ? cow(rig, rig.top, seed + i * 13, plan.coarse || 1) : sheep(rig, rig.top, seed + i * 13, plan.coarse || 1)
      // Each beast keeps a place in the drove: so far ahead of the drover and
      // so far across the road.
      const ahead = (kind === 'cattle' ? 2.6 : 1.8) + (i / count) * (kind === 'cattle' ? 1.7 : 0.75) * count + tr() * 0.6
      const across = (tr() - 0.5) * (kind === 'cattle' ? 1.6 : 2.0)
      beasts.push({ m, ahead, across, x: 0, z: 0, a: 0, v: 0, graze: 0, kick: tr() * 10, box: { x: 0, z: 0, a: 0, w: 0, l: 0, room: 0.1, speed: 0, top: 1.3 } })
      yield
    }
    const man = yield* leaderSteps(group, seed, 'porter', { rank: 'poor' })
    end()
    const mesh = rig.bake(6)
    mesh.frustumCulled = true
    for (const b of beasts) b.mates = beasts
    out = { route, kind, beasts, mesh, near: rig.near, man, s: at, v: 0, wait: 0, spread: 1, seed }
    // Lay the drove out along the road ahead of the drover.
    for (const b of beasts) {
      const p = route.line.at(at + b.ahead)
      b.x = p.x + cos(p.a) * b.across
      b.z = p.z - sin(p.a) * b.across
      b.a = p.a
    }
    owner.away = false
  }
  function end() {
    if (!out) return
    out.mesh.removeFromParent()
    out.mesh.skeleton.dispose()
    out.mesh.geometry.dispose()
    out.mesh.material.dispose()
    out.man.dispose()
    out = null
    owner.away = true
    movers.length = 0
  }
  function drive(t, dt, will, people, others) {
    const { route, beasts } = out
    const line = route.line
    const cattle = out.kind === 'cattle'
    // The drove moves at the pace of its slowest beast; it waits while the
    // way ahead of the leading beasts is blocked.
    const front = max(...beasts.map((b) => b.ahead))
    const lead = line.at(out.s + front + 1)
    let blocked = false
    const ahead = (x, z, rad) => {
      const dx = x - lead.x,
        dz = z - lead.z
      return hypot(dx, dz) < rad + 1.6
    }
    let byPeople = false
    for (const p of people) if (!p.away && ahead(p.x, p.z, 0.3)) byPeople = true
    // With plan.pass, a team that has stopped does not hold the drove up:
    // the beasts go round it (below). Nor does someone standing in the way
    // for long: the drove edges on and people give way to beasts.
    for (const b of others) if (ahead(b.x, b.z, b.l) && !(plan.pass && b.speed < 0.05)) blocked = true
    // Will is looking closely at one of them: they all stand.
    const watched = beasts.some((b) => b.heed)
    if (watched) blocked = true
    out.held = byPeople && !blocked ? (out.held || 0) + dt : 0
    out.why = blocked ? 'team' : byPeople ? 'person' : ''
    const pace = cattle ? 0.8 : 0.7
    const target = blocked ? 0 : byPeople ? (plan.pass && out.held > 4 ? pace * 0.4 : 0) : out.s + front > line.length ? pace * 0.8 : pace
    out.v += clamp(target - out.v, -1.2 * dt, 0.4 * dt)
    out.s = min(line.length + front + 4, out.s + out.v * dt)
    const me = line.at(out.s)
    owner.x = me.x
    owner.z = me.z
    owner.a = me.a
    owner.speed = out.v
    // Each beast to its place, apart from its neighbours and from Will.
    const k = out.spread ?? 1
    const first = cattle ? 2.6 : 1.8
    for (const b of beasts) {
      const p = line.at(out.s + first + (b.ahead - first) * (0.55 + 0.45 * k))
      let gx = p.x + cos(p.a) * b.across * k,
        gz = p.z - sin(p.a) * b.across * k
      if (b.away) {
        gx = b.away[0]
        gz = b.away[1]
      }
      for (const o of beasts) {
        if (o === b) continue
        const dx = b.x - o.x,
          dz = b.z - o.z
        const d = hypot(dx, dz),
          room = (cattle ? 1.3 : 0.75) * (b.m.size + o.m.size) * 0.5
        if (d < room && d > 1e-3) {
          gx += (dx / d) * (room - d) * 1.5
          gz += (dz / d) * (room - d) * 1.5
        }
      }
      if (plan.pass)
        for (const o of others) {
          // Round a standing cart or horse: away from its middle line.
          const dx = gx - o.x,
            dz = gz - o.z
          const u = dx * cos(o.a) - dz * sin(o.a),
            v = dx * sin(o.a) + dz * cos(o.a)
          const room = o.w + (cattle ? 0.5 : 0.35)
          if (abs(v) < o.l + 0.6 && abs(u) < room) {
            const push = (u >= 0 ? 1 : -1) * (room - abs(u))
            gx += cos(o.a) * push
            gz -= sin(o.a) * push
          }
        }
      const wd = hypot(b.x - will.x, b.z - will.z)
      if (wd < 2) {
        gx += ((b.x - will.x) / max(0.2, wd)) * (2 - wd)
        gz += ((b.z - will.z) / max(0.2, wd)) * (2 - wd)
      }
      const dx = gx - b.x,
        dz = gz - b.z
      const d = hypot(dx, dz)
      const turn = angle(atan2(dx, dz) - b.a)
      const eye = b.heed
      b.heed = null
      let shift = 0
      if (b.cue?.face !== undefined) {
        const round = angle(b.cue.face - b.a)
        b.a += clamp(round * 3, -1.3, 1.3) * dt
        shift = 0.22 * clamp(abs(round) * 4)
      }
      const want = d < 0.25 || watched ? 0 : clamp(d * 0.9, 0, pace * (b.hurry || 1.6)) * clamp(1 - abs(turn) / 2.2)
      if (d > 0.25 && !watched) b.a += clamp(turn, -dt * 2, dt * 2)
      b.v += (want - b.v) * clamp(dt * 2)
      b.x += sin(b.a) * b.v * dt
      b.z += cos(b.a) * b.v * dt
      // A beast left standing puts its head down to graze.
      b.graze = b.v < 0.1 && out.v < 0.1 && !eye ? 1 : 0
      const m = b.m
      m.root.position.set(b.x, plan.ground(b.x, b.z), b.z)
      m.root.rotation.y = b.a
      const look = eye ? clamp(angle(atan2(eye[0] - b.x, eye[2] - b.z) - b.a), -0.8, 0.8) : 0.3 * sin(t * 0.3 + b.kick) ** 5
      b.look = (b.look || 0) + (look - (b.look || 0)) * clamp(dt * 3)
      walk(m, t, dt, max(b.v, shift), b.graze, b.look)
      if (b.cue?.sound && emit) emit(b.cue.sound, { x: b.x, z: b.z })
      if (b.cue) b.cue.sound = null
      Object.assign(b.box, { x: b.x, z: b.z, a: b.a, w: (cattle ? 0.3 : 0.2) * m.size, l: (cattle ? 0.85 : 0.42) * m.size, speed: b.v })
      movers.push(b.box)
      if (emit && hypot(b.x - will.x, b.z - will.z) < 18 && r() < dt * (cattle ? 0.02 : 0.06)) emit(cattle ? 'low' : 'bleat', { x: b.x, z: b.z })
    }
    // The drover walks behind; he looks at the beasts, or at Will close by.
    const near = hypot(will.x - me.x, will.z - me.z) < 30
    out.man.visible = near
    if (near) {
      const turn = angle(atan2(will.x - me.x, will.z - me.z) - me.a)
      const look = hypot(will.x - me.x, will.z - me.z) < 6 && abs(turn) < 1.4 ? { yaw: clamp(turn, -1, 1), pitch: 0 } : null
      out.man.update(t, dt, me.x, plan.ground(me.x, me.z), me.z, me.a, out.v, null, look)
    }
    out.mesh.boundingSphere.center.set(lead.x * 0.5 + me.x * 0.5, plan.ground(me.x, me.z) + 0.8, lead.z * 0.5 + me.z * 0.5)
    out.mesh.boundingSphere.radius = front / 2 + 3
    out.near(will.x, will.z)
    // Gone once the last beast is past the end of the road and Will is not by.
    if (out.s > line.length + 2) {
      const last = line.at(line.length)
      if (hypot(will.x - last.x, will.z - last.z) > (plan.leave || 15)) end()
    }
  }
  return {
    group,
    owner,
    movers,
    get out() {
      return out
    },
    attach(effect) {
      emit = effect
    },
    setRoutes(list) {
      const old = new Map(routes.map((q) => [q.id, q]))
      routes.length = 0
      for (const d of list) {
        const q = old.get(d.id)
        routes.push(q && q.line === d.line ? q : make(d))
      }
    },
    end,
    update(t, dt, will, people = [], others = [], hour = 0) {
      if (hour !== period) {
        period = hour
        end()
        coming = null
      }
      if (!out && !coming)
        for (const route of routes) {
          const rate = route.rate?.[period] ?? [1, 0.3, 0][period]
          if (!rate || t < route.next) continue
          const [lo, hi] = route.every || [120, 300]
          route.next = t + (lo + r() * (hi - lo)) / rate
          const start = route.line.at(0)
          if (hypot(will.x - start.x, will.z - start.z) < 20) continue
          coming = setOutSteps(route)
          break
        }
      if (coming && coming.next().done) coming = null
      movers.length = 0
      if (out) drive(t, min(dt, 0.1), will, people, others)
    },
    things(cards) {
      if (!out) return []
      const list = out.beasts.map((b) => ({ x: b.x, y: plan.ground(b.x, b.z) + (out.kind === 'cattle' ? 0.9 : 0.5) * b.m.size, z: b.z, r: out.kind === 'cattle' ? 0.6 : 0.35, head: b.m.named?.head, body: b.m, beast: b, thing: out.kind === 'cattle' ? cards.cattle : cards.sheep }))
      if (out.man.visible) list.push({ x: owner.x, y: plan.ground(owner.x, owner.z) + 1, z: owner.z, r: 0.3, tall: 0.75, thing: cards.drover })
      return list
    },
    // For the checks and the review stills: a drove on road i, the drover
    // s metres along it, of 'cattle' or 'sheep'.
    send(i = 0, s = 0, kind = null) {
      setOut(routes[i], s, kind)
    },
    // The same, made over the next updates (see setOutSteps). Gives the
    // road, so the caller can place what goes with the drove.
    start(i = 0, s = 0, kind = null) {
      coming = setOutSteps(routes[i], s, kind)
      return routes[i]
    },
    get coming() {
      return !!coming
    },
    dispose() {
      end()
      coming = null
      group.removeFromParent()
    },
  }
}
