import * as T from 'three'
import { wind } from './craft.js'

// Two planes of flame, fed at different rates by the same clock.
export function blaze() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: { time: wind },
    vertexShader: `
      varying vec2 v;
      varying float seed;
      void main(){
        v=uv;
        // All four corners must use the same phase, including in
        // houses turned through a quarter turn on the street.
        seed=dot(position,normal)*3.7;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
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
        float flame=(light*.96+.11)*edge-y;
        float a=smoothstep(.01,.29,flame)*smoothstep(0.,.088,y);
        vec3 col=mix(vec3(.91,.142,.021),vec3(1.,.53,.048),smoothstep(.05,.33,flame));
        col=mix(col,vec3(1.,.92,.54),smoothstep(.29,.68,flame));
        // Each column sheds an ember at its own speed and height.
        float lane=floor(v.x*14.), phase=hash(vec2(lane,seed));
        float lift=fract(time*(.34+.26*phase)+phase*3.);
        vec2 c=vec2(fract(v.x*14.)-.5-.24*sin(phase*31.+lift*9.), (y-lift)*3.4);
        float spark=(1.-smoothstep(.01,.069,length(c)))*edge*step(.45,phase)*sin(lift*3.14);
        gl_FragColor=vec4(mix(col,vec3(1.,.71,.21),spark),max(spark,.95*a));
      }`,
  })
}
