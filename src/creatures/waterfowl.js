// Mute swans and mallard. Each kind is one instanced mesh near to and one
// far off, so a flock costs two draws at most. The neck is bent in the
// vertex shader at four joints, from angles each bird is given every frame,
// so that every bird can hold its neck its own way. river-life.js decides
// where they swim and what they do.
//
// Built with the bill towards +z and the waterline at y = 0.
import * as T from 'three'
import { coatMaterial } from './coat.js'
import { Skin, sweep, hug, patch, feather, bead, mix, chance, smooth, lerp } from './plumage.js'

const { sin, cos, PI, max, min, abs, floor } = Math
const sides = [-1, 1]

// ---- The mute swan.

// [y, z, half width, height above, depth below] from the tail to the bill.
export const swanLine = [
  [0.115, -0.5, 0.012, 0.01, 0.012],
  [0.098, -0.42, 0.075, 0.045, 0.05],
  [0.072, -0.3, 0.138, 0.098, 0.115],
  [0.05, -0.14, 0.185, 0.138, 0.16],
  [0.042, 0.02, 0.2, 0.148, 0.17],
  [0.05, 0.16, 0.188, 0.135, 0.168],
  [0.078, 0.272, 0.148, 0.112, 0.15],
  [0.145, 0.342, 0.1, 0.088, 0.104],
  [0.23, 0.368, 0.067, 0.066, 0.068],
  [0.335, 0.362, 0.049, 0.051, 0.049],
  [0.44, 0.335, 0.0415, 0.043, 0.042],
  [0.545, 0.31, 0.0375, 0.038, 0.038],
  [0.64, 0.312, 0.035, 0.036, 0.035],
  [0.708, 0.342, 0.0345, 0.035, 0.034],
  [0.742, 0.386, 0.0365, 0.034, 0.035],
  [0.742, 0.428, 0.0345, 0.034, 0.033],
  [0.731, 0.468, 0.0265, 0.0265, 0.026],
  [0.717, 0.504, 0.0205, 0.018, 0.016],
  [0.7, 0.548, 0.018, 0.0118, 0.012],
  [0.685, 0.588, 0.0175, 0.0075, 0.0095],
  [0.677, 0.606, 0.0125, 0.005, 0.0065],
  [0.673, 0.615, 0.002, 0.001, 0.001],
]
// Where the neck bends: the row of the table and the reach of the bend.
const swanJoints = [[8.2, 1.5], [10, 1.3], [12, 1.2], [14, 0.9]]

// Adult and, second, a bird of the year. By October a cygnet is as big as
// its parents, grey-brown going white, with a dull grey bill.
const swanWhite = 0xf1ede2
const swanGrey = (n) => mix(mix(0x8d8071, 0x6f6458, chance(n)), 0xd9d2c4, 0.55 * smooth(0.55, 0.95, chance(n * 1.7 + 3)))

