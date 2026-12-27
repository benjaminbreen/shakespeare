import { playTune, sayLine } from '../sound.js'
import { surveyPlace } from '../world/survey.js'
import { toAtlas, fromAtlas, regions } from '../world/atlas.js'
import { waymarks } from '../world/sites.js'
import { journeys } from '../world/journey.js'
import { rememberRooms } from './house-life.js'
// Going from one walk to another, the views of Bankside, and keeping the
// City walk in the browser.
import { roads } from './roads.js'
import { readWalk, saveWalk } from '../cheap/save.js'
import { prune } from '../things/labels.js'
import { objectMemory } from '../things/memory.js'
import { settlement, walks, shops, prepareSettlement } from '../places/settlements.js'
import { startFlight, inFlight } from './flight.js'
import { openHouseSteps } from '../houses/household.js'
import { generated } from '../places/place.js'
import { settle } from '../town/settle.js'
import { streetMemories } from '../town/memory.js'
import { atPitch } from '../town/journeys.js'
import { journal, street } from '../cheap/street.js'
import { prepareMarket } from '../cheap/market.js'
import { G, $, params, vec } from './session.js'
import { scene, renderer, cam } from './stage.js'
import { fitting, wardrobe, place } from './player.js'
import { say, display, close, roam, record, inspect } from './panels.js'
import { bank, endRide, wherry } from '../places/bankside.js'
import { cross } from './crossing.js'
import { riverInSight } from '../world/thames.js'
import * as country from '../country/index.js'
import { quarterOf } from '../london/city.js'
import { curtain } from '../london/curtain.js'
import { clock } from '../world/clock.js'
import { passers } from '../places/passers.js'
import { octoberEvening } from '../houses/day.js'
import { restoreClock, keepClock, openAt } from '../world/time.js'
import { newGame, pickBeginning, clearOf } from './beginnings.js'
import { save } from '../world/save.js'
import { hasten } from './slices.js'
import { S, settings } from '../settings.js'

const memories = streetMemories(save)
// The people of a place and Will among them, on the town engine. The City
// builds its own with its story (raiseCity). A generated walk's town goes
// when the walk is taken down; Bankside's stays, as Bankside does.
function settled(here, district) {
  surveyPlace(here, district?.rooms, G.seed)
  const people = here.folk?.(G.seed) || { cast: [] }
  here.keepMemories = memories(here.id, G.seed, people.cast)
  here.town = settle(here, {
    actor: G.will,
    shadow: G.avatarShade,
    ui: { heading: () => G.yaw, say },
    seed: G.seed,
    people,
    talk: here.talk && ((s) => here.talk(s, G)),
  })
  // Southwark's surveyed streets share Bankside's town (london/layers.js).
  // A village has the same layers for what lies about in it (clutter/).
  const layers = here === bank ? quarterOf('bank') : district?.clutter
  if (layers) {
    const t = here.town
    // Southwark's street people speak to Will in the same close view as
    // everyone else in the game.
    const converse = (s, line, choices = []) => {
      t.attend(s)
      G.focus = t.figure(s).actor
      display('speech', s.title, s.name, '<p>“' + line.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '”</p>', [...choices, ['Leave', close]])
    }
    layers.attach({ sim: t.world.sim, town: t, world: t.world, effect: t.effect, layout: () => t.world.layout, root: t.groups.things, will: t.world.will, hour: () => t.world.period, seed: G.seed, converse })
  }
  if (here !== bank) {
    // The rest have their passers-by from src/places/passers.js.
    here.town.fill(passers(here, () => G.weather === 2))
    const dispose = here.dispose
    here.dispose = () => {
      district?.clutter?.detach()
      here.town.dispose()
      dispose()
    }
  }
  return here
}

// When the City walk is next saved, and whether saving has already failed once.
export let deadline = 0,
  warned = false

