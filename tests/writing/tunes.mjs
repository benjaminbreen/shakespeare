import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { blankPlay, initial, key, packText, readLedger, script } from '../../src/writing/ledger.js'
import { catalogue } from '../../src/writing/inspirations.js'
import { draftProgress, hasLines } from '../../src/writing/projects.js'
import { scoreScene } from '../../src/writing/score.js'
import { airs, setGesture, tuneEntry, durationOf, phraseGuide } from '../../src/writing/tunes.js'
import { deterministic } from '../../src/writing/muse.js'
import { tunes } from '../../src/audio/tunes.js'
import { trade } from '../../src/writing/life/trade.js'
import { ledgerIn } from './stored.mjs'

const state = initial()
for (const tune of tunes) {
  const phrases = phraseGuide(tune.id)
  assert.equal(phrases[0].at, 0)
  for (const [i, phrase] of phrases.entries()) {
    assert(phrase.count > 0)
    if (i) assert(phrase.at > phrases[i - 1].at)
  }
  for (const variant of [0, 1]) {
    const draft = deterministic({ entry: tuneEntry(tune.id), field: 'dialogue', variant })
    assert.equal(draft.split('\n').length, phrases.length)
  }
}
const play = state.plays[0]
const scene = play.acts[0].scenes[0]
const learn = tuneEntry('pawn', 'Cheapside')
state.book.unshift(learn)
assert.equal(tuneEntry('unknown'), undefined)
const item = trade(state, 'bookseller', 'buy', 'ballad')
assert.equal(item.pence, -2)
assert.equal(item.entry.id, 'tune-greensleeves')
state.book.push(item.entry)
assert.equal(trade(state, null, 'use', 'ballad').entry.id, 'goods-ballad')
trade(state, 'bookseller', 'sell', 'ballad')
assert(!trade(state, 'bookseller', 'buy', 'ballad').entry)
const known = airs(state.book)
assert.deepEqual(known.map((t) => t.id), ['pawn', 'greensleeves'])
const verse = 'I lent the king a silver crown,\nHe spent it in a London town,\nAnd paid me with his hat.'
scene.lines[1].text = verse
for (const [i, gesture] of ['entrance', 'song', 'dance'].entries()) {
  setGesture(scene.lines[i], gesture, known[0])
  assert(durationOf(scene.lines[i]) > 1)
}
const entries = catalogue(state.book, { subject: 'tunes', play }).rows
assert.equal(entries.find(({ e }) => e.id === learn.id).uses, 3)
const cast = (scene, ...skills) => scoreScene(state.book, [play], play, scene, skills.map((skill) => ({ skill }))).cast
assert.equal(cast(scene, 'x', 'Ballads') - cast(scene, 'x', 'x'), 3, 'A song wants a singer')
assert.equal(cast(scene, 'Ballads', 'x') - cast(scene, 'x', 'x'), 0, 'and he has to be the one who sings it')
assert.deepEqual(readLedger(packText(state)), state)
const copy = script(play)
assert(copy.includes(verse))
assert.match(copy, /Song · A King in Pawn/)
assert.equal(copy.match(/Ned and Rose/g).length, 1)
assert.equal(draftProgress(blankPlay()), 0)
assert.equal(draftProgress(play), 0.36)
const line = structuredClone(scene.lines[1])
line.text = ''
assert(hasLines({ lines: [line] }))
setGesture(line, 'speak')
assert(!line.tune)
assert(!hasLines({ lines: [line] }))
for (const change of [
  (s) => s.book.shift(),
  (s) => (s.plays[0].acts[0].scenes[0].lines[1].tune = 'constructor'),
  (s) => (s.plays[0].acts[0].scenes[0].lines[1].gesture = 'speak'),
  (s) => (s.book[0].id = 'tune-unknown'),
]) {
  const bad = structuredClone(state)
  change(bad)
  assert.throws(() => packText(bad), /Invalid writing archive/)
}
console.log('Tunes, bookstall purchase, draft progress, casting, script credits and archive checks passed.')

