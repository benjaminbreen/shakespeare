import { Object3D } from 'three'
import { toAtlas, bearing } from '../world/atlas.js'
import { direction as mapDirection } from '../world/geography.js'
// Where the camera stands each frame: behind Will, through his eyes, on a
// speaker, on an object, or wherever a script or the menu has fixed it.
import { heightAt } from '../world/ground.js'
import { water } from '../south/plan.js'
import { bridgeCeiling, waterOpen } from '../bridge/plan.js'
import { hullContact } from '../play/swimming.js'
import * as picture from '../finish.js'
import { S } from '../settings.js'
import { vantage } from '../world/vantage.js'
import { G, $, PI, sin, cos, atan2, hypot, abs, min, max, clamp, damp, smoothstep, vec } from './session.js'
import { cam } from './stage.js'
import { inRoom } from './player.js'
import { cameraArm } from './camera-arm.js'
import * as manners from './camera-styles.js'
import { keepInSight } from '../world/clear.js'
import { roomView, doll, lookIn, tilts, cut, forget } from './room-view.js'
import { knock, shake } from '../world/knock.js'
import { flightCamera, consumeFlightLanding } from './flight.js'

const lessMotion = matchMedia('(prefers-reduced-motion: reduce)')

const eye = vec(),
  anchor = vec(),
  vertical = vec(0, 1, 0),
  direction = vec()
let rail = 0,
  sight = 0,
  dip = 0,
  duel = 0,
  bladeSide = 0,
  bladeView = 0
let closeTurn = 0,
  closeLift = 0,
  closeSide = null,
  cornerView = 0
let cameraLift = 0,
  previousFloor,
  earTurn = 0,
  runView = 0,
  overShoulder = 0
let cramped = false,
  through = 0,
  inside = null
// 1 while the camera is on a speaker. The background then goes soft.
let focusPull = 0,
  // And how far the street behind is hushed, for listening.
  hushed = 0,
  // And how much light falls on what is in focus.
  lifted = 0
// The chosen style (camera-styles.js), eased so a change of style or of
// street moves the camera and does not cut: the tilt it adds, the multiple
// of the following distance, and the steepest it may look down. Null until
// the first frame, and after Will is set down somewhere new.
let styleTilt = null,
  styleBack = 1,
  styleTop = 1.03
// How far the camera has climbed into the survey over the rooftops, 0 to 1,
// and how much of that this frame used. A conversation or a fixed view uses
// none, and the camera is back over the roofs when it ends.
let aloft = 0,
  surveyed = 0
// The style that walks with Will: seconds it still waits after the player
// last turned the view, how far its own turning has come in, the turn it
// last left the view at, how open the street is, and where it looks ahead
// of him.
let hands = 0,
  company = 0,
  kept = null,
  open = 0.5
const ahead = vec()
// The view comes round to the way the player has turned it a moment after
// the turn, so a held key or a quick drag does not show as steps. The keys
// still steer by the turn itself. Null until the first frame, and after
// Will is set down somewhere new.
let swung = null
// The room the camera frames, and whether this frame walks with Will. A talk,
// a page and a staged view are cuts, and the walls come and go with them.
let shell = null,
  strolling = false,
  // Whether the camera looks down into that room, and the room he has just
  // left, whose walls stay away until the camera is clear of them.
  lookingDown = false,
  behindHim = null
// How far the camera has gone ahead of Will, the way he is going.
const led = vec(),
  onward = vec()
// A raised camera can find an awning or a hanging sign between it and Will.
// The walls it tests know nothing of these, so it looks at the picture: when
// Will has been covered for a moment it ducks under, and it stays down until
// he has walked on. `shy` is the walk it waits for, in metres, which grows
// when rising again only finds him covered once more.
const duck = { on: false, due: 0, count: 0, x: 0, z: 0, shy: 1.8, rose: -10, frame: -1 }
const chest = vec()
// For the checks: is the camera ducked, how open it finds the street, the
// way the view has come round to, and how far the camera leads Will.
export const cameraState = () => ({ indoors: lookingDown, ducked: duck.on, open, swung: swung ?? G.yaw, lead: [led.x, led.z] })

// Forget the camera's easing when Will is set down somewhere new.
export function steady() {
  rail = sight = dip = duel = bladeView = bladeSide = 0
  closeTurn = closeLift = cornerView = 0
  closeSide = null
  earTurn = cameraLift = runView = overShoulder = 0
  previousFloor = undefined
  arm.reset()
  forget()
  shell = behindHim = null
  lookingDown = false
  passage.for = 0
  through = 0
  inside = null
  cramped = false
  styleTilt = kept = null
  hands = company = 0
  Object.assign(duck, { on: false, count: 0, shy: 1.8 })
  ahead.set(0, 0, 0)
  led.set(0, 0, 0)
  swung = null
  street.reset()
}

