import { farPlane } from '../world/true-depth.js'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { makeLane } from '../lane.js'
import { makeReach } from '../reach.js'
import { ripples, rng } from '../motion.js'
import { seabirds } from '../creatures/flying.js'
import { skyFragment } from '../sky.js'

const { PI, sin, cos, abs, floor, exp } = Math
const tau = 2 * PI
const clip = T.MathUtils.clamp
const vector = (x, y, z) => new T.Vector3(x, y, z)
const uniform = (value) => ({ value })

// Cloud cover and highlights for the Bankside sky shader. Generate the field
// locally so even the standalone lab can draw a frame into a gesture card.
function autumnClouds() {
  const w = 512,
    h = 256
  const values = new Float32Array(w * h)
  const random = rng(1593)
  let amp = 1
  for (let step = 64; step >= 1; step /= 2) {
    const nx = w / step,
      ny = h / step
    const grid = Float32Array.from({ length: nx * ny }, () => random() - 0.5)
    const sample = (x, y) => grid[(y % ny) * nx + (x % nx)]
    const mix = (a, b, k) => a + (b - a) * k * k * (3 - 2 * k)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const u = x / step,
          v = y / step,
          s = floor(u),
          t = floor(v)
        values[y * w + x] +=
          amp *
          mix(
            mix(sample(s, t), sample(s + 1, t), u - s),
            mix(sample(s, t + 1), sample(s + 1, t + 1), u - s),
            v - t,
          )
      }
    amp *= 0.59
  }
  const data = new Uint8ClampedArray(w * h * 4)
  for (let i = 0; i < values.length; i++) {
    const v = values[i],
      dh = values[(i + 6 * w + 3) % values.length] - v
    data[4 * i] = 255 * (0.42 + v * 2.6)
    data[4 * i + 1] = 255 * (0.86 - v * 0.37 - dh * 1.3)
    data[4 * i + 2] = 255 * (0.48 + v)
    data[4 * i + 3] = 255
  }
  const map = new T.DataTexture(new Uint8Array(data.buffer), w, h)
  map.wrapS = T.RepeatWrapping
  map.minFilter = map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

function sky(scene) {
  const u = {
    clouds: uniform(autumnClouds()),
    chop: uniform(ripples()),
    time: uniform(0),
    grade: uniform(0),
    mandovi: uniform(0),
    storm: uniform(0),
    dusk: uniform(0),
    darkness: uniform(0),
    sunDir: uniform(vector(-0.2, 0.76, -1).normalize()),
  }
  const dome = new T.Mesh(
    new T.SphereGeometry(1, 32, 16),
    new T.ShaderMaterial({
      side: T.BackSide,
      uniforms: u,
      depthWrite: false,
      vertexShader: `varying vec3 d;
    void main(){
      d=position;
      gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
      gl_Position.z=${farPlane};
    }`,
      fragmentShader: skyFragment.replace(
        'gl_FragColor=vec4(col,1.);',
        `
   gl_FragColor=sRGBTransferEOTF(vec4(col,1.));
   #include <colorspace_fragment>
   `,
      ),
    }),
  )
  dome.renderOrder = -8
  dome.frustumCulled = false
  dome.name = 'Autumn sky'
  scene.add(dome)
  return u
}

