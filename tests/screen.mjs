// What the screen says. Three things are looked at, on a desk, on a phone and
// on a phone held sideways:
//   nothing on the screen lies over anything else, or runs off the edge;
//   only one key is named at a time;
//   messages come one by one, and none is lost that puts something in the
//   Notebook.
// node screen.mjs [desk|phone|wide]    pictures go to review/screen
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { start } from './kit.mjs'

const sizes = { desk: [1280, 760], phone: [390, 844], wide: [844, 390] }
const only = process.argv[2]

// Every pair of things on the screen that lie over one another.
const laps = (g) =>
  g.page.evaluate(() => {
    const parts = ['#toast.on', '#watchful', '#echo', '#cue', '#use', '#notice', '#act', '#act span', '#actionPad button', '#stick', '#where', '#verbs button', 'header button', '#legend span']
    const shown = (e) => e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })
    const boxes = parts
      .flatMap((s) => [...document.querySelectorAll(s)].filter(shown).map((e) => ({ s: s + ' “' + e.textContent.trim().slice(0, 18) + '”', e, r: e.getBoundingClientRect() })))
      .filter((b) => b.r.width && b.r.height)
    const bad = []
    for (const [i, a] of boxes.entries()) {
      if (a.r.left < -1 || a.r.right > innerWidth + 1 || a.r.top < -1 || a.r.bottom > innerHeight + 1) bad.push(a.s + ' runs off the screen')
      for (const b of boxes.slice(i + 1)) {
        if (a.e.contains(b.e) || b.e.contains(a.e)) continue
        const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left)
        const h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top)
        if (w > 2 && h > 2) bad.push(a.s + ' lies over ' + b.s)
      }
    }
    return bad
  })
// The prompts a player can see, whichever way they are shown.
const prompts = (g) =>
  g.page.evaluate(() =>
    ['#use', '#notice', '#act span']
      .flatMap((s) => [...document.querySelectorAll(s)])
      .filter((e) => e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) && e.textContent.trim())
      .map((e) => e.textContent.trim()),
  )
async function look(g, side, name) {
  // The words fade in by the wall clock.
  await g.page.waitForTimeout(350)
  await g.page.screenshot({ path: `review/screen/${side}-${name}.jpg`, type: 'jpeg', quality: 84 })
  assert.deepEqual(await laps(g), [], side + ', ' + name)
  const seen = await prompts(g)
  assert(seen.length <= 1, `${side}, ${name}: two prompts at once, ${seen.join(' and ')}`)
}

async function check(side) {
  const g = await start({ source, size: sizes[side], touch: side !== 'desk', out: 'review/screen' })
  try {
    const news = () => g.page.evaluate(() => window.debugGame().news)
    await g.open('city')
    await g.steps(30)
    await look(g, side, 'street')

    // Six things happen at once. They are read one at a time, and the two
    // that went into the Notebook are both read.
    await g.page.evaluate(() => {
      const { say, find } = window.gameNews
      say('The first of several things to say')
      say('The second')
      find({ mark: '✦', title: 'A snail on the church wall', small: 'Distinctive', rank: 'rare' })
      say('The third')
      say('The fourth')
      find({ title: 'The ale at the Mitre', small: 'Common' })
    })
    const read = []
    for (let i = 0; i < 90; i++) {
      const { now, waiting } = await news()
      assert(waiting.length <= 3, 'Too much is waiting to be said: ' + waiting.join(', '))
      if (now && read.at(-1) !== now) {
        read.push(now)
        if (read.length === 1 || now.startsWith('A snail')) await look(g, side, read.length === 1 ? 'news' : 'found')
      }
      if (!now && !waiting.length) break
      await g.steps(6)
    }
    assert(read.includes('A snail on the church wall') && read.includes('The ale at the Mitre'), 'A find was lost: ' + read.join(', '))
    assert.equal(new Set(read).size, read.length, 'A message came twice')
    // The answer to a key does not wait its turn.
    await g.page.evaluate(() => (window.gameNews.say('Something long that is still being read'), window.gameNews.say('First person', { now: true })))
    assert.equal((await news()).now, 'First person')

    // A theft that is seen: the eye, a word from the victim, and what to do.
    await g.open('city')
    await g.key('z', 3)
    const near = await g.page.evaluate(() => window.debugGame().theft.nearby)
    const robin = near.find((t) => t.id.includes('citizen.robin'))
    await g.at(robin.point[0], robin.point[2] + 0.96, 0, 0.13)
    await g.steps(10)
    await look(g, side, 'quiet')
    await g.key('e', 18)
    for (const n of [6, 24, 50]) {
      await g.steps(n)
      await look(g, side, 'theft' + n)
    }

    // Indoors, where the actions stand beside the prompt.
    await g.open('helen', 'chamber')
    await g.steps(20)
    await look(g, side, 'chamber')
    assert.deepEqual(g.errors, [])
    console.log(side + ': nothing overlaps, one prompt at a time, every find read.')
  } finally {
    await g.close()
  }
}
// One server for all three. Three would share, and upset, one store of
// prepared packages.
const cacheDir = process.env.VITE_CACHE
const server = await createServer({ ...(cacheDir && { cacheDir }), server: { host: '127.0.0.1', port: 0, hmr: false }, logLevel: 'error' })
await server.listen()
const source = 'http://127.0.0.1:' + server.httpServer.address().port
try {
  await Promise.all(Object.keys(sizes).filter((s) => !only || s === only).map(check))
} finally {
  await server.close()
}