export function remember(leaving = false) {
  const { city } = G
  deadline = G.t + 6
  // Keep the clock everywhere. The City and each household also save the walk.
  G.place.household?.remember(G)
  rememberRooms(leaving === true)
  const objectsSaved = G.props?.remember?.()
  keepClock()
  const level = G.place.entries?.upper
  const upstairs = level && !G.walker.motion.climb ? [G.p.x,G.p.z,G.yaw,G.pitch,level.y] : null
  const bankPoint = G.place === bank && !G.ride && !G.inspecting && !upstairs
    ? [G.p.x, G.p.z, G.yaw, G.pitch] : null
  const id = G.place.id
  const position = G.inspecting || G.ride || G.walker.motion.climb ? null :
    { id, at:toAtlas(id,G.p.x,G.p.z), yaw:G.yaw, pitch:G.pitch, weather:G.weather, first:G.first }
  save.note({ place:id, seed:G.district?.seed ?? G.seed, upstairs, bankPoint, position })
  const ok = city
    ? saveWalk(city, G.bookOfCheap, {
        yaw: G.yaw,
        pitch: G.pitch,
        first: G.first,
        weather: G.weather,
        zoom: G.zoom,
        upper: G.place.entries?.upper?.y,
      })
    : G.place.keepMemories()
  if ((!ok || objectsSaved === false) && !warned) {
    warned = true
    say('Storage unavailable. This walk will last until you close the page.')
  }
}

// What a generated walk may ask of the game.
const game = { playTune, sayLine, get will() { return G.will }, say, display, close, remember, record, inspect, visit, place, roam, cross }
// Bankside's views, in the order of the number keys 1 to 6.
const views = ['lane', 'inn', 'stairs', 'bridge', 'back', 'will']

// London is the City and Bankside together, in one set of numbers
// (src/world/thames.js). While Will is on one shore the other stays built
// and is drawn from across the river. Bankside is built once at the start
// and only ever hidden. The City is built when London first needs it.
// `kept` holds it while Will is on Bankside or on the water: its district,
// its place and its street with all its people.
let kept = null
const eye = vec()

// Build the City: its district, its place, its book and its street.
// `fresh` forgets the walk kept in the browser. Will's figure is lent to
// the street, so he is put back where he stood.
function raiseCity(fresh, prepared, market) {
  const at = G.p.clone(),
    turn = G.will.root.rotation.y
  if (fresh) {
    const objects = objectMemory('city', G.seed)
    objects.clear()
    objects.flush()
  }
  const district = prepared ?? settlement('city', G.seed)
  const here = generated(district, game)
  surveyPlace(here, district.rooms, G.seed)
  if (!prepared) scene.add(district.root)
  country.middle(district.plots)
  const book = (G.bookOfCheap = journal(say, G.bookOfCheap?.clips))
  let saved = fresh ? null : readWalk(G.seed)
  if (saved) {
    book.lines = saved.lines.filter((q) => q && typeof q.line === 'string')
    book.leaves = saved.leaves || []
    if (saved.twoCups) book.twoCups = { ...saved.twoCups }
  }
  const city = street(district, G.will, G.avatarShade, wardrobe, book, {
    openNotes: (shelf) => G.writing?.book(shelf),
    countNotes: () => G.writing?.count(),
    saved,
    say,
    display,
    close,
    portrait: (a) => (G.focus = a),
    heading: () => G.yaw,
    // The City's solid boxes change with the hour: the booths come down.
    layout: (blocks) => (here.blocks = blocks),
    // Where Will may stand beyond the market: clear of the surveyed houses,
    // garden walls and trees.
    footing: (x, z, r, y) => here.free(x, z, r, y),
  }, market)
  here.town = city
  city.day(G.period)
  if (!city.restored) saved = null
  G.p.copy(at)
  G.will.root.rotation.y = turn
  return { district, place: here, city, saved }
}
// Take the City down for good: on leaving London, or for a new walk.
function razeCity(c) {
  c.city.dispose()
  c.place.dispose()
}
// Leave whatever place Will is in. Bankside is hidden, a generated walk
// is taken down, and the City is kept if Will stays in London.
function leave(stay) {
  approaches.clear()
  G.props?.warp()
  G.thief?.reset()
  remember(true)
  G.town.leave()
  if (G.city && stay) kept = { district: G.district, place: G.place, city: G.city }
  else if (G.city) razeCity({ city: G.city, place: G.place })
  else G.place.dispose()
  G.city = null
  G.district = null
}

