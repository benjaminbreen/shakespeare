import assert from 'node:assert/strict'
import { initial, packText, readLedger } from '../../src/writing/ledger.js'
import { actOnVisit, answer, exchange, overhear, refreshLanguage } from '../../src/writing/encounters.js'
import { newLife, trade, level } from '../../src/writing/life/trade.js'
import { discoverSpecials } from '../../src/writing/specials.js'

const state = initial()
state.life ??= newLife()
const eventLog = []
function visit(id, state) {
  return {
    id,
    state,
    place: 'Cheapside',
    collect(e, mode) {
      assert.equal(mode, 'quiet')
      assert(!state.book.some((entry) => entry.id === e.id), 'Duplicate ' + e.id)
      state.book.unshift(e)
    },
    record: (event) => eventLog.push(event),
  }
}
let marco = visit('marco', state)
assert.equal(overhear(marco), true)
assert.equal(overhear(marco), false)
assert(!actOnVisit(marco, 'keep', 0))
assert(!actOnVisit(marco, 'keep', 1))
assert(!actOnVisit(marco, 'packet'))
assert.match(exchange(state, 'marco').hint, /Matteo/)
const entry = state.book[0]
assert.equal(entry.id, 'visit-marco-0')
assert.equal(entry.place, 'Cheapside')
assert.equal(entry.rarity, 'rare')
assert.equal(entry.text, 'Ho perduto due navi e una lettera.')
assert.match(answer(marco, 0, 0).hint, /ship/)
assert.equal(state.visits.marco.talks, 0)
assert.equal(level(state, 'italian'), 0)
assert.equal(answer(marco, 0, 1).minutes, 10)
assert(!answer(marco, 0, 1))
assert.equal(level(state, 'italian'), 1)
assert.match(entry.text, /\[.*two ships.*\]/)
assert(actOnVisit(marco, 'keep', 1))
assert(!actOnVisit(marco, 'date'))

// Continue a saved exchange after reading a purchased book in another place.
const restored = readLedger(packText(state))
marco = visit('marco', restored)
assert.equal(exchange(restored, 'marco').visit.talks, 1)
assert(trade(restored, 'bookseller', 'buy', 'italian').ok)
assert(trade(restored, null, 'use', 'italian').ok)
refreshLanguage({ ...marco, place: 'St Helen’s' })
assert.equal(level(restored, 'italian'), 2)
const first = restored.book.find((e) => e.id === entry.id)
assert.match(first.text, /I lost two ships and a letter/)
assert.equal(first.place, 'Cheapside')
assert(first.tags.includes('secret'))
assert.equal(answer(marco, 1, 0).minutes, 10)
assert(restored.friends.includes('marco'))
assert.equal(level(restored, 'italian'), 3)
assert.equal(restored.book[0].id, 'translation-marco')
refreshLanguage(marco)
assert.equal(actOnVisit(marco, 'date').minutes, 10)
assert(!actOnVisit(marco, 'date'))
assert.equal(level(restored, 'wooing'), 1)
assert.equal(actOnVisit(marco, 'packet').minutes, 0)
assert(!actOnVisit(marco, 'packet'))
assert.equal(restored.life.bag.petrarch, 1)
assert.equal(restored.book[0].id, 'petrarch')
assert(restored.book[0].packet.act5)
assert.equal(answer(marco, 2, 1).minutes, 10)
assert(!answer(marco, 3, 0))
assert(!actOnVisit(marco, 'keep', 3))
assert(!actOnVisit(marco, 'talk'))
assert.equal(restored.visits.marco.talks, 3)
const again = readLedger(packText(restored))
assert.equal(again.life.bag.petrarch, 1)
assert.equal(again.visits.marco.packet, true)
assert(!actOnVisit(visit('marco', again), 'packet'))

