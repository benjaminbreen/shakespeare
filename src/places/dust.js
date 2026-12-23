import * as T from 'three'
import { glow, wet } from './craft.js'
import { floorAt } from '../audio/environment.js'
import { S } from '../settings.js'
import { heightAt } from '../world/ground.js'
import { breeze, gustGLSL } from '../world/air.js'

// Dust kicked up by running feet, and small splashes on wet ground. Every
// puff and drop is one soft round sprite in a single instanced mesh. The
// sprites move in the vertex shader, so a footfall only writes one slot.
const most = 96
const spot = new T.InstancedBufferAttribute(new Float32Array(most * 4), 4),
  push = new T.InstancedBufferAttribute(new Float32Array(most * 4), 4),
  kind = new T.InstancedBufferAttribute(new Float32Array(most * 4), 4),
  tone = new T.InstancedBufferAttribute(new Float32Array(most * 3), 3),
  // The height of the ground where each sprite started.
  base = new T.InstancedBufferAttribute(new Float32Array(most), 1)
for (let i = 0; i < most; i++) spot.setW(i, -1000)
for (const a of [spot, push, kind, tone, base]) a.setUsage(T.DynamicDrawUsage)
let level = 0,
  next = 0,
  until = -1000,
  fresh = false
// How many sprites have been started since the game loaded, and what the
// last footfall was. The playtests read this.
export const dustCount = { puffs: 0, drops: 0, kicks: 0, last: null }
if (globalThis.location?.search.includes('check')) window.dustCheck = dustCount

const vertex = `
${gustGLSL}
attribute vec4 spot, push, kind;
attribute vec3 tone;
attribute float base;
uniform float now;
varying vec2 corner;
varying float fade;
varying vec3 colour;
#include <fog_pars_vertex>
void main(){
  float age=now-spot.w, life=kind.x;
  float k=clamp(age/life,0.,1.);
  corner=position.xy;
  colour=tone;
  fade=0.;
  vec3 p=spot.xyz;
  float size=0.;
  if(age>=0.&&age<life){
    if(kind.w>.5){
      // A drop flies up and out, then falls back.
      p+=push.xyz*age;
      p.y=max(base+.012,spot.y+push.y*age-4.9*age*age);
      size=push.w*(1.-.4*k);
      fade=kind.z*(1.-k*k);
    } else {
      // Dust leaves the foot fast and slows. It swells and thins as it goes.
      p+=push.xyz*(1.-exp(-3.2*age))/3.2;
      p.xz+=downwind*streetGust(spot.w,spot.xz)*age*smoothstep(0.,.65,k);
      size=push.w*(1.+kind.y*sqrt(k));
      p.y=max(p.y,base+size*.6);
      fade=kind.z*smoothstep(0.,.08,k)*pow(1.-k,1.5);
    }
  }
  // Dust lies low: wider than it is tall.
  vec4 mvPosition=viewMatrix*vec4(p,1.);
  mvPosition.xy+=position.xy*size*(kind.w>.5 ? vec2(1.) : vec2(1.3,.75));
  gl_Position=projectionMatrix*mvPosition;
  #include <fog_vertex>
}`
const fragment = `
uniform float daylight;
varying vec2 corner;
varying float fade;
varying vec3 colour;
#include <fog_pars_fragment>
void main(){
  float soft=1.-smoothstep(0.,1.,length(corner));
  float a=fade*soft;
  if(a<.003) discard;
  gl_FragColor=vec4(colour*daylight,a);
  #include <fog_fragment>
}`

// One sprite. v is its first velocity, size its first radius.
function start(t, x, y, z, vx, vy, vz, size, life, grow, alpha, drop, r, g, b) {
  const i = next
  next = (next + 1) % most
  spot.setXYZW(i, x, y, z, t)
  push.setXYZW(i, vx, vy, vz, size)
  kind.setXYZW(i, life, grow, alpha, drop ? 1 : 0)
  tone.setXYZ(i, r, g, b)
  base.setX(i, level)
  until = Math.max(until, t + life)
  fresh = true
  dustCount[drop ? 'drops' : 'puffs']++
}
const rand = (a, b) => a + Math.random() * (b - a)

