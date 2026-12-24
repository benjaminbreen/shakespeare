// A purse hangs from a belt, a letter lies flat and a book has a clasp.
// Each object is a single mesh, even when it has embroidery or gilding.
import { CylinderGeometry, Euler, Group, MathUtils, Quaternion, TorusGeometry } from 'three'
import { Batch, vec, tint } from '../players/geometry.js'
import { rings, sweep } from '../players/sculpt.js'
import { rng } from '../motion.js'
import { binding } from '../things/binding.js'
import { finish as F, finishObject } from '../things/surfaces.js'
import { hold } from './propModels.js'

const { PI, sin, acos, atan2, hypot } = Math
const { lerp, clamp, smoothstep: ease } = MathUtils
const tau = 2 * PI
const gold = 0xf5c868,
  brass = 0xb87531,
  ink = 0x382116
const colours = [0xa12e31, 0x16666b, 0x2f5394, 0x6d365a, 0xbb551d, 0x466630]
const band = new TorusGeometry(1, 0.17, 6, 20)
// The table and the eight sloping facets catch the light separately.
const jewel = new CylinderGeometry(.01, .016, .009, 8).toNonIndexed()
jewel.computeVertexNormals()
const circle = (b, x, y, z, r, c, rot) => b.add(band, x, y, z, r, r, r, c, rot)

function purse(b, dye, r) {
  b.kind = F.hide
  const angle = tau * r()
  rings(
    b,
    40,
    [
      [-0.084, 0],
      [-0.082, 0.029],
      [-0.069, 0.056],
      [-0.032, 0.075],
      [0.003, 0.07],
      [0.036, 0.047],
      [0.05, 0.026],
      [0.056, 0.026],
      [0.078, 0.047],
      [0.082, 0.044],
      [0.079, 0.037],
      [0.049, 0.017],
      [0.047, 0],
    ],
    dye,
    ([x, y, z], a) => {
      const fold = sin(10 * a + angle + 9 * y)
      const k = 1 + (0.052 + 0.12 * ease(y, -0.03, 0.07)) * fold
      return [x * k, y + 0.004 * fold, z * 0.78 * k, 0.89 + 0.25 * fold]
    },
  )
  b.kind = F.twine
  for (const d of [-1, 1]) {
    b.cyl(0, 0.053 + d * 0.004, 0, 0.033, 0.034, 0.008, d > 0 ? gold : brass, 14)
    const end = 0.003 - r() * 0.026
    sweep(
      b,
      [
        [0, 0.053, 0.029, 0.004],
        [d * 0.027, 0.062, 0.043, 0.004],
        [d * 0.034, 0.042, 0.052, 0.003],
        [d * 0.025, end, 0.062, 0.003],
      ],
      gold,
    )
    b.cyl(d * 0.025, end - 0.008, 0.062, 0.004, 0.009, 0.019, brass, 7)
    b.ball(d * 0.025, end, 0.062, 0.014, 0.014, 0.014, gold)
  }
  b.kind = F.metal
  b.ball(0, 0.053, 0.031, 0.023, 0.019, 0.017, gold)
}

function letter(b, dye, r) {
  b.kind = F.paper
  const paper = tint(0xffedc5, 0.86 + 0.15 * r())
  for (let j = 0; j < 3; j++)
    b.box(0, -0.004 + j * 0.003, 0, 0.2 - 0.002 * j, 0.003, 0.119, j === 1 ? 0xc39668 : paper, [
      0,
      (j - 1) * 0.027,
      0,
    ])
  b.box(0, 0.005, -0.025, 0.195, 0.003, 0.068, 0xffefcc, [-0.028, 0, 0])
  b.kind = F.linen
  for (const x of [-0.004, 0.004]) b.box(x, 0, 0, 0.003, 0.018, 0.123, dye)
  b.kind = F.hide
  b.cyl(0, 0.01, 0.01, 0.02, 0.023, 0.007, 0xb82518, 9)
  circle(b, 0, 0.014, 0.01, 0.014, 0xe04429, [PI / 2, 0, 0])
  // A rosette pressed into the sealing wax.
  for (let j = 0; j < 5; j++)
    b.local(0, .014, .01, j * tau / 5, () => b.oval(0, 0, .006, .006, .002, .009, 0x961b0b))
  b.cyl(0, .0148, .01, .0026, .003, .001, 0xef5231, 8)
  b.kind = F.plain
  // Broken pen strokes on the outside fold.
  for (let i = 0; i < 3; i++) {
    const length = .028 + r() * .03
    for (let j = 0; j < 7; j++) {
      const a = sin(i * 8 + j * 5)
      b.box(-.082 + length * j / 7, .007, -.031 + i * .009 + .0008 * a,
        length * (j % 3 ? .15 : .107), .0006, .0012, ink, [0, a * .29, 0])
    }
  }
}

