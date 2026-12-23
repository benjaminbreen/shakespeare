// How the street animals notice each other, Will and what other layers do.
// Each rule is small; together they make the street's surprises:
//
//   a dog that sees a cat on the ground chases it to a sill and barks below;
//   dogs bark at droves, at Will running close by, and over food;
//   a chained mastiff lunges at Will to the length of its chain;
//   hens, geese and pigs scatter from dogs and loud noises, then drift back;
//   a horse shies at a loud noise close by or a dog under its feet;
//   spilt food draws pigs, hens and dogs; two dogs at the same offal fight;
//   a drove bunches when a strange dog is near and strings out otherwise;
//   a sheep breaks from the drove and the drover's dog fetches it back;
//   a dog runs after a ball, joins a hue and cry, sniffs at a fallen man.
//
// Events come in from stir.js (in the sim's axes) and are handled on the
// next frame; this module emits 'noise', 'chase' and 'fight', and 'spill'
// for the offal butchers throw out at the Shambles and Eastcheap.
import { stir } from '../stir.js'
import { rng } from '../../motion.js'

const { hypot, sin, cos, atan2, min, max, floor, PI, abs } = Math

// Foods dogs will go for; pigs eat anything, fowls anything but drink.
const meaty = /offal|meat|flesh|fish|bone|tripe|pie|bread|cheese|bacon|sausage|pudding|milk/
const drink = /ale|beer|wine|water|milk/

