// The light round something worth a look.
//
// The street is merged into a few meshes, so there is no one mesh to draw an
// edge round. The glow is worked out from the depth of the finished picture
// instead. Each thing has an upright cylinder about it, and a pixel whose
// surface lies inside that cylinder, clear of the ground, belongs to it.
// Round those pixels the glow is drawn. It follows a sheep's own outline and
// goes behind whatever stands in front of it.
//
// That is to catch his eye. Once he is looking there is nothing left to
// find, and only a thin faint line is kept round the thing (`quiet`).
//
// Gold is for something to look at, pale blue for two people to listen to,
// and rose for two who would rather not be heard. Light quality keeps no
// depth, so there the glow is a soft round light and no outline.
import * as T from 'three'
import { over, under } from '../finish.js'
import { unroll } from '../world/unroll.js'

export const most = 6
const tints = {
  look: new T.Vector3(1, 0.78, 0.4),
  listen: new T.Vector3(0.62, 0.84, 1),
  secret: new T.Vector3(1, 0.5, 0.46),
}

const vertex = `
uniform vec4 frame;
varying vec2 tex, spot;
void main(){
  spot=position.xy;
  vec2 p=frame.xy+position.xy*frame.zw;
  tex=.5+.5*p;
  gl_Position=vec4(p,0.,1.);
}`
const fragment = unroll(`
varying vec2 tex, spot;
uniform highp sampler2D depth;
uniform vec2 clipRange, clipTerms, frustum, pixel, body, reach;
uniform vec3 base, up, lean, tint;
uniform vec4 him;
uniform float soil;
uniform float amount, seconds, traced, seed, quiet;
// The surface seen at a point of the picture, from the foot of the thing.
vec3 surface(vec2 p){
  float d=textureLod(depth,p,0.).x;
  float z=clipRange.x/(clipTerms.x+clipTerms.y*d);
  return vec3((p*2.-1.)*frustum,-1.)*z-base;
}
// A full cloak or a wide skirt reaches past the cylinder. The halo must not
// be drawn across it as if the street were showing there.
float hem(vec2 p){
  vec3 q=surface(p);
  float h=dot(q,up), r=length(q-up*h)/body.x;
  return (1.-smoothstep(1.5,1.8,r))*smoothstep(.05,.12,dot(q,lean)-soil)*step(h,body.y);
}
float inside(vec2 p){
  vec3 q=surface(p);
  float h=dot(q,up);
  vec3 side=q-up*h;
  float r=length(side)/body.x;
  // Will may be standing within the cylinder. He is no part of the thing.
  vec3 w=q+base-him.xyz;
  float a=dot(w,up);
  if(him.w>.5 && a<2.05 && length(w-up*a)<.5) return 0.;
  return (1.-smoothstep(.86,1.,r))*smoothstep(.03,.09,dot(q,lean)-soil)*(1.-smoothstep(.96,1.,h/body.y));
}
float grain(float n){return fract(sin(n*12.9898+seed)*43758.5453);}
void main(){
  float breath=.84+.16*sin(seconds*2.1+seed);
  float light=0.;
  if(traced>.5){
    float here=inside(tex), near=0., wide=0.;
    vec2 dir=vec2(1.,0.);
    // Eight ways, at two distances.
    for(int i=0;i<8;i++){
      dir=mat2(.7071,.7071,-.7071,.7071)*dir;
      near+=inside(tex+dir*reach*.36);
      wide+=inside(tex+dir.yx*reach);
    }
    near*=.125; wide*=.125;
    float halo=(1.-here)*(1.-hem(tex))*(.95*smoothstep(0.,.62,near)+.5*smoothstep(0.,.6,wide));
    // Inside, a rim of light, and a very little over the whole.
    light=halo+here*(.3*(1.-smoothstep(.55,1.,near))+.035);
    light=mix(light,(1.-here)*(.8*smoothstep(.02,.5,near)+.3*smoothstep(.0,.5,wide)),quiet);
  }
  float r=dot(spot,spot);
  light+=(1.-traced)*.62*exp(-3.4*r)*smoothstep(1.,.5,r);
  // Motes rise from it and go out.
  for(int i=0;i<5;i++){
    float k=float(i), age=fract(seconds*(.13+.05*grain(k))+grain(k+7.));
    vec2 at=vec2((grain(k+floor(seconds*(.13+.05*grain(k))+grain(k+7.)))*2.-1.)*.62+.06*sin(seconds*1.3+k*2.),-.55+1.35*age);
    vec2 off=(spot-at)*frameScale;
    light+=(1.-quiet)*.85*smoothstep(.0,.2,age)*(1.-smoothstep(.55,1.,age))*exp(-dot(off,off)*2.6);
  }
  light*=amount*mix(breath,1.,quiet);
  gl_FragColor=vec4(tint*light,1.);
}`.replace('frameScale', 'motes').replace('uniform float amount', 'uniform vec2 motes;\nuniform float amount'))

