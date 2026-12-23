// Will's own arm in a close view, holding up what he looks at, or his foot.
// They are those of his figure in the street, cut from the same mesh and
// wearing whatever he has on, with joints of their own. The rest of him is
// behind the camera.
//
// Places are in the frame of his chest, as in act.js: x to his left, y up
// from the waist, z before him.
import * as T from 'three'
import { place } from '../../players/posture.js'
import { grasping } from '../../players/hands.js'
import { LEFT, V, ease } from './act.js'

const cut = new WeakMap() // costume geometry -> the index of each part

// The part of the costume that moves with these bones.
function part(geometry, own, name) {
  const kept = cut.get(geometry) || {}
  if (!cut.has(geometry)) cut.set(geometry, kept)
  if (kept[name]) return kept[name]
  const { index } = geometry, { skinIndex: bone, skinWeight: weight } = geometry.attributes
  const inside = (i) => {
    let w = 0
    for (let j = 0; j < 4; j++) if (own.has(bone.getComponent(i, j))) w += weight.getComponent(i, j)
    return w > 0.5
  }
  const yes = new Map(), is = (i) => (yes.has(i) || yes.set(i, inside(i)), yes.get(i))
  const out = []
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i), b = index.getX(i + 1), c = index.getX(i + 2)
    if (is(a) && is(b) && is(c)) out.push(a, b, c)
  }
  return (kept[name] = new T.BufferAttribute(new Uint32Array(out), 1))
}

const f = V(), p = V(), up = V()

// A limb of his from the joint `top` down, hung in `parent`. What moves with
// `top` itself is left out if `bare`.
function limbOf(costume, top, name, parent, bare) {
  const pairs = new Map(), own = new Set()
  const { bones, boneInverses } = costume.skeleton
  // The same tree of joints over again.
  const copy = (bone) => {
    const b = new T.Bone()
    b.name = bone.name
    b.position.copy(bone.position)
    b.scale.copy(bone.scale)
    pairs.set(bone, b)
    if (bone !== top || !bare) own.add(bones.indexOf(bone))
    for (const c of bone.children) if (c.isBone && bones.includes(c)) b.add(copy(c))
    return b
  }
  const root = copy(top)
  parent.add(root)
  const geometry = new T.BufferGeometry()
  for (const [k, a] of Object.entries(costume.geometry.attributes)) geometry.setAttribute(k, a)
  geometry.setIndex(part(costume.geometry, own, name))
  const mesh = new T.SkinnedMesh(geometry, costume.material)
  mesh.name = 'Will’s ' + name
  mesh.frustumCulled = false
  mesh.castShadow = mesh.receiveShadow = true
  parent.add(mesh)
  mesh.bind(new T.Skeleton(bones.map((b) => pairs.get(b) || root), boneInverses), costume.bindMatrix)
  return {
    root, mesh,
    of: (bone) => pairs.get(bone),
    dispose() {
      mesh.skeleton.dispose()
      // The figure in the street still draws from the same buffers.
      for (const k of Object.keys(geometry.attributes)) geometry.deleteAttribute(k)
      geometry.setIndex(null)
      geometry.dispose()
    },
  }
}

// `side` is LEFT or RIGHT. Returns null if he has no figure to take it from.
export function willsArm(g, side = LEFT) {
  const actor = g.will
  const costume = actor?.root.getObjectByName('Costume')
  const from = actor?.limbs.find((l) => l.d === side)
  if (!costume || !from) return null
  const chest = new T.Group()
  chest.name = 'Will’s arm'
  chest.scale.setScalar(actor.height)
  // Only from the elbow down: what hangs from his shoulder would come between.
  const cut = limbOf(costume, from.shoulder, 'forearm' + side, chest, true)
  const shoulder = cut.root, elbow = cut.of(from.elbow), wrist = cut.of(from.wrist)
  // The ring at the elbow turns through half the angle of the joint.
  const fold = shoulder.children.find((b) => b.name === 'Elbow fold')
  if (fold)
    fold.updateMatrix = function () {
      this.quaternion.identity().slerp(elbow.quaternion, 0.5)
      T.Bone.prototype.updateMatrix.call(this)
    }
  const kids = wrist.children.filter((b) => b.name === 'Finger')
  const grasp = grasping(kids.map((root) => ({ root, tip: root.children[0] })), wrist.children.find((b) => b.name === 'Thumb'), side)
  const limb = { shoulder, elbow, wrist, d: side }
  const arm = {
    chest, side, limb, wrist,
    // As `take` in act.js.
    take(at, { fingers, palm, elbow: out = [0.7, -0.8, -0.2], pad = [0.028, 0.078, 0], curl = 0.8, spread = 0, first, flat = 0 }) {
      f.set(...fingers).normalize()
      p.set(...palm)
      p.addScaledVector(f, -p.dot(f)).normalize()
      up.crossVectors(p, f)
      const to = [0, 1, 2].map((i) => (i ? at.getComponent(i) : at.x * side) - p.getComponent(i) * pad[0] - f.getComponent(i) * pad[1] - up.getComponent(i) * pad[2])
      place(limb, 1, to, out, fingers, p.toArray())
      grasp(curl, spread, flat)
      if (first !== undefined) {
        kids[0].rotation.z = 0.68 * -side * first
        if (kids[0].children[0]) kids[0].children[0].rotation.z = 1.23 * -side * first
      }
      return arm.held(pad)
    },
    held(pad, to = V()) {
      return to.set(-side * pad[0], -pad[1], pad[2]).applyQuaternion(wrist.quaternion).add(wrist.position)
        .applyQuaternion(elbow.quaternion).add(elbow.position).applyQuaternion(shoulder.quaternion).add(shoulder.position)
    },
    // The back of the first finger, for something to settle on.
    perch(to) {
      const tip = kids[0].children[0]
      tip.updateWorldMatrix(true, false)
      return to.set(side * 0.0085, 0, 0).applyMatrix4(tip.matrixWorld)
    },
    // Stand his chest where the point `at` of its frame is at `to` in the
    // world, and he looks along `yaw` from there, back over his shoulder.
    stand: (to, yaw, at) => stand(chest, to, yaw, at),
    dispose() {
      chest.removeFromParent()
      cut.dispose()
    },
  }
  return arm
}

