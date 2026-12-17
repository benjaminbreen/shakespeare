// Going from one walk to another, the views of Bankside, and keeping the
// City walk in the browser.
import { prepareHome } from '../helens/home.js'
import { westViews } from '../west/walk.js'
import { readWalk, saveWalk } from '../cheap/save.js'
import { prune } from '../things/labels.js'
import { settlement, walks } from '../places/settlements.js'
import { journal, street } from '../cheap/street.js'
import { G, $, params } from './session.js'
import { scene } from './stage.js'
import { fitting, wardrobe, place } from './player.js'
import { say, display, close, roam } from './panels.js'
import { assignCast } from './crowd.js'
import { bankside, quayBlocks, endRide } from '../places/bankside.js'

// When the City walk is next saved, and whether saving has already failed once.
export let deadline = 0,
  warned = false

export function remember() {
  const { city } = G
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
  deadline = G.t + 6
}

// Back to Bankside, at one of its six views.
export function reset(n = 1) {
  if (G.district) {
    remember()
    G.city?.dispose()
    G.city = null
    G.district.dispose()
    G.district = null
    bankside.visible = true
    $('county').textContent = 'London'
    G.blocks = quayBlocks
    assignCast()
  }
  G.inspecting = n === 6
  close()
  if (G.ride) endRide()
  if (n === 1) place(-0.29, 14.6, 0.033, 0.091)
  if (n === 2) place(-6.71, 12.03, -1.16, 0.12)
  if (n === 3) {
    G.dock = 0
    place(0.02, -4.44, 0.04, 0.089)
  }
  if (n === 4) {
    G.dock = 1
    place(28.87, -4, 1.03, 0.138)
  }
  if (n === 5) place(-0.15, 4.21, 3.25, 0.11)
  if (n === 6) {
    G.first = false
    place(-0.72, 8.51, 0.11, 0.047)
    G.will.root.rotation.y = 0.25
    G.boom = 1.55
  }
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
    G.district?.dispose()
    G.district = next
    if (next.close) prepareHome(next.close)
    scene.add(next.root)
    prune()
    bankside.visible = false
    G.blocks = next.blocks
    assignCast()
    if (id === 'city') {
      const book = (G.bookOfCheap = journal(say, G.bookOfCheap?.clips))
      saved = fresh ? null : readWalk(G.seed)
      if (saved) {
        G.period = saved.world.period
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
      G.blocks = G.city.day(G.period)
      deadline = G.t + 6
      if (!fresh && !G.city.restored && saved) saved = null
    }
  }
  const { district, city, p } = G
  $('county').textContent = district.recipe.label
  const door = district.rooms.find((q) => q.key === shop)
  if (saved && !shop && city.restored) {
    const w = city.world.will
    p.set(w.x, district.roomAt(w.x, w.z) ? 0.036 : 0.001, w.z)
    G.will.root.rotation.y = w.angle
    district.stream.update(p, true)
    say('Walk resumed · G opens travel')
  } else
    place(
      ...(district.close?.stops[shop] ||
        door?.approach ||
        (city && Object.hasOwn(westViews, shop) && westViews[shop]) ||
        district.recipe.start),
    )
  if (city) city.day(G.period)
  if (door) roam()
}

// Save the City walk when the page is hidden, then go to the first place:
// Bankside, a fitting from the Character Lab, or the walk the page names.
export function startTravel() {
  addEventListener('pagehide', remember)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) remember()
  })
  reset(fitting ? 6 : 1)
  // The hosted front door follows the standalone Western Walk. Character
  // fittings, Bankside and explicit travel links keep their own destinations.
  const initial = params.get('place') || document.body.dataset.tour
  const frontDoor = location.pathname === '/' && !fitting && !wardrobe
  if (initial && initial !== 'bank') {
    visit(initial, params.get('room') || (readWalk(G.seed) ? null : document.body.dataset.stop))
  } else if (!initial && frontDoor) {
    visit('city', params.get('room') || (readWalk(G.seed) ? null : 'west'))
  }
}
