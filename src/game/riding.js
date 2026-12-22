// Will on a hired horse. He walks up to a saddle horse standing at an inn
// gate or Smithfield's rail (the stables in src/creatures/mounts.js), hires
// it with E, rides it at a walk or (with Shift) a trot, and gets down with E.
//
// While he rides, Will is out of the town as he is in the wherry
// (town.aboard), so the town neither walks nor poses him; this module moves
// the horse, keeps his record in the town level with it, and seats his
// figure in the saddle. People give way to the horse because it is one of
// the sim's movers. Every warp of Will (player.place) first ends a ride, so
// a change of place, a reset, the writing desk or a ride on the wherry can
// never leave him in the saddle.
//
// The horse keeps to the street: it stops for walls and anything solid,
// will not go into a lane under about 2 m wide, through a door, up a step,
// into the water, out at the edge of the walk, across the middle of the
// bridge or into the old market's rectangle (where the market's own crowd,
// stalls and traffic keep to their own rules). It stops short of carts,
// beasts and people ahead, and shies if it comes on them fast.
import * as T from 'three'
import { G, PI, sin, cos, hypot, min, max, clamp } from './session.js'
import { say } from './panels.js'
import { regard } from './camera.js'
import { hang } from '../players/satchel.js'
import { nearestHorse } from '../creatures/mounts.js'
import { astride } from '../creatures/carter.js'
import { limitsFor, inside } from '../world/limits.js'
import { midstream } from '../world/thames.js'

const { atan2, abs } = Math
// Paces in metres a second: a walk, and the trot with Shift. Will walks at
// about 2.1 m/s and runs at 5.2.
const pace = { walk: 2.2, trot: 4.3 }
const market = limitsFor('city')
const wrap = (a) => atan2(sin(a), cos(a))
const out = {
  seat: new T.Vector3(),
  feet: [new T.Vector3(), new T.Vector3()],
  knees: [new T.Vector3(), new T.Vector3()],
  hands: [new T.Vector3(), new T.Vector3()],
}
let seated = null

// May a horse's body stand at (x, z) heading a, coming from height `from`.
// Returns '' or the reason it may not.
function footing(steed, x, z, a, from) {
  const place = G.place
  const fx = sin(a),
    fz = cos(a),
    lx = cos(a),
    lz = -sin(a)
  if (G.city && x < midstream + 3) return 'bridge'
  if (G.place.id === 'bank' && x > midstream - 3) return 'bridge'
  for (const gate of G.district?.gates || [])
    if (gate.forward(x, z) > -3 && gate.forward(x, z) < 20 && abs(gate.across(x, z)) < 9) return 'gate'
  // Nose, shoulders, middle and quarters, each a little in from the edge.
  for (const [u, w] of [
    [steed.nose - 0.1, 0],
    [steed.nose * 0.55, 1],
    [steed.nose * 0.55, -1],
    [0, 0],
    [-steed.tail * 0.8, 1],
    [-steed.tail * 0.8, -1],
  ]) {
    const px = x + fx * u + lx * w * steed.width,
      pz = z + fz * u + lz * w * steed.width
    if (G.city && inside(market, px, pz, 1)) return 'market'
    if (!place.free(px, pz, 0.12)) return 'wall'
    if (place.swimmable?.(px, pz)) return 'water'
    const room = place.roomAt?.(px, pz)
    if (room && !room.outside && !room.street) return 'door'
    if (abs(place.groundAt(px, pz) - from) > 0.32) return 'step'
  }
  // A lane narrower than about two metres: both sides close at the nose.
  const nx = x + fx * steed.nose * 0.6,
    nz = z + fz * steed.nose * 0.6
  const side = (k) => place.free(nx + lx * k * 0.95, nz + lz * k * 0.95, 0.05)
  if (!side(1) && !side(-1)) return 'narrow'
  return ''
}

