// One instanced batch for each kind of loose thing, shared by every cell
// of a quarter. A kind costs one draw while any of it is in view and none
// otherwise. Models are built once in unit size: round things have radius
// 1 and height 1 from the base, and are scaled to the size of each piece.
import { warm } from '../../world/chunks.js'
import * as T from 'three'
import { Frame, stocks, mul } from '../../places/craft.js'
import { baleModel, caskModel, crateModel } from '../../places/street-cargo.js'
import { faggot, rick } from '../../places/fuel.js'
import { contact } from '../../inn.js'

const { sin, cos, PI, floor, abs, hypot, max, min, round } = Math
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
// Short straw wedges a cooper leaves under a lying cask.
function chock(b) {
  b.face([-0.5, 0, -0.5], [0.5, 0, -0.5], [0.5, 1, 0.5], [-0.5, 1, 0.5], 0x8d6a45, 'wood')
  b.face([-0.5, 0, 0.5], [-0.5, 1, 0.5], [0.5, 1, 0.5], [0.5, 0, 0.5], 0x6d5035, 'wood')
  b.face([-0.5, 0, -0.5], [-0.5, 1, 0.5], [-0.5, 0, 0.5], [-0.5, 0, 0.5], 0x6d5035, 'wood')
}

// A pail as it stands at a water tub: the water is a hand below the rim.
function fullPail(b) {
  pail(b)
  b.cyl(0, 0.8, 0, 0.9, 0.9, 0.02, 0x46564f, 12, null, 'wood')
}
// --- Litter, in metres about its own middle (litter.js) ---
// An apple eaten to the core: two caps with the bitten waist between.
function core(b) {
  b.lathe(0, -0.03, 0, [[0, 0.004], [0.004, 0.017], [0.014, 0.02], [0.024, 0.0095], [0.034, 0.0085], [0.045, 0.019], [0.054, 0.016], [0.058, 0.003]], 0xffffff, 9)
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * 2 * PI
    for (const [y, r] of [[-0.021, 0.0205], [0.019, 0.0195]]) b.ball(sin(a) * r * 0.86, y, cos(a) * r * 0.86, 0.014, 0.013, 0.007, [0xa8341f, 0xb5482a, 0xa9973f][i % 3], [0, a, 0], 5)
  }
  b.rod([0, 0.026, 0], [0.004, 0.044, 0.003], 0.0014, 0x4a3520, 4)
}
// A flat oyster shell, rough grey outside and pearl within.
function shell(b) {
  const n = 13, at = (i, k, y) => {
    const a = (i / n) * 2 * PI, w = (0.036 + 0.006 * sin(i * 2.3) + 0.012 * cos(a)) * k
    return [sin(a) * w, y + 0.0025 * sin(i * 1.9) * k, cos(a) * w * 1.2]
  }
  for (let i = 0; i < n; i++) {
    const tone = [0x8b8478, 0x9d9484, 0x7a7469][i % 3]
    b.face(at(i, 0.45, 0.001), at(i + 1, 0.45, 0.001), at(i + 1, 1, 0.007), at(i, 1, 0.007), 0xe8e2d6, 'base')
    b.face(at(i, 0.03, 0), at(i + 1, 0.03, 0), at(i + 1, 0.45, 0.001), at(i, 0.45, 0.001), i % 5 === 1 ? 0xa79fae : 0xf0eadc, 'base')
    b.face(at(i, 1, 0.007), at(i + 1, 1, 0.007), at(i + 1, 0.6, -0.007), at(i, 0.6, -0.007), tone, 'base')
    b.face(at(i, 0.6, -0.007), at(i + 1, 0.6, -0.007), at(i + 1, 0.03, -0.01), at(i, 0.03, -0.01), mul(tone, 0.85), 'base')
  }
}
function bone(b) {
  b.rod([-0.055, 0, 0], [0.055, 0, 0], 0.0085, 0xddd0b2, 7)
  for (const s of sides) for (const z of sides) b.ball(s * 0.058, 0, z * 0.011, 0.027, 0.023, 0.025, 0xe2d6ba, null, 6)
  b.ball(-0.02, 0.004, 0.003, 0.03, 0.018, 0.018, 0x8e5a41, null, 5)
}
// The rim and shoulder of a glazed red pot.
function crock(b) {
  const at = (a, y, r) => [sin(a) * r, y, cos(a) * r - 0.085]
  const jag = [0.012, -0.004, 0.009, -0.01, 0.006, -0.002]
  for (let i = 0; i < 5; i++) {
    const a = (i - 2.5) * 0.17, c = a + 0.17, l = -0.03 + jag[i], m = -0.03 + jag[i + 1]
    b.face(at(a, l, 0.098), at(c, m, 0.098), at(c, 0.024, 0.092), at(a, 0.024, 0.092), i < 2 ? 0x6c7440 : 0xa5583a, 'base')
    b.face(at(c, m, 0.09), at(a, l, 0.09), at(a, 0.024, 0.084), at(c, 0.024, 0.084), 0xb8694a, 'base')
    b.face(at(a, 0.024, 0.099), at(c, 0.024, 0.099), at(c, 0.032, 0.09), at(a, 0.032, 0.09), 0x8f4c33, 'base')
    b.face(at(c, 0.024, 0.081), at(a, 0.024, 0.081), at(a, 0.032, 0.09), at(c, 0.032, 0.09), 0x8f4c33, 'base')
    b.face(at(c, m, 0.098), at(a, l, 0.098), at(a, l, 0.09), at(c, m, 0.09), 0xc07a55, 'base')
  }
  for (const [i, s] of [[0, -1], [5, 1]]) {
    const a = (i - 2.5) * 0.17, l = -0.03 + jag[i], p = [at(a, l, 0.098), at(a, l, 0.09), at(a, 0.026, 0.084), at(a, 0.026, 0.092)]
    b.face(...(s > 0 ? p : p.reverse()), 0xc07a55, 'base')
  }
}
// A torn outer leaf, cupped, with a pale rib.
function leaf(b) {
  const at = (u, v) => {
    const w = 0.062 * sin(PI * min(0.96, 0.12 + v * 0.86)) * (1 + 0.13 * sin(v * 21 + u * 3))
    return [u * w, 0.02 * u * u + 0.012 * sin(v * 5) + 0.004 * sin(u * 9 + v * 14) - 0.012, (v - 0.5) * 0.15]
  }
  for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) {
    const u = i / 3 - 1, U = (i + 1) / 3 - 1, v = j / 7, V = (j + 1) / 7
    const tone = [0x7f9152, 0x6f8447, 0x93a064][(i * 2 + j) % 3]
    const p = [at(u, v), at(u, V), at(U, V), at(U, v)]
    b.face(...p, tone, 'base')
    b.face(...p.map(([x, y, z]) => [x, y - 0.002, z]).reverse(), mul(tone, 1.12), 'base')
  }
  b.rod([0, -0.008, -0.075], [0, -0.001, 0.045], 0.0035, 0xd6d8b0, 5)
}
function cabbage(b) {
  b.ball(0, 0, 0, 1.86, 1.78, 1.86, 0x8fa35f, null, 11)
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, up = 0.25 + 0.4 * sin(i * 1.7)
    b.local(0, 0, 0, a, () => {
      for (const s of sides) b.face([0, -0.75, 0.62], [s * 0.62, up * 0.4, 0.8], [s * 0.3, up + 0.4, 0.86], [0, up + 0.3, 0.99], [0x7d9450, 0x9bad6c, 0x6c8245][i % 3], 'base')
      b.rod([0, -0.72, 0.66], [0, up + 0.2, 0.99], 0.03, 0xcfd3a4, 4)
    })
  }
  b.cyl(0, -0.92, 0, 0.17, 0.2, 0.16, 0xd4cfae, 8, null, 'base')
}
function turnip(b) {
  b.ball(0, 0, 0, 2, 1.7, 2, 0xe6ddc6, null, 10)
  b.ball(0, 0.32, 0, 1.78, 1.2, 1.78, 0x8a4a6a, null, 10)
  b.cyl(0, -1.05, 0, 0.16, 0.03, 0.6, 0xd6cab0, 6, null, 'base')
  for (let i = 0; i < 4; i++) b.rod([0, 0.85, 0], [0.3 * sin(i * 1.7), 1.35, 0.3 * cos(i * 1.7)], 0.06, 0x73864a, 4)
}
// A spoiled sheet, folded once and trodden, with lines of print.
function scrap(b) {
  const at = (u, v) => [(u - 0.5) * 0.19, 0.012 * abs(sin(u * 7 + 1)) * (0.4 + v) + 0.005 * sin(v * 9 + u * 5), (v - 0.5) * 0.14]
  for (let i = 0; i < 8; i++) for (let j = 0; j < 6; j++) {
    const p = [at(i / 8, j / 6), at(i / 8, (j + 1) / 6), at((i + 1) / 8, (j + 1) / 6), at((i + 1) / 8, j / 6)]
    const tone = [0xe6dabb, 0xdccfae, 0xd2c39f][(i * 3 + j * 5) % 3]
    b.face(...p, tone, 'base')
    b.face(...p.map(([x, y, z]) => [x, y - 0.0015, z]).reverse(), mul(tone, 0.94), 'base')
  }
  for (let k = 0; k < 9; k++) {
    if (k === 4) continue
    const u = 0.1 + (k / 9) * 0.85
    for (let j = 0; j < 4; j++) {
      const v = 0.14 + j * 0.185, V = v + 0.15 - 0.03 * ((k * 7 + j * 3) % 4)
      const lift = ([x, y, z]) => [x, y + 0.0022, z]
      b.face(lift(at(u, v)), lift(at(u, V)), lift(at(u + 0.028, V)), lift(at(u + 0.028, v)), 0x4b4034, 'base')
    }
  }
}
// A latchet shoe, its upper fallen in.
function shoe(b) {
  const hide = 0x4a3222, half = (t) => 0.026 + 0.017 * sin(PI * (0.15 + 0.75 * t)) - 0.012 * (t < 0.3 ? 0.3 - t : 0)
  const n = 10
  for (let i = 0; i < n; i++) {
    const t = i / n, u = (i + 1) / n, z = (t - 0.5) * 0.24, Z = (u - 0.5) * 0.24, w = half(t), W = half(u)
    const high = (q) => (q < 0.45 ? 0.05 - 0.02 * q : 0.05 - 0.052 * (q - 0.35)) + 0.004 * sin(q * 17)
    const h = high(t) - 0.03, H = high(u) - 0.03
    b.face([-w, -0.034, z], [w, -0.034, z], [W, -0.034, Z], [-W, -0.034, Z], 0x2f2118, 'base')
    for (const s of sides) {
      const p = [[s * w, -0.034, z], [s * W, -0.034, Z], [s * W * 0.72, H, Z], [s * w * 0.72, h, z]]
      b.face(...(s > 0 ? p : p.reverse()), i % 3 ? hide : mul(hide, 1.25), 'base')
      // The mouth stands open as far as the instep.
      if (t < 0.45) b.face(...[[s * w * 0.62, h, z], [s * W * 0.62, H, Z], [s * W * 0.6, -0.028, Z], [s * w * 0.6, -0.028, z]].slice()[s > 0 ? 'reverse' : 'slice'](), 0x1d140e, 'base')
    }
    if (t < 0.45) b.face([-W * 0.6, -0.028, Z], [W * 0.6, -0.028, Z], [w * 0.6, -0.028, z], [-w * 0.6, -0.028, z], 0x241912, 'base')
    else b.face([-w * 0.72, h, z], [-W * 0.72, H, Z], [W * 0.72, H, Z], [w * 0.72, h, z], hide, 'base')
  }
  b.face([-half(0), -0.034, -0.12], [-half(0) * 0.72, 0.02, -0.12], [half(0) * 0.72, 0.02, -0.12], [half(0), -0.034, -0.12], hide, 'base')
  b.rod([-0.03, 0.014, 0.0], [0.034, 0.018, 0.012], 0.004, 0x6a4a30, 4)
}
function stone(b) {
  b.ball(0, 0, 0, 0.1, 0.066, 0.082, 0x958c7c, null, 5)
  b.ball(0.012, 0.006, 0.006, 0.076, 0.062, 0.07, 0xa39a88, [0.3, 0.7, 0.2], 5)
}

