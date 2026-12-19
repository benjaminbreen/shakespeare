// Will: his figure, how he walks outside the City and how he carries
// himself. Where he may stand is up to the place he is in.
import { onDeck } from '../play/route.js'
import { agility, actionPose } from '../play/agility.js'
import { makePerson } from '../players.js'
import { carriage, habits } from '../players/manner.js'
import { unpack, castFromLink } from '../people.js'
import { contact } from '../inn.js'
import { footfall } from '../sound.js'
import { G, PI, sin, cos, hypot, max, clamp } from './session.js'
import { scene } from './stage.js'
import { regard, steady } from './camera.js'
import { roam } from './panels.js'

// A figure made in the Character Lab, or a whole company, arrives in the link.
export let fitting, wardrobe, roamMoves
let vx = 0,
  vz = 0
const manner = {}

export function townsperson(kind, slot) {
  return makePerson(
    kind,
    slot,
    wardrobe?.find((d) => d.slot === slot),
  )
}

export function startWill() {
  fitting = unpack(location.hash)
  wardrobe = castFromLink(location.hash)
  G.will = fitting ? makePerson(fitting.kind, fitting.slot, fitting, true) : townsperson('will', 36)
  G.p = G.will.root.position
}

// Will's contact shadow, and Will himself, join the scene.
export function shadeWill() {
  G.avatarShade = contact(scene, 0.99, 0.71)
  scene.add(G.will.root)
}

// Jumps, climbs and landings on the walks outside the City.
export function startPlayer() {
  roamMoves = agility(G.traveller, false, footfall, inRoom)
}

// Is Will under a roof.
export const inRoom = () => {
  const room = G.place.roomAt(G.p.x, G.p.z)
  return !!room && !room.outside
}

export function place(x, z, a, tilt, level, onFoot = false) {
  G.place.props?.warp()
  if (!onFoot) steady()
  roamMoves.reset()
  roamMoves.setCourse({ ...G.place.course, heading: () => G.yaw })
  G.traveller.diving = false
  Object.assign(G.traveller, { vx: 0, vz: 0, angle: PI - a, speed: 0 })
  G.p.set(x, G.place.setDown(x, z, level), z)
  G.yaw = a
  G.pitch = tilt
  G.will.root.rotation.y = PI - a
  G.city?.warp(x, z, PI - a)
  if (!onFoot) G.place.stream?.update(G.p, true)
  vx = vz = G.moving = 0
  if (!onFoot) G.boom = G.zoom
}

