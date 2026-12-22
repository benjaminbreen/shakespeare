// The search for Will after a theft from a person or a fight.
//
//   called    somebody runs for the constable
//   coming    he comes to the place where it happened
//   asking    he asks which way the man went, and what he had on
//   seeking   he goes the way he is pointed, asking as he goes
//   looking   nobody saw where Will went next: he looks about, then tries
//             a corner or two
//   after     he has seen Will and runs at him, with those who join in
//   leaving   he gives it up and goes back out of sight
//
// He never knows where Will is. He knows the place of the deed, the account
// he was given, and the points where somebody saw a man in those clothes:
// Will's trail. He knows Will himself only when Will stands in his view and
// looks like the account, or is a man he has met and been told the name of.
//
// Nothing here draws. The people are the town's own (population.js) and are
// moved with its orders, so it runs in every place and in Node.
import { same, clothes, hasMet } from './deeds.js'

const { hypot, min, max, cos, sin, atan2, floor } = Math
const far = (a, b) => hypot(a.x - b.x, a.z - b.z)
// How far he can make out a man's clothes, by the hour.
const view = [12.5, 9, 6]
export const paces = { fetch: 3.2, come: 3.1, seek: 2.45, chase: 5.15, tired: 4.5 }
// How far from the deed he will go, in metres, and for how long, in seconds.
export const ward = 170
const patience = 130
// How far apart two people can be who saw Will pass, before the way between
// them is a guess.
const gap = 22

