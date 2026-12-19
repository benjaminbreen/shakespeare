// Repeatable angles on the same rig as the street. Use a narrow lens to
// compare the shape of the nose, jaw and ear with the side and front views.
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
await server.listen()
let browser
try {
  const site = 'http://127.0.0.1:' + server.httpServer.address().port
  browser = await chromium.launch({
    channel: 'chromium',
    args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  })
  const page = await browser.newPage()
  const errors = []
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route('**/study', (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: '<html><head><link rel="icon" href="data:,"></head><body></body></html>',
    }),
  )
  await page.goto(site + '/study')
  const url = await page.evaluate(async () => {
    const { courtPerson } = await import('/src/houses/costumes.js')
    const { authored } = await import('/src/houses/roll.js')
    const { finishingPass } = await import('/src/finish.js')
    const T = await import('/node_modules/.vite/deps/three.js')
    const renderer = new T.WebGLRenderer({ antialias: true })
    const w = 480,
      h = 480
    renderer.setSize(w, h)
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFShadowMap
    const scene = new T.Scene()
    scene.background = new T.Color(0x332420)
    const key = new T.DirectionalLight(0xffe3bd, 2.2)
    key.position.set(4, 7, 4)
    key.castShadow = true
    key.shadow.mapSize.set(1024, 1024)
    Object.assign(key.shadow.camera, { left: -1, right: 1, top: 2, bottom: 0 })
    key.shadow.camera.updateProjectionMatrix()
    key.shadow.normalBias = 0.003
    const counter = new T.DirectionalLight(0xcedfff, 0.76)
    counter.position.set(-0.4, 0.7, 0.4)
    const lamp = new T.PointLight(0xffb267, 1, 2, 1.6)
    lamp.position.set(-1, 2, 1)
    scene.add(key, counter, lamp, new T.HemisphereLight(0xe0eeff, 0xbb8866, 1.45))
    const draw = finishingPass(renderer, key)
    const album = document.createElement('canvas')
    album.width = w * 3
    album.height = h * 2
    const ctx = album.getContext('2d')
    let i = 0
    for (const [id, a] of [
      ['helen', 1.41],
      ['helen', 0.31],
      ['joyce', -0.52],
      ['kit', 1.2],
      ['finch', 0],
      ['silas', 0.45],
    ]) {
      const { role, seed, details } = authored[id]
      const p = courtPerson(role, seed, details)
      scene.add(p.root)
      p.update(0.7, 0.03, 0, 'idle', 0, { reacting: true, gaze: 0, brow: 0.05, jaw: id === 'kit' ? 0.5 : 0 })
      p.root.updateMatrixWorld(true)
      const camera = new T.PerspectiveCamera(21, 1, 0.005, 30)
      const target = p.head.localToWorld(new T.Vector3(0, 0.047, 0.022))
      const offset = new T.Vector3(Math.sin(a), 0.025, Math.cos(a)).multiplyScalar(0.791)
      camera.position.copy(target).add(offset)
      camera.lookAt(target)
      draw(scene, camera)
      ctx.drawImage(renderer.domElement, (i % 3) * w, Math.floor(i / 3) * h)
      i++
      scene.remove(p.root)
    }
    return album.toDataURL()
  })
  assert.deepEqual(errors, [])
  await mkdir('review', { recursive: true })
  await writeFile('review/portrait-study.png', Buffer.from(url.split(',')[1], 'base64'))
} finally {
  await browser?.close()
  await server.close()
}
