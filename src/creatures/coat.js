// What an animal is covered in. One material draws hair, wool, feathers,
// bare skin, horn and eyes, so a whole herd stays one draw. Each vertex says
// what it is and which way its hair lies; the fragment shader does the rest
// from one small noise picture. See "Coats" in README.md.
//
// Vertex attributes, all in the animal's own frame at rest:
//   coat  vec3  where the point is, in metres; on feathers, the feather's
//               column and row, counted in feathers, and 0; on a feather
//               modelled by itself, across it, along it, and 1
//   nap   vec4  how much it is hair, wool, feather, and how glossy (0 to 1)
//   flow  vec4  the way the hair lies, and how strongly it is dappled (up to
//               .98), or, below nought, how far the ribs show; 1 is neither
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
  down: [0, 0, 0.72, 0.08], // feathers so close that they hardly part: a swan
  quill: [0, 0, 0.35, 0.2], // a feather modelled as its own blade
  horn: [0, 0, 0, 0.5], // hoof, horn, bill, claw
  wet: [0, 0, 0, 0.75], // noses
  eye: [0, 0, 0, 1],
  fleece: [0, 1, 0.18, 0], // wool in locks that hang the way it lies
  brindle: [0.55, 0, 0.18, 0.3], // hair with thin dark streaks down the side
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
  // The row in front lies over the one behind it. Each tip is a round arc.
  float row=floor(q.y*2.);
  vec2 a=vec2(fract(q.x+.5*mod(row-1.,2.))-.5,q.y*2.-row+1.);
  float tip=2.02-3.4*a.x*a.x;
  float past=a.y-tip;
  vec2 b=vec2(fract(q.x+.5*mod(row,2.))-.5,q.y*2.-row);
  float under=step(0.,past);
  float x=mix(a.x,b.x,under), y=mix(a.y,b.y,under)*.5;
  // A soft shadow just behind a tip, a pale fringe just before it.
  float shade=1.-.20*under*(1.-smoothstep(0.,.55,past));
  shade+=.09*(1.-under)*smoothstep(-.5,-.08,past)-.05*(1.-smoothstep(.2,.9,y));
  shade-=.035*(1.-smoothstep(0.,.09,abs(x)))*(1.-smoothstep(.5,.85,y));
  return vec2(shade,y);
}`

export const coatVertexHead = `
attribute vec3 coat;
attribute vec4 nap;
attribute vec4 flow;
varying vec3 vCoat, vFlow, vRest;
varying vec4 vNap;
varying float vDapple;
#ifdef MARKED
attribute vec4 mark;
attribute vec3 edge;
varying vec3 vEdge, vPlace;
varying vec4 vMark;
#endif
`
export const coatVertex = `
vCoat=coat; vNap=nap; vFlow=flow.xyz; vRest=normal; vDapple=flow.w>.99?0.:flow.w;
#ifdef MARKED
vMark=mark; vEdge=edge; vPlace=position;
#endif
`
export const coatFragmentHead = `
uniform sampler2D napNoise;
varying vec3 vCoat, vFlow, vRest;
varying vec4 vNap;
varying float vDapple;
#ifdef MARKED
varying vec3 vEdge, vPlace;
varying vec4 vMark;
#endif
float napHeight=.5;
${plumage}
`
// Works out how high the coat stands here and shades the colour with it.
export const coatColour = `
{
  float covered=vNap.x+vNap.y;
  if(covered>.02){
    // Fleece meets the hair of the face at a line, and both lie flat there.
    bool fleecy=vNap.y>.02&&vNap.z>.01;
    float wool=fleecy?step(.5,vNap.y):vNap.y;
    float seam=fleecy?smoothstep(.04,.3,abs(vNap.y-.5)):1.;
    vec3 q=vCoat*mix(6.5,4.2,wool);
    float along=length(vFlow);
    if(along>.1) q-=vFlow*(dot(q,vFlow)/(along*along))*.86*(1.-wool);
    // Locks of fleece hang down the sides and fall away from the back.
    if(fleecy&&wool>.5) q*=vec3(.55,.42,1.);
    vec3 side=vRest*vRest; side*=side; side/=side.x+side.y+side.z+1e-4;
    vec4 n=texture2D(napNoise,q.yz)*side.x+texture2D(napNoise,q.xz+.37)*side.y+texture2D(napNoise,q.xy+.71)*side.z;
    float hair=.45*n.r+.55*n.g;
    napHeight=mix(.56,mix(hair,n.b,wool),seam);
#ifdef MARKED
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
#endif
    float depth=mix(.62*vNap.x,.62,wool)*seam;
    diffuseColor.rgb*=1.+depth*(napHeight-mix(.5,.62,wool))+.14*seam*(n.a-.5);
    if(vNap.x>.02&&vNap.y<.02&&vNap.z>.02&&vNap.z<.2){
      vec2 b=vec2(vCoat.z*5.4+.16*n.a+.05*sin(vCoat.y*17.),vCoat.y*1.15+vCoat.x*.2);
      float streak=texture2D(napNoise,b).g+.35*(n.g-.5);
      diffuseColor.rgb*=1.-2.5*vNap.z*smoothstep(.36,.74,streak);
    }
    // Below nought: ribs under the skin of a lean beast, sloping back.
    if(vDapple<-.02){
      float rib=sin((vCoat.z+.3*vCoat.y)*95.+4.*(texture2D(napNoise,vCoat.zy*.6,2.).g-.5));
      diffuseColor.rgb*=1.-vDapple*.16*rib;
    }
    // Dapples: pale rounds a few centimetres across in a net of darker hair,
    // laid out by three crossing waves and pushed about by the noise.
    if(vDapple>.02){
      vec2 d=vec2(vCoat.z,vCoat.y-.9*abs(vCoat.x));
      vec4 w=texture2D(napNoise,d*.55,1.5);
      d=d*98.+6.5*(w.ba-.5)+vec2(0.,2.5*w.r);
      float spot=(cos(d.x)+cos(.5*d.x+.866*d.y)+cos(.5*d.x-.866*d.y))/3.;
      // Fainter where the skin faces fore and aft, which would draw them out.
      diffuseColor.rgb*=1.+vDapple*(.36*smoothstep(-.4,.8,spot)-.2)*(.35+1.1*w.g)*(1.-side.z*side.z);
    }
  }
  if(vNap.z>.4&&vCoat.z<.9){
    vec2 f=plumage(vCoat.xy);
    float far=1.-smoothstep(.25,.7,max(fwidth(vCoat.x),fwidth(vCoat.y)));
    float parted=far*smoothstep(.4,1.,vNap.z);
    diffuseColor.rgb*=mix(1.,f.x,parted);
    napHeight=mix(.5,f.y,parted*.55);
  }
  // A feather modelled by itself: x runs across it from -1 to 1, y from the
  // root to the tip. A pale shaft, fine barbs, and a shaded edge.
  else if(vNap.z>.2&&vCoat.z>.9){
    float x=abs(vCoat.x);
    float shaft=1.-smoothstep(.03,.03+max(.05,2.*fwidth(vCoat.x)),x);
    diffuseColor.rgb*=1.+.10*shaft-.16*smoothstep(.62,1.,x)-.16*(1.-smoothstep(.0,.5,vCoat.y));
    napHeight=.5-.25*x;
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
    // Held back where a tip ends, or the edge would glint in dots.
    vec2 rise=clamp(vec2(dFdx(napHeight),dFdy(napHeight)),-.22,.22);
    vec3 slope=sign(det)*(rise.x*r1+rise.y*r2);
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
  material.specularStrength=.25+4.*g*g*g+.8*g;
  material.specularShininess=mix(9.,140.,g*g*g);
}
`
// An eye reflects a point of sky even in shade, as bright as the day is.
const glint = `
if(vNap.w>.93){
  vec3 seen=reflect(-normalize(vViewPosition),normal);
  float day=dot(reflectedLight.indirectDiffuse,vec3(.33))/max(.004,dot(diffuseColor.rgb,vec3(.33)));
  outgoingLight+=vec3(.5,.55,.62)*min(1.,day*1.6)*smoothstep(.90,.985,dot(seen,vec3(-.30,.86,.40)));
}
#include <opaque_fragment>
`

let shared = null
// The material for a herd. All herds share the one program and one picture.
// The river birds leave out the markings: with their bending necks they
// would ask for more attributes than the sixteen a graphics card must allow.
export function coatMaterial({ marked = true } = {}) {
  shared ??= { value: noise() }
  const m = new T.MeshPhongMaterial({ side: T.DoubleSide, vertexColors: true, specular: 0x18120e, shininess: 14 })
  if (marked) m.defines = { MARKED: '' }
  m.onBeforeCompile = (s) => {
    s.uniforms.napNoise = shared
    s.vertexShader = coatVertexHead + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + coatVertex)
    s.fragmentShader = coatFragmentHead + s.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + coatColour)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + coatNormal)
      .replace('#include <lights_phong_fragment>', gloss)
      .replace('#include <opaque_fragment>', glint)
  }
  m.customProgramCacheKey = () => 'animal-coat-7'
  return m
}
export const coatNoise = () => (shared ??= { value: noise() })