// Bankside takes Will: from another walk, or from the City when he steps
// into the wherry at Paul's Wharf.
export function toBank() {
  if (G.place === bank) return
  journey('bank')
  leave(true)
  G.place = bank
  bank.root.visible = true
  bank.town.leave(false)
  $('county').textContent = bank.label
}

// There is one wherry. It lies on the shore Will is on: at the foot of
// Paul's Wharf stairs while he is in the City, and at one of Bankside's
// stairs while he is there.
function moor() {
  if (G.city) G.dock = 'north'
  else if (G.dock === 'north') G.dock = 0
}

// Bankside's numbered views or a named stop from the map.
export function reset(n = 1) {
  G.thief?.reset()
  toBank()
  G.inspecting = n === 6
  close()
  if (G.ride) endRide()
  // The wherry waits at the stairs Will is sent to.
  if (n === 3 || n === 'stairs') G.dock = 0
  if (n === 4 || n === 'bridge') G.dock = 1
  if (n === 6) G.first = false
  const at = bank.starts[typeof n === 'string' ? n : views[n - 1]]
  if (at) place(...at)
  if (n === 6) {
    G.will.root.rotation.y = 0.25
    G.boom = 1.55
  }
  moor()
}

function journey(id) {
  if (!G.writing || (id === 'windsor') === (G.place.id === 'windsor')) return
  clock.spend(240)
  G.writing.drift(240)
  if (!inFlight()) say('Four hours on the road · ' + (id === 'windsor' ? 'Windsor' : 'Back in London'))
}

// `built` is what was made ahead while the game opens: the City's district and
// market, or another walk's district and household.
export function visit(id, shop = null, fresh = false, resume = false, built = null) {
  G.thief?.reset()
  if (!Object.hasOwn(walks, id)) {
    reset()
    return
  }
  close()
  if (G.ride) endRide()
  G.inspecting = false
  const change = id !== G.district?.id || G.seed !== G.district.seed || fresh
  let saved = null,
    back = false
  if (change) {
    if (!resume) journey(id)
    leave(false)
    if (id === 'city') {
      // The City as it was kept across the river, or built now.
      if (kept && (fresh || kept.district.seed !== G.seed)) {
        razeCity(kept)
        kept = null
      }
      back = !!kept
      const c = kept || raiseCity(fresh, built?.district, built?.market)
      kept = null
      G.district = c.district
      G.place = c.place
      G.city = c.city
      c.district.fromRiver(false)
      c.city.leave(false)
      saved = c.saved || null
      if (saved) {
        // A walk kept before the clock was saved carries its own hour.
        if (resume && !restoreClock() && saved.world.period !== G.period) G.period = saved.world.period
        if (resume) {
          G.first = saved.camera.first
          G.weather = saved.camera.weather
        }
        ;({ yaw: G.yaw, pitch: G.pitch, zoom: G.zoom } = saved.camera)
        G.boom = G.zoom
      }
      G.city.day(G.period)
      deadline = G.t + 6
    } else {
      // Outside London neither shore is drawn.
      if (kept) razeCity(kept)
      kept = null
      bank.root.visible = false
      const next = built?.district || settlement(id, G.seed)
      G.district = next
      G.place = settled(generated(next, game, built?.household), next)
      scene.add(next.root)
    }
    prune()
  }
  const { place: here, city, p } = G
  $('county').textContent = here.label
  const door = G.district.rooms.find((q) => q.key === shop)
  if ((saved || back) && !shop) {
    // Where Will last stood in the City: in the walk kept in the browser,
    // or where he left it for the river.
    const w = city.world.will
    if (Number.isFinite(saved?.camera?.upper)) here.setDown(w.x,w.z,saved.camera.upper)
    p.set(w.x, here.groundAt(w.x, w.z), w.z)
    G.will.root.rotation.y = w.angle
    if (back || here.entries?.upper) city.warp(w.x, w.z, w.angle)
    if (!G.arriving) here.stream.update(p, true)
  } else {
    const reload = performance.getEntriesByType('navigation')[0]?.type === 'reload'
    const at = resume && (!shop || reload) && here.household?.resume()
    place(...(at || (Object.hasOwn(here.starts, shop) ? here.starts[shop] : here.starts.start)))
  }
  here.heist?.start(G)
  if (city) city.day(G.period)
  if (door) roam()
  moor()
}

