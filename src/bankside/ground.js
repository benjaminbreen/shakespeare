import { DataTexture, LinearFilter, RGFormat } from 'three'
import { bounds, streets } from './plan.js'
import { borough } from '../london/borough.js'
import { toLocal, frame } from '../world/thames.js'
import { westWater, eastWater } from '../world/riverways.js'

// Bake distance to the nearest cart track once. The map, trampled earth
// and the route checks all use the same bends and gaps between houses.
let made = null
export function roadField() {
  if (made) return made
  const scale = 3
  const width = (bounds.east - bounds.west) * scale,
    height = bounds.south * scale
  const distances = new Uint8Array(2 * width * height).fill(255)
  const { min, max, hypot } = Math
  const paths = borough.map(q => ({ ...q, points: q.points.map(([n,e]) => toLocal(n,e)) }))
  for (const { points, width: span = 4, name } of [...streets, ...paths]) {
    const density = 32 * 4 / span
    const beaten = span <= 2.5 ? 0 : span < 3.5 || name === 'Long Lane' ? 84 : 255
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1],
        [X, Z] = points[i]
      const dx = X - x,
        dz = Z - z,
        d = dx * dx + dz * dz
      const left = max(0, Math.floor((min(x, X) - bounds.west - 8) * scale))
      const right = min(width, Math.ceil((max(x, X) - bounds.west + 8) * scale))
      const top = max(0, Math.floor((min(z, Z) - 8) * scale))
      const bottom = min(height, Math.ceil((max(z, Z) + 8) * scale))
      for (let row = top; row < bottom; row++) {
        const b = (row + 0.5) / scale - z
        for (let col = left; col < right; col++) {
          const a = (col + 0.5) / scale + bounds.west - x
          const t = max(0, min(1, (a * dx + b * dz) / d))
          const idx = 2 * (row * width + col)
          const dist = density * hypot(a - t * dx, b - t * dz)
          if (dist < distances[idx]) {
            distances[idx] = dist
            distances[idx+1] = beaten
          }
        }
      }
    }
  }
  const map = new DataTexture(distances, width, height, RGFormat)
  map.magFilter = map.minFilter = LinearFilter
  map.needsUpdate = true
  made = { map, rect: [bounds.west, 0, bounds.east - bounds.west, bounds.south],
    west: westWater-frame.z-156, east: eastWater-frame.z+156, south: bounds.south+142 }
  return made
}

const step = (a, b, v) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
// How green the lane ground is at a point in the bank's numbers, 0 to 1: the
// gardens and fields of its shader (lane.js, "Quay and lane"), without the
// noise. For the sward (london/sward.js).
export function gardenAt(x, z) {
  const { map, rect, west, east, south } = roadField()
  if (x < west || x > east || z < 0 || z > south) return 0
  const { width, height, data } = map.image
  const u = (x - rect[0]) / rect[2], v = (z - rect[1]) / rect[3]
  let off = 8, carts = 1
  if (u >= 0 && u < 1 && v >= 0 && v < 1) {
    const i = 2 * (Math.floor(v * height) * width + Math.floor(u * width))
    off = (data[i] / 255) * 7.969
    carts = data[i + 1] / 255
  }
  const { max, min, abs } = Math
  let green = step(68, 86, z) * (1 - step(62, 93, x))
  green = max(green, step(13, 41, z) * (1 - step(-36, -10, x)))
  green = max(green, 0.83 * step(28, 49, z) * (1 - step(5, 17, abs(x - 32))))
  green = max(green, 1 - step(4, 7, max(abs(x - 65), abs(z - 38) * 0.42)))
  const fields = max(step(114, 142, z), step(187, 214, x), 1 - step(-94, -80, x))
  green = max(green, fields * step(0.68, 3.3, off + 1.2 * (1 - carts)))
  return min(1, green * step(1.18, 3.41, off))
}
