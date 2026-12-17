// Where the camera stands each frame: behind Will, through his eyes, on a
// speaker, on an object, or wherever a script or the menu has fixed it.
import * as picture from '../finish.js'
import { S } from '../settings.js'
import { G, $, PI, sin, cos, atan2, abs, min, max, clamp, damp, smoothstep, vec } from './session.js'
import { cam } from './stage.js'
import { inRoom, groundAt, free } from './player.js'

const eye = vec(),
  anchor = vec(),
  direction = vec()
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
// 1 while the camera is on a speaker. The background then goes soft.
let focusPull = 0

// Forget the camera's easing when Will is set down somewhere new.
export function steady() {
  cameraLift = runView = overShoulder = 0
  swingYaw = swingLift = through = 0
  swungTo = null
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
export function walled(e) {
  const { p } = G
  return (
    (inRoom() && (e.y > groundAt(p.x, p.z) + 2.79 || e.y < groundAt(p.x, p.z) + 0.12)) ||
    (!G.district && e.y > 2.33 && abs(e.x + 4) < 0.43 && abs(e.z - 12) < 1.3) ||
    G.blocks.some(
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
export function camera(dt) {
  const { will, p, city, avatarShade, mode, focus, composition, ride, first, inspecting, yaw, pitch, zoom, t } =
    G
  picture.lens.amount = damp(picture.lens.amount, focusPull, 5, dt)
  focusPull = 0
  G.district?.close?.writer?.update(t, mode === 'object' && !!focus?.writing && !focus.paper)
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
    const state = city?.world.will || G.traveller
    const lift = ride ? 0 : state.y || 0
    const follow = state.motion?.climb ? 16 : 11
    cameraLift = damp(cameraLift, lift, follow, dt)
    if (!first) anchor.y += clamp(cameraLift - lift, -0.42, 0.34)
    runView = damp(runView, ride || inRoom() ? 0 : clamp((G.moving - 2.4) / 2.65, 0, 1), 6, dt)
    // Give the carried object its own space on screen. Centre the view
    // again if the player turns against a wall.
    overShoulder = damp(
      overShoulder,
      city?.props.held && !first ? Math.min(1.16, cam.aspect * 0.87) : 0,
      9,
      dt,
    )
    if (first) {
      anchor.y += ride ? 1.16 : 1.64 * will.root.scale.y + min(1, G.moving / 1.5) * 0.023 * sin(13 * t)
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
      G.boom = min(len, damp(G.boom, len, 7, dt))
      const boom = G.boom
      eye.copy(anchor).addScaledVector(direction, boom)
      if (!eyes) eye.y += 0.32 * clamp((1.28 - boom) / 0.52, 0, 1)
      cam.position.copy(eye)
      cam.position.y = max(0.17, cam.position.y)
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
  $('compass').setAttribute('transform', 'rotate(' + (((G.district?.recipe.north || 0) - yaw) * 180) / PI + ')')
}