export function behaviour({ map, traffic, droves, pets, cats, stock, smith, emit, open, clock, people = () => [] }) {
  const r = rng(977)
  r()
  const queue = []
  const log = []
  const note = (s) => {
    log.push(s)
    if (log.length > 40) log.shift()
  }
  const off = stir.on((e) => {
    if (queue.length < 24) queue.push(e)
  })
  const say = (e) => {
    const event = { t: clock(), r: 12, by: 'animals', ...e }
    stir.emit(event)
    note(e.kind + (e.food ? ':' + e.food : '') + (e.target ? ':' + e.target : ''))
  }
  const dogs = pets.dogs
  const street = dogs.slice(0, 4)
  const curs = dogs.filter((d) => d.m.breed === 'cur' || d.m.breed === 'hound')
  const spills = []
  const noises = []
  const fear = []
  let nextOffal = 20
  let barkedAt = 0
  const ledgesNear = (c) => map.ledgesNear(c.x, c.z, 16)
  const busy = (d) => d.off || d.owner?.away || (d.task && clock() < d.task.until)
  const chained = (d) => d === dogs[2]
  const freeDog = (d) => !busy(d) && !chained(d)
  function bark(d, loud = 0.4) {
    emit('bark', { x: d.x, z: d.z })
    void loud
  }
  function task(d, goal, pace, time, mode = 'task', extra = {}) {
    d.task = { goal, pace, until: clock() + time, mode, ...extra }
    d.until = 0
  }

  // A heard sound: barks carry as noise to the other layers.
  function heard(name, s) {
    if (name === 'bark') say({ kind: 'noise', x: s.x, z: s.z, loud: 0.4, r: 14, what: 'bark' })
  }

  function handle(e, t) {
    const d2 = (d) => hypot(d.x - e.x, d.z - e.z)
    if (e.kind === 'noise') {
      const loud = e.loud ?? 0.5
      noises.push({ x: e.x, z: e.z, reach: 0.8 + loud * 3, until: t + 0.8 })
      if (loud >= 0.5) {
        // Horses close by start; cats on the ground run.
        for (const [i, q] of traffic.teams.entries())
          if (!q.hide && q.state !== 'off' && hypot(q.x - e.x, q.z - e.z) < 3 + loud * 6 && t > (q.shyAt || 0) + 8) {
            q.shyAt = t
            traffic.shy(i, (q.x - e.x) * cos(q.a) - (q.z - e.z) * sin(q.a) > 0 ? 1 : -1)
            note('shy:noise')
          }
        smith()?.shy(e.x, e.z, 3 + loud * 6)
        for (const c of cats.cats) if (cats.onGround(c) && hypot(c.x - e.x, c.z - e.z) < 8) cats.bolt(c, e, ledgesNear(c), t)
      }
    } else if (e.kind === 'spill') {
      const s = { x: e.x, z: e.z, food: e.food || 'scraps', until: e.until ?? t + 30, eaters: new Set() }
      spills.push(s)
      if (spills.length > 4) spills.shift()
      for (const a of stock.animals) {
        if (a.off) continue
        const d = hypot(a.x - s.x, a.z - s.z)
        const wants = a.kind === 'pig' ? d < 25 : d < 18 && !drink.test(s.food)
        if (wants) a.lure = { x: s.x + (r() - 0.5) * 0.8, z: s.z + (r() - 0.5) * 0.8, until: s.until }
      }
      if (meaty.test(s.food) || s.food === 'scraps')
        for (const d of dogs) if (!d.off && !d.owner?.away && !chained(d) && hypot(d.x - s.x, d.z - s.z) < 35 && (!d.task || d.task.mode !== 'chase')) {
          task(d, [s.x + (r() - 0.5), s.z + (r() - 0.5)], 2.4, min(40, s.until - t), 'food', { food: s, near: 0.4 })
          if (d.owner) d.was = d.owner
          d.owner = null
        }
    } else if (e.kind === 'ball') {
      let best = null
      for (const d of dogs) if (freeDog(d) && d2(d) < 14 && (!best || d2(d) < d2(best))) best = d
      if (best) {
        task(best, [e.x + (e.vx || 0) * 0.8, e.z + (e.vz || 0) * 0.8], 3.6, 4, 'chase', { near: 0.5 })
        bark(best)
        note('ball')
      }
    } else if (e.kind === 'chase' && e.by !== 'animals') {
      // A hue and cry: dogs near by run after whoever is pursued, barking.
      for (const d of dogs) {
        if (!freeDog(d) || d2(d) > 16) continue
        const who = e.target && typeof e.target === 'object' && 'x' in e.target ? e.target : null
        task(d, who ? [who.x, who.z] : [e.x, e.z], 3.4, 5, 'chase', { follow: who, near: 1.2 })
        bark(d)
      }
    } else if (e.kind === 'fall') {
      let best = null
      for (const d of dogs) if (freeDog(d) && d2(d) < 12 && (!best || d2(d) < d2(best))) best = d
      if (best) task(best, [e.x + 0.6, e.z], 1.4, 5, 'sniff', { near: 0.5 })
    } else if (e.kind === 'fight' && e.by !== 'animals') {
      for (const d of dogs) if (!d.off && !d.owner?.away && d2(d) < 10 && r() < 0.6) bark(d)
    }
  }

  // Fights: two dogs at the same food snarl and circle, then one runs.
  function fights(t) {
    for (const s of spills) {
      if (t > s.until) continue
      const at = dogs.filter((d) => d.task?.food === s && hypot(d.x - s.x, d.z - s.z) < 1.6)
      if (at.length < 2 || s.fought) continue
      s.fought = true
      const [a, b] = at
      const mx = (a.x + b.x) / 2,
        mz = (a.z + b.z) / 2
      for (const [k, d] of [a, b].entries()) task(d, [mx, mz], 3, 2.6, 'fight', { ring: { x: mx, z: mz, k }, food: s })
      say({ kind: 'fight', x: mx, z: mz, r: 16, what: 'dogs' })
      say({ kind: 'noise', x: mx, z: mz, loud: 0.7, r: 22, what: 'dog fight' })
      emit('bark', { x: a.x, z: a.z })
      emit('bark', { x: b.x, z: b.z })
      s.loser = r() < 0.5 ? a : b
    }
  }

  // A stray that Will stands still by for a few seconds takes to him: it
  // follows him for a couple of minutes, keeps up when he rides, and barks
  // at anyone who pushes past him close.
  const master = { x: 0, z: 0, a: 0, speed: 0, away: false }
  let jostled = 0
  function strays(t, dt, will) {
    master.x = will.x
    master.z = will.z
    master.speed = will.speed || 0
    if (master.speed > 0.2 && will.vx !== undefined) master.a = atan2(will.vx, will.vz)
    for (const d of dogs.slice(0, 2)) {
      if (d.off) continue
      const dw = hypot(d.x - will.x, d.z - will.z)
      if (d.owner === master) {
        if (t > d.leaveAt || dw > 45) {
          d.owner = null
          d.card = d.wasCard || d.card
          d.goal = null
          note('dog leaves Will')
        }
        continue
      }
      const still = master.speed < 0.15 && dw < 3 && !d.owner && !(d.task && t < d.task.until)
      d.trust = still ? (d.trust || 0) + dt : max(0, (d.trust || 0) - dt * 0.5)
      if (d.trust > 4) {
        d.trust = 0
        d.owner = master
        d.wasCard = d.card
        d.card = 'follower'
        d.leaveAt = t + 120
        d.task = null
        bark(d, 0.2)
        note('dog follows Will')
      }
    }
    // Someone brushing past Will while a dog is with him.
    const own = dogs.find((d, i) => i < 2 && d.owner === master && !d.off)
    if (!own || t < jostled) return
    for (const s of people()) {
      if (s.away || (s.speed || 0) < 0.4 || hypot(s.x - will.x, s.z - will.z) > 0.75) continue
      jostled = t + 6
      task(own, [s.x, s.z], 2.6, 1.6, 'chase', { follow: s, near: 0.9 })
      bark(own)
      bark(own)
      note('dog barks at jostler')
      break
    }
  }

  function update(t, dt, will, hour) {
    for (const e of queue.splice(0)) handle(e, t)
    for (let i = noises.length - 1; i >= 0; i--) if (t > noises[i].until) noises.splice(i, 1)
    for (let i = spills.length - 1; i >= 0; i--) if (t > spills[i].until) spills.splice(i, 1)

    // Butchers throw out offal now and then, while Will is by to see it.
    if (hour < 2 && t > nextOffal) {
      nextOffal = t + 40 + r() * 60
      const flesh = map.flesh.filter((s) => hypot(s.x - will.x, s.z - will.z) < 45)
      const s = flesh[floor(r() * flesh.length)]
      if (s) {
        const x = s.x + sin(s.a + PI / 2) * 1.2,
          z = s.z + cos(s.a + PI / 2) * 1.2
        if (open(x, z)) say({ kind: 'spill', x, z, food: 'offal', until: t + 45, r: 30, what: 'offal' })
      }
    }

    // Dogs' tasks that follow something moving.
    for (const d of dogs) {
      const k = d.task
      if (!k || t > k.until) {
        if (k?.mode === 'food' || k?.mode === 'fight') {
          if (d.was) d.owner = d.was
          d.was = null
        }
        continue
      }
      if (k.follow) k.goal = [k.follow.x, k.follow.z]
      if (k.cat) {
        const c = k.cat
        // After the cat: below it once it is up, barking for a while.
        if (cats.onGround(c)) k.goal = [c.x, c.z]
        else {
          k.goal = [c.x + sin(c.a) * 0.8, c.z + cos(c.a) * 0.8]
          k.pace = 1.6
          if (!k.treed) {
            k.treed = true
            k.until = min(k.until, t + 4)
            if (c.state !== 'off') emit('mew', { x: c.x, z: c.z })
            note('cat treed')
          }
          if (t > (k.yap || 0)) {
            k.yap = t + 0.9 + r() * 0.6
            bark(d)
          }
        }
      }
      if (k.mode === 'fight' && k.ring) {
        // Circling, face to face.
        const a = t * 5 + k.ring.k * PI
        k.goal = [k.ring.x + sin(a) * 0.5, k.ring.z + cos(a) * 0.5]
        if (t > (k.yap || 0)) {
          k.yap = t + 0.5 + r() * 0.4
          bark(d)
        }
        if (t + dt >= k.until) {
          const s = k.food
          if (s.loser === d) {
            const a = atan2(d.x - s.x, d.z - s.z)
            task(d, [d.x + sin(a) * 10, d.z + cos(a) * 10], 3.4, 3, 'shy')
          } else task(d, [s.x, s.z], 1.5, max(0, s.until - t), 'food', { food: s, near: 0.4 })
        }
      }
      if (k.mode === 'food' && k.food) {
        // At the food: head down and eat until it is gone.
        if (hypot(d.x - k.food.x, d.z - k.food.z) < 0.9) d.mode = 'sniff'
        if (t > k.food.until) k.until = 0
      }
    }
    fights(t)

    // Dog and cat.
    for (const d of street) {
      if (!freeDog(d) || t < (d.calm || 0)) continue
      for (const c of cats.cats) {
        if (c.state === 'off' || c.fleeing) continue
        const low = cats.onGround(c) || (c.state === 'sit' && !c.ledge?.high)
        const reachCat = cats.onGround(c) ? 7 : 2.5
        if (!low || hypot(c.x - d.x, c.z - d.z) > reachCat) continue
        if (cats.bolt(c, d, ledgesNear(c), t)) {
          task(d, [c.x, c.z], 3.8, 7, 'chase', { cat: c, near: 0.5 })
          d.calm = t + 25
          bark(d)
          say({ kind: 'chase', x: d.x, z: d.z, target: 'cat', r: 15, what: 'a dog after a cat' })
          break
        }
      }
    }
    // The chained mastiff: up and at Will when he comes near the gate, and
    // quiet again, back by its post, once he has stepped away.
    const mastiff = dogs[2]
    if (!mastiff.off && mastiff.spot) {
      const [hx, hz] = mastiff.spot.at
      const dw = hypot(will.x - hx, will.z - hz)
      if (mastiff.roused && dw > 4.6) {
        mastiff.roused = false
        task(mastiff, [hx, hz], 0.8, 3, 'settle', { near: 0.95 })
        note('mastiff quiet')
      }
      if (dw < 3.8 && !(mastiff.task && mastiff.task.mode === 'guard' && t < mastiff.task.until)) {
        mastiff.roused = true
        const a = atan2(will.x - hx, will.z - hz)
        task(mastiff, [hx + sin(a) * 1.2, hz + cos(a) * 1.2], 3, 1.6, 'guard', { near: 0.3 })
        if (t > (mastiff.yap || 0)) {
          mastiff.yap = t + 0.7
          bark(mastiff)
        }
      }
    }
    strays(t, dt, will)
    // Barking at Will running close past.
    if ((will.speed || 0) > 2.6 && t > barkedAt + 5)
      for (const d of street)
        if (!d.off && hypot(d.x - will.x, d.z - will.z) < 4.5) {
          barkedAt = t
          bark(d)
          break
        }

    // Horses: a dog under the feet makes one shy.
    for (const [i, q] of traffic.teams.entries()) {
      if (q.hide || q.state === 'off' || t < (q.shyAt || 0) + 10) continue
      const fx = q.x + sin(q.a) * 0.6 * q.size,
        fz = q.z + cos(q.a) * 0.6 * q.size
      for (const d of dogs) {
        if (d.off || d.owner?.away || hypot(d.x - fx, d.z - fz) > 1.25) continue
        q.shyAt = t
        traffic.shy(i, (d.x - q.x) * cos(q.a) - (d.z - q.z) * sin(q.a) > 0 ? -1 : 1)
        note('shy:dog')
        break
      }
    }
    const sf = smith()
    if (sf) for (const d of dogs) if (!d.off && !d.owner?.away) sf.shy(d.x, d.z, 1.3)

    // Droves: dogs bark at them, the beasts bunch from strange dogs and a
    // sheep sometimes breaks away for the drover's dog to fetch.
    for (const [k, drove] of droves.entries()) {
      const o = drove.out
      if (!o) continue
      const own = dogs[4 + k]
      let nearest = Infinity
      for (const d of street) {
        if (d.off) continue
        for (const b of o.beasts) {
          const dist = hypot(b.x - d.x, b.z - d.z)
          nearest = min(nearest, dist)
          if (dist < 9 && freeDog(d) && t > (d.calm || 0)) {
            d.calm = t + 20
            const a = atan2(d.x - b.x, d.z - b.z)
            task(d, [b.x + sin(a) * 2.5, b.z + cos(a) * 2.5], 2.4, 3.5, 'task', { near: 0.6 })
            bark(d)
            note('bark:drove')
          }
        }
      }
      const want = nearest < 10 ? 0.5 : 1.25
      o.spread += (want - o.spread) * min(1, dt * 0.8)
      if (o.kind === 'sheep' && o.beasts.length > 3) {
        o.strayAt ??= t + 20 + r() * 30
        const stray = o.stray
        if (!stray && t > o.strayAt && o.v > 0.2 && hypot(will.x - drove.owner.x, will.z - drove.owner.z) < 60) {
          const b = o.beasts[1 + floor(r() * (o.beasts.length - 1))]
          const side = r() < 0.5 ? -1 : 1
          const ax = b.x + cos(b.a) * side * 4.5 + sin(b.a) * 1.5,
            az = b.z - sin(b.a) * side * 4.5 + cos(b.a) * 1.5
          if (open(ax, az)) {
            b.away = [ax, az]
            b.hurry = 2.2
            o.stray = { b, t, side }
            note('stray')
          }
          o.strayAt = t + 30 + r() * 40
        }
        if (stray) {
          const b = stray.b
          if (t > stray.t + 2 && own && !own.owner?.away && !(own.task && own.task.mode === 'fetch')) {
            task(own, b.away, 3.4, 10, 'fetch', { near: 0.4, beast: b, side: stray.side })
            bark(own)
          }
          if (own?.task?.mode === 'fetch') {
            // Round behind the stray, on its far side from the road.
            own.task.goal = [b.x + cos(b.a) * stray.side * 1.3, b.z - sin(b.a) * stray.side * 1.3]
            if (hypot(own.x - b.x, own.z - b.z) < 1.7) {
              b.away = null
              b.hurry = 2.8
              own.task.until = t + 0.5
              o.stray = null
              bark(own)
              note('fetched')
            }
          }
          if (t > stray.t + 14) {
            b.away = null
            o.stray = null
          }
        } else for (const b of o.beasts) if (b.hurry && b.hurry !== 1.6 && !b.away) b.hurry = max(1.6, b.hurry - dt * 0.3)
      }
    }

    // The spaniel keeps with a gentleman on horseback, or by the inn door
    // where his horse stands.
    const spaniel = dogs[3]
    if (!spaniel.off && !busy(spaniel)) {
      let master = null
      for (const q of traffic.teams)
        if (!q.hide && q.state !== 'off' && q.who === 'gentleman' && hypot(q.x - spaniel.x, q.z - spaniel.z) < 40) master = q.man_
      if (master !== spaniel.owner) spaniel.owner = master
    }

    // What the fowls flee: dogs on the move and loud noises.
    fear.length = 0
    for (const d of dogs) if (!d.off && !d.owner?.away && d.v > 0.4) fear.push({ x: d.x, z: d.z, reach: d.v > 2 ? 1.6 : 1 })
    for (const n of noises) fear.push(n)
  }

  return {
    log,
    heard,
    update,
    dogThreats: () => fear,
    // What dogs keep out of the way of: Will, runners and moving teams, as
    // src/creatures/index.js gives them.
    threats(will, crowd, teams) {
      const out = [{ x: will.x, z: will.z, reach: 1.1 + 0.6 * min(1, (will.speed || 0) / 2) }]
      for (const p of crowd) if (p.index && !p.away && (p.speed || 0) > 1.8) out.push({ x: p.x, z: p.z, reach: 1 })
      for (const b of teams) if (!b.hide && b.state !== 'off' && b.model) out.push({ x: b.x + sin(b.a) * 0.5, z: b.z + cos(b.a) * 0.5, a: b.a, reach: b.v > 0.1 ? 2.2 : 0.8 })
      return out
    },
    dispose: off,
  }
}
void abs
