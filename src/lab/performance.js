import * as T from 'three'
import { personSteps } from '../players.js'
import { plantFeet } from '../players/footing.js'
import { shaftLength } from '../players/carried.js'
import { showContacts } from '../players/contacts.js'
import { drape } from '../players/drape.js'
import { hold as grip, support } from '../play/propModels.js'
import { faceLoad, takeWeight } from '../play/handling.js'
import { Batch } from '../players/geometry.js'
import { binding } from '../things/binding.js'
import { finishObject } from '../things/surfaces.js'
import { contact } from '../inn.js'
import { clamp, delta, smooth, DT } from './encounter.js'
import { S } from '../settings.js'

const { sin, cos, abs, min, max, PI } = Math
const mix = (a, b, t) => a + (b - a) * t
const vec = (...a) => new T.Vector3(...a)
export function bookStack() {
  const g = new T.Group()
  const batch = new Batch()
  const flat = new T.Matrix4().makeBasis(vec(0, 0, -1), vec(-1, 0, 0), vec(0, 1, 0))
  let h = 0
  for (const [w, z, t, c, offset, yaw] of [
    [0.295, 0.188, 0.064, 0x612b1f, 0, 0],
    [0.26, 0.177, 0.048, 0x253f39, 0.006, -0.041],
    [0.213, 0.151, 0.048, 0x922e22, -0.009, 0.074],
  ]) {
    batch.frame.makeRotationY(yaw).multiply(flat).setPosition(offset, h + t / 2, 0)
    binding(batch, z, w, t, c)
    h += t + 0.002
  }
  finishObject(batch, g)
  return g
}

const corner = vec(), palmPad = vec(), palmFrame = new T.Quaternion(), handAngles = new T.Euler()
function carryBooks(limb, books, carryingSide) {
  const d = limb.d
  if (d === carryingSide) {
    // The heel of one hand bears the weight near the centre of the
    // lower board, with the forearm tucked under the books.
    support(limb, books, d * 0.039, 0, 0.012, 0.87, 1, 0.98)
  } else {
    // The other hand steadies the exposed corner. The finger pads
    // curl round the spine of the book and the thumb rests higher.
    corner.set(d * 0.147, 0.043, 0.071).applyQuaternion(books.quaternion).add(books.position)
    palmFrame.setFromEuler(handAngles.set(-1.735, -d * 0.085, 0, 'YXZ')).premultiply(books.quaternion)
    grip(limb, corner, 1, palmFrame, palmPad.set(-d * 0.026, -0.071, 0), 0.84)
    limb.grasp?.around('corner')
  }
}

