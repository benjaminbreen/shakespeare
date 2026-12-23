// A cloud that is like something, and then is not.
//
// It is drawn as puffs on a small canvas, which can be moved and thinned
// one by one, and a shader gives them the edges and the light of a heaped
// cloud. It stands in a gap between the clouds of the painted sky.
import * as T from 'three'
import { ease, clamp } from './act.js'
import { inTheSky } from '../../river.js'

const { sin, cos, abs, min, max, floor, hypot } = Math
const W = 288, H = 192 // of the canvas, for a picture 3 wide and 2 high

// Soft lumps that repeat, for the edges.
let grain = null
function lumps() {
  if (grain) return grain
  const n = 128, data = new Uint8Array(n * n * 4)
  const at = (x, y, k) => {
    const s = sin(((x + k) % k) * 127.1 + ((y + k) % k) * 311.7 + k * 7.3) * 43758.5453
    return s - floor(s)
  }
  const smooth = (x, y, k) => {
    const i = floor(x), j = floor(y), u = ease(0, 1, x - i), v = ease(0, 1, y - j)
    return (at(i, j, k) * (1 - u) + at(i + 1, j, k) * u) * (1 - v) + (at(i, j + 1, k) * (1 - u) + at(i + 1, j + 1, k) * u) * v
  }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      let a = 0, b = 0
      for (const [k, w] of [[8, 0.5], [16, 0.27], [32, 0.15], [64, 0.08]]) {
        const s = smooth((x / n) * k, (y / n) * k, k)
        a += w * s
        // Round heads with creases between them.
        b += w * (1 - abs(2 * smooth((x / n) * k + 3.5, (y / n) * k + 1.5, k) - 1))
      }
      data.set([a * 255, b * 255, 0, 255], (y * n + x) * 4)
    }
  grain = new T.DataTexture(data, n, n)
  grain.wrapS = grain.wrapT = T.RepeatWrapping
  grain.minFilter = grain.magFilter = T.LinearFilter
  grain.needsUpdate = true
  return grain
}

// The puffs: [x, y, r, going, drift]. `going` is when that puff begins to
// go, in seconds from the moment he sees what it was, or 0 if it stays.
const line = (x0, y0, x1, y1, r0, r1, n, going = 0, step = 0) =>
  Array.from({ length: n }, (_, i) => {
    const k = n > 1 ? i / (n - 1) : 0
    return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, r0 + (r1 - r0) * k, going && going + step * i]
  })
