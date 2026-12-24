import { Color, MathUtils, Matrix3, Vector3 } from 'three'
import { sheet } from './sculpt.js'
import { kinds } from './surface.js'
import { S } from '../settings.js'

const { sin, cos, abs, min, max, hypot, PI } = Math
const ramp = MathUtils.smoothstep
const mix = MathUtils.lerp
const bell = (t) => Math.exp(-t * t)

// The palm, the thumb and the four fingers are separate pieces, since each
// finger turns on bones of its own. So that no join shows, all of them are
// laid over one solid hand (`flesh` below), in which the fingers and the
// thumb run into the palm with a soft fillet. Near a join both pieces lie on
// that same surface and take its slope for their light.
//
// The solid is drawn once, for a hand of the usual size hanging by the side:
// x toward the back of the hand, y upward from the wrist, z toward the thumb.
const digits = [0, 1, 2, 3].map((i) => ({
  length: [0.072, 0.08, 0.074, 0.059][i],
  width: [0.0107, 0.011, 0.0104, 0.0092][i],
  x: -0.004 * (1.5 - i) ** 2,
  y: -0.079 + (i === 3 ? 0.009 : 0),
  z: (1.5 - i) * 0.0205,
}))
// The girth of a finger from its tip to its root, as a share of its width.
// It swells at the two joints and narrows a little between them.
const girth = [
  [1.02, 0], [1.005, 0.29], [0.985, 0.5], [0.955, 0.67], [0.915, 0.79], [0.86, 0.86], [0.79, 0.885], [0.73, 0.9],
  [0.65, 0.865], [0.55, 0.9], [0.49, 0.965], [0.44, 0.985], [0.37, 0.955], [0.27, 0.94], [0.18, 0.955], [0.09, 1], [0, 1.03],
  [-0.13, 0.97], [-0.26, 0.7],
]
const between = (table, at, column = 1) => {
  for (let j = 1; j < table.length; j++) {
    const a = table[j - 1], b = table[j]
    if (at >= b[0] || j === table.length - 1) return mix(a[column], b[column], min(1, max(0, (at - a[0]) / (b[0] - a[0]))))
  }
}
// Half the thickness and half the breadth of the palm, from the wrist down
// to the webs between the fingers.
const slab = [
  [0.05, 0.0255, 0.0305], [0, 0.0225, 0.0285], [-0.014, 0.0195, 0.0288], [-0.03, 0.0175, 0.0325], [-0.048, 0.016, 0.0378],
  [-0.066, 0.0145, 0.0412], [-0.08, 0.0125, 0.0418], [-0.086, 0.0092, 0.0405], [-0.0915, 0.0052, 0.038], [-0.0945, 0.0012, 0.036],
]
// The knuckles stand in an arch, highest at the middle finger.
const arch = (y, z) => -0.004 * (z / 0.0205) ** 2 * ramp(-y, 0.02, 0.075)
const join = (a, b, k) => {
  const h = max(0, k - abs(a - b)) / k
  return min(a, b) - 0.25 * h * h * k
}
// A tapering limb with round ends.
const limb = (x, y, z, [ax, ay, az, ar], [bx, by, bz, br]) => {
  const ux = bx - ax, uy = by - ay, uz = bz - az
  const t = min(1, max(0, ((x - ax) * ux + (y - ay) * uy + (z - az) * uz) / (ux * ux + uy * uy + uz * uz)))
  return hypot(x - ax - t * ux, y - ay - t * uy, z - az - t * uz) - mix(ar, br, t)
}
function palmSolid(x, y, z) {
  const thick = between(slab, y), broad = between(slab, y, 2)
  const dx = abs(x - arch(y, z)) / thick, dz = abs(z) / broad
  let d = (Math.sqrt(Math.sqrt(dx ** 4 + 1.3 * dx * dx * dz * dz + dz ** 4)) - 1) * thick
  // The hollow of the palm.
  if (x < 0) d += 0.0032 * bell((z + 0.002) / 0.018) * bell((y + 0.052) / 0.022)
  // The mound of the thumb, and the lower one on the other side.
  d = join(d, limb(x, y, z, [-0.004, -0.006, 0.012, 0.0125], [-0.0145, -0.043, 0.0235, 0.0135]), 0.012)
  d = join(d, limb(x, y, z, [-0.006, -0.012, -0.0165, 0.0135], [-0.0105, -0.055, -0.0275, 0.0105]), 0.01)
  // The heads of the bones behind the four knuckles.
  for (const f of digits) d = join(d, hypot(x - f.x - 0.0052, 1.05 * (y - f.y + 0.0005), z - f.z) - 0.0092, 0.0055)
  return d
}
function fingerSolid(f, x, y, z) {
  const u = (f.y - y) / f.length
  return hypot(x - f.x, z - f.z) - f.width * between(girth, u)
}
const flesh = {
  finger: (f) => (x, y, z) => join(fingerSolid(f, x, y, z), palmSolid(x, y, z), 0.0085),
  // Beyond the knuckles only the web belongs to the palm. The rest there
  // moves with the fingers.
  palm(x, y, z) {
    const p = palmSolid(x, y, z)
    if (y < -0.083) return p
    let d = p
    for (const f of digits) d = min(d, join(fingerSolid(f, x, max(y, f.y - 0.004), z), p, 0.0085))
    return d
  },
  thumb: (own) => (x, y, z) => join(own(x, y, z), palmSolid(x, y, z), 0.012),
}
const slope = (solid, [x, y, z]) => {
  const h = 0.0004
  const n = [
    solid(x + h, y, z) - solid(x - h, y, z),
    solid(x, y + h, z) - solid(x, y - h, z),
    solid(x, y, z + h) - solid(x, y, z - h),
  ]
  const l = hypot(...n) || 1
  return n.map((v) => v / l)
}
// How the light falls near the joins. It depends only on the place and the
// slope, so that two pieces that lie together there are shaded alike. It is
// darker between the fingers, between the bones and in the cup of the palm.
function shade([, y, z], [nx]) {
  const gap = bell((abs((((z + 0.041) / 0.0205) % 1) - 0.5) - 0.5) / 0.13)
  const low = ramp(-y, 0.035, 0.075)
  return 1 - 0.05 * low * gap * max(0, nx) - 0.18 * gap * ramp(-y, 0.074, 0.092) -
    0.1 * max(0, -nx) * bell((z + 0.002) / 0.02) * bell((y + 0.055) / 0.025)
}
// Go out along a line until it leaves the solid, but no farther than `most`.
function surface(solid, [x, y, z], [dx, dy, dz], r, most) {
  const end = r + most
  for (let k = 0; k < 16; k++) {
    const d = solid(x + dx * r, y + dy * r, z + dz * r)
    if (abs(d) < 0.00003) break
    r = min(end, r - 0.9 * d)
  }
  return [x + dx * r, y + dy * r, z + dz * r]
}

