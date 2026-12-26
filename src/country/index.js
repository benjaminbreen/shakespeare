// The country outside London, on every side and without end. It is one thing
// for the City and for Southwark, in the City's numbers, and is drawn round
// Will wherever he goes. See README.md.
import { water } from '../south/plan.js'
import { surround } from '../world/ground.js'
import { lie, beyond, bankside, city, bank, smooth } from './lie.js'
import { county as countyOf, placesNear, roadsIn, stretches, roadOff } from './places.js'
import { terrain, highways } from './ground.js'
import { thames } from './lie.js'
import { distantWater } from './water.js'
import { plants } from './plants.js'
import { houses } from './houses.js'
import { spread } from './villages.js'
import { flocks } from './flocks.js'
import { weeds } from './weeds.js'
import { sights, vista as seen, paulAt } from './sights.js'
import { crossing } from '../world/sites.js'
import { watch } from '../things/labels.js'
import { stopped, hidden } from './solids.js'
import { leftAbout, wild } from './clutter.js'
import { screenedMesh, wall } from './screen.js'

const { hypot, max, min } = Math

export { beyond } from './lie.js'

let ground = null, roads = null, stream = null, grown = null, built = null, beasts = null, rough = null, stood = null, left = null, open = false, whole = false
const at = { x: 0, z: 0, fine: 1 }

// The height of the ground, as it is drawn. The river counts as its surface.
export function height(x, z) {
  const y = ground?.at(x, z) ?? lie(x, z)
  return y < water && bankside(x, z).inside > 0 ? water : y
}
surround((x, z) => (open && beyond(x, z) > 0 ? height(x, z) : null))

// Whether a point is Will's to walk on, or to swim in.
export function free(x, z, r = 0.28, y = 0) {
  return !stopped(x, z, r, y) && !(y < 0.8 && wild().plan.blocked(x, z, r))
}
// Whether the river, a pond or a ditch full of water lies here.
export const wet = (x, z) => bankside(x, z).off < 0.4
export const north = (x, z) => bankside(x, z).north
// Whether the country comes within sight of a point.
export const near = (x, z) => beyond(x, z) > -150
// Something that nobody sees over.
export const hides = (x, z) => hidden(x, z, 1.7)
// How thickly grass grows at a point, 0 to 1.
export const turf = (x, z) => ground?.turfAt(x, z) ?? 0
// The middle of the river at an easting. North of it is the City's side.
export const midstream = (z) => thames(z).x
// Whether the ground, or something standing on it, hides Will from a lens at e.
export function walled(e) {
  const y = e.y - height(e.x, e.z)
  return y < 0.14 || (y < 16 && hidden(e.x, e.z, y))
}

const nearby = []
// What the corner of the screen calls the place.
export function placeName(x, z) {
  const list = placesNear(x, z, 900, nearby)
  let best = null, least = 1e9
  const north = bankside(x, z).north
  for (const p of list) {
    if (p.gate || bankside(p.x, p.z).north !== north) continue
    const d = hypot(p.x - x, p.z - z) / (0.8 + 0.2 * p.size)
    if (d < least) { least = d; best = p }
  }
  if (!best) return 'The fields'
  return least < 150 ? best.name : least < 520 ? 'Near ' + best.name : 'The fields'
}
// The county he stands in, or nothing in London or indoors.
export const county = (p) => (open && beyond(p.x, p.z) > 0 ? countyOf(p.x, p.z) : '')
// How far the view is the country's: 1 outside London, 0 a street or two
// inside it.
export function openness(x, z) {
  if (!open) return 0
  if (beyond(x, z) > 0) return 1
  const inner = x > bank.X ? min(x < -200 ? 1e3 : city.X - x, z - city.z, city.Z - z) : min(x - bank.x, z - bank.z, bank.Z - z)
  return 1 - smooth(inner, 0, 120)
}

