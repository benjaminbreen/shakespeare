// One instanced batch for each kind of loose thing, shared by every cell
// of a quarter. A kind costs one draw while any of it is in view and none
// otherwise. Models are built once in unit size: round things have radius
// 1 and height 1 from the base, and are scaled to the size of each piece.
import { warm } from '../../world/chunks.js'
import * as T from 'three'
import { Frame, stocks, mul } from '../../places/craft.js'
import { baleModel, caskModel, crateModel } from '../../places/street-cargo.js'
import { contact } from '../../inn.js'

const { sin, cos, PI, floor, abs, hypot, max, round } = Math
const sides = [-1, 1]

// Bake a Frame into one geometry with vertex colours. Pieces made in any
// skin are drawn in the model's one skin, so a kind is one draw.
function bake(build, skin) {
  const b = new Frame(new T.Group())
  build(b)
  const into = { pos: [], norm: [], color: [], uv: [], index: [] }
  for (const bin of b.bins.values()) {
    const offset = into.pos.length / 3
    for (const k of ['pos', 'norm', 'color', 'uv']) for (const v of bin[k]) into[k].push(v)
    for (const i of bin.index) into.index.push(i + offset)
  }
  b.bins.clear()
  b.bins.set(skin, into)
  b.finish(b.g, stocks())
  return b.g.children[0].geometry
}

