// Surface finish shared by every figure. The values follow the Skin & cloth
// settings, so a change in the menu shows on the next frame.
import { InterleavedBuffer, InterleavedBufferAttribute, ShaderChunk, Vector4 } from 'three'
import { S, settings } from '../settings.js'

export const look = Object.fromEntries(Object.entries(S.look).map(([key, value]) => [key, { value }]))
settings.on((key, value) => {
  if (key.startsWith('look.')) look[key.slice(5)].value = value
})
// Material of each piece of a costume, stored with its vertices.
export const kinds = { cloth: 0, velvet: 1, linen: 2, leather: 3, metal: 4, skin: 5, knit: 6 }

// Three rotates its five PCF shadow samples per pixel. In close-up the
// rotation reads as a weave across skin. Keep the same samples at one fixed
// angle on figures only, leaving the scene's 2x2 ordered shadow chunk alone.
const figureShadows = ShaderChunk.shadowmap_pars_fragment
  .replaceAll('0.7854 + 1.5708 * mod( floor( gl_FragCoord.x ) + floor( gl_FragCoord.y ) * 2., 4. )', '0.7854')
  .replaceAll('interleavedGradientNoise( gl_FragCoord.xy )', '0.125')
// How wet a figure is (see wet.js). Everybody is dry but Will, whose
// materials are his own and carry a `damp` of theirs:
//   x  how much water is in the cloth, 0 to 1
//   y  0 if it came from the river, 1 if from the sky
//   z  how much still runs off
//   w  a clock for the runs
// Cloth dries from the shoulders down, for the water sinks to the hems. Rain
// wets it from the shoulders.
const dry = { value: new Vector4() }
export const addDamp = (shader, material) => void (shader.uniforms.damp = material?.damp ?? dry)
export const dampPatterns = `
uniform vec4 damp;
float dampAt(vec3 at){
  if(damp.x<.001) return 0.;
  float up=clamp(at.y/1.7,0.,1.);
  float late=mix(.12+.7*up,.82-.7*up,damp.y)+.3*(clothNoise(at.xy*9.+at.z*7.)-.5);
  return smoothstep(late-.2,late+.12,damp.x*1.2);
}
// Wet cloth lets the light in and gives less of it back.
vec3 dampen(vec3 c,float much,float dark){
  return mix(c,max(vec3(0.),mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.22))*dark,much);
}
`
export function addLook(shader) {
  shader.fragmentShader = shader.fragmentShader.replace('#include <shadowmap_pars_fragment>', figureShadows)
  for (const [key, uniform] of Object.entries(look))
    shader.uniforms['look' + key[0].toUpperCase() + key.slice(1)] = uniform
}
export const lookUniforms = `
uniform float lookSkinTone,lookSkinGlow,lookEyeWhite,lookCatchlight,lookEyesIn;
uniform float lookVelvet,lookLeather,lookMetal,lookWeave,lookCreases,lookHairGloss;
vec3 skinTone(vec3 c){
  // Pull an orange skin toward a paler, pinker one as the strength falls.
  float y=dot(c,vec3(.3,.59,.11));
  return mix(vec3(y)*vec3(1.035,.985,.955),c,lookSkinTone);
}
`

// Light on skin beyond the plain diffuse term, for faces and hands alike.
// Light that enters where the sun strikes comes out a little farther round,
// redder for the distance, so the edge of the shade is warm and soft. A
// thin film of oil gives a second, tighter highlight, and the down on the
// cheek catches the sky at the turn of the face.
export const skinPatterns = `
vec3 skinLight(vec3 albedo,vec3 n,vec3 v,vec3 l,vec3 sun,vec3 open,vec3 ambient,float oil){
  float ndl=dot(n,l), nv=clamp(dot(n,v),0.,1.);
  const vec3 w=vec3(.32,.15,.09);
  vec3 wrap=clamp((ndl+w)/(1.+w),0.,1.);
  vec3 spread=max(vec3(0.),pow(wrap,vec3(1.5))-max(ndl,0.));
  vec3 c=albedo*RECIPROCAL_PI*mix(sun,open,.4)*spread;
  vec3 h=normalize(l+v);
  float f=.04+.96*pow(1.-clamp(dot(v,h),0.,1.),5.);
  c+=sun*max(0.,ndl)*oil*f*(1.9*pow(max(0.,dot(n,h)),46.));
  float down=pow(1.-nv,3.);
  c+=ambient*down*vec3(.62,.55,.52);
  // The sky lies on the brow, the bridge of the nose and the cheekbones.
  float sky=max(0.,dot(reflect(-v,n),viewMatrix[1].xyz));
  c+=ambient*oil*(.12+.8*down)*smoothstep(.25,.95,sky)*.5;
  return c;
}
`

