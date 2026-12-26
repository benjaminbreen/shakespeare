// The shapes of fallen things (drops.js). What was in the hand is built by
// the same code that drew it there, so it is the same size and colour on
// the ground. All take the one material of the books and wares, and each
// shape is one instanced batch, made the first time it falls.
import * as T from 'three'
import { Batch, tau } from '../players/geometry.js'
import { sheet, sweep } from '../players/sculpt.js'
import { kinds as K } from '../players/surface.js'
import { held, aid, load } from '../players/carried.js'
import { wares } from './wares.js'
import { objectFinish, finish as F, finishObject } from '../things/surfaces.js'
import { binding } from '../things/binding.js'
import { stocks, muck, laid, glow } from '../places/craft.js'

const { sin, cos, max } = Math
let material = null
export const shapeMaterial = () => {
  if (!material) {
    material = objectFinish()
    material.userData.persistent = true
  }
  return material
}

// Run a builder and hand back its geometry.
function bake(build, plain) {
  const b = new Batch()
  build(b)
  const bin = b.bins.get('base')
  // The figures' codes for cloth and leather mean other things here.
  if (plain) for (let i = 0; i < bin.kind.length; i++) bin.kind[i] = bin.kind[i] === K.metal ? F.metal : F.plain
  const g = new T.Group()
  finishObject(b, g, shapeMaterial())
  return g.children[0].geometry
}
// The goods of a trade as wares.js hangs them, in a figure's own units.
function cargo(job, style) {
  const g = wares({ spine: new T.Group(), height: 1 }, job, 4, style)
  const mesh = g.children[0]
  mesh.material.dispose()
  return mesh.geometry
}

