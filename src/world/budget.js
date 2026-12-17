// The frame budget: how long a frame may take, and what to do when frames
// run over it.
//
// The game has two quality tiers, chosen in Settings: fine and lighter.
// Within a tier this keeps the pace by drawing fewer pixels. It watches the
// time frames take, and when they stay over the budget it lowers a scale
// that the renderer multiplies into its pixel ratio. When there is room
// again it raises the scale. It never changes a setting the player chose.
//
// The numbers are in milliseconds. A frame at sixty a second is 16.7.

export const BUDGET = 16.7

// Median and slowest-typical frame over a window of recent frames.
export function meter(size = 120) {
  const times = new Float32Array(size)
  let n = 0,
    at = 0
  const sorted = () => Array.from(times.subarray(0, n)).sort((a, b) => a - b)
  return {
    add(ms) {
      times[at] = ms
      at = (at + 1) % size
      if (n < size) n++
    },
    get count() {
      return n
    },
    clear() {
      n = at = 0
    },
    median() {
      const s = sorted()
      return n ? s[n >> 1] : 0
    },
    // The time that nineteen frames in twenty come in under.
    slow() {
      const s = sorted()
      return n ? s[Math.min(n - 1, Math.floor(n * 0.95))] : 0
    },
  }
}

// budget: the frame time to hold. floor: the least scale allowed.
// The scale falls after about a second over budget and rises after about
// four seconds well under it, so it does not hunt back and forth.
export function governor({ budget = BUDGET, floor = 0.6, step = 0.1, on = true } = {}) {
  const recent = meter(45)
  let scale = 1,
    calm = 0,
    enabled = on
  return {
    get scale() {
      return scale
    },
    get on() {
      return enabled
    },
    set on(value) {
      enabled = !!value
      if (!enabled) {
        scale = 1
        calm = 0
        recent.clear()
      }
    },
    // Give it each frame's time. Returns the new scale when it changes,
    // otherwise null. A frame over a quarter of a second is a pause, such
    // as a tab coming back, and is ignored.
    frame(ms) {
      if (!enabled || !(ms > 0) || ms > 250) return null
      recent.add(ms)
      if (recent.count < 45) return null
      const typical = recent.median()
      if (typical > budget * 1.12 && scale > floor) {
        // Pixels cost roughly in proportion, so a frame far over budget
        // takes a larger step down.
        const drop = typical > budget * 1.5 ? step * 2 : step
        scale = Math.max(floor, +(scale - drop).toFixed(3))
        calm = 0
        recent.clear()
        return scale
      }
      if (typical < budget * 0.72 && scale < 1) {
        calm += 45
        recent.clear()
        if (calm >= 240) {
          calm = 0
          scale = Math.min(1, +(scale + step).toFixed(3))
          return scale
        }
        return null
      }
      if (typical >= budget * 0.72) calm = 0
      recent.clear()
      return null
    },
    reset() {
      scale = 1
      calm = 0
      recent.clear()
    },
  }
}