function book(b, dye) {
  // Cover upwards when the book lies on a table. Keep the handhold
  // and breadth of the stolen volume as the binding changes.
  const saved = b.frame
  b.frame = saved.clone().makeRotationX(-PI / 2)
  binding(b, .161, .214, .056, dye, true)
  b.frame = saved
}

function ring(b, dye, r) {
  b.kind = F.metal
  circle(b, 0, -0.006, 0, 0.024, gold)
  for (const d of [-1, 1]) {
    b.oval(0.015 * d, 0.012, 0, 0.013, 0.017, 0.015, brass)
    b.ball(0.017 * d, 0.012, 0.005, 0.007, 0.007, 0.007, 0xfff3ce)
  }
  b.cyl(0, 0.019, 0, 0.019, 0.013, 0.009, gold, 8)
  b.add(jewel, 0, .026, 0, 1, 1, 1, tint(dye, 2.1), [0, r(), 0])
  for (let i = 0; i < 4; i++) b.local(0, .024, 0, i * PI / 2, () => {
    b.oval(0, 0, .015, .003, .006, .003, gold)
  })
}

function key(b, dye, r) {
  b.kind = F.metal
  circle(b, 0, 0.058, 0, 0.028, gold)
  for (const d of [-1, 1]) circle(b, d * 0.012, 0.047, 0, 0.01, brass)
  b.box(0, 0.056, 0.001, 0.015, 0.015, 0.006, dye, [0, 0, PI / 4])
  b.cyl(0, -0.029, 0, 0.007, 0.006, 0.121, 0xedbf69, 9)
  b.kind = F.chased
  for (const y of [-0.046, 0.019, 0.027]) b.cyl(0, y, 0, 0.012, 0.012, 0.006, gold)
  b.kind = F.metal
  for (let i = 0; i < 3; i++) {
    const l = 0.023 + r() * 0.015
    b.box(l / 2, -0.079 + i * 0.011, 0, l, 0.007, 0.009, gold)
  }
}

function silk(b, dye, r) {
  b.kind = F.silk
  const weave = tint(dye, 1.38)
  for (let j = 0; j < 3; j++) {
    b.local(0, 0.014 * (j - 1), 0, 0.082 * (r() - 0.5), () => {
      b.box(0, 0, 0, 0.191, 0.014, 0.132, j === 0 ? dye : weave)
      for (const d of [-1, 1]) {
        b.cyl(0, 0, d * 0.066, 0.007, 0.007, 0.191, weave, 8, [0, 0, PI / 2])
        b.box(d * 0.082, 0, 0, 0.007, 0.015, 0.145, gold)
      }
    })
  }
  for (let i = -3; i <= 3; i++) {
    for (const d of [-1, 1]) b.box(0.023 * i, 0.022, 0.042 * d, 0.009, 0.002, 0.009, gold, [0, PI / 4, 0])
  }
  b.kind = F.linen
  b.box(0, 0, 0, 0.024, 0.049, 0.149, 0xf6d590)
  for (const d of [-1, 1]) circle(b, d * 0.018, 0.033, 0, 0.016, gold, [1.3, 0, d * 0.21])
  b.oval(0, 0.032, 0, 0.02, 0.016, 0.026, brass)
}

const build = { book, key, purse, letter, silk, ring }
export function keepsake(kind, seed = 0) {
  const group = new Group()
  group.name = kind
  const b = new Batch()
  const r = rng(Math.imul(seed, 2417) ^ 0x925)
  const dye = colours[Math.floor(r() * colours.length)]
  build[kind](b, dye, r)
  finishObject(b, group)
  const mesh = group.children[0]
  mesh.geometry.center()
  mesh.geometry.computeBoundingBox()
  group.userData = { kind, halfHeight: mesh.geometry.boundingBox.max.y }
  return group
}

