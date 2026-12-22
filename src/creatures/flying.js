// Birds in the air: red kites and ravens over the town, gulls over the
// river. All three are the same set of parts (a rounded body, a wing of
// coverts, long inner feathers and separate fingers, a fan of tail) set to
// different measures, so that one shape can turn into another and one
// shader can fly them. Each kind is a single draw however many there are.
//
// Measures are in half-spans: the wing tip is at 1. The bill is towards +z.
import * as T from 'three'
import { mix, smooth, lerp } from './plumage.js'
import { rng } from '../world/random.js'
import { wind } from '../world/air.js'
import { glow, wet } from '../places/craft.js'

const { sin, cos, PI, max, min, asin, atan2, hypot, sign } = Math
const tau = PI * 2, sides = [-1, 1]

// body: rows of [z, y, half width, up, down] from the tail to the bill.
// wing: [distance out, front edge, back edge] at the root, wrist and hand.
// `tips` are the fingers, from the front one inward: [angle back from
// straight out, length].
const shapes = {
  kite: {
    body: [[-0.27, 0.004, 0.012, 0.008, 0.01], [-0.17, 0, 0.036, 0.028, 0.03], [-0.06, 0, 0.058, 0.044, 0.05], [0.05, 0, 0.068, 0.052, 0.062], [0.14, 0, 0.061, 0.05, 0.057], [0.205, 0.006, 0.044, 0.042, 0.042], [0.25, 0.012, 0.037, 0.036, 0.034], [0.285, 0.012, 0.028, 0.027, 0.026], [0.308, 0.005, 0.012, 0.014, 0.012], [0.33, -0.01, 0.002, 0.002, 0.003]],
    wing: [[0.045, 0.125, -0.1], [0.48, 0.25, -0.05], [0.64, 0.17, 0]],
    tips: [[0.42, 0.36], [0.5, 0.42], [0.62, 0.42], [0.78, 0.39], [0.95, 0.33], [1.12, 0.28], [1.3, 0.25]],
    finger: 0.052, tail: { root: -0.2, width: 0.07, tip: (f) => [0.015 + 0.2 * f, -0.47 - 0.2 * f ** 1.4] },
    eye: [0.031, 0.022, 0.262],
  },
  raven: {
    body: [[-0.32, 0.004, 0.018, 0.012, 0.014], [-0.2, 0, 0.056, 0.042, 0.046], [-0.06, 0, 0.084, 0.064, 0.072], [0.08, 0, 0.094, 0.074, 0.086], [0.2, 0.004, 0.084, 0.07, 0.08], [0.29, 0.012, 0.064, 0.06, 0.068], [0.355, 0.018, 0.055, 0.052, 0.054], [0.41, 0.014, 0.041, 0.038, 0.036], [0.45, 0.004, 0.02, 0.024, 0.018], [0.53, -0.014, 0.003, 0.004, 0.004]],
    wing: [[0.06, 0.17, -0.17], [0.44, 0.235, -0.15], [0.6, 0.2, -0.05]],
    tips: [[0.2, 0.36], [0.32, 0.415], [0.48, 0.43], [0.68, 0.4], [0.9, 0.35], [1.12, 0.3], [1.35, 0.27]],
    finger: 0.066, tail: { root: -0.24, width: 0.09, tip: (f) => [0.012 + 0.14 * f, -0.66 + 0.15 * f ** 1.3] },
    eye: [0.046, 0.03, 0.375],
  },
  gull: {
    body: [[-0.25, 0.006, 0.016, 0.011, 0.012], [-0.16, 0, 0.05, 0.038, 0.042], [-0.05, 0, 0.076, 0.058, 0.068], [0.07, 0, 0.084, 0.064, 0.076], [0.17, 0.002, 0.073, 0.059, 0.067], [0.245, 0.01, 0.053, 0.05, 0.051], [0.3, 0.015, 0.046, 0.044, 0.043], [0.345, 0.012, 0.034, 0.032, 0.031], [0.375, 0.004, 0.013, 0.014, 0.013], [0.435, -0.008, 0.002, 0.003, 0.004]],
    wing: [[0.055, 0.135, -0.1], [0.43, 0.215, -0.055], [0.58, 0.165, -0.02]],
    tips: [[0.3, 0.44], [0.36, 0.41], [0.46, 0.37], [0.6, 0.33], [0.78, 0.29], [1.0, 0.255], [1.25, 0.235]],
    finger: 0.056, tail: { root: -0.2, width: 0.06, tip: (f) => [0.012 + 0.085 * f, -0.4 + 0.02 * f * f] },
    eye: [0.0405, 0.026, 0.312],
  },
}
// [seen from above, seen from below] for each part of each bird.
const plumage = {
  kite: {
    body: (u, up) => (u > 7.6 ? [0xb88a35, 0xb88a35] : u > 4.7 ? [mix(0xaaa396, 0x8d8478, max(0, up)), 0xb5aea1] : [mix(0x7f4828, 0x4f3425, smooth(-0.2, 0.5, up)), 0x7f4828]),
    covert: (c, f) => [mix(mix(0x5a4131, 0x3d2d24, c), 0xa58c6c, smooth(0.35, 0.6, c) * smooth(1, 0.75, c) * smooth(1, 0.55, f)), mix(0x74452b, 0x46322a, c)],
    inner: () => [[0x3a2c24, 0x241c18], [0x5b4d43, 0x352c27]],
    outer: (i) => [[0x2f2520, 0x100e0d], [i < 6 ? 0xd6d0c4 : 0x8b8177, i < 5 ? 0x14110f : 0x3a332e]],
    tail: () => [[0x9c5630, 0x8f4c2b], [0xb08872, 0x9f745f]],
  },
  raven: {
    body: (u, up) => (u > 7.4 ? [0x17171a, 0x17171a] : [mix(0x15161b, 0x262a36, max(0, up)), 0x15161a]),
    covert: (c) => [mix(0x262a36, 0x191b22, c), 0x1a1b20],
    inner: () => [[0x1e212a, 0x14151a], [0x202126, 0x17181c]],
    outer: () => [[0x1c1e26, 0x0f1013], [0x26272b, 0x131417]],
    tail: () => [[0x1b1d25, 0x121317], [0x1c1d21, 0x141519]],
  },
  gull: {
    body: (u, up) => (u > 7.6 ? [0xd8a437, 0xd8a437] : u > 1.4 && u < 4.4 ? [mix(0xf3f0e8, 0x8d969e, smooth(0.3, 0.6, up)), 0xf3f0e8] : [0xf4f1e9, 0xf4f1e9]),
    covert: (c) => [mix(0x8a939b, 0x959da4, c), 0xeeece6],
    inner: () => [[0x8f989f, 0xeceae4], [0xd9dbdb, 0xf0eee8]],
    outer: (i) => [[0x8d959c, i < 5 ? 0x17171a : 0xb9bfc3], [0xd5d7d8, i < 5 ? 0x26262a : 0xe2e2de]],
    tail: () => [[0xf2efe7, 0xf2efe7], [0xf0ede6, 0xf0ede6]],
  },
}