// A walking stick lands with the opposite foot. Start at that footprint
// so the tip stays put on the stone, then solve back up the rigid shaft
// to the palm. The armpit steadies the upper end of a crutch.
const pole = vec(), contactPoint = vec(), upAxis = vec(0, 1, 0)
const chestFrame = new T.Quaternion(), poleFrame = new T.Quaternion()
function plantAid({ root, height, hips, spine, limbs, profile, holds, uprights }, { feet, ground }) {
  const length = shaftLength[profile.aid]
  if (!length || !holds[1]) return
  const bone = uprights.find(({ bone }) => bone.name === 'Aid')?.bone
  if (!bone) return
  const arm = limbs.find((l) => l.d === 1)
  const foot = feet.legs.find((leg) => leg.side === -1)
  const crutch = profile.aid === 'crutch'
  const forward = holds[1] === 'forward'
  const side = abs(arm.shoulder.position.x) + (crutch ? 0.103 : 0.113)
  const skirt = profile.female ? 0.125 + 0.033 * profile.hips : 0
  const lead = crutch ? 0.049 : forward ? 0.36 : 0.219
  const yaw = root.rotation.y, c = cos(yaw), s = sin(yaw)
  const heading = foot.yaw - foot.heading
  const dx = side + skirt - foot.stance, dz = lead - foot.lead
  const x = foot.x + height * (dx * cos(heading) + dz * sin(heading))
  const z = foot.z + height * (dz * cos(heading) - dx * sin(heading))
  const x0 = x - root.position.x, z0 = z - root.position.z
  const rise = ground ? (ground(x, z) - ground(root.position.x, root.position.z)) / height : 0
  contactPoint.set((c * x0 - s * z0) / height, rise + 0.066 * sin(PI * foot.travel) ** 2, (s * x0 + c * z0) / height)
  // Let the arm advance a little as the shaft rocks over its tip.
  const across = clamp((side - contactPoint.x) * 0.72 - (crutch ? 0.036 : 0), -0.22, 0.22)
  const ahead = clamp((lead - contactPoint.z) * 0.73 + (crutch ? -0.022 : 0.064), -0.35, 0.35)
  pole.set(across, Math.sqrt(length * length - across * across - ahead * ahead), ahead)
  chestFrame.copy(hips.quaternion).multiply(spine.quaternion).invert()
  contactPoint.add(pole).sub(hips.position).applyQuaternion(chestFrame)
  poleFrame.setFromUnitVectors(upAxis, pole.normalize()).premultiply(chestFrame)
  palmFrame.setFromEuler(handAngles.set(crutch ? 0 : -PI / 2, 0, 0, 'XYZ')).premultiply(poleFrame)
  grip(arm, contactPoint, 1, palmFrame, bone.position, 0.82)
  bone.quaternion.copy(palmFrame).invert().multiply(poleFrame)
}
function soleMarker(color) {
  const g = new T.Group()
  const m = new T.MeshBasicMaterial({
    color,
    opacity: 0.83,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    side: T.DoubleSide,
  })
  const shape = new T.Mesh(new T.RingGeometry(0.088, 0.098, 32).rotateX(-PI / 2), m)
  shape.scale.z = 1.75
  shape.position.z = 0.052
  shape.renderOrder = 20
  g.add(shape)
  const toe = new T.Mesh(new T.CircleGeometry(0.019, 12).rotateX(-PI / 2), m)
  toe.position.z = 0.213
  toe.renderOrder = 20
  g.add(toe)
  return g
}
export function performer(scene, d, carry = false, fine = true) {
  const steps = performerSteps(scene, d, carry, fine)
  for (;;) {
    const step = steps.next()
    if (step.done) return step.value
  }
}
// The same performer made in steps (see `personSteps`). Nothing is put in
// the scene before the last step.
export function* performerSteps(scene, d, carry = false, fine = true) {
  const actor = yield* personSteps(d.kind, d.slot, d, fine)
  const shadow = contact(scene, 1.04, 0.7, 0.012)
  scene.add(actor.root)
  const soles = [soleMarker(0xffe299), soleMarker(0x7fe4d2)]
  for (const s of soles) scene.add(s)
  const books = carry ? bookStack() : null
  if (books) actor.spine.add(books)
  const items = [actor.root, shadow, ...soles]
  return {
    actor,
    shadow,
    soles,
    books,
    body: {},
    hide() {
      items.forEach((o) => (o.visible = false))
    },
    dispose() {
      for (const o of items) {
        scene.remove(o)
        o.traverse((n) => {
          n.geometry?.dispose()
          n.skeleton?.dispose()
          if (o !== actor.root || n.parent === books) n.material?.dispose()
        })
      }
    },
  }
}
// Guide the wrist to a real position in chest space, preserving the
// two measured segment lengths. The supporting elbow stays outside the ribs.
export function hold(limb, x, y, z, weight) {
  const { shoulder, elbow, wrist, d } = limb
  const v = vec(x, y, z).sub(shoulder.position),
    a = elbow.position.length(),
    b = wrist.position.length()
  const length = clamp(v.length(), abs(a - b) + 0.002, a + b - 0.001)
  const axis = v.normalize(),
    bend = vec(0.54 * d, -0.91, -0.47)
  bend.addScaledVector(axis, -bend.dot(axis)).normalize()
  const along = (a * a + length * length - b * b) / (2 * length)
  const u = axis
    .clone()
    .multiplyScalar(along)
    .addScaledVector(bend, Math.sqrt(max(0, a * a - along * along)))
  // Carry the hinge axis with the upper arm. Independently aiming the two
  // segments can roll the elbow through a half turn while the hand returns.
  const right = vec().crossVectors(axis, u).normalize()
  const up = u.normalize().negate()
  const q = new T.Quaternion().setFromRotationMatrix(
    new T.Matrix4().makeBasis(right, up, vec().crossVectors(right, up)),
  )
  shoulder.quaternion.slerp(q, weight)
  const pitch = -Math.acos(clamp((length * length - a * a - b * b) / (2 * a * b), -1, 1))
  elbow.rotation.set(mix(elbow.rotation.x, pitch, weight), 0, 0)
  wrist.rotation.y = mix(wrist.rotation.y, -0.29 * d, weight)
}
// Turn a held hand so that the fingers and the palm face these ways, in
// chest space.
function turnHand({ shoulder, elbow, wrist, d }, fingers, palm, weight) {
  const y = fingers.normalize().negate()
  const x = palm.multiplyScalar(-d)
  x.addScaledVector(y, -x.dot(y)).normalize()
  const q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, vec().crossVectors(x, y)))
  wrist.quaternion.slerp(q.premultiply(shoulder.quaternion.clone().multiply(elbow.quaternion).invert()), weight)
}
// Like `pulse`, but held between b and c.
const spell = (t, a, b, c, e) => smooth((t - a) / (b - a)) * (1 - smooth((t - c) / (e - c)))
export const pulse = (t, a, b, c) => smooth((t - a) / (b - a)) * (1 - smooth((t - b) / (c - b)))

