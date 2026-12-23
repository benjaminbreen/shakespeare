// The things people hold in the close views. Metres, life size, each with
// its origin where it is held. The small living ones are made like the
// creatures (src/creatures/small/kit.js), the rest like the goods in the
// street (src/town/wares.js).
import * as T from 'three'
import { Batch } from '../../players/geometry.js'
import { sheet, sweep, rings } from '../../players/sculpt.js'
import { finish as F, finishObject, objectFinish } from '../../things/surfaces.js'
import { Model, still, ball, rod, surf, leaf, lumps, ease, clamp, lerp, mix } from '../../creatures/small/kit.js'
import { sheetOf, leafOf, type, script, words, rule, ink } from './paper.js'

const { sin, cos, PI, abs, max, sqrt } = Math
const tau = PI * 2
let atlas = null
const surface = () => (atlas ??= objectFinish())

// A thing in one material, drawn by `draw(b)`.
export function made(draw) {
  const g = new T.Group(), b = new Batch()
  draw(b)
  finishObject(b, g, surface())
  return g
}
// A thing of flesh, leaf or bone, drawn by `draw(skin)`.
export function grown(draw, grain = 1) {
  const m = new Model(grain)
  m.on(0, draw)
  const mesh = still(m.done())
  mesh.castShadow = true
  return mesh
}
const own = (mesh) => ((mesh.userData.own = true), mesh)

// A bluebottle. It hangs head up from the wing he has hold of, its feet out
// to the front (+z) and its body down.
export function fly() {
  const g = new T.Group()
  g.add(grown((k) => {
    // The belly is blue as a gun barrel, with the darker rings across it.
    ball(k, [0, -0.0062, -0.0006], [0.0044, 0.0066, 0.0042], 22, 16, (u, v, p) => mix(0x16264e, 0x4f7fc0, clamp(0.45 + 0.55 * sin(p[1] * 2300)) * (0.55 + 0.45 * sin(u * 12.6))), { nap: 'horn' })
    ball(k, [0, 0.0032, 0], [0.0039, 0.0046, 0.0039], 20, 14, (u, v, p) => mix(0x23262e, 0x5d6470, clamp(0.5 + 0.5 * cos(p[0] * 2600))), { nap: 'fur' })
    ball(k, [0, 0.0091, 0.0008], [0.0034, 0.0026, 0.0027], 18, 12, 0x2c2a2a, { nap: 'horn' })
    for (const d of [-1, 1]) {
      ball(k, [d * 0.0021, 0.0094, 0.0013], [0.0017, 0.0022, 0.0019], 14, 10, 0x8a2416, { nap: 'eye' })
      rod(k, [[d * 0.0006, 0.0098, 0.0034], [d * 0.0011, 0.0106, 0.0049]], 0.0003, 4, 5, 0x1a1512, { nap: 'horn' })
    }
    for (let i = 0; i < 22; i++) {
      const u = i * 2.4, y = -0.0105 + 0.0009 * i * 0.9, r = 0.0031 + 0.0008 * sin(i * 0.4)
      rod(k, [[r * cos(u), y, r * sin(u)], [r * 1.45 * cos(u), y - 0.0011, r * 1.45 * sin(u)]], [0.00016, 0.00006], 3, 3, 0x0e0c0c, { nap: 'horn' })
    }
  }))
  // Six legs, each jointed twice.
  const legs = []
  for (const d of [-1, 1])
    for (let i = 0; i < 3; i++) {
      const hip = new T.Group(), knee = new T.Group()
      hip.position.set(d * 0.0022, 0.0062 - i * 0.0027, 0.0028)
      const upper = grown((k) => rod(k, [[0, 0, 0], [d * 0.004, 0.0004, 0.0022], [d * 0.0078, -0.0004, 0.003]], [0.0007, 0.00072, 0.0005], 6, 6, 0x15110f, { nap: 'horn' }))
      const lower = grown((k) => rod(k, [[0, 0, 0], [d * 0.0022, -0.0044, 0.0014], [d * 0.0036, -0.0085, 0.0019], [d * 0.0062, -0.0112, 0.003]], [0.00052, 0.00042, 0.00034, 0.00026], 5, 9, 0x15110f, { nap: 'horn' }))
      knee.position.set(d * 0.0078, -0.0004, 0.003)
      hip.add(upper, knee)
      knee.add(lower)
      hip.userData = { knee, d, i }
      g.add(hip)
      legs.push(hip)
    }
  // Two broad wings, clear and veined. The first is the one he has.
  const skin = new T.MeshPhongMaterial({ color: 0xd8dcda, transparent: true, opacity: 0.5, shininess: 110, specular: 0xb8c4cc, side: T.DoubleSide, depthWrite: false })
  const wings = [-1, 1].map((d) => {
    const hinge = new T.Group()
    hinge.position.set(d * 0.0026, 0.0048, -0.0026)
    const s = new T.Shape()
    s.moveTo(0, 0.0006)
    s.bezierCurveTo(d * 0.004, 0.0036, d * 0.013, 0.0052, d * 0.0188, 0.003)
    s.bezierCurveTo(d * 0.0212, 0.0014, d * 0.0206, -0.0024, d * 0.0165, -0.0044)
    s.bezierCurveTo(d * 0.011, -0.0066, d * 0.004, -0.0058, 0, -0.0012)
    hinge.add(own(new T.Mesh(new T.ShapeGeometry(s, 12), skin)))
    hinge.add(grown((k) => {
      const vein = (...p) => rod(k, p.map(([x, y]) => [d * x, y, 0.0002]), 0.00017, 4, 8, 0x3a3330, { nap: 'horn' })
      vein([0, 0.0006], [0.0065, 0.0036], [0.013, 0.0045], [0.0188, 0.0029])
      vein([0.001, 0], [0.009, 0.0016], [0.0196, 0.0006])
      vein([0.001, -0.0004], [0.009, -0.0012], [0.0178, -0.0032])
      vein([0.001, -0.0008], [0.0065, -0.0034], [0.0115, -0.0056])
      vein([0.0098, 0.0017], [0.0102, -0.0014])
    }))
    g.add(hinge)
    return hinge
  })
  return Object.assign(g, { legs, wings })
}

