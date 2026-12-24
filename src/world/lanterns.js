// Light after dark that comes from the houses: horn lanterns at the doors,
// the lamps of the hand-built streets and the windows of lit rooms. The
// nearest eight are worked out at every point they reach, so a lantern lights
// the wall it hangs on, the paving, the underside of a jetty and whoever
// walks by, and people throw long shadows as they pass. Those further off
// are left to the stored light (radiance.js), which holds two dozen.
//
// The materials read all of this as four columns of a matrix to two lamps,
// which costs the card far less than a texture would:
//   first    place x, y, z and power
//   second   the way out of the wall x, z, the kind (0 lantern, 1 window),
//            and one over the square of its reach
// and four people to a matrix: x, the height of their feet, z, their height.
// By day nothing is lit, and all of it is passed over.
import { Matrix4, Vector2 } from 'three'
import { heightAt } from './ground.js'
import { waver } from '../places/waver.js'

// The share of lit rooms still awake after the curfew bell.
export const abed = 0.52
const awake = (x, z, storey) => (((storey * 0.618034 + Math.floor((x + z) * 0.156) * 0.754878) % 1) + 1) % 1 < abed

const LAMPS = 8, BODIES = 6
const lamps = [0, 1, 2, 3].map(() => new Matrix4()), folk = [0, 1].map(() => new Matrix4())

// Shared by every lit material (radiance.js) and the last pass (finish.js).
export const lamplight = {
  ...Object.fromEntries(lamps.map((value, i) => ['lampPair' + i, { value }])),
  ...Object.fromEntries(folk.map((value, i) => ['lampFolk' + i, { value }])),
  // How many lamps are lit, and how many people stand near.
  lampSum: { value: new Vector2() },
}
// No loops: see unroll.js. Each lamp and each person is written out in turn.
const each = (n, line) => Array.from({ length: n }, (_, i) => line(i)).join('\n  ')
const place = (i) => `lampPair${i >> 1}[${(i & 1) * 2}]`, manner = (i) => `lampPair${i >> 1}[${(i & 1) * 2 + 1}]`

export const lampReading = `
uniform mat4 lampPair0,lampPair1,lampPair2,lampPair3,lampFolk0,lampFolk1;
uniform vec2 lampSum;
const vec3 LAMP_HUE=vec3(1.,.47,.155), PANE_HUE=vec3(1.,.56,.235);
`
// The glow a lamp leaves in damp air along a line of sight, as far as what
// the eye rests on: the sum of its light over the line, in closed form, and
// drawn in close about the flame.
export const lampHaze = lampReading + `
// An arctangent near enough for a glow.
float turned(float x){return x/(.64+abs(x));}
float lampGlow(vec4 at,float kind,vec3 from,vec3 ray,float reach){
  vec3 v=at.xyz-from;
  float along=dot(v,ray);
  float off2=dot(v,v)-along*along+.012;
  if(off2>16.||kind>.5) return 0.;
  float off=sqrt(off2);
  return at.w*1.57*(turned((reach-along)/off)+turned(along/off))/(off*(1.+1.6*off2));
}
vec3 lampAir(vec3 from,vec3 ray,float reach){
  float sum=0.;
  ${each(LAMPS, (i) => `if(lampSum.x>${i}.) sum+=lampGlow(${place(i)},${manner(i)}.z,from,ray,reach);`)}
  return sum*LAMP_HUE;
}
`
// All the lamps at p on a surface facing n. The sum is taken as plain light,
// without the gloss of each lamp: asking three's own lighting for a dozen
// more lights doubled the graphics time, by day as well as by night. People
// stand in the way of the strongest lamp here, and of that one only as far
// as it outshines the next, so no shadow ends at a line.
export const lampShading = lampReading + `
float lampBehind(vec4 who,vec3 p,vec3 l,vec2 d,float len){
  vec2 c=who.xz-p.xz;
  float t=dot(c,d)/len;
  float h=(p.y+(l.y-p.y)*t-who.y)/who.w;
  // Nobody stands in their own shadow.
  if(t<=0.||t>=.97||h>1.04||h<-.08||(dot(c,c)<.2&&p.y>who.y+.07)) return 1.;
  // A figure of standing height: shoes and calves apart, hips, shoulders,
  // neck, head.
  float off=length(c-d*t);
  float q=(h-.945)*10.;
  float girth=h<.45 ? .085 : h<.83 ? mix(.19,.25,smoothstep(.5,.76,h)) : h<.87 ? .1 : .115*sqrt(max(0.,1.-q*q));
  float across=h<.45 ? abs(off-.13+.1*h) : off;
  float soft=.012+.11*t/max(.12,1.-t);
  return mix(1.,smoothstep(girth-soft,girth+soft,across),min(1.,girth/soft));
}
float lampPast(vec3 p,vec3 l){
  vec2 d=l.xz-p.xz;
  float len=dot(d,d)+1e-4, s=1.;
  ${each(BODIES, (i) => `if(lampSum.y>${i}.) s*=lampBehind(lampFolk${i >> 2}[${i & 3}],p,l,d,len);`)}
  return s;
}
// Add one lamp's light to the sum, and keep the strongest and the next.
void lampAdd(vec4 at,vec4 way,vec3 p,vec3 n,inout vec2 sum,inout vec4 first,inout float next){
  vec3 v=at.xyz-p;
  float r2=dot(v,v);
  if(r2>81.) return;
  float rim=max(0.,1.-r2*way.w);
  v*=inversesqrt(r2+1e-4);
  float from=dot(-v.xz,way.xy), kind=way.z;
  // Nothing passes back through the wall a lamp hangs on or is set in. The
  // wall is half a metre behind a door lantern, whose tin cap and floor
  // hold back the light straight above and below.
  float back=from*sqrt(r2);
  float give=kind>.5 ? smoothstep(-.02,.1,back)*max(0.,from+.12)
    : smoothstep(-.6,-.5,back)*(1.-.8*smoothstep(.35,.82,-v.y))*(1.-.62*smoothstep(.945,.985,v.y));
  // A true point of light would burn out the plaster at its elbow and leave
  // the paving dark. The eye on a night street does not see it so, and this
  // keeps the wall in hand and gives the ground its share.
  give*=at.w*rim*rim*(1.32-.32*kind)/(r2+1.35-.05*kind)*max(0.,dot(v,n));
  sum+=give*vec2(1.-kind,kind);
  if(give>first.w){ next=first.w; first=vec4(at.xyz,give); }
  else next=max(next,give);
}
vec3 lampsOn(vec3 p,vec3 n){
  vec2 sum=vec2(0.);
  vec4 first=vec4(0.);
  float next=0.;
  ${each(LAMPS, (i) => `if(lampSum.x>${i}.) lampAdd(${place(i)},${manner(i)},p,n,sum,first,next);`)}
  if(first.w>.004&&lampSum.y>0.){
    float past=lampPast(p,first.xyz);
    sum*=1.-(1.-past)*first.w/(sum.x+sum.y)*smoothstep(0.,.4,1.-next/first.w);
  }
  return sum.x*LAMP_HUE+sum.y*PANE_HUE;
}
`

