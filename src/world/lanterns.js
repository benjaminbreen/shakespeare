// Light after dark that comes from the houses: horn lanterns at the doors,
// the lamps of the hand-built streets and the windows of lit rooms. The
// nearest dozen are worked out at every point they reach, so a lantern lights
// the wall it hangs on, the paving, the underside of a jetty and whoever
// walks by, and people throw long shadows as they pass. Those further off
// are left to the stored light (radiance.js), which holds two dozen.
//
// The materials read all of this from one small sheet, a texel to a lamp:
//   row 0   place x, y, z and power
//   row 1   the way out of the wall x, z, the kind (0 lantern, 1 window),
//           and one over the square of its reach
//   row 2   people near Will: x, the height of their feet, z, their height
// By day nothing is lit, and the loop is not entered.
import { DataTexture, FloatType, NearestFilter, RGBAFormat, Vector2 } from 'three'
import { heightAt } from './ground.js'
import { waver } from '../places/waver.js'

// The share of lit rooms still awake after the curfew bell.
export const abed = 0.52
const awake = (x, z, storey) => (((storey * 0.618034 + Math.floor((x + z) * 0.156) * 0.754878) % 1) + 1) % 1 < abed

const LAMPS = 12, BODIES = 6, WIDE = 16
const sheet = new Float32Array(WIDE * 3 * 4)
const map = new DataTexture(sheet, WIDE, 3, RGBAFormat, FloatType)
map.minFilter = map.magFilter = NearestFilter
map.needsUpdate = true

// Shared by every lit material (radiance.js) and the last pass (finish.js).
export const lamplight = {
  lampSheet: { value: map },
  // How many lamps are lit, and how many people stand near.
  lampSum: { value: new Vector2() },
}

export const lampReading = `
uniform highp sampler2D lampSheet;
uniform vec2 lampSum;
const vec3 LAMP_HUE=vec3(1.,.47,.155), PANE_HUE=vec3(1.,.56,.235);
`
// The glow a lamp leaves in damp air along a line of sight, as far as what
// the eye rests on: the sum of its light over the line, in closed form, and
// drawn in close about the flame.
export const lampHaze = lampReading + `
vec3 lampAir(vec3 from,vec3 ray,float reach){
  vec3 sum=vec3(0.);
  for(int i=0;i<${LAMPS};i++){
    if(float(i)>=lampSum.x) break;
    vec4 at=texelFetch(lampSheet,ivec2(i,0),0);
    float kind=texelFetch(lampSheet,ivec2(i,1),0).z;
    vec3 v=at.xyz-from;
    float along=dot(v,ray);
    float off=sqrt(max(0.,dot(v,v)-along*along)+(kind>.5?.6:.012));
    sum+=(kind>.5?.12*PANE_HUE:LAMP_HUE)*at.w*(atan((reach-along)/off)+atan(along/off))/(off*(1.+1.6*off*off));
  }
  return sum;
}
`
// How much of a lamp reaches p past the people near Will. Each is a figure
// of standing height: shoes and calves apart, hips, shoulders, neck, head.
export const lampShading = lampReading + `
float lampPast(vec3 p,vec3 l){
  float s=1.;
  vec2 d=l.xz-p.xz;
  float len=dot(d,d)+1e-4;
  for(int i=0;i<${BODIES};i++){
    if(float(i)>=lampSum.y) break;
    vec4 who=texelFetch(lampSheet,ivec2(i,2),0);
    vec2 c=who.xz-p.xz;
    float t=dot(c,d)/len;
    if(t<=0.||t>=.97) continue;
    float h=(p.y+(l.y-p.y)*t-who.y)/who.w;
    if(h>1.04||h<-.08) continue;
    // Nobody stands in their own shadow.
    if(dot(c,c)<.2&&p.y>who.y+.07) continue;
    float off=length(c-d*t);
    float girth=h<.45 ? .085 : h<.83 ? mix(.19,.25,smoothstep(.5,.76,h)) : h<.87 ? .1 : .115*sqrt(max(0.,1.-pow((h-.945)/.1,2.)));
    float across=h<.45 ? abs(off-mix(.13,.085,h/.45)) : off;
    float soft=.012+.11*t/max(.12,1.-t);
    s*=mix(1.,smoothstep(girth-soft,girth+soft,across),min(1.,girth/soft));
  }
  return s;
}
// One lamp at p: rgb is its light and l is set to the way toward it.
vec3 lampOn(int i,vec3 p,out vec3 l){
  vec4 at=texelFetch(lampSheet,ivec2(i,0),0), way=texelFetch(lampSheet,ivec2(i,1),0);
  vec3 v=at.xyz-p;
  float r2=dot(v,v), rim=1.-r2*way.w;
  l=vec3(0.,1.,0.);
  if(rim<=0.) return vec3(0.);
  l=v*inversesqrt(r2+1e-4);
  // Nothing passes back through the wall it hangs on or is set in.
  float out_=dot(-v.xz,way.xy);
  float give;
  if(way.z>.5) give=smoothstep(-.02,.1,out_)*max(0.,dot(-l.xz,way.xy)+.12);
  else{
    // The wall is half a metre behind a door lantern. Its tin cap and
    // floor hold back the light straight above and below.
    give=dot(way.xy,way.xy)>.1 ? smoothstep(-.6,-.5,out_) : 1.;
    give*=(1.-.8*smoothstep(.35,.82,-l.y))*(1.-.62*smoothstep(.945,.985,l.y));
  }
  float power=at.w*give*rim*rim/(r2+(way.z>.5?1.3:.3));
  if(power<.002) return vec3(0.);
  return (way.z>.5?PANE_HUE:LAMP_HUE)*power;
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
const smooth = (x, a, b) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
// Each frame: the nearest of them, wavering, and fading at the edge of the
// dozen so that none comes on or goes out at a step.
export function kindle(t, eye, lanterns, panes) {
  const sum = lamplight.lampSum.value
  if (lanterns < 0.01 && panes < 0.01) {
    sum.set(0, 0)
    return
  }
  for (const l of lit) l.far = Math.hypot(l.x - eye.x, l.z - eye.z) * (l.kind ? 1.3 : 1)
  lit.sort(near)
  const edge = Math.min(40, lit.length > LAMPS ? lit[LAMPS].far : 40)
  let n = 0
  for (const l of lit) {
    if (n === LAMPS || l.far >= edge) break
    const power = l.power * (l.kind ? panes : lanterns * waver(t, l.seed)) * (1 - smooth(l.far, edge * 0.78, edge))
    if (power < 0.004) continue
    const reach = l.kind ? 7 : 9
    sheet.set([l.x, l.y, l.z, power], n * 4)
    sheet.set([l.i, l.k, l.kind, 1 / (reach * reach)], (WIDE + n) * 4)
    n++
  }
  let m = 0
  for (const p of list) {
    if (m === BODIES) break
    sheet.set(p, (2 * WIDE + m++) * 4)
  }
  sum.set(n, n ? m : 0)
  map.needsUpdate = true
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
