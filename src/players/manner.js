// Carriage for a figure that walks outside the City sim. It leans into a
// start, banks into a turn, and lets the satchel and skirts swing behind.
// The City works these out in its own step, in lab/encounter.js.
import { Vector3 } from 'three'
import { drape } from './drape.js'
import { hold, pulse } from '../lab/performance.js'
import { S } from '../settings.js'

const { exp, hypot, sin, cos, atan2, max, min, abs } = Math
const clamp = (v, a = 0, b = 1) => max(a, min(b, v))

export function carriage(actor, state, dt, clock, vx, vz, grounded = true) {
  const speed = hypot(vx, vz)
  const angle = actor.root.rotation.y
  if (state.speed == null) Object.assign(state, { speed, angle, lean: 0, turn: 0, brake: 0, run: 0 })
  const step = max(dt, 0.004)
  const toward = (rate) => 1 - exp(-rate * dt)
  const gain = (speed - state.speed) / step
  const swing = atan2(sin(angle - state.angle), cos(angle - state.angle)) / step
  state.turn += (clamp(swing * 0.105, -1, 1) - state.turn) * toward(11)
  state.lean += (clamp(gain * 0.024, -1, 1) - state.lean) * toward(10)
  state.brake = clamp(max(state.brake * exp(-8 * dt), -gain * 0.02))
  state.run += (clamp((speed - 1.85) / 2.18) - state.run) * toward(12)
  Object.assign(state, { speed, angle, vx, vz, clock, hit: 0 })
  const m = S.motion.lean
  const { spine, limbs } = actor
  spine.rotation.x += m * clamp(state.lean * 0.1 - 0.105 * state.brake, -0.18, 0.15)
  spine.rotation.y += m * state.turn * 0.34
  spine.rotation.z -= m * 0.17 * state.turn * state.run
  for (const l of limbs) l.shoulder.rotation.z += m * l.d * 0.175 * abs(state.turn) * state.run
  if (grounded) drape(actor, state, dt)
}

// Left standing, Will looks round, feels for his satchel, strokes his beard
// and straightens his doublet, in a slow round. The City does the same in
// lab/performance.js. busy is true while he moves, jumps or talks.
export function habits(actor, state, dt, busy) {
  if (!actor.satchel || !S.motion.habits) return
  state.still = busy ? 0 : (state.still || 0) + dt
  const rest = state.still % 25.3
  const goals = {
    survey: pulse(rest, 1.85, 2.68, 4.78) - pulse(rest, 15.4, 16.17, 17.9),
    pick: pulse(rest, 5.14, 5.93, 7.21),
    ponder: pulse(rest, 10.41, 11.16, 13.12),
    jacket: pulse(rest, 20.1, 20.83, 21.95),
  }
  const quick = 1 - exp(-dt * 18)
  for (const key in goals) state[key] = (state[key] || 0) + (goals[key] - (state[key] || 0)) * quick
  const { survey, pick, ponder, jacket } = state
  const { spine, head, limbs } = actor
  spine.rotation.y += 0.13 * survey - 0.091 * pick + 0.062 * ponder
  spine.rotation.x += 0.086 * pick + 0.075 * jacket
  head.rotation.x += 0.21 * pick + 0.137 * jacket - 0.092 * ponder
  head.rotation.y += 0.43 * survey - 0.25 * pick + 0.19 * ponder
  head.rotation.z += 0.072 * ponder - 0.053 * jacket
  for (const l of limbs) {
    if (l.d < 0 && pick > 0.002) hold(l, -0.29, 0.012, -0.087, pick * 0.79)
    else if (l.d > 0 && ponder > 0.002) {
      const chin = new Vector3(0.052, -0.112, 0.165).applyQuaternion(head.quaternion).add(head.position)
      hold(l, chin.x + 0.008 * sin(13 * rest), chin.y - 0.013 + 0.014 * sin(9 * rest), chin.z, ponder)
      l.wrist.rotation.x -= ponder * 0.42
    } else if (l.d > 0 && jacket > 0.002) hold(l, 0.145, 0.256 + 0.071 * sin(rest * 6), 0.208, jacket)
  }
}
