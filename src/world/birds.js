// Birds over the town. Red kites and ravens were London's scavengers,
// protected by statute because they cleared the streets of offal, and
// foreign visitors remarked on how many there were and how bold. The
// kite is known by its long angled wings and forked tail, the raven by
// its wedge tail and steady beat.
//
// Every bird is one instance of a flat paper shape. The shader flies
// them: each circles a spot of its own, and the spots repeat every
// `tile` metres, so the sky is stocked wherever Will goes and nothing
// has to be moved from frame to frame.
import * as T from 'three'
import { rng } from './random.js'
import { wind } from './air.js'
import { glow, wet } from '../places/craft.js'

const tile = 360

// Half a bird, seen from above: x out along the wing, z towards the
// beak. Each row is a triangle of [x, z] points and a colour name.
const kite = {
  body: [[0, 0.33, 0.07, 0.12, 0, -0.22], 'head'],
  back: [[0, -0.22, 0.07, 0.12, 0.05, -0.2], 'rufous'],
  arm: [[0.07, 0.16, 0.45, 0.24, 0.42, -0.02], 'brown'],
  armRear: [[0.07, 0.16, 0.42, -0.02, 0.06, -0.08], 'brown'],
  hand: [[0.45, 0.24, 1, -0.1, 0.95, -0.22], 'black'],
  handRear: [[0.45, 0.24, 0.95, -0.22, 0.42, -0.02], 'pale'],
  tail: [[0, -0.2, 0.05, -0.2, 0.2, -0.64], 'rufous'],
  fork: [[0, -0.2, 0.2, -0.64, 0, -0.44], 'rufous'],
}
// The same triangles pulled into a raven: broad fingered wings held
// straight, a heavy head and a wedge of tail.
const raven = {
  body: [[0, 0.36, 0.09, 0.12, 0, -0.2], 'black'],
  back: [[0, -0.2, 0.09, 0.12, 0.07, -0.18], 'black'],
  arm: [[0.09, 0.17, 0.5, 0.17, 0.5, -0.14], 'black'],
  armRear: [[0.09, 0.17, 0.5, -0.14, 0.08, -0.1], 'black'],
  hand: [[0.5, 0.17, 1, 0.02, 0.96, -0.16], 'black'],
  handRear: [[0.5, 0.17, 0.96, -0.16, 0.5, -0.14], 'black'],
  tail: [[0, -0.18, 0.07, -0.18, 0.11, -0.46], 'black'],
  fork: [[0, -0.18, 0.11, -0.46, 0, -0.56], 'black'],
}
// Seen against the sky a bird is mostly a dark shape. These are linear
// values, kept low so the colour only shows close to.
const paint = {
  head: [0.3, 0.29, 0.26],
  rufous: [0.24, 0.085, 0.03],
  brown: [0.06, 0.04, 0.028],
  black: [0.012, 0.011, 0.011],
  pale: [0.26, 0.23, 0.19],
}

export function birds(scene) {
  const position = [], other = [], tint = []
  for (const key of Object.keys(kite))
    for (const side of [-1, 1]) {
      const [a, colour] = kite[key], [b] = raven[key]
      for (let i = 0; i < 6; i += 2) {
        position.push(side * a[i], 0, a[i + 1])
        other.push(side * b[i], 0, b[i + 1])
        tint.push(...paint[colour])
      }
    }
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('other', new T.Float32BufferAttribute(other, 3))
  g.setAttribute('tint', new T.Float32BufferAttribute(tint, 3))
  const r = rng(1593), home = [], trait = []
  const flock = (count, kind, low, high, tight, wide, span) => {
    for (let i = 0; i < count; i++) {
      home.push(r() * tile, low + r() * (high - low), r() * tile, tight + r() * (wide - tight))
      trait.push((kind ? 11 : 7.5) + 2.5 * r(), r() * 40, kind, span * (0.9 + 0.2 * r()))
    }
  }
  // Kites wheel low over the roofs, a few higher. Ravens cross above.
  flock(30, 0, 20, 52, 14, 40, 0.95)
  flock(6, 0, 60, 110, 40, 80, 0.95)
  flock(14, 1, 28, 70, 50, 120, 0.68)
  g.setAttribute('home', new T.InstancedBufferAttribute(new Float32Array(home), 4))
  g.setAttribute('trait', new T.InstancedBufferAttribute(new Float32Array(trait), 4))
  g.instanceCount = home.length / 4
  const eye = { value: new T.Vector3() }
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    // No fog: it would bleach a far bird to the pale of the horizon
    // against the blue above it. A bird shrinks away at the edge instead.
    uniforms: { wind, hours: glow, wet, eye },
    vertexShader: `
      attribute vec3 other, tint;
      attribute vec4 home, trait;
      uniform float wind, hours, wet;
      uniform vec3 eye;
      varying vec3 hue;
      void main(){
        float kind=trait.z, phase=trait.y;
        // They roost at dusk, and half of them sit out the rain.
        float out_=(1.-smoothstep(.3,.6,hours))*(1.-step(20.,phase)*smoothstep(.4,.8,wet));
        float reach=abs(position.x);
        // The spot a bird circles drifts slowly and repeats across the land.
        vec2 spot=home.xz+26.*vec2(sin(wind*.021+phase),cos(wind*.017+1.7*phase));
        spot=eye.xz+mod(spot-eye.xz+${tile / 2}.,${tile}.)-${tile / 2}.;
        out_*=1.-smoothstep(${tile / 2 - 40}.,${tile / 2 - 6}.,max(abs(spot.x-eye.x),abs(spot.y-eye.z)));
        vec3 q=mix(position,other,kind)*trait.w*out_;
        float way=mod(floor(phase),2.)*2.-1.;
        float a=phase+way*wind*trait.x/home.w;
        vec2 round=vec2(cos(a),sin(a));
        vec2 ahead=way*vec2(-round.y,round.x);
        vec3 fore=vec3(ahead.x,0.,ahead.y), right=vec3(-ahead.y,0.,ahead.x);
        // A kite glides on flat wings with now and then a slow stroke,
        // and steers with its tail. A raven rows steadily.
        float glide=smoothstep(.2,.9,sin(wind*.37+phase*3.));
        float beat=mix(sin(wind*3.1+phase)*.1*glide+.07,sin(wind*8.5+phase)*.5,kind);
        float lean=mix(.42,.16,kind)*way*sign(dot(right.xz,round))*-1.;
        float lift=q.y+reach*reach*trait.w*beat;
        vec3 p=vec3(spot.x,home.y+3.5*sin(wind*.13+phase),spot.y)+vec3(round.x,0.,round.y)*home.w;
        p+=right*(q.x*cos(lean))+vec3(0.,1.,0.)*(lift+q.x*sin(lean))+fore*q.z;
        if(kind<.5&&position.z<-.3)p.y+=position.x*.16*sin(wind*.9+phase);
        hue=tint*(1.-.8*hours)*(.75+.5*step(0.,position.z));
        vec4 mvPosition=viewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mvPosition;
      }`,
    fragmentShader: `
      varying vec3 hue;
      void main(){
        gl_FragColor=vec4(hue,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new T.Mesh(g, material)
  mesh.name = 'Kites and ravens'
  mesh.frustumCulled = false
  scene.add(mesh)
  return {
    mesh,
    update(camera, inside) {
      eye.value.copy(camera.position)
      mesh.visible = !inside
    },
  }
}