const kinds = {
  cask: { skin: 'wood', build: caskModel, unit: [2.5, 1, 2.5], cast: true },
  crate: { skin: 'wood', build: crateModel, unit: [2.5, 1, 2.5], cast: true },
  bale: { skin: 'cloth', build: bale, unit: [0.5, 1, 0.5], cast: true },
  basket: { skin: 'base', build: basket },
  emptyBasket: { skin: 'base', build: (b) => basket(b, true) },
  apple: { skin: 'base', build: apple, centred: true },
  pail: { skin: 'wood', build: pail },
  fullPail: { skin: 'wood', build: fullPail },
  tub: { skin: 'wood', build: tub },
  // Standing on its end, a unit high; it is drawn lying, as it is found.
  faggot: { skin: 'wood', build: (b) => faggot(b, 1, 1) },
  barrow: { skin: 'wood', build: barrow, fixed: true, cast: true },
  stool: { skin: 'wood', build: stool, fixed: true },
  ball: { skin: 'base', build: football, centred: true },
  bowl: { skin: 'wood', build: bowl, centred: true },
  jack: { skin: 'base', build: jack, centred: true },
  pin: { skin: 'wood', build: pin },
  ladder: { skin: 'wood', build: ladder, fixed: true },
  billets: { skin: 'wood', build: (b) => rick(b, { long: 1.4, high: 0.9, deep: 0.6, seed: 12 }), fixed: true, cast: true },
  chock: { skin: 'wood', build: chock },
  // Litter: slabs carry half their size, as rolling.js wants it.
  core: { skin: 'base', build: core, half: [0.021, 0.03, 0.021] },
  shell: { skin: 'base', build: shell, half: [0.042, 0.01, 0.052] },
  bone: { skin: 'base', build: bone, half: [0.066, 0.011, 0.02] },
  crock: { skin: 'base', build: crock, half: [0.042, 0.032, 0.014] },
  leaf: { skin: 'base', build: leaf, half: [0.055, 0.016, 0.075] },
  scrap: { skin: 'base', build: scrap, half: [0.095, 0.008, 0.07] },
  shoe: { skin: 'base', build: shoe, half: [0.04, 0.034, 0.12] },
  stone: { skin: 'base', build: stone, half: [0.048, 0.033, 0.04] },
  cabbage: { skin: 'base', build: cabbage, centred: true },
  turnip: { skin: 'base', build: turnip, centred: true },
}
export const modelOf = (kind) => kinds[kind]

// A batch of one kind. Slots are handed out and taken back; the last slot
// fills a freed one so the drawn count stays tight.
export function pools(parent, capacity = 48) {
  const made = new Map()
  const pose = new T.Matrix4(), turn = new T.Quaternion(), place = new T.Vector3(), size = new T.Vector3()
  const colour = new T.Color()
  const shade = contact(parent, 1, 1, 0, 320)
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