const styleNow = () => manners.styleOf(S.camera.style)
// The wheel, a pinch or a key: nearer or farther. In the style from above,
// going on past the farthest zoom climbs over the rooftops.
export function zoomBy(delta) {
  manners.zoomBy(G, delta, !!styleNow().survey && !G.first && !lookingDown)
}
// The limits of the player's own tilt in the view on show.
export const tiltRange = () => (lookingDown && !G.first ? tilts : manners.tiltRange(styleNow(), G.first, G.reach))
// A new style starts from its own framing, with the player's tilt level and
// the camera on the ground. The eased tilt takes up the difference, so the
// camera moves there and does not jump.
export function restyle() {
  if (!G.first) {
    if (styleTilt !== null) styleTilt += G.pitch - manners.level
    G.pitch = manners.level
  }
  G.reach = 0
}

// Where the camera looks, as a turn and a tilt from the way Will faces.
// His head follows it. Past the shoulder there is nothing to look at, so
// the head comes back to the front.
export function regard() {
  const k = S.motion.headLook
  if (!k || G.mode || G.first || G.ride) return null
  const turn = atan2(sin(G.yaw), -cos(G.yaw)) - G.will.root.rotation.y
  const round = atan2(sin(turn), cos(turn))
  const reach = k * (1 - smoothstep(abs(round), 1.75, 2.5))
  return { yaw: clamp(round, -1.15, 1.15) * reach, pitch: clamp((0.12 - G.pitch) * 0.62, -0.42, 0.4) * reach }
}
const mobilePortrait = () => innerWidth < 680 && innerWidth < innerHeight
// True where a wall, lintel or ceiling would hide Will from the camera.
export function walled(e) {
  if (G.walker?.motion?.swim) {
    const ceiling = bridgeCeiling(e.x, e.z)
    if (ceiling != null) return e.y > ceiling - 0.13 || e.y < water + 0.14
    if (!waterOpen(e.x, e.z, 0.13) || hullContact(e.x, e.y, e.z)) return true
  }
  return G.place.walled(e, G.p) || !!G.town?.props.impacts.screened(e)
}
const arm = cameraArm(walled)
const spot = vec()
const street = manners.surroundings((x, y, z) => walled(spot.set(x, y, z)))
const wrap = (a) => atan2(sin(a), cos(a))

// In the style that walks with Will, turn the view towards the way he is
// going. Any turn the player makes takes over at once, and the camera waits
// a moment after it before it starts again.
function accompany(dt) {
  const actor = G.walker
  const turned = kept !== null && G.yaw !== kept
  const free =
    styleNow().steers && !lookingDown && !G.mode && !G.first && !G.ride && !G.composition && !G.inspecting && !G.thief.busy
  if (turned || G.drag || !free) {
    hands = 1.3
    company = 0
  } else hands = max(0, hands - dt)
  const motion = actor?.motion
  if (free && !hands && actor && !motion?.grip && !motion?.climb) {
    const speed = hypot(actor.vx || 0, actor.vz || 0)
    company = damp(company, speed > 0.3 ? 1 : 0, 2.6, dt)
    if (speed > 0.3)
      G.yaw += manners.turnRate(wrap(atan2(actor.vx, -actor.vz) - G.yaw), speed) * company * dt
  }
  kept = G.yaw
}

const feet = vec(),
  toe = vec()
// A ring on the ground under Will in the survey, where he is a few pixels
// tall. The notch shows the way he faces.
function mark() {
  const pin = $('mark')
  const show = surveyed > 0.3
  if (pin.hidden === show) pin.hidden = !show
  if (!show) return
  cam.updateMatrixWorld()
  // Aboard the wherry Will's own position is a place in the boat.
  const { root } = G.will
  root.getWorldDirection(toe).add(root.getWorldPosition(feet)).project(cam)
  feet.project(cam)
  const x = ((feet.x + 1) * innerWidth) / 2,
    y = ((1 - feet.y) * innerHeight) / 2
  const facing = atan2((toe.x - feet.x) * cam.aspect, toe.y - feet.y)
  pin.style.opacity = smoothstep(surveyed, 0.3, 0.55).toFixed(3)
  pin.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) rotate(' + facing.toFixed(3) + 'rad)'
}

// Move from the view as it is now to whatever comes next, over so many
// seconds, where a change of view would otherwise be a cut. When the new view
// looks at a point, keep the gaze moving towards that point rather than turning
// independently of the camera's path, so the subject stays framed as it nears.
// `him` keeps Will in the middle on the way, as it goes in and out of a room.
const passage = { t: 0, for: 0, at: vec(), turn: null, fov: 0, aim: null, startAim: vec(), him: false }
const glideAim = vec(),
  glideFrom = vec(),
  glideTo = vec()
