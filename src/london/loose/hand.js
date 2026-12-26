// Will's right hand for the small loose things: a football, a bowl, the
// jack, an apple. The town's props (src/play/props.js) ask this hand what
// it offers, and pass it Q (throw or bowl), C (put down) and E (eat) while
// it holds something. The arm is posed with the same two-bone reach as the
// carried tools.
import * as T from 'three'
import { physical } from '../../things/physical.js'
import { hold } from '../../play/propModels.js'
import { heightAt } from '../../world/ground.js'

const { sin, cos, hypot, atan2, abs, PI, min, max } = Math
const ease = (t, a, b) => {
  const u = min(1, max(0, (t - a) / (b - a)))
  return u * u * (3 - 2 * u)
}
const target = new T.Vector3(), palm = new T.Vector3(), chest = new T.Matrix4()
const from = new T.Vector3(), to = new T.Vector3()
const mix = (a, b, u) => a + (b - a) * u

// Points for the right hand in the chest's frame, given as offsets from
// the shoulder: carrying, wound back, released.
const holdAt = [0.06, -0.36, 0.27]
const throwPath = [
  [0, [0.06, -0.36, 0.27]],
  [0.15, [-0.04, 0.14, -0.2]],
  [0.24, [0.1, 0.08, 0.48]],
  [0.42, [0.14, -0.3, 0.36]],
]
const bowlPath = [
  [0, [0.06, -0.36, 0.27]],
  [0.2, [-0.02, -0.5, -0.36]],
  [0.36, [0.1, -0.62, 0.5]],
  [0.6, [0.08, -0.36, 0.3]],
]
const releaseAt = { throw: 0.22, bowl: 0.35 }
const endAt = { throw: 0.42, bowl: 0.6 }
function along(path, t, out) {
  let i = 1
  while (i < path.length - 1 && t > path[i][0]) i++
  const [t0, a] = path[i - 1], [t1, b] = path[i]
  const u = ease(t, t0, t1)
  return out.set(mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2], b[2], u))
}

