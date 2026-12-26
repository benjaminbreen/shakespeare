// What Will owes Anthony Warman and Hector Grymes, the days in court, and the
// money a performance brings in. The suit is a record; that £20 before the last
// day would settle it is a guess (Company-plan.md). Sums are in pence.
const { max, min, round } = Math

export const borrowed = 20 * 240
export const claimed = 40 * 240
// Days of the game: 0 is 1 October 1593.
export const terms = [
  { day: 55, date: '25 November 1593' },
  { day: 111, date: '20 January 1594' },
]
const last = terms.at(-1).day

// What one full performance puts in the box: more for a good scene and a bigger
// company, and half as much each time the same scene is given again.
export function box({ score, men, times = 0 }) {
  return round((130 * max(0, min(100, score)) / 100) * (1 + 0.28 * max(0, min(9, men) - 2)) / 2 ** min(times, 8))
}

const whole = (n) => (Number.isSafeInteger(n) && n > 0 ? n : 0)
const names = (list) => (Array.isArray(list) ? list.filter((s) => typeof s === 'string').slice(0, 200) : [])

// `store` is a section of the save, or nothing in tests.
export function debt({ store, day = () => 0 } = {}) {
  const kept = store?.read() || {}
  const s = {
    paid: whole(kept.paid),
    // How far he has been told: 1 of the suit, 2 and 3 when each day has passed.
    told: min(whole(kept.told), 1 + terms.length),
    // Whom he has met or been told where to find, and what he has raised with
    // each of them: the debt (`id`), their news (`news id`) and a tale (`tale id`).
    known: names(kept.known),
    talked: names(kept.talked),
    // How often each scene has been given for money, and on which day last.
    given: Object.fromEntries(Object.entries(kept.given || {}).filter(([, n]) => whole(n))),
    on: Number.isSafeInteger(kept.on) ? kept.on : -1,
    // Once it is paid the matter is closed for good, whatever the day.
    clear: !!kept.clear,
  }
  const write = () => store?.write({ ...s })
  const late = () => day() > last
  const owed = () => (s.clear ? 0 : max(0, (late() ? claimed : borrowed) - s.paid))
  return {
    owed,
    late,
    get paid() { return s.paid },
    get told() { return s.told },
    get known() { return s.known },
    next: () => (s.clear ? null : terms.find((t) => day() <= t.day) || null),
    // How many of the notices are due by now.
    due: () => (s.clear ? 0 : 1 + terms.filter((t) => day() > t.day).length),
    tell(n) {
      s.told = n
      write()
    },
    // Takes what is offered up to what is owed, and returns what was taken.
    pay(pence) {
      const taken = min(whole(pence), owed())
      s.paid += taken
      if (!owed()) s.clear = true
      write()
      return taken
    },
    raised: (id) => s.talked.includes(id),
    learn(ids) {
      const fresh = ids.filter((id) => !s.known.includes(id))
      if (fresh.length) {
        s.known.push(...fresh)
        write()
      }
      return fresh
    },
    // True the first time Will raises something with a man.
    raise(id) {
      if (s.talked.includes(id)) return false
      s.talked.push(id)
      write()
      return true
    },
    // The box after a performance. Nothing for a second one on the same day.
    gather({ score, men, scene }) {
      if (s.on === day()) return 0
      const pence = box({ score, men, times: s.given[scene] || 0 })
      s.on = day()
      s.given[scene] = (s.given[scene] || 0) + 1
      write()
      return pence
    },
  }
}