const held = (...codes) => (codes.some((c) => G.keys.has(c)) ? 1 : 0)
export function walk(dt) {
  const { city, p, traveller } = G
  if (city && city.world.period !== G.period) G.place.blocks = city.day(G.period)
  if (G.ride || G.mode) {
    traveller.vx = traveller.vz = 0
    city?.run(dt, { x: 0, z: 0 }, G.mode)
    vx = vz = G.moving = 0
    return
  }
  // Cross the sill before posing Will and framing the shot. Moving
  // during the prompt update left one empty frame in the street.
  const actor = city?.world.will || traveller
  const grip = actor.motion.grip
  if (grip?.kind === 'window' && grip.q === 1) {
    place(...grip.landing, 0.08)
    actor.y = 0.58
    p.y += actor.y
    actor.freeFeet = true
    Object.assign(actor.motion, { air: true, hang: 0.16, vy: -1.55, grace: 0, leap: 'drop' })
  }
  G.yaw += dt * 1.85 * (held('ArrowRight') - held('ArrowLeft'))
  G.pitch = clamp(G.pitch + dt * (held('PageDown') - held('PageUp')), -0.91, 1.07)
  const { yaw, stickX, stickY } = G
  const locked = G.place.heist?.locked || G.thief.busy
  const x = locked ? 0 : held('KeyD') - held('KeyA') + stickX,
    f = locked ? 0 : held('KeyW', 'ArrowUp') - held('KeyS', 'ArrowDown') + stickY
  const k =
    (G.writing?.field.crouching()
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
    city.run(dt, input, G.mode)
    G.moving = city.world.will.speed
    if (G.moving > 0.05) roam()
    return
  }
  traveller.handsBusy = !!G.props?.held
  traveller.carryingBarrel = G.props?.held === 'barrel'
  const steps = Math.ceil(dt / 0.017)
  const ox = p.x, oz = p.z
  const clear = (x, z) => {
    if (!G.place.free(x, z, 0.282, traveller.y)) return false
    for (const m of G.residents) {
      const v = m.root.position
      if (!m.path && Math.abs(v.y - p.y) < 1.8 && hypot(x - v.x, z - v.z) < 0.58) return false
    }
    return true
  }
  // Resolve horizontal contact on each gravity step, so fast descents
  // still meet the lip and a grip can take over either axis mid-frame.
  for (let i = 0; i < steps; i++) {
    const h = dt / steps
    traveller.x = p.x
    traveller.z = p.z
    roamMoves.drive((x * cos(yaw) + f * sin(yaw)) * k, (x * sin(yaw) - f * cos(yaw)) * k, 10, h)
    vx = traveller.vx
    vz = traveller.vz
    p.x = traveller.x
    p.z = traveller.z
    // Clear a lip that was just under the feet. Without this the wall
    // would catch the player's radius as soon as he started to fall.
    if (G.place.course && traveller.motion.air && !traveller.motion.grip && !traveller.diving) {
      for (const b of G.place.course.decks) {
        if (b.overhead || traveller.y >= b.top || !onDeck(b, p.x, p.z, 0.282)) continue
        const dx = p.x - b.x, dz = p.z - b.z
        if (Math.abs(dx) - b.w / 2 > Math.abs(dz) - b.d / 2)
          p.x = b.x + Math.sign(dx) * (b.w / 2 + 0.285)
        else p.z = b.z + Math.sign(dz) * (b.d / 2 + 0.285)
      }
    }
    if (vx && clear(p.x + vx * h, p.z)) p.x += vx * h
    if (vz && clear(p.x, p.z + vz * h)) p.z += vz * h
  }
  traveller.x = p.x
  traveller.z = p.z
  if (traveller.motion.grip) G.will.root.rotation.y = traveller.angle
  G.moving = hypot(p.x - ox, p.z - oz) / max(dt, 0.001)
  if (G.moving > 0.05) {
    G.inspecting = false
    G.will.root.rotation.y = traveller.angle
    roam()
  }
  traveller.speed = G.moving
  const floor = G.place.groundAt(p.x, p.z)
  if (G.district?.house) G.district.house.level = floor
  p.y = traveller.y + floor
}

// Will's own pose outside the City: his step, his seat on a ride, his
// habits and the lean of his walk, and his shadow.
export function pose(dt) {
  const { will, traveller, ride, mode, t, p, avatarShade } = G
  const side = will.update(t, dt, G.moving, ride ? 'sit' : 'idle', undefined, { look: regard(), ...G.thief.face })
  if (side && !ride && !mode && !traveller.motion.air) footfall('step', traveller, side)
  if (ride) ride.seat()
  else if (!G.city) {
    habits(will, manner, dt, !!mode || G.moving > 0.09 || !!traveller.y)
    carriage(will, manner, dt, t, mode ? 0 : traveller.vx, mode ? 0 : traveller.vz, !traveller.y)
    actionPose(will, traveller)
    if (!mode) G.place.props?.update(dt, p, traveller)
  }
  const deck = roamMoves.floor()
  avatarShade.visible = !ride && (!traveller.motion.grip || traveller.motion.grip.kind === 'roll')
  avatarShade.position.set(p.x, p.y - traveller.y + deck + 0.015, p.z)
  avatarShade.material.opacity = 0.9 / (1 + max(0, traveller.y - deck) * 2.5)
}
