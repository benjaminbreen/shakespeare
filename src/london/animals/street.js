// The animals of the surveyed streets around Will, while a town hosts the
// quarter. One pool of each kind is built in steps after the town attaches;
// as Will walks, the pool's members are given roads, doors, sills and yards
// near him, and taken back from those he has left behind.
//
//   teams    2 carts, 1 pack horse, 2 riders (src/creatures/traffic.js)
//   droves   two at most: one towards Smithfield, one from it
//   dogs     2 curs, a mastiff, a spaniel and the two drovers' dogs
//   cats     6, each with a sitting and a standing body
//   stock    12 hens, 8 geese, 8 pigs
//
// Everything here is in the axes of the place's sim.
import * as T from 'three'
import { prepareTraffic, course, quiet } from '../../creatures/traffic.js'
import { droves as makeDroves } from '../../creatures/drove.js'
import { preparePets } from '../../creatures/dogs.js'
import { livestockSteps } from '../../creatures/livestock.js'
import { warm } from '../../creatures/beasts.js'
import { blocked } from '../../world/solids.js'
import { rng } from '../../motion.js'
import { prepareCats } from './cats.js'
import { tether, track } from '../../creatures/tether.js'
import { prepareSmithfield, centre as smithCentre, rail } from './smithfield.js'
import { stables } from '../../creatures/mounts.js'
import { behaviour } from './behave.js'
import { cards } from './cards.js'
import * as country from '../../country/index.js'

const { hypot, min, max, floor, sin, cos, atan2, abs, PI } = Math

// How far around Will the streets are alive, and how far he must go before
// the roads are worked out again.
const reach = 115
const restep = 22
const far = 135
// Lighter bodies for the street pool than the market's.
const coarse = { horse: 3, beast: 3, dog: 3, cat: 3 }