// ---- For the smith. The hammer is held by its shaft, along y.
export const hammer = () =>
  made((b) => {
    b.kind = F.oak
    b.lathe(0, 0, 0, [[-0.13, 0.002], [-0.128, 0.017], [-0.06, 0.0165], [0.05, 0.0145], [0.2, 0.0135], [0.285, 0.0125]], 0xa9743c, 12, 0.76)
    b.kind = F.metal
    b.box(0, 0.262, 0.006, 0.046, 0.05, 0.075, 0x55504c)
    b.cyl(0, 0.262, 0.064, 0.027, 0.025, 0.05, 0x6d6862, 10, [PI / 2, 0, 0])
    b.cyl(0, 0.262, 0.0905, 0.026, 0.027, 0.005, 0x9a948b, 10, [PI / 2, 0, 0])
    // The other end is drawn down to a blunt wedge.
    sheet(b, 4, 4, (u, v) => {
      const x = (u - 0.5) * 2
      return [x * 0.022, 0.262 + (v - 0.5) * lerp(0.048, 0.012, 1), -0.031 - 0.045, 1]
    }, 0x7c766e)
    b.local(0, 0.262, -0.053, 0, () => b.cyl(0, 0, 0, 0.022, 0.0075, 0.048, 0x5e5853, 4, [-PI / 2, 0, PI / 4]))
  })
// Tongs, along z from the hand, with a horseshoe in their mouth. `iron` is
// the shoe's own colour, from orange to grey.
export function tongs() {
  const g = made((b) => {
    b.kind = F.metal
    const dark = 0x4a4541
    for (const s of [-1, 1]) {
      sweep(b, [[s * 0.017, 0, -0.14, 0.006], [s * 0.019, 0, -0.04, 0.0065], [s * 0.012, 0, 0.12, 0.0075], [0, s * 0.003, 0.2, 0.01], [-s * 0.017, 0, 0.25, 0.008], [-s * 0.011, 0, 0.3, 0.008], [-s * 0.009, 0, 0.33, 0.006]], dark, 7)
    }
    b.cyl(0, 0, 0.2, 0.011, 0.011, 0.024, 0x6a645e, 10)
  })
  const iron = new T.MeshPhongMaterial({ color: 0x4d4a48, emissive: 0xff4a10, emissiveIntensity: 1.6, shininess: 30, specular: 0x55504a })
  const curve = new T.CatmullRomCurve3([[-0.036, 0.312], [-0.054, 0.36], [-0.054, 0.4], [-0.034, 0.432], [0, 0.444], [0.034, 0.432], [0.054, 0.4], [0.054, 0.36], [0.036, 0.312]].map(([x, z]) => new T.Vector3(x + 0.045, 0, z)))
  const bar = new T.Shape([[-0.004, -0.012], [0.004, -0.012], [0.004, 0.012], [-0.004, 0.012]].map((p) => new T.Vector2(...p)))
  const shoe = own(new T.Mesh(new T.ExtrudeGeometry(bar, { steps: 40, extrudePath: curve }), iron))
  shoe.castShadow = true
  g.add(shoe)
  return Object.assign(g, { iron })
}

// ---- For the tailor. Shears, held by the bows, with the blades along y.
export function shears() {
  const g = new T.Group()
  g.halves = [-1, 1].map((s) => {
    const half = made((b) => {
      b.kind = F.metal
      sheet(b, 4, 12, (u, v) => {
        const y = v * 0.165, w = (1 - 0.88 * v ** 1.6) * 0.027
        return [s * (u * w - 0.004), y, s * 0.0025 + 0.002 * (u < 0.1 ? 1 : 0), 0.9 + 0.3 * u]
      }, 0xb9b4aa)
      sweep(b, [[0, 0.008, 0, 0.008], [-s * 0.008, -0.022, 0, 0.0068], [-s * 0.026, -0.05, 0, 0.0056], [-s * 0.042, -0.08, 0, 0.0052], [-s * 0.034, -0.108, 0, 0.0052], [-s * 0.012, -0.106, 0, 0.0052], [-s * 0.008, -0.076, 0, 0.005], [-s * 0.02, -0.05, 0, 0.005]], 0x5d5852, 7)
    })
    g.add(half)
    return half
  })
  g.add(made((b) => ((b.kind = F.metal), b.cyl(0, 0, 0.004, 0.006, 0.006, 0.014, 0x8a847a, 10, [PI / 2, 0, 0]))))
  return g
}
// A tailor's measure: a strip of parchment, snipped along the edge. It hangs
// down in y from the hand.
export const measure = () =>
  made((b) => {
    b.kind = F.paper
    const at = (v) => [0.012 * sin(v * 7) * v, 0.06 - v * 0.52, 0.03 * sin(v * 5 + 0.6) * v]
    sheet(b, 1, 40, (u, v) => {
      const [x, y, z] = at(v), turn = 0.8 * sin(v * 6)
      return [x + (u - 0.5) * 0.02 * cos(turn), y, z + (u - 0.5) * 0.02 * sin(turn), 0.95]
    }, 0xeadcb4)
    b.kind = F.plain
    for (let i = 1; i < 20; i++) {
      const v = i / 20, [x, y, z] = at(v), turn = 0.8 * sin(v * 6)
      b.box(x - 0.006 * cos(turn), y, z - 0.006 * sin(turn), 0.007, 0.002, 0.0022, 0x3a2418, [0, -turn, 0])
    }
  })
