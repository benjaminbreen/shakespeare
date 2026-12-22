import assert from 'node:assert/strict'
import { bridgeZ, bay } from '../../src/bridge/plan.js'
import { frame } from '../../src/world/thames.js'
import { floorAt, surroundings, placement } from '../../src/audio/environment.js'
import { bells } from '../../src/audio/bells.js'
import { materials, work } from '../../src/audio/materials.js'
import { ambience } from '../../src/audio/ambience.js'
import { london } from '../../src/audio/london-takes.js'
import { takes } from '../../src/audio/takes.js'

const city = { id: 'city', surface: () => 'stone' }
const here = (x, z, patch = {}) => surroundings({
  district: city, p: { x, z, y: 0 }, t: 0, period: 0, hour: 9.5, yaw: 0, ...patch,
})
const bank = { district: null }
const yard = here(4, -105)
const cheap = here(1, 0)
const quay = here(-255, -194)
const underGate = here(frame.x + 4.95 * bay, bridgeZ, bank)
const wheels = here(frame.x + 9.1 * bay, bridgeZ, { yaw: Math.PI / 2 })
const mills = here(frame.x + bay, bridgeZ, bank)
const smith = here(215, -322)
const village = here(9, -12, { district: { ...city, id: 'village' } })
assert.equal(yard.parish, 'St Paul’s')
assert.equal(cheap.parish, 'Bow')
assert.equal(village.parish, 'St Mary’s')
assert.equal(here(frame.x - 50, frame.z + 130, bank).parish, 'St Saviour’s')
assert.equal(here(-53, 0, { district: { ...city, id: 'helen' } }).parish, 'St Helen’s')
assert(cheap.bellPan * here(1, 0, { yaw: Math.PI }).bellPan < 0)
assert(underGate.arch > 0.9 && underGate.bridge > 0.9)
assert(wheels.wheelNear > 0.65 && wheels.wheelPan < -0.5 && !wheels.mill)
assert(mills.mill && mills.wheelNear > 0.52)
assert(quay.quay > 0.7 && quay.river > 0.5 && !quay.bridge)
assert(smith.smithfield > 0.7 && !cheap.smithfield)
assert.equal(floorAt(null, null, frame.x + 3 * bay, bridgeZ, false), 'stone')
assert.equal(floorAt(null, null, frame.x + 4.25 * bay, bridgeZ, false), 'wood')
assert.equal(floorAt(city, null, frame.x + 7 * bay, bridgeZ, false), 'stone')

function changes(period, hour, nextPeriod, nextHour) {
  let strokes = 0
  const ring = bells((f, end, gain, len, pan, delay, q) => {
    if (q) strokes++
  })
  ring({ ...cheap, period, hour }, 0)
  for (let t = 0.1; t <= 6; t += 0.1) ring({ ...cheap, period: nextPeriod, hour: nextHour }, t)
  return strokes
}
assert.equal(changes(0, 9.99, 0, 10.001), 1)
assert.equal(changes(0, 15.99, 1, 16), 3)
assert.equal(changes(1, 19.99, 2, 20), 2)
assert.equal(changes(2, 20.99, 2, 21.001), 3)
assert.equal(changes(2, 23.9, 0, 9.5), 4)

const listener = { x: 0, z: 0 }, target = { x: 3, z: 0 }
assert(placement(listener, 0, target).pan > 0.5)
assert(placement(listener, Math.PI, target).pan < -0.5)
assert(placement(listener, 0, target).gain < placement(listener, 0, listener).gain)
const cues = []
const channel = (name) => ({
  play(key, gain, pan, pitch, delay = 0) {
    assert(london[key] || takes[key], key)
    assert(gain > 0 && Math.abs(pan) <= 1 && pitch > 0 && delay >= 0, key)
    cues.push([name, key])
    return true
  },
  hit(f, end, gain, len, pan) {
    assert(f > 0 && end > 0 && gain > 0 && len > 0 && Math.abs(pan) <= 1)
    cues.push([name, 'hit'])
  },
})
const world = channel('world')
const material = materials(channel('action'), world)
for (const [surface, key, count] of [['stone','rock',3], ['wood','timber',3], ['grass','leaves',1]]) {
  cues.length = 0
  material('pebble', 0.8, 0.69, { surface }, cheap)
  assert.equal(cues.filter(([mix, name]) => mix === 'action' && name === key).length, count)
}
for (const [mix, names] of [
  ['world', ['handbell', 'snort', 'hoof', 'mew', 'bleat', 'hammer', 'water']],
  ['action', ['stool', 'cup', 'latch', 'wood', 'cask', 'crate', 'pen']],
]) for (const name of names) {
  cues.length = 0
  material(name, 0.8, -0.55, {}, cheap)
  assert(cues.length && cues.every(([route]) => route === mix), name)
}

const door = { x: 2, z: -3, a: 0, key: 'weaver', swing: 1, opens: 7, closes: 18 }
const entries = { active: new Set([door]) }
const open = here(0, 0, { entries })
assert(open.trade === 'weaver' && open.tradeGain > 0 && open.tradePan > 0)
assert(!here(0, 0, { entries, hour: 19 }).trade)
door.swing = 0
assert(!here(0, 0, { entries }).trade)
cues.length = 0
work(here(0, 0, { room: 'paulshead' }), (key, lo, hi, fn) => fn(), world)
assert.deepEqual(cues, [])

// Step through the soundscape with real trigger intervals and no device.
const param = { setTargetAtTime(v) { assert(Number.isFinite(v)) } }
const node = () => ({ gain: param, pan: param, frequency: param, playbackRate: param, Q: param,
  start() {}, connect(dest) { return dest } })
const c = { createBufferSource: node, createBiquadFilter: node, createGain: node, createStereoPanner: node }
function heard(env, seconds = 8) {
  c.currentTime = 0
  const update = ambience(c, null, node(), world)
  cues.length = 0
  for (; c.currentTime < seconds; c.currentTime += 0.1) update(env)
  return cues.map(([, name]) => name)
}
assert(heard(open).includes('cloth'))
assert(heard(quay).includes('rope'))
assert(heard(wheels).includes('splash'))
assert(heard(mills).includes('block'))
assert(heard(smith).includes('neigh'))
assert(!heard({ ...smith, night: true }).includes('neigh'))
assert(heard({ ...village, night: true }, 18).includes('owl'))
assert(heard({ ...village, rain: true }, 49).includes('thunder'))
assert(heard(here(0, 0, { room: 'greyhound' })).includes('quill'))
assert(heard(here(0, 0, { room: 'kitchen' })).includes('iron'))
console.log('Passed the parish bells, bridge, quays, markets, fields, shops, rain and directional impacts.')
