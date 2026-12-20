// Foot placement and hand contact run on opposite sides of the body
// update. Derive both from the same action clock, even after a crossing.
import { clamp, delta, smooth } from '../lab/encounter.js'

export const ease = (t, a, b) => smooth((t - a) / (b - a))
export const arc = (t, a, b, c) => ease(t, a, b) * (1 - ease(t, b, c))
export const liftTime = 0.426, castTime = 0.269, lowerTime = 0.32

export function effort(state, t) {
  const { phase, bend = 1 } = state
  if (phase === 'lift') return bend * arc(t, 0, 0.163, liftTime)
  if (phase === 'lower') return bend * ease(t, 0, lowerTime - 0.046)
  if (phase === 'settle') return bend * (1 - ease(t, 0.025, 0.354))
  return 0
}

// Turn before planting the feet. Turning the root again after the leg
// solve would drag both heels through the ground for a frame.
export function faceLoad(s, dt) {
  const { phase, aim } = s.props
  if (phase !== 'lift' && phase !== 'throw' && phase !== 'swing') return
  const limit = dt * 12.8
  const turn = delta(aim, s.angle)
  s.angle += clamp(turn * Math.min(1, 23 * dt), -limit, limit)
}

export function takeWeight(s, actor, body, face) {
  const { phase, items, index, since } = s.props
  if (phase === 'free') return
  const t = s.clock - since
  const bend = effort(s.props, t)
  const pull = phase === 'lift' ? ease(t, 0.115, 0.327) : phase === 'lower' ? 1 - ease(t, 0.23, lowerTime) : 1
  const load = phase === 'throw' ? arc(t, 0, 0.124, castTime) : 0
  const strike = phase === 'swing' ? arc(t, 0.068, 0.245, 0.616) : 0
  const follow = phase === 'recover' ? arc(t, 0, 0.086, 0.318) : 0
  const cask = items[index]?.kind === 'barrel'
  if (index >= 0) actor.bearing.load = pull * (cask ? 0.94 : 0.21)
  body.dip += 0.12 * bend + 0.062 * load + 0.039 * strike + 0.031 * follow
  face.gaze *= 1 - 0.94 * Math.max(bend, load, strike)
  face.brow -= 0.52 * bend + 0.31 * load + 0.47 * strike
  face.jaw += 0.14 * follow + 0.06 * strike
}
