// Someone doing what is said of them: what their arms, head and face do, and
// what is in their hands. people.js says what each of them does.
//
// All places are in the frame of the chest, in metres for someone of full
// height: x to their left, y up from the waist, z before them. The town's
// `dress` calls `pose` after the rest of the body is set, so an act lies
// over whatever they were doing and gives way to it again.
import { Quaternion, Vector3 } from 'three'
import { place } from '../../players/posture.js'
import { HAND, AID, WARE, BOOKS, LOAD } from '../../town/drops.js'

const { sin, max, min, exp, atan2, hypot, PI } = Math
export const RIGHT = -1, LEFT = 1
export const clamp = (x, a = 0, b = 1) => max(a, min(b, x))
export const ease = (a, b, x) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
// Up over `a` to `b`, and down again over `c` to `d`.
export const spell = (x, a, b, c, d) => ease(a, b, x) * (1 - ease(c, d, x))
// A smooth wandering between -1 and 1.
export const drift = (t, n = 0) => (sin(t * 1.31 + n * 2.1) + sin(t * 2.17 + n * 5.3) + sin(t * 0.63 + n)) / 3
// The jaw of someone talking.
export const chatter = (t) => max(0, sin(t * 11.3) * 0.5 + 0.5 * sin(t * 5.1 + 0.7)) * (sin(t * 1.7) > -0.72 ? 1 : 0)
export const V = (x, y, z) => new Vector3(x, y, z)

const f = V(), p = V(), up = V(), q = new Quaternion(), out = V()
const wrapped = (a) => atan2(sin(a), Math.cos(a))

// What an act can ask of the body.
class Body {
  constructor(figure) {
    const a = figure.actor
    this.actor = a
    this.height = a.height
    this.size = 1 / a.height
    this.limb = { [-1]: a.limbs.find((l) => l.d === -1), 1: a.limbs.find((l) => l.d === 1) }
    // How long the back is beside a grown man's.
    this.long = (a.head.position.y + 0.012) / 0.639
    // Clear of a stout waist, and of a full skirt.
    this.girth = max(0, 0.035 * a.profile.weight + 0.025 * a.profile.waist) + (a.profile.female ? 0.012 : 0)
    this.eyes = a.head.position.y + (a.eyeHeight / a.height - a.hip - a.head.position.y)
    this.w = 0
  }
  // Take hold of the point `at` with one hand. `fingers` is the way the hand
  // points, `palm` the way its inside faces and `elbow` the way the elbow
  // goes, each with x away from the middle of the body. `pad` is where in
  // the hand the thing is held: out from the palm, along the fingers and
  // towards the thumb. Returns where the hand really has it.
  take(side, at, { fingers, palm, elbow = [0.7, -0.8, -0.2], pad = [0.028, 0.078, 0], curl = 0.8, spread = 0, amount = 1, first, flat = 0 }) {
    const limb = this.limb[side], w = this.w * amount
    f.set(...fingers).normalize()
    p.set(...palm)
    p.addScaledVector(f, -p.dot(f)).normalize()
    up.crossVectors(p, f)
    const wrist = [0, 1, 2].map((i) => (i ? at.getComponent(i) : at.x * side) - p.getComponent(i) * pad[0] - f.getComponent(i) * pad[1] - up.getComponent(i) * pad[2])
    if (w > 0.002) {
      place(limb, w, wrist, elbow, fingers, p.toArray())
      limb.grasp?.(limb.curl + (curl - limb.curl) * w, spread * w, flat * w)
      if (first !== undefined) this.finger(limb, first, w)
    }
    return this.held(side, pad)
  }
  // Straighten the first finger, or bend it more than the rest.
  finger(limb, bend, w) {
    limb.first ??= limb.wrist.children.find((b) => b.name === 'Finger')
    if (!limb.first) return
    const tip = limb.first.children[0], k = -limb.d * bend
    limb.first.rotation.z += (0.68 * k - limb.first.rotation.z) * w
    if (tip) tip.rotation.z += (1.23 * k - tip.rotation.z) * w
  }
  // Where a point of the hand is now, in the frame of the chest.
  held(side, pad, to = V()) {
    const { shoulder, elbow, wrist, d } = this.limb[side]
    return to.set(-d * pad[0], -pad[1], pad[2]).applyQuaternion(wrist.quaternion).add(wrist.position)
      .applyQuaternion(elbow.quaternion).add(elbow.position).applyQuaternion(shoulder.quaternion).add(shoulder.position)
  }
  // The elbow and the wrist, for something that lies along the forearm.
  joints(side) {
    const { shoulder, elbow, wrist } = this.limb[side]
    const a = V().copy(elbow.position).applyQuaternion(shoulder.quaternion).add(shoulder.position)
    const b = V().copy(wrist.position).applyQuaternion(elbow.quaternion).add(elbow.position).applyQuaternion(shoulder.quaternion).add(shoulder.position)
    return [a, b]
  }
  // A point over the ground beside them, in the frame of the chest, and the
  // way that upright is there.
  ground(x, y, z) {
    const { hips, spine } = this.actor
    return V(x, y, z).sub(hips.position).applyQuaternion(q.copy(hips.quaternion).invert()).sub(spine.position).applyQuaternion(q.copy(spine.quaternion).invert())
  }
  upright(to) {
    const { hips, spine } = this.actor
    return to.copy(hips.quaternion).multiply(spine.quaternion).invert()
  }
  // Bend the back, and turn or tip the head, over what they were doing.
  lean(x, y = 0, z = 0) {
    const s = this.actor.spine.rotation, w = this.w
    s.x += x * w
    s.y += y * w
    s.z += z * w
  }
  head(x, y = 0, z = 0) {
    const s = this.actor.head.rotation, w = this.w
    s.x += x * w
    s.y += y * w
    s.z += z * w
  }
  // Which way the eyes go to rest on a point of the chest's frame.
  toward(at) {
    const { head } = this.actor
    out.copy(at).sub(head.position)
    out.y -= this.eyes - head.position.y
    return { yaw: clamp(atan2(out.x, out.z), -1.25, 1.25), pitch: clamp(atan2(out.y, hypot(out.x, out.z)), -0.6, 0.6) }
  }
}

