import * as T from 'three'
import { rng } from '../motion.js'
import { texture, glow, wet, wind, indoors, breeze, casements, Frame, stocks } from './craft.js'
import { paneSample } from './glazing.js'
import { S } from '../settings.js'
import { mark } from '../things/labels.js'
import { signFor } from '../things/catalogue.js'
import { heightAt } from '../world/ground.js'
import { streetGust, gustGLSL } from '../world/air.js'
import { motes } from './motes.js'
import { headSign } from '../south/tavern-door.js'
const { sin, cos, PI, floor, exp } = Math
const fract = (x) => x - floor(x)
const smooth = T.MathUtils.smoothstep
// Graphic shop devices remain legible across a street. Raised edges and a
// separate gilded line keep them distinct from printed type at close range.
function signboard(device) {
  const map = texture(256, 288, (g, w, h) => {
    const ink = [
      '#95362b',
      '#194a50',
      '#6d2730',
      '#263349',
      '#314930',
      '#753621',
      '#2d434b',
      '#865428',
      '#982523',
      '#24414a',
    ][device]
    g.fillStyle = ink
    g.fillRect(0, 0, w, h)
    g.strokeStyle = g.fillStyle = '#f6cc6c'
    g.lineCap = 'round'
    for (const offset of [9, 16]) {
      g.lineWidth = offset === 9 ? 5 : 2
      g.strokeRect(offset, offset, w - 2 * offset, h - 2 * offset)
    }
    g.translate(128, 144)
    for (const x of [-90, 90])
      for (const y of [-107, 107]) g.fill(new Path2D('M' + x + ' ' + (y - 11) + 'l8 11 -8 11 -8 -11z'))
    const path = (d, fill = true) => g[fill ? 'fill' : 'stroke'](new Path2D(d))
    g.lineWidth = 6
    if (device === 8) {
      g.fillStyle = '#fffae2'
      path(
        'M-54 -39 Q-44 -19 -6 -26 C18 -32 29 -9 52 -12 Q74 -14 81 0 C88 15 84 28 101 38 C75 38 82 9 65 2 L48 -1 Q44 13 58 29 L57 50 L67 58 H47 L44 34 L21 15 L32 45 L13 56 L4 54 L22 40 L10 10 Q-6 -2 -28 11 L-38 48 L-28 57 L-48 57 L-48 17 L-61 37 L-82 40 L-89 35 L-67 29 L-64 3 L-65 -42 L-95 -44 L-99 -51 L-77 -59 Q-72 -70 -55 -68 L-31 -79 L-45 -62 L-29 -56 L-47 -54 Z',
      )
      g.fillStyle = '#312427'
      path('M-100 -52l8 1 -4 6Z M-76 -58l7 -2 -1 5Z')
      g.fillStyle = '#f5be53'
      path('M-68 -31L-48 -41L-44 -33L-67 -24Z')
      g.fillRect(-86, 64, 172, 3)
      g.font = 'bold 16px Georgia,serif'
      g.textAlign = 'center'
      g.fillText('G R E Y H O V N D', 0, 92)
    } else if (device === 0) {
      path(
        'M-60 90 Q-40 67 -36 38 Q-8 -61 79 -94 Q74 -64 64 -44 L44 -28 62 -35 Q42 16 18 25 L-8 31 11 33 -31 42 -55 93',
      )
      g.strokeStyle = ink
      g.lineWidth = 3
      path('M-37 54 Q12 -23 61 -71', false)
      for (let i = 0; i < 6; i++) path('M' + (i * 12 - 25) + ' ' + (29 - 16 * i) + 'l23 -10', false)
    } else if (device === 1) {
      for (let a of [-1, 1]) {
        g.save()
        g.scale(a, 1)
        g.lineWidth = 9
        path('M-18 50 A26 26 0 1 1 -70 50 A26 26 0 1 1 -18 50 M-23 38L43 -87Q51 -48 0 -4', false)
        g.restore()
      }
    } else if (device === 2) {
      for (let i = 0; i < 9; i++) {
        g.rotate((2 * PI) / 9)
        path('M0 -11Q-57 -75 0 -84Q57 -75 0 -11')
      }
      g.fillStyle = ink
      path('M-33 0A33 33 0 1 0 33 0A33 33 0 1 0 -33 0')
    } else if (device === 3) {
      path(
        'M-72 26 Q5 11 55 -82 Q93 -17 30 30 Q-7 53 -72 26 M-12 -2L-33 -83 Q6 -79 8 -29 M-82 18L-96 -23 Q-68 -5 -48 8 M39 -74L8 -90 53 -88',
      )
      path('M-80 65 Q-58 47 -35 65 T11 65 T57 65 T90 60', false)
    } else if (device === 4) {
      path('M-61 -73L64 -73Q66 -18 8 0L10 56 48 72 51 80 -50 80 -47 72 -9 56 -8 0 Q-65 -15 -61 -73')
    } else if (device === 5) {
      for (const s of [-1, 1]) {
        g.save()
        g.scale(s, 1)
        for (let i = 0; i < 5; i++) path('M3 ' + (41 - i * 20) + 'q41 -3 57 -47 -51 12 -57 47')
        g.restore()
      }
      path('M0 -42Q-32 -63 0 -96 Q32 -63 0 -42 M-5 20H5L8 87H-8Z')
    } else if (device === 6) path('M54 -79A85 85 0 1 0 54 79 A90 90 0 0 1 54 -79')
    else if (device === 9) headSign(g)
    else path('M-72 9 L-85 -60 -31 -19 0 -86 31 -19 85 -60 72 9 -72 9 M-70 21L70 21 63 48 -63 48Z')
    const r = rng(91)
    for (let i = 0; i < 4300; i++) {
      g.fillStyle = r() < 0.45 ? '#280e0929' : '#ffeead1a'
      g.fillRect(r() * 256 - 128, r() * 288 - 144, r() * 2, 1 + r() * 7)
    }
  })
  const paint = new T.MeshPhongMaterial({ map, side: T.DoubleSide, specular: 0x261807, vertexColors: true })
  unpainted(paint)
  return paint
}
// A hanging board is one small mesh with one material. Its timber and iron
// carry a texture coordinate that lies off the painting, and keep their own
// colour there.
export const bare = -2
export function unpainted(material) {
  material.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <map_fragment>',
        `#ifdef USE_MAP
       vec4 painted=texture2D(map,vMapUv);
       diffuseColor*=vMapUv.x>-1. ? painted : vec4(1.);
     #endif`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#ifdef USE_EMISSIVEMAP
       totalEmissiveRadiance*=vEmissiveMapUv.x>-1. ? texture2D(emissiveMap,vEmissiveMapUv).rgb : vec3(0.);
     #endif`,
      )
  }
}
// How far a hanging board has swung, in radians. Each board has its own
// phase and a slightly different period. The wind comes and goes, and rain
// or mist brings more of it.
const origin = new T.Vector3(), east = new T.Vector3(1, 0, 0)
export function sway(t, seed, hinge = origin, axis = east) {
  const k = S.motion.signs
  if (!k) return 0
  const a = seed * 6.283,
    rate = 2.6 + 0.5 * seed
  // A board edge-on to the gust barely catches it. The rings let it
  // overshoot a little as the wind drops.
  const cross = axis.z * 0.9 - axis.x * 0.43
  const pressure = streetGust(t - 0.32, hinge.x, hinge.z)
  const swing = sin(t * rate + a) + 0.23 * sin(t * rate * 2.13 + a * 1.7)
  return k * (0.124 * pressure * cross + (0.014 + 0.05 * pressure + 0.021 * breeze.value) * swing)
}
// What each device shows, by number.
export const devices = ['Quill', 'Shears', 'Rose', 'Ship', 'Cup', 'Wheatsheaf', 'Half Moon', 'Crown', 'White Greyhound', 'Paul’s Head']
const turned = new T.Matrix4()
// The shadow pass draws everything with one shared material, which keeps
// the picture of the last thing drawn that had one. After a street was let
// go it drew once more with a painted board's, and so loaded that picture
// again with nobody left to free it. The boards cast through their own.
const boardShadow = new T.MeshDepthMaterial()
export function sign(b, x, device) {
  const skin = 'device' + device
  if (!b.accents[skin]) b.material(skin, signboard(device))
  b.local(x, 2.82, 1.18, PI / 2, () => {
    const iron = 0x3c2922,
      oak = 0x764224
    b.box(-0.265, 0.91, 0, 1.94, 0.098, 0.114, oak, null, 'wood')
    b.beam([-1.16, 0.4, 0], [-0.53, 0.913, 0], 0.072, 0.08, iron)
    b.ball(0.714, 0.91, 0, 0.178, 0.178, 0.178, 0xe8b051)
    // The board, its two painted faces and the irons it hangs by swing
    // together about the bar. They are built around the hinge, 0.913 m
    // above the middle of the board.
    const hung = new Frame(b.g),
      drop = -0.913
    for (const u of [-1, 1]) hung.post([u * 0.314, 0], 0.5 + drop, 0, 0.027, iron, skin)
    hung.box(0, drop, 0, 0.97, 1.08, 0.117, oak, null, skin)
    hung.bins.get(skin).uv.fill(bare)
    // The painted faces stand 7 mm proud of the oak. Half a millimetre,
    // as it was, is less than the depth buffer can tell apart from twenty
    // metres off, and the paint flickered against the board.
    for (const s of [-1, 1])
      hung.wall(
        [-0.445 * s, s * 0.0655],
        [0.445 * s, s * 0.0655],
        -0.504 + drop,
        0.504 + drop,
        0xffffff,
        skin,
        null,
        [1, 1],
      )
    hung.finish(b.g, { [skin]: b.accents[skin] })
    const board = b.g.children.at(-1),
      hinge = b.frame.clone().multiply(new T.Matrix4().makeTranslation(0, -drop, 0))
    const seed = fract(sin(hinge.elements[12] * 12.9898 + hinge.elements[14] * 78.233) * 43758.5453)
    board.name = 'Sign · ' + devices[device]
    mark(b, 0, 0, 0, 0.56, signFor(devices[device]), 0.06)
    board.userData.sign = { device, name: devices[device], width: 0.97, height: 1.08, drop: -drop }
    board.customDepthMaterial = boardShadow
    board.matrixAutoUpdate = false
    board.matrix.copy(hinge)
    const pivot = new T.Vector3(), axis = new T.Vector3()
    board.onBeforeShadow = board.onBeforeRender = () => {
      pivot.setFromMatrixPosition(hinge).applyMatrix4(board.parent.matrixWorld)
      axis.setFromMatrixColumn(hinge, 0).transformDirection(board.parent.matrixWorld)
      board.matrix.copy(hinge).multiply(turned.makeRotationX(sway(wind.value, seed, pivot, axis)))
      board.matrixWorld.multiplyMatrices(board.parent.matrixWorld, board.matrix)
    }
  })
}
function disk(color) {
  return texture(96, 96, (g) => {
    const radial = g.createRadialGradient(48, 48, 0, 48, 48, 48)
    for (let [x, k] of [
      [0, 1],
      [0.18, 0.69],
      [0.54, 0.23],
      [1, 0],
    ])
      radial.addColorStop(x, 'rgba(' + color + ',' + k + ')')
    g.fillStyle = radial
    g.fillRect(0, 0, 96, 96)
  })
}
const seedAt = (x, z) => fract(sin(x * 12.9898 + z * 78.233) * 43758.5453)
// The brightness of one flame about 1. Three waves that never line up give
// a slow waver, and now and then the flame dips for a moment as a draught
// catches it. Each flame has its own seed, so no two move together.
export function waver(t, seed) {
  const k = S.light.flicker
  if (!k) return 1
  const a = seed * 61.7
  const slow = 0.5 * sin(t * 2.3 + a) + 0.3 * sin(t * 5.9 + a * 1.7) + 0.2 * sin(t * 13.1 + a * 2.9)
  const beat = t * 0.45 + seed * 9,
    n = floor(beat),
    chance = fract(sin(n * 127.1 + seed * 311.7) * 43758.5453)
  const dip = chance > 0.7 ? exp(-((beat - n - 0.5) ** 2) * 90) * (0.4 + 0.7 * fract(chance * 17)) : 0
  return Math.max(0.3, 1 + k * 0.12 * (0.8 * slow - dip))
}
// Tell a frame that it has a lit window, for builders that do not draw
// their windows through building.js. x, z is where the pane stands on the
// ground plan in the frame's own space, outX, outZ the way out of the wall,
// width the width of the glass. upper is true for the floor above.
export function casement(b, x, z, outX, outZ, width, upper = false) {
  b.lit = b.lit || []
  b.lit.push([x, z, outX, outZ, width, upper ? 1 : 0])
}
// Light thrown on the ground by lit windows. Every patch is a quad in one
// mesh. The quad starts at the foot of the wall and widens into the street.
const spill = {
  vertex: `
attribute vec3 beam;
varying vec3 ray;
varying float far;
void main(){
  ray=beam;
  vec4 p=modelMatrix*vec4(position,1.);
  far=distance(p.xyz,cameraPosition);
  gl_Position=projectionMatrix*viewMatrix*p;
}`,
  fragment: `
uniform float strength;
varying vec3 ray;
varying float far;
void main(){
  // ray.x runs across the patch from -1 to 1, ray.y from the wall outward.
  float across=1.-smoothstep(.25,1.,abs(ray.x));
  float along=smoothstep(0.,.2,ray.y)*pow(max(0.,1.-ray.y),1.6);
  float a=strength*ray.z*across*along*(1.-smoothstep(30.,45.,far));
  gl_FragColor=vec4(vec3(1.,.45,.14)*a,1.);
}`,
}
// The same six puffs rise from each chimney. Use one draw for the whole
// district and a fixed set of seeds, even when the player can see the skyline.
export function chimneySmoke(root, smoking) {
  if (!smoking.length) return
  const r = rng(501)
  const g = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry())
  const stacks = [], seeds = []
  g.boundingBox = new T.Box3()
  for (const point of smoking) {
    g.boundingBox.expandByPoint(new T.Vector3(...point))
    for (let j = 0; j < 6; j++) {
      stacks.push(...point)
      seeds.push(j / 6, r() * 0.018 + 0.119, r())
    }
  }
  g.boundingBox.expandByScalar(9)
  g.boundingSphere = g.boundingBox.getBoundingSphere(new T.Sphere())
  g.setAttribute('stack', new T.InstancedBufferAttribute(new Float32Array(stacks), 3))
  g.setAttribute('seed', new T.InstancedBufferAttribute(new Float32Array(seeds), 3))
  g.instanceCount = stacks.length / 3
  const material = new T.ShaderMaterial({
    transparent: true, depthWrite: false, fog: true,
    uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), breeze, wet, glow, wind },
    vertexShader: gustGLSL + `
      attribute vec3 seed, stack;
      uniform float wind, wet, glow;
      varying vec2 edge;
      varying vec4 tint;
      #include <fog_pars_vertex>
      void main(){
        vec3 p=(modelMatrix*vec4(stack,1.)).xyz;
        float age=fract(wind*seed.y+seed.x);
        float gust=streetGust(wind-age*1.36,p.xz);
        float size=.43+3.84*age;
        p.xz+=downwind*(1.17+age*3.1+gust*2.06)*age;
        p.xz+=.31*age*sin(vec2(.9,1.)*wind+vec2(8.,6.)*age);
        p.y+=.16+age*(3.86+seed.z);
        vec4 mvPosition=viewMatrix*vec4(p,1.);
        mvPosition.xy+=position.xy*size*vec2(1.,1.14);
        gl_Position=projectionMatrix*mvPosition;
        edge=position.xy;
        float alpha=.39*pow(1.-age,1.16)*(1.+wet*.4)*smoothstep(0.,.06,age);
        tint=vec4(vec3(.75,.68,.58)*(.8-.65*glow),alpha);
        #include <fog_vertex>
      }`,
    fragmentShader: `
      varying vec2 edge;
      varying vec4 tint;
      #include <fog_pars_fragment>
      void main(){
        float soft=1.-smoothstep(.0,.5,length(edge));
        gl_FragColor=vec4(tint.rgb,tint.a*soft*soft);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  })
  const smoke = new T.Mesh(g, material)
  smoke.name = 'Chimney smoke'
  root.add(smoke)
}

export function fires(root, smoking, fixtures) {
  chimneySmoke(root, smoking)
  const flare = disk('255,163,60')
  const points = fixtures.map(([pos, power]) => {
    const mesh = new T.Sprite(
      new T.SpriteMaterial({ map: flare, depthWrite: false, blending: T.AdditiveBlending }),
    )
    mesh.position.set(...pos)
    root.add(mesh)
    return {
      power,
      mesh,
      pos: mesh.position,
      dist: 0,
      size: 0.325 * Math.sqrt(power),
      seed: seedAt(pos[0], pos[2]),
      flame: 1,
    }
  })
  // Paint a warm pool on the paving under each street lantern. Four real
  // lights cannot cover a street, and a lamp that lights nothing looks
  // switched off. Candles and hearths indoors are left out by their height.
  const lanterns = fixtures.filter(([[, y], power]) => y > 1.9 && y < 3.1 && power > 1)
  const pools = new T.Mesh(
    new T.BufferGeometry(),
    new T.MeshBasicMaterial({
      map: disk('255,158,74'),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: T.AdditiveBlending,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      fog: true,
      vertexColors: true,
    }),
  )
  // Each pool keeps its own corners and its own brightness, so it can
  // waver with the flame above it.
  const corners = [-1, -1, 1, -1, 1, 1, -1, 1]
  const reach = lanterns.map(([[x, , z], power]) => ({
    x,
    z,
    r: 2.7 * Math.sqrt(power / 2.15),
    seed: seedAt(x, z),
  }))
  {
    const uv = [],
      index = []
    reach.forEach((pool, i) => {
      uv.push(0, 0, 1, 0, 1, 1, 0, 1)
      index.push(4 * i, 4 * i + 2, 4 * i + 1, 4 * i, 4 * i + 3, 4 * i + 2)
    })
    const n = 12 * reach.length
    pools.geometry.setAttribute('position', new T.Float32BufferAttribute(n, 3).setUsage(T.DynamicDrawUsage))
    pools.geometry.setAttribute('color', new T.Float32BufferAttribute(n, 3).setUsage(T.DynamicDrawUsage))
    pools.geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    pools.geometry.setIndex(index)
    pools.renderOrder = 2
    pools.visible = false
    if (lanterns.length) root.add(pools)
  }
  function spread(t) {
    const place = pools.geometry.attributes.position,
      shade = pools.geometry.attributes.color
    reach.forEach(({ x, z, r, seed }, i) => {
      const f = waver(t, seed),
        s = r * (1 + 0.35 * (f - 1))
      for (let k = 0; k < 4; k++) {
        place.setXYZ(4 * i + k, x + corners[2 * k] * s, 0.035, z + corners[2 * k + 1] * s)
        shade.setXYZ(4 * i + k, f, f, f)
      }
    })
    place.needsUpdate = shade.needsUpdate = true
  }
  spread(0)
  // Window light on the ground. The lit windows are read from the groups
  // under the root, and read again when a stretch of street is built or
  // dropped.
  const patches = new T.Mesh(
    new T.BufferGeometry(),
    new T.ShaderMaterial({
      uniforms: { strength: { value: 0 } },
      vertexShader: spill.vertex,
      fragmentShader: spill.fragment,
      transparent: true,
      depthWrite: false,
      blending: T.CustomBlending,
      blendSrc: T.OneFactor,
      blendDst: T.OneFactor,
      blendSrcAlpha: T.ZeroFactor,
      blendDstAlpha: T.OneFactor,
      side: T.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  )
  patches.name = 'Window light'
  patches.renderOrder = 2
  patches.frustumCulled = false
  patches.visible = false
  root.add(patches)
  let sources = [],
    counted = -1,
    checked = 0
  const under = (o) => {
    while (o && o !== root) o = o.parent
    return !!o
  }
  function glaze() {
    sources = []
    root.traverse((o) => {
      if (o.userData.casements) sources.push(o)
    })
    const pos = [],
      beam = [],
      index = []
    for (const g of sources)
      for (const [x, z, i, k, w, upper] of g.userData.casements) {
        // A ground-floor window lights the paving at its foot. Light from
        // the floor above lands further out, wider and fainter.
        const from = upper ? 0.9 : 0.12,
          to = upper ? 6.2 : 3.5,
          a = w * 0.5 + (upper ? 0.5 : 0.15),
          b = w * 0.5 + (upper ? 1.9 : 1.1),
          power = upper ? 0.62 : 1,
          start = pos.length / 3
        // i, k point out of the wall. -k, i run along it.
        for (const [u, v, half] of [
          [-1, 0, a],
          [1, 0, a],
          [1, 1, b],
          [-1, 1, b],
        ]) {
          const out = v ? to : from
          const px = x + i * out - k * u * half,
            pz = z + k * out + i * u * half
          pos.push(px, 0.036 + heightAt(px, pz), pz)
          beam.push(u, v, power)
        }
        index.push(start, start + 2, start + 1, start, start + 3, start + 2)
      }
    patches.geometry.dispose()
    patches.geometry = new T.BufferGeometry()
    patches.geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    patches.geometry.setAttribute('beam', new T.Float32BufferAttribute(beam, 3))
    patches.geometry.setIndex(index)
    patches.userData.windows = index.length / 6
  }
  // For the playtests: the lights of the district last built.
  if (location.search.includes('check')) window.lightCheck = { points, pools, patches, waver, sway, root }
  // Four fixed light slots shared with the quay, exchanged by distance.
  const update = (t, cam, lights) => {
    const L = S.light
    // A smaller, fainter halo stays on its flame. At full size it reads as
    // a disc hanging in front of the fire.
    const halo = Math.min(1, L.flare),
      wide = 0.5 + 0.5 * Math.min(1.5, L.flare)
    for (const pt of points) {
      pt.dist = pt.pos.distanceToSquared(cam.position)
      pt.flame = waver(t, pt.seed)
      pt.mesh.material.opacity = Math.min(1, (0.52 + 0.36 * glow.value) * pt.flame * halo)
      pt.mesh.scale.setScalar(pt.size * wide * (1 + 0.4 * (pt.flame - 1)))
      pt.mesh.visible = halo > 0.01
    }
    const pooled = L.pools * (0.04 + 0.5 * glow.value) * (1 - 0.3 * wet.value)
    pools.visible = pooled > 0.012
    pools.material.opacity = Math.min(1, pooled)
    if (pools.visible && reach.length) spread(t)
    // Window light comes up with the glass as the day goes. Look for new
    // or dropped windows when a frame has been finished, when a group has
    // left the root, and twice a second besides.
    const lit = L.windows * 0.5 * smooth(glow.value, 0.2, 0.9) * (1 - 0.3 * wet.value)
    if (lit > 0.004 && (casements.count !== counted || t - checked > 0.5 || t < checked)) {
      const stale = casements.count !== counted || sources.some((g) => !under(g))
      counted = casements.count
      checked = t
      if (stale) glaze()
    }
    patches.material.uniforms.strength.value = lit
    patches.visible = lit > 0.004 && sources.length > 0
    // Lanterns and candles count for more after dark and inside a room.
    const boost = 1 + (L.lamps - 1) * Math.max(glow.value, indoors.value)
    points.sort((a, b) => a.dist - b.dist)
    lights.forEach((l, i) => {
      const f = points[i]
      l.intensity = 0
      if (!f) return
      l.position.copy(f.pos)
      l.distance = L.lampReach
      l.intensity =
        f.power *
        (1.36 + glow.value * 1.03) *
        f.flame *
        (1 - T.MathUtils.smoothstep(f.dist, 47, 116)) *
        boost
    })
  }
  // For the light that bounces about the streets (world/radiance.js).
  update.lanterns = points
  return update
}
export function rain(scene) {
  const r = rng(922),
    p = []
  for (let i = 0; i < 3220; i++) {
    const x = r() * 31 - 15.5,
      y = r() * 16,
      z = r() * 31 - 15.5
    p.push(x, y, z, x - 0.05, y + 0.235, z - 0.023)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  const now = { value: 0 },
    amount = { value: 0 }
  const m = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { now, amount },
    vertexShader: `uniform float now;
   varying float a;
   void main(){
      vec3 p=position;
      float tip=mod(float(gl_VertexID),2.);
      vec3 drop=vec3(-.05,.235,-.023)*tip;
      p-=drop;
      // A drop keeps its speed through both ends of a streak. A passing
      // gust draws the fine rain farther sideways than the heavy drops.
      float size=fract(floor(float(gl_VertexID)*.5)*.61803399);
      float gust=sin(now*.87)+.3*sin(now*2.4);
      float weight=1.27-.61*size;
      vec3 wind=vec3((1.73+gust*.87)*weight,-7.1-4.9*size,.77+.41*gust);
      vec3 air=vec3(1.73*now-cos(now*.87)-.109*cos(now*2.4),wind.y*now,.77*now-.47*cos(now*.87));
      air.x*=weight;
      vec3 centre=vec3(cameraPosition.x,cameraPosition.y-3.65,cameraPosition.z);
      p=mod(p-centre+air, vec3(31.,16.,31.))-vec3(15.5,0.,15.5);
      float dist=length(p.xz);
      a=(1.-tip*.89)*smoothstep(.62,2.65,dist)*(1.-smoothstep(9.,15.5,dist))*(.47+1.18*size);
      p+=centre-tip*wind*(.011+.013*size);
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
    fragmentShader: `uniform float amount;varying float a;
   void main(){gl_FragColor=vec4(.73,.845,.96,.32*amount*a);}`,
  })
  const lines = new T.LineSegments(g, m)
  lines.frustumCulled = false
  lines.renderOrder = 4
  scene.add(lines)
  return (t, strength) => {
    now.value = t
    amount.value = strength
    lines.visible = strength > 0.015
  }
}

