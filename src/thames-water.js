import * as T from 'three'

import { toLocal } from './world/thames.js'
import { mooring } from './south/plan.js'

const { sin, cos, atan2, min, abs } = Math

// Where the wherry lies with no one aboard, in Bankside's own numbers: at
// the west stairs (0), the east stairs (1), or across the river at the foot
// of Paul's Wharf stairs ('north'), bow out and stern to the landing.
const paulsWharf = toLocal(mooring.x, mooring.z)
export const berths = { 0: [2.5, -4.9], 1: [26.5, -4.9], north: paulsWharf }

// Turn a heading towards another at a steady rate, slowing as it arrives.
export function swing(a, b, rate, dt) {
  const d = atan2(sin(b - a), cos(b - a))
  return a + Math.sign(d) * min(abs(d), rate * dt, 0.02 + abs(d) * 2.4 * dt)
}
// The wherry's courses: along the bank between the two stairs, out from
// the west stairs to Paul's Wharf, and back in. Paul's Wharf lies upstream
// of these stairs, so the crossing bears west. It keeps clear of the boats
// that sail up and down the reach, which turn east of here.
const outward = [
  [2.5, -4.9],
  [2.1, -10.8],
  [-3.2, -30],
  [-17, -56],
  [-31, -76],
  [paulsWharf[0], paulsWharf[1] + 5],
  paulsWharf,
]
export function wherryCourse(kind, from = 0) {
  const s = from ? -1 : 1
  const along = [
    [from ? 26.5 : 2.5, -4.9],
    [from ? 25.8 : 3.2, -10.6],
    [14.5 - s * 6.6, -16.9],
    [14.5, -18.4],
    [14.5 + s * 6.6, -16.9],
    [from ? 3.2 : 25.8, -10.6],
    [from ? 2.5 : 26.5, -4.9],
  ]
  const points = kind === 'along' ? along : kind === 'out' ? outward : outward.toReversed()
  const path = new T.CatmullRomCurve3(points.map(([x, z]) => new T.Vector3(x, 0, z)))
  // A crossing averages 3.1 m/s. The shorter trip between stairs takes 15 s.
  return { kind, path, time: kind === 'along' ? 15 : path.getLength() / 3.1, elapsed: 0 }
}

export function rowingAt(ride, t, heading, dt) {
  const u = min(1, ride.elapsed / ride.time)
  // Integrate a smooth start and stop, keeping the same journey time.
  // The wherry surges on each pull and glides between strokes.
  const ramp = 1.6
  const near = min(u, 1 - u) * ride.time
  const k = min(near / ramp, 1)
  const pace = k * k * (3 - 2 * k)
  const run = near < ramp ? ramp * k ** 3 * (1 - 0.5 * k) : near - ramp * 0.5
  const part = run / (ride.time - ramp)
  const distance = (u < 0.5 ? part : 1 - part) - 0.061 * pace ** 2 * cos(t * 2.36) / ride.time
  const v = ride.path.getPointAt(distance),
    d = ride.path.getTangentAt(distance)
  return { position: v, heading: swing(heading, atan2(d.x, d.z), 2.6, dt), pace, landed: u === 1 }
}

// A long wash from upstream, two crossing trains and a small wind chop.
// Components are spatial frequencies in Bankside's X,Z, height and rate.
// Both the hulls and the water shader sample these same waves.
export const level = -0.74
export const bands = [
  new T.Vector4(0.45, 0.22, 0.039, -1.63),
  new T.Vector4(-0.31, 0.76, 0.024, 1.86),
  new T.Vector4(1.22, -0.57, 0.016, -2.12),
  new T.Vector4(0.59, 1.61, 0.009, 2.7),
]

export function surfaceAt(x, z, t) {
  let y = level
  for (const b of bands) y += b.z * sin(b.x * x + b.y * z + b.w * t)
  return y
}