// One act in progress. It is kept on the person (`who.act`), where the town
// finds it, and goes once it has been let go of and has faded.
class Act {
  constructor(kit, who, f) {
    this.kit = kit
    this.who = who
    this.f = f
    this.w = this.reach = 0
    this.wanted = true
    this.t = 0
    this.stage = ''
    this.since = 0
    this.eye = null
    this.body = new Body(f)
    this.size = this.body.size
    this.face = {}
    this.empties = kit.keeps ? 0 : HAND | AID | WARE | BOOKS | LOAD
    this.props = []
    this.data = kit.begin?.(this) || {}
  }
  // Something held. It is as large as life, whoever has it.
  hold(prop, name) {
    prop.scale.setScalar(0.001)
    prop.name = 'Prop · ' + name
    this.f.actor.spine.add(prop)
    this.props.push(prop)
    return prop
  }
  // Called by the town each time this figure is posed.
  pose(s, clock, dt) {
    const { body } = this
    this.reach = clamp(this.reach + (this.wanted ? 1 / 0.6 : -1 / 0.45) * dt)
    this.w = body.w = ease(0, 1, this.reach)
    this.t += dt
    // Things come out as the hand comes up, and go as it goes down.
    const shown = this.size * ease(0.25, 0.7, this.w)
    for (const g of this.props) {
      g.visible = shown > 0.01
      g.scale.setScalar(max(0.001, shown))
    }
    // From the chest to whoever is watching.
    let look = null
    if (this.eye) {
      const h = this.f.actor.eyeHeight + this.f.actor.root.position.y
      const dx = this.eye[0] - s.x, dz = this.eye[2] - s.z
      look = { yaw: clamp(wrapped(atan2(dx, dz) - s.angle), -1.2, 1.2), pitch: clamp(atan2(this.eye[1] - h, hypot(dx, dz)), -0.5, 0.5) }
    }
    this.face = this.kit.pose(body, this, this.data, look || { yaw: 0, pitch: 0 }) || {}
    if (!this.wanted && !this.reach) this.end()
  }
  end() {
    for (const g of this.props) {
      g.removeFromParent()
      g.traverse((o) => {
        if (o.isMesh && !o.userData.shared) {
          o.geometry.dispose()
          if (o.userData.own) o.material.dispose()
        }
      })
    }
    this.props.length = 0
    this.empties = 0
    if (this.who.act === this) this.who.act = null
  }
}

const free = (who, f) => !f.actor.holds?.[1] && !f.actor.holds?.[-1] && !(who.loaded && f.task?.cargo) && !f.books
// They take it up of their own accord, before he comes: only with empty
// hands and standing about.
export function rehearse(kit, who, g) {
  if (who.act) return who.act.kit === kit ? who.act : null
  const f = g.town.drawn?.(who)
  if (!f || !who.close || !kit.idle || !free(who, f) || who.speed > 0.05) return null
  return (who.act = new Act(kit, who, f))
}

// The act for a close look.
export function perform(kit, { who, g }) {
  if (!who || !g.town.figure) return null
  const f = g.town.figure(who)
  if (who.act && (who.act.kit !== kit || who.act.f !== f)) who.act.end()
  const act = (who.act ||= new Act(kit, who, f))
  act.wanted = act.watched = true
  // In a full street only the nearest are drawn as themselves.
  g.town.watch?.(who)
  act.t = 0
  const w = g.town.world, at = { x: who.x, z: who.z }
  // Those who speak to him turn to him. The rest go on as they were.
  const face = kit.speaks ? atan2(g.p.x - who.x, g.p.z - who.z) : who.angle
  const facing = { x: at.x + 3 * sin(face), z: at.z + 3 * sin(face + PI / 2) }
  return {
    face,
    // Seen from their left, so that what the right hand does falls clear of
    // the words.
    side: LEFT,
    step(dt, { stage, since, eye }) {
      if (who.act !== act) return
      // One who was walking stops where he stops, and does not turn about
      // to go back for the last step.
      if (who.speed > 0.03 && since < 2 && stage === 'thought') {
        facing.x += who.x - at.x
        facing.z += who.z - at.z
        at.x = who.x
        at.z = who.z
      }
      w.order(who, at, facing, 'idle', w.sim.clock + 0.6, false, who.pace)
      who.shock = null
      act.stage = stage
      act.since = since
      act.eye = eye
    },
    dispose() {
      if (g.town.watching?.() === who) g.town.watch(null)
      act.watched = act.wanted = false
      act.eye = null
    },
  }
}
// How far a value has gone to its mark, whatever the frame rate.
export const toward = (now, want, rate, dt) => now + (want - now) * (1 - exp(-rate * dt))
