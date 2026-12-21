// Before the first frame: build the shader programs without holding the
// page, then hand the textures to the graphics card a few at a time. Left
// to the first frame, both were done at once while the page was stopped.
import * as T from 'three'
import { scene, cam, renderer, lite } from './stage.js'

export function* warmUp() {
  // The view is drawn into a buffer for the finishing pass (finish.js), and
  // a program built for the canvas would not serve.
  const buffer = !lite && renderer.shadowMap.enabled ? new T.WebGLRenderTarget(1, 1) : null
  renderer.setRenderTarget(buffer)
  const built = renderer.compileAsync(scene, cam)
  renderer.setRenderTarget(null)
  yield built
  buffer?.dispose()
  // Reading a program's uniforms back waits on the driver, a millisecond or
  // two for each of sixty programs.
  for (const program of renderer.info.programs) {
    program.getUniforms()
    program.getAttributes()
    yield
  }
  const textures = new Set()
  scene.traverseVisible((o) => {
    for (const m of o.material ? [].concat(o.material) : [])
      for (const v of Object.values(m)) if (v?.isTexture && !v.isRenderTargetTexture && v.image) textures.add(v)
  })
  for (const t of textures) {
    renderer.initTexture(t)
    yield
  }
}
