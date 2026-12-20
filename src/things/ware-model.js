import * as T from 'three'
import { Frame } from '../places/craft.js'
import { candleFlame } from '../places/wicks.js'
import { blaze } from '../places/hearth.js'
import { beaker, dish, pitcher, splitLoaf, standingCup, turned } from '../places/turnery.js'
import { replica, setItem } from './ware-batch.js'

// The unburnt end is the grip. The short, broken orange lines pick out
// cracks in the charred end without another light or particle emitter.
function brand(b) {
  b.cyl(0, -0.094, 0, 0.058, 0.045, 0.421, 0x613420, 9)
  b.cyl(0, 0.198, 0, 0.052, 0.061, 0.214, 0x241713, 9)
  for (let i = 0; i < 8; i++) {
    const x = 0.055 * Math.cos(i * 0.785),
      z = 0.055 * Math.sin(i * 0.785)
    b.rod([x, 0.15 + 0.05 * Math.sin(i), z], [x, 0.29, z], 0.006, i % 3 ? 0xbf3d19 : 0xf68820, 5)
  }
  b.cyl(0, 0.304, 0, 0.046, 0.051, 0.009, 0xe66f23, 9)
}

export function firewood(b, owner, x, y, z, angle = 0) {
  b.local(x, y, z, angle, () =>
    setItem(b, owner, 'log', 0, 0, 0, () => {
      // On the grate the log lies along local X. In the hand it stands up.
      b.rod([-0.305, 0, 0], [0.16, 0, 0], 0.058, 0x422417, 9, 0.067)
      b.rod([0.13, 0, 0], [0.305, 0, 0], 0.065, 0x27140e, 9, 0.055)
      b.rod([0.298, 0, 0], [0.309, 0, 0], 0.05, 0xf6651a, 9)
      for (const v of [-0.028, 0.03]) b.rod([0.112, 0.056, v], [0.28, 0.052, v], 0.006, 0xf59327, 5)
    }),
  )
}

function remake(p) {
  const g = new T.Group(),
    b = new Frame(g)
  const { kind, r, h, color } = p
  const y = -h / 2
  switch (kind) {
    case 'log':
      brand(b)
      break
    case 'jug':
      pitcher(b, 0, y, 0, h / 0.275, color ?? 0x8e4a2c, false)
      break
    case 'bowl':
      dish(b, 0, y, 0, r, color ?? 0x845027)
      break
    case 'goblet':
      standingCup(b, 0, y, 0, color ?? 0xcaa456)
      break
    case 'cup':
      beaker(b, 0, y, 0, color ?? 0xb7bebb, true)
      break
    case 'die':
      b.box(0, 0, 0, h, h, h, 0xf8dead)
      break
    case 'bread':
      splitLoaf(b, 0, y, 0, r)
      break
    case 'apple':
      b.ball(0, 0, 0, 2 * r, h, 2 * r, color ?? 0xc04724)
      break
    case 'candle': {
      const stand = h > 0.41 ? 0.276 : 0.145
      turned(
        b,
        0,
        y,
        0,
        [
          [0, r],
          [0.02, r],
          [0.04, 0.032],
          [stand - 0.045, 0.023],
          [stand - 0.02, 0.071],
          [stand, 0.039],
        ],
        0xce913d,
        'metal',
        12,
      )
      b.cyl(0, stand / 2, 0, 0.021, 0.024, h - stand, 0xffdb91, 10)
      b.cyl(0, h / 2, 0, 0.003, 0.003, 0.037, 0x241a13, 6)
    }
  }
  b.complete()
  return g
}

let flame, fire
function flameMesh(log) {
  if (log) {
    if (!fire) {
      fire = new T.Group()
      const m = blaze(),
        plane = new T.PlaneGeometry(0.32, 0.42)
      plane.translate(0, 0.153, 0)
      const a = new T.Mesh(plane, m),
        b = a.clone()
      b.rotation.y = Math.PI / 2
      fire.add(a, b)
    }
    return fire.clone()
  }
  if (!flame) {
    flame = new T.Group()
    const b = new Frame(flame)
    candleFlame(b, 0, 0.009, 0, 0.069)
    b.complete()
  }
  return flame.clone()
}

export function showPiece(p, source, parent) {
  if (!p.mesh) {
    p.mesh = source && p.kind !== 'log' ? replica(source) : remake(p)
    p.mesh.name = 'Loose ' + p.kind
  }
  if (p.mesh.parent !== parent) parent.add(p.mesh)
  p.mesh.position.set(p.x, p.y, p.z)
  p.mesh.rotation.set(p.angle, p.yaw, 0, 'YXZ')
  if (p.lit) {
    p.fire ??= flameMesh(p.kind === 'log')
    if (p.fire.parent !== parent) parent.add(p.fire)
    p.fire.position
      .set(0, p.h * 0.5, 0)
      .applyQuaternion(p.mesh.quaternion)
      .add(p.mesh.position)
  } else p.fire?.removeFromParent()
}

export function hidePiece(p) {
  p.fire?.removeFromParent()
  if (p.mesh) {
    p.mesh.removeFromParent()
    for (const part of p.mesh.children) part.geometry.dispose()
    p.mesh = null
  }
}

// Reuse one small draw call for a splash. Drops travel on short arcs
// and flatten against the floor where the jug landed.
let splash
const drops = 18,
  transform = new T.Matrix4()
export function spillAt(p) {
  if (!splash) {
    splash = new T.InstancedMesh(new T.OctahedronGeometry(1), new T.MeshLambertMaterial({ color: 0x87253e }), drops)
    splash.name = 'Spilt wine'
    splash.frustumCulled = false
  }
  splash.visible = true
  splash.position.set(p.x, p.y, p.z)
  splash.userData = { layer: p.layer, place: p.place, age: 0, floor: null }
}

export function splashFrame(G, here, dt) {
  if (!splash?.visible) return
  const s = splash.userData
  if (s.place !== here.layout || s.layer !== here.layer || (s.age += dt) > 2.4) {
    splash.removeFromParent()
    splash.visible = false
    return
  }
  const parent = G.place.stage || G.place.root
  if (splash.parent !== parent) parent.add(splash)
  const { x, y, z } = splash.position
  s.floor ??= G.place.groundAt(x, z) - y + 0.01
  const fade = Math.min(1, 2.4 - s.age)
  for (let i = 0; i < drops; i++) {
    const angle = i * 2.4
    const v = 1.53 + 0.59 * Math.cos(angle * 3)
    const impact = (v + Math.sqrt(Math.max(0, v * v - 19.62 * s.floor))) / 9.81
    const t = Math.min(s.age, impact)
    const r = t * (0.46 + (0.69 * (i % 5)) / 4)
    const size = fade * (t === impact ? 0.066 : 0.019)
    transform
      .makeScale(size, t === impact ? 0.003 : 0.025, size * 0.74)
      .setPosition(r * Math.cos(angle), t * (v - 4.905 * t), r * Math.sin(angle))
    splash.setMatrixAt(i, transform)
  }
  splash.instanceMatrix.needsUpdate = true
}
