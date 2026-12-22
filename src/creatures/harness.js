// Harness, built on the horse's own bones so it moves with them: a bridle
// or a halter on the head, a padded collar with hames on the neck, a cart
// saddle whose back-band carries the tugs for the shafts, a belly band and
// breeching for holding back; for a pack horse a wooden pack saddle with
// panniers, a breast strap and a crupper; for a riding horse a saddle with
// stirrups, girth, breastplate and reins. Every strap is laid on points
// found on the body's own surface, so nothing floats or cuts through it.
import * as T from 'three'
import { rng } from '../motion.js'
import { tint } from './rig.js'

const { sin, cos, PI, floor, min, max } = Math
const sides = [-1, 1]
const leather = 0x3d2618,
  dark = 0x24160f,
  brass = 0xb08a3e,
  iron = 0x4a423c,
  wood = 0x7a5534,
  wicker = 0xb58d52,
  flock = 0x8a6a46
const pick = (r, list) => list[floor(r() * list.length)]
const trunkY = 1.12
const ident = new T.Matrix4()

// A strap laid along points (the model's frame) a little off the body: flat
// bands between each pair, their thickness along the body's own normal.
function strap(b, model, points, width, color, thick = 0.014) {
  const g = [0, 0, 0]
  for (let i = 1; i < points.length; i++) {
    const a = new T.Vector3(...points[i - 1]),
      c = new T.Vector3(...points[i])
    const mid = a.clone().lerp(c, 0.5),
      dir = c.clone().sub(a)
    const len = dir.length()
    if (len < 1e-4) continue
    const along = dir.clone().normalize()
    model.field.grad(mid.x, mid.y, mid.z, g)
    const out = new T.Vector3(...g)
    out.addScaledVector(along, -out.dot(along)).normalize()
    const across = along.clone().cross(out).normalize()
    const q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(across, along, out))
    b.box(mid.x, mid.y, mid.z, width, len + 0.008, thick, color, q)
  }
}
// The surface found from `centre` outwards along u sin a + v cos a, pushed
// out by `off`, for a from a0 to a1. All in the model's frame.
function ring(model, centre, u, v, a0, a1, n, off = 0.008) {
  const out = []
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n
    const d = u.clone().multiplyScalar(sin(a)).addScaledVector(v, cos(a)).normalize()
    const p = model.field.cast(centre.x, centre.y, centre.z, d.x, d.y, d.z)
    out.push([p[0] + d.x * off, p[1] + d.y * off, p[2] + d.z * off])
  }
  return out
}
// Round the barrel at z, from angle a0 to a1 (0 is the top, positive right).
function girth(model, z, a0, a1, off = 0.008, n = 16) {
  return ring(model, new T.Vector3(0, trunkY + 0.04, z), new T.Vector3(1, 0, 0), new T.Vector3(0, 1, 0), a0, a1, n, off)
}
// A point on the body at z, turned a from the top, pushed out by off.
const on = (model, z, a, off = 0.008) => girth(model, z, a, a, off, 1)[0]
// The head's own axes in the model's frame.
function headAxes(model) {
  const o = new T.Vector3(...model.headPoint(0, 0, 0))
  const ax = (x, y, z) => new T.Vector3(...model.headPoint(x, y, z)).sub(o).normalize()
  return { o, X: ax(1, 0, 0), Y: ax(0, 1, 0), Z: ax(0, 0, 1) }
}