// The shoulder nearest the obstacle draws back. The other arm opens
// for balance a little later, as the next foot takes the weight.
function objectPose({ spine, head, limbs }, s, age, strength, recoil) {
  const { nx, nz, kind } = s.motion.bump
  const lateral = nx * cos(s.angle) - nz * sin(s.angle)
  const forward = nx * sin(s.angle) + nz * cos(s.angle)
  const low = kind === 'barrel' || kind === 'crate'
  const settle = strength * pulse(age, 0.11, 0.25, 0.49)
  const reach = strength * pulse(age, 0.015, 0.145, 0.44)
  const lean = forward * ((low ? 0.22 : 0.31) * recoil - (low ? 0.15 : 0.074) * settle)
  const twist = -lateral * (0.31 * recoil + 0.13 * settle)
  spine.rotation.x += lean
  spine.rotation.y += twist
  spine.rotation.z -= lateral * (0.27 * recoil - 0.1 * settle)
  head.rotation.x += -0.6 * lean + (low ? 0.28 : 0.12) * reach
  head.rotation.y -= 0.65 * twist + 0.28 * lateral * settle
  head.rotation.z += 0.17 * lateral * reach
  if (s.handsBusy) return
  for (const { d, shoulder, elbow, wrist } of limbs) {
    const away = d * lateral
    shoulder.position.y += (0.019 - 0.012 * away) * recoil
    shoulder.rotation.x = mix(shoulder.rotation.x, (low ? -0.16 : 0.08) - 0.17 * away, reach)
    shoulder.rotation.z = mix(shoulder.rotation.z, d * ((low ? 0.61 : 0.51) + 0.29 * away), reach)
    elbow.rotation.x = mix(elbow.rotation.x, (low ? -1.25 : -1.68) + 0.48 * away, reach)
    wrist.rotation.x -= 0.34 * reach
  }
}

// Check the space each arm swings through. Draw just that arm in as
// the rim comes close, before the body hits or slips past it.
function clearRims({ cargo, actor, body }, s, dt) {
  const dx = sin(s.angle), dz = cos(s.angle)
  // A resting hand hangs close to the seam. Looking a full swing ahead
  // here held a hand at chest height while Will stood beside a cask.
  const stride = smooth(s.speed / 0.7)
  const handZ = mix(0.035, 0.17, stride)
  const reach = 0.48 + 0.067 * s.speed
  const lifts = body.lifts ??= [0, 0]
  for (const limb of actor.limbs) {
    const side = limb.d * 0.24
    const hand = limb.d > 0 ? 1 : 0
    let lift = 0
    for (const p of cargo) {
      const x = p.x - s.x, z = p.z - s.z
      if (abs(x) > 1.4 || abs(z) > 1.4) continue
      const across = x * dz - z * dx - side
      const ahead = x * dx + z * dz - handZ
      const gap = Math.hypot(across, ahead) - p.r
      const near = smooth((reach - gap) / (reach - 0.1))
      const moving = max(stride, smooth((0.095 - gap) / 0.105))
      lift = max(lift, moving * near * smooth((p.h / actor.height - 0.64) / 0.28))
    }
    lifts[hand] += clamp(lift - lifts[hand], -dt * 4.7, dt * 8.3)
    if (lifts[hand]) hold(limb, side, 0.25 + 0.145 * stride, 0.17 + 0.024 * stride, lifts[hand])
  }
}

// The soles and pelvis move with the step. Solve the wrists last so the
// palms stay on the rim while the shoulders rise and fall above them.
function pushPose({ spine, head, limbs, hips }, s, weight, low) {
  const { x, z, r, h, nx, nz, kind, leanX = 0, leanZ = 0 } = s.motion.push
  const angle = Math.atan2(-nx, -nz)
  const facing = clamp(delta(angle, s.angle), -0.8, 0.8)
  const stride = s.feet?.phase ?? 0
  const moving = smooth(s.speed / 0.72)
  const drive = moving * sin(stride - 0.53)
  const lean = 0.32 + 0.31 * low + 0.018 * moving * cos(2 * stride)
  spine.rotation.x = mix(spine.rotation.x, lean + 0.014 * sin(3 * s.clock), weight)
  spine.rotation.y = mix(spine.rotation.y, 0.76 * facing - hips.rotation.y, 0.77 * weight)
  spine.rotation.z = mix(spine.rotation.z, 0.042 * drive, 0.67 * weight)
  head.rotation.x = mix(head.rotation.x, 0.14 - 0.69 * lean, 0.81 * weight)
  head.rotation.y *= 1 - 0.65 * weight
  const chest = spine.getWorldQuaternion(new T.Quaternion()).invert()
  for (const limb of limbs) {
    const d = limb.d
    limb.shoulder.position.y += weight * (0.016 + d * 0.011 * drive)
    const side = d * Math.min(0.178, 0.46 * r)
    let point
    if (kind === 'crate') {
      // Keep both hands on the boards even at a corner.
      const edge = r - 0.056
      const depth = s.r + 0.065
      point = vec(
        clamp(s.x - nx * depth - nz * side, x - edge, x + edge),
        h * 0.98,
        clamp(s.z - nz * depth + nx * side, z - edge, z + edge),
      )
    } else {
      const rim = Math.sqrt((0.85 * r) ** 2 - side ** 2) - 0.052
      const dx = nx * rim - nz * side, dz = nz * rim + nx * side
      const rock = r * 0.86 * Math.hypot(leanX, leanZ)
      point = vec(x + dx + h * leanX, h + rock - dx * leanX - dz * leanZ, z + dz + h * leanZ)
    }
    // Lift the hands clear of the rim before turning away. A target
    // left behind the moving shoulder can turn the elbow inside out.
    spine.worldToLocal(point).lerp(vec(d * 0.28, 0.365 - 0.23 * low, 0.145), 1 - weight * weight)
    point.y += sin(PI * weight) * (0.054 + 0.14 * max(0, d * facing)) * (1 - low)
    const yaw = s.angle + facing * weight
    const palm = new T.Quaternion().setFromEuler(new T.Euler(-PI / 2, yaw - d * 0.21, d * PI / 2, 'YZX'))
    const reach = weight * (1.72 - 0.72 * weight)
    grip(limb, point, reach, palm.premultiply(chest), vec(-d * 0.015, -0.051, 0))
    limb.grasp?.(mix(0.66, 0.06, weight), 0.73 * weight)
  }
}

