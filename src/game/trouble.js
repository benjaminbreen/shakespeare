// Will's trouble, as the player meets it. What is known of him is kept in
// src/town/deeds.js and the search for him is run by src/town/search.js.
// This module joins the two to the game: it writes a deed down when
// somebody sees one, has the people near him act on what they know, tells
// the player in one plain line why something is happening, and gives him his
// choices when he is held.
//
// It works the same in every place. The great houses and the Magpie keep
// their own guards. What is seen there is written down, and no more.
import { deeds, lookOf, same, ofTheft, thingOf, clothes, hasMet, inStreet, spot, streetOf, told } from '../town/deeds.js'
import { search } from '../town/search.js'
import { strength } from '../town/word.js'
import { travellers } from '../town/journeys.js'
import { streetMemories } from '../town/memory.js'
import { personSeed, resident, forWork } from '../town/folk.js'
import { street as book } from '../places/commons.js'
import { toAtlas, fromAtlas, regions } from '../world/atlas.js'
import { nearest as nearestStreet, route, spread } from '../world/routes.js'
import { measured, along, progress } from '../london/folk/paths.js'
import { clock } from '../world/clock.js'
import { save } from '../world/save.js'
import { stir } from '../london/stir.js'
import { display, close, say } from './panels.js'
import { place } from './player.js'

const { hypot, cos, atan2, min, max, floor, round } = Math
const far = (a, b) => hypot(a.x - b.x, a.z - b.z)
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)
const numbers = ['Nobody', 'One person', 'Two people', 'Three people', 'Four people', 'Five people', 'Many people']
// How far a deed can be made out, by the hour.
const eyes = [11, 8, 5.5]