// A soft slipper, trodden down at the heel, cut for one foot: `d` is the
// foot it was made for. Its sole is at y 0 and it points along z.
export const slipper = (d, colour = 0x9a2f26) =>
  made((b) => {
    const line = (z) => d * -0.042 * ease(0.02, 0.2, z) // how far the toe turns in
    const wide = (z) => 0.052 * (z < 0.1 ? 0.8 + 0.2 * ease(-0.1, 0.1, z) : sqrt(max(0, 1 - ((z - 0.1) / 0.108) ** 2)))
    b.kind = F.hide
    sheet(b, 10, 22, (u, v) => {
      const z = -0.095 + v * 0.3
      return [line(z) + (u - 0.5) * 2 * (wide(z) + 0.004), 0.008, z, 0.6]
    }, 0x6a3f22)
    sheet(b, 14, 12, (u, v) => {
      const z = 0.052 + v * 0.156, a = u * PI
      return [line(z) + cos(a) * (wide(z) + 0.002), 0.008 + sin(a) * (0.082 - 0.05 * v ** 1.3), z, 0.85 + 0.2 * sin(a)]
    }, colour)
    b.kind = F.silk
    sweep(b, Array.from({ length: 13 }, (_, i) => {
      const a = (i / 12) * PI
      return [line(0.05) + cos(a) * 0.055, 0.008 + sin(a) * 0.084, 0.05, 0.004]
    }), 0xd9a441, 5)
    b.kind = F.hide
    sheet(b, 10, 2, (u, v) => {
      const a = PI + u * PI
      return [cos(a) * (0.05 + 0.006 * v), 0.01 + 0.012 * v, -0.045 + sin(a) * (0.052 + 0.012 * v), 0.9]
    }, colour)
  })

// ---- For the apothecary: a round box of thin wood, open towards +z, with
// nothing in it. The lid hangs back on a thread.
export const pillBox = () =>
  made((b) => {
    b.kind = F.oak
    const R = 0.052, D = 0.05
    sheet(b, 32, 2, (u, v) => [R * sin(u * tau), R * cos(u * tau), -D / 2 + v * D, 0.95 + 0.08 * sin(u * 40)], 0xd3a766, { wrap: true })
    sheet(b, 32, 2, (u, v) => [(R - 0.003) * sin(u * tau), (R - 0.003) * cos(u * tau), -D / 2 + v * D, 0.5 + 0.35 * v], 0xb98b50, { wrap: true, reverse: true })
    b.cyl(0, 0, -D / 2 + 0.002, R - 0.001, R - 0.001, 0.003, 0x9a7140, 32, [PI / 2, 0, 0])
    sheet(b, 32, 1, (u, v) => [(R - 0.003 * v) * sin(u * tau), (R - 0.003 * v) * cos(u * tau), D / 2, 1.1], 0xe0b878, { wrap: true })
    b.kind = F.paper
    sheet(b, 12, 2, (u, v) => {
      const a = (u - 0.5) * 1.7 + PI * 0.5
      return [(R + 0.001) * sin(a), (R + 0.001) * cos(a), (v - 0.5) * 0.034, 1]
    }, 0xf2e6c8)
    b.kind = F.twine
    b.rod([0.02, -R, -0.01], [0.032, -R - 0.05, -0.012], 0.0012, 0xb79055, 5)
    b.kind = F.oak
    b.local(0.036, -R - 0.09, -0.014, 0.5, () => {
      b.cyl(0, 0, 0, 0.055, 0.055, 0.014, 0xcf9f5c, 30, [PI / 2, 0, 0])
      b.cyl(0, 0, 0.008, 0.045, 0.045, 0.002, 0xe2bd80, 30, [PI / 2, 0, 0])
    })
  })

// ---- For the prisoner: a box with a slot in the lid and a lock on the front
// (+z).
export const almsBox = () =>
  made((b) => {
    const W = 0.16, H = 0.105, D = 0.11, iron = 0x4a443e
    b.kind = F.oak
    b.box(0, 0, 0, W, H, D, 0x8a6238)
    for (const y of [-H / 2 + 0.006, H / 2 + 0.006]) b.box(0, y, 0, W + 0.012, 0.013, D + 0.012, 0x7a5530)
    b.box(0, H / 2 + 0.0135, 0, 0.052, 0.002, 0.008, 0x120c08)
    b.kind = F.metal
    for (const s of [-1, 1]) {
      b.box(s * W * 0.33, 0, D / 2 + 0.002, 0.017, H + 0.02, 0.004, iron)
      b.box(s * W * 0.33, H / 2 + 0.0135, 0, 0.017, 0.003, D + 0.012, iron)
      for (const y of [-0.035, 0, 0.035]) b.oval(s * W * 0.33, y, D / 2 + 0.005, 0.006, 0.006, 0.004, 0x6a635a)
    }
    // Hasp, staple and a hanging lock.
    b.box(0, 0.028, D / 2 + 0.004, 0.02, 0.055, 0.004, iron)
    b.rod([-0.011, 0.006, D / 2 + 0.013], [-0.011, -0.012, D / 2 + 0.013], 0.0026, 0x6a635a, 8)
    b.rod([0.011, 0.006, D / 2 + 0.013], [0.011, -0.012, D / 2 + 0.013], 0.0026, 0x6a635a, 8)
    b.rod([-0.011, 0.007, D / 2 + 0.013], [0.011, 0.007, D / 2 + 0.013], 0.0026, 0x6a635a, 8)
    b.box(0, -0.026, D / 2 + 0.013, 0.036, 0.032, 0.013, 0x575048)
    b.oval(0, -0.026, D / 2 + 0.02, 0.006, 0.009, 0.002, 0x0c0a08)
  })