// Every hand is one of these few shapes, made the first time it is needed.
// Each holds rows of [place, slope of the solid there or null, light].
const shapes = new Map()
const shapeOf = (name, make) => {
  if (!shapes.has(name)) shapes.set(name, make())
  return shapes.get(name)
}
// Draw a shape on one hand or the other. The left hand is the right one in a
// mirror, so its columns run the other way.
function lay(b, { columns, rows }, side, skin, scale, [ox, oy, oz], fit) {
  const at = (i, j) => rows[j][side > 0 ? i : columns - i]
  const first = b.bins.get('base')?.norm.length || 0
  sheet(b, columns, rows.length - 1, (u, v, i, j) => {
    const [[x, y, z], , light] = at(i, j)
    const p = [side * (x * scale - ox), y - oy, z * scale - oz, light]
    return fit ? fit(p, y) : p
  }, skin, { wrap: true })
  const { norm } = b.bins.get('base')
  const turn = new Matrix3().getNormalMatrix(b.frame), n = new Vector3()
  for (let j = 0, k = first; j < rows.length; j++)
    for (let i = 0; i <= columns; i++, k += 3) {
      const slope = at(i, j)[1]
      if (!slope) continue
      n.set(side * slope[0], slope[1] * scale, slope[2]).applyMatrix3(turn).normalize()
      norm[k] = n.x
      norm[k + 1] = n.y
      norm[k + 2] = n.z
    }
}
const around = (columns, make) => Array.from({ length: columns + 1 }, (_, i) => {
  const a = (i / columns) * 2 * PI
  return make(sin(a), cos(a), i)
})

