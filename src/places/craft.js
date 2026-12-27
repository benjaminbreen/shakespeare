import * as T from 'three'
import { Frame as Timber, texture, mul } from '../rose/fabric.js'
import { rng } from '../motion.js'
import { glassMap } from './glazing.js'
import { wind, breeze, indoors, gustGLSL, wakeGLSL, wakeUniforms } from '../world/air.js'
import { oakMaterial, cutBoards } from './oak.js'
import { skins, layers, reliefs, skinned, join, rough, photographed } from './skins.js'
import { mountFittings } from '../things/fittings.js'
import { shadeMaterial } from './underfoot.js'
import { flameMaterial } from './wicks.js'
import { stroke, pigment, wave, octaves } from './paint/brush.js'
import { finishBuild } from '../world/build.js'
import { pack } from '../world/pack.js'
import { swatch, photograph, photographLayers, flats } from '../world/photographs.js'
export { wind, breeze, indoors }
export { mul, texture } from '../rose/fabric.js'
export { wallWeather, roofWeather, candle } from './skins.js'

// Swatches are seamless at the scale of a course, a board or a length of cloth.
// The lighting pass adds wear at the foot of the wall in world coordinates.
const { cos, sin, PI, abs, max, min, sqrt, floor } = Math
export const glow = { value: 0 },
  wet = { value: 0 },
  // Counts the frames finished with lit street windows. A district reads
  // it to know when to lay window light on the ground again.
  casements = { count: 0 },
  // The height of the ground under a wall, by distance north, so the wear
  // at its foot follows a hillside. Texel i is x = -512 + i / 2. A place
  // with sloping ground replaces the flat default and restores it on leaving.
  lie = { value: new T.DataTexture(new Float32Array(1), 1, 1, T.RedFormat, T.FloatType) }
lie.value.needsUpdate = true
// The cut-out sprigs of sprigs.js, for climbers, the alehouse bush and pot
// herbs. A sprig is held at the top of its tile, of which the sheet has two
// rows, and moves more the farther it is from there. It throws its own shape
// as a shadow.
function ivy() {
  const map = photograph('painted-sprigs.webp', { colour: true, flat: '#00000000', anisotropy: 4 })
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  const m = new T.MeshLambertMaterial({ map, vertexColors: true, side: T.DoubleSide, alphaTest: 0.4 })
  const depth = m.windShadow = new T.MeshDepthMaterial({
    depthPacking: T.RGBADepthPacking, map, alphaTest: m.alphaTest, side: T.DoubleSide,
  })
  m.addEventListener('dispose', () => depth.dispose())
  const sway = (s) => {
    Object.assign(s.uniforms, { wind, breeze, wet })
    s.vertexShader = gustGLSL + 'uniform float wind,wet;\n' + s.vertexShader.replace(
      '#include <begin_vertex>', `#include <begin_vertex>
        float free=1.-fract(uv.y*2.);
        vec3 p=(modelMatrix*vec4(position,1.)).xyz;
        float gust=streetGust(wind,p.xz);
        float flutter=sin(4.6*wind+5.4*p.y-3.7*dot(p.xz,downwind));
        float flex=(.004+.034*gust)*(1.-.42*wet)*free;
        vec2 shift=downwind*(.58+.49*flutter);
        transformed+=flex*(vec3(shift.x,.52*flutter,shift.y)*mat3(modelMatrix));`)
  }
  depth.onBeforeCompile = sway
  m.onBeforeCompile = (s) => {
    sway(s)
    s.fragmentShader = s.fragmentShader
      // A leaf seen from behind is lit by the normal it was given.
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
        normal*=faceDirection;nonPerturbedNormal=normal;`)
      // Small leaves would thin out in the smaller copies of the sheet.
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec2 texel=vMapUv*vec2(2048.,1024.);
        diffuseColor.a*=1.+.16*max(0.,log2(max(dot(dFdx(texel),dFdx(texel)),dot(dFdy(texel),dFdy(texel)))));`)
  }
  return m
}

// Each fallen leaf has one pivot, even when folded from several faces.
// A gust lifts the driest leaves first. Wet leaves cling to the paving.
function scatter() {
  const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { wind, breeze, wet }, wakeUniforms)
    s.vertexShader = gustGLSL + wakeGLSL + 'uniform float wind,wet;\n' + s.vertexShader.replace(
      '#include <begin_vertex>', `#include <begin_vertex>
        vec2 pivot=uv;
        vec3 at=(modelMatrix*vec4(pivot.x,0.,pivot.y,1.)).xyz;
        vec3 delta=cameraPosition-at;
        float d2=dot(delta,delta);
        if(d2<38.*38.){
          float pick=fract(sin(dot(pivot,vec2(12.9898,78.233)))*43758.5453);
          float gust=streetGust(wind-pick,at.xz);
          float loose=(1.-.82*wet)*smoothstep(.42,.95,pick)*(1.-smoothstep(784.,1444.,d2));
          vec2 foot=draught(at);
          float sway=sin(wind*5.+pivot.y);
          float lift=gust*(.56+.44*sway)*loose;
          vec2 drift=lift*(downwind+.18*sway*vec2(-.43,.90))+.45*foot*loose;
          transformed+=vec3(drift.x,0.,drift.y)*mat3(modelMatrix);
          transformed.y+=(lift+.74*length(foot)*loose)*(.19+.1*sin(wind*8.+pivot.x)+.81*(position.x-pivot.x));
        }`)
  }
  return m
}

function noiseMap() {
  const n = 256
  const r = rng(435 + 'noise'.charCodeAt(1) * 7 + 5 * 31)
  const tone = wave(r, n, [
    [3, 23],
    [8, 18],
    [20, 14],
    [55, 13],
    [112, 9],
  ])
  const data = new Uint8Array(n * n * 4)
  for (let y = 0, i = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const k = tone(x, y) * 2.2 + (r() - 0.5) * 14
      data[i++] = max(0, min(255, Math.round(142 + k * 1.04)))
      data[i++] = max(0, min(255, Math.round(142 + k)))
      data[i++] = max(0, min(255, Math.round(142 + k * 0.87)))
      data[i++] = 255
    }
  }
  const map = new T.DataTexture(data, n, n, T.RGBAFormat, T.UnsignedByteType)
  map.colorSpace = T.NoColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.flipY = true
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.anisotropy = 1
  map.needsUpdate = true
  return map
}

