// Harness, built on the horse's own bones so it moves with them: a bridle
// or a halter on the head, a padded collar with hames on the neck, a cart
// saddle whose back-band carries the tugs for the shafts, a belly band and
// breeching for holding back; or, for a pack horse, a wooden pack saddle
// with panniers, a breast strap and a crupper.
import * as T from 'three'
import { surface } from './horse.js'
import { rng } from '../motion.js'
import { tint } from './rig.js'

const { sin, cos, PI, floor } = Math
const sides = [-1, 1]
const leather = 0x3d2618,
  dark = 0x24160f,
  brass = 0xb08a3e,
  iron = 0x4a423c,
  wood = 0x7a5534,
  wicker = 0xb58d52,
  flock = 0x8a6a46
const pick = (r, list) => list[floor(r() * list.length)]

// A strap laid along points on the body: a thin flat band between each pair.
function strap(b, points, width, color, thick = 0.03) {
  for (let i = 1; i < points.length; i++) {
    const a = new T.Vector3(...points[i - 1]),
      c = new T.Vector3(...points[i])
    const mid = a.clone().lerp(c, 0.5),
      dir = c.clone().sub(a)
    const len = dir.length()
    if (len < 1e-4) continue
    // Lie flat on the body: the band's width runs across the strap and
    // its thickness out from the centre of the body.
    const along = dir.clone().normalize()
    const out = new T.Vector3(mid.x, mid.y, 0)
    // Square the outward direction to the strap so the basis stays a rotation.
    out.addScaledVector(along, -out.dot(along)).normalize()
    const across = along.clone().cross(out).normalize()
    const basis = new T.Matrix4().makeBasis(across, along, out)
    const q = new T.Quaternion().setFromRotationMatrix(basis)
    b.box(mid.x, mid.y, mid.z, width, len + 0.006, thick, color, q)
  }
}
// A ring round the body at z from angle a0 to a1.
function girth(model, z, a0, a1, off, n = 14) {
  const out = []
  for (let i = 0; i <= n; i++) out.push(surface(model, z, a0 + ((a1 - a0) * i) / n, off))
  return out
}

// The bridle on the head bone. Sizes follow the head's own scale.
function bridle(rig, model, halter, r) {
  const s = model.headSize
  const col = halter ? pick(r, [0xb59a6a, 0x9c7c50]) : pick(r, [leather, dark])
  rig.joint(model.head, 0, 0, 0, (b) => {
    const ring = (z, y, w, h, a0 = 0, a1 = PI * 2, n = 16) => {
      const pts = []
      for (let i = 0; i <= n; i++) {
        const a = a0 + ((a1 - a0) * i) / n
        pts.push([w * sin(a) * s, (y + h * cos(a)) * s, z * s])
      }
      return pts
    }
    // Noseband, and behind the ears the headpiece and throat latch.
    strap(b, ring(0.4, -0.012, 0.084, 0.098), 0.028, col)
    strap(b, ring(-0.035, -0.03, 0.082, 0.125), 0.03, col)
    if (!halter) strap(b, ring(0.03, 0.02, 0.112, 0.1, -1.4, 1.4, 8), 0.022, col)
    for (const e of sides) {
      // Cheekpieces from the headpiece to the bit or the noseband.
      strap(b, [
        [e * 0.088 * s, 0.03 * s, -0.035 * s],
        [e * 0.108 * s, -0.04 * s, 0.12 * s],
        [e * 0.09 * s, -0.05 * s, 0.3 * s],
        [e * 0.085 * s, -0.06 * s, halter ? 0.4 * s : 0.52 * s],
      ], 0.024, col)
      if (!halter) {
        // Bit rings at the corners of the mouth.
        for (let k = 0; k < 10; k++) {
          const a = (k / 10) * PI * 2,
            c = ((k + 1) / 10) * PI * 2
          b.rod(
            [e * 0.088 * s, -0.065 * s + 0.03 * cos(a), 0.53 * s + 0.03 * sin(a)],
            [e * 0.088 * s, -0.065 * s + 0.03 * cos(c), 0.53 * s + 0.03 * sin(c)],
            0.006,
            iron,
            5,
          )
        }
        b.ball(e * 0.04 * s, 0.022 * s, 0.02 * s, 0.03, 0.03, 0.03, brass, null, 6)
      }
    }
    if (halter) {
      // The lead rope's ring under the jaw.
      b.ball(0, -0.115 * s, 0.38 * s, 0.035, 0.02, 0.035, iron, null, 6)
    }
  })
}

