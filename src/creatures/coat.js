// What an animal is covered in. One material draws hair, wool, feathers,
// bare skin, horn and eyes, so a whole herd stays one draw. Each vertex says
// what it is and which way its hair lies; the fragment shader does the rest
// from one small noise picture. See "Coats" in README.md.
//
// Vertex attributes, all in the animal's own frame at rest:
//   coat  vec3  where the point is, in metres; on feathers, the feather's
//               column and row, counted in feathers, and nothing
//   nap   vec4  how much it is hair, wool, feather, and how glossy (0 to 1)
//   flow  vec3  the way the hair lies
//
// Markings. A body may also have a second colour, drawn a pixel at a time so
// that its edge is ragged with hairs however far apart the vertices are.
// Bodies without these two are not marked.
//   mark  vec4  the square root of the second colour; and 1 less how strongly
//               it is laid on in stripes
//   edge  vec3  where it covers all: 1 on the edge of a patch, more inside,
//               in centimetres; how far along the stripes, counted in
//               stripes; and how far the edge is broken into mottling, or
//               the stripes waver
import * as T from 'three'

// nap for each kind of part. A Batch says which with its `kind` number.
export const naps = {
  bare: [0, 0, 0, 0.12],
  hair: [0.55, 0, 0, 0.3], // short and close: horses, cattle, smooth dogs
  fur: [1, 0, 0, 0.14], // longer: cats, spaniels, rough curs, manes
  wool: [0, 1, 0, 0],
  feather: [0, 0, 1, 0.12],
  quill: [0, 0, 0.35, 0.2], // a feather modelled as its own blade
  horn: [0, 0, 0, 0.5], // hoof, horn, bill, claw
  wet: [0, 0, 0, 0.75], // noses
  eye: [0, 0, 0, 1],
}
export const kinds = Object.keys(naps)
// The number a Batch's `kind` takes for a part, as in b.kind = part('eye').
export const part = (name) => kinds.indexOf(name)

let picture = null
// r: single hairs; g: locks of hair; b: curls of wool; a: broad mottling.
function noise() {
  if (picture) return picture
  const n = 128
  let s = 1593
  const rand = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296
  const lattice = (cells) => {
    const v = Float32Array.from({ length: cells * cells }, rand)
    const at = (i, j) => v[((j + cells) % cells) * cells + ((i + cells) % cells)]
    return (x, y) => {
      const u = (x / n) * cells, w = (y / n) * cells
      const i = Math.floor(u), j = Math.floor(w)
      let f = u - i, g = w - j
      f = f * f * (3 - 2 * f)
      g = g * g * (3 - 2 * g)
      return (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - g) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * g
    }
  }
  const fine = lattice(48), lock = lattice(16), broad = lattice(6)
  // Curls: rounded tufts about scattered points, wrapped at the edges.
  const cells = 13
  const tuft = Array.from({ length: cells * cells }, () => [rand(), rand(), 0.75 + 0.5 * rand()])
  const curl = (x, y) => {
    const u = (x / n) * cells, w = (y / n) * cells
    const i = Math.floor(u), j = Math.floor(w)
    let best = 9
    for (let b = -1; b <= 1; b++)
      for (let a = -1; a <= 1; a++) {
        const t = tuft[((j + b + cells) % cells) * cells + ((i + a + cells) % cells)]
        best = Math.min(best, Math.hypot(i + a + t[0] - u, j + b + t[1] - w) * t[2])
      }
    return Math.max(0, 1 - best * best * 1.25)
  }
  const data = new Uint8Array(n * n * 4)
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const o = (y * n + x) * 4
      data[o] = 255 * fine(x, y)
      data[o + 1] = 255 * (0.7 * lock(x, y) + 0.3 * fine(x, y))
      data[o + 2] = 255 * curl(x, y)
      data[o + 3] = 255 * broad(x, y)
    }
  picture = new T.DataTexture(data, n, n)
  picture.wrapS = picture.wrapT = T.RepeatWrapping
  picture.magFilter = T.LinearFilter
  picture.minFilter = T.LinearMipmapLinearFilter
  picture.generateMipmaps = true
  picture.needsUpdate = true
  return picture
}

// Overlapping feathers in feather units: x counts them round the body, y
// along it towards the tail. Returns the shade and, in y, the height.
export const plumage = `
vec2 plumage(vec2 q){
  float row=floor(q.y*2.);
  vec2 best=vec2(1.,0.);
  // The row in front lies over the one behind it.
  float over=row-1.;
  vec2 a=vec2(fract(q.x+.5*mod(over,2.))-.5,q.y-over*.5);
  float tip=1.-1.5*a.x*a.x-.9*abs(a.x)*a.x*a.x;
  vec2 f;
  if(a.y<tip){ f=vec2(a.x,a.y/tip); }
  else{
    a=vec2(fract(q.x+.5*mod(row,2.))-.5,q.y-row*.5);
    tip=1.-1.5*a.x*a.x;
    f=vec2(a.x,a.y/tip);
    best.x-=.30*(1.-smoothstep(0.,.22,a.y+.5-(1.-1.5*(.5-abs(a.x))*(.5-abs(a.x)))));
  }
  best.x*=.88+.17*smoothstep(.3,.95,f.y);
  best.x-=.06*(1.-smoothstep(.0,.07,abs(f.x)))*(1.-smoothstep(.6,.9,f.y));
  best.y=f.y;
  return best;
}`