const sighting = new Object3D()
export function glide(seconds, him = false) {
  if (lessMotion.matches) return
  passage.him = him
  passage.t = 0
  passage.for = seconds
  passage.at.copy(cam.position)
  if (passage.turn) passage.turn.copy(cam.quaternion)
  else passage.turn = cam.quaternion.clone()
  passage.fov = cam.fov
  passage.aim = null
}
function glided(dt) {
  if (!passage.for) return
  passage.t += dt
  const q = min(1, passage.t / passage.for)
  const k = q * q * q * (q * (q * 6 - 15) + 10)
  if (q === 1) passage.for = 0
  const comp = G.composition
  const hasAim = !!(comp?.aim && (!comp.lens || comp.lens.distance < 100))
  if (hasAim) glideAim.set(...comp.aim)
  if (passage.aim === null) {
    passage.aim = false
    if (hasAim) {
      glideFrom.set(0, 0, -1).applyQuaternion(passage.turn)
      glideTo.set(0, 0, -1).applyQuaternion(cam.quaternion)
      const rightY = abs(eye.set(1, 0, 0).applyQuaternion(passage.turn).y)
      const upY = eye.set(0, 1, 0).applyQuaternion(passage.turn).y
      const depth = eye.copy(glideAim).sub(passage.at).dot(glideFrom)
      const dist = glideAim.distanceTo(cam.position)
      if (rightY < 0.01 && upY > 0.1 && depth > 0.5 && dist > 0.2 && glideFrom.dot(glideTo) > -0.88) {
        // Keep clear of looking straight up or down midway.
        eye.copy(glideFrom).multiplyScalar(depth).addScaledVector(glideTo, dist)
        if (hypot(eye.x, eye.z) > 0.1 * eye.length()) {
          passage.startAim.copy(passage.at).addScaledVector(glideFrom, depth)
          passage.aim = true
        }
      }
    }
  }
  const endDist = hasAim && comp.lens ? cam.position.distanceTo(glideAim) : 0
  if (passage.him) {
    // An object looks along +z and a camera along -z, so it is turned to look
    // at him from the far side.
    sighting.position.lerpVectors(passage.at, cam.position, k)
    chest.set(G.p.x, G.p.y + 1.1, G.p.z)
    sighting.lookAt(eye.copy(sighting.position).multiplyScalar(2).sub(chest))
    sighting.quaternion.slerp(passage.turn, 1 - smoothstep(k, 0, 0.35))
    cam.quaternion.slerp(sighting.quaternion, 1 - smoothstep(k, 0.5, 1))
    cam.position.copy(sighting.position)
  } else {
    cam.position.lerp(passage.at, 1 - k)
    if (passage.aim && hasAim) {
      eye.lerpVectors(passage.startAim, glideAim, k)
      if (eye.distanceToSquared(cam.position) > 0.01) cam.lookAt(eye)
      else cam.quaternion.slerp(passage.turn, 1 - k)
    } else cam.quaternion.slerp(passage.turn, 1 - k)
  }
  cam.fov = passage.fov + (cam.fov - passage.fov) * k
  cam.updateProjectionMatrix()
  if (hasAim && comp.lens) picture.lens.distance = max(0.1, comp.lens.distance + cam.position.distanceTo(glideAim) - endDist)
}
export function camera(dt) {
  const landed = consumeFlightLanding()
  if (landed) {
    aloft = landed.aloft
    if (landed.glide > 0) glide(landed.glide, landed.him)
  }
  const flown = flightCamera()
  if (flown) {
    picture.lens.amount = damp(picture.lens.amount, 0, 5, dt)
    picture.lens.hush = damp(picture.lens.hush, 0, 4, dt)
    picture.lens.lift = damp(picture.lens.lift, 0, 4, dt)
    surveyed = vantage.amount
    // Begun indoors, the view from above and the room's lamps are let go.
    shell = behindHim = vantage.beside = null
    lookingDown = false
    strolling = false
    cut(null, cam.position, G.p, false, 0)
    knock.shake = 0
    const pin = $('mark')
    if (!pin.hidden) pin.hidden = true
    keepInSight(cam, null)
    const heading = mapDirection(...flown.atlasPoint, flown.bearing)
    const angle = Math.round((-heading * 180) / PI * 20) / 20
    if (angle !== lastCompass) {
      lastCompass = angle
      $('compass').setAttribute('transform', 'rotate(' + angle + ')')
    }
    return
  }
  accompany(dt)
  surveyed = 0
  cam.up.set(0, 1, 0)
  const walked = strolling && styleTilt !== null
  strolling = false
  frame(dt)
  // A view that glides in from the walk starts where the walk left off, which
  // may be outside the room.
  const gliding = passage.for > 0
  if (!strolling && !gliding) shell = behindHim = null
  const leaving = gliding && passage.t < passage.for * 0.6 ? behindHim : null
  glided(dt)
  // On its way back to him it may pass where he stands.
  if (gliding && !G.first && !G.ride && hypot(cam.position.x - G.p.x, cam.position.z - G.p.z) < 0.6 && cam.position.y < G.p.y + 2.1) G.will.root.visible = false
  vantage.beside = shell && lookingDown ? doll.at : null
  cut(shell || leaving, cam.position, G.p, strolling || gliding, walked || gliding ? dt : 0, lookingDown || gliding, !shell)
  // A hard knock shakes the view he walks in, not a talk, a page or a
  // staged scene. Anyone whose system asks for less motion gets none unless
  // they pick the gentle setting.
  const calm = S.camera.knocks === 'full' && lessMotion.matches
  knock.level = calm || S.camera.knocks === 'off' ? 0 : S.camera.knocks === 'gentle' ? 0.5 : 1
  if (G.mode || G.composition || surveyed) knock.shake = 0
  else shake(cam, G.t, dt)
  vantage.amount = surveyed
  // High up, a nearer front to the picture keeps far roofs from shimmering.
  const near = G.composition?.near || 0.044 + 0.9 * smoothstep(surveyed, 0.3, 0.8)
  if (abs(near - cam.near) > 0.0005) {
    cam.near = near
    cam.updateProjectionMatrix()
  }
  mark()
  // No leaf hides him, or whatever he is looking at.
  const shown = G.composition && !surveyed ? G.composition.aim : null
  if (shown) keepInSight(cam, inSight.set(...shown), Math.min(1, Math.max(0.08, inSight.distanceTo(cam.position) * 0.3)))
  else keepInSight(cam, surveyed || G.first || G.mode ? null : inSight.set(G.p.x, G.p.y + 1.1, G.p.z))
}
const inSight = vec()

