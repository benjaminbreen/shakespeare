import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { initial, packText, key } from '../../src/writing/ledger.js'
import { ledgerIn } from './stored.mjs'
import { tier } from '../../src/writing/inspirations.js'
const browser = await chromium.launch({
  channel: 'chromium',
  args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'],
})
try {
  const p = await browser.newPage()
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  const s = initial()
  s.book.unshift({
    kind: 'voice',
    title: 'A confidence',
    id: 'whisper',
    text: 'Silver in a coat.',
    tags: ['secret'],
    rarity: 'rare',
  })
  await p.addInitScript(
    ([k, x]) => {
      window.skipDrawing = true
      if (!localStorage.getItem(k)) localStorage.setItem(k, x)
    },
    [key, packText(s)],
  )
  p.setDefaultTimeout(12000)
  const node = (sel) => p.locator('#writingLab ' + sel).first()
  const click = (sel) => node(sel).click()
  const go = (cmd) => click('[data-do="' + cmd + '"]')
  const get = () => ledgerIn(p)
  const file = pathToFileURL('release/The Writing Lab.html')
  await p.goto(file.href, { timeout: 60000 })
  await go('go:day')
  assert.equal(
    (await get()).book.some((e) => e.id === 'whisper'),
    true,
  )
  await go('go:visits')
  for (const name of ['burbage', 'colette', 'marco']) {
    await click('[data-visit="' + name + '"]')
    for (let i = 0; i < 3; i++) await click('[data-action=talk]')
    const current = await get()
    assert.equal(current.visits[name].talks, 3)
    if (name === 'burbage') assert(current.book.some((e) => e.id === 'lost-play'))
    if (name === 'colette') assert(current.book.some((e) => e.id === 'dispatch'))
  }
  await click('[data-action=packet]')
  await go('go:day')
  await go('effect:1')
  await go('effect:1')
  await go('rest')
  await click('[data-alm=close]')
  await p.keyboard.press('y')
  await go('steal')
  assert.equal((await get()).book.filter((e) => tier(e) === 'special').length, 5)
  await p.reload({ timeout: 60000 })
  await node('.cb').waitFor()
  const rewards = (await get()).book.filter((e) => tier(e) === 'special')
  assert.deepEqual(rewards.map((e) => e.id).sort(), ['dispatch', 'dream', 'lost-play', 'petrarch', 'stolen'])
  // The best come first, under their own heading.
  assert.match(await p.locator('#writingLab .cb-rank').first().textContent(), /Brilliant/)
  assert.equal(await p.locator('#writingLab .cb-row[data-level=special]').count(), 5)
  assert.deepEqual(
    await p.locator('#writingLab .cb-row').evaluateAll((rows) => rows.slice(0, 5).map((r) => r.dataset.level)),
    Array(5).fill('special'),
  )
  await click('.cb-row[data-level=special]:has-text("London Bridge")')
  await go('use')
  await go('newPlay')
  await node('#packetScene').check()
  await go('apply')
  for (let i = 0; i < 4; i++) await go('advance')
  await go('go:lines')
  const draft = (await get()).plays[1]
  assert.equal(draft.acts[0].scenes.length, 1)
  assert.match(await node('.cue textarea').inputValue(), /face/)
  assert(draft.sources.some((e) => e.id === 'dream' && e.sceneId === draft.acts[0].scenes[0].id))
  await click('[data-tier=rare]')
  await click('.card:has-text("confidence")')
  await click('[data-do^="ask:"][data-do$="-line0"]')
  await go('accept')
  await go('go:rehearse')
  await node('.wl-run').waitFor()
  assert.match(await node('.wl-run').textContent(), /A confidence/)
  assert.deepEqual(errors, [])
  console.log('All five Special unlocks, optional first scene, live rehearsal credit and save reload passed.')
} finally {
  await browser.close()
}
