// People standing about: the hands go where each way of standing puts them,
// leave when the person walks off or has something to hold, and stay out of
// the body.
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { makePerson } from '../../src/players.js'
import { londoner } from '../../src/people.js'

const person = (seed, trade, more = {}) => {
  const p = { ...londoner(seed, { trade }), streetDetail: true, carry: 'none', aid: 'none', outer: 'none', ...more }
  return makePerson(p.kind, p.slot, p)
}
const run = (a, from, seconds, speed = 0, action = 'idle') => {
  for (let i = 0; i < seconds * 30; i++) a.update(from + i / 30, 1 / 30, speed, action)
  a.root.updateMatrixWorld(true)
}
// Where a hand is, in the frame of the chest.
const palm = (a, l) => a.spine.worldToLocal(l.wrist.localToWorld(new Vector3(0, -0.06, 0)))

const expected = {
  clasp: ({ x, y, z }) => Math.abs(x) < 0.1 && z > 0.12 && y < 0.15,
  wrist: ({ x, y, z }) => Math.abs(x) < 0.12 && z > 0.12 && y < 0.15,
  bothHips: ({ x, y }) => Math.abs(x) > 0.13 && y > 0 && y < 0.2,
  belt: ({ y, z }) => z > 0.08 && y > 0 && y < 0.2,
  cross: ({ y, z }) => z > 0.12 && y > 0.12 && y < 0.36,
  behind: ({ x, z }) => Math.abs(x) < 0.12 && z < -0.12,
}
let checked = 0
for (const [stance, right] of Object.entries(expected))
  for (const [seed, trade] of [[811, 'Maidservant'], [5402, 'Porter'], [9123, 'Merchant'], [16974, 'Labourer']]) {
    const a = person(seed, trade, { stance })
    run(a, 10, 3)
    for (const l of a.limbs) {
      const p = palm(a, l)
      assert(right(p), `${trade} (${stance}): hand at ${p.toArray().map((v) => v.toFixed(3))}`)
      // Outside a trunk of ordinary build, whichever way it goes round.
      assert((p.x / 0.13) ** 2 + (p.z / 0.095) ** 2 > 1, `${trade} (${stance}): hand inside the body`)
      assert(l.elbow.rotation.x < 0.01 && l.elbow.rotation.x > -2.6, 'An elbow bends backward')
      checked++
    }
    // Setting off, both arms swing free within a second and a half.
    run(a, 13, 1.5, 1.4, 'walk')
    for (const l of a.limbs) assert(palm(a, l).y < 0.12, `${trade} still holds ${stance} on the move`)
  }

// Both forearms should clear the front of a stout man's doublet.
const broad = person(12345, 'Player', { stance: 'cross' })
run(broad, 0, 2)
for (const limb of broad.limbs) {
  const arm = broad.spine.worldToLocal(limb.elbow.localToWorld(new Vector3(0, -0.18, 0)))
  assert(arm.z > 0.21, 'Folded sleeve inside the doublet')
}

// A hand dropping from the chin has to travel nearly the length of
// the torso. Check the whole move, even when speed changes in one tick.
for (const stance of ['clasp', 'cross', 'behind', 'bothHips', 'chin']) {
  const a = person(77151, 'Porter', { stance })
  let last
  for (let i = 0; i < 300; i++) {
    const walk = i >= 60 && i < 125
    a.update(i / 60, 1 / 60, walk ? 1.7 : 0, walk ? 'walk' : i < 200 ? 'idle' : 'talk')
    const next = a.limbs.map((l) => palm(a, l))
    for (const [j, p] of next.entries()) {
      if (last) assert(last[j].distanceTo(p) < 0.1, `Abrupt arm movement in ${stance}`)
      if (stance === 'behind') assert(Math.hypot(p.x, p.z) > 0.14, 'Hand moved through the hips')
    }
    last = next
  }
}

// A load keeps its own hand.
const laden = person(811, 'Maidservant', { carry: 'basket', stance: 'bothHips' })
const empty = person(811, 'Maidservant', { carry: 'none', stance: 'bothHips' })
run(laden, 10, 3), run(empty, 10, 3)
const left = (a) => a.limbs.find((l) => l.d < 0)
assert(palm(laden, left(laden)).distanceTo(palm(empty, left(empty))) > 0.04, 'A basket hand went to the hip')

// The same seed always stands the same way, and a street shows variety.
const where = (a) => a.limbs.map((l) => palm(a, l).toArray().map((v) => v.toFixed(3)).join()).join(' ')
const one = person(3333, 'Tailor'), two = person(3333, 'Tailor')
run(one, 5, 4), run(two, 5, 4)
assert.equal(where(one), where(two))
const seen = new Set()
for (let i = 0; i < 24; i++) {
  const a = person(100 + i * 77, ['Porter', 'Goodwife', 'Tailor', 'Merchant'][i % 4])
  run(a, 5, 1)
  seen.add(a.limbs.map((l) => palm(a, l).toArray().map((v) => Math.round(v * 9)).join()).join(' '))
}
assert(seen.size >= 8, `Only ${seen.size} ways of standing among 24 people`)
console.log(`Checked ${checked} hands at rest, setting off, a laden arm and ${seen.size} different stances among 24 people.`)
