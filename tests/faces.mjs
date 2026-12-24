// These are limits for this game's shapes. They catch broken geometry.
// Use portraits.mjs to judge the characters and expressions themselves.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { londoner, roll } from '../src/people.js'
import { makePerson } from '../src/players.js'
import { makeTraits } from '../src/players/likeness.js'
import { faceGrid } from '../src/players/portrait.js'

const fixed = JSON.parse(readFileSync(new URL('fixtures/portraits.json', import.meta.url)))
assert.equal(fixed.length, 48)
for (const d of fixed) {
  const young = makeTraits({ ...d, age: 19 })
  const old = makeTraits({ ...d, age: 78 })
  for (const key of ['earOut', 'earSize', 'locks', 'hairline', 'asymmetry', 'skew', 'reserve',
    'midface', 'browPeak', 'lipRatio', 'jawPlane'])
    assert.equal(young[key], old[key], key + ' rerolled as ' + d.seed + ' aged')
}
// Compare at one age. A few outliers should not mask a street of
// nearly identical faces, so leave four people off each end.
const adults = fixed.map(d => makeTraits({ ...d, age: 30 }))
for (const [key, span] of Object.entries({
  faceBreadth: 0.14, midface: 0.012, jawPlane: 0.48, hood: 0.4, lipRatio: 0.29, browPeak: 0.2,
})) {
  const values = adults.map(t => t[key]).sort((a, b) => a - b)
  assert(values.at(-5) - values[4] > span, 'Lost variation in ' + key)
}
for (let seed = 1; seed <= 10000; seed++) {
  const t = makeTraits(londoner(seed))
  assert(t.eye - 1.045 * t.eyeWidth >= 0.01799, 'No room for the inner eyelid on ' + seed)
  assert(t.bridge >= 0.012 && t.tip > 0, 'Collapsed nose on ' + seed)
  assert(t.cheekWidth >= -0.03, 'Pinched cheeks on ' + seed)
  assert(t.lid > 0.6 && t.lipFullness > 0.4, 'Collapsed feature on ' + seed)
}