const lit = []
// Everything within reach that could be lit, looked over a few times a second.
export function survey(eye, { fixtures = [], doors = [], windows = [], late = false }) {
  lit.length = 0
  const add = (x, y, z, i, k, kind, power) => {
    const d = (x - eye.x) ** 2 + (z - eye.z) ** 2
    if (d < 42 ** 2) lit.push({ x, y, z, i, k, kind, power, seed: Math.abs((x * 0.73 + z * 0.31) % 1), far: 0 })
  }
  for (const [x, y, z, power] of fixtures) add(x, y, z, 0, 0, 0, power)
  for (const [x, y, z, i, k, power] of doors) add(x, y, z, i, k, 0, power)
  for (const [x, z, i, k, wide, upper] of windows)
    if (!late || awake(x, z, upper ? 1 : 0)) add(x, heightAt(x, z) + (upper ? 4.2 : 1.55), z, i, k, 1, (upper ? 0.75 : 1) * Math.min(2.4, wide))
}
const near = (a, b) => a.far - b.far
// The lanterns alight within reach of a point, for a moth.
export const lanternsNear = (x, z, reach) => lit.filter((l) => !l.kind && Math.hypot(l.x - x, l.z - z) < reach && l.y - heightAt(l.x, l.z) < 3.2)
function put(matrix, column, a, b, c, d) {
  const e = matrix.elements, i = column * 4
  e[i] = a
  e[i + 1] = b
  e[i + 2] = c
  e[i + 3] = d
}
const smooth = (x, a, b) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
// Each frame: the nearest of them, wavering, and fading at the edge of the
// eight so that none comes on or goes out at a step.
export function kindle(t, eye, look, lanterns, panes) {
  const sum = lamplight.lampSum.value
  if (lanterns < 0.01 && panes < 0.01) {
    sum.set(0, 0)
    return
  }
  // Those before the lens count for more than those behind it.
  const x = eye.x + 6.5 * look.x, z = eye.z + 6.5 * look.z
  for (const l of lit) l.far = Math.hypot(l.x - x, l.z - z) * (l.kind ? 1.3 : 1)
  lit.sort(near)
  const edge = Math.min(40, lit.length > LAMPS ? lit[LAMPS].far : 40)
  let n = 0
  for (const l of lit) {
    if (n === LAMPS || l.far >= edge) break
    const power = l.power * (l.kind ? panes : lanterns * waver(t, l.seed)) * (1 - smooth(l.far, edge * 0.78, edge))
    if (power < 0.004) continue
    const reach = l.kind ? 7 : 9
    put(lamps[n >> 1], (n & 1) * 2, l.x, l.y, l.z, power)
    put(lamps[n >> 1], (n & 1) * 2 + 1, l.i, l.k, l.kind, 1 / (reach * reach))
    n++
  }
  let m = 0
  for (const p of list) {
    if (m === BODIES) break
    put(folk[m >> 2], m & 3, ...p)
    m++
  }
  sum.set(n, n ? m : 0)
}
// The people whose shadows show: Will, then whoever is nearest to him.
const list = []
export function shadows(will, tall, others) {
  list.length = 0
  if (!will) return
  list.push([will.x, will.y, will.z, tall])
  const close = []
  for (const o of others || []) {
    if (o.away) continue
    const d = (o.x - will.x) ** 2 + (o.z - will.z) ** 2
    if (d < 169 && d > 0.01) close.push([d, o])
  }
  close.sort((a, b) => a[0] - b[0])
  for (const [, o] of close.slice(0, BODIES - 1)) list.push([o.x, o.y ?? heightAt(o.x, o.z), o.z, o.child ? 1.2 : 1.7])
}
