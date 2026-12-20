import * as T from 'three'
import { wind, glow } from './craft.js'
import { S } from '../settings.js'
import { flicker } from './wicks.js'
import { wakeGLSL, wakeUniforms } from '../world/air.js'

// Two planes of flame, fed at different rates by the same clock.
export function blaze() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: { time: wind, flicker, ...wakeUniforms },
    vertexShader: wakeGLSL + `
      uniform float flicker;
      varying vec2 v;
      varying float seed;
      void main(){
        v=uv;
        // All four corners must use the same phase, including in
        // houses turned through a quarter turn on the street.
        seed=dot(position,normal)*3.7;
        vec4 p=modelMatrix*vec4(position,1.);
        p.xz+=.16*uv.y*flicker*draught(p.xyz);
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader: `
      varying vec2 v;
      varying float seed;
      uniform float time;
      float hash(vec2 p) {return fract(sin(dot(p,vec2(17.63,93.12)))*3719.78);}
      float noise(vec2 p){
        vec2 q=floor(p), f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(q),hash(q+vec2(1.,0.)),f.x),
                   mix(hash(q+vec2(0.,1.)),hash(q+1.),f.x),f.y);
      }
      void main(){
        float y=v.y, t=time*2.56+seed;
        float x=v.x+y*(.048*sin(v.x*12.-t+3.*y)+.036*sin(t*1.8+y*9.));
        vec2 p=vec2(x*9.+seed,y*2.48-t);
        float twist=noise(p*.7+vec2(t*.28,.0))-.5;
        p.x+=twist*y*2.;
        float light=noise(p)*.57+noise(p*1.87)*.31+noise(p*4.09)*.12;
        float edge=1.-smoothstep(.57,.99,abs(v.x*2.-1.));
        // Dark gaps between the logs keep the base from turning into one
        // strip of white. The hotter cores rise at uneven intervals.
        float fuel=.5+.5*sin(v.x*31.416+seed+.57*sin(t*.47));
        float flame=(light*1.24-.15+.16*fuel)*edge-y;
        flame-=.29*(1.-fuel)*(1.-smoothstep(.07,.37,y));
        float a=smoothstep(.015,.197,flame)*smoothstep(0.,.088,y);
        vec3 col=mix(vec3(.91,.142,.021),vec3(1.,.53,.048),smoothstep(.05,.33,flame));
        col=mix(col,vec3(1.,.92,.54),smoothstep(.28,.73,flame));
        // Each column sheds an ember at its own speed and height.
        float lane=floor(v.x*14.), phase=hash(vec2(lane,seed));
        float lift=fract(time*(.34+.26*phase)+phase*3.);
        vec2 c=vec2(fract(v.x*14.)-.5-.24*sin(phase*31.+lift*9.), (y-lift)*3.4);
        float spark=(1.-smoothstep(.01,.069,length(c)))*edge*step(.45,phase)*sin(lift*3.14);
        gl_FragColor=vec4(mix(col,vec3(1.,.71,.21),spark),max(spark,.95*a));
      }`,
  })
}

// One batch for all the lantern glass and candle halos in a street room.
// The wick stays on its stand while the tip bends and shortens in a draught.
export function lamplight(lamps) {
  const pos = [], uv = [], kind = []
  for (const lamp of lamps) {
    if (!lamp.kind) continue
    if (lamp.kind === 'wick') {
      const start = uv.length
      lamp.douse = () => {
        // All six vertices share one position. The UV offset opens the halo.
        const attr = g.attributes.uv
        attr.array.fill(0,start,start+12)
        attr.addUpdateRange(start,12)
        attr.needsUpdate = true
      }
    }
    for (const [x, y] of [[-1,-1], [1,-1], [1,1], [-1,-1], [1,1], [-1,1]]) {
      pos.push(...lamp.local)
      uv.push(x, y)
      kind.push(lamp.kind === 'wick' ? 1 : 0)
    }
  }
  if (!pos.length) return
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('wick', new T.Float32BufferAttribute(kind, 1))
  const m = new T.ShaderMaterial({
    uniforms: {
      time: wind, evening: glow,
      flicker, ...wakeUniforms,
      lamps: { get value() { return S.light.lamps * S.light.flare } },
    },
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: wakeGLSL + `
      attribute float wick;
      uniform float flicker;
      varying vec2 draft;
      varying vec2 st;
      varying float candle, phase;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        phase=dot(position.xz,vec2(2.37,5.86));
        candle=wick;
        vec2 v=draught((modelMatrix*vec4(position,1.)).xyz)*wick*min(flicker,1.4);
        draft=vec2((mat3(viewMatrix)*vec3(v.x,0.,v.y)).x,length(v));
        st=uv;
        p.xy+=st*mix(.49,.25,wick);
        p.z+=mix(.144,.019,wick);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `
      uniform float time, evening, flicker, lamps;
      varying vec2 draft;
      varying vec2 st;
      varying float candle, phase;
      void main(){
        float t=time*5.1+phase;
        float breath=flicker*(.64*sin(t)+.36*sin(2.17*t+phase));
        vec2 p=st;
        p.x+=.021*breath-.084*draft.x;
        float r=length(p);
        float haze=pow(max(0.,1.-r),3.4)*(.14+.18*evening+.032*breath);
        vec3 colour=vec3(1.,.46,.084)*haze*lamps;
        if(candle>.5){
          float h=clamp((st.y+.15)/(.31+.041*breath-.128*draft.y),0.,1.);
          float width=.074*sqrt(h)*(1.-h)*2.45;
          float x=abs(st.x-h*h*(.044*breath+.21*draft.x));
          float edge=1.-smoothstep(width*.39,width+.004,x);
          colour+=vec3(1.,.85-h*.34,.23)*edge*smoothstep(.0,.22,h)*(1.-smoothstep(.76,1.,h));
        }
        gl_FragColor=vec4(colour,1.);
      }`,
  })
  return new T.Mesh(g, m)
}
