// Plate on the lowered shop shutter and along Goldsmiths’ Row. The foot,
// stem and raised bowl share rings, so the same window glints across them.
// The partly gilt London cup in Gold.md suggests the lip and cover.
import { Matrix4 } from 'three'
import { turned } from './turnery.js'

// Heights, radii, shade and alternating facets. A sunk centre leaves a
// narrow, raised boss on the charger and a dark hollow inside an open cup.
const charger = [
  [0.028, 0.182, 0.63], [0.034, 0.184, 1.4], [0.027, 0.157, 0.72, 0.64],
  [0.022, 0.137, 1.13], [-0.012, 0.108, 0.44], [-0.008, 0.051, 1.28],
  [0.011, 0.037, 0.87, 0.49], [0.018, 0, 1.48],
]
const salt = [
  [0, 0.089, 0.54], [0.009, 0.092, 1.24], [0.037, 0.053, 0.95],
  [0.047, 0.065, 0.54], [0.071, 0.116, 0.75, 0.67], [0.124, 0.14, 0.85],
  [0.139, 0.151, 1.4], [0.132, 0.133], [0.085, 0.091, 0.39], [0.072, 0, 0.58],
]
const stem = [[0, 0.081, 0.62], [0.012, 0.081, 1.32], [0.038, 0.023, 0.93],
  [0.089, 0.013, 0.65], [0.106, 0.038, 1.53], [0.134, 0.022, 0.54]]
const cup = [...stem, [0.17, 0.079, 0.83, 0.63], [0.228, 0.093, 0.89],
  [0.298, 0.114, 1.34], [0.292, 0.101, 0.56], [0.197, 0.054, 0.26], [0.178, 0, 0.1]]
const covered = [...stem, [0.159, 0.076, 0.78, 0.45], [0.265, 0.112, 1.05],
  [0.287, 0.12, 0.57], [0.298, 0.125, 1.49], [0.344, 0.066, 0.67, 0.67],
  [0.348, 0.014], [0.38, 0.026, 1.48], [0.401, 0, 1.13]]
const tilt = new Matrix4().makeRotationX(1.32)

export function plate(b, x, y, z, scale, color, type, width = 1) {
  const profile = [cup, covered, salt, charger][type]
  const sides = profile === charger ? 12 : z < 0 ? 8 : 10, n = b.round?.(sides) ?? sides
  if (profile === charger) {
    const saved = b.frame
    b.frame = saved.clone().multiply(tilt.setPosition(x, y + 0.18 * scale, z))
    turned(b, 0, 0, 0, profile, color, 'metal', sides, scale)
    b.frame = saved
  } else turned(b, x, y, z, profile, color, 'metal', sides, width * scale, scale)
  // Apply gilt only to a few rings. A single batch serves the whole shop.
  const { color: rgb } = b.bins.get('metal')
  const start = rgb.length - 3 * (n + 1) * profile.length
  const gilding = [[1, 4, 8], [1, 4, 9, 12, 13], [1, 6], [1, 6]][type]
  for (const j of gilding)
    for (let i = 0; i <= n; i++) {
      const k = start + (i * profile.length + j) * 3
      rgb[k] *= 1.53
      rgb[k + 1] *= 0.83
      rgb[k + 2] *= 0.23
    }
}
