// What Will has noticed so far, kept with the game: which looks have given
// him their line, which likenesses he has tried, and which talks he has heard.
import { save } from '../world/save.js'
import { clock } from '../world/clock.js'
import { subjects } from './looks.js'

// A look is remembered by its number, or by its own `id` if it has one. A look
// that is given a new line is given an id, so that a player who had the old line
// is offered it again.
export const nameOf = (key, i) => key + '-' + (subjects[key].looks[i]?.id ?? i)

export function memory(store = save.section('ideas'), time = clock) {
  const state = { first: {}, looks: {}, rest: {}, talks: {}, used: 0, listened: 0, ...store.read() }
  const keep = () => store.write(state)
  return {
    state,
    // The first thought has been had.
    seen: (key) => !!state.first[key],
    // After a look the subject is left alone for a while, so that he goes
    // on and looks at something else.
    resting: (key) => (state.rest[key] || 0) > time.minutes,
    rest(key, minutes) {
      state.rest[key] = Math.round(time.minutes + minutes)
      keep()
    },
    think(key) {
      if (state.first[key]) return false
      state.first[key] = 1
      keep()
      return true
    },
    // The look he would have now, by its number, or null. One that has not
    // given its line is offered again on another day. `m` is the very thing
    // before him: a look can be true of one apple and not of the next.
    look(key, { period = 0, weather = 0 } = {}, m = null) {
      const day = time.day()
      let again = null
      for (const [i, q] of subjects[key].looks.entries()) {
        if ((q.hour && !q.hour.includes(period)) || (q.rain && weather !== 2)) continue
        if (m && q.fits && !q.fits(m)) continue
        const was = state.looks[nameOf(key, i)]
        if (!was) return i
        if (was.best || was.day === day) continue
        again ??= i
      }
      return again
    },
    tried: (key, i) => state.looks[nameOf(key, i)]?.tried || [],
    // `choice` is a likeness by its number, or null when he only looked.
    looked(key, i, choice) {
      const q = (state.looks[nameOf(key, i)] ??= { tried: [] })
      q.day = time.day()
      if (choice === 0) q.best = 1
      else if (choice && !q.tried.includes(choice)) q.tried.push(choice)
      keep()
    },
    heard: (id) => !!state.talks[id],
    // The best line of a talk is his already.
    best: (id) => state.talks[id] > 2,
    listen() {
      state.listened++
      keep()
    },
    hear(id, rank) {
      state.talks[id] = Math.max(state.talks[id] || 0, rank + 1)
      keep()
    },
    // How often he has used the button. The first few times it explains itself.
    use() {
      state.used++
      keep()
      return state.used
    },
  }
}
