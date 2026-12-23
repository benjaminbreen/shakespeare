import { MathUtils } from 'three'
import { aimShoe } from '../../players/footing.js'

const { sin, cos, abs, min } = Math
const { smoothstep } = MathUtils

const timing = {
  speak: 2.35, aside: 2.35, double: 2.04, bow: 1.79, angry: 1.82, shrug: 1.58, stumble: 1.71,
  song: 3, entrance: 3, dance: 3,
}

// A call can interrupt a previous one. Give the outgoing player a short
// release, including their jaw and gaze, while the other takes the line.
export function call(index, gesture, seconds, now, pulse = 0.24) {
  if (!Object.hasOwn(timing, gesture)) return null
  const span = Number.isFinite(seconds) ? Math.max(0.45, seconds) : timing[gesture]
  return { index, gesture, start: now, span, release: Infinity, pulse }
}

function beats(now, cue, role, b) {
  const { start, release, span, index, gesture } = cue
  const age = now - start
  const t = (age * timing[gesture]) / span
  const weight = 1 - smoothstep(now - release, 0, 0.21)
  const pulse = (a, b, c, d) => weight * (smoothstep(t, a, b) - smoothstep(t, c, d))
  const speech = pulse(0, 0.15, timing[gesture] - 0.32, timing[gesture])
  if (role !== index) {
    // An aside is not for the other player, who looks at something else.
    if (gesture === 'aside') return void (b.glance += 0.5 * pulse(0.3, 0.7, 1.7, 2.2))
    b.listen += pulse(0.02, 0.38, timing[gesture] - 0.27, timing[gesture])
    if (gesture === 'angry' || gesture === 'stumble') b.surprise += 0.42 * pulse(0.18, 0.49, 0.74, 1.29)
    if (gesture === 'double') b.smirk += pulse(0.17, 0.47, 1.25, 1.98)
    return
  }
  if (gesture === 'speak') {
    // First player addresses the other, second player can turn to
    // confide in the audience before letting the other hear the joke.
    b.talk += speech * (0.23 + 0.76 * abs(sin(age * 12.43) * cos(4.49 * age)))
    b.accent += pulse(0.42, 0.58, 0.73, 0.95) + pulse(1.17, 1.33, 1.46, 1.67)
    if (index === 0) b.command += speech
    else {
      b.answer += speech
      b.aside += pulse(0.42, 0.8, 1.03, 1.38)
      b.smirk += pulse(1.27, 1.66, 1.92, 2.33)
      b.turn += 0.43 * pulse(1.32, 1.66, 1.85, 2.19)
    }
  }
  if (gesture === 'aside') {
    // Out to the yard, held there, and back to the other player at the end.
    b.talk += speech * (0.2 + 0.7 * abs(sin(age * 11.2) * cos(4.1 * age)))
    b.aside += pulse(0.02, 0.36, 1.86, 2.3)
    b.smirk += 0.7 * pulse(1.1, 1.5, 1.9, 2.3)
    b.accent += 0.6 * pulse(0.7, 0.86, 1, 1.24)
  }
  if (gesture === 'song') {
    const beat = age / cue.pulse
    b.talk += speech * (0.54 + 0.36 * sin(6.28 * beat))
    b.accent += speech * (0.47 + 0.32 * cos(Math.PI * beat))
    b.aside += 0.74 * speech
    b.salute += speech * (0.6 + 0.37 * cos(0.78 * beat))
    b.answer += 0.54 * speech
  }
  if (gesture === 'entrance') {
    // Three paces from the wing to the player's mark, then a salute.
    b.approach += weight * (1 - min(1, age / 1.32))
    b.pace += weight * 1.22 * (1 - smoothstep(age, 1.12, 1.4))
    b.phase = age * Math.PI / 0.44
    b.salute += pulse(1.6, 2, 2.42, 2.95)
    b.bow += 0.48 * pulse(1.68, 2.08, 2.38, 2.94)
  }
  if (gesture === 'dance') {
    const beat = age / (cue.pulse * (cue.pulse < 0.18 ? 3 : 2))
    b.dance += speech * sin(Math.PI * beat)
    b.arms += speech * (0.45 + 0.16 * cos(Math.PI * beat))
    b.smirk += 0.72 * speech
    b.turn += 0.95 * b.dance
  }
  if (gesture === 'double') {
    // Eyes lead the first turn. The second time the body rocks back,
    // the hands open and he holds the audience's gaze for a breath.
    b.recoil += pulse(0.02, 0.24, 0.34, 0.63)
    b.turn += pulse(0.15, 0.43, 0.56, 0.79)
    b.glance += pulse(0.09, 0.32, 0.52, 0.76)
    b.jolt += pulse(0.63, 0.86, 0.94, 1.22)
    b.hold += pulse(0.77, 1.06, 1.48, 2.04)
    b.blink += pulse(0.23, 0.28, 0.31, 0.38) + pulse(1.55, 1.61, 1.65, 1.76)
  }
  if (gesture === 'bow') {
    b.bow += pulse(0.08, 0.71, 0.99, 1.76)
    b.salute += pulse(0.01, 0.39, 1.21, 1.79)
  }
  if (gesture === 'angry') {
    b.anger += speech
    b.strike += pulse(0.29, 0.47, 0.53, 0.8) + 0.8 * pulse(0.84, 1.02, 1.17, 1.51)
    b.talk += speech * (0.43 + 0.7 * abs(sin(age * 9.5) * cos(age * 6.4)))
  }
  if (gesture === 'shrug') {
    b.shrug += pulse(0.08, 0.52, 0.98, 1.58)
    b.smirk += pulse(0.05, 0.32, 0.7, 1.4)
  }
  if (gesture === 'stumble') {
    b.fall += pulse(0.01, 0.31, 0.39, 0.91)
    b.catch += pulse(0.39, 0.71, 0.77, 1.29)
    b.arms += pulse(0.07, 0.32, 0.73, 1.61)
    b.recoil += 0.22 * pulse(0.81, 1.18, 1.29, 1.68)
    b.blink += pulse(0.19, 0.24, 0.28, 0.37)
  }
}

