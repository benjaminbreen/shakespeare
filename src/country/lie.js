// The lie of the land outside London: where the town's own ground ends, the
// course of the Thames, and the height of every hill. Nothing here touches
// three.js, so the checks can load it.
//
// The numbers are the City's: +X north, +Z east, a unit a metre, height 0 the
// paving of Cheapside. The country has no edge. Everything about a spot is
// worked out from its two numbers, so nothing is stored and a field is the
// same field however Will comes to it.
import { frame } from '../world/thames.js'
import { wharfEdge, fall, water } from '../south/plan.js'

const { floor, hypot, max, min, sqrt, imul } = Math

export const smooth = (v, a, b) => {
  const u = max(0, min(1, (v - a) / (b - a)))
  return u * u * (3 - 2 * u)
}
// A number from 0 to 1 for a pair of whole numbers. `salt` gives another.
export function toss(i, j, salt = 0) {
  let h = imul(i | 0, 374761393) ^ imul(j | 0, 668265263) ^ imul(salt | 0, 1274126177)
  h = imul(h ^ (h >>> 13), 1274126177)
  h = imul(h ^ (h >>> 15), 1935289751)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
// Smooth noise from -1 to 1 with swells about `size` metres across.
export function swell(x, z, size, salt) {
  const u = x / size, v = z / size, i = floor(u), j = floor(v), a = u - i, b = v - j
  const p = a * a * a * (a * (a * 6 - 15) + 10), q = b * b * b * (b * (b * 6 - 15) + 10)
  const k = toss(i, j, salt), l = toss(i + 1, j, salt), m = toss(i, j + 1, salt), n = toss(i + 1, j + 1, salt)
  return 2 * (k + (l - k) * p + (m - k) * q + (k - l - m + n) * p * q) - 1
}

// London's own ground: the City and its suburbs with the river before them,
// and Southwark. Roads, houses and yards inside it belong to src/london.
export const city = { x: frame.x, X: 430, z: -840, Z: 620 }
export const bank = { x: frame.x - 324, X: frame.x, z: frame.z - 85, Z: frame.z + 435 }
const off = (b, x, z) => {
  const u = max(b.x - x, x - b.X, 0), v = max(b.z - z, z - b.Z, 0)
  return u && v ? hypot(u, v) : u || v
}
// How far a point lies outside London, in metres. Nought inside it.
export const beyond = (x, z) => min(off(city, x, z), off(bank, x, z))

// The Thames. Past Charing it turns south to Lambeth and Chelsea; below
// Limehouse it runs south about the marshes to Greenwich and back. The bends
// are those of the real river at the size of this London, which is about a
// third. Farther off it goes on winding as it likes.
const course = [
  [-3300, -1010], [-2750, -1230], [-2330, -1420], [-1930, -1330], [-1560, -1110], [-1220, -760], [-1000, -420], [-840, -308.45],
  [620, -308.45], [820, -322], [1130, -330], [1420, -520], [1690, -880], [1950, -985], [2230, -760], [2520, -470], [2900, -470], [3300, -640],
]
const mid = (wharfEdge + frame.x) / 2, across = (wharfEdge - frame.x) / 2
const slopes = course.map(([z, x], i) => {
  // Level at both ends of the reach through London.
  if (z === -840 || z === 620) return 0
  const a = course[max(0, i - 1)], b = course[min(course.length - 1, i + 1)]
  return (b[1] - a[1]) / (b[0] - a[0])
})
const wander = (z) => 300 * swell(z, 0, 1500, 91) + 190 * swell(z, 0, 640, 92)
const first = course[0], last = course.at(-1)
const river = { x: 0, half: 0, slope: 0 }
function centre(z) {
  if (z >= -840 && z <= 620) return mid
  if (z < first[0]) return first[1] + (wander(z) - wander(first[0])) * smooth(first[0] - z, 0, 900) + slopes[0] * (z - first[0]) * (1 - smooth(first[0] - z, 0, 700))
  if (z > last[0]) return last[1] + (wander(z) - wander(last[0])) * smooth(z - last[0], 0, 900) + slopes.at(-1) * (z - last[0]) * (1 - smooth(z - last[0], 0, 700))
  let i = 1
  while (course[i][0] < z) i++
  const [z0, x0] = course[i - 1], [z1, x1] = course[i], h = z1 - z0, t = (z - z0) / h, s = 1 - t
  return x0 * (1 + 2 * t) * s * s + x1 * t * t * (3 - 2 * t) + h * (slopes[i - 1] * t * s * s - slopes[i] * t * t * s)
}
// Its middle, half its width, and how it slants there. It narrows upstream
// and widens towards the sea.
export function thames(z) {
  river.x = centre(z)
  river.half = across * (1 + 0.55 * smooth(z, 900, 4200) - 0.3 * smooth(-z, 1100, 4200))
  river.slope = z >= -840 && z <= 620 ? 0 : (centre(z + 1) - centre(z - 1)) / 2
  return river
}
// How far a point lies from the water: above nought on the north bank, below
// it on the south, and nought between the banks. `inside` is then the depth
// of the point within the stream.
const shore = { north: true, off: 0, inside: 0 }
export function bankside(x, z) {
  const { x: c, half, slope } = thames(z)
  // Close by, square to the stream; from far off straight across, so that a
  // bend does not score lines over the hills.
  const e = (x - c) / half, near = 1 - smooth(e * e, 4, 60)
  const d = (x - c) / sqrt(1 + slope * slope * near)
  shore.north = d > 0
  shore.off = max(0, (d > 0 ? d : -d) - half)
  shore.inside = max(0, half - (d > 0 ? d : -d))
  return shore
}

export const marsh = frame.y
// The height of the ground outside London. It leaves the town's edge at the
// town's own height and grows into hills as it goes: gravel terraces and clay
// hills to the north, a flat marsh and then rising ground to the south.
export function lie(x, z) {
  const d = beyond(x, z), { north, off: r, inside } = bankside(x, z)
  if (inside > 0) return water - min(2.6, 0.25 + inside * 0.42)
  const out = smooth(d, 0, 210)
  let y
  if (north) y = fall(wharfEdge + r)
  else y = marsh + (9 * smooth(r, 260, 1100) + 5 * smooth(r, 900, 2200)) * out
  if (out) {
    const inland = north ? smooth(r, 90, 620) : smooth(r, 260, 1150)
    const far = smooth(d, 420, 1900)
    const hill = (0.6 + swell(x, z, 760, 11)) * 15 + swell(x, z, 310, 12) * 7.5
    const down = max(0, swell(x + 400, z, 1900, 13) + 0.2) * 74 * far
    y += (hill * inland + down * inland) * out
    y += swell(x, z, 96, 14) * 1.5 * out * (0.25 + 0.75 * inland)
    // The river's own meadows never fall below the spring tides.
    y = max(y, marsh + 0.25 * swell(x, z, 60, 15) * out)
  }
  // A sloping bank, except where a wharf or the quay ends the town.
  if (d > 0 && r < 7) {
    const top = y, u = smooth(r, 0, north ? 7 : 3.4)
    y = water - 0.22 + (top - water + 0.22) * (u + (1 - u) * (1 - smooth(d, 0, 9)))
  }
  return y
}
