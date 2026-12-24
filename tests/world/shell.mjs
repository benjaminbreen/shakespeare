// The inner faces of a room and the walls left out of the picture.
import assert from 'node:assert/strict'
import * as T from 'three'
import { housePlan } from '../../src/houses/plan.js'
import { chamberOf, fitted } from '../../src/places/shell.js'
import { cutaway, during, open, shut, leftOut } from '../../src/world/cutaway.js'

const near = (a, b) => assert(Math.abs(a - b) < 1e-6, a + ' is not ' + b)

// A shop turned a quarter round: its axes follow the house.
const shop = fitted((i, k) => [10 + k, 20 - i], 6, 8, 1, [[2, -4, 0.6, 1.2, true], [-1, -3, 1, 1, false]])
near(shop.u[0], 0)
near(shop.u[1], -1)
near(shop.v[0], 1)
assert(shop.left > -3 && shop.right < 3 && shop.back > -8 && shop.front < 0)
assert(shop.tall(2, -4) && !shop.tall(-1, -3), 'only what is tall may move the camera')

// A hall with a bay on its west side. The hall's walls are 0.4 m thick.
const house = housePlan()
const hall = house.room('hall', 'Hall', 0, 0, 8, 12, 0, 6)
const bay = house.room('bay', 'Bay', -3, 4, 0.2, 8, 0, 5)
bay.joins = hall
for (const [x, z, w, d] of [[0, 2, 0.4, 4], [0, 10, 0.4, 4], [8, 6, 0.4, 12], [4, 0, 8, 0.4], [4, 12, 8, 0.4], [-3, 6, 0.4, 4], [-1.5, 4, 3, 0.4], [-1.5, 8, 3, 0.4]]) house.box(x, z, w, d, 0, 6)
house.box(6, 6, 1, 2, 0, 2.2, 'furniture')
const s = chamberOf(house, hall)
assert(s.left > 0.2 && s.left < 0.6 && s.right < 7.8 && s.back > 0.2 && s.front < 11.8)
assert(s.tall(6, 6) && !s.tall(0, 2), 'a wall is not furniture')
const b = chamberOf(house, bay)
assert.equal(b.right, Infinity, 'the bay has no wall towards the hall')
assert(b.left > -2.8 && b.back > 4.2 && b.front < 7.8)
assert(b.wide.right === s.right && b.wide.left === b.left, 'the hall is seen from the bay')
assert.equal(chamberOf(house, { outside: true }), null)

// Canted walls keep the middle of the room on their own side.
bay.shell = null
bay.sides = [[0, 4], [-1.5, 4], [-3, 5.2], [-3, 6.8], [-1.5, 8], [0, 8]]
const canted = chamberOf(house, bay).facets
assert.equal(canted.length, 5)
assert(canted.every((p) => p.x * -1.2 + p.z * 6 + p.w > 0) && canted.some((p) => p.x * -4 + p.z * 4 + p.w < 0))

// The walls go for the player's own view and are back when it is drawn.
const camera = new T.PerspectiveCamera(50, 1.6, 0.05, 100), scene = new T.Scene()
camera.position.set(-3, 2, 5)
camera.lookAt(4, 1, 5)
const renderer = { getRenderTarget: () => null, getDrawingBufferSize: (v) => v.set(800, 500), clippingPlanes: [] }
const side = { x: 1, y: 0, z: 0, w: -0.3 }
let drawn = 0, clippedInDraw = 0
const look = () => during(renderer, scene, camera, () => {
  drawn++
  const p = cutaway.roomCutA.value, at = new T.Vector3(3, 1, 5).applyMatrix4(camera.matrixWorldInverse)
  if (cutaway.roomShare.value.x) {
    clippedInDraw = renderer.clippingPlanes.length
    // The plane is the same plane in the camera's own space, and a pixel's
    // direction comes back to the point it shows.
    near(p.x * at.x + p.y * at.y + p.z * at.z + p.w, 2.7)
    const clip = new T.Vector4(3, 1, 5, 1).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix)
    const lens = cutaway.roomLens.value, px = (clip.x / clip.w + 1) * 400, py = (clip.y / clip.w + 1) * 250
    near((px * lens.x + lens.z) * clip.w, at.x)
    near((py * lens.y + lens.w) * clip.w, at.y)
  }
  return cutaway.roomShare.value.x
})
look()
assert.equal(cutaway.roomShare.value.x, 0)
assert.equal(renderer.clippingPlanes.length, 0)
open({ sides: [side], share: 1, gap: 1, will: new T.Vector3(3, 1.2, 5), floor: 0, box: { ...s, ...s.wide } })
look()
assert.equal(clippedInDraw, 1, 'cutaway enables clipping planes during room draw')
assert.equal(renderer.clippingPlanes.length, 0, 'clipping planes are restored after room draw')
assert(leftOut(0, 1, 5) && !leftOut(3, 1, 5))
assert.equal(cutaway.roomShare.value.x, 0, 'other views must see the walls')
assert(scene.children.every((o) => !o.visible))
shut()
assert(!leftOut(0, 1, 5) && drawn === 2)
// Each material reads it through three's own clipping code, gated so outdoor
// and shadow shaders compile without discard and keep hardware early-Z.
const added = T.ShaderChunk.clipping_planes_fragment.split('if(roomShare.x>0.)')
assert(added.length === 2 && !/for *\(/.test(added[1]), 'a loop would slow every material')
assert(added[0].trimEnd().endsWith('#if NUM_CLIPPING_PLANES > 0'), 'cutaway discard must be gated behind NUM_CLIPPING_PLANES > 0')
console.log('shell: ok')
