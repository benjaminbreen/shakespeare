// What grows on the open ground of the surveyed streets in October: rough
// grass and weeds, nettles and docks at the foot of walls and pales,
// brambles, thorn and elder in the hedge bottoms, rushes and reed by the
// ditches, drifts of leaves under the trees; and on the unpaved lanes the
// ruts, the puddles and the grass between them. See notes/undergrowth.md.
//
// A layer of layers.js. Nothing here is solid. It is built a square of
// 64 m at a time, in small steps, as Will comes near, and dropped behind
// him. Every square shares three meshes (plants, marks on the ground, and
// wood), so the layer costs three draws wherever Will stands.
import * as T from 'three'
import { stocks, glow, wet } from '../places/craft.js'
import { rng } from '../world/random.js'
import { wind, breeze, gustGLSL, wakeGLSL, wakeUniforms } from '../world/air.js'
import { warm } from '../world/chunks.js'
import { greenery } from './green.js'
import { edges } from './margins.js'
import { whole, inHeart } from './heart.js'
import { sward } from './sward.js'
import { watch } from '../things/labels.js'
import { plants as named } from '../things/catalogue.js'
import { plantAtlas, tileUV, tiles } from './undergrowth-atlas.js'

const { abs, atan2, cos, floor, hypot, max, min, sin, sqrt, PI } = Math
const tau = 2 * PI
const side = 64
// A square is made when Will is within this distance of its nearest
// point, and dropped beyond the second. Plants shrink away into their roots
// between `fade` and `gone` metres from the eye, so the far view draws none.
const near = 50, far = 86, fade = 52, gone = 68
const slots = 10
// Vertices a square may use for its plants: about 8000 cards.
const room = 36000, markRoom = 6000, woodRoom = 5000

// --- Materials -------------------------------------------------------------

const clock = { value: 0 }
let plantMaterial = null, markMaterial = null
// Plants: crossed cards painted from the atlas, swaying with the street
// gusts and pushed aside by anyone walking through them.
function plants() {
  if (plantMaterial) return plantMaterial
  const m = new T.MeshLambertMaterial({ map: plantAtlas(), alphaTest: 0.42, side: T.DoubleSide, vertexColors: true })
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uGrowth: clock, breeze }, wakeUniforms)
    s.vertexShader =
      gustGLSL + wakeGLSL + 'uniform float uGrowth; attribute vec4 rest;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        // rest: the plant's root in the quarter's axes, and how freely
        // this corner of the card moves.
        vec3 root=(modelMatrix*vec4(rest.xyz,1.)).xyz;
        float away=distance(root.xz,cameraPosition.xz);
        float shrink=smoothstep(${fade}.,${gone}.,away);
        if(rest.w>0.&&shrink<1.){
          float gust=streetGust(uGrowth-.3,root.xz);
          float ripple=sin(uGrowth*1.7-dot(root.xz,vec2(.73,.61)));
          vec2 push=draught(root+vec3(0.,1.,0.));
          vec2 lean=downwind*(.7*gust+(.2+.3*gust)*ripple)+1.6*push;
          transformed+=(vec3(lean.x,-.25*dot(lean,lean),lean.y)*mat3(modelMatrix))*rest.w;
        }
        transformed=mix(transformed,rest.xyz,shrink);`,
      )
    // Light the cards by the normal they were given, on both faces.
    s.fragmentShader = s.fragmentShader
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal *= faceDirection; nonPerturbedNormal = normal;')
      // Fine blades thin out in the smaller copies of the atlas and fall
      // under the alpha test. Thicken them by how far down the copies are.
      .replace(
        '#include <map_fragment>',
        `vec4 paint=texture2D(map,vMapUv);
        vec2 texel=vMapUv*2048.;
        float level=max(0.,.5*log2(max(dot(dFdx(texel),dFdx(texel)),dot(dFdy(texel),dFdy(texel)))));
        paint.a=min(1.,paint.a*(1.+.32*level));
        diffuseColor*=paint;`,
      )
  }
  m.customProgramCacheKey = () => 'undergrowth-plants-2'
  plantMaterial = m
  return m
}
// Marks on the ground: the damp at the foot of walls, ruts and poached
// mud, and puddles that hold the sky. Soft-edged, keyed to the world.
function marks() {
  if (markMaterial) return markMaterial
  const m = new T.MeshPhongMaterial({
    vertexColors: true, transparent: true, depthWrite: false, specular: 0x6f675a, shininess: 60,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  })
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { powder: { value: stocks().noise }, waterFilm: wet, hours: glow })
    s.vertexShader =
      'attribute float kind; varying float vKind; varying vec3 vSpot; varying vec2 vMark;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvKind=kind; vMark=uv; vSpot=(modelMatrix*vec4(position,1.)).xyz;',
      )
    s.fragmentShader =
      'uniform sampler2D powder; uniform float waterFilm,hours; varying float vKind; varying vec3 vSpot; varying vec2 vMark;\n' +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
        // uv runs -1 to 1 across the mark. Its edge wanders with the noise.
        float wobble=texture2D(powder,vSpot.xz*.37).r+texture2D(powder,vSpot.zx*.91+.3).r-1.114;
        float reach=length(vMark)+.9*wobble;
        float pool=step(1.5,vKind);
        float soft=mix(1.-smoothstep(.35,1.,reach),1.-smoothstep(.62,.74,reach+.25*wobble),pool);
        float grain=texture2D(powder,vSpot.xz*1.9).r-.557;
        diffuseColor.rgb*=1.+.9*grain*(1.-pool);
        diffuseColor.a*=soft;
        if(diffuseColor.a<.01)discard;`,
        )
        .replace(
          '#include <specularmap_fragment>',
          `#include <specularmap_fragment>
        float shine=step(1.5,vKind)*soft;
        specularStrength=.05+.3*waterFilm*(1.-shine)+.95*shine;`,
        )
        .replace(
          '#include <opaque_fragment>',
          `float facing=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
        vec3 bounce=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
        vec3 sky=mix(vec3(.12,.14,.17),vec3(.36,.45,.54),smoothstep(.02,.74,bounce.y))*(1.-hours*.84);
        outgoingLight=mix(outgoingLight,sky,shine*(.3+.55*pow(1.-facing,2.)));
        #include <opaque_fragment>`,
        )
  }
  m.customProgramCacheKey = () => 'undergrowth-marks-1'
  markMaterial = m
  return m
}