const linen = 0xe3d6b8
// A square of cloth fallen in folds.
const cloth = (b, colour) => {
  b.kind = F.linen
  sheet(b, 8, 8, (u, v) => [
    (u - 0.5) * 0.34, 0.018 * sin(u * 7 + v * 3) * sin(v * 5 + 1) + 0.012, (v - 0.5) * 0.3 + 0.02 * sin(u * 9), 0.9 + 0.1 * sin(u * 11 + v * 7),
  ], colour)
}
const hoop = (b, y, x, z, r, colour) => {
  b.kind = F.plain
  sweep(b, Array.from({ length: 21 }, (_, i) => [x * sin((i / 20) * tau), y, 0.01 + z * cos((i / 20) * tau), r]), colour, 5)
}
export const loaf = (b) => {
  b.kind = F.crust
  b.ball(0, 0, 0, 0.21, 0.09, 0.13, 0x6f4a26, null, 14)
  b.ball(0, 0.007, 0, 0.18, 0.083, 0.11, 0x85602f, null, 12)
  // Slashed before it went into the oven, and paler where it opened.
  for (const i of [-1, 0, 1]) b.ball(i * 0.05, 0.036 - 0.006 * i * i, 0, 0.017, 0.022, 0.075, 0xb79a68, [0, 0.4, 0], 8)
}
const apple = (b) => {
  b.kind = F.apple
  b.ball(0, 0, 0, 0.084, 0.076, 0.084, 0xb03a22, null, 10)
  b.kind = F.plain
  b.rod([0, 0.034, 0], [0.006, 0.052, 0], 0.003, 0x4a3520, 4)
}
// Out of a broken crate (src/hands).
const orange = (b) => {
  b.kind = F.plain
  b.ball(0, 0, 0, 0.074, 0.068, 0.074, 0xda7614, null, 12)
  b.cyl(0, 0.0325, 0, 0.0035, 0.005, 0.004, 0x5e6a2c, 6)
}
const tennis = (b) => {
  b.kind = F.hide
  b.ball(0, 0, 0, 0.063, 0.063, 0.063, 0xe6dcc6, null, 12)
  b.kind = F.twine
  for (const turn of [0, Math.PI / 2]) b.local(0, 0, 0, turn, () => hoop(b, 0, 0.0312, 0.0312, 0.001, 0x9a8a6c))
}
const shard = (b, sugar) => {
  b.kind = sugar ? F.plain : F.glaze
  if (sugar) for (const [x, y, z, s] of [[0, 0, 0, 0.04], [0.016, 0.004, 0.01, 0.026], [-0.013, -0.004, 0.012, 0.024]]) b.box(x, y, z, s, s * 0.8, s * 0.9, 0xf0eadc, [x * 20, z * 40, 0.3])
  else for (const [x, z, a] of [[0, 0, 0.3], [0.012, 0.01, 1.4]]) b.box(x, 0, z, 0.05, 0.003, 0.028, 0xaebfc2, [0, a, 0])
}
const playing = (b) => {
  b.kind = F.paper
  b.box(0, 0, 0, 0.057, 0.0012, 0.088, 0xefe5cc)
  b.kind = F.plain
  b.box(0, 0.0009, 0, 0.03, 0.0006, 0.055, 0xa62c22)
}
const board = (b) => {
  b.kind = F.oak
  b.box(0, 0, 0, 0.3, 0.018, 0.105, 0xb98d5a)
  b.box(0.19, 0, 0.02, 0.1, 0.015, 0.045, 0xc89f6b)
}
const onion = (b) => {
  b.kind = F.paper
  b.ball(0, 0, 0, 0.074, 0.066, 0.074, 0xc08a3e, null, 10)
  b.rod([0, 0.028, 0], [0.004, 0.056, 0], 0.008, 0xd8c08a, 5, 0.001)
}
// A small open cabbage of the time, its outer leaves loose about it.
const cabbage = (b) => {
  b.kind = F.plain
  b.ball(0, 0, 0, 0.13, 0.12, 0.13, 0x8aa257, null, 10)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * tau + 0.3
    b.ball(0.034 * sin(a), -0.012 + 0.008 * (i % 2), 0.034 * cos(a), 0.115, 0.115, 0.035, i % 2 ? 0x5f7d38 : 0x6d8a3c, [0.32, a, 0], 8)
  }
  b.rod([0, -0.05, 0], [0, -0.078, 0], 0.014, 0xc9c79a, 6)
}
const turnip = (b) => {
  b.kind = F.plain
  b.ball(0, 0, 0, 0.098, 0.082, 0.098, 0xd9cfae, null, 10)
  b.rod([0, -0.036, 0], [0.004, -0.075, 0], 0.01, 0xcfc39c, 5, 0.001)
  for (const a of [0.4, 2.4, 4.5]) b.rod([0, 0.034, 0], [0.03 * sin(a), 0.08, 0.03 * cos(a)], 0.006, 0x7f9448, 4, 0.003)
}
const egg = (b) => {
  b.kind = F.plain
  b.ball(0, 0, 0, 0.046, 0.044, 0.058, 0xead9b8, null, 9)
}
// A herring or a whiting, on its side.
export const fish = (b) => {
  b.kind = F.glaze
  b.ball(0, 0, 0, 0.21, 0.028, 0.06, 0x9aa8b0, null, 10)
  b.ball(0, 0.006, -0.006, 0.19, 0.022, 0.032, 0x5a6a78, null, 8)
  b.box(-0.115, 0, 0.018, 0.05, 0.008, 0.016, 0x7a8890, [0, 0.6, 0])
  b.box(-0.115, 0, -0.018, 0.05, 0.008, 0.016, 0x7a8890, [0, -0.6, 0])
  b.ball(0.076, 0.013, 0.008, 0.012, 0.006, 0.012, 0x14100c, null, 5)
}
// A shin bone with the knuckles at its ends.
export const bone = (b) => {
  b.kind = F.plain
  b.rod([-0.09, 0, 0], [0.09, 0, 0], 0.014, 0xd8ccaa, 7)
  for (const s of [-1, 1]) for (const z of [-1, 1]) b.ball(s * 0.095, 0, z * 0.014, 0.038, 0.032, 0.032, 0xe4d8b6, null, 7)
}
// The three books of a porter's armful (performance.js bookStack).
const books = [
  [0.295, 0.188, 0.064, 0x612b1f],
  [0.26, 0.177, 0.048, 0x253f39],
  [0.213, 0.151, 0.048, 0x922e22],
]
const flat = (b, i) => {
  const [w, z, t, c] = books[i]
  b.frame.makeBasis(new T.Vector3(0, 0, -1), new T.Vector3(-1, 0, 0), new T.Vector3(0, 1, 0))
  binding(b, z, w, t, c)
}
// Fallen open, the pages up: two boards, two leaves of the text and lines.
const open = (b, i) => {
  const [w, z, t, c] = books[i]
  for (const s of [-1, 1]) {
    b.kind = F.hide
    b.box(s * z * 0.5, -t * 0.22, 0, z, t * 0.16, w, c)
    b.kind = F.pages
    b.box(s * z * 0.485, 0, 0, z * 0.95, t * 0.28, w * 0.955, 0xf3dbad, [0, 0, s * 0.05])
    b.kind = F.plain
    for (let k = 0; k < 9; k++) b.box(s * z * 0.49, t * 0.17 + 0.003 + s * 0.0005, (k / 9 - 0.44) * w * 0.86, z * 0.68, 0.0012, w * 0.022, 0x6a5540, [0, 0, s * 0.05])
  }
}
const sheetOfVerse = (b) => {
  b.kind = F.ballad
  sheet(b, 8, 4, (u, v) => [(u - 0.5) * 0.3, 0.008 * sin(u * 6) * sin(v * 4 + 1), (v - 0.5) * 0.23, 1], 0xffebbd)
}
// Flat marks. Their faces are up.
const disc = (b, r, colour, y, seed, x = 0, z = 0) => {
  b.kind = F.plain
  sheet(b, 36, 1, (u, v) => {
    const a = u * tau, k = v * r * (1 + 0.17 * sin(3 * a + seed) + 0.09 * sin(5 * a + 2 * seed) + 0.05 * sin(9 * a))
    return [x + k * sin(a), y, z + k * cos(a), 1]
  }, colour, { wrap: true })
}
// What is spilt lies in the joints of the paving first, and over the stones
// only where it was tipped. In the City the stones are found as the ground
// draws them (places/land.js); on earth it lies in one shallow pool.
export const setts = { value: 0 }
const liquids = {}
function liquid(name, look, over) {
  if (liquids[name]) return liquids[name]
  const m = (liquids[name] = new T.MeshStandardMaterial({
    ...look, metalness: 0, transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
  }))
  m.name = 'Spilt ' + name
  m.userData.persistent = true
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { powder: { value: stocks().noise }, relief: { value: stocks().relief }, setts, glow })
    s.vertexShader = 'varying vec2 vAt; varying vec2 vGround;\n' +
      s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
        vAt=uv*2.-1.; vGround=(instanceMatrix*vec4(transformed,1.)).xz;`)
    s.fragmentShader = 'uniform sampler2D powder,relief; uniform float setts,glow; varying vec2 vAt; varying vec2 vGround;\n' + muck + laid +
      s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        vec2 p=vGround;
        float f=texture2D(powder,p*.058).r, grit=texture2D(powder,p*.5).r, chisel=texture2D(powder,p*.326).r;
        vec2 stone=p*vec2(.65,.61)+vec2(f-.5,grit-.5)*.018+.022*sin(p.yx*1.07)+.015*vec2(chisel,grit);
        float high=.35+.5*(texture2D(powder,p*1.9).r-.5);
        if(setts>.5){
          vec3 same,crown;
          laid(relief,relief,powder,p,stone,same,crown);
          high=crown.b;
        }
        float a=atan(vAt.x,vAt.y), r=length(vAt);
        // How far it ran each way, and how deep it stands here.
        float reach=.62+.13*sin(3.*a+1.3)+.08*sin(5.*a+2.6)+.04*sin(11.*a);
        float level=1.35-1.55*smoothstep(.1,1.,r/reach);
        float deep=level-high*.95;
        // Splashes thrown clear of the pool.
        vec2 cell=floor(vAt*7.), at=fract(vAt*7.)-.5;
        vec2 h=fract(sin(vec2(dot(cell,vec2(127.1,311.7)),dot(cell,vec2(269.5,183.3))))*43758.5453);
        float splash=(.05+.22*h.x*h.x)*step(.45,h.y)*(1.-smoothstep(.7,.98,r))-length(at-(h-.5)*.45);
        float edge=fwidth(deep)+.02;
        float spilt=max(smoothstep(0.,edge,deep),smoothstep(0.,.05,splash));
        float body=smoothstep(0.,.55,deep);
        ${over}
        if(diffuseColor.a<.01) discard;`)
        .replace('#include <opaque_fragment>', `${name === 'water' ? `
        // It holds the sky, most of all seen along the ground.
        float facing=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
        vec3 sky=vec3(.25,.29,.33)*(1.-glow*.84);
        float film=smoothstep(0.,.3,deep)*(.1+.45*pow(1.-facing,3.));
        outgoingLight=mix(outgoingLight,sky,film);
        diffuseColor.a=max(diffuseColor.a,film*.9*(1.-smoothstep(.94,1.,r)));` : ''}
        #include <opaque_fragment>`)
  }
  m.customProgramCacheKey = () => 'spilt-' + name + '-4'
  return m
}
// Thin, milk is blue and the stone shows; deep, it is cream.
export const milkMaterial = () => liquid('milk', { color: 0xe4dcc8, roughness: 0.16 }, `
        diffuseColor.rgb*=mix(vec3(.8,.85,.9),vec3(1.),body);
        diffuseColor.a*=spilt*mix(.5,.94,body)*(1.-smoothstep(.94,1.,r));`)
