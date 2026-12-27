// Two people talking, and Will stopping to hear them.
//
// While he walks, one pair at a time is found among the people already in
// the street: of the right age and sort for a talk he has not had, and near
// each other. They stop and talk, and glow. At the button the view goes to
// their faces, the street goes dim and quiet behind them, and they say it.
// He presses again on the line he wants to keep. At the end he finds what it
// was worth.
//
// A secret is spoken only where they think nobody hears. They break off if
// he walks up in front of them, and now and then one of them looks round:
// if he moves then, he is caught.
//
// A place may offer talks of its own (`own`), with its people already
// standing there: the pump at St Helen's, the great houses, the court.
import { pairShot } from './shot.js'
import { talks, talkOf, elsewhere } from './talks.js'
import { fits } from '../audio/suits.js'
import { works } from './looks.js'
import { shelf } from './shelf.js'
import { ranks } from './ranks.js'
import { glide } from '../game/camera.js'

const { hypot, max, min, sin, cos, atan2, abs, floor } = Math
const REACH = 4.7
const gap = (a, b) => hypot(a.x - b.x, a.z - b.z)

// Whether one of the two, looking at the other, would see Will.
export function inSight(p, a, b) {
  const sees = (eye, other) => {
    const x = p.x - eye.x, z = p.z - eye.z, dx = other.x - eye.x, dz = other.z - eye.z
    return x * dx + z * dz > 0.62 * hypot(dx, dz) * hypot(x, z)
  }
  return sees(a, b) || sees(b, a)
}

