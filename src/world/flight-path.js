// Pure route geometry, clipping, sampling and easing curves for aerial
// fast-travel passages. No DOM or Three.js dependencies so world checks
// can test it directly.
import { fromAtlas, toAtlas, regions, crossings, yardGate } from './atlas.js'

const { min, max, hypot, sin, cos, atan2, PI, sqrt } = Math

const clamp = (x, lo, hi) => min(hi, max(lo, x))
export const smoothstep = (x, a, b) => {
  const u = clamp((x - a) / (b - a), 0, 1)
  return u * u * (3 - 2 * u)
}
export const quintic = (x) => {
  const u = clamp(x, 0, 1)
  return u * u * u * (u * (u * 6 - 15) + 10)
}
export const wrapAngle = (a) => atan2(sin(a), cos(a))

// Visual extent [minX, maxX, minZ, maxZ] of each district in its own axes.
// Both London shores share the City's coordinate frame.
const boxes = {
  city: [-680, 440, -850, 630],
  bank: [-680, 440, -850, 630],
  helen: [-70, 46, -44, 44],
  edge: [-40, 40, -50, 50],
  hamlet: [-40, 40, -50, 50],
  village: [-40, 40, -50, 50],
  magpie: [-10, 10, -16, 17],
  windsor: [-44, 38, -14, 26],
}
export const districtBox = (id) => boxes[id] || [-40, 40, -40, 40]
export const sameWorld = (a, b) => a === b || ((a === 'city' || a === 'bank') && (b === 'city' || b === 'bank'))

// Remove consecutive points closer than `minStep`, preserving exact ends.
export function cleanPolyline(raw, minStep = 0.5) {
  if (!raw?.length) return []
  const out = [[raw[0][0], raw[0][1]]]
  for (let i = 1; i < raw.length - 1; i++) {
    const p = raw[i], last = out.at(-1)
    if (hypot(p[0] - last[0], p[1] - last[1]) >= minStep) out.push([p[0], p[1]])
  }
  if (raw.length > 1) {
    const end = raw.at(-1), last = out.at(-1)
    if (hypot(end[0] - last[0], end[1] - last[1]) >= 0.05) out.push([end[0], end[1]])
    else out[out.length - 1] = [end[0], end[1]]
  }
  return out
}

// Liang-Barsky clip of segment a->b to axis-aligned box [x0, x1, z0, z1].
// Returns [t0, t1] in [0, 1] or null if wholly outside.
function clipSegment(ax, az, bx, bz, [x0, x1, z0, z1]) {
  const dx = bx - ax, dz = bz - az
  let t0 = 0, t1 = 1
  const clip = (p, q) => {
    if (p === 0) return q >= 0
    const r = q / p
    if (p < 0) {
      if (r > t1) return false
      if (r > t0) t0 = r
    } else {
      if (r < t0) return false
      if (r < t1) t1 = r
    }
    return true
  }
  if (
    !clip(-dx, ax - x0) ||
    !clip(dx, x1 - ax) ||
    !clip(-dz, az - z0) ||
    !clip(dz, z1 - az)
  ) return null
  return [t0, t1]
}

// Atlas points of every physical arch/road gate leaving a district.
// Bankside shares London's outer gates with the City.
function districtGates(id) {
  const match = (d) => d === id || (id === 'bank' && d === 'city')
  const out = []
  for (const g of [...crossings, yardGate]) {
    if (match(g.a)) out.push(toAtlas(g.a, g.from[0], g.from[1]))
    else if (match(g.b)) out.push(toAtlas(g.b, g.to[0], g.to[1]))
  }
  return out
}

// Closest parameter t in [0, 1] on segment a->b to point p, and squared distance.
function projectOnSegment(ax, az, bx, bz, px, pz) {
  const dx = bx - ax, dz = bz - az
  const l2 = dx * dx + dz * dz
  const t = l2 > 1e-8 ? clamp(((px - ax) * dx + (pz - az) * dz) / l2, 0, 1) : 0
  const hx = ax + dx * t - px, hz = az + dz * t - pz
  return [t, hx * hx + hz * hz]
}

