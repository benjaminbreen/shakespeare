import { installWriting } from './writing/app.js'
import { atHome, keptVoices, lodgingsNote, neighbour, trade, prepareHome } from './helens/home.js'
import { agility, actionPose } from './play/agility.js'
import { westViews, districtName, landmarks } from './west/walk.js'
import { readWalk, saveWalk, lastLayout } from './cheap/save.js'
import * as T from 'three'
import { footrest, pull } from './rowing.js'
import { makeReach, makeWherry } from './reach.js'
import { makeLane } from './lane.js'
import { makePerson } from './players.js'
import { carriage, habits } from './players/manner.js'
import { tooltips } from './things/tooltip.js'
import { titles as bookTitles } from './things/books.js'
import { all as allThings, prune, watch } from './things/labels.js'
import * as picture from './finish.js'
import { unpack, castFromLink } from './people.js'
import { quay, inn, contact } from './inn.js'
import { settlement, walks, shops } from './places/settlements.js'
import locationNotes from '../London-sources.md?raw'
import goldNotes from './west/Gold.md?raw'
import conduitNotes from './west/Conduit.md?raw'
import cathedralNotes from './west/Cathedral.md?raw'
import { journal, street } from './cheap/street.js'
import { day } from './river.js'
import { findTone, toggleSound, sound, streetSound, footfall, listen, mixerHTML, wireMixer } from './sound.js'
import { S, settings } from './settings.js'
import { heightAt } from './world/ground.js'
import { clearing, openSettings } from './menu.js'

const $ = (id) => document.getElementById(id),
  { sin, cos, PI, atan2, hypot, abs, min, max } = Math
const clamp = (x, l, h) => min(h, max(l, x)),
  damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt))
const smoothstep = T.MathUtils.smoothstep
const turn = (a, b, k, dt) => a + damp(0, atan2(sin(b - a), cos(b - a)), k, dt)
const vec = (...args) => new T.Vector3(...args),
  world = $('world'),
  guide = $('panel')
let ready = false
function fail(s) {
  $('start').style.opacity = 1
  $('status').textContent = s
}
window.addEventListener('error', (e) => {
  if (!ready) fail(e.message || 'Could not start. Reload to retry.')
})
world.addEventListener('webglcontextlost', () => fail('Graphics paused. Reload to return to Bankside.'))
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(55, 1, 0.044, 410)
const renderer = new T.WebGLRenderer({
  canvas: world,
  powerPreference: 'high-performance',
  antialias: true,
  alpha: false,
})
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap
let lite = S.picture.quality === 'light'
function resize() {
  const w = innerWidth,
    h = innerHeight
  renderer.setPixelRatio(
    min(devicePixelRatio, 1.65, Math.sqrt((lite ? 1060000 : 2430000) / (w * h))) * S.picture.scale,
  )
  renderer.setSize(w, h, false)
  cam.aspect = w / h
  cam.updateProjectionMatrix()
}
resize()
let writing,
  repaintBook = false
window.addEventListener('resize', () => {
  resize()
  repaintBook = true
})
const quayBlocks = [],
  bankside = new T.Group()
scene.add(bankside)
let district = null,
  blocks = quayBlocks,
  weather = 0
let city = null,
  bookOfCheap = null
const params = new URLSearchParams(location.search)
let seed = Math.max(1, Math.min(999999, parseInt(params.get('seed'), 10) || lastLayout()))
function block(x, z, X, Z, high = true) {
  blocks.push({ x, z, X, Z, high })
}
const draw = day(scene, renderer),
  reach = makeReach(bankside),
  lane = makeLane(bankside, block),
  room = inn(bankside, block)
quay(bankside, block)
const fitting = unpack(location.hash)
const wardrobe = castFromLink(location.hash)
function townsperson(kind, slot) {
  return makePerson(
    kind,
    slot,
    wardrobe?.find((d) => d.slot === slot),
  )
}
const will = fitting ? makePerson(fitting.kind, fitting.slot, fitting, true) : townsperson('will', 36),
  p = will.root.position,
  cast = [],
  keys = new Set(),
  boat = makeWherry()
const ferryman = townsperson('waterman', 39),
  avatarShade = contact(scene, 0.99, 0.71)
boat.add(ferryman.root)
ferryman.root.position.set(0, -0.017, 0.35)
ferryman.root.rotation.y = PI
boat.rotation.order = 'YXZ'
scene.add(will.root)
bankside.add(boat)
const blades = [boat.getObjectByName('portOar'), boat.getObjectByName('starboardOar')]
const row = pull(ferryman, blades),
  feet = footrest(ferryman),
  passenger = footrest(will)
function member(kind, x, z, a, seed, line, path) {
  const npc = townsperson(kind, seed)
  npc.root.position.set(x, 0.046, z)
  npc.root.rotation.y = a
  scene.add(npc.root)
  npc.path = path
  npc.a = a
  npc.x = x
  npc.z = z
  npc.line = line
  npc.kind = kind
  npc.seed = seed
  npc.shade = contact(scene, 0.94, 0.64)
  cast.push(npc)
  return npc
}
member('player', -2.35, 10.31, 1.02, 4, 'player')
member('woman', -6.66, 10.38, -0.58, 11, 'host')
member('porter', -5.87, 15.25, PI, 120, 'pot')
member('woman', 2, 9.02, -0.45, 27, 'silk')
member('porter', -3.16, 2.42, 0.31, 78, 'barge')
member('waterman', 10, 2.39, -0.84, 13, 'stair')
member('player', -18.96, 4.18, 1.59, 105, 'clerk')
member('woman', 16.8, 4.72, -2.46, 42, 'mercer')
member('woman', 26.42, 3.74, 1.83, 94, 'bookbinder')
member('woman', -4.91, 3.81, 0, 49, 'seller', { x: 12, z: 0, phase: 0.26 })
member('porter', 10, 2.64, 0, 64, 'apprentice', { x: 17, z: 0, phase: 2.87 })
member('player', 1.26, 20.7, 0, 66, 'reader', { x: 0, z: 10.5, phase: 2.3 })
member('porter', -1.51, 19.4, 0, 157, 'bailiff', { x: 0, z: 12.8, phase: 2.92 })
const locals = cast.map((m) => ({ x: m.x, z: m.z, a: m.a, path: m.path }))
let residents = cast
function assignCast() {
  const available = cast.slice()
  for (const m of cast) m.root.visible = m.shade.visible = false
  residents = (district?.people || locals).map((data) => {
    const which = district ? available.findIndex((m) => m.kind === data.kind) : 0
    const [m] = available.splice(max(which, 0), 1)
    Object.assign(m, { x: data.x, z: data.z, a: data.a, path: data.path, story: data.story })
    m.root.position.set(m.x, district ? 0.003 : 0.046, m.z)
    m.root.rotation.y = m.a
    return m
  })
}
let period = 0,
  t = 0,
  yaw = 0,
  pitch = 0.093,
  first = false,
  vx = 0,
  vz = 0,
  moving = 0,
  zoom = S.camera.distance,
  boom = S.camera.distance
let composition = null
let mode = '',
  focus = null,
  target = null,
  hidden = false,
  ride = null,
  dock = 0,
  stroke = 0,
  toastUntil = 0,
  read = false,
  heard = false
const eye = vec(),
  anchor = vec(),
  direction = vec()
const inRoom = () =>
  district ? !!district.roomAt(p.x, p.z) : p.x < -4 && p.x > -13 && p.z > 7.96 && p.z < 16.04
function groundAt(x, z) {
  if (district) {
    const room = district.roomAt(x, z)
    return (room ? (room.floor ?? 0.036) : 0.001) + heightAt(x, z)
  }
  return z < 0 ? 0.063 : inRoom() ? 0.045 : 0.028
}
function free(x, z, r) {
  if (district) {
    if (
      district.close
        ? x < -68.18 || x > 44.9 || z < -36.2 || z > 36.7
        : city
          ? (x < -31.6 || x > 36 || z < -165 || z > 36.3) && !district.open?.(x, z, r)
          : abs(x) > 37 || abs(z) > 36
    )
      return false
  } else {
    if (abs(x) > 33.55 || z > 34.4 || z < -7.69) return false
    if (z < 0.25 && min(abs(x), abs(x - 29)) > 1.17) return false
  }
  for (const b of blocks)
    if (b.high !== 'lintel' && x > b.x - r && x < b.X + r && z > b.z - r && z < b.Z + r) return false
  return true
}
const traveller = { vx: 0, vz: 0, speed: 0, angle: 0 }
const roamMoves = agility(traveller, false, footfall, inRoom)
listen(
  () => ({
    district,
    p,
    yaw,
    t,
    period,
    weather,
    ride: !!ride,
    room: district ? district.roomAt(p.x, p.z)?.key : inRoom() ? 'inn' : null,
    deck: city && city.moves.floor() > 0.08,
    writing: mode === 'object' && !!focus?.writing,
  }),
  params.has('check'),
)
let cameraLift = 0,
  runView = 0,
  overShoulder = 0
// Where the camera has swung to clear a wall, and how far it has moved
// into Will's own eyes when no clear place is left.
let swingYaw = 0,
  swingLift = 0,
  swungTo = null,
  cramped = false,
  through = 0