// Use the same action through Visits first and in the street afterwards.
for (const [id, language, replies] of [
  ['colette', 'french', [1, 0]],
  ['ines', 'spanish', [0, 1]],
]) {
  const person = visit(id, again)
  assert(actOnVisit(person, 'keep', 0))
  assert.equal(again.book[0].rarity, 'common')
  assert(!overhear(person))
  assert.equal(actOnVisit(person, 'talk').minutes, 10)
  assert.equal(answer(person, 1, replies[0]).minutes, 10)
  assert.equal(answer(person, 2, replies[1]).minutes, 10)
  assert.equal(level(again, language), 3)
  assert(again.friends.includes(id))
}
again.book.unshift({ id: 'whisper', text: 'A whisper.', title: 'A clue', kind: 'voice', tags: ['secret'] })
assert.equal(discoverSpecials(again, 'visit')[0].id, 'dispatch')
const final = readLedger(packText(again))
assert.equal(final.friends.filter((id) => id === 'marco').length, 1)
assert(eventLog.includes('spoke with Marco at Cheapside'))
assert(!exchange(final, '__proto__'))
assert(!exchange(final, 'unknown'))
console.log(
  'Street conversations, eavesdropping, language study, gifts, friendship and reloaded visits passed.',
)

// The street itself has a separate browser check. Exercise the conversation
// in isolation here so viewport and keyboard tests can run without WebGL.
if (process.argv.includes('--browser')) {
  const { chromium, webkit } = await import('playwright')
  const { build } = await import('vite')
  const { readFile } = await import('node:fs/promises')
  const [bundle, labCss, face] = await Promise.all([
    build({
      configFile: false,
      logLevel: 'error',
      publicDir: false,
      build: {
        write: false,
        lib: { entry: 'src/writing/life/conversation.js', name: 'street', formats: ['iife'] },
      },
    }),
    readFile('src/writing/lab.css', 'utf8'),
    readFile('public/art/im-fell-english.woff2', 'base64'),
  ])
  const browser = process.argv.includes('--webkit')
    ? await webkit.launch()
    : await chromium.launch({ channel: 'chromium' })
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.setContent(
      '<style>@font-face{font-family:Fell;src:url(data:font/woff2;base64,' +
        face +
        ')}body{background:#221914}</style><div id="host"></div>',
    )
    await page.addScriptTag({ content: bundle[0].output[0].code })
    await page.evaluate(
      ({ state, labCss }) => {
        const shadow = document.querySelector('#host').attachShadow({ mode: 'open' })
        shadow.innerHTML = '<style>' + labCss + '</style><div id="app"></div>'
        const root = shadow.querySelector('#app')
        const dispose = window.street.conversation({
          root,
          id: 'marco',
          state,
          place: 'Cheapside',
          save: () => {},
          spend: () => false,
          collect: (entry) => state.book.unshift(entry),
          close: () => dispose(),
        })
      },
      { state: initial(), labCss },
    )
    await page.evaluate(() => document.fonts.ready)
    const panel = page.locator('.conversation')
    const key = (k) => page.keyboard.press(k)
    const click = (action) => page.locator('[data-act="' + action + '"]').click()
    await panel.waitFor()
    for (const [width, height] of [
      [1280, 800],
      [640, 360],
      [320, 568],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height })
      assert(await panel.evaluate((e) => e.scrollWidth <= e.clientWidth + 1))
    }
    await key('f')
    assert(await page.locator('[data-act=keep]').isDisabled())
    await key('1')
    assert.match(await page.locator('.say-clue').textContent(), /lost/)
    await key('2')
    await key('ArrowLeft')
    assert.match(await page.locator('.say-gloss').textContent(), /two ships/)
    await click('return')
    await key('1')
    await key('2')
    await click('packet')
    assert(await page.locator('.say-gift.received').isVisible())
    await click('date')
    await click('leave')
    assert.equal(await panel.count(), 0)
    assert.deepEqual(errors, [])
    console.log('Conversation kept, retried, reviewed and closed on a phone viewport.')
  } finally {
    await browser.close()
  }
}
