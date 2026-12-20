// A two-wheeled cart in shafts. The bed, rails and wheels are the market
// cart of src/places/goods.js, built at a quarter as large again so the
// wheels stand about 1.4 m high, with the hand grips and the resting prop
// taken off and long shafts run forward to the horse. The wheels turn with
// the distance they roll, and the shafts ride in the tugs of the cart saddle.
import * as T from 'three'
import { Frame } from '../places/craft.js'
import { turned } from '../places/turnery.js'
import { cart as marketCart } from '../places/goods.js'
import { rng } from '../motion.js'
import { tint } from './rig.js'

const { sin, cos, PI, hypot, atan2, asin, abs, max, min, floor } = Math
const sides = [-1, 1]
const grow = 1.25
// The axle in goods.js, and the wheel's radius there.
const axle = { y: 0.55, z: -0.44, r: 0.55 }
export const wheelRadius = axle.r * grow
const oak = 0x885532,
  ash = 0xb78452,
  iron = 0x493d36,
  hemp = 0xc2975d
const pick = (r, list) => list[floor(r() * list.length)]

// The loads a London cart carried, by trade.
export const loads = ['barrels', 'sacks', 'hay', 'timber', 'water']

// Build the market cart into a scratch frame and sort its triangles into
// the body and the two wheels. Returns the bins, moved so the axle is the origin.
function parts(seed, load) {
  const b = new Frame(new T.Group())
  marketCart(b, seed, load === 'hay')
  const body = { pos: [], norm: [], color: [], index: [] }
  const wheel = sides.map(() => ({ pos: [], norm: [], color: [], index: [] }))
  for (const [skin, bin] of b.bins) {
    // The sacks are the market cart's own load; other trades bring their own.
    if (skin === 'cloth' && load !== 'sacks') continue
    for (let i = 0; i < bin.index.length; i += 3) {
      const tri = [bin.index[i], bin.index[i + 1], bin.index[i + 2]]
      let cx = 0,
        cy = 0,
        cz = 0
      for (const k of tri) {
        cx += bin.pos[3 * k] / 3
        cy += bin.pos[3 * k + 1] / 3
        cz += bin.pos[3 * k + 2] / 3
      }
      // The grips at the ends of the handles, and the resting prop.
      if (cz > 1.3) continue
      if (cy < 0.62 && cz > 0.3 && cz < 0.7 && abs(cx) > 0.3 && abs(cx) < 0.5) continue
      const onWheel = abs(cx) > 0.635 && hypot(cy - axle.y, cz - axle.z) < 0.575
      const out = onWheel ? wheel[cx < 0 ? 0 : 1] : body
      const base = out.pos.length / 3
      for (const k of tri) {
        out.pos.push(bin.pos[3 * k] * grow, (bin.pos[3 * k + 1] - axle.y) * grow, (bin.pos[3 * k + 2] - axle.z) * grow)
        out.norm.push(bin.norm[3 * k], bin.norm[3 * k + 1], bin.norm[3 * k + 2])
        out.color.push(bin.color[3 * k], bin.color[3 * k + 1], bin.color[3 * k + 2])
      }
      out.index.push(base, base + 1, base + 2)
    }
  }
  return { body, wheel }
}
// Copy a prepared bin into a Batch's 'base' bin.
function pour(b, data) {
  const bucket = b.bins.get('base') || { pos: [], norm: [], color: [], uv: [], index: [] }
  b.bins.set('base', bucket)
  const offset = bucket.pos.length / 3
  bucket.pos.push(...data.pos)
  bucket.norm.push(...data.norm)
  bucket.color.push(...data.color)
  for (let i = 0; i < data.pos.length / 3; i++) bucket.uv.push(0, 0)
  for (const i of data.index) bucket.index.push(i + offset)
}

// The bed top, in the cart's frame (origin at the axle).
const bedTop = (0.731 + 0.034 - axle.y) * grow
const bedFront = (0.41 - axle.z) * grow,
  bedBack = (-1.45 - axle.z) * grow