function place(x, z, a, tilt) {
  cameraLift = runView = overShoulder = 0
  swingYaw = swingLift = through = 0
  swungTo = null
  cramped = false
  roamMoves.reset()
  Object.assign(traveller, { vx: 0, vz: 0, angle: PI - a, speed: 0 })
  p.set(x, district ? groundAt(x, z) : 0.052, z)
  yaw = a
  pitch = tilt
  will.root.rotation.y = PI - a
  city?.warp(x, z, PI - a)
  district?.stream?.update(p, true)
  vx = vz = moving = 0
  boom = zoom
}
let inspecting = false
let deadline = 0,
  warned = false
function remember() {
  if (!city) return
  const ok = saveWalk(city, bookOfCheap, { yaw, pitch, first, weather, zoom })
  if (!ok && !warned) {
    warned = true
    say('Storage unavailable. This walk will last until you close the page.')
  }
  deadline = t + 6
}
addEventListener('pagehide', remember)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) remember()
})
function reset(n = 1) {
  if (district) {
    remember()
    city?.dispose()
    city = null
    district.dispose()
    district = null
    bankside.visible = true
    $('county').textContent = 'London'
    blocks = quayBlocks
    assignCast()
  }
  inspecting = n === 6
  close()
  if (ride) endRide()
  if (n === 1) place(-0.29, 14.6, 0.033, 0.091)
  if (n === 2) place(-6.71, 12.03, -1.16, 0.12)
  if (n === 3) {
    dock = 0
    place(0.02, -4.44, 0.04, 0.089)
  }
  if (n === 4) {
    dock = 1
    place(28.87, -4, 1.03, 0.138)
  }
  if (n === 5) place(-0.15, 4.21, 3.25, 0.11)
  if (n === 6) {
    first = false
    place(-0.72, 8.51, 0.11, 0.047)
    will.root.rotation.y = 0.25
    boom = 1.55
  }
}
reset(fitting ? 6 : 1)
function visit(id, shop = null, fresh = false) {
  if (!Object.hasOwn(walks, id)) {
    reset()
    return
  }
  close()
  if (ride) endRide()
  inspecting = false
  const change = id !== district?.id || seed !== district.seed || fresh
  let saved = null
  if (change) {
    remember()
    const next = settlement(id, seed)
    city?.dispose()
    city = null
    district?.dispose()
    district = next
    if (district.close) prepareHome(district.close)
    scene.add(next.root)
    prune()
    bankside.visible = false
    blocks = next.blocks
    assignCast()
    if (id === 'city') {
      bookOfCheap = journal(say, bookOfCheap?.clips)
      saved = fresh ? null : readWalk(seed)
      if (saved) {
        period = saved.world.period
        bookOfCheap.lines = saved.lines.filter((q) => q && typeof q.line === 'string')
        bookOfCheap.leaves = saved.leaves || []
        ;({ first, weather, yaw, pitch, zoom } = saved.camera)
        boom = zoom
      }
      city = street(next, will, avatarShade, wardrobe, bookOfCheap, {
        openNotes: (shelf) => writing?.book(shelf),
        countNotes: () => writing?.count(),
        saved,
        say,
        display,
        close,
        portrait: (a) => (focus = a),
        heading: () => yaw,
      })
      blocks = city.day(period)
      deadline = t + 6
      if (!fresh && !city.restored && saved) saved = null
    }
  }
  $('county').textContent = district.recipe.label
  const door = district.rooms.find((q) => q.key === shop)
  if (saved && !shop && city.restored) {
    const w = city.world.will
    p.set(w.x, groundAt(w.x, w.z), w.z)
    will.root.rotation.y = w.angle
    district.stream.update(p, true)
    say('Walk resumed · G opens travel')
  } else
    place(
      ...(district.close?.stops[shop] ||
        door?.approach ||
        (city && Object.hasOwn(westViews, shop) && westViews[shop]) ||
        district.recipe.start),
    )
  if (city) city.day(period)
  if (door) roam()
}
// The hosted front door follows the standalone Western Walk. Character
// fittings, Bankside and explicit travel links keep their own destinations.
const initial = params.get('place') || document.body.dataset.tour
const frontDoor = location.pathname === '/' && !fitting && !wardrobe
if (initial && initial !== 'bank') {
  visit(initial, params.get('room') || (readWalk(seed) ? null : document.body.dataset.stop))
} else if (!initial && frontDoor) {
  visit('city', params.get('room') || (readWalk(seed) ? null : 'west'))
}

function people(dt) {
  for (let m of residents) {
    const a = m.root.position
    let speed = 0,
      goal = m.a
    if (m.path) {
      const k = m.path
      const u = t * 0.092 + k.phase
      let dx = m.x + k.x * sin(u),
        dz = m.z + k.z * sin(u)
      // A passerby steps aside for a stationary neighbor or a waiting visitor.
      const avoid = (v) => {
        let d = hypot(v.x - dx, v.z - dz)
        if (d > 0.94) return
        const n = 0.61 * (1 - smoothstep(d, 0.26, 0.94))
        if (k.z) dx += Math.sign(m.x || 1) * n
        else dz += (k.phase > 2 ? -1 : 1) * n
      }
      if (!ride) avoid(p)
      for (const other of residents) if (!other.path) avoid(other.root.position)
      if (focus !== m) {
        const d = hypot(dx - a.x, dz - a.z)
        speed = min(1.57, d / max(0.001, dt))
        const h = min(1, (dt * 1.57) / max(0.0001, d))
        a.x += (dx - a.x) * h
        a.z += (dz - a.z) * h
      }
      goal = atan2(k.x * cos(u), k.z * cos(u))
    }
    const nearby = hypot(a.x - p.x, a.z - p.z)
    if ((focus === m || (!m.path && nearby < 3.6)) && !ride) goal = atan2(p.x - a.x, p.z - a.z)
    m.root.rotation.y = turn(m.root.rotation.y, goal, 6.5, dt)
    const isInn = !district && a.x < -4 && a.z > 8
    m.root.visible = m.shade.visible = nearby < 44 && (!isInn || p.z > 3)
    if (m.root.visible) {
      m.shade.position.set(a.x, district ? 0.006 : 0.057, a.z)
      // A passer-by turns their head to Will as he comes near.
      const toWill = atan2(p.x - a.x, p.z - a.z) - m.root.rotation.y
      const sees = atan2(sin(toWill), cos(toWill))
      const notice =
        S.motion.notice && !ride && nearby < 4.2 && abs(sees) < 1.7
          ? { look: { yaw: sees * min(1, S.motion.notice), pitch: 0 } }
          : undefined
      const foot = m.update(
        t,
        dt,
        speed,
        focus === m || (!m.path && sin(t * 0.85 + m.seed) > 0.85) ? 'talk' : 'idle',
        undefined,
        notice,
      )
      if (foot && !ride) {
        const dx = a.x - p.x,
          dz = a.z - p.z,
          d = hypot(dx, dz)
        if (d < 5)
          streetSound('step', 1 / (1 + 0.3 * d), Math.tanh((dx * cos(yaw) + dz * sin(yaw)) * 0.31), {
            x: a.x,
            z: a.z,
            speed,
          })
      }
    }
  }
}
let stickX = 0,
  stickY = 0
const held = (...codes) => (codes.some((c) => keys.has(c)) ? 1 : 0)
function walk(dt) {
  if (city && city.world.period !== period) blocks = city.day(period)
  if (ride || mode) {
    traveller.vx = traveller.vz = 0
    city?.run(dt, { x: 0, z: 0 }, mode)
    vx = vz = moving = 0
    return
  }
  yaw += dt * 1.85 * (held('ArrowRight') - held('ArrowLeft'))
  pitch = clamp(pitch + dt * (held('PageDown') - held('PageUp')), -0.91, 1.07)
  const x = held('KeyD') - held('KeyA') + stickX,
    f = held('KeyW', 'ArrowUp') - held('KeyS', 'ArrowDown') + stickY
  const k =
    (writing?.field.crouching()
      ? 1.06
      : held('ShiftLeft', 'ShiftRight') || hypot(stickX, stickY) > 0.94
        ? 5.18
        : inRoom()
          ? 1.66
          : 2.14) / max(1, hypot(x, f))
  if (city) {
    const input = { x: (x * cos(yaw) + f * sin(yaw)) * k, z: (x * sin(yaw) - f * cos(yaw)) * k }
    // The City poses Will from his own record, so the look goes there.
    const w = city.world.will,
      view = regard(),
      ease = 1 - Math.exp(-6 * dt)
    w.look = (w.look || 0) + ((view?.yaw || 0) - (w.look || 0)) * ease
    w.tilt = view?.pitch || 0
    city.run(dt, input, mode)
    moving = city.world.will.speed
    if (moving > 0.05) roam()
    return
  }
  const steps = Math.ceil(dt / 0.017)
  for (let i = 0; i < steps; i++)
    roamMoves.drive((x * cos(yaw) + f * sin(yaw)) * k, (x * sin(yaw) - f * cos(yaw)) * k, 10, dt / steps)
  vx = traveller.vx
  vz = traveller.vz
  let ox = p.x,
    oz = p.z
  const clear = (x, z) => {
    if (!free(x, z, 0.282)) return false
    for (const m of residents) {
      const v = m.root.position
      if (!m.path && hypot(x - v.x, z - v.z) < 0.58) return false
    }
    return true
  }
  const n = Math.ceil(dt / 0.021)
  for (let i = 0; i < n; i++) {
    if (clear(p.x + (vx * dt) / n, p.z)) p.x += (vx * dt) / n
    if (clear(p.x, p.z + (vz * dt) / n)) p.z += (vz * dt) / n
  }
  moving = hypot(p.x - ox, p.z - oz) / max(dt, 0.001)
  if (moving > 0.05) {
    inspecting = false
    will.root.rotation.y = traveller.angle
    roam()
  }
  traveller.speed = moving
  p.y = traveller.y + groundAt(p.x, p.z)
}
function boardBoat() {
  const from = p.x > 14 ? 1 : 0
  dock = from
  const s = from ? -1 : 1
  ride = {
    from,
    elapsed: 0,
    path: new T.CatmullRomCurve3([
      vec(from ? 26.5 : 2.5, 0, -4.9),
      vec(from ? 25.8 : 3.2, 0, -10.6),
      vec(14.5 - s * 6.6, 0, -16.9),
      vec(14.5, 0, -18.4),
      vec(14.5 + s * 6.6, 0, -16.9),
      vec(from ? 3.2 : 25.8, 0, -10.6),
      vec(from ? 2.5 : 26.5, 0, -4.9),
    ]),
  }
  boat.add(will.root)
  p.set(0, -0.019, -1.42)
  will.update(t, 0.55, 0, 'sit')
  will.root.rotation.set(0, 0, 0)
  yaw = s * 0.35
  pitch = 0.115
  boom = 5.17
  say(from ? 'Westward, to the Crow' : 'Eastward, towards the bridge')
}
function endRide() {
  dock = 1 - ride.from
  scene.add(will.root)
  ride = null
  will.update(t, 0.55, 0, 'idle')
  place(dock ? 29 : 0, -4.94, dock ? 1.24 : 0, 0.105)
}
// Where the camera looks, as a turn and a tilt from the way Will faces.
// His head follows it. Past the shoulder there is nothing to look at, so
// the head comes back to the front.
function regard() {
  const k = S.motion.headLook
  if (!k || mode || first || ride) return null
  const turn = atan2(sin(yaw), -cos(yaw)) - will.root.rotation.y
  const round = atan2(sin(turn), cos(turn))
  const reach = k * (1 - smoothstep(abs(round), 1.75, 2.5))
  return { yaw: clamp(round, -1.15, 1.15) * reach, pitch: clamp((0.12 - pitch) * 0.62, -0.42, 0.4) * reach }
}
// The words on show in a conversation, and whose mouth is saying them.
let spoken = null,
  speaker = null