// The capsule stays on the clear patch beside the bed for getting up.
// Leave the usual planted feet solver out of a seated or reclining pose.
function restPose(actor,s,dt,r) {
  const { root, hips, limbs, head } = actor
  const { bed, rise, mix:q } = r
  const a = s.angle + delta(r.a,s.angle)*q
  root.rotation.y = a
  actor.update(s.clock,dt,0,!bed && !rise?'sit':'idle',undefined,{
    bench:!bed, blink:bed?q:0, look:bed?{ yaw:.23, pitch:.04 }:undefined,
  })
  const x = r.x-s.x, z = r.z-s.z
  hips.position.x += (x*cos(a)-z*sin(a))*q/root.scale.x
  hips.position.z += (x*sin(a)+z*cos(a))*q/root.scale.z
  const y = r.f.y-r.floor + (bed ? .139 : .102)
  hips.position.y = mix(hips.position.y,y/root.scale.y,q)
  if (bed) {
    hips.rotation.x -= PI*.5*q
    head.rotation.y += .21*q
    for (const { d, shoulder, elbow, knee, thigh, ankle } of limbs) {
      const bent = d<0 ? .19 : .053
      thigh.rotation.x -= bent*q
      knee.rotation.x += 2*bent*q
      ankle.rotation.x += (.31-bent)*q
      shoulder.rotation.x += (d>0 ? .21 : .065)*q
      elbow.rotation.x -= (d>0 ? .65 : .09)*q
      shoulder.rotation.y += d*.55*q
    }
  }
}

// Breaststroke. The hands sweep out, draw under the chin and reach
// forward as the heels gather and kick. Measure the reach parallel to
// the surface, then solve each arm in the tilting chest's own frame.
function swimPose(actor, s, dt, w) {
  const { root, hips, spine, limbs, hip, head } = actor
  root.rotation.y = s.angle
  actor.update(s.clock, dt, 0, 'idle', undefined, { blink: 1 - smooth((w.age - 0.35) / 0.19) })
  const q = w.exit ? w.exit.time / w.exit.duration : 0
  const weight = smooth(w.age / 0.32) * (1 - smooth((q - 0.57) / 0.43))
  const t = w.cycle, beat = 2 * PI * t
  const stroke = w.glide * (1 - smooth(q / 0.5))
  const gather = pulse(t, 0.15, 0.53, 0.79)
  const breathe = pulse(t, 0.06, 0.37, 0.71)
  const climb = pulse(q, 0, 0.46, 1)
  // Keep the face clear of a jetty. When the foot reaches the shore
  // line the chest is still offshore and both hands can find the lip.
  const brace = (w.brace || 0) * weight * (1 - smooth((q - 0.26) / 0.6))
  const pitch = (0.17 + stroke * (0.93 - 0.23 * breathe) + 0.34 * climb) * weight
  const roll = 0.043 * sin(beat) * weight
  hips.position.set(0, hip + 0.45 * (1 - cos(pitch)), -0.37 * sin(pitch) - 0.44 * brace)
  hips.rotation.set(1.14 * pitch, 0, roll)
  spine.rotation.set(-0.14 * pitch, 0, -0.56 * roll)
  head.rotation.set(-0.81 * pitch - 0.12 * breathe * stroke, s.look * 0.37, -0.44 * roll)
  for (const limb of limbs) {
    const { d, thigh, knee, ankle, shoulder } = limb
    const scull = sin(beat + d * 0.63)
    const low = 0.32 + 0.14 * d * scull
    const bend = mix(low, 0.07 + 0.52 * gather, stroke) + (d > 0 ? 0.83 : 0.12) * climb
    thigh.rotation.set(-bend * weight, 0, d * (0.15 + stroke * (0.31 * gather - 0.09)) * weight)
    knee.rotation.set(1.84 * bend * weight, 0, 0)
    ankle.rotation.set((0.31 * stroke - bend) * weight, 0, 0)
    const draw = pulse(t, 0.13, 0.45, 0.78)
    const spread = pulse(t, 0.015, 0.24, 0.51)
    const x = mix(0.44 + 0.15 * scull, 0.12 + 0.48 * spread, stroke)
    const y = mix(-0.18 + 0.052 * cos(beat), -0.072 - 0.17 * draw, stroke)
    const z = mix(0.22 - 0.092 * scull, 0.54 - 0.36 * draw, stroke)
    const catchLip = w.exit ? pulse(q, 0, 0.19, 0.82) : 0
    const lift = mix(y, clamp(-s.y / actor.height - hips.position.y - shoulder.position.y * cos(pitch), -0.49, 0.46), catchLip)
    const reach = mix(z, 0.094 - hips.position.z - shoulder.position.y * sin(pitch), catchLip)
    hold(limb, d * mix(x, 0.22, climb),
      shoulder.position.y + lift * cos(pitch) + reach * sin(pitch),
      reach * cos(pitch) - lift * sin(pitch), weight)
    limb.grasp?.(0.08, weight)
  }
}

