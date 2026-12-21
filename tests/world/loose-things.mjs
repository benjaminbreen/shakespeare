// Loose things on the streets: casks that roll, balls that are kicked,
// bowls with a bias, ninepins, and bodies that are let go and come back.
// Runs the town's own contact step (src/play/impacts.js) with the rolling
// step (src/things/rolling.js) on a made-up street.
import assert from 'node:assert/strict'
import { Group } from 'three'
import { roll } from '../../src/people.js'
import { figure, tick } from '../../src/lab/encounter.js'
import { road } from '../../src/town/road.js'
import { agility } from '../../src/play/agility.js'
import { objectsFor } from '../../src/things/scene.js'
import { streetProps } from '../../src/play/props.js'
import { lay, lift, ramp } from '../../src/world/ground.js'
import { energy, stand } from '../../src/things/rolling.js'

const still = () => {}
const { hypot, PI, abs } = Math

// A street with Will standing at (wx, wz) facing -z, and a simple memory.
function street(items, { wx = 0, wz = 15, memory } = {}) {
  const limits = { minX: -30, minZ: -90, maxX: 30, maxZ: 20 }
  const will = figure(roll.find((p) => p.kind === 'will'), 0, wx, wz, PI)
  const sim = { clock: 0, elapsed: 0, people: [will], kick: 0, limits }
  const blocks = road([], false)
  const world = { sim, will, folk: [], road: blocks }
  const root = new Group()
  const scene = objectsFor(root)
  const removers = new Map()
  for (const i of items) removers.set(i.id, scene.add({ draw: still, ...i }))
  const props = streetProps(root, world, {}, {}, () => {}, null, [], { bounds: limits, memory })
  const { drive } = agility(will, {}, () => {}, () => false)
  const f = props.impacts.field
  return {
    will, sim, f, scene, removers,
    step(n = 1, run = 0) {
      for (let i = 0; i < n; i++) {
        tick(sim, { x: 0, z: -run, drive, impacts: props.impacts }, blocks)
        props.step()
      }
    },
  }
}

// 1. A cask on its side on a 9 in 100 slope rolls down, never gains
// energy, and comes to rest on the level beyond.
{
  const owner = {}
  lay(owner, ramp([[0, 10, 0], [0, 0, 0], [0, -40, -3.6], [0, -90, -3.6]], 30, 3))
  const s = street([{ id: 'c', kind: 'cask', x: 0, z: -6, r: 0.3, h: 0.8, tilt: PI / 2, axis: PI / 2 }])
  const p = s.f.byId.get('c')
  assert.equal(p.mode, 'lie')
  s.f.wake(p)
  const e0 = energy(p)
  let most = e0, fastest = 0
  for (let i = 0; i < 60 * 40; i++) {
    s.step()
    most = Math.max(most, energy(p))
    fastest = Math.max(fastest, hypot(p.vx, p.vz))
  }
  assert(most <= e0 + 1e-6, 'a rolling cask gained energy: ' + most + ' > ' + e0)
  assert(fastest > 2, 'the cask hardly rolled: ' + fastest)
  assert(p.z < -40, 'the cask should reach the level: ' + p.z)
  assert(!p.active, 'the cask should come to rest')
  lift(owner)
}

// 2. A rolling cask meets a wall across the street and never passes it.
{
  const wallZ = -10
  const walls = (p, stopAt) => {
    const d = p.z - (wallZ + p.round)
    if (d < 0) stopAt({ nx: 0, nz: 1, depth: -d })
  }
  const s = street([{ id: 'c', kind: 'cask', x: 0, z: -2, r: 0.3, h: 0.8, tilt: PI / 2, axis: PI / 2, walls }])
  const p = s.f.byId.get('c')
  p.vz = p.pvz = -9
  s.f.wake(p)
  let least = Infinity
  for (let i = 0; i < 60 * 10; i++) {
    s.step()
    least = Math.min(least, p.z)
  }
  assert(least >= wallZ - 0.02, 'the cask went through the wall: ' + least)
  assert(p.vz >= -0.01 && p.z > wallZ, 'the cask should bounce back off the wall')
}

// 3. A football run into comes off Will's foot and comes to rest.
{
  const s = street([{ id: 'b', kind: 'ball', x: 0, z: 0, r: 0.11, h: 0.22 }], { wz: 3 })
  const p = s.f.byId.get('b')
  let fastest = 0, rested = -1
  for (let i = 0; i < 60 * 20; i++) {
    s.step(1, i < 90 ? 5.2 : 0)
    fastest = Math.max(fastest, hypot(p.vx, p.vz))
    if (rested < 0 && i > 90 && !p.active) rested = i
  }
  assert(fastest > 4, 'a running kick should send the ball off fast: ' + fastest)
  assert(p.z < -3, 'the ball should go the way Will ran: ' + p.z)
  assert(rested > 0, 'the kicked ball should come to rest')
}