export function animate(player, role, other, events, time, dt, sheet) {
  const { actor, style } = player
  const { spine, head, limbs, hips } = actor
  const sign = role === 0 ? -1 : 1
  const b = {
    approach: 0,
    pace: 0,
    phase: 0,
    dance: 0,
    talk: 0,
    listen: 0,
    smirk: 0,
    accent: 0,
    command: 0,
    answer: 0,
    aside: 0,
    recoil: 0,
    turn: 0,
    glance: 0,
    jolt: 0,
    hold: 0,
    blink: 0,
    surprise: 0,
    bow: 0,
    salute: 0,
    anger: 0,
    strike: 0,
    shrug: 0,
    fall: 0,
    catch: 0,
    arms: 0,
  }
  for (const cue of events) beats(time, cue, role, b)
  const startle = style * (b.surprise + 0.9 * b.recoil + 0.48 * b.jolt + 0.84 * b.hold)
  const tilt = (actor.height - other.actor.height) * 1.38
  const lift = style * (b.answer + 0.63 * b.shrug)
  const presenting = role === 1 && sheet.mesh.visible
  const emphasis = style * (b.command + b.anger)
  const sweep = style * (b.strike + 0.87 * b.arms)

  actor.root.position.x += sign * 1.18 * b.approach
  actor.root.position.z -= 1.05 * b.approach
  actor.update(time, dt, b.pace, 'idle', b.phase, {
    reacting: true,
    blink: min(1, b.blink),
    gaze: sign * (0.53 - 1.13 * b.glance - 0.93 * b.aside - 0.42 * b.smirk),
    jaw: min(1.53, b.talk + startle * 1.36 + b.arms * 0.6),
    smile:
      (role ? 0.17 : -0.12) +
      0.93 * b.smirk +
      0.41 * b.answer -
      0.35 * b.command -
      0.61 * b.anger -
      0.48 * startle,
    brow:
      -1.83 * b.command +
      3.3 * startle +
      0.57 * b.listen +
      0.87 * b.shrug -
      1.34 * b.aside +
      1.92 * b.smirk -
      2.34 * b.anger +
      2 * b.fall,
  })
  const dip = 0.141 * b.fall + 0.07 * b.catch + 0.032 * b.bow + 0.043 * abs(b.dance)
  if (dip) {
    // Keep the supporting sole on the boards as the other foot lifts.
    hips.position.y -= dip
    hips.position.x += sign * (0.071 * b.fall - 0.09 * b.catch) - 0.073 * b.dance
    if (actor.gown) {
      actor.gown.scale.y = 1 - dip / actor.hip
      actor.gown.scale.z += dip * 2
      actor.gown.position.z += dip * 0.85
    }
    for (const { thigh, knee, ankle, restX, restZ, toeOut, d } of limbs) {
      const rise = Math.max(0, d * b.dance)
      const x = restX - hips.position.x,
        y = hips.position.y - 0.079 - 0.1 * rise,
        h = Math.hypot(x, y),
        z = restZ + 0.127 * rise
      const bend = Math.acos(min(1, Math.hypot(h, z) / (2 * actor.L)))
      thigh.rotation.set(-Math.atan2(z, h) - bend, 0, Math.atan2(x, y), 'ZXY')
      knee.rotation.x = 2 * bend
      aimShoe(thigh, knee, ankle, 0, toeOut)
    }
  } else if (actor.gown) actor.gown.scale.y = 1
  spine.rotation.x +=
    0.084 * emphasis +
    0.057 * b.listen +
    0.19 * b.strike +
    0.72 * b.bow +
    0.22 * b.fall -
    0.12 * b.catch -
    0.21 * b.recoil -
    0.16 * b.jolt -
    0.083 * b.hold -
    0.084 * b.smirk
  spine.rotation.y +=
    sign *
    (0.16 * emphasis -
      0.21 * b.aside -
      0.34 * b.turn +
      0.16 * b.jolt -
      0.14 * b.hold +
      0.131 * b.strike -
      0.19 * b.fall)
  spine.rotation.z += sign * (0.26 * b.fall - 0.16 * b.catch + 0.051 * b.shrug)
  head.rotation.x =
    tilt +
    0.08 * b.accent -
    0.045 * emphasis +
    0.064 * startle +
    0.122 * b.turn +
    0.28 * b.aside -
    0.18 * b.bow +
    0.19 * b.fall -
    0.11 * b.catch +
    0.034 * sin(time * 3.61) * b.talk
  head.rotation.y =
    sign *
    (0.318 +
      0.079 * b.listen -
      0.89 * b.turn -
      0.58 * b.aside +
      0.182 * b.jolt -
      0.44 * b.hold +
      0.054 * b.anger +
      0.046 * sin(time * 0.95))
  head.rotation.z +=
    sign *
    (-0.08 * b.listen - 0.136 * startle - 0.13 * b.smirk - 0.14 * b.shrug - 0.17 * b.fall + 0.12 * b.catch)
  for (const { d, shoulder, elbow, wrist } of limbs) {
    const inner = d === sign
    const command = inner ? 0.18 * emphasis : emphasis
    const alarm = inner ? 0.78 * startle : startle
    const hold = inner && presenting ? 1 : 0
    const handToHeart = inner ? 0 : b.salute
    shoulder.position.y += b.shrug * 0.044 + b.anger * 0.017
    shoulder.rotation.x -=
      command * 0.72 +
      alarm * 0.46 +
      0.07 * b.listen +
      (inner ? 0.41 : 0.248) * lift +
      0.16 * b.shrug +
      0.18 * handToHeart +
      0.25 * sweep +
      hold * (0.26 - 0.22 * lift)
    shoulder.rotation.x -= (inner ? 0.32 : 0.46) * b.bow
    shoulder.rotation.z +=
      d * (0.21 * command + 0.22 * alarm + 0.13 * lift + 0.252 * b.shrug + 0.68 * b.arms + 0.074 * b.strike)
    shoulder.rotation.y +=
      d * (-0.16 * command + 0.25 * alarm - 0.39 * lift + 0.22 * b.shrug - 0.96 * handToHeart - 0.25 * sweep)
    elbow.rotation.x -=
      command * (0.72 + 0.188 * b.accent) +
      0.82 * alarm +
      0.18 * b.listen +
      0.96 * lift +
      0.46 * b.shrug +
      1.29 * handToHeart +
      0.26 * sweep +
      hold * (0.55 - 0.35 * lift)
    wrist.rotation.y +=
      d * (0.65 * command + 0.55 * alarm + 0.69 * lift + 0.89 * b.shrug - 0.8 * handToHeart) - hold * 0.23
    wrist.rotation.z -= d * (0.147 * lift + 0.31 * b.shrug - 0.212 * handToHeart)
    wrist.rotation.x += 0.11 * b.accent + 0.07 * startle - 0.14 * b.answer + 0.144 * sweep
  }
  if (presenting) sheet.holdPaper(actor, time, lift)
}
