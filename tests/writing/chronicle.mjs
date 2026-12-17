import { strict as assert } from 'node:assert'
import { record, finishDay, findEvent } from '../../src/writing/chronicle.js'
import { initial, packText, readLedger, rest, spend } from '../../src/writing/ledger.js'
import { skyDay } from '../../src/writing/skyday.js'
import { newsFor } from '../../src/writing/dispatches.js'
import { accountOfDay } from '../../src/writing/muse.js'

const first = skyDay(0)
assert.equal(first.date, '1 October 1593')
assert.equal(first.weekday, 'Monday')
assert.equal(first.short, '1 Oct')
assert.match(first.sun, /Libra/)
assert.match(first.moon, /Aries/)
// Espenak lists 17, 24 October and 1, 8 November 1593 on the Gregorian calendar.
for (const [day, phase] of [
  [6, 'Last quarter'],
  [13, 'New moon'],
  [21, 'First quarter'],
  [28, 'Full moon'],
]) {
  assert.equal(skyDay(day).phase, phase)
}
assert.equal(skyDay(31).date, '1 November 1593')
assert.equal(skyDay(92).date, '1 January 1593/94')
assert.match(newsFor(0).link, /1593.pdf#page=32/)
assert.equal(newsFor(2).title, newsFor(0).title)
assert.match(newsFor(2).date, /1 October 1593 · Earlier/)
assert.match(newsFor(24).text, /Roe/)
assert.equal(newsFor(60).date, '30 November 1593')
assert.equal(newsFor(-1), null)
const old = initial()
delete old.days
delete old.today
const state = readLedger(JSON.stringify(old))
assert.deepEqual(state.days, [])
record(state, 'visited Cheapside')
assert.equal(record(state, 'visited Cheapside'), false)
record(state, findEvent({ id: 'test', kind: 'note', title: 'Private words', text: 'Also private' }))
state.minutes = 13 * 60
record(state, 'spoke with Alice')
record(state, 'retired for the night')
rest(state)
const one = finishDay(state, 0)
assert.match(one.account, /William Shakespeare visited Cheapside.*In the afternoon he spoke with Alice/)
assert.equal(state.minutes, 1440 + 420)
assert.deepEqual(state.today, [])
assert.equal(one.events.length, 4)
state.energy = 1
assert(spend(state, 10))
record(state, 'fell asleep from exhaustion', state.minutes - 480)
const two = finishDay(state, 1)
assert.match(two.events[0], /^07:10 · fell asleep/)
assert.deepEqual(readLedger(packText(state)).days, [one, two])
assert.throws(() => readLedger(JSON.stringify({ ...state, days: [two, one] })))
const offline = async (settings) => accountOfDay(one.events, settings, null, one.account)
const original = globalThis.fetch
let calls = 0
const local = { provider: 'local', model: 'test', endpoint: 'http://127.0.0.1:8080/v1/chat/completions' }
try {
  globalThis.fetch = async (_url, opts) => {
    calls++
    const query = JSON.parse(opts.body)
    const { events } = JSON.parse(query.messages[1].content)
    assert.deepEqual(events, one.events)
    assert.doesNotMatch(opts.body, /Private words|Also private|Clean Sheet|Alice’s remark/)
    return Response.json({
      choices: [
        {
          message: {
            content: JSON.stringify({ value: 'William Shakespeare visited Cheapside and spoke with Alice.' }),
          },
        },
      ],
    })
  }
  assert.equal((await offline({ provider: 'off' })).value, one.account)
  assert.equal(calls, 0)
  const response = await offline(local)
  assert.equal(calls, 1)
  assert.match(response.engine, /test/)
  assert.match(response.value, /and spoke with Alice/)
  globalThis.fetch = async () => Response.json({ choices: [{ message: { content: 'I invented this.' } }] })
  assert.equal((await offline({ ...local, model: 'invalid' })).value, one.account)
} finally {
  globalThis.fetch = original
}
console.log('Calendar, phases, reports, fatigue, saved events and simulated diary provider passed.')
