import * as T from 'three'
import { rng } from '../motion.js'
import { texture, glow, wet, wind, indoors, breeze, casements, Frame, stocks } from './craft.js'
import { paneSample } from './glazing.js'
import { S } from '../settings.js'
import { waver } from './waver.js'
export { waver }
import { heightAt } from '../world/ground.js'
import { streetGust, gustGLSL } from '../world/air.js'
import { motes } from './motes.js'
const { sin, cos, PI, floor, exp } = Math
const fract = (x) => x - floor(x)
const smooth = T.MathUtils.smoothstep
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
// Tell a frame that it has a lit window, for builders that do not draw
// their windows through building.js. x, z is where the pane stands on the
// ground plan in the frame's own space, outX, outZ the way out of the wall,
// width the width of the glass. upper is true for the floor above.
export function casement(b, x, z, outX, outZ, width, upper = false) {
  b.lit = b.lit || []
  b.lit.push([x, z, outX, outZ, width, upper ? 1 : 0])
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
  // The lamps of the street hang at this height. They light the walls, the
  // ground and the people through world/lanterns.js. The candles and hearths
  // of the rooms take the four real lights.
  const hung = ({ pos, power }) => pos.y > 1.9 && pos.y < 3.1 && power > 1
  for (const p of points) p.hung = hung(p)
  const lanterns = points.filter((p) => p.hung), inner = points.filter((p) => !p.hung)
  // The lit windows are read from the groups under the root, and read again
  // when a stretch of street is built or dropped.
  let sources = [],
    panes = [],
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
    root.updateWorldMatrix(true, false)
    const e = root.matrixWorld.elements
    panes = []
    for (const g of sources)
      for (const [x, z, i, k, w, upper] of g.userData.casements)
        panes.push([e[0] * x + e[8] * z + e[12], e[2] * x + e[10] * z + e[14], e[0] * i + e[8] * k, e[2] * i + e[10] * k, w, upper])
  }
  // For the playtests: the lights of the district last built.
  if (location.search.includes('check')) window.lightCheck = { points, lanterns, get panes() { return panes }, waver, sway, root }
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
      // A lantern out of doors is not lit until the street darkens.
      const lit = pt.hung ? smooth(glow.value, 0.2, 0.62) : 1
      pt.mesh.material.opacity = Math.min(1, (0.52 + 0.36 * glow.value) * pt.flame * halo * lit)
      pt.mesh.scale.setScalar(pt.size * wide * (1 + 0.4 * (pt.flame - 1)))
      pt.mesh.visible = halo * lit > 0.01
    }
    // Window light comes up with the glass as the day goes. Look for new
    // or dropped windows when a frame has been finished, when a group has
    // left the root, and twice a second besides.
    const lit = smooth(glow.value, 0.2, 0.9)
    if (lit > 0.004 && (casements.count !== counted || t - checked > 0.5 || t < checked)) {
      const stale = casements.count !== counted || sources.some((g) => !under(g))
      counted = casements.count
      checked = t
      if (stale) glaze()
    }
    // Lanterns and candles count for more after dark and inside a room.
    const boost = 1 + (L.lamps - 1) * Math.max(glow.value, indoors.value)
    inner.sort((a, b) => a.dist - b.dist)
    lights.forEach((l, i) => {
      const f = inner[i]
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
  update.fixtures = lanterns
  Object.defineProperty(update, 'windows', { get: () => panes })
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
    amount = { value: 0 },
    tint = { value: new T.Color(0.73, 0.845, 0.96) }
  const m = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { now, amount, tint },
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
    fragmentShader: `uniform float amount; uniform vec3 tint; varying float a;
   void main(){gl_FragColor=vec4(tint,.32*amount*a);}`,
  })
  const lines = new T.LineSegments(g, m)
  lines.frustumCulled = false
  lines.renderOrder = 4
  scene.add(lines)
  const duskTint = new T.Color(0.84, 0.69, 0.62),
    nightTint = new T.Color(0.27, 0.35, 0.52)
  return (t, strength, dusk = 0, moon = 0) => {
    now.value = t
    amount.value = strength
    lines.visible = strength > 0.015
    if (lines.visible) tint.value.setRGB(0.73, 0.845, 0.96).lerp(duskTint, dusk * 0.6).lerp(nightTint, moon)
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
      map: { value: stocks().pictures.glass },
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
