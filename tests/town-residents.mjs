// The rows used by Spital Fields, Stoke Newington and Shacklewell.
// Exercise identity, memory and the props actually attached to a figure.
import assert from 'node:assert/strict'
import { roster } from '../src/cheap/folk.js'
import { bankFolk } from '../src/places/bankside-folk.js'
import { commons, indoorProfile, streetRows } from '../src/places/commons.js'
import { forGame, londoner, roll } from '../src/people.js'
import { makePerson } from '../src/players.js'
import { company, forWork, resident } from '../src/town/folk.js'
import { streetMemories } from '../src/town/memory.js'
import { population } from '../src/town/population.js'
import { business } from '../src/town/trade.js'
import { makeSave, memoryStore } from '../src/world/save.js'

const districts = ['edge', 'village', 'hamlet']
function neighbours(place, seed, reversed = false) {
  const setting = place === 'edge' ? 'town' : 'country'
  const rows = streetRows(place, () => 0.5)
  if (reversed) rows.reverse()
  return company({ place, setting, seed, rows, data: commons(setting) }).cast
}

const jobs = new Set(['bread', 'apple', 'sweep', 'ballad', 'goldsmith', 'mercer', 'apothecary',
  'porter', 'carrier', 'books', 'water'])
function checkWork({ job, profile, carry }) {
  if (!jobs.has(job) && !carry) return
  assert.equal(profile.carry ?? 'none', 'none', job)
  assert.equal(profile.aid ?? 'none', 'none', job)
}

for (const seed of [1593, 999999, ...Array.from({ length: 32 }, (_, i) => i + 1)]) {
  const cast = districts.flatMap((place) => neighbours(place, seed))
  assert.equal(cast.length, 12)
  assert.equal(new Set(cast.map((s) => s.id)).size, cast.length)
  assert.equal(new Set(cast.map((s) => s.profile.seed)).size, cast.length)
  const rebuilt = districts.flatMap((place) => neighbours(place, seed, true))
  for (const s of cast) {
    const { profile, title, name } = s
    assert.equal(profile.job, title)
    assert.equal(profile.name, name)
    if (title === 'Baker’s wife') assert(profile.age >= 18)
    checkWork(s)
    assert.deepEqual(rebuilt.find((t) => t.id === s.id).profile, profile)
  }
}

for (const [place, district] of [['helen', 'helens'], ['hamlet', 'village'], ['edge', 'east']]) {
  const spec = { kind: 'woman', seed: 49383, trade: 'Laundress' }
  assert.deepEqual(resident({ ...spec, place }), londoner(spec.seed, { kind: spec.kind, trade: spec.trade, place: district }))
}
const nan = { name: 'Nan', title: 'At the pump', job: 'local', kind: 'woman', story: 'pump', x: -20, z: 10 }
const helen = (rows) => company({ place: 'helen', seed: 1593, rows, data: commons('town') }).cast
const first = helen([nan])[0]
assert.equal(first.id, 'helen.pump')
assert.deepEqual(first.profile, helen([{ kind: 'porter', key: 'lane', x: 1, z: 2 }, { ...nan, x: -17 }])[1].profile)

// Keep the City save ids and original face seeds, including a lab edit.
const edited = roll.map((d) => d.name === 'John' ? { ...d, seed: 793 } : d)
const city = roster(1593, edited, {})
const byId = (id) => city.find((s) => s.id === 'citizen.' + id).profile
assert.equal(byId('john').seed, 793)
assert.equal(byId('rose').seed, 206039)
assert.equal(byId('simon').seed, 569712)
for (const s of city) {
  assert.equal(s.profile.job, s.title)
  checkWork(s)
}
const words = Object.fromEntries(['player', 'host', 'pot', 'silk', 'barge', 'stair', 'clerk', 'mercer',
  'bookbinder', 'seller', 'apprentice', 'reader', 'bailiff'].map((line) => [line, [line, line]]))
const bank = bankFolk(words, edited).cast
assert.equal(bank.find((s) => s.id === 'bank.barge').profile.seed, 793)

// A conflicting fitting once drew a second basket through the bread.
const outfit = { ...forGame('woman', 49383), carry: 'basket', aid: 'stick' }
const profile = forWork(outfit, 'bread')
assert.equal(outfit.carry, 'basket')
assert.equal(forWork(outfit, 'local'), outfit)
const figure = makePerson(profile.kind, profile.slot, profile)
const work = business(figure, 'bread')
assert.equal(work.cargo.name, 'Wares · bread')
for (const bone of ['Held', 'Aid', 'Load', 'Oar']) assert.equal(figure.root.getObjectByName(bone), undefined)
work.dispose()
for (const trade of ['goldsmith', 'cloth', 'inn', 'house']) {
  const room = { trade, id: 'edge.123.0.0', seed: 123 }
  const occupant = indoorProfile('edge', room, 0)
  assert(occupant.age >= 18)
  assert.equal(occupant.carry, 'none')
  assert.equal(occupant.aid, 'none')
  assert.deepEqual(indoorProfile('edge', { ...room }, 0), occupant)
  assert.notEqual(indoorProfile('edge', room, 1).seed, occupant.seed)
}

// A previous save may have only the City. Enter a village, meet someone,
// return on foot, then reload the save with the rows in reverse order.
const store = memoryStore()
const game = makeSave(store)
game.section('city').write({ old: true }, '1593')
const bind = streetMemories(game)
function visit(bind, seed, reverse = false) {
  const cast = neighbours('village', seed, reverse)
  const keep = bind('village', seed, cast)
  const world = population({ seed, cast, player: roll[2], solids: [],
    bounds: { minX: -50, maxX: 50, minZ: -50, maxZ: 50 } })
  return { keep, seller: world.folk.find((s) => s.id === 'village.stall') }
}
const { keep, seller } = visit(bind, 1593)
assert.equal(seller.memory.visits, 0)
Object.assign(seller.memory, { visits: 2, wrong: 1 })
assert(keep())
assert.deepEqual(visit(bind, 1593).seller.memory, seller.memory)
assert.equal(visit(bind, 1594).seller.memory.visits, 0)
const reload = makeSave(store)
const back = visit(streetMemories(reload), 1593, true).seller
assert.deepEqual(back.memory, seller.memory)
assert.deepEqual(back.d, seller.d)
assert.deepEqual(reload.section('city').read('1593'), { old: true })
const exported = makeSave(memoryStore())
assert(exported.load(exported.unpack(reload.pack())))
assert.deepEqual(visit(streetMemories(exported), 1593).seller.memory, seller.memory)
console.log('Resident identities, work props, room occupants and street memories passed.')