function quillMark() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const c = canvas.getContext('2d')
  const ink = '#183735',
    thin = '#bc8d48',
    gold = '#f4cf81'
  const outline = new Path2D('M50 6H462Q461 55 505 62V438Q458 445 454 505H58Q55 454 7 438V62Q53 55 50 6Z')
  c.fillStyle = ink
  c.fill(outline)
  c.clip(outline)
  c.strokeStyle = thin
  c.lineWidth = 20
  c.stroke(outline)
  c.save()
  c.translate(256, 256)
  c.scale(0.914, 0.914)
  c.translate(-256, -256)
  c.strokeStyle = gold
  c.lineWidth = 4
  c.stroke(outline)
  c.restore()
  c.save()
  c.translate(256, 210)
  c.strokeStyle = thin
  c.lineWidth = 5
  c.beginPath()
  c.arc(0, 0, 150, 0, tau)
  c.stroke()
  c.beginPath()
  c.arc(0, 0, 161, 0, tau)
  c.lineWidth = 2
  c.stroke()
  for (let i = 0; i < 36; i++) {
    c.rotate(tau / 36)
    c.beginPath()
    c.moveTo(0, 151)
    c.lineTo(0, 159)
    c.stroke()
  }
  c.restore()
  c.fillStyle = gold
  c.fill(
    new Path2D(
      'M111 361L195 248Q154 223 220 134L218 173L239 112Q266 82 337 59L327 73L352 52L420 30Q406 118 380 140L361 140L373 150L341 194L287 203L323 211L286 239L266 239L278 245Q243 272 208 256L122 369Z',
    ),
  )
  c.fillStyle = ink
  c.fill(new Path2D('M178 313Q264 143 414 34Q280 151 178 313Z'))
  c.strokeStyle = ink
  c.lineWidth = 3
  for (let i = 0; i < 7; i++) {
    c.beginPath()
    c.moveTo(236 + 18 * i, 233 - 20 * i)
    c.lineTo(266 + 18 * i, 227 - 20 * i)
    c.stroke()
  }
  c.fillStyle = gold
  c.fill(new Path2D('M287 280H372V296L364 302L398 336V370H261V336L295 302L287 296Z'))
  c.fillStyle = ink
  c.fillRect(285, 310, 74, 5)
  c.fillRect(292, 288, 70, 4)
  c.fillRect(273, 344, 114, 16)
  c.fillStyle = gold
  c.textAlign = 'center'
  c.font = 'bold 55px Georgia, serif'
  c.fillText('THE QUILL', 256, 445, 397)
  const random = rng(92)
  for (let i = 0; i < 2500; i++) {
    c.fillStyle = i % 2 ? '#f4cd6a15' : '#1f141626'
    c.fillRect(random() * 512, random() * 512, random() * 43, random() * 2.5)
  }
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function furnishings(scene, lane, block) {
  // Reuse the lane's oak grain. The cart wheels, shafts, sacks, and all
  // additional joinery are submitted together in two surface batches.
  const oak = lane.getObjectByName('Bankside oak').material.map
  const wood = [],
    solid = []
  const iron = 0x382d29,
    timber = 0x704634,
    ash = 0xb78553,
    ochre = 0xd09f61,
    brass = 0xe5b45d
  function add(geo, x, y, z, hue, grain = false) {
    const p = geo.attributes.position,
      col = new T.Color(hue)
    const colors = new Float32Array(3 * p.count)
    for (let i = 0; i < p.count; i++) {
      col.toArray(colors, 3 * i)
      if (grain) {
        const n = geo.attributes.normal
        const u = abs(n.getZ(i)) > 0.6 ? p.getX(i) : p.getZ(i)
        const v = abs(n.getY(i)) > 0.6 ? p.getX(i) : p.getY(i)
        geo.attributes.uv.setXY(i, u * 0.9 + z * 0.83, v * 1.3 + y * 0.54)
      }
    }
    geo.setAttribute('color', new T.BufferAttribute(colors, 3))
    geo.translate(x, y, z)
    ;(grain ? wood : solid).push(geo)
  }
  function box(x, y, z, w, h, d, c, grain = true) {
    add(new T.BoxGeometry(w, h, d), x, y, z, c, grain)
  }
  function rod(a, b, r, c, n = 7) {
    const dir = vector(...b).sub(vector(...a))
    const g = new T.CylinderGeometry(r, r, dir.length(), n)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(vector(0, 1, 0), dir.normalize()))
    add(g, ...a.map((p, i) => (p + b[i]) / 2), c)
  }
  function ring(x, y, z, r, width, c, up = false) {
    const g = new T.TorusGeometry(r, width, 6, 26)
    if (up) g.rotateX(PI / 2)
    else g.rotateY(PI / 2)
    add(g, x, y, z, c)
  }
  // In the lab the inn is closed. A pair of studded plank doors covers
  // the opening used by the walkable interior in the larger game.
  for (let i = 0; i < 14; i++) {
    box(-4.055, 1.28, -9.05 + 0.15 * (i + 0.5), 0.096, 2.56, 0.147, i % 2 ? 0x853d27 : 0x903f28)
  }
  for (const side of [-1, 1]) {
    for (const y of [0.36, 1.95]) {
      box(-3.988, y, -8 + side * 0.7, 0.06, 0.088, 0.72, iron, false)
      for (const q of [0.46, 0.72, 0.92])
        rod([-3.96, y, -8 + side * q], [-3.94, y, -8 + side * q], 0.022, ochre)
    }
    ring(-3.95, 1, -8 + side * 0.18, 0.085, 0.015, brass)
    rod([-4.01, 1.08, -8 + side * 0.18], [-3.94, 1.08, -8 + side * 0.18], 0.034, brass)
  }
  // Merchant's cart laden with corded cloth and rolled bolts.
  const x = 3.35,
    z = 1.24
  const wheel = 0.48
  block(x - 0.656, z - 0.94, x + 0.656, z + 1.94)
  rod([x - 0.69, wheel, z], [x + 0.69, wheel, z], 0.072, iron)
  for (const side of [-1, 1]) {
    const xx = x + side * 0.559
    ring(xx, wheel, z, wheel - 0.045, 0.044, timber)
    ring(xx, wheel, z, wheel - 0.009, 0.015, iron)
    ring(xx, wheel, z, wheel - 0.069, 0.016, ash)
    for (let k = 0; k < 12; k++) {
      const a = (k * tau) / 12
      rod([xx, wheel, z], [xx, wheel + 0.421 * cos(a), z + 0.421 * sin(a)], 0.024, ash)
    }
    rod([xx - 0.094, wheel, z], [xx + 0.094, wheel, z], 0.109, timber, 12)
    rod([xx - 0.104, wheel, z], [xx + 0.104, wheel, z], 0.046, iron)
    rod([xx - 0.111, wheel, z], [xx + 0.111, wheel, z], 0.018, brass)
    for (let i = 0; i < 3; i++) {
      box(x + side * 0.441, 0.708 + i * 0.136, z, 0.052, 0.122, 1.653, i === 2 ? ochre : ash)
      box(x, 0.705 + i * 0.136, z + side * 0.823, 0.909, 0.125, 0.06, i === 2 ? 0xb78a58 : 0x99714a)
    }
    for (let i = -1; i < 2; i++) {
      box(x + side * 0.447, 0.875, z + 0.748 * i, 0.091, 0.623, 0.076, timber)
      for (let j = 0; j < 3; j++)
        rod(
          [x + side * 0.44, 0.708 + j * 0.136, z + 0.748 * i],
          [x + side * 0.5, 0.708 + j * 0.136, z + 0.748 * i],
          0.02,
          iron,
        )
    }
    rod([x + side * 0.34, 0.64, z - 0.87], [x + side * 0.34, 0.37, z + 1.89], 0.058, timber)
    rod([x + side * 0.34, 0.625, z + 0.72], [x + side * 0.34, 0.032, z + 0.74], 0.045, timber)
  }
  box(x, 0.626, z, 0.915, 0.1, 1.64, timber)
  for (const [offset, c] of [
    [0.5, 0x93412c],
    [-0.48, 0x306159],
  ]) {
    box(x, 0.999, z + offset, 0.795, 0.42, 0.456, c, false)
    for (let i = -1; i <= 1; i += 2) {
      box(x + i * 0.197, 1.009, z + offset, 0.054, 0.43, 0.47, 0xdebf8d, false)
    }
  }
  for (let j = 0; j < 3; j++) {
    const X = x + (j - 1) * 0.241
    rod([X, 0.765, z], [X, 1.325, z], 0.112, [0xc39349, 0xe7d5b7, 0x61412f][j], 16)
    ring(X, 1.324, z, 0.074, 0.009, 0x8b653e, true)
    ring(X, 1.324, z, 0.036, 0.009, 0x805936, true)
    ring(X, 1.171, z, 0.111, 0.014, 0xb1906c, true)
  }
  // A hanging shop mark gives the collision tests a fixed point of reference.
  const signY = 3.31,
    signZ = 3.27
  box(-3.04, signY, signZ, 2.55, 0.116, 0.135, timber)
  rod([-3.95, 4.02, signZ], [-1.88, signY, signZ], 0.046, iron)
  rod([-1.8, 3.24, signZ], [-1.8, 3.46, signZ], 0.059, brass)
  for (const dx of [-0.355, 0.355]) {
    rod([-2.46 + dx, 3.29, signZ], [-2.46 + dx, 3.065, signZ], 0.019, iron)
  }
  const board = new T.Group()
  const map = quillMark()
  const m = new T.MeshLambertMaterial({ map, emissiveMap: map, emissive: 0x94835b, alphaTest: 0.53 })
  const face = new T.PlaneGeometry(1.17, 1.22)
  for (const side of [-1, 1]) {
    const sideFace = new T.Mesh(face, m)
    sideFace.rotation.y = side < 0 ? PI : 0
    sideFace.position.set(0, -0.61, side * 0.033)
    sideFace.castShadow = true
    board.add(sideFace)
  }
  const core = new T.Mesh(new T.BoxGeometry(1.06, 1.097, 0.063), new T.MeshLambertMaterial({ color: iron }))
  core.position.y = -0.61
  board.add(core)
  board.position.set(-2.46, 3.11, signZ)
  scene.add(board)
  // Long scratches of warm light on a short visible length of river.
  const sea = new T.Mesh(
    new T.PlaneGeometry(332, 101).rotateX(-PI * 0.5),
    new T.MeshPhongMaterial({ color: 0x486567, specular: 0xffdbac, shininess: 18 }),
  )
  sea.position.set(0, -0.74, -69.5)
  const current = uniform(0)
  sea.receiveShadow = true
  sea.material.onBeforeCompile = (shader) => {
    shader.uniforms.streetTide = current
    shader.vertexShader =
      'varying vec2 drift;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ndrift=position.xz;')
    shader.fragmentShader =
      'uniform float streetTide;varying vec2 drift;\n' +
      shader.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        `
     #include <normal_fragment_maps>
     float rip=sin(drift.x*1.51+drift.y*8.2+streetTide*1.42)+sin(drift.y*5.6-drift.x*2.28-streetTide*1.69);
     normal=normalize(normal+mat3(viewMatrix)*vec3(.049*rip,0.,.173*rip));
   `,
      )
  }
  scene.add(sea)
  // Wharf edge. The street itself ends short of the water.
  box(0, -0.39, -20.12, 105, 0.71, 0.37, timber)
  for (let j = -24; j <= 24; j++) {
    const post = j * 2.17
    box(post, -0.44, -20.31, 0.242, 1.36, 0.267, ash)
    if (j % 2) box(post, 0.21, -20.31, 0.253, 0.052, 0.28, iron, false)
  }
  for (const parts of [wood, solid]) {
    const mesh = new T.Mesh(
      mergeGeometries(parts),
      new T.MeshLambertMaterial({ vertexColors: true, map: parts === wood ? oak : null }),
    )
    mesh.castShadow = mesh.receiveShadow = true
    mesh.name = parts === wood ? 'Street joinery' : 'Mercery and ironwork'
    scene.add(mesh)
    for (const g of parts) g.dispose()
  }
  return (t) => {
    board.rotation.x = 0.033 * sin(1.83 * t) + 0.014 * sin(0.65 * t)
    board.rotation.y = 0.04 * sin(0.83 * t)
    current.value = t
  }
}

