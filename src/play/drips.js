// Water that leaves Will: drops from his cuffs, hems, hair and bag, the damp
// spots they make, and the prints of his shoes. How wet he is, is kept in
// src/players/wet.js. Everything here is two instanced draws, and neither is
// made while he is dry.
import * as T from 'three'
import { rng } from '../motion.js'
import { wet as film, glow, stocks } from '../places/craft.js'
import { warm } from '../world/chunks.js'

const { sin, cos, min, max, hypot, sqrt, PI, exp } = Math
const drops = 190, spots = 150
const Y = new T.Vector3(0, 1, 0)

// Damp ground is dark, and holds a little of the sky seen low.
function dampGround() {
  const m = new T.MeshBasicMaterial({
    color: 0x14110d, transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
  })
  m.name = 'Damp ground'
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { powder: { value: stocks().noise }, hours: glow })
    s.vertexShader = 'attribute vec3 mark; varying vec3 vMark; varying vec2 vAt; varying vec3 vSee; varying vec2 vGround;\n' +
      s.vertexShader.replace('#include <project_vertex>',
        `#include <project_vertex>
        vMark=mark; vAt=uv*2.-1.; vSee=-mvPosition.xyz;
        vGround=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xz;`)
    s.fragmentShader = 'uniform sampler2D powder; uniform float hours; varying vec3 vMark; varying vec2 vAt; varying vec3 vSee; varying vec2 vGround;\n' +
      s.fragmentShader.replace('#include <color_fragment>',
        `#include <color_fragment>
        float rough=texture2D(powder,vGround*.9+vMark.z).r+.5*texture2D(powder,vGround*3.1).r-.83;
        // A spot, or the sole and heel of a turned shoe.
        float spot=length(vAt)+.75*rough;
        vec2 p=vAt;
        float sole=min(length((p-vec2(0.,.36))/vec2(.8,.6)),length((p+vec2(0.,.66))/vec2(.62,.31)));
        sole=min(sole,length(p/vec2(.42,.6)))+.35*rough;
        float edge=mix(spot,sole,vMark.y);
        float in_=1.-smoothstep(.62,.95,edge);
        diffuseColor.a=in_*vMark.x*.68;
        if(diffuseColor.a<.008) discard;
        vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);
        float graze=pow(1.-clamp(dot(normalize(vSee),up),0.,1.),3.);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.42,.5)*(1.-.85*hours),graze*.8*vMark.x);`)
  }
  m.customProgramCacheKey = () => 'damp-ground-1'
  return m
}