const shapes = {
  // Two humps, a neck and a head. The neck goes, and then a hump.
  camel: [
    ...line(-0.62, 0.02, 0.62, 0.02, 0.3, 0.29, 9),
    ...line(-0.3, 0.3, -0.24, 0.5, 0.2, 0.13, 3, 1.5, -0.35),
    ...line(0.3, 0.3, 0.33, 0.53, 0.22, 0.15, 3),
    ...line(-0.78, 0.06, -1.0, 0.3, 0.17, 0.13, 3, 1.0, -0.2),
    ...line(-1.03, 0.4, -1.03, 0.6, 0.12, 0.115, 2, 0.5, -0.15),
    ...line(-1.1, 0.68, -1.3, 0.62, 0.125, 0.09, 3, 0.15, 0.05),
    ...line(-0.56, -0.24, -0.6, -0.66, 0.13, 0.07, 5, 2.2, 0.1),
    ...line(-0.36, -0.26, -0.32, -0.62, 0.12, 0.065, 4, 2.0, 0.1),
    ...line(0.44, -0.24, 0.42, -0.62, 0.12, 0.065, 4, 2.6, 0.1),
    ...line(0.64, -0.2, 0.7, -0.66, 0.13, 0.07, 5, 2.8, 0.1),
    ...line(0.88, 0.08, 1.0, -0.22, 0.06, 0.045, 4, 0.6, 0.1),
  ],
  // Two towers, a wall with a gate in it, and teeth along the top.
  castle: [
    ...line(-0.86, -0.5, -0.86, 0.44, 0.2, 0.18, 6, 1.0, 0.1),
    ...[-1.0, -0.86, -0.72].map((x, i) => [x, 0.64, 0.075, 1.2 + i * 0.15]),
    ...line(0.86, -0.5, 0.86, 0.5, 0.21, 0.19, 6),
    ...[0.71, 0.86, 1.01].map((x) => [x, 0.72, 0.08, 0]),
    // The arch, over an empty gate.
    ...line(-0.6, -0.5, -0.4, 0.05, 0.16, 0.16, 4, 0.9, 0.1),
    ...line(0.62, -0.52, 0.42, 0.05, 0.17, 0.16, 4, 2.6, -0.2),
    ...line(-0.24, 0.12, 0.24, 0.12, 0.15, 0.15, 4, 0.3, 0.12),
    ...[-0.48, -0.24, 0, 0.24, 0.48].map((x, i) => [x, 0.33, 0.07, 0.15 + i * 0.12]),
    ...line(-1.1, -0.68, 1.1, -0.68, 0.13, 0.13, 9).map(([x, y, r]) => [x, y, r, x < 0.5 ? 1.4 + (x + 1.1) * 0.6 : 0]),
  ],
  // Roofs, towers and spires on a long hill, and all of it goes.
  city: [
    ...line(-1.24, -0.52, 1.24, -0.52, 0.2, 0.2, 13, 1.5, 0.07),
    ...line(-0.9, -0.3, 0.9, -0.3, 0.2, 0.2, 9, 1.1, 0.07),
    ...line(-0.16, -0.1, -0.12, 0.82, 0.19, 0.022, 9, 1.3, -0.13),
    ...line(0.18, -0.06, 0.18, 0.2, 0.2, 0.17, 3, 1.1, -0.15),
    ...line(0.62, -0.1, 0.62, 0.56, 0.13, 0.024, 7, 0.9, -0.1),
    ...line(-0.62, -0.1, -0.62, 0.36, 0.125, 0.1, 5, 1.0, -0.1),
    ...[-0.72, -0.52].map((x) => [x, 0.5, 0.055, 0.2]),
    ...line(-1.02, -0.3, -1.02, 0.14, 0.1, 0.022, 6, 0.6, -0.06),
    ...line(1.0, -0.3, 1.0, 0.08, 0.13, 0.1, 4, 0.7, -0.06),
    ...line(0.4, -0.1, 0.4, 0.34, 0.08, 0.022, 5, 0.5, -0.06),
    ...line(-0.38, -0.1, -0.38, 0.3, 0.09, 0.022, 5, 0.6, -0.06),
  ],
}

const vertex = `varying vec2 at;
#include <common>
#include <logdepthbuf_pars_vertex>
void main(){at=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
#include <logdepthbuf_vertex>
}`
const fragment = `uniform sampler2D puffs, lumps;
uniform vec2 sun;
uniform float t, show;
uniform vec3 lit, shadow;
varying vec2 at;
#include <common>
#include <logdepthbuf_pars_fragment>
float thick(vec2 p, vec2 off){
  vec2 q=p+off;
  float d=texture2D(puffs,q).r;
  vec2 w=vec2(q.x*1.5,q.y);
  float big=texture2D(lumps,w*.9+vec2(t*.004,0.)).g, small=texture2D(lumps,w*2.7+vec2(-t*.006,.3)).g;
  return d+(big-.62)*.62+(small-.62)*.17;
}
void main(){
  #include <logdepthbuf_fragment>
  // The edge wanders a little, as it would in the wind.
  vec2 w=vec2(at.x*1.5,at.y);
  vec2 p=at+(vec2(texture2D(lumps,w*.8+t*.003).r,texture2D(lumps,w*.8+.5-t*.002).r)-.5)*vec2(.075,.11);
  float d=thick(p,vec2(0.));
  float a=smoothstep(.2,.78,d);
  a*=a*(3.-2.*a);
  // Nothing is cut off square where it blows out of the picture.
  a*=smoothstep(0.,.07,at.x)*smoothstep(1.,.86,at.x)*smoothstep(0.,.06,at.y)*smoothstep(1.,.94,at.y);
  if(a*show<.004) discard;
  // How much cloud there is between here and the light, and which way this
  // side of a lump is turned.
  float before=texture2D(puffs,p+sun*.05).r*.3+texture2D(puffs,p+sun*.11).r*.36+texture2D(puffs,p+sun*.19).r*.34;
  float side=d-thick(p,sun*.017), round=d-thick(p,sun*.05);
  float light=.93-.8*before+1.5*side+1.15*round;
  light=mix(light,.72,.4*(1.-smoothstep(.3,.8,d)));
  vec3 c=mix(shadow,lit,clamp(light,0.,1.));
  gl_FragColor=vec4(c,a*show);
}`

