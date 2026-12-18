import { DT, clamp, delta, tick } from '../lab/encounter.js'
import { point, distance, lanes, walkTo } from './course.js'
import { workday, roster } from './folk.js'
import { answer, pairs, calls, chat, relay } from './tales.js'
import { rng } from '../motion.js'
import { hillZone, hillNames } from './hill.js'
const { abs, sin, cos, min, max, atan2, hypot, floor } = Math
const hats = { Robin: 'red bonnet', Dick: 'green cap', Giles: 'ochre hat' }
const flight = [
  [1.56, -6.51],
  [2.89, -15.47],
  [2.1, -34.2],
  [4.87, -46.9],
  [8.23, -56.3],
  [8.5, -73.5],
  [-9.7, -73.5],
  [-9.75, -58.57],
  [-4.96, -48.12],
  [-1.87, -36.36],
  [-2.4, -16.76],
  [-3.98, -10.85],
  [-2.5, 0.13],
  [-3.17, 13.06],
  [1.21, 15.1],
]
const scent = [
  [-1.44, 9.92],
  [3.45, 9.28],
  [0.33, 4.16],
  [-3.65, -2.66],
  [3.4, -6.6],
  [4.16, -1.97],
  [-0.38, 2.42],
]
export function community({ seed, player, wardrobe, solids, memories, hear, hit, record, effect, announce }) {
  const random = rng(seed + 214643),
    pick = (a) => a[floor(random() * a.length)]
  const people = roster(seed, player, wardrobe, memories),
    will = people[0],
    folk = people.slice(1)
  const byName = Object.fromEntries(folk.map((s) => [s.name, s]))
  // The south walk is a second zone with its own people, routes, talk and
  // random numbers (hill.js). Everyone else belongs to the market.
  const hill = hillZone(seed, solids)
  hill.people = folk.filter((s) => hillNames.has(s.name))
  hill.life = { chatAt: 3.1, cryAt: 2.2, previous: new Map() }
  for (const s of hill.people) s.zone = hill
  const zones = [hill]
  const roadOf = (s) => s.zone?.road || road
  const { Ned, Rose, James, Joan, Miles } = byName
  const candidates = Object.keys(hats).map((k) => byName[k])
  const dog = {
    x: 0.46,
    z: 10.12,
    a: 1.73,
    speed: 0,
    action: 'sniff',
    index: 0,
    bark: 0,
    follow: 0,
    pause: 2,
  }
  const sim = {
    people,
    byName,
    clock: 0,
    elapsed: 0,
    hits: 0,
    kick: 0,
    locks: new Set(),
    limits: { minX: -31.6, maxX: 36, minZ: -165, maxZ: 36.3 },
    steer,
  }
  let road,
    period = -1,
    layout,
    alarm,
    serial = 0
  const row = { decision: Joan.memory.decision || '' }
  const score = {
    id: 'event.ballad',
    item: 'purse.red',
    stage: 'tune',
    time: 0,
    round: 0,
    wrong: 0,
    clue: false,
  }
  const chorus = [Ned, Rose, James, ...candidates]
  const eveningHome = point(-3.86, -3.3)
  const active = () => score.stage === 'chase'
  function restart() {
    const prior = score.thief
    const thief = pick(candidates.filter((s) => s !== prior))
    Object.assign(score, {
      thief,
      stage: 'tune',
      time: sim.clock,
      clue: false,
      wrong: 0,
      round: score.round + 1,
      hat: hats[thief.name],
    })
    for (const a of chorus) {
      a.route = null
      a.spoken = -1
      a.speech = null
    }
  }
  restart()
  function day(hour) {
    period = hour
    layout = solids.filter((b) => !period || !b.booth)
    road = lanes(layout)
    alarm = null
    sim.locks.clear()
    for (const s of people) {
      const away = s.index && s.until < period
      s.away = !!away
      if (!s.away && !(s.y > 0 || s.motion?.climb)) {
        const p = roadOf(s).outside(s, s.r + 0.015)
        s.x = p.x
        s.z = p.z
      }
      s.route = null
      s.speech = null
    }
    Object.assign(dog, road.outside(dog, 0.18))
    dog.route = null
    if (!period && score.stage === 'tune') {
      score.time = sim.clock
      score.beat = null
    }
    for (const s of folk) if (s.index && s.order?.scene) s.order = null
  }
  day(0)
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
  function speak(s, line, source, action = 'talk', duration = 3.4, priority = 1, to = null) {
    if (s.away || (s.speech?.until > sim.clock && s.speech.priority > priority)) return
    s.speech = { id: ++serial, line, source, action, until: sim.clock + duration, priority, to, heard: false }
    s.cool = sim.clock + duration + 2
  }
  function fuss(place, radius = 6, exclude = []) {
    alarm = { x: place.x, z: place.z, until: sim.clock + 0.925 }
    dog.bark = sim.clock + 1.5
    effect('flurry', place)
    for (const s of folk)
      if (!s.away && !exclude.includes(s) && distance(s, alarm) < radius && road.line(s, alarm, 0.02)) {
        s.shock = {
          target: alarm,
          t: sim.clock + 0.06 + random() * 0.38,
          reply: pick(['point', 'scold', 'laugh', 'listen']),
        }
      }
  }
  function whistle() {
    dog.follow = sim.clock + (active() && !period ? 16 : 10)
    dog.bark = sim.clock + 1.15
    dog.pause = 0
    dog.route = null
    effect('whistle', will)
    if (active() && !period) announce('Patch has the scent. Follow him!')
    else announce('Come, Patch!')
  }
  function doDog() {
    const t = sim.clock
    const seeking = dog.follow > t && active() && !period
    let target = dog.follow > t ? (seeking ? score.thief : will) : point(...scent[dog.index])
    const d = distance(dog, target),
      stop = dog.follow > t ? 0.79 : 0.29
    let speed = 0
    if (d > stop && dog.pause <= t) {
      const goal = road.next(dog, target, t)
      const a = atan2(goal.x - dog.x, goal.z - dog.z)
      const da = delta(a, dog.a)
      dog.a += clamp(da, -0.18, 0.18)
      speed = min(d * 3.6, dog.follow > t ? 4.01 : 2.12) * clamp(1.25 - 0.47 * abs(da))
      let vx = sin(dog.a) * speed,
        vz = cos(dog.a) * speed
      for (const a of people)
        if (!a.away && distance(a, dog) < 0.67) {
          const q = distance(a, dog),
            k = (3.72 * (0.64 - q)) / max(0.1, q)
          vx += (dog.x - a.x) * k
          vz += (dog.z - a.z) * k
        }
      if (road.clear({ x: dog.x + vx * DT, z: dog.z }, 0.166)) dog.x += vx * DT
      if (road.clear({ x: dog.x, z: dog.z + vz * DT }, 0.166)) dog.z += vz * DT
    } else if (d <= stop) {
      if (dog.follow > t) {
        dog.a += delta(atan2(target.x - dog.x, target.z - dog.z), dog.a) * 0.19
        if (seeking && dog.bark < t) {
          dog.bark = t + 1.21
          score.thief.stay = t + 1.1
        }
      } else {
        dog.index = (dog.index + 1) % scent.length
        dog.pause = t + 1.91 + random() * 3.76
        dog.route = null
      }
    }
    dog.speed = dog.speed * 0.82 + speed * 0.18
    const act =
      dog.speed > 0.25
        ? 'walk'
        : dog.bark > t
          ? 'bark'
          : dog.follow > t || dog.index % 3 === 2
            ? 'sit'
            : 'sniff'
    if (act === 'bark' && dog.action !== act) effect('bark', dog)
    dog.action = act
  }
  function order(s, place, facing, action, until, scene = false, pace) {
    s.order = { goal: place, facing, action, until, scene, pace: pace || s.pace }
  }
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
    const t = sim.clock
    const end = t + text.length * 3.025 + 0.16
    order(a, point(a.x, a.z), b, 'listen', end)
    order(b, point(b.x, b.z), a, 'listen', end)
    a.cool = b.cool = end + 4
    for (const [j, line] of text.entries())
      cues.push({ at: t + j * 3.025, s: j % 2 ? b : a, p: j % 2 ? a : b, line, source, priority })
    return true
  }
  const cues = []
  let chatAt = 2.32,
    cryAt = 1.63,
    greeting = 4,
    dispute = 37,
    sendAt = 0,
    eventAt = 26
  const previous = new Map()
  function social() {
    const t = sim.clock
    if (t >= chatAt) {
      chatAt = t + 2.3
      const options = []
      for (const [name, friend, source, ...text] of pairs) {
        const a = byName[name],
          b = byName[friend]
        if (
          a.busy ||
          b.busy ||
          a.cool > t ||
          b.cool > t ||
          a.away ||
          b.away ||
          distance(a, b) > 3.86 ||
          previous.get(text[0]) > t
        )
          continue
        const rating = distance(will, a) + random() * 5
        options.push({ rating, a, b, text, source })
      }
      options.sort((a, b) => a.rating - b.rating)
      for (const q of options)
        if (pair(q.a, q.b, q.text, q.source)) {
          previous.set(q.text[0], t + 53)
          chatAt = t + 5.75
          break
        }
    }
    for (let i = cues.length - 1; i >= 0; i--) {
      const c = cues[i]
      if (c.at > t) continue
      cues.splice(i, 1)
      if (!c.s.busy && !c.s.away && !c.p.away && distance(c.s, c.p) < 4.6) {
        speak(c.s, c.line, c.source, i % 2 ? 'talk' : 'laugh', 2.99, c.priority, c.p)
        c.s.cool = max(c.s.cool, c.s.order?.until || 0)
      }
    }
    if (cryAt < t && period < 2) {
      cryAt = t + 3.87
      const hawkers = folk.filter((s) => !s.zone && calls[s.name] && s.cool <= t && !s.busy && s.action === 'call')
      const a = hawkers.find((s) => audible(s, 7.5)) || pick(hawkers)
      if (a) {
        speak(a, pick(calls[a.name]), chat[a.name][0], 'call', 2.94)
        a.cool = t + 9 + random() * 5
      }
    }
    if (sendAt < t) {
      sendAt = t + 1.4
      for (const s of folk) {
        if (!s.memory.news || s.busy || s.away || s.cool > t) continue
        const o = folk.find(
          (a) => a !== s && !a.away && !a.busy && a.cool < t && !a.memory.news && distance(a, s) < 2.63,
        )
        if (
          o &&
          pair(
            s,
            o,
            [
              relay[min(3, s.memory.news - 1)],
              pick(['God save his stockings!', 'Does his queen know of it?', 'Tell it again, slower.']),
            ],
            'apparel',
            3,
          )
        ) {
          o.memory.news = s.memory.news + 1
          sendAt = t + 5.01
          break
        }
      }
    }
    if (greeting < t) {
      greeting = t + 1.12
      for (const s of folk) {
        if (s.away || s.busy || s.cool > t || s.greet > t || !audible(s, 3.31)) continue
        if (s.memory.wrong || s.memory.favour || s.memory.visits) {
          const line = s.memory.wrong
            ? 'Mind my shoulder this time, Will.'
            : s.memory.favour
              ? 'Well met, Will! I owe you a good turn.'
              : 'Here’s my poet come again.'
          speak(s, line, 'neighbours', s.memory.wrong ? 'scold' : 'bow', 2.76, 2, will)
          s.greet = t + 65
          greeting = t + 7.32
          break
        }
        const friend = byName[s.friend]
        if (!friend.away && !friend.busy && distance(s, friend) < 2.36 && s.speed > 0.4 && friend.cool < t) {
          speak(
            s,
            (period ? 'Good even, ' : 'Good morrow, ') + friend.name + '!',
            'neighbours',
            'bow',
            2.37,
            1,
            friend,
          )
          friend.greet = s.greet = t + 58
          greeting = t + 6
          break
        }
      }
    }
    // A goldsmith crosses to the fruit seller to press his case. Other
    // passers will have to detour around the pair as the quarrel continues.
    if (t > dispute && period < 2 && !row.decision) {
      dispute = t + 99
      order(Miles, point(-3.47, -4.73), Joan, 'scold', t + 36, false, 1.45)
      Miles.errand = 'dispute'
    }
    if (!row.decision && Miles.errand && distance(Miles, Joan) < 2.72 && period < 2) {
      const [, , source, ...text] = pairs[1]
      if (pair(Miles, Joan, text, source, 3)) {
        Miles.errand = null
        fuss(Miles, 4.2, [Miles, Joan])
      }
    }
    if (t > eventAt) {
      eventAt = t + 19 + random() * 11
      const a = pick(folk.filter((s) => !s.away && !s.busy && s.cool < t && distance(will, s) < 8.3))
      if (a) {
        const b = byName[a.friend]
        if (a.job === 'sweep' || a.job === 'porter') {
          speak(
            a,
            a.job === 'sweep'
              ? 'Off, you thieves! Leave one crumb for my broom!'
              : 'Make a lane there! A lane!',
            chat[a.name][0],
            'call',
            3.25,
            2,
          )
          fuss(a, 4.4, [a])
        } else if (!b.away && !b.busy && !b.order && b.cool < t && distance(a, b) < 14) {
          order(b, roadOf(b).outside(point(a.x + 1.04, a.z + 0.19)), a, 'bow', t + 12, false, 1.39)
          order(a, point(a.x, a.z), b, 'listen', t + 12)
        }
      }
    }
  }
  // Talk inside a zone: pairs who meet, and calls heard by Will. It draws
  // on the zone's own random numbers, never on the market's.
  function zoneLife(zone) {
    const t = sim.clock,
      life = zone.life
    if (t >= life.chatAt) {
      life.chatAt = t + 2.3
      const options = []
      for (const [name, friend, source, ...text] of zone.pairs) {
        const a = byName[name],
          b = byName[friend]
        if (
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
    if (life.cryAt < t && period < 2) {
      life.cryAt = t + 3.87
      const a = zone.people.find(
        (s) => zone.calls[s.name] && !s.away && s.cool <= t && !s.busy && s.action === 'call' && audible(s, 7.5),
      )
      if (a) {
        const lines = zone.calls[a.name]
        speak(a, lines[floor(zone.random() * lines.length)], chat[a.name][0], 'call', 2.94)
        a.cool = t + 9 + zone.random() * 5
      }
    }
  }
  function mediate(choice) {
    Joan.memory.decision = row.decision = choice
    Joan.memory.favour += choice === 'move' ? -1 : 1
    Miles.memory.favour += choice === 'stay' ? -1 : 1
    const t = sim.clock
    for (const s of [Miles, Joan]) {
      s.order = null
      s.cool = t + 12
      s.stay = 0
      s.errand = null
      s.speech = null
    }
    for (let i = cues.length - 1; i >= 0; i--) if ([Joan, Miles].includes(cues[i].s)) cues.splice(i, 1)
    const who = choice === 'stay' ? Miles : Joan
    const line =
      choice === 'move'
        ? 'Come, basket. We are banished ten feet.'
        : choice === 'stay'
          ? 'Very well. Who’ll buy a silver dish for an apple?'
          : 'A man who buys my apples shall have a look at your silver!'
    speak(who, line, 'fruit', choice === 'move' ? 'scold' : 'laugh', 4.6, 5, who === Miles ? Joan : Miles)
    if (choice === 'share') {
      order(Miles, point(-3.53, -4.68), Joan, 'work', t + 32)
      order(Joan, point(-4.16, -3.89), Miles, 'call', t + 32)
    }
    return line
  }
  function resolve() {
    const s = score.thief
    s.memory.favour--
    s.order = null
    s.busy = false
    Object.assign(score, { stage: 'return', time: sim.clock })
    James.stay = sim.clock + 4
    effect('coin', s)
    fuss(s, 4.4, [s])
  }
  function finish() {
    score.stage = 'done'
    score.time = sim.clock
    James.memory.favour += 2
    effect('coin', James)
  }
  function casework() {
    const t = sim.clock,
      age = t - score.time
    for (const s of chorus) s.busy = false
    if (period) return
    if (score.stage === 'tune') {
      for (const s of chorus) {
        s.busy = true
        const mark = s.stops[0]
        order(
          s,
          mark,
          s === Ned || s === Rose ? James : Ned,
          s === Ned || s === Rose ? 'call' : 'listen',
          t + 0.1,
          true,
          1.34,
        )
      }
      if (age > 1.05 && score.beat == null) {
        speak(Ned, 'A song! A song of a king in pawn!', 'singing', 'call', 3.16, 4, James)
        effect('song', Ned)
        score.beat = 1
      } else if (age > 4.32 && score.beat === 1) {
        speak(Rose, 'His cloak bought bread, his crown bought ale…', 'singing', 'call', 3.46, 4, James)
        score.beat++
      } else if (age > 7.94 && score.beat === 2) {
        speak(Ned, '…his shirt shall pay the reckoning!', 'apparel', 'call', 3.41, 4, James)
        score.beat++
      } else if (age > 11.48 && score.beat === 3) {
        speak(Rose, 'Have a care for your purses, good people!', 'singing', 'call', 3.01, 4, James)
        score.beat++
      } else if (age > 14.65 && score.beat === 4) {
        score.stage = 'chase'
        score.time = t
        score.step = 0
        score.beat = 0
        fuss(James, 8.33, [James, score.thief])
        speak(
          James,
          'My purse! Stop him! The red purse with the gold tassel!',
          'singing',
          'startle',
          4.46,
          6,
          score.thief,
        )
        effect('coin', James)
      }
    } else if (active()) {
      const s = score.thief
      s.busy = James.busy = true
      if (age > 4.51 && score.beat === 0) {
        speak(Ned, 'I sing for pennies, sir. I never took your purse!', 'singing', 'scold', 3.68, 4, James)
        score.beat++
      } else if (age > 8.36 && score.beat === 1) {
        speak(Rose, 'Whistle for Patch. That nose will find the leather.', 'dog', 'point', 4.38, 4, s)
        score.beat++
      }
      const q = point(...flight[score.step])
      if (distance(q, s) < 0.48) score.step = (score.step + 1) % flight.length
      order(s, q, James, 'idle', t + 0.1, true, age < 6 ? 2.79 : 1.79 + sin(t * 0.83) * 0.39)
    }
    if (active() || score.stage === 'return') {
      order(James, point(0.48, 8.37), Ned, 'scold', t + 0.1, true)
      James.busy = true
      if (age > 14 && James.cool < t) {
        speak(
          James,
          active() ? 'A red purse! Gold tassel! Did no one see?' : 'Here, Will! By the singers!',
          'singing',
          'call',
          3.18,
          3,
          will,
        )
        James.cool = t + 27
      }
    }
  }
  function steer(s, age) {
    const t = sim.clock
    // Far travellers keep their current velocity between route decisions.
    if (s.distant && !s.busy && age > 2 && (Math.round(t / DT) + s.index) % 4 !== 0) return
    const reply = s.speech?.until > t ? s.speech : null
    const stop = s.order?.until > t ? s.order : null
    if (!stop) s.order = null
    let { goal, facing, pace, action } = stop || workday(sim, s, s.zone ? s.zone.random : random)
    if (stop && distance(goal, s) > 0.42) action = 'walk'
    if (s === Joan && row.decision === 'move') {
      goal = point(-3.48, 0.02)
      action = distance(s, goal) > 0.3 ? 'walk' : 'call'
      facing = point(2, 0)
    } else if (period === 1 && s === Joan) {
      goal = eveningHome
      action = 'call'
      facing = point(1, -3.3)
    }
    if (period && s !== Joan && action === 'call') action = 'idle'
    if (s.stay > t) {
      goal = s
      action = 'listen'
      facing = will
    }
    if (reply) {
      action = reply.action
      facing = reply.to || facing
      if (reply.priority >= 3 && !s.busy) goal = s
    }
    const shock = s.shock
    if (shock && t >= shock.t && t < shock.t + 2.58 && !s.busy && !reply) {
      facing = shock.target
      goal = s
      action = t < shock.t + 0.69 ? 'startle' : shock.reply
    }
    if (s.action !== action) {
      s.action = action
      s.since = t
    }
    walkTo(s, age, goal, facing, pace, sim, roadOf(s))
  }
  function collide(e) {
    const s = people[e.source]
    if (active() && s === score.thief) s.stay = sim.clock + 4.5
    const moving = will.speed > 0.46
    if (e.force > 0.28 && moving) {
      s.memory.wrong++
      s.greet = sim.clock + 31
    }
    speak(
      s,
      !moving
        ? 'Your pardon, sir! I never saw you there.'
        : s.memory.wrong > 1
          ? 'Again, Will? Am I your parish post?'
          : answer[s.humour],
      'neighbours',
      s.humour === 'merry' ? 'laugh' : 'scold',
      2.91,
      7,
      will,
    )
    if (e.force > 0.62) fuss(s, 4.7, [s])
    hit(sim, e)
  }
  function step(input) {
    casework()
    social()
    for (const zone of zones) zoneLife(zone)
    tick(sim, input, road, collide)
    doDog()
    if (alarm && alarm.until < sim.clock) alarm = null
    record(people)
  }
  function caption() {
    let best = null,
      val = -Infinity
    for (const s of folk) {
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
      hear(best, best.speech)
      best.speech.heard = true
    }
    return best
  }
  function seek() {
    if (!active() || period) return
    score.clue = true
    return 'A ' + score.hat + '. Look for the red purse. Whistle for Patch if you lose the trail.'
  }
  function again() {
    restart()
    score.beat = null
    score.time = sim.clock + 12
    for (const s of chorus) {
      s.stay = 0
      s.shock = null
    }
  }
  // References in queued dialogue, orders and the purse use permanent IDs.
  // Exclude contact rigs, scene nodes, path caches and temporary neighbours.
  const stateKeys =
    'x z angle clock vx vz speed hit strafe prep lead run brake turn lean look dx dz serial react stop arrived untilStop since action loaded cool spoken greet stay busy errand memory speech order shock motion props y'.split(
      ' ',
    )
  const rosterById = new Map(people.map((p) => [p.id, p]))
  function snapshot() {
    const actors = Object.fromEntries(
      people.map((p) => [p.id, Object.fromEntries(stateKeys.map((k) => [k, p[k]]))]),
    )
    const timers = { serial, chatAt, cryAt, greeting, dispute, sendAt, eventAt }
    const data = {
      seed,
      period,
      actors,
      score,
      row,
      alarm,
      dog: { ...dog, route: null },
      timers,
      cues,
      previous: [...previous],
      random: random.read(),
      hits: sim.hits,
      clock: sim.clock,
      locks: [...sim.locks].map((key) => [people[Math.floor(key / 65536)].id, people[key % 65536].id]),
      zones: Object.fromEntries(
        zones.map((z) => [
          z.id,
          { random: z.random.read(), chatAt: z.life.chatAt, cryAt: z.life.cryAt, previous: [...z.life.previous] },
        ]),
      ),
    }
    return JSON.parse(
      JSON.stringify(data, (_, v) => (v?.id && rosterById.get(v.id) === v ? { person: v.id } : v)),
    )
  }
  function restore(raw) {
    const data = JSON.parse(JSON.stringify(raw), (_, v) => (v?.person ? rosterById.get(v.person) : v))
    if (data.seed !== seed || !data.score.thief || !data.actors[will.id]) throw Error('Different cast')
    day(data.period)
    for (const s of people) {
      if (!data.actors[s.id]) continue // A household added after this save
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
    Object.assign(dog, data.dog)
    Object.assign(score, data.score)
    Object.assign(row, data.row)
    ;({ serial, chatAt, cryAt, greeting, dispute, sendAt, eventAt } = data.timers)
    cues.splice(0, cues.length, ...data.cues)
    previous.clear()
    for (const [k, v] of data.previous) previous.set(k, v)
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
  return {
    snapshot,
    restore,
    sim,
    will,
    folk,
    row,
    mediate,
    step,
    day,
    warp,
    score,
    dog,
    whistle,
    caption,
    speak,
    resolve,
    finish,
    seek,
    again,
    active,
    get layout() {
      return layout
    },
    get road() {
      return road
    },
    zones,
    get alarm() {
      return alarm
    },
    get period() {
      return period
    },
  }
}