function frame(dt) {
  const {
    will,
    p,
    city,
    avatarShade,
    mode,
    focus,
    composition,
    ride,
    first,
    inspecting,
    yaw,
    pitch,
    zoom,
    t,
  } = G
  picture.lens.amount = damp(picture.lens.amount, focusPull, 5, dt)
  picture.lens.hush = damp(picture.lens.hush, hushed, 4, dt)
  picture.lens.lift = damp(picture.lens.lift, lifted, 4, dt)
  focusPull = hushed = lifted = 0
  const aboveLeaf = !composition && mode === 'object' && focus?.writing && mobilePortrait()
  if (!aboveLeaf && cam.view?.enabled) cam.clearViewOffset()
  const peek = !mode && !composition && (G.place.household?.peek() || (!first && G.place.heist?.peek()))
  if (peek) {
    will.root.visible = avatarShade.visible = !!peek.subject
    cam.position.set(...peek.eye)
    cam.lookAt(...peek.aim)
    cam.fov = peek.fov + (peek.subject ? max(0, 1.23 - cam.aspect) * 28 : 0)
    cam.updateProjectionMatrix()
    return
  }
  if (composition) {
    if (composition.track) Object.assign(composition, composition.track())
    const { eye, aim, fov, lens } = composition
    if (lens) {
      picture.lens.distance = lens.distance
      focusPull = lens.open
      hushed = lens.hush
      lifted = lens.lift || 0
    }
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
    if (focus.hatch) {
      // Keep the eye inside the narrow opening even when the panel changes sides.
      if (mobilePortrait()) {
        cam.rotateY(0.137)
        cam.rotateX(-0.16)
      }
    } else if (!mobilePortrait()) cam.translateX(cam.position.distanceTo(vec(...focus.focus)) * 0.223)
    else if (focus.shop) cam.translateY(-0.249 * cam.position.distanceTo(vec(...focus.focus)))
    else if (focus.watch) {
      const gap = cam.position.distanceTo(vec(...focus.focus))
      cam.translateY(-0.19 * gap)
      if (focus.watch.business.kind === 'wine') cam.translateX(-0.085 * gap)
    }
  } else if (portrait) {
    // Stand back along the line from the speaker to Will and use a longer
    // lens. Stop short of any wall behind Will.
    const v = focus.root.position
    const a = atan2(p.x - v.x, p.z - v.z)
    const face = v.y + 1.5 * focus.root.scale.y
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
    if (G.rest) {
      const { x,z,a,f,bed,mix } = G.rest
      const head = bed && first ? .64 : 0
      anchor.x += (x-p.x-head*sin(a))*mix
      anchor.z += (z-p.z-head*cos(a))*mix
      const eye = f.y + (bed ? .29 : first ? 1.02 : .78)
      anchor.y += (eye-p.y-(first ? 1.64*will.root.scale.y : 1.32))*mix
    }
    const state = G.walker
    const swimming = !ride && state.motion?.swim
    const lift = ride ? 0 : state.y || 0
    // The root switches from quay-relative to surface-relative height at
    // the lip. Carry the lens smoothly across that change of origin.
    const floor = p.y - lift
    if (swimming && previousFloor != null) cameraLift += previousFloor - floor
    previousFloor = floor
    const follow = state.motion?.climb ? 16 : 11
    cameraLift = damp(cameraLift, lift, follow, dt)
    if (!first) anchor.y += clamp(cameraLift - lift, -0.42, 0.34)
    runView = damp(runView, ride || inRoom() ? 0 : clamp((G.moving - 3) / 3, 0, 1), 6, dt)
    const listening = G.thief.listening && !first ? min(1.05, cam.aspect * 0.91) : 0
    earTurn = damp(earTurn, 0.31 * listening, 4.8, dt)
    if (first) {
      arm.reset()
      overShoulder = 0
      swung = G.yaw
      led.set(0, 0, 0)
      through = 0
      cramped = false
      anchor.y += ride ? 1.16 : 1.64 * will.root.scale.y + (swimming ? 0 : min(1, G.moving / 1.5) * 0.023 * sin(13 * t))
      if (swimming) anchor.y = max(anchor.y, water + 0.15)
      cam.position.copy(anchor)
      direction.set(sin(yaw) * cos(pitch), -sin(pitch), -cos(yaw) * cos(pitch))
      cam.lookAt(direction.add(anchor))
      will.root.visible = false
    } else {
      // From here on `yaw` is the way the view has come round to, which
      // trails the turn the player has made by a twentieth of a second.
      strolling = true
      swung = swung === null ? G.yaw : swung + wrap(G.yaw - swung) * (1 - Math.exp(-23 * dt))
      const yaw = swung
      // The camera goes a little ahead of Will the way he is going, more
      // the faster he goes. He then has the street he is running into
      // before him, and he moves in the picture as he starts, stops and
      // turns.
      const afoot = !ride && !inspecting && !G.rest && !G.place.heist?.guard && !styleNow().steers && !state.motion?.grip && !state.motion?.climb
      const going = afoot ? hypot(state.vx || 0, state.vz || 0) : 0
      const share = going > 0.05 ? min(0.55, going * 0.095) / going : 0
      onward.set((state.vx || 0) * share, 0, (state.vz || 0) * share)
      led.lerp(onward, 1 - Math.exp(-dt * (state.motion?.air ? 6 : 10)))
      anchor.y += inspecting ? 1.43 * will.root.scale.y : ride ? 1.33 : 1.32
      // What is in the way shortens the lead itself, not only this frame's
      // use of it. When he slides along the wall that stopped him the lead
      // then grows again from nothing and the camera does not jump.
      const gone = led.length()
      if (gone > 0.004) {
        const clear = arm.reach(anchor, onward.copy(led).divideScalar(gone), gone)
        if (clear < gone) led.multiplyScalar(clear / gone)
        anchor.add(led)
      }
      // In the saddle (src/game/riding.js) the camera stands higher and
      // farther back, to take in the horse.
      const mounted = G.mount ? 1 : 0
      anchor.y += 0.2 * mounted
      if (swimming) anchor.y = max(anchor.y, water + 0.26)
      // Give a low target some space beside the body. During the swing
      // move to a three-quarter view so the rope stays clear of the lens.
      // Camera assistance never changes the axes used to steer.
      const guard = G.place.heist?.guard
      const grip = state.motion?.grip
      const bar = guard && (grip?.rope || grip?.fromSwing)
      const nearRope = guard && lift > 1.2 && abs(p.z - 0.8) < 5 && abs(p.x) < 2.5
      rail = damp(rail, bar ? 0.94 : nearRope ? 0.36 : 0, 4.1, dt)
      const fighting = guard && (guard.danger || guard.locked || guard.option === 'dive')
      duel = damp(duel, fighting ? 1 : 0, 6, dt)
      const high = guard && lift > 1.65 && p.z < -1.85
      const down = high ? (p.z < -5 ? 0.48 : 0.37) * max(0, cos(yaw)) : 0
      dip = damp(dip, down + 0.13 * duel, 6.4, dt)
      const verge = guard && !grip && !fighting && (!inRoom() || p.z < -11.5)
      sight = damp(sight, verge ? min(1.04, cam.aspect * 0.75) : 0, 6, dt)
      // When the two bodies line up, settle to one side of Will so
      // the watchman's hand stays visible through his wind-up.
      if (guard && duel > 0.01 && lift < 0.2 && !state.diving) {
        const v = guard.actor.root.position
        const across = (v.x - p.x) * cos(yaw) + (v.z - p.z) * sin(yaw)
        if (!bladeSide && abs(across) < 0.72)
          bladeSide = abs(p.x) > 2.4 ? Math.sign(p.x) * Math.sign(cos(yaw)) : across < 0 ? 1 : -1
      } else bladeSide = 0
      bladeView = damp(bladeView, bladeSide * duel * 0.79, 7.8, dt)
      // Look along Will's reaching arm. Pick a side once on approach
      // so a swaying belt cannot flip the camera during the lift.
      const subject = G.thief.subject || G.hands?.subject
      const close = subject && !grip && !fighting && !inspecting && !state.motion?.air
      if (close) {
        const dx = subject.x - p.x,
          dz = subject.z - p.z
        const across = dx * cos(yaw) + dz * sin(yaw)
        if (closeSide === null) {
          const front = dx * sin(yaw) - dz * cos(yaw)
          closeSide = abs(across) > 0.62 ? 0 : front * across > 0 ? -1 : 1
          if (closeSide && S.camera.walls === 'swing') {
            // A shelf behind one shoulder might force the camera back
            // in line with Will and hide the item. Try both sides first.
            const space = (side) => {
              const angle = yaw + side * 0.72
              const width = abs(dx * cos(angle) + dz * sin(angle))
              const up = clamp(pitch + 0.19, -0.185, 1.03)
              direction.set(-sin(angle) * cos(up), sin(up), cos(angle) * cos(up))
              for (let d = 0.14; d < 2.79; d += 0.18)
                if (walled(eye.copy(anchor).addScaledVector(direction, d))) return d + width
              return 2.79 + width
            }
            if (space(-closeSide) > space(closeSide) + 0.28) closeSide *= -1
          }
        }
      } else closeSide = null
      closeTurn = damp(closeTurn, (closeSide ?? 0) * 0.72, 5.3, dt)
      closeLift = damp(closeLift, close ? (subject.y < p.y + 0.44 ? 0.4 : 0.19) : 0, 5.3, dt)
      const around = grip && !grip.rope && ['corner', 'hang', 'mantle', 'lower', 'window'].includes(grip.kind)
      const wallTurn = PI - state.angle - yaw
      const sideAngle = atan2(sin(wallTurn), cos(wallTurn))
      cornerView = damp(
        cornerView,
        around && abs(sideAngle) < 2.56 ? clamp(sideAngle, -0.68, 0.68) : 0,
        5.6,
        dt,
      )
      const throughWindow = grip?.kind === 'window' ? smoothstep(grip.q, 0.15, 1) : 0
      const orbit = yaw - rail + bladeView + closeTurn + cornerView - earTurn + throughWindow * 0.15 * (grip?.side || 0)
      anchor.y -= 0.55 * closeLift
      if (guard) {
        const next = guard.actor.root.position
        // Keep the attacker in shot for the parry, even on the return walk.
        const dx = clamp(next.x - p.x, -1.6, 1.6) * 0.44 * duel + sight * cos(orbit)
        const dz = clamp(next.z - p.z, -1.6, 1.6) * 0.44 * duel + sight * sin(orbit)
        eye.copy(anchor)
        eye.x += dx
        eye.z += dz
        if (!walled(eye)) anchor.copy(eye)
        anchor.y -= 0.16 * duel + 0.09 * rail
      }
      // Leave space for a carried object, but slide the shoulder back
      // towards Will as a wall approaches. Avoid switching sides at once.
      const shoulder = G.props?.held ? min(1.16, cam.aspect * 0.87) : listening
      if (shoulder || overShoulder > 0.002) {
        direction.set(cos(yaw), 0, sin(yaw))
        const space = arm.reach(anchor, direction, max(shoulder, overShoulder))
        overShoulder = min(space, damp(overShoulder, shoulder, G.props?.held ? 9 : 4.8, dt))
        anchor.addScaledVector(direction, overShoulder)
      } else overShoulder = 0
      // What the chosen style asks for where Will stands. The style that
      // walks with him reads the street: low and close in a lane, higher
      // and farther back where there is room.
      const style = styleNow(),
        roofed = inRoom()
      let wantTilt = style.tilt,
        wantBack = style.back
      if (style.steers && !ride && !roofed) {
        const found = street.measure(p.x, p.y + 1.3, p.z)
        if (found !== null) open = found
        ;({ tilt: wantTilt, back: wantBack } = manners.guidedFraming(open))
      }
      if (inspecting) {
        wantTilt = 0
        wantBack = 1
      } else if (roofed) wantTilt *= 0.4
      // Is Will covered from up here. Ask a few times a second: each
      // answer is read back from the picture.
      const raised = wantTilt > 0.16 && !ride && !roofed && !inspecting && !G.reach && !aloft
      if (!raised) duck.on = false
      else if (duck.on) {
        if (hypot(p.x - duck.x, p.z - duck.z) > duck.shy) {
          duck.on = false
          duck.count = 0
          duck.rose = t
        }
      } else if (t >= duck.due && picture.drawn !== duck.frame) {
        // Only a frame drawn since the last answer says anything new.
        duck.frame = picture.drawn
        duck.due = t + 0.12
        chest.set(p.x, p.y + 1.2 * will.root.scale.y, p.z)
        duck.count = will.root.visible && picture.coveredAt(chest, 0.9) ? duck.count + 1 : 0
        // At a run a string of pennants passes in a moment. Wait longer.
        if (duck.count >= (G.moving > 3 ? 5 : 3)) {
          duck.shy = t - duck.rose < 4 ? min(10, duck.shy * 2) : 1.8
          Object.assign(duck, { on: true, x: p.x, z: p.z })
        }
      }
      if (duck.on) {
        wantTilt = min(wantTilt, 0.1)
        wantBack = min(wantBack, 1)
      }
      const fresh = styleTilt === null
      if (fresh) {
        styleTilt = wantTilt
        styleBack = wantBack
        styleTop = style.top
      } else {
        const k = style.steers ? 1.5 : 3.2
        styleTilt = damp(styleTilt, wantTilt, k, dt)
        styleBack = damp(styleBack, wantBack, k, dt)
        styleTop = damp(styleTop, style.top, 3.2, dt)
      }
      // Under a roof the room itself decides the distance, and the walls the
      // camera passes are left out. A doorway keeps the room he came from, and
      // a ladder between floors shows the one below and then the one above.
      const climb = state.motion?.climb
      const housed = roomView.on && roofed && !ride && !guard && !state.motion?.grip && (!climb || climb.storey)
      const found = housed ? G.place.shell?.(p) : null
      if (shell) behindHim = shell
      if (found !== undefined || !housed) shell = found || null
      // Into a room and out of it the camera swings over and does not cut.
      const dolled = !!shell && !inspecting
      if (dolled !== lookingDown && !fresh && dt > 0) glide(0.75, true)
      lookingDown = dolled
      const h = clamp(
        pitch + styleTilt + 0.079 * overShoulder + 0.1 * rail + dip + closeLift,
        -0.185,
        state.diving ? 0.41 : styleTop,
      )
      const desired = inspecting
        ? 1.55
        : ride
          ? 5.48 * styleBack
          : roofed
            ? min(2.81 + 0.64 * duel, zoom)
            : max(1.53 + 1.6 * mounted, zoom * styleBack * (1 + 0.4 * mounted) - 0.42 * overShoulder + 0.76 * rail + 0.32 * duel - 1.25 * throughWindow)
      if (dolled) {
        // The view he comes back to at the door.
        G.boom = desired
        arm.reset()
        through = 0
        direction.set(0, 0, -1)
      } else if (ride || shell) {
        arm.reset()
        through = 0
        direction.set(-sin(orbit) * cos(h), sin(h), cos(orbit) * cos(h))
        G.boom = damp(G.boom, desired, shell ? 5 : 7, dt)
      } else {
        const swing = (S.camera.walls === 'swing' || !!style.steers) && !inspecting
        G.boom = arm.follow(anchor, direction, orbit, h, desired, G.boom, dt, swing)
      }
      const boom = G.boom
      // Where the camera stands from the point it follows: how far behind,
      // how far above, and on what bearing. The survey starts from here.
      const behind = hypot(direction.x, direction.z) * boom,
        over = direction.y * boom,
        bearing = atan2(-direction.x, direction.z)
      const eyes = S.camera.closeUp === 'eyes' && !ride && !inspecting
      // Use a little more space to show Will again than to hide him.
      // Brushing a corner should never flick his body on and off.
      const least = min(desired - 0.22, max(0.85, S.camera.minimum * (inRoom() ? 0.8 : 1)))
      cramped = !ride && boom < least + (cramped ? 0.16 : 0)
      through = damp(through, eyes && cramped ? 1 : 0, 8, dt)
      eye.copy(anchor).addScaledVector(direction, boom)
      if (!eyes) {
        const up = 0.28 * (1 - smoothstep(boom, 0.63, 1.55))
        if (up) eye.y += arm.reach(eye, vertical, up)
      }
      cam.position.copy(eye)
      // Never under the ground, on the level or on a slope.
      const overWater = swimming && G.place.swimmable?.(cam.position.x, cam.position.z, true)
      cam.position.y = max(0.17 + (overWater ? water : G.place.entries?.upper?.y ?? heightAt(cam.position.x, cam.position.z)), cam.position.y)
      const near = smoothstep(through, 0, 1)
      if (near > 0.001) {
        // Travel along the line of sight to Will's eyes.
        eye.copy(p)
        eye.y += 1.64 * will.root.scale.y
        if (swimming) eye.y = max(eye.y, water + 0.15)
        cam.position.lerp(eye, near)
        direction.lerp(eye.set(-sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch)), near).normalize()
      }
      const aimOffset = (overShoulder * 0.201 + sight * 0.23) * (1 - near)
      // The style that walks with Will looks a little ahead of him and
      // above him, so more of the street he is walking into is in the
      // picture and he stands in its lower half.
      const leading = style.steers && !ride && !inspecting && !guard
      const pace = leading ? hypot(state.vx || 0, state.vz || 0) : 0
      const lead = pace > 0.2 ? min(0.2, 0.85 / pace) : 0
      eye.set((state.vx || 0) * lead, leading ? (roofed ? 0.14 : 0.3) : 0, (state.vz || 0) * lead)
      ahead.x = damp(ahead.x, eye.x, 2.4, dt)
      ahead.y = damp(ahead.y, eye.y, 2.4, dt)
      ahead.z = damp(ahead.z, eye.z, 2.4, dt)
      cam.lookAt(
        direction
          .multiplyScalar(-2)
          .add(cam.position)
          .addScaledVector(eye.set(cos(yaw), 0.26, sin(yaw)), -aimOffset)
          .addScaledVector(ahead, (2 / max(1, boom)) * (1 - near)),
      )
      // A wall can shorten the boom in one frame. Hide the body as
      // soon as the lens reaches the satchel, even mid-transition.
      will.root.visible = (eyes ? boom > 0.85 : !cramped) && near < 0.3
      // Down into the room from outside it.
      if (dolled) {
        const view = lookIn(shell, p, yaw, pitch, zoom, S.camera.fov, cam.aspect, fresh ? 0 : dt)
        const level = cos(view.slope) * view.boom
        cam.position.set(view.at.x - sin(yaw) * level, view.at.y + sin(view.slope) * view.boom, view.at.z + cos(yaw) * level)
        cam.lookAt(view.at)
        will.root.visible = true
      }
      // The survey. Past the farthest zoom the camera comes in over
      // Will's head, climbs clear of the roofs and looks down on the
      // streets. Under a roof it comes back down to him.
      const reach = style.survey && !roofed && !inspecting && !state.diving ? G.reach : 0
      aloft = damp(aloft, reach, 4.6, dt)
      if (!reach && aloft < 0.0005) aloft = 0
      if (aloft) {
        surveyed = aloft
        const a = manners.aerial(aloft, behind, over, pitch)
        cam.position.set(anchor.x - sin(bearing) * a.out, anchor.y + a.up, anchor.z + cos(bearing) * a.out)
        // Straight down has no sky to keep upright by. The way ahead takes its place.
        cam.up.set(sin(bearing) * a.level, 1 - a.level, -cos(bearing) * a.level).normalize()
        cam.lookAt(anchor)
        if (aloft > 0.12) will.root.visible = true
        vantage.x = anchor.x
        vantage.y = anchor.y
        vantage.z = anchor.z
      }
    }
  }
  const wide = S.camera.fov
  // Crossing a threshold changes the room in one step. Let the lens
  // widen or narrow gradually while the camera follows Will through.
  const room = inRoom() ? 1 : 0
  inside = inside === null ? room : damp(inside, room, 7, dt)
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
              : wide + 9 * inside
  if (!portrait && mode !== 'object' && !first) fov += (wide + 15 - fov) * smoothstep(through, 0, 1)
  if (!mode && !inspecting && S.camera.runWiden) fov += runView * (first ? 3.4 : 5.5)
  // A longer lens over the rooftops keeps the houses at the edge of the
  // picture from leaning outward.
  if (surveyed) fov += (40 - fov) * smoothstep(surveyed, 0.25, 0.85)
  fov += max(0, 1.23 - cam.aspect) * 19
  if (strolling && lookingDown) fov = doll.fov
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
  const heading = mapDirection(...toAtlas(G.place.id, G.p.x, G.p.z), bearing(G.place.id, yaw))
  const angle = Math.round((-heading * 180) / PI * 20) / 20
  if (angle !== lastCompass) {
    lastCompass = angle
    $('compass').setAttribute('transform', 'rotate(' + angle + ')')
  }
}
let lastCompass = NaN
