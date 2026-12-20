// The man at the horse's head. An ordinary figure from src/players.js, walked
// with its own update() and one arm reaching to the bridle. This is kept
// thin on purpose: when the shared people engine can walk a person beside a
// moving thing, it can take the leader over and this file can go.
import * as T from 'three'
import { makePerson } from '../players.js'
import { forGame } from '../people.js'
import { contact } from '../inn.js'

const { acos, min, max, PI } = Math
const A = new T.Vector3(),
  P = new T.Vector3(),
  D = new T.Vector3(),
  E = new T.Vector3(),
  X = new T.Vector3(),
  Y = new T.Vector3(),
  Z = new T.Vector3(),
  m = new T.Matrix4()

export function leader(root, seed, kind = 'porter') {
  const profile = forGame(kind, seed)
  const person = makePerson(kind, seed, profile)
  const shadow = contact(root, 0.95, 0.65, 0.012)
  root.add(person.root)
  // The right arm, which is the one nearer a horse led from its near side.
  const arm = person.limbs.find((l) => l.d < 0)
  const upper = 0.309,
    fore = 0.254 + 0.075
  // Reach the arm's hand to a world point, elbow down and out.
  function reach(target) {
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
    Z.set(-0.35, -1, -0.25).normalize()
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
    wrist.rotation.set(0.25, 0, -0.3)
    arm.grasp?.(0.85, 0)
  }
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
    // Walk to (x, y, z) facing a, at `speed`, with the hand at `hand`.
    update(t, dt, x, y, z, a, speed, hand, look) {
      person.root.position.set(x, y, z)
      person.root.rotation.y = a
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