// --- A shared mesh of fixed slots -----------------------------------------
//
// Each built square owns one slot of vertices. The index lists of the
// squares in use are packed together, so the one draw covers only what is
// built.
class Pool {
  constructor(name, material, verts, layout, order = 0) {
    this.verts = verts
    this.layout = layout
    this.free = Array.from({ length: slots }, (_, i) => slots - 1 - i)
    this.lists = new Map()
    const geo = new T.BufferGeometry()
    for (const [key, size] of layout) {
      const a = new T.BufferAttribute(new Float32Array(slots * verts * size), size)
      a.setUsage(T.DynamicDrawUsage)
      geo.setAttribute(key, a)
    }
    const index = new T.BufferAttribute(new Uint32Array(slots * verts * 3), 1)
    index.setUsage(T.DynamicDrawUsage)
    geo.setIndex(index)
    geo.setDrawRange(0, 0)
    this.mesh = new T.Mesh(geo, material)
    this.mesh.name = name
    this.mesh.frustumCulled = false
    this.mesh.receiveShadow = true
    this.mesh.renderOrder = order
  }
  // Put a square's arrays into a slot. Returns the slot, or -1 if the
  // pool is full.
  put(data) {
    if (!data.count || this.free.length === 0) return -1
    const slot = this.free.pop(), base = slot * this.verts
    const n = min(data.count, this.verts)
    const geo = this.mesh.geometry
    for (const [key, size] of this.layout) {
      const a = geo.attributes[key]
      a.array.set(data[key].subarray(0, n * size), base * size)
      a.addUpdateRange(base * size, n * size)
      a.needsUpdate = true
    }
    const list = []
    for (let i = 0; i < data.index.length; i += 3) {
      const a = data.index[i], b = data.index[i + 1], c = data.index[i + 2]
      if (a >= n || b >= n || c >= n) continue
      list.push(a + base, b + base, c + base)
    }
    this.lists.set(slot, Uint32Array.from(list))
    this.pack()
    return slot
  }
  drop(slot) {
    if (slot < 0 || !this.lists.has(slot)) return
    this.lists.delete(slot)
    this.free.push(slot)
    this.pack()
  }
  pack() {
    const index = this.mesh.geometry.index
    let at = 0
    for (const list of this.lists.values()) {
      if (at + list.length > index.array.length) break
      index.array.set(list, at)
      at += list.length
    }
    index.clearUpdateRanges()
    index.addUpdateRange(0, max(1, at))
    index.needsUpdate = true
    this.mesh.geometry.setDrawRange(0, at)
  }
  dispose() {
    this.mesh.removeFromParent()
    this.mesh.geometry.dispose()
  }
}

// Growing arrays for one square's geometry before it goes into a slot.
function sheet(layout) {
  const data = { count: 0, index: [] }
  const store = Object.fromEntries(layout.map(([k]) => [k, []]))
  return {
    store,
    data,
    vertex(values) {
      for (const [k] of layout) for (const v of values[k]) store[k].push(v)
      return data.count++
    },
    finish() {
      for (const [k] of layout) data[k] = Float32Array.from(store[k])
      return data
    },
  }
}

// --- Noise -------------------------------------------------------------------

// Smooth value noise in the quarter's axes, turned off the grid so that no
// patch of plants lines up with the streets or the squares.
function lattice(seed) {
  const h = (i, j) => {
    let n = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(seed, 2246822519)
    n = Math.imul(n ^ (n >>> 13), 1274126177)
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296
  }
  const ease = (t) => t * t * (3 - 2 * t)
  return (x, z, size) => {
    const u = (0.8 * x - 0.6 * z) / size, v = (0.6 * x + 0.8 * z) / size
    const i = floor(u), j = floor(v), a = ease(u - i), b = ease(v - j)
    const top = h(i, j) + (h(i + 1, j) - h(i, j)) * a
    const bottom = h(i, j + 1) + (h(i + 1, j + 1) - h(i, j + 1)) * a
    return top + (bottom - top) * b
  }
}

// --- What grows ----------------------------------------------------------------