function voice() {
  const now = mode === 'speech' && spoken ? focus : null
  if (speaker && speaker !== now) speaker.say = null
  speaker = now
  if (speaker) speaker.say = spoken
}
const manner = {}
function travel(dt) {
  let angle = dock === 1 ? 0 : PI,
    pace = 0
  if (ride) {
    ride.elapsed += dt
    let u = min(1, ride.elapsed / 15)
    pace = min(1, u * 11, (1 - u) * 11)
    const v = ride.path.getPointAt(u),
      d = ride.path.getTangentAt(u)
    angle = atan2(d.x, d.z)
    boat.position.copy(v)
    if (u === 1) {
      endRide()
      say('Back on Bankside')
    }
  } else boat.position.set(dock ? 26.5 : 2.5, 0, -4.9)
  boat.position.y = -0.745 + 0.031 * sin(t * 1.9) + 0.02 * cos(t * 1.08)
  boat.rotation.set(0.018 * sin(t * 1.49), angle, 0.028 * sin(t * 1.23))
  ferryman.update(t, dt, 0, ride ? 'row' : 'sit')
  stroke = pace
  feet()
  row(t, pace)
  const side = will.update(t, dt, moving, ride ? 'sit' : 'idle', undefined, { look: regard() })
  if (side && !ride && !mode) footfall('step', traveller, side)
  if (ride) passenger()
  else if (!city) {
    habits(will, manner, dt, !!mode || moving > 0.09 || !!traveller.y)
    carriage(will, manner, dt, t, mode ? 0 : traveller.vx, mode ? 0 : traveller.vz, !traveller.y)
    actionPose(will, traveller)
  }
  avatarShade.visible = !ride
  avatarShade.position.set(p.x, p.y - traveller.y + 0.015, p.z)
  avatarShade.material.opacity = 0.9 / (1 + traveller.y * 2.5)
}
const mobilePortrait = () => innerWidth < 680 && innerWidth < innerHeight
// Directions the camera may swing to, as [turn, lift] in radians.
const swings = [
  [0, 0.3],
  [0.5, 0.1],
  [-0.5, 0.1],
  [0, 0.6],
  [0.9, 0.2],
  [-0.9, 0.2],
  [0.5, 0.5],
  [-0.5, 0.5],
]
// True where a wall, lintel or ceiling would hide Will from the camera.
function walled(e) {
  return (
    e.y < heightAt(e.x, e.z) + 0.15 ||
    (inRoom() && (e.y > groundAt(p.x, p.z) + 2.79 || e.y < groundAt(p.x, p.z) + 0.12)) ||
    (!district && e.y > 2.33 && abs(e.x + 4) < 0.43 && abs(e.z - 12) < 1.3) ||
    blocks.some(
      (b) =>
        b.high &&
        (!b.top || e.y < b.top + 0.08) &&
        (b.high !== 'lintel' || e.y > 2.22) &&
        e.x > b.x - 0.21 &&
        e.x < b.X + 0.21 &&
        e.z > b.z - 0.21 &&
        e.z < b.Z + 0.21,
    )
  )
}
// 1 while the camera is on a speaker. The background then goes soft.
let focusPull = 0
function camera(dt) {
  picture.lens.amount = damp(picture.lens.amount, focusPull, 5, dt)
  focusPull = 0
  district?.close?.writer?.update(t, mode === 'object' && !!focus?.writing && !focus.paper)
  const aboveLeaf = !composition && mode === 'object' && focus?.writing && mobilePortrait()
  if (!aboveLeaf && cam.view?.enabled) cam.clearViewOffset()
  if (composition) {
    if (composition.track) Object.assign(composition, composition.track())
    const { eye, aim, fov } = composition
    will.root.visible = !!composition.subject
    avatarShade.visible = !!composition.subject && !city?.world.will.motion.climb
    cam.position.set(...eye)
    cam.lookAt(...aim)
    cam.fov = fov
    cam.updateProjectionMatrix()
    return
  }
  if (city?.lens(cam)) return
  let portrait = mode === 'speech'
  if (mode === 'object') {
    avatarShade.visible = false
    cam.position.set(...focus.view)
    cam.lookAt(...focus.focus)
    will.root.visible = false
    if (!mobilePortrait()) cam.translateX(cam.position.distanceTo(vec(...focus.focus)) * 0.223)
  } else if (portrait) {
    // Stand back along the line from the speaker to Will and use a longer
    // lens. Stop short of any wall behind Will.
    const v = focus.root.position
    const a = atan2(p.x - v.x, p.z - v.z)
    const face = 1.5 * focus.root.scale.y
    let gap = 0.9
    for (; gap < S.camera.talkDistance; gap += 0.08) {
      eye.set(v.x + sin(a) * (gap + 0.16), face, v.z + cos(a) * (gap + 0.16))
      if (walled(eye)) break
    }
    const lens = S.camera.talkLens + max(0, 1.23 - cam.aspect) * 19
    const half = gap * Math.tan((lens * PI) / 360)
    cam.position.set(v.x + sin(a) * gap, face + 0.05, v.z + cos(a) * gap)
    picture.lens.distance = gap
    focusPull = 1
    cam.lookAt(v.x, face - S.camera.talkHeight * half * (mobilePortrait() ? 1.5 : 1), v.z)
    will.root.visible = false
  } else {
    if (ride) will.root.getWorldPosition(anchor)
    else anchor.copy(p)
    const state = city?.world.will || traveller
    const lift = ride ? 0 : state.y || 0
    const follow = state.motion?.climb ? 16 : 11
    cameraLift = damp(cameraLift, lift, follow, dt)
    if (!first) anchor.y += clamp(cameraLift - lift, -0.42, 0.34)
    runView = damp(runView, ride || inRoom() ? 0 : clamp((moving - 2.4) / 2.65, 0, 1), 6, dt)
    // Give the carried object its own space on screen. Centre the view
    // again if the player turns against a wall.
    overShoulder = damp(
      overShoulder,
      city?.props.held && !first ? Math.min(1.16, cam.aspect * 0.87) : 0,
      9,
      dt,
    )
    if (first) {
      anchor.y += ride ? 1.16 : 1.64 * will.root.scale.y + min(1, moving / 1.5) * 0.023 * sin(13 * t)
      cam.position.copy(anchor)
      direction.set(sin(yaw) * cos(pitch), -sin(pitch), -cos(yaw) * cos(pitch))
      cam.lookAt(direction.add(anchor))
      will.root.visible = false
    } else {
      anchor.y += inspecting ? 1.43 * will.root.scale.y : ride ? 1.33 : 1.32
      if (overShoulder > 0.002) {
        const dx = overShoulder * cos(yaw),
          dz = overShoulder * sin(yaw)
        if (free(anchor.x + dx, anchor.z + dz, 0.24)) {
          anchor.x += dx
          anchor.z += dz
        }
      }
      const h = clamp(pitch + 0.079 * overShoulder, -0.185, 0.93)
      const desired = inspecting
        ? 1.55
        : ride
          ? 5.48
          : inRoom()
            ? min(2.81, zoom)
            : max(1.53, zoom - 0.42 * overShoulder)
      const aimBoom = (a, v) => direction.set(-sin(a) * cos(v), sin(v), cos(a) * cos(v))
      // How far the camera can go along the present direction before a wall.
      const clearTo = () => {
        if (ride) return desired
        for (let d = 0.08; d < desired; d += 0.067) {
          eye.copy(anchor).addScaledVector(direction, d)
          if (walled(eye)) return max(0.15, d - 0.095)
        }
        return desired
      }
      aimBoom(yaw, h)
      let len = clearTo(),
        open = len,
        choice = null
      if (S.camera.walls === 'swing' && !ride && !inspecting && len < desired - 0.3) {
        // Look for a clearer line beside or above Will before moving in.
        // Stay with the present choice unless another is clearly better.
        let best = len + (swungTo ? 0 : 0.4)
        for (const side of swings) {
          const v = clamp(h + side[1], -0.185, 1.05)
          aimBoom(yaw + side[0], v)
          const reach = clearTo()
          const score = reach - 0.3 * abs(side[0]) - 0.45 * side[1] + (side === swungTo ? 0.4 : 0)
          if (score > best) {
            best = score
            choice = side
            open = reach
          }
        }
      }
      const eyes = S.camera.closeUp === 'eyes' && !ride && !inspecting
      const least = S.camera.minimum * (inRoom() ? 0.8 : 1)
      cramped = eyes && (cramped ? open < least + 0.35 : open < least)
      // Through Will's eyes the view has to match the way he walks.
      if (cramped) choice = null
      swungTo = choice
      swingYaw = damp(swingYaw, choice ? choice[0] : 0, 5, dt)
      swingLift = damp(swingLift, choice ? clamp(h + choice[1], -0.185, 1.05) - h : 0, 5, dt)
      through = damp(through, cramped ? 1 : 0, 8, dt)
      aimBoom(yaw + swingYaw, h + swingLift)
      // Shorten the orbit in a doorway, restoring it smoothly in open space.
      len = clearTo()
      boom = min(len, damp(boom, len, 7, dt))
      eye.copy(anchor).addScaledVector(direction, boom)
      if (!eyes) eye.y += 0.32 * clamp((1.28 - boom) / 0.52, 0, 1)
      cam.position.copy(eye)
      cam.position.y = max(0.17 + heightAt(cam.position.x, cam.position.z), cam.position.y)
      const near = smoothstep(through, 0, 1)
      if (near > 0.001) {
        // Travel along the line of sight to Will's eyes.
        eye.copy(anchor)
        eye.y += 1.64 * will.root.scale.y - 1.32
        cam.position.lerp(eye, near)
      }
      const aimOffset = overShoulder * 0.201 * (1 - near)
      cam.lookAt(
        direction
          .multiplyScalar(-2)
          .add(cam.position)
          .addScaledVector(eye.set(cos(yaw), 0.26, sin(yaw)), -aimOffset),
      )
      will.root.visible = eyes ? near < 0.3 : boom > 0.85
    }
  }
  const wide = S.camera.fov
  let fov =
    mode === 'object'
      ? 49
      : portrait
        ? S.camera.talkLens
        : first
          ? wide + 15
          : inspecting
            ? 42
            : ride
              ? wide + 2
              : inRoom()
                ? wide + 9
                : wide
  if (!portrait && mode !== 'object' && !first) fov += (wide + 15 - fov) * smoothstep(through, 0, 1)
  if (!mode && !inspecting && S.camera.runWiden) fov += runView * (first ? 3.4 : 4.8)
  fov += max(0, 1.23 - cam.aspect) * 19
  if (aboveLeaf) {
    // Put the desk in the visible area above the editor on a narrow phone.
    fov = focus.paper ? 80 : 91
    if (!cam.view?.enabled || cam.view.fullWidth !== innerWidth || cam.view.fullHeight !== innerHeight)
      cam.setViewOffset(innerWidth, innerHeight, 0, innerHeight * 0.302, innerWidth, innerHeight)
  }
  if (abs(fov - cam.fov) > 0.01) {
    cam.fov = fov
    cam.updateProjectionMatrix()
  }
  $('compass').setAttribute('transform', 'rotate(' + (((district?.recipe.north || 0) - yaw) * 180) / PI + ')')
}
function roam() {
  document.body.classList.add('roam')
}
function say(s) {
  $('toast').textContent = s
  $('toast').classList.add('on')
  toastUntil = t + 2.3
}
function close() {
  if ($('scrim').contains(document.activeElement)) document.activeElement.blur()
  if (mode === 'playback') city?.leaveFilm()
  mode = ''
  focus = null
  keys.clear()
  $('scrim').hidden = true
  $('scrim').className = ''
  if (composition?.menu) composition = null
}
function display(type, label, title, body, buttons = []) {
  mode = type
  const line = type === 'speech' && /“([^”]+)”/.exec(body)
  spoken = line ? { text: line[1] } : null
  keys.clear()
  $('scrim').hidden = false
  $('scrim').className = type
  guide.innerHTML =
    '<button aria-label="Close" class="x">×</button><span class="label">' +
    label +
    '</span><h2 id="paneltitle">' +
    title +
    '</h2>' +
    body
  guide.firstChild.onclick = close
  for (const [s, fn] of buttons) {
    const b = document.createElement('button')
    b.className = 'choose'
    b.textContent = s
    b.onclick = fn
    guide.append(b)
  }
  guide.scrollTop = 0
  writing?.panel(type, title, guide)
}
const words = {
  seller: [
    'Joan',
    'Fish seller',
    'Two watermen want me to marry them.',
    'Which will you take?',
    'The one who’ll go to sea.',
  ],
  reader: [
    'Kit',
    'Student',
    'A friend lent me a book with half the leaves gone.',
    'What of the rest?',
    'I liked them so well I took them out myself.',
  ],
  bailiff: [
    'Hugh',
    'Messenger',
    'Do you know a fellow called Will?',
    'Five of them.',
    'Then I’m five times worse off than I was this morning.',
  ],
  apprentice: [
    'Tom',
    'Apprentice',
    'My master has sent me for a parcel.',
    'And where is it?',
    'On the other side of the river, where he says I was born to be.',
  ],
  clerk: [
    'James',
    'Clerk',
    'Will you witness a signature?',
    'Whose?',
    'Mine. I owe the sum to my own father.',
  ],
  mercer: [
    'Anne',
    'Mercer',
    'Your players sent me a king’s robe for a pattern.',
    'Will you make them another?',
    'When they pay me for the first.',
  ],
  bookbinder: [
    'Agnes',
    'Bookbinder',
    'I stitched up a book of plays once.',
    'Which plays?',
    'Ask me what colour the leather was.',
  ],
  player: [
    'Ned',
    'Player',
    'They say Pembroke’s men have pawned their very clothes. What would you do, Will, with a king in his shirt?',
    'Give him a kingdom to win back.',
    'Better yet. Let him knock at his own gate, and see if they know him.',
  ],
  host: [
    'Bess',
    'Keeper of the Crow',
    'You left your book wide open, Will. The one with the two lovers whispering through a wall.',
    'Where did you put it?',
    'By the window, where the light’s good. Mind you keep it out of the ale.',
  ],
  pot: [
    'Hal',
    'Porter',
    'There’s a seat by the fire. You’ll have to tell a better tale than the last fellow.',
    'What did he tell you?',
    'That he’d pay me on Saturday.',
  ],
  silk: [
    'Alice',
    'Seamstress',
    'A man came in this morning wanting a coat fit for a prince. Would I take two tickets for the play?',
    'Did you take them?',
    'I took his old coat.',
  ],
  barge: [
    'John',
    'Wharf porter',
    'Thirty bales this morning, and the merchant swears he sent us thirty-one.',
    'What will you tell him?',
    'To come and count them.',
  ],
  stair: [
    'Simon',
    'Waterman',
    'If it’s the bridge you’re after, the waterman can bring you nearer.',
    'Where does he land?',
    'Right at the end of the wooden pier.',
  ],
}
function speak(m, reply = false) {
  focus = m
  const [name, job, a, b, c] = words[m.line]
  const responses = reply
    ? [['Fare you well.', close]]
    : [
        [b, () => speak(m, true)],
        ['Leave', close],
      ]
  if (m.line === 'player' && reply) {
    heard = true
    responses[0] = [
      'Remember the king in his shirt',
      () => {
        close()
        say('A king at his own gate')
      },
    ]
  }
  display('speech', job, name, '<p>“' + (reply ? c : a) + '”</p>', responses)
}
function book() {
  display(
    'book',
    'Ovid   ·   Metamorphoses IV',
    'Pyramus and Thisbe',
    '<p>Two young lovers live next door to each other. Their fathers forbid them to marry.</p><blockquote>“The wall that parted house from house had riven therein a cranny”</blockquote><p>Through that opening, the lovers speak in whispers.</p><small style="color:#893f29">Arthur Golding’s translation · London, 1593 edition</small>',
    [
      [
        read ? 'Close the book' : 'Remember the crack in the wall',
        () => {
          read = true
          close()
          say('A private word through a wall')
        },
      ],
      ['See the sources', sources],
    ],
  )
}
function sources() {
  display(
    'sources',
    'The historical record',
    'Bankside in 1593',
    `<div class="notes"><p>The Crow, its people and their conversations are invented. Shakespeare’s whereabouts this autumn are uncertain. The streets and Thames are compressed, with the City to the north and the bridge to the east.</p>
 <p><a target="_blank" rel="noopener" href="https://collections.soane.org/ARC15852">John Norden’s map of London</a> appeared in 1593. The skyline shows old St Paul’s after it lost its spire.</p>
 <p>In his <a target="_blank" rel="noopener" href="https://henslowe-alleyn.org.uk/catalogue/mss-1/article-014/">letter of 28 September</a>, Philip Henslowe told Edward Alleyn he’d heard that Pembroke’s Men had pawned their apparel. The king in his shirt is our invention.</p>
 <p>John Danter printed <a target="_blank" rel="noopener" href="https://catalog.folger.edu/record/400620">Golding’s Ovid in 1593</a>. The line in the inn uses <a target="_blank" rel="noopener" href="https://cdn.shakespearesglobe.com/uploads/2020/06/AMSND-Programme-for-digital-release-2.pdf#page=5">modernized spelling</a>. The book on the table is a reconstruction.</p></div>`,
    [['Back to the guide', help]],
  )
}
function toRose() {
  location.href = (location.protocol === 'file:' ? 'The Rose.html' : 'rose.html') + location.hash
}
function help() {
  display(
    'help',
    'Shakespeare in Trouble',
    district?.recipe.name || 'A walk on Bankside',
    `<p>${city ? 'Follow the Cross and the conduit west into Paul’s Churchyard. A white dog marks Harrison’s bookshop. Or go east and listen to the singers in Cheapside. Press E to talk, X to whistle for Patch, K to keep a gesture after a bump and N to open the commonplace book. At the Little Conduit, climb the scaffold on the left or pick up the broom or barrels on the right. Aim by turning the view. Tap or click to swing or throw.' : district?.close ? 'Look for the green door on the north side of the close. E takes you upstairs. At the table you can write your own lines and copy remarks from neighbours or Cheapside. Visit the pump, both doors of the church and the washing by the little garden. Press J to return to the close.' : district ? 'Walk through a signed doorway and press E to examine the work inside. G opens the travel book. Look for an entry beside the local landmark.' : 'Find Ned in the lane. Walk through the open door beneath the crow to read the book by the window. Follow the street down to the water for a wherry ride.'}</p>
 ${mixerHTML()}
 <div class="grid">${[
   ['WASD', 'Walk'],
   ['Shift', 'Run'],
   ['Space', 'Jump'],
   ...(city
     ? [
         ['E', 'Climb or pick up'],
         ['Q', 'Throw or swing'],
         ['C', 'Put down'],
       ]
     : []),
   ['Drag', 'Look around'],
   ['Scroll', 'Zoom'],
   ['V', 'Change view'],
   ['E', 'Interact'],
   ['T', 'Time of day'],
   ['G', 'Travel'],
   ['I', 'Will’s satchel & skills'],
   ['N', 'Commonplace book'],
   ['U', 'Muse'],
   ['Y', 'Day & Almanack'],
   ['J', 'St Helen’s'],
   ['B', 'Weather'],
   ['M', 'Sound'],
   ['F', 'Hide interface'],
   ['O', 'Settings'],
   ['H', 'Guide'],
   ['R', 'The Rose'],
 ]
   .map(([k, s]) => '<div><b>' + k + '</b>' + s + '</div>')
   .join('')}</div>
 <p>Views on Bankside</p><div class="views">${['Lane', 'Inn', 'Stairs', 'Bridge view', 'Look back', fitting?.name || 'Will'].map((s, i) => '<button data-go="' + (i + 1) + '">' + (i + 1) + ' · ' + s + '</button>').join('')}</div>
 ${heard || read ? '<p>In mind &nbsp; ' + [heard ? 'A king at his own gate' : '', read ? 'A private word through a wall' : ''].filter(Boolean).join(' · ') + '</p>' : ''}`,
    [
      ['Historical sources', district ? () => record(district.recipe) : sources],
      [
        lite ? 'Restore fine detail' : 'Use lighter graphics',
        () => {
          settings.set('picture.quality', lite ? 'fine' : 'light')
          close()
          say(lite ? 'Light graphics' : 'Fine detail')
        },
      ],
      ['Settings', () => menu()],
      ['Will’s satchel & skills', () => writing.open('person')],
      ['Commonplace book', () => writing.book()],
      ['Write with the Muse', () => writing.open('scope')],
      ['Will’s day & Almanack', () => writing.open('day')],
      ['Enter the Rose ↗', toRose],
      [
        'Character Lab ↗',
        () =>
          window.open(
            (location.protocol === 'file:' ? 'Character Lab.html' : 'lab.html') + location.hash,
            '_blank',
            'noopener',
          ),
      ],
      ['Return', close],
    ],
  )
  wireMixer(guide)
  guide.querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => reset(+b.dataset.go)))
}
function inspect(item, title, body, buttons) {
  focus = item
  display('object', 'St Helen’s &nbsp; · &nbsp; October 1593', title, body, buttons)
}
function nearby() {
  let best = 2.54,
    choice = null,
    label = ''
  function offer(s, f) {
    label = s
    choice = f
  }
  if (district) {
    const q = district.roomAt(p.x, p.z),
      rec = district.recipe
    const door = district.rooms.find((k) => hypot(p.x - k.x, p.z - k.z) < 3.44)
    const facingDoor = door && cos(atan2(door.x - p.x, p.z - door.z) - yaw) > 0.9
    const conversation = city?.near()
    const trader = city && writing?.near()
    const site = city && !city.world.will.motion.climb && city.world.will.y < 0.12 && landmarks(p)
    if (district.close)
      atHome({
        district,
        p,
        residents,
        offer,
        record,
        display,
        close,
        say,
        visit,
        place,
        inspect,
        talk: (actor, trade, name, line, buttons) => {
          focus = actor
          display('speech', trade, name, line, buttons)
        },
        profile: will.profile,
        sleep: () => writing.bedtime(),
        rememberLine: (name, line) => writing.keep(name, line, 'voice', true),
        get lines() {
          return bookOfCheap?.lines || readWalk(seed)?.lines || []
        },
      })
    else if (q?.key === 'greyhound')
      offer('Read the dedication', () => {
        focus = q
        city.dedication()
      })
    else if (q) offer('Examine · ' + q.title, () => record(q, true))
    else if (
      trader &&
      !facingDoor &&
      (!conversation ||
        conversation[0] === 'Talk to ' + trader.name ||
        // Deliberately facing the stall at arm's length takes precedence
        // over a loose prop. Keep the purse and Peter's sheet reachable.
        (trader.distance < 1.58 &&
          cos(atan2(trader.x - p.x, p.z - trader.z) - yaw) > 0.88 &&
          !/^(Call out|Return the purse|Give Peter)/.test(conversation[0])))
    )
      offer(trader.label, () => writing.meet(trader))
    else if (conversation && !facingDoor) offer(...conversation)
    else if (site && !door) offer(site[0], site[1] === 'hill' ? city.sermon : () => city.evidence(site[1]))
    else if (hypot(p.x - rec.marker[0], p.z - rec.marker[1]) < 5.9) offer(rec.subject, () => record(rec))
    else {
      const near = door
      if (near)
        offer('Enter · ' + near.name, () => {
          const x = near.x - sin(near.a) * 1.21,
            z = near.z - cos(near.a) * 1.21
          if (free(x, z, 0.282)) {
            place(x, z, -near.a, 0.057)
            roam()
          }
        })
    }
  } else if (ride) {
    if (ride.elapsed > 1.2) offer('Land now', endRide)
  } else {
    for (const m of cast) {
      const a = m.root.position,
        d = hypot(p.x - a.x, p.z - a.z)
      if (
        !inspecting &&
        d < best &&
        inRoom() === (a.x < -4 && a.z > 8) &&
        free((p.x + a.x) / 2, (p.z + a.z) / 2, 0.02)
      ) {
        best = d
        offer('Talk to ' + words[m.line][0], () => speak(m))
      }
    }
    if (p.z > 29.6) offer('Go to the Rose playhouse', toRose)
    if (inRoom() && hypot(p.x + 9.55, p.z - 9.73) < 2.24) offer('Read Ovid', book)
    if (p.z < -2.75) offer(p.x < 14 ? 'Take the wherry east' : 'Take the wherry west', boardBoat)
  }
  const sm = city?.world.will.motion || traveller.motion
  target = sm?.air || sm?.climb ? null : choice
  const item = city?.props.held
  if (document.body.dataset.hold !== (item || '')) {
    document.body.dataset.hold = item || ''
    $('toss').textContent = item === 'barrel' ? 'Throw' : 'Swing'
    $('verb').textContent = $('toss').textContent
  }
  $('actionPad').hidden = !!(ride || mode)
  $('use').hidden = !target || !!mode
  if ($('use').dataset.s !== label) {
    $('use').innerHTML = '<kbd>E</kbd>' + label
    $('use').dataset.s = label
  }
  const placeLabel = district
    ? district.roomAt(p.x, p.z)?.name ||
      district.close?.name(p) ||
      (city ? districtName(p) : district.recipe.name)
    : ride
      ? 'On the Thames'
      : inRoom()
        ? 'The Crow'
        : p.z < 0
          ? 'Water stairs'
          : p.z < 6
            ? 'The wharf'
            : 'Bankside'
  if ($('place').textContent !== placeLabel) $('place').textContent = placeLabel
}