export const pulse = (q, a, b, c, d) => ease(q, a, b) * (1 - ease(q, c, d))
export const angle = (x, y, z) => new Quaternion().setFromEuler(new Euler(x, y, z, 'XYZ'))
export const pose = (joint, w, x, y, z) => joint.quaternion.slerp(angle(x, y, z), w)

// The eyes lead both the glance across the room and the look back at
// the satchel. These are optional inputs for makePerson.update.
export function filchLook(q, variant = 'lift') {
  const cast = variant === 'feint'
  return {
    gaze:
      (cast ? -0.68 : 0.68) * pulse(q, 0, 0.05, 0.09, 0.2) -
      (cast ? -0.61 : 0.52) * pulse(q, 0.46, 0.56, 0.67, 0.88),
    brow: 0.57 * pulse(q, 0, 0.16, 0.51, 0.81),
    blink: pulse(q, 0.67, 0.72, 0.73, 0.8),
  }
}

// Keep the supporting shoe where the walking solver left it. During a
// long reach, step in with the right foot and recover over the left.
export function plant({ hips, limbs, L }, q, advance, height, weight, stride, squat) {
  const step = pulse(q, 0.04, 0.29, 0.71, 1)
  const move = vec(-0.035, height, advance).sub(hips.position).multiplyScalar(weight)
  const local = move.clone().applyQuaternion(hips.quaternion.clone().invert())
  hips.position.add(move)
  for (const { thigh, knee, ankle, d, toeOut } of limbs) {
    const direction = thigh.quaternion.clone().multiply(knee.quaternion).multiply(ankle.quaternion)
    const foot = ankle.position
      .clone()
      .applyQuaternion(knee.quaternion)
      .add(knee.position)
      .applyQuaternion(thigh.quaternion)
      .sub(local)
    if (squat > 0) {
      // Raise the heel around the toe so a deep crouch does not push
      // the rear knee through the floor.
      const toe = vec(0, -0.079, 0.19)
      foot.add(toe.clone().applyQuaternion(direction))
      const heel = d < 0 ? 0.33 : 0.53 + 0.71 * ease(advance, -0.12, 0.27)
      direction.slerp(angle(heel, toeOut + d * 0.25, 0), squat)
      foot.sub(toe.applyQuaternion(direction))
    }
    if (d < 0) {
      foot.z += 0.38 * stride * step
      foot.y += 0.063 * stride * sin(PI * step)
      foot.x -= 0.071 * stride * step
    }
    const half = acos(clamp(foot.length() / (2 * L), 0.01, 1))
    thigh.rotation.set(-atan2(foot.z, hypot(foot.x, foot.y)) - half, 0, atan2(foot.x, -foot.y), 'ZXY')
    // Spread the knees to leave room for the arm between them. Rotating
    // about the line to the ankle keeps the shoe planted.
    if (squat > 0)
      thigh.quaternion.premultiply(new Quaternion().setFromAxisAngle(foot.normalize(), -0.58 * d * squat))
    knee.rotation.set(2 * half, 0, 0)
    ankle.quaternion.multiplyQuaternions(thigh.quaternion, knee.quaternion).invert().multiply(direction)
  }
}

// Pose the palm in the actor's local axes, independent of the lean of
// the shoulders. hold() solves the two bones backwards from that point.
const socket = vec(0.024, -0.094, 0.003)
export function palm(actor, limb, point, rotation, weight) {
  const { hips, spine } = actor
  const back = hips.quaternion.clone().multiply(spine.quaternion).invert()
  const contact = limb.d < 0 ? socket : vec(-socket.x, socket.y, socket.z)
  hold(limb, point.sub(hips.position).applyQuaternion(back), weight, rotation.premultiply(back), contact)
}