function swanBody(fine) {
  const k = new Skin()
  const near = fine
  sweep(k, swanLine, {
    around: near ? 20 : 9,
    fine: (i) => (near ? (i < 1 ? 1 : i < 14 ? 2 : i < 17 ? 3 : 2) : i % 2 && i < 14 ? 0 : 1),
    feathers: 30,
    paint: (u, up, side, p) => {
      if (u > 16.35 + 0.35 * max(0, up)) {
        // The bill: orange, black along the cutting edge, at the nail and
        // round the nostril.
        const edge = smooth(0.35, 0.05, abs(up + 0.35)) * smooth(17, 17.6, u)
        const nail = smooth(19.3, 19.9, u) * smooth(-0.2, 0.3, up)
        const nostril = smooth(0.42, 0.2, abs(abs(side) - 0.62)) * smooth(0.45, 0.2, abs(u - 17.55)) * (up > 0 ? 1 : 0)
        const dark = max(edge, nail, nostril)
        return { color: mix(up < -0.4 ? 0xb45a30 : 0xd2602a, 0x17120f, dark), other: mix(0x6f6a68, 0x2a2625, dark * 0.8), nap: 'horn' }
      }
      // The bare black skin runs from the bill to the eye in a point.
      const lore = smooth(0.16, 0.05, abs(p[1] - lerp(0.738, 0.722, smooth(15.3, 16.6, u))) / 0.13) * smooth(15.35, 15.6, u)
      if (lore > 0.5 || (u > 15.95 && up > 0.15)) return { color: 0x15110f, other: 0x35302e, nap: 'bare' }
      // White, warmer on the head and neck where the river stains it.
      const stain = smooth(9, 14.5, u) * 0.55
      const low = smooth(0.03, -0.06, p[1]) * smooth(9, 6, u)
      const color = mix(mix(swanWhite, 0xe3d3ae, stain), 0xb9b7a6, low * 0.6)
      const young = u > 8 ? mix(0x8a7c6e, 0x9d9184, chance(floor(u * 3) + floor(side * 4) * 7)) : mix(swanGrey(floor(u * 4) * 13 + floor(side * 5)), 0xc4bbab, 0.4 * smooth(0.05, -0.05, p[1]))
      return { color, other: young, nap: 'down' }
    },
  })
  // The knob at the base of the bill, larger on a cob.
  bead(k, [0, 0.755, 0.474], near ? [0.0135, 0.0165, 0.016] : [0.012, 0.014, 0.014], 0x14100e, 'bare', { other: 0x55504d, n: near ? 8 : 4, s: 16, part: 3 })
  if (near) for (const s of sides) {
    bead(k, [s * 0.0315, 0.748, 0.4395], [0.0045, 0.0072, 0.0085], 0x0b0806, 'eye', { n: 8, s: 15 })
    // A low brow over the eye.
    bead(k, [s * 0.029, 0.7565, 0.438], [0.006, 0.0035, 0.013], swanWhite, 'bare', { other: 0x877a6c, n: 6, s: 15 })
  }
  for (const s of sides) swanWing(k, s, near)
  // The tail: a fan of stiff feathers, a little raised.
  const n = near ? 9 : 3
  for (let i = 0; i < n; i++) {
    const f = n > 1 ? (i / (n - 1)) * 2 - 1 : 0
    feather(k, {
      root: [f * 0.045, 0.128 - 0.018 * abs(f), -0.42], tip: [f * 0.085, 0.158 - 0.05 * f * f, -0.655 + 0.075 * f * f],
      width: near ? 0.062 : 0.09, sag: -0.1, color: 0xddd9cd, end: 0xf4f1e8, other: 0x857868, otherEnd: 0x94887a, long: near ? 4 : 2, part: 4,
    })
  }
  return k
}

// A folded wing: the forewing as one curved patch, then three rows of
// feathers that sweep back over the rump and part a little at the tips.
function swanWing(k, side, near) {
  const part = side > 0 ? 1 : 2
  const top = (p) => [lerp(0.075, 0.02, smooth(0, 0.7, p)), lerp(0.118, 0.242, smooth(0, 0.42, p)) - 0.012 * smooth(0.6, 1, p), lerp(0.225, -0.4, p)]
  const low = (p) => [0.158 + 0.066 * sin(PI * min(1, p * 0.95 + 0.06)) - 0.075 * p * p, 0.082 + 0.05 * p * p + 0.02 * p, lerp(0.235, -0.36, p)]
  const where = (p, q) => {
    const a = top(p), b = low(p), round = sin(PI * q) * 0.05 * smooth(-0.1, 0.22, p) * (1 - 0.35 * p)
    // Roll the leading edge under, into the breast feathers.
    const tuck = 0.045 * (1 - smooth(0, 0.14, p))
    return [lerp(a[0], b[0], q) + round - tuck, lerp(a[1], b[1], q) + round * 0.62 - tuck * 0.3, lerp(a[2], b[2], q)]
  }
  const paint = (p, q) => ({ color: mix(0xf3f0e6, 0xd9d6cb, 0.5 * q * q), other: swanGrey(floor(p * 12) * 5 + floor(q * 7)), nap: 'down' })
  patch(k, where, { rows: near ? 11 : 4, cols: near ? 7 : 3, feather: 0.042, paint, side, part })
  if (!near) {
    feather(k, { root: [0.12, 0.15, -0.12], tip: [0.05, 0.19, -0.58], up: [0.6, 0.8, 0], width: 0.2, camber: 0.4, sag: -0.08, color: 0xe6e3d8, other: 0x8a7d6e, side, part, long: 3 })
    return
  }
  const lay = (row, n, opt) => {
    for (let i = 0; i < n; i++) feather(k, { side, part, ...opt(i / (n - 1), i) })
  }
  // Greater coverts along the lower edge.
  lay(0, 9, (f, i) => {
    const o = where(lerp(0.12, 0.7, f), 0.72)
    return { root: o, tip: [o[0] + 0.012 - 0.03 * f, o[1] - 0.03 + 0.035 * f, o[2] - 0.15], up: [0.9, 0.42, 0], width: 0.062, camber: 0.35, sag: 0.05, color: 0xe3e0d5, end: 0xf6f4ec, other: swanGrey(i + 40), otherEnd: 0xa1968a, long: 3 }
  })
  // Secondaries, long, with the tips free over the flank.
  lay(1, 9, (f, i) => {
    const o = where(lerp(0.26, 0.84, f), lerp(0.62, 0.5, f))
    return { root: o, tip: [lerp(0.212, 0.05, f * f * 0.5 + f * 0.5), lerp(0.098, 0.2, f), o[2] - lerp(0.2, 0.225, f)], up: [0.8, 0.6, 0], width: 0.07, camber: 0.38, sag: -0.05 - 0.05 * f, color: 0xdedbd0, end: 0xf8f6ef, other: swanGrey(i + 60), otherEnd: 0xb0a698, long: 4 }
  })
  // The long inner feathers that arch over the back.
  lay(2, 7, (f, i) => {
    const o = where(lerp(0.3, 0.92, f), lerp(0.3, 0.2, f))
    return { root: o, tip: [lerp(0.125, 0.026, f), lerp(0.262, 0.236, f), o[2] - lerp(0.24, 0.2, f)], up: [0.42, 0.9, 0], width: 0.082, camber: 0.34, sag: -0.09, color: 0xe6e3d9, end: 0xfaf8f2, other: swanGrey(i + 80), otherEnd: 0xb7ada0, long: 4 }
  })
}