// The deep eaves and piles of merchandise shield the gutters from skylight.
// Bake their soft footprints once, using the same rectangles as the walker.
function pavementShade(lane, blocks) {
  const ground = lane.getObjectByName('Quay and lane')
  const nx = 128,
    nz = 384
  const bytes = new Uint8Array(nx * nz)
  for (let row = 0; row < nz; row++) {
    const z = ((row + 0.5) * 36) / nz - 18
    for (let col = 0; col < nx; col++) {
      const x = ((col + 0.5) * 12) / nx - 6
      let shade = 0
      for (const b of blocks) {
        const dx = x - clip(x, b.x, b.X),
          dz = z - clip(z, b.z, b.Z)
        const dist = dx * dx + dz * dz
        if (dist < 2.4) shade = Math.max(shade, 0.48 * exp(-11 * dist) + 0.36 * exp(-2.7 * dist))
      }
      bytes[row * nx + col] = Math.round(255 * (1 - shade))
    }
  }
  const map = new T.DataTexture(bytes, nx, nz, T.RedFormat)
  map.minFilter = map.magFilter = T.LinearFilter
  map.channel = 1
  map.needsUpdate = true
  const pos = ground.geometry.attributes.position
  const uv = new T.BufferAttribute(new Float32Array(pos.count * 2), 2)
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + 6) / 12, (pos.getZ(i) - 2) / 36)
  ground.geometry.setAttribute('uv1', uv)
  ground.material.aoMap = map
}

