import { DoubleSide, MeshBasicMaterial } from 'three'
import { wind, wakeUniforms, wakeGLSL } from '../world/air.js'
import { S } from '../settings.js'
import { glow } from './craft.js'

// One warm base and a narrow tip. Store height above the wick and fraction
// of the flame in the unused UVs. Lantern glass and coals in the same batch
// keep positive texture coordinates and never bend.
export function candleFlame(b, x, y, z, h) {
  const start = b.bins.get('flame')?.pos.length || 0
  b.cyl(x, y + h * 0.16, z, h * 0.229, h * 0.093, h * 0.32, 0xffd473, 7, null, 'flame')
  b.cyl(x, y + h * 0.66, z, h * 0.016, h * 0.229, h * 0.68, 0xfff7d0, 7, null, 'flame')
  const { pos, uv } = b.bins.get('flame')
  const floor = b.frame.elements[13] + y
  for (let i = start; i < pos.length; i += 3) {
    const height = Math.max(0, pos[i + 1] - floor)
    uv[i / 3 * 2] = -1 - height
    uv[i / 3 * 2 + 1] = height / h
  }
}

// The horn or glass of a lantern that hangs out of doors. `draw` lays the
// panes in the 'flame' skin. By day nobody has lit it, and it shows as dull
// horn; it comes alight as the street darkens.
export const HORN = 9
export function hornPanes(b, draw) {
  const start = b.bins.get('flame')?.uv.length || 0
  draw()
  const { uv } = b.bins.get('flame')
  for (let i = start; i < uv.length; i += 2) uv[i] = HORN
}

const unlit = (horn) => `vColor.rgb=mix(vec3(${horn}),vColor.rgb,smoothstep(.2,.62,hours));`
// The same panes in a skin of their own, for Bankside's lane.
export function lanternGlass(config) {
  const m = new MeshBasicMaterial(config)
  m.onBeforeCompile = (s) => {
    s.uniforms.hours = glow
    s.vertexShader = 'uniform float hours;\n' + s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n' + unlit('.1,.068,.034'))
  }
  return m
}

export const flicker = { get value() { return S.light.flicker } }
export function flameMaterial() {
  const m = new MeshBasicMaterial({ color: 0xffdeb0, vertexColors: true, side: DoubleSide })
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, wakeUniforms, { wind, flicker, hours: glow })
    s.vertexShader = wakeGLSL + 'uniform float wind,flicker,hours;\n' + s.vertexShader.replace(
      '#include <begin_vertex>', `#include <begin_vertex>
        if (uv.x > ${HORN - 1}.) ${unlit('.15,.135,.115')}
        if (uv.x < -1. && flicker>0.) {
          vec3 at = (modelMatrix*vec4(position,1.)).xyz;
          vec3 delta = cameraPosition-at;
          if(dot(delta,delta)<22.*22.){
            float phase=dot(at.xz,vec2(2.37,5.86));
            float t=wind*5.1+phase;
            float flutter=.64*sin(t)+.36*sin(2.17*t+phase);
            vec2 flow=draught(at);
            vec2 tilt=.85*flow+.16*vec2(flutter,.71*sin(t*1.43));
            vec3 bend=vec3(tilt.x,.13*flutter-.41*length(flow),tilt.y);
            transformed+=(-1.-uv.x)*uv.y*min(flicker,1.4)*(bend*mat3(modelMatrix));
            vColor.rgb*=vec3(2.6,1.65,1.2)*(1.+(.14*flutter-.3*length(flow))*flicker);
          }
        }`)
  }
  return m
}
