// The people of a place and their day, with no drawing: who is out at
// which hour, where each is going, who talks to whom, what they say when
// Will knocks into them, and how it all saves and restores. Every step is
// a fixed 1/60 s, run through the shared solver in src/lab/encounter.js.
// src/town/README.md describes what a place passes in.
import { DT, tick, figure } from '../lab/encounter.js'
import { rng } from '../motion.js'
import { distance, point, walkTo, road as among } from './road.js'
import { workday } from './workday.js'
const { max, floor } = Math

// How fast each temperament walks, in metres a second.
export const paces = { proud: 1.01, quick: 1.57, merry: 1.24, bold: 1.09, wry: 1.17 }

// Said to Will when he comes out of the river. The drowned mouse is from the
// first part of Henry the Sixth (I. ii); the rest are written for the game.
const dripping = [
  'You look like a drowned mouse, Will.',
  'What, did the waterman cast you in?',
  'Is the Bridge down, that you must swim?',
  'Get you to a fire, before you take cold.',
  'There be boats for that, Will, at a penny a man.',
  'Stand off a little. You drop like a gutter.',
  'What, came you hither along the bottom of the Thames?',
]

export function population({
  seed,
  player,
  cast,
  visitors = [],
  zones: plans = [{ id: 'ground' }],
  solids = [],
  bounds,
  beyond,
  layout: arrange = () => solids,
  voice = {},
  memories = {},
  scenario,
  hear,
  hit,
  record,
  effect = () => {},
  // For what people let fall (drops.js): `startled(s, place)` hears of each
  // one a commotion starts, and `mind(s, plan)` may set the plan of someone
  // who has something to pick up.
  startled,
  mind,
}) {
  // The town's own random numbers. The first zone draws on them; every
  // other zone has a stream of its own.
  const random = rng(seed + 214643),
    pick = (a, r = random) => a[floor(r() * a.length)]
  const will = figure(player, 0, 0, 0, 0)
  will.id = 'will'
  const people = [will]
  for (const row of [...cast, ...visitors]) {
    const { profile, stops, ...fields } = row
    const start = stops[0]
    const s = figure(profile, people.length, start.x, start.z, start.a)
    Object.assign(
      s,
      { humour: 'merry', until: 2, loaded: false, cool: 0, spoken: -1, greet: 0, dx: 0, dz: 0 },
      fields,
      {
        stops,
        stop: 0,
        pace: fields.pace ?? paces[fields.humour] ?? paces.merry,
        memory: fields.memory ?? (memories[fields.name] ??= { visits: 0, favour: 0, wrong: 0 }),
        since: 0,
        action: 'idle',
      },
    )
    people.push(s)
  }
  // Travellers share local contacts and conversation, but each district
  // saves only its own households. The clock owns the road timetable.
  const residents = people.slice(0, 1 + cast.length)
  const folk = residents.slice(1)
  const passing = people.slice(residents.length)
  for (const s of passing) s.away = true
  for (const s of folk) if (s.from > 0) s.away = true
  const byName = Object.fromEntries(folk.map((s) => [s.name, s]))

  // Zones. The first is the ground: its people are held inside `bounds`
  // and its road is the one the solver and every sight line use. People
  // of any later zone carry `s.zone` and keep to `zone.open`.
  const area = (plan, k) => {
    // A zone with no road of its own walks among all the solid boxes,
    // with route posts at their corners.
    const { members, road = (layout) => among(layout), talk, ...rest } = plan
    return {
      open: () => true,
      ...rest,
      build: typeof road === 'function' ? road : null,
      road: typeof road === 'function' ? null : road,
      random: k ? plan.random || rng(seed + 52361 + 7919 * k) : random,
      people: [],
      life: { chatAt: talk?.chatAt ?? 2.32, cryAt: talk?.cryAt ?? 1.63, previous: new Map() },
      members,
    }
  }
  const areas = plans.map(area)
  const ground = areas[0],
    zones = areas.slice(1)
  const has = (zone, s) =>
    typeof zone.members === 'function' ? zone.members(s) : !!zone.members?.has(s.name)
  for (const s of folk) {
    const zone = zones.find((z) => has(z, s))
    if (zone) s.zone = zone
    ;(zone || ground).people.push(s)
  }
  // A zone may keep its own register of names (`named`), for people a
  // place adds while it runs; otherwise names are the town's.
  const named = (zone, name) => zone?.named?.[name] ?? byName[name]
  // Guests are people a place adds and removes while the town runs
  // (`admit`, `dismiss`): the street folk of src/london/townsfolk.js. They
  // talk, greet and start like the rest but are never saved, and their
  // slots are reused once they go.
  const guests = [],
    spare = []
  const crowds = [folk, guests]
  // Will's own `zone`, where a place gives one, is only his footing.
  const zoneOf = (s) => (s.index && s.zone) || ground
  const roadOf = (s) => zoneOf(s).road

  const sim = {
    people,
    byName,
    clock: 0,
    elapsed: 0,
    hits: 0,
    kick: 0,
    locks: new Set(),
    limits: bounds,
    beyond,
    steer,
  }
  let road,
    period = -1,
    layout,
    alarm,
    serial = 0,
    greeting = 4,
    drip = 0,
    eventAt = 26
  const cues = []

  // The hours: 0 morning, 1 evening, 2 night. A person whose `until` is
  // earlier than the hour stays at home, and so does one whose `from` is later.
  function day(hour) {
    period = hour
    layout = arrange(period)
    for (const zone of areas) if (zone.build) zone.road = zone.build(layout, period)
    road = ground.road
    alarm = null
    sim.locks.clear()
    for (const s of residents) {
      // Will is away only while he is elsewhere or aboard (index.js).
      s.away = s.index ? s.until < period || s.from > period : !!s.away
      if (!s.away && !(s.storey || s.y > 0 || s.motion?.climb || s.motion?.swim)) {
        const p = roadOf(s).outside(s, s.r + 0.015)
        s.x = p.x
        s.z = p.z
      }
      s.route = null
      s.avoid = null
      s.speech = null
    }
    hooks.day?.(period)
    for (const s of folk) if (s.index && s.order?.scene) s.order = null
  }
  function warp(x, z, angle) {
    Object.assign(will, {
      x,
      z,
      angle,
      vx: 0,
      vz: 0,
      speed: 0,
      turn: 0,
      brake: 0,
      lean: 0,
      react: null,
      dx: 0,
      dz: 0,
    })
    sim.locks.clear()
  }
  function audible(s, range = 7.25) {
    return distance(will, s) < range && road.line(s, will, 0.01)
  }
  // A line spoken aloud. A louder line (higher priority) is not cut off
  // by a quieter one.
  function speak(s, line, source, action = 'talk', duration = 3.4, priority = 1, to = null) {
    if (s.away || (s.speech?.until > sim.clock && s.speech.priority > priority)) return
    s.speech = { id: ++serial, line, source, action, until: sim.clock + duration, priority, to, heard: false }
    s.cool = sim.clock + duration + 2
  }
  // A commotion at `place`: those in sight start, then point, scold,
  // laugh or listen.
  function fuss(place, radius = 6, exclude = []) {
    alarm = { x: place.x, z: place.z, until: sim.clock + 0.925 }
    hooks.fussed?.(place)
    effect('flurry', place)
    for (const list of crowds) for (const s of list)
      if (!s.away && !exclude.includes(s) && distance(s, alarm) < radius && road.line(s, alarm, 0.02)) {
        s.shock = {
          target: alarm,
          t: sim.clock + 0.06 + random() * 0.38,
          reply: pick(['point', 'scold', 'laugh', 'listen']),
        }
        startled?.(s, alarm)
      }
  }
  // An order overrides the workday until `until`: go to `place`, face
  // `facing` and do `action`. A scene order is dropped at a change of hour.
  function order(s, place, facing, action, until, scene = false, pace) {
    s.order = { goal: place, facing, action, until, scene, pace: pace || s.pace }
  }
  // Two people stop and talk through `text`, line about, if they are near
  // and in sight of each other.
  function pair(a, b, text, source, priority = 2) {
    if (
      a.away ||
      b.away ||
      distance(a, b) > 4.23 ||
      a.speech?.until > sim.clock ||
      b.speech?.until > sim.clock
    )
      return false
    if (!road.line(a, b, 0.02)) return false
    // Ordinary talk gives way to news, if one of them has any to tell
    // (src/game/trouble.js).
    const news = priority <= 2 && world.news?.(a, b)
    if (news) {
      text = news
      source = 'street'
    }
    const t = sim.clock
    const end = t + text.length * 3.025 + 0.16
    order(a, point(a.x, a.z), b, 'listen', end)
    order(b, point(b.x, b.z), a, 'listen', end)
    a.cool = b.cool = end + 4
    for (const [j, line] of text.entries())
      cues.push({ at: t + j * 3.025, s: j % 2 ? b : a, p: j % 2 ? a : b, line, source, priority })
    return true
  }
  // Drop the queued lines of these speakers.
  function hush(speakers) {
    for (let i = cues.length - 1; i >= 0; i--) if (speakers.includes(cues[i].s)) cues.splice(i, 1)
  }
  // Pairs of a zone who meet and talk, the nearest to Will most likely.
  function chatter(zone, t) {
    const life = zone.life
    if (t < life.chatAt) return
    life.chatAt = t + 2.3
    const options = []
    for (const [name, friend, source, ...text] of zone.pairs || []) {
      const a = named(zone, name),
        b = named(zone, friend)
      if (
        !a ||
        !b ||
        a.busy ||
        b.busy ||
        a.cool > t ||
        b.cool > t ||
        a.away ||
        b.away ||
        distance(a, b) > 3.86 ||
        life.previous.get(text[0]) > t
      )
        continue
      options.push({ rating: distance(will, a) + zone.random() * 5, a, b, text, source })
    }
    options.sort((a, b) => a.rating - b.rating)
    for (const q of options)
      if (pair(q.a, q.b, q.text, q.source)) {
        life.previous.set(q.text[0], t + 53)
        life.chatAt = t + 5.75
        break
      }
  }
  // Queued lines of the pairs who are talking, each in its turn.
  function converse(t) {
    for (let i = cues.length - 1; i >= 0; i--) {
      const c = cues[i]
      if (c.at > t) continue
      cues.splice(i, 1)
      if (!c.s.busy && !c.s.away && !c.p.away && distance(c.s, c.p) < 4.6) {
        speak(c.s, c.line, c.source, i % 2 ? 'talk' : 'laugh', 2.99, c.priority, c.p)
        c.s.cool = max(c.s.cool, c.s.order?.until || 0)
      }
    }
  }
  // A hawker crying wares, while it is light. In a zone whose `cries` is
  // 'any', a hawker out of Will's hearing may cry too.
  function cries(zone, t) {
    const life = zone.life
    if (!(life.cryAt < t && period < 2)) return
    life.cryAt = t + 3.87
    const calls = zone.calls || {},
      loud = zone.cries === 'any'
    const hawkers = zone.people.filter(
      (s) => calls[s.name] && (loud || !s.away) && s.cool <= t && !s.busy && s.action === 'call',
    )
    const a = hawkers.find((s) => audible(s, 7.5)) || (loud ? pick(hawkers, zone.random) : null)
    if (a) {
      speak(a, pick(calls[a.name], zone.random), a.topic, 'call', 2.94)
      a.cool = t + 9 + zone.random() * 5
    }
  }
  // Someone who knows Will greets him; friends who pass greet each other.
  function greet(t) {
    if (!(greeting < t)) return
    greeting = t + 1.12
    for (const list of crowds) for (const s of list) {
      if (s.away || s.busy || s.cool > t || !audible(s, 3.31)) continue
      // Nobody lets him go by in clothes that stream with river water.
      if (will.soaked && s.sawWet !== will.soaked) {
        s.sawWet = will.soaked
        if (random() < 0.45) continue
        const line = dripping[drip++ % dripping.length]
        speak(s, line, voice.source, s.humour === 'merry' ? 'laugh' : 'point', 2.9, 3, will)
        greeting = t + 8.4
        return
      }
      if (s.greet > t) continue
      if (s.memory.wrong || s.memory.favour || s.memory.visits) {
        const line = (s.own?.voice?.known ?? voice.known)?.(s)
        if (!line) continue
        speak(s, line, voice.source, s.memory.wrong ? 'scold' : 'bow', 2.76, 2, will)
        s.greet = t + 65
        greeting = t + 7.32
        return
      }
      const friend = named(s.zone, s.friend)
      if (friend && !friend.away && !friend.busy && distance(s, friend) < 2.36 && s.speed > 0.4 && friend.cool < t) {
        const line = (s.own?.voice?.met ?? voice.met)?.(s, friend, period)
        if (!line) continue
        speak(s, line, voice.source, 'bow', 2.37, 1, friend)
        friend.greet = s.greet = t + 58
        greeting = t + 6
        return
      }
    }
  }
  // Now and then near Will: one whose trade has a cry (`voice.stir`)
  // calls out and stirs those about, or a friend comes over to bow.
  function stir(t) {
    if (!(t > eventAt)) return
    eventAt = t + 19 + random() * 11
    const near = (s) => !s.away && !s.busy && s.cool < t && distance(will, s) < 8.3
    const a = pick(guests.length ? [...folk.filter(near), ...guests.filter(near)] : folk.filter(near))
    if (!a) return
    const b = named(a.zone, a.friend),
      cry = (a.own?.voice?.stir ?? voice.stir)?.[a.job]
    if (cry) {
      speak(a, cry, a.topic, 'call', 3.25, 2)
      fuss(a, 4.4, [a])
    } else if (b && !b.away && !b.busy && !b.order && b.cool < t && distance(a, b) < 14) {
      order(b, roadOf(b).outside(point(a.x + 1.04, a.z + 0.19)), a, 'bow', t + 12, false, 1.39)
      order(a, point(a.x, a.z), b, 'listen', t + 12)
    }
  }
  // Each person's plan for this step: an order if one stands, else the
  // workday; then the scenario's say; then staying to listen to Will, a
  // reply to someone speaking, and a start at a commotion.
  function steer(s, age) {
    const t = sim.clock
    // Far travellers keep their current velocity between route decisions.
    if (s.distant && !s.busy && age > 2 && (Math.round(t / DT) + s.index) % 4 !== 0) return
    const reply = s.speech?.until > t ? s.speech : null
    const stop = s.order?.until > t ? s.order : null
    if (!stop) s.order = null
    const zone = zoneOf(s)
    const { goal, facing, pace, action } = stop || workday(sim, s, zone.random, zone.giveWay)
    const plan = { goal, facing, pace, action, crying: false }
    if (stop && distance(plan.goal, s) > 0.42) plan.action = 'walk'
    if (!s.journey) hooks.plan?.(s, plan)
    s.own?.plan?.(s, plan)
    // From evening on no one cries wares, unless the scenario says so.
    if (period && !plan.crying && plan.action === 'call') plan.action = 'idle'
    if (s.stay > t) {
      plan.goal = s
      plan.action = 'listen'
      plan.facing = will
    }
    if (reply) {
      plan.action = reply.action
      plan.facing = reply.to || plan.facing
      if (reply.priority >= 3 && !s.busy) plan.goal = s
    }
    const shock = s.shock
    if (shock && t >= shock.t && t < shock.t + 2.58 && !s.busy && !reply) {
      plan.facing = shock.target
      plan.goal = s
      plan.action = t < shock.t + 0.69 ? 'startle' : shock.reply
    }
    if (s.dropped) mind?.(s, plan)
    if (s.action !== plan.action) {
      s.action = plan.action
      s.since = t
    }
    walkTo(s, age, plan.goal, plan.facing, plan.pace, sim, roadOf(s))
  }
  function collide(e) {
    const s = people[e.source]
    hooks.bumped?.(s, e)
    s.own?.bumped?.(s, e)
    const moving = will.speed > 0.46
    if (e.force > 0.28 && moving) {
      s.memory.wrong++
      s.greet = sim.clock + 31
    }
    const line = (s.own?.voice?.bump ?? voice.bump)?.(s, moving)
    if (line) speak(s, line, voice.source, s.humour === 'merry' ? 'laugh' : 'scold', 2.91, 7, will)
    if (e.force > 0.62) fuss(s, 4.7, [s])
    hit?.(sim, e)
  }
  // One fixed step. The first zone's talk is interleaved with the queued
  // lines and the scenario's own talk; the other zones talk after it.
  function step(input) {
    hooks.before?.()
    const t = sim.clock
    chatter(ground, t)
    converse(t)
    cries(ground, t)
    hooks.afterCries?.()
    greet(t)
    hooks.afterGreetings?.()
    stir(t)
    for (const zone of zones) {
      chatter(zone, t)
      cries(zone, t)
    }
    tick(sim, input, road, collide)
    hooks.after?.()
    if (alarm && alarm.until < sim.clock) alarm = null
    record?.(people)
  }
  // The line Will hears best now, if any. A new line is passed to `hear`.
  function caption() {
    let best = null,
      val = -Infinity
    for (const s of people) {
      const q = s.speech
      if (
        s.away ||
        !q ||
        q.until <= sim.clock ||
        !audible(s, q.priority >= 4 ? 10.6 : q.action === 'call' ? 8 : 5.39)
      )
        continue
      const weight = q.priority * 3 - distance(s, will) + (q.heard ? 1.39 : 0)
      if (weight > val) {
        best = s
        val = weight
      }
    }
    if (best && !best.speech.heard) {
      hear?.(best, best.speech)
      best.speech.heard = true
    }
    return best
  }
  // References in queued dialogue, orders and the scenario's state use
  // permanent IDs. Exclude contact rigs, scene nodes, path caches and
  // temporary neighbours.
  const stateKeys =
    'x z angle clock vx vz speed hit strafe prep lead run brake turn lean look dx dz serial react stop arrived untilStop since action loaded cool spoken greet stay busy errand memory speech order shock motion props y'.split(
      ' ',
    )
  const rosterById = new Map(people.map((p) => [p.id, p]))
  // The first zone's talk timers sit in `timers` and `previous`, where
  // saves made before there were other zones keep them.
  function snapshot() {
    const actors = Object.fromEntries(
      residents.map((p) => [p.id, Object.fromEntries(stateKeys.map((k) => [k, p[k]]))]),
    )
    const { timers: own, ...extra } = hooks.save?.() || {}
    const kept = (q) => !q.s?.guest && !q.p?.guest
    const data = {
      seed,
      period,
      actors,
      ...extra,
      alarm,
      timers: { serial, chatAt: ground.life.chatAt, cryAt: ground.life.cryAt, greeting, eventAt, ...own },
      cues: guests.length ? cues.filter(kept) : cues,
      previous: [...ground.life.previous],
      random: random.read(),
      hits: sim.hits,
      clock: sim.clock,
      locks: [...sim.locks]
        .filter(k => k % 65536 < residents.length && k / 65536 < residents.length)
        .map((key) => [people[Math.floor(key / 65536)].id, people[key % 65536].id]),
      zones: Object.fromEntries(
        zones.filter((z) => !z.transient).map((z) => [
          z.id,
          { random: z.random.read(), chatAt: z.life.chatAt, cryAt: z.life.cryAt, previous: [...z.life.previous] },
        ]),
      ),
    }
    return JSON.parse(
      // A guest is not saved: where they stood stands in for them.
      JSON.stringify(data, (_, v) =>
        v?.guest ? { x: v.x, z: v.z } : v?.id && rosterById.get(v.id) === v ? { person: v.id } : v,
      ),
    )
  }
  function restore(raw) {
    const data = JSON.parse(JSON.stringify(raw), (_, v) => (v?.person ? rosterById.get(v.person) : v))
    if (data.seed !== seed || !data.actors?.[will.id] || hooks.accepts?.(data) === false)
      throw Error('Different cast')
    day(data.period)
    for (const s of people) {
      if (!data.actors[s.id]) continue // Someone added to the place after this save
      const { memory, ...fields } = data.actors[s.id]
      if (s.memory) Object.assign(s.memory, memory)
      for (const key of stateKeys) if (key !== 'memory') s[key] = fields[key]
      s.route = null
    }
    sim.clock = sim.elapsed = data.clock
    sim.hits = data.hits
    for (const [a, b] of data.locks)
      if (rosterById.has(a) && rosterById.has(b))
        sim.locks.add(rosterById.get(a).index * 65536 + rosterById.get(b).index)
    random.restore(data.random)
    alarm = data.alarm
    hooks.load?.(data)
    ;({ serial, chatAt: ground.life.chatAt, cryAt: ground.life.cryAt, greeting, eventAt } = data.timers)
    cues.splice(0, cues.length, ...data.cues)
    ground.life.previous = new Map(data.previous)
    // A save made before a zone existed leaves that zone as it starts.
    for (const z of zones) {
      const saved = data.zones?.[z.id]
      if (!saved) continue
      z.random.restore(saved.random)
      z.life.chatAt = saved.chatAt
      z.life.cryAt = saved.cryAt
      z.life.previous = new Map(saved.previous)
    }
  }
  // Another zone while the town runs, for guests. It talks and cries
  // like the rest and is left out of saves.
  function addZone(plan) {
    const zone = area(plan, areas.length)
    zone.transient = true
    areas.push(zone)
    zones.push(zone)
    if (period >= 0 && zone.build) zone.road = zone.build(layout, period)
    return zone
  }
  function dropZone(zone) {
    for (const s of [...zone.people]) dismiss(s)
    for (const list of [areas, zones]) if (list.includes(zone)) list.splice(list.indexOf(zone), 1)
  }
  // A guest from a cast row (README.md), standing at their first stop.
  function admit(row, zone = ground) {
    const { profile, stops, ...fields } = row
    const start = stops[0]
    const index = spare.length ? spare.pop() : people.length
    const s = figure(profile, index, start.x, start.z, start.a)
    Object.assign(
      s,
      { humour: 'merry', until: 2, loaded: false, cool: 0, spoken: -1, greet: 0, dx: 0, dz: 0 },
      fields,
      {
        stops,
        stop: 0,
        pace: fields.pace ?? paces[fields.humour] ?? paces.merry,
        memory: fields.memory ?? { visits: 0, favour: 0, wrong: 0 },
        since: sim.clock,
        clock: sim.clock,
        action: 'idle',
        guest: true,
        away: false,
      },
    )
    if (zone !== ground) s.zone = zone
    people[index] = s
    zone.people.push(s)
    guests.push(s)
    return s
  }
  // A guest goes indoors or out of the place. Their slot waits for the next.
  function dismiss(s) {
    if (!s?.guest || s.gone) return
    s.away = s.gone = true
    s.order = s.speech = s.shock = null
    const zone = zoneOf(s)
    for (const list of [guests, zone.people]) {
      const i = list.indexOf(s)
      if (i >= 0) list.splice(i, 1)
    }
    hush([s])
    for (let i = cues.length - 1; i >= 0; i--) if (cues[i].p === s) cues.splice(i, 1)
    for (const key of sim.locks)
      if (key % 65536 === s.index || Math.floor(key / 65536) === s.index) sim.locks.delete(key)
    spare.push(s.index)
  }
  const world = {
    snapshot,
    restore,
    sim,
    will,
    folk,
    byName,
    passing,
    guests,
    admit,
    dismiss,
    addZone,
    dropZone,
    step,
    day,
    warp,
    caption,
    speak,
    order,
    pair,
    hush,
    fuss,
    audible,
    random,
    pick,
    effect,
    roadOf,
    ground,
    zones,
    areas,
    get layout() {
      return layout
    },
    get road() {
      return road
    },
    get alarm() {
      return alarm
    },
    get period() {
      return period
    },
  }
  // The scenario sees the town as it stands and may add to what it shows.
  const hooks = scenario?.(world) || {}
  if (hooks.api) Object.defineProperties(world, Object.getOwnPropertyDescriptors(hooks.api))
  day(0)
  return world
}
