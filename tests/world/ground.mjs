// node tests/world/ground.mjs
import assert from 'node:assert/strict'
import { heightAt, slopeAt, ramp, terrace, lay, lift, level } from '../../src/world/ground.js'

assert.ok(level())
assert.equal(heightAt(0, 0), 0)
// A hillside falling nine metres to the south over 120 m. It is level
// across for 80 m, so the lanes that cross the street run level.
lay('south', ramp([[-70, -80, 0], [-130, -80, -4.5], [-190, -80, -9]], 80, 30))
assert.ok(!level())
assert.equal(heightAt(-70, -80), 0)
assert.ok(Math.abs(heightAt(-190, -80) + 9) < 1e-9)
assert.ok(Math.abs(heightAt(-130, -80) + 4.5) < 1e-9)
// Level across the street, easing to the surrounding ground beyond it.
assert.equal(heightAt(-130, -45), heightAt(-130, -80))
assert.ok(heightAt(-130, -25) > -4.5 && heightAt(-130, -25) < 0)
assert.equal(heightAt(-130, -5), 0)
assert.equal(heightAt(0, 0), 0, 'Cheapside stays level')
// Never steeper than a street can be walked: under one in six along the fall.
for (let x = -72; x > -188; x -= 1) assert.ok(Math.abs(slopeAt(x, -80, -1, 0)) < 0.17, 'steep at ' + x)
assert.ok(slopeAt(-130, -80, -1, 0) < 0, 'falls to the south')
assert.ok(Math.abs(slopeAt(-130, -80, 0, 1)) < 1e-9, 'level across')
// Continuous everywhere nearby.
for (let x = -40; x > -230; x -= 0.5)
  for (let z = -160; z < 0; z += 0.5)
    assert.ok(
      Math.abs(heightAt(x, z) - heightAt(x - 0.5, z)) < 0.3 && Math.abs(heightAt(x, z) - heightAt(x, z + 0.5)) < 0.3,
      'step at ' + x + ', ' + z,
    )
// A wharf at the foot joins the street without a step.
lay('south', terrace(-215, -120, -190, -40, -9, 2))
assert.ok(Math.abs(heightAt(-195, -80) + 9) < 1e-9)
assert.ok(Math.abs(heightAt(-189, -80) + 9) < 0.05)
lift('south')
assert.ok(level())
assert.equal(heightAt(-130, -80), 0)
console.log('ground ok')
