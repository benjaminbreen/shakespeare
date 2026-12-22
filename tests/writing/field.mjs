import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { flight, overheard } from '../../src/writing/field/index.js'
assert.deepEqual(flight(0), { x: -27, y: 1.965, z: 1.7, yaw: 0 })
const near = { x: -23, z: 9.1 },
  nan = { x: -20.36, z: 10.16 },
  isabel = { x: -19.56, z: 8.3 }
assert.equal(overheard(near, nan, isabel, true), 'clear')
assert.equal(overheard(near, nan, isabel, false), 'noisy')
assert.equal(overheard({ x: -20.8, z: 8.4 }, nan, isabel, true), 'seen')
const browser = await chromium.launch({
  channel: 'chromium',
  args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
try {
  if (process.argv.includes('--inspect'))
    await (await import('node:fs/promises')).mkdir('review', { recursive: true })
  const page = await browser.newPage({ viewport: { width: 390, height: 820 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route('**/*', async (route) => {
    const path = new URL(route.request().url()).pathname
    if (path === '/')
      return route.fulfill({
        contentType: 'text/html',
        body: `<style>body{margin:0}button{background:none;border:0;font:inherit}</style><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script><main id="hud"></main>`,
      })
    if (!/^\/(node_modules\/three|src\/writing)\//.test(path) &&
        !['/src/audio/tunes.js', '/src/audio/airs.js'].includes(path)) return route.abort()
    await route.fulfill({ contentType: 'text/javascript', body: await readFile('.' + path) })
  })
  await page.goto('https://local.invalid/')
  await page.evaluate(async () => {
    const T = await import('three')
    const { installField } = await import('/src/writing/field/index.js')
    const scene = new T.Scene()
    scene.background = new T.Color(0x686753)
    scene.add(new T.AmbientLight(0xfff1df, 1.7))
    const light = new T.DirectionalLight(0xffe5ba, 2.8)
    light.position.set(2, 4, 2)
    scene.add(light)
    const cam = new T.PerspectiveCamera(55, 390 / 820, 0.04, 250)
    const renderer = new T.WebGLRenderer({ antialias: true })
    renderer.setSize(390, 820)
    document.body.append(renderer.domElement)
    const will = {
      hips: new T.Group(),
      spine: new T.Group(),
      head: new T.Group(),
      limbs: [-1, 1].map((d) => ({
        d, thigh: new T.Group(), knee: new T.Group(), ankle: new T.Group(),
        shoulder: new T.Group(), elbow: new T.Group(), wrist: new T.Group(),
      })),
      root: new T.Group(),
      L: 0.5,
    }
    // Nan at the pump and Isabel on her round. The host holds them where
    // the field asks and lets them go again.
    const residents = [
      { story: 'pump', x: -20.36, z: 10.16 },
      { story: 'note', x: -15, z: 8.11 },
    ]
    const held = new Set()
    const frame = {
      hold: (s, x, z) => (held.add(s), Object.assign(s, { x, z })),
      free: (s) => held.delete(s),
      held,
      p: new T.Vector3(-32.5, 0, 2.84),
      cam,
      will,
      residents,
      dt: 1 / 60,
      district: { id: 'helen', roomAt: () => null },
      t: 0,
      traveller: { vx: 0, vz: 0, y: 0, speed: 0 },
    }
    const found = new Map()
    let ctx
    const field = installField({
      THREE: T,
      scene,
      findTone: () => ({ ctx, output: ctx.destination }),
      has: (id) => found.has(id),
      collect: (item) => found.set(item.id, item),
    })
    const energies = []
    for (const rarity of ['common', 'rare']) {
      ctx = new OfflineAudioContext(1, 44100, 44100)
      field.chime(rarity)
      const bytes = (await ctx.startRendering()).getChannelData(0)
      energies.push(bytes.reduce((sum, v) => sum + v * v, 0))
    }
    if (energies[0] < 1 || energies[0] >= energies[1]) throw Error('Collection chimes failed')
    function draw(n) {
      for (let i = 0; i < n; i++) {
        cam.position.set(-29, 2, 4)
        cam.lookAt(-27, 1.9, 1.7)
        // The game refreshes the walk pose before applying a crouch.
        frame.t += frame.dt
        will.hips.position.set(0, 1, 0)
        will.spine.rotation.set(0, 0, 0)
        will.head.rotation.set(0, 0, 0)
        for (const { d, ...joints } of will.limbs)
          for (const joint of Object.values(joints)) joint.rotation.set(0, 0, 0)
        field.update(frame)
        if (!Number.isFinite(will.limbs[0].ankle.rotation.x)) throw Error('Invalid crouch')
      }
      renderer.render(scene, cam)
    }
    draw(1)
    window.test = { frame, field, draw, found }
  })
  if (process.argv.includes('--inspect')) await page.screenshot({ path: 'review/field-bird.png' })
  await page.evaluate(() => {
    window.test.field.key('KeyP', true)
    window.test.draw(90)
  })
  if (process.argv.includes('--inspect')) await page.screenshot({ path: 'review/field-snail.png' })
  await page.locator('.field-specimen').click()
  const collected = await page.evaluate(() => {
    const { field, frame, found, draw } = window.test
    frame.p.set(-23, 0, 9.1)
    draw(115)
    if (found.has('whisper')) throw Error('Heard while standing')
    field.key('KeyZ', true)
    frame.p.set(-20.8, 0, 8.4)
    draw(113)
    if (found.has('whisper')) throw Error('Heard while seen')
    frame.p.set(-23, 0, 9.1)
    draw(108)
    if (frame.held.size) throw Error('The two at the pump were not let go')
    field.key('KeyZ', true)
    frame.p.set(-12, 0, -4.3)
    draw(3)
    field.key('Enter', true)
    frame.p.set(-27, 0, 1.7)
    draw(720)
    if (found.has('parrot')) throw Error('Caught on ground')
    frame.traveller.y = 0.6
    draw(720)
    field.dispose()
    return [...found.keys()]
  })
  assert.deepEqual(collected, ['snail', 'whisper', 'chest', 'parrot'])
  assert.deepEqual(errors, [])
  console.log('Four field encounters passed.')
  await page.evaluate(async () => {
    const { initial } = await import('/src/writing/ledger.js')
    const { platt } = await import('/src/writing/platt.js')
    const host = document.createElement('div')
    document.body.replaceChildren(host)
    const shadow = host.attachShadow({ mode: 'open' })
    shadow.innerHTML =
      '<style>:host {--ink:#fff4d7;--muted:#c2b697;--gold:#f6d593;--red:#ed8a65;--bg:#1c1918;--rule:#84694b;--panel:#2c221d;--serif:Georgia,serif}main{height:100dvh;overflow:auto}</style><main></main>'
    const root = shadow.querySelector('main')
    const play = initial().plays[0]
    const results = { calls: 0, play }
    const render = () =>
      platt({
        root,
        play,
        change: (fn) => {
          fn()
          results.calls++
          render()
        },
        evidence: (id) => {
          results.evidence = id
        },
        showScene: (a, s) => {
          results.shown = [a, s]
        },
      })
    window.report = results
    render()
  })
  const act = (i) => page.locator(`[data-act="${i}"]`)
  await page.locator('[data-source]').click()
  await page.locator('[data-trace="1"]').click()
  assert.equal(await page.locator('.pl-highlight').count(), 1)
  assert.equal(await page.locator('[data-jump]').count(), 5)
  await page.locator('[data-jump="0"]').click()
  await act(0).locator('[data-open]').click()
  await act(1).locator('[data-outline]').click()
  await act(1).locator('textarea').fill('A second scene at the pump.')
  assert.equal(await page.evaluate(() => window.report.calls), 0)
  await act(1).locator('[data-save]').click()
  await act(1).locator('[data-add]').click()
  await act(0).locator('[data-move]').click()
  await act(1).locator('[data-slot="0"]').click()
  assert.equal(await act(1).locator('.pl-scene').count(), 2)
  assert.equal(await act(1).locator('.pl-highlight').count(), 1)
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390)
  if (process.argv.includes('--inspect')) await page.screenshot({ path: 'review/field-platt-mobile.png' })
  await page.setViewportSize({ width: 1320, height: 760 })
  await act(1).locator('.pl-scene').first().dragTo(act(4).locator('.pl-heading'))
  assert.equal(await act(4).locator('.pl-highlight').count(), 1)
  if (process.argv.includes('--inspect')) await page.screenshot({ path: 'review/field-platt-wide.png' })
  await act(4).locator('[data-remove]').click()
  assert.equal(await act(4).locator('.pl-scene').count(), 1)
  await act(4).locator('[data-confirm]').click()
  const report = await page.evaluate(() => window.report)
  assert.equal(report.evidence, 'platt')
  assert.deepEqual(report.shown, [0, 0])
  assert.equal(report.calls, 5)
  assert.equal(report.play.acts[4].scenes.length, 0)
  assert.equal(report.play.acts[1].text, 'A second scene at the pump.')
  assert.deepEqual(errors, [])
  console.log('Platt edits, moves, trace, source and confirmed deletion passed.')
} finally {
  await browser.close()
}
