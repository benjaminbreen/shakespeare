// Carts and pack horses on a place's carriageway. A place hands over its
// routes (see README.md); this keeps a small pool of teams, sends them along
// the routes, stops them for anyone in the way and tells the street's sim
// where they stand so people walk round them and Will cannot pass through.
import * as T from 'three'
import { herd } from './rig.js'
import { horseSteps, horseKind, rider, bridle } from './horse.js'
import { finishBuild } from '../world/build.js'
import { opening, later } from '../game/slices.js'
import { cart as buildCart, loads } from './cart.js'
import { cartHarness, packHarness, ridingHarness } from './harness.js'
import { leaderSteps } from './carter.js'
import { distant } from '../town/distant.js'
import { rng } from '../motion.js'
import { blocked } from '../world/solids.js'
import { stir } from '../london/stir.js'

const { sin, cos, abs, max, min, hypot, atan2, ceil, floor, sqrt } = Math
const clamp = (x, a = 0, b = 1) => max(a, min(b, x))
const angle = (a) => atan2(sin(a), cos(a))

// Checks that walk Will on fixed routes can ask for empty roads (README.md).
// The surveyed streets (london/animals/street.js) ask here too.
export const quiet = () => typeof location !== 'undefined' && /[?&]traffic=off/.test(location.search)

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
// Who rides through a street at a walk: a gentleman, a servant carrying a
// message or a letter, or a countryman in to market.
const riders = [
  { who: 'gentleman', kind: 'player', where: { rank: 'gentry' } },
  { who: 'messenger', kind: 'player', where: { rank: 'servant' } },
  { who: 'countryman', kind: 'porter', where: { rank: 'poor', place: 'country' } },
]

// plan: { seed, ground, routes, narrows, standing, teams: { cart, pack, rider },
// extra } — usually made by index.js from a place's request (see README.md).
// A route is { kind: 'cart' | 'pack' | 'rider' | 'any', path: [[x, z], …],
// every: [lo, hi] seconds between departures, stands: [{ at: metres along,
// wait: [lo, hi], chance }], rate: [morning, dusk, night] }.
//
// For a place whose roads come and go as Will walks (the surveyed streets),
// all optional: a route may bring its own `line` (from course()); setRoutes
// and stand replace the routes and the standing places; retire(i) takes a
// team off; shy(i) startles a horse; coarse above 1 gives lighter horses; a
// narrow may be a lane, { path: [[x, z], …], w }, which one team at a time
// may use in either direction; sidestep (seconds) lets a team held up by
// another team or a beast step aside too, as it does for people.
export function traffic(root, plan) {
  return finishBuild(prepareTraffic(root, plan))
}