// ---- The mallard.

const duckLine = [
  [0.075, -0.225, 0.006, 0.005, 0.006],
  [0.062, -0.19, 0.034, 0.024, 0.026],
  [0.045, -0.125, 0.07, 0.045, 0.055],
  [0.032, -0.04, 0.09, 0.06, 0.075],
  [0.03, 0.045, 0.088, 0.062, 0.078],
  [0.043, 0.115, 0.066, 0.056, 0.066],
  [0.08, 0.155, 0.043, 0.042, 0.045],
  [0.123, 0.165, 0.03, 0.03, 0.03],
  [0.162, 0.165, 0.0265, 0.027, 0.026],
  [0.19, 0.176, 0.028, 0.028, 0.027],
  [0.203, 0.197, 0.0285, 0.0275, 0.027],
  [0.2, 0.222, 0.0235, 0.0225, 0.023],
  [0.191, 0.243, 0.0165, 0.0135, 0.014],
  [0.184, 0.259, 0.0128, 0.0075, 0.0085],
  [0.179, 0.275, 0.0138, 0.0048, 0.006],
  [0.177, 0.286, 0.0095, 0.003, 0.004],
  [0.176, 0.29, 0.001, 0.001, 0.001],
]
const duckJoints = [[6.3, 1.1], [7.6, 1], [8.8, 0.9], [9.8, 0.7]]
// The duck's feathers: dark centres with buff edges.
const henTone = (n, dark = 0) => mix(mix(0x8c7354, 0x46362a, 0.3 + 0.6 * chance(n)), 0x2c2119, dark)