// Collar, hames, cart saddle, back-band, tugs, belly band and breeching.
export function cartHarness(rig, model, seed) {
  const r = rng(seed * 17 + 9)
  r()
  bridle(rig, model, false, r)
  const w = model.wide,
    big = model.heavy ? 1.08 : 1
  const col = pick(r, [leather, dark, 0x4a2e1c])
  // The collar round the root of the neck, stuffed and covered in leather.
  rig.joint(model.neckA, 0, 0, 0, (b) => {
    const n = 22
    const pt = (i, grow = 0) => {
      const a = (i / n) * PI * 2
      return [(0.235 * w + 0.045 + grow) * sin(a), -0.01 + (0.34 * big + 0.045 + grow) * cos(a) + 0.02 * cos(a) ** 2, 0.02]
    }
    for (let i = 0; i < n; i++) {
      const a = pt(i),
        c = pt(i + 1)
      b.rod(a, c, 0.058, i % 2 ? col : tint(col, 1.1), 8)
      b.rod(pt(i, -0.03).map((v, k) => (k === 2 ? v - 0.035 : v)), pt(i + 1, -0.03).map((v, k) => (k === 2 ? v - 0.035 : v)), 0.035, flock, 6)
    }
    // Wooden hames on the front of the collar, tipped with brass.
    for (const s of sides) {
      const hame = []
      for (let i = 0; i <= 10; i++) {
        const t = -1 + (2 * i) / 10
        hame.push([s * (0.235 * w + 0.07) * cos(t * 1.2), -0.01 + (0.34 * big + 0.07) * sin(t * 1.2), 0.075])
      }
      for (let i = 1; i < hame.length; i++) b.rod(hame[i - 1], hame[i], 0.022, wood, 6)
      b.ball(...hame[hame.length - 1], 0.05, 0.05, 0.05, brass, null, 6)
      b.ball(s * (0.235 * w + 0.08), -0.01, 0.08, 0.05, 0.05, 0.05, iron, null, 6)
    }
  })
  // Saddle, back-band with the tugs, belly band and breeching on the trunk.
  rig.joint(model.trunk, 0, 0, 0, (b) => {
    const top = surface(model, 0.28, 0, 0)
    b.ball(0, top[1] + 0.02, 0.28, 0.46 * w, 0.13, 0.3, col, null, 12)
    b.ball(0, top[1] + 0.07, 0.28, 0.2, 0.07, 0.24, tint(col, 0.8), null, 8)
    b.box(0, top[1] + 0.1, 0.28, 0.08, 0.04, 0.26, iron, null)
    strap(b, girth(model, 0.3, -PI, PI, 0.012, 28), 0.075, col)
    for (const s of sides) {
      // The tug: a loop of leather at the side, where the shaft rides.
      const p = surface(model, 0.3, s * PI * 0.56, 0.03)
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * PI * 2,
          c = ((k + 1) / 10) * PI * 2
        b.rod(
          [p[0] + s * 0.03, p[1] + 0.05 * cos(a), p[2] + 0.06 * sin(a)],
          [p[0] + s * 0.03, p[1] + 0.05 * cos(c), p[2] + 0.06 * sin(c)],
          0.014,
          col,
          5,
        )
      }
      // Trace or breeching straps along the flank to the shaft staples.
      strap(b, [surface(model, 0.1, s * PI * 0.56, 0.014), surface(model, -0.45, s * PI * 0.56, 0.014)], 0.05, col)
      // Hip straps over the croup carrying the breeching.
      strap(b, girth(model, -0.55, s * PI * 0.62, 0, 0.014, 8), 0.04, col)
    }
    // The breeching itself, round the quarters below the point of the
    // buttock: along one side, round behind and up the other side.
    const zs = [-0.45, -0.6, -0.7, -0.78, -0.83, -0.86]
    const back = [
      ...zs.map((z) => surface(model, z, -PI * 0.6, 0.014)),
      ...zs.reverse().map((z) => surface(model, z, PI * 0.6, 0.014)),
    ]
    strap(b, back, 0.07, col)
  })
}