// A sheared volume runs from the panes to the patch of light on
// the floor. Integrate only the stretch of a view ray inside that volume.
function shaft(width, dx, exposure) {
  const mat = new T.ShaderMaterial({
    uniforms: { glow, wet, exposure: { value: exposure } },
    transparent: true, depthWrite: false, side: T.BackSide, blending: T.AdditiveBlending,
    vertexShader: `
      varying vec3 boxEye, surface;
      void main() {
        boxEye = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz;
        surface = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec3 boxEye, surface;
      uniform float glow, wet, exposure;
      void main() {
        vec3 ray=surface-boxEye;
        vec3 span=(sign(ray)*.5+surface)/(abs(ray)+1e-6)*sign(ray);
        float len=clamp(min(span.x,min(span.y,span.z)),0.,1.);
        vec3 p=surface-ray*(.125*len);
        float scatter=0.;
        for(int i=0;i<4;i++) {
          float frame=smoothstep(.005,.146,.5-max(abs(p.x),abs(p.y)));
          float mullion=smoothstep(.015,.128,abs(fract((p.x+.5)*4.+.5)-.5));
          float dust=.65+.35*cos(27.*p.x+17.*p.y);
          scatter+=frame*mix(.23,1.,mullion)*dust*(.6+p.z);
          p-=ray*(len*.25);
        }
        float sun=exposure*(1.-glow)*(1.-wet*.94);
        gl_FragColor=vec4(1.,.795,.48,sun*scatter*.044*min(1.,len*length(ray)));
      }`,
  })
  const mesh = new T.Mesh(new T.BoxGeometry(), mat)
  // The far rectangle shears down onto the floor, directly under the pane.
  mesh.matrixAutoUpdate = false
  mesh.matrix.set(width, 0, -dx, dx / 2,
    0, 1.23, 1.62, 0.81,
    0, 0, 2.04, -1.204,
    0, 0, 0, 1)
  mesh.name = 'Casement light'
  mesh.matrixWorldNeedsUpdate = true
  return mesh
}