// What stands round a point in London, built a part at a time. The City is kept
// while Will is on Bankside.
const streets = (id, at) => (id === 'bank' ? bank : G.city ? G.place : kept?.place)?.stream?.arrive?.(at)

// Named map journeys use the same arrivals as the travel book. The
// Windsor crossing already advances time in journey(). Save both ends,
// including travel within a single district.
export function travelTo(uid, trip, onArrive = null) {
  const q = waymarks.get(uid)
  if (!q || !trip || G.ride) return
  const road = (q.id === 'windsor') !== (G.place.id === 'windsor')
  const announce = q.name + '  ·  ' + (road ? 'Four hours on the road' : trip.minutes + ' min ' + trip.mode.toLowerCase())
  startFlight({
    destId: q.id,
    destName: q.name,
    destAt: q.at,
    destPoint: q.point,
    trip,
    road,
    announce,
    ahead: streets,
    commit() {
      if (q.id === G.place.id) {
        G.props?.warp()
        remember(true)
      }
      if (q.id === 'bank') reset(q.key)
      else visit(q.id, q.key)
      if (!road) {
        clock.spend(trip.minutes)
        G.writing?.drift(trip.minutes)
      }
      if (G.town.world.period !== G.period) G.town.day(G.period)
      remember()
    },
    onArrive,
  })
}

// Fast travel from the Travel panel (G) or parish shortcuts, reusing the same
// aerial route animation while preserving each shortcut's existing arrival
// and clock behaviour.
export function fastTravel(id, key = null) {
  if (G.ride) return
  const resolved = id === 'bank'
    ? (typeof key === 'number' ? views[key - 1] || 'lane' : key || 'lane')
    : key
  const uid = id + '.' + (resolved || 'start')
  const q = waymarks.get(uid)
  let destAt = q?.at || null
  let destPoint = q?.point || null
  let destName = q?.name || ''
  if (!destAt) {
    if (id === 'bank') {
      destAt = bank.starts[resolved] || bank.starts.lane
      destName = destName || 'Bankside'
    } else if (id === G.place.id && resolved && Object.hasOwn(G.place.starts, resolved)) {
      destAt = G.place.starts[resolved]
      destName = shops[resolved] || walks[id]?.name || regions[id]?.name || ''
    } else if (id === 'city' && kept && resolved && Object.hasOwn(kept.place.starts, resolved)) {
      destAt = kept.place.starts[resolved]
      destName = shops[resolved] || walks.city.name
    } else {
      destAt = regions[id]?.start || null
      destName = (resolved && shops[resolved]) || walks[id]?.name || regions[id]?.name || ''
    }
    if (destAt) destPoint = toAtlas(id, destAt[0], destAt[1])
  }
  const road = (id === 'windsor') !== (G.place.id === 'windsor')
  const startAtlas = toAtlas(G.place.id, G.p.x, G.p.z)
  const trip = destPoint ? journeys(G.place.id, startAtlas, { id, point: destPoint })[0] || null : null
  const announce = road
    ? 'Four hours on the road · ' + (id === 'windsor' ? 'Windsor' : 'Back in London')
    : ''
  close()
  startFlight({
    destId: id,
    destName,
    destAt,
    destPoint,
    trip,
    road,
    announce,
    ahead: streets,
    commit() {
      if (id === 'bank') reset(resolved)
      else visit(id, resolved)
    },
  })
}

