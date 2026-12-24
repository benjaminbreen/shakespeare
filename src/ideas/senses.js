// What Will might notice where he stands: the things near him that have a
// thought in them, and the pairs worth listening to. Asked four times a
// second. The nearest few glow, and the nearest of all is what the button
// would act on.
import { near } from '../things/labels.js'
import { subjects, subjectOf } from './looks.js'

const { hypot, abs, min, max } = Math
// How far off a thing begins to glow, and how near he must be to look at it.
export const seenFrom = 9.5
// One on the river comes no nearer than it likes (`reach`).
export const reachOf = (m) => m.reach || 2.5 + min(1.9, m.tall ? max(m.r, m.tall * 0.55) : m.r)

export function senses(g, memory, extra, taken) {
  let list = [], due = 0, wide = 0
  const place = () => g.place
  const roomAt = (x, z) => place().roomAt?.(x, z)?.key || ''

  // Can this subject give anything here and now.
  function open(key) {
    const s = subjects[key]
    if (memory.resting(key)) return false
    if (s.hour && !s.hour.includes(g.period)) return false
    return !s.rain || g.weather === 2
  }
  // And can this one of its kind. Nothing is offered whose words would not
  // be true of it.
  function gives(key, m) {
    const s = subjects[key]
    if (s.fits && !s.fits(m)) return false
    if (s.looks.length && !s.looks.some((q) => !q.fits || q.fits(m))) return false
    return memory.look(key, g, m) !== null || !memory.seen(key)
  }
  function survey() {
    const { p } = g
    const from = wide > 0 ? 24 : seenFrom
    const here = roomAt(p.x, p.z), road = g.town.world.road
    const best = new Map(), able = new Map()
    for (const m of near(p.x, p.z, from)) {
      const key = m.look || subjectOf(m.thing)
      if (!key) continue
      const s = subjects[key]
      if (!able.has(key)) able.set(key, open(key))
      if (!able.get(key)) continue
      if (m.who && (taken?.(m.who) || m.who.away || (s.person && m.who.speed > 0.35) || m.who.speed > 1.7)) continue
      if (s.person && m.who === undefined && !m.stands) continue
      // The fish are what is on the board, not the woman who sells them.
      if (m.aloft || (m.who && !s.person)) continue
      const d = hypot(m.x - p.x, m.z - p.z)
      // Not over his head, and not down on the river from the bridge.
      // What swims by a wharf is a good way below him.
      if (m.y - (m.tall || 0) - p.y > 2.9 || m.y + (m.tall || 0) - p.y < (m.afloat ? -3 : -1.2)) continue
      const was = best.get(key)
      if (was && was.d <= d) continue
      if (roomAt(m.x, m.z) !== here || !gives(key, m)) continue
      best.set(key, { key, kind: 'look', d, m, thing: m.thing, name: s.name, who: m.who })
    }
    const out = []
    for (const q of best.values()) {
      if (!q.m.afloat && d3(q) > 0.9 && !road.line(p, q.m, 0.01) && !through(q)) continue
      out.push(q)
    }
    for (const q of extra?.() || []) out.push(q)
    out.sort((a, b) => a.d - b.d)
    list = out
  }
  // The same questions, asked of one thing he has pointed at.
  function can(m) {
    const key = m.look || subjectOf(m.thing)
    if (!key || !open(key) || m.aloft) return null
    const s = subjects[key]
    if (s.person ? (m.who === undefined && !m.stands) || m.who?.speed > 0.35 : !!m.who) return null
    return gives(key, m) ? key : null
  }
  const d3 = (q) => q.d - q.m.r
  // The road's line of sight stops at a stall or a low wall that Will can
  // see over. What stands on it, or beyond it and higher, still counts.
  const through = (q) => q.m.y > 0.7 + g.p.y - 0.1 || q.d < 1.6

  function update(dt) {
    wide = max(0, wide - dt)
    due -= dt
    if (due > 0) return list
    due = 0.25
    survey()
    return list
  }
  return {
    update,
    can,
    get list() {
      return list
    },
    // For a few seconds he looks about him, and what is farther off shows too.
    about() {
      wide = 3.6
      due = 0
    },
    get looking() {
      return wide
    },
    clear() {
      list = []
      due = 0
    },
    // Where a thing that moves has got to: the nearest with the same card.
    follow(q) {
      if (q.m.still) return q.m
      let best = null, gap = q.m.beast ? 4 : 1.6
      for (const m of near(q.m.x, q.m.z, gap + 0.4)) {
        if (m.aloft || (q.who && m.who !== q.who)) continue
        // One hen of six, and the same one all the while: a stray that takes
        // to him has another card.
        if (q.m.beast ? m.beast !== q.m.beast : m.thing !== q.thing) continue
        const d = hypot(m.x - q.m.x, m.z - q.m.z)
        if (d < gap) (best = m), (gap = d)
      }
      if (best) q.m = best
      return best
    },
  }
}