function action(key) {
  if (key === 'KeyG') {
    if (mode === 'playback') close()
    if (mode === 'atlas') close()
    else atlas()
    return
  }
  if (key === 'KeyM' && mode === 'help') {
    toggleSound()
    return
  }
  if (key === 'KeyO') {
    if (mode === 'settings') close()
    else if (!mode || mode === 'help') menu()
    return
  }
  if (key === 'KeyN' && !ride) {
    writing.book()
    return
  }
  if (mode) {
    if (key === 'Escape' || key === 'KeyH' || key === 'KeyE') close()
    return
  }
  if (!ride && writing?.field.key(key, true)) return
  if (!ride && key === 'KeyY') {
    writing.open('day')
    return
  }
  if (key === 'Space' && !ride) {
    ;(city?.moves || roamMoves).jump()
    return
  }
  if (key === 'KeyJ') {
    visit('helen')
    return
  }
  if (key === 'KeyQ') city?.props.act()
  if (key === 'KeyC') city?.props.drop()
  if (key === 'KeyK') city?.keep()
  if (key === 'KeyX') city?.world.whistle()
  if (key === 'KeyE') {
    target?.()
    return
  }
  if (key === 'KeyB') {
    weather = (weather + 1) % 3
    say(skies[weather])
  }
  const shortcut = ['Digit7', 'Digit8', 'Digit9', 'Digit0'].indexOf(key)
  if (shortcut !== -1) visit(Object.keys(walks)[shortcut])
  if (key === 'KeyR') {
    toRose()
    return
  }
  if (key === 'KeyV') {
    first = !first
    $('view').title = first ? 'Third person (V)' : 'First person (V)'
    if (first && pitch > 0.48) pitch = 0.1
    say(first ? 'First person' : 'Third person')
  }
  if (key === 'KeyM') {
    const on = toggleSound()
    say(on ? 'Sound on' : 'Sound off')
  }
  if (key === 'KeyT') {
    period = (period + 1) % 3
    say([city ? 'Market morning' : 'Afternoon', 'Sundown', 'Moonlight'][period])
  }
  if (key === 'KeyH' || key === 'Escape') {
    hidden = false
    document.body.classList.remove('hide')
    help()
  }
  if (key === 'KeyF') {
    hidden = !hidden
    document.body.classList.toggle('hide', hidden)
  }
  if (/^Digit[1-6]$/.test(key)) reset(+key.slice(-1))
}
for (const [id, k] of Object.entries({
  atlas: 'G',
  view: 'V',
  sun: 'T',
  audio: 'M',
  cog: 'O',
  folio: 'H',
  use: 'E',
}))
  $(id).onclick = (e) => {
    e.currentTarget.blur()
    action('Key' + k)
  }
