import * as T from 'three'
import { S } from './settings.js'

// Perspective depth is the distance along the view axis. The ray for each
// pixel has its forward component set to one in camera space.
const common = `
varying vec2 tex;
uniform sampler2D picture, depth;
uniform vec2 pixel, clipRange;
float distanceAt(vec2 p){
  float d=textureLod(depth,p,0.).x;
  return clipRange.x/(1.-d*(1.-clipRange.x/clipRange.y));
}
`

// A single small buffer carries light scattered along the line of sight (A)
// and the soft sources of glare (RGB). Reuse the sun's PCF comparison map.
// No second view of the street or floating transparent planes.
const scatter =
  common +
  `
uniform highp sampler2DShadow sunDepth;
uniform mat3 toShadow;
uniform vec3 origin;
uniform float sunPower;

vec3 bright(vec2 offset){
  vec3 c=texture2D(picture,tex+pixel*offset).rgb;
  float y=dot(c,vec3(.24,.68,.08));
  return c*smoothstep(.45,.93,y+.12*max(c.r,c.b));
}
void main(){
  vec3 light=.25*(bright(vec2(1.,1.))+bright(vec2(-1.,1.))+
                  bright(vec2(-1.,-1.))+bright(vec2(1.,-1.)));
  float visibility=0.;
  if(sunPower>.002){
    // Stop at the first solid surface. Stay within the shadow map
    // even when looking at the skyline. A static interleaved pattern breaks
    // up steps without flickering or keeping last frame's silhouettes.
    vec3 ray=toShadow*vec3(tex*2.-1.,1.);
    float stride=min(29.,distanceAt(tex))*(1./16.);
    float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
    vec3 stepRay=ray*stride;
    vec3 p=origin+jitter*stepRay;
    for(int i=0;i<16;i++){
      float edge=max(abs(p.x-.5),abs(p.y-.5));
      visibility+=mix(texture(sunDepth,p),.5,smoothstep(.445,.5,edge));
      p+=stepRay;
    }
    visibility*=1./16.;
  }
  gl_FragColor=vec4(light,visibility);
}`