// 4. A bowl with a bias draws to one side as it slows.
{
  const s = street([{ id: 'w', kind: 'bowl', x: 0, z: 0, r: 0.064, h: 0.12 }])
  const p = s.f.byId.get('w')
  p.vz = p.pvz = -4
  p.side = 1
  s.f.wake(p)
  for (let i = 0; i < 60 * 20 && (p.active || i < 2); i++) s.step()
  assert(p.z < -8, 'the bowl should run well down the green: ' + p.z)
  assert(abs(p.x) > 0.5, 'the bowl should curve: ' + p.x)
  const first = p.x
  const t = street([{ id: 'w', kind: 'bowl', x: 0, z: 0, r: 0.064, h: 0.12 }])
  const q = t.f.byId.get('w')
  q.vz = q.pvz = -4
  q.side = -1
  t.f.wake(q)
  for (let i = 0; i < 60 * 20 && (q.active || i < 2); i++) t.step()
  assert(Math.sign(q.x) === -Math.sign(first), 'the other bias should curve the other way')
}

// 5. A bowl sent at nine pins knocks some down, and they can be set up again.
{
  const pins = []
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++)
      pins.push({ id: 'pin' + i + j, kind: 'pin', x: i * 0.32, z: -10 + j * 0.32, r: 0.045, h: 0.38, home: [i * 0.32, -10 + j * 0.32] })
  const s = street([{ id: 'w', kind: 'bowl', x: 0.05, z: 0, r: 0.085, h: 0.16 }, ...pins])
  const p = s.f.byId.get('w')
  p.vz = p.pvz = -4.5
  p.side = 1
  s.f.wake(p)
  for (let i = 0; i < 60 * 12; i++) s.step()
  const all = [...s.f.byId.values()].filter((q) => q.kind === 'pin')
  const down = all.filter((q) => q.mode !== 'stand')
  assert(down.length >= 2, 'a good bowl should bring down pins: ' + down.length)
  for (const q of all) {
    const home = pins.find((n) => n.id === q.id).home
    stand(q, ...home)
    s.f.update(q)
  }
  s.step(60)
  assert(all.every((q) => q.mode === 'stand' && hypot(q.x - pins.find((n) => n.id === q.id).x, q.z - pins.find((n) => n.id === q.id).z) < 0.02),
    'all nine pins should stand again where they were')
}

// 6. A thing let go when Will leaves comes back where it was left.
{
  const saved = new Map()
  const memory = {
    read: (id) => saved.get(id),
    remember: (id, { x, z, yaw = 0, tilt, roll }) => saved.set(id, { x, z, yaw, tilt, roll }),
    flush: () => true,
  }
  const item = { id: 'c', kind: 'cask', x: 0, z: 0, r: 0.3, h: 0.8 }
  const s = street([item], { wz: 3, memory })
  for (let i = 0; i < 60 * 6; i++) s.step(1, i < 60 ? 5.2 : 0)
  const p = s.f.byId.get('c')
  assert(p.mode === 'lie', 'a sprint should knock the cask over: ' + p.mode)
  const left = { x: p.x, z: p.z }
  s.step(60 * 10)
  s.removers.get('c')()
  assert(!s.f.byId.has('c'), 'the cask should be let go')
  s.scene.add({ draw: still, ...item })
  const back = s.f.byId.get('c')
  assert(hypot(back.x - p.x, back.z - p.z) < 0.01 && hypot(left.x, left.z) > 0.3, 'the cask should come back where it was left')
  assert.equal(back.mode, 'lie', 'the cask should come back lying on its side')
}

// 7. A cask that rolls off the quay goes into the river, floats and is
// carried on the stream. Water lies beyond z = -8, 2 m below the quay.
{
  const water = (x, z) => (z < -8 ? -2 : null)
  const splashes = []
  const event = (p, kind) => kind === 'splash' && splashes.push(p.id)
  const s = street([{ id: 'c', kind: 'cask', x: 0, z: -4, r: 0.3, h: 0.8, tilt: PI / 2, axis: PI / 2, water, event }])
  const c = s.f.byId.get('c')
  c.vz = c.pvz = -5
  s.f.wake(c)
  s.step(60 * 6)
  assert.deepEqual(splashes, ['c'], 'the cask should splash once')
  assert.equal(c.mode, 'float', 'a cask floats')
  assert(abs(c.y - -2) < 0.4, 'the cask rides at the surface: ' + c.y)
  const z0 = c.z
  s.step(60 * 4)
  assert(c.z > z0 + 0.3, 'the stream carries the cask: ' + z0 + ' to ' + c.z)
}

console.log('loose things ok')
