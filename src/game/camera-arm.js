// Measure from Will towards the lens. Each place supplies the same wall,
// roof and ground tests that it uses for its rooms and moving doors.
import { MathUtils, Vector3 } from 'three'

const { abs, atan2, cos, min, max, sin } = Math
const { clamp, damp } = MathUtils
const margin = 0.055
const alternatives = [[0, 0.17], [0.20, 0.065], [-0.20, 0.065]]
const lookAhead = [0.11, 0.25, 0.43]
const aim = (ray, angle, pitch) => ray.set(-sin(angle) * cos(pitch), sin(pitch), cos(angle) * cos(pitch))

export function cameraArm(blocked) {
  const point = new Vector3(), probe = new Vector3()
  const last = new Vector3(), ahead = new Vector3()
  let heading, tilt, turn, lift, choice, delay, speed

  function reset() {
    heading = choice = null
    tilt = turn = lift = delay = speed = 0
  }
  reset()

  function reach(origin, ray, distance) {
    // The walls already allow for the width of the lens. Refine the
    // first contact so a slow walk along a wall has no visible steps.
    let low = 0
    while (low < distance + margin) {
      let high = min(distance + margin, low + 0.105)
      if (!blocked(point.copy(origin).addScaledVector(ray, high))) {
        low = high
        continue
      }
      for (let i = 0; i < 6; i++) {
        const mid = (low + high) / 2
        if (blocked(point.copy(origin).addScaledVector(ray, mid))) high = mid
        else low = mid
      }
      return max(0, low - margin)
    }
    return distance
  }

  function follow(origin, ray, yaw, pitch, desired, current, dt, swing) {
    // The player controls the heading. Only the optional swing setting
    // can alter it, and then by at most a small turn of the shoulder.
    const length = max(desired, current)
    let clear = reach(origin, aim(ray, yaw, pitch), length)
    if (swing || turn || lift) {
      let best = clear + 0.5, next = null
      if (swing && best < desired) {
        for (const side of alternatives) {
          aim(probe, yaw + side[0], min(1.05, pitch + side[1]))
          const space = reach(origin, probe, desired) + (choice === side ? 0.32 : 0)
          if (space > best) {
            best = space
            next = side
          }
        }
      }
      choice = next
      turn = damp(turn, next?.[0] ?? 0, 5, dt)
      lift = damp(lift, next?.[1] ?? 0, 5, dt)
      if (abs(turn) < 0.0001) turn = 0
      if (lift < 0.0001) lift = 0
      yaw += turn
      pitch = min(1.05, pitch + lift)
      clear = reach(origin, aim(ray, yaw, pitch), length)
    }

    const tracking = heading !== null && dt > 0 && last.distanceToSquared(origin) < 1
    let target = min(desired, clear)
    if (tracking) {
      // A walk straight back towards a wall already has a smooth stop.
      // When turning or sidestepping, look ahead so the camera can move
      // in before it hits a post or the far side of a doorway.
      const side = ((origin.x - last.x) * cos(yaw) + (origin.z - last.z) * sin(yaw)) / dt
      const spin = clamp(atan2(sin(yaw - heading), cos(yaw - heading)) / dt, -2.5, 2.5)
      const rise = clamp((pitch - tilt) / dt, -1.5, 1.5)
      if (abs(side) > 0.1 || abs(spin) + abs(rise) > 0.04) {
        for (const time of lookAhead) {
          ahead.set(origin.x + cos(yaw) * side * time, origin.y, origin.z + sin(yaw) * side * time)
          aim(probe, yaw + spin * time, pitch + rise * time)
          const future = reach(ahead, probe, target)
          // Don't start extending through a gap we are about to pass.
          if (future < target) target = min(target, future + clamp(current - future, 0, 3 * time * time))
        }
      }
    }
    last.copy(origin)
    heading = yaw
    tilt = pitch

    // Hard contact always wins. On release pause briefly, then ease out
    // with limited acceleration, even after a very close obstruction.
    if (!tracking || target <= current + 0.001) {
      speed = 0
      delay = clear < desired - 0.03 ? 0.12 : 0
      if (!tracking) return target
      if (target === desired) target = damp(current, desired, 7, dt)
      return min(clear, max(target, current - dt * 8))
    }
    delay = max(0, delay - dt)
    if (delay) return current
    speed = min(4.2, speed + 11 * dt)
    return min(current + speed * dt, damp(current, target, 6, dt))
  }
  return { reset, reach, follow }
}