// Take the slope along the hull and across its beam. A long trader
// averages over more of a passing crest than a passenger wherry.
export function floatHull(mesh, t, halfLength, halfBeam) {
  const { x, z } = mesh.position
  const fx = sin(mesh.rotation.y), fz = cos(mesh.rotation.y)
  const bow = surfaceAt(x + fx * halfLength, z + fz * halfLength, t)
  const stern = surfaceAt(x - fx * halfLength, z - fz * halfLength, t)
  const port = surfaceAt(x + fz * halfBeam, z - fx * halfBeam, t)
  const starboard = surfaceAt(x - fz * halfBeam, z + fx * halfBeam, t)
  mesh.position.y = (bow + stern + port + starboard) * 0.25 - 0.006
  mesh.rotation.x = (stern - bow) / (2 * halfLength)
  mesh.rotation.z = (port - starboard) / (2 * halfBeam)
}

// The moving traffic on the reach leaves a wake even when reflected
// in the player's view from the opposite bank. Use one water draw.
export const wakes = Array.from({ length: 12 }, () => new T.Vector4(0, 0, 0, 0))
// Live transforms of the hulls on this reach, with the wherry in slot 0.
// Swimmers and their camera use the same dimensions as the boat builders.
export const hulls = []
export function registerHull(index, { position, rotation, scale }, { length, beam, height }) {
  hulls[index] = { position, rotation, l: length * scale.x, w: beam * scale.x, h: height * scale.x }
}
export const strokes = Array.from({ length: 4 }, () => new T.Vector4(0, 0, -10, 0))
const blade = new T.Vector3()
const dipped = [false, false]

// Leave a ring at catch and release. The water carries the marks away
// independently of the wherry, so they follow its course round a turn.
export function bladeTrail(oar, i, t, pull) {
  const side = i ? -1 : 1
  oar.updateMatrix()
  blade.set(side * 1.68, 0, 0).applyMatrix4(oar.matrix).applyMatrix4(oar.parent.matrix)
  const wet = pull > 0.85 && blade.y < surfaceAt(blade.x, blade.z, t) + 0.067
  if (wet !== dipped[i]) {
    if (pull > 0.8) strokes[2 * i + Number(wet)].set(blade.x, blade.z, t, wet ? 1 : 0.73)
    dipped[i] = wet
  }
}

// A few drops at the end of each blade. The same four marks as the
// ripples drive the droplets, with no per-frame allocations.
export function drops(group, time, darkness) {
  const attributes = []
  for (let i = 0; i < strokes.length; i++) {
    for (let j = 0; j < 15; j++) attributes.push(i, j, 0)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(attributes, 3))
  const spray = new T.Points(geometry, new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { time, darkness, strokes: { value: strokes } },
    vertexShader: `
      uniform vec4 strokes[4];
      uniform float time;
      varying float fade;
      void main() {
        vec4 mark = strokes[int(position.x)];
        float t = clamp(time - mark.z, 0., .6);
        float a = position.y * 2.4 + position.x;
        float r = fract(position.y*.617 + a*.101);
        vec2 v = vec2(cos(a),sin(a)) * (.3 + .95*r);
        float y = t * ((2.56 - 1.53*r)*mark.w - 4.905*t);
        vec3 p = vec3(mark.x + v.x*t, ${level} + y, mark.y + v.y*t);
        vec4 eye = modelViewMatrix*vec4(p,1.);
        gl_Position = projectionMatrix*eye;
        gl_PointSize = clamp((25.-17.*r) / max(.5,-eye.z),1.,6.);
        fade = smoothstep(0.,.074,y) * (1.-smoothstep(.32,.56,t));
      }`,
    fragmentShader: `
      varying float fade;
      uniform float darkness;
      void main(){
        float alpha = 1.-smoothstep(.1,.5,length(gl_PointCoord-.5));
        gl_FragColor = vec4(vec3(.89,.97,.98)*(1.-.75*darkness),alpha*fade*.86);
      }`,
  }))
  spray.frustumCulled = false
  spray.name = 'Oar spray'
  group.add(spray)
  return spray
}