// `kit` is what the search may use:
//   world       the town's population
//   trail       points of Will's way, oldest first: { x, z, t, look, seen, named }
//   ways        toward(s, goal, track, t), sight(a, b), unseen(x, z),
//               from(at), corners(at), bring(kind, at), send(s)
//   look()      what Will wears now: { hat, coat }
//   hidden()    true when nobody in the street can see him: indoors, aloft
//   company()   how many people he stands or walks among, at their pace
//   joins(s)    whether this person would join in, by their humour
//   say(text, danger, seconds)    one line for the player
//   account(s, hunt)              what this person says he wears, or nothing
//   taken(by, hunt)               he is held
//   over(hunt, how)               the search has ended
export function search(kit) {
  const { world, trail, ways } = kit
  const { will, random, sim } = world
  let hunt = null,
    wait = 0
  const leaving = new Set(),
    tracks = new WeakMap()

  // Send someone somewhere, over whatever else they were at.
  function send(s, goal, pace, facing = null, action = 'walk') {
    if (s.street?.act) s.street.act = null
    const t = sim.clock
    let at = s
    if (far(s, goal) > 0.4) {
      // A way found to another place is no use for this one.
      let track = tracks.get(s)
      if (!track || far(track.goal, goal) > 1.2) tracks.set(s, (track = { goal: { x: goal.x, z: goal.z }, way: {} }))
      at = ways.toward(s, goal, track.way, t)
    }
    world.order(s, { x: at.x, z: at.z }, facing || at, action, t + 0.5, false, pace)
    s.stay = 0
  }
  const stand = (s, facing, action = 'idle') => send(s, s, 1.2, facing, action)
  const speak = (s, line, action, to, seconds = 2.8, priority = 5) => world.speak(s, line, 'street', action, seconds, priority, to)
  const gone = (s) => !s || s.away || s.gone
  const nearest = (at, r, test) => {
    let best = null, d = r
    for (const list of [world.folk, world.guests]) for (const s of list) {
      if (s.away || s.busy || s === hunt?.officer || !test?.(s)) continue
      const e = far(s, at)
      if (e < d) {
        d = e
        best = s
      }
    }
    return best
  }
  const stage = (name) => {
    hunt.stage = name
    hunt.since = sim.clock
  }

  // Begin, for a deed just done at a point of the place. Those already out
  // looking take the new account with them.
  function call({ deed, at, crier, officer = 'constable', name = '' }) {
    if (hunt) {
      if (hunt.stage === 'after') return hunt
      Object.assign(hunt, { deed, marks: deed.marks, at, mark: sim.clock - 1.5, began: sim.clock })
      if (hunt.stage !== 'called') stage('coming')
      return hunt
    }
    const from = ways.from(at)
    if (!from) return null
    hunt = {
      deed, marks: deed.marks, at: { x: at.x, z: at.z }, from, kind: officer, name, crier,
      stage: 'called', since: sim.clock, began: sim.clock, officer: null, runner: null, helpers: [],
      mark: sim.clock - 1.5, notice: 0, sees: false, last: null, next: 0, asked: 0, corners: null, passed: false, chases: 0,
    }
    const able = (s) => !['boy', 'girl'].includes(s.street?.kind) && s.job !== 'singing' && !s.journey
    hunt.runner = nearest(at, 14, (s) => s !== crier && able(s)) || (able(crier || {}) ? crier : null)
    return hunt
  }

  // How well Will fits the account, to the officer's eye.
  function likeness(s) {
    if (hunt.deed.named && hasMet(s)) return 1
    const m = hunt.marks, w = kit.look()
    if (!m) return 0
    const hat = m.hat === undefined || m.hat === w.hat, coat = m.coat === undefined || m.coat === w.coat
    return hat && coat ? 1 : (hat && m.hat) || (coat && m.coat && m.coat !== 'doublet') ? 0.4 : 0
  }
  // Whether one of them has Will in plain view, whoever he takes him for.
  function inView(s, range, cone) {
    const d = far(s, will)
    if (d > range || kit.hidden()) return false
    if (d < 1.35) return true
    if (cone !== undefined && cos(atan2(will.x - s.x, will.z - s.z) - s.angle) < cone) return false
    return ways.sight(s, will)
  }
  // The officer's eye, ten times a second: how sure he is, from 0 to 1.
  function watch(s, dt) {
    const d = far(s, will)
    const seen = inView(s, view[world.period] ?? 12, 0.3)
    hunt.sees = seen
    const like = seen ? likeness(s) : 0
    const running = will.speed > 3.4
    let rate = 0
    if (like === 1) rate = d < 2.6 ? 1.9 : d < 6 ? 0.85 : 0.42
    // Half the account fits. He lets a man who walks go by, not one who runs.
    else if (like && running) rate = 0.55
    if (rate) {
      if (running) rate *= 1.7
      const about = kit.company()
      // Among others he is hard to pick out, unless someone points at him.
      if (hunt.pointed > sim.clock) rate *= 2
      else if (about >= 2 && !running) rate *= about >= 4 ? 0.12 : 0.3
      hunt.notice = min(1, hunt.notice + rate * dt)
    } else hunt.notice = max(0, hunt.notice - 0.5 * dt)
    if (seen && !like && d < 4 && !hunt.passed && hunt.stage !== 'coming') {
      hunt.passed = true
      kit.say('The ' + hunt.title + ' looks at you and passes by')
    }
    if (hunt.notice >= 1) after()
  }

  // He has seen Will. Those near join in by their humour.
  function after() {
    const s = hunt.officer, t = sim.clock
    stage('after')
    s.speech = null
    hunt.last = { x: will.x, z: will.z, t }
    hunt.lost = 0
    hunt.chases++
    // A line of low priority does not stop him to say it (population.js).
    speak(s, hunt.chases > 1 ? 'There he goes!' : 'There he is! Stop him!', 'point', will, 2.4, 2)
    kit.say('The ' + hunt.title + ' has seen you', true)
    world.fuss(s, 7, [s])
    for (const list of [world.folk, world.guests]) for (const p of [...list]) {
      if (hunt.helpers.length >= 3) return
      if (p === s || p.away || p.busy || p.journey || far(p, s) > 13 || !kit.joins(p)) continue
      hunt.helpers.push({ s: p, until: t + 6 + 5 * random(), pace: 4.5 + 0.9 * random(), shout: t + 0.6 + 2 * random() })
    }
  }

  // The points of the trail that somebody could tell him of.
  const told = (c) => c.seen && (c.named || !hunt.marks || fits(c.look))
  function fits(look) {
    const m = hunt.marks
    return m.hat !== undefined && m.coat !== undefined ? same(m, look) : (m.hat ?? look.hat) === look.hat && (m.coat ?? look.coat) === look.coat
  }
  function onward(from, since) {
    for (let i = max(0, from); i < trail.length; i++) if (trail[i].t >= since && told(trail[i])) return i
    return -1
  }

  // The next of them after a point, if it is near enough to be shown.
  function further(i) {
    const n = onward(i + 1, 0)
    return n >= 0 && far(trail[i], trail[n]) < gap ? n : -1
  }

  // One who saw Will change his clothes says so.
  function hear(p) {
    const marks = p && !gone(p) && kit.account?.(p, hunt)
    if (marks) hunt.marks = marks
  }
  const describe = () => (hunt.marks ? clothes(hunt.marks) : 'a stranger')
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)

  const stages = {
    called(t) {
      const r = hunt.runner
      const run = far(hunt.at, hunt.from)
      if (r && !gone(r) && t - hunt.since > 1.2) {
        if (!hunt.said) {
          hunt.said = true
          speak(r, 'I’ll fetch the ' + hunt.kind + '!', 'call', hunt.crier, 2.4)
          kit.say('Somebody has gone for the ' + hunt.kind)
        }
        if (far(r, hunt.from) > 3) send(r, hunt.from, paces.fetch)
      }
      // As long as it takes to run there and find him.
      if (t - hunt.since < min(10, 2 + run / 5)) return
      if (!ways.unseen(hunt.from.x, hunt.from.z) && t - hunt.since < 24) {
        hunt.from = ways.from(hunt.at) || hunt.from
        if (!ways.unseen(hunt.from.x, hunt.from.z)) return
      }
      const s = ways.bring(hunt.kind, hunt.from)
      if (!s) return finish('nobody')
      leaving.delete(s)
      hunt.officer = s
      hunt.title = s.title.toLowerCase()
      stage('coming')
    },
    coming(t) {
      const s = hunt.officer
      if (far(s, hunt.at) > 2.4 && t - hunt.since < 45) return send(s, hunt.at, paces.come)
      stage('asking')
      const near = (p) => !p.journey
      hunt.teller = nearest(s, 9, (p) => near(p) && hunt.deed.saw[p.id]) || nearest(s, 7, near)
      speak(s, 'Which way did he go?', 'talk', hunt.teller, 2)
      kit.say('The ' + hunt.title + ' is asking ' + (hunt.name || 'in the street'))
    },
    asking(t) {
      const s = hunt.officer, p = hunt.teller, age = t - hunt.since
      stand(s, p || will, 'listen')
      const i = onward(0, hunt.mark)
      if (p && !gone(p)) {
        stand(p, i >= 0 ? trail[min(trail.length - 1, i + 2)] : s, 'point')
        if (age > 1.9 && !hunt.answered) {
          hunt.answered = true
          speak(p, (i >= 0 ? 'That way! ' : '') + cap(describe()) + '.', 'point', s, 2.6)
        }
      }
      if (age < (p ? 4.6 : 2)) return
      hear(p)
      hunt.next = onward(0, hunt.mark)
      hunt.answered = false
      stage(hunt.next >= 0 ? 'seeking' : 'looking')
    },
    seeking(t) {
      const s = hunt.officer
      if (hunt.next < 0 || hunt.next >= trail.length) return stage('looking')
      let c = trail[hunt.next]
      // On to the next point somebody saw. Cut across where he can see it.
      for (let k = 0; k < 4; k++) {
        const i = further(hunt.next)
        if (i < 0) break
        const n = trail[i]
        if (far(s, c) > 1.7 && !(far(s, n) < 12 && ways.sight(s, n))) break
        hunt.next = i
        c = n
      }
      if (hunt.ask > t) return stand(s, hunt.teller || c, 'talk')
      if (hunt.ask) {
        hear(hunt.teller)
        hunt.ask = 0
      }
      if (far(s, c) < 1.7 && further(hunt.next) < 0) return stage('looking')
      hunt.walked = (hunt.walked || 0) + s.speed * 0.1
      // Every so often he stops someone. They have seen the man go by.
      if (hunt.walked > 17) {
        const p = nearest(s, 4.5, (p) => !p.journey && !(p.speech?.until > t))
        if (p) {
          hunt.walked = 0
          hunt.teller = p
          hunt.ask = t + 1.9
          speak(s, hunt.asked++ % 2 ? 'Which way?' : (hunt.marks ? 'A man in ' + describe() : cap(describe())) + '. Did you see him?', 'talk', p, 1.9)
          world.order(p, { x: p.x, z: p.z }, c, 'point', t + 2.6)
          return
        }
      }
      send(s, c, paces.seek)
    },
    looking(t) {
      const s = hunt.officer
      // Somebody hereabouts has seen him since.
      let i = onward(hunt.next + 1, 0)
      while (i >= 0 && far(s, trail[i]) > gap) i = onward(i + 1, 0)
      if (i >= 0) {
        hunt.next = i
        hunt.corners = null
        return stage('seeking')
      }
      const age = t - hunt.since
      if (!hunt.corners) {
        // Turn about where the trail stops.
        const a = (hunt.turn ??= s.angle) + 1.5 * floor(age / 1.1) * (s.index % 2 ? 1 : -1)
        stand(s, { x: s.x + 3 * sin(a), z: s.z + 3 * cos(a) })
        if (age < 3.6) return
        hunt.turn = undefined
        const about = ways.corners(s)
        hunt.corners = []
        for (let k = 0; k < 3 && about.length; k++) hunt.corners.push(about.splice(floor(random() * about.length), 1)[0])
        hunt.since = t
        return
      }
      const c = hunt.corners[0]
      if (!c) return finish('lost')
      if (far(s, c) < 1.8 || age > 14) {
        hunt.corners.shift()
        hunt.since = t
      } else send(s, c, 1.9)
    },
    after(t, dt) {
      const s = hunt.officer
      const chasers = [{ s, pace: t - hunt.since < 7 ? paces.chase : paces.tired }]
      for (let i = hunt.helpers.length - 1; i >= 0; i--) {
        const h = hunt.helpers[i]
        if (!gone(h.s) && t < h.until) {
          chasers.push(h)
          if (t > h.shout) {
            h.shout = t + 4 + 3 * random()
            speak(h.s, random() < 0.5 ? 'Stop thief!' : 'After him!', 'point', will, 1.8, 2)
          }
          continue
        }
        hunt.helpers.splice(i, 1)
        if (!gone(h.s)) world.order(h.s, { x: h.s.x, z: h.s.z }, { x: will.x, z: will.z }, 'scold', t + 2.5)
      }
      let sees = false, held = null
      for (const c of chasers) {
        if (!inView(c.s, world.period === 2 ? 14 : 22)) continue
        sees = true
        if (far(c.s, will) < 1.3 && !(held && held === s)) held = c.s
      }
      if (sees) {
        hunt.last = { x: will.x, z: will.z, t }
        hunt.lost = 0
      } else hunt.lost += dt
      hunt.sees = sees
      const goal = t - hunt.last.t < 0.9 ? will : hunt.last
      // He broke loose: they are a moment finding their feet.
      if (hunt.stun > t) {
        for (const c of chasers) stand(c.s, will, 'startle')
        return
      }
      for (const c of chasers) send(c.s, goal, c.pace)
      hunt.grip = held ? (hunt.grip || 0) + dt : 0
      if (hunt.grip > 0.18 && (will.y || 0) < 0.7 && !will.motion?.air) {
        const by = held
        stage('held')
        kit.taken(by, hunt)
        return
      }
      if (hunt.lost > 4 && (far(s, hunt.last) < 2.5 || hunt.lost > 9)) {
        kit.say('The ' + hunt.title + ' has lost sight of you')
        for (const h of hunt.helpers) if (!gone(h.s)) h.s.order = null
        hunt.helpers = []
        hunt.notice = 0
        hunt.next = onward(0, hunt.last.t - 0.5) - 1
        hunt.passed = false
        stage('looking')
      }
    },
    // While they speak with him.
    held() {},
  }

  function finish(how) {
    const h = hunt
    hunt = null
    if (h.officer && !gone(h.officer)) {
      leaving.add(h.officer)
      h.officer.until2 = sim.clock + 40
      h.officer.exit = ways.from(h.officer)
      if (how === 'lost' || how === 'away') {
        speak(h.officer, 'He’s gone. Look to your purses.', 'talk', null, 3)
        kit.say('The ' + h.title + ' has given up')
      }
    }
    for (const p of h.helpers) if (!gone(p.s)) p.s.order = null
    kit.over(h, how)
  }

  // Each frame. The work is done ten times a second.
  function step(dt) {
    if (!hunt && !leaving.size) return
    wait += dt
    if (wait < 0.1) return
    const h = min(0.25, wait)
    wait = 0
    const t = sim.clock
    for (const s of leaving) {
      if (gone(s)) {
        leaving.delete(s)
        continue
      }
      if (s.speech?.until > t) stand(s, s.exit || s)
      else if (s.exit && far(s, s.exit) > 1.5) send(s, s.exit, 1.5)
      if ((ways.unseen(s.x, s.z) && far(s, will) > 14) || t > s.until2 + 30) {
        leaving.delete(s)
        ways.send(s)
      }
    }
    if (!hunt) return
    if (hunt.officer && gone(hunt.officer)) {
      hunt.officer = null
      return finish('nobody')
    }
    if (far(will, hunt.at) > ward && hunt.stage !== 'after') return finish('away')
    if (hunt.stage !== 'after' && hunt.stage !== 'held' && t - hunt.began > patience) return finish('lost')
    if (hunt.officer && hunt.stage !== 'after' && hunt.stage !== 'held') watch(hunt.officer, h)
    stages[hunt?.stage]?.(t, h)
  }

  return {
    call,
    step,
    // Somebody cries out where Will is, and the officer hears.
    cry(at) {
      if (!hunt?.officer || !['seeking', 'looking', 'asking'].includes(hunt.stage)) return false
      if (far(hunt.officer, at) > 45) return false
      trail.push({ x: at.x, z: at.z, t: sim.clock, look: kit.look(), seen: true, named: true })
      hunt.marks = kit.look()
      hunt.next = trail.length - 1
      hunt.corners = null
      hunt.ask = 0
      hunt.pointed = sim.clock + 5
      stage('seeking')
      return true
    },
    // He is let go, by whatever way, or breaks loose with a start of some
    // seconds.
    free(how) {
      if (hunt) finish(how)
    },
    bolt(start = 1.5) {
      if (!hunt) return
      stage('after')
      hunt.last = { x: will.x, z: will.z, t: sim.clock }
      hunt.lost = hunt.grip = 0
      hunt.chases++
      hunt.stun = sim.clock + start
    },
    stop() {
      if (hunt) {
        const h = hunt
        hunt = null
        if (h.officer && !gone(h.officer)) ways.send(h.officer)
      }
      for (const s of leaving) if (!gone(s)) ways.send(s)
      leaving.clear()
    },
    get now() {
      return hunt
    },
  }
}