// The game's offer for E: hire or mount a horse in reach, or get down.
export function rides(offer, taken) {
  if (G.mount) {
    offer('Get down', () => dismount())
    return true
  }
  if (G.ride || G.mode || G.walker?.motion.swim || G.walker?.motion.climb || G.props?.held || G.rest) return false
  const h = nearestHorse(G.p.x, G.p.z, 1.3)
  if (!h || (taken && h.d > 0.8)) return false
  offer(h.label, () => mount(h))
  return true
}

function mount(h) {
  if (G.mount) return
  const steed = h.hire()
  seated ??= new WeakMap()
  let pose = seated.get(G.will)
  if (!pose) seated.set(G.will, (pose = astride(G.will)))
  G.mount = { steed, pose, town: G.town, v: 0, a: steed.a, turn: 0, stop: '', since: G.t, startle: 0 }
  G.town.aboard(true)
  G.avatarShade.visible = false
  // Look the way the horse faces.
  G.yaw = PI - steed.a
  G.pitch = max(G.pitch, 0.06)
  say(h.label === 'Hire the horse' ? 'A hackney hired at ' + h.where : 'In the saddle')
}

// Get down beside the horse: the near (left) side first, then the off side,
// then behind. Will stands free; the horse waits where it is. `force` puts
// him down even with no clear place, for a change of place.
export function dismount(force = false) {
  const m = G.mount
  if (!m) return true
  const { steed } = m
  const a = steed.a
  let spot = null
  if (steed.alive)
    for (const [u, w] of [
      [0.2, 1.05],
      [0.2, -1.05],
      [-steed.tail - 0.7, 0],
      [steed.nose + 0.5, 0],
    ]) {
      const x = steed.x + sin(a) * u + cos(a) * w,
        z = steed.z + cos(a) * u - sin(a) * w
      if (G.place.free(x, z, 0.3) && !G.place.swimmable?.(x, z)) {
        spot = [x, z]
        break
      }
    }
  if (!spot && !force) {
    say('No room to get down here')
    return false
  }
  steed.leave()
  G.mount = null
  m.town.aboard(false)
  G.moving = 0
  Object.assign(G.walker, { speed: 0, vx: 0, vz: 0 })
  if (spot) {
    G.will.update(G.t, 0.55, 0, 'idle')
    G.will.root.rotation.set(0, PI - G.yaw, 0)
    G.place.setDown(spot[0], spot[1])
    G.town.warp(spot[0], spot[1], PI - G.yaw)
    G.walker.diving = false
  }
  return true
}

// Leave the saddle for a warp of Will somewhere else (player.place): the
// horse stands where it is and Will goes where he is sent.
export function unseat() {
  if (G.mount) dismount(true)
}

