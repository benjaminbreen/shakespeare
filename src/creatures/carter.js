// The man at the horse's head, or on its back. An ordinary figure from
// src/players.js, walked with its own update() and one arm reaching to the
// bridle; a rider is the same figure seated, his legs bent to the stirrups
// and his hands to the reins. This is kept thin on purpose: when the shared
// people engine can walk a person beside a moving thing, it can take the
// leader over and this file can go.
import * as T from 'three'
import { personSteps } from '../players.js'
import { forGame } from '../people.js'
import { contact } from '../inn.js'
import { bendLeg, hipJoint, aimShoe } from '../players/footing.js'
import { S } from '../settings.js'

const { acos, min, max, PI } = Math
const A = new T.Vector3(),
  P = new T.Vector3(),
  D = new T.Vector3(),
  E = new T.Vector3(),
  X = new T.Vector3(),
  Y = new T.Vector3(),
  Z = new T.Vector3(),
  m = new T.Matrix4()

// Seat any street figure astride a horse: Will on a hired hackney uses the
// same pose as a rider in the traffic. Returns reach (an arm to a point)
// and ride (the whole seat; see leader().ride below).
export function astride(person) {
  // The right arm, which is the one nearer a horse led from its near side.
  const right = person.limbs.find((l) => l.d < 0),
    left = person.limbs.find((l) => l.d > 0)
  const upper = 0.309,
    fore = 0.254 + 0.075
  // Reach the arm's hand to a world point, elbow down and out.
  function reach(target, arm = right) {
    const { shoulder, elbow, wrist } = arm
    person.spine.updateWorldMatrix(true, false)
    P.copy(target)
    person.spine.worldToLocal(P)
    A.copy(shoulder.position)
    D.subVectors(P, A)
    let d = D.length()
    const most = (upper + fore) * 0.985
    if (d > most) {
      D.multiplyScalar(most / d)
      d = most
    }
    D.normalize()
    // The elbow's way: down, back and a little out from the body.
    Z.set(-0.35 * -arm.d, -1, -0.25).normalize()
    Z.addScaledVector(D, -Z.dot(D)).normalize()
    const a = acos(min(1, max(-1, (upper * upper + d * d - fore * fore) / (2 * upper * d))))
    E.copy(A).addScaledVector(D, upper * Math.cos(a)).addScaledVector(Z, upper * Math.sin(a))
    // The shoulder's frame: -Y along the upper arm, +Z towards the hand.
    Y.subVectors(A, E).normalize()
    X.subVectors(P, E)
    Z.copy(X).addScaledVector(Y, X.dot(Y)).normalize()
    X.crossVectors(Y, Z).normalize()
    m.makeBasis(X, Y, Z)
    shoulder.quaternion.setFromRotationMatrix(m)
    const bend = PI - acos(min(1, max(-1, (upper * upper + fore * fore - d * d) / (2 * upper * fore))))
    elbow.rotation.set(-bend, 0, 0)
    wrist.rotation.set(0.25, 0, 0.3 * arm.d)
    arm.grasp?.(0.85, 0)
  }
  // Lay a leg round a horse's barrel: the thigh from the hip to `kneeAt`,
  // the shin on towards `footAt` (world points), bending at the knee only.
  const Hw = new T.Vector3(),
    Kw = new T.Vector3(),
    Aw = new T.Vector3(),
    Q = new T.Quaternion()
  function straddle(limb, kneeAt, footAt) {
    const { thigh, knee, ankle } = limb
    thigh.rotation.set(0, 0, 0)
    knee.rotation.set(0, 0, 0)
    thigh.updateWorldMatrix(true, true)
    thigh.getWorldPosition(Hw)
    knee.getWorldPosition(Kw)
    ankle.getWorldPosition(Aw)
    const upper = Hw.distanceTo(Kw)
    // The thigh's way, and where the knee ends up along it.
    Y.subVectors(kneeAt, Hw).normalize()
    Kw.copy(Hw).addScaledVector(Y, upper)
    D.subVectors(footAt, Kw).normalize()
    // Bone frame: -Y down the thigh, the shin folding back towards -Z.
    Y.negate()
    Z.copy(D).addScaledVector(Y, -D.dot(Y))
    if (Z.lengthSq() < 1e-6) Z.set(0, 0, 1)
    Z.normalize().negate()
    X.crossVectors(Y, Z).normalize()
    m.makeBasis(X, Y, Z)
    Q.setFromRotationMatrix(m)
    thigh.parent.getWorldQuaternion(thigh.quaternion).invert()
    thigh.quaternion.multiply(Q)
    knee.rotation.set(Math.acos(min(1, max(-1, -Y.dot(D)))), 0, 0)
  }
  function ride(t, dt, seat, a, feet, hands, knees = null, extra) {
    person.root.position.copy(seat)
    person.root.rotation.y = a
    person.update(t, dt, 0, 'sit', undefined, extra)
    // Settle the seat bones on the saddle.
    person.root.updateMatrixWorld(true)
    person.hips.getWorldPosition(P)
    person.root.position.y += seat.y - P.y + 0.03
    person.root.updateMatrixWorld(true)
    for (const [i, limb] of [right, left].entries()) {
      const { thigh, knee, ankle } = limb
      if (knees) straddle(limb, knees[i], feet[i])
      else {
        hipJoint(person.hips, thigh, A)
        D.copy(feet[i])
        person.root.worldToLocal(D)
        bendLeg(person.hips, thigh, knee, D.x - A.x, A.y - D.y, D.z - A.z, person.L)
      }
      aimShoe(thigh, knee, ankle, 0.15, limb.d * -0.2, 0, person.hips)
    }
    // A rider sits up: undo the seated slump a little.
    person.spine.rotation.x *= 0.4
    if (hands) {
      reach(hands[0], right)
      reach(hands[1], left)
    }
  }
  return { reach, ride }
}