// Staves and two hoops, with a rope handle: a water pail.
function pail(b) {
  const n = 12
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * PI, c = 0.9 + 0.12 * sin(i * 3.7)
    b.local(0, 0, 0, a, () => {
      b.face([-0.27, 0, 0.86], [0.27, 0, 0.86], [0.3, 1, 1], [-0.3, 1, 1], mul(0xc8a06a, c), 'wood', [0.3, 0.5])
      b.face([0.27, 0.06, 0.8], [-0.27, 0.06, 0.8], [-0.3, 0.98, 0.94], [0.3, 0.98, 0.94], 0x5a3d26, 'wood', [0.3, 0.5])
    })
  }
  for (const y of [0.18, 0.8]) b.cyl(0, y, 0, 0.92 + y * 0.14 + 0.03, 0.9 + y * 0.14 + 0.03, 0.09, 0x6b4a2b, 14, null, 'wood')
  b.cyl(0, 0.07, 0, 0.84, 0.84, 0.04, 0x4a3220, 12, null, 'wood')
  b.rod([-0.98, 0.9, 0], [-0.4, 1.45, 0], 0.035, 0x9c8255, 4)
  b.rod([-0.4, 1.45, 0], [0.4, 1.45, 0], 0.035, 0x9c8255, 4)
  b.rod([0.4, 1.45, 0], [0.98, 0.9, 0], 0.035, 0x9c8255, 4)
}
// A shallow washing or brewing tub with two lugs.
function tub(b) {
  const n = 16
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * PI, c = 0.88 + 0.14 * sin(i * 2.9)
    b.local(0, 0, 0, a, () => {
      b.face([-0.2, 0, 0.92], [0.2, 0, 0.92], [0.21, 1, 1], [-0.21, 1, 1], mul(0xb88f5c, c), 'wood', [0.3, 0.4])
      b.face([0.2, 0.08, 0.86], [-0.2, 0.08, 0.86], [-0.21, 0.97, 0.94], [0.21, 0.97, 0.94], 0x4f3623, 'wood', [0.3, 0.4])
    })
  }
  for (const y of [0.22, 0.78]) b.cyl(0, y, 0, 0.98 + y * 0.08, 0.96 + y * 0.08, 0.11, 0x5e4128, 16, null, 'wood')
  b.cyl(0, 0.09, 0, 0.88, 0.88, 0.04, 0x3d2a1b, 14, null, 'wood')
  for (const s of sides) b.box(s * 1.05, 0.92, 0, 0.22, 0.22, 0.3, 0xa07a4b, null, 'wood')
}
// A round wicker basket heaped with apples. Wicker and fruit share the
// plain skin, coloured by vertex.
function basket(b, empty) {
  const n = 18
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * PI
    b.local(0, 0, 0, a, () => {
      for (let j = 0; j < 6; j++) {
        const y = j / 6, r0 = 0.78 + 0.22 * y, r1 = 0.78 + 0.22 * (y + 1 / 6)
        const tone = (i + j) % 2 ? 0xb99358 : 0x9c7744
        b.face([-0.29 * r0, y, r0], [0.29 * r0, y, r0], [0.29 * r1, y + 1 / 6, r1], [-0.29 * r1, y + 1 / 6, r1], tone, 'base')
      }
    })
  }
  b.cyl(0, 1, 0, 1.04, 1.04, 0.07, 0x8a6a3e, 18, null, 'base')
  b.cyl(0, 0.84, 0, 0.94, 0.94, 0.04, 0x6e4f2a, 14, null, 'base')
  if (empty) {
    b.cyl(0, 0.06, 0, 0.8, 0.8, 0.04, 0x7a5a32, 14, null, 'base')
    return
  }
  // The heap: three rings of apples and one on top.
  const reds = [0xa8321e, 0xb8442a, 0x8f2a1a, 0xc06a2c, 0x9fa244, 0xb4ab52]
  let k = 0
  for (const [ring, y, count] of [[0.72, 0.95, 9], [0.44, 1.08, 6], [0.15, 1.2, 3]]) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * 2 * PI + ring * 3
      b.ball(sin(a) * ring, y, cos(a) * ring, 0.36, 0.33, 0.36, reds[k++ % reds.length], null, 7)
    }
  }
  b.ball(0, 1.3, 0.04, 0.36, 0.33, 0.36, reds[2], null, 7)
}
// One apple: a little flattened, with a stalk.
function apple(b) {
  b.ball(0, 0, 0, 2, 1.82, 2, 0xffffff, null, 9)
  b.cyl(0, 0.94, 0, 0.06, 0.08, 0.32, 0x4a3520, 4, null, 'base')
}
// A blown bladder in a leather case: eight panels and laced seam.
function football(b) {
  b.ball(0, 0, 0, 2, 2, 2, 0x6b4a2e, null, 12)
  for (let i = 0; i < 4; i++)
    b.cyl(0, 0, 0, 1.012, 1.012, 0.035, 0x4a3220, 16, [PI / 2, (i * PI) / 4, 0], 'base')
  for (let i = -2; i <= 2; i++) b.box(i * 0.11, 0.99, 0, 0.04, 0.05, 0.28, 0xd8c49c, null, 'base')
  // Prints in dried mud, a sole and a heel, from both sides’ boots.
  // Each is laid on the leather in small pieces, so that it is flat to it.
  const inSole = (x, y) => (y > -0.16 ? hypot(x / (0.2 + 0.05 * sin((y + 0.16) * 3.4)), (y - 0.2) / 0.38) < 1 : y < -0.24 && hypot(x / 0.17, (y + 0.36) / 0.13) < 1)
  const step = 0.026
  for (let i = 0; i < 5; i++) {
    const turn = i * 1.257 + 0.4, up = [0.3, -0.2, 0.12, 0, 0.42][i], lean = [0.35, -0.5, 0.2, 2.8, -0.2][i], tone = i % 2 ? 0x9c8660 : 0x3a2a1c
    const at = (x, y) => {
      const p = x * cos(lean) - y * sin(lean), q = x * sin(lean) + y * cos(lean) + up, a = turn + p / max(0.4, cos(q))
      return [1.012 * cos(q) * sin(a), 1.012 * sin(q), 1.012 * cos(q) * cos(a)]
    }
    for (let x = -0.27; x < 0.27; x += step)
      for (let y = -0.52; y < 0.6; y += step) {
        // Bare lines where the hobnails and the welt kept the mud off.
        const n = round((y + 0.6) / step)
        if (!inSole(x + step / 2, y + step / 2) || (n % 4 === 0 && abs(x) < 0.12)) continue
        b.face(at(x, y), at(x + step, y), at(x + step, y + step), at(x, y + step), mul(tone, 0.9 + 0.2 * abs(sin(x * 91 + y * 57))), 'base')
      }
  }
}
// A bowl turned flatter on its sides. Its axis is local x.
function bowl(b) {
  b.ball(0, 0, 0, 1.72, 2, 2, 0xffffff, null, 20)
  // The flat on each side, two turned rings, and a disc of bone let in.
  for (const s of sides) {
    b.cyl(s * 0.79, 0, 0, 0.42, 0.42, 0.05, 0xd8d0c4, 20, [0, 0, PI / 2])
    b.cyl(s * 0.8, 0, 0, 0.33, 0.33, 0.05, 0x4a3a2c, 20, [0, 0, PI / 2])
    b.cyl(s * 0.81, 0, 0, 0.29, 0.29, 0.05, 0xd8d0c4, 20, [0, 0, PI / 2])
    b.cyl(s * 0.82, 0, 0, 0.13, 0.13, 0.05, 0xf4ecd6, 14, [0, 0, PI / 2], 'base')
  }
}
function jack(b) {
  b.ball(0, 0, 0, 2, 2, 2, 0xf0e8d4, null, 10)
}
// A turned pin with a ball head and a waist, like the kayles pins in
// early prints.
function pin(b) {
  b.lathe(0, 0, 0, [
    [0, 0.6], [0.04, 0.85], [0.3, 1], [0.55, 0.78], [0.66, 0.46], [0.72, 0.42],
    [0.8, 0.62], [0.9, 0.6], [0.98, 0.3], [1, 0],
  ], 0xd2b07a, 12)
  b.cyl(0, 0.7, 0, 0.47, 0.47, 0.04, 0x6b3c22, 12, null, 'wood')
}
// Brushwood bound with two withies, standing on its end; it is drawn
// lying, as it is found.
function faggot(b) {
  const tones = [0x7d6248, 0x6a5038, 0x8c7050, 0x5e4630]
  for (let i = 0; i < 22; i++) {
    const a = i * 2.39996, r = 0.82 * Math.sqrt((i + 0.5) / 22)
    const x = sin(a) * r, z = cos(a) * r
    b.rod([x, -0.02, z], [x * 1.05 + 0.04 * sin(i), 1.04, z * 1.05], 0.09 + 0.04 * ((i * 7) % 3), tones[i % 4], 4)
  }
  for (const y of [0.28, 0.72]) b.cyl(0, y, 0, 0.96, 0.96, 0.06, 0x9a8a5a, 10, null, 'wood')
}
// A wooden wheelbarrow: a box on a wheel, two handles and two legs.
// Front (the wheel) along +z.
function barrow(b) {
  const oak = 0x9a7650, dark = 0x5c4128
  b.box(0, 0.42, 0.05, 0.62, 0.05, 0.8, oak, null, 'wood')
  for (const s of sides) b.box(s * 0.31, 0.56, 0.05, 0.04, 0.26, 0.82, mul(oak, 1.06), [0, 0, s * 0.18], 'wood')
  b.box(0, 0.56, 0.48, 0.62, 0.26, 0.04, mul(oak, 0.94), [0.25, 0, 0], 'wood')
  b.box(0, 0.56, -0.36, 0.62, 0.26, 0.04, mul(oak, 0.9), null, 'wood')
  for (const s of sides) {
    b.beam([s * 0.24, 0.36, 0.66], [s * 0.3, 0.52, -0.92], 0.06, 0.06, dark)
    b.beam([s * 0.24, 0.38, -0.3], [s * 0.26, 0.02, -0.34], 0.05, 0.05, dark)
  }
  b.cyl(0, 0.22, 0.66, 0.22, 0.22, 0.08, 0x6e5034, 12, [0, 0, PI / 2], 'wood')
  b.cyl(0, 0.22, 0.66, 0.05, 0.05, 0.16, dark, 6, [0, 0, PI / 2], 'wood')
}
// A three-legged joint stool.
function stool(b) {
  b.cyl(0, 0.44, 0, 0.17, 0.17, 0.045, 0xb28a5a, 12, null, 'wood')
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * 2 * PI
    b.rod([sin(a) * 0.1, 0.43, cos(a) * 0.1], [sin(a) * 0.19, 0, cos(a) * 0.19], 0.022, 0x8a6a44, 5)
  }
}
// A bale of cloth sewn in canvas and corded, with a merchant's mark.
function bale(b) {
  baleModel(b, 2, 1, 2, 0xd6c8a6)
}
// A ladder of two ash poles, 3.4 m, leaned at about 75 degrees. Its foot
// is at the origin, the wall along +z.
function ladder(b) {
  const top = [0, 3.28, 0.86]
  for (const s of sides) b.rod([s * 0.22, 0, 0], [s * 0.2 + top[0], top[1], top[2]], 0.035, 0x9a8a6c, 5)
  for (let i = 1; i < 11; i++) {
    const u = i / 11
    b.rod([-0.21, top[1] * u, top[2] * u], [0.21, top[1] * u, top[2] * u], 0.018, 0x8a7a5c, 4)
  }
}
// Billets stacked against a wall, ends out, in a block 1.4 m by 0.9 m.
function billets(b) {
  const tones = [0xb08860, 0xa07850, 0xc09a6c, 0x8c6844]
  for (let row = 0; row < 6; row++)
    for (let i = 0; i < 9 - (row > 3 ? 1 : 0); i++) {
      const x = -0.62 + i * 0.155 + (row % 2) * 0.07, y = 0.075 + row * 0.14
      b.cyl(x, y, 0, 0.075, 0.07, 0.62, tones[(i + row * 3) % 4], 6, [PI / 2, 0, 0], 'wood')
    }
}
// Short straw wedges a cooper leaves under a lying cask.
function chock(b) {
  b.face([-0.5, 0, -0.5], [0.5, 0, -0.5], [0.5, 1, 0.5], [-0.5, 1, 0.5], 0x8d6a45, 'wood')
  b.face([-0.5, 0, 0.5], [-0.5, 1, 0.5], [0.5, 1, 0.5], [0.5, 0, 0.5], 0x6d5035, 'wood')
  b.face([-0.5, 0, -0.5], [-0.5, 1, 0.5], [-0.5, 0, 0.5], [-0.5, 0, 0.5], 0x6d5035, 'wood')
}