// ---- For the soldier: a long scar, with the marks of the stitches. It lies
// along y and stands up a little in z.
export const scar = () =>
  grown((k) => {
    const path = [[0.006, -0.078, 0], [-0.003, -0.045, 0.0008], [0.004, -0.01, 0.001], [-0.004, 0.03, 0.0008], [0.005, 0.07, 0]]
    rod(k, path, [0.0012, 0.0034, 0.0042, 0.0036, 0.0012], 8, 26, (u, v) => mix(0xd98a7e, 0xb4524c, lumps(v * 30, u * 4, 1)), { nap: 'slime', flat: 0.5, up: [0, 0, 1] })
    for (let i = 0; i < 9; i++) {
      const y = -0.062 + i * 0.0158
      rod(k, [[-0.013, y + 0.002, -0.001], [0, y, 0.0016], [0.013, y - 0.001, -0.001]], 0.0011, 5, 6, 0xc27468, { nap: 'slime' })
    }
  })

// ---- For the sexton: a wooden spade shod with iron, standing in y with its
// edge at 0, and a skull that faces +z with its middle at the origin.
export const spade = () =>
  made((b) => {
    b.kind = F.oak
    b.rod([0, 0.24, 0], [0, 0.94, 0], 0.0165, 0xa87842, 12, 0.0145)
    b.rod([-0.062, 0.95, 0], [0.062, 0.95, 0], 0.0165, 0xb58750, 12)
    sheet(b, 12, 8, (u, v) => [(u - 0.5) * (0.17 - 0.015 * v), 0.05 + v * 0.23, 0.012 * cos((u - 0.5) * 2.4) * (0.4 + v), 0.95 - 0.1 * abs(u - 0.5)], 0x96683a)
    sheet(b, 12, 8, (u, v) => [(u - 0.5) * (0.17 - 0.015 * v), 0.05 + v * 0.23, -0.012 * cos((u - 0.5) * 2.4) * (0.4 + v), 0.8], 0x8a5f34, { reverse: true })
    b.kind = F.metal
    for (const s of [-1, 1]) sheet(b, 14, 4, (u, v) => {
      const x = (u - 0.5) * 0.182, y = v * (0.05 + 0.075 * abs(2 * u - 1) ** 3)
      return [x, y - 0.022 * cos((u - 0.5) * PI) * (1 - v) + 0.01, s * (0.003 + 0.012 * v), 0.9]
    }, 0x5f5a55, { reverse: s < 0 })
    b.kind = F.plain
    for (let i = 0; i < 16; i++) b.ball(0.07 * sin(i * 9.1), 0.03 + 0.09 * abs(sin(i * 4.7)), 0.014, 0.02 + 0.014 * abs(sin(i)), 0.016, 0.009, 0x46341f)
  })