// The bridle (or a halter) on the head bone, with the bit rings.
function bridle(rig, model, halter, r, reins = false) {
  const s = model.headSize
  const col = halter ? pick(r, [0xb59a6a, 0x9c7c50]) : pick(r, [leather, dark])
  const { X, Y } = headAxes(model)
  const H = (x, y, z) => new T.Vector3(...model.headPoint(x * s, y * s, z * s))
  rig.on(
    model.head,
    (b) => {
      // Noseband round the face, and the headpiece over the poll behind the
      // ears, down to the throat latch.
      strap(b, model, ring(model, H(0, -0.09, 0.42), X, Y, -PI, PI, 24, 0.006), 0.026, col)
      strap(b, model, ring(model, H(0, -0.1, 0.03), X, Y, -PI * 0.75, PI * 0.75, 18, 0.008), 0.028, col)
      if (!halter) strap(b, model, ring(model, H(0, -0.06, 0.12), X, Y, -1.5, 1.5, 10, 0.008), 0.02, col)
      for (const e of sides) {
        // Cheekpiece from the headpiece to the bit or noseband.
        const pts = []
        for (let k = 0; k <= 6; k++) {
          const z = 0.05 + (k / 6) * ((halter ? 0.4 : 0.48) - 0.05)
          const c = H(0, -0.1, z)
          const d = X.clone().multiplyScalar(e).addScaledVector(Y, -0.15 - 0.2 * (k / 6)).normalize()
          const p = model.field.cast(c.x, c.y, c.z, d.x, d.y, d.z)
          pts.push([p[0] + d.x * 0.008, p[1] + d.y * 0.008, p[2] + d.z * 0.008])
        }
        strap(b, model, pts, 0.022, col)
        if (!halter) {
          // A ring of the bit at each corner of the mouth.
          const c = H(0, -0.15, 0.5)
          const p = model.field.cast(c.x, c.y, c.z, X.x * e, X.y * e, X.z * e)
          const ctr = new T.Vector3(...p).addScaledVector(X, e * 0.01)
          for (let k = 0; k < 12; k++) {
            const a = (k / 12) * PI * 2,
              a2 = ((k + 1) / 12) * PI * 2
            const P = (t) => ctr.clone().addScaledVector(Y, 0.028 * cos(t) * s).addScaledVector(new T.Vector3(...model.headPoint(0, 0, 1)).sub(new T.Vector3(...model.headPoint(0, 0, 0))).normalize(), 0.028 * sin(t) * s)
            b.rod(P(a).toArray(), P(a2).toArray(), 0.005, iron, 5)
          }
          b.ball(...H(e * 0.05, 0.03, 0.04).toArray(), 0.03, 0.03, 0.03, brass, null, 6)
        }
      }
      if (halter) b.ball(...H(0, -0.2, 0.38).toArray(), 0.035, 0.025, 0.035, iron, null, 6)
    },
    ident,
  )
  // Reins from the bit back over the neck to the withers.
  if (reins)
    rig.on(
      model.neck2,
      (b) => {
        for (const e of sides) {
          const bit = H(e * 0.075, -0.15, 0.5)
          const mid = on(model, 0.62, e * 0.9, 0.0)
          const top = [e * 0.12, trunkY + 0.38, 0.34]
          const pts = [bit.toArray(), [bit.x * 0.7 + mid[0] * 0.3, bit.y * 0.6 + 0.1 * 0 + mid[1] * 0.4, bit.z * 0.6 + mid[2] * 0.4], top]
          for (let i = 1; i < pts.length; i++) b.rod(pts[i - 1], pts[i], 0.007, dark, 4)
        }
      },
      ident,
    )
}

// The collar round the root of the neck, from the true shape of the neck.
function collar(rig, model, col, hames) {
  const centre = new T.Vector3(0, 1.31, 0.61)
  const d = new T.Vector3(0, 0.21, 0.26).normalize()
  const u = new T.Vector3(1, 0, 0),
    v = new T.Vector3(0, d.z, -d.y)
  const pts = ring(model, centre, u, v, -PI, PI, 26, 0.035)
  rig.on(
    model.neck1,
    (b) => {
      for (let i = 1; i < pts.length; i++) {
        b.rod(pts[i - 1], pts[i], 0.052, i % 2 ? col : tint(col, 1.1), 8)
        const back = (p) => [p[0] * 0.98, p[1] - d.y * 0.04, p[2] - d.z * 0.04]
        b.rod(back(pts[i - 1]), back(pts[i]), 0.034, flock, 6)
      }
      if (hames)
        for (const s of sides) {
          // Wooden hames down the front of the collar, tipped with brass.
          const side = pts.filter((p) => p[0] * s > 0.02).map((p) => [p[0] + s * 0.03, p[1], p[2] + 0.04])
          side.sort((a, c) => a[1] - c[1])
          for (let i = 1; i < side.length; i++) b.rod(side[i - 1], side[i], 0.02, wood, 6)
          const tip = side.at(-1)
          b.ball(tip[0], tip[1] + 0.03, tip[2], 0.05, 0.06, 0.05, brass, null, 6)
          const mid = side[floor(side.length / 2)]
          b.ball(mid[0] + s * 0.02, mid[1], mid[2], 0.045, 0.045, 0.045, iron, null, 6)
        }
    },
    ident,
  )
}

