// The city already pays for four lights. Reassign up to two of them
// while a light is in hand or a fire is burning near the camera.
import * as T from 'three'
import { strength } from './fire.js'

const glows = []
let fire, time

export function firelight(t, lamps) {
  for (let i = 0; i < glows.length; i++) {
    const l = lamps[lamps.length - 1 - i],
      g = glows[i]
    l.color.setHex(g.hand ? 0xffad58 : 0xff812d)
    l.intensity = g.power * (0.98 + 0.08 * Math.sin(13 * t + i) + 0.084 * Math.sin(21.2 * t))
    l.position.set(g.x, g.y, g.z)
  }
}

function makeFire(scene) {
  time = { value: 0 }
  const material = new T.ShaderMaterial({
    uniforms: { time },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    vertexShader: `
      varying vec2 st;
      varying float seed;
      void main(){
        st=uv;
        vec4 p=instanceMatrix[3];
        seed=dot(p.xz,vec2(.29,.58));
        // Follow the plane of a hanging. A rotating sprite would slice
        // through both the cloth and the wall as the camera turns.
        vec3 right=vec3(viewMatrix[0].x,viewMatrix[1].x,viewMatrix[2].x);
        vec3 axis=instanceMatrix[0].xyz;
        if(instanceMatrix[2].z==0.) axis=right*axis.x;
        p.xyz+=position.x*axis;
        p.y+=uv.y*instanceMatrix[1].y;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader: `
      uniform float time;
      varying vec2 st;
      varying float seed;
      float hash(vec2 p){
        vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
        v+=dot(v,v.yzx+33.33);
        return fract((v.x+v.y)*v.z);
      }
      float noise(vec2 p){
        vec2 i=floor(p),u=fract(p);
        u=u*u*(3.-2.*u);
        return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),
                   mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
      }
      void main(){
        float y=st.y, t=seed+time, x=st.x-.5;
        float n=noise(vec2(6.*x+seed,7.*y-2.5*t));
        float m=noise(vec2(14.*x+3.*n,14.*y-5.*t));
        float r=abs(x+(n-.5)*(.12+.3*y));
        float l=noise(vec2(22.*x+m,12.*y-6.*t));
        float plume=.87-r*3.1-2.24*y+.82*(m-.45)+.61*(n-.3)+.33*l;
        float flame=smoothstep(-.16,.13,plume);
        float ash=1.-smoothstep(.0,.18,y);
        flame*=1.-ash*.4;
        vec3 hot=mix(vec3(1.25,.061,.006),vec3(2.,.51,.024),smoothstep(.02,.42,plume));
        hot=mix(hot,vec3(2.3,1.14,.34),smoothstep(.53,1.,plume));
        float mist=(.36+.6*n)*smoothstep(.12,.31,y)*(1.-smoothstep(.47,1.,y))*
          (1.-smoothstep(.1,.45,r+.22*(.5-m)));
        vec3 rgb=mix(vec3(.065,.044,.038),hot,flame);
        float a=(mist+flame*(1.-mist))*smoothstep(0.,.055,y)*(1.-smoothstep(.42,.5,abs(x)));
        a*=smoothstep(-.012,.079,y+.082*(m-.52));
        rgb=mix(rgb,vec3(1.35,.19,.01),ash*.81);
        vec2 ember=vec2(11.*x+.41*n,5.*y-2.6*t);
        float coal=(1.-smoothstep(.009,.057,length(fract(ember)-.5)))*
            step(.81,hash(floor(ember)))*smoothstep(.14,.29,y)*(1.-smoothstep(.51,.78,y));
        rgb=mix(rgb,vec3(2.,.57,.034),coal);
        a=max(a,coal);
        if(a<.012) discard;
        gl_FragColor=vec4(rgb,a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  fire = new T.InstancedMesh(new T.PlaneGeometry(), material, 72)
  fire.name = 'Smoke and flames'
  fire.frustumCulled = false
  fire.renderOrder = 3
  scene.add(fire)
}
const matrix = new T.Matrix4()
export function showFire(scene, t, player, sources, lit) {
  glows.length = 0
  if (fire) fire.visible = false
  function glow(x, y, z, power, hand = false) {
    const distance = (x - player.x) ** 2 + (y - player.y - 1) ** 2 + (z - player.z) ** 2
    if (distance > 100) return
    const cost = hand ? -1 : distance / power
    if (glows.length === 2 && glows[1].cost <= cost) return
    const i = glows.length && glows[0].cost < cost ? 1 : 0
    if (!i && glows[0]) glows[1] = glows[0]
    glows[i] = { x, y, z, power, hand, cost }
  }
  for (const s of sources) glow(s.x, s.y + 0.06, s.z, s.kind === 'log' ? 3.7 : 1.57, s.held)
  if (!lit.length) return
  if (!fire) makeFire(scene)
  time.value = t
  fire.count = 0
  for (const f of lit) {
    if (!f.group.visible || f.age == null) continue
    if (fire.count >= 72 || (f.x - player.x) ** 2 + (f.z - player.z) ** 2 > 44 * 44) continue
    const high = f.kind === 'hanging' || f.kind === 'timber'
    const amount = Math.sqrt(Math.max(0, strength(f)))
    const size = amount * (high ? 1.23 : f.kind === 'seat' ? 0.71 : 1.03)
    const vertical = high && f.d < .24
    const y = f.y - (high ? f.h * .5 + .06 : .11)
    const a = f.yaw,
      dx = Math.sin(a),
      dz = Math.cos(a)
    const face = vertical ? 0.16 : 0
    const x = f.x + face * dx
    const z = f.z + face * dz
    glow(x + 0.16 * dx, y + 0.62, z + 0.16 * dz, 5.5 * amount)
    const pulse = Math.sin(f.x * 3.5 + f.z * 0.8 + 1.6 * t)
    for (const sign of [-1, 1]) {
      const u = sign * Math.min(f.w * 0.22, 0.36),
        v = sign * Math.min(f.d * 0.21, 0.31)
      matrix
        .makeScale(size, size * (2.13 + 0.32 * pulse * sign), 1)
        .setPosition(x + dz * u + dx * v, y + 0.074 * sign * pulse, z - dx * u + dz * v)
      if (vertical) {
        matrix.elements[0] = dz*size
        matrix.elements[2] = -dx*size
      } else matrix.elements[10] = 0
      fire.setMatrixAt(fire.count++, matrix)
    }
  }
  fire.instanceMatrix.needsUpdate = fire.visible = !!fire.count
}