// The figure is the same detailed street figure the town's people use: a
// level-of-detail object that swaps to its near face and clothes when the
// camera comes close, so a carter seen at two metres has a face.
// `where` is handed to the census (a rank, a trade) for who this is.
export function leader(root, seed, kind = 'porter', where = {}) {
  const steps = leaderSteps(root, seed, kind, where)
  for (;;) {
    const step = steps.next()
    if (step.done) return step.value
  }
}
// The same leader made in steps of a millisecond or two (see personSteps
// in players.js). Nothing is put under `root` before the last step, so a
// build given up part way leaves nothing behind.
export function* leaderSteps(root, seed, kind = 'porter', where = {}) {
  const slot = 7000 + (seed % 2000)
  const profile = { ...forGame(kind, slot, where), streetDetail: true, slot }
  const fine = S.figures.streetFaces === 'fine' && S.picture.quality !== 'light'
  const person = yield* personSteps(kind, profile.slot, profile, fine)
  const shadow = contact(root, 0.95, 0.65, 0.012)
  root.add(person.root)
  const { reach, ride } = astride(person)
  return {
    person,
    profile,
    shadow,
    set visible(v) {
      person.root.visible = shadow.visible = v
    },
    get visible() {
      return person.root.visible
    },
    // Sit astride at `seat` (world), facing a, the feet in `feet` (two world
    // points, right then left) and the hands at `hands` (the same).
    ride(t, dt, seat, a, feet, hands, knees = null) {
      shadow.visible = false
      ride(t, dt, seat, a, feet, hands, knees)
    },
    // Walk to (x, y, z) facing a, at `speed`, with the hand at `hand`.
    update(t, dt, x, y, z, a, speed, hand, look) {
      person.root.position.set(x, y, z)
      person.root.rotation.y = a
      shadow.visible = person.root.visible
      shadow.position.set(x, y + 0.012, z)
      shadow.rotation.y = a
      person.update(t, dt, speed, speed > 0.05 ? 'walk' : 'idle', undefined, look ? { look } : undefined)
      if (hand) reach(hand)
    },
    dispose() {
      root.remove(person.root, shadow)
      person.root.traverse((o) => {
        o.geometry?.dispose()
        o.skeleton?.dispose()
      })
      shadow.geometry.dispose()
      shadow.material.dispose()
    },
  }
}