const kinds = {
  cask: { skin: 'wood', build: caskModel, unit: [2.5, 1, 2.5], cast: true },
  crate: { skin: 'wood', build: crateModel, unit: [2.5, 1, 2.5], cast: true },
  bale: { skin: 'cloth', build: bale, unit: [0.5, 1, 0.5], cast: true },
  basket: { skin: 'base', build: basket },
  emptyBasket: { skin: 'base', build: (b) => basket(b, true) },
  apple: { skin: 'base', build: apple, centred: true },
  pail: { skin: 'wood', build: pail },
  tub: { skin: 'wood', build: tub },
  faggot: { skin: 'wood', build: faggot },
  barrow: { skin: 'wood', build: barrow, fixed: true, cast: true },
  stool: { skin: 'wood', build: stool, fixed: true },
  ball: { skin: 'base', build: football, centred: true },
  bowl: { skin: 'wood', build: bowl, centred: true },
  jack: { skin: 'base', build: jack, centred: true },
  pin: { skin: 'wood', build: pin },
  ladder: { skin: 'wood', build: ladder, fixed: true },
  billets: { skin: 'wood', build: billets, fixed: true, cast: true },
  chock: { skin: 'wood', build: chock },
}
export const modelOf = (kind) => kinds[kind]

// A batch of one kind. Slots are handed out and taken back; the last slot
// fills a freed one so the drawn count stays tight.
export function pools(parent, capacity = 48) {
  const made = new Map()
  const pose = new T.Matrix4(), turn = new T.Quaternion(), place = new T.Vector3(), size = new T.Vector3()
  const colour = new T.Color()
  const shade = contact(parent, 1, 1, 0, 160)
  shade.name = 'Shadows under loose things'
  shade.count = 0
  shade.renderOrder = 1
  // The programs these batches need are built now, not when the first
  // basket comes into view (world/chunks.js `warm`): each stock drawn in
  // instances with their own colours, and the shadow blob in instances.
  for (const skin of new Set(Object.values(kinds).map((k) => k.skin)))
    warm(parent, stocks()[skin], { colours: true, cast: true })
  warm(parent, shade.material)
  const shades = []
  function pool(kind) {
    if (made.has(kind)) return made.get(kind)
    const k = kinds[kind]
    const geometry = bake(k.build, k.skin).clone()
    if (k.unit) geometry.scale(...k.unit)
    if (k.centred) geometry.translate(0, 0, 0)
    const mesh = new T.InstancedMesh(geometry, stocks()[k.skin], capacity)
    mesh.name = 'Loose ' + kind
    mesh.castShadow = !!k.cast
    mesh.receiveShadow = true
    mesh.count = 0
    mesh.frustumCulled = true
    parent.add(mesh)
    const p = { mesh, owners: [], dirty: false }
    made.set(kind, p)
    return p
  }
  // Take a slot for an owner. The owner keeps `slot` up to date.
  function take(kind, owner, tint = 0xffffff) {
    const p = pool(kind)
    if (p.owners.length >= capacity) return false
    owner.slot = p.owners.length
    owner.pool = p
    p.owners.push(owner)
    p.mesh.count = p.owners.length
    p.mesh.setColorAt(owner.slot, colour.set(tint))
    if (p.mesh.instanceColor) p.mesh.instanceColor.needsUpdate = true
    owner.tint = tint
    owner.shade = shades.length
    shades.push(owner)
    shade.count = shades.length
    return true
  }
  function give(owner) {
    const p = owner.pool
    if (!p) return
    const last = p.owners.pop()
    if (last !== owner) {
      p.owners[owner.slot] = last
      last.slot = owner.slot
      p.mesh.getMatrixAt(p.owners.length, pose)
      p.mesh.setMatrixAt(last.slot, pose)
      p.mesh.setColorAt(last.slot, colour.set(last.tint))
      if (p.mesh.instanceColor) p.mesh.instanceColor.needsUpdate = true
    }
    p.mesh.count = p.owners.length
    p.dirty = true
    const s = shades.pop()
    if (s !== owner) {
      shades[owner.shade] = s
      s.shade = owner.shade
      shade.getMatrixAt(shades.length, pose)
      shade.setMatrixAt(s.shade, pose)
    }
    shade.count = shades.length
    owner.pool = null
  }
  // Place an owner's instance: position, quaternion [x, y, z, w] or a
  // THREE.Quaternion, and scale.
  function set(owner, x, y, z, q, sx, sy, sz) {
    const p = owner.pool
    if (!p) return
    place.set(x, y, z)
    if (Array.isArray(q)) turn.set(q[0], q[1], q[2], q[3])
    else turn.copy(q)
    size.set(sx, sy, sz)
    p.mesh.setMatrixAt(owner.slot, pose.compose(place, turn, size))
    p.dirty = true
  }
  // The soft shadow under an owner, `w` by `d` metres, turned to `a`.
  function shadow(owner, x, y, z, a, w, d, strength = 1) {
    if (owner.shade == null || !owner.pool) return
    place.set(x, y + 0.012, z)
    turn.setFromAxisAngle(up, a)
    size.set(w * strength, 1, d * strength)
    shade.setMatrixAt(owner.shade, pose.compose(place, turn, size))
    shade.instanceMatrix.needsUpdate = true
    shade.boundingSphere = null
  }
  // Once a frame: tell the GPU what moved and let culling see it.
  function flush() {
    for (const p of made.values()) {
      if (!p.dirty) continue
      p.dirty = false
      p.mesh.instanceMatrix.needsUpdate = true
      p.mesh.boundingSphere = null
      p.mesh.visible = p.mesh.count > 0
    }
    shade.visible = shade.count > 0
  }
  function dispose() {
    for (const p of made.values()) {
      p.mesh.removeFromParent()
      p.mesh.geometry.dispose()
      p.mesh.dispose?.()
    }
    made.clear()
    shade.removeFromParent()
    shade.geometry.dispose()
    shade.dispose?.()
  }
  return { take, give, set, shadow, flush, dispose, get draws() { return [...made.values()].filter((p) => p.mesh.count).length } }
}
const up = new T.Vector3(0, 1, 0)
void floor