export const skull = () =>
  grown((k) => {
    const bone = (p) => {
      const stain = lumps(p[0] * 38 + 3, p[1] * 38, p[2] * 38), fine = lumps(p[0] * 220, p[1] * 220, p[2] * 220)
      return mix(mix(0xd9c79c, 0x9a7a48, ease(0.4, 0.85, stain)), 0x4e3a22, 0.55 * ease(0.62, 0.9, stain) + 0.22 * ease(0.6, 0.9, fine))
    }
    const paint = (u, v, p) => [bone(p), 'horn']
    // The vault: long, wider at the back, with the brow drawn in.
    surf(k, (u, v) => {
      const a = v * PI, h = u * tau
      const y = cos(a), s = sin(a), x = s * sin(h), z = s * cos(h)
      const back = ease(0.2, -0.9, z), low = ease(0, -1, y)
      return [
        x * (0.058 + 0.0135 * back) * (1 - 0.18 * low) * (1 - 0.1 * ease(0.2, 1, z) * ease(0.4, -0.3, y)),
        0.03 + y * (0.066 - 0.018 * low) + 0.004 * z,
        -0.012 + z * (z > 0 ? 0.082 : 0.09) * (1 - 0.1 * low),
      ]
    }, 40, 26, paint)
    // Brow, cheekbones, the bridge and the upper jaw.
    rod(k, [[-0.046, 0.022, 0.044], [-0.026, 0.0285, 0.066], [-0.006, 0.024, 0.0715], [0.006, 0.024, 0.0715], [0.026, 0.0285, 0.066], [0.046, 0.022, 0.044]], [0.006, 0.0085, 0.0075, 0.0085, 0.006], 10, 26, paint, { nap: 'horn' })
    for (const d of [-1, 1]) {
      rod(k, [[d * 0.0475, 0.02, 0.042], [d * 0.0525, 0.002, 0.044], [d * 0.044, -0.017, 0.0535], [d * 0.026, -0.0225, 0.0615]], [0.0058, 0.0072, 0.0095, 0.007], 10, 18, paint, { nap: 'horn' })
      rod(k, [[d * 0.0525, -0.006, 0.042], [d * 0.0635, -0.009, 0.012], [d * 0.062, -0.006, -0.02]], [0.0052, 0.0035, 0.0045], 8, 14, paint, { nap: 'horn' })
      // The sockets: a dark bowl behind a rim of bone.
      ball(k, [d * 0.0245, 0.0035, 0.056], [0.0185, 0.0165, 0.0125], 22, 16, (u, v, p) => mix(0x140d08, 0x4a3520, 0.35 * lumps(p[0] * 90, p[1] * 90, 2)), { nap: 'bare', rot: [0, d * 0.32, d * -0.12] })
      rod(k, Array.from({ length: 13 }, (_, i) => {
        const a = (i / 12) * tau
        return [d * 0.0245 + cos(a) * 0.0188, 0.0035 + sin(a) * 0.0168, 0.0635 - 0.006 * abs(cos(a)) - (d * cos(a) > 0 ? 0.007 * abs(cos(a)) : 0)]
      }), 0.0036, 8, 30, paint, { nap: 'horn' })
      rod(k, [[d * 0.0042, 0.02, 0.0705], [d * 0.0058, 0.008, 0.074], [d * 0.0105, -0.012, 0.069]], [0.004, 0.0035, 0.004], 8, 12, paint, { nap: 'horn' })
      // The hole where the nose was, in two halves.
      ball(k, [d * 0.0042, -0.0085, 0.0672], [0.0052, 0.0115, 0.0058], 12, 10, 0x150d08, { nap: 'bare', rot: [0, 0, d * 0.22] })
    }
    surf(k, (u, v) => {
      const a = (u - 0.5) * 2.7, r = 0.0315 - 0.002 * v
      return [sin(a) * r, -0.019 - 0.021 * v, 0.034 + cos(a) * (0.036 - 0.002 * abs(v - 0.4)), ]
    }, 26, 6, paint, { closed: false, turn: false })
    ball(k, [0, -0.026, 0.036], [0.03, 0.013, 0.031], 20, 12, paint, { nap: 'horn' })
    // Teeth, with two gone.
    for (let i = 0; i < 12; i++) {
      if (i === 3 || i === 8) continue
      const a = (i - 5.5) * 0.205
      ball(k, [sin(a) * 0.0305, -0.0425, 0.0345 + cos(a) * 0.0345], [0.0032, 0.0068, 0.003], 8, 8, mix(0xe6d9b0, 0x9a7c48, ((i * 37) % 11) / 14), { nap: 'eye', rot: [0, a, 0] })
    }
    // Earth still in it.
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4
      ball(k, [0.045 * sin(a), 0.055 + 0.03 * cos(i * 1.7), -0.03 + 0.05 * cos(a)], [0.01, 0.0045, 0.009], 8, 6, 0x3e2d1b, { nap: 'wart' })
    }
  }, 6)
// Crumbs of earth that come away and fall.
export const crumbs = (n = 7) => Array.from({ length: n }, (_, i) => made((b) => ((b.kind = F.plain), b.oval(0, 0, 0, 0.008 + 0.004 * (i % 3), 0.006, 0.007, 0x46341f))))

// ---- For the girl: a late rose that has not opened, on its stem, with the
// hole where a grub went in and the grub looking out. It grows up y; the hole
// is on +z.
export const rosebud = () =>
  grown((k) => {
    rod(k, [[0.004, -0.115, 0], [-0.003, -0.07, 0.002], [0.002, -0.03, 0], [0, 0, 0]], [0.0021, 0.0019, 0.0017, 0.0022], 7, 14, (u, v) => mix(0x4f6a2a, 0x7a4a2e, 0.5 * lumps(v * 12, u, 1)), { nap: 'horn' })
    for (const [y, a] of [[-0.09, 0.6], [-0.062, 3.4], [-0.04, 1.8]]) rod(k, [[cos(a) * 0.0015, y, sin(a) * 0.0015], [cos(a) * 0.0065, y - 0.002, sin(a) * 0.0065]], [0.0012, 0.0002], 5, 3, 0x8a4a38, { nap: 'horn' })
    ball(k, [0, 0.004, 0], [0.0068, 0.0078, 0.0068], 16, 12, 0x5c7a30, { nap: 'horn' })
    // Petals folded over one another, each starting a third of the way round.
    for (let i = 0; i < 6; i++) {
      const from = i * 2.2, r = 0.0125 - i * 0.0011, tall = 0.04 + 0.0014 * i
      surf(k, (u, v) => {
        const a = from + (u - 0.5) * (3.5 - 0.7 * v), round = r * (0.52 + 0.75 * sin(PI * clamp(0.1 + v * 0.72)) - 0.42 * v * v) + 0.0009 * u
        const lip = i < 3 ? 0.0032 * ease(0.8, 1, v) * (1 - abs(2 * u - 1)) : 0
        return [cos(a) * (round + lip), 0.008 + tall * v * (1 - 0.1 * (2 * u - 1) ** 2), sin(a) * (round + lip)]
      }, 18, 14, (u, v) => mix(mix(0xc8456a, 0xe9a0b2, ease(0.25, 1, v)), 0xf0c4cc, 0.35 * ease(0.8, 1, v) + 0.2 * abs(2 * u - 1)), { closed: false, nap: 'horn' })
    }
    for (let i = 0; i < 5; i++) {
      const a = i * 1.2566 + 0.3
      leaf(k, [cos(a) * 0.006, 0.008, sin(a) * 0.006], [cos(a) * 0.0165, 0.033 - 0.012 * (i % 2), sin(a) * 0.0165], 0.0075, 0x5a7a34, { cup: 0.3, n: 8, m: 4, rise: 0.1 })
    }
    // The hole, brown at the rim, and what made it.
    ball(k, [0.0005, 0.026, 0.0131], [0.0042, 0.0046, 0.0022], 14, 10, 0x1c0f0c, { nap: 'bare' })
    rod(k, Array.from({ length: 11 }, (_, i) => [0.0005 + cos((i / 10) * tau) * 0.0045, 0.026 + sin((i / 10) * tau) * 0.005, 0.0138]), 0.0009, 6, 22, (u, v) => mix(0x7a4a2a, 0x4a2a1a, lumps(v * 14, 1, 1)), { nap: 'horn' })
    rod(k, [[0.0005, 0.0255, 0.0115], [0.0008, 0.0268, 0.0158], [0.0022, 0.0298, 0.0186]], [0.0018, 0.0021, 0.0017], 9, 14, (u, v) => mix(0xa8c266, 0x7d9a3e, sin(v * 44) * 0.5 + 0.5), { nap: 'slime' })
    ball(k, [0.0026, 0.0306, 0.0192], [0.0017, 0.0016, 0.0016], 10, 8, 0x4a3018, { nap: 'eye' })
    for (const [d, y] of [[1, -0.05], [-1, -0.078]])
      for (const [x, z, s] of [[0.034, 0.004, 1], [0.022, 0.014, 0.75], [0.02, -0.012, 0.75]])
        leaf(k, [d * 0.002, y, 0], [d * x, y + 0.014, z], 0.017 * s, 0x456a2c, { cup: 0.16, n: 9, m: 6, vein: 0x8aa050 })
  }, 4)

