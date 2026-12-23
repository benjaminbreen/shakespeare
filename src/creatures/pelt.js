// Hair that stands off the skin, for the one animal Will is looking at. The
// skin is drawn again some dozen times over in a single call, each time a
// little further out along the lie of the coat, and only the hairs that are
// long enough to reach that far are kept. Wool curls and stands up, hair lies
// along the body. The animals of the street do without it: see
// src/ideas/stages/understudy.js.
import * as T from 'three'
import { coatMaterial } from './coat.js'

const vertexHead = `
attribute float shell;
attribute vec2 trim;
uniform vec4 pile;
varying float vShell, vPile;
#ifdef MUD
varying float vMud;
#endif
`
// How long the coat is here, in metres: hair, and wool.
const vertex = `
{
  float wool=smoothstep(.3,.7,nap.y);
  float hairy=nap.x*(1.-wool)*step(nap.w,.7)*step(nap.z,.3);
  float pileLong=mix(pile.x*hairy,pile.y*step(.01,nap.y),wool)*trim.x;
#ifdef MUD
  vMud=trim.y;
  pileLong=max(pileLong*(1.-smoothstep(.3,.7,vMud)),MUD*smoothstep(.02,.4,vMud));
#endif
  float lies=dot(flow.xyz,flow.xyz);
  // It rises from the root and then lies over, or hangs, by its own weight.
  float h=shell;
  vec3 comb=lies>.1?flow.xyz:vec3(0.);
#ifdef MUD
  comb*=1.-smoothstep(.02,.4,vMud);
#endif
  transformed+=normal*pileLong*h*mix(.55,.85,wool)*(1.-.3*h)+comb*pileLong*h*h*mix(1.5,.35,wool)-vec3(0.,1.,0.)*pileLong*h*h*.2;
  vShell=h; vPile=pileLong;
}
`
const fragmentHead = `
uniform vec4 pile;
uniform float contrast;
varying float vShell, vPile;
float grainOf(vec3 c){ c=fract(c*vec3(.1031,.1103,.0973)); c+=dot(c,c.yxz+33.33); return fract((c.x+c.y)*c.z); }
#ifdef MUD
varying float vMud;
// Mud that has dried and cracked into plates. Each corner of the grid has a
// point near it; the nearest two say which plate this is, and how far off its
// edge.
vec3 spread(vec3 c){ return .5+.42*(2.*vec3(grainOf(c),grainOf(c+17.),grainOf(c+41.))-1.); }
#define PLATE(o) { vec3 c=id+o, r=o+spread(c)-f; float d=dot(r,r); if(d<two.x){ two.y=two.x; two.x=d; plate=c; } else if(d<two.y) two.y=d; }
#endif
`
const fragment = `
#ifdef MUD
float rough=texture2D(napNoise,vCoat.zy*11.+vCoat.x*7.).g;
if(vMud+.7*(rough-.5)>.5){
  vec4 broad=texture2D(napNoise,vCoat.zy*2.3+vCoat.x*3.), fine=texture2D(napNoise,vCoat.zy*47.+vCoat.x*31.);
  vec3 p=vCoat/.05+(vec3(broad.g,rough,broad.r)-.5)*.75, id=floor(p-.5), f=p-id;
  vec2 two=vec2(9.); vec3 plate=vec3(0.);
  PLATE(vec3(0.,0.,0.)) PLATE(vec3(1.,0.,0.)) PLATE(vec3(0.,1.,0.)) PLATE(vec3(1.,1.,0.))
  PLATE(vec3(0.,0.,1.)) PLATE(vec3(1.,0.,1.)) PLATE(vec3(0.,1.,1.)) PLATE(vec3(1.,1.,1.))
  float e=sqrt(two.y)-sqrt(two.x), k=grainOf(plate);
  // Thin where it was only smeared on, and gone where a plate has dropped.
  float laid=smoothstep(.45,.95,vMud+.7*(rough-.5))*(k>.86?.12:1.);
  float tall=smoothstep(.03,.15,e)*(.45+.5*k)*(.8+.4*fine.r)*laid*(1.-.25*smoothstep(.1,.5,e));
  if(vShell>max(.07,tall)) discard;
  float damp=smoothstep(.34,.16,vCoat.y+.12*(broad.a-.5));
  vec3 dust=mix(vec3(.12,.078,.04),vec3(.235,.165,.095),clamp(k*.6+1.3*(broad.a-.35),0.,1.));
  dust=mix(dust,vec3(.055,.037,.021),damp*.8);
  diffuseColor.rgb=dust*(.7+.6*fine.g)*mix(.22,1.,smoothstep(.0,.5,vShell/max(.07,tall)*step(.12,tall)+.35*step(tall,.12)));
} else
#endif
{
  if(vPile<.0004) discard;
  float wool=smoothstep(.3,.7,vNap.y);
  // Hairs grow in tufts, and the tufts wander.
  vec3 q=vCoat;
  vec4 w1=texture2D(napNoise,q.yz*9.+q.x*3.);
  vec4 w2=texture2D(napNoise,q.xz*9.+q.y*3.+.4);
  q+=(vec3(w1.g,w2.g,w1.r)-.5)*mix(.004,.012,wool)*vShell;
  vec3 p=q/mix(pile.z,pile.w,wool);
  vec3 id=floor(p), f=fract(p)-.5;
  vec3 n=normalize(vRest);
  f-=n*dot(f,n);
  float k=grainOf(id);
  float tall=mix(.45,1.,k)*mix(.8+.4*w1.b,.62+.6*w2.b,wool);
  float thick=(1.-vShell/max(.01,tall))*mix(.75,.95,wool);
  if(length(f)>thick) discard;
  float tone=mix(.62,1.12,smoothstep(0.,.85,vShell));
  diffuseColor.rgb*=mix(1.,tone*mix(.86,1.12,fract(k*7.13)),contrast);
}
`