// Where on the body each vertex of a costume lies, for the cloth shader:
// x the wear of the whole outfit, y soil at hems, cuffs, collars and knees,
// z cloth gathered at a joint, w the knuckles of a bare hand. Measured once
// in the binding pose from the skeleton, so any costume that shares the
// rig gets it, including one sewn or swapped after the figure was built.
const ramp = (x, a, b) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const bell = (t) => Math.exp(-t * t)
const woven = (k) => k === kinds.cloth || k === kinds.velvet || k === kinds.linen || k === kinds.knit
// The renderer uploads a mesh's buffers before it calls the material's
// hook, and binds what it found. A buffer added in the hook is uploaded on
// the next frame, when a second view of it makes the renderer bind again.
// A street figure measures itself earlier, in its level-of-detail update,
// and needs no second view.
export function fitWear(mesh, early = false) {
  const geometry = mesh.geometry
  const { position, worn } = geometry.attributes
  if (worn?.count === position.count) {
    if (worn.late) geometry.setAttribute('worn', new InterleavedBufferAttribute(worn.data, 4, 0))
    return
  }
  if (!mesh.isSkinnedMesh) return
  const attribute = new InterleavedBufferAttribute(new InterleavedBuffer(wearOf(geometry, mesh), 4), 4, 0)
  attribute.late = !early
  geometry.setAttribute('worn', attribute)
}
function wearOf(geometry, mesh) {
  const { position, surface, skinIndex } = geometry.attributes
  const n = position.count
  const out = new Float32Array(4 * n)
  const wear = mesh.parent?.userData.worn ?? 0
  const skeleton = mesh.skeleton
  if (!surface || !skinIndex || !skeleton) {
    for (let i = 0; i < n; i++) out[4 * i] = wear
    return out
  }
  // The rest frame of every bone in the mesh's own space. A figure may be
  // bound where it stands while its bones' inverses were taken at the
  // origin, so try both readings and keep the one that puts each vertex
  // near its own bone.
  const e = (m) => m.elements
  const bound = skeleton.boneInverses.map((inverse) => inverse.clone().multiply(mesh.bindMatrix))
  const spread = (list) => {
    let sum = 0
    for (let i = 0; i < n; i += 7) {
      const m = e(list[skinIndex.getX(i)])
      const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
      sum += Math.hypot(m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14])
    }
    return sum
  }
  const frames = spread(bound) <= spread(skeleton.boneInverses) ? bound : skeleton.boneInverses
  const local = new Float32Array(3 * n)
  const low = new Map(),
    high = new Map()
  for (let i = 0; i < n; i++) {
    const m = e(frames[skinIndex.getX(i)])
    const x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i)
    local[3 * i] = m[0] * x + m[4] * y + m[8] * z + m[12]
    local[3 * i + 1] = m[1] * x + m[5] * y + m[9] * z + m[13]
    local[3 * i + 2] = m[2] * x + m[6] * y + m[10] * z + m[14]
    const kind = Math.round(surface.getX(i))
    if (!woven(kind) && kind !== kinds.leather) continue
    const key = skinIndex.getX(i) * 8 + kind
    if (!(low.get(key) <= local[3 * i + 1])) low.set(key, local[3 * i + 1])
    if (!(high.get(key) >= local[3 * i + 1])) high.set(key, local[3 * i + 1])
  }
  for (let i = 0; i < n; i++) {
    const bone = skinIndex.getX(i),
      name = skeleton.bones[bone]?.name
    const kind = Math.round(surface.getX(i))
    const x = local[3 * i],
      y = local[3 * i + 1],
      z = local[3 * i + 2]
    const key = bone * 8 + kind
    const above = y - (low.get(key) ?? y)
    let soil = 0,
      gather = 0,
      knuckle = 0
    if (woven(kind) || kind === kinds.leather) {
      if (name === 'Skirt') soil = 1 - ramp(above, 0, 0.14)
      else if (name === 'Doublet') {
        soil = 0.55 * (1 - ramp(above, 0, 0.04))
        // A linen collar greys where it rubs the neck.
        if (kind === kinds.linen) soil = Math.max(soil, 0.8 * (1 - ramp((high.get(key) ?? y) - y, 0, 0.025)))
        gather = 0.29 * bell((y - 0.03) / 0.035)
      } else if (name === 'Elbow') {
        soil = 0.8 * (1 - ramp(above, 0, 0.035))
        gather = 0.07 + bell(y / 0.049) * (0.12 + 0.44 * ramp(z, -0.03, 0.028)) + 0.27 * (1 - ramp(above, 0, 0.05))
      } else if (name === 'Shoulder') {
        gather = (0.19 + 0.44 * ramp(z, -0.03, 0.028)) * bell((y + 0.309) / 0.049) + 0.31 * bell((y + 0.02) / 0.03)
      } else if (name === 'Thigh') {
        soil = 0.5 * (1 - ramp(above, 0, 0.03)) + 0.4 * bell((y + 0.42) / 0.06) * ramp(z, 0, 0.03)
        gather = kind === kinds.knit || kind === kinds.leather
          ? (0.04 + 0.4 * ramp(-z, -0.01, 0.049)) * bell((above - 0.046) / 0.05)
          : 0.36 * (1 - ramp(above, 0, 0.06)) + 0.16 * bell((y + 0.05) / 0.04)
      } else if (name === 'Knee') {
        // The hose stretches smooth across the kneecap. Wrinkles
        // collect behind it and in the slack just above the shoe.
        soil = 0.8 * bell((y + 0.02) / 0.05) * ramp(z, 0, 0.03)
        gather = 0.04 + 0.4 * ramp(-z, -0.01, 0.049) * bell(y / 0.05) + 0.5 * (1 - ramp(above, 0, 0.078))
      }
    } else if (kind === kinds.skin) {
      if (name === 'Wrist') knuckle = bell((y + 0.088) / 0.008) * ramp(x * Math.sign(position.getX(i) || 1), -0.005, 0.012)
      else if (name === 'Finger') knuckle = 0.8 * bell(y / 0.008)
      else if (name === 'Fingertip') knuckle = 0.6 * bell(y / 0.006)
    }
    out[4 * i] = wear
    out[4 * i + 1] = Math.min(1, soil)
    out[4 * i + 2] = Math.min(1, gather)
    out[4 * i + 3] = knuckle
  }
  return out
}