// For each kind: the tile, its height range in metres, how wide the card is
// against its height, how many cards cross at the root, and how freely it
// moves in the wind. Flat kinds lie on the ground.
const kinds = {
  tussock: { tile: tiles.tussock, h: [0.3, 0.5], w: 2.6, cards: 3, flex: 0.09, splay: 0.16 },
  deadgrass: { tile: tiles.deadgrass, h: [0.4, 0.68], w: 2.0, cards: 3, flex: 0.14, splay: 0.24 },
  fieldgrass: { tile: tiles.fieldgrass, h: [0.22, 0.36], w: 2.4, cards: 3, flex: 0.08, splay: 0.14 },
  flattened: { tile: tiles.flattened, h: [0.35, 0.55], w: 1.6, cards: 2, flex: 0.03 },
  nettle: { tile: tiles.nettle, h: [0.55, 1.05], w: 0.75, cards: 3, flex: 0.05 },
  dock: { tile: tiles.dock, h: [0.6, 1.1], w: 0.7, cards: 2, flex: 0.05 },
  thistle: { tile: tiles.thistle, h: [0.7, 1.15], w: 0.6, cards: 2, flex: 0.05 },
  teasel: { tile: tiles.teasel, h: [1.1, 1.75], w: 0.45, cards: 2, flex: 0.04 },
  burdock: { tile: tiles.burdock, h: [0.7, 1.1], w: 0.85, cards: 2, flex: 0.04 },
  mallow: { tile: tiles.mallow, h: [0.35, 0.6], w: 0.95, cards: 2, flex: 0.04 },
  umbel: { tile: tiles.umbel, h: [0.9, 1.5], w: 0.6, cards: 2, flex: 0.06 },
  ragwort: { tile: tiles.ragwort, h: [0.5, 0.85], w: 0.6, cards: 2, flex: 0.05 },
  weeds: { tile: tiles.weeds, h: [0.5, 0.75], w: 1.1, cards: 2, flex: 0.03 },
  bracken: { tile: tiles.bracken, h: [0.55, 0.9], w: 0.75, cards: 4, flex: 0.06, splay: 0.75 },
  tangle: { tile: tiles.tangle, h: [0.5, 0.8], w: 1.5, cards: 3, flex: 0.03 },
  bramble: { tile: tiles.bramble, h: [0.8, 1.3], w: 1.1, cards: 3, flex: 0.05 },
  rush: { tile: tiles.rush, h: [0.6, 0.95], w: 0.6, cards: 3, flex: 0.07 },
  sedge: { tile: tiles.sedge, h: [0.5, 0.8], w: 1.1, cards: 3, flex: 0.08, splay: 0.35 },
  reed: { tile: tiles.reed, h: [1.6, 2.4], w: 0.45, cards: 3, flex: 0.18 },
  ivy: { tile: tiles.ivy, h: [0.5, 1.1], w: 1.1, cards: 1, flex: 0 },
  clematis: { tile: tiles.clematis, h: [0.9, 1.4], w: 0.9, cards: 2, flex: 0.05 },
  fungi: { tile: tiles.fungi, h: [0.45, 0.65], w: 0.75, cards: 2, flex: 0 },
  plantain: { tile: tiles.plantain, flat: [0.28, 0.42] },
  dandelion: { tile: tiles.dandelion, flat: [0.24, 0.36] },
  clover: { tile: tiles.clover, flat: [0.45, 0.8] },
  leaves: { tile: tiles.leaves, flat: [0.5, 0.9] },
  yellowleaves: { tile: tiles.yellowleaves, flat: [0.45, 0.8] },
}
// Shrubs: stems of wood under a dome of branch cards.
const shrubs = {
  elder: { tile: tiles.elder, h: [1.8, 3.2], r: [0.9, 1.5], bark: 0x7d7262 },
  hawthorn: { tile: tiles.hawthorn, h: [1.5, 2.6], r: [0.8, 1.3], bark: 0x5d4f42 },
  blackthorn: { tile: tiles.blackthorn, h: [1.2, 2.0], r: [0.7, 1.1], bark: 0x3b3430 },
  rose: { tile: tiles.rose, h: [1.0, 1.8], r: [0.8, 1.3], bark: 0x6a6548 },
  bramble: { tile: tiles.bramble, h: [0.8, 1.4], r: [0.9, 1.6], bark: 0x6b3d36 },
}
// The atlas is painted bright; take each kind down towards the dun of a
// wet October and let each plant vary a little round that.
const dull = {
  tussock: [0.46, 0.5, 0.32], deadgrass: [0.52, 0.46, 0.31], fieldgrass: [0.46, 0.51, 0.33], flattened: [0.82, 0.78, 0.66],
  nettle: [0.66, 0.68, 0.55], dock: [0.74, 0.7, 0.6], thistle: [0.74, 0.74, 0.66], teasel: [0.8, 0.76, 0.68],
  burdock: [0.68, 0.68, 0.58], mallow: [0.66, 0.68, 0.58], umbel: [0.82, 0.78, 0.68], ragwort: [0.72, 0.72, 0.58],
  weeds: [0.7, 0.72, 0.6], bracken: [0.6, 0.5, 0.42], tangle: [0.6, 0.58, 0.5], bramble: [0.62, 0.56, 0.5],
  rush: [0.66, 0.7, 0.58], sedge: [0.72, 0.72, 0.56], reed: [0.78, 0.76, 0.66], ivy: [0.6, 0.64, 0.56],
  clematis: [0.82, 0.8, 0.74], fungi: [0.8, 0.76, 0.7], plantain: [0.62, 0.64, 0.5], dandelion: [0.64, 0.66, 0.52],
  clover: [0.6, 0.64, 0.5], leaves: [0.52, 0.44, 0.35], yellowleaves: [0.6, 0.54, 0.38],
  elder: [0.72, 0.7, 0.62], hawthorn: [0.66, 0.6, 0.52], blackthorn: [0.66, 0.64, 0.6], rose: [0.66, 0.62, 0.54],
  wands: [0.74, 0.74, 0.64],
}

// Kinds of place a layer has made that must stay clear, and how much room
// beyond their radius to leave.
const keepClear = {
  market: 2, tenters: 2, innyard: 2, churchyard: 1, laystall: 1, conduit: 2,
  bridge: 2, scaffold: 2, alley: 2, skittles: 2, stall: 1.5,
}
// Grounds where the grass is kept short by use: linen is laid on it, a
// ball is kicked over it, archers walk to the marks. Only low growth there.
const keepLow = { linen: 1, pitch: 2, butts: 3 }