export function hand(layer) {
  let ctx = null
  let p = null
  let phase = 'hold', since = 0, released = false
  const self = {
    held: null,
    bind(c) {
      ctx = c
    },
    // What Will may do with his free hand here.
    near(yaw) {
      if (!ctx) return null
      const { will } = ctx
      let best = null, score = 1.6
      for (const q of layer.bodies()) {
        if (!physical[q.kind].hand || q.held || q.gone || q.mode === 'float' || q.mode === 'sink') continue
        const d = hypot(q.x - will.x, q.z - will.z)
        if (d > (physical[q.kind].hand.near ?? 1.45) || hypot(q.vx, q.vz) > 2) continue
        const aim = atan2(q.x - will.x, will.z - q.z) - yaw
        const s = d + 0.7 * (1 - cos(aim))
        if (s < score) {
          score = s
          best = q
        }
      }
      if (best) return ['Pick up ' + physical[best.kind].hand.name, () => take(best)]
      return layer.offer(will, yaw)
    },
    offer() {
      if (!p || phase !== 'hold') return null
      // Something that belongs to a person near may go back to them.
      const given = layer.give?.(p, ctx.will)
      if (given) return [given[0], () => handOver(given[1])]
      if (physical[p.kind].hand.eat) return ['Eat the apple', eat]
      return null
    },
    act() {
      if (!p) return false
      if (phase !== 'hold') return true
      phase = physical[p.kind].hand.bowl ? 'bowl' : 'throw'
      since = ctx.sim.clock
      released = false
      return true
    },
    drop(quiet) {
      if (!p) return false
      if (phase !== 'hold' && !quiet) return true
      const { will } = ctx
      const a = will.angle
      let x = will.x + sin(a) * 0.45, z = will.z + cos(a) * 0.45
      if (layer.wall(x, z, p.r)) {
        x = will.x
        z = will.z
      }
      letGo(x, heightAt(x, z) + 0.25, z, 0, 0, 0)
      if (!quiet) ctx.effect('step', will)
      return true
    },
    pose() {
      if (!ctx || (!p && phase === 'hold')) return
      const { limbs, spine, sim, will } = ctx
      const t = sim.clock - since
      const right = limbs.find((l) => l.d === -1) || limbs[0]
      const s = right.shoulder.position
      if (phase === 'hold') target.set(s.x + holdAt[0] * right.d, s.y + holdAt[1], s.z + holdAt[2])
      else {
        along(phase === 'bowl' ? bowlPath : throwPath, t, target)
        target.set(s.x + target.x * right.d, s.y + target.y, s.z + target.z)
        // A bowler stoops to send the bowl along the ground.
        if (phase === 'bowl') spine.rotation.x += 0.62 * ease(t, 0.02, 0.24) * (1 - ease(t, 0.42, 0.6))
        else spine.rotation.y += 0.32 * ease(t, 0.02, 0.15) * (1 - ease(t, 0.15, 0.3))
      }
      hold(right, target, 1)
      right.grasp?.(0.55, 0)
      // Where the palm is now, for the drawing and for a release.
      right.wrist.updateWorldMatrix(true, false)
      palm.set(-0.016 * right.d, -0.083 - (p?.r ?? 0) * 0.8, 0.03).applyMatrix4(right.wrist.matrixWorld)
      layer.toRoot(palm)
      if (p) {
        p.handX = palm.x
        p.handY = palm.y
        p.handZ = palm.z
        layer.draw(p)
      }
      if (p && phase !== 'hold' && !released && t >= releaseAt[phase]) {
        released = true
        const a = PI - ctx.heading()
        const kind = physical[p.kind].hand
        if (phase === 'bowl') {
          const speed = 4.4 + 0.3 * min(2, will.speed || 0)
          let x = will.x + sin(a) * 0.7, z = will.z + cos(a) * 0.7
          if (layer.wall(x, z, p.r)) {
            x = will.x
            z = will.z
          }
          const bowl = p
          bowl.side = 1
          letGo(x, heightAt(x, z), z, sin(a) * speed, 0, cos(a) * speed)
          layer.bowled(bowl, a)
        } else {
          let { x, z } = { x: palm.x, z: palm.z }
          if (layer.wall(x, z, p.r)) {
            x = will.x
            z = will.z
          }
          letGo(x, palm.y, z, sin(a) * kind.throw + 0.5 * will.vx, kind.lob, cos(a) * kind.throw + 0.5 * will.vz)
          ctx.effect('hurl', will)
        }
      }
      if (phase !== 'hold' && t >= endAt[phase]) {
        phase = 'hold'
        ctx.free()
        self.held = null
      }
    },
  }
  function take(q) {
    if (p || !ctx) return
    p = q
    phase = 'hold'
    released = false
    self.held = q.kind
    ctx.take()
    layer.lift(q)
    ctx.effect('step', ctx.will)
    const k = physical[q.kind].hand
    if (!k.quiet) ctx.say(k.bowl ? 'Aim with the camera and bowl with Q' : k.eat ? 'Q to throw it, E to eat it' : 'Aim with the camera and throw with Q')
  }
  // Put the thing back into the world at a point with a velocity.
  function letGo(x, y, z, vx, vy, vz) {
    const q = p
    p = null
    layer.place(q, x, y, z, vx, vy, vz)
    if (phase === 'hold') {
      ctx.free()
      self.held = null
    }
  }
  // Out of Will's hand into somebody else's.
  function handOver(receive) {
    if (!p) return
    const q = p
    p = null
    ctx.free()
    self.held = null
    receive(q)
  }
  function eat() {
    if (!p) return
    const q = p
    p = null
    ctx.free()
    self.held = null
    const core = layer.eat(q)
    ctx.say(core ? 'Will eats the apple. Q to throw the core away.' : 'Will eats the apple, core and all.')
    if (core) take(core)
  }
  return self
}
void abs
void from
void to
void chest