// ---- For the merchant: broth in a pewter bowl, a spoon and its steam.
export const bowl = () =>
  made((b) => {
    b.kind = F.metal
    rings(b, 32, [[-0.034, 0.002], [-0.034, 0.034], [-0.03, 0.038], [-0.02, 0.056], [0.004, 0.069], [0.017, 0.074], [0.018, 0.092], [0.021, 0.093], [0.0205, 0.073]], 0xa9a69c)
    rings(b, 32, [[0.0205, 0.073], [0.004, 0.066], [-0.012, 0.055]], 0x8b8880)
    b.kind = F.glaze
    b.cyl(0, 0.005, 0, 0.0665, 0.0665, 0.002, 0x9a6a2c, 30)
    b.kind = F.plain
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, r = 0.014 + 0.04 * ((i * 0.37) % 1)
      b.oval(cos(a) * r, 0.0068, sin(a) * r, 0.013, 0.004, 0.008, i % 3 ? 0x6f8a34 : 0xd8a85a, [0, a, 0])
    }
  })
// The spoon lies along -z from its bowl, which is at the origin.
export const spoon = () =>
  made((b) => {
    b.kind = F.metal
    sheet(b, 14, 8, (u, v) => {
      const a = u * tau, r = v
      return [cos(a) * r * 0.017, -0.009 * (1 - r * r), sin(a) * r * 0.025, 0.7 + 0.4 * r]
    }, 0xb4b0a6, { wrap: true })
    b.kind = F.glaze
    b.oval(0, -0.0018, 0, 0.03, 0.003, 0.044, 0x9a6a2c)
    b.kind = F.metal
    sweep(b, [[0, -0.001, -0.023, 0.0038], [0, 0.004, -0.05, 0.003], [0, 0.008, -0.09, 0.003], [0, 0.007, -0.125, 0.0032], [0, 0.006, -0.135, 0.005], [0, 0.006, -0.142, 0.002]], 0xa8a49a, 7)
  })
let puff = null
export function steam(n = 6) {
  if (!puff) {
    const s = 64, d = new Uint8Array(s * s * 4)
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
      const r = Math.hypot(x - 31.5, y - 31.5) / 31.5
      d.set([255, 255, 255, 255 * max(0, 1 - r) ** 1.7 * (0.55 + 0.6 * lumps(x / 9, y / 9, 3))], (y * s + x) * 4)
    }
    puff = new T.DataTexture(d, s, s)
    puff.magFilter = puff.minFilter = T.LinearFilter
    puff.needsUpdate = true
  }
  const g = new T.Group()
  g.puffs = Array.from({ length: n }, (_, i) => {
    const m = own(new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshLambertMaterial({ map: puff, transparent: true, depthWrite: false, opacity: 0, side: T.DoubleSide })))
    m.userData.from = i / n
    g.add(m)
    return m
  })
  return g
}
// Steam off (x, y, z), leaning the way it is blown, turned to face `eye`,
// which is in the same frame.
export function rise(g, t, eye, { blow = 0, away = [0, 0, 1], strength = 0.3 } = {}) {
  for (const m of g.puffs) {
    const k = (t * 0.42 + m.userData.from) % 1, i = m.userData.from * 40
    m.position.set(0.018 * sin(i) * (1 - k) + 0.016 * sin(k * 5 + i) * k + away[0] * blow * k * k * 0.3, 0.008 + 0.2 * k * (1 - 0.45 * blow), 0.018 * cos(i) * (1 - k) + away[2] * blow * k * k * 0.3)
    m.scale.setScalar(0.035 + 0.1 * k)
    m.lookAt(eye)
    m.material.opacity = strength * ease(0, 0.2, k) * (1 - k) ** 1.4
  }
}

