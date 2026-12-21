import assert from 'node:assert/strict'
import { stamp, verify } from '../../scripts/build-info.mjs'

const inputs = { version: '1.2.3', revision: 'ab'.repeat(20), source: 'aaa', dirty: true }
const html = stamp('<head></head>', inputs, '2026-01-01T13:45:00.000Z')
assert.match(html, /1\.2\.3 · ababababa \+ edits · 2026-01-01 13:45 UTC/)
assert.equal(verify(html, inputs, 'test.html').time, '2026-01-01T13:45:00.000Z')
assert.throws(() => verify('<head></head>', inputs, 'test.html'), /out of date/)
for (const change of [{ revision: 'cd'.repeat(20) }, { dirty: false }, { source: 'bbb' }, { version: '1.2.4' }]) {
  assert.throws(() => verify(html, { ...inputs, ...change }, 'test.html'), /out of date/)
}
console.log('Build labels identify stale and uncommitted versions.')
