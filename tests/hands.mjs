import { b, page, errors, start, move, shot, step, state, key, use, choose } from './house-browser.mjs'
import assert from 'node:assert/strict'

const actor = async (id) => (await state()).house.court.people.find((m) => m.id === id)
async function resize(width, height) {
  await page.setViewportSize({ width, height })
  await page.waitForFunction(
    () => {
      const canvas = document.querySelector('#world')
      return Math.abs(canvas.width / canvas.height - innerWidth / innerHeight) < 0.003
    },
    undefined,
    { polling: 25 },
  )
}
const when = (minutes) =>
  page.evaluate((minutes) => {
    playtest.set({ minutes })
    step(6)
  }, minutes)
async function watch(id, kind) {
  const m = await actor(id)
  assert.equal(m.business, kind)
  const [x, y, z] = m.position
  const angle = id === 'helen' ? 0 : Math.PI / 2
  await move(x + Math.sin(angle), z + Math.cos(angle), -angle, 0.23, y)
  await key('z')
  await step(10)
  await use(/Watch .*hands/)
  await shot(id + '-reach')
  for (let i = 0; i < 64 && (await actor(id)).raised < 0.97; i++) await step(3)
  assert((await actor(id)).raised > 0.9, id + ' never raised the object')
  await step(7)
  await shot(id + '-close')
}
try {
  await start('place=windsor')
  await watch('finch', 'seal')
  if (process.argv.includes('--pictures')) {
    await resize(390, 844)
    await step(12)
    await shot('seal-phone')
    await resize(1140, 720)
    await step(3)
  }
  await choose('Keep the mark')
  await choose('Look away')
  assert((await state()).house.state.marks.seal)
  await page.reload()
  await step(12)
  assert((await state()).house.state.marks.seal)
  await move(4.5, 1.7, 0)
  await use(/Presence/)
  await choose('Finch')
  await choose('To the left')
  assert(!(await state()).house.state.admitted)
  await use(/Presence/)
  await choose('Finch')
  await choose('To the right')
  assert((await state()).house.state.admitted)
  await when(675)
  await watch('helen', 'wine')
  await step(12)
  if (process.argv.includes('--pictures')) {
    await resize(390, 844)
    await shot('wine-phone')
    await resize(1140, 720)
  }
  await choose('Keep the gesture')
  await choose('Look away')
  await when(755)
  await watch('kit', 'signet')
  await choose('Remember the ring')
  await choose('Mention the wax')
  await choose('Keep his counsel')
  assert((await state()).house.state.informant)
  await watch('george', 'petition')
  await choose('Speak to')
  assert.equal((await state()).mode, 'speech')
  await choose('Take leave')
  assert.deepEqual(errors, [])
  console.log('Windsor gestures, wax, bluff, ring and confidences passed.')
} finally {
  await b.close()
}