for (const [id, key] of [
  ['leap', 'Space'],
  ['toss', 'KeyQ'],
  ['putDown', 'KeyC'],
]) {
  $(id).onclick = (e) => {
    e.currentTarget.blur()
    action(key)
  }
}
$('scrim').onclick = (e) => {
  if (e.target === $('scrim')) close()
}
window.addEventListener('keydown', (e) => {
  if (writing?.active()) return
  if (e.ctrlKey || e.metaKey || e.altKey) return
  if (
    (e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) &&
    e.code !== 'Escape'
  )
    return
  // A slider takes no letters, so O still closes the settings from one.
  if (e.target instanceof HTMLInputElement && e.target.type !== 'range' && e.code !== 'Escape') {
    if (e.code === 'Enter' && e.target.id === 'planNo') $('changePlan').click()
    return
  }
  if (
    ['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown'].includes(e.code) &&
    !mode
  )
    e.preventDefault()
  // Will can still walk while the settings are open, to try a change.
  if (!mode || (mode === 'settings' && /^(Key[WASD]|Shift(Left|Right))$/.test(e.code))) keys.add(e.code)
  if (!e.repeat) action(e.code)
})
window.addEventListener('keyup', (e) => keys.delete(e.code))
let drag = null
window.addEventListener('blur', () => {
  keys.clear()
  drag = null
  releaseStick()
})
const busy = () => mode && mode !== 'settings'
world.addEventListener('pointerdown', (e) => {
  if (drag || busy()) return
  drag = { x: e.clientX, y: e.clientY, id: e.pointerId, travel: 0, start: e.timeStamp }
  world.setPointerCapture(e.pointerId)
})
world.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id || busy()) return
  const k = (e.pointerType === 'touch' ? 0.006 : 0.0047) * S.camera.sensitivity
  yaw += (e.clientX - drag.x) * k
  pitch = clamp(pitch + (e.clientY - drag.y) * k * 0.63 * (S.camera.invertY ? -1 : 1), -0.98, 1.25)
  drag.travel += hypot(e.clientX - drag.x, e.clientY - drag.y)
  drag.x = e.clientX
  drag.y = e.clientY
  roam()
})
world.onlostpointercapture =
  world.onpointerup =
  world.onpointercancel =
    (e) => {
      if (drag?.id === e.pointerId) {
        if (e.type === 'pointerup' && drag.travel < 7 && e.button === 0 && !mode) {
          // A press that does not move, on a named thing, keeps its note
          // open. Otherwise a quick click swings or throws what Will holds.
          const taken = !city?.props.held && tips.click(e)
          if (!taken && e.timeStamp - drag.start < 350) city?.props.act()
        }
        drag = null
      }
    }
