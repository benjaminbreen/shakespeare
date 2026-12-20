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
import { G, $, PI, sin, cos, atan2, abs, min, max, clamp, damp, smoothstep, vec } from './session.js'
import { cam } from './stage.js'
import { inRoom } from './player.js'
import { cameraArm } from './camera-arm.js'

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
let focusPull = 0

// Forget the camera's easing when Will is set down somewhere new.
export function steady() {
  rail = sight = dip = duel = bladeView = bladeSide = 0
  closeTurn = closeLift = cornerView = 0
  closeSide = null
  earTurn = cameraLift = runView = overShoulder = 0
  previousFloor = undefined
  arm.reset()
  through = 0
  inside = null
  cramped = false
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
export function camera(dt) {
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
  focusPull = 0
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
    runView = damp(runView, ride || inRoom() ? 0 : clamp((G.moving - 2.4) / 2.65, 0, 1), 6, dt)
    const listening = G.thief.listening && !first ? min(1.05, cam.aspect * 0.91) : 0
    earTurn = damp(earTurn, 0.31 * listening, 4.8, dt)
    if (first) {
      arm.reset()
      overShoulder = 0
      through = 0
      cramped = false
      anchor.y += ride ? 1.16 : 1.64 * will.root.scale.y + (swimming ? 0 : min(1, G.moving / 1.5) * 0.023 * sin(13 * t))
      if (swimming) anchor.y = max(anchor.y, water + 0.15)
      cam.position.copy(anchor)
      direction.set(sin(yaw) * cos(pitch), -sin(pitch), -cos(yaw) * cos(pitch))
      cam.lookAt(direction.add(anchor))
      will.root.visible = false
    } else {
      anchor.y += inspecting ? 1.43 * will.root.scale.y : ride ? 1.33 : 1.32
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
      const subject = G.thief.subject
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
      const h = clamp(
        pitch + 0.079 * overShoulder + 0.1 * rail + dip + closeLift,
        -0.185,
        state.diving ? 0.41 : 1.03,
      )
      const desired = inspecting
        ? 1.55
        : ride
          ? 5.48
          : inRoom()
            ? min(2.81 + 0.64 * duel, zoom)
            : max(1.53, zoom - 0.42 * overShoulder + 0.76 * rail + 0.32 * duel - 1.25 * throughWindow)
      if (ride) {
        arm.reset()
        through = 0
        direction.set(-sin(orbit) * cos(h), sin(h), cos(orbit) * cos(h))
        G.boom = damp(G.boom, desired, 7, dt)
      } else {
        const swing = S.camera.walls === 'swing' && !inspecting
        G.boom = arm.follow(anchor, direction, orbit, h, desired, G.boom, dt, swing)
      }
      const boom = G.boom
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
      cam.lookAt(
        direction
          .multiplyScalar(-2)
          .add(cam.position)
          .addScaledVector(eye.set(cos(yaw), 0.26, sin(yaw)), -aimOffset),
      )
      // A wall can shorten the boom in one frame. Hide the body as
      // soon as the lens reaches the satchel, even mid-transition.
      will.root.visible = (eyes ? boom > 0.85 : !cramped) && near < 0.3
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
  const heading = mapDirection(...toAtlas(G.place.id, G.p.x, G.p.z), bearing(G.place.id, yaw))
  $('compass').setAttribute('transform', 'rotate(' + (-heading * 180) / PI + ')')
}
