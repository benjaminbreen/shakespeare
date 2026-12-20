import { DataTexture, LinearFilter, RedFormat } from 'three'
import { bounds, streets } from './plan.js'

// Bake distance to the nearest cart track once. The map, trampled earth
// and the route checks all use the same bends and gaps between houses.
export function roadField() {
  const scale = 4
  const width = (bounds.east - bounds.west) * scale,
    height = bounds.south * scale
  const distances = new Uint8Array(width * height).fill(255)
  const { min, max, hypot } = Math
  for (const { points, width: span = 4 } of streets) {
    const density = 32 * 4 / span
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
          const idx = row * width + col
          distances[idx] = min(distances[idx], density * hypot(a - t * dx, b - t * dz))
        }
      }
    }
  }
  const map = new DataTexture(distances, width, height, RedFormat)
  map.magFilter = map.minFilter = LinearFilter
  map.needsUpdate = true
  return { map, rect: [bounds.west, 0, bounds.east - bounds.west, bounds.south] }
}