world.onwheel = (e) => {
  zoom = clamp(zoom + 0.004 * e.deltaY, 1.62, 5.44)
}
const stick = $('stick'),
  knob = stick.firstChild
function moveStick(e) {
  const rect = stick.getBoundingClientRect(),
    x = e.clientX - rect.left - rect.width / 2,
    y = rect.height * 0.5 - e.clientY + rect.top
  const f = max(rect.width * 0.33, hypot(x, y))
  stickX = x / f
  stickY = y / f
  knob.style.transform = 'translate(' + stickX * 29 + 'px,' + -stickY * 29 + 'px)'
}
function releaseStick() {
  stickX = stickY = 0
  knob.style.transform = ''
}
stick.onpointerdown = (e) => {
  stick.setPointerCapture(e.pointerId)
  moveStick(e)
}
stick.onpointermove = (e) => {
  if (stick.hasPointerCapture(e.pointerId)) moveStick(e)
}
stick.onlostpointercapture = releaseStick

const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
$('rays').innerHTML = repeat(27, (i) => '<use href="#fan" transform="rotate(' + (360 * i) / 27 + ' 52 47)"/>')
$('sunburst').innerHTML = repeat(
  16,
  (i) => '<path d="M16 7V' + (i % 2 ? 4 : 1.8) + '" transform="rotate(' + i * 22.5 + ' 16 16)"/>',
)
$('compass').innerHTML =
  '<circle r="29" fill="#1d19189c" stroke="#e4c586"/><circle r="26" fill="none" stroke="#e4c586" stroke-width=".6"/>' +
  repeat(
    32,
    (i) =>
      '<path stroke="#e6c080" d="M0 -26v' + (i % 2 ? 2 : 4) + '" transform="rotate(' + 11.25 * i + ')"/>',
  ) +
  repeat(
    8,
    (i) =>
      '<g transform="rotate(' +
      45 * i +
      ') scale(' +
      (i % 2 ? 0.55 : 1) +
      ')"><path fill="' +
      (i ? '#edd19b' : '#cd5537') +
      '" stroke="#fce6af" stroke-width=".7" d="M0 -27L5 0h-10Z"/><path fill="#402a24" d="M0 -26L4.65 0H0Z"/></g>',
  ) +
  '<text x="0" y="-32" font-size="14" text-anchor="middle" fill="#ffe7af">N</text>'
// What the pointer can name among things that move: Will, and the people
// of the walks outside the City. The City reports its own.
const willCard = {
  kind: 'Player and poet',
  name: 'William Shakespeare',
  note: 'Twenty-nine years old this October. Venus and Adonis, printed this year, is the first book to carry his name.',
}
const cards = new Map()
watch(() => {
  const out = []
  const stand = (o, h, thing) => out.push({ x: o.x, y: o.y + 0.86 * h, z: o.z, r: 0.3, tall: 0.82 * h, thing })
  if (will.root.visible && !first && !ride) stand(p, will.height, willCard)
  if (city) return out.concat(city.things())
  for (const m of residents) {
    if (!m.root.visible) continue
    if (!cards.has(m)) {
      const own = district?.close && neighbour(m.story)
      cards.set(m, {
        kind: (own ? trade(m.story) : words[m.line]?.[1]) || 'Londoner',
        name: own || words[m.line]?.[0] || 'A passer-by',
      })
    }
    stand(m.root.position, m.height, cards.get(m))
  }
  return out
})
function sightline(px, py) {
  const r = world.getBoundingClientRect()
  const origin = cam.getWorldPosition(vec())
  const far = vec(((px - r.left) / r.width) * 2 - 1, 1 - ((py - r.top) / r.height) * 2, 0.5).unproject(cam)
  return { origin, direction: far.sub(origin).normalize() }
}
const tips = tooltips({
  canvas: world,
  ray: sightline,
  depth(px, py) {
    const r = world.getBoundingClientRect()
    return picture.depthAt?.(px - r.left, py - r.top) ?? null
  },
  blocked: () => !!mode || !!composition || !ready || !!writing?.active(),
})
// For scripts and the console: what the game says a point of the window is,
// what the note is showing, and the titles the books are drawn from.
window.gameThings = {
  at: (x, y) => tips.at(x, y),
  shown: () => tips.shown(),
  books: () => bookTitles(),
}
let last = 0,
  frames = 0