// The coat for a skinned mesh made by herd() in rig.js. `hair` and `wool` are
// how long each is, and `fine` and `lock` how thick, in metres. `soft` below 1
// makes one hair less unlike the next, for a sleek coat. `short` gives
// some bones a shorter coat, as [[bone, share of the length], ...], and the
// hair is cropped close round the eyes, the nostrils and the lips, within
// `clear` metres of them. `mud(x, y, z)` gives, from 0 to 1, how much dried mud
// there is at a place on the animal at rest.
export function pelt(mesh, { shells = 14, hair = 0.011, wool = 0.012, fine = 0.0022, lock = 0.0035, soft = 1, short = [], clear = 0.03, mud = null } = {}) {
  const from = mesh.geometry
  const g = new T.InstancedBufferGeometry()
  g.index = from.index
  for (const [name, a] of Object.entries(from.attributes)) g.setAttribute(name, a)
  g.setAttribute('shell', new T.InstancedBufferAttribute(Float32Array.from({ length: shells }, (_, i) => (i + 0.6) / shells), 1))
  g.instanceCount = shells
  g.setAttribute('flow', smoothed(from))
  g.setAttribute('trim', new T.BufferAttribute(muddied(mesh, cropped(mesh, short, clear), mud), 2))
  const m = coatMaterial()
  if (mud) m.defines.MUD = '.012'
  const pile = { value: new T.Vector4(hair, wool, fine, lock) }
  const dress = m.onBeforeCompile
  m.onBeforeCompile = (s) => {
    dress(s)
    s.uniforms.pile = pile
    s.uniforms.contrast = { value: soft }
    s.vertexShader = vertexHead + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vertex)
    s.fragmentShader = fragmentHead + s.fragmentShader
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', fragment + '\n#include <normal_fragment_maps>')
  }
  m.customProgramCacheKey = () => 'animal-pelt-1'
  const coat = new T.SkinnedMesh(g, m)
  coat.name = mesh.name + ' · hair'
  coat.receiveShadow = true
  coat.castShadow = false
  coat.frustumCulled = false
  coat.boundingSphere = mesh.boundingSphere
  coat.computeBoundingSphere = () => {}
  coat.bind(mesh.skeleton, mesh.bindMatrix)
  mesh.parent.add(coat)
  return coat
}