function duckBody(near) {
  const k = new Skin()
  sweep(k, duckLine, {
    around: near ? 16 : 7,
    fine: (i) => (near ? 2 : i > 10 || i % 2 === 0 ? 1 : 0),
    feathers: 26,
    paint: (u, up, side, p) => {
      const cell = floor(u * 5) * 17 + floor(side * 6) * 3 + floor(up * 6)
      if (u > 11.55) {
        const nail = smooth(14.6, 15.1, u)
        return { color: mix(0x9c9138, 0x1c1812, nail), other: mix(mix(0xa9642c, 0x4a3a26, 0.75 * smooth(-0.1, 0.6, up)), 0x1c1812, nail), nap: 'horn' }
      }
      const stripe = max(smooth(0.2, 0.06, abs(p[1] - 0.206) / 0.05), smooth(0.86, 0.96, up)) * smooth(9.3, 10, u)
      const hen = u > 7 ? mix(mix(0xa08a6a, 0x7a644a, chance(cell)), 0x33281e, 0.8 * stripe) : henTone(cell, 0.2 * up)
      let color
      if (u > 7.35) color = mix(0x143528, 0x0f2229, 0.5 + 0.5 * side)
      else if (u > 6.95) color = 0xe9e5da
      else if (u > 4.7) color = mix(0x55332a, 0x40261f, chance(cell))
      else if (u < 1.9) color = up > -0.95 ? 0x17191a : 0xd9d5ca
      else color = up > 0.55 ? mix(0x6e6153, 0x4f453b, chance(cell)) : mix(0xb9b5ab, 0xa29d92, chance(cell))
      return { color, other: hen, nap: u > 7.35 ? 'hair' : 'down' }
    },
  })
  if (near) for (const s of sides) bead(k, [s * 0.0255, 0.209, 0.209], [0.003, 0.0052, 0.0055], 0x0c0806, 'eye', { n: 6, s: 10 })
  for (const side of sides) {
    const part = side > 0 ? 1 : 2
    const where = (p, q) => {
      const rise = smooth(0, 0.2, p)
      return hug(duckLine, lerp(5.1, 1.35, p), lerp(0.3 - 0.18 * p, lerp(1.45, 1.1, p), q), -0.008 + rise * (0.01 + 0.012 * sin(PI * q)))
    }
    patch(k, where, { rows: near ? 7 : 3, cols: near ? 5 : 2, feather: 0.02, side, part, paint: (p, q) => ({ color: mix(q > 0.55 ? 0xa8a297 : 0x74675a, 0x5c5147, chance(floor(p * 9) + floor(q * 5) * 11) * 0.6), other: henTone(floor(p * 9) * 3 + floor(q * 5) * 7, 0.15) }) })
    if (!near) continue
    for (let i = 0; i < 6; i++) {
      const f = i / 5, o = where(lerp(0.3, 0.85, f), lerp(0.7, 0.3, f))
      // A blue bar shows on the wing where the feathers part.
      const bar = i === 1 || i === 2
      feather(k, { root: o, tip: [o[0] - lerp(0.002, 0.014, f), lerp(o[1] - 0.004, 0.106, f), o[2] - 0.08], up: [0.75, 0.65, 0], width: 0.03, camber: 0.35, sag: -0.06, color: bar ? 0x2b3a63 : 0x7d7063, end: bar ? 0xe6e2d8 : 0xa59b8c, other: bar ? 0x2e3d66 : 0x4a3723, otherEnd: bar ? 0xe6e2d8 : 0xb4925f, side, part, long: 3 })
    }
  }
  for (let i = 0; i < (near ? 7 : 3); i++) {
    const n = near ? 6 : 2, f = (i / n) * 2 - 1
    feather(k, { root: [f * 0.02, 0.077, -0.19], tip: [f * 0.042, 0.09 - 0.012 * f * f, -0.285 + 0.028 * f * f], width: 0.028, sag: -0.08, color: 0xc9c4b8, end: 0xefece3, other: 0x6a5236, otherEnd: 0xb89a6a, long: 3, part: 4 })
  }
  // A drake's two curled feathers over the tail.
  if (near) for (const s of sides) feather(k, { root: [s * 0.008, 0.088, -0.19], tip: [s * 0.014, 0.125, -0.232], up: [0, 0.4, 1], width: 0.016, sag: 0.5, color: 0x14171a, other: 0x5b452c, long: 4, part: 3 })
  return k
}

// ---- Drawing them.

const bend = `
attribute vec4 bend;
attribute vec3 other;
attribute float part;
attribute vec4 neck;   // the bend at each of the four joints
attribute vec4 way;    // the neck's turn, the head's turn, wings raised, 1 for the other plumage
uniform vec2 pivots[4];
vec3 bentAt, bentWay;
void turnUp(vec2 pivot,float a){
  float s=sin(a),c=cos(a);
  bentAt.yz=pivot+mat2(c,s,-s,c)*(bentAt.yz-pivot);
  bentWay.yz=mat2(c,s,-s,c)*bentWay.yz;
}
void turnRound(vec2 pivot,float a){
  float s=sin(a),c=cos(a);
  vec2 q=vec2(bentAt.x,bentAt.z-pivot.y);
  bentAt.xz=vec2(c*q.x+s*q.y,pivot.y-s*q.x+c*q.y);
  bentWay.xz=vec2(c*bentWay.x+s*bentWay.z,-s*bentWay.x+c*bentWay.z);
}
void bendBird(){
  bentAt=position; bentWay=normal;
  if(part>2.5&&part<3.5) bentAt=mix(bentAt,vec3(0.,pivots[3].x,bentAt.z-.02),way.w);
  if(bend.x>0.){
    turnRound(pivots[3],way.y*bend.w);
    turnUp(pivots[3],neck.w*bend.w);
    turnUp(pivots[2],neck.z*bend.z);
    turnUp(pivots[1],neck.y*bend.y);
    turnUp(pivots[0],neck.x*bend.x);
    turnRound(pivots[0],way.x*bend.x);
  }
  // Wings lifted over the back like sails.
  if(part>.5&&part<2.5&&way.z>.001){
    float side=part<1.5?1.:-1.;
    float back=smoothstep(.22,-.5,position.z/size);
    float a=side*way.z*(.35+.55*back), s=sin(a),c=cos(a);
    vec2 hinge=vec2(side*.05*size,.17*size);
    bentAt.xy=hinge+mat2(c,s,-s,c)*(bentAt.xy-hinge);
    bentWay.xy=mat2(c,s,-s,c)*bentWay.xy;
    bentAt.y+=way.z*back*.15*size;
    bentAt.x+=side*way.z*back*.03*size;
  }
}`

