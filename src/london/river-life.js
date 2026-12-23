// The craft that lie at the stairs and in the Pool, and the swans and
// ducks on the river. Everything here is in Bankside's own numbers, the
// frame of the group that holds the reach (src/world/thames.js); places
// are written in the City's numbers and turned with toLocal.
//
// London Bridge stopped every masted sea-going ship. Above it the river
// belonged to wherries, western barges, lighters, private barges and
// fishing boats; below it, in the Pool, ships lay at their moorings in
// tiers. See notes/river-craft.md for the evidence.
//
// Each kind of moored craft is one instanced mesh for the reach above the
// bridge and one for the Pool, so a view costs one draw per kind in sight.
// Every hull is registered for the swimmer and the camera.
import * as T from 'three'
import { toLocal } from '../world/thames.js'
import { surfaceAt, registerHull, hulls, level, bands } from '../thames-water.js'
import { waterfowl, swanLine } from '../creatures/waterfowl.js'
import { swanNear } from '../creatures/fowl.js'
import { watch } from '../things/labels.js'
import { creatures } from '../things/catalogue.js'
import { glow } from '../places/craft.js'
import { bridgeZ } from '../bridge/plan.js'
import {
  Batch, vessel, roughly, wherry, westernBarge, lighter, peterBoat, privateBarge, hoy, shipsBoat, tiltBoat, ship,
} from '../reach.js'

const { PI, sin, cos, atan2, hypot, min, max, abs } = Math
// Bow directions in the City's terms: towards the City (n), towards
// Bankside (s), upstream (w) and downstream (e).
const bows = { n: PI, s: 0, w: -PI / 2, e: PI / 2 }
const bridge = toLocal(0, bridgeZ)[0]

function seeded(key) {
  let s = key >>> 0 || 1
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296
}

// The north wall's face and Bankside's quay line, as distances out.
const wall = -261.1
// Wherries lie nosed in at a stair, in a row either side of it, clear of
// the stair itself and of anyone swimming in to it.
function stairs(list, z0, west, east, r, opts = {}) {
  const { kinds = ['empty', 'empty', 'waiting'], gap = 3.3, x = wall - 3.95 } = opts
  for (const [side, count] of [[-1, west], [1, east]]) {
    for (let i = 0; i < count; i++) {
      const z = z0 + side * (gap + i * 1.78 + r() * 0.12)
      const [lx, lz] = toLocal(x - r() * 0.5, z)
      list.push({ kind: kinds[Math.floor(r() * kinds.length)], x: lx, z: lz, yaw: bows.n + (r() - 0.5) * 0.12, tie: side })
    }
  }
}
// The same on Bankside, where the quay line is z = 0 in its own numbers.
function bankStairs(list, x0, side, count, r) {
  for (let i = 0; i < count; i++) {
    const x = x0 + side * i * 1.78
    list.push({ kind: r() < 0.35 ? 'waiting' : 'empty', x, z: -4.1 - r() * 0.3, yaw: bows.s + (r() - 0.5) * 0.1, bank: true })
  }
}

