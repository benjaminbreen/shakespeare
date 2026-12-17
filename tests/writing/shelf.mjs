import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { mkdir } from 'node:fs/promises'
import { key, initial, packText, stolen } from '../../src/writing/ledger.js'
import { discoverSpecials } from '../../src/writing/specials.js'
import { subjects, tier, catalogue } from '../../src/writing/inspirations.js'
import { deterministic } from '../../src/writing/muse.js'
const data = initial()
const whisper = {
  id: 'whisper',
  kind: 'voice',
  title: 'A bridegroom sewn into a coat',
  text: 'She sewed the silver in his lining.',
  tags: ['secret', 'silver', 'disguise'],
  rarity: 'rare',
}
assert.deepEqual(subjects(whisper), ['secrets', 'dialogue'])
assert.equal(tier({ ...stolen, rarity: 'rare' }), 'special')
data.book.unshift(whisper, stolen)
const unlocked = {
  ...data,
  visits: { colette: { skill: 3 }, burbage: { talks: 3 } },
  friends: ['burbage'],
  intoxication: 52,
}
data.book.push(...discoverSpecials(unlocked, 'visit'), ...discoverSpecials(unlocked, 'sleep'))
data.book.push({
  id: 'parrot',
  kind: 'observation',
  title: 'A debtor on the wing',
  text: 'Pay you on Friday!',
  tags: ['parrot', 'debt', 'comedy', 'voice'],
  rarity: 'rare',
})
for (const [i, title] of [
  'A crowd at the gate',
  'A lantern going out',
  'The wharf at dusk',
  'The old goldsmith',
  'A letter from the coast',
  'The waterman’s daughter',
  'A game of bowls',
  'A cart at the crossroads',
  'A shadow on the wall',
  'A quarrel with the keeper',
  'A rumour in the garden',
  'The noise of the bell',
  'The price of a cherry',
].entries())
  data.book.push({ id: 'note-' + i, kind: 'note', title, text: title, tags: ['witness'] })
const book = data.book
const result = (opts) => catalogue(book, opts).rows.map((r) => r.e.id)
assert.equal(result({})[0], 'stolen')
assert.equal(result({ field: 'direction', sort: 'relevance' })[0], 'gesture')
assert.equal(result({ subject: 'dreams' })[0], 'dream')
assert.equal(result({ only: 'rare', subject: 'secrets' })[0], 'whisper')
assert(result({ subject: 'secrets' }).includes('dispatch'))
assert(result({ subject: 'texts' }).includes('dispatch'))
assert(
  !result({ sort: 'least', play: { sources: [{ id: 'whisper' }] } })
    .slice(0, 3)
    .includes('whisper'),
)
const find = (id) => book.find((e) => e.id === id)
for (const field of [
  'genre',
  'title',
  'setting',
  'theme',
  'conflict',
  'act3',
  'scene',
  'dialogue',
  'character',
  'direction',
  'motive',
]) {
  const v = deterministic({
    entry: find('knight'),
    combine: true,
    context: [find('daisies'), find('dream')],
    field,
  })
  assert(v && !v.includes('undefined'), v)
}
const wk = process.argv.includes('--webkit')
const browser = wk
  ? await webkit.launch()
  : await chromium.launch({
      channel: 'chromium',
      args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--mute-audio'],
    })