// Several dry leaves catch an intermittent gust near the gutters. The angle
// and position only depend on street time so a replay has identical weather.
function windfall(scene) {
  const random = rng(1701)
  const n = 28,
    vertices = new Float32Array(n * 12),
    colors = [],
    index = []
  const leaves = []
  const shades = [0xb06526, 0xdcab4c, 0xa6402a, 0xba853d, 0xd6a059]
  for (let i = 0; i < n; i++) {
    const col = new T.Color(shades[i % shades.length])
    const k = i * 4
    for (let j = 0; j < 4; j++)
      colors.push(
        ...col
          .clone()
          .multiplyScalar(0.75 + 0.42 * random())
          .toArray(),
      )
    index.push(k, k + 1, k + 2, k, k + 2, k + 3)
    leaves.push({
      x: (i % 2 ? 1 : -1) * (1.72 + 1.07 * random()),
      z: -13 + 22 * random(),
      size: 0.042 + 0.046 * random(),
      phase: random(),
      rate: 0.062 + 0.048 * random(),
      lift: random(),
    })
  }
  const g = new T.BufferGeometry()
  const p = new T.BufferAttribute(vertices, 3).setUsage(T.DynamicDrawUsage)
  g.setAttribute('position', p)
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setIndex(index)
  const patch = new T.Mesh(g, new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true }))
  patch.name = 'Windblown leaves'
  patch.frustumCulled = false
  scene.add(patch)
  return (t) => {
    for (let i = 0; i < n; i++) {
      const leaf = leaves[i]
      const u = (((t * leaf.rate + leaf.phase) % 1) + 1) % 1
      const s = clip((u - 0.33) * 3, 0, 1)
      const arc = sin(PI * s),
        turn = tau * (leaf.phase + s),
        r = leaf.size * Math.min(1, u * 30, (1 - u) * 30)
      const x = leaf.x - 0.37 * s + 0.23 * arc * sin(2 * turn)
      const z = leaf.z + 1.44 * s + 0.17 * arc
      const y = 0.018 + arc * (0.074 + leaf.lift * 0.42)
      const dx = r * cos(turn),
        dz = r * sin(turn),
        roll = 0.029 * arc * cos(3 * turn)
      const k = i * 4
      p.setXYZ(k, x - dx, y - roll, z - dz)
      p.setXYZ(k + 1, x + 0.38 * dz, y + 0.013, z - 0.38 * dx)
      p.setXYZ(k + 2, x + dx, y + roll, z + dz)
      p.setXYZ(k + 3, x - 0.38 * dz, y + 0.007, z + 0.38 * dx)
    }
    p.needsUpdate = true
  }
}