// Where everything lies. `x, z` are Bankside's numbers, `yaw` its heading.
export function fleetPlan() {
  const r = seeded(1593)
  const wherries = []
  stairs(wherries, -194, 3, 2, r) // Paul's Wharf; the playable wherry lies at the stair itself
  stairs(wherries, -117, 3, 2, r) // Queenhithe
  stairs(wherries, -31, 3, 3, r) // Old Swan stairs, above the bridge
  stairs(wherries, 77, 2, 3, r) // Billingsgate
  stairs(wherries, 264, 2, 2, r) // Tower Stairs
  bankStairs(wherries, -3.05, -1, 2, r) // Bankside's west stairs
  bankStairs(wherries, 32.4, 1, 3, r) // and its east stairs
  bankStairs(wherries, 18.7, 1, 2, r) // beside the stepped wharf east of them
  const at = (x, z, bow, extra = {}) => {
    const [lx, lz] = toLocal(x, z)
    return { x: lx, z: lz, yaw: bows[bow] + (extra.turn || 0), ...extra }
  }
  return {
    wherries,
    // Queenhithe, the old harbour for the corn and malt of the western barges.
    barges: [at(wall - 7.2, -133.9, 'n'), at(wall - 7.4, -137.7, 'n', { turn: 0.03 }), at(wall - 7.1, -67.2, 'n')],
    lighters: [at(wall - 1.85, -86, 'w'), ...[[250, -40.4], [286, -55.2]].map(([x, z]) => ({ x, z, yaw: bows.w }))],
    // The Earl of Pembroke's barge at the water gate of Baynard's Castle.
    privateBarge: [at(-282.4, -289.5, 'w')],
    peterBoats: [{ x: -95, z: -14, yaw: 2.6 }, { x: -128, z: -11.5, yaw: 2.2 }, { ...at(-266.5, -240, 'w', { turn: 0.4 }) }],
    // The Pool: ships head to the tide in tiers, a little apart.
    ships: [[250, -45], [285, -40], [326, -56], [420, -48]].map(([x, z], i) => ({ x, z, yaw: bows.w + (i % 2 ? 0.03 : -0.02) })),
    barks: [[250, -54.5], [326, -46], [372, -52]].map(([x, z]) => ({ x, z, yaw: bows.w + 0.02, scale: 0.82 })),
    colliers: [[285, -50.5], [372, -42]].map(([x, z]) => ({ x, z, yaw: bows.w - 0.02, scale: 0.86 })),
    hoys: [
      ...[[196, -16], [238, -18], [302, -15.5]].map(([x, z]) => ({ x, z, yaw: bows.w + 0.05 })),
      // Smacks from the oyster grounds and the fishing towns off Billingsgate.
      ...[[219, -86], [226.5, -85], [241, -86.5], [248, -85.5]].map(([x, z]) => ({ x, z, yaw: bows.w - 0.04, scale: 0.62 })),
    ],
    boats: [[263, -45], [298.5, -40.6], [339.5, -56], [262, -50.2], [432, -48]].map(([x, z], i) => ({ x, z, yaw: bows.w + 0.2 * sin(i * 2.3) })),
    tiltBoats: [at(wall - 1.6, 92.5, 'e')],
  }
}

// The eye, in these numbers, as of the last frame drawn.
const eye = new T.Vector3(1e6, 0, 1e6)
const near = 55

// An instanced mesh of one kind for each part of the river, bobbing.
// Kinds with many boats have a coarse build too; each frame the boats
// near the eye take the full one.
function moor(group, make, spots, name, lod = false) {
  const built = make()
  const geometry = built.geometry, hull = built.userData.hull
  const far = lod ? roughly(make).geometry : null
  const out = []
  for (const part of [spots.filter((s) => s.x < bridge), spots.filter((s) => s.x >= bridge)]) {
    if (!part.length) continue
    const mesh = new T.InstancedMesh(geometry, vessel, part.length)
    mesh.name = name
    group.add(mesh)
    let distant = null
    if (far) {
      distant = new T.InstancedMesh(far, vessel, part.length)
      distant.name = name + ' (far)'
      group.add(distant)
    }
    const bodies = part.map((s) => {
      const o = new T.Object3D()
      o.position.set(s.x, 0, s.z)
      o.rotation.order = 'YXZ'
      o.rotation.y = s.yaw
      o.scale.setScalar(s.scale || 1)
      return { o, s, p: (s.x * 7.13 + s.z * 3.7) % (2 * PI) }
    })
    out.push({ mesh, distant, bodies, hull, ready: false })
  }
  return out
}