// The points of one kind. Every kind gives the same points in the same
// order. `limb` is 0 for the body, 1 on a wing and 2 on the tail.
function shape(kind) {
  const m = shapes[kind], k = plumage[kind]
  const g = { position: [], normal: [], top: [], under: [], limb: [], index: [] }
  const a = new T.Color()
  const point = (p, n, [top, under], limb) => {
    g.position.push(...p)
    g.normal.push(...n)
    for (const [list, c] of [[g.top, top], [g.under, under]]) {
      a.set(c)
      list.push(a.r, a.g, a.b)
    }
    g.limb.push(limb)
    return g.limb.length - 1
  }
  const N = new T.Vector3()
  // The body.
  const round = 8, first = 0
  m.body.forEach(([z, y, w, up, down], j) => {
    const p = m.body[max(0, j - 1)], q = m.body[min(m.body.length - 1, j + 1)]
    const slope = (p[2] - q[2]) / (q[0] - p[0])
    for (let i = 0; i <= round; i++) {
      const f = (i / round) * tau, h = cos(f) > 0 ? up : down
      N.set(sin(f) / max(w, 0.004), cos(f) / max(h, 0.004), 0).normalize()
      N.z = slope
      N.normalize()
      point([sin(f) * w, y + cos(f) * h, z], [N.x, N.y, N.z], k.body(j, cos(f)), 0)
    }
  })
  for (let j = 0; j < m.body.length - 1; j++)
    for (let i = 0; i < round; i++) {
      const p = first + j * (round + 1) + i, q = p + round + 1
      g.index.push(p, q, p + 1, p + 1, q, q + 1)
    }
  // Eyes.
  for (const s of sides) {
    const [x, y, z] = m.eye, r = 0.0065, at = g.limb.length
    for (const [dx, dy, dz] of [[1, 0, 0], [0, 1, 0], [0, 0, 1], [0, -1, 0], [0, 0, -1]]) point([s * (x + dx * r * 0.7), y + dy * r, z + dz * r], [s * 0.8, 0.6, 0], [0x0b0908, 0x0b0908], 0)
    for (let i = 1; i < 5; i++) {
      const j = (i % 4) + 1
      g.index.push(...(s > 0 ? [at, at + j, at + i] : [at, at + i, at + j]))
    }
  }
  // One feather, five points: a pair at the root, a pair past the middle
  // and the tip. `lift` puts each a hair above the last.
  const blade = (s, root, tip, width, [top, under], limb, lift) => {
    const dx = tip[0] - root[0], dz = tip[1] - root[1], l = hypot(dx, dz)
    const nx = -dz / l, nz = dx / l, w = width / 2, at = g.limb.length
    for (const [f, e, v] of [[0, -0.8, 0], [0, 0.8, 0], [0.62, -1, 0.5], [0.62, 1, 0.5], [0.93, -0.62, 1], [0.93, 0.62, 1], [1, 0, 1]]) {
      const c = [mix(top[0], top[1], smooth(0.35, 0.85, f)), mix(under[0], under[1], smooth(0.35, 0.85, f))]
      point([s * (root[0] + dx * f + nx * w * e), lift - 0.012 * v, root[1] + dz * f + nz * w * e], [s * 0.18 * e * nx, 0.97, 0.18 * e * nz - 0.1], c, limb)
    }
    for (const t of [[0, 1, 2], [1, 3, 2], [2, 3, 4], [3, 5, 4], [4, 5, 6]]) g.index.push(...(s > 0 ? t : [t[0], t[2], t[1]]).map((i) => at + i))
  }
  const [root, wrist, hand] = m.wing
  const front = (x) => (x < wrist[0] ? lerp(root[1], wrist[1], smooth(root[0], wrist[0], x) * 0.5 + 0.5 * (x - root[0]) / (wrist[0] - root[0])) : lerp(wrist[1], hand[1], ((x - wrist[0]) / (hand[0] - wrist[0])) ** 1.5))
  const back = (x) => (x < wrist[0] ? lerp(root[2], wrist[2], (x - root[0]) / (wrist[0] - root[0])) : lerp(wrist[2], hand[2], (x - wrist[0]) / (hand[0] - wrist[0])))
  for (const s of sides) {
    // The covered fore part of the wing, thick at the front edge.
    const spans = [0, 0.2, 0.42, 0.66, 0.83, 1], at = g.limb.length
    for (const f of spans)
      for (const c of [0, 0.3, 0.66, 1]) {
        const x = lerp(root[0], hand[0], f), z = lerp(front(x), lerp(front(x), back(x), 0.62), c)
        point([s * x, 0.02 * (1 - f) + 0.02 * sin(PI * min(1, c * 0.8 + 0.15)) * (1 - 0.6 * f), z], [0, 0.95, lerp(0.75, -0.2, smooth(0, 0.6, c))], k.covert(c, f), 1)
      }
    for (let j = 0; j < spans.length - 1; j++)
      for (let i = 0; i < 3; i++) {
        const p = at + j * 4 + i, q = p + 4
        g.index.push(...(s > 0 ? [p, q, p + 1, p + 1, q, q + 1] : [p, p + 1, q, p + 1, q + 1, q]))
      }
    for (let i = 0; i < 9; i++) {
      const f = i / 8, x = lerp(root[0] + 0.015, wrist[0] + 0.03, f)
      blade(s, [x, lerp(front(x), back(x), 0.45)], [x + 0.02 + 0.04 * f, back(x) - 0.012 * (i % 2)], (wrist[0] / 8) * 1.45, k.inner(i), 1, 0.012 - 0.0006 * i)
    }
    m.tips.forEach(([angle, length], i) => {
      const f = i / 6, x = lerp(hand[0] - 0.02, wrist[0] + 0.05, f), z = lerp(front(x) - 0.025, lerp(front(x), back(x), 0.4), f ** 0.7)
      blade(s, [x, z], [x + cos(angle) * length, z - sin(angle) * length], m.finger * (1 + 0.25 * f), k.outer(i), 1, 0.008 - 0.0008 * i)
    })
    for (let i = 0; i < 5; i++) {
      const f = i / 4, [x, z] = m.tail.tip(f)
      blade(s, [0.006 + 0.022 * f, m.tail.root], [x, z], m.tail.width, k.tail(i), 2, 0.004 - 0.0008 * i)
    }
  }
  return g
}