function palmShape(fine) {
  const columns = fine ? 40 : 24
  const heights = fine
    ? [-0.0945, -0.0935, -0.0905, -0.0865, -0.082, -0.077, -0.071, -0.063, -0.053, -0.043, -0.032, -0.021, -0.01, 0, 0.016, 0.046]
    : [-0.0945, -0.0925, -0.0865, -0.08, -0.071, -0.057, -0.041, -0.025, -0.01, 0, 0.046]
  const rows = heights.map((y, j) => around(columns, (s, c) => {
    const thick = between(slab, y), broad = between(slab, y, 2)
    if (!j) return [[arch(y, 0.6 * broad * c), y - 0.0008, 0.6 * broad * c], null, 0.85]
    const middle = [arch(y, 0.55 * broad * c), y, 0.55 * broad * c]
    const out = [thick * s, 0, 0.45 * broad * c], l = hypot(...out)
    const p = surface(flesh.palm, middle, out.map((v) => v / l), 0.8 * l, 0.02)
    const n = slope(flesh.palm, p)
    return [p, n, shade(p, n)]
  }))
  return { columns, rows }
}
// Where the skin of a finger lies, at a share `u` of its length and at an
// angle whose sine points to the back of the hand.
function fingerAt(f, curl, u, s, c) {
  const r = f.width * between(girth, u)
  // The pads are fuller on the inside. The end is flatter under the nail.
  const pad = 0.07 * bell((u - 0.24) / 0.12) + 0.06 * bell((u - 0.59) / 0.07) + 0.12 * bell((u - 0.86) / 0.09)
  const deep = s < 0 ? 1 + pad : 1 - 0.17 * ramp(u, 0.72, 0.9)
  return [f.x - curl * ramp(u, 0.6, 1) + r * deep * s, f.y - u * f.length, f.z + 0.95 * r * c]
}
function fingerShape(i, fine, curl) {
  const f = digits[i], columns = fine ? 14 : 8
  const places = fine
    ? girth.map(([u]) => u)
    : [1.02, 0.985, 0.9, 0.73, 0.55, 0.44, 0.27, 0.16, 0.04, -0.26]
  const solid = flesh.finger(f)
  const rows = places.map((u) => around(columns, (s, c) => {
    const p = fingerAt(f, curl, u, s, c)
    const crease = 0.05 * bell((u - 0.45) / 0.04) + 0.04 * bell((u - 0.73) / 0.03)
    if (u > 0.4) return [p, null, 1 + 0.05 * ramp(u, 0.86, 1) - (s < 0 ? 2.2 : 1) * crease]
    const from = [f.x, p[1], f.z], out = [p[0] - f.x, 0, p[2] - f.z], l = hypot(...out)
    const q = surface(solid, from, out.map((v) => v / l), l, u < -0.2 ? 0 : 0.0055)
    const n = slope(solid, q)
    return [q, n, mix(shade(q, n), 1, ramp(u, 0.12, 0.35))]
  }))
  return { columns, rows }
}
// The middle line of the thumb and its girth, measured from its own joint.
const thumbRoot = [-0.012, -0.035, 0.024]
const thumbLine = [
  [0.0075, 0.018, -0.012, 0.0085], [0.002, 0.0085, -0.0055, 0.0128], [-0.0045, -0.002, 0.0025, 0.0134], [-0.0105, -0.0115, 0.009, 0.0125],
  [-0.0155, -0.0205, 0.0142, 0.0116], [-0.0185, -0.028, 0.0178, 0.0119], [-0.0215, -0.0355, 0.0203, 0.0115], [-0.0238, -0.0425, 0.0217, 0.0104],
  [-0.0253, -0.0478, 0.0225, 0.0082], [-0.0264, -0.0516, 0.023, 0.0051], [-0.0268, -0.0532, 0.0232, 0.0026], [-0.027, -0.054, 0.0233, 0],
]
// Its breadth lies toward the back of the hand and its nail looks forward.
function thumbFrame(v) {
  const j = min(thumbLine.length - 2, Math.floor(v)), t = v - j
  const [a, b] = [thumbLine[j], thumbLine[j + 1]]
  const o = thumbLine[max(0, j - 1)], e = thumbLine[min(thumbLine.length - 1, j + 2)]
  const along = new Vector3(mix(b[0] - o[0], e[0] - a[0], t), mix(b[1] - o[1], e[1] - a[1], t), mix(b[2] - o[2], e[2] - a[2], t)).normalize()
  const nail = new Vector3(0.42, 0, 1).addScaledVector(along, -new Vector3(0.42, 0, 1).dot(along)).normalize()
  const wide = new Vector3().crossVectors(nail, along)
  return { at: [0, 1, 2, 3].map((k) => mix(a[k], b[k], t)), nail, wide }
}
function thumbAt(v, s, c) {
  const { at, nail, wide } = thumbFrame(v)
  const flat = c > 0 ? 1 - 0.16 * ramp(v, 6, 8.5) : 1 + 0.1 * bell((v - 8) / 1.5)
  const r = at[3], x = 1.05 * r * s, y = r * flat * c
  return [at[0] + wide.x * x + nail.x * y, at[1] + wide.y * x + nail.y * y, at[2] + wide.z * x + nail.z * y]
}
function thumbShape(fine) {
  const columns = fine ? 14 : 8
  const places = fine ? thumbLine.map((_, j) => j) : [0, 1, 2.4, 3.8, 5, 6.5, 8, 9.2, 11]
  const [rx, ry, rz] = thumbRoot
  const own = (x, y, z) => {
    let d = 1
    for (let j = 1; j < 6; j++) d = min(d, limb(x - rx, y - ry, z - rz, thumbLine[j], thumbLine[j + 1]))
    return d
  }
  const solid = flesh.thumb(own)
  // From the tip upward, as the fingers are.
  const rows = places.reverse().map((v) => around(columns, (s, c) => {
    const p = thumbAt(v, s, c).map((k, i) => k + thumbRoot[i])
    if (v > 6 || !v) return [p, null, 1 + 0.04 * ramp(v, 8, 10)]
    const from = thumbFrame(v).at.slice(0, 3).map((k, i) => k + thumbRoot[i])
    const out = p.map((k, i) => k - from[i]), l = hypot(...out)
    const q = surface(solid, from, out.map((k) => k / l), l, 0.007)
    const n = slope(solid, q)
    return [q, n, mix(shade(q, n), 1, ramp(v, 1, 4)) - 0.07 * bell((v - 5) / 0.5)]
  }))
  return { columns, rows }
}