const cloud = (name) => ({ g, root, toward }) => {
  if (!toward) return null
  const page = document.createElement('canvas')
  page.width = W
  page.height = H
  const c = page.getContext('2d')
  // One soft round to stamp.
  const dab = document.createElement('canvas')
  dab.width = dab.height = 64
  const e = dab.getContext('2d'), soft = e.createRadialGradient(32, 32, 0, 32, 32, 32)
  for (const [at, v] of [[0, 1], [0.35, 0.94], [0.6, 0.62], [0.8, 0.24], [1, 0]]) soft.addColorStop(at, `rgba(255,255,255,${v})`)
  e.fillStyle = soft
  e.fillRect(0, 0, 64, 64)
  const puffs = new T.CanvasTexture(page)
  puffs.generateMipmaps = false
  puffs.minFilter = T.LinearFilter
  const material = new T.ShaderMaterial({
    uniforms: { puffs: { value: puffs }, lumps: { value: lumps() }, sun: { value: new T.Vector2(0.5, 0.8) }, t: { value: 0 }, show: { value: 0 }, lit: { value: new T.Color(0.95, 0.885, 0.77) }, shadow: { value: new T.Color(0.33, 0.43, 0.58) } },
    vertexShader: vertex, fragmentShader: fragment, transparent: true, depthWrite: false, fog: false, toneMapped: false,
  })
  const far = 230, mesh = new T.Mesh(new T.PlaneGeometry(3, 2), material)
  mesh.name = 'A cloud'
  mesh.scale.setScalar(far * 0.145)
  mesh.frustumCulled = false
  mesh.renderOrder = -1
  root.add(mesh)
  const from = new T.Vector3(g.p.x, g.p.y + 0.6, g.p.z)
  mesh.position.copy(toward).multiplyScalar(far).add(from)
  mesh.lookAt(from)
  mesh.updateMatrixWorld()
  // Which way the light comes, across the picture.
  const right = new T.Vector3().setFromMatrixColumn(mesh.matrixWorld, 0).normalize(), up = new T.Vector3().setFromMatrixColumn(mesh.matrixWorld, 1).normalize()
  material.uniforms.sun.value.set(inTheSky.dot(right), max(0.35, inTheSky.dot(up) + 0.3)).normalize().multiply({ x: 1 / 1.5, y: 1 })
  let t = 0
  return {
    hidden: true,
    step(dt, { stage, since }) {
      t += dt
      const k = stage === 'thought' ? 0 : stage === 'like' ? since : 99
      material.uniforms.t.value = t
      material.uniforms.show.value = ease(0, 0.5, t)
      c.globalCompositeOperation = 'source-over'
      c.globalAlpha = 1
      c.fillStyle = '#000'
      c.fillRect(0, 0, W, H)
      c.globalCompositeOperation = 'lighten'
      shapes[name].forEach(([x, y, r, going], i) => {
        const gone = going ? clamp((k - going) / (name === 'city' ? 1.7 : 2.4)) : 0
        if (gone >= 1) return
        // It thins, spreads and is carried off to the right.
        const s = r * 1.9 * (1 + 0.5 * gone), X = x + 0.42 * gone ** 1.5 + 0.012 * sin(t * 0.5 + i), Y = y + 0.1 * gone * sin(i * 2.4) + 0.008 * sin(t * 0.4 + i * 1.7)
        c.globalAlpha = (1 - gone) ** 1.2
        c.drawImage(dab, (0.5 + X / 3) * W - (s / 3) * W, (0.5 - Y / 2) * H - (s / 2) * H, ((2 * s) / 3) * W, s * H)
      })
      puffs.needsUpdate = true
    },
    dispose() {
      mesh.removeFromParent()
      mesh.geometry.dispose()
      material.dispose()
      puffs.dispose()
    },
  }
}

export const heavens = { camel: cloud('camel'), castle: cloud('castle'), city: cloud('city') }