// Street or neighbourhood name beneath a world point during aerial flights,
// checking both London shores so the HUD updates live as Will crosses the Thames.
export function placeNameAt(point) {
  if (!point) return G.place.placeName(G.p)
  if (inLondon()) {
    if (point.x < country.midstream(point.z)) return bank.placeName(point)
    return (G.city ? G.place : kept?.place)?.placeName(point) || 'London'
  }
  return G.place.placeName(point)
}

// On foot, the departing walk stays available for the return journey.
// It keeps the same actors, rooms and story. The next walk has its own
// coordinate frame but shares the clock, player and direction of travel.
const approaches = roads({ add(root) { scene.add(root) } }, function* (district) {
  if (district.id === 'city') {
    const market = yield* prepareMarket(district.root, district.seed)
    const c = raiseCity(false, district, market)
    c.city.leave()
    $('county').textContent = G.place.label
    return c
  }
  const household = district.house ? yield* openHouseSteps(district,game) : null
  const here = settled(generated(district,game,household), district)
  // Will is not here yet.
  here.town.leave()
  return {place: here}
})

function enterRoad(row,gate) {
  const actor = G.walker
  const [x,z] = gate.point(G.p.x,G.p.z)
  const [vx,vz] = gate.vector(actor.vx,actor.vz)
  const angle = G.will.root.rotation.y + gate.angle
  const speed = G.moving
  const yaw = G.yaw - gate.angle
  const step = G.town.drawn(actor)?.body
  const carried = G.props?.depart(gate)
  G.thief?.reset()
  remember()
  G.town.leave()
  G.district = row.district
  G.place = row.place
  G.city = row.city || null
  G.district.root.visible = true
  $('county').textContent = G.place.label
  G.town.leave(false)
  G.town.day(G.period)
  place(x,z,yaw,G.pitch,0,true)
  // Will walks on as he was: the same pace, heading and stride.
  Object.assign(G.walker,{vx,vz,speed,angle})
  G.town.stride(step, gate.point, gate.vector, gate.angle)
  G.will.root.rotation.y = angle
  G.moving = speed
  G.props?.arrive(carried)
  G.target = null
  moor()
  remember()
}

// Both London towns are already alive in the same coordinate system.
// Move control once, past a small overlap, even in mid-stroke or mid-jump.
const same = (x, z) => [x, z]
const reach = { point: same, vector: same, angle: 0 }
function changeBank() {
  const { walker, town, p, moving, city } = G
  const { x, y, z } = p
  const body = town.drawn(walker)?.body
  const carried = G.props?.depart(reach)
  G.thief?.reset()
  remember()
  town.leave()
  if (city) {
    approaches.clear()
    kept = { district: G.district, place: G.place, city }
    G.district = G.city = null
    G.place = bank
    bank.root.visible = true
  } else {
    G.city = kept.city
    G.district = kept.district
    G.place = kept.place
    kept = null
    G.district.fromRiver(false)
  }
  const next = G.town
  next.leave(false)
  if (next.world.period !== G.period) next.day(G.period)
  G.place.setDown(x, z)
  next.warp(x, z, walker.angle)
  for (const k of ['vx','vz','speed','turn','brake','lean','dx','dz','y','freeFeet','motion','diving'])
    G.walker[k] = walker[k]
  next.stride(body, same, same, 0)
  p.set(x, y, z)
  G.moving = moving
  G.props?.arrive(carried)
  G.target = null
  $('county').textContent = G.place.label
  moor()
  remember()
}

export function onFoot() {
  if (!G.mode && !G.ride && !G.inspecting &&
    (G.city ? G.p.x < country.midstream(G.p.z) - .45 : G.place === bank && kept && G.p.x > country.midstream(G.p.z) + .45)) {
    changeBank()
    return
  }
  approaches.step(G,enterRoad)
}