function geometry(kind, other = null) {
  const g = new T.InstancedBufferGeometry(), a = shape(kind)
  g.setIndex(a.index)
  const put = (name, list, n) => g.setAttribute(name, new T.Float32BufferAttribute(list, n))
  put('position', a.position, 3)
  put('normal', a.normal, 3)
  put('top', a.top, 3)
  put('under', a.under, 3)
  put('limb', a.limb, 1)
  if (other) {
    const b = shape(other)
    put('position2', b.position, 3)
    put('normal2', b.normal, 3)
    put('top2', b.top, 3)
    put('under2', b.under, 3)
  }
  return g
}

// Bend a wing at the shoulder and the wrist. bend: how far the inner wing
// is raised, how far the hand is, how far the hand is twisted by the
// stroke, and how far it is swept back.
const bendGLSL = `
void bendWing(inout vec3 p, inout vec3 n, float limb, vec2 wrist, vec4 bend){
  if(limb<.5||limb>1.5) return;
  float side=sign(p.x), s=abs(p.x), out_=max(0.,s-wrist.x), z=p.z;
  // The hand first: swept back about the wrist, then twisted.
  float cs=cos(bend.w), sn=sin(bend.w), dz=z-wrist.y;
  float far=step(wrist.x,s);
  float hx=mix(0.,out_*cs+dz*sn*step(.001,out_),far);
  z=mix(z,wrist.y+dz*cs-out_*sn,far);
  float y=p.y+(z-wrist.y)*bend.z*s;
  float inner=min(s,wrist.x), a=mix(bend.x*.6,bend.x,smoothstep(0.,wrist.x,inner)), b=bend.y;
  float ca=cos(a), sa=sin(a), cb=cos(b), sb=sin(b);
  float angle=mix(a,b,smoothstep(-.06,.1,s-wrist.x));
  p=vec3(side*(inner*ca+hx*cb-y*sin(angle)), inner*sa+hx*sb+y*cos(angle), z);
  float ni=n.x*side;
  n=vec3(side*(ni*cos(angle)-n.y*sin(angle)), ni*sin(angle)+n.y*cos(angle), n.z-bend.z*s);
}
// Set a bird down at a place, facing \`fore\`, leaning by \`bank\`.
void setBird(inout vec3 p, inout vec3 n, vec3 fore, float bank){
  vec3 x=normalize(cross(vec3(0.,1.,0.),fore)), y=cross(fore,x);
  vec3 across=x*cos(bank)+y*sin(bank), up=y*cos(bank)-x*sin(bank);
  p=across*p.x+up*p.y+fore*p.z;
  n=across*n.x+up*n.y+fore*n.z;
}`
const shadeGLSL = `
uniform vec3 sunWay;
uniform float hours, wet;
varying vec3 vTop, vUnder, vN;
varying float vThin;
vec3 plumes(){
  vec3 n=normalize(vN)*(gl_FrontFacing?1.:-1.);
  vec3 c=gl_FrontFacing?vTop:vUnder;
  // Light from the sky above, a little back from below, the sun, and some
  // of the sun through a spread feather.
  float lit=max(0.,dot(n,sunWay)), through=vThin*max(0.,-dot(n,sunWay));
  float day=1.-.86*hours;
  vec3 light=mix(vec3(.5,.49,.47),vec3(.72,.77,.84),.5+.5*n.y)+vec3(.5,.44,.34)*(lit+.45*through)*(1.-.7*wet);
  return c*light*day;
}`
const sunny = new T.Vector3(-0.36, 0.55, 0.88).normalize()

