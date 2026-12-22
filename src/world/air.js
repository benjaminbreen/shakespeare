import { unroll } from './unroll.js'
// The weather pass sets these once per frame. The same gust travels across
// the street at about 4 m/s, reaching loose linen before the heavier boards.
export const wind = { value: 0 }, breeze = { value: 0.3 }, indoors = { value: 0 }

export function streetGust(t, x, z) {
  const phase = 0.87 * t - 0.196 * x - 0.094 * z
  const pulse = 0.5 + 0.5 * Math.sin(phase + 0.45 * Math.sin(0.39 * t - 0.05 * x + 0.106 * z))
  return breeze.value * (0.08 + 0.92 * pulse * pulse)
}

// Use shelter for Will. Exterior scenery still moves when seen through a window.
export function gust(t, x = 0, z = 0) {
  return streetGust(t, x, z) * (1 - indoors.value)
}

export const gustGLSL = `
uniform float breeze;
const vec2 downwind = vec2(.90,.43);
float streetGust(float t, vec2 at) {
  float phase = .87*t - dot(at,vec2(.196,.094));
  float pulse = .5 + .5*sin(phase + .45*sin(.39*t + dot(at,vec2(-.05,.106))));
  return breeze*(.08 + .92*pulse*pulse);
}`

// A little air trails each moving body. Four slots cover Will and the
// nearest walkers. No scene queries, per-light updates or particle simulation.
const wakes = new Float32Array(16)
const level = { value: 0 }
export const wakeUniforms = { wakes: { value: wakes }, wakeLevel: level }
const closest = [null, null, null], range = new Float32Array(3)
const servants = new WeakMap()
function consider(p, s) {
  const d = (s.x - p.x) ** 2 + (s.z - p.z) ** 2
  if (d >= range[2]) return
  let i = 2
  while (i && d < range[i - 1]) {
    range[i] = range[i - 1]
    closest[i] = closest[i - 1]
    i--
  }
  range[i] = d
  closest[i] = s
}
export function stirAir(p, walker, folk, dt, staff) {
  level.value = p.y
  closest.fill(null)
  range.fill(36)
  if (walker) {
    for (const s of folk) if (!s.away && s.speed > 0.12) consider(p, s)
  }
  // Household routines move the root directly, without a velocity record.
  // Ignore a change of scene, floor or guard.
  if (staff) {
    for (const { root } of staff) {
      const { x, y, z } = root.position
      let s = servants.get(root)
      if (!s) {
        s = { x, z, vx: 0, vz: 0, visible: false }
        servants.set(root, s)
      }
      const dx = x - s.x, dz = z - s.z
      const moved = s.visible && root.visible && Math.abs(y - p.y) < 1.5 && (dx || dz)
      s.x = x
      s.z = z
      s.visible = root.visible
      if (!walker || !moved || dt <= 0) continue
      s.vx = dx / dt
      s.vz = dz / dt
      const speed2 = s.vx * s.vx + s.vz * s.vz
      if (speed2 > 0.12 ** 2 && speed2 < 36) consider(p, s)
    }
  }
  const decay = walker ? 0 : Math.exp(-10 * dt)
  for (let i = 0; i < 4; i++) {
    const s = i ? closest[i - 1] : walker, k = 4 * i
    if (s) {
      wakes[k] = s.x - 0.14 * s.vx
      wakes[k + 1] = s.z - 0.14 * s.vz
      wakes[k + 2] = s.vx
      wakes[k + 3] = s.vz
    } else {
      wakes[k + 2] *= decay
      wakes[k + 3] *= decay
    }
  }
}

export const wakeGLSL = unroll(`
uniform vec4 wakes[4];
uniform float wakeLevel;
vec2 draught(vec3 p) {
  vec2 v = vec2(0.);
  for(int i=0;i<4;i++){
    vec2 d = p.xz-wakes[i].xy;
    v += wakes[i].zw * (1.-smoothstep(.08,2.8,dot(d,d)));
  }
  return v * (1.-smoothstep(1.15,1.85,abs(p.y-wakeLevel-1.))) / (1.8+length(v));
}`)
