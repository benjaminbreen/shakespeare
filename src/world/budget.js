// The frame budget: how long a frame may take, and what to do when frames
// run over it.
//
// The game has two quality tiers, chosen in Settings: fine and lighter.
// Within a tier this keeps the pace in three ways, in this order:
//   every   a fast screen is drawn on every beat, or if that cannot be held
//           on every second one, which looks steadier than a pace that varies
//   eased   the sun's shadows are drawn half as fine
//   scale   fewer pixels are drawn: the renderer multiplies this into its
//           pixel ratio
// When there is room again they are given back in the opposite order. It never
// changes a setting the player chose.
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
export const card = { samples: 2, shadows: 2048, eased: false }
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
    // The time that one frame in ten comes in under: the screen's own beat,
    // when at least that many are on time.
    quick() {
      const s = sorted()
      return n ? s[Math.floor(n * 0.1)] : 0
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
// A screen that runs at 120 has a beat of 8.3 ms, told from the frames that are
// on time. `fine` says whether there are fine shadows to give up.
export function governor({ budget = BUDGET, floor = 0.6, step = 0.1, fine = () => false, on = true } = {}) {
  const window = 45,
    patience = 240,
    longest = 3600,
    minute = 60000
  const recent = meter(window),
    working = meter(window),
    whole = meter(window)
  let scale = 1,
    // The screen's beat, on how many beats a picture is drawn, and whether the
    // shadows have been made coarser.
    beat = budget,
    every = 1,
    eased = false,
    enabled = on,
    elapsed = 0,
    // Frames at pace since the scale last changed.
    held = 0,
    // Frames at pace to wait before trying a step up.
    wait = patience,
    // The last change was a step up that has not yet been held for long.
    trial = false,
    // The frame time when the scale first fell from full.
    before = 0,
    // Milliseconds left in which slow frames are let be, and the next such rest.
    resting = 0,
    rest = minute
  function clear() {
    scale = every = 1
    eased = false
    elapsed = 0
    held = 0
    wait = patience
    trial = false
    before = resting = 0
    rest = minute
    recent.clear()
    working.clear()
    whole.clear()
  }
  // The most beats to a picture that still give sixty a second, or near it.
  const slowest = () => Math.max(1, Math.floor((budget * 1.1) / beat))
  // The shortest frame that the page's own work allows on this screen. No pixels
  // are given up for the sake of more than sixty a second.
  const pace = (work) => Math.max(budget, Math.ceil(work / beat - 0.06) * beat)
  return {
    get scale() {
      return scale
    },
    get on() {
      return enabled
    },
    get every() {
      return every
    },
    get eased() {
      return eased
    },
    // A beat that comes sooner than this after the last picture is let go by.
    get least() {
      return every > 1 ? beat * (every - 0.5) : 0
    },
    set on(value) {
      enabled = !!value
      if (!enabled) clear()
    },
    // Give it each frame's time, how much of it was the page's own work, and how
    // long the page took over the frame with its drawing. Returns the scale when
    // anything changes, otherwise null. A frame over a quarter of a second is a
    // pause, such as a tab coming back, and is ignored.
    frame(ms, work = 0, all = 0) {
      if (!enabled || !(ms > 0) || ms > 250) return null
      if (resting > 0) {
        resting -= ms
        return null
      }
      recent.add(ms)
      working.add(work)
      whole.add(all)
      // At thirty frames a second the old 45-frame sample took 1.5 s
      // per step down. Allow the same time as at sixty, while requiring
      // enough frames to reject occasional long stalls.
      elapsed += Math.min(ms, 2.5 * budget)
      const frames = recent.count
      if (frames < window && (frames < 18 || elapsed < window * budget)) return null
      const typical = recent.typical(), taken = whole.typical(), quick = recent.quick()
      if (every === 1 && quick > 3 && quick < 12.5 && quick < beat * 0.9) beat = quick
      const goal = pace(working.typical()), late = typical > beat * every * 1.12
      recent.clear()
      working.clear()
      whole.clear()
      elapsed = 0
      if (late && every < slowest()) {
        if (trial) wait = Math.min(longest, wait * 2)
        trial = false
        held = 0
        every++
        return scale
      }
      if (typical > goal * 1.12) {
        if (trial) wait = Math.min(longest, wait * 2)
        trial = false
        held = 0
        if (!eased && fine()) {
          eased = true
          return scale
        }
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
        scale = Math.max(floor, +(scale - drop).toFixed(3))
        return scale
      }
      held += frames
      // A step up that has held for a couple of seconds is kept.
      if (trial && held >= window * 3) {
        trial = false
        wait = patience
      }
      // Drawing oftener is tried only when the page has time for it.
      const oftener = every > 1 && taken < beat * (every - 1) * 0.92
      if ((scale < 1 || eased || oftener) && !trial && held >= wait) {
        held = 0
        trial = true
        if (scale < 1) scale = Math.min(1, +(scale + step).toFixed(3))
        else if (eased) eased = false
        else every--
        return scale
      }
      return null
    },
    reset: clear,
  }
}
