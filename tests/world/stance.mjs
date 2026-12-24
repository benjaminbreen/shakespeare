// Follow the clothed figure. Joint positions alone miss the shape of the
// doublet and the way the left sleeve passes the satchel.
import assert from 'node:assert/strict'
import { Matrix4, Object3D, Vector3 } from 'three'
import { roll } from '../../src/people.js'
import { makePerson } from '../../src/players.js'
import { pose } from '../../src/lab/performance.js'
import { figure, DT } from '../../src/lab/encounter.js'

const d = roll.find(person => person.kind === 'will')
const actor = makePerson(d.kind, d.slot, d)
const s = figure(d, 0, 0, 0, 0)
const f = { actor, shadow: new Object3D(), soles: [{}, {}], body: {} }
const cloth = actor.root.getObjectByName('Costume')
const { position, skinIndex } = cloth.geometry.attributes
const joints = cloth.skeleton.bones
const v = new Vector3(), bag = new Matrix4()
const vertex = i => cloth.getVertexPosition(i, v).applyMatrix4(cloth.matrixWorld)
const point = bone => bone.getWorldPosition(new Vector3())
function frame(speed = 0) {
  s.clock += DT
  s.z += speed * DT
  Object.assign(s, { dx: 0, dz: speed, speed, run: Math.min(1, Math.max(0, (speed - 1.8) / 2.2)) })
  pose(f, s)
  s.feet = f.body.feet
  actor.root.updateMatrixWorld(true)
}
for (let i = 0; i < 52; i++) frame()
const pelvis = point(actor.hips)
const sleeve = []
let front = 0, left = Infinity, right = -Infinity
for (let i = 0; i < position.count; i++) {
  const bone = joints[skinIndex.getX(i)]
  if (bone === actor.limbs[0].elbow || bone === actor.limbs[0].wrist) sleeve.push(i)
  if (bone !== actor.spine && bone.name !== 'Thigh') continue
  const p = vertex(i).sub(pelvis)
  if (p.y > 0.09 && p.y < 0.2) front = Math.max(front, p.z)
  if (p.y < 0.03 && p.y > -0.28) {
    left = Math.min(left, p.x)
    right = Math.max(right, p.x)
  }
}
assert(front > 0.1 && front < 0.156, 'doublet projects too far at the waist')
assert(right - left > 0.32 && right - left < 0.40, 'check breeches and tabs together')
assert(sleeve.length > 200)
const wrists = actor.limbs.map(l => point(l.wrist))
assert(Math.abs(wrists[0].z - wrists[1].z) < 0.045, 'satchel arm held forward at rest')
assert(wrists.every(p => p.z - pelvis.z < 0.07 && p.y < pelvis.y), 'hands should hang beside the hips')

// An obstacle just beyond the hand is in range of the next arm swing.
// Wait until the walker steps forward before raising that arm.
f.cargo = [{ x: -0.24, z: 0.62, r: 0.37, h: 1.07 }]
for (let i = 0; i < 12; i++) frame()
assert.equal(f.body.lifts[0], 0)
for (let i = 0; i < 6; i++) frame(1.4)
assert(f.body.lifts[0] > 0.5)
f.cargo = null

// Work in the moving bag's frame. Allow contact with the outer leather,
// but the sleeve must stay outside the bag's interior.
for (const speed of [0, 2.14, 2.8, 5.18, 6.3]) {
  for (let i = 0; i < 140; i++) {
    frame(speed)
    if (i < 40) continue
    bag.copy(actor.satchel.matrixWorld).invert()
    for (const id of sleeve) {
      const p = vertex(id).applyMatrix4(bag)
      assert(Math.abs(p.x) > 0.12 || Math.abs(p.y + 0.007) > 0.095 || Math.abs(p.z) > 0.04, 'sleeve inside satchel')
    }
  }
}
console.log('Will’s silhouette, relaxed hands, rim clearance and satchel passed.')
