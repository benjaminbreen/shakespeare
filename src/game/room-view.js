// The camera indoors. It looks down into the room from outside, as into a
// doll's house with its roof off. The ceiling and the walls it has passed are
// left out of the picture (src/world/cutaway.js). Each place says where the
// inner faces of a room are (src/places/shell.js).
import { open, shut } from '../world/cutaway.js'
import { clamp, min, max, vec } from './session.js'

// `on` is for the checks, which compare the view with and without this.
export const roomView = { on: true, open: 0, share: 0 }
const faces = ['left', 'right', 'back', 'front', 'floor', 'top']
// The room as it is drawn, eased when Will goes from one to the next.
let held = null
const want = vec()

export function forget() {
  held = null
  roomView.share = roomView.open = 0
  doll.boom = 0
  shut()
}
const same = (a, b) => Math.hypot(a.o[0] - b.o[0], a.o[1] - b.o[1]) + Math.hypot(a.u[0] - b.u[0], a.u[1] - b.u[1]) < 0.01
const outer = (s, k) => (Number.isFinite(s[k]) ? s[k] : s.wide[k])
const place = (s, p) => {
  const dx = p.x - s.o[0], dz = p.z - s.o[1]
  return [dx * s.u[0] + dz * s.u[1], dx * s.v[0] + dz * s.v[1]]
}

// How steeply the camera looks down into a room, in radians, and between what
// limits the player may tilt it. The lens is a share of the player's own field
// of view: a long lens from farther off keeps the walls upright.
export const slope = 0.92
const least = 0.6, most = 1.34, turn = 0.6, lens = 0.6
// The player's own tilt, for the limits above. 0.1 is level.
export const tilts = [0.1 - (slope - least) / turn, 0.1 + (most - slope) / turn]
const near = 5.2, far = 11.5
// How high the walls stand in the picture. What is above goes with the
// ceiling: beams, hanging lanterns, and the upper half of a great hall.
const wallTop = (s) => min(s.top - 0.28, s.floor + (s.top - s.floor > 3.4 ? 2.9 : 1.95))

// The view down into a room, as into a doll's house. A room that fits in the
// picture is shown whole and the camera stays where it is while he walks about.
// In a larger one it follows him and stops short of the walls. `at` is the
// point it looks at, `s` the room, `orbit` the way the view faces, `tilt` the
// player's own and `fov` his field of view, in degrees.
export const doll = { at: vec(), boom: 0, slope, fov: 0 }
export function lookIn(s, p, orbit, tilt, zoom, fov, aspect, dt) {
  const [left, right, back, front] = faces.map((k) => outer(s, k))
  const wide = (right - left) / 2, deep = (front - back) / 2, high = wallTop(s) - s.floor
  const angle = clamp(slope + (tilt - 0.1) * turn, least, most)
  const view = (fov * lens + max(0, 1.23 - aspect) * 16) * Math.PI / 360
  const up = Math.tan(view), side = up * aspect
  // How far the room reaches across the picture and into it.
  const x = Math.cos(orbit), z = Math.sin(orbit)
  const i = Math.abs(x * s.u[0] + z * s.u[1]), j = Math.abs(x * s.v[0] + z * s.v[1])
  const across = wide * i + deep * j, into = wide * j + deep * i
  const whole = max(across / side + into * Math.cos(angle) * 0.5, (into * Math.sin(angle) + high * 0.5 * Math.cos(angle)) / up)
  const boom = clamp(clamp(whole * 0.94, near, far) * (zoom / 3.93), 3.4, 15)
  // What of the floor is in the picture, to each side of its middle.
  const seen = min(boom * side, (boom * up) / Math.sin(angle)) * 0.86
  const [a, b] = place(s, p)
  const hold = (v, low, high, half) => {
    const spare = max(0, half - seen), middle = (low + high) / 2
    return clamp(v, middle - spare, middle + spare)
  }
  const m = hold(a, left, right, wide), n = hold(b, back, front, deep)
  want.set(s.o[0] + m * s.u[0] + n * s.v[0], s.floor + high * 0.3, s.o[1] + m * s.u[1] + n * s.v[1])
  // Keep him clear of the edges, and most of all of the words at the foot of
  // the picture. (x, z) is the way across it, and (z, -x) the way ahead.
  const dx = p.x - want.x, dz = p.z - want.z
  const aside = dx * x + dz * z, ahead = dx * z - dz * x
  const reach = (boom * up) / Math.sin(angle)
  const over = aside - clamp(aside, -boom * side * 0.7, boom * side * 0.7), on = ahead - clamp(ahead, -reach * 0.2, reach * 0.7)
  want.x += over * x + on * z
  want.z += over * z - on * x
  const k = dt > 0 && dt < 0.5 && doll.boom ? 1 - Math.exp(-4.5 * dt) : 1
  // Up or down a ladder the camera changes floors when the picture does.
  if (Math.abs(want.y - doll.at.y) > 1) doll.at.y = want.y
  doll.at.lerp(want, k)
  doll.boom += (boom - doll.boom) * k
  doll.slope += (angle - doll.slope) * (k === 1 ? 1 : 1 - Math.exp(-12 * dt))
  doll.fov = (view * 360) / Math.PI
  return doll
}

