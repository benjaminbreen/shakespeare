// Where the camera stands for a close look, or to listen.
import { vec, clamp, damp, sin, cos, atan2, hypot, min, max, PI } from '../game/session.js'

const probe = vec()
const wrap = (a) => atan2(sin(a), cos(a))

// How far off the eye may stand on this bearing before something is in the way.
// A barrel or a stall can be solid itself: up to `thick`, the eye may pass
// out through it first.
let passed = 0 // How far the last eye had to go to be out of the thing.
function clear(walled, x, y, z, a, tilt, want, thick = 0) {
  passed = 0
  const out = cos(tilt), up = sin(tilt)
  const solid = (d) => walled(probe.set(x + sin(a) * out * (d + 0.1), y + up * (d + 0.1), z + cos(a) * out * (d + 0.1)))
  let d = min(0.12, want)
  if (thick && solid(d)) {
    while (d < thick && solid(d)) d += 0.07
    if (solid(d)) return 0.12
    passed = d
    want = max(want, d + 0.3)
  }
  for (; d < want; d += 0.07) if (solid(d)) break
  return min(d, want)
}

// How far other things (`others`, marks from the register) stand between the
// thing and a camera at angle `a`: 0 for not at all, 1 for quite hidden. What
// the thing stands on or in does not count.
function hidden(to, a, level, d, others) {
  let most = 0
  for (const m of others) {
    const x = m.x - to.x, z = m.z - to.z, gap = hypot(x, z)
    let r = min(m.r, 1.2)
    // It stands on this, or close against it.
    if (gap < r * 0.8) {
      if (gap < 0.12 || to.y > m.y + 0.12) continue
      r = gap * 0.8
    }
    const along = min(d + 0.15, x * sin(a) + z * cos(a))
    if (along < 0) continue
    const side = hypot(x - sin(a) * along, z - cos(a) * along), up = to.y + sin(level) * along
    if (Math.abs(up - m.y) > (m.tall || r) + 0.12) continue
    most = max(most, clamp((r + 0.16 - side) / 0.3, 0, 1))
  }
  return most
}

// A close view of one thing. `at()` gives where it is now: its middle x, y,
// z, its foot, the width of the view to take in (`frame`, in metres) and
// the way it faces, if it has a face. `from` is where Will stands.
export function closeShot({ at, from, walled, aspect, still, others = [] }) {
  const first = at()
  const wide = aspect < 1 ? 1 / Math.sqrt(aspect) : 1
  const frame = first.frame * wide
  const near = hypot(from.x - first.x, from.z - first.z)
  // What hangs above his eyes is seen from below, under whatever it hangs from.
  const over = first.y - from.y - 1.5
  const level = first.person ? 0.02 : first.beast ? 0.1 : over > 0 ? -min(0.4, 0.14 + over * 0.3) : first.y - first.foot > 0.9 ? 0.06 : clamp(0.42 - 0.12 * frame, 0.13, 0.36)
  // A long lens, unless Will is too close for it to stand between them.
  let lens = first.person ? 25 : 22
  let away = frame / 2 / Math.tan((lens * PI) / 360)
  const room = first.person || first.beast || frame > 0.9 ? max(0.95, near + 0.35) : max(0.4, near - 0.25)
  away = min(away, room)
  const home = atan2(from.x - first.x, from.z - first.z)
  let best = null
  for (const swing of [0.24, -0.24, 0.55, -0.55, 0.9, -0.9, 1.35, -1.35, 0, ...(first.beast || first.person ? [1.8, -1.8, 2.3, -2.3, 2.8, -2.8] : [])]) {
    const a = home + swing
    const d = clear(walled, first.x, first.y, first.z, a, level, away, first.person || first.beast ? 0 : clamp(frame * 0.65, 1.1, 2.2))
    // A face is worth walking round for, seen a little from the side.
    const turn = wrap(a - (first.face ?? a))
    const front = first.face === undefined ? 0 : cos(Math.abs(turn) - (first.beast ? 0.75 : 0.5))
    // Room comes before anything. Then out by the short way: the long way may
    // be through a house wall too.
    const score = min(1, d / away) - 3 * max(0, 0.75 - d / away) - 0.5 * passed + front - (first.beast || first.person ? 0.09 : 0.16) * Math.abs(swing) - 1.6 * hidden(first, a, level, d, others)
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
      const low = aspect < 1 ? 0.42 : first.beast ? 0.44 : 0.24
      // How far off the ground at the foot of the picture is.
      const dip = level + ((lens * PI) / 360) * (1 + low), ground = dip > 0.02 ? (max(0.02, eye[1] - first.foot) / Math.sin(dip)) * cos((lens * PI) / 360) : d
      const half = Math.tan((lens * PI) / 360) * d
      return {
        eye,
        aim: [middle.x, middle.y - half * low, middle.z],
        fov: lens,
        // A rail between him and a beast is left out of the picture. Only for
        // beasts: closer in, it would cut the front off the thing itself.
        near: first.beast ? max(0.03, min((d - frame * 0.55) * 0.85, ground * 0.9)) : 0,
        lens: { distance: hypot(eye[0] - middle.x, eye[1] - middle.y, eye[2] - middle.z), open: first.person ? 2 : 2.7, hush: 0.12, lift: first.person ? 0.5 : 1.15 },
        subject: hypot(eye[0] - from.x, eye[2] - from.z) > 0.75,
        open: { eye: { x: eye[0], z: eye[2] }, to: middle, half: frame * 0.6 },
      }
    },
  }
}

