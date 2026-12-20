// A drover walking a few cattle or a small flock of sheep along a road, his
// dog at his heel. The beasts keep loosely ahead of him along the route,
// spread across it and apart from each other; they bunch and wait when
// someone stands in their way, step round Will, and graze when they stop.
// Each time a drove sets out it is drawn afresh: other beasts, another
// drover. People in the street's sim walk round the beasts.
import * as T from 'three'
import { herd } from './rig.js'
import { cow, sheep, walk } from './beasts.js'
import { leader } from './carter.js'
import { course } from './traffic.js'
import { rng } from '../motion.js'

const { sin, cos, abs, max, min, hypot, atan2, floor } = Math
const clamp = (x, a = 0, b = 1) => max(a, min(b, x))
const angle = (a) => atan2(sin(a), cos(a))

// plan: { seed, ground, routes: [{ id, path, every, first, beasts: 'cattle' |
// 'sheep', n: [lo, hi], rate }] }. One drove is out at a time.
export function droves(root, plan) {
  const r = rng(plan.seed * 613 + 19)
  r()
  const group = new T.Group()
  group.name = 'Droves'
  root.add(group)
  const routes = plan.routes.map((d) => ({ ...d, line: course(d.path), next: d.first ?? 20 + r() * 30 }))
  // The drover as others see him: his dog follows this.
  const owner = { x: 0, z: 0, a: 0, speed: 0, away: true }
  const movers = []
  let out = null,
    uses = 0,
    emit = null,
    period = 0
  function setOut(route, at = 0, beasts_ = null) {
    end()
    const seed = plan.seed * 37 + 4241 * ++uses
    const tr = rng(seed)
    tr()
    const kind = beasts_ || route.beasts || (tr() < 0.5 ? 'cattle' : 'sheep')
    const [lo, hi] = route.n || (kind === 'cattle' ? [3, 6] : [8, 14])
    const count = lo + floor(tr() * (hi - lo + 1))
    const rig = herd(group, 'Drove • ' + kind)
    const beasts = []
    for (let i = 0; i < count; i++) {
      const m = kind === 'cattle' ? cow(rig, rig.top, seed + i * 13) : sheep(rig, rig.top, seed + i * 13)
      // Each beast keeps a place in the drove: so far ahead of the drover and
      // so far across the road.
      const ahead = (kind === 'cattle' ? 2.6 : 1.8) + (i / count) * (kind === 'cattle' ? 1.7 : 0.75) * count + tr() * 0.6
      const across = (tr() - 0.5) * (kind === 'cattle' ? 1.6 : 2.0)
      beasts.push({ m, ahead, across, x: 0, z: 0, a: 0, v: 0, graze: 0, kick: tr() * 10, box: { x: 0, z: 0, a: 0, w: 0, l: 0, room: 0.1, speed: 0, top: 1.3 } })
    }
    const mesh = rig.bake(6)
    mesh.frustumCulled = true
    const man = leader(group, seed, 'porter', { rank: 'poor' })
    out = { route, kind, beasts, mesh, man, s: at, v: 0, wait: 0 }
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
    for (const p of people) if (!p.away && ahead(p.x, p.z, 0.3)) blocked = true
    for (const b of others) if (ahead(b.x, b.z, b.l)) blocked = true
    const pace = cattle ? 0.8 : 0.7
    const target = blocked ? 0 : out.s + front > line.length ? pace * 0.8 : pace
    out.v += clamp(target - out.v, -1.2 * dt, 0.4 * dt)
    out.s = min(line.length + front + 4, out.s + out.v * dt)
    const me = line.at(out.s)
    owner.x = me.x
    owner.z = me.z
    owner.a = me.a
    owner.speed = out.v
    // Each beast to its place, apart from its neighbours and from Will.
    for (const b of beasts) {
      const p = line.at(out.s + b.ahead)
      let gx = p.x + cos(p.a) * b.across,
        gz = p.z - sin(p.a) * b.across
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
      const wd = hypot(b.x - will.x, b.z - will.z)
      if (wd < 2) {
        gx += ((b.x - will.x) / max(0.2, wd)) * (2 - wd)
        gz += ((b.z - will.z) / max(0.2, wd)) * (2 - wd)
      }
      const dx = gx - b.x,
        dz = gz - b.z
      const d = hypot(dx, dz)
      const turn = angle(atan2(dx, dz) - b.a)
      const want = d < 0.25 ? 0 : clamp(d * 0.9, 0, pace * 1.6) * clamp(1 - abs(turn) / 2.2)
      if (d > 0.25) b.a += clamp(turn, -dt * 2, dt * 2)
      b.v += (want - b.v) * clamp(dt * 2)
      b.x += sin(b.a) * b.v * dt
      b.z += cos(b.a) * b.v * dt
      // A beast left standing puts its head down to graze.
      b.graze = b.v < 0.1 && out.v < 0.1 ? 1 : 0
      const m = b.m
      m.root.position.set(b.x, plan.ground(b.x, b.z), b.z)
      m.root.rotation.y = b.a
      walk(m, t, dt, b.v, b.graze, 0.3 * sin(t * 0.3 + b.kick) ** 5)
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
    out.mesh.boundingSphere.center.set(lead.x * 0.5 + me.x * 0.5, 0.8, lead.z * 0.5 + me.z * 0.5)
    out.mesh.boundingSphere.radius = front / 2 + 3
    // Gone once the last beast is past the end of the road and Will is not by.
    if (out.s > line.length + 2) {
      const last = line.at(line.length)
      if (hypot(will.x - last.x, will.z - last.z) > 15) end()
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
    update(t, dt, will, people = [], others = [], hour = 0) {
      if (hour !== period) {
        period = hour
        end()
      }
      if (!out)
        for (const route of routes) {
          const rate = route.rate?.[period] ?? [1, 0.3, 0][period]
          if (!rate || t < route.next) continue
          const [lo, hi] = route.every || [120, 300]
          route.next = t + (lo + r() * (hi - lo)) / rate
          const start = route.line.at(0)
          if (hypot(will.x - start.x, will.z - start.z) < 20) continue
          setOut(route)
          break
        }
      movers.length = 0
      if (out) drive(t, min(dt, 0.1), will, people, others)
    },
    things(cards) {
      if (!out) return []
      const list = out.beasts.map((b) => ({ x: b.x, y: (out.kind === 'cattle' ? 0.9 : 0.5) * b.m.size, z: b.z, r: out.kind === 'cattle' ? 0.6 : 0.35, thing: out.kind === 'cattle' ? cards.cattle : cards.sheep }))
      if (out.man.visible) list.push({ x: owner.x, y: 1.0, z: owner.z, r: 0.3, tall: 0.75, thing: cards.drover })
      return list
    },
    // For the checks and the review stills: a drove on road i, the drover
    // s metres along it, of 'cattle' or 'sheep'.
    send(i = 0, s = 0, kind = null) {
      setOut(routes[i], s, kind)
    },
    dispose() {
      end()
      group.removeFromParent()
    },
  }
}