// The market cart's shafts end here, before the grips.
const shaftEnd = { x: 0.365 * grow, y: (0.69 - axle.y) * grow, z: (1.355 - axle.z) * grow }

function cargo(b, load, r) {
  const mid = (bedFront + bedBack) / 2,
    long = bedFront - bedBack
  if (load === 'barrels') {
    // Casks on their sides in two tiers, as a brewer's cart carried them.
    for (let i = 0; i < 3; i++)
      for (const x of [-0.3, 0.3]) cask(b, x, bedTop + 0.27, mid - long * 0.32 + i * long * 0.32, 0.27, 0.62, r, [0, 0, PI / 2])
    for (let i = 0; i < 2; i++) cask(b, 0, bedTop + 0.75, mid - long * 0.16 + i * long * 0.32, 0.25, 0.58, r, [0, 0, PI / 2])
  } else if (load === 'water') {
    // A great butt standing on the bed with a tap and a bucket beside it.
    cask(b, 0, bedTop + 0.5, mid - 0.15, 0.5, 1.0, r)
    b.cyl(0, bedTop + 0.25, mid + 0.4, 0.028, 0.028, 0.14, 0x5b4a3a, 6, [PI / 2, 0, 0])
    b.cyl(0.35, bedTop + 0.15, mid + 0.75, 0.15, 0.12, 0.3, 0x8a6a48, 10)
    b.cyl(0.35, bedTop + 0.29, mid + 0.75, 0.152, 0.152, 0.02, iron, 10)
  } else if (load === 'timber') {
    // Sawn deals and two squared balks, longer than the bed and roped down.
    for (let k = 0; k < 7; k++) {
      const x = -0.5 + (k % 4) * 0.33,
        y = bedTop + 0.05 + floor(k / 4) * 0.13
      b.box(x + (r() - 0.5) * 0.04, y, mid + 0.35 + r() * 0.2, 0.3, 0.08, long + 0.9, tint(0xc4955c, 0.8 + r() * 0.3))
    }
    for (const x of [-0.24, 0.24]) b.box(x, bedTop + 0.43, mid + 0.2, 0.3, 0.28, long + 0.6, tint(0x9b6a3e, 0.85 + r() * 0.2))
    for (const z of [mid - 0.6, mid + 0.6]) b.box(0, bedTop + 0.58, z, 1.3, 0.025, 0.03, hemp)
  }
}
// The load shares a single mesh with the whole team. Give the casks
// closed, recessed heads and show the hoop shadows on the staves.
const lower = [
  [-0.466, 0, 0.74], [-0.466, 0.781, 0.49], [-0.5, 0.792, 1.18], [-0.5, 0.841, 1.43],
  [-0.461, 0.873, 0.76], [-0.456, 0.91, 0.41], [-0.399, 0.93, 0.51],
  [-0.396, 0.899, 0.84], [-0.287, 0.949, 0.88, 0.21], [-0.283, 0.987, 0.42],
  [-0.243, 0.992, 0.54], [-0.239, 0.96, 0.72, 0.23],
]
const barrel = [...lower, [0, 1, 1, 0.26], ...lower.map(([h, ...rest]) => [-h, ...rest]).reverse()]

function cask(b, x, y, z, rad, len, r, rot) {
  const col = tint(0xb58453, 0.8 + r() * 0.3)
  const m = new T.Matrix4().compose(
    new T.Vector3(x, y, z),
    new T.Quaternion().setFromEuler(new T.Euler(...(rot || [0, 0, 0]))),
    new T.Vector3(1, 1, 1),
  )
  const saved = b.frame
  b.frame = saved.clone().multiply(m)
  turned(b, 0, 0, 0, barrel, col, 'base', 10, rad, len)
  b.frame = saved
}