function surface(key) {
  if (key === 'glass') return glassMap()
  if (key === 'noise') return noiseMap()
  // Only cloth, lattice and the flecks that weather everything are painted as
  // the game opens. Shingles and thatch are too, but beforehand
  // (paint/swatches.js), and the rest are photographs.
  const n = 256
  const r = rng(435 + key.charCodeAt(1) * 7 + key.length * 31)
  const pick = (arr) => arr[floor(r() * arr.length)]
  return texture(n, n, (g) => {
    const tone = wave(r, n, octaves)
    g.fillStyle = '#e7e1d4'
    g.fillRect(0, 0, n, n)
    if (key === 'lattice') {
      // An unglazed light: a lattice of riven laths, set diagonally, over
      // the dark of the room. The gaps carry no colour so a lit room can
      // show through them (see the casement shader below).
      g.fillStyle = '#000000'
      g.fillRect(0, 0, n, n)
      const step = n / 8
      for (const dir of [-1, 1])
        for (let k = -9; k <= 17; k++) {
          const x = k * step
          g.strokeStyle = pick(['#857a68', '#8f8370', '#7a705f'])
          g.lineWidth = step * 0.34
          g.beginPath()
          g.moveTo(x, 0)
          g.lineTo(x + dir * n, n)
          g.stroke()
        }
      pigment(g, n, (x, y) => tone(x, y) * 0.6 + (r() - 0.5) * 18)
    } else
      pigment(
        g,
        n,
        (x, y) => 11 * cos(x * 2.1) + 8 * sin(y * 1.076) + 14 * (r() - 0.5) + 10 * sin((x + y) * 0.54),
      )
  })
}
// The timber of a house frame, shared by every district and by the far
// versions of the houses. Most oak was left bare and weathered silver
// grey; newer or better-kept work is honey or warm brown; a good share of
// frames were limewashed over with the panels; tar or pitch is for a few,
// more of them by the water. t is one uniform draw in [0, 1), so a caller
// keeps its own random sequence. Returns the kind and a colour; a limed
// frame takes the colour of its wall. See Surfaces.md for the basis.
const grain = {
  grey: [0x9a9284, 0x8b8476, 0xa59c8b, 0x817a6e, 0x958a78, 0xaaa193],
  brown: [0xb48a5c, 0xa67c50, 0x946c48, 0x86643f, 0xc0965f],
  tar: [0x3d342c, 0x352e28, 0x433a31],
}
const share = {
  city: [0.41, 0.24, 0.27, 0.08],
  water: [0.37, 0.17, 0.24, 0.22],
  country: [0.46, 0.21, 0.29, 0.04],
}
export function timber(t, place = 'city', wall = 0xf0dcb8) {
  const w = share[place] || share.city
  let i = 0
  while (i < 3 && t >= w[i]) t -= w[i++]
  const u = min(0.999, t / w[i])
  const kind = ['grey', 'brown', 'limed', 'tar'][i]
  // The wood texture is darker than the plaster one; lift the wash to match.
  if (kind === 'limed') return { kind, colour: new T.Color(wall).multiplyScalar(1.06 - 0.08 * u).getHex() }
  const list = grain[kind]
  return { kind, colour: list[floor(u * list.length)] }
}

// One street surface for every district: Bankside's lane (lane.js), the
// City's ground (land.js) and the plain paving sheets (the cobble stock).
// Each passes its own stones and how much dirt a spot gathers (wall feet,
// a kennel, a stall), and gets back the colour and how much mire lies
// there, which the caller may use for puddles. crown is the relief height
// of a stone, 1 on its top and 0 in the joint. The noise texture is the
// stock one, which sits about 0.56 with a narrow spread.
// Bare trodden earth, under the City's houses and along its unpaved lanes.
export const BARE = 0x8d7b62
export const muck = `
float hum(sampler2D n,vec2 q){return (texture2D(n,q).r-.557)*3.6;}
vec3 muck(vec2 p,vec3 stones,float crown,float dirt,sampler2D n,out float mire){
  float broad=hum(n,p*.043),blot=hum(n,p*.17+.31),fine=hum(n,p*1.13+.6),fleck=hum(n,p*3.7+.17);
  // Silt fills the joints first, then whole stones where more gathers.
  float load=clamp(.3+1.3*dirt+.45*broad+.35*blot,0.,1.5);
  float cover=smoothstep(.35,.8,load+.45*(1.-crown)+.2*fine-.25);
  mire=cover*load;
  // Colours are linear. Dried mud is a dun brown, about #89785f, a little
  // darker than the stones; where more gathers it stays wet and dark.
  vec3 silt=mix(vec3(.27,.19,.105),vec3(.105,.07,.036),clamp(.15+.3*fine+.75*dirt,0.,1.))*(.92+.16*blot);
  // Patches of dark flint, pale scuffed crowns and moss in sheltered joints.
  // Use the same samples as the mud, so the colour follows the wear.
  float joint=1.-crown;
  vec3 c=mix(stones*(.97+broad*vec3(.21,.14,.035)+.11*blot),silt,cover*.85);
  float moss=smoothstep(.18,.56,blot-.38*broad+.19*fine+.15*dirt);
  c*=1.-joint*(vec3(.17,.15,.16)+moss*vec3(.32,.19,.35));
  c+=vec3(.066,.062,.054)*crown*(1.-cover)*smoothstep(.25,.56,fine+.27*fleck);
  // Trodden straw and dung where carts stand and beasts wait.
  float muckheap=smoothstep(.55,1.1,dirt+.5*blot);
  float straw=smoothstep(.36,.48,fleck)*muckheap;
  float dung=smoothstep(.4,.52,-fleck+.15*fine)*muckheap;
  c=mix(c,vec3(.48,.35,.14)*(.85+.3*fine),straw*.75);
  c=mix(c,vec3(.069,.044,.02),dung*.7);
  return c;
}
// Where a lane was never well paved, or its stones have sunk: rammed gravel
// and dun earth, with small pebbles, damp dark hollows, and trodden straw.
// soil is the earth's own colour there. sunken() says how far the stones are
// lost in it, the tallest last.
vec3 gravel(vec2 p,vec3 soil,sampler2D n){
  // Turned against each other, so that no repeat of the noise shows.
  float broad=hum(n,p*.11+.2),grit=hum(n,mat2(.8,.6,-.6,.8)*p*1.13+.13),fleck=hum(n,mat2(.33,-.94,.94,.33)*p*1.71+.61);
  vec3 c=soil*(1.+.3*broad+.2*grit);
  // Small stones, thick in one place and few in another.
  c=mix(c,vec3(.33,.29,.23)*(.8+.4*grit),.42*smoothstep(.36,.62,fleck+.75*hum(n,mat2(.6,-.8,.8,.6)*p*.29)));
  c*=1.-.45*smoothstep(.2,.42,-fleck)-.3*smoothstep(.1,.45,-broad+.3*grit);
  return mix(c,vec3(.44,.33,.14),.55*smoothstep(.34,.44,.6*grit-.55*fleck)*smoothstep(-.1,.3,broad));
}
float sunken(vec2 p,float crown,float poor,sampler2D n){
  if(poor<=0.) return 0.;
  float patchy=hum(n,p*.13+.5),near=hum(n,p*.47+.23);
  return smoothstep(-.12,.3,1.55*poor-.72+.95*patchy+.4*near-.62*(crown-.5));
}
`

