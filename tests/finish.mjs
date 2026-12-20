// Hold the picture still and place a dark silhouette in front of a
// featureless sky and receding floor. Only a nearby wall should darken.
import assert from 'node:assert/strict'
import { start } from './kit.mjs'

const game = await start({ hmr: false, out: 'review/finish' })
try {
  await game.page.route('**/?place=bank*', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<link rel="icon" href="data:,">' }),
  )
  await game.open('bank')
  const changes = await game.page.evaluate(async () => {
    const { finishingPass } = await import('/src/finish.js')
    const T = await import('/node_modules/.vite/deps/three.js')
    const { S } = await import('/src/settings.js')
    Object.assign(S.picture, { grain: 0, bloom: 0, shafts: 0, vignette: 0 })
    const width = 512, height = 384
    const renderer = new T.WebGLRenderer()
    renderer.setSize(width, height)
    renderer.shadowMap.enabled = true
    const scene = new T.Scene(), sun = new T.DirectionalLight()
    scene.background = new T.Color(0x7498ae)
    sun.castShadow = true
    scene.add(sun)
    const camera = new T.PerspectiveCamera(54, width / height, 0.044, 410)
    const finish = finishingPass(renderer, sun)
    const panel = (w, h, color) => {
      const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color }))
      scene.add(mesh)
      return mesh
    }
    const floor = panel(30, 60, 0x978570)
    floor.rotation.x = -Math.PI / 2
    floor.position.y = -0.65
    // Put the edge exactly between columns 191 and 192 to avoid
    // counting the pixels of the silhouette itself.
    const pixelSize = 1.2 * 2 * Math.tan(Math.PI * 27 / 180) / height
    const figure = panel(128 * pixelSize, 256 * pixelSize, 0x21191d)
    figure.position.z = -1.2
    const gl = renderer.getContext()
    function picture(visible) {
      figure.visible = visible
      finish(scene, camera, 1, 0)
      const pixels = new Uint8Array(width * height * 4)
      gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
      return pixels
    }
    function difference(x, y, w, h) {
      let change = 0
      for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) {
        const k = (j * width + i) * 4 + 1
        change += seen[k] - empty[k]
      }
      return change / (w * h)
    }
    let empty = picture(false), seen = picture(true)
    const sky = difference(191, 231, 1, 65)
    const street = difference(181, 85, 11, 50)
    const wall = panel(4, 4, 0x978570)
    wall.position.z = -1.245
    empty = picture(false)
    seen = picture(true)
    const contact = difference(181, 85, 11, 50)
    renderer.dispose()
    return { sky, street, contact }
  })
  assert.deepEqual(game.errors, [])
  console.log('Mean change beside the silhouette, in green levels out of 255', changes)
  assert(Math.abs(changes.sky) < 0.5, 'Sharpening added a fringe against the sky')
  assert(Math.abs(changes.street) < 0.5, 'A silhouette shaded distant paving')
  assert(changes.contact < -4, 'Lost the shadow where the surfaces nearly meet')
} finally {
  await game.close()
}