export const coatVertexHead = `
attribute vec3 coat;
attribute vec4 nap;
attribute vec3 flow;
attribute vec4 mark;
attribute vec3 edge;
varying vec3 vCoat, vFlow, vRest, vEdge, vPlace;
varying vec4 vNap, vMark;
`
export const coatVertex = `
vCoat=coat; vNap=nap; vFlow=flow; vRest=normal; vMark=mark; vEdge=edge; vPlace=position;
`
export const coatFragmentHead = `
uniform sampler2D napNoise;
varying vec3 vCoat, vFlow, vRest, vEdge, vPlace;
varying vec4 vNap, vMark;
float napHeight=.5;
${plumage}
`
// Works out how high the coat stands here and shades the colour with it.
export const coatColour = `
{
  float covered=vNap.x+vNap.y;
  if(covered>.02){
    vec3 q=vCoat*mix(6.5,4.2,vNap.y);
    float along=length(vFlow);
    if(along>.1) q-=vFlow*(dot(q,vFlow)/(along*along))*.86*(1.-vNap.y);
    vec3 side=vRest*vRest; side*=side; side/=side.x+side.y+side.z+1e-4;
    vec4 n=texture2D(napNoise,q.yz)*side.x+texture2D(napNoise,q.xz+.37)*side.y+texture2D(napNoise,q.xy+.71)*side.z;
    float hair=.45*n.r+.55*n.g;
    napHeight=mix(hair,n.b,vNap.y);
    if(vMark.a<.995||vEdge.x+vEdge.z>.05){
      float at=vEdge.x+.9*(hair-.5), wide=.3+fwidth(vEdge.x);
      vec4 spot=vec4(.5);
      if(vEdge.z>.01||vMark.a<.995) spot=texture2D(napNoise,vPlace.yz*7.+vPlace.x*vec2(5.,3.));
      at+=vEdge.z*(spot.g-.5)*2.;
      float over=smoothstep(1.-wide,1.+wide,at);
      if(vMark.a<.995){
        // Stripes waver, thin out and break.
        float line=abs(fract(vEdge.y+(.5+vEdge.z)*(spot.a-.5)+.3*(hair-.5))-.5)*2.;
        float thick=.40+(.9+vEdge.z)*(spot.g-.5);
        float soft=.2+fwidth(vEdge.y)*1.2;
        over=max(over,(1.-vMark.a)*(1.-smoothstep(thick-soft,thick+soft,line))*(1.-.5*smoothstep(.3,.9,fwidth(vEdge.y))));
      }
      diffuseColor.rgb=mix(diffuseColor.rgb,vMark.rgb*vMark.rgb,over);
    }
    float depth=mix(.62*vNap.x,.62,vNap.y);
    diffuseColor.rgb*=1.+depth*(napHeight-mix(.5,.62,vNap.y))+.14*(n.a-.5);
  }
  if(vNap.z>.5){
    vec2 f=plumage(vCoat.xy);
    float far=1.-smoothstep(.25,.7,max(fwidth(vCoat.x),fwidth(vCoat.y)));
    diffuseColor.rgb*=mix(1.,f.x,vNap.z*far);
    napHeight=mix(.5,f.y,far*.55);
  }
}
`
// Tilts the light with the coat, and lets hair catch it at the edges.
export const coatNormal = `
{
  float fuzz=max(max(vNap.x*.8,vNap.y),vNap.z*.7);
  if(fuzz>.02){
    vec3 across=dFdx(-vViewPosition), down=dFdy(-vViewPosition);
    vec3 r1=cross(down,normal), r2=cross(normal,across);
    float det=dot(across,r1);
    vec3 slope=sign(det)*(dFdx(napHeight)*r1+dFdy(napHeight)*r2);
    float deep=.0022*vNap.x+.0085*vNap.y+.0030*vNap.z;
    normal=normalize(abs(det)*normal-slope*deep);
    float rim=1.-abs(dot(normal,normalize(vViewPosition)));
    diffuseColor.rgb*=1.+fuzz*.75*rim*rim*rim;
  }
}
`
const gloss = `
#include <lights_phong_fragment>
{
  float g=vNap.w;
  material.specularStrength=.25+7.*g*g*g+.8*g;
  material.specularShininess=mix(9.,95.,g*g);
}
`
// An eye reflects the sky even in shade.
const glint = `
if(vNap.w>.93){
  vec3 seen=reflect(-normalize(vViewPosition),normal);
  outgoingLight+=vec3(.55,.6,.68)*smoothstep(.72,.93,dot(seen,vec3(-.30,.86,.40)))*max(.08,1.-exp(-3.*dot(reflectedLight.indirectDiffuse+reflectedLight.directDiffuse,vec3(6.))));
}
#include <opaque_fragment>
`

let shared = null
// The material for a herd. All herds share the one program and one picture.
export function coatMaterial() {
  shared ??= { value: noise() }
  const m = new T.MeshPhongMaterial({ side: T.DoubleSide, vertexColors: true, specular: 0x18120e, shininess: 14 })
  m.onBeforeCompile = (s) => {
    s.uniforms.napNoise = shared
    s.vertexShader = coatVertexHead + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + coatVertex)
    s.fragmentShader = coatFragmentHead + s.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + coatColour)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + coatNormal)
      .replace('#include <lights_phong_fragment>', gloss)
      .replace('#include <opaque_fragment>', glint)
  }
  m.customProgramCacheKey = () => 'animal-coat-1'
  return m
}
export const coatNoise = () => (shared ??= { value: noise() })