function render(now) {
  if (writing?.active()) {
    last = now
    // A note left open on the street would lie over the book.
    tips.update(now / 1000, false)
    sound()
    if (repaintBook && writing.reading() && !window.skipDrawing) {
      draw(t, 0, cam, period, boat, stroke, inRoom() && !ride, lite, district, weather)
      repaintBook = false
    }
    requestAnimationFrame(render)
    return
  }
  const dt = last ? min(0.065, (now - last) / 1000) : 0.016
  last = now
  t += dt
  if (t > toastUntil) $('toast').classList.remove('on')
  voice()
  walk(dt)
  district?.stream?.update(mode === 'playback' ? { x: 0, z: 23 } : p)
  if (city && t >= deadline) remember()
  if (!city) {
    people(dt)
    travel(dt)
  }
  if (district) district.update(t, p)
  else {
    lane(t, dt)
    reach(t, dt, period)
  }
  camera(dt)
  if (city) {
    cam.updateMatrixWorld()
    city.update(cam, mode, hidden || !!composition)
  }
  if (!district) room(t, cam)
  writing?.streetUpdate({ city, p, yaw, t, dt, cam, period, mode, hidden: hidden || !!composition })
  nearby()
  // A press is a drag only once it has moved. Until then it may be a click on the note.
  tips.update(now / 1000, !!drag && drag.travel >= 7)
  sound()
  writing?.frame({
    p,
    yaw,
    cam,
    will,
    t,
    dt,
    district,
    mode,
    first,
    traveller,
    weather,
    period,
    ride,
    residents,
    hidden: hidden || !!composition,
    bookOfCheap,
    city,
  })
  if (!params.has('check') || !window.skipDrawing)
    draw(t, dt, cam, period, boat, stroke, inRoom() && !ride, lite, district, weather)
  if (!ready && ++frames >= 2) {
    ready = true
    $('start').style.opacity = '0'
  }
  requestAnimationFrame(render)
}
if (location.search.includes('check')) {
  window.debugGame = () => ({
    p: will.root.getWorldPosition(vec()).toArray(),
    room: inRoom(),
    city: city?.debug(),
    writing: district?.close?.writer?.group.visible,
    merchant: writing?.near()?.id,
    equipment: writing?.worn(),
    motion: city?.moves.debug() || roamMoves.debug(),
    stream: district?.stream?.stats(),
    yaw,
    pitch,
    walk: district?.id || 'bank',
    doors: district?.rooms.map((q) => [q.key, ...q.approach]),
    seed,
    weather,
    landmark: district?.recipe.marker,
    plots: district?.plots,
    geometries: renderer.info.memory.geometries,
    textures: renderer.info.memory.textures,
    ride: !!ride,
    cam: cam.position.toArray(),
    first,
    mode,
    period,
    heard,
    read,
    draws: renderer.info.render.calls,
    tri: renderer.info.render.triangles,
    profiles: wardrobe ? [will, ...cast, ferryman].map((p) => p.profile) : undefined,
    t,
    ready,
  })
  window.streetMap = () => district?.blocks
  window.composeView = (eye, aim, fov = 51, subject = false) => {
    composition = eye ? { eye, aim, fov, subject } : null
  }
  window.inspectView = (x, z, a, v, f = false) => {
    composition = null
    close()
    inspecting = false
    first = f
    place(x, z, a, v)
  }
  // Playtest hooks for tests/play.mjs. Each person reports an eye-level point
  // and the way the head faces, so a script can frame anyone by name.
  const sighted = (person, name, extra) => {
    person.root.updateWorldMatrix(true, true)
    return {
      name,
      kind: person.root.name,
      x: person.root.position.x,
      z: person.root.position.z,
      height: person.height,
      eyes: person.head.localToWorld(vec(0, 0.075, 0.03)).toArray(),
      facing: vec(0, 0, 1).transformDirection(person.head.matrixWorld).toArray(),
      shown: person.root.visible,
      ...extra,
    }
  }
  const roster = () => [
    [will, 'Will'],
    ...(city
      ? city.portraits()
      : residents.map((m) => [
          m,
          (district?.close && neighbour(m.story)) || words[m.line]?.[0] || m.kind,
          m.story || m.line,
        ])),
  ]
  const framing = {
    face: [0.075, 0, 0.82, 27],
    bust: [0, -0.13, 1.45, 30],
    body: [0, -0.74, 3.3, 34],
    hands: [0, -0.72, 1.25, 30],
    feet: [0, -1.45, 1.3, 30],
  }
  window.playtest = {
    people: () => roster().map(([actor, name, job]) => sighted(actor, name, { job })),
    // Everything the pointer can name, with its place in the window.
    things() {
      const r = world.getBoundingClientRect()
      const eye = cam.getWorldPosition(vec())
      return allThings().map((m) => {
        const v = vec(m.x, m.y, m.z)
        const distance = v.distanceTo(eye)
        const ahead = v.clone().sub(eye).dot(cam.getWorldDirection(vec())) > 0
        v.project(cam)
        const x = r.left + ((v.x + 1) / 2) * r.width,
          y = r.top + ((1 - v.y) / 2) * r.height
        return {
          kind: m.thing.kind,
          name: m.thing.name,
          at: [+m.x.toFixed(2), +m.y.toFixed(2), +m.z.toFixed(2)],
          distance,
          x,
          y,
          seen: ahead && abs(v.x) < 0.96 && abs(v.y) < 0.96 && tips.at(x, y) === m.thing,
        }
      })
    },
    thingAt: (x, y) => tips.at(x, y),
    // Whose mouth is following the line on show, if anyone's.
    // In a trade or language conversation the portrait speaks instead.
    speaking() {
      if (speaker) return { text: spoken?.text, figure: !!speaker.update }
      const sitter = roster().find(([actor]) => actor.say)
      return sitter ? { text: sitter[0].say.text, figure: true, portrait: true } : null
    },
    // Will's carriage, for checks: how far he leans and where the satchel hangs.
    carriage: () => ({
      lean: +will.spine.rotation.x.toFixed(3),
      bank: +will.spine.rotation.z.toFixed(3),
      turn: +will.spine.rotation.y.toFixed(3),
      head: [+will.head.rotation.x.toFixed(3), +will.head.rotation.y.toFixed(3)],
      satchel: will.satchel ? will.satchel.rotation.toArray().slice(0, 3).map((v) => +v.toFixed(3)) : null,
    }),
    tip: () => (tips.shown() ? { ...tips.shown(), held: tips.held() } : null),
    // Keep a camera on one person as they move. `around` turns the camera
    // about them, measured from the direction the head faces.
    follow(name, part = 'face', o = {}) {
      const entry = roster().find((q) => q[1] === name)
      if (!entry) return false
      const [right, drop, away, fov] = framing[part] || framing.face
      composition = {
        subject: true,
        track() {
          const q = sighted(entry[0], name)
          const k = q.height
          const a = atan2(q.facing[0], q.facing[2]) + (o.around || 0)
          const d = (o.distance || away) * k
          const aim = [q.eyes[0], q.eyes[1] + drop * k, q.eyes[2]]
          return {
            eye: [
              aim[0] + sin(a) * d + cos(a) * right * k,
              max(0.12, aim[1] + (o.rise || 0) * k),
              aim[2] + cos(a) * d - sin(a) * right * k,
            ],
            aim,
            fov: o.fov || fov,
          }
        },
      }
      return true
    },
    set(o) {
      if (o.period !== undefined) period = o.period
      if (o.weather !== undefined) weather = o.weather
      if (o.first !== undefined) first = o.first
      if (o.zoom !== undefined) boom = zoom = clamp(o.zoom, 1.62, 5.44)
      if (o.yaw !== undefined) yaw = o.yaw
      if (o.pitch !== undefined) pitch = o.pitch
      if (o.lite !== undefined) settings.set('picture.quality', o.lite ? 'light' : 'fine')
      if (o.hud !== undefined) {
        hidden = !o.hud
        document.body.classList.toggle('hide', hidden)
      }
    },
    view: () => ({ yaw, pitch, zoom, boom, first, lite, hidden, period, weather, mode, target: !!target }),
  }
}
requestAnimationFrame(render)