const shade =
  common +
  `
uniform float focus, weight, sunPower;
uniform float exposure, contrast, saturation, shafts, bloom, mirror, vignette, grainAmount;
uniform sampler2D veil;
uniform vec3 sunColour;
uniform vec3 sunView;
uniform vec2 frustum;
uniform mat3 viewToWorld;
uniform vec3 eye;
uniform float street;

vec2 projected(vec3 p){
  return .5-.5*p.xy/(p.z*frustum);
}
// Trace only damp pavement. If a reflection leaves the picture, keep
// the diffuse sky already painted by the material. No mirror camera.
vec3 paving(vec3 colour,vec3 view,float d,float film){
  vec3 p=view*d;
  vec3 world=eye+viewToWorld*p;
  if(abs(world.y)>.025 || d>26.) return colour;
  vec3 up=vec3(0.,1.,0.)*viewToWorld;
  float glancing=1.-clamp(-dot(normalize(view),up),0.,1.);
  vec2 ripples=.014*vec2(sin(dot(world.xz,vec2(31.,23.))),sin(world.z*54.+.54*sin(28.*world.x)));
  vec3 r=reflect(view,normalize(up+vec3(ripples*(1.-.64*film),0.)));
  float low=0., high=.21;
  for(int j=0;j<10;j++){
    vec3 q=p+r*high;
    vec2 uv=projected(q);
    float edge=max(abs(uv.x-.5),abs(uv.y-.5));
    if(q.z>-.1||edge>.498)break;
    if(distanceAt(uv)<-q.z){
      for(int i=0;i<3;i++){
        float mid=.5*(high+low);
        vec3 hit=p+r*mid;
        if(distanceAt(projected(hit))<-hit.z) high=mid;
        else low=mid;
      }
      q=p+r*high;
      uv=projected(q);
      float gap=abs(distanceAt(uv)+q.z);
      float valid=(1.-smoothstep(.22,1.7+high*.17,gap))*(1.-smoothstep(.42,.5,edge));
      float amount=(.13+.51*glancing*glancing)*film*valid*(1.-smoothstep(15.,26.,d));
      vec2 dy=vec2(0.,pixel.y*1.56);
      vec3 bounce=(texture2D(picture,uv).rgb*2.+texture2D(picture,uv-dy).rgb+texture2D(picture,uv+dy).rgb)*.25;
      return mix(colour,bounce,amount);
    }
    low=high;
    high=high*1.67+.095;
  }
  return colour;
}
// Integrate both directions of the horizon in each slice. On a tilted
// surface the two slopes cancel. Reject foreground silhouettes far away
// from the surface being shaded.
float slice(vec2 dir,float z,float lengthInPixels) {
  vec2 offset=dir*lengthInPixels*pixel;
  vec2 dz=z-vec2(distanceAt(tex+offset),distanceAt(tex-offset));
  float radius=max(.0001,z*lengthInPixels*pixel.y*focus);
  vec2 w=1.-smoothstep(2.2,8.,abs(dz)/radius);
  vec2 s=dz*inversesqrt(dz*dz+radius*radius);
  return clamp(dot(w,s)-.06,0.,1.);
}
void main(){
  float d=distanceAt(tex);
  vec4 sampleColour=texture2D(picture,tex);
  vec3 daylight=sampleColour.rgb;
  vec3 view=vec3((tex*2.-1.)*frustum,-1.);
  if(street>.5 && mirror>.5 && sampleColour.a<.96) daylight=paving(daylight,view,d,1.-sampleColour.a);
  float occlusion=0.;
  if(d<clipRange.y*.97){
    float r=clamp(.26/(d*pixel.y*focus),2.3,13.);
    float angle=fract(dot(floor(gl_FragCoord.xy),vec2(.25,.625)))*.78;
    vec2 a=vec2(cos(angle),sin(angle));
    vec2 b=vec2(-a.y,a.x);
    occlusion=slice(a,d,1.86)+slice(b,d,1.86);
    occlusion+=slice((a+b)*.707,d,r)+slice((b-a)*.707,d,r);
    occlusion+=.65*(slice(a,d,r*1.72)+slice(b,d,r*1.72));
    occlusion=min(.87,occlusion*.205)*(1.-.72*smoothstep(33.,99.,d));
  }

  // Four narrow taps put the shafts in focus. Spread the brightest details
  // over a wider angle to soften backlit roof edges and pool the lamplight.
  vec2 v=vec2(.00265*pixel.x/pixel.y,.00265);
  vec4 light=.25*(texture2D(veil,tex+v)+texture2D(veil,tex-v)+
    texture2D(veil,tex+vec2(v.x,-v.y))+texture2D(veil,tex+vec2(-v.x,v.y)));
  vec2 u=v*4.7;
  vec3 broad=.25*(texture2D(veil,tex+vec2(u.x,0.)).rgb+texture2D(veil,tex-vec2(u.x,0.)).rgb+
    texture2D(veil,tex+vec2(0.,u.y)).rgb+texture2D(veil,tex-vec2(0.,u.y)).rgb);
  daylight*=1.-vec3(.91,.837,.74)*occlusion*weight;
  float facing=max(0.,dot(normalize(view),sunView));
  float phase=.29+2.25*pow(facing,4.)+1.42*pow(facing,22.);
  // Recompute path length here at full resolution. A shoulder in the
  // foreground can never pick up a long shaft from the street behind it.
  float path=min(29.,d)*length(view);
  float falloff=1.-smoothstep(56.,160.,d);
  float extinction=min(.9,path*.0035*sunPower*falloff*shafts);
  daylight*=1.-extinction;
  daylight+=extinction*(vec3(.057,.106,.204)+sunColour*phase*light.a);
  vec3 glare=(.066*light.rgb+.043*broad)*bloom;
  daylight+=glare*(1.-.62*daylight);
  daylight*=exposure;
  // Roll off the top of the curve before display conversion. Leave the
  // pigments in cloth and signs intact and gently pull bright reds in.
  vec3 excess=max(daylight-.765,vec3(0.));
  daylight-=excess*excess/(excess+.53);
  vec3 c=sRGBTransferOETF(vec4(max(daylight,vec3(0.)),1.)).rgb;
  float l=dot(c,vec3(.24,.68,.08));
  c+=vec3(.012,.022,.041)*(1.-smoothstep(.06,.43,l));
  c+=.53*contrast*c*(1.-c)*(c-.40);
  c=max(vec3(0.),mix(vec3(dot(c,vec3(.24,.68,.08))),c,saturation));
  vec2 q=tex-.5;
  c*=1.-min(1.,.39*vignette*dot(q,q)*dot(q,q));
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))-.5;
  c+=vec3(.011,.010,.009)*grain*grainAmount;
  gl_FragColor=vec4(c,1.);
}`