// Collar, hames, cart saddle, back-band, tugs, belly band and breeching.
export function cartHarness(rig, model, seed) {
  const r = rng(seed * 17 + 9)
  r()
  bridle(rig, model, false, r)
  const col = pick(r, [leather, dark, 0x4a2e1c])
  collar(rig, model, col, true)
  rig.on(
    model.trunk,
    (b) => {
      // The cart saddle across the back behind the withers, with its pad.
      const top = on(model, 0.26, 0, 0)
      strap(b, model, girth(model, 0.26, -1.0, 1.0, 0.025, 10), 0.16, col, 0.045)
      b.box(top[0], top[1] + 0.07, top[2], 0.09, 0.05, 0.22, tint(col, 0.8), null)
      b.box(top[0], top[1] + 0.1, top[2], 0.05, 0.03, 0.2, iron, null)
      strap(b, model, girth(model, 0.3, -PI, PI, 0.008, 30), 0.07, col)
      for (const s of sides) {
        // The tug: a loop of leather at the side, where the shaft rides.
        const p = on(model, 0.3, s * PI * 0.56, 0.03)
        for (let k = 0; k < 10; k++) {
          const a = (k / 10) * PI * 2,
            c = ((k + 1) / 10) * PI * 2
          b.rod([p[0] + s * 0.02, p[1] + 0.05 * cos(a), p[2] + 0.06 * sin(a)], [p[0] + s * 0.02, p[1] + 0.05 * cos(c), p[2] + 0.06 * sin(c)], 0.013, col, 5)
        }
        // A trace from the tug back along the flank to the breeching.
        const flank = []
        for (let k = 0; k <= 8; k++) flank.push(on(model, lerp(0.26, -0.52, k / 8), s * PI * 0.57))
        strap(b, model, flank, 0.045, col)
        // Hip strap over the croup carrying the breeching.
        strap(b, model, girth(model, -0.5, s * PI * 0.62, 0, 0.008, 10), 0.04, col)
      }
      // The breeching round the quarters below the point of the buttock:
      // along one side, round behind and up the other side.
      const behind = new T.Vector3(0, trunkY + 0.02, -0.45)
      const back = ring(model, behind, new T.Vector3(1, 0, 0), new T.Vector3(0, -0.15, -1).normalize(), -PI * 0.5, PI * 0.5, 18, 0.01)
      strap(b, model, back, 0.065, col)
      // Belly band.
      strap(b, model, girth(model, 0.22, PI * 0.6, PI * 1.4, 0.008, 10), 0.05, col)
    },
    ident,
  )
}
const lerp = (a, b, t) => a + (b - a) * t

// A pack saddle with panniers or sacks, breast strap and crupper.
export function packHarness(rig, model, seed, load = 'panniers') {
  const r = rng(seed * 23 + 1)
  r()
  bridle(rig, model, true, r)
  const w = model.wide
  rig.on(
    model.trunk,
    (b) => {
      const top = on(model, 0.12, 0, 0)
      // Pad and the two crossed trees of the saddle.
      strap(b, model, girth(model, 0.12, -1.25, 1.25, 0.02, 14), 0.6, flock, 0.05)
      for (const z of [0.32, -0.06])
        for (const s of sides) {
          const p = on(model, z, s * 0.9, 0.05)
          b.rod(p, [-s * 0.05, top[1] + 0.2, z], 0.024, wood, 6)
        }
      b.rod([0, top[1] + 0.16, 0.36], [0, top[1] + 0.16, -0.1], 0.02, wood, 6)
      strap(b, model, girth(model, 0.34, -PI, PI, 0.008, 30), 0.06, leather)
      // Breast strap round the chest, and the crupper back to the tail.
      const chest = ring(model, new T.Vector3(0, trunkY - 0.05, 0.3), new T.Vector3(1, 0, 0), new T.Vector3(0, 0, 1), -PI * 0.55, PI * 0.55, 16, 0.01)
      strap(b, model, chest, 0.045, leather)
      const spine = []
      for (let z = 0.0; z >= -0.7; z -= 0.07) spine.push(on(model, z, 0, 0.008))
      strap(b, model, spine, 0.035, leather)
      for (const s of sides) {
        const p = on(model, 0.12, s * PI * 0.45, 0.06)
        if (load === 'panniers') {
          // A wicker basket each side, hung from the trees.
          const x = p[0] + s * 0.17,
            y = p[1] - 0.08
          b.box(x, y, 0.12, 0.3, 0.44, 0.58, wicker, [0, 0, s * 0.08])
          for (let k = 0; k < 5; k++) b.box(x + s * 0.155, y - 0.19 + k * 0.095, 0.12, 0.012, 0.035, 0.59, tint(wicker, 0.75), [0, 0, s * 0.08])
          b.box(x, y + 0.225, 0.12, 0.29, 0.04, 0.56, tint(wicker, 1.1), [0, 0, s * 0.08])
          // What is in them: cabbages, turnips or apples.
          const goods = pick(r, [0x6d8a3c, 0xd9cfae, 0xc33b27])
          ;(rig.goods ??= {})[s] = { 0x6d8a3c: 'cabbage', 0xd9cfae: 'turnip', 0xc33b27: 'apple' }[goods]
          for (let k = 0; k < 5; k++) b.ball(x + (r() - 0.5) * 0.14, y + 0.25, 0.12 + (k - 2) * 0.1, 0.12, 0.1, 0.12, tint(goods, 0.85 + r() * 0.25), null, 7)
          b.rod([p[0], top[1] + 0.12, 0.32], [x, y + 0.22, 0.32], 0.012, 0xc2975d, 4)
          b.rod([p[0], top[1] + 0.12, -0.06], [x, y + 0.22, -0.06], 0.012, 0xc2975d, 4)
        } else {
          // Sacks of meal or malt slung across.
          b.ball(p[0] + s * 0.12, p[1] - 0.12, 0.12, 0.28 * w, 0.52, 0.6, tint(0xbd9765, 0.85 + r() * 0.2), [0, 0, s * 0.15], 10)
          b.rod([p[0] + s * 0.1, p[1] + 0.12, 0.12], [0, top[1] + 0.12, 0.12], 0.05, 0xbd9765, 6, 0.03)
        }
      }
    },
    ident,
  )
}