// Clip an atlas polyline to the local visual box and physical exit gates of
// `id`, walking forward from the start (departure leg) or backward from the
// end (arrival leg).
export function clipPathToDistrict(id, atlasPoints, fromEnd = false, maxLength = 340) {
  const box = districtBox(id)
  const gates = districtGates(id).map(([n, e]) => fromAtlas(id, n, e))
  const local = atlasPoints.map(([n, e]) => fromAtlas(id, n, e))
  if (local.length < 2) return local
  const ordered = fromEnd ? local.slice().reverse() : local
  const out = [[ordered[0][0], ordered[0][1]]]
  let total = 0
  for (let i = 1; i < ordered.length; i++) {
    const a = ordered[i - 1], b = ordered[i]
    const hit = clipSegment(a[0], a[1], b[0], b[1], box)
    if (!hit) break
    let [t0, t1] = hit
    if (t0 > 0.001 && out.length > 1) break
    // Stop cleanly at the first physical arch/gate leaving this district.
    let gated = false
    for (const g of gates) {
      const [gt, d2] = projectOnSegment(a[0], a[1], b[0], b[1], g[0], g[1])
      if (d2 < 3.2 && gt <= t1) {
        const distFromOrigin = total + hypot(a[0] + (b[0] - a[0]) * gt - out.at(-1)[0], a[1] + (b[1] - a[1]) * gt - out.at(-1)[1])
        if (distFromOrigin > 3) {
          t1 = gt
          gated = true
        }
      }
    }
    const nx = a[0] + (b[0] - a[0]) * t1
    const nz = a[1] + (b[1] - a[1]) * t1
    const prev = out.at(-1)
    const seg = hypot(nx - prev[0], nz - prev[1])
    if (total + seg >= maxLength) {
      const need = max(0, maxLength - total)
      const f = seg > 1e-6 ? need / seg : 0
      out.push([prev[0] + (nx - prev[0]) * f, prev[1] + (nz - prev[1]) * f])
      break
    }
    if (seg > 0.1) {
      out.push([nx, nz])
      total += seg
    }
    if (gated || t1 < 0.999) break
  }
  return fromEnd ? out.reverse() : out
}

// Synthesize a short, well-framed departure or arrival segment inside `id`
// when no multi-street clipped leg exists (e.g. Windsor or a doorstep right
// beside a boundary gate).
export function fallbackLeg(id, anchorLocal, targetAtlas, anchorAtlas, fromEnd = false) {
  const box = districtBox(id)
  const dn = targetAtlas[0] - anchorAtlas[0], de = targetAtlas[1] - anchorAtlas[1]
  // Direction in local coordinates matching atlas bearing.
  const turn = regions[id]?.turn || 0
  let dx = turn ? de : dn
  let dz = turn ? -dn : de
  const len = hypot(dx, dz)
  if (len < 1e-4) {
    dx = 0
    dz = -1
  } else {
    dx /= len
    dz /= len
  }
  const want = id === 'magpie' ? 14 : id === 'windsor' ? 32 : 42
  const other = [anchorLocal[0] + dx * want, anchorLocal[1] + dz * want]
  const hit = clipSegment(anchorLocal[0], anchorLocal[1], other[0], other[1], box)
  const end = hit
    ? [anchorLocal[0] + (other[0] - anchorLocal[0]) * hit[1], anchorLocal[1] + (other[1] - anchorLocal[1]) * hit[1]]
    : anchorLocal
  if (hypot(end[0] - anchorLocal[0], end[1] - anchorLocal[1]) < 8) {
    // If standing right against the far edge, step inward slightly instead.
    const cx = (box[0] + box[1]) / 2, cz = (box[2] + box[3]) / 2
    const ix = cx - anchorLocal[0], iz = cz - anchorLocal[1]
    const il = hypot(ix, iz) || 1
    const d = min(want * 0.7, il)
    const pt = [anchorLocal[0] + (ix / il) * d, anchorLocal[1] + (iz / il) * d]
    return fromEnd ? [pt, anchorLocal] : [anchorLocal, pt]
  }
  return fromEnd ? [end, anchorLocal] : [anchorLocal, end]
}

