// Will's likeness by the crest, the portrait in the writing room and the
// rehearsal each have a renderer of their own. Cloth must come out the same
// in the second as in the first.
//   node tests/world/second-view.mjs
import assert from 'node:assert/strict'
import { start } from '../kit.mjs'

const game = await start({ hmr: false, size: [640, 480] })
try {
  // A bare page, so that the first renderer here is the first to have the cloth.
  await game.page.route('**/?place=bank*', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<link rel="icon" href="data:,">' }),
  )
  await game.open('bank')
  const views = await game.page.evaluate(async () => {
    // The very copy of three.js that the game's own modules have.
    const three = (await (await fetch('/src/places/craft.js')).text()).match(/from "([^"]*three\.js[^"]*)"/)[1]
    const [T, { makePerson }, { photographsReady }] = await Promise.all([
      import(three),
      import('/src/players.js'),
      import('/src/world/photographs.js'),
    ])
    await photographsReady()
    const person = makePerson('Second view', 3, undefined, true)
    const scene = new T.Scene()
    const sun = new T.DirectionalLight(0xffffff, 3)
    sun.position.set(-2, 2, 3)
    scene.add(new T.HemisphereLight(0xffffff, 0x888888, 1), sun, person.root)
    const lens = new T.PerspectiveCamera(20, 1, 0.1, 20)
    lens.position.set(0, 1.2, 3)
    lens.lookAt(0, 1.05, 0)
    return [0, 1].map(() => {
      const r = new T.WebGLRenderer({ preserveDrawingBuffer: true })
      r.setSize(256, 256)
      r.render(scene, lens)
      const g = r.getContext(), p = new Uint8Array(4 * 256 * 256)
      g.readPixels(0, 0, 256, 256, g.RGBA, g.UNSIGNED_BYTE, p)
      const error = g.getError()
      r.dispose()
      return { error, p: Array.from(p) }
    })
  })
  const [a, b] = views
  let lit = 0, apart = 0
  for (let i = 0; i < a.p.length; i += 4) {
    if (a.p[i] + a.p[i + 1] + a.p[i + 2] > 30) lit++
    apart += Math.abs(a.p[i] - b.p[i]) + Math.abs(a.p[i + 1] - b.p[i + 1]) + Math.abs(a.p[i + 2] - b.p[i + 2])
  }
  console.log('second view:', lit, 'lit pixels,', (apart / Math.max(1, lit) / 3).toFixed(3), 'apart, errors', a.error, b.error)
  assert(lit > 4000, 'the figure was not drawn')
  assert(apart / lit / 3 < 0.5, 'the second renderer draws the cloth differently')
} finally {
  await game.close?.()
}