// One frame in the saddle, in place of Will's walk. `held(...codes)` reads
// the keys as player.walk does.
export function ride(dt, held) {
  const m = G.mount
  const { steed } = m
  if (!steed.alive) {
    dismount(true)
    return
  }
  // A panel open or Will hurt: the horse stands.
  const still = !!G.mode || G.thief?.busy
  const x = still ? 0 : held('KeyD') - held('KeyA') + G.stickX,
    f = still ? 0 : held('KeyW', 'ArrowUp') - held('KeyS', 'ArrowDown') + G.stickY
  G.yaw += dt * 1.85 * (held('ArrowRight') - held('ArrowLeft'))
  const push = min(1, hypot(x, f))
  const trot = held('ShiftLeft', 'ShiftRight') || hypot(G.stickX, G.stickY) > 0.94
  // Where the rider asks it to go, as on foot: along the camera's line.
  const want = push > 0.1 ? atan2(x * cos(G.yaw) + f * sin(G.yaw), x * sin(G.yaw) - f * cos(G.yaw)) : m.a
  const off = wrap(want - m.a)
  // It turns in an arc: tighter at a walk, hardly at all standing.
  const most = clamp(0.6 + abs(m.v) / 2.4, 0.6, 1.25)
  m.turn += (clamp(off * 2.2, -most, most) - m.turn) * min(1, dt * 5)
  // Asked to go back the way it came, it slows to turn.
  // Asked to go back the way it came, it steps back while it turns.
  const back = push > 0.1 && abs(off) > 2.1
  let target = back ? -0.6 : push > 0.1 ? (trot ? pace.trot : pace.walk) * push * clamp(1.2 - abs(off) / 2.4, 0.25, 1) : 0
  // Something ahead: stop short of it, and shy if coming on it fast.
  const look = 1.2 + max(0, m.v) * 1.1
  const near = steed.ahead(look, 0.55, false)
  if (near < Infinity && target > 0) {
    target = min(target, max(0, (near - 0.4) * 1.4))
    if (near < 0.9 && m.v > 2.6 && G.t > m.startle) {
      steed.shy()
      m.startle = G.t + 4
    }
  }
  // People ahead: it slows to a walk among them, and they give way to it
  // as to any horse in the street.
  const folk = steed.ahead(look, 0.45, true)
  if (folk < Infinity && target > 0) target = min(target, folk < 0.5 ? 0.5 : max(0.7, folk * 1.2))
  if (steed.startled) target = 0
  m.v += clamp(target - m.v, -2.6 * dt, (m.v < 0.4 ? 0.7 : 1.3) * dt)
  if (abs(m.v) < 0.02 && target === 0) m.v = 0
  // The move, tried whole, then turning only, then not at all.
  const from = G.place.groundAt(steed.x, steed.z)
  const a = m.a + m.turn * dt * (abs(m.v) > 0.05 ? 1 : 0.8)
  const nx = steed.x + sin(a) * m.v * dt,
    nz = steed.z + cos(a) * m.v * dt
  let why = footing(steed, nx, nz, a, from)
  // Hemmed in where it stands (hired with its nose to a rail, say), it may
  // always back out.
  if (why && m.v < 0 && footing(steed, steed.x, steed.z, m.a, from)) why = ''
  if (!why) {
    m.a = a
    steed.ride(nx, nz, a, abs(m.v))
  } else {
    if (m.v > 2.6) steed.shy()
    m.v = 0
    const turned = footing(steed, steed.x, steed.z, a, from)
    if (!turned) m.a = a
    steed.ride(steed.x, steed.z, m.a, 0)
    why = why || turned
  }
  if (why && why !== m.stop && G.t > m.since + 1.5 && push > 0.1) {
    const words = { gate: 'The hackney must stay in town', market: 'Too great a press in the market to ride', water: 'The horse will not go into the river', bridge: 'Get down to cross the bridge', narrow: 'Too narrow to ride', door: 'Get down to go in', step: 'The horse will not take the step' }
    if (words[why]) say(words[why])
    m.since = G.t
  }
  m.stop = why
  // Will's record in the town keeps level with the horse, so the people
  // near him are the ones drawn and the street around him is loaded.
  const w = G.walker
  w.x = steed.x
  w.z = steed.z
  w.speed = abs(m.v)
  w.vx = sin(m.a) * m.v
  w.vz = cos(m.a) * m.v
  G.p.x = steed.x
  G.p.z = steed.z
  G.moving = abs(m.v)
  // The camera swings round behind the horse while it goes.
  if (m.v > 0.3 && !held('ArrowLeft', 'ArrowRight')) G.yaw += wrap(PI - m.a - G.yaw) * min(1, dt * 1.6 * min(1, m.v / 1.5))
  G.town.apart(dt, G.p)
}

// Will's figure in the saddle, once the horse is placed for the frame.
export function seat(dt) {
  const m = G.mount
  if (!m || !m.steed.alive || !m.steed.seat(out)) return
  m.pose.ride(G.t, dt, out.seat, m.steed.a, out.feet, out.hands, out.knees, { look: regard(), ...G.thief?.face })
  // His satchel jogs with the trot.
  hang(G.will, dt)
  G.avatarShade.visible = false
}