// The photograph of paving covers less than two paces of street, and laid
// edge to edge its repeat showed as a grid across every open place. A street
// was never one piece of work: each householder paved before his own door,
// and it was taken up and mended a patch at a time. So the ground is cut into
// layings a few paces across. Each is turned its own way, of its own size of
// stone and its own colour, from flint grey to buff rag. Where two meet the
// taller stones stand over the other's joints, so none is cut in half.
// Needs hum() from muck. p is the ground in metres and st the place in the
// photograph; crown comes back turned with its stones.
export const laid = `
void laying(sampler2D pave,sampler2D relief,float i,vec2 st,vec2 dx,vec2 dy,out vec3 stones,out vec3 crown){
  float a=.5*sin(i*2.39)+1.5708*step(.2,sin(i*4.71)),size=.86+.34*fract(i*.618);
  mat2 m=size*mat2(cos(a),-sin(a),sin(a),cos(a));
  vec2 at=m*st+fract(i*vec2(.3719,.7331));
  stones=textureGrad(pave,at,m*dx,m*dy).rgb;
  crown=textureGrad(relief,at,m*dx,m*dy).rgb;
  crown.rg=.5+.5*((crown.rg*2.-1.)*m)/size;
  stones*=mix(vec3(.79,.83,.89),vec3(1.13,1.05,.93),fract(i*.3819));
}
void laid(sampler2D pave,sampler2D relief,sampler2D n,vec2 p,vec2 st,out vec3 stones,out vec3 crown){
  float level=40.+2.6*hum(n,vec2(.8*p.x-.6*p.y,.6*p.x+.8*p.y)*.029)+1.5*hum(n,vec2(.28*p.x+.96*p.y,-.96*p.x+.28*p.y)*.071+.4);
  float i=floor(level),f=level-i;
  vec2 dx=dFdx(st),dy=dFdy(st);
  // Away from an edge there is one laying to read.
  if(f<.32) laying(pave,relief,i,st,dx,dy,stones,crown);
  else if(f>.68) laying(pave,relief,i+1.,st,dx,dy,stones,crown);
  else {
    vec3 other,high;
    laying(pave,relief,i,st,dx,dy,stones,crown);
    laying(pave,relief,i+1.,st,dx,dy,other,high);
    float k=smoothstep(.44,.56,f+.2*(high.b-crown.b));
    stones=mix(stones,other,k);
    crown=mix(crown,high,k);
  }
}
`

// What lies in still water where the picture has nothing to show in it
// (finish.js): the haze low down, the sky overhead, and less of either
// between tall houses. `open` is the share of the sky seen from here.
export const waterLight = `
vec3 waterLight(vec3 way,float open){
  vec3 low=vec3(.3,.34,.38),high=vec3(.3,.42,.55);
  #ifdef USE_FOG
    low=fogColor;
  #endif
  #if NUM_HEMI_LIGHTS > 0
    high=hemisphereLights[0].skyColor*.3183;
  #endif
  return mix(low,high,smoothstep(.05,.8,way.y))*(.16+.84*smoothstep(.15,.9,open+.45*way.y));
}
`

function layRelief(s, key) {
  const { deep, mean, rise } = photographed[key]
  s.fragmentShader = 'uniform float closely;\n' + s.fragmentShader
  s.fragmentShader = s.fragmentShader
    .replace('#include <map_fragment>', `#include <map_fragment>
       vec3 laid=texture2D(normalMap,vNormalMapUv).rgb;
       if(closely>0.){
         vec2 finer=vMapUv*vec2(4.37,5.71)+.31;
         vec3 mean=textureLod(map,vMapUv,7.).rgb, more=texture2D(normalMap,finer).rgb;
         diffuseColor.rgb*=mix(vec3(1.),clamp(texture2D(map,finer).rgb/max(mean,.02),.45,1.7),.62*closely);
         laid.rg+=(more.rg-.5)*.7*closely;
         laid.b*=mix(1.,more.b,.5*closely);
       }
       diffuseColor.rgb*=1.+${deep.toFixed(3)}*(laid.b-${mean.toFixed(3)});`)
    .replace('#include <specularmap_fragment>', `#include <specularmap_fragment>
       specularStrength*=.2+.8*laid.b;`)
    .replace('#include <normal_fragment_maps>', `normal=normalize(tbn*vec3((laid.rg*2.-1.)*${rise.toFixed(3)},1.));`)
}
function showRelief(m, key) {
  m.onBeforeCompile = (s) => layRelief(s, key)
  m.customProgramCacheKey = () => 'photograph-' + key
}
let shelf
export function stocks() {
  return shelf || finishBuild(prepareStocks())
}