// A riding saddle with its tree and cantle, girth, breastplate, stirrups on
// their leathers and a saddle cloth; reins on the bridle. Returns where the
// rider sits and where his feet go, in the model's frame.
export function ridingHarness(rig, model, seed) {
  const r = rng(seed * 29 + 5)
  r()
  bridle(rig, model, false, r, true)
  const col = pick(r, [leather, dark, 0x5a3420])
  const cloth = pick(r, [0x5b2a24, 0x2f3d52, 0x3f4a2c, 0x6b5a3a])
  const seat = on(model, 0.1, 0, 0.02)
  const stirrups = [],
    knees = []
  rig.on(
    model.trunk,
    (b) => {
      // Saddle cloth over the back and down the sides, then the padded seat
      // between a raised pommel and cantle.
      strap(b, model, girth(model, 0.1, -1.3, 1.3, 0.008, 16), 0.62, cloth, 0.01)
      strap(b, model, girth(model, 0.1, -1.32, 1.32, 0.012, 16).map((p) => [p[0], p[1], p[2] - 0.31]), 0.025, tint(cloth, 0.7), 0.012)
      strap(b, model, girth(model, 0.1, -0.95, 0.95, 0.022, 12), 0.42, col, 0.035)
      b.ball(seat[0], seat[1] + 0.06, seat[2] + 0.2, 0.22, 0.13, 0.09, tint(col, 0.9), [0.35, 0, 0], 10)
      b.ball(seat[0], seat[1] + 0.07, seat[2] - 0.19, 0.28, 0.15, 0.08, tint(col, 0.9), [-0.45, 0, 0], 10)
      strap(b, model, girth(model, 0.22, -PI, PI, 0.008, 30), 0.06, col)
      const chest = ring(model, new T.Vector3(0, trunkY + 0.02, 0.35), new T.Vector3(1, 0, 0), new T.Vector3(0, 0, 1), -PI * 0.5, PI * 0.5, 14, 0.01)
      strap(b, model, chest, 0.035, col)
      for (const s of sides) {
        // The rider's knee lies against the flap; his foot is in the iron a
        // little behind and below it, the leg long, as men rode then.
        const knee = on(model, 0.2, s * PI * 0.44, 0.1)
        const foot = [knee[0] + s * 0.03, knee[1] - 0.44, knee[2] - 0.06]
        const hang = on(model, 0.12, s * 1.05, 0.03)
        b.rod(hang, [foot[0], foot[1] + 0.07, foot[2]], 0.011, col, 4)
        // The iron.
        for (let k = 0; k < 10; k++) {
          const a = (k / 10) * PI * 2,
            c = ((k + 1) / 10) * PI * 2
          b.rod([foot[0], foot[1] + 0.06 * cos(a), foot[2] + 0.055 * sin(a)], [foot[0], foot[1] + 0.06 * cos(c), foot[2] + 0.055 * sin(c)], 0.007, iron, 4)
        }
        stirrups.push([foot[0], foot[1] - 0.04, foot[2]])
        knees.push(knee)
      }
    },
    ident,
  )
  return { seat: [seat[0], seat[1] + 0.05, seat[2]], stirrups, knees }
}
void max
void min

// A plain halter and lead, for a horse tied up or led out for sale.
export function halter(rig, model, seed) {
  const r = rng(seed * 29 + 7)
  r()
  bridle(rig, model, true, r, false)
}
