// From the Notebook to a scene on the stage and back, in the built game with no
// model: the three ideas already chosen, swapping one, the scene, another
// wording, another scene, undo, a take, and the same at the size of a phone.
import { chromium, webkit } from 'playwright'
import { pathToFileURL } from 'node:url'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { initial, key, packText } from '../../src/writing/ledger.js'
import { ledgerIn } from './stored.mjs'

const book = [
  ['look-snail-0-1', 'observation', 'The snail: a debtor', 'A debtor who hears a foot on the stair. He carries his house with him.', 'rare', ['nature']],
  ['look-cat-0-1', 'observation', 'The cat: a buyer at a stall', 'A buyer at a stall. He will come back tomorrow, when it is gone.', 'rare', ['nature']],
  ['look-swan-0-0', 'observation', 'The swan: a son at a deathbed', '“I am the cygnet to this pale faint swan, who chants a doleful hymn to his own death.”', 'special', ['death', 'family']],
  ['talk-daughters', 'voice', 'A father’s bargain', 'She said she had nothing to say. So that is what he gave her.', 'special', ['overheard', 'family']],
  ['first-snail-0', 'observation', 'The snail', 'A snail on a wall.', 'common', ['nature']],
].map(([id, kind, title, text, rarity, tags]) => ({ id, kind, title, text, rarity, tags, place: 'Cheapside', source: 'A look in the street', acquired: '1 Oct · 9:30' }))
const state = initial()
state.book = book
state.settings.provider = 'off'