try {
  const p = await browser.newPage({ viewport: { width: 1350, height: 850 } })
  const errors = []
  p.on('pageerror', (e) => {
    console.log(e.message)
    errors.push(e.message)
  })
  p.on('request', (req) => {
    if (req.url().startsWith('http')) errors.push(req.url())
  })
  await p.addInitScript(
    ([k, v]) => {
      window.skipDrawing = true
      if (!localStorage.getItem(k)) localStorage.setItem(k, v)
    },
    [key, packText(data)],
  )
  const el = (sel) => p.locator('#writingLab ' + sel)
  const tap = (sel) => el(sel).first().click()
  const click = (action) => tap('[data-do="' + action + '"]')
  const get = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key)
  const press = (k) => p.keyboard.press(k)
  const shot = async (n) => {
    if (!process.argv.includes('--inspect')) return
    await mkdir('review', { recursive: true })
    await p.waitForTimeout(480)
    await p.screenshot({ path: 'review/shelf-' + n + '.jpg', quality: 94 })
  }
  const url = pathToFileURL('release/The Writing Lab.html')
  url.search = '?check'
  p.setDefaultTimeout(10000)
  await p.goto(url.href, { timeout: 60000 })
  await click('go:plays')
  await click('newPlay')
  await shot('all')
  const count = await el('.i-row').count()
  assert.equal(count, book.length + 1)
  await tap('[data-tier=rare]')
  assert.equal(await el('.i-row').count(), 2)
  await el('#kind').selectOption('secrets')
  assert.equal(await el('.i-row').count(), 1)
  await el('.card').first().hover()
  await el('.i-preview').waitFor()
  await shot('preview')
  await tap('.i-row [data-i=star]')
  assert.equal((await get()).book.find((e) => e.id === 'whisper').star, true)
  await tap('[data-tier=rare]')
  await el('#kind').selectOption('')
  await tap('[data-i=fold]')
  await p.waitForTimeout(450)
  await el('.card').filter({ hasText: 'A dream under' }).dblclick()
  await el('.cb-detail-x').waitFor()
  await el('.cb-parts summary').click()
  await shot('detail')
  await press('Escape')
  await el('.studio').waitFor()
  await press('/')
  await el('#search').fill('silver')
  await press('ArrowDown')
  await press('Space')
  await el('.detail').waitFor()
  await press('Escape')
  assert.equal(await el('#search').inputValue(), 'silver')
  await el('#search').fill('')
  await tap('[data-tier=special]')
  await el('.card').filter({ hasText: 'A dream under' }).click()
  await click('packet')
  assert((await el('[data-part]').count()) >= 8)
  await shot('packet')
  await click('dismiss')
  await tap('[data-tier=special]')
  await el('#i-sort').selectOption('title')
  const selectName = (title) => el('.card').filter({ hasText: title })
  await selectName('An angry knight').click()
  await selectName('The flower seller').click({ modifiers: ['Shift'] })
  await selectName('A dream under').click({ modifiers: ['Shift'] })
  assert.equal(await el('.picked').count(), 3)
  await shot('combined')
  await p.emulateMedia({ reducedMotion: 'reduce' })
  const row = el('.i-row.picked').first()
  assert.equal(await row.evaluate((e) => getComputedStyle(e, '::before').animationName), 'none')
  assert.equal(await row.evaluate((e) => getComputedStyle(e, '::before').transitionDuration), '0s')
  await p.emulateMedia({ reducedMotion: 'no-preference' })
  await click('ask:title')
  assert.match(await el('#proposal').inputValue(), /Cavalier.*Flowers.*Waterman/)
  await shot('offer')
  await click('accept')
  await click('advance')
  const sources = (await get()).plays[1].sources
  assert.deepEqual(
    sources.map((x) => x.id),
    ['knight', 'daisies', 'dream'],
  )
  await p.setViewportSize({ width: 390, height: 844 })
  await tap('.ribbon [data-do=drawer]')
  await tap('[data-tier=special]')
  await shot('mobile')
  const rect = await el('aside.inspo').boundingBox()
  assert(rect.y > 260 && rect.y + rect.height <= 845, JSON.stringify(rect))
  await tap('[data-i=height]')
  await p.waitForTimeout(420)
  assert((await el('aside.inspo').boundingBox()).height > rect.height)
  await tap('[data-tier=special]')
  await shot('phone')
  await tap('.i-row [data-i=add]')
  await tap('.i-foot [data-do=drawer]')
  assert(!(await el('.studio.expanded').count()))
  await p.reload({ timeout: 60000 })
  await click('go:plays')
  await click('resume:1')
  assert.equal(await el('#i-sort').inputValue(), 'title')
  assert.equal(await el('.inspo.is-folded').count(), 1)
  assert.deepEqual(errors, [])
  console.log(
    'Subject intersections, rarity, preview, keyboard, favourites, three sources, packet and phone drawer passed.',
  )
} finally {
  await browser.close()
}
