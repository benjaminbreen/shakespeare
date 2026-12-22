// Water in Will's clothes and hair, and how it leaves him.
//
// The river wets him through at once. While it still runs off him it pours
// from the cuffs, the hems, the hair and the bag, then drips, slower and
// slower, for half a minute. The cloth stays dark for some minutes after
// that and dries from the shoulders down. Rain wets the shoulders first and
// never more than half way. The numbers are the game's, not a tailor's: wool
// broadcloth would take a day.
//
// The state lies on the figure, so it goes with him from place to place:
//
//   cloth  water in the cloth, 0 to 1        hair   the same for his hair
//   run    how much still runs off, 0 to 1   sky    1 if it came as rain
//   shoes  water in the shoes, for his prints
//   due    he has not yet shaken himself and wrung out his doublet
const { min, max, exp } = Math

export const soaked = (actor) => (actor?.wet?.cloth || 0) > 0.5 && !actor.wet.sky

export function soak(actor, dt, { swims = false, rain = 0, speed = 0, warmth = 0 } = {}) {
  if (!actor.damp) return null
  let w = actor.wet
  if (!w) {
    if (!swims && !(rain > 0)) return null
    w = actor.wet = { cloth: 0, hair: 0, run: 0, sky: 0, shoes: 0, due: false, act: 0, clock: 0 }
  }
  w.clock += dt
  if (swims) {
    w.cloth = min(1, w.cloth + 3.2 * dt)
    w.hair = min(1, w.hair + 4.5 * dt)
    w.run = w.shoes = 1
    w.sky = 0
    w.due = true
    w.act = 0
  } else {
    // It pours at first. Running shakes it out sooner.
    w.run *= exp((-dt * (1 + 0.12 * speed)) / (w.run > 0.4 ? 5.5 : 9))
    if (w.run < 0.012) w.run = 0
    const drying = (dt * (1 + 0.1 * speed + 3 * warmth)) / 250
    if (rain > 0) {
      const most = 0.5 * rain
      if (w.cloth < most) {
        w.cloth = min(most, w.cloth + (dt * rain) / 70)
        if (w.cloth < 0.52) w.sky = 1
      }
      w.hair = max(w.hair, min(0.7 * rain, w.hair + dt / 40))
      w.shoes = max(w.shoes, 0.3)
    } else {
      if (w.run < 0.25) w.cloth = max(0, w.cloth - drying)
      w.hair = max(0, w.hair - 1.3 * drying)
    }
    if (w.run === 0) w.due = false
  }
  // The clock only carries the runs down the cloth, so it may turn over.
  actor.damp.value.set(w.cloth, w.sky, w.run, w.clock % 600)
  if (!w.cloth && !w.hair && !w.run && !(rain > 0)) actor.wet = null
  return w
}

// Time that passes all at once, at his desk, on the road or asleep.
export function air(actor, seconds) {
  const w = actor?.wet
  if (!w || !(seconds > 0)) return
  if (seconds >= 250 * w.cloth) return dry(actor)
  w.run = 0
  w.due = false
  w.cloth -= seconds / 250
  w.hair = max(0, w.hair - seconds / 190)
  actor.damp.value.set(w.cloth, w.sky, 0, w.clock % 600)
}
export function dry(actor) {
  if (!actor?.damp) return
  actor.wet = null
  actor.damp.value.set(0, 0, 0, 0)
}