// Called for every footfall, whether or not sound is on.
//   event    'step', 'launch', 'land' or 'scuff'
//   s        whoever made it: x, z, speed and, if known, vx, vz and motion
//   point    the foot's own place on the ground, if known
//   state    what the game told the sound engine: district, p, t, room, deck, ride
// Walking raises almost nothing. Running, skidding and landing raise dust
// on dry earth and dusty paving, and splashes when the ground is wet.
// Rooms and boards raise neither.
export function kick(event, s, point, state) {
  const amount = S.motion.dust
  if (!amount || !state || state.ride) return
  const m = s.motion
  if (event === 'step' && (s.freeFeet || m?.air || m?.climb || m?.squat)) return
  if (event === 'rung') return
  const at = point && Number.isFinite(point.x) ? point : Number.isFinite(s.x) ? s : state.p
  const { district } = state
  const mine = !s.index && Math.hypot(at.x - state.p.x, at.z - state.p.z) < 1.5
  const room = district ? district.roomAt(at.x, at.z)?.key : state.room
  if (room) return
  const ground = floorAt(district, room, at.x, at.z, mine && state.deck)
  if (ground === 'wood' || ground === 'mat') return
  const speed = s.speed || 0
  // 0 at a walk, 1 at a run. Will walks at 2.1 m/s and runs at 5.2.
  const run = Math.min(1, Math.max(0, (speed - 2.7) / 2.3))
  // How hard the ground was struck, from 0 to 1.
  const hit =
    event === 'land' ? 1 : event === 'scuff' ? 0.85 : event === 'launch' ? 0.55 : 0.04 + 0.75 * run ** 1.5
  dustCount.kicks++
  dustCount.last = [event, ground, +speed.toFixed(2), +hit.toFixed(2)]
  level = district ? heightAt(at.x, at.z) : 0
  const t = state.t,
    y = (district ? 0.02 : 0.06) + level
  // The way the walker is going. Dust and water are thrown back from it.
  const going = Math.hypot(s.vx || 0, s.vz || 0) || 1,
    dx = (s.vx || 0) / going,
    dz = (s.vz || 0) / going
  const rain = wet.value
  if (rain > 0.25) {
    const n = Math.round(hit * rain * amount * 5 + Math.random() * 0.6)
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283,
        out = rand(0.4, 1.3) * (0.5 + hit)
      start(
        t,
        at.x + Math.cos(a) * 0.05,
        y,
        at.z + Math.sin(a) * 0.05,
        Math.cos(a) * out - dx * 0.3,
        rand(0.9, 1.9) * (0.55 + 0.45 * hit),
        Math.sin(a) * out - dz * 0.3,
        rand(0.02, 0.042),
        rand(0.28, 0.42),
        0,
        0.6,
        true,
        0.6,
        0.68,
        0.76,
      )
    }
    // A hard footfall also throws a low sheet of spray.
    if (hit * rain * amount > 0.3)
      start(t, at.x, y + 0.02, at.z, -dx * 0.5, 0.25, -dz * 0.5, 0.1, 0.34, 1.6, 0.3 * hit * rain, false, 0.6, 0.68, 0.76)
  }
  const dry = 1 - rain
  const dusty = ground === 'dirt' ? 1 : ground === 'stone' ? 0.5 : 0.14
  const raised = hit * dusty * dry
  if (raised < 0.06) return
  const n = Math.min(7, Math.round(raised * amount * (event === 'step' ? 3 : 6) + Math.random() * 0.55))
  const pale = ground === 'stone'
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283,
      ring = event === 'step' ? 0.25 : 0.9
    const tint = rand(0.85, 1.1)
    start(
      t,
      at.x + Math.cos(a) * rand(0.03, 0.16),
      y + 0.03,
      at.z + Math.sin(a) * rand(0.03, 0.16),
      Math.cos(a) * ring * rand(0.4, 1) - dx * rand(0.2, 0.7) * (event === 'step' ? 1 : 0.3),
      rand(0.12, 0.42),
      Math.sin(a) * ring * rand(0.4, 1) - dz * rand(0.2, 0.7) * (event === 'step' ? 1 : 0.3),
      rand(0.09, 0.14) * (0.8 + 0.5 * raised),
      rand(0.8, 1.35),
      rand(1.6, 2.4),
      Math.min(0.72, (0.26 + 0.46 * raised) * Math.min(1.5, amount)),
      false,
      (pale ? 0.43 : 0.44) * tint,
      (pale ? 0.4 : 0.37) * tint,
      (pale ? 0.35 : 0.27) * tint,
    )
  }
}

// Make the mesh. The returned function is called once a frame with the
// game clock.
export function dust(scene) {
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  g.setIndex([0, 1, 2, 0, 2, 3])
  g.setAttribute('spot', spot)
  g.setAttribute('push', push)
  g.setAttribute('kind', kind)
  g.setAttribute('tone', tone)
  g.setAttribute('base', base)
  g.instanceCount = most
  const uniforms = T.UniformsUtils.merge([T.UniformsLib.fog, { now: { value: 0 }, daylight: { value: 1 } }])
  uniforms.breeze = breeze
  const mesh = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms,
      vertexShader: vertex,
      fragmentShader: fragment,
      fog: true,
      transparent: true,
      depthWrite: false,
      // Leave the picture's alpha alone. It carries the wet film.
      blending: T.CustomBlending,
      blendSrc: T.SrcAlphaFactor,
      blendDst: T.OneMinusSrcAlphaFactor,
      blendSrcAlpha: T.ZeroFactor,
      blendDstAlpha: T.OneFactor,
    }),
  )
  mesh.name = 'Dust and splashes'
  mesh.frustumCulled = false
  mesh.renderOrder = 3
  mesh.visible = false
  scene.add(mesh)
  dustCount.mesh = mesh
  return (t) => {
    if (fresh) {
      for (const a of [spot, push, kind, tone, base]) a.needsUpdate = true
      fresh = false
    }
    // If the clock has gone back, as on a new day, let the old sprites go.
    if (until > t + 5) until = t
    mesh.visible = t < until
    uniforms.now.value = t
    uniforms.daylight.value = (1 - 0.8 * glow.value) * (1 - 0.25 * wet.value)
  }
}
