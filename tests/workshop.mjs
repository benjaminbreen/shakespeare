import { chromium, webkit } from 'playwright'
import { pathToFileURL } from 'node:url'
import { mkdirSync, readFileSync, copyFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const safari = process.argv.includes('webkit')
const b = safari
  ? await webkit.launch()
  : await chromium.launch({
      channel: 'chromium',
      args: ['--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'],
    })
const p = await b.newPage({ viewport: { width: 1440, height: 900 }, acceptDownloads: true })
mkdirSync('review', { recursive: true })
const errors = []
function log(s) {
  if (errors.length < 3) console.log(s.slice(0, 680))
  errors.push(s.slice(0, 100))
}
p.on('pageerror', (e) => log(e.stack || e.message))
p.on('console', (e) => {
  if (e.type() === 'error') log(e.text())
})
p.on('request', (r) => {
  if (r.url().startsWith('http')) log(r.url())
})
const click = (s) => p.locator(s).first().click({ timeout: 20000 })
const seek = (t) =>
  p.locator('#phases').evaluate((el, t) => {
    el.value = Math.round(t * 100)
    el.dispatchEvent(new Event('input'))
    el.dispatchEvent(new Event('change'))
  }, t)
const state = () => p.evaluate(() => window.workCheck?.())
async function shot(name) {
  await p.waitForTimeout(200)
  await p.screenshot({ path: 'review/' + name + '.jpg', quality: 95 })
  const s = await state()
  console.log(name, s?.station, s?.person, s?.time.toFixed(2), s?.beat, s?.maxError.toFixed(4))
}
const save = async (s) => {
  const [file] = await Promise.all([p.waitForEvent('download', { timeout: 6500 }), click(s)])
  return file.path()
}
try {
  await p.goto(pathToFileURL('release/Workshop.html').href + '?check')
  await p.waitForFunction(() => window.workCheck?.().time > 0.1, null, { timeout: 9000 })
  await p.evaluate(() => document.fonts.ready)
  await seek(5.2)
  await shot('quill')
  await click('[data-view=hands]')
  await seek(1.23)
  assert((await state()).pose.ink)
  await shot('dipping')
  await seek(6.03)
  await shot('nib')
  await click('[data-view=detail]')
  await seek(6.03)
  await shot('letters')
  await seek(12.31)
  await shot('struck')
  await seek(21.18)
  await shot('page')
  const page = await save('#keepPage')
  assert(readFileSync(page).length > 25000)
  copyFileSync(page, 'review/draft.png')
  await click('[data-view=room]')
  await seek(9.86)
  await shot('ponder')
  await click('[data-view=face]')
  await shot('think')
  await click('[data-view=room]')
  await click('#markCue')
  await click('[data-work=kept]')
  await click('.savedWork button:first-child')
  const s = await state()
  assert.equal(s.beat, 2)
  await click('[data-work=kept]')
  await p.selectOption('#castAs', '7')
  await click('.savedWork button:last-child')
  assert.equal((await state()).person, 7)
  assert.equal((await state()).beat, 2)
  await p.selectOption('#castAs', '2')
  await click('#workAudio')
  await click('#workAudio')
  await seek(8.7)
  await p.keyboard.press('Period')
  assert(Math.abs((await state()).time - 8.733) < 0.001)
  await p.keyboard.press('KeyR')
  assert((await state()).time < 1.5)
  await click('#workLines')
  await p.fill('#thought', 'Pardon me, my lord.')
  await p.fill('#revision', 'Look in thy pocket!')
  await click('#writeLines')
  await seek(23.2)
  assert.notDeepEqual(readFileSync(page), readFileSync(await save('#keepPage')))
  await click('#workLines')
  await click('#useOriginal')
  await click('#writeLines')
  await click('[data-work=jobs]')
  await shot('jobs')
  for (const [i, t] of [0, 4.4, 4.2, 4.8, 2.5, 7.48, 1.7, 4, 3.95, 5.35, 3.9].entries()) {
    if (!i) continue
    await click('#jobpanel button:nth-child(' + (i + 1) + ')')
    await seek(t)
    await shot('job' + i)
    assert.equal((await state()).station, i)
    assert((await state()).maxError < 0.002)
    await click('[data-view=hands]')
    await shot('tool' + i)
    await click('[data-view=detail]')
    await shot('above' + i)
    await click('[data-view=room]')
    await click('[data-work=jobs]')
  }
  await click('#jobpanel button:first-child')
  await click('#workTime')
  await seek(5)
  await shot('writer-gold')
  await click('#workTime')
  await shot('writer-night')
  await click('#workTime')
  await p.selectOption('#castAs', '1')
  await click('#same')
  await click('#nextTrade')
  assert.equal((await state()).person, 1)
  await p.setViewportSize({ width: 390, height: 844 })
  await shot('workphone')
  await click('[data-mode=line]')
  await click('[data-mode=workshop]')
  for (const width of [320, 375, 390, 430, 800, 821, 880, 915, 980, 1020, 1130, 1220, 1320, 1440]) {
    await p.setViewportSize({ width, height: 800 })
    const result = await p.evaluate(() =>
      ['header', '#workFilm', '#workpanel'].filter((s) => {
        const h = document.querySelector(s)
        return h.scrollWidth > h.clientWidth + 2
      }),
    )
    assert.deepEqual(result, [], 'Overflow at ' + width + 'px on ' + result.join())
  }
  await click('[data-mode=street]')
  await p.waitForFunction(() => window.streetState?.().t > 0.1, null, { timeout: 15000 })
  await click('[data-mode=workshop]')
  await p.reload()
  await p.waitForFunction(() => window.workCheck?.().time > 0.1, null, { timeout: 8500 })
  assert.equal(await p.innerText('#workCount'), '1')
  assert.deepEqual(errors, [])
  console.log('Workshop passed')
} finally {
  await b.close()
}