// ---- For the lawyer: a bond on parchment with its seal, in x and y, facing
// +z. The top edge is cut in waves to match its fellow.
export function bond() {
  const w = 0.31, h = 0.235, g = new T.Group()
  g.add(leafOf(sheetOf('bond', w, h, (c, W, H, r) => {
    c.fillStyle = 'rgba(150,104,48,.12)'
    c.fillRect(0, 0, W, H)
    script(c, r, W * 0.16, H * 0.125, W * 0.76, 1, H * 0.062)
    words(c, 'T', W * 0.1, H * 0.19, H * 0.21, { style: 'bold' })
    script(c, r, W * 0.075, H * 0.235, W * 0.85, 9, H * 0.036, { gap: 1.62 })
    words(c, 'to be paid by the xxv day of December next', W * 0.5, H * 0.808, H * 0.047, { style: 'italic' })
    script(c, r, W * 0.09, H * 0.9, W * 0.2, 1, H * 0.06)
    script(c, r, W * 0.62, H * 0.9, W * 0.25, 1, H * 0.06)
  }, { tone: '#e6d3a4' }), w, h, { curl: 0.026, sag: 0.05 }))
  g.add(made((b) => {
    b.kind = F.paper
    b.box(0.01, -h / 2 - 0.02, 0.012, 0.014, 0.07, 0.0012, 0xd8c08c)
    b.kind = F.glaze
    b.local(0.01, -h / 2 - 0.055, 0.013, 0, () => {
      b.cyl(0, 0, 0, 0.0215, 0.024, 0.009, 0x8a1f17, 18, [PI / 2, 0, 0])
      b.cyl(0, 0, 0.005, 0.015, 0.0155, 0.003, 0xa32a1e, 18, [PI / 2, 0, 0])
      b.box(0, 0.001, 0.0072, 0.013, 0.0032, 0.0014, 0x74160f)
      b.box(0, 0.001, 0.0072, 0.0032, 0.014, 0.0014, 0x74160f)
    })
  }))
  return g
}

// ---- For the ballad seller: a ballad of the fish, in x and y, facing +z,
// and the rest of the bundle for the other arm.
export function balladOfAFish() {
  const w = 0.225, h = 0.3
  return leafOf(sheetOf('fish-ballad', w, h, (c, W, H, r) => {
    c.strokeStyle = ink
    c.lineWidth = 3
    c.strokeRect(W * 0.035, H * 0.025, W * 0.93, H * 0.95)
    words(c, 'A strange Ballad', W / 2, H * 0.085, H * 0.056)
    words(c, 'of a FISH', W / 2, H * 0.143, H * 0.056)
    words(c, 'that sang upon the coast', W / 2, H * 0.183, H * 0.031, { style: 'italic' })
    // The woodcut: a great fish on its tail in the waves, with its mouth
    // open, a ship behind it and five hats on the shore.
    const x0 = W * 0.09, y0 = H * 0.205, X = W * 0.82, Y = H * 0.335
    c.lineWidth = 4
    c.strokeRect(x0, y0, X, Y)
    c.save()
    c.beginPath()
    c.rect(x0, y0, X, Y)
    c.clip()
    c.lineWidth = 2
    for (let i = 0; i < 11; i++) {
      const y = y0 + Y * (0.05 + i * 0.045)
      c.beginPath()
      c.moveTo(x0 + X * r() * 0.3, y)
      c.lineTo(x0 + X * (0.5 + 0.5 * r()), y)
      c.stroke()
    }
    const P = (x, y) => [x0 + X * x, y0 + Y * y]
    const path = (d, close) => {
      c.beginPath()
      d.forEach(([x, y, a, b], i) => (i ? c.quadraticCurveTo(...P(a, b), ...P(x, y)) : c.moveTo(...P(x, y))))
      if (close) c.closePath()
    }
    c.lineWidth = 5
    c.fillStyle = '#efe3c4'
    path([[0.42, 0.13], [0.7, 0.24, 0.62, 0.03], [0.66, 0.31, 0.7, 0.29], [0.57, 0.3, 0.6, 0.33], [0.68, 0.4, 0.62, 0.38], [0.63, 0.8, 0.7, 0.62], [0.8, 0.95, 0.68, 0.9], [0.36, 0.95, 0.6, 1.02], [0.32, 0.5, 0.42, 0.76], [0.42, 0.13, 0.25, 0.22]], true)
    c.fill()
    c.stroke()
    c.beginPath()
    c.ellipse(...P(0.52, 0.19), X * 0.022, X * 0.024, 0, 0, 7)
    c.fillStyle = ink
    c.fill()
    c.lineWidth = 2.5
    for (let j = 0; j < 8; j++) for (let i = 0; i < 6; i++) {
      const y = 0.4 + j * 0.062, x = 0.37 + i * 0.052 + (j % 2) * 0.026 + j * 0.006
      if (x > 0.63) continue
      c.beginPath()
      c.arc(...P(x, y), X * 0.024, 0.2, 2.9)
      c.stroke()
    }
    c.lineWidth = 4
    path([[0.34, 0.44], [0.2, 0.34, 0.24, 0.44], [0.34, 0.3, 0.28, 0.24]], true)
    c.fill()
    c.stroke()
    c.lineWidth = 3
    for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) {
      c.beginPath()
      c.arc(...P(i * 0.13 + (j % 2) * 0.065, 0.86 + j * 0.05), X * 0.066, Math.PI, 0)
      c.stroke()
    }
    // What it is singing.
    for (const [x, y] of [[0.75, 0.2], [0.82, 0.29], [0.88, 0.16]]) {
      c.beginPath()
      c.ellipse(...P(x, y + 0.05), X * 0.016, X * 0.012, -0.4, 0, 7)
      c.fillStyle = ink
      c.fill()
      c.fillRect(...P(x + 0.012, y - 0.05), 3.5, Y * 0.1)
    }
    for (let i = 0; i < 5; i++) {
      const x = 0.045 + i * 0.052
      c.fillRect(...P(x, 0.62), X * 0.04, Y * 0.045)
      c.fillRect(...P(x - 0.008, 0.66), X * 0.056, Y * 0.015)
      c.beginPath()
      c.ellipse(...P(x + 0.02, 0.71), X * 0.014, Y * 0.034, 0, 0, 7)
      c.stroke()
    }
    c.restore()
    for (const x of [0.09, 0.53]) type(c, r, W * x, H * 0.585, W * 0.39, 17, H * 0.0148, { verse: true })
  }), w, h, { curl: 0.014, sag: 0.018 })
}
export const bundle = () =>
  made((b) => {
    b.kind = F.paper
    for (let i = 0; i < 9; i++) sheet(b, 8, 4, (u, v) => {
      const a = (u - 0.5) * 2.2
      return [sin(a) * (0.075 + i * 0.0016), (v - 0.5) * 0.3 + 0.003 * sin(i * 5), cos(a) * (0.05 + i * 0.0017) - 0.05, 0.86 + 0.1 * ((i * 7) % 3) / 2]
    }, 0xeadcba)
  })

