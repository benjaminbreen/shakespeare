// The people of the surveyed streets, on the place's own town engine
// (src/town/). See layers.js for what a layer may do.
//
// Nobody here is kept for the whole City. The people within about ninety
// metres of Will are guests of the place's town (population.js `admit`):
// they come into being out of his sight, at a door, round a corner or far
// down a street, and are put away again behind him. Each is made from a
// fixed seed, their door or their pitch, so the same cooper stands at the
// same door on every visit and remembers Will.
//
// folk/posts.js says where people stand, folk/kinds.js who they are,
// folk/paths.js how walkers find their way, folk/rules.js what happens
// when they meet, and src/london/notes/townsfolk.md why.
import * as T from 'three'
import { resident, forWork } from '../town/folk.js'
import { nearest } from '../town/road.js'
import { follow } from '../town/crowd/company.js'
import { crowds, streetsOf } from './folk/crowds.js'
import { streetMemories } from '../town/memory.js'
import { save } from '../world/save.js'
import { names, street as book } from '../places/commons.js'
import { stir } from './stir.js'
import { streetGraph, measured, along, progress } from './folk/paths.js'
import { posts as survey, hash, unit } from './folk/posts.js'
import { kinds, shops, stalls, standing, walkersFor } from './folk/kinds.js'
import { groundAreas, groundPosts, inBox, onRange } from './folk/grounds.js'
import { rules } from './folk/rules.js'
import { seat, holds, dressOf, recordNote, invented } from './folk/recorded.js'
import { hornLantern } from './horn-lantern.js'
import { rng } from '../motion.js'

const { sin, cos, hypot, atan2, floor, min, max, PI } = Math
// How many may be guests at once, besides those of the crowd who are near
// Will (src/town/crowd/throng.js), and how far from him they are kept.
export const budget = { people: 28, range: 90 }
const remember = streetMemories(save)
const pick = (list, u) => list[floor(u * list.length) % list.length]

// The game's weather and camera, read in the browser only.
let sky = null
if (typeof window !== 'undefined' && !globalThis.process?.versions?.node)
  import('../game/session.js').then((m) => (sky = m.G)).catch(() => {})