// Will and the sky. For the sun or the moon the camera goes down behind him
// and looks up, with his head against the light. For the rain it comes round
// to his face.
export function skyShot({ at, toward, from, walled, aspect, still }) {
  const wide = aspect < 1 ? 1 / Math.sqrt(aspect) : 1
  const head = 1.62
  let bearing, level, away, eyeY, lens
  if (toward) {
    const up = atan2(toward.y, hypot(toward.x, toward.z))
    bearing = atan2(-toward.x, -toward.z)
    eyeY = up > 0.4 ? 0.42 : 1.12
    // His head stands a little below the light and to one side of it.
    away = clamp((head - eyeY) / Math.tan(max(0.12, up - 0.2)), 1.15, 3.4)
    away = clear(walled, from.x, from.y + 1, from.z, bearing + 0.16, 0, away)
    lens = 40 * wide
    level = up
  } else {
    eyeY = 1.5
    away = 1.75
    lens = 27 * wide
    let best = -1
    for (let i = 0; i < 12; i++) {
      const a = (i * PI) / 6, d = clear(walled, from.x, from.y + 1.45, from.z, a, 0, away) + 0.3 * cos(wrap(a - at().face - 0.6))
      if (d > best) (best = d), (bearing = a)
    }
    away = max(0.9, min(away, best))
  }
  let time = 0
  return {
    away,
    step(dt) {
      time += dt
      const drift = still ? 0 : 0.05 * sin(time * 0.19)
      const a = bearing + (toward ? 0.16 : 0) + drift
      const d = away * (still ? 1 : 1 - 0.05 * (1 - Math.exp(-time * 0.16)))
      const eye = [from.x + sin(a) * d, from.y + eyeY, from.z + cos(a) * d]
      const aim = toward
        ? [eye[0] + sin(bearing + PI) * cos(level - 0.13), eye[1] + sin(level - 0.13), eye[2] + cos(bearing + PI) * cos(level - 0.13)]
        : [from.x, from.y + 1.4, from.z]
      return {
        eye, aim, fov: lens,
        lens: { distance: toward ? 240 : d, open: toward ? 0.42 : 2.4, hush: 0.1, lift: 0.8 },
        subject: true,
        open: { eye: { x: eye[0], z: eye[2] }, to: from, half: 0.7 },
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
  // room for a hat. A tall narrow window has no room for two, and turns from
  // one to the other as they speak.
  const narrow = aspect < 0.85
  const framed = () => (narrow ? 1.5 : max(0.98, (span + 1.06) / max(1, aspect * 1.04)))
  let frame = framed()
  let time = 0, lean = narrow ? -1 : 0
  const middle = mid.clone()
  return {
    away,
    step(dt) {
      time += dt
      const [a1, b1] = pair()
      const who = turn()
      // It leans towards whoever is speaking.
      if (!narrow) lean = damp(lean, still || who < 0 ? 0 : who ? 1 : -1, 1.7, dt)
      else if (who >= 0) lean = damp(lean, who ? 1 : -1, still ? 60 : 3.2, dt)
      const t = 0.5 + (narrow ? 0.44 : 0.13 / max(1, span * 1.15) ** 2) * lean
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
