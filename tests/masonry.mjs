// One piece of courtyard paving, viewed from directly above. Moving the
// light across it should reverse the light on opposite shoulders of each
// stone. Wet joints must also reach the finish pass through the alpha channel.
import assert from 'node:assert/strict'
import { start } from './kit.mjs'

const game = await start({ hmr: false, out: 'review/masonry' })
try {
  await game.page.route('**/?place=bank*', route =>
    route.fulfill({ contentType: 'text/html', body: '<link rel="icon" href="data:,">' }),
  )
  await game.open('bank')
  const report = await game.page.evaluate(async () => {
    // The very copy of three.js that the game's own modules have.
    const three = (await (await fetch('/src/places/craft.js')).text()).match(/from "([^"]*three\.js[^"]*)"/)[1]
    const [T, { Frame, wet }, { floorShadows, fourFeet }, { photographsReady }] = await Promise.all([
      import(three),
      import('/src/places/craft.js'),
      import('/src/things/shadows.js'),
      import('/src/world/photographs.js'),
    ])
    const n = 256
    const renderer = new T.WebGLRenderer()
    const target = new T.WebGLRenderTarget(n, n)
    const scene = new T.Scene()
    const sun = new T.DirectionalLight(0xffffff, 4)
    scene.add(sun)
    const camera = new T.OrthographicCamera(-2, 2, 2, -2, 0.1, 10)
    camera.position.set(0, 6, 0)
    camera.up.set(0, 0, -1)
    camera.lookAt(0, 0, 0)
    const b = new Frame(scene)
    b.face([-2, 0, 2], [2, 0, 2], [2, 0, -2], [-2, 0, -2], 0xffffff, 'cobble')
    b.complete({}, false)
    await photographsReady(renderer)
    function sample(side, rain) {
      wet.value = rain
      sun.position.set(side, 0.6, 0)
      const data = new Uint8Array(n * n * 4)
      renderer.setRenderTarget(target)
      renderer.render(scene, camera)
      renderer.readRenderTargetPixels(target, 0, 0, n, n, data)
      return data
    }
    const left = sample(-1, 0), right = sample(1, 0), rain = sample(1, 1)
    let east = 0, west = 0, dry = 0, pools = 0
    for (let i = 0; i < left.length; i += 4) {
      if (left[i] > right[i] + 9) east++
      if (right[i] > left[i] + 9) west++
      if (right[i + 3] < 255) dry++
      if (rain[i + 3] < 180) pools++
    }
    const draws = renderer.info.render.calls
    // Turning a case on a sloping road should move its nearest corner
    // without moving the other delivery in the same batch.
    const group = new T.Group()
    const [barrel, crate] = floorShadows(group, 'goods', [
      [[0, 0, 1.4], [0, 0, 0.9]],
      fourFeet(1.6, 1.6, 0.24, 0.24, 0.55),
    ])
    barrel(-2, 0, -3, 0)
    crate(0, 0, 0, 0)
    crate(4, 1, 7, Math.PI / 2, new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), Math.PI / 6))
    const point = i => {
      const m = new T.Matrix4()
      group.children[0].getMatrixAt(i, m)
      return new T.Vector3().setFromMatrixPosition(m).toArray().map(x => Math.round(x * 1000))
    }
    const contacts = [point(1), point(2), point(3)]
    target.dispose()
    renderer.dispose()
    return { east, west, dry, pools, draws, pixels: n * n, contacts }
  })
  assert.deepEqual(game.errors, [])
  assert.equal(report.draws, 1)
  assert.deepEqual(report.contacts, [[-2000, 0, -3000], [4000, 1000, 7000], [4208, 1120, 6760]])
  assert(report.east > report.pixels * 0.02 && report.west > report.pixels * 0.02, JSON.stringify(report))
  assert.equal(report.dry, 0)
  assert(report.pools > report.pixels * 0.01 && report.pools < report.pixels * 0.85, JSON.stringify(report))
  console.log('Paving relief and pooled rain', report)
} finally {
  await game.close()
}