// `options.fenced` stands in for the quarter's own solids in tests.
export function townsfolk(given, options = {}) {
  const bank = given.id === 'bank'
  // Bankside's town runs in the City's numbers (its folk are placed with
  // toWorld in src/places/bankside-folk.js), and so does Southwark's survey.
  // The hook's toPlace for the bank turns points into Bankside's own
  // numbers instead, which puts everyone some 400 m from where Will walks.
  // Here the two share axes, so the points pass unchanged.
  const same = (x, z) => [x, z]
  const context = bank ? { ...given, toPlace: same, fromPlace: same, turn: 0, lift: 0 } : given
  const { id, plan, solid, toPlace, fromPlace } = context
  const core = bank ? null : given.heart
  const wardrobe = bank ? 'bank' : null
  // What stands on the ground beyond the plan: the grounds' walls, banks and
  // stalls, the yards' walls, the carts. The quarter's `fenced` (city.js),
  // read once the page has it, in the quarter's axes.
  let fenced = options.fenced || null
  if (!fenced && typeof window !== 'undefined' && !globalThis.process?.versions?.node)
    import('./city.js').then((m) => {
      const q = () => m.quarterOf(id)
      fenced = (x, z, r) => !!q()?.fenced(x, z, r)
    }).catch(() => {})
  // Ground off the streets that may be stood on, and the market trestles,
  // in 16 m bins.
  const areaBins = new Map()
  const binKey = (x, z) => floor(x / 16) * 8192 + floor(z / 16)
  function inArea(x, z, r) {
    const row = areaBins.get(binKey(x, z))
    if (!row) return false
    for (const c of row) if (c.box ? inBox(c.box, x, z, r) : false) return false
    for (const c of row) if (!c.box && hypot(x - c.x, z - c.z) < c.r - r) return true
    return false
  }
  function onTrestle(x, z, r) {
    const row = areaBins.get(binKey(x, z))
    if (!row) return false
    for (const c of row) if (c.box && inBox(c.box, x, z, r)) return true
    return false
  }
  let made = null
  // The streets as a graph and the posts, made on first use: the survey is
  // large and a quarter may be built without anyone going there.
  function prepare() {
    if (made) return made
    const graph = streetGraph(plan.roads, toPlace)
    // Corners that cannot be stood on are no use as goals.
    graph.parts = new Map()
    let part = 0
    for (const n of graph.nodes) {
      if (graph.parts.has(n.id)) continue
      const stack = [n]
      graph.parts.set(n.id, part)
      while (stack.length) {
        const m = stack.pop()
        for (const l of m.links)
          if (!graph.parts.has(l.to.id)) {
            graph.parts.set(l.to.id, part)
            stack.push(l.to)
          }
      }
      part++
    }
    const list = survey(context, graph)
    // The grounds' places and who works there (folk/grounds.js).
    const spots = (context.spots || []).map((sp) => {
      const [x, z] = toPlace(sp.x, sp.z)
      return { ...sp, x, z, a: (sp.a || 0) + (context.turn || 0) }
    })
    const bin = (c, R) => {
      for (let i = floor((c.x - R) / 16); i <= floor((c.x + R) / 16); i++)
        for (let j = floor((c.z - R) / 16); j <= floor((c.z + R) / 16); j++) {
          const k = i * 8192 + j
          if (!areaBins.has(k)) areaBins.set(k, [])
          areaBins.get(k).push(c)
        }
    }
    for (const c of groundAreas(spots, graph)) bin(c, c.r)
    const start = list.length
    const ground = groundPosts(spots, graph, (p) => {
      p.id = id + '/' + p.key
      list.push(p)
      return p
    }, bank ? 'bank' : 'city')
    for (const p of ground.stalls) bin({ box: p.box }, 2)
    list.conduits = [...(list.conduits || []), ...ground.pumps.filter((q) => q.node)]
    // A post that falls on a house front moves out into the street.
    for (let i = 0; i < start; i++) {
      const p = list[i]
      for (let k = 0; k < 6 && !open(p.x, p.z, 0.3); k++) {
        p.x += sin(p.a) * 0.3
        p.z += cos(p.a) * 0.3
      }
      p.ok = open(p.x, p.z, 0.3)
    }
    // A post on open ground that is not clear moves a little until it is.
    for (let i = start; i < list.length; i++) {
      const p = list[i]
      if (!open(p.x, p.z, 0.3)) {
        const q = road.outside({ x: p.x, z: p.z }, 0.3)
        if (q && hypot(q.x - p.x, q.z - p.z) < 2.5) {
          p.x = q.x
          p.z = q.z
        }
      }
      p.ok = open(p.x, p.z, 0.3)
      p.ground = true
    }
    const bins = new Map()
    const key = (x, z) => floor(x / 30) * 4096 + floor(z / 30)
    for (const p of list) {
      if (!p.ok) continue
      const k = key(p.x, p.z)
      if (!bins.has(k)) bins.set(k, [])
      bins.get(k).push(p)
    }
    function near(x, z, r, out = []) {
      out.length = 0
      for (let i = floor((x - r) / 30); i <= floor((x + r) / 30); i++)
        for (let j = floor((z - r) / 30); j <= floor((z + r) / 30); j++)
          for (const p of bins.get(i * 4096 + j) || []) if (hypot(p.x - x, p.z - z) < r) out.push(p)
      return out
    }
    made = { graph, posts: list, near, ground, doors: list.filter((p) => p.type === 'shop' || p.type === 'house') }
    made.recorded = seat(made.doors, bank ? 'bank' : 'city')
    return made
  }

  // The streets of the whole place, those built by hand as well as the
  // surveyed ones. Where the survey has none, the place's own rule says
  // where a guest may stand.
  const streets = streetsOf(id)
  const open = (x, z, r = 0.3) => surveyed(x, z, r) || (streets.busy(x, z) > 0 && !!host?.town.stands?.(x, z, r))
  // Where a guest may stand, in the place's axes: on a surveyed street,
  // clear of the houses and of anything solid.
  const here = { x: 0, z: 0 }
  function surveyed(x, z, r) {
    const [u, v] = fromPlace(x, z)
    if (solid(u, v, r)) return false
    if (core?.street(u, v, 0)) {
      // The market and the other streets built by hand (heart.js). Nobody of
      // the surveyed streets lives there, but an errand may lead through.
      if (core.obstruction(u, v, r)) return false
    } else if (!plan.street(u, v, r + 2)) {
      // Off the street only on the grounds' places, and clear of what
      // stands on them.
      if (!inArea(x, z, r) || fenced?.(u, v, r)) return false
    } else if (areaBins.has(binKey(x, z)) && (onTrestle(x, z, r) || fenced?.(u, v, r))) return false
    // The place's own boxes too: the market's stalls, Bankside's walls.
    here.x = x
    here.z = z
    return !host || host.world.road.clear(here, r)
  }
  // The road the engine steers guests by (src/town/road.js): straight on
  // to each goal, with detour.js finding a way round anything in it.
  const clear = (p, r = 0.3) => open(p.x, p.z, r)
  const road = {
    clear,
    line(a, b, r = 0.3) {
      const d = hypot(b.x - a.x, b.z - a.z)
      const n = min(60, Math.ceil(d / 0.6))
      for (let i = 1; i <= n; i++) if (!open(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n, r)) return false
      return true
    },
    next: (_, q) => q,
    outside: nearest(clear),
  }
  // A point to walk to on the way to a far goal: the goal itself when the
  // way is straight and clear, else the next stretch of a path along the
  // streets. The path is kept on `way` and found again when the goal moves.
  function toward(s, goal, way, t) {
    // Pushed off the open ground by the crowd: back onto it first.
    if (!open(s.x, s.z, 0.2)) {
      if (!way.back || t - way.backAt > 1) {
        // Towards the middle of the nearest street, a stride or two.
        const n = prepare().graph.nearest(s.x, s.z, 12)
        const d = n ? hypot(n.x - s.x, n.z - s.z) : 0
        way.back = d > 0.1 ? { x: s.x + ((n.x - s.x) * min(d, 2)) / d, z: s.z + ((n.z - s.z) * min(d, 2)) / d } : null
        way.backAt = t
      }
      if (way.back) return way.back
    }
    // No nearer for four seconds: aim beside the goal and find a new way.
    const gap = hypot(goal.x - s.x, goal.z - s.z)
    if (way.best === undefined || gap < way.best - 0.5) {
      way.best = gap
      way.since = t
    } else if (t - way.since > 4 && gap > 1.5) {
      way.since = t
      way.best = gap
      way.path = null
      way.checked = undefined
      way.aside = road.outside({ x: goal.x + (random() - 0.5) * 3, z: goal.z + (random() - 0.5) * 3 }, 0.4)
    }
    if (way.aside && gap > 2.5) goal = way.aside
    if (way.checked === undefined || t - way.checked > 0.5) {
      way.checked = t
      way.straight = hypot(goal.x - s.x, goal.z - s.z) < 2.5 || road.line(s, goal, 0.25)
    }
    if (way.straight) return goal
    const { graph } = prepare()
    if (!way.path || hypot(goal.x - way.gx, goal.z - way.gz) > 4 || (t - way.found > 1.5 && way.u < 1)) {
      way.found = t
      way.gx = goal.x
      way.gz = goal.z
      const a = graph.nearest(s.x, s.z, 25),
        b = graph.nearest(goal.x, goal.z, 25)
      // `way.find` may give the points of a longer way than these streets.
      const points = way.find ? way.find(s, goal) : a && b && graph.parts.get(a.id) === graph.parts.get(b.id) && graph.path(a, b)
      way.path = points ? measured([{ x: s.x, z: s.z, width: 4 }, ...points, { x: goal.x, z: goal.z, width: 4 }]) : null
      way.u = 0
      way.point ??= { x: 0, z: 0 }
    }
    if (!way.path) return goal
    way.u = progress(way.path, way.u, s.x, s.z)
    along(way.path, min(way.path.length, way.u + 3), 0, way.point)
    return way.point
  }
  // Whether a straight look from a to b passes no house.
  function sight(a, b, step = 3) {
    const d = hypot(b.x - a.x, b.z - a.z)
    const n = min(30, Math.ceil(d / step))
    for (let i = 1; i < n; i++) {
      const [u, v] = fromPlace(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n)
      if (solid(u, v, 0) || core?.obstruction(u, v, 0)) return false
    }
    return true
  }

  // The layer's own random numbers, from the game's seed when attached.
  let random = Math.random
  let host = null,
    zone = null,
    keep = () => {}
  const live = new Map() // id → person
  let hour = 0,
    nextCast = 0,
    nextLook = 0,
    lastClock = 0
  const scratch = []
  let law = null
  // Will has just come (a warp, a new game, a door): the street is made
  // as it stands, with no need to keep out of his sight.
  let fresh = true,
    lastX = 0,
    lastZ = 0

  // The way Will is looking, as a unit vector in place axes.
  const ahead = { x: 0, z: 1 }
  function look() {
    const will = host.will
    if (sky && Number.isFinite(sky.yaw)) {
      ahead.x = sin(sky.yaw)
      ahead.z = -cos(sky.yaw)
    } else {
      ahead.x = sin(will.angle)
      ahead.z = cos(will.angle)
    }
  }
  const raining = () => (host?.weather ? host.weather() === 2 : sky?.weather === 2)
  // Out of Will's sight: far off, behind him, or round a corner.
  function unseen(x, z) {
    const will = host.will
    const dx = x - will.x,
      dz = z - will.z,
      d = hypot(dx, dz)
    if (d > 72) return true
    if (d < 9) return false
    if ((dx * ahead.x + dz * ahead.z) / d < -0.15) return true
    return d > 22 && !sight(will, { x, z })
  }

  // A guest's name, unique among the guests of this place now.
  function nameFor(seed, female) {
    // Names as the will registers of these years have them (folk/recorded.js).
    const name = invented(seed, female, (n) => !!zone.named[n])
    if (name) return name
    const first = female ? names.female : names.male
    for (let k = 0; k < 8; k++) {
      const name = pick(first, unit(seed, 51 + k)) + ' ' + pick(book.surnames, unit(seed, 61 + k))
      if (!zone.named[name]) return name
    }
    return 'Goodman ' + (seed % 997)
  }
  // A cast row (src/town/README.md) for a guest.
  function row({ key, seed, kind, shop, x, z, a, stops, extra = {} }) {
    const k = kinds[kind]
    const trade = shop ? shops[shop] : null
    const plain = !trade || shop === 'shop'
    // A market stall's keeper is dressed and speaks for the goods.
    const stall = extra.post?.type === 'stall' ? stalls[extra.post.goods] : null
    let title =
      stall ? stall.title
      : trade && kind === 'master' ? trade.title
      : kind === 'apprentice' && !plain ? trade.boy || 'Apprentice to a ' + trade.title.toLowerCase()
      : kind === 'journeyman' && !plain ? trade.man || 'Journeyman ' + trade.title.toLowerCase()
      : k.title
    // A recorded householder keeps this door (folk/recorded.js): the name
    // and style are the record's, and all else is made as for anyone.
    const holder = holds(extra.post, kind)
    const held = holder && !zone.named[holder.name] ? holder : null
    const own = held ? dressOf(held) : null
    const dress = own?.dress || (stall ? stall.dress : trade && kind === 'master' ? trade.dress : k.dress)
    const job = kind === 'master' || kind === 'journeyman' ? (trade?.job ?? 'local') : k.job || 'local'
    const female = k.kind === 'woman'
    const look = resident({
      seed, place: wardrobe || (extra.district === 'edge' ? 'east' : 'city'), kind: k.kind || (female ? 'woman' : undefined),
      trade: dress, rank: own?.rank || k.rank,
    })
    const name = held ? held.name : nameFor(seed, female)
    if (held?.style) title = held.style
    const profile = forWork({ ...look, name, job: title, streetDetail: true }, job)
    const humour = pick(['proud', 'quick', 'merry', 'bold', 'wry'], unit(seed, 71))
    const r = {
      id: 'street/' + id + '/' + key,
      name,
      title,
      job,
      profile,
      humour,
      until: k.until ?? 2,
      stops: stops || [{ x, z, a, seconds: 60, action: 'idle' }],
      topic: 'street',
      loaded: ['apple', 'bread', 'mercer', 'goldsmith', 'ballad', 'porter', 'water'].includes(job) && extra.loaded !== false,
      carry: false,
      pace: k.pace ? k.pace * (0.92 + 0.16 * unit(seed, 72)) : undefined,
      own: personal,
      street: { kind, shop, recorded: held, rank: own?.rank || k.rank, talk: stall?.talk || k.talk, cry: stall ? stall.cry : trade && kind !== 'journeyman' ? trade.cry : k.cry, seed, ...extra },
    }
    // Nobody is remembered for having once gone by.
    if (!extra.crowd) remember('street-' + id, 1593, [r])
    return r
  }
  // The guests who are not of the crowd.
  let passers = 0,
    crowd = null
  const count = () => live.size - passers
  // One of the crowd has come near Will.
  function admitPasser(r) {
    while (zone.named[r.name]) r.profile.name = r.name = pick(r.profile.female ? names.female : names.male, random()) + ' ' + pick(book.surnames, random())
    const p = host.town.admit(r, zone)
    passers++
    live.set(r.id, p)
    zone.named[p.name] = p
    p.street.since = host.sim.clock
    return p
  }
  // Bring a person into the town.
  function admit(r) {
    if (live.has(r.id) || count() >= budget.people) return null
    const p = host.town.admit(r, zone)
    live.set(r.id, p)
    zone.named[p.name] = p
    const cries = book.cries[p.street.cry]
    if (cries) zone.calls[p.name] = cries
    // Friends who are both about talk when they meet.
    const friend = p.friend && zone.named[p.friend]
    if (friend && !friend.friend) befriend(p, friend)
    p.street.since = host.sim.clock
    return p
  }
  function dismiss(p) {
    if (!live.has(p.id)) return
    live.delete(p.id)
    if (p.mind) passers--
    delete zone.named[p.name]
    delete zone.calls[p.name]
    for (let i = zone.pairs.length - 1; i >= 0; i--)
      if (zone.pairs[i][0] === p.name || zone.pairs[i][1] === p.name) zone.pairs.splice(i, 1)
    law?.gone(p)
    host.town.dismiss(p)
  }

  // Who stands at a post at this hour, if anyone: the same answer for the
  // same post and hour every time.
  function wanted(post, hour, rain) {
    const u = unit(post.seed, 100 + hour)
    const t = post.type
    if (t === 'shop') {
      if (hour === 2) return null
      const busy = post.wide ? 0.5 : 0.28
      if (u > busy * (hour ? 0.5 : 1)) return null
      // Who keeps the door: the apprentice cries, the master watches,
      // or a journeyman works at the stall board.
      const w = unit(post.seed, 111)
      // A recorded master is at his own door more than most.
      if (post.holder) return w < (hour ? 0.75 : 0.5) ? 'master' : 'apprentice'
      if (hour === 1) return w < 0.6 ? 'master' : 'apprentice'
      return w < 0.45 ? 'apprentice' : w < 0.75 ? 'journeyman' : 'master'
    }
    if (t === 'house') {
      if (hour === 2 || rain) return null
      // One recorded householder in three is at the door at a given hour.
      if (post.holder) return u < 0.34 ? (post.holder.female ? 'goodwife' : 'master') : null
      if (u > (hour ? 0.04 : 0.09)) return null
      const w = unit(post.seed, 112)
      return hour ? 'master' : w < 0.5 ? 'goodwife' : w < 0.8 ? 'boy' : 'girl'
    }
    if (t === 'gate-beggar') return hour < 2 ? (unit(post.seed, 5) < 0.5 ? 'beggar' : 'soldier') : null
    if (t === 'church-beggar') return hour === 0 && u < 0.7 ? (unit(post.seed, 5) < 0.5 ? 'beggarwoman' : 'beggar') : null
    if (t === 'gate-watch') return hour > 0 ? post.role : null
    if (t === 'prisoner') return hour < 2 ? 'prisoner' : null
    if (t === 'stairs') return hour < 2 ? 'waterman' : null
    if (t === 'conduit') return hour === 0 ? 'water' : hour === 1 && u < 0.4 ? 'water' : null
    if (t === 'exchange') return hour < 2 && !rain ? 'merchant' : null
    if (t === 'ring') return hour === 0 && !rain ? (post.role === 'singer' ? 'ballad' : 'listener') : null
    if (t === 'plague') return post.role === 'warder' ? 'warder' : hour === 0 ? 'searcher' : null
    // The grounds' places.
    if (t === 'stall') {
      if (hour === 2 || u > (hour ? 0.3 : rain ? 0.6 : 0.88)) return null
      return stalls[post.goods]?.woman ? 'sellerwife' : 'seller'
    }
    if (t === 'linen') return hour === 0 && !rain ? 'whitster' : null
    if (t === 'tenters') return hour === 0 && !rain ? 'clothworker' : null
    if (t === 'butts') return hour === 0 && !rain ? post.role : null
    if (t === 'churchyard') return post.role === 'sexton' ? (hour < 2 ? 'sexton' : null) : hour === 0 ? 'mourner' : null
    if (t === 'innyard') return hour < 2 || post.role === 'tapster' ? post.role : null
    if (t === 'laystall') return hour === 0 ? 'raker' : null
    if (t === 'pump') return hour === 0 ? 'water' : hour === 1 && post.slot === 0 ? 'water' : null
    if (t === 'scaffold') return hour === 0 && !rain ? post.role : null
    return null
  }
  // The stops of someone at a post.
  function standAt(post, kind) {
    const stop = (x, z, a, seconds, action) => ({ x, z, a, seconds, action })
    const { x, z, a } = post
    const out = (d, side = 0) => [x + sin(a) * d + cos(a) * side, z + cos(a) * d - sin(a) * side]
    if (kind === 'apprentice') return [stop(x, z, a, 40, 'call'), stop(...out(1.1, 0.8), a, 18, 'call')]
    if (kind === 'journeyman') return [stop(post.window.x, post.window.z, a + PI, 90, 'work')]
    // Out on the step, clear of the jetty posts, where they can be seen.
    if (kind === 'master') return [stop(...out(0.6), a, 50, 'idle'), stop(post.window.x, post.window.z, a, 25, 'talk')]
    if (kind === 'goodwife') return [stop(...out(0.5), a, 70, 'work'), stop(...out(1.4), a, 30, 'idle')]
    if (kind === 'boy' || kind === 'girl') return [stop(...out(1.4, -1), a, 8, 'idle'), stop(...out(2.2, 2.5), a + 2, 6, 'laugh'), stop(...out(1.1, 4), a - 1, 7, 'idle')]
    if (kind === 'ballad') return [stop(x, z, a, 600, 'call')]
    if (kind === 'listener') return [stop(x, z, a, 600, 'listen')]
    if (kind === 'merchant') return [stop(x, z, a, 600, 'talk')]
    if (kind === 'beggar' || kind === 'beggarwoman' || kind === 'soldier' || kind === 'prisoner') return [stop(x, z, a, 600, 'call')]
    if (kind === 'waterman') return [stop(x, z, a, 50, 'call'), stop(...out(1.5, 1), a, 20, 'idle')]
    if (kind === 'water') return [stop(x, z, a, 600, 'idle')]
    if (kind === 'searcher') return [stop(x, z, a, 600, 'talk')]
    if (kind === 'seller' || kind === 'sellerwife') {
      const busy = stalls[post.goods]?.action || 'work'
      return [stop(x, z, a, 26, 'call'), stop(...out(0, 0.55), a, 18, busy), stop(x, z, a, 14, 'idle')]
    }
    if (kind === 'whitster') return [stop(x, z, a, 28, 'work'), stop(post.other.x, post.other.z, a + 1.4, 22, 'work')]
    if (kind === 'clothworker') return [stop(x, z, a, 40, 'work'), stop(...out(0, 2.2), a, 30, 'work')]
    if (kind === 'sexton' || kind === 'raker' || kind === 'ostler') return [stop(x, z, a, 600, 'work')]
    if (kind === 'tapster') return [stop(x, z, a, 40, 'call'), stop(...out(1, 0), a, 30, 'idle')]
    if (kind === 'traveller' || kind === 'carrier') return [stop(x, z, a, 600, 'talk')]
    if (kind === 'idler') return [stop(x, z, a, 600, 'listen')]
    return [stop(x, z, a, 600, 'idle')]
  }
  // People at the posts near Will.
  function castPosts(will, t) {
    const { near } = prepare()
    const rain = raining()
    const found = near(will.x, will.z, budget.range, scratch)
    const want = []
    for (const post of found) {
      const kind = wanted(post, hour, rain)
      if (!kind) continue
      // Those Will can see from where he stands come first, the grounds'
      // places near him before any door, and a real householder on record
      // before an invented one.
      const d = hypot(post.x - will.x, post.z - will.z)
      if (post.ground && d > 70) continue
      const seen = d < 12 || (d < 75 && (post.seenAt === t && post.seen !== undefined ? post.seen : (post.seenAt = t, (post.seen = sight(will, post)))))
      want.push([d * (seen ? 1 : 3) * (post.ground ? 0.45 : 1) * (holds(post, kind) ? 0.35 : 1), post, kind])
    }
    want.sort((a, b) => a[0] - b[0])
    const room = hour === 2 ? 6 : hour === 1 ? 13 : 17
    const keepIds = new Set()
    for (const [d, post, kind] of want.slice(0, room)) {
      const key = post.key + '/' + kind
      const rid = 'street/' + id + '/' + key
      keepIds.add(rid)
      if (live.has(rid) || count() >= budget.people - 2) continue
      // A householder can step out of the door in view, if not too near.
      const door = post.type === 'shop' || post.type === 'house'
      if (!fresh && !unseen(post.x, post.z) && !(door && d > 24) && !(post.ground && d > 32)) continue
      const stops = standAt(post, kind)
      const r = row({ key, seed: hash(post.seed, kind.length * 7 + 3), kind, shop: post.trade, x: post.x, z: post.z, a: post.a, stops,
        extra: { post, district: post.district, street: post.street, ring: post.ring, house: post.house } })
      const p = admit(r)
      // Neighbours at the next doors are friends.
      if (p && door)
        for (const q of live.values()) {
          const at = q.street.post
          if (q === p || q.friend || !at || hypot(at.x - post.x, at.z - post.z) > 11) continue
          befriend(p, q)
          break
        }
    }
    return keepIds
  }
  function befriend(p, q) {
    p.friend = q.name
    q.friend = p.name
    const lines = pick(p.street.district === 'country' ? book.countryMeet : book.meet, unit(p.street.seed ^ q.street.seed, 81))
    zone.pairs.push([p.name, q.name, 'street', ...lines])
  }

  // Walkers: on errands from door to door, to market and back, with loads
  // up from the quays, water from the conduits, or wares to cry.
  function walkerKind(will) {
    const { graph } = prepare()
    const n = graph.nearest(will.x, will.z, 30)
    const [u, v] = fromPlace(will.x, will.z)
    const name = plan.street(u, v, 3) || n?.name || ''
    const m = made
    const nearTo = (list, r) => list?.some((c) => hypot(c.x - will.x, c.z - will.z) < r)
    const district = bank ? 'bank' : u < -150 || u > 160 || v > 300 || v < -400 ? 'edge' : 'city'
    const list = walkersFor({
      name, district, hour, rain: raining(),
      near: {
        conduit: nearTo(m.posts.conduits, 140),
        exchange: m.posts.exchange && hypot(m.posts.exchange.x - will.x, m.posts.exchange.z - will.z) < 90,
        smithfield: !bank && hypot(u - 235, v + 320) < 110,
        quay: !bank && u < -200,
      },
    })
    const total = list.reduce((s, [, w]) => s + w, 0)
    let r = random() * total
    for (const [kind, w] of list) if ((r -= w) < 0) return { kind, district, name }
    return { kind: list[0][0], district, name }
  }
  const walkersWanted = () => (hour === 2 ? 3 : hour === 1 ? 6 : 8) * (raining() ? 0.6 : 1)
  function walking() {
    let n = 0
    for (const p of live.values()) if (p.street.path) n++
    return n
  }
  // A path for a walker that crosses Will's part of the street, from a
  // corner out of his sight to one on the far side of him.
  function errand(will, kind) {
    const { graph, doors, posts } = made
    const here = graph.nearest(will.x, will.z, 40)
    if (!here) return null
    const part = graph.parts.get(here.id)
    const starts = graph.around(will.x, will.z, fresh ? 15 : 38, 80).filter((n) => graph.parts.get(n.id) === part && (fresh || unseen(n.x, n.z)))
    if (!starts.length) return null
    let a = starts[floor(random() * starts.length)]
    let b = null,
      loaded
    if (kind === 'water' && posts.conduits?.length) {
      // From the conduit, loaded, to a door; or from a door to the conduit.
      const c = posts.conduits.filter((c) => graph.parts.get(c.node.id) === part).sort((p, q) => hypot(p.x - will.x, p.z - will.z) - hypot(q.x - will.x, q.z - will.z))[0]
      if (!c) return null
      if (hypot(c.x - will.x, c.z - will.z) > 45 && unseen(c.x, c.z)) a = c.node
      else b = c.node
      loaded = a === c.node
    }
    if (!b) {
      const ends = graph.around(will.x, will.z, 35, 85).filter((n) => {
        if (graph.parts.get(n.id) !== part) return false
        const ax = a.x - will.x, az = a.z - will.z, bx = n.x - will.x, bz = n.z - will.z
        return (ax * bx + az * bz) / (hypot(ax, az) * hypot(bx, bz) + 1e-6) < -0.1
      })
      if (!ends.length) return null
      // Most go somewhere Will can see, so they cross his view.
      const seen = ends.filter((n) => sight(will, n))
      const from = seen.length && random() < 0.8 ? seen : ends
      b = from[floor(random() * from.length)]
    }
    const points = graph.path(a, b)
    if (!points || points.length < 2) return null
    // A walker comes out of a house near where they start, and may go into
    // one where they end: their home gives them their face.
    let home = null,
      best = 14
    for (const d of doors) {
      const e = hypot(d.x - a.x, d.z - a.z)
      if (e < best) {
        best = e
        home = d
      }
    }
    let target = null
    best = 10
    for (const d of doors) {
      const e = hypot(d.x - b.x, d.z - b.z)
      if (e < best && d !== home) {
        best = e
        target = d
      }
    }
    if (target && kind !== 'watchman' && kind !== 'bellman') points.push({ x: target.x, z: target.z, width: 3, name: target.street })
    const path = measured(points)
    if (path.length < 30) return null
    return { path, home: loaded ? null : home, target: b === a ? null : loaded === false ? null : target, start: a, loaded }
  }
  function castWalker(will) {
    if (count() >= budget.people - 1 || walking() >= walkersWanted()) return
    const choice = walkerKind(will)
    if (!choice) return
    const { kind } = choice
    const plan = errand(will, kind)
    if (!plan) return
    const { path, home, target, loaded } = plan
    const seed = home ? hash(home.seed, 200 + kind.length * 13 + kind.charCodeAt(0)) : hash(floor(path.points[0].x * 97 + path.points[0].z), kind.length)
    const key = 'walk/' + kind + '/' + (home ? home.seed : seed)
    if (live.has('street/' + id + '/' + key)) return
    // A street made as it stands has its walkers already on their way.
    const u0 = fresh ? random() * path.length * 0.5 : 0
    const start = u0 ? along(path, u0, 0, {}) : path.points[0]
    const next = along(path, u0 + 1, 0, {})
    const a = atan2(next.x - start.x, next.z - start.z)
    const side = (kind === 'gentleman' || kind === 'gentlewoman' ? 0.3 : 0.6 + 0.6 * unit(seed, 9)) * min(1, (start.width || 4) / 5)
    const r = row({
      key, seed, kind, x: start.x, z: start.z, a,
      stops: [{ x: start.x, z: start.z, a, seconds: 1, action: 'walk' }],
      extra: { path, u: u0, side, target, house: home, goal: { x: start.x, z: start.z }, district: choice.district, street: choice.name, pitches: kind === 'hawker' || kind === 'apples' || kind === 'oysters' || kind === 'milk' || kind === 'fishwife' || kind === 'countrywoman' ? 26 + 10 * unit(seed, 4) : 0, pitch: 0, loaded },
    })
    const p = admit(r)
    if (!p) return
    // A gentleman has a man behind him.
    if (kind === 'gentleman' || kind === 'gentlewoman') {
      const f = row({
        key: key + '/man', seed: hash(seed, 77), kind: kind === 'gentlewoman' ? 'maid' : 'servingman',
        x: start.x - sin(a) * 1.5, z: start.z - cos(a) * 1.5, a,
        stops: [{ x: start.x - sin(a) * 1.5, z: start.z - cos(a) * 1.5, a, seconds: 1, action: 'walk' }],
        extra: { follow: p, district: choice.district, goal: { x: start.x, z: start.z } },
      })
      f.friend = p.name
      const man = admit(f)
      if (man) p.street.man = man
    }
  }

  // What has happened at the grounds, for tests and the debug view.
  const tally = { bought: 0, driven: 0, halted: 0, warned: 0 }
  const speak = (s, line, action, priority, to = null) => host.world.speak(s, line, 'street', action, 2.8, priority, to)
  const selling = (p) => (p.street.kind === 'seller' || p.street.kind === 'sellerwife') && !p.street.home
  function keeperOf(post) {
    for (const p of live.values()) if (p.street.post === post && selling(p)) return p
    return null
  }
  // Buyers: to a stall with a keeper, a haggle, perhaps a second stall,
  // then away out of sight.
  function castCustomer(will) {
    if (hour === 2 || count() >= budget.people - 1) return
    const sellers = []
    for (const p of live.values()) if (selling(p) && !/Smithfield/.test(p.street.post.market) && hypot(p.x - will.x, p.z - will.z) < 65) sellers.push(p)
    if (!sellers.length) return
    let buying = 0
    for (const p of live.values()) if (p.street.buy) buying++
    const want = min(12, Math.ceil(sellers.length * (hour ? 0.35 : 0.9) * (raining() ? 0.5 : 1)))
    if (buying >= want) return
    const post = sellers[floor(random() * sellers.length)].street.post
    const { graph } = made
    const sn = graph.nearest(post.buyer.x, post.buyer.z, 40)
    if (!sn) return
    const part = graph.parts.get(sn.id)
    const seed = floor(random() * 1e9)
    const kind = random() < 0.65 ? 'customer' : 'cookmaid'
    const jitter = (random() - 0.5) * 1.4
    const goal = { x: post.buyer.x + cos(post.buyer.a) * jitter, z: post.buyer.z - sin(post.buyer.a) * jitter }
    if (!open(goal.x, goal.z, 0.3)) {
      goal.x = post.buyer.x
      goal.z = post.buyer.z
    }
    let x, z, phase = 'go'
    if (fresh && random() < 0.5) {
      x = goal.x
      z = goal.z
      phase = 'buy'
    } else {
      const from = graph.around(goal.x, goal.z, fresh ? 8 : 20, 50).filter((n) => graph.parts.get(n.id) === part && (fresh || unseen(n.x, n.z)))
      if (!from.length) return
      const n = from[floor(random() * from.length)]
      x = n.x
      z = n.z
    }
    const a = atan2(goal.x - x, goal.z - z)
    admit(row({
      key: 'buy/' + seed, seed, kind, x, z, a,
      stops: [{ x, z, a, seconds: 1, action: 'walk' }],
      extra: { district: post.district, street: post.market, goal: { x, z },
        buy: { seller: post, phase, goal, way: {}, until: phase === 'buy' ? host.sim.clock + 3 + random() * 8 : 0, said: phase === 'buy' ? 3 : 0, left: random() < 0.4 ? 2 : 1 } },
    }))
  }
  function leaveMarket(p, sh) {
    const { graph } = made
    const here = graph.nearest(p.x, p.z, 40)
    const part = here && graph.parts.get(here.id)
    const far = graph.around(p.x, p.z, 35, 80).filter((n) => graph.parts.get(n.id) === part)
    const hidden = far.filter((n) => unseen(n.x, n.z))
    const from = hidden.length ? hidden : far
    sh.phase = 'leave'
    sh.best = undefined
    sh.way = {}
    sh.exit = from.length ? from[floor(random() * from.length)] : { x: p.x, z: p.z }
  }
  function steerShopper(p, sh, d, t) {
    if (sh.phase === 'go') {
      // At the stall, or as near as the press allows.
      const gap = hypot(p.x - sh.goal.x, p.z - sh.goal.z)
      if (gap > 2.4) sh.near = 0
      else sh.near ||= t
      if (gap < 0.8 || (sh.near && t - sh.near > 4)) {
        sh.phase = 'buy'
        sh.until = t + 7 + random() * 7
        sh.said = 0
      } else if (t - p.street.since > 90) leaveMarket(p, sh)
      // No nearer for twelve seconds: give it up.
      if (sh.best === undefined || gap < sh.best - 0.5) {
        sh.best = gap
        sh.bestAt = t
      } else if (sh.phase === 'go' && t - sh.bestAt > 12) {
        if (unseen(p.x, p.z)) dismiss(p)
        else leaveMarket(p, sh)
      }
    } else if (sh.phase === 'buy') {
      const keeper = keeperOf(sh.seller)
      if (sh.said === 0 && t > sh.until - 6.5) {
        speak(p, pick(book.shout.haggle, random()), 'talk', 2, keeper)
        sh.said = 1
      } else if (sh.said === 1 && t > sh.until - 4) {
        if (keeper) speak(keeper, pick(book.shout.ask, random()), 'talk', 2, p)
        sh.said = 2
      } else if (sh.said === 2 && t > sh.until - 1.2) {
        speak(p, pick(book.shout.sold, random()), 'talk', 1, keeper)
        sh.said = 3
        tally.bought++
      }
      if (t > sh.until) {
        sh.left--
        // A second stall in the same market, if one is kept.
        const others = sh.left > 0 && made.ground.markets.get(sh.seller.market)?.filter((q) => q !== sh.seller && keeperOf(q))
        if (others?.length) {
          sh.seller = others[floor(random() * others.length)]
          sh.goal = { x: sh.seller.buyer.x, z: sh.seller.buyer.z }
          sh.phase = 'go'
          sh.way = {}
          p.street.since = t
        } else leaveMarket(p, sh)
      }
    } else if (hypot(p.x - sh.exit.x, p.z - sh.exit.z) < 1.5 || (d > 40 && unseen(p.x, p.z)) || (p.speed < 0.05 && unseen(p.x, p.z)) || t - p.street.since > 240) dismiss(p)
  }
  // A hawker who stops to cry by a kept stall is driven off.
  function driveOff(h, t) {
    for (const q of live.values()) {
      if (!selling(q) || q.street.act || hypot(q.x - h.x, q.z - h.z) > 9) continue
      speak(q, pick(book.shout.stall, random()), 'scold', 4, h)
      const m = h.street
      m.pitch = t + 2.4
      m.reply = t + 1.6
      m.hurry = t + 12
      m.nextPitch = m.u + 18
      tally.driven++
      return true
    }
    return false
  }
  // The butts take turns and stop for anyone on the range; the queue at a
  // pump moves up.
  function groundsTick(t) {
    const { ground } = made
    const will = host.will
    for (const b of ground.butts) {
      if (hypot(b.line.x - will.x, b.line.z - will.z) > 90) continue
      const crew = []
      for (const p of live.values()) if (p.street.post?.butt === b && p.street.post.role !== 'looker' && !p.street.home) crew.push(p)
      if (!crew.length) continue
      b.next ??= t + 2
      let crosser = onRange(b, will.x, will.z) < 2.5 ? will : null
      if (!crosser)
        for (const p of live.values())
          if (!p.street.post?.butt && onRange(b, p.x, p.z) < 2) {
            crosser = p
            break
          }
      if (crosser) {
        if (!(b.halt > t)) {
          tally.halted++
          const who = crew[floor(random() * crew.length)]
          if (crosser === will) {
            tally.warned++
            speak(who, pick(book.shout.range, random()), 'scold', 5, will)
            who.memory.wrong++
            keep()
          } else speak(who, pick(book.shout.fast, random()), 'scold', 4, crosser)
        }
        b.halt = t + 3
        b.shooter = null
        continue
      }
      if (b.halt > t || t < b.next) continue
      b.turn = ((b.turn ?? -1) + 1) % crew.length
      b.next = t + 3.5 + random() * 2.5
      const shooter = crew[b.turn]
      b.shooter = shooter.id
      if (random() < 0.4) speak(shooter, pick(book.shout.shoot, random()), 'point', 1)
    }
    for (const q of ground.pumps) {
      if (hypot(q.x - will.x, q.z - will.z) > 70) continue
      if (t > (q.next ?? 0)) {
        q.turn = (q.turn || 0) + 1
        q.next = t + 14 + random() * 6
      }
    }
  }

  // Each guest's own hooks, called by the engine (population.js).
  const personal = {
    plan(s, p) {
      const m = s.street
      const t = host.sim.clock
      if (hour && (m.kind === 'watchman' || m.kind === 'bellman')) p.crying = true
      if (law?.plan(s, p, t)) return
      if (s.order?.until > t || s.stay > t) return
      if (s.mind && !m.home) return follow(s, p)
      if (m.buy) {
        const sh = m.buy
        if (sh.phase === 'buy') {
          p.goal = s
          p.facing = sh.seller
          p.action = 'talk'
        } else {
          p.goal = toward(s, sh.phase === 'go' ? sh.goal : sh.exit, sh.way, t)
          p.facing = p.goal
          p.action = 'walk'
        }
        return
      }
      const post = m.post
      if (post && !m.home && (post.butt || post.type === 'pump')) {
        let at = post,
          face, action
        if (post.butt) {
          const b = post.butt
          face = { x: b.x, z: b.z }
          action = post.role === 'looker' ? (b.shooter ? 'listen' : 'idle') : b.shooter === s.id && !(b.halt > t) ? 'point' : b.halt > t ? 'scold' : 'idle'
          if (post.role === 'looker') face = b.line
        } else {
          // The one who has filled goes round the side to the back.
          const q = post.pump
          at = q.queue[(post.slot + (q.turn || 0)) % 3]
          face = q
          action = at.slot === 0 ? 'work' : 'idle'
          const [f, mid, back] = q.queue
          if (at === back && hypot(s.x - back.x, s.z - back.z) > 1.2) {
            const lx = -(back.z - f.z) / 1.9,
              lz = (back.x - f.x) / 1.9
            q.aside ??= { x: mid.x + lx * 1.3, z: mid.z + lz * 1.3 }
            if (hypot(s.x - q.aside.x, s.z - q.aside.z) > 0.6 && hypot(s.x - f.x, s.z - f.z) < hypot(q.aside.x - f.x, q.aside.z - f.z) + 0.3) at = q.aside
          }
        }
        const far = hypot(at.x - s.x, at.z - s.z) > 0.35
        p.goal = far ? at : s
        p.facing = far ? at : face
        p.action = far ? 'walk' : action
        return
      }
      if (m.home) {
        p.goal = toward(s, m.home, (m.way ??= {}), t)
        p.facing = p.goal
        p.action = 'walk'
        return
      }
      if (m.follow) {
        const q = m.follow
        if (q.away) return
        const gx = q.x - sin(q.angle) * 1.45,
          gz = q.z - cos(q.angle) * 1.45
        m.goal.x = gx
        m.goal.z = gz
        p.goal = hypot(gx - s.x, gz - s.z) > 0.5 ? m.goal : s
        p.facing = q.speed > 0.3 ? m.goal : q
        p.pace = max(s.pace, q.speed * 1.15 + 0.2)
        p.action = 'walk'
        return
      }
      if (m.path) {
        if (m.pitch > t) {
          p.goal = s
          p.facing = m.face
          p.action = 'call'
          return
        }
        p.goal = m.goal
        p.facing = m.goal
        p.pace = m.hurry > t ? s.pace * 1.6 : s.pace
        p.action = 'walk'
        return
      }
      // Rain sends those at the doors in under the jetty.
      if (rain && m.post?.front && s.arrived !== undefined) {
        p.goal = m.post.front
        p.action = 'idle'
      }
    },
    talk(s) {
      const t = host.sim.clock
      s.memory.visits++
      keep()
      s.stay = t + 4.2
      const m = s.street
      const known = s.memory.visits > 1
      let line
      if (s.memory.wrong > s.memory.favour) line = pick(book.known.wrong, random())
      else if (s.memory.favour) line = pick(book.known.favour, random())
      else if (known && unit(m.seed, 91) < 0.4) line = pick(book.known.player, random())
      else if (m.district === 'country') line = pick([...(book.country[m.talk] || []), ...book.country.passer], random())
      else line = pick(book.talk[m.talk] || book.talk.passer, (s.memory.visits * 0.37 + unit(m.seed, 92)) % 1)
      // Will began this, so it is a talk face to face (the close view and
      // the speech panel), not a line overheard in passing.
      if (host.converse) host.converse(s, line)
      else host.world.speak(s, line, 'street', 'talk', 4, 6, host.will)
    },
    card(s) {
      const m = s.street
      const mem = s.memory
      const note = [
        m.street && (m.post ? 'At ' + m.street : 'In ' + m.street),
        mem.favour ? 'Thinks well of you' : mem.wrong ? 'Bears you a grudge' : mem.visits ? 'Has spoken with you' : '',
        m.recorded && recordNote(m.recorded),
      ].filter(Boolean).join('. ')
      return { kind: s.title.charAt(0).toUpperCase() + s.title.slice(1), name: s.name, note: note && note + '.' }
    },
    voice: {
      known(s) {
        const m = s.memory
        const u = random()
        if (m.wrong > m.favour) return pick(book.known.wrong, u)
        if (m.favour) return pick(book.known.favour, u)
        return pick(m.visits > 1 && unit(s.street.seed, 91) < 0.4 ? book.known.player : book.known.plain, u)
      },
      met: (s, friend, period) => pick(period ? book.met.evening : book.met.morning, random()) + friend.name.split(' ')[0] + '.',
      bump(s, moving) {
        const u = random()
        if (!moving) return pick(book.bump.still, u)
        if (s.memory.wrong > 1) return pick(book.bump.again, u)
        const rank = standing[s.street.rank] ?? 1
        return pick(rank >= 4 ? book.bump.high : rank >= 2 ? book.bump.mid : book.bump.low, u)
      },
      stir: { porter: 'Make way there! Make way!', water: 'By your leave! Water!' },
    },
    bumped(s, e) {
      law?.bumped(s, e)
      keep()
    },
  }
  let rain = false

  // Walkers along their way, those going home, and who is drawn in full.
  function steerWalkers(t) {
    const will = host.will
    for (const p of live.values()) {
      const m = p.street
      const d = hypot(p.x - will.x, p.z - will.z)
      if (m.buy) {
        steerShopper(p, m.buy, d, t)
        continue
      }
      if (m.reply && t > m.reply) {
        m.reply = 0
        speak(p, pick(book.shout.pitch, random()), 'talk', 3)
      }
      if (m.home) {
        if (hypot(p.x - m.home.x, p.z - m.home.z) < 0.8 || (d > 40 && unseen(p.x, p.z)) || t - m.homeAt > 25) dismiss(p)
        continue
      }
      if (m.follow) {
        if (m.follow.away || !live.has(m.follow.id)) {
          m.follow = null
          m.home = nearestDoor(p) || { x: p.x, z: p.z }
          m.homeAt = t
        }
        continue
      }
      if (!m.path) continue
      m.u = progress(m.path, m.u, p.x, p.z)
      // No way on for eight seconds: skip ahead along the way.
      if (m.u > (m.lastU ?? -1) + 0.5 || m.pitch > t || p.street.act || p.order) {
        m.lastU = m.u
        m.lastAt = t
      } else if (t - m.lastAt > 8) {
        m.lastAt = t
        m.u = min(m.path.length, m.u + 5)
        p.avoid = null
      }
      // Hawkers stop to cry now and then.
      if (m.pitches && m.u > (m.nextPitch ?? m.pitches) && m.pitch < t - 5) {
        m.pitch = t + 12 + 10 * unit(m.seed, floor(m.u))
        m.nextPitch = m.u + m.pitches
        const g = along(m.path, m.u, m.side, {})
        m.face = { x: p.x - g.dz * 3, z: p.z + g.dx * 3 }
        driveOff(p, t)
      }
      if (m.u >= m.path.length - 0.9) {
        // At the end: into the door, or on out of sight.
        if (m.target || unseen(p.x, p.z) || d > 50) dismiss(p)
        else {
          m.path = null
          m.home = nearestDoor(p) || { x: p.x, z: p.z }
          m.homeAt = t
        }
        continue
      }
      const ahead = min(m.path.length, m.u + 3.2)
      const tail = m.path.length - ahead < 2 && m.target ? 0 : m.side
      along(m.path, ahead, tail, m.goal)
      if (!open(m.goal.x, m.goal.z, 0.32)) along(m.path, ahead, 0, m.goal)
      // Once past Will and going away out of sight, they are put away.
      m.least = min(m.least ?? d, d)
      if (d > budget.range + 10 || (d > 55 && d > m.least + 12 && unseen(p.x, p.z)) || t - m.since > 240) dismiss(p)
    }
  }
  function nearestDoor(p) {
    let best = null,
      near = 18
    for (const d of made.near(p.x, p.z, 18, [])) {
      if (d.type !== 'shop' && d.type !== 'house') continue
      const e = hypot(d.x - p.x, d.z - p.z)
      if (e < near) {
        near = e
        best = d
      }
    }
    return best && { x: best.x, z: best.z }
  }

  // Lanterns at the doors after dark and the papers on a shut-up house.
  let marks = null
  function makeMarks(root) {
    const lantern = new T.InstancedMesh(hornLantern(), new T.MeshBasicMaterial({ vertexColors: true }), 28)
    lantern.count = 0
    lantern.frustumCulled = false
    lantern.name = 'Door lanterns'
    const cross = new T.InstancedMesh(new T.PlaneGeometry(0.62, 0.62), crossMaterial(), 4)
    cross.count = 0
    cross.frustumCulled = false
    cross.name = 'Plague crosses'
    root.add(lantern, cross)
    return { lantern, cross, at: -1 }
  }
  const m4 = new T.Matrix4(),
    q4 = new T.Quaternion(),
    v4 = new T.Vector3(),
    s4 = new T.Vector3(1, 1, 1),
    up = new T.Vector3(0, 1, 0)
  function placeMarks(will) {
    if (!marks) return
    const { lantern, cross } = marks
    lantern.count = cross.count = 0
    for (const post of made.near(will.x, will.z, 45, [])) {
      if (post.type !== 'shop' && post.type !== 'house') continue
      const [qx, qz] = fromPlace(post.x, post.z)
      const y = context.height(qx, qz) + (context.lift || 0)
      if (post.plague && cross.count < 4) {
        q4.setFromAxisAngle(up, post.a)
        v4.set(post.x - sin(post.a) * 0.72, y + 1.25, post.z - cos(post.a) * 0.72)
        cross.setMatrixAt(cross.count++, m4.compose(v4, q4, s4))
      }
      if (hour > 0 && lantern.count < 28 && unit(post.seed, 131) < 0.55) {
        q4.setFromAxisAngle(up, post.a)
        v4.set(post.x - sin(post.a) * 0.2, y + 2.35, post.z - cos(post.a) * 0.2)
        lantern.setMatrixAt(lantern.count++, m4.compose(v4, q4, s4))
      }
    }
    lantern.instanceMatrix.needsUpdate = cross.instanceMatrix.needsUpdate = true
    lantern.visible = lantern.count > 0
    cross.visible = cross.count > 0
  }

  // The hour changes: those whose day is over go in.
  function newHour(next) {
    hour = next
    const t = host.sim.clock
    for (const p of [...live.values()]) {
      const k = kinds[p.street.kind]
      if ((k.until ?? 2) >= hour && !(p.street.post && !wanted(p.street.post, hour, raining()))) continue
      if (unseen(p.x, p.z)) dismiss(p)
      else {
        p.street.path = null
        p.street.buy = null
        p.street.home = (p.street.post && { x: p.street.post.x, z: p.street.post.z }) || nearestDoor(p) || { x: p.x, z: p.z }
        p.street.homeAt = t
        if (p.street.post?.type === 'shop' && hour === 1) host.world.speak(p, pick(book.shout.shut, 0), 'street', 'call', 2.5, 2)
      }
    }
  }

  // The streets as the search for Will reads them (src/town/search.js): the
  // way along them, sight past the houses, and an officer who comes from
  // out of sight and goes away again. `world.streets` while attached.
  const ways = {
    toward,
    sight,
    unseen,
    open,
    bring(kind, at, seed) {
      const key = kind + '/' + seed
      const here = live.get('street/' + id + '/' + key)
      if (here) return here
      if (live.size >= budget.people) {
        // Room is made by putting away whoever is farthest.
        let far = null
        for (const p of live.values()) if (!far || hypot(p.x - host.will.x, p.z - host.will.z) > hypot(far.x - host.will.x, far.z - host.will.z)) far = p
        dismiss(far)
      }
      return admit(row({ key, seed: hash(seed, kind.length), kind, x: at.x, z: at.z, a: 0, extra: { goal: { x: at.x, z: at.z } } }))
    },
    send: dismiss,
  }

  const layer = {
    update() {
      if (!host?.town?.admit) return
      const t = host.sim.clock
      if (t === lastClock) return
      lastClock = t
      const will = host.will
      if (will.away) return
      prepare()
      if (host.hour() !== hour) newHour(host.hour())
      rain = raining()
      if (t >= nextLook) {
        nextLook = t + 0.25
        look()
        steerWalkers(t)
        groundsTick(t)
        law?.tick(t)
      }
      if (hypot(will.x - lastX, will.z - lastZ) > 25) fresh = true
      lastX = will.x
      lastZ = will.z
      if (t >= nextCast || fresh) {
        nextCast = t + 0.5
        if (fresh) {
          look()
          // Those left far behind by a jump make room at once.
          for (const p of [...live.values()]) if (hypot(p.x - will.x, p.z - will.z) > budget.range) dismiss(p)
        }
        const keepIds = castPosts(will, t)
        // Those at posts no longer wanted go once out of sight.
        for (const p of [...live.values()]) {
          if (!p.street.post || p.street.home || keepIds.has(p.id)) continue
          const d = hypot(p.x - will.x, p.z - will.z)
          if (unseen(p.x, p.z) || d > budget.range) dismiss(p)
        }
        castCustomer(will)
        castWalker(will)
        if (fresh) for (let i = 0; i < 10; i++) {
          castCustomer(will)
          castWalker(will)
        }
        fresh = false
        if (marks && (marks.at !== hour || hypot(will.x - (marks.x ?? 1e9), will.z - (marks.z ?? 1e9)) > 6)) {
          marks.at = hour
          marks.x = will.x
          marks.z = will.z
          placeMarks(will)
        }
      }
    },
    attach(next) {
      if (!next?.town?.admit) return
      host = next
      random = rng((host.seed ?? 1593) * 31 + (bank ? 7 : 3))
      prepare()
      hour = host.hour()
      zone = host.world.addZone({
        id: 'street-' + id,
        open,
        road,
        pairs: [],
        calls: {},
        cries: 'near',
        giveWay: true,
        talk: { chatAt: 3, cryAt: 2 },
      })
      zone.named = {}
      keep = remember('street-' + id, 1593, [])
      marks = host.root ? makeMarks(host.root) : null
      law = rules({
        host, zone, live, book, kinds, standing, stir, open, unseen, admit, dismiss, row, nearestDoor, toward,
        posts: () => made, keep: () => keep(), raining, random,
      })
      host.world.streets = ways
      nextCast = nextLook = 0
      fresh = true
      crowd = host.town.fill?.(crowds({
        id, host, streets, plan, heart: given.heart, posts: made.posts, row, admit: admitPasser, dismiss, raining,
        engaged: (p) => p.street.act || p.street.home,
      }))
    },
    detach() {
      if (!host) return
      crowd = host.town.fill?.(null)
      for (const p of [...live.values()]) dismiss(p)
      law?.dispose()
      law = null
      if (zone) host.world.dropZone(zone)
      host.world.streets = null
      if (marks) {
        for (const mesh of [marks.lantern, marks.cross]) {
          mesh.removeFromParent()
          mesh.geometry.dispose()
          mesh.dispose()
        }
        marks.cross.material.map?.dispose()
        marks = null
      }
      zone = null
      host = null
    },
    // Pointer cards come through the town (s.own.card); nothing else here.
    things() {},
    dispose() {
      this.detach()
    },
    // For tests and debugGame(): who is here, the rules, and a way to put
    // someone of a kind at a place.
    debug: () => ({
      live: [...live.values()],
      attached: !!host,
      will: host && { x: host.will.x, z: host.will.z, away: !!host.will.away },
      zone,
      crowd,
      made: prepare(),
      tally,
      hour,
      law,
      put(kind, x0, z0, extra = {}) {
        // Room is made by putting away whoever is farthest.
        if (count() >= budget.people) {
          let far = null
          for (const p of live.values()) if (!p.mind && (!far || hypot(p.x - x0, p.z - z0) > hypot(far.x - x0, far.z - z0))) far = p
          dismiss(far)
        }
        const { x, z } = road.outside({ x: x0, z: z0 }, 0.35)
        const seed = hash(floor(x * 131 + z * 7), kind.length)
        const g = prepare().graph.nearest(x, z, 30)
        const far = g && prepare().graph.around(x, z, 30, 60).find((n) => prepare().graph.parts.get(n.id) === prepare().graph.parts.get(g.id))
        const points = far && prepare().graph.path(g, far)
        const path = points ? measured([{ x, z, width: 4 }, ...points]) : null
        return admit(row({ key: 'test/' + kind + '/' + seed, seed, kind, x, z, a: 0,
          extra: { path, u: 0, side: 0.5, goal: { x, z }, pitch: 0, pitches: 0, ...extra } }))
      },
    }),
  }
  // Playtests read the street folk from the page (tests/kit.mjs).
  if (typeof window !== 'undefined') (window.streetFolk ??= {})[id] = layer
  return layer
}

// A red cross and the paper on the door of a house shut up for the plague.
function crossMaterial() {
  if (typeof document === 'undefined') return new T.MeshBasicMaterial({ color: 0xa3221c, transparent: true, opacity: 0.9, side: T.DoubleSide })
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')
  g.fillStyle = '#d9cfb4'
  g.fillRect(8, 40, 48, 20)
  g.fillStyle = '#5a4a3a'
  for (let i = 0; i < 4; i++) g.fillRect(12, 44 + i * 4, 40 - (i % 2) * 8, 1.5)
  g.fillStyle = '#a3221c'
  g.fillRect(27, 4, 10, 34)
  g.fillRect(14, 14, 36, 10)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  return new T.MeshBasicMaterial({ map, transparent: true, side: T.DoubleSide })
}