// Softly round sharp street corners with a tiny quadratic fillet so the
// aerial route reads like hand-drawn ink rather than rigid polygons.
function filletCorners(pts, radius = 3.2, waterSegment = null) {
  if (pts.length < 3) return pts
  const near = (a, b) => hypot(a[0] - b[0], a[1] - b[1]) < 1.5
  const out = [pts[0]]
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1], b = pts[i], c = pts[i + 1]
    // Preserve exact stair embark/land vertices on a wherry crossing.
    if (waterSegment && (near(b, waterSegment[0]) || near(b, waterSegment[1]))) {
      out.push(b)
      continue
    }
    const la = hypot(b[0] - a[0], b[1] - a[1])
    const lb = hypot(c[0] - b[0], c[1] - b[1])
    if (la < 2 || lb < 2) {
      out.push(b)
      continue
    }
    const ux = (b[0] - a[0]) / la, uz = (b[1] - a[1]) / la
    const vx = (c[0] - b[0]) / lb, vz = (c[1] - b[1]) / lb
    // Skip rounding if nearly straight.
    if (ux * vx + uz * vz > 0.96) {
      out.push(b)
      continue
    }
    const r = min(radius, la * 0.35, lb * 0.35)
    const p0 = [b[0] - ux * r, b[1] - uz * r]
    const p2 = [b[0] + vx * r, b[1] + vz * r]
    for (let k = 0; k <= 3; k++) {
      const t = k / 3, m = 1 - t
      out.push([
        m * m * p0[0] + 2 * m * t * b[0] + t * t * p2[0],
        m * m * p0[1] + 2 * m * t * b[1] + t * t * p2[1],
      ])
    }
  }
  out.push(pts.at(-1))
  return out
}

// Build a subdivided 3D path ready for smooth elevation tracking, arc-length
// sampling, and water-leg colouring.
// `waterSegment` is optional [startPt, endPt] in the same local frame.
export function buildPath(rawPoints, groundFn, waterSegment = null, maxSeg = 10) {
  const cleaned = filletCorners(cleanPolyline(rawPoints, 0.45), 3.2, waterSegment)
  if (cleaned.length < 2) {
    const p = cleaned[0] || [0, 0]
    const y = groundFn(p[0], p[1])
    return { points: [[p[0], y, p[1]]], cum: [0], length: 0, waterRange: null }
  }
  const points = []
  const cum = []
  let total = 0
  let waterRange = null
  const near = (a, b) => hypot(a[0] - b[0], a[1] - b[1]) < 1.5

  for (let i = 0; i < cleaned.length - 1; i++) {
    const a = cleaned[i], b = cleaned[i + 1]
    const segLen = hypot(b[0] - a[0], b[1] - a[1])
    if (segLen < 1e-5) continue
    const isWater = !!waterSegment && near(a, waterSegment[0]) && near(b, waterSegment[1])
    const startS = total
    const steps = max(1, Math.ceil(segLen / maxSeg))
    for (let k = i === 0 ? 0 : 1; k <= steps; k++) {
      const f = k / steps
      const x = a[0] + (b[0] - a[0]) * f
      const z = a[1] + (b[1] - a[1]) * f
      const y = groundFn(x, z)
      if (points.length) {
        const prev = points.at(-1)
        total += hypot(x - prev[0], z - prev[2])
      }
      points.push([x, y, z])
      cum.push(total)
    }
    if (isWater) waterRange = [startS, total]
  }
  return { points, cum, length: total, waterRange }
}

function pointAt(path, s) {
  const { points, cum, length } = path
  if (points.length <= 1 || length <= 0) return points[0] || [0, 0, 0]
  const clamped = clamp(s, 0, length)
  let lo = 0, hi = cum.length - 1
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (cum[mid] <= clamped) lo = mid
    else hi = mid
  }
  const span = cum[hi] - cum[lo]
  const f = span > 1e-6 ? (clamped - cum[lo]) / span : 0
  const a = points[lo], b = points[hi]
  return [
    a[0] + (b[0] - a[0]) * f,
    a[1] + (b[1] - a[1]) * f,
    a[2] + (b[2] - a[2]) * f,
  ]
}

export function samplePath(path, s) {
  const { length, waterRange } = path
  const clamped = clamp(s, 0, length)
  const p = pointAt(path, clamped)
  // Smooth tangent over a short window so Will's directional chevron turns
  // cleanly around 90° street corners instead of snapping.
  const span = min(3.2, length * 0.25)
  const a = pointAt(path, max(0, clamped - span))
  const b = pointAt(path, min(length, clamped + span))
  let tx = b[0] - a[0], tz = b[2] - a[2]
  const l = hypot(tx, tz)
  if (l > 1e-5) {
    tx /= l
    tz /= l
  } else {
    tx = 0
    tz = -1
  }
  const onWater = !!waterRange && clamped >= waterRange[0] && clamped <= waterRange[1]
  return { x: p[0], y: p[1], z: p[2], tx, tz, onWater }
}