// The lie of the coat, evened out where one part of the body meets another,
// so that the hair does not stand up in a ring there.
function smoothed({ attributes: { flow, normal, nap }, index }) {
  const n = flow.count, list = index.array
  let lie = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) {
    lie[i * 3] = flow.getX(i)
    lie[i * 3 + 1] = flow.getY(i)
    lie[i * 3 + 2] = flow.getZ(i)
  }
  for (let turn = 0; turn < 7; turn++) {
    const next = lie.slice()
    for (let k = 0; k < list.length; k += 3)
      for (let e = 0; e < 3; e++) {
        const a = list[k + e] * 3, b = list[k + ((e + 1) % 3)] * 3
        for (let j = 0; j < 3; j++) {
          next[a + j] += 0.5 * lie[b + j]
          next[b + j] += 0.5 * lie[a + j]
        }
      }
    for (let i = 0; i < n; i++) {
      const x = next[i * 3], y = next[i * 3 + 1], z = next[i * 3 + 2]
      const nx = normal.getX(i), ny = normal.getY(i), nz = normal.getZ(i)
      const k = x * nx + y * ny + z * nz
      const a = x - nx * k, b = y - ny * k, c = z - nz * k, l = Math.hypot(a, b, c) || 1
      next[i * 3] = a / l
      next[i * 3 + 1] = b / l
      next[i * 3 + 2] = c / l
    }
    lie = next
  }
  const out = new Int8Array(n * 4)
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < 3; j++) out[i * 4 + j] = 126 * lie[i * 3 + j]
    out[i * 4 + 3] = 127 * Math.min(0.98, Math.max(-1, flow.getW(i)))
  }
  return new T.BufferAttribute(out, 4, true)
}

// That share, and beside it how thick the mud lies, from `mud(x, y, z)`. Eyes,
// horn and wet skin stay clean.
function muddied(mesh, trim, mud) {
  const { coat: C, nap: N } = mesh.geometry.attributes
  const out = new Float32Array(trim.length * 2)
  for (let i = 0; i < trim.length; i++) {
    out[i * 2] = trim[i]
    if (mud && N.getW(i) < 0.4) out[i * 2 + 1] = mud(C.getX(i), C.getY(i), C.getZ(i))
  }
  return out
}
// The share of its full length that the coat has at each vertex.
function cropped(mesh, short, clear) {
  const { position: P, nap: N, skinIndex: J, skinWeight: W } = mesh.geometry.attributes
  const out = new Float32Array(P.count).fill(1)
  const share = new Map(short.map(([bone, k]) => [mesh.skeleton.bones.indexOf(bone), k]))
  const bald = []
  for (let i = 0; i < P.count; i++) {
    let k = 0, sum = 0
    for (let j = 0; j < 4; j++) {
      const w = W.getComponent(i, j)
      sum += w
      k += w * (share.get(J.getComponent(i, j)) ?? 1)
    }
    out[i] = sum ? k / sum : 1
    // Eyes, wet noses and bare skin about the head.
    if (N.getX(i) < 0.02 && N.getY(i) < 0.02 && N.getZ(i) < 0.02 && (share.get(J.getX(i)) ?? 1) < 1) bald.push(P.getX(i), P.getY(i), P.getZ(i))
  }
  for (let i = 0; i < P.count; i++) {
    if (out[i] > 0.999 || N.getX(i) + N.getY(i) < 0.02) continue
    let least = clear * clear
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i)
    for (let b = 0; b < bald.length; b += 3) {
      const d = (x - bald[b]) ** 2 + (y - bald[b + 1]) ** 2 + (z - bald[b + 2]) ** 2
      if (d < least) least = d
    }
    const f = Math.sqrt(least) / clear
    out[i] *= 0.12 + 0.88 * f * f * (3 - 2 * f)
  }
  return out
}