export function* prepareTraffic(root, plan) {
  const ground = plan.ground
  const r = rng(plan.seed * 977 + 31)
  r()
  const group = new T.Group()
  group.name = 'Traffic'
  root.add(group)
  const teams = []
  const counts = plan.teams || { cart: 4, pack: 2 }
  let n = 0
  let ready = false, gone = false
  try {
    for (const kind of ['cart', 'pack', 'rider']) for (let i = 0; i < counts[kind]; i++) {
      const team = makeTeam(kind, ++n)
      teams.push(team)
      // A team is a horse, a load and a carter, a fifth of a second's work. As
      // the game opens they wait, and are dressed while the title is up, or as
      // one takes its place (show).
      if (opening()) {
        team.dirty = true
        later(function* () {
          while (!gone && team.dirty && team.state === 'off') yield advance(team)
        })
      } else yield* dress(team)
      yield
    }
    ready = true
  } finally {
    if (!ready) {
      for (const team of teams) undress(team)
      group.removeFromParent()
    }
  }
  const far = distant(group, teams.length, ground)
  const leaders = []
  const make = (d) => ({ ...d, line: d.line || course(d.path), next: d.first ?? 5 + r() * 10 })
  const routes = plan.routes.map(make)
  function makeTeam(kind, i) {
    const t = {
      kind,
      n: i,
      uses: 0,
      route: null,
      s: 0,
      v: 0,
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
    return t
  }
  // Each team has its own mesh, so that when it has gone off the street it
  // can come back as a different horse with another cart, load and carter,
  // all drawn afresh from the seed.
  function* dress(t) {
    undress(t)
    const kind = t.kind
    const seed = plan.seed * 31 + 1013 * t.n + 7919 * t.uses++
    const tr = rng(seed)
    tr()
    const rig = herd(group, 'Traffic • ' + kind + ' ' + t.n)
    const spec = horseKind(seed, kind === 'rider' ? 'riding' : kind)
    if (plan.coarse) spec.coarse = plan.coarse
    const model = yield* horseSteps(rig, rig.top, spec)
    yield
    const load = kind === 'cart' ? loads[floor(tr() * loads.length)] : kind === 'pack' ? (tr() < 0.6 ? 'panniers' : 'sacks') : null
    let saddle = null
    if (kind === 'cart') cartHarness(rig, model, seed)
    else if (kind === 'pack') packHarness(rig, model, seed, load)
    else saddle = ridingHarness(rig, model, seed)
    const plain = model.again
    model.again = function* (near) {
      const other = yield* plain(near)
      yield
      if (kind === 'cart') cartHarness(near, other, seed)
      else if (kind === 'pack') packHarness(near, other, seed, load)
      else ridingHarness(near, other, seed).reins(t.held)
      return other
    }
    yield
    const wagon = kind === 'cart' ? buildCart(rig, rig.top, seed, load, spec) : null
    yield
    // Finish the leader before attaching either drawing. A street can
    // be abandoned at any yield, or a waiting team called into service.
    const who = kind === 'rider' ? pick(tr, riders) : { who: kind === 'pack' ? 'packman' : 'carter', kind: kind === 'pack' ? pick(tr, ['porter', 'player']) : 'porter', where: { rank: pick(tr, ['poor', 'servant', 'artisan']) } }
    const man = yield* leaderSteps(group, seed, who.kind, who.where)
    const mesh = rig.bake(5)
    const thin = rig.near
    // The mesh's bounds follow the team, so a team out of view is not drawn.
    mesh.frustumCulled = true
    Object.assign(t, {
      spec,
      model,
      load,
      goods: rig.goods,
      thin,
      thinned: false,
      gait: rider(model),
      wagon,
      man,
      who: who.who,
      saddle,
      mesh,
      size: spec.height / 1.55,
      cruise: (kind === 'cart' ? 1.05 : kind === 'pack' ? 1.25 : 1.45) * (0.92 + tr() * 0.16),
      dirty: false,
    })
    show(t, false)
  }
  function undress(t) {
    if (!t.mesh) return
    t.mesh.removeFromParent()
    t.mesh.skeleton.dispose()
    t.mesh.geometry.dispose()
    t.mesh.material.dispose()
    t.man.dispose()
    t.mesh = null
  }
  // One step of dressing a team that is off the street.
  function advance(t) {
    t.build ??= dress(t)
    if (t.build.next().done) t.build = null
  }
  // A team may travel while hidden. Replant its feet when it returns.
  function show(t, on) {
    if (!t.mesh && !on) return
    if (on && (t.build || !t.mesh)) {
      finishBuild((t.build ??= dress(t)))
      t.build = null
    }
    if (on) t.fresh = true
    t.mesh.visible = on
    t.model.root.scale.setScalar(t.size)
    t.man.visible = on
    t.hide = !on
  }

  let sim = null,
    emit = null,
    solids = () => []
  const movers = []
  let period = -1,
    clock = 0,
    extra = []
  const tug = new T.Vector3(),
    hand = new T.Vector3(),
    seat = new T.Vector3(),
    feet = [new T.Vector3(), new T.Vector3()],
    knees = [new T.Vector3(), new T.Vector3()],
    hands = [new T.Vector3(), new T.Vector3()],
    frame = new T.Matrix4(),
    unrest = new T.Matrix4()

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
  }
  function retire(t) {
    // Next time out it is another team, if this one has been seen.
    if (t.state !== 'off') t.dirty = true
    t.route = null
    t.state = 'off'
    show(t, false)
  }
  // A horse Will has hired: 'ridden' while he sits it (he moves it, with
  // ride() below), 'left' where he got down. Neither is driven, cleared at
  // the turn of the hour or given back its own rider here.
  const kept = (t) => t.state === 'ridden' || t.state === 'left'
  // A team left standing at a spot the place names: a cart on a wharf, a
  // horse at an inn door.
  function park(t, spot) {
    t.route = null
    t.state = 'parked'
    t.spot = spot
    t.v = 0
    t.x = spot.at[0]
    t.z = spot.at[1]
    t.a = spot.a || 0
    show(t, true)
  }
  // How far the way ahead is clear, from the horse's nose, for a team going
  // at heading a. People, the dog and other teams all count.
  function clearAhead(t, people, dog, shift = 0) {
    const f = [sin(t.a), cos(t.a)],
      left = [cos(t.a), -sin(t.a)]
    const nose = [t.x + f[0] * t.model.nose * t.size + left[0] * shift, t.z + f[1] * t.model.nose * t.size + left[1] * shift]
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
    for (const b of extra) test(b.x, b.z, max(b.w, b.l), 0, 'beast')
    return clear
  }
  // Would the team, set `off` to the side of its route, touch anything solid
  // from its nose back to the tail of its cart.
  function walled(t, off) {
    const blocks = solids() || []
    if (!blocks.length) return false
    const line = t.route.line
    const half = (t.kind === 'pack' ? 0.62 : 0.85) * t.size
    const back = t.wagon ? 4.2 : 1.4
    for (let k = -back; k <= 1.6; k += 0.5) {
      const p = line.at(t.s + k)
      if (blocked(blocks, p.x + cos(p.a) * off, p.z - sin(p.a) * off, half)) return true
    }
    return false
  }
  // The same for stepping round someone, `o` to one side. A team held up asks
  // this at every frame from the same spot, so the answer is kept until it has
  // moved a hand's breadth, or for half a second.
  function shut(t, o) {
    const was = (t.sides ??= {})[o]
    if (was && abs(t.s - was.s) < 0.1 && t.route === was.route && clock - was.at < 0.5 && clock >= was.at) return was.shut
    t.sides[o] = { s: t.s, route: t.route, at: clock, shut: walled(t, o) }
    return t.sides[o].shut
  }
  // Wait outside a narrow place while a team coming the other way is in it.
  // How far (x, z) lies from a lane's middle line.
  function offLane(q, x, z) {
    let best = Infinity
    const P = q.path
    for (let i = 1; i < P.length; i++) {
      const [ax, az] = P[i - 1],
        [bx, bz] = P[i]
      const dx = bx - ax,
        dz = bz - az
      const k = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))
      best = min(best, hypot(x - ax - dx * k, z - az - dz * k))
    }
    return best
  }
  function held(t) {
    for (const q of plan.narrows || []) {
      if (q.path) {
        // A lane: wait at its mouth while a team coming the other way is in it.
        const reach = q.w / 2 + 0.6
        const ahead = [t.x + sin(t.a) * 4, t.z + cos(t.a) * 4]
        if (offLane(q, t.x, t.z) < reach || offLane(q, ...ahead) > reach) continue
        for (const o of teams)
          if (o !== t && !o.hide && o.state !== 'off' && cos(o.a - t.a) < 0.3 && offLane(q, o.x, o.z) < reach) return true
        continue
      }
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
    let target = t.heed ? 0 : t.cruise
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
    // With plan.sidestep (seconds), a team held by another team or a beast
    // also steps aside after that long, so two cannot hold each other for ever.
    const other = plan.sidestep && (t.why === 'team' || t.why === 'beast')
    t.wait = clear < 2.5 && (t.why.startsWith('person') || other) ? (t.wait || 0) + dt : 0
    const patience = t.why === 'person 0' ? 10 : other ? plan.sidestep : 2.5
    let aim = 0
    if (t.wait > patience || (t.off && clear < 4)) {
      aim = t.off
      let best = clear
      for (const o of [0, -1.2, 1.2]) {
        if (o && shut(t, o)) continue
        const c = clearAhead(t, people, dog, o - t.off)
        if (c > best + 0.5 || (c > 3 && abs(o) < abs(aim))) {
          best = c
          aim = o
        }
      }
      clear = clearAhead(t, people, dog)
    }
    if (!(t.shy && clock < t.shy.until)) t.off += clamp(aim - t.off, -0.5 * dt, 0.5 * dt)
    // Stop short of anyone in front, never closer than 0.6 m.
    target = min(target, sqrt(max(0, 2 * 1.1 * (clear - 0.6))))
    if (held(t)) target = 0
    // Startled: stop, step a little to one side, then go on.
    if (t.shy && clock < t.shy.until) {
      target = 0
      const step = t.shy.side * 0.6 * dt
      if (abs(t.off + step) < 0.7 && !walled(t, t.off + step)) t.off += step
    }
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
    const middle = (t.model.nose - 0.94) / 2
    out.push({ x: t.x + sin(t.a) * middle * c, z: t.z + cos(t.a) * middle * c, a: t.a, w, l: (t.model.nose - middle) * c, room, speed: t.v, top: 2, ridden: t.state === 'ridden' })
    if (t.wagon) {
      const wg = t.wagon
      const mid = (wg.back + wg.nose) / 2,
        half = (wg.nose - wg.back) / 2
      out.push({ x: wg.x + sin(wg.a) * mid, z: wg.z + cos(wg.a) * mid, a: wg.a, w: wg.halfWidth, l: half, room, speed: t.v, top: 2 })
    }
    if (!kept(t)) out.push({ x: t.man_.x, z: t.man_.z, a: t.a, w: 0.2, l: 0.2, room: 0.05, speed: t.v, top: 2 })
    return out
  }
  function place(t, dt, will, detail) {
    const body = { x: t.x, z: t.z, a: t.a, speed: t.v, ground, watched: !!t.heed }
    t.heed = null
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
    const d = hypot(will.x - t.x, will.z - t.z)
    // A rider sits his horse, unless it stands at a door and he has got down.
    const mounted = t.kind === 'rider' && !(t.state === 'parked' && !t.spot?.mounted)
    t.held = mounted && t.state !== 'left'
    t.saddle?.reins(t.held)
    // Another horse stands in for it in a close look (thin.js).
    if (t.model.root.userData.out || t.thinned) {
      t.thinned = true
      t.thin(will.x, will.z)
    }
    if (kept(t)) {
      // Will rides it, or has left it standing: its own rider is not by.
      t.man.visible = false
      t.far = false
    } else if (mounted) {
      t.man_.x = t.x
      t.man_.z = t.z
      t.man_.a = t.a
      t.man_.speed = t.v
      t.man.visible = d < 140
      t.far = false
      if (t.man.visible) {
        const trunk = t.model.trunk
        trunk.updateWorldMatrix(true, false)
        frame.copy(trunk.matrixWorld).multiply(unrest.copy(trunk.userData.rest).invert())
        seat.set(...t.saddle.seat).applyMatrix4(frame)
        t.saddle.stirrups.forEach((p, i) => feet[i].set(...p).applyMatrix4(frame))
        t.saddle.knees.forEach((p, i) => knees[i].set(...p).applyMatrix4(frame))
        for (const [i, e] of [-1, 1].entries()) hands[i].set(e * 0.1, 1.7, 0.42).applyMatrix4(frame)
        t.man.ride(clock, dt, seat, t.a, feet, hands, knees)
      }
    } else {
      // The leader walks at the near side of the head, a hand on the bridle.
      const c = t.size
      const lx = t.x + cos(t.a) * 0.7 * c + sin(t.a) * (t.model.nose - 0.3) * c,
        lz = t.z - sin(t.a) * 0.7 * c + cos(t.a) * (t.model.nose - 0.3) * c
      t.man_.x = lx
      t.man_.z = lz
      t.man_.a = t.a
      t.man_.speed = t.v
      const near = d < 26
      t.man.visible = near
      t.far = !near && d < 93
      if (near) {
        bridle(t.model, hand, 1)
        const turn = angle(atan2(will.x - lx, will.z - lz) - t.a)
        const look = d < 6 && abs(turn) < 1.4 ? { yaw: clamp(turn, -1, 1), pitch: 0 } : t.v < 0.05 ? { yaw: -0.9, pitch: 0.05 } : null
        t.man.update(clock, dt, lx, ground(lx, lz), lz, t.a, t.v, hand, look)
      }
    }
    // Sounds: each hoof as it lands, the tyres on the stones, a snort.
    if (emit && d < 20) {
      for (const e of steps) {
        if (e === 'snort') emit('snort', { x: t.x + sin(t.a) * t.model.nose * t.size, z: t.z + cos(t.a) * t.model.nose * t.size })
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
    teams,
    movers,
    // `blocks`: the place's solid boxes, or a function giving them, so a
    // team stepping aside to pass someone does not run into a stall.
    attach(s, effect, blocks = []) {
      sim = s
      emit = effect
      solids = typeof blocks === 'function' ? blocks : () => blocks
      if (sim) sim.movers = movers
    },
    update(t, dt, will, people, dog, hour) {
      clock = t
      if (hour !== period) {
        period = hour
        // A change of the hour clears the street, and the teams that stand
        // at this hour take their places.
        for (const team of teams) if (!kept(team)) retire(team)
        for (const spot of plan.standing || []) {
          if (!(spot.hours || [0, 1, 2]).includes(period)) continue
          if (teams.some((q) => kept(q) && q.spot === spot)) continue
          const team = teams.find((q) => q.state === 'off' && q.kind === (spot.kind || 'cart'))
          if (team) park(team, spot)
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
        const free = teams.filter((q) => q.state === 'off' && q.uses && (route.kind === 'any' || q.kind === route.kind || route.kinds?.includes(q.kind)))
        if (free.length) launch(free[floor(r() * free.length)], route)
        // All of them still undressed, just after the opening.
        else if (teams.some((q) => q.state === 'off' && !q.uses)) {
          route.next = t + 1
          continue
        }
        const [lo, hi] = route.every || [30, 70]
        route.next = t + (lo + r() * (hi - lo)) / rate
      }
      // Replace retired teams in stages while they are off the street.
      const stale = teams.find((q) => q.dirty && q.state === 'off')
      if (stale) advance(stale)
      const crowd = sim ? sim.people : people
      extra = plan.extra ? plan.extra() : []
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
        // On the ground where it stands: on Bankside that is well below zero.
        team.mesh.boundingSphere.center.set(team.x - sin(team.a) * 1.4, ground(team.x, team.z) + 1.2, team.z - cos(team.a) * 1.4)
        team.mesh.boundingSphere.radius = 3.4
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
      leaders.length = 0
      for (let i = 0; i < teams.length; i++) {
        const q = teams[i]
        if (!q.far || q.hide) continue
        const walker = q.man_
        walker.angle = q.a
        walker.d = q.man.profile
        walker.index = i
        leaders.push(walker)
      }
      far(leaders, will, t, 26)
      movers.push(...extra)
    },
    // What the pointer can name.
    things(cards) {
      const out = []
      for (const t of teams) {
        if (t.hide) continue
        const c = t.size
        out.push({ x: t.x + sin(t.a) * 0.2 * c, y: ground(t.x, t.z) + 1.25 * c, z: t.z + cos(t.a) * 0.2 * c, r: 0.75 * c, tall: 0.45, head: t.model.head, body: t.model, beast: t, thing: cards[t.kind === 'cart' ? 'carthorse' : t.kind === 'pack' ? 'packhorse' : 'ridinghorse'] })
        if (t.wagon) {
          const p = t.wagon.point(0, 0.6, -0.1)
          out.push({ x: p.x, y: p.y, z: p.z, r: 1.0, thing: cards[t.load] || cards.cart })
        }
        if (t.man.visible) {
          const floor = ground(t.man_.x, t.man_.z), up = t.kind === 'rider' && t.man.person.root.position.y > floor + 0.5
          out.push({ x: t.man_.x, y: floor + (up ? 1.9 * c : 1), z: t.man_.z, r: 0.3, tall: 0.75, thing: cards[t.who] })
        }
      }
      return out
    },
    debug() {
      return teams.map((t) => ({ kind: t.kind, who: t.who, uses: t.uses, coat: t.spec.coat, size: t.spec.kind, load: t.load, state: t.state, x: +t.x.toFixed(2), z: +t.z.toFixed(2), a: +t.a.toFixed(2), v: +t.v.toFixed(2), s: +t.s.toFixed(1), route: t.route?.id, blocked: !!t.blocked, why: t.why }))
    },
    setRoutes(list) {
      const old = new Map(routes.map((q) => [q.id, q]))
      routes.length = 0
      for (const d of list) {
        const q = old.get(d.id)
        if (q && q.line === d.line) {
          q.rate = d.rate
          q.every = d.every
          routes.push(q)
        } else {
          const n = make(d)
          n.next = clock + (d.first ?? 2 + r() * 10)
          routes.push(n)
        }
      }
    },
    // Replace the standing places. A team at a place no longer listed goes;
    // a free team takes each listed place that stands empty at this hour.
    stand(list) {
      plan.standing = list
      for (const t of teams) if (t.state === 'parked' && !list.includes(t.spot)) retire(t)
      if (period < 0) return
      for (const spot of list) {
        if (!(spot.hours || [0, 1, 2]).includes(period)) continue
        if (teams.some((q) => (q.state === 'parked' || kept(q)) && q.spot === spot)) continue
        const team = teams.find((q) => q.state === 'off' && !q.build && q.kind === (spot.kind || 'cart'))
        if (team) park(team, spot)
      }
    },
    retire(i) {
      retire(teams[i])
    },
    // Startle a horse: it stops, tosses its head and steps aside, `side` -1
    // or 1, for `time` seconds.
    shy(i, side = 1, time = 1.6) {
      const t = teams[i]
      if (t.hide || t.state === 'off') return
      t.shy = { until: clock + time, side }
      // A pack horse starting shakes something out of its load.
      if (t.kind === 'pack' && clock > (t.spilt || 0)) {
        t.spilt = clock + 30
        const panniers = t.load === 'panniers'
        const x = t.x - cos(t.a) * 0.45 * side, z = t.z + sin(t.a) * 0.45 * side
        // What the pannier on that side holds (harness.js).
        const goods = t.goods?.[side > 0 ? -1 : 1] || 'cabbage'
        const items = panniers ? [goods, goods, goods] : ['load:knot:0']
        stir.emit({ kind: 'drop', x, y: ground(t.x, t.z) + 1.05 * t.size, z, a: t.a, t: clock, items, size: panniers ? 1 : 1.3, vx: -cos(t.a) * 0.8 * side, vz: sin(t.a) * 0.8 * side, by: t, r: 10 })
        if (panniers) stir.emit({ kind: 'spill', x, z, t: clock, food: goods + 's', until: clock + 30, r: 12, by: 'drop' })
      }
      t.gait.toss?.(clock)
      if (emit) emit('snort', { x: t.x + sin(t.a) * t.model.nose * t.size, z: t.z + cos(t.a) * t.model.nose * t.size })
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
    // Hire a standing saddle horse: from now Will moves it. `leave` stands
    // it where it is; `ride` sets where it is and how fast it goes; `seat`
    // gives the saddle, stirrups, knees and hands (world points) for the
    // figure on it.
    hire(i) {
      const t = teams[i]
      t.route = null
      t.state = 'ridden'
      t.v = 0
      t.shy = null
      if (t.hide) show(t, true)
    },
    leave(i) {
      const t = teams[i]
      t.state = 'left'
      t.v = 0
    },
    ride(i, x, z, a, v) {
      const t = teams[i]
      t.x = x
      t.z = z
      t.a = a
      t.v = v
    },
    seat(i, out) {
      const t = teams[i]
      if (!t.saddle) return false
      const trunk = t.model.trunk
      trunk.updateWorldMatrix(true, false)
      frame.copy(trunk.matrixWorld).multiply(unrest.copy(trunk.userData.rest).invert())
      out.seat.set(...t.saddle.seat).applyMatrix4(frame)
      t.saddle.stirrups.forEach((p, k) => out.feet[k].set(...p).applyMatrix4(frame))
      t.saddle.knees.forEach((p, k) => out.knees[k].set(...p).applyMatrix4(frame))
      for (const [k, e] of [-1, 1].entries()) out.hands[k].set(e * 0.1, 1.7, 0.42).applyMatrix4(frame)
      if (out.bit) bridle(t.model, out.bit, 1)
      return true
    },
    team: (i) => teams[i],
    // For the checks: a route's number, how far along it a spot lies, the
    // point in front of a horse's nose, and whether a spot is inside a team.
    route: (id) => routes.findIndex((q) => q.id === id),
    along: (i, x, z) => routes[i].line.closest(x, z),
    nose(i) {
      const t = teams[i]
      return { x: t.x + sin(t.a) * t.model.nose * t.size, z: t.z + cos(t.a) * t.model.nose * t.size }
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
      gone = true
      for (const t of teams) {
        t.build?.return()
        undress(t)
      }
      far.dispose?.()
      group.removeFromParent()
    },
  }
}
