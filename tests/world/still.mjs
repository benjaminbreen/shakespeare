// Objects that have not moved are not placed again (src/world/still.js). After
// a walk through the City everything must stand where three would put it.
import assert from 'node:assert/strict'
import { start } from '../kit.mjs'

const game = await start({ hmr: false })
try {
  await game.open('city')
  await game.at(0, 60, 0)
  await game.page.keyboard.down('w')
  await game.seconds(6)
  await game.page.keyboard.up('w')
  const found = await game.page.evaluate(async () => {
    const T = await import('/node_modules/.vite/deps/three.js')
    const { scene } = await import('/src/game/stage.js')
    window.skipDrawing = false
    window.advance()
    scene.updateMatrixWorld()
    const wrong = []
    let all = 0, made = 0
    const compose = T.Matrix4.prototype.compose
    const look = (o, above) => {
      all++
      const own = o.matrixAutoUpdate ? compose.call(new T.Matrix4(), o.position, o.quaternion, o.scale) : o.matrix
      const world = above.clone().multiply(own)
      if (o.matrixWorldAutoUpdate && o.matrixWorld.elements.some((v, i) => Math.abs(v - world.elements[i]) > 1e-4)) wrong.push(o.name || o.type)
      for (const c of o.children) look(c, o.matrixWorldAutoUpdate ? world : o.matrixWorld)
    }
    look(scene, new T.Matrix4())
    const own = new Set()
    scene.traverse((o) => own.add(o.matrix))
    T.Matrix4.prototype.compose = function (...a) {
      if (own.has(this)) made++
      return compose.apply(this, a)
    }
    scene.updateMatrixWorld()
    T.Matrix4.prototype.compose = compose
    return { all, made, wrong: wrong.slice(0, 8), n: wrong.length }
  })
  console.log(found.all, 'objects,', found.made, 'placed again when nothing has moved,', found.n, 'out of place')
  assert(found.all > 2000)
  assert.equal(found.n, 0, 'out of place: ' + found.wrong.join(', '))
  assert.equal(found.made, 0)
  assert.deepEqual(game.errors, [])
} finally {
  await game.close()
}
