import { vitality } from '../world/vitality.js'
// Will: his figure, where he is put down, and how the keys steer him.
// The town of the place he is in (src/town/) walks, climbs and poses him,
// the same in every place. A ride takes him out of it and seats him.
import { makePerson, personSteps } from '../players.js'
import { unpack, castFromLink } from '../people.js'
import { hang } from '../players/satchel.js'
import { soak } from '../players/wet.js'
import { contact } from '../inn.js'
import { G, PI, sin, cos, hypot, min, max, clamp, vec } from './session.js'
import { scene } from './stage.js'
import { regard, steady, tiltRange } from './camera.js'
import { roam } from './panels.js'
import { ride as rideHorse, seat as seatRider, unseat } from './riding.js'

// A figure made in the Character Lab, or a whole company, arrives in the link.
export let fitting, wardrobe

export function townsperson(kind, slot) {
  return makePerson(
    kind,
    slot,
    wardrobe?.find((d) => d.slot === slot),
  )
}

export function* startWill() {
  fitting = unpack(location.hash)
  wardrobe = castFromLink(location.hash)
  G.will = fitting
    ? yield* personSteps(fitting.kind, fitting.slot, fitting, true)
    : yield* personSteps('will', 36, wardrobe?.find((d) => d.slot === 36))
  G.p = G.will.root.position
}

// Will's contact shadow, and Will himself, join the scene.
export function shadeWill() {
  G.avatarShade = contact(scene, 0.99, 0.71)
  scene.add(G.will.root)
}

// Is Will under a roof.
export const inRoom = () => {
  const upper = G.place.entries?.upper
  if (upper) return !upper.outside
  const room = G.place.roomAt(G.p.x, G.p.z)
  return !!room && !room.outside
}

export function place(x, z, a, tilt, level, onFoot = false) {
  // Any warp of Will takes him out of the saddle first.
  unseat()
  if (G.rest) G.rest = G.will.restPose = null
  if (!onFoot) steady()
  // Setting down also tells a house which floor Will is on.
  G.place.setDown(x, z, level)
  G.town.warp(x, z, PI - a)
  G.walker.diving = false
  G.yaw = a
  G.pitch = tilt
  G.will.root.rotation.y = PI - a
  // A game still opening builds the view in parts afterwards (travel.js).
  if (!onFoot && !G.arriving) G.place.stream?.update(G.p, true)
  G.moving = 0
  if (!onFoot) G.boom = G.zoom
}

const held = (...codes) => (codes.some((c) => G.keys.has(c)) ? 1 : 0)
const afloat = vec()
export function walk(dt) {
  const { town, p } = G
  if (town.world.period !== G.period) town.day(G.period)
  // On a hired horse the horse carries him (src/game/riding.js). A talk or
  // the wherry puts him down first.
  if (G.mount) {
    if (G.ride || G.mode === 'speech') unseat()
    else return rideHorse(dt, held)
  }
  // Aboard, Will is out of the town. It goes on as seen from the boat.
  if (G.ride) {
    town.apart(dt, G.will.root.getWorldPosition(afloat))
    G.moving = 0
    return
  }
  if (G.mode) {
    // A talk slows the street and does not stop it, unless someone is after
    // Will: they do not gain on him while he reads.
    town.run(dt, { x: 0, z: 0, pace: G.trouble?.status ? 0 : 0.55 }, G.mode)
    G.moving = 0
    return
  }
  // Cross the sill before posing Will and framing the shot. Moving
  // during the prompt update left one empty frame in the street.
  const actor = G.walker
  const grip = actor.motion.grip
  if (grip?.kind === 'window' && grip.q === 1) {
    place(...grip.landing, 0.08)
    actor.y = 0.58
    p.y += actor.y
    actor.freeFeet = true
    Object.assign(actor.motion, { air: true, hang: 0.16, vy: -1.55, grace: 0, leap: 'drop' })
  }
  G.yaw += dt * 2.4 * (held('ArrowRight') - held('ArrowLeft'))
  // The keys tilt the view, and the tilt is held to what the view on show allows.
  const [low, high] = tiltRange()
  G.pitch = clamp(G.pitch + dt * (held('PageDown') - held('PageUp')), max(low, -0.91), min(high, 1.07))
  const { yaw, stickX, stickY } = G
  const locked = G.sense || G.place.heist?.locked || G.thief.busy || G.rest || vitality.down || (G.hands?.hidden && !G.hands.busy)
  const x = locked ? 0 : held('KeyD') - held('KeyA') + stickX,
    f = locked ? 0 : held('KeyW', 'ArrowUp') - held('KeyS', 'ArrowDown') + stickY
  // His paces, in metres a second: stooping at the desk's errands, a run,
  // indoors, and out of doors a brisk walk that passes everyone in the
  // street.
  const k =
    (G.writing?.field.crouching()
      ? 1.06
      : held('ShiftLeft', 'ShiftRight') || hypot(stickX, stickY) > 0.94
        ? 6.3
        : inRoom()
          ? 1.66
          : 2.8) / max(1, hypot(x, f))
  const input = { x: (x * cos(yaw) + f * sin(yaw)) * k, z: (x * sin(yaw) - f * cos(yaw)) * k, time: G.t, rain: G.weather === 2 }
  // Sent over to something by a click (src/hands), until he is steered away.
  if (!locked) Object.assign(input, G.hands?.steer(!!(x || f), dt))
  // The town poses Will from his own record, so the look goes there.
  const view = regard(),
    ease = 1 - Math.exp(-6 * dt)
  actor.look = (actor.look || 0) + ((view?.yaw || 0) - (actor.look || 0)) * ease
  actor.tilt = view?.pitch || 0
  town.run(dt, input, G.mode)
  G.moving = actor.speed
  // A house keeps the floor Will is on, upstairs or down.
  if (G.district?.house) G.district.house.level = G.place.groundAt(p.x, p.z)
  if (G.moving > 0.05) {
    G.inspecting = false
    roam()
  }
}

// Will seated on a ride: in the wherry, his feet on the boards.
export function pose(dt) {
  const { will, ride, t, avatarShade } = G
  if (G.mount) seatRider(dt)
  // He goes on drying, or getting rained on, in the saddle and the boat.
  if ((G.mount || ride) && (will.wet || G.weather === 2)) soak(will, dt, { rain: G.weather === 2 ? 1 : 0 })
  if (!ride) return
  will.update(t, dt, 0, 'sit', undefined, { look: regard(), ...G.thief.face })
  ride.seat()
  hang(will, dt)
  avatarShade.visible = false
}
