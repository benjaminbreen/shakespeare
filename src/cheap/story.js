// Cheapside's own business, run as a scenario on the shared town engine
// (src/town/): the ballad and the cut purse, Patch the dog who can follow
// the scent, the quarrel between Joan and Miles over the goldsmith's door,
// Joan's evening pitch, and the tale of the pawned costumes passed from
// mouth to mouth.
import { DT, clamp, delta } from '../lab/encounter.js'
import { point, distance } from './course.js'
import { pairs, relay } from './tales.js'
const { abs, sin, cos, min, max, atan2 } = Math
const hats = { Robin: 'A red bonnet', Dick: 'A green cap', Giles: 'An ochre hat' }
// The cutpurse's circuit, west round the conduit and back.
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
// Where Patch sniffs when no one has whistled.
const scent = [
  [-1.44, 9.92],
  [3.45, 9.28],
  [0.33, 4.16],
  [-3.65, -2.66],
  [3.4, -6.6],
  [4.16, -1.97],
  [-0.38, 2.42],
]
export function story(town, announce) {
  const { sim, will, folk, byName, random, pick, speak, order, pair, fuss, effect } = town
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
  let dispute = 37,
    sendAt = 0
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
  function whistle() {
    dog.follow = sim.clock + (active() && !town.period ? 16 : 10)
    dog.bark = sim.clock + 1.15
    dog.pause = 0
    dog.route = null
    effect('whistle', will)
    if (active() && !town.period) announce('Patch has the scent. Follow him!')
    else announce('Come, Patch!')
  }
  function doDog() {
    const t = sim.clock,
      road = town.road,
      period = town.period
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
      for (const a of sim.people)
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
  // Ned's tale of the pawned costumes passes from one neighbour to the next.
  function gossip() {
    const t = sim.clock
    if (sendAt >= t) return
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
            pick(['God save his stockings!', 'Doth his queen know of it?', 'Tell it again, and softly.']),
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
  // A goldsmith crosses to the fruit seller to press his case. Other
  // passers will have to detour around the pair as the quarrel continues.
  function quarrel() {
    const t = sim.clock,
      period = town.period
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
    town.hush([Joan, Miles])
    const who = choice === 'stay' ? Miles : Joan
    const line =
      choice === 'move'
        ? 'Well, I will remove. But no body will see my apples there.'
        : choice === 'stay'
          ? 'Very well, let her stay. But keep her basket from my door.'
          : 'I thank you, Will. I will stand half the way from his door.'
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
    town.deed?.({ what: 'returned', who: James, thing: 'a purse' })
    effect('coin', James)
  }
  // The ballad, the cut, the chase and the return, step by step.
  function casework() {
    const t = sim.clock,
      age = t - score.time
    for (const s of chorus) s.busy = false
    if (town.period) return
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
        effect('answer', Rose)
        speak(Rose, 'His cloak bought bread, his crown bought ale…', 'singing', 'call', 3.46, 4, James)
        score.beat++
      } else if (age > 7.94 && score.beat === 2) {
        effect('reckoning', Ned)
        speak(Ned, '…his shirt shall pay the reckoning!', 'apparel', 'call', 3.41, 4, James)
        score.beat++
      } else if (age > 11.48 && score.beat === 3) {
        effect('warning', Rose)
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
  function seek() {
    if (!active() || town.period) return
    score.clue = true
    return score.hat + '. Look for the red purse. Whistle for Patch if you lose the trail.'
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
  return {
    before: casework,
    afterCries: gossip,
    afterGreetings: quarrel,
    after: doDog,
    // Joan keeps her pitch: moved ten feet if Will asked it, by her own
    // door in the evening, and crying apples at any hour.
    plan(s, p) {
      if (s !== Joan) return
      p.crying = true
      if (row.decision === 'move') {
        p.goal = point(-3.48, 0.02)
        p.action = distance(s, p.goal) > 0.3 ? 'walk' : 'call'
        p.facing = point(2, 0)
      } else if (town.period === 1) {
        p.goal = eveningHome
        p.action = 'call'
        p.facing = point(1, -3.3)
      }
    },
    bumped(s) {
      if (active() && s === score.thief) s.stay = sim.clock + 4.5
    },
    fussed() {
      dog.bark = sim.clock + 1.5
    },
    day(period) {
      Object.assign(dog, town.road.outside(dog, 0.18))
      dog.route = null
      if (!period && score.stage === 'tune') {
        score.time = sim.clock
        score.beat = null
      }
    },
    accepts: (data) => !!data.score?.thief,
    save: () => ({ score, row, dog: { ...dog, route: null }, timers: { dispute, sendAt } }),
    load(data) {
      Object.assign(dog, data.dog)
      Object.assign(score, data.score)
      Object.assign(row, data.row)
      ;({ dispute, sendAt } = data.timers)
    },
    api: {
      score,
      row,
      dog,
      whistle,
      mediate,
      resolve,
      finish,
      seek,
      again,
      active,
    },
  }
}
