// Check the actual palm sockets against the moving loads, including
// the frames where Will changes his grip and where a walker turns.
import assert from 'node:assert/strict'
import { Group, Object3D, Quaternion, Vector3 } from 'three'
import { figure, tick } from '../../src/lab/encounter.js'
import { pose } from '../../src/lab/performance.js'
import { forGame, roll } from '../../src/people.js'
import { makePerson } from '../../src/players.js'
import { agility } from '../../src/play/agility.js'
import { streetProps } from '../../src/play/props.js'
import { physical } from '../../src/things/physical.js'
import { forWork } from '../../src/town/folk.js'
import { road } from '../../src/town/road.js'
import { business } from '../../src/town/trade.js'

const noop = () => {}
const point = (bone, x, y, z) => bone.localToWorld(new Vector3(x, y, z))
const drawing = actor => ({ actor, shadow: new Object3D(), soles: [{}, {}], body: {} })
const limits = { minX: -4, maxX: 4, minZ: -20, maxZ: 4 }
const actor = makePerson('will', 36)

for (const kind of ['barrel', 'pike', 'broom', 'club']) {
  const cask = kind === 'barrel'
  const will = figure(roll.find(p => p.kind === 'will'), 0, 0, 0.88, Math.PI)
  const sim = { clock: 0, elapsed: 0, people: [will], locks: new Set(), limits }
  const world = { will, sim, folk: [], road: road([], false) }
  const f = drawing(actor)
  const scene = new Group()
  const props = streetProps(scene, world, actor, { say: noop, heading: () => 0 }, noop, null,
    cask ? [[kind, 0, 0]] : [['barrel', -0.45, 0], [kind, 0, 0]])
  const mesh = scene.children[cask ? 0 : 2]
  const { drive } = agility(will, {}, noop, () => false)
  const step = () => {
    will.handsBusy = !!props.held
    tick(sim, { x: 0, z: 0, drive, impacts: props.impacts }, world.road)
    pose(f, will)
    will.feet = f.body.feet
    props.step()
  }
  for (let i = 0; i < 21; i++) step()
  const standing = actor.hips.position.y
  const bearing = cask && mesh.children[0].getWorldQuaternion(new Quaternion())
  props.near()[1]()
  let low = standing, contact = 0, released = false
  // Lift, maintain the grip, swing any tool, then lower it and stand up.
  for (let i = 0; i < 142; i++) {
    if (i === 41 && !cask) props.act()
    if (i === 91) assert(props.drop())
    step()
    if (i < 19) low = Math.min(low, actor.hips.position.y)
    if (cask && i < 5) assert(Math.abs(mesh.position.y - 0.292) < 0.005, 'cask lifted before the hands arrived')
    if (cask && i === 32) assert(bearing.angleTo(mesh.children[0].getWorldQuaternion(new Quaternion())) < 0.045)
    if (!props.held) {
      if (!released && cask) assert(mesh.position.y < 0.37, 'dropped from waist height')
      released = true
      continue
    }
    assert.equal(props.held, kind)
    if (i < 15) continue
    for (const l of actor.limbs) {
      if (!cask && kind !== 'pike' && l.d > 0) continue
      const palm = mesh.worldToLocal(point(l.wrist, -0.016 * l.d, -0.083, 0.006))
      if (cask) {
        // Hands slide from the upper hoop to the waist of the barrel.
        const radius = Math.hypot(palm.x, palm.z)
        assert(palm.x * l.d > 0 && radius > 0.185 && radius < 0.241)
      } else {
        const y = physical[kind].carry.grip + (l.d > 0 ? 0.26 : 0)
        assert(palm.distanceTo(new Vector3(-0.008 * l.d, y, 0)) < 0.003, kind + ' slipped')
      }
      contact++
    }
  }
  if (cask) assert(low < standing - 0.08, 'legs did not take the load')
  assert(released && contact > 84 && will.props.phase === 'free')
}

for (const [job, width, y] of [['porter', 0.19, -0.082], ['bread', 0.181, -0.007], ['mercer', 0.18, 0.033]]) {
  const profile = forWork(forGame(job === 'porter' ? 'porter' : 'woman', 41), job)
  const s = figure(profile, 1, 0, 0, Math.PI)
  const f = drawing(makePerson(profile.kind, profile.slot, profile))
  const task = f.task = business(f.actor, job, 41)
  s.loaded = true
  for (let i = 0; i < 120; i++) {
    s.clock += 1 / 60
    if (i > 30 && i < 72) s.angle += 0.026
    s.speed = i > 73 ? 0 : 1.39
    s.dx = Math.sin(s.angle) * s.speed
    s.dz = Math.cos(s.angle) * s.speed
    s.x += s.dx / 60
    s.z += s.dz / 60
    pose(f, s)
    task.setLoaded(true)
    task.pose(s.clock, 1 / 60, s.speed, 'idle', s.clock, 1, 1, f.body.feet)
    for (const l of f.actor.limbs) {
      const palm = point(l.wrist, -0.019 * l.d, -0.074, 0.006)
      assert(palm.distanceTo(point(task.cargo, width * l.d, y, 0)) < 0.001, job + ' grip slipped')
    }
  }
  task.dispose()
}
console.log('Lift, cask bearing, tool arcs, controlled release and loaded walkers passed.')