// Water darkens what it wets, a little beyond where it stands.
export const waterMaterial = () => liquid('water', { color: 0x17130e, roughness: 0.12 }, `
        float soaked=smoothstep(-.6,.1,deep)*.5;
        diffuseColor.a*=max(soaked,spilt*mix(.52,.64,body))*(1.-smoothstep(.9,1.,r));`)
const yolk = (b) => {
  disc(b, 0.06, 0xcfc8b4, 0, 2.1)
  disc(b, 0.024, 0xd8951c, 0.002, 4, 0.008, 0.004)
  for (let i = 0; i < 4; i++) b.box(0.05 * sin(i * 1.9), 0.004, 0.05 * cos(i * 2.2), 0.018, 0.003, 0.012, 0xead9b8, [0.3, i, 0.2])
}
// The ring a thing leaves going into the river.
const ring = (b) => {
  b.kind = F.plain
  sweep(b, Array.from({ length: 25 }, (_, i) => [0.5 * sin((i / 24) * tau), 0, 0.5 * cos((i / 24) * tau), 0.018]), 0xc8d2d4, 4)
}

// A key names a shape, and after a colon what it is a shape of. The return
// is its geometry, the kind of body it falls as, and whether it is round.
const builders = {
  basket: (colour) => [
    bake((b) => {
      held(b, 'basket', { basketCloth: colour }, true)
      // Seen close on the ground it wants its rim and hoops.
      hoop(b, -0.19, 0.147, 0.106, 0.009, 0x7a5a2c)
      hoop(b, -0.235, 0.135, 0.097, 0.005, 0x8a6a36)
      hoop(b, -0.285, 0.114, 0.085, 0.005, 0x8a6a36)
    }, true),
    'dropBasket',
    true,
  ],
  cloth: () => [bake((b) => cloth(b, linen)), 'dropCloth'],
  tray: (job) => [cargo(job, { empty: true }), 'dropBasket'],
  held: (item, colour) => [
    bake((b) => held(b, item, { colors: [0, 0, +colour || 0] }, true), true),
    { pail: 'dropPail', lantern: 'dropLantern', bowl: 'dropDish', book: 'dropBook', bundle: 'dropPack' }[item],
    item === 'pail' || item === 'lantern' || item === 'bowl',
  ],
  aid: (item) => [bake((b) => aid(b, item, {}), true), 'dropStick'],
  // The sack, bale or chest of a porter's knot goes by his age and height.
  load: (item, which = 0) => [bake((b) => load(b, item, { age: +which }, -1), true), item === 'tankard' ? 'dropPail' : 'dropPack', item === 'tankard'],
  ware: (job) => [
    cargo(job, {}),
    { mercer: 'dropCloth', goldsmith: 'dropCup', apothecary: 'dropJar', sweep: 'dropBesom', ballad: 'dropPaper' }[job] || 'dropPack',
    job === 'goldsmith' || job === 'apothecary',
  ],
  book0: () => [bake((b) => flat(b, 0)), 'dropBook'],
  book1: () => [bake((b) => flat(b, 1)), 'dropBook'],
  book2: () => [bake((b) => flat(b, 2)), 'dropBook'],
  open0: () => [bake((b) => open(b, 0)), 'dropBook'],
  open1: () => [bake((b) => open(b, 1)), 'dropBook'],
  open2: () => [bake((b) => open(b, 2)), 'dropBook'],
  sheet: () => [bake(sheetOfVerse), 'dropPaper'],
  apple: () => [bake(apple), 'apple'],
  onion: () => [bake(onion), 'onion'],
  orange: () => [bake(orange), 'orange'],
  tennis: () => [bake(tennis), 'tennis'],
  shard: (of) => [bake((b) => shard(b, of === 'sugar')), 'shard'],
  card: () => [bake(playing), 'dropCard'],
  board: () => [bake(board), 'dropBoard'],
  cabbage: () => [bake(cabbage), 'cabbage'],
  turnip: () => [bake(turnip), 'turnip'],
  egg: () => [bake(egg), 'egg'],
  loaf: () => [bake(loaf), 'dropLoaf'],
  fish: () => [bake(fish), 'dropFish'],
  bone: () => [bake(bone), 'dropBone'],
  milk: () => [new T.PlaneGeometry(1.5, 1.5).rotateX(-Math.PI / 2), null, false, milkMaterial()],
  water: () => [new T.PlaneGeometry(1.5, 1.5).rotateX(-Math.PI / 2), null, false, waterMaterial()],
  yolk: () => [bake(yolk), null],
  ring: () => [bake(ring), null],
}

