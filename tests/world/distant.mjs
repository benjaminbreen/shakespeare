import assert from 'node:assert/strict'
import { Group, Matrix4, Color, Box3, Vector3 } from 'three'
import { roll } from '../../src/people.js'
import { distant } from '../../src/town/distant.js'

const crowd = new Group()
const paving = 1.25
const draw = distant(crowd, 1, () => paving)
const [round, flared] = crowd.children
assert.equal(crowd.children.length, 2)
assert(crowd.children.every((m) => m.isInstancedMesh))
const base = { ...roll[3], height: 177.5, age: 30, hat: 'none', under: 'none', outer: 'none', carry: 'none', aid: 'none' }
const eye = { x: 0, z: 0 }
const point = new Vector3()
function render(profile = {}, state = {}) {
  const d = { ...base, ...profile }
  draw([{ d, x: 21, z: 0, angle: 0, index: 1, speed: 0, ...state }], eye, 1, 21)
  const parts = []
  for (const mesh of crowd.children) {
    assert(mesh.count <= mesh.instanceMatrix.count)
    const vertices = mesh.geometry.attributes.position
    for (let i = 0; i < mesh.count; i++) {
      const matrix = new Matrix4(), color = new Color(), box = new Box3()
      mesh.getMatrixAt(i, matrix)
      mesh.getColorAt(i, color)
      assert(matrix.elements.every(Number.isFinite))
      for (let j = 0; j < vertices.count; j++) box.expandByPoint(point.fromBufferAttribute(vertices, j).applyMatrix4(matrix))
      assert(box.min.y >= paving - 1e-5)
      parts.push({ box, color: color.getHex() })
    }
  }
  return parts
}
const size = (part) => part.box.getSize(new Vector3())
const tint = (parts, color) => parts.filter((p) => p.color === color)
const skin = new Color(base.skin).getHex()
const head = (parts) => tint(parts, skin).sort((a, b) => b.box.max.y - a.box.max.y)[0]
const adult = head(render())
const child = head(render({ height: 100, age: 4 }))
assert(Math.abs(size(child).y / size(adult).y - 0.85) < 0.01)
assert(Math.abs(child.box.max.y - paving - 1) < 0.05)

const hatColor = '#156276', outerColor = '#714281'
const broad = tint(render({ hat: 'broad', hatColor }), 0x156276)
const tall = tint(render({ hat: 'copotain', hatColor }), 0x156276)
assert(Math.max(...broad.map((p) => size(p).x)) > Math.max(...tall.map((p) => size(p).x)))
assert(Math.max(...tall.map((p) => p.box.max.y)) > Math.max(...broad.map((p) => p.box.max.y)))
const cloak = tint(render({ outer: 'longcloak', outerColor }), 0x714281)
assert.equal(flared.count, 1)
assert(cloak.some((p) => p.box.min.y < paving + 0.25))
assert.equal(tint(render({}, { job: 'porter', loaded: true }), 0xd4b480).length, 1)
assert.equal(tint(render({}, { job: 'porter', loaded: false }), 0xd4b480).length, 0)
const full = render({ outfit: 'coat', outer: 'cloak', hat: 'felt', carry: 'basket', aid: 'staff' }, { speed: 1.4 })
assert.equal(round.count, 20)
assert.equal(full.length, 21)
assert.equal(render({}, { x: 20.99 }).length, 0)
assert.equal(render({}, { x: 93 }).length, 0)
assert(crowd.children.every((m) => !m.visible))
console.log('distant walkers ok')