// Place the same lane twenty metres further along the route than the game's
// quay origin. The collision boxes share this offset with their meshes.
export function streetArt(scene) {
  const blocks = []
  const block = (x, z, X, Z) => {
    if (x >= 3.65 || X <= -3.65 || z >= 13 || Z <= -13) return
    blocks.push({ x, z, X, Z })
  }
  const lane = new T.Group()
  lane.position.z = -20
  scene.add(lane)
  const wash = makeLane(lane, (x, z, X, Z) => block(x, z - 20, X, Z - 20))
  // Include the projecting awning poles in the shop footprints.
  for (const [x, z, Z] of [
    [-2.79, -3.57, 0.45],
    [2.91, 3.19, 6.8],
    [3.19, -10.87, -6.61],
  ]) {
    const sign = Math.sign(x)
    block(Math.min(x, 4 * sign), z, Math.max(x, 4 * sign), Z)
  }
  const details = furnishings(scene, lane, block)
  pavementShade(lane, blocks)
  const leaves = windfall(scene)
  const reach = new T.Group()
  reach.position.z = -20
  scene.add(reach)
  const tide = makeReach(reach)
  const birds = seabirds(reach)
  const u = sky(scene)
  const key = new T.DirectionalLight(0xffe4ba, 2.2)
  const fill = new T.DirectionalLight(0xffdfbc, 0.73)
  const bounce = new T.HemisphereLight(0xeceffb, 0xc19376, 1.65)
  scene.add(key, key.target, bounce, fill)
  key.castShadow = true
  key.shadow.mapSize.set(2048, 2048)
  Object.assign(key.shadow.camera, { near: 0.6, far: 87, left: -10, right: 10, bottom: -14, top: 14 })
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.normalBias = 0.01
  key.shadow.bias = -0.00012
  key.shadow.radius = 1.42
  key.target.position.set(0, 1.14, 0)
  fill.position.set(4, 3, 7)
  scene.fog = new T.FogExp2(0xdbc9b2, 0.0057)
  const lamps = [
    [-3.21, 2.02, -7.28],
    [3.33, 2.04, -3.91],
    [-3.32, 2.05, 7.58],
    [3.18, 2.06, 9.56],
  ].map((xyz) => {
    const l = new T.PointLight(0xffa64c, 1, 5.07, 1.67)
    l.position.set(...xyz)
    scene.add(l)
    return l
  })
  const modes = {
    day: [
      0.09, 0, 0xffe0af, 2.44, 0xe9f5ff, 0xd69e79, 1.63, 0xffebcd, 0.82, 0xddd4c6, 0.00575, 0.34, -0.192,
      0.87,
    ],
    gold: [
      0.975, 0, 0xffae5e, 2.69, 0xffdfbf, 0xb46040, 1.19, 0xffb86d, 0.63, 0xe89e70, 0.00685, 3.0, -0.095,
      0.54,
    ],
    moon: [
      0, 1, 0xb8ccff, 0.96, 0x9ab7e9, 0x885c63, 0.92, 0x92b6f3, 0.49, 0x3c4c6a, 0.00735, 6.72, 0.158, 0.79,
    ],
  }
  let period = 0,
    lampPower = 0.1
  function lighting(mode) {
    const [sunset, dark, a, i, b, g, j, c, k, haze, density, lamps, dx, y] = modes[mode] || modes.day
    period = mode === 'moon' ? 2 : mode === 'gold' ? 1 : 0
    u.dusk.value = sunset
    u.darkness.value = dark
    u.sunDir.value.set(dx, y, -1).normalize()
    key.position.copy(key.target.position).addScaledVector(u.sunDir.value, 42)
    key.color.set(a)
    key.intensity = i
    bounce.color.set(b)
    bounce.groundColor.set(g)
    bounce.intensity = j
    fill.color.set(c)
    fill.intensity = k
    scene.fog.color.set(haze)
    scene.fog.density = density
    lampPower = lamps
  }
  function update(t) {
    wash(t)
    details(t)
    leaves(t)
    tide(t, 1, period)
    birds(t, period === 2 ? 1 : 0)
    u.time.value = t
    for (const lamp of lamps) {
      lamp.intensity = lampPower * (1 + 0.052 * sin(5 * t + lamp.position.z))
    }
  }
  lighting('day')
  update(0)
  return { blocks, lighting, update }
}
