// The bare head beneath the face, the hair and the hat.
const { sin, cos, min, max, hypot, PI } = Math
const mix = (a, b, t) => a + (b - a) * t
const sat = (t) => min(1, max(0, t))
const ss = (t) => sat(t) ** 2 * (3 - 2 * sat(t))

// Horizontal cuts. The lower jaw turns in below the ear. The upper
// sections meet the same hair and hat blocks for every face.
export const skull = [
  [-0.085, 0.005, 0.106, 0.094],
  [-0.078, 0.048, 0.146, 0.056],
  [-0.057, 0.087, 0.168, 0.006],
  [-0.034, 0.110, 0.169, -0.033],
  [-0.010, 0.123, 0.169, -0.060],
  [0.016, 0.132, 0.174, -0.088],
  [0.046, 0.142, 0.176, -0.116],
  [0.078, 0.151, 0.175, -0.148],
  [0.107, 0.157, 0.173, -0.168],
  [0.135, 0.16, 0.170, -0.182],
  [0.158, 0.162, 0.173, -0.189],
  [0.181, 0.164, 0.177, -0.191],
  [0.222, 0.166, 0.174, -0.185],
  [0.257, 0.16, 0.161, -0.172],
  [0.294, 0.144, 0.136, -0.15],
  [0.325, 0.115, 0.103, -0.121],
  [0.349, 0.072, 0.06, -0.089],
  [0.361, 0.001, -0.015, -0.016],
]

// Interpolate slopes in height units. The closely spaced cuts at the
// nostrils can then meet the much longer bridge without a hard corner.
export function section(points, y, axis) {
  let i = 0
  while (i < points.length - 2 && y > points[i + 1][0]) i++
  const a = points[i], b = points[i + 1]
  const lo = points[max(0, i - 1)], hi = points[min(i + 2, points.length - 1)]
  const h = b[0] - a[0], t = sat((y - a[0]) / h)
  const slope = (l, m, r) =>
    (m[axis] - l[axis]) * (r[axis] - m[axis]) <= 0 ? 0 : (r[axis] - l[axis]) / (r[0] - l[0])
  const m = h * slope(lo, a, b), n = h * slope(a, b, hi)
  return mix(a[axis], b[axis], ss(t)) + t * (1 - t) * (m * (1 - t) - n * t)
}

// How far the bone lies from the middle of the head in every direction, so
// that hair can be combed over it. Measured once, for a head of plain
// proportions: the portrait stretches hair and skin together afterwards.
export const middle = [0, 0.171, -0.006]
const around = 24, down = 34, lowest = 2.75
let table
function measure() {
  const cuts = Array.from({ length: 91 }, (_, i) => {
    const y = -0.085 + (i / 90) * 0.446
    return [section(skull, y, 1), section(skull, y, 2), section(skull, y, 3)]
  })
  const inside = (x, y, z) => {
    if (y >= 0.361 || y <= -0.085) return false
    const h = ((y + 0.085) / 0.446) * 90, i = min(89, Math.floor(h))
    const [w, f, r] = cuts[i].map((v, k) => mix(v, cuts[i + 1][k], h - i))
    return (x / w) ** 2 + ((2 * z - f - r) / (f - r)) ** 2 < 1
  }
  table = new Float32Array((around + 1) * (down + 1))
  for (let j = 0; j <= down; j++)
    for (let i = 0; i <= around; i++) {
      const a = (i / around) * PI, t = (j / down) * lowest
      let near = 0.03, far = 0.3
      for (let k = 0; k < 11; k++) {
        const r = (near + far) / 2
        if (inside(r * sin(t) * sin(a), middle[1] + r * cos(t), middle[2] + r * sin(t) * cos(a))) near = r
        else far = r
      }
      table[j * (around + 1) + i] = near
    }
}
// `a` is the angle round from the face and `t` the angle down from the crown.
export function boneAt(a, t) {
  if (!table) measure()
  let u = Math.abs(a) % (2 * PI)
  if (u > PI) u = 2 * PI - u
  u *= around / PI
  const v = sat(t / lowest) * down
  const i = min(around - 1, Math.floor(u)), j = min(down - 1, Math.floor(v))
  const w = around + 1, k = j * w + i
  return mix(mix(table[k], table[k + 1], u - i), mix(table[k + w], table[k + w + 1], u - i), v - j)
}
// The same two angles, and the distance from the middle, of a point.
export function bearingOf([x, y, z]) {
  const dy = y - middle[1], dz = z - middle[2]
  const r = hypot(x, dy, dz) || 1e-6
  return [Math.atan2(x, dz), Math.acos(max(-1, min(1, dy / r))), r]
}
export function scalpAt(a, t, lift = 0) {
  const r = boneAt(a, t) + lift
  return [r * sin(t) * sin(a), middle[1] + r * cos(t), middle[2] + r * sin(t) * cos(a)]
}
