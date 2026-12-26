// Things that can be pushed, carried, thrown or knocked over. See layers.js
// for what a layer may do.
//
// What stands at the doors and lies in the street is chosen everywhere by
// clutter/planner.js. Each piece is registered with the place's town as Will
// comes near and let go behind him, under an id that names its starting
// spot, so the town's object memory keeps where it was left. On the surveyed
// streets a few play places are fixed for the quarter: bowling
// alleys, a skittle ground of ninepins, a football, a costermonger's
// apples with a hand bell, and casks chocked at the top of the hills that
// fall to the Thames.
//
// The town solves contact and movement (src/play/impacts.js, with the
// rolling step in src/things/rolling.js). This layer draws the pieces in
// shared instanced batches, gives them the street's walls, posts, camber
// and river, and tells the other layers what happened through stir.js.
import * as T from 'three'
import { physical } from '../things/physical.js'
import { loose as cards } from '../things/catalogue.js'
import { stand } from '../things/rolling.js'
import { heightAt, slopeAt } from '../world/ground.js'
import { stir } from './stir.js'
import { streetGround } from './loose/ground.js'
import { findGround, onStreet } from './loose/sites.js'
import { pools, modelOf } from './loose/models.js'
import { hand } from './loose/hand.js'
import {
  rect, at, alleyPlan, pinsPlan, stallPlan, drawAlley, drawPins, drawStall, drawBell, drawTarget,
} from './loose/grounds.js'

const { abs, hypot, sin, cos, min, max, PI, floor, sqrt, atan2 } = Math
const Y = new T.Vector3(0, 1, 0), X = new T.Vector3(1, 0, 0)
const qa = new T.Quaternion(), qb = new T.Quaternion(), qc = new T.Quaternion()
const scratch = new T.Vector3()
const clamp01 = (v) => min(1, max(0, v))

const SITE = 85
// Litter is kept only where it can be made out; a cask is seen from farther.
const LITTER = { load: 28, keep: 44 }, BULKY = { load: 52, keep: 80 }
const MOST = 230, AWAKE = 24

// Inside a plan rectangle, grown by r.
function insideRect(q, x, z, r) {
  const u = (x - q.x) * q.c - (z - q.z) * q.s, v = (x - q.x) * q.s + (z - q.z) * q.c
  return abs(u) < q.a + r && abs(v) < q.b + r
}
function rectHit(q, x, z, r) {
  const u = (x - q.x) * q.c - (z - q.z) * q.s, v = (x - q.x) * q.s + (z - q.z) * q.c
  if (abs(u) >= q.a + r || abs(v) >= q.b + r) return null
  const cu = max(-q.a, min(q.a, u)), cv = max(-q.b, min(q.b, v))
  let nu = u - cu, nv = v - cv
  const gap = hypot(nu, nv)
  let depth
  if (gap > 1e-6) {
    if (gap >= r) return null
    nu /= gap
    nv /= gap
    depth = r - gap
  } else if (q.a - abs(u) < q.b - abs(v)) {
    nu = Math.sign(u) || 1
    nv = 0
    depth = q.a - abs(u) + r
  } else {
    nu = 0
    nv = Math.sign(v) || 1
    depth = q.b - abs(v) + r
  }
  return { nx: nu * q.c + nv * q.s, nz: -nu * q.s + nv * q.c, depth }
}