export function listener({ g, memory, view, keepIdea, speak, attend, prepare, dip, walled, still, own = () => [], random = Math.random }) {
  let pair = null, due = 1.5, now = null, last = ''
  const world = () => g.town?.world
  const height = (s) => (s.d?.height || 170) / 100
  const face = (s) => s.face3?.() || { x: s.x, y: (g.place.groundAt?.(s.x, s.z) || 0) + (s.y || 0) + height(s) * 0.92, z: s.z }

  // --- Finding a pair ----------------------------------------------------
  const open = (t) => !memory.resting('talk-' + t.id) && !memory.best(t.id) && !t.by && (!t.hour || t.hour.includes(g.period))
  // Nobody is called away from a stall or a piece of work, nor the two
  // merchants from each other.
  const usable = (s) => s.action !== 'call' && s.action !== 'work' && !/\.(marco|matteo)$/.test(s.id) && !s.away && !s.busy && !s.order && !s.story && !s.journey && !s.errand && !s.dropped && !(s.speech?.until > world().sim.clock) && !s.motion?.climb && !s.motion?.swim && !(s.storey || s.y > 0.3)
  function find() {
    const w = world(), { p } = g
    // Someone creeping about is after what people have, or on his way to
    // listen already. Nobody new is brought together near him.
    if (!w?.sim || !g.town.stands || g.writing?.field.sneaking()) return
    const near = []
    for (const list of [w.folk, w.guests]) for (const s of list) {
      const d = gap(s, p)
      if (d > 5.5 && d < 22 && usable(s) && s.d) near.push(s)
    }
    if (near.length < 2) return
    const list = talks.filter((t) => open(t) && t.id !== last)
    if (!list.length) return
    let best = null
    for (let k = 0; k < near.length; k++) for (let j = k + 1; j < near.length; j++) {
      const a = near[k], b = near[j], apart = gap(a, b)
      if (apart > 6.5 || abs((a.y || 0) - (b.y || 0)) > 0.4) continue
      if (!w.road.line(a, b, 0.02)) continue
      const x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, d = hypot(x - p.x, z - p.z)
      if (d < 6 || d > 17) continue
      // Ahead of him rather than behind, near him, and near each other.
      const ahead = ((x - p.x) * sin(g.yaw) - (z - p.z) * cos(g.yaw)) / d
      const score = apart * 1.1 + d * 0.35 - ahead * 3.5 + random() * 2.5
      if (best && score >= best.score) continue
      // Not in a crowd: their faces must be seen.
      if (crowded(x, z, a, b)) continue
      const spot = stand(a, b, x, z)
      if (!spot) continue
      const can = list.filter((t) => (fits(t.who[0], a) && fits(t.who[1], b)) || (fits(t.who[0], b) && fits(t.who[1], a)))
      if (can.length) best = { score, a, b, spot, can }
    }
    if (!best) return
    // One he has never heard before one he only half caught.
    const fresh = best.can.filter((t) => !memory.heard(t.id)), pool = fresh.length ? fresh : best.can
    const talk = pool[floor(random() * pool.length)]
    const two = fits(talk.who[0], best.a) && fits(talk.who[1], best.b) ? [best.a, best.b] : [best.b, best.a]
    const spot = two[0] === best.a ? best.spot : [best.spot[1], best.spot[0]]
    pair = { talk, two, spot, age: 0, ready: false, turn: 0, swap: 0, hush: 0 }
    last = talk.id
  }
  function crowded(x, z, a, b) {
    const w = world()
    for (const list of [w.folk, w.guests]) for (const s of list)
      if (s !== a && s !== b && !s.away && s.speed < 0.3 && abs(s.x - x) < 1.7 && abs(s.z - z) < 1.7) return true
    return false
  }
  // Two places to stand, a little under a metre apart.
  function stand(a, b, x, z) {
    const dx = b.x - a.x, dz = b.z - a.z, d = hypot(dx, dz) || 1
    for (const turn of [0, 0.5, -0.5, 1.1, -1.1]) {
      const c = cos(turn), s = sin(turn), ux = ((dx * c - dz * s) / d) * 0.47, uz = ((dx * s + dz * c) / d) * 0.47
      const one = { x: x - ux, z: z - uz }, two = { x: x + ux, z: z + uz }
      if (g.town.stands(one.x, one.z, 0.34) && g.town.stands(two.x, two.z, 0.34) && world().road.line(one, two, 0.05)) return [one, two]
    }
    return null
  }
  function hold(q, dt) {
    const w = world(), t = w.sim.clock
    q.age += dt
    q.swap -= dt
    if (now) q.turn = now.turn
    else if (q.swap <= 0) {
      q.turn = 1 - q.turn
      q.swap = 1.7 + random() * 1.9
    }
    for (const i of [0, 1]) {
      const s = q.two[i]
      s.stay = 0
      s.cool = max(s.cool, t + 1.5)
      s.shock = null
      w.order(s, q.spot[i], q.two[1 - i], q.turn === i ? 'talk' : 'listen', t + 0.6, false, s.pace)
    }
    q.ready ||= q.two.every((s, i) => gap(s, q.spot[i]) < 0.22 && s.speed < 0.12)
  }
  const broken = (q) => q.two.some((s) => s.away || s.gone || s.busy || s.dropped) || (q.ready && gap(q.two[0], q.two[1]) > 2.6)
  function release() {
    if (!pair) return
    const t = world()?.sim.clock || 0
    for (const s of pair.two) if (s.order && s.order.until <= t + 0.7) s.order = null
    pair = null
  }

  // Each frame that nothing is being looked at.
  function idle(dt, free) {
    if (!world()?.sim) return release()
    if (pair) {
      hold(pair, dt)
      pair.hush = max(0, pair.hush - dt)
      const d = gap(g.p, pair.spot[0])
      if (pair.talk.secret && pair.ready && !pair.hush && d < 5 && g.moving > 3.2) pair.hush = 4
      if (broken(pair) || d > 26 || (!pair.ready && pair.age > 11) || pair.age > 95) {
        release()
        due = 3
      }
      return
    }
    due -= dt
    if (due > 0 || !free) return
    due = 1.4
    find()
  }

  // --- What the button is offered ----------------------------------------
  function offers() {
    const out = []
    if (pair?.ready) out.push(offer(pair.talk, pair.two.map((s) => ({ s })), 'talk-' + pair.talk.id, null))
    for (const o of own(g) || []) {
      const talk = o.choices.map((id) => talkOf[id]).find((t) => !memory.best(t.id) && !memory.resting('talk-' + t.id))
      if (talk) out.push(offer(talk, o.two.map((s) => ({ s })), 'talk-' + talk.id, o))
    }
    return out.filter(Boolean)
  }
  function offer(talk, sides, key, home) {
    const [a, b] = sides.map((q) => face(q.s))
    const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - 0.5, z: (a.z + b.z) / 2, r: gap(a, b) / 2 + 0.42, tall: 0.86 }
    const d = gap(m, g.p)
    if (abs(a.y - g.p.y - 1.5) > 2.4) return null
    const shy = !!talk.secret && !home?.sheltered && (pair?.hush > 0 || (d < 6.5 && inSight(g.p, a, b)))
    return {
      key, kind: talk.secret ? 'secret' : 'listen', d, m, part, reach: home?.reach || REACH, talk, home, shy,
      sides: sides.map((q) => q.s), faces: [a, b],
      name: talk.title,
      label: shy ? 'They would see him. Come at them from the side' : talk.secret ? 'Listen in' : 'Stop and listen',
    }
  }

  // --- Listening ---------------------------------------------------------
  const called = (s, i) => now.home?.names?.[i] || now.talk.as?.[i] || s.known || (s.title && s.story ? s.name : '') || s.name || ['One', 'The other'][i]
  function start(q) {
    if (q.shy) {
      g.say?.('They have seen him, and talk about the weather. Come round to the side of them.')
      if (pair) pair.hush = 2.5
      return
    }
    const { talk, sides, home } = q
    const faces = () => sides.map(face)
    glide(1.05)
    now = {
      talk, sides, home, key: q.key, i: -1, t: 0, len: 0.9, kept: -1, turn: -1, stage: 'talk', glances: 0, trouble: 0, before: null,
      shot: pairShot({ pair: faces, turn: () => now.turn, from: { x: g.p.x, z: g.p.z }, walled, aspect: g.aspect(), still, dark: talk.secret ? 0.88 : 0.78 }),
    }
    const lines = talk.lines
    // Where in a secret one of them looks round: after the good line, and
    // once before it.
    const best = lines.findIndex((l) => l[2] === 2)
    now.round = talk.secret ? [min(best, lines.length - 2), max(0, best - 2)].filter((n, i, all) => all.indexOf(n) === i) : []
    g.sense = 'listen'
    attend(talk.secret ? 1 : 0.86)
    view.talk({ title: talk.secret ? 'A secret' : 'Overheard', first: memory.state.listened || 0 })
    memory.listen()
    now.wait = prepare([...lines.map(([w, line]) => [line, talk.who[w]]), [talk.then?.[0], 'will']].filter((l) => l[0])).then((read) => {
      if (!now) return
      now.wait = null
      // A talk is heard whole or only shown. Some lines have been reworded
      // since they were recorded.
      now.mute = !!read && read.slice(0, lines.length).some((r) => !r)
    }, () => now && (now.wait = null))
    g.composition = now.shot.step(0)
  }
  function say() {
    const { talk, sides } = now
    now.i++
    if (now.i >= talk.lines.length) return end()
    const [w, line, , meaning] = talk.lines[now.i], s = sides[w], other = sides[1 - w]
    now.turn = w
    const was = now.i ? talk.lines[now.i - 1] : null
    view.said({ name: called(s, w), line, meaning, before: was && { line: was[1], kept: now.kept === now.i - 1 }, n: now.i, of: talk.lines.length, kept: now.kept })
    const { x, z } = face(s), pan = max(-0.5, min(0.5, ((x - g.p.x) * cos(g.yaw) + (z - g.p.z) * sin(g.yaw)) * 0.22))
    const heard = now.mute ? 0 : speak(line, { voice: talk.who[w], close: { pan } })
    now.len = heard ? heard + 0.5 : 1.55 + line.length * 0.05
    mouth(s, { text: line, seconds: heard || 0 })
    mouth(other, null)
    now.t = 0
    now.home?.said?.(now.i, w, talk)
    const clock = world()?.sim?.clock
    if (!s.face3 && clock !== undefined) world().speak(s, line, 'ideas', 'talk', now.len - 0.25, 6, other)
  }
  // The mouth follows the words, at the pace they are heard.
  const mouth = (s, line) => {
    const body = s.actor || g.town.drawn?.(s)?.actor
    if (body) body.say = line
  }
  function look() {
    now.trouble = 2.1
    now.glances++
    now.turn = -1
    view.trouble('They look round. Keep still.')
    dip?.('hush')
  }
  function caught() {
    view.trouble('')
    const s = now.sides[now.talk.lines[now.i][0]]
    if (!s.face3) world()?.speak(s, 'Who is that?', 'street', 'point', 2.4, 6, g.p)
    g.say?.('He moved, and they saw him.')
    memory.rest('talk-' + now.talk.id, 40)
    now.home?.caught?.()
    finish({ quick: false, lost: true })
  }
  function end() {
    const { talk, kept } = now
    now.stage = 'end'
    now.t = 0
    now.turn = -1
    const rank = kept < 0 ? 0 : talk.lines[kept][2] || 0
    now.rank = rank
    const line = kept < 0 ? talk.gist : talk.lines[kept][1]
    const [quote, from] = talk.then || []
    const work = from && (works[from] || shelf[from] || elsewhere[from])
    now.title = talk.title
    if (rank === 2) {
      now.text = line
      now.quote = quote
      now.source = 'Overheard' + (work ? (shelf[from] ? ' · In print: ' : ' · Became ') + work[0] + ', ' + work[1] : '')
    } else {
      now.text = line
      now.source = 'Overheard'
    }
    view.heard({
      title: talk.title, line, quoted: kept >= 0, rank: ranks[rank],
      quote: rank === 2 ? quote : '', from: rank === 2 && work ? work[0] + ', ' + work[1] : '',
      gloss: kept < 0 ? 'He kept none of their words, only what anyone would carry off.' : rank === 1 ? 'There was a better one.' : rank ? '' : 'Anyone might have said that.',
    })
    now.len = 5
    if (rank === 2 && quote) now.read = setTimeout(() => now && (now.len = max(5, 1.6 + (speak(quote) || 0) + 2)), 900)
  }
  function finish({ quick = false, lost = false } = {}) {
    if (!now) return
    const was = now
    now = null
    clearTimeout(was.read)
    attend(0)
    speak('')
    g.sense = ''
    if (!quick) glide(0.85)
    g.composition = null
    let kept = false
    const ended = was.stage === 'end'
    // Going before the end keeps what he has hold of, if he has anything.
    if (!ended && !lost && was.kept >= 0) {
      const r = was.talk.lines[was.kept][2] || 0
      Object.assign(was, { rank: r, title: was.talk.title, text: was.talk.lines[was.kept][1], source: 'Overheard' })
    }
    if (!lost && was.rank !== undefined) {
      kept = keepIdea({
        id: was.talk.entry || 'talk-' + was.talk.id, kind: 'voice', title: was.title, text: was.text, source: was.source, ...(was.quote && { quote: was.quote }),
        witness: was.sides.map((s, i) => was.home?.names?.[i] || was.talk.as?.[i] || s.known || s.name).filter(Boolean).join(' and '),
        tags: ['overheard', ...(was.talk.tags || [])], rarity: ranks[was.rank].rarity,
      })
      memory.hear(was.talk.id, was.rank)
      was.home?.done?.(was.rank)
    }
    was.home?.stop?.()
    // Heard and not made the most of: another day, from other people.
    if (ended) memory.rest('talk-' + was.talk.id, 12 * 60)
    else if (!lost) memory.rest('talk-' + was.talk.id, 4)
    view.leave(kept ? { title: was.title, rank: ranks[was.rank], raised: kept === 'raised' } : null)
    for (const s of was.sides) {
      if (s.speech?.source === 'ideas') s.speech = null
      mouth(s, null)
    }
    if (pair?.talk === was.talk) {
      release()
      due = 14
    }
  }
  function update(dt) {
    if (!now) return
    g.composition = now.shot.step(dt)
    if (now.wait && now.t < 2.4) {
      now.t += dt
      return
    }
    now.wait = null
    now.t += dt
    if (now.stage === 'end') {
      if (now.t > now.len) finish()
      return
    }
    if (pair?.talk === now.talk) {
      hold(pair, dt)
      if (broken(pair)) return finish()
    } else if (!now.sides[0].face3) {
      // A place's own people: they stay where they are until it is said.
      const w = world()
      now.sides.forEach((s, i) => {
        s.cool = w.sim.clock + 2
        w.order(s, { x: s.x, z: s.z }, now.sides[1 - i], now.turn === i ? 'talk' : 'listen', w.sim.clock + 0.6, false, s.pace)
      })
      if (now.sides.some((s) => s.away || s.gone || s.busy)) return finish()
    }
    if (now.home?.ok && !now.home.ok()) return finish()
    if (now.trouble > 0) {
      now.trouble -= dt
      if (now.trouble <= 0) {
        view.trouble('')
        say()
      }
      return
    }
    if (now.t < now.len) return
    if (now.i >= 0 && now.round.includes(now.i) && !now.looked?.has(now.i)) {
      ;(now.looked ??= new Set()).add(now.i)
      return look()
    }
    say()
  }
  function key(code) {
    if (!now) return
    if (code === 'Escape' || code === 'KeyX' || /^Key[WASD]$|^Arrow(Up|Down|Left|Right)$/.test(code)) {
      if (code === 'Escape' || code === 'KeyX' || (now.i >= 0 && now.t > 0.4)) finish()
      return
    }
    if (!['KeyF', 'KeyE', 'Enter', 'Space'].includes(code)) return
    if (now.stage === 'end') return now.t > 0.6 && finish()
    if (now.trouble > 0) return caught()
    if (now.i < 0) return
    now.kept = now.kept === now.i ? -1 : now.i
    dip?.(now.kept < 0 ? 'drop' : 'keep')
    view.keep(now.kept === now.i, now.i, now.talk.lines.length, now.kept)
  }
  const part = {
    keep: () => now?.sides || [],
    // The two who are talking are not looked at as well.
    with: (s) => !!pair?.two.includes(s),
    engaged: (id) => [...(pair?.two || []), ...(now?.sides || [])].some((s) => s.id === id),
    offers, idle, start, update, key, finish,
    get on() {
      return !!now
    },
    get sheltered() {
      return !!now?.home?.sheltered
    },
    clear() {
      if (now) finish({ quick: true })
      release()
      due = 1.5
    },
    // Set a talk going at once, for the checks and the console.
    set(id, two, spot) {
      release()
      pair = { talk: talkOf[id], two, spot, age: 0, ready: false, turn: 0, swap: 0, hush: 0 }
    },
    find() {
      due = 0
    },
    state: () => now && { talk: now.talk.id, line: now.i, kept: now.kept, stage: now.stage, rank: now.rank ?? null, trouble: now.trouble > 0 },
    debug: () => pair,
    waiting: () => pair && { talk: pair.talk.id, who: pair.two.map((s) => s.name), ready: pair.ready, spot: pair.spot, age: pair.age, d: gap(g.p, pair.spot[0]) },
  }
  return part
}