// Smooth ground-focus point for the aerial camera: the average of the route a
// little behind and a little ahead of the marker. The stretch averaged grows
// with the route, since a long one is flown faster and a short stretch would
// turn each street corner into a lurch. It tapers to nothing at both ends, so
// the camera leaves and lands squarely on Will.
const spread = Array.from({ length: 13 }, (_, i) => i / 6 - 1)
const share = spread.map((o) => 1 + Math.cos(PI * o * 0.92))
const whole = share.reduce((a, b) => a + b)
export function smoothedFocus(path, s, maxWindow = clamp(path.length * 0.2, 26, 130)) {
  const { length } = path
  if (length <= 1) {
    const p = pointAt(path, 0)
    return { x: p[0], y: p[1], z: p[2] }
  }
  const frac = clamp(s / length, 0, 1)
  const win = min(maxWindow, length * 0.28) * sin(PI * frac)
  let x = 0, y = 0, z = 0
  for (let i = 0; i < spread.length; i++) {
    const p = pointAt(path, s + spread[i] * win)
    const w = share[i] / whole
    x += p[0] * w
    y += p[1] * w
    z += p[2] * w
  }
  return { x, y, z }
}

// Aerial height, look-down elevation angle, and duration for a leg.
export function flightProfile(length, legKind = 'full', districtId = 'city') {
  let height
  if (districtId === 'magpie') height = 44
  else if (districtId === 'windsor') height = 68
  else if (districtId === 'city' || districtId === 'bank') height = clamp(96 + length * 0.11, 98, 152)
  else height = clamp(74 + length * 0.14, 76, 94)

  let duration
  if (legKind === 'depart') duration = clamp(0.88 + sqrt(length) * 0.05, 1, 1.7)
  else if (legKind === 'arrive') duration = clamp(0.96 + sqrt(length) * 0.065, 1.2, 2.1)
  else duration = clamp(1.3 + sqrt(length) * 0.085, 1.5, 3.9)

  return {
    height,
    // Oblique ~64° look-down matching the painterly rooftop perspective.
    angle: 1.12,
    fov: 40,
    duration,
  }
}

// Evaluate lift (0..1), path progress (0..1), mist veil (0..1), and overlay
// opacity (0..1) at normalized leg time u in [0, 1].
export function legCurves(u, legKind = 'full') {
  const t = clamp(u, 0, 1)
  if (legKind === 'depart') {
    const lift = quintic(clamp(t / 0.38, 0, 1))
    const p = clamp((t - 0.06) / 0.94, 0, 1)
    // Accelerate smoothly out along the departure street into the mist.
    const pathT = p * p * (1.45 - 0.45 * p)
    const veil = smoothstep(t, 0.72, 1.0)
    const overlay = smoothstep(lift, 0.14, 0.44) * (1 - smoothstep(veil, 0.15, 0.85))
    return { lift, pathT, veil, overlay }
  }
  if (legKind === 'arrive') {
    const lift = quintic(clamp((1 - t) / 0.42, 0, 1))
    const p = clamp(t / 0.86, 0, 1)
    // Decelerate smoothly as Will glides into the destination.
    const inv = 1 - p
    const pathT = 1 - inv * inv * inv
    const veil = 1 - smoothstep(t, 0.0, 0.28)
    const overlay = smoothstep(lift, 0.14, 0.46) * (1 - smoothstep(veil, 0.15, 0.85))
    return { lift, pathT, veil, overlay }
  }
  // Full continuous flight: smooth overlapping climb, glide, and descent.
  const rise = quintic(clamp(t / 0.28, 0, 1))
  const fall = quintic(clamp((1 - t) / 0.30, 0, 1))
  const lift = min(rise, fall)
  const pathT = quintic(clamp((t - 0.08) / 0.82, 0, 1))
  const overlay = smoothstep(lift, 0.14, 0.44)
  return { lift, pathT, veil: 0, overlay }
}
