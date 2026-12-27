// The painted pictures in public/art are as new as what paints them.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { note, pictures, text } from '../../scripts/surfaces/paint.mjs'

const kept = Object.fromEntries(readFileSync(note, 'utf8').trim().split('\n').map((line) => line.split(' ')))
for (const [name, picture] of Object.entries(pictures)) {
  assert.ok(existsSync('public/art/painted-' + name + '.webp'), 'no picture of ' + name)
  assert.equal(kept[name], text(picture), name + ' was repainted in the code: run node scripts/surfaces/paint.mjs')
}
console.log('painted ok')