function settle(fleet, t, register) {
  for (const part of fleet) {
    const { mesh, distant, bodies, hull } = part
    let a = 0, b = 0
    for (let i = 0; i < bodies.length; i++) {
      const { o, s, p } = bodies[i]
      const k = s.scale || 1
      const l = hull.length * k * 0.6, w = hull.beam * k
      const fx = sin(o.rotation.y), fz = cos(o.rotation.y)
      const { x, z } = o.position
      const bow = surfaceAt(x + fx * l, z + fz * l, t), stern = surfaceAt(x - fx * l, z - fz * l, t)
      const port = surfaceAt(x + fz * w, z - fx * w, t), star = surfaceAt(x - fz * w, z + fx * w, t)
      o.position.y = (bow + stern + port + star) * 0.25 - 0.006
      o.rotation.x = (stern - bow) / (2 * l)
      o.rotation.z = (port - star) / (2 * w)
      // A slow swing at the painter or the mooring.
      o.rotation.y = s.yaw + 0.022 * sin(0.21 * t + p) / k
      o.updateMatrix()
      const close = !distant || !part.ready || hypot(x - eye.x, z - eye.z) < near * k
      if (close) mesh.setMatrixAt(a++, o.matrix)
      if (distant && (!close || !part.ready)) distant.setMatrixAt(part.ready ? b++ : i, o.matrix)
      if (register) registerHull(register.next++, o, { length: hull.length, beam: hull.beam, height: hull.height })
    }
    if (!part.ready) {
      // Bound every boat once, so culling never loses one, then split.
      mesh.computeBoundingSphere()
      distant?.computeBoundingSphere()
      part.ready = true
      if (distant) {
        mesh.count = 0
        distant.count = bodies.length
      }
    } else if (distant) {
      mesh.count = a
      distant.count = b
      distant.instanceMatrix.needsUpdate = true
    }
    mesh.instanceMatrix.needsUpdate = true
  }
}

// Free-standing mooring posts off the stairs, each with the painters of
// the boats made fast to it.
function posts(group, wherries) {
  const m = new Batch()
  const groups = new Map()
  for (const w of wherries) {
    const key = `${Math.round(w.x / 12)}:${w.bank ? 'b' : 'n'}:${w.tie ?? 0}`
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(w)
  }
  for (const boats of groups.values()) {
    const end = boats.reduce((a, b) => (Math.abs(b.x - boats[0].x) > Math.abs(a.x - boats[0].x) ? b : a))
    const dir = Math.sign(end.x - boats[0].x) || (boats[0].tie ?? 1)
    const px = end.x + dir * 1.1
    const pz = boats[0].bank ? -1.1 : toLocal(wall - 0.9, 0)[1]
    const top = level + 1.25
    m.rod([px, level - 1.5, pz], [px, top, pz], 0.15, 0x3a2e26, 0.13, 6, true)
    m.rod([px, level - 0.06, pz], [px, level + 0.1, pz], 0.165, 0x2a2420, 0.165, 6)
    m.rod([px, top - 0.25, pz], [px, top - 0.15, pz], 0.15, 0x6a5a44, 0.15, 6)
    for (const b of boats) {
      const tipZ = b.z + cos(b.yaw) * 3.45, tipX = b.x + sin(b.yaw) * 3.45
      const mid = [(px + tipX) / 2, level + 0.6, (pz + tipZ) / 2]
      m.rod([px, top - 0.2, pz], mid, 0.014, 0x8a7a5a, 0.014, 3)
      m.rod(mid, [tipX, level + 0.92, tipZ], 0.014, 0x8a7a5a, 0.014, 3)
    }
  }
  const mesh = m.mesh('Mooring posts')
  group.add(mesh)
}

export function moorings(group) {
  const plan = fleetPlan()
  const kinds = { empty: [], waiting: [] }
  for (const w of plan.wherries) kinds[w.kind].push(w)
  const make = (f) => f
  const fleet = [
    ...moor(group, make(() => wherry('empty', 0)), kinds.empty, 'Moored wherries', true),
    ...moor(group, make(() => wherry('waiting', 2)), kinds.waiting, 'Watermen waiting', true),
    ...moor(group, make(() => westernBarge(false)), plan.barges, 'Moored western barges'),
    ...moor(group, make(() => lighter(false)), plan.lighters, 'Moored lighters'),
    ...moor(group, make(() => privateBarge()), plan.privateBarge, 'Private barge'),
    ...moor(group, make(() => peterBoat(true)), plan.peterBoats, 'Peter-boats'),
    ...moor(group, make(() => ship({ ensign: 'george' })), plan.ships, 'Ships'),
    ...moor(group, make(() => ship({ ensign: 'striped' })), plan.barks, 'Barks'),
    ...moor(group, make(() => ship({ ensign: 'george', coal: true })), plan.colliers, 'Colliers'),
    ...moor(group, make(() => hoy()), plan.hoys, 'Hoys and smacks', true),
    ...moor(group, make(() => shipsBoat()), plan.boats, "Ships' boats"),
    ...moor(group, make(() => tiltBoat()), plan.tiltBoats, 'Tilt-boat'),
  ]
  posts(group, plan.wherries)
  return { fleet, settle: (t, register) => settle(fleet, t, register) }
}

