// Exercise the shipped files through the same controls a player sees.
import assert from 'node:assert/strict'
import { start } from './kit.mjs'
import { buildInfo } from '../scripts/build-info.mjs'

const info = buildInfo()
for (const source of ['built', 'release/Shakespeare in Trouble.html']) {
  const g = await start({ source, size: [1280, 800], out: 'review/checkpoint' })
  const { page } = g
  const kind = source === 'built' ? 'web' : 'portable'
  try {
    await g.open('bank')
    await g.key('p', 5)
    const build = page.locator('#title .build')
    assert(await build.isVisible())
    const label = await build.innerText()
    assert(label.includes(info.revision.slice(0, 9)) && label.includes(info.version))
    assert.equal(label.includes('+ edits'), info.dirty)
    await page.waitForTimeout(550)
    await g.shot(kind + '-version')
    await g.key('Escape', 4)
    for (const style of ['behind', 'above', 'guided']) {
      await g.key('v')
      assert.equal((await g.view()).first, true)
      await g.key('o', 5)
      await page.locator('#tab-camera').click({ force: true })
      await g.steps(5)
      const button = page.locator('#set-camera-style-' + style)
      await button.click({ force: true })
      await g.steps(4)
      assert.equal(await button.getAttribute('aria-checked'), 'true')
      assert.equal(await page.locator('#toast').textContent(), await button.textContent())
      if (style === 'above') {
        await page.waitForTimeout(600)
        await g.shot(kind + '-camera')
      }
      await g.key('Escape', 5)
      const view = await g.view()
      assert.equal(view.first, false)
      assert.equal(view.style, style)
    }
    await g.key(',')
    assert.equal((await g.view()).style, 'above')
    await g.key('.')
    assert.equal((await g.view()).style, 'guided')
    assert.deepEqual(g.errors, [])
    await g.reload()
    assert.equal((await g.view()).style, 'guided')
    assert.deepEqual(g.errors, [])
    console.log(kind, label, '— all three camera styles and first person passed')
  } finally {
    await g.close()
  }
}