const most = 24

export function shapes(parent) {
  const made = new Map()
  function make(key) {
    const [name, a, b] = key.split(':')
    const [geometry, kind, can, own] = builders[name](a, b)
    geometry.computeBoundingBox()
    const box = geometry.boundingBox
    const mid = box.getCenter(new T.Vector3()), half = box.getSize(new T.Vector3()).multiplyScalar(0.5)
    geometry.translate(-mid.x, -mid.y, -mid.z)
    // A round vessel is as wide as its narrower way: a handle does not count.
    if (can) half.x = half.z = Math.min(half.x, half.z)
    const mesh = new T.InstancedMesh(geometry, own || shapeMaterial(), most)
    mesh.name = 'Fallen ' + key
    mesh.count = 0
    mesh.visible = false
    mesh.castShadow = kind !== null
    mesh.receiveShadow = true
    mesh.frustumCulled = mesh.matrixAutoUpdate = false
    parent.add(mesh)
    const owners = []
    let dirty = false
    const entry = {
      kind, can: !!can, mesh,
      half: [max(half.x, 0.004), max(half.y, 0.004), max(half.z, 0.004)],
      take(o) {
        if (owners.length >= most) return false
        o.slot = owners.push(o) - 1
        return (dirty = true)
      },
      give(o) {
        if (owners[o.slot] !== o) return
        const last = owners.pop()
        if (last !== o) {
          owners[o.slot] = last
          last.slot = o.slot
          mesh.instanceMatrix.array.copyWithin(16 * o.slot, 16 * owners.length, 16 * owners.length + 16)
        }
        o.slot = -1
        dirty = true
      },
      set(o, matrix) {
        if (owners[o.slot] !== o) return
        mesh.setMatrixAt(o.slot, matrix)
        dirty = true
      },
      flush() {
        if (!dirty) return
        dirty = false
        mesh.count = owners.length
        mesh.visible = mesh.count > 0
        mesh.instanceMatrix.needsUpdate = true
      },
    }
    return entry
  }
  return {
    get(key) {
      let entry = made.get(key)
      if (!entry) made.set(key, (entry = make(key)))
      return entry
    },
    flush() {
      for (const e of made.values()) e.flush()
    },
    dispose() {
      for (const e of made.values()) {
        e.mesh.removeFromParent()
        e.mesh.geometry.dispose()
        e.mesh.dispose()
      }
      made.clear()
    },
  }
}