// Settings. Most take effect at once. A change to how figures are built
// reloads the page and returns Will to the same spot.
settings.on((key, value) => {
  if (key === 'picture.quality' || key === 'picture.scale') {
    lite = S.picture.quality === 'light'
    resize()
  }
  if (key === 'camera.distance') zoom = value
  if (key.startsWith('interface.')) dressMenus()
})
// The theme and text size of every panel.
function dressMenus() {
  document.body.dataset.theme = S.interface.theme
  document.body.classList.toggle('nohints', !S.interface.hints)
  document.documentElement.style.setProperty('--menu-scale', S.interface.textSize)
}
dressMenus()
const resumeKey = 'shakespeare-resume'
function applySettings(tab) {
  if (!settings.pending().length) return false
  remember()
  try {
    sessionStorage.setItem(
      resumeKey,
      JSON.stringify({
        walk: district?.id || 'bank',
        seed,
        at: [p.x, p.z, yaw, pitch],
        period,
        weather,
        first,
        zoom,
        tab,
      }),
    )
  } catch {
    // Without session storage the walk reopens at its usual start.
  }
  location.reload()
  return true
}
function menu(tab) {
  hidden = false
  document.body.classList.remove('hide')
  openSettings({
    display,
    close,
    say,
    panel: guide,
    tab,
    apply: applySettings,
    preview,
    scene: {
      now: () => ({ period, weather }),
      set(o) {
        if ('period' in o) period = o.period
        if ('weather' in o) weather = o.weather
      },
    },
  })
}
// Let the menu put the camera on Will while the player adjusts him.
function preview(part) {
  if (!part) {
    composition = null
    return
  }
  const [drop, away, lens] = part === 'face' ? [-0.01, 1.02, 27] : [-0.74, 3.5, 34]
  const from = yaw
  composition = {
    subject: true,
    menu: true,
    track() {
      will.root.updateWorldMatrix(true, true)
      const k = will.height
      const aim = will.head.localToWorld(vec(0, 0.075, 0.03)).toArray()
      const facing = vec(0, 0, 1).transformDirection(will.head.matrixWorld)
      const a = atan2(facing.x, facing.z) + (yaw - from)
      // Stand Will in the part of the screen the menu leaves clear: beside
      // it, or above it on a narrow screen and from further off.
      const { across, open } = clearing()
      const d = (away * k * (zoom / 3.93)) / open
      const half = Math.tan((lens * Math.PI) / 360) * d
      const shift = (0.5 - across) * 2 * half * (innerWidth / innerHeight)
      aim[0] += cos(a) * shift
      aim[1] += drop * k
      aim[2] -= sin(a) * shift
      const eye = [aim[0] + sin(a) * d, max(0.12, aim[1]), aim[2] + cos(a) * d]
      aim[1] -= (1 - open) * half
      return { eye, aim, fov: lens }
    },
  }
}
window.gameSettings = {
  ...settings,
  // Reload now if a figure setting is waiting. Returns false when nothing is.
  apply: () => applySettings(),
  open: (tab) => menu(tab),
}
try {
  const resume = JSON.parse(sessionStorage.getItem(resumeKey) || 'null')
  sessionStorage.removeItem(resumeKey)
  if (resume && resume.walk === (district?.id || 'bank') && resume.seed === seed) {
    ;({ period, weather, first, zoom } = resume)
    place(...resume.at)
    if (resume.tab) menu(resume.tab)
  }
} catch {
  // Nothing to resume.
}

const skies = ['Clear', 'River mist', 'Rain']
function saveNotes() {
  const url = URL.createObjectURL(
    new Blob([[locationNotes, goldNotes, conduitNotes, cathedralNotes, lodgingsNote].join('\n\n')], {
      type: 'text/markdown;charset=utf-8',
    }),
  )
  const a = document.createElement('a')
  a.href = url
  a.download = 'London-sources.md'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}
function record(item, object = false) {
  focus = object ? item : null
  display(
    object ? 'object' : 'evidence',
    district.recipe.name + ' &nbsp; · &nbsp; ' + (object ? item.name : 'October 1593'),
    item.title || item.subject,
    '<p>' +
      (item.detail || item.text) +
      '</p><div class="notes"><a href="' +
      item.url +
      '" target="_blank" rel="noopener noreferrer">' +
      (item.source || item.credit) +
      ' ↗</a></div>',
    object
      ? [['Return to the walk', close]]
      : [
          ['Download all location notes', saveNotes],
          ['Return to the walk', close],
        ],
  )
}
function atlas() {
  const entries = [
    ['bank', 'Bankside', '1', ['The Crow', 'Water stairs']],
    ...Object.entries(walks).map(([id, r], i) => [
      id,
      r.name,
      id === 'helen' ? 'J' : String((i + 7) % 10),
      r.shops.map((k) => shops[k]),
    ]),
  ]
  const seals = [
    'M1 24q7 -4 14 0t14 0t14 0M2 29q7 -4 14 0t14 0t14 0M5 15h32l-5 6H12ZM21 14V1L10 12h9m5 -8l7 8h-7',
    'M2 29V11l8 -8 8 8v18H2m0 -12h16M6 16v-4h7v4m-7 13v-8h7v8m5 -12l7 -8 8 8v12H17m6 -1v-9h5v9m7 0V6l2 -5 3 5v22M0 30h43',
    'M1 29h41M4 29V16h13v13m5 0V15h16v14m-18 -15L30 4l10 10ZM26 15v10m8 -10v10m-12 0h16M10 16V4M5 9l5 -7 5 7 -2 4H7z',
    'M1 30h41M4 29V6h3v3h4V6h4v23M7 16h4v-3H7zM15 18l15 -7 11 8 -26 -1m1 11h23V18m-18 2v6m6 -6v6m6 -6v6',
    'M1 29h40M6 29V16l9 -7 9 7v13m-20 -12h22m-15 12v-8h5v8m3 -8h2m10 7V15L27 9l3 -5 4 -2 5 3 3 5 -2 6 -6 2v10m-4 -19 4 5 4 -5',
    'M2 29h40M6 29V15L18 4l12 11v14M3 15 18 2l15 13M15 29V19q3-4 6 0v10m12 0V9l4-6 4 6v20M9 16h3v5H9zM24 16h3v5h-3z',
  ]
  const rows = entries
    .map(
      ([id, name, key, rooms], i) => `<div class="route ${(district?.id || 'bank') === id ? 'here' : ''}">
 <button data-id="${id}"><svg viewBox="0 0 44 33" aria-hidden="true"><path d="${seals[i]}"/></svg><span>${name}</span><kbd>${key}</kbd></button>
 <div>${rooms.map((s, j) => `<button data-id="${id}" data-room="${j}">${s}</button>`).join('')}</div></div>`,
    )
    .join('')
  function options(items, now, kind) {
    return items
      .map((s, i) => `<button aria-pressed="${i === now}" data-${kind}="${i}">${s}</button>`)
      .join('')
  }
  display(
    'atlas',
    'Travels &nbsp; · &nbsp; October 1593',
    'London <i>&amp;</i> environs',
    `<div class="routes">${rows}</div>
  <div class="edition"><button data-stop="west">Little Conduit</button><button data-stop="yard">Paul’s Cross</button><button data-stop="sermon">Cathedral</button></div>
  <div class="hours">${options([city ? 'Market morning' : 'Afternoon', 'Sundown', 'Moonlight'], period, 'hour')}</div>
  <div class="hours">${options(skies, weather, 'sky')}</div>
  <div class="edition"><label>Layout № <input id="planNo" type="number" required inputmode="numeric" min="1" max="999999" value="${seed}"></label><button id="changePlan">Vary the streets</button>${seed === 1593 ? '' : '<button id="restorePlan">Original</button>'}</div>
  ${city ? '<div class="edition"><button id="saveWalk">Save walk</button><button id="newWalk">New morning…</button></div>' : ''}
  <p class="fine">Choose a street or doorway. Each walk compresses distance. Landmarks stay fixed while houses and planting vary outside Bankside.</p>
  <div class="edition"><button id="entry">Historical notes ↗</button><button id="playhouse">The Rose ↗</button></div>`,
  )
  if (city) {
    $('saveWalk').onclick = () => {
      remember()
      close()
      say(warned ? 'Kept in this tab' : 'Walk saved in this browser')
    }
    $('newWalk').onclick = () =>
      display(
        'evidence',
        'October 1593',
        'Begin again',
        '<p>This restarts the walk for this layout. Your Commonplace Book, Almanack, plays and saved gestures remain.</p>',
        [
          [
            'Start a new morning',
            () => {
              period = weather = 0
              first = false
              visit('city', null, true)
              remember()
            },
          ],
          ['Keep walking', close],
        ],
      )
  }
  for (const el of guide.querySelectorAll('[data-stop]')) el.onclick = () => visit('city', el.dataset.stop)
  guide.querySelectorAll('[data-id]').forEach(
    (el) =>
      (el.onclick = () => {
        const { id, room } = el.dataset
        if (id === 'bank') reset(room === undefined ? 1 : +room + 2)
        else visit(id, walks[id].shops[room])
      }),
  )
  for (const button of guide.querySelectorAll('.hours button'))
    button.onclick = () => {
      if (button.dataset.hour !== undefined) period = Number(button.dataset.hour)
      else weather = Number(button.dataset.sky)
      close()
    }
  function vary(n) {
    seed = n
    visit(district?.id || 'city')
    say('Layout № ' + n + ' · ' + district.recipe.name)
  }
  const number = $('planNo')
  number.oninput = () => {
    $('changePlan').textContent = seed === number.valueAsNumber ? 'Vary the streets' : 'Use layout'
  }
  $('changePlan').onclick = () => {
    if (!number.reportValidity() || !number.value) return
    vary(seed === number.valueAsNumber ? ((seed * 101 + 137) % 999999) + 1 : number.valueAsNumber)
  }
  if ($('restorePlan')) $('restorePlan').onclick = () => vary(1593)
  $('entry').onclick = () => (district ? record(district.recipe) : sources())
  $('playhouse').onclick = toRose
}
writing = installWriting({
  THREE: T,
  scene,
  canvas: world,
  will,
  findTone,
  leave() {
    close()
    keys.clear()
    releaseStick()
    drag = null
  },
  walkTo(x, z, a) {
    if (ride) endRide()
    if (district?.id !== 'helen') visit('helen')
    place(x, z, a, -0.11)
  },
  period(value) {
    period = value
  },
  live: () => ({ district, p, mode, heard: bookOfCheap, city, seed }),
  fromHome: keptVoices,
  fromCity: () => readWalk(seed),
})