// The palm hangs from the wrist. A bare arm ends in an oval of its own
// (`bare` is its girth beside the hand's), which the wrist must meet. A
// sleeved one goes on up inside the cuff.
export function palm(b, side, skin, bare, fine = false) {
  b.kind = kinds.skin
  const shape = shapeOf('palm' + fine, () => palmShape(fine))
  if (!bare) return lay(b, shape, side, skin, 1, [0, 0, 0])
  const rows = shape.rows.filter((row) => row[0][0][1] <= 0)
  lay(b, { columns: shape.columns, rows }, side, skin, 1, [0, 0, 0], (p, y) => {
    const t = ramp(y, -0.03, 0)
    if (!t) return p
    const l = hypot(p[0] / 0.024, p[2] / 0.029) || 1
    return [mix(p[0], (p[0] / l) * bare, t), p[1], mix(p[2], (p[2] / l) * bare, t), p[3]]
  })
}

// A nail follows the curve of the fingertip. Round the corners in plan, sink
// the cuticle just under the skin and let the edge stand a little clear.
function nailPlate(b, fine, colour, at) {
  sheet(b, fine ? 6 : 4, fine ? 5 : 3, (u, v) => {
    const t = 2 * u - 1
    const w = t * (1 - 0.3 * (2 * v - 1) ** 4)
    const h = v + (0.15 - 0.23 * v) * t * t
    const lift = 0.0006 + 0.0004 * h - 0.0008 * t ** 6 - 0.0008 * (1 - ramp(v, 0, 0.25))
    return [...at(w, h, lift), 0.9 + 0.08 * v + 0.2 * v ** 8]
  }, colour)
}

