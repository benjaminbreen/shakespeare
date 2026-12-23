// What London hides. From near the river the City's houses stand higher in the
// picture than most hills far behind them, and what they hide need not be
// drawn. From farther off they stand lower, and more shows over them.
import * as T from 'three'
import { city } from './lie.js'
import { wharfEdge } from '../south/plan.js'

const { hypot, max, min } = Math

// The thick of the City, well inside its edges, and how much of it must lie in
// the way. Nobody sees through that much of it at the height of a street.
const x0 = wharfEdge + 50, x1 = city.X - 50, z0 = city.z + 50, z1 = city.Z - 50
const enough = 480
// Two unbroken lines of roofs: along the wharves, and up the hill by
// Cheapside. A little lower than they stand.
const wharves = { x: wharfEdge + 25, y: -4 }, cheap = { x: 20, y: 8 }
// The height at x, on the City's side, of the line from an eye across the river
// that grazes those roofs. What lies there and rises no higher is hidden.
export function graze(e, x) {
  const over = (r) => e.y + ((r.y - e.y) * (x - e.x)) / (r.x - e.x)
  return x > cheap.x + 30 ? max(over(wharves), over(cheap)) : over(wharves)
}

// How many metres of the straight line from a to b lie in the City. `entry` is
// then how much of the line comes before it, 0 to 1.
let entry = 0
function through(ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az
  let from = 0, to = 1
  for (const [a, d, low, high] of [[ax, dx, x0, x1], [az, dz, z0, z1]]) {
    if (Math.abs(d) < 1e-6) {
      if (a < low || a > high) return 0
      continue
    }
    const u = (low - a) / d, v = (high - a) / d
    from = max(from, min(u, v))
    to = min(to, max(u, v))
  }
  entry = from
  return to > from ? (to - from) * hypot(dx, dz) : 0
}
// Whether the City hides all of a thing from an eye at e, south of the wharves.
// The thing is r metres about the point x, z and reaches to `top`.
export function screened(e, x, z, r, top) {
  const dx = x - e.x, dz = z - e.z, d = hypot(dx, dz)
  if (e.x > wharfEdge || d < 900 || r > d * 0.5 || x - r < x1 || top > min(graze(e, x - r), graze(e, x + r))) return false
  const u = (-dz / d) * r, v = (dx / d) * r
  return through(e.x, e.z, x, z) > enough && through(e.x, e.z, x + u, z + v) > enough && through(e.x, e.z, x - u, z - v) > enough
}
// How far one can see where the City fills the picture from side to side, for
// a lens at a man's height near the river: over the front rows of its houses to
// St Paul's, and no farther. Elsewhere, nothing.
export function wall(cam) {
  const m = cam.matrixWorld.elements, flat = hypot(m[8], m[10])
  // Not for one who looks at the sky or at his feet.
  const { x, z } = cam.position
  if (flat < 0.88 || x < wharfEdge - 215 || x > wharfEdge) return 0
  const aim = Math.atan2(-m[10], -m[8]), half = Math.atan(1 / (cam.projectionMatrix.elements[0] * flat)) + 0.06
  let far = 0
  for (let i = -2; i <= 2; i++) {
    const a = aim + (half * i) / 2, long = 2700
    if (through(x, z, x + Math.cos(a) * long, z + Math.sin(a) * long) < enough) return 0
    far = max(far, entry * long * Math.cos((half * i) / 2))
  }
  return far + 290
}
// The same as `screened`, for a mesh that stays where it is.
export function screenedMesh(e, mesh) {
  const g = mesh.geometry
  if (!g.boundingBox) g.computeBoundingBox()
  const { min: a, max: b } = g.boundingBox
  return screened(e, (a.x + b.x) / 2, (a.z + b.z) / 2, hypot(b.x - a.x, b.z - a.z) / 2, b.y)
}

// Tells when the lens has moved or turned enough to choose afresh what to
// draw, and keeps what it then took in.
export function gaze() {
  const view = new T.Frustum(), clip = new T.Matrix4(), last = new T.Vector3(1e9, 0, 0), aim = new T.Quaternion()
  let zoom = 0
  return {
    view,
    moved(cam, fresh = false) {
      if (!fresh && last.distanceToSquared(cam.position) < 0.8 && Math.abs(aim.dot(cam.quaternion)) > 0.9996 && zoom === cam.projectionMatrix.elements[5]) return false
      last.copy(cam.position)
      aim.copy(cam.quaternion)
      zoom = cam.projectionMatrix.elements[5]
      view.setFromProjectionMatrix(clip.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse))
      return true
    },
  }
}
