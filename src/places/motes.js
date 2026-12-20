import * as T from 'three'
import { rng } from '../motion.js'
import { glow, wet } from './craft.js'
import { wind, breeze, gustGLSL, wakeUniforms, wakeGLSL } from '../world/air.js'

// One draw per room or great house. Keep each seed in its patch of light
// and let the grain catch the sun for a moment as it turns.
export function motes(positions, exposure = 1) {
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  const grains = new T.Points(geo, new T.ShaderMaterial({
    uniforms: { wind, glow, wet, breeze, exposure: { value: exposure }, ...wakeUniforms },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: gustGLSL + wakeGLSL + `
      uniform float wind,glow,wet,exposure;
      varying float fade;
      void main(){
        vec3 p=(modelMatrix*vec4(position,1.)).xyz;
        vec3 delta=p-cameraPosition;
        float d2=dot(delta,delta);
        float light=exposure*(1.-glow)*(1.-.88*wet);
        if(d2>196. || light<.01){
          gl_Position=vec4(2.,2.,2.,1.);
          gl_PointSize=1.;
          fade=0.;
          return;
        }
        float seed=dot(position,vec3(18.41,21.4,36.1));
        float grain=fract(seed);
        float t=wind*(.35+.29*grain)+seed;
        vec2 wake=draught(p);
        p.xz+=.1*vec2(sin(t),sin(.61*t+seed))+.29*wake+.22*downwind*streetGust(wind,p.xz);
        p.y+=.129*sin(t*1.31)+.15*length(wake);
        vec4 view=viewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*view;
        gl_PointSize=clamp((5.2+grain*3.2)/max(.1,-view.z),1.,3.4);
        float gleam=.5+.5*sin(1.63*t+sin(seed+wind));
        fade=light*(.09+.59*gleam*gleam)*smoothstep(.45,1.4,-view.z)*(1.-smoothstep(49.,196.,d2));
      }`,
    fragmentShader: `
      varying float fade;
      void main(){
        float dust=1.-smoothstep(.06,.5,length(gl_PointCoord-.5));
        gl_FragColor=vec4(1.,.83,.56,fade*dust);
      }`,
  }))
  grains.name = 'Dust in window light'
  return grains
}

// In the great houses the baked field records the window light in green.
// Reject points outside the wall, on furniture and in deep shade at build time.
export function houseMotes({ windows, map, origin, scale }) {
  const { data, width, height, depth } = map.image
  const r = rng(10139), positions = []
  for (const [x, y, z, w, h, d] of windows) {
    for (let i = 0; i < 276; i++) {
      const u = x + (r() - 0.5) * Math.min(4.4, w * 1.3)
      const v = y + (r() - 0.5) * Math.min(3.9, h * 1.3)
      const a = z + (r() - 0.5) * Math.min(4.4, d * 1.3)
      const X = Math.floor((u - origin.x) * scale.x * width)
      const Y = Math.floor((v - origin.y) * scale.y * height)
      const Z = Math.floor((a - origin.z) * scale.z * depth)
      if (X < 0 || X >= width || Y < 0 || Y >= height || Z < 0 || Z >= depth) continue
      const j = 4 * (X + width * (Y + height * Z))
      if (data[j + 3] > 242 && data[j + 1] > 112 && data[j] < 98) positions.push(u, v, a)
    }
  }
  return motes(positions)
}