function measure(profile, fine) {
  const { kind, seed } = profile
  const actor = makePerson(kind, seed, { ...profile, streetDetail: true }, fine)
  const geometry = actor.head.getObjectByName('Expression').children[0].geometry
  const { position: pos, uv, eyeRest } = geometry.attributes
  const { columns, rows } = faceGrid(fine || kind === 'will')
  const middle = (row) => row * (columns + 1) + columns / 2
  const height = pos.getY(middle(rows)) - pos.getY(middle(0))
  const tip = middle(rows / 2)
  let cheeks = 0, jaw = 0, lip = -Infinity, nose = -Infinity
  for (let j = 0; j <= rows; j++) {
    const centre = middle(j), y = pos.getY(centre)
    if (j) assert(y > pos.getY(middle(j - 1)), 'Folded head section on ' + seed)
    if (j > rows * 0.33 && j < rows * 0.67) nose = Math.max(nose, pos.getZ(centre))
    for (let i = centre - columns / 2; i <= centre + columns / 2; i++) {
      const x = Math.abs(pos.getX(i))
      if (y >= 0.057 && y <= 0.115) cheeks = Math.max(cheeks, x)
      if (y >= -0.036 && y <= 0.023) jaw = Math.max(jaw, x)
    }
  }
  const corners = [], seam = []
  for (let i = 0; i < uv.count; i++) {
    if (eyeRest.getX(i) > 4 && eyeRest.getZ(i) === -1 && eyeRest.getW(i) === 0)
      corners.push(pos.getX(i))
    if (uv.getX(i) >= -2 && uv.getX(i) <= -1) {
      lip = Math.max(lip, pos.getZ(i))
      if (uv.getY(i) === 0) seam.push(i)
    }
  }
  assert.equal(corners.length, 2)
  assert(corners[0] < 0 && corners[1] > 0, 'Overlapping eyes on ' + seed)
  assert(jaw < cheeks * 1.02, 'Jaw bulge on ' + seed)
  if (profile.beard === 'pointed') {
    // Follow the left boundary of the beard down the chin. Any daylight
    // between the two in profile shows up as a positive gap here.
    let checked = 0
    for (let i = 0; i < uv.count; i++) {
      if (uv.getX(i) !== -7) continue
      if (uv.getY(i) === 1) break
      const y = pos.getY(i)
      let j = 1
      while (j < rows && pos.getY(middle(j)) < y) j++
      const a = middle(j - 1), b = middle(j)
      const t = (y - pos.getY(a)) / (pos.getY(b) - pos.getY(a))
      assert(pos.getZ(i) <= pos.getZ(a) + (pos.getZ(b) - pos.getZ(a)) * t, 'Detached beard on ' + seed)
      checked++
    }
    assert(checked > 5)
  }
  assert(seam.length > 0 && seam.length % 2 === 0)
  const checkSeal = () => {
    for (let i = 0; i < seam.length / 2; i++) {
      const a = seam[i], b = seam[i + seam.length / 2]
      for (const axis of ['getX', 'getY', 'getZ'])
        assert(Math.abs(pos[axis](a) - pos[axis](b)) < 1e-5, 'Open resting lip on ' + seed)
    }
  }
  checkSeal()
  // Measure the head in its local frame, before idle movement or speech.
  const scale = actor.head.getObjectByName('Expression').parent.scale
  const projection = (nose - lip) * scale.z / (height * scale.y)
  assert(projection > 0 && projection < 0.14, 'Nose projection on ' + seed + ' is ' + projection)
  if (kind !== 'will') {
    const { first } = actor.root.patterns.find(p => p.geometry === geometry)
    assert(geometry.index.array.subarray(first).includes(tip), 'Missing distant tip on ' + seed)
    assert(nose - pos.getZ(tip) < 0.002, 'Nose peak missed on ' + seed)
  }
  actor.update(0.4, 1 / 30, 0, 'idle', 0, { reacting: true, smile: 0.7, blink: 1 })
  checkSeal()
  // Even during a smile the whole exposed eye must close onto one
  // curve. Check the actual vertices, including asymmetric faces.
  const lids = new Map()
  for (let i = 0; i < eyeRest.count; i++) {
    if (eyeRest.getX(i) < 4) continue
    const key = Math.sign(pos.getX(i)) + '/' + eyeRest.getZ(i)
    if (eyeRest.getW(i) === 0) lids.set(key, i)
    const j = lids.get(key)
    for (const axis of ['getX', 'getY', 'getZ'])
      assert(Math.abs(pos[axis](i) - pos[axis](j)) < 1e-5, 'Open eyelid on ' + seed)
  }
  assert(lids.size > 20)
  actor.root.traverse(o => {
    o.geometry?.dispose()
    o.skeleton?.dispose()
  })
  return projection
}

const cast = [
  ...fixed, ...roll,
  ...[2237, 3634, 5766, 6193].map(seed => londoner(seed)),
  ...[4, 8, 12, 16].flatMap(age => [fixed[0], fixed[3]].map(d => ({ ...d, age }))),
  // Hand-set extremes bypass the blended heads. Check the upturned tip
  // on a young child and a broad jaw under narrow cheeks in old age.
  ...[4, 79].map(age => ({
    ...fixed[3], seed: 6, slot: 6, age, personalSeed: null, beard: 'clean',
    faceWidth: -1, cheeks: -1, jaw: 1, chin: 1, length: -1, bridge: -1, nose: -1,
  })),
]
const projections = cast.map(d => {
  const normal = measure(d, false), fine = measure(d, true)
  assert(Math.abs(fine - normal) < 0.005, 'Profile changed with detail for ' + d.seed)
  return fine
})
const sample = projections.slice(0, fixed.length)
const lo = Math.min(...sample), hi = Math.max(...sample)
assert(hi - lo > 0.04, 'Lost the range of profiles')
console.log('Checked 10,000 faces and', cast.length, 'pairs of meshes. Nose projection over the 48 fixed profiles ranges from',
  (100 * lo).toFixed(1) + '% to', (100 * hi).toFixed(1) + '% of head height.')