export function* begin(scene, renderer) {
  if (ground) return
  ground = terrain(scene)
  roads = highways(scene, lie)
  stream = distantWater(scene)
  ground.group.visible = roads.group.visible = stream.mesh.visible = false
  yield
  grown = yield* plants(scene, renderer, height)
  grown.group.visible = false
  rough = yield* weeds(scene, height)
  rough.mesh.visible = false
  built = houses(scene, height)
  built.group.visible = false
  yield* built.skyline(heart)
  beasts = flocks(scene, height)
  beasts.group.visible = false
  left = leftAbout(scene)
  left.group.visible = false
  stood = sights(scene, height)
  stood.group.visible = false
  paulAt(...crossing)
  watch(() => {
    if (!open) return []
    const out = []
    beasts.things(out)
    stood.things(out)
    return out
  })
}
// The bodies of the beasts at grass, for the town's people to walk round, and
// who hears them.
export const bodies = () => (open && beasts ? beasts.movers : [])
export const heard = (fn) => beasts?.attach(fn)
// The houses of the crowded middle of London, from its own plan, for the view
// from the fields.
let heart = null
export const middle = (plots) => (heart = plots)
const all = () => [ground.group, roads.group, stream.mesh, ...(grown ? [grown.group] : []), ...(built ? [built.group] : []), ...(beasts ? [beasts.group] : []), ...(rough ? [rough.mesh] : []), ...(stood ? [stood.group] : []), ...(left ? [left.group] : [])]
function show(on) {
  if (on === open) return
  open = on
  for (const o of all()) o.visible = on
}
const street = 410
// The light on the far water, and how far off anything can be seen: 410 metres
// where the country cannot be in the picture at all, which is in the middle of
// the City, down in the street.
export function regard(cam, haze, height, t) {
  const eye = cam.position
  if (!open) return street
  const seen = height > 9 || eye.x < -95 || openness(eye.x, eye.z) > 0
  for (const o of all()) o.visible = seen
  if (seen) {
    grown?.regard(cam, t)
    beasts?.regard(cam, height < 7)
    behindLondon(eye, height < 7)
  }
  stream.tone.copy(haze).multiplyScalar(0.8)
  return !seen ? street : (height < 7 && wall(cam)) || 2700
}
// Leave out what the City hides, looked at again as he moves and as more of
// the country is made.
const from = { x: 1e9, z: 1e9, low: false }
let since = 0
function behindLondon(eye, low) {
  if (++since < 20 && low === from.low && hypot(eye.x - from.x, eye.z - from.z) < 5) return
  since = 0
  Object.assign(from, { x: eye.x, z: eye.z, low })
  for (const list of [ground.group.children, roads.group.children, grown?.group.children || [], built?.far || []])
    for (const m of list) {
      if (m.isInstancedMesh) continue
      if (low && screenedMesh(eye, m)) m.layers.disableAll()
      else m.layers.set(0)
    }
}
// Each frame. `inLondon` is false in the northern villages and indoors in
// another place, which stand in numbers of their own.
const will = { x: 0, z: 0, speed: 0, riding: false }
let clock = 0
export function update(p, inLondon, t = 0, { speed = 0, riding = false, night = false, budget = 2.2 } = {}) {
  if (!ground) return
  show(inLondon)
  if (!open) return
  at.x = p.x
  at.z = p.z
  at.fine = 0.55 + 0.45 * openness(p.x, p.z)
  Object.assign(will, { x: p.x, z: p.z, speed, riding })
  const until = performance.now() + budget
  // The town hides most of the country from its middle, so there the work
  // can wait for the rest of the street.
  whole = ground.work(at, until)
  roads.work(at, until)
  built?.work(at, until)
  if (performance.now() < until || whole) grown?.work(at, until)
  built?.update(at, t)
  if (rough && (performance.now() < until || whole)) rough.work(at, until)
  rough?.tick(t)
  if (beasts) {
    if (performance.now() < until || whole) beasts.work(at, until)
    beasts.update(will, t)
  }
  if (stood) {
    if (performance.now() < until || whole) stood.work(at, until)
    stood.update(at, t, Math.min(0.1, Math.max(0, t - clock)), night)
  }
  // Nothing stands at a wall before the wall does.
  if (left && beyond(at.x, at.z) > -60 && built?.standing(at, spread + 60)) left.update(at)
  clock = t
  stream.update(at.z)
}
// Something to be seen a good way off, by one who stands facing it: a mill at
// work, or London.
export const vista = (p, face) => (open && built ? seen(p, face, built.live.values(), height) : null)
// Everything at once, a part at a time, for an arrival.
export function* arrive(p, inLondon) {
  if (!ground) return
  show(inLondon)
  if (!open) return
  at.x = p.x
  at.z = p.z
  at.fine = 0.55 + 0.45 * openness(p.x, p.z)
  stream.update(at.z)
  if (openness(at.x, at.z) === 0 && at.x > -95) return
  ground.choose(at)
  for (let i = 0; i < 400; i++) {
    if (ground.work(at, performance.now() + 12)) break
    yield
  }
  roads.all(at)
  yield
  for (let i = 0; grown && i < 400; i++) {
    if (grown.work(at, performance.now() + 12)) break
    yield
  }
  if (built) yield* built.arrive(at)
  left?.update(at, true)
}
// For the checks and for a sudden change of place: all of it, now.
export function finishAll(p) {
  if (!ground) return
  ground.all(p)
  roads.all(p)
  grown?.all(p)
  built?.all(p)
  rough?.all(p)
  beasts?.all(p)
  stood?.all(p)
  left?.update(p, true)
  stream.update(p.z)
}
export const stats = () => ({ ...ground?.stats(), whole, plants: grown?.stats(), houses: built?.stats(), beasts: beasts?.stats(), weeds: rough?.stats() })
