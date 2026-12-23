// West Smithfield on a market day: sheep penned in the hurdles, cattle
// standing on the open ground with their drovers, horses tied at the rail,
// one being led up and down for a buyer, and one drinking at the trough.
// The pens, rail, trough and pond are drawn by src/london/smithfield.js;
// the positions below follow them. Built in steps as Will comes near and
// put away when he has gone.
import * as T from 'three'
import { herd } from '../../creatures/rig.js'
import { sheep, cow, walk, warm } from '../../creatures/beasts.js'
import { horseKind, horseSteps, rider, bridle } from '../../creatures/horse.js'
import { halter } from '../../creatures/harness.js'
import { leaderSteps } from '../../creatures/carter.js'
import { rng } from '../../motion.js'

const { sin, cos, PI, abs, max, min, hypot, atan2, floor } = Math
const clamp = (x, a = 0, b = 1) => max(a, min(b, x))

export const centre = [228, -315]
// The pens: 9 across, two rows of two deep (src/london/smithfield.js).
const pen = 3.4,
  x0 = 214,
  z0 = -326
// The size of the beasts' grid: the droves' own, so that the bodies are shared.
const coarse = 3
const penAt = (i, row, k) => [x0 + i * pen, z0 + row * (2 * pen + 3) + k * pen]
// The horse rail, the trough and the line horses are shown along.
export const rail = [196, -309, 210, -307]
const trough = { x: 203.5, z: -316.5, a: 0.3 }
const showLine = [
  [189, -304.3],
  [214, -304.3],
]
// Open ground east of the pens where cattle stand, and the strip between
// the pens and the houses.
const cattleGround = [
  [247.5, 258, -322, -307],
  [217, 243, -307.5, -302],
]