// ---------------------------------------------------------------------------
// Swans and mallard. Visitors in the 1590s remarked on the number of swans
// on the Thames at London. Mute swans in pairs with their grey-brown cygnets
// of the year, and small flocks of adults, keep near both banks and by the
// starlings. creatures/waterfowl.js draws them; this decides where they go
// and what they do.

// How a bird holds itself: the four bends of the neck from the breast up,
// then its turn, the head's turn, wings raised, bow down, and how low it
// floats.
const holds = {
  swan: {
    glide: [0, 0, 0, 0, 0, 0, 0, 0, 0],
    low: [-0.42, 0.3, 0.42, 0.05, 0, 0, 0, 0, 0],
    alert: [0.08, -0.14, -0.14, 0.1, 0, 0, 0, 0, 0],
    feed: [1.2, 0.92, 0.42, 0.05, 0, 0, 0, 0.1, 0],
    upend: [1.0, 0.45, 0.1, 0, 0, 0, 0, 1.32, 0.05],
    preen: [-0.5, -0.25, 1.35, 1.25, 1.9, 0.5, 0.12, 0, 0],
    sleep: [-0.95, -0.95, 0.62, 1.2, 0.35, 2.5, 0, -0.02, 0],
    busk: [-0.72, -0.32, 0.62, 0.38, 0, 0, 1, -0.05, 0],
    strike: [0.62, 0.18, -0.35, -0.3, 0, 0, 0.9, 0.04, 0],
  },
  duck: {
    glide: [0, 0, 0, 0, 0, 0, 0, 0, 0],
    low: [-0.3, 0.1, 0.2, 0, 0, 0, 0, 0, 0],
    alert: [0.1, -0.1, -0.1, 0, 0, 0, 0, 0, 0],
    feed: [1.0, 0.7, 0.4, 0.1, 0, 0, 0, 0.12, 0],
    upend: [0.9, 0.5, 0.2, 0, 0, 0, 0, 1.4, 0.01],
    preen: [-0.3, -0.2, 0.9, 0.9, 1.9, 0.6, 0, 0, 0],
    sleep: [-0.8, -0.7, 0.4, 0.8, 0.3, 2.6, 0, 0, 0],
    busk: [0.1, -0.1, -0.1, 0, 0, 0, 0, 0, 0],
    strike: [0.1, -0.1, -0.1, 0, 0, 0, 0, 0, 0],
  },
}
// What a bird turns to next, how likely each is and how long it lasts.
const byDay = [['glide', 0.42, 9, 14], ['low', 0.16, 8, 14], ['feed', 0.2, 3, 5], ['preen', 0.1, 5, 9], ['upend', 0.06, 3, 4], ['alert', 0.06, 2, 4]]
const byNight = [['sleep', 0.8, 40, 60], ['low', 0.14, 8, 14], ['preen', 0.06, 4, 6]]