export function undergrowth(context) {
  // The survey and the hand-built heart of the City as one plan (heart.js).
  const { bank, district, plan, height, solid, spots, walled, paved, heart } = whole(context)
  const squares = new Map()
  // The same edges as the yards (margins.js), where the survey stops.
  const core = edges({ bank, heart })
  // The heart's own streets are every piece of ground a body may stand on
  // there, and not all of it was paved: the churchyard round Paul's Cross
  // is trodden earth and grass. worn() is what a foot meets on such ground,
  // 'dirt' or 'grass', and null anywhere else. Low growth takes it.
  const worn = heart
    ? (x, z) => {
        const f = heart.footing(x, z)
        return f === 'dirt' || f === 'grass' ? f : null
      }
    : () => null
  const survey = context.plan
  const onStreet = (x, z, room) => !!survey.street(x, z, room) || (!!heart && !!heart.street(x, z, room) && !worn(x, z))
  const inside = (x, z) => (bank ? false : !!walled?.(x, z))
  const lanes = plan.roads
    .filter((r) => r.points.length > 1)
    .map((r) => {
      let x = Infinity, X = -Infinity, z = Infinity, Z = -Infinity
      for (const [a, b] of r.points) {
        x = min(x, a)
        X = max(X, a)
        z = min(z, b)
        Z = max(Z, b)
      }
      return { r, x, X, z, Z, open: !paved(r) }
    })
  const ditches = plan.ditches || []
  const trees = bank ? [] : greenery().trees
  const beds = bank ? [] : greenery().beds
  const patchy = lattice(bank ? 71 : 1593)
  // The visible ground: the City's open earth lies a little under the
  // survey's nominal height, the lanes and yards' turf a little above.
  // The heart's ground is the place's own sheet, which lies at that height.
  const base = (x, z, road) => height(x, z) + (bank || (heart && inHeart(x, z)) ? 0.02 : road ? 0.05 : -0.07)

  const plantLayout = [['position', 3], ['normal', 3], ['color', 3], ['uv', 2], ['rest', 4]]
  const markLayout = [['position', 3], ['normal', 3], ['color', 4], ['uv', 2], ['kind', 1]]
  const woodLayout = [['position', 3], ['normal', 3], ['color', 3], ['uv', 2]]
  const pools = {
    plants: new Pool('Undergrowth', plants(), room, plantLayout),
    marks: new Pool('Ground marks', marks(), markRoom, markLayout, -0.5),
    wood: new Pool('Undergrowth stems', stocks().wood, woodRoom, woodLayout),
  }
  const group = new T.Group()
  group.name = 'Undergrowth'
  for (const p of Object.values(pools)) group.add(p.mesh)
  // The two new programs are made now, not when the first square appears.
  warm(group, plants())
  warm(group, marks())
  district.add(group)
  // The blades of grass near the eye. It reads the survey's plan and the
  // heart apart, so it is given the quarter's own context.
  const grass = sward(context)

  // The lone trees the yards layer stands in open closes and pasture
  // (yards.js, "Open closes and pasture"). Layers do not share their work,
  // so the same rule is read again here from the plan, to find them.
  const yardsOpen = bank ? [] : [[184, 268, -338, -300], [-186, -104, 246, 344], [185, 500, 56, 210]]
  const yardHash = (x, z, k = 0) => {
    const n = Math.imul(Math.round(x * 3) + 7919 * k, 73856093) ^ Math.imul(Math.round(z * 3), 19349663)
    return ((Math.imul(n ^ (n >>> 13), 1274126177) >>> 0) % 100000) / 100000
  }
  function closeTrees(c) {
    if (bank) return []
    const out = [], n = 14, step = side / n
    for (let i = 1; i <= n; i++)
      for (let j = 1; j <= n; j++) {
        const gx = c.x - side / 2 + (i - 0.5) * step, gz = c.z - side / 2 + (j - 0.5) * step
        const garden = inside(gx, gz)
        if (yardHash(gx, gz, 9) >= (garden ? 0.05 : 0.035)) continue
        if (core(gx, gz) || yardsOpen.some(([a, A, b, B]) => gx > a && gx < A && gz > b && gz < B)) continue
        if (spots.some((s) => hypot(s.x - gx, s.z - gz) < (s.r || 6) + 2)) continue
        if (plan.obstruction(gx, gz, 1.5) || plan.street(gx, gz, 2.6)) continue
        let walls = false
        for (let k = 0; k < 8 && !walls; k++) {
          const a = (k * PI) / 4
          for (const d of [5.5, 11]) if (plan.obstruction(gx + cos(a) * d, gz + sin(a) * d, 0.3)) walls = true
        }
        if (walls) continue
        out.push({ x: gx, z: gz, height: (garden ? 4 : 5) + 6 * yardHash(gx, gz, 10), species: 'elm' })
      }
    return out
  }

  function* build(c) {
    const r = rng((c.k * 2246822519 + 77) >>> 0)
    const rnd = (a, b) => a + (b - a) * r()
    const pick = (list) => list[floor(r() * list.length)]
    const x0 = c.x - side / 2, z0 = c.z - side / 2
    const leaf = sheet(plantLayout), mark = sheet(markLayout), wood = sheet(woodLayout)
    const colour = new T.Color()
    const local = spots.filter((s) => abs(s.x - c.x) < side / 2 + 30 && abs(s.z - c.z) < side / 2 + 30)
    const reserved = (x, z) => {
      for (const s of local) {
        const room = keepClear[s.kind]
        if (room !== undefined && hypot(s.x - x, s.z - z) < (s.r || 6) + room) return true
      }
      return false
    }
    const kept = (x, z) => {
      for (const s of local) {
        const room = keepLow[s.kind]
        if (room !== undefined && hypot(s.x - x, s.z - z) < (s.r || 6) + room) return true
      }
      return false
    }
    const ditchSpots = local.filter((s) => s.kind === 'ditch')
    const nearDitches = ditches.filter((p) => abs(p.x - c.x) < side / 2 + p.rx + 8 && abs(p.z - c.z) < side / 2 + p.rz + 8)
    // How far a point lies from open water: 0 in it, up to 9 m out.
    const water = (x, z) => {
      let best = 9
      for (const p of nearDitches) {
        const u = x - p.x, v = z - p.z
        const along = abs(u * p.c - v * p.s) - p.a, across = abs(u * p.s + v * p.c) - p.b
        if (along > 9) continue
        best = min(best, max(0, max(along, across)))
      }
      for (const s of ditchSpots) best = min(best, max(0, hypot(s.x - x, s.z - z) - 1.6))
      return best
    }
    const localTrees = trees.filter((t) => abs(t.x - c.x) < side / 2 + 8 && abs(t.z - c.z) < side / 2 + 8).concat(closeTrees(c))
    const localBeds = beds.filter((b) => abs(b.x - c.x) < side / 2 + 6 && abs(b.z - c.z) < side / 2 + 6)
    const onBed = (x, z) => localBeds.some((b) => abs(b.x - x) < b.width / 2 + 0.4 && abs(b.z - z) < b.depth / 2 + 0.4)
    const inSquare = (x, z) => x >= x0 && x < x0 + side && z >= z0 && z < z0 + side
    // A point plants may take: open, off the streets and clear of what
    // must stay so.
    const open = (x, z, room = 0.3) =>
      inSquare(x, z) && !core(x, z) && !reserved(x, z) && !solid(x, z, room) && !onStreet(x, z, room) && !onBed(x, z)

    let between = false
    // A plant of crossed cards rooted at x, y, z.
    function plant(name, x, y, z, scale = 1, lean = null) {
      const k = kinds[name]
      if (!k || leaf.data.count > room - 40) return
      // Whatever placed it, a plant never roots in something solid or on a
      // street, except the grass between the ruts of an unpaved lane.
      if (!inSquare(x, z) || solid(x, z, 0.15) || (!between && onStreet(x, z, 0.1))) return
      const tint = dull[name] || [0.75, 0.75, 0.65]
      const shade = rnd(0.82, 1.12), warmth = rnd(-0.05, 0.05)
      colour.setRGB(tint[0] * shade * (1 + warmth), tint[1] * shade, tint[2] * shade * (1 - warmth))
      const [u0, v0, u1, v1] = tileUV(k.tile)
      if (k.flat) {
        // Lying on the ground, turned at random.
        const s = rnd(...k.flat) * scale, a = r() * tau, ca = cos(a) * s / 2, sa = sin(a) * s / 2
        const lift = y + 0.012 + 0.006 * r()
        const at = (p, q, u, v) =>
          leaf.vertex({
            position: [x + p * ca - q * sa, lift, z + p * sa + q * ca],
            normal: [0, 1, 0],
            color: [colour.r, colour.g, colour.b],
            uv: [u, v],
            rest: [x, y, z, 0],
          })
        const i = at(-1, -1, u0, v0), j = at(1, -1, u1, v0), l = at(1, 1, u1, v1), m = at(-1, 1, u0, v1)
        leaf.data.index.push(i, j, l, i, l, m)
        return
      }
      const h = rnd(...k.h) * scale, w = h * 0.5 * k.w * rnd(0.85, 1.15)
      const start = lean ? lean.a : r() * tau
      const bend = lean ? lean.tilt : rnd(-0.12, 0.12)
      if (k.splay) {
        // A fan: each card springs from the root and leans out, so a tuft
        // or a stand of fronds has body from every side.
        for (let n = 0; n < k.cards; n++) {
          const a = start + (n * tau) / k.cards + rnd(-0.3, 0.3)
          const out = k.splay * h * rnd(0.7, 1.2)
          const ox = cos(a), oz = sin(a), tx = -oz * w / 2, tz = ox * w / 2
          const at = (p, u, v, f) =>
            leaf.vertex({
              position: p,
              normal: [ox * 0.4, 0.92, oz * 0.4],
              color: f ? [colour.r, colour.g, colour.b] : [colour.r * 0.62, colour.g * 0.62, colour.b * 0.6],
              uv: [u, v],
              rest: [x, y, z, f * k.flex * h],
            })
          const i = at([x - tx * 0.5, y - 0.04, z - tz * 0.5], u0, v0, 0)
          const j = at([x + tx * 0.5, y - 0.04, z + tz * 0.5], u1, v0, 0)
          const l = at([x + tx + ox * out, y + h * 0.92, z + tz + oz * out], u1, v1, 1)
          const m = at([x - tx + ox * out, y + h * 0.92, z - tz + oz * out], u0, v1, 1)
          leaf.data.index.push(i, j, l, i, l, m)
        }
        return
      }
      for (let n = 0; n < k.cards; n++) {
        const a = start + (n * PI) / k.cards + rnd(-0.2, 0.2)
        const dx = cos(a) * w / 2, dz = sin(a) * w / 2
        // The top leans a little across the card and away from the root.
        const tx = -sin(a) * bend * h, tz = cos(a) * bend * h
        const nx = -sin(a) * 0.35, nz = cos(a) * 0.35
        const top = (sx) => [x + sx * dx * 1.08 + tx, y + h, z + sx * dz * 1.08 + tz]
        const at = (p, u, v, f) =>
          leaf.vertex({
            position: p,
            normal: [nx, 0.94, nz],
            color: f ? [colour.r, colour.g, colour.b] : [colour.r * 0.62, colour.g * 0.62, colour.b * 0.6],
            uv: [u, v],
            rest: [x, y, z, f * k.flex * h],
          })
        const i = at([x - dx, y - 0.04, z - dz], u0, v0, 0)
        const j = at([x + dx, y - 0.04, z + dz], u1, v0, 0)
        const l = at(top(1), u1, v1, 1)
        const m = at(top(-1), u0, v1, 1)
        leaf.data.index.push(i, j, l, i, l, m)
      }
    }
    // A card standing along a wall, for ivy at its foot; `a` faces it.
    function against(name, x, y, z, a) {
      if (leaf.data.count > room - 40) return
      const k = kinds[name]
      const tint = dull[name]
      const shade = rnd(0.85, 1.1)
      colour.setRGB(tint[0] * shade, tint[1] * shade, tint[2] * shade)
      const [u0, v0, u1, v1] = tileUV(k.tile)
      const h = rnd(...k.h), w = h * 0.5 * k.w
      const dx = -sin(a) * w / 2, dz = cos(a) * w / 2
      const nx = -cos(a) * 0.6, nz = -sin(a) * 0.6
      // The root stays where the ground is open; the card leans in to the wall.
      const at = (p, u, v) =>
        leaf.vertex({ position: p, normal: [nx, 0.8, nz], color: [colour.r, colour.g, colour.b], uv: [u, v], rest: [rx, y, rz, 0] })
      const rx = x, rz = z
      x += cos(a) * 0.3
      z += sin(a) * 0.3
      const i = at([x - dx, y - 0.04, z - dz], u0, v0)
      const j = at([x + dx, y - 0.04, z + dz], u1, v0)
      const l = at([x + dx + cos(a) * 0.12, y + h, z + dz + sin(a) * 0.12], u1, v1)
      const m = at([x - dx + cos(a) * 0.12, y + h, z - dz + sin(a) * 0.12], u0, v1)
      leaf.data.index.push(i, j, l, i, l, m)
    }
    // A soft mark on the ground, l long and w wide, turned to a.
    // kind 0 damp or mud, 1 rut, 2 water.
    function blot(x, y, z, l, w, a, hex, alpha, kind) {
      if (mark.data.count > markRoom - 8) return
      colour.setHex(hex)
      const ca = cos(a), sa = sin(a)
      const at = (p, q) =>
        mark.vertex({
          position: [x + (p * ca * l) / 2 - (q * sa * w) / 2, y, z + (p * sa * l) / 2 + (q * ca * w) / 2],
          normal: [0, 1, 0],
          color: [colour.r, colour.g, colour.b, alpha],
          uv: [p, q],
          kind: [kind],
        })
      const i = at(-1, -1), j = at(1, -1), l2 = at(1, 1), m = at(-1, 1)
      // Wound to face up.
      mark.data.index.push(i, l2, j, i, m, l2)
    }
    // A tapering stem of wood, five-sided, from p to q.
    function stick(p, q, r0, r1, hex) {
      if (wood.data.count > woodRoom - 16) return
      colour.setHex(hex)
      const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], len = hypot(...d) || 1
      const ax = d.map((v) => v / len)
      const ref = abs(ax[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]
      const u = [ax[1] * ref[2] - ax[2] * ref[1], ax[2] * ref[0] - ax[0] * ref[2], ax[0] * ref[1] - ax[1] * ref[0]]
      const ul = hypot(...u)
      for (let i = 0; i < 3; i++) u[i] /= ul
      const v = [ax[1] * u[2] - ax[2] * u[1], ax[2] * u[0] - ax[0] * u[2], ax[0] * u[1] - ax[1] * u[0]]
      const first = wood.data.count
      for (let j = 0; j <= 5; j++) {
        const t = (j / 5) * tau, cn = cos(t), sn = sin(t)
        const n = [u[0] * cn + v[0] * sn, u[1] * cn + v[1] * sn, u[2] * cn + v[2] * sn]
        for (const [end, rad, w] of [[p, r0, 0], [q, r1, 1]])
          wood.vertex({
            position: [end[0] + n[0] * rad, end[1] + n[1] * rad, end[2] + n[2] * rad],
            normal: n,
            color: [colour.r * (w ? 1 : 0.75), colour.g * (w ? 1 : 0.75), colour.b * (w ? 1 : 0.75)],
            uv: [j / 5, w * len * 1.5],
          })
      }
      for (let j = 0; j < 5; j++) {
        const a = first + j * 2
        wood.data.index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3)
      }
    }
    // A bush: a few stems, then a rough dome of branch cards.
    function shrub(name, x, y, z, scale = 1) {
      if (leaf.data.count > room - 400) return
      const s = shrubs[name]
      const h = rnd(...s.h) * scale, rad = rnd(...s.r) * scale
      const stems = name === 'bramble' ? 0 : 2 + floor(r() * 3)
      for (let i = 0; i < stems; i++) {
        const a = r() * tau, d = rad * 0.25 * r()
        stick([x + cos(a) * d * 0.3, y - 0.05, z + sin(a) * d * 0.3], [x + cos(a) * d, y + h * 0.6, z + sin(a) * d], 0.05 * scale, 0.025 * scale, s.bark)
      }
      const tint = dull[name], [u0, v0, u1, v1] = tileUV(s.tile)
      // Small sprays and many of them, so that a leaf is a leaf's size.
      const cards = name === 'bramble' ? 14 : 26
      for (let i = 0; i < cards; i++) {
        const a = i * 2.39996 + r(), k = (i + 0.5) / cards
        const up = 0.25 + 0.75 * k
        const cx = x + cos(a) * rad * (1.05 - 0.55 * up) * rnd(0.45, 1), cz = z + sin(a) * rad * (1.05 - 0.55 * up) * rnd(0.45, 1)
        const cy = y + h * (0.12 + 0.76 * up) * rnd(0.85, 1.05)
        const size = rad * (name === 'bramble' ? rnd(0.75, 1.05) : rnd(0.5, 0.78)), b = a + PI / 2 + rnd(-0.5, 0.5)
        const shade = rnd(0.78, 1.1) * (0.8 + 0.3 * up)
        colour.setRGB(tint[0] * shade, tint[1] * shade, tint[2] * shade)
        const dx = cos(b) * size * 0.32, dz = sin(b) * size * 0.32
        const out = [cos(a) * 0.7, 0.7, sin(a) * 0.7]
        const tilt = rnd(-0.25, 0.35) * size
        const at = (p, u, v, f) =>
          leaf.vertex({ position: p, normal: out, color: [colour.r, colour.g, colour.b], uv: [u, v], rest: [x, y, z, f * 0.06 * h] })
        const lo = cy - size * 0.5, hi = cy + size * 0.5
        const i0 = at([cx - dx, lo, cz - dz], u0, v0, 0.3)
        const i1 = at([cx + dx, lo, cz + dz], u1, v0, 0.3)
        const i2 = at([cx + dx + cos(a) * tilt, hi, cz + dz + sin(a) * tilt], u1, v1, 1)
        const i3 = at([cx - dx + cos(a) * tilt, hi, cz - dz + sin(a) * tilt], u0, v1, 1)
        leaf.data.index.push(i0, i1, i2, i0, i2, i3)
      }
      // Weeds and dead grass round its skirt.
      for (let i = 0; i < 4; i++) {
        const a = r() * tau, d = rad * rnd(0.7, 1.1)
        plant(pick(['deadgrass', 'nettle', 'tussock', 'tangle']), x + cos(a) * d, y, z + sin(a) * d, 0.9)
      }
    }
    // A pollard willow by the water: a squat trunk cut at head height and a
    // crown of straight wands.
    function pollard(x, y, z) {
      if (leaf.data.count > room - 400) return
      const h = rnd(1.7, 2.5), lean = r() * tau, tilt = rnd(0.05, 0.18)
      const top = [x + cos(lean) * tilt * h, y + h, z + sin(lean) * tilt * h]
      stick([x, y - 0.1, z], top, rnd(0.24, 0.32), rnd(0.2, 0.26), 0x6a5d4c)
      stick([top[0], top[1] - 0.15, top[2]], [top[0], top[1] + 0.28, top[2]], 0.34, 0.24, 0x5e5243)
      const [u0, v0, u1, v1] = tileUV(tiles.wands), tint = dull.wands
      for (let i = 0; i < 9; i++) {
        const a = (i * tau) / 9 + r() * 0.4, l = rnd(1.4, 2.3), w = l * 0.42
        const shade = rnd(0.8, 1.1)
        colour.setRGB(tint[0] * shade, tint[1] * shade, tint[2] * shade)
        const out = rnd(0.25, 0.55) * l
        const bx = top[0] + cos(a) * 0.15, bz = top[2] + sin(a) * 0.15, by = top[1] + 0.2
        const dx = -sin(a) * w / 2, dz = cos(a) * w / 2
        const at = (p, u, v, f) =>
          leaf.vertex({ position: p, normal: [cos(a) * 0.5, 0.85, sin(a) * 0.5], color: [colour.r, colour.g, colour.b], uv: [u, v], rest: [top[0], top[1], top[2], f * 0.12 * l] })
        const i0 = at([bx - dx * 0.3, by, bz - dz * 0.3], u0, v0, 0)
        const i1 = at([bx + dx * 0.3, by, bz + dz * 0.3], u1, v0, 0)
        const i2 = at([bx + dx + cos(a) * out, by + l, bz + dz + sin(a) * out], u1, v1, 1)
        const i3 = at([bx - dx + cos(a) * out, by + l, bz - dz + sin(a) * out], u0, v1, 1)
        leaf.data.index.push(i0, i1, i2, i0, i2, i3)
      }
      for (let i = 0; i < 5; i++) {
        const a = r() * tau, d = rnd(0.4, 1.2)
        plant(pick(['rush', 'sedge', 'nettle', 'deadgrass']), x + cos(a) * d, y, z + sin(a) * d)
      }
    }

    // 1. The unpaved lanes: two ruts, puddles in the low places, a strip of
    // grass between the ruts on the quieter lanes, and poached mud where a
    // lane meets another.
    for (const lane of lanes) {
      if (!lane.open || lane.X < x0 - 4 || lane.x > x0 + side + 4 || lane.Z < z0 - 4 || lane.z > z0 + side + 4) continue
      const road = lane.r
      if (road.width < 2.4) continue
      const quiet = road.width < 5 && !inside(road.points[0][0], road.points[0][1])
      for (let i = 1; i < road.points.length; i++) {
        const [x, z] = road.points[i - 1], [X, Z] = road.points[i]
        const len = hypot(X - x, Z - z)
        if (len < 1) continue
        const dx = (X - x) / len, dz = (Z - z) / len, a = atan2(dz, dx)
        // The cart track wanders a little within the lane.
        const gauge = 0.72
        for (let d = 0.5; d < len; d += 0.9) {
          const sway = 0.35 * (patchy(x + dx * d, z + dz * d, 23) - 0.5) * road.width * 0.4
          const cx = x + dx * d - dz * sway, cz = z + dz * d + dx * sway
          if (!inSquare(cx, cz) || core(cx, cz) || reserved(cx, cz)) continue
          if (plan.street(cx, cz, 0) !== road.name) continue
          const y = base(cx, cz, true) + 0.008
          const wetness = patchy(cx, cz, 9)
          // North of the river the ground's own shader draws the ruts and the
          // water in them (places/craft.js).
          for (const s of bank ? [-1, 1] : []) {
            const rx = cx - dz * s * gauge, rz = cz + dx * s * gauge
            // The ruts come and go: deep in the soft places, hardly there
            // where the ground is firm.
            const depth = patchy(rx + 5 * s, rz, 4.5)
            if (depth + 0.6 * wetness < 0.45) continue
            blot(rx, y, rz, rnd(1.2, 1.9), rnd(0.28, 0.5), a + rnd(-0.08, 0.08), r() < 0.5 ? 0x45331f : 0x3a2c1e, (0.12 + 0.3 * wetness) * (0.5 + depth), 1)
            if (wetness > 0.66 && r() < 0.5) blot(rx, y + 0.003, rz, rnd(0.9, 2.2), rnd(0.35, 0.6), a, 0x2c2a22, 0.92, 2)
          }
          // A broad puddle across the track in the lowest places.
          if (bank && wetness > 0.78 && r() < 0.12) blot(cx, y + 0.004, cz, rnd(1.8, 3.2), rnd(1.2, 2.0), a + rnd(-0.3, 0.3), 0x2e2b23, 0.9, 2)
          if (quiet && wetness < 0.62 && r() < 0.8) {
            const gx = cx + dx * rnd(-0.4, 0.4), gz = cz + dz * rnd(-0.4, 0.4)
            between = true
            plant(r() < 0.6 ? 'fieldgrass' : r() < 0.6 ? 'flattened' : 'plantain', gx, y - 0.01, gz, 0.8)
            between = false
          }
        }
        // Mud trodden by hooves where the lane meets another.
        for (const [px, pz] of [[x, z], [X, Z]]) {
          if (!inSquare(px, pz) || core(px, pz)) continue
          const other = plan.street(px + 2.5, pz + 2.5, 0) || plan.street(px - 2.5, pz - 2.5, 0)
          if (!other || other === road.name || r() < 0.4) continue
          const y = base(px, pz, true) + 0.009
          blot(px, y, pz, rnd(3, 5), rnd(2.5, 4), r() * PI, 0x3b2d1f, 0.7, 0)
          if (bank && r() < 0.6) blot(px + rnd(-1, 1), y + 0.003, pz + rnd(-1, 1), rnd(1, 2), rnd(0.7, 1.4), r() * PI, 0x2c2a22, 0.9, 2)
        }
        yield
      }
    }

    // Under the trees: drifts of leaves, rank grass and nettles round the
    // bole, now and then elder seeded by the birds, and a toadstool.
    for (const t of localTrees) {
      const spread = t.height * 0.32
      for (let k = 0; k < 10; k++) {
        const a = r() * tau, d = spread * sqrt(r())
        const x = t.x + cos(a) * d, z = t.z + sin(a) * d
        if (!open(x, z, 0.2)) continue
        const y = base(x, z, false)
        plant(t.species === 'ash' || t.species === 'elm' ? pick(['yellowleaves', 'leaves']) : 'leaves', x, y, z, 1.3)
        if (k < 5) plant(pick(['deadgrass', 'tussock', 'nettle', 'deadgrass']), x, y, z)
        if (k === 0 && r() < 0.3) plant('fungi', x + 0.3, y, z)
        if (k === 1 && r() < 0.12 && !plan.street(x, z, 3)) shrub(pick(['elder', 'bramble']), x, y, z, 0.8)
      }
    }
    yield

    // 2. The open ground, a pace and a bit at a time.
    const step = 1.25
    const dirs = Array.from({ length: 8 }, (_, i) => [cos((i * PI) / 4), sin((i * PI) / 4)])
    // The rows are taken in a scattered order, so that if a crowded square
    // reaches its limit the plants it leaves out are spread across it.
    const count = Math.ceil(side / step)
    for (let row = 0; row < count; row++) {
      const i = (row * 19) % count
      for (let j = 0; j < count; j++) {
        const x = x0 + (i + r()) * step, z = z0 + (j + r()) * step
        if (!open(x, z, 0.3)) continue
        const y = base(x, z, false)
        const foot = worn(x, z)
        if (kept(x, z) || foot === 'grass') {
          // Short, cropped grass with a few rosettes.
          const roll = r()
          if (roll < 0.35) plant(pick(['fieldgrass', 'flattened']), x, y, z, 0.6)
          else if (roll < 0.45) plant(pick(['plantain', 'dandelion', 'clover']), x, y, z)
          continue
        }
        const suburb = !inside(x, z)
        const big = patchy(x, z, 26), small = patchy(x + 71, z - 13, 7)
        const wet = water(x, z)
        // What stands within a short stride, and on which sides.
        let hits = 0, hx = 0, hz = 0, opposite = false
        if (solid(x, z, 0.95)) {
          const hit = dirs.map(([u, v]) => !!solid(x + u * 0.9, z + v * 0.9, 0.12))
          for (let k = 0; k < 8; k++)
            if (hit[k]) {
              hits++
              hx += dirs[k][0]
              hz += dirs[k][1]
              if (hit[(k + 4) % 8]) opposite = true
            }
        }
        // A gap between two solid things is a gateway or a passage.
        if (opposite) continue
        // Ground within a few paces of a street or a house is trodden, as
        // the City's ground sheet paints it (city.js).
        const trodden = !hits && (!!plan.street(x, z, 2.5) || !!plan.obstruction(x, z, 3))
        // Trodden earth where people walk: growth only in the patches
        // the feet go round, and nothing woody.
        if (foot && !hits && (small < 0.52 || r() < 0.25)) continue
        if (wet < 4.5) {
          // By the water: rush and sedge on the bank, reed at the edge.
          if (wet < 0.4) {
            if (r() < 0.55) plant('reed', x, y - 0.15, z)
          } else if (r() < 0.75) plant(wet < 2 ? pick(['rush', 'rush', 'sedge', 'reed']) : pick(['sedge', 'rush', 'deadgrass', 'tussock']), x, y, z)
          if (wet > 1.5 && wet < 3.5 && suburb && r() < 0.012) pollard(x, y, z)
          continue
        }
        if (hits) {
          // The foot of a wall, pale, hedge or house flank: damp ground and a
          // ragged fringe of weeds and dead grass.
          const a = atan2(hz, hx)
          blot(x + hx * 0.15, y + 0.012, z + hz * 0.15, rnd(1.4, 2), rnd(0.9, 1.3), a + PI / 2, 0x2b2419, 0.34 + 0.2 * small, 0)
          const roll = r()
          if (roll < 0.14 && big > 0.45) against('ivy', x, y, z, a)
          else if (roll < 0.27 && (big > 0.55 || small > 0.7)) {
            plant('nettle', x, y, z)
            // The rankest corner of each square, away from the feet, can be
            // looked at closely (src/ideas/looks.js).
            const rank = big + small
            if (!foot && rank > (c.corner?.rank || 0) && !plan.street(x, z, 2.5)) c.corner = { rank, x, y: y + 0.3, z, r: 0.55, tall: 0.35, face: atan2(-hx, -hz), thing: named.weeds }
          }
          else if (roll < 0.33) plant('dock', x, y, z)
          else if (roll < 0.38 && suburb) plant(pick(['burdock', 'umbel', 'mallow']), x, y, z)
          else if (roll < 0.43 && big < 0.35) {
            plant('leaves', x - hx * 0.2, y, z - hz * 0.2)
            if (r() < 0.04) plant('fungi', x, y, z)
          } else if (roll < 0.46 && suburb && small > 0.6) plant(pick(['clematis', 'bracken']), x, y, z)
          else plant(pick(['deadgrass', 'deadgrass', 'tussock', 'weeds']), x, y, z, 1.15)
          if (!foot && r() < (suburb ? 0.035 : 0.01) && !plan.street(x, z, 2.5)) shrub(suburb ? pick(['elder', 'bramble', 'bramble', 'rose', 'hawthorn', 'blackthorn']) : pick(['elder', 'elder', 'bramble']), x - hx * 0.5, y, z - hz * 0.5)
          if (r() < 0.6) plant(pick(['weeds', 'deadgrass', 'fieldgrass']), x + rnd(-0.5, 0.5), y, z + rnd(-0.5, 0.5), 0.9)
          continue
        }
        if (trodden) {
          // Worn ground by a lane or a house: rosettes, knotgrass and a few
          // tough tufts that the feet go round.
          const roll = r()
          if (roll < 0.2) plant(pick(['plantain', 'plantain', 'dandelion']), x, y, z)
          else if (roll < 0.36 + 0.2 * big) plant(pick(['tussock', 'fieldgrass', 'flattened']), x, y, z, 0.8)
          else if (roll < 0.6 && suburb && small > 0.7) plant(pick(['ragwort', 'thistle', 'dock', 'mallow']), x, y, z)
          else if (roll < 0.68) plant('weeds', x, y, z)
          continue
        }
        // Open grass. Inside the wall these are gardens, closes and waste
        // plots; outside, pasture and rough ground.
        const wild = suburb ? 1 : 0.45
        if (suburb && big > 0.64 && small > 0.4 && r() < 0.06) {
          // A spread of scrub where the ground has not been grazed close.
          shrub(pick(['bramble', 'bramble', 'blackthorn', 'hawthorn', 'rose']), x, y, z, rnd(0.8, 1.2))
          continue
        }
        // The sward itself: a tuft on most paces, thicker and paler where
        // the grass is rank, shorter where it is grazed.
        // Tufts gather where the grass is rank and thin out where it is
        // grazed, so the ground is patchy, not set out in rows.
        const rank = min(1.5, max(0.15, 0.55 + 1.2 * (small - 0.45) + 0.7 * (big - 0.5)))
        for (let n = floor(rank * 1.5 + r()); n > 0; n--) {
          const tx = x0 + (i + r()) * step, tz = z0 + (j + r()) * step
          plant(small > 0.72 && big > 0.5 ? 'deadgrass' : big > 0.5 || r() < 0.3 ? 'tussock' : 'fieldgrass', tx, y, tz, 0.8 + 0.35 * rank)
        }
        const roll = r()
        if (suburb && big > 0.7 && small > 0.5 && roll < 0.12) plant(pick(['bracken', 'tangle']), x, y, z)
        else if (big > 0.6 && small > 0.55 && roll < 0.22 * wild) plant(pick(['thistle', 'thistle', 'ragwort', 'dock', 'teasel']), x, y, z)
        else if (roll < 0.06 && small < 0.35) plant('clover', x, y, z)
        else if (roll < 0.1) plant(pick(['plantain', 'dandelion']), x, y, z)
        else if (roll < 0.13 && !suburb) plant(pick(['weeds', 'nettle', 'dock']), x, y, z)
        else if (roll < 0.15 && big < 0.3) plant('umbel', x, y, z)
      }
      if (row % 2) yield
    }

    c.data = { plants: leaf.finish(), marks: mark.finish(), wood: wood.finish() }
  }

  function show(c) {
    c.slots = {}
    for (const [key, pool] of Object.entries(pools)) c.slots[key] = pool.put(c.data[key])
    c.data = null
    c.shown = true
  }
  function retire(c) {
    c.job = null
    c.data = null
    if (c.slots) for (const [key, pool] of Object.entries(pools)) pool.drop(c.slots[key])
    c.slots = c.corner = null
    c.shown = false
  }
  function square(i, j) {
    const k = i * 4096 + j
    if (!squares.has(k)) squares.set(k, { k, x: (i + 0.5) * side, z: (j + 0.5) * side, shown: false, job: null })
    return squares.get(k)
  }
  // From Will to the nearest point of a square.
  const reach = (c, p) => hypot(max(0, abs(p.x - c.x) - side / 2), max(0, abs(p.z - c.z) - side / 2))
  const unwatch = watch(() => [...squares.values()].filter((c) => c.shown && c.corner).map((c) => c.corner))
  let working = null
  function start(c) {
    const job = build(c)
    c.job = {
      next() {
        const { done } = job.next()
        if (done) {
          c.job = null
          show(c)
        }
        return done
      },
    }
  }

  return {
    name: 'undergrowth',
    update(p, instant) {
      clock.value = wind.value
      grass.update(p, instant)
      const i = floor(p.x / side), j = floor(p.z / side)
      for (let u = -2; u <= 2; u++)
        for (let v = -2; v <= 2; v++) {
          const c = square(i + u, j + v)
          if (c.shown || c.job || reach(c, p) > near) continue
          start(c)
          if (instant) while (c.job && !c.job.next()) continue
        }
      for (const c of squares.values()) if ((c.shown || c.job) && reach(c, p) > far) retire(c)
      if (!working || !working.job) {
        working = null
        let best = Infinity
        for (const c of squares.values())
          if (c.job) {
            const d = reach(c, p)
            if (d < best) {
              best = d
              working = c
            }
          }
      }
      if (working?.job) {
        const until = performance.now() + 1.5
        while (working.job && performance.now() < until) if (working.job.next()) break
      }
    },
    // For the checks: how much stands now, and where.
    census() {
      const out = []
      for (const c of squares.values()) if (c.shown) out.push({ x: c.x, z: c.z, slots: c.slots })
      return { squares: out, draws: Object.fromEntries(Object.entries(pools).map(([k, p]) => [k, p.mesh.geometry.drawRange.count / 3])) }
    },
    dispose() {
      unwatch()
      for (const c of squares.values()) retire(c)
      working = null
      for (const p of Object.values(pools)) p.dispose()
      grass.dispose()
      group.removeFromParent()
    },
  }
}