// Drawing the swatches takes a third of a second, so the game asks for them
// a few at a time as it opens (game/slices.js).
export function* prepareStocks() {
  if (shelf) return shelf
  const mats = {}
  const noise = surface('noise')
  noise.colorSpace = T.NoColorSpace
  // Soft blots need no sharpening at a glancing angle, and the ground reads
  // this a dozen times at every point.
  noise.anisotropy = 1
  yield
  // The swatches that repeat, one on another, and the reliefs of the first four.
  const file = (key) => (photographed[key] ? 'photo-' : 'painted-') + key
  mats.swatches = photographLayers(layers.map((key) => [file(key) + '.webp', flats[key]]), { colour: true })
  mats.reliefs = photographLayers(reliefs.map((key) => [file(key) + '-relief.webp', '#8080ff']))
  const wood = swatch('wood')
  const glass = surface('glass')
  yield
  const cloth = surface('cloth')
  yield
  const lattice = surface('lattice')
  yield
  const shared = {
    hours: glow, waterFilm: wet, lie, powder: { value: noise }, swatches: { value: mats.swatches }, reliefs: { value: mats.reliefs },
    glassMap: { value: glass }, clothMap: { value: cloth }, latticeMap: { value: lattice },
  }
  for (const [key, k] of Object.entries(skins)) mats[key] = skinned(shared, wood.map, wood.relief, k)
  mats.walls = skinned(shared, wood.map, wood.relief)
  // For what paints with one of these pictures in a shader of its own.
  mats.pictures = { glass, cloth, wood: wood.map }
  for (const key of ['earth', 'cobble']) {
    const { map, relief } = swatch(key), { shine, gloss } = photographed[key]
    mats[key] = new T.MeshPhongMaterial({
      map, normalMap: relief, side: T.DoubleSide, vertexColors: true, shininess: shine, specular: gloss,
    })
    showRelief(mats[key], key)
  }
  mats.relief = mats.cobble.normalMap
  mats.floor = mats.earth
  mats.ivy = ivy()
  mats.scatter = scatter()
  mats.flame = flameMaterial()
  mats.contactShade = shadeMaterial()
  yield
  mats.oak = oakMaterial()
  // Plain paving sheets (Paul's hill, courtyards) share the street muck.
  const cobble = mats.cobble
  cobble.specular.set(0x8a7b66)
  cobble.shininess = 26
  cobble.customProgramCacheKey = () => 'cobble-street-7'
  cobble.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { powder: { value: noise }, waterFilm: wet, soilMap: { value: mats.earth.map }, bare: { value: new T.Color(BARE) } })
    s.vertexShader =
      'attribute vec4 verge;\nvarying vec4 vVerge;\nvarying vec3 mortar;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvVerge=verge;\nmortar=(modelMatrix*vec4(position,1.)).xyz;')
    s.fragmentShader =
      'uniform sampler2D powder,soilMap; uniform float waterFilm; uniform vec3 bare; varying vec3 mortar; varying vec4 vVerge;\nfloat pool,buried,relief;\n' +
      muck + laid + rough +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `// Slow bends in the courses hide the repeat on a broad courtyard.
       vec2 yard=mortar.xz;
       float hollow=hum(powder,yard*.07+.4);
       vec2 st=vMapUv+.018*sin(yard.yx*1.47)+.012*vec2(hollow,hum(powder,yard*.24));
       vec3 crown,stones;
       laid(map,normalMap,powder,yard,st,stones,crown);
       // Every paved way is laid to a kennel: one down the middle, or one
       // before the houses on each side of a broad street.
       float bed=0.,worn=0.,poor=0.;
       // A sheet with no verge of its own reads as (0,0,0,1): test the width.
       float alone=vVerge.w;
       // How ill kept the way is comes packed with it, in eighths (city.js),
       // or alone, for a sheet with no kennel (south/walk.js).
       bool edged=vVerge.y!=0.;
       if(vVerge.w>1.5){
         float level=floor(vVerge.w*.25);
         alone=vVerge.w-4.*level-2.;
         poor=vVerge.y>0.?level*.125*smoothstep(.1,1.1,vVerge.z):(vVerge.w-2.)*.03125;
       }
       if(vVerge.y>0.&&alone>0.){
         float ebb=hum(powder,yard*.19+.7);
         float off=vVerge.x+.09*ebb+.03*hollow;
         float broadway=step(4.2,vVerge.y);
         float line=abs(abs(off)-broadway*(vVerge.y-1.45))/(vVerge.y<2.15?.2:.29);
         bed=alone*exp(-line*line);
         float wheel=abs(off)-.74;
         worn=alone*exp(-wheel*wheel*22.);
       }
       float mire;
       float dirt=.3*poor+.28*smoothstep(.05,.52,hollow)+.62*smoothstep(.3,1.,bed)+.1*worn;
       vec3 street=muck(yard,stones,crown.b,dirt,powder,mire)*(1.-.12*worn);
       diffuseColor.rgb*=street;
       // Out in the open the paving has no kerb. Its last stones are lost in
       // the earth, the joints first and the crowns last.
       buried=0.;
       if(edged||poor>0.){
         float near=hum(powder,yard*.21),fine=hum(powder,yard*.9+.2);
         if(edged) buried=smoothstep(.0,.42,1.02-vVerge.z-.5*near-.24*fine-.75*crown.b+.3);
         // In a poor lane they are lost in it in the middle as well, first
         // where the wheels go, and the kennel is only a dirty hollow.
         buried=max(buried,sunken(yard,crown.b,poor*(1.+.3*worn),powder));
         if(buried>0.){
           vec3 soil=.5*(texture2D(soilMap,vec2(.8*yard.x-.6*yard.y,.6*yard.x+.8*yard.y)*.37).rgb+texture2D(soilMap,vec2(.28*yard.x+.96*yard.y,-.96*yard.x+.28*yard.y)*.231+.37).rgb);
           vec3 lost=bare*soil*vec3(.88,.87,.85)*(1.+.16*near+.17*fine);
           if(poor>0.) lost=mix(lost,gravel(yard,lost*.86,powder)*(1.-.3*worn-.42*bed),min(1.,3.*poor)*(edged?smoothstep(.1,1.2,vVerge.z):1.));
           // Beside a hillside lane it takes the paler colour of the field sheet.
           if(vVerge.y<0.) lost*=mix(vec3(1.1,1.22,1.4),vec3(1.),smoothstep(0.,1.3,vVerge.z));
           diffuseColor.rgb=mix(diffuseColor.rgb,lost,buried);
         }
       }
       // Water runs in the kennel, a thread of it in dry weather, and lies in
       // the joints and shallow hollows after rain.
       float thread=bed>.1?smoothstep(.0,.13,bed-mix(.86,.5,waterFilm)+.3*hum(powder,yard*.23+.1)+.16*hum(powder,yard*1.3)-.16*crown.b):0.;
       pool=max(thread*(.8+.2*waterFilm),waterFilm*smoothstep(.3,.55,.5*mire+.32*(1.-crown.b)+.6*hollow+.5*bed))*(1.-.8*buried);
       relief=-.055*bed;
       diffuseColor.rgb*=(1.-.28*waterFilm)*(1.-.62*thread);`,
        )
        .replace(
          '#include <specularmap_fragment>',
          `#include <specularmap_fragment>
       specularStrength=.04+waterFilm*.3+.9*pool;`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `// RG stores the shoulders of the stone, B the height above the joint.
       // Use the surface tangent frame so rotated paving and steps shade alike.
       vec2 slope=(crown.rg*2.-1.)*(1.-.88*pool)*(1.-.53*min(mire,1.))*(1.-.9*buried);
       normal=normalize(tbn*vec3(slope,1.));
       if(bed>0.) normal=rough(-vViewPosition,normal,vec2(dFdx(relief),dFdy(relief))*(1.-pool),faceDirection);`,
        )
        .replace('void main() {', waterLight + 'void main() {')
        .replace(
          '#include <opaque_fragment>',
          // Leave the wet film in the spare alpha, as the City's ground does,
          // for the reflections on wet paving (finish.js).
          `float glance=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
       vec3 way=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
       outgoingLight=mix(outgoingLight,waterLight(way,airOpen.w),pool*(.05+.62*glance*glance*glance));
       #include <opaque_fragment>
       gl_FragColor.a=1.-min(1.,pool+.1*waterFilm);`,
        )
  }
  // Trodden ground out of doors: unpaved lanes, market fields and waste.
  // The swatch is the beaten earth of a floor. Weather and traffic add
  // damp hollows, straw and dung; a green sheet colour brings up rough
  // grass. Keyed to the world, so no patch repeats.
  const ground = mats.earth.clone()
  // No bump map: it was read through the sheet's own uv, square to the
  // world axes, and its 2.4 m repeat showed as regular bands across a field
  // at a low angle. The relief below is keyed to the world instead.
  ground.normalMap = null
  ground.customProgramCacheKey = () => 'trodden-ground-10'
  ground.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { powder: { value: noise }, waterFilm: wet, bare: { value: new T.Color(BARE) } })
    s.vertexShader =
      'attribute vec4 verge;\nvarying vec4 vVerge;\nvarying vec3 mortar;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvVerge=verge;\nmortar=(modelMatrix*vec4(position,1.)).xyz;')
    s.fragmentShader =
      'uniform sampler2D powder; uniform float waterFilm; uniform vec3 bare; varying vec3 mortar; varying vec4 vVerge;\nfloat pool,shore;\n' +
      muck + rough +
      `
// The stock noise is value noise on a square grid, and the tile repeats.
// Read once along the world axes, its grid and its repeat showed across a
// field as a regular check. Each reading here takes two samples, turned
// against each other and at sizes that share no multiple, and averages them.
float twin(sampler2D n,vec2 p){
  vec2 a=vec2(.8*p.x-.6*p.y,.6*p.x+.8*p.y);
  vec2 b=vec2(.28*p.x+.96*p.y,-.96*p.x+.28*p.y)*1.37+.31;
  return (texture2D(n,a).r+texture2D(n,b).r-1.114)*2.6;
}
float wide(sampler2D n,vec2 p,float lod){
  vec2 a=vec2(.8*p.x-.6*p.y,.6*p.x+.8*p.y);
  vec2 b=vec2(.28*p.x+.96*p.y,-.96*p.x+.28*p.y)*1.37+.31;
  return (textureLod(n,a,lod).r+textureLod(n,b,lod+.5).r-1.114)*2.6;
}
// Flints and small stones trodden into the ground, one to a square at
// most. Gives how much of a stone is here, its height and a number of its
// own for its colour.
vec3 flints(vec2 p,float share){
  vec2 cell=floor(p),h=fract(sin(vec2(dot(cell,vec2(127.1,311.7)),dot(cell,vec2(269.5,183.3))))*43758.547);
  if(h.x>share) return vec3(0.);
  float own=h.x/share,size=.13+.22*h.y*h.y;
  vec2 d=fract(p)-(.5+(vec2(h.y,own)-.5)*(1.-2.*size));
  d=vec2(d.x*cos(own*6.3)-d.y*sin(own*6.3),d.x*sin(own*6.3)+d.y*cos(own*6.3))*vec2(1.,1.35);
  float r=length(d)/size,soft=1.5*fwidth(p.x+p.y)/size;
  return vec3(1.-smoothstep(1.-soft,1.,r),sqrt(max(0.,1.-r*r))*size,own);
}
` +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `// The swatch is laid twice, turned and at two sizes that share no
       // multiple, so its repeat never shows as squares from a height.
       vec2 yard=mortar.xz;
       vec4 lay=texture2D(map,vec2(.8*yard.x-.6*yard.y,.6*yard.x+.8*yard.y)*.37);
       // Full grass hides nearly all of it, and one laying is enough there.
       float green=vColor.b/max(vColor.g,.001);
       if(green>.34) lay=mix(lay,texture2D(map,vec2(.28*yard.x+.96*yard.y,-.96*yard.x+.28*yard.y)*.231+.37),.5);
       diffuseColor*=lay;
       // Variation at three sizes: swells of a hundred paces and more,
       // patches of a few paces, and tufts. The smaller are pushed about by
       // the larger so that no edge runs straight.
       float broad=.62*wide(powder,yard*.019+.2,2.4)+.45*wide(powder,yard*.0067+.53,3.4);
       float blot=twin(powder,yard*.083+.6+.25*vec2(broad,-broad));
       vec2 skew=vec2(.8*yard.x-.6*yard.y,.6*yard.x+.8*yard.y)+.7*vec2(broad,blot);
       vec2 turn=vec2(.28*yard.x+.96*yard.y,-.96*yard.x+.28*yard.y)+.5*vec2(blot,-broad);
       // The small ones too are each two lattices at odd angles, or their
       // repeat of a couple of paces showed from above as a diagonal check.
       float fine=.62*(hum(powder,skew*.41)+hum(powder,turn*.57+.4));
       float fleck=.62*(hum(powder,turn*1.7+.3)+hum(powder,skew*2.33+.7));
       // The sheet's colour says how worn the ground is. The edge of the
       // grass wanders with the noise instead of following the sheet's grid.
       float turf=smoothstep(.64,.4,green+.1*broad+.07*blot+.035*fine);
       float damp=smoothstep(.0,.7,broad+.7*blot)*(1.-.6*turf);
       // An unpaved lane has a colour of its own, which is lost in the
       // ground on either side before its edge.
       float lane=vVerge.y>0.?smoothstep(.1,.95,vVerge.z+.55*fine+.3*blot):0.;
       if(vVerge.y>0.) diffuseColor.rgb*=mix(bare/max(vColor.rgb,vec3(.01)),vec3(1.),lane);
       vec3 soil=diffuseColor.rgb*(1.+.2*broad+.17*fine+.12*fleck);
       // London stands on gravel and brickearth: greyer on the one, redder
       // on the other.
       soil*=mix(vec3(.78,.84,.93),vec3(.94,.9,.84),smoothstep(-.6,.6,broad-.5*blot));
       // Carts keep to two ruts, which come and go with the firmness of the
       // ground. In an alley too narrow for them feet wear one hollow.
       float cart=smoothstep(1.5,2.1,vVerge.y);
       float off=vVerge.x+.3*blot+.07*fine;
       float groove=abs(off)-.72;
       groove=mix(exp(-off*off*7.)*.6,exp(-groove*groove*34.),cart);
       float rut=vVerge.y>0.?lane*vVerge.w*groove*(.35+.65*smoothstep(-.55,.45,broad+.6*fine)):0.;
       // Water stands in the lowest places: the deep ruts, the hollows of a
       // lane, and in rain any worn ground. Its shore is wet and dark.
       float low=.55*rut+.42*blot+.2*broad+.17*fine+.05*fleck-.55*turf;
       float brim=mix(.8,.36,waterFilm)+.34*(1.-lane)*(1.-.5*waterFilm);
       pool=smoothstep(brim,brim+.035,low);
       shore=smoothstep(brim-.4,brim-.02,low);
       damp=max(max(damp,rut*.8),shore);
       soil=mix(soil,soil*vec3(.5,.45,.4),damp*(.7+.3*waterFilm));
       // Straw lies in single stalks, thickest where it has blown together.
       float drift=smoothstep(-.3,.45,blot+.4*fine)*(1.-turf);
       float close=1.-smoothstep(.004,.022,fwidth(yard.x)+fwidth(yard.y));
       // What only bare earth shows, and only close by, is worked out only
       // there. Under full grass or far off it was a third of the cost.
       bool open=turf<.99 && close>0.;
       float stalk=open?smoothstep(.3,.44,max(hum(powder,skew*vec2(.55,7.3)),hum(powder,turn*vec2(6.1,.47)+.3))):0.;
       float litter=drift*mix(.16,stalk*.85,close);
       soil=mix(soil,vec3(.36,.27,.12)*(.8+.3*fine),litter);
       vec3 flint=open?flints(yard*8.5+.3*fine,.34)*close:vec3(0.);
       soil=mix(soil,mix(vec3(.05,.052,.058),vec3(.32,.28,.22),flint.z*flint.z)*(.85+.3*fleck),flint.x*(1.-turf)*.85);
       // Close by, the crumb of the earth and the prints of heels and hoofs,
       // thickest where the ground is soft.
       float crumb=0.,print=0.;
       if(close>0.){
         crumb=hum(powder,skew*5.3)*close;
         if(open){
           vec3 tread=flints(turn*2.3+.2*fine,.3+.34*damp);
           print=tread.x*(.4+.6*smoothstep(.0,.13,tread.y))*close*(1.-turf);
         }
       }
       soil*=(1.+.3*crumb*(1.-.6*turf))*(1.-.3*print);
       float dung=smoothstep(.4,.56,-fleck+.2*fine)*smoothstep(-.1,.4,blot)*(1.-turf);
       soil=mix(soil,vec3(.07,.045,.02),dung*.6);
       // Rough October grass: olive in the damp hollows, yellowing on the
       // rises, pale dead tussocks here and there, and small bald places
       // where the earth shows through.
       float straw=0.;
       if(turf>.01){
       float tuft=twin(powder,skew*.29+.17+.3*vec2(fine,blot));
       float blade=smoothstep(-.6,.5,fleck+.6*fine-.5*broad);
       float hollow=smoothstep(-.1,.8,broad+.35*blot);
       vec3 grass=mix(vec3(.2,.19,.075),vec3(.12,.15,.05),smoothstep(-.5,.6,blot+.4*broad+.3*fine));
       grass=mix(grass,vec3(.085,.115,.04),hollow*.7)*(1.+.16*broad);
       straw=smoothstep(.25,.75,tuft+.25*fleck-.3*hollow);
       grass=mix(grass,vec3(.33,.28,.13)*(.9+.2*fine),straw*.7);
       grass*=.9+.22*fleck;
       float bald=smoothstep(.55,.9,-tuft+.45*fleck-.2*hollow)*.8;
       soil=mix(soil,grass,turf*(.72+.26*blade)*(1.-bald));
       }
       diffuseColor.rgb=mix(soil,soil*vec3(.36,.33,.3),pool)*(1.-.2*waterFilm);
       float relief=(.016*fine+.011*fleck+.006*crumb)*(1.-.5*turf)-.014*print+.012*turf*straw-.02*damp-.05*rut+.045*rut*(1.-rut)+.05*flint.y*(1.-turf);`,
        )
        .replace(
          '#include <specularmap_fragment>',
          `#include <specularmap_fragment>
       specularStrength=.03+waterFilm*.12*(1.-turf)+.06*shore+.85*pool;`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
       // Hoof and heel marks; standing water lies flat.
       normal=rough(-vViewPosition,normal,vec2(dFdx(relief),dFdy(relief))*(1.-pool),faceDirection);`,
        )
        .replace('void main() {', waterLight + 'void main() {')
        .replace(
          '#include <opaque_fragment>',
          `float film=min(1.,pool+waterFilm*.16*shore*(1.-turf));
       float glance=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
       vec3 way=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
       outgoingLight=mix(outgoingLight,waterLight(way,airOpen.w),film*(.05+.62*glance*glance*glance));
       #include <opaque_fragment>
       #ifdef OPAQUE
         gl_FragColor.a=1.-film;
       #endif`,
        )
  }
  ground.specular.set(0x8a8272)
  ground.shininess = 30
  mats.ground = ground
  mats.noise = noise
  shelf = mats
  return mats
}
// A round post: ten sides, a slight taper and a top worn to a low dome.
// The grain runs up it, so the lathe's own coordinates are swapped.
let pole
function poleGeometry() {
  if (pole) return pole
  const at = [[1, 0], [0.88, 0.945], [0, 1]]
  pole = new T.LatheGeometry(at.map(([r, y]) => new T.Vector2(r, y)), 10)
  const uv = pole.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, pole.attributes.position.getY(i), uv.getX(i))
  return pole
}
// A tipped heap of lime, sand or the like: an uneven cone with a skirt where
// it has slid and been trodden out. r is its radius and h its height.
const heaps = []
function heapGeometry(k) {
  if (heaps[k]) return heaps[k]
  // Lime and sand lie at about one in one and a third, hollow towards the
  // foot. The face is lumpy all over; the foot is nearly round.
  const n = 15, rand = rng(911 + k * 37)
  const rings = [[1.2, 0], [1.02, 0.07], [0.84, 0.24], [0.62, 0.5], [0.4, 0.76], [0.2, 0.93]]
  const pos = [], uv = [], index = []
  const lobe = [rand() * 6, rand() * 6]
  rings.forEach(([r, y], j) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * PI
      const wide = r * (1 + 0.1 * sin(2 * a + lobe[0]) + 0.06 * sin(3 * a + lobe[1]) + (rand() - 0.5) * (j ? 0.13 : 0.07))
      pos.push(cos(a) * wide + 0.06 * y, y * (0.88 + rand() * 0.24), sin(a) * wide)
      uv.push(i / n, y)
    }
  })
  pos.push(0.08, 0.99, 0)
  uv.push(0.5, 1)
  for (let j = 0; j < rings.length - 1; j++)
    for (let i = 0; i < n; i++) {
      const a = j * n + i, b = j * n + ((i + 1) % n)
      index.push(a, a + n, b, b, a + n, b + n)
    }
  const last = (rings.length - 1) * n
  for (let i = 0; i < n; i++) index.push(last + i, pos.length / 3 - 1, last + ((i + 1) % n))
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return (heaps[k] = g)
}
export function heap(b, x, y, z, r, h, c, rand) {
  const k = floor(rand() * 3), turn = (rand() - 0.5) * 0.7
  b.add(heapGeometry(k), x, y - 0.01, z, r, h, r * 0.82, c, [0, turn, 0])
  // Lumps and spilled grains round the foot and on the face.
  for (let i = 0; i < 9; i++) {
    const a = rand() * 2 * PI, out = 0.5 + rand() * 0.95
    const size = 0.018 + 0.055 * rand() ** 2
    b.oval(x + cos(a) * r * out, y + max(0.01, h * (0.95 - out) * 0.9), z + sin(a) * r * out * 0.82,
      size, size * 0.6, size, i % 3 ? c : mul(c, 0.84), [rand(), rand() * 3, rand()])
  }
}
const laidFlat = new Set(['plaster', 'brick', 'stone', 'tiles', 'shingles'])
// A gable or a hip has no square corners. Stretching the picture to its four
// points would draw it out in slanting streaks, so it is laid flat on the face
// at its true size, level with the first edge. Null for a face that is square.
export function flatUV(a, b, c, d, size) {
  const ab = b.map((v, i) => v - a[i]), wide = Math.hypot(...ab)
  if (wide < 0.01 || Math.hypot(...ab.map((v, i) => v + d[i] - c[i])) < 0.12 * wide) return null
  return [a, b, c, d].flatMap((p) => {
    const to = p.map((v, i) => v - a[i])
    const x = (to[0] * ab[0] + to[1] * ab[1] + to[2] * ab[2]) / wide
    return [x / size[0], Math.hypot(...to.map((v, i) => v - (x * ab[i]) / wide)) / size[1]]
  })
}