// The water round a bird: darker against its side, a small wash spreading
// from the breast as it swims, and a ring where a head or a tail goes under.
const wash = {
  vertexShader: `
    attribute vec3 mark;   // speed, size, and the age of the ring
    uniform float time;
    varying vec2 at;
    varying vec3 vMark;
    void main(){
      at=position.xz; vMark=mark;
      vec3 p=(instanceMatrix*vec4(position.x,0.,position.z,1.)).xyz;
      p.y=${level.toFixed(3)}+.006${bands.map((b) => `+${b.z}*sin(${b.x.toFixed(3)}*p.x+${b.y.toFixed(3)}*p.z+${b.w.toFixed(3)}*time)`).join('')};
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
  fragmentShader: `
    uniform float time, hours;
    varying vec2 at;
    varying vec3 vMark;
    void main(){
      vec2 q=at/vMark.y;
      float speed=clamp(vMark.x*3.2,0.,1.);
      // The dark of the body against the water.
      float hull=length(q*vec2(2.05,1.06)-vec2(0.,-.03));
      float dark=.62*(1.-smoothstep(.42,.92,hull));
      // Two arms opening behind the breast, broken by the ripples.
      float back=.34-q.y;
      float bent=back+.05*sin(q.x*11.+time*1.7)+.03*sin(q.x*23.-time*2.3);
      float arm=abs(q.x)-.06-.36*bent;
      float fade=smoothstep(.02,.3,back)*(1.-smoothstep(.35,1.55,back))*speed*(.62+.38*sin(back*13.-time*3.4));
      float wide=20.-9.*clamp(back,0.,1.4);
      float light=fade*(.34*exp(-abs(arm)*wide)-.30*exp(-abs(arm+.10)*wide)+.16*exp(-abs(arm+.20)*wide));
      // A ring from a dip.
      float r=length(q-vec2(0.,.42)), front=vMark.z*.42;
      light+=.5*exp(-abs(r-front)*26.)*(1.-smoothstep(.3,2.2,vMark.z))*step(.01,vMark.z);
      light-=.3*exp(-abs(r-front+.06)*26.)*(1.-smoothstep(.3,2.2,vMark.z))*step(.01,vMark.z);
      float day=mix(1.,.16,hours);
      vec3 hue=light>0.?vec3(.74,.80,.84)*day:vec3(.02,.05,.06);
      float a=clamp(abs(light),0.,.7);
      // Lay the dark first and the light over it.
      float both=a+dark*(1.-a);
      gl_FragColor=vec4((hue*a+vec3(.015,.035,.04)*dark*(1.-a))/max(.001,both),both);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
}

// Homes of the groups in Bankside's numbers, with how many adults and
// cygnets. They keep near the banks and the starlings, out of the lanes
// the boats use in mid-river and the wherry's crossing.
const swanHomes = [
  // North bank, above the bridge
  [toLocal(-266, -150), 2, 3], [toLocal(-267, -232), 3, 0], [toLocal(-266.5, -75), 2, 2], [toLocal(-266, -48), 3, 0],
  // South bank
  [[-110, -10], 2, 3], [[-30, -9.5], 3, 0], [[63, -11], 2, 3], [[95, -9], 3, 0], 
  // Above and below the starlings
  [[136, -24], 3, 0], [[134, -58], 2, 2], [[168, -36], 2, 3],
  // The Pool, near the banks
  [[205, -8], 2, 0], [[285, -90], 2, 0],
]
const duckHomes = [[[-60, -7], 4], [toLocal(-264, -160), 3], [[120, -9], 3], [toLocal(-264.5, -98), 3]]

function birdsFor(homes, r, duck) {
  const out = []
  homes.forEach(([home, adults, young = 0], g) => {
    for (let i = 0; i < adults + young; i++) {
      const cygnet = i >= adults
      out.push({
        home, group: g, x: home[0] + (r() - 0.5) * 5, y: level, z: home[1] + (r() - 0.5) * 3, heading: r() * 2 * PI,
        phase: r(), speed: (duck ? 0.18 : 0.12) + r() * 0.08, young: cygnet, vx: 0, vz: 0,
        // The cob of a family guards it. A duck wears the second plumage.
        cob: !duck && young > 0 && i === 0, other: duck ? i % 2 === 1 : cygnet,
        scale: duck ? 0.98 + 0.08 * r() : cygnet ? 0.9 + 0.06 * r() : i % 2 ? 0.95 + 0.04 * r() : 1.02 + 0.06 * r(),
        act: 'glide', until: r() * 12, side: r() < 0.5 ? -1 : 1,
        now: new Float32Array(9), neck: [0, 0, 0, 0], turn: 0, look: 0, wings: 0, pitch: 0, roll: 0, ring: 0,
      })
    }
  })
  return out
}

// `movers()` gives the boats under way. `call(name, at)` makes a sound.
export function wildfowl(group, movers, call = null) {
  const r = seeded(1066)
  const chance = Math.random
  const flocks = [
    { kind: 'swan', birds: birdsFor(swanHomes, r, false), room: 1.35, shy: 3.4 },
    { kind: 'duck', birds: birdsFor(duckHomes, r, true), room: 0.55, shy: 4.6 },
  ]
  for (const f of flocks) f.draw = waterfowl(group, f.kind, f.birds.length)

  const most = 24
  const sheet = new T.PlaneGeometry(1, 1, 4, 6).rotateX(-PI / 2)
  // From ahead of the breast to where the wash dies away.
  for (let i = 0, p = sheet.attributes.position; i < p.count; i++) p.setXYZ(i, p.getX(i) * 2.3, 0, 0.95 - (0.5 - p.getZ(i)) * 3)
  const marks = new T.InstancedBufferAttribute(new Float32Array(most * 3), 3).setUsage(T.DynamicDrawUsage)
  sheet.setAttribute('mark', marks)
  const time = { value: 0 }
  const water = new T.InstancedMesh(sheet, new T.ShaderMaterial({ ...wash, uniforms: { time, hours: glow }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }), most)
  water.name = 'Water round the birds'
  water.frustumCulled = false
  water.renderOrder = 1
  water.count = 0
  group.add(water)
  // This one is always drawn when the river is, so it notes the eye. The
  // mirrored view from under the water is left out.
  const facing = new T.Vector3(), probe = new T.Vector3()
  water.onBeforeRender = (renderer, scene, camera) => {
    if (!camera.isPerspectiveCamera) return
    probe.setFromMatrixPosition(camera.matrixWorld)
    group.worldToLocal(probe)
    if (probe.y < level) return
    eye.copy(probe)
    camera.getWorldDirection(facing).transformDirection(turned.copy(group.matrixWorld).invert())
  }
  const turned = new T.Matrix4(), o = new T.Object3D()
  let lastCall = -10

  // Choose what to do next.
  function think(b, t, night, kind) {
    let k = chance()
    const list = night ? byNight : byDay
    let next = list[0]
    for (const e of list) if ((k -= e[1]) <= 0) { next = e; break }
    b.act = next[0]
    b.until = t + next[2] + chance() * next[3]
    b.side = chance() < 0.5 ? -1 : 1
    if (b.act === 'feed' || b.act === 'upend') b.ring = 0.02
    if (kind === 'duck' && b.act === 'preen' && chance() < 0.5) b.act = 'feed'
  }

  function step(f, t, dt, will, night, boats) {
    const list = f.birds
    // A family whose cob is facing Will draws off behind him.
    const guarded = new Set()
    for (let i = 0; i < list.length; i++) {
      const b = list[i]
      // Each group wanders slowly about its home; the young keep close.
      const g = b.group * 1.7 + (f.kind === 'duck' ? 40 : 0)
      const tx = b.home[0] + 6 * sin(t * 0.017 + g) + 2.2 * sin(t * 0.041 + g * 3) + (i % 3) * 1.1 - 1.1
      const tz = b.home[1] + 1.6 * sin(t * 0.023 + g * 2) + ((i % 2) - 0.5) * 1.3
      let ax = tx - b.x, az = tz - b.z
      const d = hypot(ax, az)
      let want = min(b.speed, d * 0.08)
      if (b.act === 'sleep' || b.act === 'preen') want *= 0.15
      if (b.act === 'feed' || b.act === 'upend') want *= 0.3
      ax = d > 0.01 ? (ax / d) * want : 0
      az = d > 0.01 ? (az / d) * want : 0
      let face = null, quick = 0.8, spun = false

      // Will in the water, or his boat close by.
      const wx = will ? b.x - will.x : 99, wz = will ? b.z - will.z : 99, dw = hypot(wx, wz)
      const seen = b.heed
      b.heed = null
      if (seen || b.cue) {
        // Looked at closely, it stays where it is and holds up its head; or
        // it does what the close look asks (src/ideas/stages/beasts.js).
        const { face: to, away } = b.cue || {}
        b.act = away ? 'glide' : 'alert'
        b.until = t + 1
        if (away) {
          const off = hypot(b.x - away[0], b.z - away[1]) || 1, go = off < away[2] ? 0.75 : 0
          ax = ((b.x - away[0]) / off) * go
          az = ((b.z - away[1]) / off) * go
          quick = 1.6
        } else {
          ax = az = 0
          quick = 2.4
          if (to != null) {
            const turn = atan2(sin(to - b.heading), cos(to - b.heading))
            b.heading += max(-1.5, min(1.5, turn * 2.2)) * dt
          }
          spun = true
        }
      } else if (b.cob && will && dw < (b.act === 'busk' || b.act === 'strike' ? 8.5 : 6)) {
        // He comes at whoever swims near his cygnets, in surges, wings up,
        // and stops short; now and then he strikes at the air.
        guarded.add(b.group)
        if (b.act !== 'busk' && b.act !== 'strike') {
          b.act = 'busk'
          b.until = t + 1.5
          if (call && t - lastCall > 1.5) call('hiss', b, (lastCall = t))
        } else if (t > b.until) {
          b.act = b.act === 'busk' && dw < 2.6 ? 'strike' : 'busk'
          b.until = t + (b.act === 'strike' ? 0.35 : 1.1 + chance() * 1.6)
          if (b.act === 'strike' && call) call('hiss', b, (lastCall = t))
        }
        face = atan2(-wx, -wz)
        const push = dw > 1.75 ? 0.62 + 0.5 * sin(t * 4.2) : dw < 1.35 ? -0.7 : 0
        ax = (-wx / dw) * push
        az = (-wz / dw) * push
        quick = 2.6
      } else if (will && (guarded.has(b.group) || dw < f.shy)) {
        // The rest draw away and watch him.
        if (!guarded.has(b.group) || dw < 7) {
          const k = (guarded.has(b.group) ? 0.42 : 0.34 + 0.5 * (1 - dw / f.shy)) / max(0.2, dw)
          ax = wx * k
          az = wz * k
          quick = 1.6
        }
        b.act = 'alert'
        b.until = t + 1.5 + chance()
      } else if (t > b.until) think(b, t, night, f.kind)

      // Give way to boats under way, and to one another.
      if (!spun) for (const m of boats) {
        const dx = b.x - m.x, dz = b.z - m.z, q = dx * dx + dz * dz
        if (q > 100 || q < 1e-4) continue
        const k = (1 - Math.sqrt(q) / 10) * 1.1 / Math.sqrt(q)
        ax += dx * k
        az += dz * k
        if (q < 36 && !b.cob) b.act = 'alert'
      }
      const room = f.room * f.room
      if (!spun) for (let j = Math.max(0, i - 6); j < min(list.length, i + 6); j++) {
        if (j === i) continue
        const dx = b.x - list[j].x, dz = b.z - list[j].z, q = dx * dx + dz * dz
        if (q < room && q > 1e-4) {
          const k = (0.1 * (1 - q / room)) / Math.sqrt(q)
          ax += dx * k
          az += dz * k
        }
      }
      const k = 1 - Math.exp(-dt * quick)
      b.vx += (ax - b.vx) * k
      b.vz += (az - b.vz) * k
      b.x += b.vx * dt
      b.z += b.vz * dt
      const v = hypot(b.vx, b.vz)
      const before = b.heading
      if (spun) {
        // It turns as it was asked to.
      } else if (face !== null || v > 0.03) {
        const a = face ?? atan2(b.vx, b.vz)
        b.heading += atan2(sin(a - b.heading), cos(a - b.heading)) * min(1, dt * (face === null ? 1.2 : 3))
      } else b.heading += 0.02 * dt * sin(t * 0.1 + b.phase * 7)

      // Ease into the way it holds itself. A strike is quick, sleep slow.
      const hold = holds[f.kind][b.act]
      const ease = 1 - Math.exp(-dt * (b.act === 'strike' ? 14 : b.act === 'busk' || b.act === 'alert' ? 3.4 : 1.7))
      for (let j = 0; j < 9; j++) {
        const m = j === 4 || j === 5 ? b.side : 1
        b.now[j] += (hold[j] * m - b.now[j]) * ease
      }
      const n = b.now, calm = b.act === 'glide' || b.act === 'low' || b.act === 'alert' ? 1 : 0
      const beat = sin(t * 0.7 + b.phase * 9)
      b.neck[0] = n[0] + 0.03 * beat + calm * 0.05 * min(1, v * 4) * sin(t * 3.4 + b.phase * 20)
      b.neck[1] = n[1] - 0.03 * beat
      b.neck[2] = n[2] + 0.02 * sin(t * 0.43 + b.phase * 5)
      // Working under water, and nibbling along the wing.
      b.neck[3] = n[3] + (b.act === 'feed' || b.act === 'upend' ? 0.16 * sin(t * 5 + b.phase * 9) : b.act === 'preen' ? 0.13 * sin(t * 9) : 0)
      b.turn = n[4] + calm * 0.22 * sin(t * 0.23 + b.phase * 14) ** 3
      b.look = n[5] + calm * 0.7 * sin(t * 0.31 + b.phase * 23) ** 5
      if (will && calm && dw < 12) {
        // It turns its head to keep an eye on him.
        const a = atan2(-wx, -wz) - b.heading
        b.look += (max(-1.3, min(1.3, atan2(sin(a), cos(a)))) * (1 - dw / 12) * 1.4 - b.look) * 0.8
      }
      b.wings = n[6]
      const fx = sin(b.heading), fz = cos(b.heading)
      b.y = surfaceAt(b.x, b.z, t) - 0.012 - n[8] + (b.act === 'upend' ? 0.02 * sin(t * 3.1) : 0)
      b.pitch = n[7] + (surfaceAt(b.x - fx * 0.4, b.z - fz * 0.4, t) - surfaceAt(b.x + fx * 0.4, b.z + fz * 0.4, t)) * 1.2
      b.roll = max(-0.12, min(0.12, (before - b.heading) * 2.5)) + 0.015 * sin(t * 2.1 + b.phase * 30)
      if (b.ring) b.ring = b.ring > 2.4 ? (b.act === 'feed' || b.act === 'upend' ? 0.02 : 0) : b.ring + dt
      b.v = v
      if (b.body) {
        // Where it is in the world, for the one that stands in for it.
        const { root } = b.body
        probe.set(b.x, b.y, b.z).applyMatrix4(group.matrixWorld)
        root.position.copy(probe)
        root.rotation.set(b.pitch, b.heading + bearing(), b.roll)
        root.scale.setScalar(b.scale)
      }
    }
  }
  // How far round the group stands in the world.
  const bearing = () => atan2(group.matrixWorld.elements[8], group.matrixWorld.elements[10])

  // What can be looked at: the grown swans. `cue.face` and `cue.away`
  // are in the numbers of this group, and `local` turns the world's into them.
  const local = { bearing, point: (x, z) => (probe.set(x, 0, z).applyMatrix4(turned.copy(group.matrixWorld).invert()), [probe.x, probe.z]) }
  const near = new T.Vector3()
  let stood = false
  const off = watch(() => {
    let top = group
    while (top.parent) top = top.parent
    if (!top.isScene) {
      if (stood) off()
      return []
    }
    stood = true
    const out = []
    for (const b of flocks[0].birds) {
      if (b.young) continue
      if (!b.body) {
        const root = new T.Object3D()
        root.rotation.order = 'YXZ'
        b.body = { kind: 'swan', root, named: {}, size: b.scale, again: (rig) => swanNear(rig, { line: swanLine, size: b.scale, seed: Math.floor(b.phase * 90) }) }
        b.mates = flocks[0].birds
        b.local = local
      }
      near.set(b.x, b.y + 0.34, b.z).applyMatrix4(group.matrixWorld)
      out.push({ x: near.x, y: near.y, z: near.z, r: 0.42, tall: 0.4, reach: 8.5, afloat: true, beast: b, body: b.body, thing: creatures.swan })
    }
    return out
  })

  function draw() {
    let n = 0
    for (const f of flocks) {
      f.draw.draw(f.birds, eye, facing)
      const size = f.kind === 'duck' ? 0.46 : 1
      for (const b of f.birds) {
        if (n >= most) break
        const dx = b.x - eye.x, dz = b.z - eye.z, d = hypot(dx, dz)
        if (d > (f.kind === 'duck' ? 22 : 48) || (d > 5 && dx * facing.x + dz * facing.z < 0)) continue
        o.position.set(b.x, 0, b.z)
        o.rotation.set(0, b.heading, 0)
        o.scale.setScalar(size * b.scale)
        o.updateMatrix()
        water.setMatrixAt(n, o.matrix)
        marks.setXYZ(n++, b.v / size, 1, b.ring)
      }
    }
    water.count = n
    if (n) water.instanceMatrix.needsUpdate = marks.needsUpdate = true
  }
  const birds = (t, dt, will = null, period = 0) => {
    time.value = t
    const step0 = Math.min(0.1, dt || 0), boats = movers()
    for (const f of flocks) step(f, t, step0, will, period === 2, boats)
    draw()
  }
  birds.flocks = flocks
  birds.water = water
  // For the playtests.
  if (typeof location !== 'undefined' && /[?&](check|hooks)/.test(location.search)) window.riverBirds = birds
  return birds
}

export { hulls }
