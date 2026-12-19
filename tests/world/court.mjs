import assert from 'node:assert/strict'
import { serviceAt, timetable, octoberEvening, audience, day } from '../../src/houses/day.js'
import { authored, posts, routeAt, roster } from '../../src/houses/roll.js'
import { errand, restoreJob } from '../../src/houses/commissions.js'

const roles = new Set(),
  types = new Set(),
  shifts = new Set(),
  cast = new Set()
let count = 0
for (let n = 1; n <= 31; n++) {
  const list = timetable(n)
  for (const event of list) {
    const m = (n - 1) * day + event.at
    const at = serviceAt(m)
    assert(at.next > m)
    assert.equal(at.key, event.key)
    assert.equal(at.key === 'essex', m === octoberEvening)
    if (at.key === 'translation') {
      assert(n >= 10 && n % 7 !== 0 && n !== 18)
      assert(at.next - m <= 90)
    }
    for (const seed of [1, 1593, 2434, 999999]) {
      const group = roster(at, seed)
      assert.deepEqual(group, roster(at, seed))
      assert.equal(new Set(group.map((m) => m.id)).size, group.length)
      const job = errand(at, seed, group)
      assert.deepEqual(restoreJob(JSON.parse(JSON.stringify(job))), job)
      const changed = roster(serviceAt(at.next), seed, job)
      if (at.next < n * day)
        for (const actor of [job.source, job.target, job.other])
          assert.equal(changed.find((q) => q.id === actor.id)?.post, actor.post)
      types.add(job.type)
      shifts.add(at.key)
      for (const m of group) {
        assert(posts[m.post])
        assert(Number.isFinite(routeAt(m.post, 151, 0).face))
        roles.add(m.role)
        if (authored[m.id]) cast.add(m.id)
      }
      count++
    }
  }
}
assert.equal(cast.size, 16)
assert.equal(roles.size, 6)
assert.equal(types.size, 3)
assert.equal(serviceAt(octoberEvening - 1).queen, null)
assert.equal(serviceAt(octoberEvening).date, 'Saturday 13 October')
assert.equal(serviceAt(octoberEvening + 59).queen, 'audience')
assert.equal(serviceAt(octoberEvening + 60).key, 'music')
assert.equal(serviceAt(13 * day + 570).key, 'chapel')
assert.equal(serviceAt(12 * day + 1260).key, 'night')
assert.equal(audience.length, 8)
assert.equal(restoreJob({ when: NaN }), null)
console.log(count, 'rosters tested across', shifts.size, 'duties and', types.size, 'kinds of errand.')

// Play each outcome through the buttons exposed by the conversation.
const { commissions } = await import('../../src/houses/commissions.js')
for (const type of types) {
  const service = serviceAt(570)
  let seed = 1
  while (errand(service, seed, roster(service, seed)).type !== type) seed++
  const company = roster(service, seed).map((card) => ({ card }))
  for (const turn of type === 'word' ? ['lost', 'kept', 'sold'] : ['kept', 'sold']) {
    let options
    const log = []
    const state = {}
    const work = commissions(
      {
        display: (type, trade, name, body, buttons) => {
          options = buttons
        },
        say() {},
        close() {},
      },
      state,
      () => {},
    )
    work.update(service, seed, company)
    const choose = (prefix) => {
      const item = options.find(([s]) => s.startsWith(prefix))
      assert(item, prefix)
      item[1]()
    }
    const talk = (person) => work.talk({ writing: { houseEntry: (e) => log.push(e) } }, { card: person })
    talk(company.find((m) => work.lead().startsWith(m.card.name)).card)
    choose('Ask for work')
    choose('Give your word')
    const job = work.pending()
    assert.equal(job.type, type)
    if (type === 'witness') {
      talk(job.target)
      choose('Remember')
    }
    if (turn === 'sold') {
      talk(job.other)
      choose(type === 'witness' ? 'Repeat' : 'Betray')
    } else {
      talk(type === 'witness' ? job.source : job.target)
      choose(
        type === 'witness'
          ? 'Report'
          : type === 'parcel'
            ? 'Hand over'
            : job.password[turn === 'lost' ? 2 : 1],
      )
    }
    assert.equal(job.end, turn)
    assert.equal(log.length, 1)
    assert.equal(!!state.goodWord, turn === 'kept')
    assert.equal(!!state.informant, turn === 'sold')
    assert.equal(work.pending(), null)
  }
}
console.log('Parcel, countersign, report, refusal by the recipient and betrayal checked.')
