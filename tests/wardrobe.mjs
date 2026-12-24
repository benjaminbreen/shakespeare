// Run with node tests/wardrobe.mjs. Check the fitted surfaces and joints.
import assert from 'node:assert/strict'
import { Box3, Matrix4, Ray, ShaderChunk, ShaderLib, Vector3 } from 'three'
import { londoner } from '../src/people.js'
import { makePerson } from '../src/players.js'
import { carriage } from '../src/players/manner.js'
import { plantFeet } from '../src/players/footing.js'
import { measure } from '../src/players/measure.js'
import { outerMark } from '../src/players/layers.js'
import { kinds } from '../src/players/surface.js'
import { S } from '../src/settings.js'

const actor = (d) => makePerson(d.kind, d.slot, d)
const costume = (a) => a.root.getObjectByName('Costume')

// The two halves of the stocking share one moving edge at the knee.
// A seated pose should keep the same circumference as a straight leg.
for (const [breeches, shoes] of [['trunk', 'ties'], ['canions', 'boots'], ['plain', 'shoes'], ['loose', 'startups']]) {
  const a = actor({ ...londoner(9765, { kind: 'porter', age: 34 }), breeches, shoes })
  const mesh = costume(a)
  const { position, skinIndex } = mesh.geometry.attributes
  for (const { thigh, knee, ankle } of a.limbs) {
    const row = (bone, y) => {
      const id = mesh.skeleton.bones.indexOf(bone)
      const result = []
      for (let i = 0; i < position.count; i++)
        if (skinIndex.getX(i) === id && Math.abs(position.getY(i) - y) < 1e-6) result.push(i)
      return result
    }
    const sole = row(ankle, 0).map(i => position.getZ(i))
    assert(Math.abs(Math.min(...sole) + 0.076) < 1e-6 && Math.abs(Math.max(...sole) - 0.19) < 1e-6)
    const upper = row(thigh, a.hip - a.L), lower = row(knee, a.hip - a.L)
    assert(upper.length >= 16 && upper.length === lower.length)
    let rest
    for (const angle of [0, 0.57, Math.PI / 2, 2.24]) {
      knee.rotation.x = angle
      a.root.updateMatrixWorld(true)
      const edge = upper.map(i => mesh.getVertexPosition(i, new Vector3()))
      let length = 0
      for (const [j, p] of edge.entries()) {
        assert(p.distanceTo(mesh.getVertexPosition(lower[j], new Vector3())) < 1e-6, breeches + ' open knee')
        if (j) length += p.distanceTo(edge[j - 1])
      }
      rest ??= length
      assert(Math.abs(length - rest) < 1e-5, breeches + ' flattened knee')
    }
  }
}

// A new collar must leave the same head, jaw, ears and drinking contact.
for (const [kind, seed, cuts] of [
  ['woman', 1532, [['gown', 'ruff'], ['waistcoat', 'band'], ['kirtle', 'partlet']]],
  ['porter', 1575, [['doublet', 'small'], ['shirt', 'open'], ['velvet', 'ruff']]],
]) {
  // Beard tips can move to clear a high ruff.
  const d = { ...londoner(seed, { kind, age: 22 }), beard: 'clean' }
  const reference = actor(d)
  const face = (a) => a.root.getObjectByName('Expression').children[0].geometry.attributes.position.array
  const original = face(reference)
  for (const [outfit, collar] of cuts) {
    const other = actor({ ...d, outfit, collar })
    assert.deepEqual(reference.head.position, other.head.position)
    assert.deepEqual(reference.lip, other.lip)
    const fitted = face(other)
    assert(original.length === fitted.length && original.every((x, i) => x === fitted[i]), `Face changed in ${outfit}`)
  }
}

// A gown facing and the standing collar of a cloak used to cut straight
// across the pleats. The last linen panel on the torso is the ruff itself.
const player = londoner(21603, { kind: 'player', age: 47 })
const mode = S.figures.ruff
for (const style of ['setts', 'zigzag']) {
  S.figures.ruff = style
  for (const outer of ['cloak', 'longcloak', 'gown']) {
    const d = { ...player, outer, outfit: 'doublet', collar: outer === 'longcloak' ? 'small' : 'ruff', chin: 1 }
    const a = actor(d), mesh = costume(a)
    const { position, uv, skinIndex, surface } = mesh.geometry.attributes
    const spine = mesh.skeleton.bones.indexOf(a.spine)
    let lower = Infinity, upper = -Infinity
    for (let i = 0; i < position.count; i++) {
      if (uv.getY(i) > outerMark - 0.5) upper = Math.max(upper, position.getY(i))
      if (skinIndex.getX(i) !== spine || surface.getX(i) !== kinds.linen) continue
      if (uv.getX(i) === 0 && uv.getY(i) === 0) lower = Infinity
      lower = Math.min(lower, position.getY(i))
    }
    assert(Number.isFinite(lower - upper) && lower > upper, `${outer} through ${style}`)
  }
}
S.figures.ruff = mode

