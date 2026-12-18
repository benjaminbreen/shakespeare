// Going from one walk to another, the views of Bankside, and keeping the
// City walk in the browser.
import { readWalk, saveWalk } from '../cheap/save.js'
import { prune } from '../things/labels.js'
import { settlement, walks } from '../places/settlements.js'
import { generated } from '../places/place.js'
import { journal, street } from '../cheap/street.js'
import { G, $, params } from './session.js'
import { scene } from './stage.js'
import { fitting, wardrobe, place } from './player.js'
import { say, display, close, roam, record, inspect } from './panels.js'
import { assignCast } from './crowd.js'
import { bank, endRide } from '../places/bankside.js'
import { cross, moor } from './crossing.js'
import { clock } from '../world/clock.js'
import { restoreClock, keepClock } from '../world/time.js'
import { save } from '../world/save.js'
import { S, settings } from '../settings.js'

// When the City walk is next saved, and whether saving has already failed once.
export let deadline = 0,
  warned = false

export function remember() {
  const { city } = G
  deadline = G.t + 6
  // The hour and the place are kept wherever Will is. Only the City has a
  // walk of its own to keep.
  keepClock()
  save.note({ place: G.place.id })
  if (!city) return
  const ok = saveWalk(city, G.bookOfCheap, {
    yaw: G.yaw,
    pitch: G.pitch,
    first: G.first,
    weather: G.weather,
    zoom: G.zoom,
  })
  if (!ok && !warned) {
    warned = true
    say('Storage unavailable. This walk will last until you close the page.')
  }
}

// What a generated walk may ask of the game.
const game = { say, display, close, record, inspect, visit, place, roam, cross }
// Bankside's views, in the order of the number keys 1 to 6.
const views = ['lane', 'inn', 'stairs', 'bridge', 'back', 'will']

// Back to Bankside, at one of its six views.
export function reset(n = 1) {
  if (G.place !== bank) {
    remember()
    G.city?.dispose()
    G.city = null
    G.place.dispose()
    G.district = null
    G.place = bank
    bank.root.visible = true
    $('county').textContent = bank.label
    assignCast()
  }
  G.inspecting = n === 6
  close()
  if (G.ride) endRide()
  // The wherry waits at the stairs Will is sent to.
  if (n === 3) G.dock = 0
  if (n === 4) G.dock = 1
  if (n === 6) G.first = false
  const at = bank.starts[views[n - 1]]
  if (at) place(...at)
  if (n === 6) {
    G.will.root.rotation.y = 0.25
    G.boom = 1.55
  }
  moor()
}

export function visit(id, shop = null, fresh = false) {
  if (!Object.hasOwn(walks, id)) {
    reset()
    return
  }
  close()
  if (G.ride) endRide()
  G.inspecting = false
  const change = id !== G.district?.id || G.seed !== G.district.seed || fresh
  let saved = null
  if (change) {
    remember()
    const next = settlement(id, G.seed)
    G.city?.dispose()
    G.city = null
    G.place.dispose()
    G.district = next
    G.place = generated(next, game)
    scene.add(next.root)
    prune()
    assignCast()
    if (id === 'city') {
      const book = (G.bookOfCheap = journal(say, G.bookOfCheap?.clips))
      saved = fresh ? null : readWalk(G.seed)
      if (saved) {
        // A walk kept before the clock was saved carries its own hour.
        if (saved.world.period !== G.period) G.period = saved.world.period
        book.lines = saved.lines.filter((q) => q && typeof q.line === 'string')
        book.leaves = saved.leaves || []
        ;({ first: G.first, weather: G.weather, yaw: G.yaw, pitch: G.pitch, zoom: G.zoom } = saved.camera)
        G.boom = G.zoom
      }
      G.city = street(next, G.will, G.avatarShade, wardrobe, book, {
        openNotes: (shelf) => G.writing?.book(shelf),
        countNotes: () => G.writing?.count(),
        saved,
        say,
        display,
        close,
        portrait: (a) => (G.focus = a),
        heading: () => G.yaw,
      })
      G.place.blocks = G.city.day(G.period)
      deadline = G.t + 6
      if (!fresh && !G.city.restored && saved) saved = null
    }
  }
  const { place: here, city, p } = G
  $('county').textContent = here.label
  const door = G.district.rooms.find((q) => q.key === shop)
  if (saved && !shop && city.restored) {
    const w = city.world.will
    p.set(w.x, here.groundAt(w.x, w.z), w.z)
    G.will.root.rotation.y = w.angle
    here.stream.update(p, true)
    say('Walk resumed · G opens travel')
  } else place(...(Object.hasOwn(here.starts, shop) ? here.starts[shop] : here.starts.start))
  if (city) city.day(G.period)
  if (door) roam()
  moor()
}

// Save the City walk when the page is hidden, then go to the first place:
// Bankside, a fitting from the Character Lab, or the walk the page names.
export function startTravel() {
  // The hour first, so the first place opens in its light. In the checks
  // time stands still unless the address sets the length of a day.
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
  reset(fitting ? 6 : 1)
  // The hosted front door follows the standalone Western Walk. Character
  // fittings, Bankside and explicit travel links keep their own destinations.
  // An address or an offline page that names a place goes there. A plain
  // start goes where the save says Will was.
  const kept = fitting || wardrobe ? null : save.meta()?.place
  const initial =
    params.get('place') ||
    document.body.dataset.tour ||
    (Object.hasOwn(walks, kept) || kept === 'bank' ? kept : undefined)
  const frontDoor = location.pathname === '/' && !fitting && !wardrobe
  if (initial && initial !== 'bank') {
    visit(initial, params.get('room') || (readWalk(G.seed) ? null : document.body.dataset.stop))
  } else if (!initial && frontDoor) {
    visit('city', params.get('room') || (readWalk(G.seed) ? null : 'west'))
  }
}
