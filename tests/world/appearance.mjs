import assert from 'node:assert/strict'
import { settings, S } from '../../src/settings.js'
import { look } from '../../src/players/surface.js'

const finish = {
  skinTone: 0.86, skinGlow: 1, eyeWhite: 0.83, catchlight: 0.8, eyesIn: 0.3,
  velvet: 1.05, leather: 1.55, metal: 0.95, weave: 1.5, creases: 0.95, hairGloss: 1.05,
}

function check(values) {
  assert.deepEqual(S.look, values)
  for (const [key, value] of Object.entries(values))
    assert.equal(look[key].value, value, key)
}

check(finish)
const saved = { 'look.skinGlow': 0.55, 'look.weave': 1, 'camera.fov': 60 }
settings.import(saved)
check({ ...finish, skinGlow: 0.55, weave: 1 })
assert.deepEqual(JSON.parse(settings.export()), saved)
settings.reset('look')
check(finish)
assert.deepEqual(settings.changed(), ['camera.fov'])
settings.preset('classic')
assert.equal(S.look.weave, 1)
assert.equal(S.look.hairGloss, 1)
settings.preset('recommended')
check(finish)
assert.deepEqual(settings.changed(), [])
console.log('Skin and cloth settings, saved overrides and live materials passed.')