export function loose(context) {
  const { plan, cells, size, bank, spots, furniture } = context
  const ground = context.streets ?? streetGround(context)
  const id = context.id ?? (bank ? 'bank' : 'city')
  // Southwark's quarter is laid in the same world metres as Bankside's
  // town; the City's quarter shares its place's axes. Either way a point
  // of the quarter is a point of the sim.
  const walkable = bank
    ? (x, z) => x <= -357.4 && x >= -681 && z >= -241 && z <= 278
    : (x, z) => x < 430 && z > -840 && z < 620 && (x >= 35 || z <= -254 || z >= 151 || (x < -110 && z > 26)) &&
        // The wall and its ditch north of Little Moorfields.
        !(x > 35 && z > 117 && z < 205)
  const bounds = context.bounds ?? (bank
    ? { minX: -700, maxX: -330, minZ: -260, maxZ: 300 }
    : { minX: -285, maxX: 432, minZ: -842, maxZ: 622 })

  // --- The play places, fixed for the quarter --------------------------------
  const places = []
  function addPlace(place) {
    places.push(place)
    furniture.leave.push({ x: place.x, z: place.z, r: place.reach })
  }
  function alley(name, ax, az) {
    const given = spots.find((s) => s.kind === 'alley' && !s.loose && hypot(s.x - ax, s.z - az) < 200)
    const L = 22, W = 3.6
    const spot = given ? { x: given.x, z: given.z, a: given.a ?? 0 } : findGround(context, ground, ax, az, L + 6, W + 4, walkable)
    if (!spot) return
    const site = { kind: 'alley', name, x: spot.x, z: spot.z, angle: spot.a, c: cos(spot.a), s: sin(spot.a), length: L, width: W, reach: L / 2 + 5, built: !given }
    site.plan = alleyPlan(site)
    addPlace(site)
    if (!given) spots.push({ kind: 'alley', x: site.x, z: site.z, a: site.angle, r: L / 2, loose: true })
  }
  function skittles(name, point) {
    if (!point) return
    const L = 10
    const site = { kind: 'pins', name, x: point.x, z: point.z, angle: point.a, c: cos(point.a), s: sin(point.a), length: L, reach: L / 2 + 3, built: true }
    site.plan = pinsPlan(site)
    addPlace(site)
  }
  // Whether a place's solids leave every street's middle line open, so
  // that walkers and the map's routes still pass.
  function leavesWayOpen(plan2) {
    for (const road of plan.roads)
      for (let i = 1; i < road.points.length; i++) {
        const [a, b] = road.points[i - 1], [c, d] = road.points[i]
        const n = Math.ceil(hypot(c - a, d - b) / 0.5)
        for (let j = 0; j <= n; j++) {
          const x = a + ((c - a) * j) / n, z = b + ((d - b) * j) / n
          if (plan2.solids.some((q) => insideRect(q, x, z, 0.75))) return false
        }
      }
    return true
  }
  // A costermonger's stall at the side of a street: the first of a few
  // spots along it that leaves the ways open.
  function stall(name, street, ts, inset) {
    for (const t of ts)
      for (const side of [1, -1]) {
        const point = onStreet(plan, street, t, side, inset)
        if (!point) continue
        const site = { kind: 'stall', name, x: point.x, z: point.z, angle: point.a, c: cos(point.a), s: sin(point.a), reach: 3, built: true }
        site.plan = stallPlan(site)
        if (!leavesWayOpen(site.plan)) continue
        addPlace(site)
        return
      }
  }
  function ball(name, point) {
    if (!point) return
    addPlace({ kind: 'ball', name, x: point.x, z: point.z, angle: 0, reach: 1, plan: { solids: [], pieces: [{ kind: 'ball', x: point.x, z: point.z, r: 0.11, h: 0.22 }] } })
  }
  // Casks lying chocked at the head of a street that falls to the river,
  // their axes across the street, ready to roll down it.
  function hill(name, street, t) {
    const pieces = []
    for (const [k, side, size] of [[0, 1, [0.29, 0.78]], [1, 1, [0.34, 0.92]], [2, -1, [0.24, 0.62]]]) {
      const p = onStreet(plan, street, t + k * 0.03, side, 1.1, context.height)
      if (!p) continue
      pieces.push({ kind: 'cask', x: p.x, z: p.z, r: size[0], h: size[1], tilt: PI / 2, chock: true, axis: p.a + PI / 2,
        card: size[0] > 0.3 ? cards.hogshead : size[0] > 0.25 ? cards.barrel : cards.kilderkin })
      const q = onStreet(plan, street, max(0, t + k * 0.03 - 0.016), -side, 0.75, context.height)
      if (q) pieces.push({ kind: 'cask', x: q.x, z: q.z, r: size[0] * 0.92, h: size[1] * 0.92, card: cards.barrel })
    }
    if (pieces.length) addPlace({ kind: 'hill', name, x: pieces[0].x, z: pieces[0].z, angle: 0, reach: 6, plan: { solids: [], pieces } })
  }
  function target(spot) {
    const site = { kind: 'target', name: 'butts', x: spot.x, z: spot.z, angle: spot.a ?? 0, c: cos(spot.a ?? 0), s: sin(spot.a ?? 0), reach: 2, built: true, plan: { solids: [], pieces: [] } }
    site.plan.solids.push(rect(site.x, site.z, site.angle, 0.6, 0.35))
    addPlace(site)
  }
  if (context.dry) {
    // A village has none.
  } else if (bank) {
    alley('Paris Garden', -505, -100)
    skittles('Skittle ground behind the Tabard', (() => {
      const g = findGround(context, ground, -515, -12, 11, 3, walkable)
      return g && { x: g.x, z: g.z, a: g.a }
    })())
    stall('Long Southwark', 'Long Southwark', [0.42, 0.38, 0.46, 0.34, 0.5], 0.9)
    ball('St George’s Fields', onStreet(plan, 'St George’s Fields', 0.5, 1, 0.5))
  } else {
    alley('Spital fields', 232, 262)
    skittles('Skittle ground without Aldgate', (() => {
      const g = findGround(context, ground, 205, 400, 11, 3, walkable)
      return g && { x: g.x, z: g.z, a: g.a }
    })())
    stall('Gracechurch Street', 'Gracechurch Street', [0.33, 0.3, 0.37], 1.0)
    ball('Little Moorfields', onStreet(plan, 'Little Moorfields', 0.42, 1, 0.4))
    hill('Pudding Lane', 'Pudding Lane', 0.02)
    hill('St Dunstan’s Hill', 'St Dunstan’s Hill', 0.02)
  }
  for (const s of spots) if (s.kind === 'butts') target(s)
  // Push the play places for the layers after this one.
  for (const p of places)
    if (p.kind === 'pins') spots.push({ kind: 'skittles', x: p.x, z: p.z, a: p.angle, r: p.length / 2 })
    else if (p.kind === 'stall') spots.push({ kind: 'stall', x: p.x, z: p.z, a: p.angle, r: 1.5, goods: 'apples' })
    // The open ground round a football, where a game may run.
    else if (p.kind === 'ball') spots.push({ kind: 'pitch', x: p.x, z: p.z, a: 0, r: 24 })
  const solids = places.flatMap((p) => p.plan.solids)
  const greens = []
  // How far the rolled turf of an alley stands above the ground here.
  const turf = (x, z, kind) => {
    // The streets of the City are laid a hand’s breadth above the earth.
    if (kind === 'ball') return bank ? 0 : 0.042
    for (const q of greens) if (q.level && insideRect(q, x, z, 0)) return max(0, heightAt(q.x, q.z) + 0.04 - heightAt(x, z))
    return 0
  }
  for (const p of places)
    if (p.kind === 'alley') greens.push({ ...rect(p.x, p.z, p.angle, p.width / 2, p.length / 2), rough: 0, level: true })
    else if (p.kind === 'pins') greens.push({ ...rect(p.x, p.z, p.angle, 1, p.length / 2), rough: 0.05 })

  // --- Pieces, cells and registration ----------------------------------------
  const loaded = new Set()
  const entries = new Map()
  const eaten = new Set()
  let host = null, scene = null, field = null, pool = null, unhand = null, say = () => {}
  const grip = hand(api())
  const built = new Map()
  let clock = 0, lastCheck = -1, wx = 0, wz = 0

  // A body's draw: one instance in its kind's batch and its shadow.
  function draw(e) {
    const p = e.p
    if (!p || !e.pool) return
    const kind = p.kind
    const m = modelOf(e.model ?? kind)
    if (p.held) {
      qa.set(p.q?.[0] ?? 0, p.q?.[1] ?? 0, p.q?.[2] ?? 0, p.q?.[3] ?? 1)
      const k = p.type.roll === 'slab' ? e.piece.size ?? 1 : p.r
      pool.set(e, p.handX, p.handY, p.handZ, qa, k, k, k)
      pool.shadow(e, p.handX, heightAt(p.handX, p.handZ), p.handZ, 0, 0.01, 0.01)
      return
    }
    if (p.gone) {
      pool.set(e, p.x, -200, p.z, qa.identity(), 0.001, 0.001, 0.001)
      pool.shadow(e, p.x, -200, p.z, 0, 0.01, 0.01)
      return
    }
    const ground = heightAt(p.x, p.z)
    const roll = p.type.roll
    if (roll === 'slab') {
      const k = e.piece.size ?? 1
      qa.set(p.q[0], p.q[1], p.q[2], p.q[3])
      pool.set(e, p.x, p.y, p.z, qa, k, k, k)
      const up = max(0, p.y - ground - p.half[1]), w = max(0.06, 2.3 * hypot(p.half[0], p.half[2]))
      if (p.mode === 'float' || p.mode === 'sink') pool.shadow(e, p.x, -200, p.z, 0, 0.01, 0.01)
      else pool.shadow(e, p.x, ground, p.z, p.yaw, w, w, 0.8 / (1 + up * 1.6))
      return
    }
    if (roll === 'ball' || roll === 'bowl') {
      if (roll === 'bowl') {
        const v = hypot(p.vx, p.vz)
        const lean = p.side * 0.16 * clamp01(1 - v / 2.5) * (p.mode === 'roll' && v > 0.02 ? 1 : 0)
        qa.setFromAxisAngle(Y, p.head ?? 0).multiply(qb.setFromAxisAngle(scratch.set(0, 0, 1), lean))
        // The bowl rolls on its running edge, about its own axis.
        p.spinA = (p.spinA ?? 0) + 0
        qa.multiply(qc.setFromAxisAngle(X, p.roll))
      } else qa.set(p.q[0], p.q[1], p.q[2], p.q[3])
      const sx = kind === 'bowl' ? p.r * 0.82 : p.r
      p.bed = kind === 'bowl' || kind === 'jack' || kind === 'ball' ? turf(p.x, p.z, kind) : 0
      pool.set(e, p.x, p.y + p.r * (kind === 'bowl' ? 0.95 : 1) + p.bed, p.z, qa, kind === 'bowl' ? p.r : sx, p.r, p.r)
      const up = max(0, p.y - ground)
      pool.shadow(e, p.x, ground + p.bed, p.z, 0, p.r * 2.6, p.r * 2.6, 1 / (1 + up * 1.5))
      return
    }
    if (roll && (p.mode === 'tip' || p.mode === 'lie' || p.mode === 'float' || p.mode === 'sink')) {
      const a = p.mode === 'tip' ? p.tipA : p.yaw
      const t = p.mode === 'tip' ? p.tilt : PI / 2
      const dx = sin(a), dz = cos(a)
      let bx, by, bz
      if (p.mode === 'tip') {
        bx = p.pivX - dx * p.r * cos(t)
        bz = p.pivZ - dz * p.r * cos(t)
        by = heightAt(p.pivX, p.pivZ) + p.r * sin(t)
      } else {
        const bob = p.mode === 'lie' ? 0.005 * abs(sin(p.roll * 4)) * clamp01(hypot(p.vx, p.vz) / 2) : 0
        bx = p.x - dx * p.len / 2
        bz = p.z - dz * p.len / 2
        by = (p.mode === 'lie' ? ground : p.y) + p.r + bob
      }
      qa.setFromAxisAngle(Y, a).multiply(qb.setFromAxisAngle(X, t)).multiply(qc.setFromAxisAngle(Y, p.roll))
      pool.set(e, bx, by, bz, qa, p.r, p.len, p.r)
      if (p.mode === 'float' || p.mode === 'sink') pool.shadow(e, p.x, -200, p.z, 0, 0.01, 0.01)
      else pool.shadow(e, p.x, ground, p.z, a, p.r * 2.4, p.len * 1.15)
      return
    }
    // Standing: on the slope of the street, rocking about its base.
    const fixed = m.fixed
    qa.setFromUnitVectors(Y, scratch.set(-slopeAt(p.x, p.z, 1, 0), 1, -slopeAt(p.x, p.z, 0, 1)).normalize())
    const tilt = hypot(p.leanX, p.leanZ)
    let y = (p.held ? 0 : ground)
    if (tilt > 1e-5) {
      qa.multiply(qb.setFromAxisAngle(scratch.set(p.leanZ / tilt, 0, -p.leanX / tilt), tilt))
      y += 0.86 * p.r * sin(tilt)
    }
    qa.multiply(qb.setFromAxisAngle(Y, (e.piece.yaw ?? 0) + p.yaw))
    if (kind === 'bale') pool.set(e, p.x, y, p.z, qa, p.r, p.h, p.r)
    else if (fixed) pool.set(e, p.x, y, p.z, qa, 1, 1, 1)
    else if (p.casing) {
      // An opened crate is drawn by its casing (src/hands/crate.js).
      p.casing.put(host.root, scratch.set(p.x, y, p.z), qa)
      pool.set(e, p.x, -200, p.z, qa, 0.001, 0.001, 0.001)
    } else pool.set(e, p.x, y, p.z, qa, p.r, p.len ?? p.h, p.r)
    const w = p.box ? p.box * 2.5 : p.r * 2.6
    pool.shadow(e, p.x, ground, p.z, (e.piece.yaw ?? 0) + p.yaw, w, kind === 'barrow' ? 1.9 : w)
  }
  function drawStatic(e) {
    const { piece } = e
    const g = heightAt(piece.x, piece.z)
    qa.setFromAxisAngle(Y, piece.yaw ?? 0)
    pool.set(e, piece.x, g, piece.z, qa, 1, 1, 1)
    pool.shadow(e, piece.x, g, piece.z, piece.yaw ?? 0, piece.kind === 'billets' ? 1.7 : 0.7, piece.kind === 'billets' ? 0.9 : 1.2, 0.8)
  }

  // Walls, posts and site fences for a rolling or sliding body.
  function walls(p, stopAt, solidThere) {
    const r = p.round + p.box
    const lx = p.lastX ?? p.x, lz = p.lastZ ?? p.z
    // A fast body is checked along its path, so it cannot pass a wall.
    const step = hypot(p.x - lx, p.z - lz)
    if (step > r * 0.7) {
      const n = Math.ceil(step / (r * 0.6))
      for (let i = 1; i <= n; i++) {
        const x = lx + ((p.x - lx) * i) / n, z = lz + ((p.z - lz) * i) / n
        if (ground.wallHit(x, z, r) || solidAt(x, z, r)) {
          p.x = lx + ((p.x - lx) * (i - 1)) / n
          p.z = lz + ((p.z - lz) * (i - 1)) / n
          break
        }
      }
    }
    const hit = ground.wallHit(p.x, p.z, r)
    if (hit) stopAt(hit)
    for (const q of solids) {
      const h = rectHit(q, p.x, p.z, r)
      if (h) stopAt(h)
    }
    const c = cells?.get(floor(p.x / size) * 1024 + floor(p.z / size))
    if (c) for (const post of ground.posts(c)) {
      const dx = p.x - post.x, dz = p.z - post.z, d = hypot(dx, dz), reach = r + post.r
      if (d < reach && d > 1e-6) stopAt({ nx: dx / d, nz: dz / d, depth: reach - d })
    }
    // A fence the plan has no rectangle for: go back the way it came.
    if (!hit && (solidThere ?? context.solid)(p.x, p.z, r * 0.5) && (solidThere || !plan.obstruction(p.x, p.z, r * 0.5))) {
      const v = hypot(p.vx, p.vz)
      if (v > 1e-4) stopAt({ nx: -p.vx / v, nz: -p.vz / v, depth: hypot(p.x - lx, p.z - lz) + 0.01 })
    }
    p.lastX = p.x
    p.lastZ = p.z
  }
  // The ground under a body: the street's, but the alleys' rolled turf and
  // the skittle runs are smooth and level.
  function lay(x, z, out) {
    for (const q of greens)
      if (insideRect(q, x, z, 0)) {
        out.gx = out.gz = out.trough = 0
        out.rough = q.rough
        return out
      }
    return ground.lay(x, z, out)
  }
  const solidAt = (x, z, r) => solids.some((q) => insideRect(q, x, z, r))

  // Things that happen to a body, told to the street.
  function event(p, kind, amount) {
    if (!host) return
    const t = host.sim.clock
    const e = entries.get(p.id)
    if (kind === 'splash') {
      host.effect('swim', p, min(1, 0.4 + amount))
      stir.emit({ kind: 'noise', x: p.x, z: p.z, t, loud: clamp01(0.3 + amount), r: 18, by: 'thing' })
      splash(p.x, p.z)
      return
    }
    if (kind === 'freed') {
      host.effect('wood', p, 0.6)
      return
    }
    if (kind === 'rolling') {
      if (p.type.roll === 'ball' || p.type.roll === 'bowl') {
        stir.emit({ kind: 'ball', x: p.x, z: p.z, t, vx: p.vx, vz: p.vz, r: 14, by: p.kicker ?? 'will' })
      } else {
        host.effect(p.type.sound, p, min(0.5, 0.12 + amount * 0.08))
        stir.emit({ kind: 'noise', x: p.x, z: p.z, t, loud: clamp01(0.15 + amount * 0.08 * sqrt(p.mass)), r: 16, by: 'thing' })
      }
      return
    }
    const loud = clamp01(amount * sqrt(p.mass) * 0.55)
    if (kind === 'land') host.effect(p.type.sound === 'cask' ? 'cask' : 'wood', p, min(1, 0.3 + loud))
    if (kind === 'bounce') host.effect('thud', p, min(0.6, 0.1 + amount * 0.05))
    if (p.type.roll === 'ball' || p.type.roll === 'bowl') {
      if (kind === 'struck') stir.emit({ kind: 'ball', x: p.x, z: p.z, t, vx: p.vx, vz: p.vz, r: 14, by: 'will' })
    } else if (loud > 0.12) stir.emit({ kind: 'noise', x: p.x, z: p.z, t, loud, r: 8 + 20 * loud, by: 'thing' })
    // A basket knocked over spills its apples down the street.
    if (!e?.piece.fill || e.spilled) return
    if (e.piece.fill === 'water') {
      // A knock slops a little over the rim; going over empties it.
      if (p.mode === 'lie') pour(e)
      else if (kind === 'struck' && p.mode === 'stand') wetGround(p.x + p.vx * 0.12, p.z + p.vz * 0.12, 0.4, 35)
    } else if (p.mode === 'tip') spill(e, true)
  }

  function register(piece, owner) {
    if (entries.has(piece.id) || eaten.has(piece.id)) return
    if (entries.size >= MOST && !piece.must) return
    const kind = piece.kind
    // What spills from it keeps to the same bounds and walls.
    const e = { piece, owner, bounds: owner.bounds, solid: owner.solid, p: null, remove: null, pool: null }
    if (piece.fill === 'water') e.model = 'fullPail'
    if (!pool.take(e.model ?? kind, e, piece.tint ?? 0xffffff)) return
    entries.set(piece.id, e)
    if (kind === 'ladder' || kind === 'billets') {
      drawStatic(e)
      return
    }
    const item = {
      id: piece.id, kind, x: piece.x, z: piece.z, r: piece.r, h: piece.h,
      bounds: owner.bounds ?? bounds, card: piece.card, tilt: piece.tilt, axis: piece.axis, chock: piece.chock,
      tint: piece.tint, draw: () => draw(e), bind: (p) => { e.p = p },
      walls: (p, stopAt) => walls(p, stopAt, owner.solid), event, lay, water: owner.solid ? null : ground.water,
    }
    if (piece.tilt) item.tilt = piece.tilt
    const half = modelOf(kind).half
    if (half) {
      // It lies on its broad face, turned at random.
      const k = piece.size ?? 1, a = (piece.yaw ?? 0) / 2
      Object.assign(item, { half: half.map((v) => v * k), q: [0, sin(a), 0, cos(a)], lift: half[1] * k, pinned: true, axis: piece.yaw ?? 0 })
    }
    e.remove = scene.add(item)
    draw(e)
    if (piece.fill === 'water') {
      if (e.p.mode === 'lie') empty(e)
    } else if (piece.fill && e.p.mode === 'lie') spill(e, false)
  }
  function release(e) {
    if (e.p?.held) return
    entries.delete(e.piece.id)
    e.remove?.()
    pool.give(e)
    for (const a of e.apples ?? []) release(a)
  }
  // Water goes over the stones the way the pail fell, and dries.
  function wetGround(x, z, size, life) {
    host?.town?.drops?.mark('water', x, z, size, life)
  }
  function empty(e) {
    e.spilled = true
    pool.give(e)
    e.model = null
    pool.take('pail', e, e.piece.tint ?? 0xffffff)
    draw(e)
  }
  function pour(e) {
    const p = e.p, a = p.tipA ?? p.yaw
    empty(e)
    host.effect('swim', p, 0.42)
    wetGround(p.x + sin(a) * (p.len + 0.45), p.z + cos(a) * (p.len + 0.45), 1.5, 90)
    wetGround(p.x + sin(a) * 0.3, p.z + cos(a) * 0.3, 0.7, 60)
    stir.emit({ kind: 'noise', x: p.x, z: p.z, t: host.sim.clock, loud: 0.35, r: 10, by: 'will' })
  }
  // The apples of a basket: set out at once, or thrown out as it falls.
  function spill(e, moving) {
    e.spilled = true
    // The basket is drawn empty from now on.
    pool.give(e)
    pool.take('emptyBasket', e)
    e.model = 'emptyBasket'
    const p = e.p
    const a = p.mode === 'tip' ? p.tipA : p.yaw
    const n = 11
    e.apples = []
    for (let i = 0; i < n; i++) {
      const id = e.piece.id + '/apple' + i
      if (eaten.has(id)) continue
      const spread = (i / (n - 1) - 0.5) * 1.6
      const d = 0.35 + (i % 3) * 0.12
      const x = p.x + sin(a + spread * 0.5) * d, z = p.z + cos(a + spread * 0.5) * d
      register({ id, kind: 'apple', x, z, r: 0.042, h: 0.08, tint: [0xc0402a, 0xb03a22, 0xa8a040, 0xc8702a][i % 4], must: true }, e)
      const q = entries.get(id)
      if (!q) continue
      e.apples.push(q)
      if (moving && q.p) {
        const speed = 1.2 + 1.6 * ((i * 37) % 10) / 10
        q.p.vx = q.p.pvx = sin(a + spread) * speed
        q.p.vz = q.p.pvz = cos(a + spread) * speed
        q.p.vy = 0.8 + (i % 4) * 0.4
        q.p.mode = 'air'
        q.p.lift = 0.25
        field.wake(q.p)
      }
    }
    if (moving) {
      stir.emit({ kind: 'spill', x: p.x, z: p.z, t: host.sim.clock, food: 'apples', until: host.sim.clock + 900, r: 16, by: 'will' })
      say('The basket goes over and the apples run off down the street.')
    }
  }

  // The planner's squares near Will, each cut in four, with the litter apart
  // from the loads because it is let go sooner. `sources` are the planner of
  // this quarter and, on the City's side, that of the country round it.
  const sources = [{ plan: furniture }, ...(context.wild ? [context.wild] : [])]
  const cut = new Map()
  function bundles() {
    const out = []
    for (const [n, { plan: from, bounds: own, solid }] of sources.entries()) {
      const s = from.size, i0 = floor((wx - 52) / s), i1 = floor((wx + 52) / s), j0 = floor((wz - 52) / s), j1 = floor((wz + 52) / s)
      for (let i = i0; i <= i1; i++)
        for (let j = j0; j <= j1; j++) {
          const q = from.peek(i, j)
          if (!q) continue
          const k = n + '/' + i + ',' + j
          if (!cut.has(k)) {
            const parts = new Map()
            for (const piece of q.strewn) {
              const tiny = !!physical[piece.kind]?.loose?.small
              const u = floor(piece.x / 20), v = floor(piece.z / 20), at = u + ',' + v + tiny
              if (!parts.has(at)) parts.set(at, { x: (u + 0.5) * 20, z: (v + 0.5) * 20, square: true, pieces: [], bounds: own, solid, ...(tiny ? LITTER : BULKY) })
              parts.get(at).pieces.push(piece)
            }
            cut.set(k, [...parts.values()])
          }
          out.push(...cut.get(k))
        }
    }
    return out
  }
  // Load what is near Will, a part at a time; let go what is far.
  function stream(instant) {
    if (!host) return
    // Nearest first, so that the limit falls on what is farthest off.
    const next = bundles().map((c) => [hypot(c.x - wx, c.z - wz), c]).filter(([d, c]) => d < c.load && !loaded.has(c)).sort((a, b) => a[0] - b[0])
    for (const [, c] of next) {
      if (entries.size >= MOST) break
      loaded.add(c)
      for (const q of c.pieces) register(q, c)
      if (!instant) return
    }
    for (const site of places) {
      const d = hypot(site.x - wx, site.z - wz)
      if (d < SITE && !site.on) {
        site.on = true
        for (const [i, q] of site.plan.pieces.entries()) register({ ...q, id: 'loose/' + site.kind + '/' + floor(site.x) + ',' + floor(site.z) + '/' + i, must: true }, site)
        build(site)
        if (!instant) return
      }
    }
  }
  function prune() {
    for (const c of loaded)
      if (hypot(c.x - wx, c.z - wz) > c.keep) loaded.delete(c)
    for (const site of places)
      if (site.on && hypot(site.x - wx, site.z - wz) > SITE + 15) {
        site.on = false
        unbuild(site)
      }
    for (const e of entries.values()) {
      const home = e.owner
      const kept = home.square ? loaded.has(home) : home.piece ? entries.has(home.piece.id) : home.on
      if (kept) continue
      const p = e.p
      const x = p?.x ?? e.piece.x, z = p?.z ?? e.piece.z
      if (hypot(x - wx, z - wz) > min(55, (home.keep ?? 80) - 12)) release(e)
    }
  }
  // Keep no more than a score of bodies moving: the farthest slow one sleeps.
  function quieten() {
    let mine = 0, far = null, farD = -1
    for (const p of field.active) {
      if (!entries.has(p.id)) continue
      mine++
      const d = hypot(p.x - wx, p.z - wz)
      if (d > farD && p.mode !== 'air' && p.mode !== 'tip') {
        farD = d
        far = p
      }
    }
    if (mine > AWAKE && far) {
      far.vx = far.vz = far.vy = far.pvx = far.pvz = far.spin = 0
      far.active = false
      field.active.delete(far)
      field.update(far)
    }
  }

  // --- Fixed parts of the play places ---------------------------------------
  function build(site) {
    if (!site.built || built.has(site)) return
    let g
    if (site.kind === 'alley') g = drawAlley(site, site.plan)
    else if (site.kind === 'pins') g = drawPins(site)
    else if (site.kind === 'stall') g = drawStall(site)
    else if (site.kind === 'target') g = drawTarget(site)
    if (!g) return
    host.root.add(g)
    const parts = { g, bell: null }
    if (site.plan.bell) {
      const bell = drawBell()
      const [x, z] = site.plan.bell
      bell.position.set(x, heightAt(x, z) + 0.77, z)
      host.root.add(bell)
      parts.bell = { node: bell, x, z, swing: 0, v: 0, rings: 0, next: 0 }
    }
    built.set(site, parts)
  }
  function unbuild(site) {
    const parts = built.get(site)
    if (!parts) return
    for (const n of [parts.g, parts.bell?.node]) {
      if (!n) continue
      n.removeFromParent()
      n.traverse((o) => o.geometry?.dispose())
    }
    built.delete(site)
  }

  // Splashes: a ring of spray where a thing goes into the river.
  const splashes = []
  let spray = null
  function splash(x, z) {
    if (!spray) {
      spray = new T.InstancedMesh(new T.RingGeometry(0.7, 1, 20).rotateX(-PI / 2),
        new T.MeshBasicMaterial({ color: 0xe8eef0, transparent: true, opacity: 0.55, depthWrite: false }), 6)
      spray.name = 'Splashes'
      spray.count = 0
      spray.frustumCulled = false
      host.root.add(spray)
    }
    splashes.push({ x, z, t: 0 })
    if (splashes.length > 6) splashes.shift()
  }
  const ringPose = new T.Matrix4()
  function ripples(dt) {
    if (!spray) return
    let n = 0
    for (const s of splashes) {
      s.t += dt
      if (s.t > 2.4) continue
      const k = 0.3 + s.t * 1.6
      ringPose.makeScale(k, 1, k).setPosition(s.x, -13.08, s.z)
      spray.setMatrixAt(n++, ringPose)
    }
    spray.count = n
    spray.instanceMatrix.needsUpdate = true
    spray.material.opacity = 0.5
    spray.visible = n > 0
  }

  // --- Hanging signs: the boards dressing.js hangs, and the alley's own ---
  const boards = []
  const rot = new T.Matrix4()
  let lastScan = -9
  function scanBoards() {
    for (let i = boards.length - 1; i >= 0; i--) if (!boards[i].board.parent) boards.splice(i, 1)
    const roots = [context.district, ...[...built.values()].map((p) => p.g)]
    for (const root of roots)
      root.traverse((o) => {
        if (!o.userData?.sign || o.userData.live) return
        o.userData.live = true
        const st = { board: o, angle: 0, vel: 0, x: 0, y: 0, z: 0, ax: 1, az: 0, cool: 0 }
        const m = o.matrix.elements
        // The hinge: its position, and the axis the board swings about.
        const origin = o.parent === context.district || !o.parent ? null : o.parent
        scratch.set(m[12], m[13], m[14])
        if (origin && origin !== context.district) {
          origin.updateWorldMatrix(true, false)
          scratch.applyMatrix4(origin.matrixWorld)
          host?.root.worldToLocal(scratch)
        }
        st.x = scratch.x
        st.y = scratch.y
        st.z = scratch.z
        const l = hypot(m[0], m[2]) || 1
        st.ax = m[0] / l
        st.az = m[2] / l
        st.drop = o.userData.sign.drop ?? 0.913
        const before = o.onBeforeRender
        o.onBeforeRender = o.onBeforeShadow = function (...args) {
          before.apply(this, args)
          if (abs(st.angle) < 1e-4) return
          o.matrix.multiply(rot.makeRotationX(st.angle))
          o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix)
        }
        boards.push(st)
      })
  }
  // A board is a short pendulum. A thrown thing that meets it sets it
  // swinging and drops away.
  function swingBoards(dt) {
    for (const st of boards) {
      const near = hypot(st.x - wx, st.z - wz) < 30
      if (!near && abs(st.angle) < 1e-3) continue
      st.vel += (-(9.81 / 0.62) * sin(st.angle) - 0.9 * st.vel) * dt
      st.angle += st.vel * dt
      if (!near) continue
      for (const p of field.active) {
        if (!entries.has(p.id) || p.held) continue
        const up = p.y + p.r
        // The board hangs between 0.45 and 1.5 m below its bar.
        if (up > st.y - 0.4 || up < st.y - 1.55) continue
        const dx = p.x - st.x, dz = p.z - st.z
        const across = dx * st.ax + dz * st.az, out = -dx * st.az + dz * st.ax
        if (abs(across) > 0.55 || abs(out) > 0.12 + p.r) continue
        if (st.cool > clock) continue
        st.cool = clock + 0.3
        const vn = -p.vx * st.az + p.vz * st.ax
        st.vel += vn * 1.1
        p.vx += st.az * vn * 1.4
        p.vz -= st.ax * vn * 1.4
        p.vx *= 0.6
        p.vz *= 0.6
        host.effect('wood', p, 0.5)
        stir.emit({ kind: 'noise', x: st.x, z: st.z, t: host.sim.clock, loud: 0.3, r: 10, by: 'will' })
      }
    }
  }
  // A straw target at the butts: a thrown thing that meets its face
  // drops at its foot, and the notice says which ring it struck.
  function targets() {
    for (const site of places) {
      if (site.kind !== 'target' || !site.on) continue
      const y0 = heightAt(site.x, site.z) + 1.2
      for (const p of field.active) {
        if (!entries.has(p.id) || p.held || p.mode !== 'air' || (site.cool ?? 0) > clock) continue
        const dx = p.x - site.x, dz = p.z - site.z
        const u = dx * site.c - dz * site.s, v = dx * site.s + dz * site.c
        const d = hypot(u, p.y + p.r - y0)
        if (abs(v) > 0.2 + p.r || d > 0.55) continue
        site.cool = clock + 0.5
        p.vx *= -0.1
        p.vz *= -0.1
        p.vy = min(p.vy, 0)
        host.effect('thud', p, 0.6)
        say(d < 0.07 ? 'Struck in the gold!' : d < 0.18 ? 'A hit in the inner ring.' : d < 0.42 ? 'A hit on the target.' : 'It just catches the edge of the straw.')
      }
    }
  }
  function ring(bell) {
    bell.rings = 3
    bell.v += 9
    bell.next = clock
    stir.emit({ kind: 'noise', x: bell.x, z: bell.z, t: host.sim.clock, loud: 0.7, r: 28, by: 'will' })
  }
  function bells(dt) {
    for (const parts of built.values()) {
      const b = parts.bell
      if (!b) continue
      b.v += (-40 * b.swing - 3.5 * b.v) * dt
      b.swing += b.v * dt
      b.node.rotation.z = b.swing * 0.5
      if (b.rings > 0 && clock >= b.next) {
        host.effect('handbell', b, 0.64 + 0.12 * b.rings)
        b.rings--
        b.next = clock + 0.22
        b.v += 6 * (b.rings % 2 ? -1 : 1)
      }
    }
  }

  // --- Bowling and skittles: what the player gets told ----------------------
  let watch = null
  function bowled(p, a) {
    let best = null, d = 40
    for (const site of places) {
      if (site.kind !== 'alley' && site.kind !== 'pins') continue
      const e = hypot(site.x - p.x, site.z - p.z)
      if (e < d) {
        d = e
        best = site
      }
    }
    if (best) watch = { site: best, bowl: p, t: clock }
    void a
  }
  function sitePieces(site, kind) {
    const out = []
    for (const e of entries.values()) if (e.owner === site && e.p && e.piece.kind === kind) out.push(e)
    return out
  }
  function report() {
    if (!watch) return
    const { site, bowl } = watch
    const moving = bowl.active || sitePieces(site, 'pin').some((e) => e.p.active) || sitePieces(site, 'bowl').some((e) => e.p.active)
    if (moving && clock - watch.t < 14) return
    if (clock - watch.t < 1) return
    watch = null
    if (site.kind === 'pins') {
      const down = sitePieces(site, 'pin').filter((e) => e.p.mode !== 'stand').length
      say(down === 9 ? 'All nine pins down!' : down ? ['', 'One pin', 'Two pins', 'Three pins', 'Four pins', 'Five pins', 'Six pins', 'Seven pins', 'Eight pins'][down] + ' down.' : 'Not a pin down.')
    } else {
      const jack = sitePieces(site, 'jack')[0]?.p
      if (!jack) return
      let best = Infinity
      for (const e of sitePieces(site, 'bowl')) if (!e.p.held) best = min(best, hypot(e.p.x - jack.x, e.p.z - jack.z))
      if (best < Infinity) say('The nearest bowl lies ' + (best < 1 ? Math.round(best * 100) + ' cm' : best.toFixed(1) + ' m') + ' from the jack.')
    }
  }
  // What Will can do at a play place with his hands free.
  function offer(will, yaw) {
    void yaw
    for (const site of places) {
      if (!site.on) continue
      const d = hypot(site.x - will.x, site.z - will.z)
      if (site.kind === 'pins' && d < site.length / 2 + 2) {
        const [fx, fz] = site.plan.frame
        const down = sitePieces(site, 'pin').filter((e) => e.p.mode !== 'stand' || hypot(e.p.x - e.piece.home[0], e.p.z - e.piece.home[1]) > 0.05)
        if (down.length && hypot(fx - will.x, fz - will.z) < 2.6)
          return ['Set up the pins', () => {
            for (const e of sitePieces(site, 'pin')) {
              stand(e.p, ...e.piece.home)
              field.update(e.p)
            }
            host.effect('wood', will, 0.6)
          }]
      }
      if ((site.kind === 'alley' || site.kind === 'pins') && d < (site.length ?? 0) / 2 + 3) {
        const [mx, mz] = site.plan.mat
        const away = [...sitePieces(site, 'bowl'), ...sitePieces(site, 'jack')].filter((e) => !e.p.held && hypot(e.p.x - e.piece.home[0], e.p.z - e.piece.home[1]) > 0.5)
        if (away.length && hypot(mx - will.x, mz - will.z) < 2.2)
          return ['Gather the bowls', () => {
            for (const e of away) {
              stand(e.p, ...e.piece.home)
              e.p.mode = 'roll'
              field.update(e.p)
            }
            host.effect('wood', will, 0.4)
          }]
      }
      const parts = built.get(site)
      if (parts?.bell && hypot(parts.bell.x - will.x, parts.bell.z - will.z) < 1.7)
        return ['Ring the bell', () => ring(parts.bell)]
    }
    return null
  }

  // What the hand (loose/hand.js) needs of the layer.
  function api() {
    return {
      bodies: function* () {
        for (const e of entries.values()) if (e.p && !e.p.gone) yield e.p
      },
      offer: (will, yaw) => offer(will, yaw),
      wall: (x, z, r) => !!ground.wallHit(x, z, r) || solidAt(x, z, r),
      toRoot: (v) => host?.root.worldToLocal(v),
      draw: (p) => {
        const e = entries.get(p.id)
        if (e) draw(e)
      },
      lift(p) {
        p.held = true
        p.active = false
        field.active.delete(p)
        p.vx = p.vz = p.vy = p.pvx = p.pvz = 0
        p.y = -100
        field.update(p)
      },
      place(p, x, y, z, vx, vy, vz) {
        p.held = false
        p.x = p.lastX = x
        p.z = p.lastZ = z
        const g = heightAt(x, z)
        p.lift = max(0, y - g)
        p.y = g + p.lift
        p.vx = p.pvx = vx
        p.vz = p.pvz = vz
        p.vy = vy
        p.mode = p.lift > 0.02 || vy > 0 ? 'air' : 'roll'
        p.byWill = false
        p.kicker = 'will'
        field.update(p)
        field.wake(p)
      },
      // An apple eaten leaves its core, which is given back to the hand.
      eat(p) {
        p.held = false
        p.gone = true
        eaten.add(p.id)
        const e = entries.get(p.id)
        if (e) release(e)
        const id = p.id + '/core'
        register({ id, kind: 'core', x: p.x, z: p.z, r: 0.03, h: 0.05, card: cards.core, must: true }, { on: true, bounds: e?.bounds, solid: e?.solid })
        return entries.get(id)?.p ?? null
      },
      bowled,
    }
  }

  // A foot put to the ball by somebody other than Will (stir 'kick'). The
  // football within reach takes the blow on the next step; one that has
  // rolled out of the kicker's reach says where it is instead.
  const kicks = []
  const unkick = stir.on((e) => {
    if (e.kind === 'kick' && kicks.length < 8) kicks.push(e)
  })
  function kicked() {
    const t = host.sim.clock
    for (const e of kicks.splice(0)) {
      let ball = null, least = 14
      for (const { p } of entries.values()) {
        if (!p || p.kind !== 'ball' || p.held || p.gone || p.mode === 'float' || p.mode === 'sink') continue
        const d = hypot(p.x - e.x, p.z - e.z)
        if (d < least) ball = p, least = d
      }
      if (!ball) continue
      if (least < 1.3 && (ball.lift ?? 0) < 0.6) {
        const v = hypot(e.vx, e.vz)
        ball.vx = ball.pvx = e.vx
        ball.vz = ball.pvz = e.vz
        ball.vy = 0.5 + v * 0.14
        ball.mode = 'air'
        ball.byWill = false
        ball.kicker = e.by
        field.update(ball)
        field.wake(ball)
        host.effect('thud', ball, min(0.6, 0.2 + v * 0.05))
      }
      stir.emit({ kind: 'ball', x: ball.x, z: ball.z, t, vx: ball.vx, vz: ball.vz, r: 14, by: ball.kicker ?? e.by })
    }
  }

  const layer = {
    name: 'loose',
    update(p, instant) {
      wx = p.x
      wz = p.z
      if (!host) {
        kicks.length = 0
        return
      }
      if (kicks.length) kicked()
      const dt = 1 / 60
      clock += dt
      if (instant || clock - lastCheck > 0.25) {
        lastCheck = clock
        prune()
        stream(instant)
      }
      if (clock - lastScan > 1) {
        lastScan = clock
        scanBoards()
      }
      quieten()
      swingBoards(dt)
      targets()
      bells(dt)
      ripples(dt)
      report()
      pool.flush()
    },
    attach(next) {
      host = next
      const impacts = host.town?.props?.impacts
      scene = impacts?.scene
      field = impacts?.field
      if (!scene || !field) {
        host = null
        return
      }
      pool = pools(host.root, 64)
      unhand = host.town.props.handle?.({
        ...grip,
        get held() { return grip.held },
        bind(ctx) {
          grip.bind(ctx)
          say = ctx.say
        },
      })
      loaded.clear()
      for (const site of places) site.on = false
    },
    detach() {
      if (!host) return
      unhand?.()
      unhand = null
      for (const e of [...entries.values()]) {
        if (e.p) e.p.held = false
        release(e)
      }
      for (const site of places) {
        unbuild(site)
        site.on = false
      }
      loaded.clear()
      boards.length = 0
      spray?.removeFromParent()
      spray = null
      pool?.dispose()
      pool = null
      host = scene = field = null
    },
    things(out) {
      for (const site of places) {
        if (!site.on) continue
        const y = heightAt(site.x, site.z)
        if (site.kind === 'alley') {
          out.push({ x: site.x, y: y + 0.3, z: site.z, r: 1.2, thing: cards.alley })
          const [sx, sz] = at(site, -site.width / 2 + 0.2, -site.length / 2 - 1.5)
          out.push({ x: sx, y: y + 1.2, z: sz, r: 1.2, thing: cards.shed })
        } else if (site.kind === 'pins') out.push({ x: site.x, y: y + 0.2, z: site.z, r: 0.9, thing: cards.pin })
        else if (site.kind === 'target') out.push({ x: site.x, y: y + 1.2, z: site.z, r: 0.6, thing: cards.target })
        const parts = built.get(site)
        if (parts?.bell) out.push({ x: parts.bell.x, y: heightAt(parts.bell.x, parts.bell.z) + 0.85, z: parts.bell.z, r: 0.12, thing: cards.bell })
      }
      for (const e of entries.values())
        if ((e.piece.kind === 'ladder' || e.piece.kind === 'billets') && hypot(e.piece.x - wx, e.piece.z - wz) < 30)
          out.push({ x: e.piece.x, y: heightAt(e.piece.x, e.piece.z) + (e.piece.kind === 'ladder' ? 1.6 : 0.45), z: e.piece.z, r: 0.5, thing: cards[e.piece.kind] })
    },
    blocked(x, z, r) {
      for (const q of solids) if (insideRect(q, x, z, r)) return true
      return false
    },
    dispose() {
      this.detach()
      unkick()
    },
    // For tests and the debug hook.
    debug: () => ({
      places: places.map((s) => ({ kind: s.kind, name: s.name, x: s.x, z: s.z, a: s.angle, on: !!s.on, mat: s.plan.mat, frame: s.plan.frame, built: !!s.built })),
      registered: entries.size,
      squares: [...loaded].map((c) => [c.x | 0, c.z | 0, c.pieces.length]),
      awake: field ? [...field.active].filter((p) => entries.has(p.id)).length : 0,
      draws: pool?.draws ?? 0,
      boards: boards.length,
      root: host?.root,
      district: context.district,
      bodies: [...entries.values()].filter((e) => e.p).map(({ p }) => ({ id: p.id, kind: p.kind, x: p.x, z: p.z, y: p.y, mode: p.mode, active: p.active, vx: p.vx, vz: p.vz, yaw: p.yaw, spin: p.spin, chock: !!p.chock, lift: p.lift, held: !!p.held })),
    }),
  }
  // Playtests read the state of each quarter's loose things here.
  ;(globalThis.looseThings ??= {})[id] = layer.debug
  globalThis.looseThings.height = heightAt
  ;(globalThis.looseThings.plans ??= {})[id] = furniture
  globalThis.looseThings['lay' + id] = (x, z) => {
    const out = { gx: 0, gz: 0, rough: 0, trough: 0 }
    ground.lay(x, z, out)
    return out
  }
  return layer
}
