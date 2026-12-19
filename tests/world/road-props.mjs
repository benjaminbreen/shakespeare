// Cross the right-angle turn at Cornhill and continue through the next
// gate. The old district can be taken down before the return journey.
import assert from 'node:assert/strict'
import { Group } from 'three'
import { streetProps } from '../../src/play/props.js'
import { makePerson } from '../../src/players.js'
import { links } from '../../src/world/east.js'
import { lanes } from '../../src/cheap/course.js'

const dt = 1 / 60
const idle = () => {}
const gate = links('city')[0]
const [back, fields] = links('helen')
const returnGate = links('edge')[0]
const parish = [['barrel', -27, 14], ['pike', -26.55, 14]]
const farm = [['barrel', 3, 22]]

function street(actor, goods, time, saved) {
  const group = new Group()
  const will = { x: 41, z: 136, angle: Math.PI / 2, vx: 0, vz: 0, props: saved }
  const sim = { clock: time, people: [], limits: { minX: -250, minZ: -250, maxX: 250, maxZ: 250 } }
  const world = { will, sim, folk: [], road: lanes([], false) }
  const props = streetProps(group, world, actor, { heading: () => Math.PI - will.angle, say: idle }, idle, null, goods)
  function step(n) {
    while (n--) {
      sim.clock += dt
      actor.root.position.set(will.x, 0, will.z)
      actor.root.rotation.y = will.angle
      actor.update(sim.clock, dt)
      props.step()
    }
  }
  const save = () => JSON.parse(JSON.stringify(will.props))
  return { will, props, step, save, group }
}

function cross(from, to, link) {
  const before = from.props.debug()
  const load = from.props.depart(link)
  const [x, z] = link.point(from.will.x, from.will.z)
  to.props.warp()
  Object.assign(to.will, { x, z, angle: from.will.angle + link.angle })
  to.props.arrive(load)
  assert.equal(from.props.held, null)
  assert.equal(to.props.held, before.held)
  assert.equal(to.props.debug().phase, before.phase)
  if (load) {
    assert(!from.props.debug().items.some((q) => q.origin === load.item.origin))
    const after = to.props.debug().items.filter((q) => q.origin === load.item.origin)
    assert.equal(after.length, 1)
    assert.equal(after[0].x, load.position.x)
    assert.equal(after[0].z, load.position.z)
  }
}

for (const kind of ['barrel', 'pike', 'broom', 'club']) {
  const actor = makePerson('will')
  const goods = [[kind, 41.71, 136], ['barrel', 9, 42]]
  const city = street(actor, goods, 234)
  const helen = street(actor, parish, 2)
  city.props.near()[1]()
  city.step(30)
  assert.equal(city.props.held, kind)
  cross(city, helen, gate)
  assert.equal(city.props.debug().items.length, 1)
  assert(!city.group.children[0].visible && !city.group.children[1].visible)
  assert.equal(city.props.near(), null)
  const saved = city.save()
  helen.step(3)
  helen.will.z = -41
  helen.step(1)
  const edge = street(actor, farm, 18)
  cross(helen, edge, fields)
  edge.step(2)
  const rebuilt = street(actor, parish, 0)
  cross(edge, rebuilt, returnGate)
  rebuilt.will.z = 41
  rebuilt.step(1)
  const resumed = street(actor, goods, 234, saved)
  assert.equal(resumed.props.debug().items.length, 1)
  cross(rebuilt, resumed, back)
  assert.equal(resumed.will.props.index, 0)
  assert.equal(resumed.props.debug().items.length, 2)
  assert.equal(rebuilt.props.debug().items.length, 2)
  resumed.step(2)
  const loaded = street(makePerson('will'), goods, 234, resumed.save())
  assert.equal(loaded.props.held, kind)
  loaded.step(1)
  assert(loaded.props.drop())
  loaded.step(90)
  assert.equal(loaded.props.held, null)
  assert.equal(loaded.props.debug().items.length, 2)
}

// A throw queued during a pickup should still finish in the new walk.
{
  const actor = makePerson('will')
  const goods = [['barrel', 41.7, 136]]
  const city = street(actor, goods, 185)
  const helen = street(actor, parish, 0)
  city.props.near()[1]()
  city.step(11)
  city.props.act()
  cross(city, helen, gate)
  helen.step(16)
  assert.equal(helen.props.debug().phase, 'throw')
  helen.step(140)
  assert.equal(helen.props.held, null)
  const landed = helen.props.debug().items.at(-1)
  assert(landed.z < 38)
  const rebuilt = street(actor, parish, 0)
  assert.equal(rebuilt.props.debug().items.at(-1).z, landed.z)
  assert.equal(street(actor, goods, 185, city.save()).props.debug().items.length, 0)
  assert.equal(street(makePerson('will'), goods, 185, city.save()).props.debug().items.length, 1)
}

// A parish tool becomes a saved import. A later City content update adds
// native goods without changing which item is in Will's hands.
const actor = makePerson('will')
const source = street(actor, parish, 10)
const original = [['barrel', 4, 2]]
const city = street(actor, original, 140)
Object.assign(source.will, { x: -26.55, z: 14.8, angle: Math.PI })
source.props.near()[1]()
source.step(30)
assert.equal(source.props.held, 'pike')
Object.assign(source.will, { x: -62, z: 41 })
source.step(1)
source.props.act()
source.step(7)
cross(source, city, back)
const fresh = makePerson('will')
const restored = street(fresh, [...original, ['club', 4.45, 2]], 140, city.save())
assert.equal(restored.props.held, 'pike')
restored.step(37)
assert.equal(restored.props.debug().phase, 'hold')
const home = street(fresh, parish, 0)
assert.equal(home.props.debug().items.length, 1)
cross(restored, home, gate)
assert.equal(home.props.debug().items.length, 2)
assert.equal(home.will.props.index, 1)
assert.equal(restored.props.debug().items.length, 2)
console.log('Four prop kinds, two gates, rebuilt streets, in-flight swing and City save passed.')