// Weaves in metres of cloth. Each returns the height of the threads and a
// change of tone. The weave is drawn coarser than real yarn so it reads at
// speaking distance. `mid` fades the weave and `fine` the nap and pores
// before they shrink below a few pixels, `coarse` the slubs, wrinkles and
// heathering, so nothing shimmers at a distance.
//
// Cloth at a bending joint. The two bones a vertex names in its skin indices
// carry it to two places, and from those the shader finds how far the joint
// is bent, how far along the limb the vertex lies from it, and how far
// toward the inside of the bend. The third index marks the cloth that folds
// (`foldsAt` in players.js). It carries no weight, and neither does the
// second where one bone alone moves the piece.
export const jointFold = `
vBend=vec3(0.,1.,0.);
#ifdef USE_SKINNING
if(skinIndex.z>.5&&skinWeight.z==0.){
  vec3 ya=normalize(boneMatX[1].xyz),yb=normalize(boneMatY[1].xyz);
  float c=clamp(dot(ya,yb),-1.,1.);
  if(c<.996){
    float s=sqrt(1.-c*c),k=2.*(1.-c);
    vec3 e=(yb-c*ya)/s;
    vec4 held=bindMatrix*vec4(position,1.);
    vec3 d=((boneMatY-boneMatX)*held).xyz/length(boneMatX[1].xyz);
    float de=dot(d,e),dy=dot(d,ya);
    float h=(s*de-(1.-c)*dy)/k,w=(-s*dy-(1.-c)*de)/k;
    vBend=vec3(smoothstep(.12,.8,acos(c))*(1.-smoothstep(.05,.098,abs(h))),clamp(h,-.4,.4),clamp(-w*clamp(h/.01,-1.,1.),-.2,.2));
  }
}
#endif
`
export const clothPatterns = `
float clothHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float clothNoise(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(clothHash(i),clothHash(i+vec2(1.,0.)),f.x),mix(clothHash(i+vec2(0.,1.)),clothHash(i+1.),f.x),f.y);
}
vec2 clothWeave(vec2 p,float kind,float fine,float mid,float coarse){
  vec2 r=vec2(0.);
  if(kind<.5){
    // Wool: a twill all but lost under a soft, uneven nap, with heathered
    // yarn. Fulled broadcloth and felt show no regular thread.
    float twill=.65*sin((p.x+p.y)*900.+.8*sin(p.y*1800.))+.35*sin(p.x*1800.)*sin(p.y*1800.);
    float bare=smoothstep(.35,.8,clothNoise(p*vec2(31.,23.)));
    float nap=clothNoise(p*vec2(520.,330.))+.6*clothNoise(p*vec2(1100.,900.)+4.)-.8;
    float heather=clothNoise(p*vec2(210.,60.)+8.)-.5;
    r.x=mid*(.1+.28*bare)*twill+(.7*mid+.5*fine)*nap;
    r.y=mid*.025*bare*twill+mid*.1*nap+(.6*mid+.4*coarse)*.13*heather;
  } else if(kind<1.5){
    // Velvet: a short pile, crushed in patches that take the light.
    float pile=clothNoise(p*1200.)-.5;
    r.x=fine*.5*pile;
    r.y=fine*.06*pile+coarse*.16*(clothNoise(p*vec2(26.,38.))-.5);
  } else if(kind<2.5){
    // Linen: a plain weave with thick slubs along both threads.
    float plain=sin(p.x*1500.)*sin(p.y*1500.);
    float slub=smoothstep(.6,.95,clothNoise(vec2(p.x*230.,p.y*14.)))
      +smoothstep(.64,.95,clothNoise(vec2(p.x*14.,p.y*230.)+7.));
    r.x=mid*(.6*plain+.9*slub);
    r.y=mid*.07*plain+(.5*mid+.5*coarse)*.1*slub;
  } else if(kind<3.5){
    // Leather: pores and a grain of small creases.
    float grain=clothNoise(p*900.)+.5*clothNoise(p*2200.)-.75;
    float crease=clothNoise(vec2(p.x*55.,p.y*190.))-.5;
    r.x=fine*.8*grain+coarse*.9*crease;
    r.y=fine*.08*grain+coarse*.09*crease;
  } else if(kind>5.5){
    // Knitted hose: columns of interlocking loops.
    vec2 q=p*vec2(260.,330.);
    float u=fract(q.x)-.5;
    float loop=sin(3.14159*fract(q.y+.9*abs(u)))*(1.-2.*abs(u));
    r.x=mid*(loop-.3);
    r.y=mid*.12*(loop-.3)+coarse*.05*(clothNoise(p*60.)-.5);
  }
  return r;
}
// Bend the shading normal over a small height field, from its screen
// derivatives. Called outside any branch.
vec3 clothBump(vec3 position,vec3 n,float h,float facing){
  vec3 dx=dFdx(position),dy=dFdy(position);
  vec3 r1=cross(dy,n),r2=cross(n,dx);
  float det=dot(dx,r1)*facing;
  if(abs(det)<1e-12) return n;
  vec3 grad=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);
  return normalize(abs(det)*n-grad);
}
`
