// Profiles are measured from the foot. The third column is the shade
// under a lip, inside a pot or at a change of tool on a turned leg.
// Share the indexed rings across a dresser full of vessels.
import { pitcherMarks, cupMarks, bowlMarks } from './room-goods.js'
import { cupDetails } from './plate.js'
import { wall, strap as flatHandle } from './wheelwork.js'
import { LatheGeometry, Vector2, Vector3, CatmullRomCurve3, TubeGeometry } from 'three'

import { shadowOnBoard } from './underfoot.js'
import { wheel } from '../things/fine/draw.js'
import { tone, ring } from './shapes.js'
import { of } from '../things/fine/details.js'
import { disc } from './wheelwork.js'

const { sin, cos } = Math
const cache = new WeakMap()

function rings(profile, n) {
  const shapes = cache.get(profile) || new Map()
  if (shapes.has(n)) return shapes.get(n)
  const geo = new LatheGeometry(profile.map(([h, r]) => new Vector2(r, h)), n)
  const { uv } = geo.attributes
  // Let the grain run up the leg. A pot's stipple uses the same coordinates.
  for (let i = 0; i <= n; i++) {
    for (let j = 0; j < profile.length; j++) {
      const [h] = profile[j]
      uv.setXY(i * profile.length + j, h * 0.73, i / n)
    }
  }
  shapes.set(n, geo)
  cache.set(profile, shapes)
  return geo
}

// `gilt` gives the rings that are gilded.
export function turned(b, x, y, z, shape, color, skin, n, scale = 1, height = scale, gilt = null) {
  if (b.near) return finely(b, x, y, z, shape, color, skin, n, scale, height, gilt)
  if (b.boards && (skin === 'metal' || skin === 'glaze') && shape[0][0] === 0 && shape[0][1] > 0) {
    shadowOnBoard(b, x, y, z, 2 * shape[0][1] * scale)
  }
  n = b.round?.(n) ?? n
  const geo = rings(shape, n)
  b.add(geo, x, y, z, scale, height, scale, color, null, skin)
  const { color: rgb } = b.bins.get(skin)
  let p = rgb.length - geo.attributes.position.count * 3
  for (let i = 0; i <= n; i++) {
    for (let j = 0; j < shape.length; j++) {
      const [, , shade = 1, facets = 0] = shape[j]
      const k = shade + (i % 2 ? facets : 0)
      const g = gilt?.includes(j)
      rgb[p++] *= g ? k * 1.53 : k
      rgb[p++] *= g ? k * 0.83 : k
      rgb[p++] *= g ? k * 0.23 : k
    }
  }
}
// Seen closely, the flats on the stem of a cup are real ones.
function finely(b, x, y, z, shape, color, skin, n, scale, height, gilt) {
  const gold = 0xe0a840, lobes = n / 2
  const facets = shape.some((p) => p[3]) && ((a, row) => {
    const j = Math.floor(row), t = row - j, f = (shape[j][3] || 0) * (1 - t) + (shape[j + 1]?.[3] || 0) * t
    return 1 - 0.1 * f * Math.abs(sin(a * lobes))
  })
  wheel(b, x, y, z, shape.map(([h, r, k = 1], j) => (gilt?.includes(j) ? [h, r, k, 0, gold] : [h, r, k])), color, skin, scale, height, scale, null, 0, facets)
}