// Across the open jerkin the skin must cover the top seam. Look straight
// into the opening and check the first triangle visible at each height.
for (const [seed, kind] of [[77151, 'porter'], [234537, 'waterman']]) {
  const d = { ...londoner(seed, { kind }), outfit: 'jerkin', collar: 'open', sleeves: 'rolled', outer: 'none' }
  const a = actor(d), mesh = costume(a)
  const { position, surface, skinIndex } = mesh.geometry.attributes
  const spine = mesh.skeleton.bones.indexOf(a.spine)
  const indices = mesh.geometry.index.array
  const ray = new Ray(new Vector3(), new Vector3(0, 0, -1)), hit = new Vector3()
  const vertices = [new Vector3(), new Vector3(), new Vector3()]
  for (const y of [0.541, 0.542, 0.5429]) {
    ray.origin.set(0, a.hip + y * measure(d).torso, 0.2)
    let z = -Infinity, material
    for (let i = 0; i < indices.length; i += 3) {
      if (skinIndex.getX(indices[i]) !== spine) continue
      vertices.forEach((v, j) => v.fromBufferAttribute(position, indices[i + j]))
      if (ray.intersectTriangle(...vertices, false, hit) && hit.z > z) {
        z = hit.z
        material = surface.getX(indices[i])
      }
    }
    assert.equal(material, kinds.skin, `Exposed neckline seam on ${seed} at ${y}`)
  }
}

// A child grows out of a large head relative to their body. Check actual
// generated figures, including the change to adult proportions at 18.
for (const kind of ['woman', 'porter']) {
  let last = 0
  for (const age of [4, 8, 12, 16, 18]) {
    const d = londoner(6417, { kind, age })
    const a = actor({ ...d, beard: 'clean' })
    a.root.updateMatrixWorld(true)
    const bounds = new Box3().setFromObject(a.root.getObjectByName('Expression'), true)
    const size = bounds.max.y - bounds.min.y
    assert(size >= last, `Head shrank at ${age}`)
    assert(Math.abs(bounds.max.y - d.height / 100) < 0.05)
    if (age === 4) assert(bounds.max.y / size < 5.7)
    if (age === 18) assert(bounds.max.y / size > 6.1)
    last = size
  }
}

const grocer = londoner(52465, { kind: 'porter', place: 'bank', weather: 'clear' })
assert.deepEqual([grocer.outfit, grocer.breeches, grocer.apron], ['coat', 'loose', 'linen'])
const same = actor(grocer), moved = actor({ ...grocer, slot: 4633 })
assert.deepEqual(costume(same).geometry.attributes.position.array, costume(moved).geometry.attributes.position.array)
assert.equal(same.limbs[0].restX, moved.limbs[0].restX)
const neighbour = actor(londoner(52466, { kind: 'porter', place: 'bank' }))
assert.notEqual(same.limbs[0].restZ, neighbour.limbs[0].restZ)

// A change to Three's shader chunks must not silently bring the screen
// pattern back to faces. The rest of the scene keeps its normal sampling.
const shader = { ...ShaderLib.standard, uniforms: {} }
costume(same).material.onBeforeCompile(shader)
const rotates = /interleavedGradientNoise\(\s*gl_FragCoord/
assert.match(ShaderChunk.shadowmap_pars_fragment, rotates)
assert.doesNotMatch(shader.fragmentShader, rotates)
assert.doesNotMatch(shader.fragmentShader, /#include <shadowmap_pars_fragment>/)

// In the Bankside sheet the coat showed through the grocer's apron.
// Cast a ray outwards from each covered point of the coat and require
// it to meet the apron, both at rest and throughout a stride.
function apronFit(a) {
  const mesh = costume(a)
  const { position, uv, skinIndex, surface } = mesh.geometry.attributes
  const skirt = mesh.skeleton.bones.indexOf(a.gown)
  const linen = new Map(), coat = []
  for (let i = 0; i < position.count; i++) {
    if (skinIndex.getX(i) !== skirt) continue
    if (uv.getX(i) > 1.5) linen.set(i, new Vector3())
    else if (surface.getX(i) === kinds.cloth && position.getY(i) < a.hip + 0.045 &&
      Math.abs(Math.atan2(position.getX(i), position.getZ(i))) < 0.78) coat.push(i)
  }
  const triangles = []
  const indices = mesh.geometry.index.array
  for (let i = 0; i < indices.length; i += 3) {
    if (linen.has(indices[i])) triangles.push([linen.get(indices[i]), linen.get(indices[i + 1]), linen.get(indices[i + 2])])
  }
  assert(coat.length > 40 && triangles.length > 100)
  const state = {}, matrix = new Matrix4(), ray = new Ray(), hit = new Vector3()
  const pose = (i, v) => mesh.applyBoneTransform(i, v.fromBufferAttribute(position, i)).applyMatrix4(matrix)
  for (let frame = 0; frame <= 60; frame++) {
    const dt = 1 / 30, speed = frame < 10 ? 0 : 1.3
    a.root.position.z += speed * dt
    a.update(frame * dt, dt, speed, speed ? 'walk' : 'idle', state.feet?.phase)
    plantFeet(a, state, dt)
    carriage(a, state, dt, frame * dt, 0, speed)
    if (frame % 5) continue
    a.root.updateMatrixWorld(true)
    matrix.copy(a.hips.matrixWorld).invert().multiply(mesh.matrixWorld)
    for (const [i, v] of linen) pose(i, v)
    for (const i of coat) {
      const p = pose(i, ray.origin)
      ray.direction.set(p.x, 0, p.z).normalize()
      assert(triangles.some(([u, v, w]) => ray.intersectTriangle(u, v, w, false, hit)),
        `Coat through ${a.profile.apron} apron at frame ${frame}, vertex ${i}`)
    }
  }
}
apronFit(same)
apronFit(actor({ ...grocer, apron: 'leather' }))
console.log('Checked knee seams, shoe pivots, necklines, child proportions, stable fit, figure shadows and moving aprons')