export function streetAnimals(ctx, map, host) {
  const seed = (host.seed || 1) + (map.id === 'bank' ? 7717 : 0)
  const r = rng(seed * 59 + 7)
  r()
  const group = new T.Group()
  group.name = 'Street animals'
  host.root.add(group)
  const ground = map.ground
  const layout = () => host.layout?.() || []
  const free = (x, z) => !map.solid(x, z, 0.25) && !blocked(layout(), x, z, 0.25)
  const open = (x, z) => free(x, z)
  // The nearest open ground to (x, z): beside a dung heap or a pump rather
  // than on it. The street layers build their walls, heaps and stalls a
  // square at a time, so a spot is checked when an animal is sent to it.
  function clearOf(x, z, rad = 0.3) {
    if (!map.solid(x, z, rad)) return [x, z]
    for (let ring = 0.6; ring < 4; ring += 0.6)
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * PI * 2 + ring
        const px = x + sin(a) * ring,
          pz = z + cos(a) * ring
        if (!map.solid(px, pz, rad)) return [px, pz]
      }
    return null
  }
  // Sounds go to the town; barks and the like also go to stir (behave.js).
  let behave = null
  const effect = (name, s) => {
    host.effect?.(name, s)
    behave?.heard(name, s)
  }

  // ---- The pool, built a step a frame.
  let traffic = null,
    droveOut = null,
    droveBack = null,
    pets = null,
    cats = null,
    stock = null,
    smith = null,
    smithBuild = null
  const narrows = []
  const plan = {
    seed,
    ground,
    routes: [],
    narrows,
    standing: [],
    teams: { cart: 2, pack: 1, rider: 2 },
    coarse: coarse.horse,
    sidestep: 4,
    extra: () => extra,
  }
  const extra = []
  const teams = []
  let lastExtra = 0
  const dogKinds = ['cur', 'cur', 'mastiff', 'spaniel', 'cur', 'cur']
  const away = [1e5, 1e5]
  function* build() {
    // Bodies first, a strip at a time, so no one animal stalls a frame. A
    // drove makes its own when it sets out.
    for (const [k, c] of [
      ['dog-cur', coarse.dog],
      ['dog-mastiff', coarse.dog],
      ['dog-spaniel', coarse.dog],
      ['cat', coarse.cat],
      ['prowler', coarse.cat],
    ])
      yield* warm(k, c)
    traffic = yield* prepareTraffic(group, plan)
    yield
    const droveRoutes = map.droves.map((w) => ({ id: w.id, path: w.path, line: course(w.path), beasts: w.beasts, rate: [0, 0, 0], n: w.beasts === 'cattle' ? [3, 5] : [7, 11] }))
    yield
    droveOut = makeDroves(group, { seed: seed + 1, ground, routes: droveRoutes, coarse: coarse.beast, leave: 40, pass: true })
    droveBack = makeDroves(group, { seed: seed + 2, ground, routes: droveRoutes, coarse: coarse.beast, leave: 40, pass: true })
    yield
    pets = yield* preparePets(group, {
      seed,
      ground,
      coarse: coarse.dog,
      free,
      dogs: dogKinds.map((kind) => ({ at: away, r: 4, kind })),
      cats: [],
    })
    yield
    for (const d of pets.dogs) {
      d.off = true
      d.home = null
    }
    pets.dogs[4].owner = droveOut.owner
    pets.dogs[4].off = true
    pets.dogs[4].card = 'droverDog'
    pets.dogs[5].owner = droveBack.owner
    pets.dogs[5].off = true
    pets.dogs[5].card = 'droverDog'
    pets.dogs[2].card = 'mastiff'
    // The stones of a street are laid a little above its ground (city.js).
    pets.dogs[2].tether = tether(group, (x, z) => ground(x, z) + 0.052)
    pets.dogs[3].card = 'spaniel'
    cats = yield* prepareCats(group, { seed, n: 6, coarse: coarse.cat, ground, open })
    yield
    yield* warm('pig')
    stock = yield* livestockSteps(group, {
      seed,
      // On the surface of the way, which lies a little over the ground: small
      // feet would be under it.
      ground: (x, z) => ground(x, z) + 0.04,
      free: (x, z) => !map.solid(x, z, 0.2),
      flocks: [
        { kind: 'hen', n: 12, cock: 4, at: away, r: 1 },
        { kind: 'goose', n: 8, at: away, r: 1 },
        { kind: 'pig', n: 8, at: away, r: 1 },
      ],
    })
    for (const a of stock.animals) {
      a.off = true
      a.slack = 2.5
    }
    // The pool's attach would take over the sim's list of movers; keep the
    // list the town already has (the market's teams) and merge in update().
    const before = host.sim?.movers
    traffic.attach(host.sim, effect, layout)
    if (host.sim) host.sim.movers = before
    droveOut.attach(effect)
    droveBack.attach(effect)
    pets.attach(effect, layout)
    stock.attach(effect)
    country.heard(effect)
    behave = behaviour({ map, traffic, droves: [droveOut, droveBack], pets, cats, stock, smith: () => smith, emit: effect, ground, open, clock: () => host.sim?.clock || 0, people: () => host.sim?.people || [] })
  }
  const job = build()
  let ready = false

  // ---- Fitting the pool to where Will is.
  const lines = new Map()
  function lineOf(id, path) {
    let l = lines.get(id)
    if (!l) {
      if (lines.size > 160) lines.clear()
      l = course(path)
      lines.set(id, l)
    }
    return l
  }
  const standing = new Map()
  function standAt(key, make) {
    let s = standing.get(key)
    if (!s) standing.set(key, (s = make()))
    return s
  }
  let cx = Infinity,
    cz = Infinity,
    hourWas = -1,
    seeded = false
  // Roads, standing teams and narrows for the window around (x, z).
  function roadsFor(x, z, hour, jump) {
    const routes = []
    narrows.length = 0
    const near = quiet() ? [] : map.roadsNear(x, z, reach)
    const gates = map.innsNear(x, z, reach)
    const stops = [...gates, ...map.conduits, ...map.spotsOf('innyard'), ...map.spotsOf('market')]
    // The pool is small, so it is spent where Will can see it: the street he
    // is in and the next one carry most of the teams, the three after that
    // a few, and farther roads none.
    let rank = 0
    for (const road of near) {
      if (road.kind === 'none' || rank > 4) continue
      const w = map.window(road, x, z, reach)
      if (!w) continue
      const busy = rank < 2 ? 1 : 0.3
      rank++
      for (const dir of [1, -1]) {
        const path = dir > 0 ? w.path : w.path.slice().reverse()
        const id = road.i + ':' + w.a + ':' + w.b + ':' + dir
        const line = lineOf(id, path)
        // Carts stand to load at the quays, inn gates and market places by the way.
        const stands = []
        for (const s of stops) {
          const at = line.closest(s.x, s.z)
          const p = line.at(at)
          if (hypot(p.x - s.x, p.z - s.z) < road.width / 2 + 2 && at > 12 && at < line.length - 12) stands.push({ at, wait: [12, 30], chance: 0.35 })
        }
        if (/Thames Street|quay|Billingsgate|Wharf/.test(road.name)) stands.push({ at: line.length * (0.3 + 0.4 * r()), wait: [20, 45], chance: 0.6 })
        const lane = road.kind === 'pack'
        routes.push({
          id,
          path,
          line,
          kind: lane ? 'pack' : 'any',
          kinds: lane ? ['pack', 'rider'] : undefined,
          every: road.great ? [16, 40] : lane ? [90, 200] : [35, 90],
          rate: [busy, 0.35 * busy, 0],
          first: 1 + r() * (road.great ? 6 : 30),
          stands,
        })
      }
      // Two teams cannot pass in a lane under about two carts' width; in one
      // under a cart and a half wide there are no carts at all (kind 'pack').
      if (road.width < 4.6) narrows.push({ path: w.path, w: road.width })
    }
    traffic.setRoutes(routes)
    // Horses held at inn gates, a carrier's cart at some inns, and a pack
    // horse at a conduit, by day.
    const list = []
    for (const inn of [...gates, ...map.spotsOf('innyard')]) {
      if (hypot(inn.x - x, inn.z - z) > reach) continue
      const key = 'inn:' + inn.x.toFixed(1) + ':' + inn.z.toFixed(1)
      list.push(standAt(key, () => ({ kind: 'rider', at: [inn.x, inn.z], a: inn.a, hours: [0, 1], mounted: false, inn })))
      if ((floor(inn.x * 7 + inn.z * 3) & 1) === 0)
        list.push(standAt(key + ':cart', () => ({ kind: 'cart', at: [inn.x + sin(inn.a) * 6, inn.z + cos(inn.a) * 6], a: inn.a, hours: [0], carrier: true })))
    }
    // One tied at a rail in the hand-built streets while its rider is about
    // some business (clutter.js).
    for (const s of map.spotsOf('hitch')) {
      if (hypot(s.x - x, s.z - z) > reach) continue
      list.push(standAt('hitch:' + s.x.toFixed(1) + ':' + s.z.toFixed(1), () => ({ kind: 'rider', at: [s.x, s.z], a: s.a, hours: [0, 1], mounted: false, inn: true })))
    }
    // A hackney for hire at Smithfield's horse rail, between the two tied.
    if (map.id === 'city' && hypot(smithCentre[0] - x, smithCentre[1] - z) < reach) {
      const [rx, rz, RX, RZ] = rail
      // It stands along the rail, saddled and ready to go.
      const along = atan2(RX - rx, RZ - rz),
        across = along - PI / 2
      list.push(standAt('smith:hire', () => ({ kind: 'rider', at: [rx + (RX - rx) * 0.52 - sin(across) * 3.6, rz + (RZ - rz) * 0.52 - cos(across) * 3.6], a: along, hours: [0, 1], mounted: false, inn: true, hire: 'Smithfield' })))
    }
    for (const c of [...map.conduits, ...map.spotsOf('conduit')]) {
      if (hypot(c.x - x, c.z - z) > reach) continue
      const key = 'conduit:' + c.x.toFixed(1) + ':' + c.z.toFixed(1)
      const off = 2.2
      list.push(standAt(key, () => ({ kind: 'pack', at: [c.x + cos(c.a) * off, c.z - sin(c.a) * off], a: c.a, hours: [0], conduit: true })))
    }
    // No more than two stand at once, the nearest, so most of the pool
    // keeps moving; the horse at an inn gate comes first.
    const keep = list
      .filter((s) => {
        // A stall or heap may have been built on the spot since: stand
        // beside it, or not at all.
        if (free(s.at[0], s.at[1])) return true
        const at = clearOf(s.at[0], s.at[1], 0.6)
        if (at && free(...at)) s.at = at
        return !!at
      })
      .sort((a, b) => hypot(a.at[0] - x, a.at[1] - z) + (a.inn ? 0 : 40) - hypot(b.at[0] - x, b.at[1] - z) - (b.inn ? 0 : 40))
      .slice(0, 2)
    // A saddle horse waits at the inn gate even when every team is out:
    // the farthest rider out of Will's sight is taken off for it.
    for (const spot of keep) {
      if (spot.kind !== 'rider' || traffic.teams.some((q) => q.spot === spot && q.state !== 'off')) continue
      if (traffic.teams.some((q) => q.kind === 'rider' && q.state === 'off' && !q.build)) continue
      let far = -1,
        most = 45
      for (const [i, q] of traffic.teams.entries()) {
        if (q.kind !== 'rider' || q.state !== 'go') continue
        const d = hypot(q.x - x, q.z - z)
        if (d > most) {
          most = d
          far = i
        }
      }
      if (far >= 0) traffic.retire(far)
    }
    traffic.stand(quiet() ? [] : keep)
    if (jump) pending = { x, z, routes }
  }
  // Arriving from afar (or at the start), the street is already busy: put
  // free teams part way along the roads, out of Will's way. Done after the
  // pool's own update, which clears the street when the hour changes.
  let pending = null
  function fill(hour) {
    const { x, z, routes } = pending
    pending = null
    let n = hour === 0 ? 5 : hour === 1 ? 2 : 0
    if (n && routes.length) {
      const weights = routes.map((q) => (q.every[0] < 30 ? 4 : q.kinds ? 0.5 : 1.5))
      const total = weights.reduce((a, b) => a + b, 0)
      for (const [i, q] of traffic.teams.entries()) {
        if (q.state !== 'off' || q.build || n <= 0) continue
        n--
        for (let k = 0; k < 6; k++) {
          let w = r() * total,
            j = 0
          while (w > weights[j]) w -= weights[j++]
          const route = routes[min(j, routes.length - 1)]
          if (route.kind !== 'any' && route.kind !== q.kind && !route.kinds?.includes(q.kind)) continue
          const s = route.line.length * (0.15 + 0.7 * r())
          const p = route.line.at(s)
          if (hypot(p.x - x, p.z - z) < 14) continue
          if (traffic.teams.some((o) => o.state !== 'off' && hypot(o.x - p.x, o.z - p.z) < 9)) continue
          traffic.launch(i, traffic.route(route.id), s)
          break
        }
      }
    }
  }
  // Dogs, cats and stock: keep those still near, move the rest to places
  // near Will that are out of his way.
  function placeAnimals(x, z, t, will, instant, hour = 0) {
    const out = (px, pz) => instant || hypot(px - will.x, pz - will.z) > 32
    const gone = (px, pz) => hypot(px - will.x, pz - will.z) > far
    // Dogs: butchers' curs, a stray at a dung heap outside the walls, a
    // mastiff chained at an inn gate, a spaniel with a gentleman.
    const used = new Set(pets.dogs.map((d) => d.home).filter(Boolean))
    const pick = (list, test = () => true) => {
      let best = null,
        most = Infinity
      for (const s of list) {
        if (used.has(s) || !test(s)) continue
        const d = hypot(s.x - x, s.z - z)
        if (d < reach - 10 && d < most && out(s.x, s.z)) {
          most = d
          best = s
        }
      }
      return best
    }
    const flesh = [...map.flesh, ...map.spotsOf('market', 'flesh')]
    const dung = [...map.dung, ...map.spotsOf('laystall')]
    for (const [i, d] of pets.dogs.slice(0, 4).entries()) {
      if (d.home && !gone(d.x, d.z) && !d.off) continue
      if (d.home && !d.off && !out(d.x, d.z)) continue
      used.delete(d.home)
      // Inside the walls, by the plague orders, only a butcher's dog is
      // loose; outside, a cur may nose along the kennel of any lane.
      const kennel = () => {
        for (let k = 0; k < 8; k++) {
          const q = map.kennel(x, z, 40, reach - 15, r)
          if (q && !map.inside(q.x, q.z) && out(q.x, q.z)) return q
        }
        return null
      }
      const spot = i === 0 ? pick(flesh) || kennel() : i === 1 ? pick(dung) || pick(flesh) || kennel() : pick(map.innsNear(x, z, reach))
      d.home = spot
      if (!spot) {
        d.off = true
        continue
      }
      used.add(spot)
      d.off = false
      d.owner = null
      d.task = null
      d.card = i === 2 ? 'mastiff' : i === 3 ? 'spaniel' : spot.road && flesh.includes(spot) ? 'butcherDog' : 'stray'
      // A chained mastiff keeps to its chain's length by the gate.
      const back = i === 2 ? 1.2 : 0
      // The inn's saddle horse stands at the spot itself, so he is behind it.
      const behind = i === 2 ? 4.1 : 0
      const hx = spot.x - sin(spot.a + PI / 2) * back - sin(spot.a) * behind,
        hz = spot.z - cos(spot.a + PI / 2) * back - cos(spot.a) * behind
      // With room to go all round his stake, if there is any.
      const at = (i === 2 && (clearOf(hx, hz, 1.6) || clearOf(hx, hz, 1.1))) || clearOf(hx, hz)
      if (!at) {
        d.home = null
        d.off = true
        used.delete(spot)
        continue
      }
      d.spot = { at, r: i === 2 ? 1.3 : i === 3 ? 2 : 5, kind: dogKinds[i] }
      d.x = at[0]
      d.z = at[1]
      d.v = 0
      d.goal = null
      if (i === 2) {
        d.tether.set(...at, (px, pz) => !map.solid(px, pz, 0.15))
        const a = (max(0, d.tether.open.indexOf(true)) / 36) * 2 * PI
        d.x += sin(a) * track
        d.z += cos(a) * track
        d.a = a + PI / 2
      }
    }
    // The drovers' dogs go with their droves.
    for (const [k, drove] of [droveOut, droveBack].entries()) {
      const dog = pets.dogs[4 + k]
      if (!drove.out && !drove.coming && !dog.off && (gone(dog.x, dog.z) || out(dog.x, dog.z))) dog.off = true
    }
    // Walls, heaps and stalls built since an animal was put down: it steps
    // out beside them.
    for (const d of pets.dogs) {
      if (d.off || !map.solid(d.x, d.z, 0.1)) continue
      const at = clearOf(d.x, d.z, 0.25)
      if (at) [d.x, d.z] = at
      else d.off = true
      d.goal = null
    }
    for (const a of stock.animals) {
      if (a.off || !map.solid(a.x, a.z, 0.1)) continue
      const at = clearOf(a.x, a.z, 0.2)
      if (at) [a.x, a.z] = at
      else a.off = true
      a.goal = null
    }
    // Cats: on sills within sight, apart from each other.
    for (const c of cats.cats) {
      if (c.state !== 'off' && !gone(c.x, c.z)) continue
      if (c.state !== 'off' && !out(c.x, c.z)) continue
      if (c.state !== 'off' && c.state !== 'sit') continue
      const list = map.ledgesNear(x, z, 70)
      let best = null
      for (let k = 0; k < 12 && list.length; k++) {
        const l = list[floor(r() * list.length)]
        if (cats.taken.has(l) || !out(l.x, l.z) || hypot(l.x - will.x, l.z - will.z) < 12) continue
        if (cats.cats.some((o) => o !== c && o.state !== 'off' && hypot(o.x - l.x, o.z - l.z) < 10)) continue
        best = l
        break
      }
      cats.place(c, best, t)
    }
    // Hens, geese and pigs: flocks in yards outside the walls. Pigs are
    // kept out of the City within the walls (see notes/animals.md).
    const yards = map.yardsNear(x, z, reach - 20)
    const flocks = [
      ['hen', 0, 4],
      ['hen', 4, 4],
      ['hen', 8, 4],
      ['goose', 12, 4],
      ['goose', 16, 4],
      ['pig', 20, 3],
      ['pig', 23, 3],
      ['pig', 26, 2],
    ]
    const held = new Set()
    for (const [kind, from, n] of flocks) {
      const group = stock.animals.slice(from, from + n)
      const lead = group[0]
      // At night the fowl are shut in to roost and the pigs in their sties;
      // each flock goes in once Will is not looking on.
      if (hour === 2) {
        if (!lead.off && !instant && !out(lead.x, lead.z)) continue
        for (const a of group) {
          a.off = true
          a.yard = null
        }
        continue
      }
      if (lead.yard && !lead.off && !gone(lead.x, lead.z)) {
        held.add(lead.yard)
        continue
      }
      if (lead.yard && !lead.off && !out(lead.x, lead.z)) {
        held.add(lead.yard)
        continue
      }
      let yard = null
      for (const y of yards) {
        if (held.has(y) || !out(y.x, y.z) || (kind === 'pig' && !y.lane) || (y.only && y.only !== kind)) continue
        if (stock.animals.some((a) => !a.off && a.yard === y)) continue
        yard = y
        break
      }
      for (const a of group) {
        a.yard = yard
        a.off = !yard
        if (!yard) continue
        a.area = yard.area
        for (let k = 0; k < 8; k++) {
          a.x = yard.area[0] + r() * (yard.area[1] - yard.area[0])
          a.z = yard.area[2] + r() * (yard.area[3] - yard.area[2])
          if (!map.solid(a.x, a.z, 0.2)) break
        }
        if (map.solid(a.x, a.z, 0.2)) a.off = true
        a.goal = null
        a.mode = 'feed'
      }
      if (yard) held.add(yard)
    }
  }
  // Droves: one out towards Smithfield, one from it, by day, on a way that
  // passes near Will. They set out far enough back to come into view.
  let droveNext = [8, 40]
  function sendDroves(t, will, hour) {
    if (quiet()) return
    for (const [k, drove] of [droveOut, droveBack].entries()) {
      if (drove.out) {
        const o = drove.out
        const nearest = min(...o.beasts.map((b) => hypot(b.x - will.x, b.z - will.z)), hypot(drove.owner.x - will.x, drove.owner.z - will.z))
        if (nearest > far) drove.end()
        continue
      }
      if (hour === 2 || t < droveNext[k] || drove.coming) continue
      droveNext[k] = t + (hour === 0 ? 50 : 180) + r() * 120
      const ways = map.droves
        .map((w, i) => ({ w, i }))
        .filter(({ w }) => (k === 0 ? w.to === 'smithfield' || w.to === 'bridge' : w.to !== 'smithfield' && w.to !== 'bridge'))
      const options = []
      for (const { w, i } of ways) {
        // The point of the way nearest Will, and a start well behind it.
        let best = Infinity,
          s = 0,
          run = 0
        for (let j = 0; j < w.path.length; j++) {
          if (j) run += hypot(w.path[j][0] - w.path[j - 1][0], w.path[j][1] - w.path[j - 1][1])
          const d = hypot(w.path[j][0] - will.x, w.path[j][1] - will.z)
          if (d < best) {
            best = d
            s = run
          }
        }
        if (best > 70) continue
        const start = max(0, s - 70 - r() * 25)
        const p = drove.out === null ? null : null
        void p
        options.push({ i, start, w })
      }
      if (!options.length) continue
      const o = options[floor(r() * options.length)]
      const kind = r() < 0.75 ? o.w.beasts : o.w.beasts === 'sheep' ? 'cattle' : 'sheep'
      // Made over the next steps, so the frame is not held (see drove.js).
      const way = drove.start(o.i, o.start, kind)
      // The drover's dog starts at his heel, not where it was last.
      const dog = pets.dogs[4 + k]
      const p = way.line.at(o.start)
      dog.x = p.x - sin(p.a) * 1.5
      dog.z = p.z - cos(p.a) * 1.5
      dog.task = null
      dog.off = false
    }
  }

  // ---- Horses Will may hire (src/creatures/mounts.js): the saddle horses
  // standing at inn gates and Smithfield's rail, and any he has left.
  const hired = new Set()
  const hireable = (q) => q.kind === 'rider' && q.saddle && !q.hide && ((q.state === 'parked' && !q.spot?.mounted) || q.state === 'left')
  // Distance from a point to a horse's body, nose to tail.
  function toBody(q, x, z) {
    const dx = x - q.x,
      dz = z - q.z
    const along = dx * sin(q.a) + dz * cos(q.a),
      across = dx * cos(q.a) - dz * sin(q.a)
    const front = q.model.nose * q.size,
      back = 1.0 * q.size
    const over = along > front ? along - front : along < -back ? -back - along : 0
    return hypot(over, max(0, abs(across) - 0.3 * q.size))
  }
  function steedOf(i, q) {
    const own = q.boxes
    const h = {
      gone: false,
      get alive() {
        return !h.gone && q.state === 'ridden'
      },
      get x() {
        return q.x
      },
      get z() {
        return q.z
      },
      get a() {
        return q.a
      },
      size: q.size,
      nose: q.model.nose * q.size,
      tail: 1.0 * q.size,
      width: 0.32 * q.size,
      ride: (x, z, a, v) => traffic.ride(i, x, z, a, v),
      seat: (out) => traffic.seat(i, out),
      get startled() {
        return !!q.shy && (host.sim?.clock ?? 0) < q.shy.until
      },
      shy() {
        traffic.shy(i, r() < 0.5 ? -1 : 1, 1.2)
      },
      ahead(d, side, people = true) {
        const nx = q.x + sin(q.a) * h.nose,
          nz = q.z + cos(q.a) * h.nose
        let best = Infinity
        const test = (x, z, w) => {
          const dx = x - nx,
            dz = z - nz
          const along = dx * sin(q.a) + dz * cos(q.a)
          if (along < -0.3 || along > d) return
          const across = dx * cos(q.a) - dz * sin(q.a)
          if (abs(across) > side + w) return
          best = min(best, max(0, along - w))
        }
        if (people) {
          for (const p of host.sim?.people || []) if (!p.away) test(p.x, p.z, 0.25)
        } else for (const m of mine) if (!own.includes(m)) test(m.x, m.z, min(m.w, m.l))
        return best
      },
      leave() {
        if (h.gone || q.state !== 'ridden') return
        traffic.leave(i)
        hired.delete(h)
      },
    }
    return h
  }
  const stable = {
    near(x, z, within) {
      if (!ready) return null
      let best = null
      for (const [i, q] of traffic.teams.entries()) {
        if (!hireable(q)) continue
        const d = toBody(q, x, z)
        if (d > within || (best && d >= best.d)) continue
        const label = q.state === 'left' ? 'Mount the horse' : 'Hire the horse'
        const name = q.spot?.inn?.name || ''
        const where = q.spot?.hire || (/^the /i.test(name) ? name : 'an inn gate')
        best = {
          x: q.x,
          z: q.z,
          a: q.a,
          d,
          label,
          where,
          hire() {
            traffic.hire(i)
            const h = steedOf(i, q)
            hired.add(h)
            return h
          },
        }
      }
      return best
    },
  }
  stables.add(stable)

  let last = 0,
    cost = 0
  const mine = []
  let prev = null
  return {
    get ready() {
      return ready
    },
    group,
    // For the checks: every animal now shown, and those standing on solid
    // ground (in a wall or a house).
    audit() {
      const shown = []
      const add = (kind, x, z) => shown.push({ kind, x: +x.toFixed(2), z: +z.toFixed(2), solid: map.solid(x, z, 0.02) })
      for (const q of traffic.teams) if (q.state !== 'off') add('team ' + q.kind, q.x, q.z)
      for (const d of [droveOut, droveBack]) if (d.out) for (const b of d.out.beasts) add('drove ' + d.out.kind, b.x, b.z)
      for (const d of pets.dogs) if (!d.off) add('dog', d.x, d.z)
      for (const c of cats.cats) if (cats.onGround(c)) add('cat', c.x, c.z)
      for (const a of stock.animals) if (!a.off) add(a.kind, a.x, a.z)
      return shown
    },
    get map() {
      return map
    },
    get parts() {
      return { traffic, droveOut, droveBack, pets, cats, stock, smith }
    },
    update() {
      const began = performance.now()
      this.step()
      cost = cost * 0.95 + (performance.now() - began) * 0.05
    },
    step() {
      const t = host.sim?.clock ?? 0
      const will = host.will
      if (!will) return
      if (!ready) {
        // A step of the build each frame.
        const s = performance.now()
        while (performance.now() - s < 3) {
          if (job.next().done) {
            ready = true
            break
          }
        }
        if (!ready) return
        last = t
      }
      let dt = t - last
      last = t
      if (dt <= 0) return
      dt = min(dt, 0.1)
      const hour = host.hour?.() ?? 0
      // Work out the roads again when Will has walked on or the hour turns.
      const moved = hypot(will.x - cx, will.z - cz)
      if (moved > restep || hour !== hourWas) {
        const jump = moved > 60
        const hourBefore = hourWas
        cx = will.x
        cz = will.z
        hourWas = hour
        roadsFor(cx, cz, hour, jump || !seeded || hour !== hourBefore)
        seeded = true
        placeAnimals(cx, cz, t, will, jump, hour)
      } else if (floor(t) !== floor(t - dt)) placeAnimals(cx, cz, t, will, false, hour)
      // Teams far behind Will are taken off the street, and so is one held
      // fast for long where Will is not watching.
      for (const [i, q] of traffic.teams.entries()) {
        if (q.state === 'off' || q.state === 'ridden') continue
        const dw = hypot(q.x - will.x, q.z - will.z)
        // A hired horse left far behind is led back to its inn.
        if (q.state === 'left' && dw > 70) {
          traffic.retire(i)
          continue
        }
        q.stuck = q.state === 'go' && q.v < 0.02 && q.why ? (q.stuck || 0) + dt : 0
        if (dw > far || (q.stuck > 25 && dw > 35)) {
          q.stuck = 0
          traffic.retire(i)
        }
      }
      sendDroves(t, will, hour)
      // Smithfield's stock, made as Will comes near and put away after.
      if (map.id === 'city') {
        const ds = hypot(will.x - smithCentre[0], will.z - smithCentre[1])
        if (!smith && ds < 230) {
          smithBuild ??= prepareSmithfield(group, { seed, ground })
          const s = performance.now()
          while (performance.now() - s < 3) {
            const step = smithBuild.next()
            if (step.done) {
              smith = step.value
              smith.attach(effect)
              smithBuild = null
              break
            }
          }
        } else if (smith && ds > 320) {
          smith.dispose()
          smith = null
        } else if (!smith && smithBuild && ds > 320) {
          smithBuild.return()
          smithBuild = null
        }
      }
      // Who moves first: stock and droves, then the teams that stop for them.
      const crowd = host.sim?.people || []
      // traffic.movers ends with last frame's extra boxes (stock and droves);
      // only the teams' own boxes are wanted here.
      teams.length = 0
      for (let i = 0; i < traffic.movers.length - lastExtra; i++) teams.push(traffic.movers[i])
      smith?.update(t, dt, will, hour)
      const dogs = behave.dogThreats()
      stock.update(t, dt, will, crowd, teams, dogs)
      droveOut.update(t, dt, will, crowd, teams, hour)
      droveBack.update(t, dt, will, crowd, teams, hour)
      extra.length = 0
      for (const m of stock.movers) extra.push(m)
      for (const m of droveOut.movers) extra.push(m)
      for (const m of droveBack.movers) extra.push(m)
      if (smith) for (const m of smith.movers) extra.push(m)
      traffic.update(t, dt, will, crowd, null, hour)
      lastExtra = extra.length
      if (pending) fill(hour)
      const threats = behave.threats(will, crowd, traffic.teams)
      pets.update(t, dt, will, threats)
      const kept = pets.dogs[2]
      kept.tether.root.visible = !kept.off && !!kept.spot && hypot(kept.x - will.x, kept.z - will.z) < 45
      // A close look has a finer dog on the end of it (src/ideas/stages/beasts.js).
      if (!kept.shown) kept.tether.step(dt, kept.m)
      cats.update(t, dt, will, hour, (c) => map.ledgesNear(c.x, c.z, 18))
      behave.update(t, dt, will, hour)
      // The sim keeps people out of the teams and beasts, alongside the
      // market's own (src/cheap/market.js), whose list it may already hold.
      const sim = host.sim
      if (sim) {
        if (sim.movers !== mine) {
          if (sim.movers !== traffic.movers) prev = sim.movers || null
          sim.movers = mine
        }
        mine.length = 0
        if (prev) for (const m of prev) mine.push(m)
        for (const m of traffic.movers) mine.push(m)
        for (const m of country.bodies()) mine.push(m)
      }
    },
    things(out) {
      if (!ready) return
      out.push(...traffic.things(cards), ...droveOut.things(cards), ...droveBack.things(cards), ...pets.things(cards), ...cats.things(cards.cat), ...stock.things(cards))
      if (smith) out.push(...smith.things(cards))
      // The horses standing at inns and conduits have their own cards.
      for (const q of traffic.teams) {
        if (q.state !== 'parked' || q.hide) continue
        const card = q.spot?.hire || (q.spot?.inn && !q.spot.mounted) ? cards.hackney : q.spot?.inn ? cards.innHorse : q.spot?.carrier ? cards.carrier : q.spot?.conduit ? cards.conduitHorse : null
        if (!card) continue
        const item = out.findLast((o) => o.x === q.x + sin(q.a) * 0.2 * q.size && o.z === q.z + cos(q.a) * 0.2 * q.size)
        if (item) item.thing = card
      }
    },
    // Whether a large animal stands at (x, z), in the place's axes. The
    // horse Will is riding does not count: he and it are one body.
    blocked(x, z, rad) {
      for (const m of mine) {
        if (m.l < 0.5 || m.ridden) continue
        const dx = x - m.x,
          dz = z - m.z
        const u = dx * cos(m.a) - dz * sin(m.a),
          v = dx * sin(m.a) + dz * cos(m.a)
        if (Math.abs(u) < m.w + rad && Math.abs(v) < m.l + rad) return true
      }
      return false
    },
    debug() {
      if (!ready) return { ready }
      const will = host.will
      const near = (list) => list.filter((o) => hypot(o.x - will.x, o.z - will.z) < 120).length
      return {
        ready,
        ms: +cost.toFixed(3),
        will: [+will.x.toFixed(1), +will.z.toFixed(1)],
        roads: map.roadsNear(will.x, will.z, reach).map((q) => q.name).slice(0, 8),
        teams: traffic.debug().filter((q) => q.state !== 'off'),
        droves: [droveOut, droveBack].map((d) => (d.out ? { kind: d.out.kind, n: d.out.beasts.length, route: d.out.route.id, why: d.out.why, v: +d.out.v.toFixed(2), a: +d.owner.a.toFixed(2), x: +d.owner.x.toFixed(1), z: +d.owner.z.toFixed(1) } : null)),
        dogs: pets.dogs.filter((d) => !d.off && !d.owner?.away).map((d) => ({ kind: d.m.breed, card: d.card, mode: d.mode, x: +d.x.toFixed(1), z: +d.z.toFixed(1) })),
        cats: cats.cats.filter((c) => c.state !== "off").map((c) => ({ state: c.state, high: !!c.ledge?.high, a: +c.a.toFixed(2), x: +c.x.toFixed(1), y: +c.y.toFixed(2), z: +c.z.toFixed(2) })),
        stock: stock.animals.filter((a) => !a.off).map((a) => ({ kind: a.kind, x: +a.x.toFixed(1), z: +a.z.toFixed(1) })),
        smith: smith ? { sheep: smith.flock.filter((b) => b.kind === 'sheep').length, cattle: smith.flock.filter((b) => b.kind === 'cattle').length, horses: smith.horses.length, visible: smith.group.visible } : null,
        routes: traffic.routeCount?.() ?? null,
        near: { teams: near(traffic.teams.filter((q) => q.state !== 'off')), dogs: near(pets.dogs.filter((d) => !d.off && !d.owner?.away)), cats: near(cats.cats.filter((c) => c.state !== 'off')), stock: near(stock.animals.filter((a) => !a.off)) },
        events: behave.log.slice(-12),
      }
    },
    dispose() {
      stables.delete(stable)
      for (const h of hired) h.gone = true
      job.return?.()
      smithBuild?.return()
      if (host.sim && host.sim.movers === mine) host.sim.movers = prev || []
      traffic?.dispose()
      droveOut?.dispose()
      droveBack?.dispose()
      pets?.dogs[2].tether?.dispose()
      pets?.dispose()
      cats?.dispose()
      stock?.dispose()
      smith?.dispose()
      group.removeFromParent()
    },
  }
}