// The handle has a broad thumb rest rising out of the neck. Its tail
// sinks back into the wall of the belly rather than stopping in midair.
const bow = new CatmullRomCurve3([
  new Vector3(0.03, 0.224, 0),
  new Vector3(0.088, 0.238, 0),
  new Vector3(0.121, 0.221, 0),
  new Vector3(0.127, 0.175, 0),
  new Vector3(0.098, 0.131, 0),
  new Vector3(0.073, 0.116, 0),
])
const handle = new TubeGeometry(bow, 12, 0.011, 6)
const strap = new TubeGeometry(bow, 7, 0.012, 4)
const jug = [
  [0, 0.056, 0.39], [0.009, 0.06, 0.74], [0.015, 0.059], [0.018, 0.055, 0.62],
  [0.053, 0.079, 0.86], [0.098, 0.088], [0.143, 0.082], [0.182, 0.058],
  [0.195, 0.047, 0.85], [0.201, 0.045], [0.206, 0.048, 1.3], [0.21, 0.044, 0.84],
  [0.229, 0.043], [0.238, 0.05, 0.61], [0.249, 0.051], [0.253, 0.046, 1.26],
  [0.251, 0.038, 0.87], [0.235, 0.037, 0.28], [0.186, 0.037, 0.035], [0.17, 0.001, 0.02],
]
const storeJug = [jug[0], jug[2], jug[4], jug[5], jug[6], jug[9], jug[12], jug[14], jug[16], jug[19]]
const bowl = [
  [0, 0.48, 0.4], [0.062, 0.49, 0.68], [0.11, 0.58], [0.19, 0.74],
  [0.422, 0.94], [0.492, 0.964, 0.74], [0.53, 1], [0.592, 0.995, 1.39],
  [0.6, 0.935, 1.33], [0.565, 0.905], [0.44, 0.852], [0.235, 0.647, 0.81], [0.16, 0.4, 0.77], [0.16, 0, 0.79],
]
const storeBowl = [bowl[0], bowl[2], bowl[4], bowl[6], bowl[8], bowl[10], bowl[12], bowl[13]]
const cup = [
  [0, 0.052, 0.51], [0.009, 0.057], [0.014, 0.056, 1.33], [0.019, 0.05, 0.72],
  [0.032, 0.047], [0.115, 0.055], [0.122, 0.057, 1.21], [0.128, 0.055, 0.87],
  [0.145, 0.057], [0.158, 0.06, 1.3], [0.162, 0.056], [0.162, 0.052], [0.153, 0.051, 0.48], [0.11, 0.044, 0.13],
]
const chalice = [
  [0, 0.079, 0.64], [0.009, 0.085], [0.017, 0.079, 1.34], [0.024, 0.038],
  [0.033, 0.022], [0.065, 0.013, 0.68], [0.084, 0.034, 0.66, 0.46], [0.097, 0.028],
  [0.107, 0.02], [0.12, 0.056, 0.75, 0.49], [0.151, 0.079, 0.72, 0.68], [0.192, 0.083, 0.8, 0.38],
  [0.204, 0.087], [0.218, 0.095, 1.24], [0.226, 0.094], [0.226, 0.088], [0.213, 0.084, 0.41],
  [0.172, 0.078, 0.16], [0.135, 0, 0.05],
]

// A fresh batch of pots has differences in firing, the size of the
// foot and the depth of the glaze. Keep their handles facing the aisle.
export function pitcher(b, x, y, z, s, c, onShelf) {
  const w = s * (0.97 + 0.077 * sin(x * 20 + z * 7))
  const h = s * (1 + 0.063 * cos(x * 13 - z))
  turned(b, x, y, z, onShelf ? storeJug : jug, c, 'glaze', onShelf ? 8 : 18, w, h)
  // Seen closely the handle is a flat strap along the same curve.
  if (!b.near) b.add(onShelf ? strap : handle, x, y, z, w, h, w * 1.48, c, null, 'glaze')
  else flatHandle(b, x, y, z, 1, [[0.036 * w, 0.224 * h], [0.15 * w, 0.262 * h], [0.142 * w, 0.14 * h], [0.074 * w, 0.116 * h]], 0.015 * w, 0.0085 * w, c, 'glaze', { n: 14, m: 8 })
  if (b.near) pitcherMarks(b, x, y, z, jug, w, h, c)
  if (onShelf) return
  // Pale slip bands follow the curvature of the shoulder.
  for (let i = 0; i < 2; i++)
    b.cyl(x, y + h * (0.158 + i * 0.009), z, w * (0.0728 - i * 0.0056), w * (0.075 - i * 0.0056),
      0.0035 * h, 0xe7bd77, 18, null, 'glaze')
}

export function dish(b, x, y, z, r, color, food, onShelf) {
  turned(b, x, y, z, onShelf ? storeBowl : bowl, color, 'glaze', onShelf ? 8 : 16, r)
  if (food) b.cyl(x, y + 0.48 * r, z, r * 0.87, r * 0.85, 0.01 * r, food, onShelf ? 8 : 16)
  if (b.near) bowlMarks(b, x, y, z, bowl, color, r)
}

export function beaker(b, x, y, z, c, metal) {
  turned(b, x, y, z, cup, c, metal ? 'metal' : 'glaze', 12)
  b.cyl(x, y + 0.124, z, 0.049, 0.047, 0.002, 0x452010, 14)
  if (b.near) cupMarks(b, x, y, z, cup, c, metal)
}

export function standingCup(b, x, y, z, color, onShelf) {
  turned(b, x, y, z, chalice, color, 'metal', onShelf ? 8 : 16)
  if (b.near) cupDetails(b, x, y, z, wall(chalice), 1, color, { band: 0.162, mark: 0.162, lip: 0.198, foot: null, gilt: false, lid: false })
}

// A balance carried on an iron stem, with a pointer at its pivot.
// The slope and the number of coins agree with the inspection text.
const column = [
  [0, 0.054, 0.58], [0.019, 0.053], [0.028, 0.031], [0.063, 0.022],
  [0.351, 0.014], [0.36, 0.024], [0.39, 0.023], [0.411, 0.012], [0.51, 0.013],
  [0.521, 0.023], [0.546, 0.011], [0.554, 0],
]
const pan = [
  [0, 0.052, 0.45], [0.028, 0.115], [0.034, 0.122], [0.042, 0.122, 1.21],
  [0.042, 0.115], [0.032, 0.11, 0.67], [0.006, 0.052], [0.006, 0],
]