// `ground` gives the height of the ground at a point.
export function glows(ground = null) {
  const blank = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1)
  blank.needsUpdate = true
  const shared = { depth: { value: blank }, clipRange: { value: under.clipRange }, clipTerms: { value: under.clipTerms }, frustum: { value: under.frustum }, seconds: { value: 0 }, traced: { value: 0 }, him: { value: new T.Vector4() } }
  const geometry = new T.PlaneGeometry(2, 2)
  const scene = new T.Scene(), screen = new T.Camera()
  scene.matrixAutoUpdate = false
  const spots = Array.from({ length: most }, (_, i) => {
    const uniforms = {
      ...shared,
      frame: { value: new T.Vector4() }, body: { value: new T.Vector2() }, reach: { value: new T.Vector2() }, motes: { value: new T.Vector2() },
      base: { value: new T.Vector3() }, up: { value: new T.Vector3() }, lean: { value: new T.Vector3() }, soil: { value: 0 }, tint: { value: tints.look }, amount: { value: 0 }, quiet: { value: 0 }, seed: { value: i * 2.4 },
    }
    const mesh = new T.Mesh(geometry, new T.ShaderMaterial({
      uniforms, vertexShader: vertex, fragmentShader: fragment, transparent: true, depthTest: false, depthWrite: false,
      blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcColorFactor,
    }))
    mesh.frustumCulled = false
    mesh.visible = false
    scene.add(mesh)
    return { mesh, uniforms, item: null, amount: 0 }
  })
  const v = new T.Vector3(), size = new T.Vector2()
  let time = 0, alight = 0, will = null
  // items: what glows now, each { key, kind, x, y, z, r, tall, strength, quiet }.
  // A thing that leaves the list fades where it was. `him` is where Will stands.
  function update(dt, items, him = null) {
    will = him
    time += dt
    shared.seconds.value = time
    for (const s of spots) if (s.item && !items.some((q) => q.key === s.item.key)) s.leaving = true
    for (const item of items) {
      let s = spots.find((q) => q.item?.key === item.key)
      if (!s) s = spots.find((q) => !q.item)
      if (!s) continue
      s.item = item
      s.leaving = false
    }
    alight = 0
    for (const s of spots) {
      const want = s.item && !s.leaving ? s.item.strength ?? 1 : 0
      s.amount += (want - s.amount) * (1 - Math.exp(-dt * (want > s.amount ? 3.2 : 6)))
      if (s.leaving && s.amount < 0.01) s.item = null
      if (s.item && s.amount > 0.004) alight++
    }
  }
  function paint(renderer, camera) {
    if (!alight) {
      for (const s of spots) s.mesh.visible = false
      return
    }
    renderer.getDrawingBufferSize(size)
    const traced = !!under.depth
    shared.depth.value = under.depth || blank
    shared.traced.value = Number(traced)
    if (will) shared.him.value.set(...v.copy(will).applyMatrix4(camera.matrixWorldInverse), 1)
    else shared.him.value.w = 0
    let any = false
    for (const s of spots) {
      const m = s.item
      s.mesh.visible = false
      if (!m || s.amount < 0.004) continue
      const half = Math.max(m.tall || 0, m.r), foot = m.y - half - 0.03
      const wide = m.r * (m.tall ? 1.55 : 1.25)
      // The middle and the size of it on the screen, with room for the glow.
      v.set(m.x, m.y, m.z).applyMatrix4(camera.matrixWorldInverse)
      const away = -v.z
      if (away < 0.2) continue
      const px = 1 / (away * under0(camera, 0)), py = 1 / (away * under0(camera, 5))
      const cx = v.x * px, cy = v.y * py
      const spill = Math.min(0.16, 0.035 + 0.22 / away) // of half the height of the picture
      const w = wide * 1.1 * px + spill * (size.y / size.x), h = (half + 0.05) * 1.1 * py + spill
      if (cx - w > 1 || cx + w < -1 || cy - h > 1 || cy + h < -1) continue
      const u = s.uniforms
      u.frame.value.set(cx, cy, w, h)
      u.body.value.set(wide, half * 2 + 0.08)
      u.base.value.set(m.x, foot, m.z).applyMatrix4(camera.matrixWorldInverse)
      u.up.value.set(0, 1, 0).transformDirection(camera.matrixWorldInverse)
      // The ground is no part of it, though it stands higher than the foot of
      // the cylinder, or slopes.
      const land = ground ? ground(m.x, m.z) - foot : 0
      u.soil.value = land > 0 && land < half ? land : 0
      const k = wide * 0.7, a = ground ? (ground(m.x + k, m.z) - ground(m.x - k, m.z)) / (2 * k) : 0, b = ground ? (ground(m.x, m.z + k) - ground(m.x, m.z - k)) / (2 * k) : 0
      if (Math.hypot(a, b) < 0.6) {
        const e = camera.matrixWorldInverse.elements
        u.lean.value.copy(u.up.value).addScaledVector(v.set(e[0], e[1], e[2]), -a).addScaledVector(v.set(e[8], e[9], e[10]), -b)
      } else u.lean.value.copy(u.up.value)
      // The width of the halo: about a fiftieth of the picture close to, less far off.
      const wing = m.quiet ? 0.0075 : spill * 0.36
      u.reach.value.set(wing * (size.y / size.x) * 0.5, wing * 0.5)
      // A mote is a point of light a few pixels across, whatever its frame.
      const dot = 0.0042
      u.motes.value.set((w * size.x) / size.y / dot / 2, h / dot / 2)
      u.tint.value = tints[m.kind] || tints.look
      // Someone who walks between him and the camera would fill it with light.
      u.amount.value = s.amount * (m.quiet ? Number(traced) : T.MathUtils.smoothstep(away, 1.7, 3.4))
      u.quiet.value = Number(!!m.quiet)
      s.mesh.visible = any = true
    }
    if (any) renderer.render(scene, screen)
  }
  const under0 = (camera, i) => 1 / camera.projectionMatrix.elements[i]
  over.add(paint)
  return {
    update,
    // For the checks.
    state: () => spots.filter((s) => s.item).map((s) => ({ key: s.item.key, amount: s.amount })),
    dispose() {
      over.delete(paint)
      for (const s of spots) s.mesh.material.dispose()
      geometry.dispose()
      blank.dispose()
    },
  }
}