export function* prepareSmithfield(root, { seed, ground }) {
  const r = rng(seed * 811 + 41)
  r()
  const group = new T.Group()
  group.name = 'Smithfield stock'
  root.add(group)
  // Sheep and cattle in one mesh, sculpted coarse: there are many.
  yield* warm('sheep', coarse)
  yield* warm('cow', coarse)
  const rig = herd(group, 'Smithfield sheep and cattle')
  const flock = []
  const pens = []
  for (let i = 0; i < 9; i++) for (let row = 0; row < 2; row++) for (let k = 0; k < 2; k++) pens.push(penAt(i, row, k))
  // About a third of the pens hold sheep, two to four apiece.
  for (const [px, pz] of pens) {
    if (r() > 0.32 || flock.length > 17) continue
    const n = 2 + floor(r() * 2)
    for (let j = 0; j < n; j++) {
      const m = sheep(rig, rig.top, seed * 7 + flock.length * 31, coarse)
      flock.push({ m, kind: 'sheep', pen: [px + 0.5, px + pen - 0.5, pz + 0.5, pz + pen - 0.5], x: px + 0.6 + r() * (pen - 1.2), z: pz + 0.6 + r() * (pen - 1.2), a: r() * PI * 2, v: 0, graze: r() < 0.5 ? 1 : 0, goal: null, until: r() * 6, kick: r() * 10 })
      if (flock.length % 6 === 0) yield
    }
  }
  for (const [ax, bx, az, bz] of cattleGround) {
    const n = ax > 245 ? 4 : 3
    const cx = (ax + bx) / 2,
      cz = (az + bz) / 2
    for (let j = 0; j < n; j++) {
      const m = cow(rig, rig.top, seed * 13 + j * 17 + (ax | 0), coarse)
      // Standing loosely in a group, most facing the same way.
      const x = cx + (r() - 0.5) * (bx - ax) * 0.7,
        z = cz + (r() - 0.5) * (bz - az) * 0.7
      flock.push({ m, kind: 'cattle', pen: [ax, bx, az, bz], x, z, a: PI * 0.5 + (r() - 0.5) * 1.2, v: 0, graze: r() < 0.6 ? 1 : 0, goal: null, until: r() * 8, kick: r() * 10 })
    }
    yield
  }
  // Those that share a pen, or a piece of ground.
  for (const b of flock) b.mates = flock.filter((o) => o.pen[0] === b.pen[0] && o.pen[2] === b.pen[2])
  const herdMesh = rig.bake(60)
  herdMesh.frustumCulled = true
  herdMesh.boundingSphere.center.set(centre[0], 1, centre[1])
  herdMesh.boundingSphere.radius = 40
  yield
  // Horses: three tied at the rail, one at the trough, one led out.
  const hrig = herd(group, 'Smithfield horses')
  const horses = []
  const [rx, rz, RX, RZ] = rail
  const along = atan2(RX - rx, RZ - rz)
  const across = along - PI / 2
  const spots = [
    ...[0.3, 0.75].map((f) => ({ kind: 'tied', x: rx + (RX - rx) * f - sin(across) * 1.55, z: rz + (RZ - rz) * f - cos(across) * 1.55, a: across })),
    { kind: 'drink', x: trough.x + cos(trough.a) * 1.75, z: trough.z - sin(trough.a) * 1.75, a: atan2(-cos(trough.a), sin(trough.a)) },
    { kind: 'led', x: showLine[0][0], z: showLine[0][1], a: PI / 2 },
  ]
  for (const [i, s] of spots.entries()) {
    const spec = horseKind(seed * 101 + i * 977, i === 1 ? 'pack' : 'riding')
    spec.coarse = 3
    const model = yield* horseSteps(hrig, hrig.top, spec)
    yield
    halter(hrig, model, spec.seed)
    const plain = model.again
    model.again = function* (near) {
      const other = yield* plain(near)
      halter(near, other, spec.seed)
      return other
    }
    const size = spec.height / 1.55
    model.root.scale.setScalar(size)
    horses.push({ ...s, spec, model, size, gait: rider(model), v: 0, s: 0, dir: 1, wait: 0, fresh: true, shyUntil: 0, box: { x: 0, z: 0, a: 0, w: 0.4 * size, l: 1.25 * size, room: 0.3, speed: 0, top: 2 } })
  }
  const horseMesh = hrig.bake(60)
  horseMesh.frustumCulled = true
  horseMesh.boundingSphere.center.set(203, 1.2, -310)
  horseMesh.boundingSphere.radius = 18
  yield
  // A dealer at the rail and the man showing the horse.
  const dealer = yield* leaderSteps(group, seed * 3 + 11, 'player', { rank: 'artisan' })
  yield
  const groom = yield* leaderSteps(group, seed * 3 + 17, 'porter', { rank: 'servant' })
  yield
  const drover = yield* leaderSteps(group, seed * 3 + 23, 'porter', { rank: 'poor', place: 'country' })
  const hand = new T.Vector3()
  const movers = []
  const lineLength = hypot(showLine[1][0] - showLine[0][0], showLine[1][1] - showLine[0][1])
  const lineA = atan2(showLine[1][0] - showLine[0][0], showLine[1][1] - showLine[0][1])
  let emit = null
  let clock = 0

  function moveBeast(b, t, dt, will, live) {
    // Stand, graze, take a few steps within its pen or ground, shy from Will.
    const dw = hypot(will.x - b.x, will.z - b.z)
    if (dw < (b.kind === 'cattle' ? 2.2 : 1.4) && b.kind === 'cattle') {
      const a = atan2(b.x - will.x, b.z - will.z)
      b.goal = [b.x + sin(a) * 2, b.z + cos(a) * 2]
      b.until = t + 3
    } else if (t > b.until) {
      if (b.goal || r() < 0.5) {
        b.goal = null
        b.graze = r() < 0.65 ? 1 : 0
        b.until = t + 4 + r() * 10
      } else {
        const [ax, bx, az, bz] = b.pen
        b.goal = [ax + r() * (bx - ax), az + r() * (bz - az)]
        b.until = t + 6
      }
    }
    // Watched closely, it stands and looks back.
    const eye = b.heed
    b.heed = null
    if (eye) {
      b.goal = null
      b.until = max(b.until, t + 2)
    }
    // `cue` is what a close look asks of it (src/ideas/stages/beasts.js): to
    // stand as it is, to turn about where it stands, or to walk to a place.
    if (b.cue?.still) b.goal = null
    if (b.cue?.to) b.goal = hypot(b.cue.to[0] - b.x, b.cue.to[1] - b.z) < 0.22 ? null : b.cue.to
    let want = 0,
      shift = 0
    if (b.cue?.face !== undefined) {
      const turn = atan2(sin(b.cue.face - b.a), cos(b.cue.face - b.a))
      b.a += clamp(turn * 3, -1.3, 1.3) * dt
      shift = 0.22 * clamp(abs(turn) * 4)
    }
    if (b.goal) {
      const dx = b.goal[0] - b.x,
        dz = b.goal[1] - b.z
      const d = hypot(dx, dz)
      if (d < 0.2) b.goal = null
      else {
        const turn = atan2(sin(atan2(dx, dz) - b.a), cos(atan2(dx, dz) - b.a))
        const brisk = b.cue?.to ? 2 : 1
        b.a += clamp(turn, -dt * 1.5 * brisk, dt * 1.5 * brisk)
        want = 0.4 * brisk * clamp(1 - abs(turn) / 2)
      }
    }
    b.v += (want - b.v) * clamp(dt * 2)
    b.x += sin(b.a) * b.v * dt
    b.z += cos(b.a) * b.v * dt
    const [ax, bx, az, bz] = b.pen
    b.x = clamp(b.x, ax, bx)
    b.z = clamp(b.z, az, bz)
    const m = b.m
    m.root.position.set(b.x, ground(b.x, b.z), b.z)
    m.root.rotation.y = b.a
    const to = eye ? atan2(eye[0] - b.x, eye[2] - b.z) - b.a : 0
    const look = eye ? clamp(atan2(sin(to), cos(to)), -0.8, 0.8) : 0.3 * sin(t * 0.3 + b.kick) ** 5
    b.look = (b.look || 0) + (look - (b.look || 0)) * clamp(dt * 3)
    if (live || eye) walk(m, t, dt, max(b.v, shift), b.v > 0.05 || eye ? 0 : b.graze, b.look)
  }
  // Lay everything out once, legs and all.
  for (const b of flock) moveBeast(b, 0, 0.016, { x: 1e5, z: 1e5 }, true)

  function moveHorse(h, t, dt, will, live) {
    if (h.kind === 'led') {
      // Up the line at a brisk walk, turn, and back, with a pause at each end.
      if (h.wait > 0) {
        h.wait -= dt
        h.v = max(0, h.v - dt * 2)
        if (h.wait <= 0) h.dir = -h.dir
      } else {
        const end = h.dir > 0 ? lineLength : 0
        const left = abs(end - h.s)
        const target = h.heed ? 0 : min(1.75, Math.sqrt(2 * 0.8 * left))
        h.v += clamp(target - h.v, -2 * dt, 0.8 * dt)
        h.s = clamp(h.s + h.dir * h.v * dt, 0, lineLength)
        if (left < 0.05) h.wait = 4 + r() * 5
      }
      // Turning round at each end: swing through a half circle in place.
      const facing = h.dir > 0 ? lineA : lineA + PI
      const goal = h.wait > 0 && h.wait < 2.5 ? facing + PI * (1 - h.wait / 2.5) : facing
      h.a += atan2(sin(goal - h.a), cos(goal - h.a)) * clamp(dt * 3)
      h.x = showLine[0][0] + sin(lineA) * h.s
      h.z = showLine[0][1] + cos(lineA) * h.s
    }
    if (t < h.shyUntil) {
      // Startled: a step back from the rail and a toss of the head.
      h.x -= sin(h.a) * 0.25 * dt
      h.z -= cos(h.a) * 0.25 * dt
    } else if (h.kind !== 'led') {
      h.x += (h.home[0] - h.x) * clamp(dt * 0.5)
      h.z += (h.home[1] - h.z) * clamp(dt * 0.5)
    }
    if (h.fresh) h.gait.reset()
    if (live || h.fresh) h.gait.update(t, dt, { x: h.x, z: h.z, a: h.a, speed: h.kind === 'led' ? h.v : 0, ground, watched: !!h.heed }, 1)
    h.heed = null
    h.fresh = false
    Object.assign(h.box, { x: h.x + sin(h.a) * 0.25 * h.size, z: h.z + cos(h.a) * 0.25 * h.size, a: h.a, speed: h.v })
    movers.push(h.box)
  }
  for (const h of horses) {
    h.home = [h.x, h.z]
    if (h.kind === 'drink') h.gait.lower(true)
  }
  const groomAt = { x: 0, z: 0, a: 0 }
  return {
    group,
    flock,
    horses,
    movers,
    attach(effect) {
      emit = effect
    },
    near: (will) => hypot(will.x - centre[0], will.z - centre[1]),
    // Startle the horses near (x, z): they stop, step back and toss.
    shy(x, z, reach) {
      for (const h of horses)
        if (hypot(h.x - x, h.z - z) < reach && clock > h.shyUntil + 4) {
          h.shyUntil = clock + 1.4
          h.gait.toss(clock)
          if (emit) emit('snort', { x: h.x, z: h.z })
        }
    },
    update(t, dt, will, hour) {
      clock = t
      movers.length = 0
      const d = hypot(will.x - centre[0], will.z - centre[1])
      // A market by day; the beasts are gone by night.
      group.visible = d < 150 && hour < 2
      if (!group.visible) return
      dt = min(dt, 0.1)
      // Only the nearest beasts move their legs; the rest stand as they are.
      let live = 0
      for (const b of flock) {
        const dw = hypot(will.x - b.x, will.z - b.z)
        const on = dw < 22 && live < 12
        if (on) live++
        if (on || b.goal) moveBeast(b, t, dt, will, on)
        if (b.kind === 'cattle') {
          b.box = b.box || { x: 0, z: 0, a: 0, w: 0.3 * b.m.size, l: 0.85 * b.m.size, room: 0.15, speed: 0, top: 1.4 }
          Object.assign(b.box, { x: b.x, z: b.z, a: b.a, speed: b.v })
          movers.push(b.box)
        }
        if (b.cue?.sound && emit) emit(b.cue.sound, { x: b.x, z: b.z })
        if (b.cue) b.cue.sound = null
        if (emit && dw < 16 && r() < dt * (b.kind === 'cattle' ? 0.01 : 0.025)) emit(b.kind === 'cattle' ? 'low' : 'bleat', { x: b.x, z: b.z })
      }
      for (const h of horses) moveHorse(h, t, dt, will, d < 60)
      // The groom walks at the led horse's near side, hand on the halter.
      const led = horses.find((h) => h.kind === 'led')
      groomAt.x = led.x + cos(led.a) * 0.7 * led.size + sin(led.a) * 0.9 * led.size
      groomAt.z = led.z - sin(led.a) * 0.7 * led.size + cos(led.a) * 0.9 * led.size
      const close = d < 45
      groom.visible = dealer.visible = drover.visible = close
      if (close) {
        bridle(led.model, hand, 1)
        groom.update(t, dt, groomAt.x, ground(groomAt.x, groomAt.z), groomAt.z, led.a, led.v, hand, null)
        // The dealer stands by the rail and watches his horse shown.
        const dx = 199,
          dz = -305.6
        const look = atan2(led.x - dx, led.z - dz)
        dealer.update(t, dt, dx, ground(dx, dz), dz, look, 0, null, null)
        drover.update(t, dt, 252, ground(252, -306), -306, PI, 0, null, null)
      }
      movers.push({ x: groomAt.x, z: groomAt.z, a: led.a, w: 0.2, l: 0.2, room: 0.05, speed: led.v, top: 2 })
      rig.near(will.x, will.z)
      hrig.near(will.x, will.z)
    },
    things(cards) {
      if (!group.visible) return []
      const out = []
      for (const b of flock) out.push({ x: b.x, y: ground(b.x, b.z) + (b.kind === 'cattle' ? 0.9 : 0.5) * b.m.size, z: b.z, r: b.kind === 'cattle' ? 0.6 : 0.35, head: b.m.named?.head, body: b.m, beast: b, thing: b.kind === 'cattle' ? cards.cattle : cards.sheep })
      for (const h of horses) out.push({ x: h.x, y: ground(h.x, h.z) + 1.25 * h.size, z: h.z, r: 0.75 * h.size, tall: 0.45, head: h.model.head, body: h.model, beast: h, thing: h.kind === 'led' ? cards.shown : h.kind === 'drink' ? cards.drinking : cards.forSale })
      if (groom.visible) out.push({ x: groomAt.x, y: ground(groomAt.x, groomAt.z) + 1, z: groomAt.z, r: 0.3, tall: 0.75, thing: cards.groom })
      if (dealer.visible) out.push({ x: 199, y: ground(199, -305.6) + 1, z: -305.6, r: 0.3, tall: 0.75, thing: cards.dealer })
      if (drover.visible) out.push({ x: 252, y: ground(252, -306) + 1, z: -306, r: 0.3, tall: 0.75, thing: cards.drover })
      return out
    },
    dispose() {
      for (const m of [herdMesh, horseMesh]) {
        m.removeFromParent()
        m.skeleton.dispose()
        m.geometry.dispose()
        m.material.dispose()
      }
      for (const p of [dealer, groom, drover]) p.dispose()
      group.removeFromParent()
    },
  }
}