// ---- For the butcher: a long knife that has been used, held along y.
export const knife = () =>
  made((b) => {
    b.kind = F.oak
    b.lathe(0, 0, 0, [[-0.055, 0.002], [-0.054, 0.013], [-0.02, 0.011], [0.03, 0.012], [0.05, 0.0135], [0.052, 0.002]], 0x5a3a22, 12, 0.7)
    b.kind = F.metal
    const edge = (v) => 0.044 * (1 - ease(0.72, 1, v)) + 0.004
    for (const s of [-1, 1]) sheet(b, 4, 16, (u, v) => {
      const wet = ease(0.25, 0.5, lumps(u * 3 + 2, v * 7, 2)) * ease(0.1, 0.5, v)
      return [s * 0.0014 * (1 - u), 0.05 + v * 0.2, -0.012 + u * edge(v), 1 - 0.55 * wet]
    }, 0xc3bcb0, { reverse: s < 0 })
    b.kind = F.glaze
    for (let i = 0; i < 9; i++) b.oval(0.0016 * (i % 2 ? 1 : -1), 0.11 + 0.014 * i, 0.012 + 0.009 * sin(i * 3), 0.0016, 0.022 + 0.01 * sin(i), 0.014, 0x7a1410)
  })
// What is on that hand.
export const blood = () =>
  grown((k) => {
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4
      ball(k, [0.018 * cos(a), -0.05 - 0.05 * ((i * 0.618) % 1), 0.022 * sin(a)], [0.007 + 0.004 * sin(i), 0.011, 0.006], 8, 6, i % 3 ? 0x7d1512 : 0x5c0e0c, { nap: 'slime' })
    }
  })

// ---- For the glover: a kid glove, half turned. The cuff and palm are inside
// out over the thumb and the fingers are still to come. It stands up y.
export const kidGlove = () =>
  grown((k) => {
    const right = (p) => mix(0xe9dcc0, 0xd2bd94, lumps(p[0] * 60, p[1] * 60, p[2] * 60))
    const wrong = (p) => mix(0xc9a878, 0xb08c5c, lumps(p[0] * 90, p[1] * 90, p[2] * 90))
    // The part that has been turned: rough side out, rolled back on itself.
    surf(k, (u, v) => {
      const a = u * tau, w = 0.034 + 0.008 * v + 0.0015 * sin(a * 5 + v * 6), roll = 0.006 * ease(0.86, 1, v)
      return [cos(a) * (w + roll), 0.075 - 0.105 * v, sin(a) * (w * 0.6 + roll)]
    }, 34, 18, (u, v, p) => [wrong(p), 'wart'])
    // The fold where the good side comes over.
    rod(k, Array.from({ length: 21 }, (_, i) => {
      const a = (i / 20) * tau
      return [cos(a) * 0.034, 0.077 + 0.002 * sin(a * 3), sin(a) * 0.0215]
    }), 0.0045, 8, 40, (u, v, p) => [right(p), 'horn'])
    // Four fingers, empty, falling over a little at the ends.
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 0.0165, tall = [0.066, 0.078, 0.073, 0.054][i], fall = [0.012, 0.02, 0.004, 0.022][i]
      rod(k, [[x, 0.074, 0], [x * 1.12, 0.074 + tall * 0.45, 0.001 + 0.2 * fall], [x * 1.22, 0.074 + tall * 0.85, 0.7 * fall], [x * 1.26, 0.074 + tall * 0.93, fall * 1.3]], [0.0085, 0.0082, 0.0078, 0.0062], 12, 18, (u, v, p) => [right(p), 'horn'], { nap: 'horn', flat: 0.62, up: [0, 0, 1] })
      // The seam down each, as neat as a pen line.
      for (let s = 0; s < 9; s++) {
        const v = s / 9
        ball(k, [x * (1 + 0.22 * v) + 0.0082, 0.079 + tall * 0.84 * v, 0.0004 + 0.7 * fall * v], [0.0008, 0.0022, 0.0008], 5, 4, 0x6a4a2c, { nap: 'horn' })
      }
    }
    // The seams on the turned side, just as neat.
    for (const x of [-0.0175, 0, 0.0175]) for (let s = 0; s < 12; s++)
      ball(k, [x * 1.08, 0.068 - s * 0.0072, 0.0213 + 0.0004 * s - abs(x) * 0.12], [0.0009, 0.0024, 0.0009], 5, 4, 0x5c3c20, { nap: 'horn' })
  }, 3)
