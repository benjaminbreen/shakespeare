// Profiles are measured from the foot. The third column is the shade
// under a lip, inside a pot or at a change of tool on a turned leg.
// Share the indexed rings across a dresser full of vessels.
import { LatheGeometry, Vector2, Vector3, CatmullRomCurve3, TubeGeometry } from 'three'

import { shadowOnBoard } from './underfoot.js'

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

export function turned(b, x, y, z, shape, color, skin, n, scale = 1, height = scale) {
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
      rgb[p++] *= k
      rgb[p++] *= k
      rgb[p++] *= k
    }
  }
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
  b.add(onShelf ? strap : handle, x, y, z, w, h, w * 1.48, c, null, 'glaze')
  if (onShelf) return
  // Pale slip bands follow the curvature of the shoulder.
  for (let i = 0; i < 2; i++)
    b.cyl(x, y + h * (0.158 + i * 0.009), z, w * (0.0728 - i * 0.0056), w * (0.075 - i * 0.0056),
      0.0035 * h, 0xe7bd77, 18, null, 'glaze')
}

export function dish(b, x, y, z, r, color, food, onShelf) {
  turned(b, x, y, z, onShelf ? storeBowl : bowl, color, 'glaze', onShelf ? 8 : 16, r)
  if (food) b.cyl(x, y + 0.48 * r, z, r * 0.87, r * 0.85, 0.01 * r, food, onShelf ? 8 : 16)
}

export function beaker(b, x, y, z, c, metal) {
  turned(b, x, y, z, cup, c, metal ? 'metal' : 'glaze', 12)
  b.cyl(x, y + 0.124, z, 0.049, 0.047, 0.002, 0x452010, 14)
}

export function standingCup(b, x, y, z, color, onShelf) {
  turned(b, x, y, z, chalice, color, 'metal', onShelf ? 8 : 16)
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
  turned(b, 0, 0.078, 0, column, brass, 'metal', 10)
  b.cyl(0, 0.52, 0.025, 0.009, 0.009, 0.576, gold, 7, [0, 0, Math.PI / 2 + 0.079], 'metal')
  b.cyl(0, 0.52, 0.025, 0.021, 0.023, 0.071, brass, 9, [Math.PI / 2, 0, 0], 'metal')
  b.cyl(-0.005, 0.583, 0.047, 0.002, 0.008, 0.12, 0x393135, 5, [0, 0, 0.079], 'metal')
  for (const j of [-1, 1]) {
    const y = 0.163 + j * 0.021, x = j * 0.266
    turned(b, x, y, 0.025, pan, brass, 'metal', 16)
    for (let i = 0; i < 3; i++) {
      const t = 2 * Math.PI * i / 3
      b.rod([x, y + 0.357, 0.025], [x + 0.117 * cos(t), y + 0.038, 0.025 + 0.117 * sin(t)], 0.0018, 0xdbc495, 4)
    }
    if (j < 0) {
      b.cyl(x, y + 0.024, 0.025, 0.032, 0.041, 0.036, gold, 10, null, 'metal')
      b.cyl(x, y + 0.051, 0.025, 0.016, 0.009, 0.019, brass, 7, null, 'metal')
    } else {
      for (let i = 0; i < 5; i++)
        b.cyl(x + 0.005 * sin(i), y + 0.009 + i * 0.005, 0.025, 0.037, 0.037, 0.0046,
          i % 2 ? 0xa8a59e : 0xd1cdc2, 13, null, 'metal')
      b.cyl(x, y + 0.032, 0.025, 0.026, 0.026, 0.002, 0xa09a92, 12, null, 'metal')
    }
  }
}

// A flattened base, browned shoulder and paler crown. The splits in the
// crust follow the actual dome instead of hovering above a round loaf.
const crust = [[0,0.74,0.37],[0.09,0.91,0.69],[0.29,1,0.91],[0.6,0.939,1],
  [0.793,0.706,1.16],[0.912,0.416,1.35],[0.961,0.005,1.29]]

export function splitLoaf(b, x, y, z, r, small = false) {
  b.local(x, y, z, 0.16 * sin(x * 11 + z * 7), () => {
    const color = 0xb5632d
    turned(b, 0, 0, 0, crust, color, 'base', small ? 13 : 18, r)
    for (const i of [-1,0,1]) {
      const cut = (a, side) => {
        const w = 0.078 * (1 - a * a)
        const u = i * 0.422 + w * side + a * 0.061
        const v = a * (i ? 0.393 : 0.456)
        const d = Math.hypot(u,v)
        const top = d < 0.416 ? 0.961 - 0.118 * d : 0.912 - 0.406 * (d - 0.416)
        return [r * u, r * (top + 0.016), r * v]
      }
      for (const side of [-1,1]) for (let j = -2; j < 2; j++) {
        const a = j/2, c = a + 0.5
        const pts = [cut(a,side), cut(a,0), cut(c,0), cut(c,side)]
        if (j === -2) pts.reverse()
        b.face(...pts, side < 0 ? 0xde9241 : 0xf5ce85, 'base')
      }
    }
  })
}