// A pack saddle with panniers or sacks, breast strap and crupper.
export function packHarness(rig, model, seed, load = 'panniers') {
  const r = rng(seed * 23 + 1)
  r()
  bridle(rig, model, true, r)
  const w = model.wide
  rig.joint(model.trunk, 0, 0, 0, (b) => {
    const top = surface(model, 0.15, 0, 0)
    // Pad and the two crossed trees of the saddle.
    b.ball(0, top[1] + 0.01, 0.15, 0.62 * w, 0.12, 0.55, flock, null, 12)
    for (const z of [0.36, -0.06])
      for (const s of sides)
        b.rod([s * 0.2 * w, top[1] - 0.06, z], [-s * 0.06, top[1] + 0.2, z], 0.025, wood, 6)
    b.rod([0, top[1] + 0.15, 0.4], [0, top[1] + 0.15, -0.1], 0.02, wood, 6)
    strap(b, girth(model, 0.38, -PI, PI, 0.012, 28), 0.06, leather)
    // Breast strap across the chest, and the crupper back to the tail.
    const chest = []
    for (let i = 0; i <= 12; i++) {
      const a = -PI * 0.55 + (PI * 1.1 * i) / 12
      const p = surface(model, 0.62, PI / 2 * Math.sign(a) + 0.001, 0.014)
      chest.push([p[0] * cos(a), p[1] - 0.02, 0.62 + 0.21 * cos(a)])
    }
    strap(b, chest, 0.045, leather)
    const spine = []
    for (let z = -0.08; z >= -0.86; z -= 0.08) spine.push(surface(model, z, 0, 0.012))
    strap(b, spine, 0.035, leather)
    for (const s of sides) {
      const p = surface(model, 0.15, s * PI * 0.5, 0.06)
      if (load === 'panniers') {
        // A wicker basket each side, hung from the trees.
        const x = p[0] + s * 0.18,
          y = p[1] - 0.05
        b.box(x, y, 0.15, 0.32, 0.46, 0.6, wicker, [0, 0, s * 0.08])
        for (let k = 0; k < 5; k++)
          b.box(x + s * 0.165, y - 0.2 + k * 0.1, 0.15, 0.012, 0.035, 0.61, tint(wicker, 0.75), [0, 0, s * 0.08])
        b.box(x, y + 0.235, 0.15, 0.3, 0.04, 0.58, tint(wicker, 1.1), [0, 0, s * 0.08])
        // What is in them: cabbages, turnips or apples.
        const goods = pick(r, [0x6d8a3c, 0xd9cfae, 0xc33b27])
        for (let k = 0; k < 5; k++) b.ball(x + (r() - 0.5) * 0.15, y + 0.26, 0.15 + (k - 2) * 0.11, 0.12, 0.1, 0.12, tint(goods, 0.85 + r() * 0.25), null, 7)
        b.rod([p[0], top[1] + 0.1, 0.36], [x, y + 0.23, 0.36], 0.012, 0xc2975d, 4)
        b.rod([p[0], top[1] + 0.1, -0.06], [x, y + 0.23, -0.06], 0.012, 0xc2975d, 4)
      } else {
        // Sacks of meal or malt slung across.
        b.ball(p[0] + s * 0.14, p[1] - 0.1, 0.15, 0.3, 0.55, 0.62, tint(0xbd9765, 0.85 + r() * 0.2), [0, 0, s * 0.15], 10)
        b.rod([p[0] + s * 0.14, p[1] + 0.16, 0.15], [0, top[1] + 0.12, 0.15], 0.05, 0xbd9765, 6, 0.03)
      }
    }
  })
}
