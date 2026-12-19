import { Vector3 } from 'three'
import assert from 'node:assert/strict'
import { occupation, business } from '../../src/houses/business.js'
import { authored, roster } from '../../src/houses/roll.js'
import { timetable, serviceAt } from '../../src/houses/day.js'
import { courtPerson } from '../../src/houses/costumes.js'
import { kinds } from '../../src/players/surface.js'

const guests = {}
for (let day = 1; day <= 31; day++) {
  for (const shift of timetable(day)) {
    const when = serviceAt(1440 * (day - 1) + shift.at)
    for (const card of roster(when, 1593)) {
      const kind = occupation(card, when)
      if (!kind) continue
      assert(!['guard', 'soldier'].includes(card.role))
      assert(!(card.post === 'banquet' && shift.key === 'cloth'))
      if (card.id.startsWith('visitor-')) guests[kind] ??= card
    }
  }
}
assert(guests.wine && guests.petition)

const actors = [
  [authored.finch, 'seal'],
  [authored.kit, 'signet'],
  [authored.george, 'petition'],
  [authored.helen, 'wine'],
  [authored.isabel, 'wine'],
  [authored.joyce, 'wine'],
  [authored.ruth, 'wine'],
  [guests.petition, 'petition'],
  [guests.wine, 'wine'],
]
const where = (o, ...xyz) => o.localToWorld(new Vector3(...xyz))
function pleats(m) {
  const mesh = m.root.getObjectByName('Costume')
  const { skinIndex, surface, position } = mesh.geometry.attributes
  const spine = mesh.skeleton.bones.indexOf(m.spine)
  const points = []
  for (let i = 0; i < position.count; i++) {
    if (skinIndex.getX(i) !== spine || surface.getX(i) !== kinds.linen) continue
    if (position.getY(i) < m.hip + 0.49 || position.getZ(i) < 0.04) continue
    points.push(
      new Vector3().fromBufferAttribute(position, i).applyMatrix4(mesh.skeleton.boneInverses[spine]),
    )
  }
  assert(points.length)
  return points
}
const contact = (a, b) => assert(a.distanceTo(b) < 0.001, 'Grip slipped by ' + a.distanceTo(b) + ' m')
for (const [card, kind] of actors) {
  const m = courtPerson(card.role, card.seed, { ...card.details, letterPouch: kind !== 'wine' })
  const task = business(m, kind)
  const { paper, bag, vessel } = task
  const ruff = vessel && card.role === 'lady' ? pleats(m) : null
  const [left, right] = m.limbs
  const cues = []
  let high = 0
  for (let i = 0; i < 240; i++) {
    const t = i / 30
    m.root.rotation.y = 2 * Math.sin(t)
    const { sound } = task.update(
      t,
      1 / 30,
      i < 30 || i > 204 ? 1.1 : 0,
      false,
      i === 30 ? { seen: false } : false,
    )
    if (sound) cues.push(sound)
    m.root.updateMatrixWorld(true)
    if (task.raised === 1) high++
    if (paper) {
      const lift = paper.position.y - bag.position.y + 0.031
      if (i < 30 || i > 223) assert(Math.abs(lift) < 1e-6)
      if (lift > 0.001) contact(where(paper, 0.07, 0.024, 0), where(right.wrist, -0.026, -0.088, 0.023))
      if (task.raised === 1) {
        if (kind !== 'petition')
          contact(where(paper, -0.07, -0.023, 0), where(left.wrist, 0.026, -0.088, 0.023))
        for (const hand of kind === 'petition' ? [right] : m.limbs) {
          const index = hand.wrist.children.find((b) => b.name === 'Finger')
          const tip = paper.worldToLocal(where(index.children[0], -0.004 * hand.d, -0.039, 0))
          assert(tip.z > 0.008 && tip.z < 0.017, 'Finger through the sheet or too far off it')
          const thumb = hand.wrist.children.find((b) => b.name === 'Thumb')
          assert(paper.worldToLocal(where(thumb, -0.027 * hand.d, -0.05, 0.023)).z < -0.003)
        }
      }
    } else {
      contact(where(vessel), where(right.wrist, -0.032, -0.082, 0))
      if (ruff) {
        const palm = m.spine.worldToLocal(where(right.wrist, 0.002, -0.046, 0))
        assert(
          ruff.every((p) => palm.distanceToSquared(p) > 0.043 ** 2),
          card.id + ' catches the ruff',
        )
      }
      if (task.raised === 1) contact(where(vessel, 0, 0.131, -0.048), m.head.localToWorld(m.lip.clone()))
      const wine = vessel.getObjectByName('Claret')
      const centre = where(wine)
      for (const p of [
        [0.043, 0, 0],
        [0, 0, 0.043],
        [0, 0, -0.043],
      ]) {
        const edge = where(wine, ...p)
        assert(Math.abs(centre.y - edge.y) < 1e-6)
        assert(vessel.worldToLocal(edge).y < 0.131)
      }
    }
  }
  assert.deepEqual(cues, [paper ? 'paper' : 'cup'])
  assert(high > 20)
}
console.log(
  'Checked fingertip contact, cup grip, rim, wine level, clearance for carrying and both ends of each gesture.',
)
