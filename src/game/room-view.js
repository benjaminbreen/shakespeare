// The camera indoors. It keeps one distance from Will and leans towards the
// middle of the room, so that he and the room are framed together, and it may
// stand outside the walls. The walls it has passed are left out of the
// picture (src/world/cutaway.js). Each place says where the inner faces of a
// room are (src/places/shell.js).
import { open, shut } from '../world/cutaway.js'
import { clamp, damp, smoothstep, min, max, vec } from './session.js'

// `on` is for the checks, which compare the view with and without this.
export const roomView = { on: true, open: 0, share: 0 }
const faces = ['left', 'right', 'back', 'front', 'floor', 'top']
// The room as it is drawn, eased when Will goes from one to the next.
let held = null
const lean = vec(), want = vec()
let within = 0

export function forget() {
  held = null
  within = roomView.share = roomView.open = 0
  lean.set(0, 0, 0)
  shut()
}
const same = (a, b) => Math.hypot(a.o[0] - b.o[0], a.o[1] - b.o[1]) + Math.hypot(a.u[0] - b.u[0], a.u[1] - b.u[1]) < 0.01
const outer = (s, k) => (Number.isFinite(s[k]) ? s[k] : s.wide[k])
const place = (s, p) => {
  const dx = p.x - s.o[0], dz = p.z - s.o[1]
  return [dx * s.u[0] + dz * s.u[1], dx * s.v[0] + dz * s.v[1]]
}

// How the room frames him: the point the camera follows is moved towards the
// middle, the view tilts down a little more, and the distance suits the size
// of the room. `s` is null out of doors. `still` while he looks closely at
// something, when the camera only needs the walls out of its way.
export function framed(s, p, anchor, orbit, zoom, still, dt) {
  want.set(0, 0, 0)
  let boom = null
  if (s) {
    const [left, right, back, front] = faces.map((k) => outer(s, k))
    boom = clamp(zoom * (0.86 + 0.24 * smoothstep(min(right - left, front - back), 5, 9)), 1.6, 4.9)
    if (!still) {
      const [a, b] = place(s, p)
      const i = clamp(((left + right) / 2 - a) * 0.3, -0.6, 0.6), j = clamp(((back + front) / 2 - b) * 0.3, -0.6, 0.6)
      want.set(i * s.u[0] + j * s.v[0], 0, i * s.u[1] + j * s.v[1])
    }
  }
  const aim = s && !still ? 1 : 0
  if (dt > 0 && dt < 0.5) {
    const k = 1 - Math.exp(-4.5 * dt)
    lean.lerp(want, k)
    within += (aim - within) * k
  } else {
    lean.copy(want)
    within = aim
  }
  anchor.add(lean)
  anchor.y -= 0.12 * within
  // Stand in front of a press or a bed's hangings rather than behind them,
  // where that leaves room enough. Otherwise a gap opens in them.
  if (s?.tall && !still) {
    const [a, b] = place(s, anchor), x = -Math.sin(orbit), z = Math.cos(orbit)
    const i = x * s.u[0] + z * s.u[1], j = x * s.v[0] + z * s.v[1]
    for (let d = 1.9; d < boom; d += 0.1)
      if (s.tall(a + i * d, b + j * d)) {
        boom = max(1.9, d - 0.22)
        break
      }
  }
  return { boom, tilt: 0.12 * within }
}

// Leave out the walls the camera has passed. `walking` is false for a talk, a
// page or a staged view, which are cuts: nothing eases into or out of them.
export function cut(s, eye, p, walking, dt) {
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
    if (!held || !same(held, s)) held = { ...s, wide: s.wide || s }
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
  const wall = (p) => p.x * eye.x + p.y * eye.y + p.z * eye.z + p.w < 0 && sides.push(p)
  const along = (axis, sign, at) =>
    Number.isFinite(at) && wall({ x: -sign * axis[0], y: 0, z: -sign * axis[1], w: sign * (axis[0] * h.o[0] + axis[1] * h.o[1] + at) })
  along(h.u, -1, h.left)
  along(h.u, 1, h.right)
  along(h.v, -1, h.back)
  along(h.v, 1, h.front)
  h.facets?.forEach(wall)
  if (sides.length > 2) {
    const off = (p) => p.x * eye.x + p.z * eye.z + p.w
    sides.sort((a, b) => off(a) - off(b)).length = 2
  }
  wall({ x: 0, y: -1, z: 0, w: h.top })
  roomView.open = sides.length
  const share = roomView.share * roomView.share * (3 - 2 * roomView.share)
  want.set(p.x, p.y + 1.22, p.z)
  open({ sides, share: sides.length ? share : 0, gap: share, will: want, floor: p.y, box })
}
