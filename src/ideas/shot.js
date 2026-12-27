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

// Whether Will would be in the picture: no farther than `past` metres beyond
// the thing, and within `half` of the line to it, by the time the picture has
// widened to there.
function between(p, eye, to, half, past = 1) {
  const dx = to.x - eye[0], dz = to.z - eye[2], d = hypot(dx, dz) || 1
  const along = ((p.x - eye[0]) * dx + (p.z - eye[2]) * dz) / d
  return along > 0 && along < d + past && Math.abs((p.x - eye[0]) * dz - (p.z - eye[2]) * dx) / d < 0.3 + (half * along) / d
}

// How far other things (`others`, marks from the register) stand between the
// thing and a camera at angle `a`: 0 for not at all, 1 for quite hidden. What
// the thing stands on or in does not count.
function hidden(to, a, level, d, others) {
  let most = 0
  for (const m of others) {
    const x = m.x - to.x, z = m.z - to.z, gap = hypot(x, z)
    // Someone standing by is as wide as a cloak.
    let r = m.stands === undefined && m.tall > 0.6 && m.r === 0.3 ? 0.55 : min(m.r, 1.2)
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

// How far the eye can go from a point on this bearing and still be inside a
// pen, [x0, x1, z0, z1].
function inside([ax, bx, az, bz], x, z, a) {
  const dx = sin(a), dz = cos(a)
  return max(0.2, min(dx > 1e-3 ? (bx - x) / dx : dx < -1e-3 ? (ax - x) / dx : 99, dz > 1e-3 ? (bz - z) / dz : dz < -1e-3 ? (az - z) / dz : 99))
}

// A close view of one thing. `at()` gives where it is now: its middle x, y,
// z, its foot, how much of the world to take in from top to bottom (`frame`,
// in metres) and the way it faces, if it has a face. The frame may change as
// he looks, and the lens follows. `from` is where Will stands. With `beside`
// the thing is set to the left of the picture, for the words to stand on
// the right. `at()` can also give a pen the camera is to stand in (`within`), `alone` if he is not to be seen past it,
// the bearing it is best seen from (`bearing`) in place of its face, where
// else the camera cannot stand (`shut`), where its middle will come to when
// it turns to a camera on that bearing (`comes`), what to keep sharp (`sharp`)
// if that is not the middle, and how far off the eye may go if there is room
// (`far`). `sees` is for a small thing among others (sight.js): it tells what
// stands before the thing from each side, and how near to go to be past it, and is asked in place of `walled`.
export function closeShot({ at, from, walled, aspect, still, others = [], beside = false, sees = null }) {
  const first = at()
  const wide = aspect < 1 ? (at().person ? 1.25 : 1) / Math.sqrt(aspect) : 1
  const frame = first.frame * wide
  const near = hypot(from.x - first.x, from.z - first.z)
  // What hangs above his eyes is seen from below, under whatever it hangs from.
  const over = first.y - from.y - 1.5
  let level = first.level ?? (first.person ? 0.02 : first.beast ? 0.1 : over > 0 ? -min(0.4, 0.14 + over * 0.3) : first.y - first.foot > 0.9 ? 0.06 : clamp(0.42 - 0.12 * frame, 0.13, 0.36))
  // A long lens, from wherever it has to stand. If that is behind Will, he is
  // left out of the picture.
  let lens = first.person ? 29 : 25
  let away = frame / 2 / Math.tan((lens * PI) / 360)
  // Farther off than this there is likely to be something in between.
  away = min(away, max(first.far ?? (first.person ? 3 : 2.2), near + 0.35), 8)
  const home = atan2(from.x - first.x, from.z - first.z)
  // There may be places of its own that the camera must keep out of.
  const shut = first.shut ? (e) => walled(e) || first.shut(e) : walled
  let best = null
  // Among other goods it may be seen better from a little higher.
  if (sees) for (const swing of [0.24, -0.24, 0.06, 0.5, -0.5, 0.8, -0.8, 1.1, -1.1]) for (const rise of [0, 0.2, 0.42, -0.14]) {
    const a = home + swing, up = clamp(level + rise, -0.5, 0.95), s = sees(a, up, away, frame)
    const turn = first.face === undefined ? 1 : cos(wrap(a - first.face))
    // Never from behind it.
    const score = 0.4 * (s.d / away) - 2.4 * s.hidden + 0.5 * min(0.75, turn) - (turn < 0.1 ? 2 : 0) - 0.14 * Math.abs(swing) - 0.35 * Math.abs(rise)
    if (!best || score > best.score) best = { a, d: s.d, score, up, hidden: s.hidden }
  }
  else for (const swing of [0.24, -0.24, 0.55, -0.55, 0.9, -0.9, 1.35, -1.35, 0, ...(first.beast || first.person ? [1.8, -1.8, 2.3, -2.3, 2.8, -2.8] : [])]) {
    const a = home + swing
    let d = clear(shut, first.x, first.y, first.z, a, level, away, first.person || first.beast ? 0 : clamp(frame * 0.65, 1.1, 2.2))
    // A beast that turns to face the eye carries its head to another place.
    if (first.comes) {
      const [x, z] = first.comes(a)
      d = min(d, clear(shut, x, first.y, z, a, level, away))
    }
    if (first.within) d = min(d, inside(first.within, first.x, first.z, a))
    // A face is worth walking round for, seen a little from the side.
    const turn = wrap(a - (first.face ?? a))
    // A page is read from straight before it.
    const front = first.bearing !== undefined ? 1.4 * cos(a - first.bearing) : first.face === undefined ? 0 : first.both ? 2.5 * Math.abs(cos(turn)) : first.flat ? 4 * cos(turn) : cos((first.side ? turn * first.side : Math.abs(turn)) - (first.beast ? 0.75 : 0.5))
    // The words stand on the right, so a beast's back goes off to the left.
    const back = beside && first.beast && first.bearing === undefined ? -0.3 * max(0, sin(turn)) : 0
    // With the light behind him, if there is nothing in it otherwise.
    const lit = first.light ? 0.22 * (sin(a) * first.light[0] + cos(a) * first.light[1]) : 0
    // Room comes before anything. Then out by the short way: the long way may
    // be through a house wall too.
    const score = min(1, d / away) - 3 * max(0, 0.75 - d / away) - 0.5 * passed + front + back + lit - (first.beast || first.person ? 0.09 : 0.16) * Math.abs(swing) - 1.6 * hidden(first, a, level, d, others)
    if (!best || score > best.score) best = { a, d, score }
  }
  if (sees) level = best.up
  away = max(0.24, best.d)
  let width = frame, held = 1
  const middle = vec(first.x, first.y, first.z)
  let time = 0
  return {
    away,
    hidden: best.hidden,
    // Where the eye may come to as it drifts round.
    eyes: [-0.09, 0, 0.09].map((k) => [first.x + sin(best.a + k) * cos(level) * away, first.y + sin(level) * away, first.z + cos(best.a + k) * cos(level) * away]),
    // Each frame: it keeps with the thing, drifts round it a little and
    // moves in, so that the picture is never quite still.
    step(dt) {
      time += dt
      const now = at()
      const k = first.person ? 4 : 5.5
      middle.x = damp(middle.x, now.x, k, dt)
      middle.y = damp(middle.y, now.y, k, dt)
      middle.z = damp(middle.z, now.z, k, dt)
      width = damp(width, now.frame * wide, 2.1, dt)
      const drift = still ? 0 : (0.085 * sin(time * 0.21) + 0.018 * sin(time * 0.53)) * (first.flat ? 0.4 : 1)
      const push = still ? 1 : 1 - 0.09 * (1 - Math.exp(-time * 0.16))
      const a = best.a + drift
      const place = (d) => [middle.x + sin(a) * cos(level) * d, middle.y + sin(level) * d, middle.z + cos(a) * cos(level) * d]
      // A beast moves about, and a boat may come by. If that brings the eye
      // to a wall it goes in nearer, and the lens opens to show as much.
      if (first.beast) {
        const blocked = (d) => shut(probe.set(...place(d + 0.05)))
        let free = 1
        if (blocked(away * push)) {
          while (free > 0.3 && blocked(away * push * free)) free -= 0.06
          if (free <= 0.3) free = 1
        }
        held = free < held && time > 0.3 ? damp(held, free, 14, dt) : free < held ? free : damp(held, free, 0.8, dt)
      }
      const lens = clamp((2 * Math.atan(width / 2 / (away * held)) * 180) / PI, 11, 62)
      const d = away * push * held, eye = place(d)
      // The words stand below, so the thing sits a little above the middle.
      const low = beside ? 0.04 : aspect < 1 ? 0.42 : first.beast ? 0.44 : 0.24
      // How far off the ground at the foot of the picture is.
      const dip = level + ((lens * PI) / 360) * (1 + low), ground = dip > 0.02 ? (max(0.02, eye[1] - first.foot) / Math.sin(dip)) * cos((lens * PI) / 360) : d
      const half = Math.tan((lens * PI) / 360) * d, aside = beside ? half * aspect * 0.32 : 0
      return {
        eye,
        // Where it settled to stand, for a beast that turns to face it.
        bearing: best.a,
        aim: [middle.x + cos(a) * aside, middle.y - half * low, middle.z - sin(a) * aside],
        fov: lens,
        // A rail between him and a beast is left out of the picture. Only for
        // beasts: closer in, it would cut the front off the thing itself. Nor
        // for one that walks about in the picture (`whole`).
        // `cut` is how far before the thing the picture begins, for a small
        // thing with leaves or a stall about it.
        near: now.near ? now.near : now.cut ? max(0.12, d - now.cut) : first.beast && !now.whole ? max(0.03, min((d - width * 0.55) * 0.85, ground * 0.9)) : 0,
        lens: { distance: now.sharp ? hypot(eye[0] - now.sharp.x, eye[1] - now.sharp.y, eye[2] - now.sharp.z) : hypot(eye[0] - middle.x, eye[1] - middle.y, eye[2] - middle.z), open: first.person ? 1.5 : 2.2, hush: 0.12, lift: first.person ? 0.75 : 1 },
        subject: hypot(eye[0] - from.x, eye[2] - from.z) > 0.75 && !between(from, eye, middle, half * (beside ? aspect * 1.3 : aspect) + 0.4, first.alone ? 7 : 1),
        open: { eye: { x: eye[0], z: eye[2] }, to: middle, half: max(0.42, width * 0.6), deep: now.deep ?? (first.person ? 0.65 : -0.42) },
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
        open: { eye: { x: eye[0], z: eye[2] }, to: from, half: toward ? 2.6 : 0.7, wide: toward ? 1.2 : 0 },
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
