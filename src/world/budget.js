// The frame budget: how long a frame may take, and what to do when frames
// run over it.
//
// The game has two quality tiers, chosen in Settings: fine and lighter.
// Within a tier this keeps the pace by drawing fewer pixels. It watches the
// time frames take, and when they stay over the budget it lowers a scale
// that the renderer multiplies into its pixel ratio. When there is room
// again it raises the scale. It never changes a setting the player chose.
//
// Fewer pixels help only when the graphics card is the slow part. Where the
// page's own work fills the frame they would blur the picture for nothing, so
// the part of that work which is surely the page's is timed as well, and a scale
// that gained nothing is given back.
//
// The numbers are in milliseconds. A frame at sixty a second is 16.7.

export const BUDGET = 16.7

// What the card is good for, told from its name as the game opens: how many
// samples smooth an edge in a picture with many pixels, and how fine the sun's
// shadows are when the setting is left to the game. (game/stage.js)
export const card = { samples: 2, shadows: 2048 }
export function judge(name, light) {
  const quick = !light && /Apple (M\d|GPU)|NVIDIA|GeForce|RTX|Radeon (RX|Pro)/i.test(name)
  Object.assign(card, quick ? { samples: 4, shadows: 4096 } : { samples: 2, shadows: 2048 })
}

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
    // The average with the slowest tenth left out. One hitch does not move
    // it, and a screen that misses every third frame does.
    typical() {
      const s = sorted()
      const keep = Math.max(1, n - Math.ceil(n / 10))
      let sum = 0
      for (let i = 0; i < keep; i++) sum += s[i]
      return n ? sum / keep : 0
    },
  }
}

// budget: the frame time to hold. floor: the least scale allowed.
//
// A browser draws in step with the screen, so on a sixty-hertz screen a
// frame never reports less than 16.7 however light the work. Spare room
// cannot be measured, only tried. So the scale falls after about a second
// over budget, and after a few seconds at pace it tries one step up. If
// that step cannot be held it comes back down and waits twice as long
// before the next try, up to a minute. So it does not hunt back and forth.
//
// `work` is the part of the frame the page spent on its own code, before it
// began to draw. The calls that draw are no measure of it, since they wait when
// the card is behind. The screen
// shows a frame only on its beat, so work of 20 ms makes a frame of 33 on a
// sixty-hertz screen whatever the card does, and that is then the pace to
// hold. When the scale has gone to the floor and frames are hardly shorter
// than before it fell, something else is slow: the scale goes back to full
// and stays there for a minute, then twice as long.
//
// `most` is a scale above full, for a screen that has more pixels than the
// picture is given. A card with room to spare is tried at it in the same way.
export function governor({ budget = BUDGET, floor = 0.6, step = 0.1, most = 1, on = true } = {}) {
  const window = 45,
    patience = 240,
    longest = 3600,
    minute = 60000
  const recent = meter(window),
    working = meter(window)
  let scale = 1,
    enabled = on,
    elapsed = 0,
    // Frames at pace since the scale last changed.
    held = 0,
    // Frames at pace to wait before trying a step up.
    wait = patience,
    // The last change was a step up that has not yet been held for long.
    trial = false,
    // The shortest frame seen, which tells a fast screen from a slow one.
    quickest = Infinity,
    // The frame time when the scale first fell from full.
    before = 0,
    // Milliseconds left in which slow frames are let be, and the next such rest.
    resting = 0,
    rest = minute
  function clear() {
    scale = 1
    elapsed = 0
    held = 0
    wait = patience
    trial = false
    before = resting = 0
    rest = minute
    recent.clear()
    working.clear()
  }
  // The shortest frame that the page's own work allows on this screen.
  function pace(work) {
    const beat = quickest < 12 ? budget / 2 : budget
    return Math.max(budget, Math.ceil(work / beat - 0.06) * beat)
  }
  return {
    get scale() {
      return scale
    },
    get on() {
      return enabled
    },
    set most(value) {
      most = Math.max(1, value)
      if (scale > most) scale = most
    },
    set on(value) {
      enabled = !!value
      if (!enabled) clear()
    },
    // Give it each frame's time, and how much of it was the page's own work.
    // Returns the new scale when it changes, otherwise null. A frame over a
    // quarter of a second is a pause, such as a tab coming back, and is ignored.
    frame(ms, work = 0) {
      if (!enabled || !(ms > 0) || ms > 250) return null
      if (resting > 0) {
        resting -= ms
        return null
      }
      recent.add(ms)
      working.add(work)
      if (ms > 4) quickest = Math.min(quickest, ms)
      // At thirty frames a second the old 45-frame sample took 1.5 s
      // per step down. Allow the same time as at sixty, while requiring
      // enough frames to reject occasional long stalls.
      elapsed += Math.min(ms, 2.5 * budget)
      const frames = recent.count
      if (frames < window && (frames < 18 || elapsed < window * budget)) return null
      const typical = recent.typical(), goal = pace(working.typical())
      recent.clear()
      working.clear()
      elapsed = 0
      if (typical > goal * 1.12) {
        if (trial) wait = Math.min(longest, wait * 2)
        trial = false
        held = 0
        if (scale <= floor) {
          if (!(typical > before * 0.88)) return null
          resting = rest
          rest = Math.min(16 * minute, rest * 2)
          scale = 1
          return scale
        }
        if (scale >= 1) before = typical
        // Pixels cost roughly in proportion, so a frame far over budget
        // takes a larger step down.
        const drop = typical > budget * 1.5 ? step * 2 : step
        // From above full it comes back to full in one.
        scale = scale > 1 ? 1 : Math.max(floor, +(scale - drop).toFixed(3))
        return scale
      }
      held += frames
      // A step up that has held for a couple of seconds is kept.
      if (trial && held >= window * 3) {
        trial = false
        wait = patience
      }
      if (scale < most && !trial && held >= wait) {
        held = 0
        trial = true
        scale = scale < 1 ? Math.min(1, +(scale + step).toFixed(3)) : most
        return scale
      }
      return null
    },
    reset: clear,
  }
}
