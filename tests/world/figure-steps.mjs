// A street figure is built in steps spread over several frames
// (personSteps in src/players.js, used by src/town/index.js). The stepped
// build must give exactly the figure that makePerson gives in one go, also
// when another figure is built between its steps.
import assert from 'node:assert/strict'
import { roll } from '../../src/people.js'
import { makePerson, personSteps } from '../../src/players.js'

// Everything a figure is made of, as one number: the names, the placing of
// every part, and every vertex attribute and index of every mesh.
function sum(actor) {
  let h = 2166136261
  const mix = (v) => (h = Math.imul(h ^ v, 16777619))
  actor.root.updateMatrixWorld(true)
  actor.root.traverse((o) => {
    for (const c of o.name) mix(c.charCodeAt(0))
    for (const v of o.matrix.elements) mix(Math.round(v * 1e5))
    const g = o.geometry
    if (!g) return
    for (const k of Object.keys(g.attributes).sort()) {
      const a = g.attributes[k].array
      for (let i = 0; i < a.length; i++) mix(Math.round(a[i] * 1e5))
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) mix(g.index.array[i])
    mix(g.drawRange.count)
  })
  return h >>> 0
}

const people = roll.filter((d) => d.kind !== 'will').slice(0, 6)
assert.ok(people.length >= 4, 'The roll has too few people to try')
let most = 0
for (const [i, d] of people.entries()) {
  for (const fine of [true, false]) {
    const whole = sum(makePerson(d.kind, d.slot, d, fine))
    const steps = personSteps(d.kind, d.slot, d, fine)
    const other = people[(i + 2) % people.length]
    let n = 0,
      step
    while (!(step = steps.next()).done) {
      n++
      // Another build in the middle must not disturb this one.
      if (n % 5 === 2) makePerson(other.kind, other.slot, other, !fine)
    }
    most = Math.max(most, n)
    assert.equal(sum(step.value), whole, `${d.kind} ${d.slot} (${fine ? 'fine' : 'coarse'}) differs when built in steps`)
    assert.ok(n >= 8, `${d.kind} ${d.slot} was built in ${n} steps: too few to spread over frames`)
  }
}
console.log(`A figure built in steps (${most} at most) is the same as one built in one go.`)
