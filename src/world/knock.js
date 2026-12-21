// A knock the player should feel: Will runs into a wall or a load, or comes
// down hard from a height. The view shakes for a moment and a gamepad or a
// phone buzzes. The town says when (town/index.js) and the camera does the
// shaking (game/camera.js).
//
// `level` is the player's setting, 0 to 1 (Settings, Camera). The view is
// only turned, never moved, so the camera stays where its walls allow.
export const knock = { shake: 0, level: 1 }

export function jolt(power) {
  const k = knock.level
  if (!k || !(power > 0.04)) return
  knock.shake = Math.min(1, Math.max(knock.shake, power * k))
  if (power * k > 0.2) buzz(Math.min(1, power * k))
}
function buzz(strength) {
  try {
    for (const pad of navigator.getGamepads?.() || [])
      pad?.vibrationActuator?.playEffect?.('dual-rumble', {
        duration: 80 + 140 * strength,
        strongMagnitude: strength,
        weakMagnitude: 0.5 * strength,
      })
    if (matchMedia('(pointer: coarse)').matches) navigator.vibrate?.(Math.round(14 + 34 * strength))
  } catch {
    // A browser may refuse to vibrate before the first tap. Nothing depends on it.
  }
}
// Call once a frame after the camera has been aimed. A hard knock dies
// away faster at first, so it is felt and gone in a third of a second.
export function shake(cam, t, dt) {
  const k = knock.shake * knock.shake
  knock.shake = Math.max(0, knock.shake - dt * (1.7 + 1.8 * knock.shake))
  if (k <= 0) return
  cam.rotateZ(0.03 * k * Math.sin(t * 37 + 0.6))
  cam.rotateX(0.022 * k * Math.sin(t * 49))
  cam.rotateY(0.016 * k * Math.sin(t * 43 + 1.3))
}