// Leave out the walls the camera has passed. `walking` is false for a talk, a
// page or a staged view, which are cuts: nothing eases into or out of them.
// `down` is true for the view from above, which takes the beams away too, and
// `out` when he has left the room: then only what still stands between him and
// the camera is taken away, and the street about him is not dark.
export function cut(s, eye, p, walking, dt, down, out) {
  if (!s || !roomView.on) s = null
  if (!walking && !s) {
    forget()
    return
  }
  const k = dt > 0 && dt < 0.5 ? 1 - Math.exp(-9 * dt) : 1
  if (!s) {
    if (!held) return
    roomView.share = max(0, roomView.share - (k === 1 ? 1 : dt / 0.32))
    if (!roomView.share) return forget()
  } else {
    if (held) held.facets = s.facets
    // Between floors the ceiling of the one below would cross the picture.
    if (!held || !same(held, s) || Math.abs(held.floor - s.floor) > 1) held = { ...s, wide: s.wide || s }
    else {
      const wide = s.wide || s, was = { ...held.wide }
      for (const f of faces) {
        was[f] += (wide[f] - was[f]) * k
        // A face with no wall is as far off as may be. It does not slide.
        held[f] = Number.isFinite(s[f]) && Number.isFinite(held[f]) ? held[f] + (s[f] - held[f]) * k : s[f]
      }
      held.wide = was
    }
    roomView.share = k === 1 ? 1 : min(1, roomView.share + dt / 0.38)
  }
  const h = held, sides = [], box = { o: h.o, u: h.u, v: h.v, ...h.wide }
  // Each wall is a half-plane, positive inside. The camera has passed those
  // it is on the wrong side of. Three can be left out at once.
  // From above, the ledge of a window goes with its wall.
  const ledge = down ? 0.12 : 0
  const past = (q, at, up) => q.x * at.x + q.y * (at.y + up) + q.z * at.z + q.w < 0
  const wall = (q) => past(q, eye, 0) && !(out && past(q, p, 1)) && sides.push(q)
  const along = (axis, sign, at) =>
    Number.isFinite(at) && wall({ x: -sign * axis[0], y: 0, z: -sign * axis[1], w: sign * (axis[0] * h.o[0] + axis[1] * h.o[1] + at) - ledge })
  along(h.u, -1, h.left)
  along(h.u, 1, h.right)
  along(h.v, -1, h.back)
  along(h.v, 1, h.front)
  h.facets?.forEach(wall)
  if (sides.length > 2) {
    const off = (p) => p.x * eye.x + p.z * eye.z + p.w
    sides.sort((a, b) => off(a) - off(b)).length = 2
  }
  const top = down ? wallTop(h) : h.top
  wall({ x: 0, y: -1, z: 0, w: top })
  box.top = top
  roomView.open = sides.length
  const share = roomView.share * roomView.share * (3 - 2 * roomView.share)
  want.set(p.x, p.y + 1.22, p.z)
  open({ sides, share: sides.length ? share : 0, gap: share, will: want, floor: p.y, box, down: down ? share : 0, dark: !out })
}