export function finishingPass(renderer, light) {
  let target, small
  const size = new T.Vector2()
  const uniforms = {
    eye: { value: new T.Vector3() },
    viewToWorld: { value: new T.Matrix3() },
    street: { value: 0 },
    picture: { value: null },
    depth: { value: null },
    veil: { value: null },
    sunDepth: { value: null },
    pixel: { value: new T.Vector2() },
    clipRange: { value: new T.Vector2() },
    focus: { value: 1 },
    weight: { value: 1 },
    sunPower: { value: 0 },
    sunColour: { value: light.color },
    toShadow: { value: new T.Matrix3() },
    origin: { value: new T.Vector3() },
    sunView: { value: new T.Vector3() },
    frustum: { value: new T.Vector2() },
    exposure: { value: 1 },
    contrast: { value: 1 },
    saturation: { value: 1 },
    shafts: { value: 1 },
    bloom: { value: 1 },
    mirror: { value: 1 },
    vignette: { value: 1 },
    grainAmount: { value: 1 },
  }
  const geometry = new T.PlaneGeometry(2, 2)
  function makePass(fragmentShader) {
    const pass = new T.Mesh(
      geometry,
      new T.ShaderMaterial({
        uniforms,
        depthTest: false,
        depthWrite: false,
        vertexShader: 'varying vec2 tex; void main(){tex=uv;gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader,
      }),
    )
    pass.frustumCulled = false
    return pass
  }
  const haze = makePass(scatter),
    pass = makePass(shade)
  const screen = new T.Camera()
  const transform = new T.Matrix4()
  const scale = new T.Vector3()
  function release() {
    target?.dispose()
    small?.dispose()
    target = small = null
    uniforms.picture.value = uniforms.depth.value = uniforms.veil.value = null
  }
  return (scene, camera, strength = 1, air = 1, lite = false, street = false) => {
    if (lite || !renderer.shadowMap.enabled) {
      if (target) release()
      renderer.render(scene, camera)
      return
    }
    renderer.getDrawingBufferSize(size)
    const w = size.x,
      h = size.y
    if (!target || target.width !== w || target.height !== h) {
      release()
      target = new T.WebGLRenderTarget(w, h, {
        colorSpace: T.SRGBColorSpace,
        samples: Math.min(4, renderer.capabilities.maxSamples),
        depthTexture: new T.DepthTexture(w, h),
        generateMipmaps: false,
      })
      small = new T.WebGLRenderTarget(Math.ceil(w / 4), Math.ceil(h / 4), {
        depthBuffer: false,
        generateMipmaps: false,
      })
      uniforms.picture.value = target.texture
      uniforms.depth.value = target.depthTexture
      uniforms.veil.value = small.texture
      uniforms.pixel.value.set(1 / w, 1 / h)
    }
    uniforms.clipRange.value.set(camera.near, camera.far)
    const lens = camera.projectionMatrix.elements
    scale.set(1 / lens[0], 1 / lens[5], -1)
    uniforms.frustum.value.set(scale.x, scale.y)
    uniforms.focus.value = 2 * scale.y
    const P = S.picture
    uniforms.weight.value = strength * P.shade
    uniforms.exposure.value = P.exposure
    uniforms.contrast.value = P.contrast
    uniforms.saturation.value = P.saturation
    uniforms.shafts.value = P.shafts
    uniforms.bloom.value = P.bloom
    uniforms.mirror.value = P.reflections ? 1 : 0
    uniforms.vignette.value = P.vignette
    uniforms.grainAmount.value = P.grain
    const reset = renderer.info.autoReset
    try {
      renderer.setRenderTarget(target)
      renderer.render(scene, camera)
      renderer.info.autoReset = false
      const shadow = light.shadow
      // The directional light uses an orthographic camera. This matrix
      // maps camera-space rays directly into shadow texture space.
      transform.multiplyMatrices(shadow.matrix, camera.matrixWorld).scale(scale)
      uniforms.viewToWorld.value.setFromMatrix4(camera.matrixWorld)
      uniforms.eye.value.setFromMatrixPosition(camera.matrixWorld)
      uniforms.street.value = Number(street)
      uniforms.toShadow.value.setFromMatrix4(transform)
      uniforms.origin.value.setFromMatrixPosition(transform)
      uniforms.sunView.value
        .subVectors(light.position, light.target.position)
        .transformDirection(camera.matrixWorldInverse)
      uniforms.sunPower.value = air
      uniforms.sunDepth.value = shadow.map.depthTexture
      renderer.setRenderTarget(small)
      renderer.render(haze, screen)
      renderer.setRenderTarget(null)
      renderer.render(pass, screen)
    } finally {
      renderer.setRenderTarget(null)
      renderer.info.autoReset = reset
    }
  }
}