function stand(chest, to, yaw, at) {
  const s = chest.scale.x, turn = yaw + Math.PI, c = Math.cos(turn), n = Math.sin(turn)
  chest.rotation.y = turn
  chest.position.set(to.x - (at.x * c + at.z * n) * s, to.y - at.y * s, to.z - (-at.x * n + at.z * c) * s)
}

// His leg from the knee, to put a foot down in the picture. The group stands
// at the ankle's place on the ground and faces the way the toe points.
export function willsFoot(g, side = LEFT) {
  const actor = g.will
  const costume = actor?.root.getObjectByName('Costume')
  const from = actor?.limbs.find((l) => l.d === side)
  if (!costume || !from) return null
  const group = new T.Group(), leg = new T.Group()
  group.scale.setScalar(actor.height)
  group.add(leg)
  const cut = limbOf(costume, from.knee, 'foot' + side, leg)
  // The sole, in the frame it was drawn in.
  const { index } = cut.mesh.geometry, p = costume.geometry.attributes.position
  let sole = 9
  for (let i = 0; i < index.count; i += 3) sole = Math.min(sole, p.getY(index.getX(i)))
  const at = V().setFromMatrixPosition(costume.skeleton.boneInverses[costume.skeleton.bones.indexOf(from.knee)]).negate()
  cut.root.position.set(0, at.y - sole, 0)
  return { group, leg, knee: cut.root, ankle: cut.of(from.ankle), dispose: () => (group.removeFromParent(), cut.dispose()) }
}

// A scene of something held up before him. `build(q)` gives
//   things       what to put in the picture, in the frame of his chest
//   pose(arm, { t, stage, since, eye })   each frame
//   at           where in that frame the camera looks (default [0.1, .3, .4])
//   frame, near  how much of the world to take in, at first and then close
//   level        how far down the camera looks
//   low          true to hold it over the ground by the thing itself, with
//                `at` measured from the ground and not from his waist
export const held = (build) => (q) => {
  const { m, g, root } = q
  const made = build(q)
  const side = made.side ?? LEFT, arm = willsArm(g, side)
  const group = arm?.chest || new T.Group()
  const at = V(...(made.at || [0.1, 0.3, 0.4]))
  const yaw = Math.atan2(g.p.x - m.x, g.p.z - m.z)
  // Before him, between him and where it came from.
  const far = Math.max(0.3, Math.hypot(g.p.x - m.x, g.p.z - m.z)), off = Math.min(made.out ?? 0.62, far * (made.share ?? 0.6)) / far
  const X = g.p.x + (m.x - g.p.x) * off, Z = g.p.z + (m.z - g.p.z) * off
  const ground = made.low ? (g.place.groundAt?.(X, Z) ?? g.p.y) : g.p.y
  const Y = made.low ? ground + (made.height ?? 0) : Math.max(g.p.y + 1.02, Math.min(m.y + (m.tall || 0) + 0.12, g.p.y + 1.26))
  stand(group, { x: X, y: Y, z: Z }, yaw, at)
  const base = group.position.clone()
  root.add(group)
  // The shadow map is too coarse for these to shade themselves.
  for (const o of made.things || []) group.add(o), o.traverse((n) => n.isMesh && (n.receiveShadow = false))
  let t = 0
  const lift = made.lift ?? 0.16
  const step = (dt, now) => {
    t += dt
    group.position.y = base.y - (made.low ? 0 : lift * (1 - ease(0, 0.7, t)))
    made.pose(arm, { t, dt, ...now })
  }
  step(0, { stage: 'thought', since: 0, eye: null })
  return {
    hidden: true,
    face: yaw,
    // He may stand hard against a stall, with its keeper at his elbow.
    cut: made.low ? 0 : 0.4, deep: made.low ? undefined : 0.35,
    step,
    view: (stage) => ({ x: X, y: Y, z: Z, foot: Y - 0.3, frame: stage === 'thought' ? made.frame * (made.first ?? 1.25) : made.frame, face: yaw, level: made.level ?? 0.32, flat: true }),
    dispose() {
      made.dispose?.()
      for (const o of made.things || []) {
        o.removeFromParent()
        o.traverse((n) => {
          if (n.geometry && !n.userData.shared) n.geometry.dispose()
          if (n.userData.own) n.material.dispose()
        })
      }
      arm?.dispose()
      group.removeFromParent()
    },
  }
}