// Each frame in London, keep the other shore in sight. On Bankside and on
// the water that is the City: its streets and roofs by their distance from
// where Will is watching, and its people while he is near enough to see
// them. In the City it is Bankside, the boats on the reach and the wherry
// at Paul's Wharf, from wherever the river can be seen.
export function shores(dt, focus = null) {
  const at = focus || G.p
  country.update(at, inLondon(), G.t, { speed: G.moving || 0, riding: !!G.ride, night: G.period === 2 })
  if (G.place === bank) {
    // The first time Will stands on Bankside the City is built behind it.
    if (!kept && !G.inspecting && !fitting) {
      kept = raiseCity(false)
      kept.city.leave()
      $('county').textContent = bank.label
      prune()
    }
    if (!kept) return
    // Its people keep the hour, so those who go home at dusk are not seen
    // on the wharf from the river at night.
    if (kept.city.world.period !== G.period) kept.city.day(G.period)
    if (focus) eye.copy(focus)
    else if (G.ride) G.will.root.getWorldPosition(eye)
    else eye.copy(G.p)
    kept.district.fromRiver(!focus)
    kept.place.stream.update(eye)
    kept.district.update(G.t, eye)
    // The City's people keep their day while Will is across the river.
    kept.city.apart(dt, eye)
    if (focus) front.lift()
    else front.update(kept.district.root, cam.position)
    return
  }
  front.lift()
  if (G.city) {
    const seen = !!focus || riverInSight(at.x) || country.beyond(at.x, at.z) > 0
    bank.root.visible = seen
    if (seen) {
      bank.update(G.t, dt, G, focus)
      wherry(dt)
    }
    // Bankside's people go about their day while Will is in the City.
    if (bank.town.world.period !== G.period) bank.town.day(G.period)
    bank.town.apart(dt, at)
  }
}

const inLondon = () => G.place === bank || !!G.city
// What the houses along the wharves hide from him across the river.
const front = curtain()

// Set Will down somewhere, then build what he sees in parts.
function* settleIn(go) {
  G.arriving = true
  try {
    go()
  } finally {
    G.arriving = false
  }
  yield
  yield* arrive()
}

// What the stream would build at once where Will stands, in parts.
function* arrive() {
  const { stream } = G.place
  if (stream?.arrive) yield* stream.arrive({ x: G.p.x, y: G.p.y, z: G.p.z, yaw: G.yaw })
  stream?.update(G.p, true)
  yield
  yield* country.begin(scene, renderer)
  yield* country.arrive(G.p, inLondon())
}

// The City's district and its market, a part at a time.
function* prepareCity() {
  const district = yield* prepareSettlement('city', G.seed)
  scene.add(district.root)
  yield
  const market = yield* prepareMarket(district.root, district.seed)
  yield
  return { district, market }
}

// A walk out of town and its household, likewise, a part at a time.
function* prepareWalk(id) {
  const district = yield* prepareSettlement(id, G.seed)
  yield
  const household = district.house ? yield* openHouseSteps(district, game) : null
  return { district, household }
}

// Save the City walk when the page is hidden, then go to the first place:
// Bankside, a fitting from the Character Lab, or the walk the page names.
// Where the game will open, asked before it does (game/warm.js). A new game
// begins somewhere in London at an hour of its own.
let begins
const beginning = () => (begins === undefined ? (begins = !fitting && !wardrobe && newGame(save) ? pickBeginning() : null) : begins)
export const bound = () =>
  location.hash ? 'bank' : params.get('place') || document.body.dataset.tour || (params.has('room') && 'city') || beginning()?.place || save.meta()?.place || 'bank'