export function drips(parent, floor) {
  const random = rng(1593)
  const tmp = new T.Object3D(), v = new T.Vector3(), q = new T.Quaternion()
  const make = (geometry, material, n) => {
    const mesh = new T.InstancedMesh(geometry, material, n)
    mesh.count = 0
    mesh.frustumCulled = false
    mesh.visible = false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    parent.add(mesh)
    return mesh
  }
  const water = new T.MeshPhongMaterial({ color: 0x7f95a3, specular: 0xffffff, shininess: 90, transparent: true, opacity: 0.6 })
  const ground = dampGround()
  const falling = make(new T.IcosahedronGeometry(1, 1), water, drops)
  falling.name = 'Drops'
  const square = new T.PlaneGeometry(1, 1).rotateX(-PI / 2)
  // The far end of a print is its toe.
  square.attributes.uv.array.set([1, 0, 0, 0, 1, 1, 0, 1])
  const marks = new T.InstancedBufferAttribute(new Float32Array(3 * spots), 3).setUsage(T.DynamicDrawUsage)
  square.setAttribute('mark', marks)
  const lying = make(square, ground, spots)
  lying.name = 'Damp spots'
  lying.renderOrder = 1
  warm(parent, water)
  const pool = Array.from({ length: drops }, () => ({ live: false }))
  const damp = Array.from({ length: spots }, () => ({ strength: 0, x: 0, z: 0, size: 0 }))
  let next = 0, spot = 0, owed = 0, wait = 0, used = 0

  function fall(x, y, z, vx, vy, vz, size, small = false) {
    const p = pool[next++ % drops]
    Object.assign(p, { live: true, x, y, z, vx, vy, vz, size, small, age: 0 })
  }
  // A mark takes the oldest place. Where many drops have fallen together
  // they run into one pool, and each drop after that spreads it.
  function wetGround(x, z, size, strength, { sole = false, yaw = 0 } = {}) {
    strength *= 1 - 0.85 * min(1, film.value)
    if (strength < 0.04) return
    let pool = false
    if (!sole) {
      let near = 0, sx = 0, sz = 0
      for (let i = 1; i <= 40; i++) {
        const m = damp[(spot - i + spots * 2) % spots]
        if (m.sole || m.strength < 0.12) continue
        const d = hypot(m.x - x, m.z - z)
        if (m.pool ? d < 0.42 * m.size + 0.1 : d < 0.3 * m.size) {
          m.size = min(m.pool ? 1.15 : 0.13, sqrt(m.size * m.size + size * size * (m.pool ? 1.3 : 0.6)))
          m.strength = min(m.pool ? 1 : 0.7, m.strength + 0.03)
          if (m.pool) {
            m.x += 0.02 * (x - m.x)
            m.z += 0.02 * (z - m.z)
          }
          lay(m)
          return
        }
        if (m.pool || d > 0.2) continue
        near++
        sx += m.x
        sz += m.z
      }
      if (near > 6) {
        pool = true
        x = sx / near
        z = sz / near
        size = 0.34
        strength = 0.6
      }
    }
    const i = spot++ % spots
    const m = damp[i]
    Object.assign(m, { i, x, z, size, strength, sole, pool, yaw: sole ? yaw : random() * 2 * PI, seed: random() })
    used = max(used, i + 1)
    lay(m)
  }
  function lay(m) {
    const { x, z } = m, e = 0.12
    const y = floor(x, z)
    v.set(floor(x - e, z) - floor(x + e, z), 2 * e, floor(x, z - e) - floor(x, z + e)).normalize()
    // At the edge of a step there is no slope to follow.
    if (v.y < 0.8) v.copy(Y)
    tmp.position.set(x, y + 0.006, z)
    tmp.quaternion.setFromUnitVectors(Y, v).multiply(q.setFromAxisAngle(Y, m.yaw))
    if (m.sole) tmp.scale.set(0.105, 1, 0.27)
    else tmp.scale.set(m.size, 1, m.size)
    tmp.updateMatrix()
    lying.setMatrixAt(m.i, tmp.matrix)
    lying.instanceMatrix.needsUpdate = true
    marks.setXYZ(m.i, m.strength, m.sole ? 1 : 0, m.seed)
    marks.needsUpdate = true
  }

  // Where water leaves him, and how much of it: a bone, a point near it and
  // a share of the whole.
  function outlets({ limbs: [a, b], hips, head, satchel }) {
    const round = (r, y) => () => {
      const t = random() * 2 * PI
      return [r * sin(t), y, 0.85 * r * cos(t)]
    }
    const list = [
      [a.wrist, () => [0, -0.01, 0], 2], [b.wrist, () => [0, -0.01, 0], 2],
      [a.elbow, () => [0, -0.02, -0.05], 0.8], [b.elbow, () => [0, -0.02, -0.05], 0.8],
      [hips, round(0.165, -0.08), 4], [a.knee, round(0.075, 0.04), 1.7], [b.knee, round(0.075, 0.04), 1.7],
      [head, round(0.12, 0.05), 3], [head, () => [0, 0.09, 0.115], 0.6],
    ]
    if (satchel) list.push([satchel, () => [(random() - 0.5) * 0.2, -0.108, 0], 2.4])
    let sum = 0
    for (const o of list) sum += o[2]
    return { list, sum }
  }
  let from = null
  function drip(actor, will, kick = 0, only) {
    from ??= outlets(actor)
    let k = random() * from.sum, at = from.list[0]
    for (const o of from.list) if ((k -= o[2]) <= 0) {
      at = o
      break
    }
    if (only) at = only
    v.fromArray(at[1]())
    at[0].localToWorld(v)
    const spin = random() * 2 * PI
    fall(v.x, v.y, v.z,
      0.8 * will.vx + kick * sin(spin) + 0.12 * (random() - 0.5), 0.35 * kick * random(),
      0.8 * will.vz + kick * cos(spin) + 0.12 * (random() - 0.5), 0.0024 + 0.0034 * random() ** 2)
  }

  // One fixed step. `w` is his state of wetness, or null when he is dry.
  function step(dt, actor, will, w, { shake = 0, wring = 0, rain = 0 } = {}) {
    const swim = will.motion?.swim
    if (w && (!swim || swim.exit || will.motion.air)) {
      const run = w.run
      owed += dt * (110 * run * run + 13 * run + 4 * rain)
      if (shake > 0.1) {
        const head = from?.list[7]
        for (let n = shake * 130 * dt; n > random(); n--) drip(actor, will, 1.9, head)
      }
      if (wring > 0.35) {
        // From between his two hands.
        const [a, b] = actor.limbs
        for (let n = wring * 70 * dt; n > random(); n--) {
          a.wrist.getWorldPosition(v)
          const { x, y, z } = v
          b.wrist.getWorldPosition(v).add({ x, y, z }).multiplyScalar(0.5)
          fall(v.x + 0.03 * (random() - 0.5), v.y - 0.09, v.z + 0.03 * (random() - 0.5), 0, 0, 0, 0.0028 + 0.0032 * random())
        }
      }
      while (owed > 1) {
        owed--
        drip(actor, will)
      }
    }
    move(dt)
  }
  function move(dt) {
    let n = 0
    for (const p of pool) {
      if (!p.live) continue
      p.age += dt
      p.vy -= 9.81 * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.z += p.vz * dt
      const ground = floor(p.x, p.z)
      if (p.y <= ground || p.age > 1.4) {
        p.live = false
        if (p.small || p.y < ground - 0.5 || p.age > 1.4) continue
        wetGround(p.x, p.z, 0.036 + 8 * p.size, 0.55)
        // It breaks on the stones.
        for (let i = 0; i < 2; i++) {
          const a = random() * 2 * PI, s = 0.25 + 0.5 * random()
          fall(p.x, ground + 0.004, p.z, s * sin(a), 0.5 + 0.7 * random(), s * cos(a), p.size * 0.42, true)
        }
        continue
      }
      const speed = hypot(p.vx, p.vy, p.vz)
      tmp.position.set(p.x, p.y, p.z)
      tmp.quaternion.setFromUnitVectors(Y, v.set(p.vx, p.vy, p.vz).divideScalar(speed || 1))
      tmp.scale.set(p.size, p.size * (1 + min(3.2, speed * 0.9)), p.size)
      tmp.updateMatrix()
      falling.setMatrixAt(n++, tmp.matrix)
    }
    falling.count = n
    falling.visible = n > 0
    if (n) falling.instanceMatrix.needsUpdate = true
    // The damp dries off, looked at a few times a second.
    wait -= dt
    if (wait > 0) return
    wait = 0.15
    let left = 0
    for (let i = 0; i < used; i++) {
      const m = damp[i]
      if (!m.strength) continue
      m.strength *= exp(-0.15 / (m.sole ? 15 : 13 + 40 * m.size))
      if (m.strength < 0.02) m.strength = 0
      else left = i + 1
      marks.array[3 * i] = m.strength
    }
    if (used) marks.needsUpdate = true
    if (!left) used = 0
    lying.count = used
    lying.visible = used > 0
  }
  // The print of a wet shoe, at the leg that has just come down.
  function print(leg, w) {
    if (!w || w.shoes < 0.05) return
    wetGround(leg.x + 0.05 * sin(leg.yaw), leg.z + 0.05 * cos(leg.yaw), 0.12, min(0.8, w.shoes), { sole: true, yaw: leg.yaw })
    w.shoes *= 0.955
  }
  return {
    step, print,
    debug: () => ({ drops: pool.filter((p) => p.live).length, spots: damp.filter((m) => m.strength).length, prints: damp.filter((m) => m.strength && m.sole).length }),
  }
}
