// Streets are built in a local survey grid so door, foot and hull contacts
// can stay in metres even on a bend. Draw the wider view in the London
// frame, keeping a rigid neighbourhood around the camera for close work.
// The shadow pass and light lookups both stay in local coordinates.
import * as T from 'three'
import { offsets, extent, side, spacing, project } from '../world/geography.js'
import { toAtlas, regions } from '../world/atlas.js'

export const londonVertex = `
uniform sampler2D londonGrid;
uniform vec4 londonOrigin;
uniform vec4 londonEye;
vec2 londonPosition(vec2 point) {
  vec2 local = point - cameraPosition.xz;
  float d2 = dot(local,local);
  if (d2 <= 36. || londonOrigin.w < 0.) return point;
  vec2 survey = londonOrigin.xy + mix(point,vec2(-point.y,point.x),londonOrigin.z);
  vec2 uv = (survey.yx + ${(extent+spacing*.5).toFixed(1)}) / ${(side*spacing).toFixed(1)};
  vec2 delta = survey + texture2D(londonGrid,uv).rg - londonEye.xy;
  vec2 relative = mat2(londonEye.z,-londonEye.w,londonEye.w,londonEye.z) * delta;
  return point + (relative-local)*smoothstep(36.,1600.,d2);
}`

export function cityProjection(scene) {
  const grid = new T.DataTexture(Uint16Array.from(offsets,T.DataUtils.toHalfFloat),side,side,T.RGFormat,T.HalfFloatType)
  grid.minFilter = grid.magFilter = T.LinearFilter
  grid.needsUpdate = true
  const origin = new T.Vector4(), eye = new T.Vector4()
  const uniforms = { londonGrid:{value:grid}, londonOrigin:{value:origin}, londonEye:{value:eye} }
  const seen = new WeakSet()
  const vertex = T.ShaderChunk.project_vertex.replace('mvPosition = modelViewMatrix * mvPosition;', `
    vec4 londonWorld = modelMatrix * mvPosition;
    londonWorld.xz = londonPosition(londonWorld.xz);
    mvPosition = viewMatrix * londonWorld;`)

  // Preserve the cloth, firelight and weather shader hooks. Only materials
  // in this scene participate. Other Three views (portraits, plays) share
  // no changes to global shader chunks or prototypes.
  function prepare(m) {
    if (seen.has(m)) return
    seen.add(m)
    if (m.isShaderMaterial || m.isSpriteMaterial || m.isMeshDepthMaterial) return
    const before = m.onBeforeCompile
    const key = m.customProgramCacheKey()
    m.customProgramCacheKey = () => key + '/london'
    m.onBeforeCompile = function(shader,renderer) {
      before.call(this,shader,renderer)
      // A richer fabric can call the base cloth's hook itself.
      if (shader.uniforms.londonGrid) return
      Object.assign(shader.uniforms,uniforms)
      shader.vertexShader = londonVertex + '\n' + shader.vertexShader.replace('#include <project_vertex>',vertex)
    }
    m.needsUpdate = true
  }
  function ensure(obj) {
    const m = obj.material
    if (!m) return
    if (Array.isArray(m)) m.forEach(prepare)
    else prepare(m)
  }
  function update(id,cam) {
    if (!regions[id] || regions[id].inset || id==='magpie') {
      origin.w=-1
      return
    }
    scene.traverseVisible(ensure)
    const [n,e] = toAtlas(id,cam.position.x,cam.position.z)
    const [a,b] = project(n,e)
    // Closest rigid rotation of the two projected axes. Averaging across
    // a short stretch avoids a change in heading at a grid boundary.
    const [x,z]=project(n+9,e), [X,Z]=project(n-9,e)
    const [u,v]=project(n,e+9), [U,V]=project(n,e-9)
    const angle=regions[id].turn + Math.atan2(z-Z-u+U,x-X+v-V)
    origin.set(...toAtlas(id,0,0),regions[id].turn?1:0,0)
    eye.set(a,b,Math.cos(angle),Math.sin(angle))
  }
  return {uniforms, update}
}
