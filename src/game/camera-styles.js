// The three ways the camera can follow Will on foot, and the sums each one
// needs. camera.js places the camera. Nothing here touches the page, so the
// checks can run it without a browser.
//
//   behind   close behind Will at shoulder height. The player turns it.
//   above    raised and farther back. Past the farthest zoom it climbs
//            over the rooftops and looks down on the streets.
//   guided   turns to follow the way Will walks, and stands higher and
//            farther back where the street is wide.
import { MathUtils } from 'three'

const { clamp, smoothstep, lerp } = MathUtils
const { sin, abs, min, max } = Math

// The nearest and farthest following distance, in metres. The settings
// slider, the saves and the wheel all keep to these.
export const nearest = 1.62,
  farthest = 5.44
// How much more wheel travel carries the camera from the farthest zoom to
// the top of the survey, in the same units.
const climb = 3.2
// Metres above Will at the top of the survey.
export const ceiling = 85
// The tilt the player's own look returns to when a style is chosen.
export const level = 0.1

// tilt: added to the player's tilt, in radians. back: a multiple of the
// following distance. top: the steepest the following camera may look down.
export const styles = {
  behind: { label: 'Behind Will', tilt: 0, back: 1, top: 1.03 },
  above: { label: 'From above', tilt: 0.52, back: 1.45, top: 1.3, survey: true },
  guided: { label: 'Walks with you', tilt: 0.18, back: 1.1, top: 1.03, steers: true },
}
export const styleOf = (id) => styles[id] || styles.behind

// Move the zoom by a wheel step. `view` holds zoom, the following distance,
// and reach, 0 on the ground to 1 at the top of the survey. Only a style
// with a survey can go past the farthest zoom.
export function zoomBy(view, delta, survey) {
  const from = view.reach > 0 ? farthest + view.reach * climb : view.zoom
  const to = clamp(from + delta, nearest, survey ? farthest + climb : farthest)
  view.zoom = min(farthest, to)
  view.reach = max(0, (to - farthest) / climb)
}

// How far the view leans back from straight down at the top of the survey,
// for each radian of the player's tilt.
const lean = 0.69

// The limits of the player's own tilt. Each style adds its tilt to this, so
// the limits move to keep a drag from running past what the camera can show.
export function tiltRange(style, first, reach = 0) {
  if (first || !style.tilt) return [-0.98, 1.25]
  // Over the rooftops the tilt leans the view between oblique and straight down.
  if (style.survey && reach >= 0.5) return [-0.185 - style.tilt, level + (1.5 - 1.4) / lean]
  return [-0.185 - style.tilt, style.top - style.tilt]
}

// Where the camera stands in the survey. `s` is how far it has climbed, 0
// to 1. `out` and `up` are where the following camera stood: metres behind
// Will and metres above the point it follows. `tilt` is the player's own.
//
// The camera first comes in over Will's head as it rises, so it stays in
// the open air of the street it was already in. Only when it is clear of
// the roofs does it lean back. Returns metres behind and above, and how far
// the top of the picture has turned from the sky to the way ahead.
export function aerial(s, out, up, tilt) {
  const height = lerp(up, ceiling, s ** 1.5)
  const angle = clamp(1.4 + (tilt - level) * lean, 0.85, 1.5)
  const overhead = smoothstep(s, 0, 0.22)
  const clear = smoothstep(s, 0.3, 0.75)
  return {
    out: out * (1 - overhead) + (height / Math.tan(angle)) * clear,
    up: height,
    level: smoothstep(s, 0, 0.2),
  }
}

// How fast the view turns to follow Will, in radians a second. `turn` is the
// angle from the way the view faces to the way he is walking, and `speed`
// is in metres a second. Walking straight at the camera turns nothing, so
// he can back away from something and still face it.
export function turnRate(turn, speed) {
  const side = sin(turn) * (1 - smoothstep(abs(turn), 2.2, 2.8))
  return (0.85 + 0.3 * smoothstep(speed, 2.5, 5)) * side * smoothstep(speed, 0.5, 1.8)
}

// How open the street is round a point, 0 in a narrow lane to 1 in a market
// place. `blocked(x, y, z)` says whether a wall stands at a point. One of
// eight directions is measured on each call, so a full look round takes
// eight frames and costs little.
export function surroundings(blocked, reach = 10, stride = 0.4) {
  const found = new Float32Array(8)
  const sorted = new Float32Array(8)
  let next = 0,
    filled = 0
  function measure(x, y, z) {
    const a = (next * Math.PI) / 4
    let d = stride
    while (d < reach && !blocked(x + sin(a) * d, y, z + Math.cos(a) * d)) d += stride
    found[next] = min(reach, d)
    next = (next + 1) % 8
    filled = min(8, filled + 1)
    if (filled < 8) return null
    // A lane is long one way and close on every other side. Leave out the
    // two longest and the two shortest and take the rest.
    sorted.set(found)
    sorted.sort()
    const typical = (sorted[2] + sorted[3] + sorted[4] + sorted[5]) / 4
    return smoothstep(typical, 2.2, 7)
  }
  return {
    measure,
    reset() {
      next = filled = 0
    },
  }
}

// What the guided style asks for in a street of the given openness.
export function guidedFraming(open) {
  return { tilt: lerp(0.07, 0.3, open), back: lerp(0.9, 1.36, open) }
}