// The cart as bones: the body at the axle and a wheel each side.
// `horse` is the size of the horse in the shafts, to set the shafts' length
// and the height of the tugs.
export function cart(rig, parent, seed, load, horse) {
  const r = rng(seed * 101 + 7)
  r()
  const { body, wheel } = parts(seed, load)
  const size = horse.height / 1.55
  // Where the shafts ride: the tug of the cart saddle, in the cart's frame
  // when it stands level.
  const tug = { y: 1.02 * size - wheelRadius, z: bedFront + 0.55 + (0.9 + 0.3) * size }
  const tip = { x: 0.37 * size + 0.03, y: tug.y + 0.06 * size, z: tug.z + 0.36 * size }
  const shaftCol = tint(pick(r, [oak, ash, 0x975335]), 0.9 + r() * 0.15)
  const root = rig.joint(parent, 0, 0, 0, (b) => {
    pour(b, body)
    cargo(b, load, r)
    // The shafts run on from the market cart's to the horse.
    for (const s of sides) {
      const a = [s * shaftEnd.x, shaftEnd.y, shaftEnd.z],
        c = [s * tip.x, tip.y, tip.z]
      b.rod(a, c, 0.042, shaftCol, 7, 0.032)
      // Iron staples where the tug and the breeching hold the shaft.
      const at = (f) => a.map((v, i) => v + (c[i] - v) * f)
      for (const f of [0.35, 0.72]) b.cyl(...at(f), 0.05, 0.05, 0.05, iron, 8, [0, 0, PI / 2])
    }
    b.rod([-shaftEnd.x, shaftEnd.y, shaftEnd.z - 0.2], [shaftEnd.x, shaftEnd.y, shaftEnd.z - 0.2], 0.03, oak, 6)
  })
  const wheels = sides.map((s, i) => rig.joint(root, 0, 0, 0, (b) => pour(b, wheel[i])))
  const reach = hypot(tug.z, tug.y),
    rise = atan2(tug.y, tug.z)
  const roll = [0, 0],
    hubs = [null, null]
  let ax = null,
    az = 0
  const out = new T.Vector3()
  return {
    root,
    tug,
    load,
    // Hang the cart from the tug at world point T. The axle trails it.
    // `start`, a heading, is given when the team is first set down, to lay the cart out
    // straight behind the horse.
    follow(Tw, ground, start = null) {
      if (ax === null || start !== null) {
        ax = Tw.x - sin(start ?? 0) * reach
        az = Tw.z - cos(start ?? 0) * reach
        hubs[0] = hubs[1] = null
      }
      const dx = Tw.x - ax,
        dz = Tw.z - az
      const d = hypot(dx, dz) || 1
      const heading = atan2(dx, dz)
      // Elevation of the shafts from the axle, then the axle's place.
      let axleY = ground(ax, az) + wheelRadius
      const beta = asin(max(-0.5, min(0.5, (Tw.y - axleY) / reach)))
      const flat = reach * cos(beta)
      const nx = Tw.x - (dx / d) * flat,
        nz = Tw.z - (dz / d) * flat
      // Each wheel rolls the distance its own hub moves along the way it faces.
      for (const [i, s] of sides.entries()) {
        const hx = nx + s * cos(heading) * 0.864,
          hz = nz - s * sin(heading) * 0.864
        if (hubs[i]) roll[i] += ((hx - hubs[i][0]) * sin(heading) + (hz - hubs[i][1]) * cos(heading)) / wheelRadius
        hubs[i] = [hx, hz]
      }
      ax = nx
      az = nz
      axleY = ground(ax, az) + wheelRadius
      const pitch = asin(max(-0.5, min(0.5, (Tw.y - axleY) / reach))) - rise
      root.position.set(ax, axleY, az)
      root.rotation.set(-pitch, heading, 0, 'YXZ')
      for (const [i, wh] of wheels.entries()) wh.rotation.x = roll[i]
      return { x: ax, z: az, a: heading }
    },
    // A world point on the cart, from its own frame.
    point(x, y, z) {
      root.updateWorldMatrix(true, false)
      return out.set(x, y, z).applyMatrix4(root.matrixWorld)
    },
    length: tug.z - bedBack,
    back: bedBack,
    front: tip.z,
    // The front of the space the cart takes: the bed, and the shafts up to the horse's quarters.
    nose: bedFront + 0.5,
    halfWidth: 0.864 + 0.13,
  }
}