// Project the lead lines onto the boards and soften the light along each
// edge. Dust motes are confined to the space between the pane and its pool.
export function windowLight(parent, o, transform, solids, exposure) {
  const R = rng(o.seed ^ 11776)
  const resolution = o.street ? 256 : 768
  const map = texture(resolution, resolution, (g, w, h) => {
    g.scale(w / o.width, h / o.depth)
    g.translate(o.width / 2, 0)
    // The boards just under a skirting get little light. Bake that
    // narrow line into the existing shadows, leaving the doorway clear.
    for (const side of [-1, 1, 0]) {
      const x = side * o.width / 2
      const edge = side
        ? g.createLinearGradient(x, 0, x - side * .46, 0)
        : g.createLinearGradient(0, o.depth, 0, o.depth - .58)
      edge.addColorStop(0, '#1e0904db')
      edge.addColorStop(.42, '#200b0668')
      edge.addColorStop(1, '#1a090400')
      g.fillStyle = edge
      g.fillRect(-o.width / 2, 0, o.width, o.depth)
    }
    for (const [x, z, width, depth] of solids) {
      g.save()
      g.translate(x, -z)
      g.scale(width * 0.96 + 0.32, depth * 0.85 + 0.29)
      const gradient = g.createRadialGradient(0, 0, 0, 0, 0, 1)
      gradient.addColorStop(0, '#100805bc')
      gradient.addColorStop(0.58, '#1a09044c')
      gradient.addColorStop(1, '#10070100')
      g.fillStyle = gradient
      g.fillRect(-1, -1, 2, 2)
      g.restore()
    }
  })
  const quad = new T.PlaneGeometry(o.width, o.depth).rotateX(-PI / 2)
  const uv = quad.attributes.uv
  for (let i = 0; i < 4; i++) uv.setY(i, 1 - uv.getY(i))
  const screen = new T.Mesh(quad, new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }))
  const a = transform([0, 0, 1])
  const b = transform([0, 0, 0])
  screen.rotation.y = Math.atan2(a[0] - b[0], a[2] - b[2])
  screen.position.set(...transform([0, 0.016, -o.depth / 2]))
  parent.add(screen)
  const group = new T.Group()
  group.position.set(...b)
  group.rotation.y = screen.rotation.y
  parent.add(group)
  const light = new T.ShaderMaterial({
    uniforms: {
      glow, wet, exposure: { value: exposure },
      map: { value: stocks().glass.map },
      leadwork: { value: new T.Vector3(...(o.leadwork ?? [2, 1, 0])) },
    },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `varying vec2 st;
     void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 st;uniform float exposure,glow,wet;
    uniform sampler2D map;
    uniform vec3 leadwork;
    void main(){
      vec2 edge=abs(st-.5)*2.;
      float blur=.049+.21*st.y;
      float fade=smoothstep(.0,blur,1.-edge.x)*smoothstep(0.,blur*1.7,1.-edge.y);
      // The bright end nearest the sill falls away towards the room.
      fade*=1.-.46*st.y;
      // An open counter casts no shadow from mullions or lead.
      float lattice=1.;
      if (leadwork.x>0.) {
        vec2 vMapUv=st*leadwork.xy+vec2(0.,leadwork.z);
        ${paneSample}
        lattice=.24+.76*smoothstep(.035,.115,panes.g);
        lattice*=.16+.84*smoothstep(.032,.123,abs(fract(vMapUv.x*2.+.5)-.5));
      } else {
        // The shopboard and the brackets of its roof soften the two ends.
        lattice=mix(.22,1.,smoothstep(.12,.53,st.y+.93*(1.-edge.x)));
        lattice*=.74+.26*smoothstep(.0,.36,st.x+st.y);
      }
      float sun=exposure*(1.-glow)*(1.-wet*.89);
      gl_FragColor=vec4(mix(vec3(.89,.74,.48),vec3(1.,.34,.075),glow),(.09+.91*lattice)*fade*sun*.49);
    }`,
  })
  const dust = []
  for (const u of o.street ? [Math.sign(o.windowX)] : [-1, 1]) {
    const pane = o.street ? o.windowX : u * 0.305 * o.width
    const width = o.street ? Math.min(2.45, o.awningWidth * 0.8) : 0.242 * o.width
    const mesh = new T.Mesh(new T.PlaneGeometry(width, 1.825), light)
    const dx = -u * 0.442
    const rays = shaft(width, dx, exposure)
    rays.matrix.elements[12] += pane
    group.add(rays)
    const plane = mesh.geometry.attributes.position
    for (let j = 0; j < plane.count; j++)
      plane.setX(j, plane.getX(j) + dx * plane.getY(j) * .63)
    mesh.rotation.x = -PI / 2
    mesh.position.set(pane + dx, 0.019, -2.224)
    group.add(mesh)
    for (let i = 0; i < 110; i++) {
      const h = R()
      dust.push(
        pane + dx * h + (R() - 0.5) * width * 0.88,
        Math.max(0.21, (1 - h) * 1.62 + (R() - 0.43) * 1.06),
        -0.24 - 1.97 * h,
      )
    }
  }
  group.add(motes(dust, exposure))
}