export function trouble(g) {
  const known = deeds(save.section('deeds', { version: 1 }))
  const remember = streetMemories(save)
  let here = null, world = null, hunt = null, off = null, local = null
  let said = [], sayAt = 0, saidAt = 0, spotAt = null, spotted = null
  let nextLook = 0, nextWord = 0, nextNews = 0, nextTrail = 0, lastCall = -1e9, carried = 0, heat = -1
  let trail = [], look = lookOf(g.writing.worn()), beat = 0
  const lines = [], pending = [], afloat = g.will.root.position.clone()
  // Deeds from an earlier day's play whose streets are still to be walked
  // out (word.js), one a frame. Until then nobody speaks of any of them.
  const unread = known.list.slice()
  const regards = new Map() // person's id → { r, until }
  const cooled = new Map() // person's id → when they may act on it again

  const now = () => clock.now()
  const worn = () => look
  const guarded = () => !here || !!here.heist || !!regions[here.id]?.inset
  const people = function* () {
    for (const list of [world.folk, world.passing, world.guests]) for (const s of list) if (!s.away) yield s
  }

  // One line for the player, each in its turn.
  function tell(text, danger = false, time = 2.6) {
    if (lines.some((l) => l.text === text)) return
    // Danger is not kept waiting behind an older line.
    if (danger) for (let i = lines.length - 1; i >= 0; i--) if (!lines[i].danger) lines.splice(i, 1)
    lines.push({ text, danger, time })
  }

  // Where Will is on the London plan, looked up again as he moves. In a
  // boat g.p is his seat, so his figure is asked instead.
  function where() {
    const p = g.ride ? g.will.root.getWorldPosition(afloat) : g.p
    if (!spotted || !spotAt || far(spotAt, p) > 3 || spotted.place !== here.id) {
      spotAt = { x: p.x, z: p.z }
      spotted = spot(toAtlas(here.id, p.x, p.z), here.id)
      sayAt = -1
    }
    return spotted
  }
  // What is being said here now. A second or two old at most.
  function word() {
    const at = where()
    if (unread.length) return []
    if (sayAt < 0 || g.t - sayAt > 1.5 || Math.abs(now() - saidAt) > 2) {
      said = known.about(at, now())
      sayAt = g.t
      saidAt = now()
    }
    return said
  }
  const fresh = () => {
    sayAt = -1
    regards.clear()
  }
  function regard(s) {
    const old = regards.get(s.id)
    if (old && old.until > g.t && old.look === look) return old.r
    const r = known.regard(s, look, word())
    regards.set(s.id, { r, until: g.t + 2.5, look })
    return r
  }
  // Someone who owes him a kindness, and holds it above what they have heard.
  const friend = (s) => s.memory.favour > s.memory.wrong && 0.25 * (s.memory.favour - s.memory.wrong) + regard(s).sum > 0
  // The single number the older parts of the game read.
  function level() {
    const n = known.list.length ? known.heat(look, word()) : 0
    if (n !== heat) g.writing.suspect((heat = n))
  }

  // ---- The ways of the place, for the search ------------------------------
  // A place has the surveyed streets, or ground of its own with a rule for
  // where its people walk, or both, as Bankside has.
  const roadOf = (s) => world.roadOf(s)
  const own = (at) => (local && !world.streets?.open(at.x, at.z, 0.3) ? local : null)
  const stands = (x, z) => world.streets?.open(x, z, 0.3) || (!!local && here.free(x, z, 0.3))
  function sight(a, b) {
    if (world.streets && !world.streets.sight(a, b, 0.8)) return false
    if (!world.ground.road.line(a, b, 0.02)) return false
    const zone = own(b)
    return !zone || zone.road.line(a, b, 0.02)
  }
  // The way from one point to another by the streets of the whole survey.
  function find(a, b) {
    const r = route(toAtlas(here.id, a.x, a.z), toAtlas(here.id, b.x, b.z))
    return r && r.points.map((p) => {
      const [x, z] = fromAtlas(here.id, ...p)
      return { x, z, width: 4 }
    })
  }
  const ways = {
    toward(s, goal, track, t) {
      track.find = find
      if (world.streets && s.street) return world.streets.toward(s, goal, track, t)
      // Elsewhere the place's own road finds the way round what stands near,
      // and only needs to be told the next stretch.
      if (far(s, goal) < 12) return goal
      if (!track.path) {
        const points = find(s, goal)
        if (!points) return goal
        track.path = measured([{ x: s.x, z: s.z }, ...points, { x: goal.x, z: goal.z }])
        track.u = 0
      }
      track.u = progress(track.path, track.u, s.x, s.z)
      along(track.path, min(track.path.length, track.u + 6), 0, (track.point ??= { x: 0, z: 0 }))
      return roadOf(s).outside(track.point, 0.34)
    },
    sight,
    unseen(x, z) {
      const p = { x, z }, d = far(p, g.p)
      if (!own(p)) return world.streets ? world.streets.unseen(x, z) : d > 48
      if (d > 48) return true
      if (d < 11) return false
      if (cos(atan2(x - g.p.x, g.p.z - z) - g.yaw) < -0.15) return true
      return !sight(world.will, p)
    },
    // Points of the streets by the length of the walk to them.
    points(at, lo, hi) {
      const out = []
      for (const { point, walk } of spread(toAtlas(here.id, at.x, at.z), lo, hi)) {
        const [x, z] = fromAtlas(here.id, ...point)
        if (stands(x, z)) out.push({ x, z, walk })
      }
      return out
    },
    from(at) {
      const all = ways.points(at, 26, 80)
      const hidden = all.filter((q) => ways.unseen(q.x, q.z))
      const best = (list, want) => list.sort((a, b) => Math.abs(a.walk - want) - Math.abs(b.walk - want))[0]
      return hidden.length ? best(hidden, 42) : best(all, 80) || null
    },
    corners: (at) => ways.points(at, 9, 26),
    // The constable of these streets, always the same man, or the watch.
    bring(kind, at) {
      const name = kind === 'watch' ? 'watchman' : 'constable'
      const [n, e] = toAtlas(here.id, at.x, at.z)
      const seed = personSeed(1593, name + '/' + floor(n / 260) + '/' + floor(e / 260))
      const zone = own(at)
      if (!zone) return world.streets?.bring(name, at, seed) || null
      const id = 'officer/' + here.id + '/' + name
      const old = world.guests.find((s) => s.id === id)
      if (old) return old
      const title = cap(name)
      const profile = resident({ seed, place: here.id, trade: title, rank: kind === 'watch' ? 'poor' : 'citizen' })
      const row = {
        id, title, job: 'local', humour: 'bold', until: 2, topic: 'street',
        name: ['Amos Webbe', 'John Pratt', 'Giles Cole', 'Humfrey Lee', 'Roger Dawes'][seed % 5],
        profile: forWork({ ...profile, job: title, streetDetail: true }, 'local'),
        stops: [{ x: at.x, z: at.z, a: 0, seconds: 1, action: 'idle' }],
        own: { talk: (s) => converse(s, 'God give you good day. Keep the peace.') },
      }
      remember('officers', 1593, [row])
      return g.town.admit(row, zone)
    },
    send: (s) => (world.streets && s.street ? world.streets.send(s) : g.town.dismiss(s)),
  }

  // ---- Coming into a place, and leaving it --------------------------------
  function enter() {
    const left = hunt?.now?.officer ? hunt.now : null
    leave()
    here = g.place
    world = g.town.world
    local = world.folk.find((s) => s.zone)?.zone || null
    trail = []
    fresh()
    regards.clear()
    spotted = null
    look = lookOf(g.writing.worn())
    hunt = search({
      world, trail, ways, look: worn, say: tell,
      hidden: () => !!g.ride || !!g.hands?.hidden || !!world.will.storey || world.will.y > 2.2 || !!world.will.motion?.swim || !!indoors(),
      company, joins, taken, over,
      account: (s, h) => known.knows(s, { deed: h.deed, s: 0 })?.marks,
    })
    world.news = news
    world.deed = (d) => pending.push(d)
    world.snub = snub
    off = stir.on((e) => {
      if (e.by === 'will' && (e.kind === 'spill' || e.kind === 'break')) pending.push({ what: e.kind, at: e, thing: spilled(e) })
    })
    if (left) tell(g.ride ? 'The ' + left.title + ' stops at the stairs' : 'You are clear of ' + (left.deed.street || 'them'))
  }
  function leave() {
    if (!world) return
    hunt.stop()
    world.news = world.deed = world.snub = null
    off?.()
    known.save()
    here = world = hunt = off = null
    lines.length = pending.length = 0
  }
  const indoors = () => {
    const room = here.roomAt?.(g.p.x, g.p.z)
    return room && !room.outside && !room.street ? room : null
  }
  const spilled = (e) => (e.kind === 'break' ? 'a door' : e.food === 'apples' ? 'a basket of apples' : e.food === 'water' ? 'a pail of water' : e.food ? 'a load of ' + e.food : 'a load')

  // People Will stands or walks among, going no faster than they do.
  function company() {
    const w = world.will
    if (w.speed > 3.1) return 0
    let n = 0
    for (const s of people()) {
      if (s === hunt.now?.officer || far(s, w) > 3) continue
      // Someone who walks beside him the same way counts as two.
      n += w.speed > 0.4 && s.speed > 0.4 && cos(s.angle - w.angle) > 0.6 ? 2 : 1
    }
    return n
  }
  // Who gives chase, as when a cutpurse runs (src/london/folk/rules.js).
  function joins(s) {
    const kind = s.street?.kind
    if (['watchman', 'constable', 'bellman'].includes(kind)) return true
    if (s.d.female || kind === 'boy' || s.street?.rank === 'gentry' || s.street?.post?.type === 'stall') return false
    if (hasMet(s) && regard(s).sum >= 0) return false
    return world.random() < (s.humour === 'bold' || s.humour === 'quick' ? 0.6 : 0.2)
  }

  // ---- Deeds --------------------------------------------------------------
  // Those who can see a point where Will stands: near, in the light, with
  // nothing between, and not with their back to it.
  function witnesses(at, sure = []) {
    const out = new Set(sure)
    for (const s of people()) {
      const d = far(s, at)
      if (d > eyes[world.period] || out.size >= 12) continue
      if (d > 2.5 && cos(atan2(at.x - s.x, at.z - s.z) - s.angle) < -0.1) continue
      if (sight(s, at)) out.add(s)
    }
    return [...out]
  }
  function write(row, sure) {
    const at = row.at || g.p
    const hit = where()
    const saw = witnesses(at, sure)
    const d = known.add({
      thing: '', of: '', ...row, saw, worn: look, t: now(), place: here.id,
      at: toAtlas(here.id, at.x, at.z), street: streetOf(hit) || here.name,
    })
    if (!d) return null
    d.pence = row.pence || 0
    fresh()
    level()
    known.save()
    return d
  }
  const count = (d) => numbers[min(6, Object.keys(d.saw).length)]
  const seenLine = (d) =>
    count(d) + ' saw you  ·  ' + (d.named ? 'They know you by name' : 'They will look for ' + clothes(d.marks))
  // Somebody runs for the constable, or for the watch after dark.
  function cry(d, crier) {
    if (guarded() || indoors() || g.ride) return null
    const called = hunt.call({
      deed: d, at: { x: g.p.x, z: g.p.z }, crier, officer: world.period === 2 ? 'watch' : 'constable', name: inStreet(d.street),
    })
    if (called) lastCall = g.t
    return called
  }

  // A hand seen in a purse (src/play/thief.js). `viewer` is the witness who
  // cried out. `lost` says whether the goods were taken back on the spot.
  function theft(viewer, item, lost) {
    const s = person(viewer)
    const what = lost ? 'attempt' : 'theft'
    const d = write({
      what, w: ofTheft(item?.kind, item?.pence, !lost), thing: thingOf(item?.kind, item?.label), of: item?.owner || '',
      pence: lost ? 0 : item?.pence || 0,
    }, [s])
    if (!d) return
    if (s.index && !guarded()) {
      world.speak(s, item?.kind === 'purse' && item.owner === s.name ? book.shout.thief[0] : 'Stop thief!', 'street', 'scold', 2.6, 6, world.will)
      world.fuss(world.will, 8, [s])
    }
    if (guarded() || !s.index) return d
    tell(seenLine(d), true, 4)
    // The constable is fetched for a theft from a person, not for a loaf.
    if (item?.actor !== false) cry(d, s)
    return d
  }
  // Who can see a man at work on someone else's crate (src/hands), and what
  // comes of it when one of them calls out.
  function watchers(at) {
    return world && !guarded() && !indoors() ? witnesses(at) : []
  }
  function crate(at, { broken = false, name = 'a crate', by = null } = {}) {
    const s = by || watchers(at)[0]
    if (!s) return null
    const d = write({ what: broken ? 'break' : 'attempt', w: broken ? 0.42 : 0.3, thing: name, at }, [s])
    if (!d) return null
    if (s.index) world.speak(s, broken ? 'That’s none of yours! Stop him!' : 'What are you about there? Thief!', 'street', 'scold', 2.8, 6, world.will)
    world.fuss(at, 8, [s])
    tell(seenLine(d), true, 4)
    cry(d, s)
    return s
  }
  // The witness as the town has them. Someone of a household is not one of
  // the town's people and is only remembered by name.
  function person(viewer) {
    for (const s of people()) if (viewer.id.startsWith('belt-' + s.id + '-')) return s
    return { id: viewer.id, name: viewer.name, x: g.p.x, z: g.p.z, memory: { visits: 0, favour: 0, wrong: 0 } }
  }
  const struck = new Map()
  // What other parts of the game report (world.deed, stir.js).
  function happened(e) {
    const s = e.who
    // He stayed to help up the one he had knocked down.
    if (e.what === 'amends') {
      const d = known.list.findLast((d) => d.what === 'blow' && d.of === s.name)
      if (d) known.settle(d)
      return fresh()
    }
    const row = { what: e.what, at: e.at || (s && { x: s.x, z: s.z }), of: s?.name || '', her: !!s?.d.female, thing: e.thing }
    if (e.what === 'blow') {
      // A second knock within half a minute is no accident.
      const again = g.t - (struck.get(s.id) ?? -99) < 30
      struck.set(s.id, g.t)
      if (again) row.what = 'fight'
    }
    const d = write(row, s ? [s] : [])
    if (!d || guarded()) return
    // They are after him already. One more upset on the way is no news.
    if (hunt.now?.stage === 'after' && !d.good) return
    if (row.what === 'fight') {
      tell(seenLine(d), true, 3.6)
      cry(d, s)
    } else {
      const who = row.her ? 'her' : 'him'
      const did = { returned: 'give it back', chase: 'catch him', helped: 'help ' + who + ' up', blow: 'knock ' + who + ' down', spill: 'spill it', break: 'break it' }
      tell(count(d) + ' saw you ' + (did[row.what] || 'do it'), false, 3)
    }
  }

  // What a constable is fetched for, and what people will not deal with him
  // for. The rest makes them look and step aside.
  const grave = (d) => ['theft', 'attempt', 'fight'].includes(d.what)

  // ---- What people do about it --------------------------------------------
  const face = (s) => cos(atan2(g.p.x - s.x, g.p.z - s.z) - s.angle) > 0.1
  const pick = (list) => list[floor(world.random() * list.length)]
  function react() {
    const t = world.sim.clock
    const list = word()
    if (!list.length || !list.some((q) => q.s || q.deed.saw)) return
    const now = hunt.now
    for (const s of people()) {
      const d = far(s, g.p)
      if (d > 8.5 || s.busy || s.journey || s === now?.officer || now?.helpers.some((h) => h.s === s)) continue
      if (cooled.get(s.id) > g.t) continue
      const r = regard(s)
      if (!r.bad && !r.good && !r.doubt) continue
      if (d > 2 && !face(s)) continue
      if (!sight(s, g.p)) continue
      const speaks = g.t > nextWord && !(s.speech?.until > t)
      if (r.bad && r.sum < 0) {
        cooled.set(s.id, g.t + 24 + 12 * world.random())
        shun(s, r.bad, now, speaks, d)
      } else if (r.good && speaks && d < 5) {
        cooled.set(s.id, g.t + 70)
        nextWord = g.t + 6
        if (now && now.stage !== 'after') world.speak(s, 'The ' + now.kind + ' asks for you. Go another way.', 'street', 'talk', 3.4, 5, world.will)
        else world.speak(s, book.known.favour[2], 'street', 'bow', 2.8, 3, world.will)
      } else if (r.doubt && d < 6) {
        // Half of what they remember. They look twice.
        cooled.set(s.id, g.t + 20)
        if (!s.street?.act) world.order(s, { x: s.x, z: s.z }, world.will, 'listen', t + 1.6)
      }
      return
    }
  }
  function shun(s, q, now, speaks, d) {
    const t = world.sim.clock
    const serious = !q.deed.paid && grave(q.deed)
    const nerve = { bold: 0.7, quick: 0.55, proud: 0.4, wry: 0.25, merry: 0.15 }[s.humour] ?? 0.3
    if (serious && speaks && now?.officer && now.stage !== 'after' && world.random() < nerve) {
      nextWord = g.t + 3
      world.speak(s, 'That’s he! ' + (q.named ? 'Will, the player!' : cap(clothes(look)) + '!'), 'street', 'point', 2.6, 6, world.will)
      if (hunt.cry(world.will)) tell('Someone has pointed you out', true)
      return
    }
    // Known for it, days after or streets away: they may send for him again.
    if (serious && speaks && !now && q.s > 0.22 && g.t - lastCall > 75 && world.random() < nerve * 0.45) {
      nextWord = g.t + 5
      world.speak(s, 'That’s he that took ' + (q.deed.thing || 'it') + '!', 'street', 'point', 2.8, 6, world.will)
      tell(q.named ? 'They know you for ' + (q.deed.thing || 'a blow') + ' ' + inStreet(q.deed.street) : 'They know ' + clothes(q.marks), true, 3.4)
      cry(q.deed, s)
      return
    }
    if (s.street?.act || s.order) return
    // Draw aside, and look.
    const k = d < 3.2 ? 0.9 / max(0.3, d) : 0
    const to = { x: s.x + (s.x - g.p.x) * k, z: s.z + (s.z - g.p.z) * k }
    const clear = k && roadOf(s).clear(to, 0.32) && (!s.zone || s.zone.open(to.x, to.z, 0.32))
    world.order(s, clear ? to : { x: s.x, z: s.z }, world.will, speaks ? 'point' : 'listen', t + 2.6, false, 1.3)
    if (speaks && d < 5) {
      nextWord = g.t + 9
      world.speak(s, pick(q.deed.what === 'blow' || q.deed.what === 'fight' ? ['Stand off from me.', 'Keep your hands to yourself.'] : ['Look to your purse.', 'Keep your hand upon your purse.']), 'street', 'scold', 2.4, 3)
    }
  }
  // Will speaks to someone who holds something against him. They do not
  // stop for him. Returns true if that is the end of it.
  function snub(s) {
    if (!known.list.length) return false
    if (shelter(s)) return true
    const r = regard(s)
    if (!r.bad || r.sum > -0.1 || !grave(r.bad.deed)) return false
    world.speak(s, r.bad.deed.what === 'theft' || r.bad.deed.what === 'attempt' ? 'I’ll have nothing to do with you.' : 'I have nothing to say to you.', 'street', 'scold', 2.8, 6, world.will)
    if (g.t > nextNews) tell('They know about the ' + (r.bad.deed.what === 'fight' ? 'blow' : 'theft') + ' ' + inStreet(r.bad.deed.street))
    return true
  }
  // At their own door, or against a house front if they are of this place.
  function housed(s) {
    if (s.street) return ['shop', 'house'].includes(s.street.post?.type)
    for (let a = 0; a < 6.2; a += 0.785) if (!here.free(s.x + 2.6 * Math.sin(a), s.z + 2.6 * cos(a), 0.1)) return true
    return false
  }
  // While he is looked for, a friend at a door lets him in.
  function shelter(s) {
    const now = hunt.now
    if (!now?.officer || now.stage === 'after' || now.stage === 'held' || now.sees) return false
    if (!(friend(s) || regard(s).sum > 0.1) || !housed(s)) return false
    converse(s, 'The ' + now.title + ' asks for you. Step in here a while.', [
      ['Go in', () => {
        close()
        spend(20)
        hunt.free('hidden')
        hunt.stop()
        tell('Twenty minutes behind the door  ·  The ' + now.title + ' has gone by', false, 3.4)
      }],
    ], 'Stay in the street')
    return true
  }

  // Two people stop to talk near Will (population.js `pair`). If one knows
  // something the other has not heard, that is what they talk of.
  function news(a, b) {
    if (!known.list.length || g.t < nextNews || !a.id || !b.id) return null
    const q = known.tell(a, b, word(), now()) || known.tell(b, a, word(), now())
    if (!q) return null
    nextNews = g.t + 14
    regards.delete(a.id)
    regards.delete(b.id)
    return q.lines
  }

  // ---- Held ---------------------------------------------------------------
  function converse(s, line, choices = [], last = 'Leave') {
    g.town.attend(s)
    g.focus = g.town.figure(s).actor
    display('speech', s.title, s.name, '<p>“' + line.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '”</p>', [...choices, [last, close]])
  }
  function spend(minutes) {
    clock.spend(minutes)
    g.writing.drift(minutes)
    if (world.period !== g.period) g.town.day(g.period)
    fresh()
  }
  let held = null
  function taken(by, h) {
    const d = h.deed
    lines.length = 0
    held = { by, h, done: false }
    const officer = by === h.officer
    const choices = []
    const free = (line, how) => {
      held.done = true
      known.settle(d)
      converse(by, line, [], 'Go')
      hunt.free(how)
      known.save()
      fresh()
    }
    const goods = g.thief.count
    if (goods || (d.what === 'theft' && d.pence && g.writing.purse().pence >= d.pence)) {
      choices.push(['Give it back' + (goods ? '' : '  ·  ' + d.pence + 'd'), () => {
        if (goods) g.thief.drop()
        else g.writing.takings([{ pence: -d.pence }], 0, 'gave back ' + d.thing)
        free('See it be the last. Now get you gone.', 'gave')
      }])
    }
    const fee = round(4 + 16 * d.w)
    if (!goods && g.writing.purse().pence >= fee) {
      choices.push(['Pay for the harm  ·  ' + fee + 'd', () => {
        g.writing.takings([{ pence: -fee }], 0, 'paid for ' + (d.thing || 'a blow'))
        free('That will mend it. Do it again, and you go to ' + (prisons[here.id]?.short || prisons[here.id]?.name || 'the cage') + '.', 'paid')
      }])
    }
    const friend = speaksFor(by)
    if (friend) {
      choices.push(['Ask ' + friend.name.split(' ')[0] + ' to speak for you', () => {
        friend.memory.favour--
        g.thief.drop()
        world.speak(friend, 'I know him. He is an honest man.', 'street', 'talk', 3, 7, by)
        free('Then I take your word for him. Go, and go quietly.', 'spoken')
      }])
    }
    choices.push(['Run', () => {
      held.done = true
      close()
      known.worsen(d, 0.1)
      hunt.bolt(1.8)
      tell('Get out of his sight', true, 2)
    }])
    choices.push(['Go with him  ·  three hours', () => lockup(by, d)])
    // The last button of the panel closes it. Here that is Run.
    g.town.attend(by)
    g.focus = g.town.figure(by).actor
    display('speech', by.title, by.name, '<p>“' + (officer ? 'Stand still.' : 'I have him!') + ' They say you ' + accused(d) + '. What say you?”</p>', choices)
  }
  const accused = (d) => ({ theft: 'took ' + d.thing, attempt: 'put your hand to ' + d.thing }[d.what] || 'struck a ' + (d.her ? 'woman' : 'man'))
  // Someone within call who thinks well of him.
  function speaksFor(by) {
    let best = null, d = 11
    for (const s of people()) {
      if (s === by || s.journey || !friend(s)) continue
      if (far(s, g.p) < d) {
        d = far(s, g.p)
        best = s
      }
    }
    return best
  }
  // Three hours shut up, and the goods gone. He is let out at the door of
  // the prison where it stands in this part of the game, else where he was.
  const prisons = {
    city: { name: 'the Compter in the Poultry', short: 'the Compter', at: [2.6, 84, 0.2] },
    helen: { name: 'the Compter in the Poultry', short: 'the Compter' },
    bank: { name: 'the Clink' },
  }
  function lockup(by, d) {
    held.done = true
    close()
    const lost = g.thief.drop()
    if (!lost && d.pence) g.writing.takings([{ pence: -min(d.pence, g.writing.purse().pence) }], 0, 'gave up ' + d.thing)
    by.memory.visits++
    d.named = true
    known.settle(d)
    hunt.free('locked')
    hunt.stop()
    spend(180)
    const jail = prisons[here.id]
    if (jail?.at && here.free(jail.at[0], jail.at[1], 0.3)) place(jail.at[0], jail.at[1], jail.at[2], 0.06)
    known.save()
    tell('Three hours in ' + (jail?.name || 'the cage') + '  ·  They let you go', false, 4.5)
  }
  function over(h, how) {
    if (how === 'away') tell('You are clear of ' + (h.deed.street || 'them'))
    fresh()
    known.save()
  }

  // ---- Each frame ----------------------------------------------------------
  // Will's way, a point every three metres, with whether anyone saw him pass.
  function track() {
    const w = world.will, last = trail.at(-1)
    if (last && far(last, w) < 3 && same(last.look, look)) return
    if (g.ride || w.away) return
    const point = { x: w.x, z: w.z, t: world.sim.clock, look, seen: false, named: false }
    if (!indoors() && w.y < 2.2) {
      // A man who runs is looked at. One who walks is noticed close by, and
      // among others hardly at all.
      const reach = company() >= 3 ? 2.4 : w.speed > 3.4 ? eyes[world.period] : 0.55 * eyes[world.period]
      for (const s of people()) {
        const d = far(s, w)
        if (d > reach || (hasMet(s) && s.memory.favour > s.memory.wrong)) continue
        if (d > 2 && cos(atan2(w.x - s.x, w.z - s.z) - s.angle) < 0) continue
        if (!sight(s, w)) continue
        point.seen = true
        if (hasMet(s)) point.named = !!hunt.now?.deed.named
        if (point.named || !hunt.now?.deed.named) break
      }
    }
    trail.push(point)
    if (trail.length > 90) {
      trail.shift()
      if (hunt.now) hunt.now.next--
    }
  }
  // He has changed his clothes. Whoever watches him do it is not fooled.
  function changed(next) {
    look = next
    fresh()
    let saw = 0
    if (known.list.length && world && !guarded() && !indoors())
      for (const s of witnesses(g.p)) {
        if (s === hunt.now?.officer) continue
        if (known.sawChange(s, look, word())) saw++
      }
    if (saw) tell(numbers[min(6, saw)] + ' saw you change')
    else if (hunt.now) tell('Nobody saw you change')
    fresh()
    level()
  }

  function update(dt) {
    if (here !== g.place || world !== g.town?.world) enter()
    if (lines.length && !g.mode && (lines[0].time -= dt) <= 0) lines.shift()
    if (g.mode) return
    // The panel was shut without an answer: he makes off.
    if (held && !held.done) {
      const { h } = held
      held = null
      known.worsen(h.deed, 0.1)
      if (hunt.now === h) hunt.bolt(1.8)
    } else held = null
    const next = lookOf(g.writing.worn())
    if (!same(next, look)) changed(next)
    while (pending.length) happened(pending.shift())
    if (guarded() && here.heist) return
    if (unread.length) strength(unread.pop(), where(), now())
    beat += dt
    if (!known.list.length && !hunt.now) {
      if (beat > 0.25) {
        beat = 0
        track()
        if (heat) level()
      }
      hunt.step(dt)
      return
    }
    if (beat > 0.25) {
      beat = 0
      track()
      if (g.t > nextLook) {
        nextLook = g.t + 0.5
        if (!g.ride && !guarded()) react()
        level()
      }
      roads()
    }
    if (g.ride && hunt.now && hunt.now.stage !== 'called') {
      tell('The ' + hunt.now.title + ' stops at the stairs')
      hunt.free('boat')
    }
    hunt.step(dt)
  }
  // The travellers carry it to other districts, every ten minutes of the clock.
  function roads() {
    const t = now()
    if (!carried || t < carried) carried = t
    if (t - carried < 10) return
    for (carried = max(carried + 10, t - 1440); carried <= t; carried += 15)
      for (const s of travellers('city')) {
        const at = s.journey.sample(carried)
        if (at) known.pass(s.id, { at: [at.n, at.e], place: 'city', hit: nearestStreet([at.n, at.e]) }, carried)
      }
    carried = t
    known.save()
  }

  // An older save had only the number. It becomes one old theft that nobody
  // can describe, as strong as the number was, and dies away like any other.
  const old = g.writing.purse().heat
  if (old > 4 && !known.list.length) {
    known.list.push({
      id: 'deed-0', kind: 'deed', what: 'theft', good: false, w: min(0.9, old / 100), thing: 'a theft', of: '', her: false, pence: 0,
      at: toAtlas(g.place.id, g.p.x, g.p.z).map(round), place: g.place.id, street: streetOf(spot(toAtlas(g.place.id, g.p.x, g.p.z), g.place.id)),
      t: round(now()), marks: null, named: false, saw: {},
    })
  }

  return {
    update,
    leave,
    theft,
    watchers,
    crate,
    // What this person thinks of him: below nothing is bad.
    liked: (s) => (world && known.list.length ? regard(s).sum : 0),
    // The deed of his that weighs most with them, told as they would tell it.
    knows(s) {
      if (!world || !known.list.length) return ''
      const { bad, good } = regard(s), most = (bad?.s || 0) >= (good?.s || 0) ? bad : good
      return most ? told(most.deed).replace(/^Did you \w+\? /, '') : ''
    },
    tell,
    refuses: (s) => !!(s && world?.snub?.(s)),
    // Whether this person keeps a hand on their purse.
    wary(id) {
      if (!known.list.length || !world) return false
      for (const s of people())
        if (id.startsWith('belt-' + s.id + '-')) {
          const r = regard(s)
          return !!r.bad && r.sum < 0 && ['theft', 'attempt'].includes(r.bad.deed.what)
        }
      return false
    },
    get line() {
      return lines[0] || null
    },
    // For the watching eye: what the search is at, how sure he is, and
    // whether it is danger.
    get status() {
      const h = hunt?.now
      if (!h?.officer || h.stage === 'held') return null
      const who = 'The ' + h.title
      if (h.stage === 'after') return { text: who + ' is after you', sure: h.sees ? 1 : 0.6, hot: true }
      if (h.notice > 0.04) return { text: who + ' looks at you', sure: h.notice, hot: true }
      return { text: who + (h.stage === 'coming' ? ' is coming' : h.stage === 'asking' ? ' is asking' : ' is looking for you'), sure: 0, hot: false }
    },
    sought: () => (known.list.length && here ? known.sought(lookOf(g.writing.worn()), word()) : ''),
    debug: () => ({
      deeds: known.list, heat, look, trail: trail.length, line: lines[0]?.text, said: said.map((q) => ({ id: q.deed.id, s: q.s, named: q.named, marks: q.marks })),
      hunt: hunt?.now && {
        stage: hunt.now.stage, notice: hunt.now.notice, sees: hunt.now.sees, chases: hunt.now.chases,
        officer: hunt.now.officer && { id: hunt.now.officer.id, name: hunt.now.officer.name, x: hunt.now.officer.x, z: hunt.now.officer.z, speed: hunt.now.officer.speed },
        helpers: hunt.now.helpers.length, at: hunt.now.at, from: hunt.now.from,
      },
    }),
    // For tests.
    known,
    get search() {
      return hunt
    },
  }
}