const browser = process.argv.includes('--webkit')
  ? await webkit.launch()
  : await chromium.launch({ channel: 'chromium', args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--mute-audio'] })
async function walk(name, viewport) {
  const page = await browser.newPage({ viewport }), errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (r) => /^https?:/.test(r.url()) && errors.push('Asked for ' + r.url()))
  page.setDefaultTimeout(12000)
  // The book is put in from another file's page, since files share one store. A
  // script that touches the store as a page starts can find it empty on a busy
  // machine (see night.mjs).
  await page.goto(new URL('../../package.json', import.meta.url).href)
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [key, packText(state)])
  await page.addInitScript(() => (window.skipDrawing = true))
  const url = pathToFileURL('release/The Writing Lab.html')
  url.search = '?check'
  await page.goto(url.href, { timeout: 60000 })
  const el = (q) => page.locator('#writingLab ' + q).first(), all = (q) => page.locator('#writingLab ' + q)
  const click = (cmd) => el('[data-do="' + cmd + '"]').click()
  const get = () => ledgerIn(page)
  const now = async () => { const s = await get(), p = s.plays[s.project]; return { s, p, q: p.acts[0].scenes[0] } }
  const snap = async (n) => {
    if (!process.argv.includes('--inspect')) return
    await mkdir('review', { recursive: true })
    await page.waitForTimeout(450)
    await page.screenshot({ path: `review/scene-${name}-${n}.png` })
  }
  const fits = async (q) => assert(await el(q).evaluate((n) => n.scrollWidth <= n.clientWidth + 1), q + ' is too wide at ' + name)

  await el('.cb-list').waitFor()
  await click('pickScene')
  assert.equal(await all('.cb-pill').count(), 3, 'Three are chosen to begin with')
  const titles = await all('.cb-pill span').allInnerTexts()
  for (const best of ['The swan: a son at a deathbed', '“She said she had nothing to say. So that is what he gave her.”']) assert(titles.includes(best), best + ' among ' + titles)
  assert.match(await el('.cb-synergy').innerText(), /family.*\+\d+/)
  await fits('.cb-index')
  await snap('pick')
  // One is taken out, and another put in with a press.
  await all('.cb-pill').last().click()
  assert.equal(await all('.cb-pill').count(), 2)
  await all('.cb-row:not([data-picked])').first().click()
  assert.equal(await all('.cb-pill').count(), 3)
  const before = (await get()).minutes
  await el('[data-leaf=draftScene]').click()
  await el('.r-script').waitFor()
  const one = await now()
  assert.equal(one.s.minutes, before + 20)
  assert.equal(one.q.ideas.length, 3)
  for (const id of one.q.ideas) assert.equal(one.q.lines.filter((l) => l.ideaId === id).length, 1, id)
  assert.equal(await all('.r-row, .r-line').count(), one.q.lines.length)
  assert.equal(await all('.r-line select').count(), 0, 'It opens as a script to read')
  await fits('#area')
  await snap('stage')
  // Shakespeare's words are marked while they are his, and the idea stays when
  // they are changed.
  const at = one.q.lines.findIndex((l) => l.ideaId === 'look-swan-0-0')
  if (at >= 0) {
    assert.match(await el(`[data-row="${at}"] .r-meta`).innerText(), /Shakespeare’s words/)
    const total = await el('.r-appeal strong').innerText()
    await el(`[data-line="${at}"]`).fill('My father sang when he was dying, and he could not sing.')
    assert.match(await el(`[data-row="${at}"] .r-meta`).innerText(), /The swan: a son at a deathbed$/)
    assert.equal(await el('.r-appeal strong').innerText(), total, 'Changing the words costs nothing')
  }
  const i = one.q.lines.findIndex((l, n) => l.alts?.length > 1 && n !== at), field = el(`[data-line="${i}"]`)
  const words = await field.inputValue()
  await el(`[data-alt="${i}"]`).click()
  assert.notEqual(await field.inputValue(), words)
  await el(`[data-alt="${i}"]`).click()
  assert.equal(await field.inputValue(), words)
  // Another scene is free, uses the same ideas and can be undone.
  await click('another')
  const two = await now()
  assert.notEqual(two.q.situation, one.q.situation)
  assert.deepEqual(two.q.ideas, one.q.ideas)
  assert.equal(two.q.id, one.q.id)
  assert.equal(two.s.plays.length, one.s.plays.length)
  assert.equal(two.s.minutes, one.s.minutes)
  await click('undo')
  assert.equal((await now()).q.situation, one.q.situation)
  // A take. The yard answers a line as it ends.
  assert.equal(await all('[data-yard]').count(), 0)
  await el('[data-run=play]').click()
  const small = el('.r-controls small')
  for (let n = 1; n < one.q.lines.length; n++) await el('[data-run=next]').click()
  await small.filter({ hasText: 'Take 1' }).waitFor()
  assert((await all('[data-yard]').count()) >= 3)
  const played = await now()
  assert.equal(played.q.takes, 1)
  assert.equal(played.s.minutes, one.s.minutes + 15)
  await snap('take')
  await el('[data-run=full]').click()
  assert.equal(await all('.r-line select[data-gesture]').count(), one.q.lines.length)
  assert(await el('.r-line select[data-gesture] option[value=aside]').count())
  await fits('.r-script')
  // The whole desk is still there, and the scene is where it was after a reload.
  await click('go:plot')
  await el('.studio').waitFor()
  await click('go:rehearse')
  await el('.r-read').waitFor()
  await page.reload({ timeout: 60000 })
  await el('.cb-list').waitFor()
  assert.equal((await now()).q.takes, 1)
  // The two just used are marked, and a leaf leads here with its idea chosen.
  await all('.cb-row').filter({ hasText: /The snail$/ }).click()
  await click('pickScene:this')
  assert((await all('.cb-pill span').allInnerTexts()).includes('The snail'))
  assert(await all('.cb-row small').filter({ hasText: 'Used earlier' }).count())
  assert.deepEqual(errors, [])
  await page.close()
}
try {
  await Promise.all([walk('desk', { width: 1290, height: 810 }), walk('phone', { width: 390, height: 844 })])
  console.log('Choosing, writing, rewording, another scene, undo, a take and the whole play passed at both sizes.')
} finally {
  await browser.close()
}
