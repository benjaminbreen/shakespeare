import assert from 'node:assert/strict'
import { deterministic, suggest } from '../../src/writing/muse.js'
import { library } from '../../src/writing/library.js'

const fields = [
  'title',
  'genre',
  'theme',
  'setting',
  'conflict',
  'act1',
  'act2',
  'act3',
  'act4',
  'act5',
  'scene',
  'character',
  'motive',
  'dialogue',
  'direction',
]
const sources = [
  'alice',
  'order',
  'daisies',
  'knight',
  'parrot',
  'whisper',
  'snail',
  'chest',
  'stolen',
  'petrarch',
  'merchant',
  'hugh',
  'gesture',
]
const title = (id, field = 'title', args = {}) => deterministic({ entry: { id }, field, ...args })
assert.equal(title('knight'), 'The Cavalier')
assert.equal(title('knight', 'genre'), 'History')
assert.equal(title('daisies'), 'The Flowers of May')
assert.equal(title('daisies', 'genre'), 'Comedy')
assert.equal(title('alice'), 'The Clean Sheet')
assert.equal(title('order'), 'The Clean Sheet')
assert.equal(title('chest'), 'The Wrong Twin')
assert.equal(title('snail', 'genre', { unlocked: ['Comedy'] }), 'Comedy')
assert.equal(title('knight', 'genre', { unlocked: ['History play', 'Comedy'] }), 'History play')
assert.equal(deterministic({ entry: { tags: ['flowers'] }, field: 'title' }), title('daisies'))
assert.notEqual(title('knight', 'title', { variant: 1 }), title('knight'))
assert.match(title('alice', 'act5', { play: { genre: 'Tragedy' } }), /burns/)
assert.match(title('alice', 'act5', { play: { genre: 'Comedy' } }), /apology/)
for (const id of sources) {
  const beats = new Set()
  for (const field of fields) {
    const v = title(id, field)
    assert.ok(v && !/[<>]|undefined/.test(v), id + ' ' + field)
    assert.equal(title(id, field), v)
    if (field.startsWith('act')) beats.add(v)
  }
  assert.equal(beats.size, 5, id)
}
const original = { id: 'note', text: 'An empty room where the chairs gather dust.', kind: 'voice' }
assert.equal(deterministic({ entry: original, field: 'dialogue' }), original.text)
assert.equal(
  deterministic({ entry: { packet: { acts: [{ text: 'An agreed bargain.' }] } }, field: 'act1' }),
  'An agreed bargain.',
)
const reading = {
  entry: { id: 'alice', kind: 'voice', text: 'This line stays.' },
  field: 'dialogue',
  intoxication: 99,
  settings: { fidelity: 'high' },
}
assert.equal(deterministic(reading), reading.entry.text)
assert.equal(
  new Set([0, 50, 80, 100].map((intoxication) => title('alice', 'dialogue', { intoxication }))).size,
  4,
)
const scene = {
  title: 'In the garden',
  action: 'They meet.',
  roles: [{ name: 'Alice' }, { name: 'Robert' }],
  lines: [{ text: 'Nay.' }],
}
const base = {
  entry: { id: 'snail', title: 'The snail' },
  field: 'scene',
  scene,
  context: [{ id: 'knight', text: 'An angry knight' }],
  play: { setting: 'A hedge', private: 'excluded' },
  settings: { assistance: 'poet' },
}
const snapshot = JSON.stringify(base)
assert.match(deterministic(base), /A hedge.*knight/)
assert.doesNotMatch(deterministic({ ...base, settings: { assistance: 'spark' } }), /knight/)
assert.equal(JSON.stringify(base), snapshot)

const previous = globalThis.fetch
let calls = 0,
  prompt
const endpoint = 'http://127.0.0.1:8080/v1/chat/completions'
const settings = { provider: 'local', model: 'my-poet', token: 'ephemeral', endpoint }
try {
  globalThis.fetch = async (url, opts) => {
    calls++
    assert.equal(url, endpoint)
    assert.equal(opts.credentials, 'omit')
    assert.equal(opts.redirect, 'error')
    assert.equal(opts.headers.Authorization, 'Bearer ephemeral')
    assert.doesNotMatch(opts.body, /ephemeral|excluded/)
    prompt = JSON.parse(opts.body)
    return Response.json({
      choices: [{ message: { content: JSON.stringify({ value: 'A guest arrives.' }) } }],
    })
  }
  assert.equal((await suggest(base)).engine, 'Offline')
  for (const bad of [
    { endpoint: 'https://example.invalid/remote' },
    { provider: 'custom', endpoint: 'http://example.invalid/remote' },
    { endpoint: endpoint + '?token=bad' },
    { endpoint: 'https://user:bad@localhost' },
    { provider: 'unknown' },
    { model: '' },
  ])
    assert.match((await suggest({ ...base, settings: { ...settings, ...bad } })).engine, /^Offline · /)
  assert.equal(calls, 0)
  const request = { ...base, settings, intoxication: 50 }
  const result = await suggest(request)
  assert.deepEqual(result, { value: 'A guest arrives.', engine: 'Local · my-poet' })
  assert.match(prompt.messages[0].content, /dream/)
  const body = JSON.parse(prompt.messages[1].content)
  assert.equal(body.scene.action, scene.action)
  assert.equal(body.companions[0].text, 'An angry knight')
  assert.equal(body.destination, 'scene')
  assert.deepEqual(await suggest(request), result)
  assert.equal(calls, 1)

  const genre = { ...request, field: 'genre', unlocked: ['History', 'Comedy'] }
  for (const content of [
    'Free invention',
    '<i>Comedy</i>',
    'ephemeral',
    '{"value":""}',
    'broken\nreply',
    'x'.repeat(5024),
  ]) {
    globalThis.fetch = async () => Response.json({ choices: [{ message: { content } }] })
    assert.deepEqual(await suggest(genre), { value: 'History', engine: 'Offline · Invalid reply' })
  }
  globalThis.fetch = async () => Response.json({ choices: [{ message: { content: 'comedy' } }] })
  assert.equal((await suggest(genre)).value, 'Comedy')
  globalThis.fetch = async () => {
    throw Error('ephemeral')
  }
  assert.equal((await suggest({ ...request, field: 'setting' })).engine, 'Offline · Provider unavailable')
  const c = new AbortController()
  globalThis.fetch = async (_url, { signal }) => {
    c.abort()
    signal.throwIfAborted()
  }
  await assert.rejects(() => suggest({ ...request, field: 'dialogue', signal: c.signal }), {
    name: 'AbortError',
  })
  await assert.rejects(() => suggest({ ...request, signal: c.signal }), { name: 'AbortError' })
  await assert.rejects(() => suggest({ ...request, field: '__proto__' }), RangeError)
} finally {
  globalThis.fetch = previous
}

for (const key of [
  'platt',
  'snail',
  'order',
  'gallathea',
  'edwards',
  'revenge',
  'lovers',
  'horestes',
  'burbage',
  'petrarch',
  'art',
]) {
  const item = library[key]
  for (const field of ['title', 'date', 'body', 'credit', 'more']) assert.ok(item[field], key + ' ' + field)
  assert.equal(new URL(item.link).protocol, 'https:')
  assert.equal(new URL(item.further).protocol, 'https:')
  assert.ok(item.quote.split(' ').length <= 25)
}
console.log(
  'Muse checks passed for ' +
    sources.length +
    ' memories, ' +
    fields.length +
    ' fields, mock providers and 11 readings.',
)
