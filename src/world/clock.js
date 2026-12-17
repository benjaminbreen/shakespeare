// One clock for the whole game. Time is counted in minutes from midnight at
// the start of 1 October 1593, Old Style. The street, the sky, the Almanack
// and Will's account of his day all read it here.
//
// Time moves in two ways. Walking lets it run, and a whole day takes about
// an hour of play. A committed action spends a stated number of minutes at
// once. Reading, composing and menus stop it: the game simply does not call
// pass() while they are open.
//
// The street is dressed for three times of day: the market morning, the
// evening and the night. period() says which one the hour falls in. The sky
// is continuous and follows the sun: light() gives the two values the
// renderer blends between. hold() fixes one period and its light, for
// inspection and tests, without touching the calendar.

const DAY = 1440
const { sin, cos, acos, PI, floor, min, max } = Math
const rad = PI / 180

export const MORNING = 0,
  EVENING = 1,
  NIGHT = 2
// 9:30 on the first morning.
export const START = 570
// The street changes by the bell, not the sun: the market from six, the
// evening from four, and the night from eight.
export const bells = { morning: 6, evening: 16, night: 20 }
// The light each held period shows, as the renderer's two blend values.
const heldLight = [
  { dusk: 0.12, moon: 0 },
  { dusk: 0.94, moon: 0 },
  { dusk: 0, moon: 1 },
]
// An hour that stands for each period where one is needed.
export const standing = [9.5, 17, 22]

// Sunrise and sunset for a day number, in hours. London, by the sun: no
// correction for the equation of time, which a parish clock set by a dial
// did not make either. Day 0 is 11 October in the Gregorian calendar.
export function daylight(day) {
  const ofYear = 284 + day
  const declination = -23.44 * cos((360 / 365.24) * (ofYear + 10) * rad)
  const lat = 51.51 * rad,
    dec = declination * rad
  // The upper limb on the horizon, with refraction.
  const c = (sin(-0.833 * rad) - sin(lat) * sin(dec)) / (cos(lat) * cos(dec))
  const half = acos(max(-1, min(1, c))) / rad / 15
  return { rise: 12 - half, set: 12 + half }
}

const smooth = (x) => {
  const u = max(0, min(1, x))
  return u * u * (3 - 2 * u)
}
const ramp = (h, from, to) => smooth((h - from) / (to - from))

// The sky for an hour of a day. `moon` is the darkness of night and `dusk`
// the low warm sun of late afternoon. Dawn brightens straight into day: the
// renderer's dusk light comes from the west, so it is not used at sunrise.
export function skyAt(hour, day = 0) {
  const { rise, set } = daylight(day)
  const moon = hour < 12 ? 1 - ramp(hour, rise - 1.1, rise - 0.1) : ramp(hour, set + 0.15, set + 1.25)
  const dusk =
    hour < 12
      ? 0.12 * ramp(hour, rise - 1.1, rise + 0.2)
      : 0.12 + 0.82 * ramp(hour, set - 1.75, set - 0.3) - 0.94 * ramp(hour, set + 0.2, set + 1.25)
  return { dusk: max(0, dusk), moon }
}

export function periodAt(hour) {
  return hour < bells.morning || hour >= bells.night ? NIGHT : hour >= bells.evening ? EVENING : MORNING
}

export function makeClock({ minutes = START, dayLength = 60 } = {}) {
  let whole = minutes,
    part = 0,
    held = null,
    length = dayLength
  const watchers = new Set()
  const tell = (type, before) => {
    for (const fn of watchers) fn({ type, before, clock })
  }
  // Report what a change of time crossed.
  function moved(type, was) {
    const before = { minutes: was.minutes, day: was.day, period: was.period }
    if (type !== 'pass') tell(type, before)
    if (clock.day() !== was.day) tell('day', before)
    if (clock.period() !== was.period) tell('period', before)
  }
  const mark = () => ({ minutes: whole, day: clock.day(), period: clock.period() })
  const clock = {
    get minutes() {
      return whole
    },
    // Set by the writing ledger, which counts in the same minutes.
    set minutes(value) {
      if (!Number.isFinite(value) || value === whole) return
      const was = mark()
      whole = max(0, floor(value))
      part = 0
      moved('set', was)
    },
    now: () => whole + part,
    day: () => floor(whole / DAY),
    hour: () => ((whole % DAY) + part) / 60,
    period: () => (held ?? periodAt(clock.hour())),
    light: () => (held === null ? skyAt(clock.hour(), clock.day()) : heldLight[held]),
    daylight: () => daylight(clock.day()),
    // Real seconds of play. Returns the whole game minutes that went by.
    // Walking never carries the day past midnight: the night waits until
    // Will sleeps or an action takes him through it.
    pass(seconds) {
      if (!length || !(seconds > 0)) return 0
      const room = DAY - 1 - (whole % DAY)
      if (room <= 0) {
        part = 0
        return 0
      }
      const was = mark()
      part += (seconds * DAY) / (length * 60)
      const gone = Math.min(room, floor(part))
      if (!gone) return 0
      part = gone === room ? 0 : part - gone
      whole += gone
      moved('pass', was)
      return gone
    },
    // A committed action. Any deliberate change of time ends a hold.
    spend(cost) {
      if (!(cost > 0)) return
      const was = mark()
      held = null
      whole += floor(cost)
      moved('spend', was)
    },
    // Forward to the next time the clock shows this hour.
    until(hour) {
      const was = mark()
      held = null
      const target = floor(hour * 60)
      let wait = target - (whole % DAY)
      if (wait <= 0) wait += DAY
      whole += wait
      part = 0
      moved('sleep', was)
      return wait
    },
    // Show one period and its light whatever the hour. null lets go.
    hold(period) {
      const was = mark()
      held = period === null || period === undefined ? null : ((period % 3) + 3) % 3
      if (clock.period() !== was.period) tell('period', { ...was })
    },
    get held() {
      return held
    },
    // Minutes of play for one game day. 0 stops the clock while walking.
    get dayLength() {
      return length
    },
    set dayLength(value) {
      length = max(0, Number(value) || 0)
    },
    watch(fn) {
      watchers.add(fn)
      return () => watchers.delete(fn)
    },
    snapshot: () => ({ minutes: whole, part: +part.toFixed(3), held }),
    restore(data) {
      if (!data || !Number.isFinite(data.minutes)) return false
      const was = mark()
      whole = max(0, floor(data.minutes))
      part = data.part > 0 && data.part < 1 ? data.part : 0
      held = [0, 1, 2].includes(data.held) ? data.held : null
      moved('restore', was)
      return true
    },
  }
  return clock
}

// The game's clock. Tests make their own with makeClock().
export const clock = makeClock()

// A short reading of the hour for the interface, such as “4:05”.
export function reading(c = clock) {
  const m = c.minutes % DAY
  return floor(m / 60) + ':' + String(m % 60).padStart(2, '0')
}