// Cup the ear as Will catches the words. The hand follows the head
// through the bend of the knees and the turn towards the reply.
export function listenIn(will, progress) {
  const {
    head,
    spine,
    root,
    limbs: [right],
  } = will
  const weight = pulse(progress, 0, 0.12, 0.83, 1)
  const reply = ease(progress, 0.37, 0.49)
  head.rotation.z += weight * (0.18 + 0.11 * reply)
  head.rotation.y += weight * (0.18 - 0.31 * reply)
  spine.rotation.z += weight * 0.115
  spine.rotation.y += weight * 0.16
  const ear = root.worldToLocal(head.localToWorld(vec(-0.138, 0.039, -0.009)))
  palm(will, right, ear, angle(-2.74, -0.37, -0.23), weight)
  right.grasp?.(0.48 - 0.22 * weight, weight * 0.35)
}

function toss({ limbs: [right, left], spine, head }, q) {
  const w = pulse(q, 0, 0.22, 0.68, 1)
  const wind = pulse(q, 0, 0.21, 0.26, 0.46)
  const fling = pulse(q, 0.29, 0.52, 0.56, 0.86)
  const open = pulse(q, 0.43, 0.53, 0.63, 0.93)
  const twist = -0.5 * wind + 0.46 * fling
  spine.rotation.x += 0.15 * wind - 0.08 * fling
  spine.rotation.y += twist
  head.rotation.y -= twist + 0.31 * wind
  head.rotation.x -= 0.22 * fling
  pose(left.shoulder, w, 0.5 * fling - 0.68 * wind, -0.23, 0.32)
  pose(left.elbow, w, -0.66, 0, 0)
  pose(right.shoulder, w, 0.29 + 0.47 * wind - 2.41 * fling, 0.04, -0.45 + 0.26 * fling)
  pose(right.elbow, w, -0.62 - 0.74 * wind + 0.42 * fling, 0, 0)
  pose(right.wrist, w, 0.38 + 0.4 * wind - 1.15 * open, -0.68, -0.29)
  right.grasp?.(0.52 + 0.63 * wind - 0.49 * open, open)
}