// Both joints of each finger belong to the costume mesh. Blending across
// the knuckle keeps the skin continuous as the hand opens to make a point.
export function fingers(rig, wrist, side, skin, scale, fine) {
  const { part, blend, nails = true } = rig
  const nail = new Color(skin).lerp(new Color(0xffceba), 0.17)
  const joints = []
  for (let i = 0; i < 4; i++) {
    const f = digits[i], len = f.length
    const curl = S.figures.fingerCurl * (0.004 + 0.001 * i)
    const origin = [f.x, f.y, f.z * scale]
    const root = part(wrist, side * f.x, f.y, f.z * scale, 'Finger', (b) => {
      b.kind = kinds.skin
      lay(b, shapeOf(['finger', i, !!fine, curl].join(), () => fingerShape(i, fine, curl)), side, skin, scale, origin)
      if (nails) nailPlate(b, fine, nail, (w, h, lift) => {
        const a = PI / 2 - side * w * 0.92
        const p = fingerAt(f, curl, 0.8 + h * 0.185 * (1 - 0.1 * w * w), sin(a), cos(a))
        return [
          side * ((p[0] + lift * sin(a)) * scale - origin[0]),
          p[1] - origin[1],
          (p[2] + lift * cos(a)) * scale - origin[2],
        ]
      })
    })
    const tip = part(root, 0, -0.45 * len, 0, 'Fingertip')
    blend(root, wrist, (y) => ramp(y, -0.009, 0.011))
    blend(root, tip, (y) => ramp(-y / len, 0.33, 0.57))
    joints.push({ root, tip })
  }
  const thumb = part(wrist, -side * 0.012 * scale, -0.035, 0.024 * scale, 'Thumb', (b) => {
    b.kind = kinds.skin
    const origin = [thumbRoot[0] * scale, thumbRoot[1], thumbRoot[2] * scale]
    lay(b, shapeOf('thumb' + !!fine, () => thumbShape(fine)), side, skin, scale, origin)
    if (nails) nailPlate(b, fine, nail, (w, h, lift) => {
      const a = -side * w * 0.95
      const v = 6.5 + 3.1 * h * (1 - 0.1 * w * w)
      const [x, y, z] = thumbAt(v, sin(a), cos(a)), { nail: up } = thumbFrame(v)
      const high = lift + 0.0003
      return [side * (x + high * up.x) * scale, y + high * up.y, (z + high * up.z) * scale]
    })
  })
  blend(thumb, wrist, (y) => ramp(y, -0.018, 0.009))

  return grasping(joints, thumb, side)
}

// With a rigid handle the short outer fingers and the long middle ones
// reach it at different angles. Each pair gives the bend at the knuckle
// and the next joint. The last three values turn the opposing thumb.
const grips = {
  book: [[0.06, 0.05], [0.12, 0.1], [0.16, 0.05], [0.04, 0.1], [0.29, 0.32, 0.4]],
  corner: [[0.53, 1.08], [0.58, 1], [0.55, 1.08], [0.34, 1.03], [-0.07, 0.11, -0.31]],
  bow: [[0.64, 1.8], [1.06, 1.35], [1.04, 1.2], [0.42, 1.35], [0.46, 0.32, 0.18]],
  staff: [[0.6, 1.45], [0.3, 1.7], [0.16, 1.75], [0.2, 1.25], [0.55, 0.32, 0.58]],
}

// How a hand closes: `curl` bends the fingers, `spread` parts them and
// `paper` lays them flat to hold a sheet.
export function grasping(joints, thumb, side) {
  // Across a sheet the fingertips must lie in one plane. The short
  // outside finger extends a little further and the thumb opposes them.
  const flat = [0.363, 0.404, 0.36, 0.16]
  function grasp(curl, spread, paper = 0, support = 0) {
    for (let i = 0; i < joints.length; i++) {
      const { root, tip } = joints[i]
      const bend = MathUtils.lerp(curl * (0.84 + i * 0.135), flat[i], paper)
      root.rotation.set((i - 1.5) * (0.037 + 0.085 * spread), 0, -side * 0.68 * bend)
      tip.rotation.z = -side * 1.23 * bend
    }
    // Oppose the fingertips around a handle. Under a weight the thumb
    // lies out nearly level with the heel of the hand.
    const grip = ramp(curl, 0.64, 1.12)
    thumb.rotation.set(
      0.32 * curl - 0.24 * spread + 0.39 * grip - 0.33 * support,
      -side * (0.28 * curl + 0.16 * grip),
      side * (0.74 * support - 0.16 * spread - 0.22 * grip),
    )
    if (paper) {
      thumb.rotation.x = MathUtils.lerp(thumb.rotation.x, 0.29, paper)
      thumb.rotation.y = MathUtils.lerp(thumb.rotation.y, -side * 0.05, paper)
      thumb.rotation.z = MathUtils.lerp(thumb.rotation.z, side * 0.04, paper)
    }
  }
  grasp.around = (kind) => {
    const angles = grips[kind]
    for (let i = 0; i < joints.length; i++) {
      const { root, tip } = joints[i]
      root.rotation.set(0, 0, -side * angles[i][0])
      tip.rotation.z = -side * angles[i][1]
    }
    const [x, y, z] = angles[4]
    thumb.rotation.set(x, -side * y, -side * z)
  }
  return grasp
}