export function pose(f, s, marks = false) {
  const { actor: a, shadow, soles, body } = f
  // Books knocked from the arms are on the ground, until they are being
  // gathered back into them (town/drops.js, which also asks for a stoop).
  const books = f.books && (f.books.visible || s.dropped?.cradle) ? f.books : null
  const stoop = s.dropped?.stoop || 0, peer = s.dropped?.peer || 0
  body.crouch = 0.22 * stoop
  const { hips, spine, head, limbs, root, profile: d } = a
  root.visible = shadow.visible = true
  root.position.set(s.x, 0, s.z)
  const dt = body.clock != null && s.clock > body.clock ? Math.min(0.083, s.clock - body.clock) : DT
  if (a.restPose || (s.motion?.swim && !s.motion.air)) {
    body.feet = undefined
    body.still = 0
    body.clock = s.clock
    if (a.restPose) restPose(a,s,dt,a.restPose)
    else swimPose(a, s, dt, s.motion.swim)
    return 0
  }
  if (s.props) faceLoad(s, dt)
  root.rotation.y = s.angle
  if (s.freeFeet) body.feet = undefined
  const r = s.react
  const t = r ? (s.clock - r.time) * r.rate : 9
  const kind = r?.kind || '',
    force = r?.force || 0,
    side = r?.side || 1
  const weight = clamp(0.43 + 0.57 * force)
  const impact = pulse(t, -0.004, 0.104, 0.49) * weight
  const recover = pulse(t, 0.08, 0.31, 0.85) * weight
  const attention = pulse(t, 0.11, 0.48, 1.88)
  const answer = pulse(t, 0.3, 0.67, 1.45)
  const turn = clamp(delta(r?.look ?? s.angle, s.angle), -1.5, 1.5)
  const lift = kind === 'startle' || kind === 'cap'
  const brace = kind === 'brace'
  const mild = kind === 'brush' || kind === 'check'
  const angry = kind === 'protest' || brace
  const surprise = pulse(t, 0, 0.135, 0.55)
  const check = r && kind === 'books' ? answer : 0
  const bump = !s.freeFeet && s.motion?.bump
  const pushing = !s.freeFeet && !s.handsBusy && s.motion?.push
  const available = 1 - clamp(impact + recover)
  const press = pushing ? pushing.weight * available : 0
  const low = press ? smooth((1.21 - pushing.h / a.height) / 0.55) : 0
  const age = bump ? s.clock - bump.time : 1
  const jolt = age >= 0 && age < 0.49 ? bump.force * available : 0
  const recoil = jolt && jolt * pulse(age, 0, 0.092, 0.314)
  // Let the planted solver shorten the catch step and bend the knees
  // without moving an anchored shoe.
  const hit = max(
    0.81 * recoil,
    clamp((impact * 0.58 + recover * 0.5) * (mild ? 0.55 : 1) * (brace ? 0.7 : 1)),
  )
  const idle = (1 - clamp(s.speed * 1.8)) * (1 - attention)
  // Let Will settle first, then look round, check his satchel or touch
  // his beard. A turn, collision, or object action takes priority.
  const occupied =
    a.attention?.other || !S.motion.habits || s.handsBusy || s.freeFeet || s.speed > 0.09 || jolt || press || t < 1.86 || s.prep > 0.04
  body.still = occupied || !a.satchel ? 0 : (body.still || 0) + dt
  // Out of the river and standing at last, he shakes the water from his
  // hair and wrings out the skirts of his doublet, before anything else.
  // Moving off breaks it short, and he takes it up again when he stops.
  const damp = a.wet?.due && a.wet.run > 0.04 ? a.wet : null
  if (damp && !occupied && s.speed < 0.06) damp.act += dt
  else if (damp && damp.act < 4.9) damp.act = min(damp.act, damp.act < 2 ? 0 : 2)
  if (damp?.act > 5) damp.due = false
  const busy = damp && !occupied ? damp.act : 0
  if (busy) body.still = 0
  // A long run leaves him blown. When he stops he bends with his hands on
  // his thighs until he has his breath. Standing about in wet clothes, he
  // hugs himself and shivers.
  if (a.satchel) {
    const running = s.speed > 3.6 && !s.freeFeet
    body.blown = clamp((body.blown || 0) + (running ? dt / 11 : -dt / 13))
    if (occupied || busy || s.speed > 0.06) body.spent = body.blown > 0.62 && !busy ? 0 : null
    else if (body.spent != null) body.spent += dt
    // Being jostled only makes the shiver wait.
    if (s.speed > 0.09 || !(a.wet?.cloth > 0.42) || a.wet.sky) body.cold = 0
    else if (!occupied && !busy && (body.spent ?? 9) > 4.2) body.cold = (body.cold || 0) + dt
  }
  const puffed = body.spent != null ? spell(body.spent, 0.2, 0.85, 2.7, 4.1) : 0
  const chill = body.cold && !occupied && !busy ? spell(body.cold % 11.5, 1.2, 1.9, 4.4, 5.3) : 0
  if (puffed || body.cold) body.still = 0
  const wetHair = pulse(busy, 0.55, 0.85, 1.75), wetCloth = spell(busy, 2, 2.6, 4, 4.8)
  const rest = body.still % 25.3
  const survey = pulse(rest, 1.85, 2.68, 4.78) - pulse(rest, 15.4, 16.17, 17.9)
  const pick = pulse(rest, 5.14, 5.93, 7.21)
  const ponder = pulse(rest, 10.41, 11.16, 13.12)
  const jacket = pulse(rest, 20.1, 20.83, 21.95)
  const response = 1 - Math.exp(-dt * 18)
  const settle = (value, goal) => mix(value || 0, goal, response)
  // The brakes can engage fully in one tick. Let the shoulders catch up
  // over the following few frames while the feet stop immediately.
  body.brake = settle(body.brake, s.brake)
  body.survey = settle(body.survey, survey)
  body.pick = settle(body.pick, pick)
  body.ponder = settle(body.ponder, ponder)
  body.jacket = settle(body.jacket, jacket)
  body.shake = settle(body.shake, wetHair)
  body.wring = settle(body.wring, wetCloth)
  body.puffed = settle(body.puffed, puffed)
  body.chill = settle(body.chill, chill)
  const look = s.look * (1 - (a.attention?.weight || 0))
  const glance = clamp(
    0.48 * look +
      turn * (attention * 0.46 + surprise * 0.37) +
      (S.motion.glances ? 0 : 0.095 * sin(s.clock * 1.35 + d.seed)),
    -0.8,
    0.8,
  )
  const watch = s.prep || 0,
    highGuard = ['John', 'Simon', 'Hal', 'Rob'].includes(d.name)
  const carryingSide = d.slot % 3 === 1 ? 1 : -1
  const act = {
    bookSide: books && !s.dropped && abs(look) < 0.16 ? carryingSide : 0,
    gaze: clamp(glance + survey * 0.42 + 0.21 * ponder, -0.8, 0.8),
    brow: watch * (highGuard ? -0.97 : 1.2) + surprise * (lift ? 2.2 : 1.5) - (angry ? answer * 1.5 : 0),
    reacting: t < 1.65,
    look: s.tilt ? { yaw: 0, pitch: s.tilt } : undefined,
    reset: !body.feet,
    planted: !!body.feet,
    blink: pulse(t, 0, 0.044, 0.133) * clamp(force + 0.2),
    jaw: clamp(
      (lift ? 0.64 : 0.31) * surprise +
        (angry ? 0.78 : kind === 'startle' ? 0.41 : 0.09) * answer * abs(sin(t * 13)),
    ),
    smile: mix(d.kind === 'player' ? 0.24 : 0.04, angry ? -0.83 : -0.48, clamp(impact + attention)),
    emotion: t > 0.18 && t < 1.45 ? (angry || kind === 'guard' ? 'wary' : check > 0.44 ? 'weary' : '') : '',
  }
  Object.assign(body, {
    vx: s.dx,
    vz: s.dz,
    speed: s.speed,
    skid: s.motion?.skid,
    landing: s.motion?.land && s.motion.leap !== 'land' ? s.motion.side : s.landing || 0,
    clock: s.clock,
    run: s.run,
    hit,
    dip:
      (brace ? 0.031 * impact : 0) +
      watch * (highGuard ? 0.045 : 0.017) +
      (s.motion?.compress || 0) +
      0.34 * stoop +
      press * (0.024 + 0.096 * low),
  })
  // Books held before the chest, or a trade's wares, shorten the step,
  // still the arms and keep the walker from leaning into the load.
  a.bearing.load = books ? 1 : s.loaded && f.task?.cargo?.visible ? 0.7 : 0.83 * press
  const speed = s.speed * (1 - 0.72 * hit)
  if (s.face && t > 1.52 && watch < 0.12) Object.assign(act, s.face)
  if (s.props) takeWeight(s, a, body, act)
  if (jolt) {
    act.blink = max(act.blink, clamp(1.65 * jolt) * pulse(age, 0, 0.05, 0.152))
    act.brow += 1.15 * recoil
    act.smile -= 0.39 * recoil
  }
  a.update(s.clock, dt, speed, 'idle', body.feet?.phase, act)
  // Momentum arrives at the shoulder first, then the head follows. Settle
  // into a held look after the catch step, preserving the original walk.
  const twist = kind === 'turn' ? 0.85 : mild ? 0.32 : 0.48
  const local = r ? delta(Math.atan2(r.nx, r.nz), s.angle) : 0
  const loose = (r?.style ?? 0) * 0.17
  const direction = cos(local)
  const sway = sin(local)
  spine.rotation.x +=
    // Bent over to pick something up, or looking down at it.
    0.78 * stoop + 0.07 * peer +
    watch * (highGuard ? 0.12 : -0.056) +
    S.motion.lean * clamp(s.lean * 0.085 - 0.084 * body.brake, -0.15, 0.15) +
    (brace ? 0.35 : direction * (0.36 + loose * 0.55)) * impact +
    (brace ? 0.14 : -0.11 * direction) * recover +
    check * 0.21 +
    answer * (angry ? 0.12 : kind === 'recoil' ? -0.1 : 0)
  spine.rotation.y +=
    watch * s.lead * 0.183 +
    S.motion.lean * s.turn * 0.34 +
    side * twist * (impact * 0.83 + recover * 0.53) +
    turn * 0.3 * attention
  spine.rotation.z +=
    -0.52 * impact * sway + 0.19 * sway * recover - side * 0.09 * impact - S.motion.lean * 0.17 * s.turn * s.run
  head.rotation.x +=
    0.34 * peer - 0.12 * stoop +
    watch * (highGuard ? 0.1 : -0.051) +
    surprise * (brace ? 0.17 : -0.17) +
    0.22 * recover +
    answer * (angry ? -0.11 : 0.02) +
    0.16 * check
  head.rotation.y += clamp(0.7 * look + turn * 0.75 * attention - side * impact * 0.4, -1.06, 1.06)
  head.rotation.z += 0.13 * sway * impact + 0.087 * side * answer
  const rocker = sin(s.clock * 0.82 + 1.31 * d.slot)
  if (idle > 0.05) {
    spine.rotation.z += idle * 0.023 * rocker
    head.rotation.x += idle * 0.021 * sin(s.clock * 1.29 + d.slot)
  }
  spine.rotation.y += 0.13 * body.survey - 0.091 * body.pick + 0.062 * body.ponder
  spine.rotation.x += 0.086 * body.pick + 0.075 * body.jacket
  head.rotation.x += 0.21 * body.pick + 0.137 * body.jacket - 0.092 * body.ponder
  head.rotation.y += 0.43 * body.survey - 0.25 * body.pick + 0.19 * body.ponder
  head.rotation.z += 0.072 * body.ponder - 0.053 * body.jacket
  if (body.shake > 0.004) {
    const swing = sin(s.clock * 24)
    head.rotation.y += 0.62 * body.shake * swing
    head.rotation.z += 0.16 * body.shake * sin(s.clock * 24 - 0.9)
    head.rotation.x += 0.3 * body.shake
    spine.rotation.y += 0.13 * body.shake * sin(s.clock * 24 - 1.3)
    spine.rotation.x += 0.16 * body.shake
  }
  if (body.wring > 0.004) {
    spine.rotation.x += 0.27 * body.wring
    spine.rotation.y += 0.09 * body.wring
    head.rotation.x += 0.26 * body.wring
  }
  if (body.blown > 0.03) {
    // The chest heaves, faster the harder he ran.
    const heave = body.blown * (1 - 0.7 * clamp(s.speed / 2)) * sin(s.clock * (5.2 + 3 * body.blown))
    spine.rotation.x += 0.44 * body.puffed + 0.034 * heave
    head.rotation.x += -0.27 * body.puffed - 0.05 * heave
    for (const l of limbs) l.shoulder.rotation.z += 0.05 * l.d * heave
  }
  if (body.chill > 0.004) {
    const tremor = body.chill * (0.6 + 0.4 * sin(s.clock * 3.1))
    spine.rotation.x += 0.13 * body.chill + 0.008 * tremor * sin(s.clock * 71)
    spine.rotation.z += 0.012 * tremor * sin(s.clock * 63)
    head.rotation.x += 0.15 * body.chill + 0.014 * tremor * sin(s.clock * 77)
  }
  if (books) {
    const guard = clamp(0.25 * watch + 0.67 * impact + 0.74 * recover + 0.26 * attention)
    const carry = smooth(s.speed / 1.8)
    const phase = body.feet?.phase ?? 0
    const step = carry * sin(phase - 0.45)
    const settle = cos(2 * phase - 1.2) * carry
    const chest = max(0, 0.042 * d.weight + 0.028 * d.waist) + (d.female ? 0.029 : 0)
    books.position.set(
      carryingSide * 0.027 + 0.025 * side * impact - 0.011 * step,
      0.204 + 0.066 * guard + 0.004 * sin(3.3 * s.clock) - 0.009 * settle,
      0.258 + chest + 0.02 * guard + 0.004 * settle,
    )
    books.rotation.set(
      -0.095 + 0.17 * impact - 0.076 * recover - 0.71 * spine.rotation.x,
      -0.077 * carryingSide + 0.084 * side * impact - 0.36 * (spine.rotation.y + hips.rotation.y),
      -0.048 * carryingSide + 0.137 * side * impact - 0.71 * (spine.rotation.z + hips.rotation.z) + 0.013 * step,
    )
  }
  for (const l of limbs) {
    const { d: sign, shoulder, elbow, wrist } = l
    const dominant = sign === side ? 1 : 0.42
    shoulder.rotation.z += watch * 0.143 * sign
    elbow.rotation.x -= watch * (highGuard ? 0.53 : 0.28)
    const strength = impact * 0.88 + recover * 0.72
    shoulder.rotation.z +=
      sign *
      (strength * (mild ? 0.19 : brace ? 0.23 : lift ? 0.93 : 0.56) * (0.57 + 0.43 * dominant) +
        S.motion.lean * 0.175 * abs(s.turn) * s.run)
    shoulder.rotation.x -= strength * (0.19 + dominant * 0.35) * (brace ? -0.47 : 1)
    elbow.rotation.x -= strength * (brace ? 0.46 : 0.68) * dominant
    wrist.rotation.y += strength * sign * 0.37
    if (a.satchel && !s.handsBusy && !s.freeFeet && !r) {
      if (sign < 0 && body.pick > 0.002) {
        hold(l, -0.261, 0.028, -0.112, body.pick * 0.82)
      } else if (body.wring > 0.004) {
        // The hem of the doublet between his fists, one turning on the other.
        const turn = sin(s.clock * 5.2)
        hold(l, 0.052 * sign, 0.03 + 0.012 * turn * sign, 0.262, body.wring)
        wrist.rotation.x += body.wring * (0.5 * turn * sign - 0.2)
        l.grasp?.(1.02 * body.wring + 0.5 * (1 - body.wring), 0)
      } else if (body.puffed > 0.004) {
        const at = vec(0.108 * sign, -0.205, 0.128).sub(spine.position).applyQuaternion(spine.quaternion.clone().invert())
        hold(l, at.x, at.y, at.z, body.puffed)
        l.grasp?.(0.45, 0)
      } else if (body.chill > 0.004) {
        // Arms crossed close, each hand rubbing the other arm.
        const rub = 0.014 * sin(s.clock * 8.5) * body.chill
        hold(l, -0.112 * sign, 0.225 + 0.03 * sign + rub * sign, 0.176 + 0.024 * sign, body.chill)
        turnHand(l, vec(-0.9 * sign, 0.28, -0.42), vec(0, 0.1, -1), body.chill)
        l.grasp?.(0.36, 0)
      } else if (body.shake > 0.004) {
        shoulder.rotation.z += 0.34 * sign * body.shake
        elbow.rotation.x -= 0.3 * body.shake
      } else if (sign > 0 && body.ponder > 0.002) {
        const chin = vec(0.052, -0.112, 0.165).applyQuaternion(head.quaternion).add(head.position)
        hold(l, chin.x + 0.008 * sin(13 * rest), chin.y - 0.013 + 0.014 * sin(9 * rest), chin.z, body.ponder)
        wrist.rotation.x -= body.ponder * 0.42
      } else if (sign > 0 && body.jacket > 0.002) {
        hold(l, 0.145, 0.256 + 0.071 * sin(rest * 6), 0.208, body.jacket)
      }
    }
    if (books) carryBooks(l, books, carryingSide)
    else if (kind === 'protest' || kind === 'guard') {
      const w = pulse(t, 0.083, kind === 'protest' ? 0.48 : 0.25, kind === 'protest' ? 1.43 : 0.94)
      const reply = sin(t * 15) * w * 0.038
      hold(
        l,
        sign * (0.245 + 0.093 * (1 - dominant)),
        0.27 + dominant * (0.21 + reply),
        0.34 + 0.068 * dominant,
        w * dominant,
      )
      wrist.rotation.x -= w * 0.65
    } else if (kind === 'cap' && sign === side) {
      const w = pulse(t, 0.042, 0.32, 1.1)
      const p = vec(sign * 0.115, 0.104, 0.071)
        .applyQuaternion(head.quaternion)
        .add(head.position)
      hold(l, p.x, p.y, p.z, w)
    } else if (kind === 'recoil' || kind === 'turn' || kind === 'check') {
      const w = pulse(t, 0.07, 0.27, 0.82) * dominant
      hold(l, sign * 0.172, 0.405, 0.265, w)
    } else if (brace) {
      hold(l, 0.229 * sign, 0.226 + 0.06 * dominant, 0.209, recover * 0.86)
    } else if (kind === 'startle') {
      shoulder.rotation.x += side * sign * 0.51 * recover
      elbow.rotation.x -= 0.43 * recover
    }
  }
  if (jolt) objectPose(a, s, age, jolt, recoil)
  if (f.cargo && !s.freeFeet && !s.handsBusy && !s.react) clearRims(f, s, dt)
  else body.lifts = null
  hips.position.z -= 0.042 * press
  // A leap or climb owns its feet until contact. The
  // next planted frame will seed both anchors at the new position.
  if (!s.freeFeet) {
    showContacts(a, shadow, plantFeet(a, body, dt))
    if (a.uprights?.length) plantAid(a, body)
  }
  if (press) pushPose(a, s, press, low)
  drape(a, body, dt)
  shadow.position.set(s.x, 0.009, s.z)
  shadow.rotation.y = s.angle
  for (let i = 0; i < 2; i++) {
    const l = body.feet?.legs[i]
    soles[i].visible = marks && !!l?.planted
    if (soles[i].visible) {
      soles[i].position.set(l.x, 0.014, l.z)
      soles[i].rotation.y = l.yaw
    }
  }
  return body.feet?.step || 0
}