// ---- Kites and ravens over the town.
//
// They were London's scavengers, protected by statute because they cleared
// the streets of offal, and foreign visitors remarked on how many there
// were and how bold. Each circles a spot of its own, and the spots repeat
// every `tile` metres, so the sky is stocked wherever Will goes and nothing
// has to be moved from frame to frame.
const tile = 360
export function birds(scene, sun = sunny) {
  const g = geometry('kite', 'raven')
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
    name: 'Kites and ravens',
    side: T.DoubleSide,
    // No fog: it would bleach a far bird to the pale of the horizon
    // against the blue above it. A bird shrinks away at the edge instead.
    uniforms: { wind, hours: glow, wet, eye, sunWay: { value: sun } },
    vertexShader: `
      attribute vec3 position2, normal2, top, under, top2, under2;
      attribute float limb;
      attribute vec4 home, trait;
      uniform float wind, hours, wet;
      uniform vec3 eye;
      varying vec3 vTop, vUnder, vN;
      varying float vThin;
      ${bendGLSL}
      void main(){
        float kind=trait.z, phase=trait.y;
        // They roost at dusk, and half of them sit out the rain.
        float out_=(1.-smoothstep(.3,.6,hours))*(1.-step(20.,phase)*smoothstep(.4,.8,wet));
        // The spot a bird circles drifts slowly and repeats across the land.
        vec2 spot=home.xz+26.*vec2(sin(wind*.021+phase),cos(wind*.017+1.7*phase));
        spot=eye.xz+mod(spot-eye.xz+${tile / 2}.,${tile}.)-${tile / 2}.;
        out_*=1.-smoothstep(${tile / 2 - 40}.,${tile / 2 - 6}.,max(abs(spot.x-eye.x),abs(spot.y-eye.z)));
        vec3 q=mix(position,position2,kind), n=mix(normal,normal2,kind);
        float way=mod(floor(phase),2.)*2.-1., a=phase+way*wind*trait.x/home.w;
        vec2 round=vec2(cos(a),sin(a));
        // A kite glides on arched wings with now and then a few slow
        // strokes, and steers with its tail. A raven rows steadily.
        float busy=smoothstep(.45,.9,sin(wind*.37+phase*3.));
        float rate=mix(wind*8.2,wind*15.,kind)+phase;
        float beat=sin(rate), late=sin(rate-.9), power=mix(.36*busy,.46,kind);
        vec4 bend=vec4(mix(.13,.1,kind)+power*beat, mix(-.05,.06,kind)+power*1.15*late, .5*power*cos(rate-.4), mix(.1,.05,kind)+.35*power*max(0.,cos(rate)));
        if(limb>1.5){
          // Twisting the tail turns the bird; it is spread a little when slow.
          float t=mix(.45,.12,kind)*sin(wind*.9+phase)+way*mix(.2,.05,kind);
          q.y+=q.x*sin(t); q.x*=cos(t)*(1.+.25*sin(wind*.5+phase*2.));
        }
        bendWing(q,n,limb,mix(vec2(.48,.1),vec2(.44,.05),kind),bend);
        q.y-=.05*power*beat;
        vec3 fore=normalize(vec3(-way*round.y,.05*cos(wind*.13+phase),way*round.x));
        setBird(q,n,fore,mix(.42,.16,kind)*way*(1.+.3*sin(wind*.31+phase)));
        vec3 p=vec3(spot.x,home.y+3.5*sin(wind*.13+phase),spot.y)+vec3(round.x,0.,round.y)*home.w+q*trait.w*out_;
        vTop=mix(top,top2,kind); vUnder=mix(under,under2,kind); vN=n; vThin=step(.5,limb);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      ${shadeGLSL}
      void main(){
        gl_FragColor=vec4(plumes(),1.);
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
      mesh.visible = !inside && glow.value < 0.6
    },
  }
}

// ---- Gulls over the river.
//
// The path of each bird is worked out here, a few sums a bird, and the
// shader does the rest. The hand lags the wrist on each stroke.
export function seabirds(scene, lowFlight = false, sun = sunny) {
  const n = 36, g = geometry('gull')
  const attribute = (name) => {
    const a = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(T.DynamicDrawUsage)
    g.setAttribute(name, a)
    return a
  }
  const place = attribute('place'), course = attribute('course'), bend = attribute('bend')
  const random = rng(62131)
  const flights = Array.from({ length: n }, (_, i) => {
    const low = lowFlight && i < 4
    const radius = 15 + 13 * random()
    return {
      low, radius, across: low ? 4.3 : 11 + 6 * random(),
      height: low ? 1.1 : 8 + 14 * random(),
      origin: low ? i * 15 - 30 : (i % 5 - 2.4) * 19,
      channel: low ? -18 : [-29, -47, -58, -40, -49][i % 5],
      speed: (5.3 + random() * 2.9) / radius * (random() > 0.5 ? 1 : -1),
      rate: 9.7 + random() * 4.5, start: random() * 6.28, span: 0.6 + random() * 0.14,
    }
  })
  // About a third are birds of the last two summers, still brown.
  g.setAttribute('young', new T.InstancedBufferAttribute(new Float32Array(n).map((_, i) => (i % 3 === 1 ? 0.55 + 0.4 * random() : 0)), 1))
  g.instanceCount = n
  const hours = { value: 0 }, damp = { value: 0 }
  const gulls = new T.Mesh(g, new T.ShaderMaterial({
    name: 'Gulls',
    side: T.DoubleSide,
    fog: true,
    uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), hours, wet: damp, sunWay: { value: sun } },
    vertexShader: `
      attribute vec3 top, under;
      attribute float limb, young;
      attribute vec4 place, course, bend;
      varying vec3 vTop, vUnder, vN;
      varying float vThin;
      #include <fog_pars_vertex>
      ${bendGLSL}
      void main(){
        vec3 q=position, n=normal;
        bendWing(q,n,limb,vec2(.43,.08),bend);
        if(limb>1.5) q.x*=1.+.7*clamp(-course.z*3.,0.,1.);
        float level=cos(course.z);
        setBird(q,n,vec3(course.x*level,sin(course.z),course.y*level),course.w);
        // A young bird is mottled brown, darkest at the tail and hand.
        vec3 brown=vec3(.2,.13,.08)*(.75+.6*fract(sin(dot(position.xz,vec2(91.7,47.3)))*7919.));
        vTop=mix(top,min(top*1.4+.03,1.)*brown*2.,young); vUnder=mix(under,under*vec3(.42,.33,.25),young*.8);
        vN=mat3(modelMatrix)*n; vThin=step(.5,limb);
        vec4 mvPosition=modelViewMatrix*vec4(place.xyz+q*place.w,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      #include <fog_pars_fragment>
      ${shadeGLSL}
      void main(){
        gl_FragColor=vec4(plumes(),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  }))
  gulls.frustumCulled = false
  gulls.name = 'Gulls'
  gulls.userData.place = place
  scene.add(gulls)
  const step = T.MathUtils.smoothstep
  return (t, night = 0, rain = 0) => {
    hours.value = night
    damp.value = rain
    for (let i = 0; i < n; i++) {
      const b = flights[i]
      const a = b.speed * t + b.start, c = cos(a), s = sin(a)
      // The low birds coast just over the water between pier and boats.
      // They climb on the turn. The rest circle in the rising air.
      const vx = (-s * b.radius + 4 * cos(2 * a)) * b.speed, vz = c * b.across * b.speed
      const speed = hypot(vx, vz), drift = sin(a * 2.37 + b.start)
      const climb = (b.low ? -9.2 * c * s : 6.5 * cos(a * 2.37 + b.start)) * b.speed
      const pitch = 0.68 * atan2(climb, speed)
      const bank = sign(b.speed) * min(0.49, 0.064 + 0.46 * c * c) + 0.07 * drift
      const flap = step(pitch + 0.14 * sin(3 * a + b.start) + rain * 0.1, -0.048, 0.196)
      const phase = t * b.rate + b.start + 0.71 * sin(a), beat = flap * sin(phase)
      place.setXYZW(i, b.origin + c * b.radius + 2 * sin(2 * a), b.height + (b.low ? 4.6 * c * c + 0.28 * drift : 2.74 * drift) + night * 8 - 0.041 * beat, b.channel + s * b.across, b.span)
      course.setXYZW(i, vx / speed, vz / speed, pitch, -bank)
      bend.setXYZW(i, asin(0.2 + 0.4 * beat), -0.16 + 0.62 * flap * sin(phase - 0.75), 0.24 * flap * cos(phase - 0.3), 0.12 + 0.3 * flap * max(0, cos(phase)))
    }
    place.needsUpdate = course.needsUpdate = bend.needsUpdate = true
  }
}