function material(pivots, size) {
  const m = coatMaterial({ marked: false })
  const dress = m.onBeforeCompile
  m.onBeforeCompile = (s, r) => {
    dress(s, r)
    s.uniforms.pivots = { value: pivots }
    s.vertexShader = `const float size=${size.toFixed(3)};\n` + bend + s.vertexShader
      .replace('#include <beginnormal_vertex>', 'bendBird();\nvec3 objectNormal=bentWay;')
      .replace('#include <begin_vertex>', 'vec3 transformed=bentAt;')
      .replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb=mix(vColor.rgb,other,way.w);')
  }
  m.customProgramCacheKey = () => 'waterfowl-2-' + size
  return m
}

function geometry(skin, line, joints) {
  const g = new T.BufferGeometry()
  const set = (name, list, n) => g.setAttribute(name, new T.Float32BufferAttribute(list, n))
  set('position', skin.pos, 3)
  set('normal', skin.norm, 3)
  set('color', skin.color, 3)
  set('other', skin.other, 3)
  set('coat', skin.coat, 3)
  set('flow', skin.flow, 3)
  g.setAttribute('nap', new T.BufferAttribute(Uint8Array.from(skin.nap, (v) => 255 * v), 4, true))
  set('part', skin.part, 1)
  const w = []
  for (const s of skin.s) for (const [at, reach] of joints) w.push(smooth(at - reach, at + reach, s))
  set('bend', w, 4)
  g.setIndex(skin.index)
  return g
}

const kinds = {
  swan: { body: swanBody, line: swanLine, joints: swanJoints, size: 1, near: 26, name: 'Mute swans' },
  duck: { body: duckBody, line: duckLine, joints: duckJoints, size: 0.45, near: 14, name: 'Mallard' },
}

// A flock of one kind. Each bird is { x, y, z, heading, pitch, roll, scale,
// neck: [4 angles], turn, look, wings, other }. `draw(birds, eye, facing)`
// puts each in the near or the far mesh, and leaves out those behind.
export function waterfowl(root, kind, most) {
  const k = kinds[kind]
  const pivots = k.joints.map(([s]) => {
    const i = floor(s), f = s - i
    return new T.Vector2(lerp(k.line[i][0], k.line[i + 1][0], f), lerp(k.line[i][1], k.line[i + 1][1], f))
  })
  const skin = material(pivots, k.size)
  const meshes = [true, false].map((fine) => {
    const g = geometry(k.body(fine), k.line, k.joints)
    for (const name of ['neck', 'way']) g.setAttribute(name, new T.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(T.DynamicDrawUsage))
    const m = new T.InstancedMesh(g, skin, most)
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    m.name = k.name + (fine ? '' : ' far off')
    m.frustumCulled = false
    m.receiveShadow = true
    m.count = 0
    m.visible = false
    root.add(m)
    return m
  })
  const o = new T.Object3D()
  o.rotation.order = 'YXZ'
  return {
    meshes,
    draw(birds, eye, facing = null) {
      let near = 0, far = 0
      for (const b of birds) {
        // Another stands in for it (src/ideas/stages/understudy.js).
        if (b.body?.root.userData.out) continue
        const dx = b.x - eye.x, dy = b.y - eye.y, dz = b.z - eye.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz)
        if (d > 170 || (facing && d > 6 && dx * facing.x + dy * facing.y + dz * facing.z < d * 0.2)) continue
        const fine = d < k.near
        const m = meshes[fine ? 0 : 1], i = fine ? near++ : far++
        o.position.set(b.x, b.y, b.z)
        o.rotation.set(b.pitch || 0, b.heading, b.roll || 0)
        o.scale.setScalar(b.scale || 1)
        o.updateMatrix()
        m.setMatrixAt(i, o.matrix)
        m.geometry.attributes.neck.setXYZW(i, ...b.neck)
        m.geometry.attributes.way.setXYZW(i, b.turn, b.look, b.wings, b.other ? 1 : 0)
      }
      ;[near, far].forEach((n, j) => {
        const m = meshes[j]
        m.count = n
        m.visible = n > 0
        if (!n) return
        m.instanceMatrix.needsUpdate = true
        m.geometry.attributes.neck.needsUpdate = true
        m.geometry.attributes.way.needsUpdate = true
      })
    },
  }
}
void cos
void min
