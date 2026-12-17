// Will: his figure, where he may stand, how he walks outside the City and
// how he carries himself.
import { agility, actionPose } from '../play/agility.js'
import { makePerson } from '../players.js'
import { carriage, habits } from '../players/manner.js'
import { unpack, castFromLink } from '../people.js'
import { contact } from '../inn.js'
import { footfall } from '../sound.js'
import { G, PI, sin, cos, hypot, abs, min, max, clamp } from './session.js'
import { scene } from './stage.js'
import { regard, steady } from './camera.js'
import { roam } from './panels.js'
import { passenger } from '../places/bankside.js'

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

export const inRoom = () =>
  G.district
    ? !!G.district.roomAt(G.p.x, G.p.z)
    : G.p.x < -4 && G.p.x > -13 && G.p.z > 7.96 && G.p.z < 16.04
export function groundAt(x, z) {
  if (G.district) {
    const room = G.district.roomAt(x, z)
    return room ? (room.floor ?? 0.036) : 0.001
  }
  return z < 0 ? 0.063 : inRoom() ? 0.045 : 0.028
}
export function free(x, z, r) {
  if (G.district) {
    if (
      G.district.close
        ? x < -68.18 || x > 44.9 || z < -36.2 || z > 36.7
        : G.city
          ? x < -31.6 || x > 36 || z < -165 || z > 36.3
          : abs(x) > 37 || abs(z) > 36
    )
      return false
  } else {
    if (abs(x) > 33.55 || z > 34.4 || z < -7.69) return false
    if (z < 0.25 && min(abs(x), abs(x - 29)) > 1.17) return false
  }
  for (const b of G.blocks)
    if (b.high !== 'lintel' && x > b.x - r && x < b.X + r && z > b.z - r && z < b.Z + r) return false
  return true
}

export function place(x, z, a, tilt) {
  steady()
  roamMoves.reset()
  Object.assign(G.traveller, { vx: 0, vz: 0, angle: PI - a, speed: 0 })
  G.p.set(x, G.district ? groundAt(x, z) : 0.052, z)
  G.yaw = a
  G.pitch = tilt
  G.will.root.rotation.y = PI - a
  G.city?.warp(x, z, PI - a)
  G.district?.stream?.update(G.p, true)
  vx = vz = G.moving = 0
  G.boom = G.zoom
}

const held = (...codes) => (codes.some((c) => G.keys.has(c)) ? 1 : 0)
export function walk(dt) {
  const { city, p, traveller } = G
  if (city && city.world.period !== G.period) G.blocks = city.day(G.period)
  if (G.ride || G.mode) {
    traveller.vx = traveller.vz = 0
    city?.run(dt, { x: 0, z: 0 }, G.mode)
    vx = vz = G.moving = 0
    return
  }
  G.yaw += dt * 1.85 * (held('ArrowRight') - held('ArrowLeft'))
  G.pitch = clamp(G.pitch + dt * (held('PageDown') - held('PageUp')), -0.91, 1.07)
  const { yaw, stickX, stickY } = G
  const x = held('KeyD') - held('KeyA') + stickX,
    f = held('KeyW', 'ArrowUp') - held('KeyS', 'ArrowDown') + stickY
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
  const steps = Math.ceil(dt / 0.017)
  for (let i = 0; i < steps; i++)
    roamMoves.drive((x * cos(yaw) + f * sin(yaw)) * k, (x * sin(yaw) - f * cos(yaw)) * k, 10, dt / steps)
  vx = traveller.vx
  vz = traveller.vz
  let ox = p.x,
    oz = p.z
  const clear = (x, z) => {
    if (!free(x, z, 0.282)) return false
    for (const m of G.residents) {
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
  G.moving = hypot(p.x - ox, p.z - oz) / max(dt, 0.001)
  if (G.moving > 0.05) {
    G.inspecting = false
    G.will.root.rotation.y = traveller.angle
    roam()
  }
  traveller.speed = G.moving
  p.y = traveller.y + groundAt(p.x, p.z)
}

// Will's own pose outside the City: his step, his seat in the wherry, his
// habits and the lean of his walk, and his shadow.
export function pose(dt) {
  const { will, traveller, ride, mode, t, p, avatarShade } = G
  const side = will.update(t, dt, G.moving, ride ? 'sit' : 'idle', undefined, { look: regard() })
  if (side && !ride && !mode) footfall('step', traveller, side)
  if (ride) passenger()
  else if (!G.city) {
    habits(will, manner, dt, !!mode || G.moving > 0.09 || !!traveller.y)
    carriage(will, manner, dt, t, mode ? 0 : traveller.vx, mode ? 0 : traveller.vz, !traveller.y)
    actionPose(will, traveller)
  }
  avatarShade.visible = !ride
  avatarShade.position.set(p.x, p.y - traveller.y + 0.015, p.z)
  avatarShade.material.opacity = 0.9 / (1 + traveller.y * 2.5)
}