// After contact the object is independent of the table, cloth or moving
// wearer. Remember the angle at which it was picked up and the place it
// came from, even if the wearer has walked on by the next frame.
const lifted = new WeakMap()
export function filch(will, target, prop, q, variant = 'lift') {
  if (prop && q < 0.52) lifted.delete(prop)
  if (q >= 0.91 && prop && variant !== 'feint') {
    prop.visible = false
    lifted.delete(prop)
  }
  if (q <= 0 || q >= 1) return
  if (variant === 'feint') return toss(will, q)
  const {
    root,
    hips,
    spine,
    head,
    hip,
    limbs: [right, left],
    satchel,
  } = will
  const cloth = variant === 'cloth'
  const box = variant === 'box'
  const kind = prop?.userData.kind
  const flat = kind === 'letter' || kind === 'book' || kind === 'silk'
  const paper = kind === 'letter' || kind === 'book'
  const start = root.worldToLocal(vec().copy(target))
  let grip
  if (prop && q >= 0.52 && q < 0.91) {
    grip = lifted.get(prop)
    if (!grip || q < grip.last) {
      grip = { at: start.clone(), rotation: prop.quaternion.clone() }
      lifted.set(prop, grip)
    }
    grip.last = q
    start.copy(grip.at)
  }

  const w = pulse(q, 0, 0.22, 0.78, 1)
  const glance = pulse(q, 0, 0.15, 0.16, 0.32)
  const lean = pulse(q, 0.08, 0.45, 0.55, 0.81)
  const pinch = pulse(q, 0.44, 0.55, 0.89, 0.96)
  const tuck = ease(q, 0.54, 0.895)
  const turn = pulse(q, 0.56, 0.81, 0.87, 1)
  const far = ease(start.z, 0.46, 1.43)
  const near = 1 - ease(start.z, 0.21, 0.65)
  const low = ease(1.17 - start.y, 0, 0.71)
  // A find on the boards needs a deep squat. Put the weight behind
  // the shoes for a close find, over the forward knee for a long one.
  const floor = variant === 'ground' ? 1 : 1 - ease(start.y, 0.05, 0.49)
  const dip = lerp(0.055 + 0.16 * far + 0.25 * low + (cloth ? 0.075 : 0), 0.43, floor)
  const height = hip - 0.087 - 0.035 * glance - (dip - 0.087) * lean
  const advance = lerp(0.043 + 0.385 * far - 0.23 * near, clamp(start.z - 0.61, -0.36, 0.43), floor)
  const stride = lerp(ease(advance, 0.1, 0.32), ease(advance, -0.19, 0.29), floor)
  plant(will, q, advance * lean, height, w, stride, floor * lean)
  const pitch = 0.18 + lerp(0.12 + 0.56 * far + 0.29 * low, 1.04, floor) * lean + 0.08 * turn
  const yaw = (cloth ? 0.28 : 0.43) * lean - 0.52 * turn - 0.21 * glance
  pose(spine, w, pitch, yaw, -0.12 * lean + 0.19 * turn)
  pose(head, w, -0.83 * pitch + 0.32 * lean + 0.18 * turn, -yaw + 0.93 * glance - 0.64 * turn, 0.16 * glance)
  if (satchel) {
    satchel.rotation.x += 0.19 * lean - 0.14 * turn
    satchel.rotation.z -= 0.2 * turn
    // The other hand has it by the strap while something goes in.
    will.bagHeld = pulse(q, 0.5, 0.66, 0.9, 1)
  }

  // The spare hand parts the hanging, lifts the lid or balances the
  // turn. Keep it in contact with a lid until the other hand is clear.
  if (box || cloth) {
    const lift = pulse(q, 0.13, 0.42, 0.62, 0.81)
    const other = start.clone()
    other.x += 0.19 + (cloth ? 0.11 : -0.083) * lift
    other.y += (cloth ? 0.16 : 0.095) + (cloth ? 0.11 : 0.325) * lift
    other.z += cloth ? -0.012 : (1 - near) * (-0.3 + 0.34 * lift)
    palm(will, left, other, angle(-1.26 - 0.73 * lift, -0.62, 0), pulse(q, 0, 0.19, 0.62, 0.89))
    left.grasp?.(0.41 + 0.32 * lift, 0.24)
  } else {
    pose(left.shoulder, w, 0.4 * lean - 0.4 * turn, -0.52, 0.32 + 0.39 * lean)
    pose(left.elbow, w, -0.48 - 0.64 * turn, 0, 0)
    pose(left.wrist, w, 0.37, -0.15, 0.047)
    left.grasp?.(0.53 - 0.38 * lean, 0.67 * lean)
  }

  const pocket = (satchel?.position.clone() || vec(-0.143, 0.012, -0.147))
    .add(vec(-0.068, 0.04, 0.03))
    .add(hips.position)
  const lift = sin(PI * tuck)
  const path = start.clone().lerp(pocket, tuck)
  path.x -= 0.36 * lift
  path.y += lift * (box ? 0.31 : 0.21)
  path.z += 0.091 * lift
  const contact = vec(0, kind === 'purse' ? 0.05 : flat && !cloth ? 0.018 : 0, 0)
  const hand = path.add(contact)
  const gather = pulse(q, 0, 0.19, 0.2, 0.46)
  hand.z -= clamp(start.z - 0.54, -0.23, 0.24) * gather
  hand.y += (box ? 0.35 : 0.14 + 0.3 * floor) * gather
  hand.x -= 0.19 * gather
  const gripAngle = angle(
    lerp(cloth ? -1.48 : -1.25, -0.19 - 0.72 * far, floor),
    lerp(flat && !cloth ? 1.29 : 0.37, 0.36, floor),
    0,
  )
  gripAngle.slerp(angle(0.32, 0.22, -0.17), ease(q, 0.59, 0.85))
  palm(will, right, hand, gripAngle, pulse(q, 0.06, 0.38, 0.89, 1))
  right.grasp?.(0.48 * (1 - w) + 0.1 + (flat ? 0.44 : 1.07) * pinch, 0.83 * (1 - pinch), paper ? pinch : 0)

  if (grip) {
    prop.visible = true
    const held = right.wrist.localToWorld(socket.clone()).sub(contact.multiplyScalar(will.height))
    prop.position.copy(root.localToWorld(start)).lerp(held, ease(q, 0.52, 0.61))
    const inside = root.getWorldQuaternion(new Quaternion()).multiply(angle(flat ? -PI / 2 : 0, 0.53, 0.04))
    prop.quaternion.copy(grip.rotation).slerp(inside, ease(q, 0.53, 0.82))
    prop.rotateZ(-0.45 * lift)
  }
}