if (process.argv.includes('--unit')) process.exit(0)
const { chromium, webkit } = await import('playwright')
const browser = process.argv.includes('--webkit')
  ? await webkit.launch()
  : await chromium.launch({
      channel: 'chromium',
      args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--mute-audio'],
    })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  page.setDefaultTimeout(9000)
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('request', (req) => {
    if (/^https?:/.test(req.url())) errors.push(req.url())
  })
  const lab = initial()
  lab.book.unshift(learn, item.entry)
  await page.addInitScript(([k, data]) => {
    localStorage.setItem(k, data)
    window.skipDrawing = true
  }, [key, packText(lab)])
  const url = pathToFileURL('release/The Writing Lab.html')
  url.search = '?check'
  const el = (sel) => page.locator('#writingLab ' + sel)
  const performing = () => page.evaluate(() => window.soundCheck().performing)
  const click = (cmd) => el('[data-do="' + cmd + '"]').first().click()
  await page.goto(url.href, { timeout: 60000 })
  const airs = el('.cb-row').filter({ hasText: /tune/i })
  assert.equal(await airs.count(), 2)
  await airs.first().click()
  await click('listen')
  await page.waitForFunction(() => window.soundCheck().events.some((e) => e.event === 'tune' && e.id === 'pawn'))
  assert.equal(await performing(), 'pawn')
  assert.equal(await el('.cb-listen').getAttribute('aria-pressed'), 'true')
  await click('listen')
  assert.equal(await performing(), undefined)
  assert.equal(await el('.cb-listen').getAttribute('aria-pressed'), 'false')
  await click('pickScene:this')
  await click('go:plays')
  await click('resume:0')
  await click('music')
  assert.equal(await el('[data-tune="3"]').inputValue(), 'pawn')
  await el('.cue .ask').nth(3).click()
  assert.equal((await el('#proposal').inputValue()).split('\n').length, 3)
  await click('dismiss')
  await el('.cue textarea').nth(3).fill(verse)
  await click('listen:3')
  await el('[data-phrase][aria-current=true]').waitFor()
  await el('[data-motion="0"]').selectOption('entrance')
  await el('[data-motion="2"]').selectOption('dance')
  await el('[data-tune="2"]').selectOption('greensleeves')
  await click('go:rehearse')
  await el('[data-cast="1"]').selectOption('pateson')
  assert.match(await el('.r-basis').textContent(), /William Pateson sings/)
  await el('[data-run=play]').click()
  assert.equal(await performing(), 'pawn')
  await page.waitForFunction(() => window.soundCheck().events.some((e) => e.event === 'stage' && e.name === 'step'))
  await el('[data-run=play]').click()
  assert.equal(await performing(), undefined)
  assert.match(await el('[data-run=play]').textContent(), /Resume/)
  await el('[data-run=play]').click()
  assert.equal(await performing(), 'pawn')
  await el('[data-preview="2"]').click()
  assert.equal(await performing(), 'greensleeves')
  assert.match(await el('.r-caption').textContent(), /Dance · Greensleeves/)
  await el('[data-preview="3"]').click()
  assert.match(await el('.r-caption').textContent(), /I lent the king/)
  await el('.r-caption').filter({ hasText: 'He spent it' }).waitFor()
  await page.setViewportSize({ width: 390, height: 844 })
  assert(await el('.r-script').evaluate((n) => n.scrollWidth <= n.clientWidth + 1))
  await click('go:lines')
  assert.equal(await performing(), undefined)
  await click('up:3')
  await page.reload({ timeout: 60000 })
  await el('.cb-list').waitFor()
  const saved = (await ledgerIn(page)).plays[0].acts[0].scenes[0]
  assert.equal(saved.lines[2].text, verse)
  assert.equal(saved.lines[2].tune, 'pawn')
  assert.equal(saved.lines[3].tune, 'greensleeves')
  assert.equal(saved.cast[1], 'pateson')
  assert.deepEqual(errors, [])
  console.log('Listening, setting a verse, staging, pausing, moving a cue and reloading passed offline.')
  await page.close()

  const walk = await browser.newPage()
  walk.on('pageerror', (error) => errors.push(error.message))
  await walk.addInitScript(() => { window.skipDrawing = true })
  const city = pathToFileURL('release/The Western Walk.html')
  city.search = '?check'
  await walk.goto(city.href, { timeout: 60000 })
  await walk.waitForFunction(() => window.debugGame?.().ready, null, { timeout: 40000 })
  // Martin stands west of the bookstall. Approach Ruth from the south.
  await walk.evaluate(() => {
    const ruth = window.debugGame().city.actors.find((a) => a.name === 'Ruth')
    window.inspectView(ruth.x, ruth.z + 1.18, 0, -0.08)
  })
  await walk.waitForFunction(() => document.querySelector('#use').dataset.s?.includes('Trade with Ruth'))
  await walk.keyboard.press('e')
  await walk.locator('[data-life="pick:ballad"]').click()
  await walk.locator('[data-life="buy"]').click()
  const bought = (await ledgerIn(walk)).book.find((e) => e.id === 'tune-greensleeves')
  assert.equal(bought.kind, 'tune')
  assert.equal(bought.place, 'Paul’s Churchyard')
  assert.deepEqual(errors, [])
  console.log('Bought the printed song from Ruth and kept Greensleeves in the Notebook.')
} finally {
  await browser.close()
}
