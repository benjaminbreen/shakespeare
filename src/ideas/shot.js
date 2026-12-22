// Where the camera stands for a close look, or to listen.
import { vec, clamp, damp, sin, cos, atan2, hypot, min, max, PI } from '../game/session.js'

const probe = vec()
const wrap = (a) => atan2(sin(a), cos(a))

// How far off the eye may stand on this bearing before something is in the way.
function clear(walled, x, y, z, a, tilt, want) {
  const out = cos(tilt), up = sin(tilt)
  let d = min(0.12, want)
  for (; d < want; d += 0.07)
    if (walled(probe.set(x + sin(a) * out * (d + 0.1), y + up * (d + 0.1), z + cos(a) * out * (d + 0.1)))) break
  return min(d, want)
}

// A close view of one thing. `at()` gives where it is now: its middle x, y,
// z, its foot, the width of the view to take in (`frame`, in metres) and
// the way it faces, if it has a face. `from` is where Will stands.
export function closeShot({ at, from, walled, aspect, still }) {
  const first = at()
  const wide = aspect < 1 ? 1 / Math.sqrt(aspect) : 1
  const frame = first.frame * wide
  const near = hypot(from.x - first.x, from.z - first.z)
  const level = first.person ? 0.02 : first.y - first.foot > 0.9 ? 0.06 : clamp(0.42 - 0.12 * frame, 0.13, 0.36)
  // A long lens, unless Will is too close for it to stand between them.
  let lens = first.person ? 25 : 22
  let away = frame / 2 / Math.tan((lens * PI) / 360)
  const room = first.person || frame > 0.9 ? max(0.95, near + 0.35) : max(0.4, near - 0.25)
  away = min(away, room)
  const home = atan2(from.x - first.x, from.z - first.z)
  let best = null
  for (const swing of [0.24, -0.24, 0.55, -0.55, 0.9, -0.9, 1.35, -1.35, 0]) {
    const a = home + swing
    const d = clear(walled, first.x, first.y, first.z, a, level, away)
    const front = first.face === undefined ? 0 : 0.5 * cos(wrap(a - first.face) - 0.5 * Math.sign(swing || 1))
    const score = d / away + front - 0.16 * Math.abs(swing)
    if (!best || score > best.score) best = { a, d, score }
  }
  away = max(0.24, best.d)
  lens = (2 * Math.atan(frame / 2 / away) * 180) / PI
  lens = clamp(lens, 12, 62)
  const middle = vec(first.x, first.y, first.z)
  let time = 0
  return {
    away,
    // Each frame: it keeps with the thing, drifts round it a little and
    // moves in, so that the picture is never quite still.
    step(dt) {
      time += dt
      const now = at()
      const k = first.person ? 4 : 5.5
      middle.x = damp(middle.x, now.x, k, dt)
      middle.y = damp(middle.y, now.y, k, dt)
      middle.z = damp(middle.z, now.z, k, dt)
      const drift = still ? 0 : 0.085 * sin(time * 0.21) + 0.018 * sin(time * 0.53)
      const push = still ? 1 : 1 - 0.09 * (1 - Math.exp(-time * 0.16))
      const a = best.a + drift, d = away * push
      const eye = [middle.x + sin(a) * cos(level) * d, middle.y + sin(level) * d, middle.z + cos(a) * cos(level) * d]
      // The words stand below, so the thing sits a little above the middle.
      const half = Math.tan((lens * PI) / 360) * d
      return {
        eye,
        aim: [middle.x, middle.y - half * (aspect < 1 ? 0.42 : 0.24), middle.z],
        fov: lens,
        lens: { distance: hypot(eye[0] - middle.x, eye[1] - middle.y, eye[2] - middle.z), open: first.person ? 2 : 2.7, hush: 0.12, lift: first.person ? 0.5 : 1.15 },
        subject: hypot(eye[0] - from.x, eye[2] - from.z) > 0.75,
        open: { eye: { x: eye[0], z: eye[2] }, to: middle, half: frame * 0.6 },
      }
    },
  }
}