export class Frame extends Timber {
  // A round post of radius r standing h from its foot at y.
  pole(x, y, z, r, h, c, rot, skin = 'wood') {
    this.add(poleGeometry(), x, y, z, r, h, r, c, rot, skin, [h / scale.wood[0], (2 * PI * r) / scale.wood[1]])
  }
  // Resume each part of a long build in the same local coordinates,
  // restoring the parent transform before yielding to the game.
  *localSteps(x, y, z, angle, build) {
    const job = build()
    for (;;) {
      let part
      this.local(x, y, z, angle, () => { part = job.next() })
      if (part.done) return part.value
      yield
    }
  }
  // Remember horizontal surfaces before the meshes are batched. The
  // shop, the table and its contents may each have their own rotation.
  tabletop(w, d, h, trade) {
    if (h < 0.56 || Math.min(w, d) < 0.46) return
    const m = this.frame.elements
    const tops = (this.g.userData.tables ??= [])
    tops.push({ x: m[12], y: m[13] + h, z: m[14], a: Math.atan2(m[8], m[10]), w, d, trade })
  }
  constructor(parent) {
    super(parent)
    this.accents = {}
    this.boards = null
  }
  material(key, m) {
    this.accents[key] = m
    return key
  }
  box(x, y, z, w, h, d, c, r, s = 'base', uv) {
    const k = scale[s]
    super.box(x, y, z, w, h, d, c, r, s, uv || (k ? [Math.max(w, d) / k[0], h / k[1]] : undefined))
    if (s !== 'wood') return
    if (this.boards) this.boards.push(this.bins.get(s).pos.length / 3 - 24, abs(w), abs(h), abs(d))
    else if (!uv || this.hewn) this.grain(abs(w), abs(h), abs(d))
  }
  beam(p, q, w, d, c, skin = 'wood') {
    this.hewn = true
    super.beam(p, q, w, d, c, skin)
    this.hewn = false
  }
  // Oak is sawn and hewn along the tree, so the grain follows the longest
  // side of a timber, upright in a post and level in a rail, and its cut
  // ends show rings. Each timber takes its own part of the swatch.
  grain(w, h, d) {
    const uv = this.bins.get('wood').uv, start = uv.length - 48
    const n = start / 48, long = max(w, h, d)
    const phase = floor(((n * 0.618034) % 1) * 64) / 64, offset = floor(((n * 0.434259) % 1) * 64) / 64
    for (let side = 0; side < 6; side++) {
      // The two sides of a face, as the box is laid out: x, y, then z ends.
      const u = side < 2 ? d : w, v = side === 2 || side === 3 ? d : h
      const end = max(u, v) < long * 0.75
      const upright = !end && v > u
      for (let j = 0; j < 4; j++) {
        const a = (j % 2) * u, b = (j < 2 ? 1 : 0) * v
        const along = upright ? b : a, across = upright ? a : b
        uv[start + 8 * side + 2 * j] = phase + along / (end ? 7 : scale.wood[0])
        uv[start + 8 * side + 2 * j + 1] = offset + side * 0.171875 + across / scale.wood[1]
      }
    }
  }
  // A timber drawn as a single face, its grain also along the length.
  strip(upright) {
    const uv = this.bins.get('wood').uv, start = uv.length - 8, n = start / 8
    const phase = floor(((n * 0.618034) % 1) * 64) / 64, offset = floor(((n * 0.434259) % 1) * 64) / 64
    for (let i = start; i < uv.length; i += 2) {
      const [u, v] = [uv[i], uv[i + 1]]
      uv[i] = phase + (upright ? (v * scale.wood[1]) / scale.wood[0] : u)
      uv[i + 1] = offset + (upright ? (u * scale.wood[0]) / scale.wood[1] : v)
    }
  }
  lay(skin, a, b, c, d) {
    const flat = flatUV(a, b, c, d, scale[skin]), coords = this.bins.get(skin).uv
    if (flat) for (let i = 0; i < 8; i++) coords[coords.length - 8 + i] = flat[i]
  }
  face(a, b, c, d, tint, skin = 'wood', uv, shade) {
    const size = scale[skin], given = !!uv
    if (size && !uv)
      uv = [
        Math.hypot(...a.map((v, i) => v - b[i])) / size[0],
        Math.hypot(...c.map((v, i) => v - b[i])) / size[1],
      ]
    super.face(a, b, c, d, tint, skin, uv, shade ?? undefined)
    if (uv?.length === 2 && laidFlat.has(skin)) this.lay(skin, a, b, c, d)
    if (skin === 'wood' && uv.length === 2) this.strip(!given && uv[1] * size[1] > uv[0] * size[0])
    if (this.boards && skin === 'wood') {
      const w = Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
      const h = Math.hypot(c[0]-b[0],c[1]-b[1],c[2]-b[2])
      if (w > .026 && h > .026) this.boards.push(this.bins.get(skin).pos.length / 3 - 4, w, h, 0)
    }
    if (skin === 'scatter') {
      const coords = this.bins.get(skin).uv, m = this.frame.elements
      const [x, z] = uv
      for (let i = coords.length - 8; i < coords.length; i += 2) {
        coords[i] = m[0] * x + m[8] * z + m[12]
        coords[i + 1] = m[2] * x + m[10] * z + m[14]
      }
    }
    if (uv?.length === 3) {
      const coords = this.bins.get(skin).uv
      for (let i = coords.length - 7; i < coords.length; i += 2) coords[i] += uv[2]
    }
  }
  complete(extra = {}, cast = true) {
    const shared = stocks()
    const mats = { ...shared, ...this.accents, ...extra }
    if (this.boards) {
      if (mats.wood === shared.wood) mats.wood = shared.oak
      if (mats.plaster === shared.plaster) mats.plaster = shared.lime
    }
    for (const k of this.bins.keys()) if (!mats[k]) throw Error('Unknown building material ' + k)
    // Fittings that open and things that can be picked up are rewritten
    // later, so the batches they are part of keep their copy in memory.
    const held = new Set()
    for (const f of this.looseItems?.rows || []) for (const part of f.parts) held.add(mats[part.key])
    if (this.looseWood) held.add(mats.wood)
    const n = this.g.children.length
    this.part(mats)
    const skin = this.fittings ? null : join(this.bins, mats, shared, held)
    this.finish(this.g, mats, cast)
    for (const o of this.g.children.slice(n)) {
      if (this.boards && o.material === shared.oak) cutBoards(o.geometry, this.boards)
      if (skin && o.material === shared.walls) o.geometry.setAttribute('skin', skin)
      // Packed here, before anything keeps hold of its attributes.
      pack(o.geometry, o.material, !!this.fittings || held.has(o.material))
      // Fill the depth buffer with the room first. The GPU can then
      // reject street fragments hidden behind its walls and floor.
      if (this.boards && !o.material.transparent) o.renderOrder = -1
      if (this.looseWood && o.material === mats.wood) {
        this.looseWood.install(o.geometry)
        this.looseWood = null
      }
      if (o.material?.windShadow) o.customDepthMaterial = o.material.windShadow
      if (o.material === mats.contactShade || o.material === mats.flame || o.material === mats.blaze ||
        o.material === mats.quarries || o.material === mats.scatter) o.castShadow = false
      o.name = 'Surface · ' + Object.keys(mats).find((k) => mats[k] === o.material)
    }
    if (this.fittings) mountFittings(this, this.g.children.slice(n), mats)
    this.looseItems?.install(this.g.children.slice(n), mats)
    this.looseItems = null
    if (this.boards) this.boards.length = 0
    // Lit windows stay with the group, so they go when the group is dropped.
    if (this.lit?.length) {
      this.g.userData.casements = (this.g.userData.casements || []).concat(this.lit)
      this.lit = []
      casements.count++
    }
  }
}
export const scale = {
  tiles: [2.1, 1.5],
  brick: [2.24, 1.39],
  plaster: [3.7, 3.12],
  lime: [3.7, 3.12],
  wood: [2.2, 0.84],
  glass: [1.1, 1.34],
  glow: [1.1, 1.34],
  lattice: [0.62, 0.62],
  stone: [1.96, 1.54],
  straw: [2, 2],
  shingles: [1.68, 1.42],
  cloth: [0.54, 0.45],
  earth: [2.4, 2.4],
  cobble: [2, 2.13],
}
