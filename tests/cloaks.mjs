// Run with node tests/cloaks.mjs. Walk people in cloaks and gowns through
// a full stride and check, frame by frame, that nothing worn beneath (the
// arms, sleeves, hands and anything held) comes out through the cloth.
// Hands may come out through the front opening, where there is no cloth.
import assert from 'node:assert/strict'
import { Box3, Matrix4, Triangle, Vector3 } from 'three'
import { londoner } from '../src/people.js'
import { makePerson } from '../src/players.js'
import { carriage } from '../src/players/manner.js'
import { plantFeet } from '../src/players/footing.js'
import { outerMark } from '../src/players/layers.js'

const count = +(process.argv[2] || 24)
const verbose = process.argv.includes('--verbose')
const dt = 1 / 30
const p = new Vector3(),
  inverse = new Matrix4()
const sectors = 36,
  band = 0.02
const people = []
for (let k = 0, seed = 7000; people.length < count && k < 4000; k++) {
  for (const where of [
    { place: 'city', weather: 'rain' },
    { place: 'bank', weather: 'clear' },
  ]) {
    const d = londoner(seed + k * 17, where)
    // A gown has sleeves of its own and the arms come out of it, so only
    // cloaks, which go over the arms, are checked here.
    if ((d.outer === 'cloak' || d.outer === 'longcloak') && d.age >= 18 && people.length < count) people.push(d)
  }
}
let worst = 0,
  checked = 0
const faults = []
for (const d of people) {
  const actor = makePerson(d.kind, d.slot, d)
  const mesh = actor.root.getObjectByName('Costume')
  const { position, uv, skinIndex, skinWeight } = mesh.geometry.attributes
  const bones = mesh.skeleton.bones
  // Everything on the arms, and what the hands hold.
  const arm = new Set()
  for (const l of actor.limbs.slice(0, 2)) l.shoulder.traverse((b) => arm.add(bones.indexOf(b)))
  // A staff stands in front of the cloak. Its only vertices are at the
  // two ends, so a radius test misses crossings midway down the shaft and
  // can mistake a visible tip above the hand for a tear at the shoulder.
  // Test the full shaft against the moving cloth in the staff's own frame.
  const staff = d.aid === 'staff' ? bones.findIndex((b) => b.name === 'Aid') : -1
  const shaft = new Box3(), face = new Triangle(), toStaff = new Matrix4()
  const cloth = new Map()
  const outer = [],
    inner = []
  for (let k = 0; k < position.count; k++) {
    if (uv.getY(k) > outerMark - 0.5) {
      outer.push(k)
      if (staff >= 0) cloth.set(k, new Vector3())
    } else if (skinIndex.getX(k) === staff) {
      shaft.expandByPoint(p.fromBufferAttribute(position, k).applyMatrix4(mesh.skeleton.boneInverses[staff]))
    } else if (arm.has(skinIndex.getX(k)) && skinWeight.getX(k) > 0.5) inner.push(k)
  }
  const state = {}
  let deepest = 0,
    at = null
  for (let frame = 0; frame < 76; frame++) {
    const t = frame * dt,
      speed = frame < 10 ? 0 : 1.3
    actor.root.position.z += speed * dt
    actor.update(t, dt, speed, 'walk', state.feet?.phase)
    plantFeet(actor, state, dt)
    carriage(actor, state, dt, t, 0, speed)
    if (frame < 40) continue
    actor.root.updateMatrixWorld(true)
    inverse.copy(actor.hips.matrixWorld).invert()
    if (staff >= 0) toStaff.copy(bones[staff].matrixWorld).invert().multiply(mesh.matrixWorld)
    // The cloth's distance from the body's axis, by height and bearing.
    const reach = new Map()
    let top = -Infinity,
      bottom = Infinity
    for (const k of outer) {
      p.fromBufferAttribute(position, k)
      mesh.applyBoneTransform(k, p)
      if (staff >= 0) cloth.get(k).copy(p).applyMatrix4(toStaff)
      p.applyMatrix4(mesh.matrixWorld).applyMatrix4(inverse)
      const key = Math.floor(p.y / band) * sectors + sector(p)
      const r = Math.hypot(p.x, p.z)
      // The cord ties and collar lie close in at the throat.
      if (r < 0.1) continue
      reach.set(key, Math.min(reach.get(key) ?? Infinity, r))
      top = Math.max(top, p.y)
      bottom = Math.min(bottom, p.y)
    }
    if (staff >= 0) {
      const indices = mesh.geometry.index.array
      for (let i = 0; i < indices.length; i += 3) {
        if (!cloth.has(indices[i])) continue
        face.set(cloth.get(indices[i]), cloth.get(indices[i + 1]), cloth.get(indices[i + 2]))
        assert(!shaft.intersectsTriangle(face), `Staff intersects ${d.outer}, seed ${d.seed}, frame ${frame}`)
      }
    }
    for (const k of inner) {
      p.fromBufferAttribute(position, k)
      mesh.applyBoneTransform(k, p)
      p.applyMatrix4(mesh.matrixWorld).applyMatrix4(inverse)
      // Leave the collar, the very top of the shoulder where cloth and sleeve
      // meet, and the hem.
      if (p.y > top - 0.07 || p.y < bottom + 0.03) continue
      const s = sector(p),
        y = Math.floor(p.y / band)
      // Cloth must cover this bearing at this height and on both sides of it.
      const r = [-1, 0, 1].map((ds) => reach.get(y * sectors + ((s + ds + sectors) % sectors)))
      if (r.some((x) => x === undefined)) continue
      const out = Math.hypot(p.x, p.z) - Math.max(...r)
      if (out > deepest) {
        deepest = out
        at = { frame, y: +p.y.toFixed(2), bearing: Math.round((s * 360) / sectors), bone: bones[skinIndex.getX(k)].name, top: +top.toFixed(2), x: +p.x.toFixed(3), z: +p.z.toFixed(3), cloth: r.map((x) => +x.toFixed(3)) }
      }
    }
    checked++
  }
  worst = Math.max(worst, deepest)
  const line = `${d.job} ${d.female ? 'F' : 'M'} ${d.outer} ${d.outfit} carry=${d.carry}: ${(1000 * deepest).toFixed(0)} mm ${at ? JSON.stringify(at) : ''}`
  if (verbose) console.log(line)
  if (deepest > 0.006) faults.push(line)
}
function sector(v) {
  return Math.floor(((Math.atan2(v.x, v.z) + 2 * Math.PI) % (2 * Math.PI)) / ((2 * Math.PI) / sectors)) % sectors
}
if (faults.length) console.log(faults.join('\n'))
assert.equal(faults.length, 0, faults.length + ' of ' + people.length + ' show something through the cloth')
console.log({ people: people.length, framesChecked: checked, deepestMm: Math.round(1000 * worst) })