// Two people talking, over Will's shoulder or from beside him, through a
// long lens. `pair()` gives where their faces are, each { x, y, z }, and
// `turn()` which of them is speaking, 0 or 1.
export function pairShot({ pair, turn, from, walled, aspect, still, dark = 0.8 }) {
  const [a0, b0] = pair()
  const mid = vec((a0.x + b0.x) / 2, (a0.y + b0.y) / 2, (a0.z + b0.z) / 2)
  let span = hypot(a0.x - b0.x, a0.z - b0.z)
  const home = atan2(from.x - mid.x, from.z - mid.z)
  // Side on to the two of them is best: both faces, and the space between.
  const across = atan2(b0.x - a0.x, b0.z - a0.z)
  const want = clamp(hypot(from.x - mid.x, from.z - mid.z) + 0.2, 2.3, 4.4)
  let best = null
  for (const swing of [0, 0.3, -0.3, 0.62, -0.62, 0.95, -0.95, 1.3, -1.3]) {
    const a = home + swing
    const d = clear(walled, mid.x, mid.y, mid.z, a, 0.03, want)
    const side = Math.abs(sin(wrap(a - across)))
    const score = min(1, d / want) * 1.2 + side - 0.13 * Math.abs(swing)
    if (!best || score > best.score) best = { a, d, score }
  }
  const away = max(1.15, best.d)
  // How much of the world is in the picture, up and down: both of them, with
  // room for a hat.
  const framed = () => max(0.98, (span + 1.06) / max(1, aspect * 1.04))
  let frame = framed()
  let time = 0, lean = 0
  const middle = mid.clone()
  return {
    away,
    step(dt) {
      time += dt
      const [a1, b1] = pair()
      const who = turn()
      // It leans towards whoever is speaking.
      lean = damp(lean, still || who < 0 ? 0 : who ? 1 : -1, 1.7, dt)
      const t = 0.5 + (0.13 * lean) / max(1, span * 1.15) ** 2
      middle.x = damp(middle.x, a1.x + (b1.x - a1.x) * t, 5, dt)
      middle.y = damp(middle.y, a1.y + (b1.y - a1.y) * t, 5, dt)
      middle.z = damp(middle.z, a1.z + (b1.z - a1.z) * t, 5, dt)
      span = damp(span, min(2.4, hypot(a1.x - b1.x, a1.z - b1.z)), 2, dt)
      frame = framed()
      const lens = clamp((2 * Math.atan(frame / 2 / away) * 180) / PI, 12, 58)
      mid.set(damp(mid.x, (a1.x + b1.x) / 2, 1.5, dt), damp(mid.y, (a1.y + b1.y) / 2, 1.5, dt), damp(mid.z, (a1.z + b1.z) / 2, 1.5, dt))
      const drift = still ? 0 : 0.05 * sin(time * 0.17)
      const push = still ? 1 : 1 - 0.1 * (1 - Math.exp(-time * 0.09))
      const a = best.a + drift, d = away * push
      const eye = [mid.x + sin(a) * d, mid.y + 0.03 * d, mid.z + cos(a) * d]
      const speaker = who === 1 ? b1 : who === 0 ? a1 : middle
      const half = Math.tan((lens * PI) / 360) * d
      return {
        eye,
        aim: [middle.x, middle.y - half * (aspect < 1 ? 0.5 : 0.3), middle.z],
        fov: lens,
        lens: { distance: hypot(eye[0] - speaker.x, eye[1] - speaker.y, eye[2] - speaker.z), open: 2.5, hush: dark, lift: 0.75 },
        subject: hypot(eye[0] - from.x, eye[2] - from.z) > 0.75,
        open: { eye: { x: eye[0], z: eye[2] }, to: mid, half: frame * 0.7 },
      }
    },
  }
}