export function scales({ b, box }) {
  const brass = 0xb27e37, gold = 0xeebc5d
  box(0, 0.034, 0, 0.343, 0.068, 0.237, 0x45201b)
  box(0, 0.067, 0, 0.323, 0.023, 0.217, 0x83512d)
  if (b.near) wheel(b, 0, 0.078, 0, column, brass, 'metal', 1, 1, 1, null, 20)
  else turned(b, 0, 0.078, 0, column, brass, 'metal', 10)
  disc(b, 0, 0.52, 0.025, 0.009, 0.009, 0.576, gold, b.near ? 14 : 7, [0, 0, Math.PI / 2 + 0.079])
  disc(b, 0, 0.52, 0.025, 0.021, 0.023, 0.071, brass, 24, [Math.PI / 2, 0, 0])
  disc(b, -0.005, 0.583, 0.047, 0.002, 0.008, 0.12, 0x393135, b.near ? 12 : 5, [0, 0, 0.079])
  for (const j of [-1, 1]) {
    const y = 0.163 + j * 0.021, x = j * 0.266
    if (b.near) wheel(b, x, y, 0.025, pan, brass, 'metal', 1, 1, 1, null, 36)
    else turned(b, x, y, 0.025, pan, brass, 'metal', 16)
    for (let i = 0; i < 3; i++) {
      const t = 2 * Math.PI * i / 3
      b.rod([x, y + 0.357, 0.025], [x + 0.117 * cos(t), y + 0.038, 0.025 + 0.117 * sin(t)], 0.0018, 0xdbc495, 4)
    }
    if (j < 0) {
      disc(b, x, y + 0.024, 0.025, 0.032, 0.041, 0.036, gold, 30)
      disc(b, x, y + 0.051, 0.025, 0.016, 0.009, 0.019, brass, 18)
    } else {
      for (let i = 0; i < 5; i++)
        disc(b, x + 0.005 * sin(i), y + 0.009 + i * 0.005, 0.025, 0.037, 0.037, 0.0046,
          i % 2 ? 0xa8a59e : 0xd1cdc2, b.near ? 32 : 13)
      disc(b, x, y + 0.032, 0.025, 0.026, 0.026, 0.002, 0xa09a92, 24)
    }
  }
  // Weights that nest one in the next, standing open beside the beam.
  for (const [r, h, k] of [[0.031, 0.03, 0.9], [0.024, 0.033, 1.1], [0.017, 0.036, 0.85], [0.01, 0.039, 1.15]]) {
    disc(b, 0.115, 0.079 + h / 2, 0.074, r, r * 0.86, h, tone(brass, k), b.near ? 24 : 7)
  }
  // A coin or two to be tried.
  disc(b, -0.1, 0.0805, 0.082, 0.015, 0.015, 0.0022, 0xc9c6bc, b.near ? 24 : 8)
  disc(b, -0.072, 0.0822, 0.09, 0.012, 0.012, 0.0022, gold, b.near ? 20 : 8, [0.14, 0, 0.1])
  if (!b.near) return
  of(b, 'plain', () => {
    // The cross that was on every English silver coin.
    b.box(-0.1, 0.0818, 0.082, 0.026, 0.0004, 0.0012, 0x6d6a62, [0, 0.4, 0])
    b.box(-0.1, 0.0818, 0.082, 0.0012, 0.0004, 0.026, 0x6d6a62, [0, 0.4, 0])
    for (const q of [0.009, 0.0135]) ring(b, -0.1, 0.0818, 0.082, q, 0.00035, 0x6d6a62, 'base', 30, true)
    ring(b, -0.072, 0.0836, 0.09, 0.0085, 0.0004, 0x8a6424, 'base', 24, true)
  })
  b.near.tell('Brass cup weights nest one inside the next, beside a coin or two.')
  if (b.near.some(0.5)) {
    of(b, 'linen', () => b.box(0.02, 0.082, 0.085, 0.05, 0.007, 0.033, 0xcbbd9c, [0, -0.3, 0]))
    of(b, 'cord', () => ring(b, 0.02, 0.0865, 0.085, 0.012, 0.0009, 0x7a5a3a, 'base', 16, true))
    b.near.tell('A little linen bag of coin lies tied by the foot of the balance.')
  }
}

// A flattened base, browned shoulder and paler crown. The splits in the
// crust follow the actual dome instead of hovering above a round loaf.
const crust = [[0,0.74,0.37],[0.09,0.91,0.69],[0.29,1,0.91],[0.6,0.939,1],
  [0.793,0.706,1.16],[0.912,0.416,1.35],[0.961,0.005,1.29]]
export { splitLoaf } from './victuals/bread.js'