export function* startTravel() {
  // The hour first, so the first place opens in its light. In the checks
  // time stands still unless the address sets the length of a day.
  if (document.body.dataset.audience) {
    clock.minutes = octoberEvening
    keepClock()
    G.first=true
  }
  beginning()
  if (begins) {
    openAt(begins.minutes)
    // Until the player presses Begin there is no game to save (front.js).
    save.hold()
  }
  restoreClock()
  const stepped = params.has('check') && !/light\.dayLength/.test(params.get('set') || '')
  clock.dayLength = stepped ? 0 : S.light.dayLength
  settings.on((key, value) => {
    if (key === 'light.dayLength') clock.dayLength = value
  })
  addEventListener('pagehide', remember)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) remember()
  })
  settled(bank)
  yield
  // Will is put on Bankside whatever comes next. If he is going on from
  // there at once, the houses round him are not built: leaving Bankside
  // would only put them away again.
  const leaving = params.get('place') || document.body.dataset.tour || begins?.place
  G.arriving = true
  reset(fitting ? 6 : begins?.place === 'bank' ? begins.stop : 1)
  G.arriving = false
  yield
  if (!leaving || leaving === 'bank') yield* arrive()
  // A new game goes where it begins (beginnings.js). An address or an offline
  // page that names a place goes there, and a plain start goes where the save
  // says Will was. A room named at the front door without a place is one of the
  // City's. Anything else is left in the lane on Bankside, where reset() put him.
  const last = save.meta()
  const keptPlace = fitting || wardrobe ? null : last?.place
  const upstairs = save.meta()?.upstairs
  const initial =
    params.get('place') ||
    document.body.dataset.tour ||
    begins?.place ||
    (Object.hasOwn(walks, keptPlace) || keptPlace === 'bank' ? keptPlace : undefined)
  const frontDoor = location.pathname === '/' && !fitting && !wardrobe
  if (initial && initial !== 'bank') {
    const built =
      initial === 'city' ? yield* prepareCity() : Object.hasOwn(walks, initial) ? yield* prepareWalk(initial) : null
    const stop = begins ? begins.stop : initial === 'city' && readWalk(G.seed) ? null : document.body.dataset.stop
    yield* settleIn(() => visit(initial, params.get('room') || stop, false, true, built))
  } else if (!initial && frontDoor && params.has('room')) {
    const built = yield* prepareCity()
    yield* settleIn(() => visit('city', params.get('room'), false, false, built))
  }
  // On Bankside the City is built behind Will. Built here, it does not
  // hold up his first step (shores).
  if (G.place === bank && !kept && !G.inspecting && !fitting) {
    const built = yield* prepareCity()
    kept = raiseCity(false, built.district, built.market)
    kept.city.leave()
    $('county').textContent = bank.label
    prune()
    yield
  }
  if (begins && begins.stop !== 'chamber') {
    const { p, place: here, town } = G
    const at = clearOf([...town.onStreet, ...atPitch(here.id)], [p.x, p.z], (x, z) => here.free(x, z, 0.5) && Math.abs(here.groundAt(x, z) - here.groundAt(p.x, p.z)) < 0.3)
    if (at) place(...at, G.yaw, G.pitch)
  }
  // Read the old note captured before the initial handoff from Bankside.
  const point = last?.bankPoint
  const pos = last?.position
  if (pos && keptPlace === G.place.id && pos.id === keptPlace && last.seed === G.seed &&
      !params.has('place') && !params.has('room') && !document.body.dataset.tour &&
      Array.isArray(pos.at) && pos.at.length === 2 && [...pos.at,pos.yaw,pos.pitch].every(Number.isFinite)) {
    const [x,z] = fromAtlas(keptPlace,...pos.at)
    if ([0,1,2].includes(pos.weather)) G.weather = pos.weather
    G.first = !!pos.first
    // The City, upstairs rooms and palace household have their own richer records.
    if (!upstairs && !G.place.household && !G.city && G.place !== bank && G.place.free(x,z,.22))
      place(x,z,pos.yaw,pos.pitch)
  }
  if (G.place === bank && keptPlace === 'bank' && !params.has('place') && !params.has('room') &&
      Array.isArray(point) && point.length === 4 && point.every(Number.isFinite) &&
      point[0] <= country.midstream(point[1]) + .5 && bank.free(point[0], point[1], .2)) place(...point)
  if (keptPlace===G.place.id && !G.city && !params.has('room') &&
      Array.isArray(upstairs) && upstairs.length===5 && upstairs.every(Number.isFinite)) {
    G.place.entries?.setDown(upstairs[0],upstairs[1],upstairs[4])
    if (G.place.entries?.upper) place(...upstairs)
  }
  yield
  // London Bridge was put off (reach.js). Where he may see it, it is built now.
  if (G.place === bank || (G.city && (riverInSight(G.p.x) || country.beyond(G.p.x, G.p.z) > 0))) yield* hasten('bridge')
}
