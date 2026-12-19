// Two standing portraits for the gallery, in metres. Every fold, finger,
// lock and jewel is fixed in the model. See Likenesses.md for the sources.
import * as T from 'three'
import { Batch, group, tau, vec, tint } from '../players/geometry.js'
import { rings, sheet, sweep } from '../players/sculpt.js'
import { makeTraits, lockMaterial } from '../players/likeness.js'
import { portrait } from '../players/portrait.js'
import { random } from '../players/random.js'
import { atelier } from './textiles.js'

const { sin, cos, PI, abs, pow, max, exp } = Math
const { lerp } = T.MathUtils
const gold = 0xd99c3c,
  light = 0xffda7a,
  onyx = 0x2b2032,
  ruby = 0xb31b30,
  pearl = 0xfff4db
const ivory = 0xf7ecd8,
  shade = 0xd8cbad,
  black = 0x21212c,
  velvet = 0x731837,
  azure = 0x28558b
const vs = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n, i))
const sides = [-1, 1]
const stitch = (b, n, point, r, col, steps = 4) =>
  sweep(
    b,
    vs(n, (t, i) => [...point(t, i).slice(0, 3), r]),
    col,
    steps,
  )
const cloth = { material: 'silk' }
const material = (options) =>
  new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, ...options })

// Two bolts of figured silk. Small diamond settings alternate with florets
// on Elizabeth's, and blackwork is picked out in steel grey on Essex's.
function silk(royal) {
  if (typeof document === 'undefined') return null
  const { c, oval, path, line, at, finish } = atelier(180, 180, 1.5)
  const thread = royal ? '#ae813d' : '#7b7174',
    highlight = royal ? '#fff8dc' : '#b7a589'
  c.fillStyle = royal ? '#fdf4e6' : '#252431'
  c.fillRect(0, 0, 180, 180)
  for (const x of [0, 90, 180])
    for (const y of [0, 90, 180]) {
      at(x, y, 0, 1, () => {
        const cross = (x + y) % 180 === 0
        for (let i = 0; i < 4; i++)
          at(0, 0, (i * PI) / 2, 1, () => {
            if (cross) {
              line('M7 7L83 83', thread, 4)
              line('M8 8L82 82', highlight, 1.5)
              for (let j = 18; j < 85; j += 9) oval(j, j, 1.9, 1.9, thread)
            }
            line('M-5 0Q-11 27-22 18Q-27 10-15 13Q-23 11-18 17Q-11 18-13 6', thread, 1.4)
            path('M0 11Q-13 26 0 39Q12 26 0 11', royal ? '#e2ceb0' : '#423942', thread)
            line('M0 18V35', highlight, 1.2)
            oval(0, 43, 2, 3, highlight, thread)
          })
        at(0, 0, cross ? PI / 4 : 0, 1, () => {
          path('M-10-10H10V10H-10Z', thread, highlight)
          path('M-7-7H7V7H-7Z', cross ? '#341d2e' : '#902132', highlight, 1.2)
          path('M-6-6L2-5L-5 0Z', royal ? '#cfaa95' : '#958075')
          for (const side of sides) oval(13 * side, 0, 3, 3, highlight, thread, 1)
        })
      })
    }
  const map = finish()
  map.wrapS = map.wrapT = T.RepeatWrapping
  return map
}

// Use the same face sculptor as the townsfolk. Only its unrigged geometry
// goes into the scene, in the original resting shape.
function face(root, royal, skin, hair) {
  const traits = makeTraits(
    royal
      ? {
          seed: 1533,
          age: 60,
          female: true,
          hairStyle: 'curl',
          beard: 'clean',
          skin,
          hair,
          iris: '#362724',
          faceWidth: -0.41,
          length: 0.54,
          jaw: -0.54,
          chin: 0.44,
          nose: -0.44,
          bridge: 0.82,
          brow: 0.71,
          cheeks: 0.25,
          eyes: 0.04,
          tilt: 0.16,
          mouth: -0.34,
          weather: -0.67,
        }
      : {
          seed: 1565,
          age: 27,
          beard: 'clean',
          hairStyle: 'curl',
          hair,
          skin,
          iris: '#473124',
          faceWidth: -0.55,
          length: 0.8,
          jaw: -0.12,
          chin: 0.49,
          cheeks: 0.25,
          nose: -0.35,
          bridge: 0.39,
          brow: 0.32,
          eyes: -0.03,
          tilt: 0.24,
          lids: 0.1,
          weather: -0.53,
          mouth: -0.24,
        },
  )
  Object.assign(traits, {
    grey: 0,
    hair,
    freckles: royal ? 0 : 4,
    rest: royal ? -0.001 : 0.002,
    eyeWidth: royal ? 0.034 : 0.035,
    lid: royal ? 0.79 : 0.87,
    hairline: 1,
    locks: -0.64,
  })
  const head = new T.Group()
  head.scale.set(0.517, 0.542, 0.525)
  head.position.set(0, royal ? 1.461 : 1.586, royal ? 0.015 : 0.057)
  head.rotation.x = royal ? -0.055 : 0.064
  const mats = { base: material({ roughness: 0.73 }) }
  portrait(
    head,
    mats,
    traits,
    { bare: !royal, veil: royal, collar: 'ruff', cut: 0, hairMat: lockMaterial(mats, false) },
    true,
  )
  head.updateMatrixWorld(true)
  head.traverse((o) => {
    if (!o.isMesh) return
    if (o.material === mats.complexion) {
      const { position: p, color, uv } = o.geometry.attributes
      for (let i = 0; i < p.count; i++) {
        // A little carmine at the lip and cheek. The irises look slightly
        // up or down to meet across the difference in the sitters' heights.
        if (uv.getX(i) > 4) uv.setY(i, uv.getY(i) + (royal ? -0.113 : 0.106))
        if (!royal || p.getZ(i) < 0.078) continue
        const x = abs(p.getX(i)),
          y = p.getY(i)
        const blush = 0.16 * exp(-(((x - 0.094) / 0.033) ** 2 + ((y - 0.071) / 0.025) ** 2))
        const lip = 0.63 * exp(-((x / 0.047) ** 6 + ((y - (0.015 - 0.154 * traits.faceLength)) / 0.009) ** 4))
        color.setY(i, color.getY(i) * (1 - lip - blush))
        color.setZ(i, color.getZ(i) * (1 - lip * 0.58 - blush * 0.6))
      }
    }
    const geometry = o.geometry.applyMatrix4(o.matrixWorld)
    for (const a of Object.values(geometry.attributes)) a.setUsage(T.StaticDrawUsage)
    const carved = new T.Mesh(geometry, o.material)
    carved.castShadow = carved.receiveShadow = true
    root.add(carved)
  })
  mats.base.dispose()
}

// Orient a local pattern with its length along +Y.
function along(batch, a, z, fn) {
  const start = vec(...a),
    axis = vec(...z).sub(start)
  const length = axis.length()
  const q = new T.Quaternion().setFromUnitVectors(vec(0, 1, 0), axis.normalize())
  const saved = batch.frame
  batch.frame = saved.clone().multiply(new T.Matrix4().makeRotationFromQuaternion(q).setPosition(start))
  fn(length)
  batch.frame = saved
}
function gem(b, x, y, z, r, stone = ruby) {
  b.ball(x, y, z, r * 2.51, r * 2.94, r * 1.3, gold, null, 12)
  b.oval(x, y, z + r * 0.51, r * 1.94, r * 2.58, r * 1.37, stone)
  b.oval(x - r * 0.273, y + r * 0.45, z + r * 0.995, 0.38 * r, 0.45 * r, 0.24 * r, pearl)
}
const bead = (b, x, y, z, d) => b.ball(x, y, z, d, d * 1.04, d, pearl, null, d > 0.016 ? 9 : 6)
function rose(b, x, y, z) {
  for (let i = 0; i < 18; i++) {
    const a = 2.39996 * i,
      r = 0.005 + 0.00156 * i
    b.ball(
      x + sin(a) * r,
      y + cos(a) * r,
      z + 0.024 - r * 0.62,
      0.028,
      0.021,
      0.02,
      i < 5 ? 0xb44b59 : i < 12 ? 0xde7282 : 0xf4aaa2,
      [0, 0, -a],
    )
  }
  bead(b, x, y, z + 0.029, 0.009)
}

// The two banks of curls rise on either side of a dip at the centre.
// Twist each front lock about a tapered core, with the ends folded in.
function headdress(b, jewels) {
  const roll = random(1560)
  for (const d of sides) {
    b.ball(0.049 * d, 1.621, 0.022, 0.127, 0.13, 0.157, 0x89371f, [0, 0, -d * 0.37], 24)
    b.ball(d * 0.085, 1.574, 0.026, 0.058, 0.132, 0.081, 0x9a4021, [0, 0, d * 0.46], 16)
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 12; i++) {
        const a = (i + 0.28 * j + 0.35) * 0.14
        const r = 0.012 + roll() * 0.006
        const x = d * (0.09 + 0.013 * j) * sin(a)
        const y = 1.552 + (0.101 + j * 0.016) * cos(a) - 0.035 * exp(-9 * a * a)
        const z = 0.057 + 0.055 * cos(a) - j * 0.009
        const tone = tint(0xa2421a, 0.73 + roll() * 0.63)
        b.ball(x, y, z, 2.36 * r, 2.59 * r, 2.3 * r, tone, null, 8)
        const turn = roll() * tau
        for (let k = 0; k < 2; k++)
          stitch(
            b,
            13,
            (t) => {
              const u = turn + 9 * t,
                f = (0.97 - 0.76 * t) * r,
                dx = f * sin(u)
              const forward = 0.83 * r + 0.005 * t + 0.001 * k
              return [
                x + dx * cos(a) + d * forward * sin(a),
                y + f * cos(u),
                z - d * dx * sin(a) + forward * cos(a),
              ]
            },
            k ? 0.00124 : 0.0029,
            k ? tint(tone, 2.03) : tint(tone, 0.57),
            3,
          )
      }
    // Combed waves over the temples between the pin curls and the caul.
    for (let i = 0; i < 15; i++) {
      const a = 0.21 + 0.16 * i
      stitch(
        b,
        14,
        (t) => {
          const u = -1.32 + 2.1 * t,
            w = a + 0.17 * sin(7 * t + 0.23 * i)
          return [d * (0.042 + 0.071 * sin(w) * cos(u)), 1.613 + 0.067 * cos(w), -0.003 + 0.085 * sin(u)]
        },
        0.0031,
        tint(0x953a1a, 1.08 + 0.33 * cos(i * 2)),
      )
    }
  }
  // Net at the back of the head.
  b.ball(0, 1.612, -0.062, 0.186, 0.16, 0.15, 0x87532b, null, 24)
  for (let i = -6; i <= 6; i++) {
    const angle = i * 0.212
    stitch(
      jewels,
      16,
      (t) => {
        const a = -1.19 + t * 2.63
        return [0.095 * sin(angle), 1.612 + 0.081 * cos(angle) * sin(a), -0.062 - 0.077 * cos(angle) * cos(a)]
      },
      0.0014,
      gold,
    )
  }
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.377
    stitch(
      jewels,
      19,
      (t) => {
        const u = t * PI
        return [0.095 * cos(u) * cos(a), 1.612 + 0.081 * sin(a), -0.062 - 0.077 * sin(u) * cos(a)]
      },
      0.0013,
      gold,
    )
  }
  for (let i = -17; i <= 17; i++) {
    const a = i * 0.077
    const x = 0.118 * sin(a),
      y = 1.564 + 0.129 * cos(a) - 0.035 * exp(-8 * a * a)
    const z = 0.061 + 0.066 * cos(a)
    bead(jewels, x, y, z, i % 4 ? 0.011 : 0.016)
    if (i % 4 === 0) gem(jewels, x, y + 0.011, z, 0.007, i % 8 ? onyx : ruby)
  }
  gem(jewels, 0, 1.677, 0.122, 0.016)
  bead(jewels, 0, 1.704, 0.119, 0.015)
  bead(jewels, 0, 1.654, 0.135, 0.014)
  for (const d of sides) {
    const x = 0.091 * d
    jewels.rod([d * 0.083, 1.483, 0.019], [x, 1.483, 0.044], 0.002, gold)
    bead(jewels, x, 1.483, 0.044, 0.012)
    jewels.rod([x, 1.483, 0.044], [x, 1.463, 0.045], 0.0015, gold)
    if (d > 0) jewels.ball(x, 1.451, 0.045, 0.017, 0.029, 0.017, pearl)
    else {
      for (let i = 0; i < 3; i++)
        stitch(
          jewels,
          22,
          (t) => {
            const a = t * tau,
              f = (i * PI) / 3
            return [x + 0.015 * cos(a) * cos(f), 1.448 + 0.015 * sin(a), 0.045 + 0.015 * cos(a) * sin(f)]
          },
          0.0015,
          light,
        )
      stitch(
        jewels,
        22,
        (t) => [x + 0.017 * cos(t * tau), 1.448 + 0.006 * sin(t * tau), 0.045 + 0.016 * sin(t * tau)],
        0.002,
        gold,
      )
      bead(jewels, x, 1.448, 0.045, 0.009)
    }
  }
}

// A standing fan of lawn over a wire frame. The scalloped outer edge is
// open lace, with a pearl at each point and a second pleated ruff below.
function collars(b, jewels) {
  for (const d of sides) {
    const arc = (u, v) => {
      const a = (1 - u) * 2.22 - 0.04
      const lobe = 0.5 + 0.5 * cos(16 * PI * u)
      const r = 0.095 + v * (0.228 - 0.019 * lobe + 0.012 * sin(a * 2))
      const rib = cos(u * PI * 48)
      return [
        d * sin(a) * r,
        1.445 + r * cos(a),
        -0.118 + 0.204 * u ** 4 + 0.01 * rib - 0.047 * v * cos(a),
        0.89 + 0.1 * rib,
      ]
    }
    sheet(b, 192, 5, (u, v) => arc(u, 0.87 * v), 0xeee9dc, { reverse: d < 0 })
    for (let i = 0; i <= 40; i++) {
      const p = arc(i / 40, 0.88)
      bead(jewels, ...p.slice(0, 3), 0.007)
    }
    for (let j = 0; j <= 24; j++) stitch(b, 7, (t) => arc(j / 24, 0.08 + 0.78 * t), 0.0015, pearl)
    for (let j = 0; j < 8; j++) {
      stitch(b, 16, (t) => arc((j + t) / 8, 0.865 + 0.137 * sin(t * PI)), 0.0024, pearl)
      for (let k = 0; k < 3; k++)
        stitch(b, 10, (t) => arc((j + (k + t) / 3) / 8, 0.81 + 0.113 * sin(t * PI)), 0.0013, ivory)
      const p = arc((j + 0.5) / 8, 1)
      bead(jewels, ...p.slice(0, 3), 0.012)
    }
    // Set a folded linen ribbon low round the shoulder.
    const ruff = (u, v) => {
      const a = 0.26 + 2.92 * u,
        f = u * 32 * PI
      const r = 0.068 + (0.095 + 0.022 * sin(a)) * v
      return [
        d * r * sin(a),
        1.379 - 0.097 * cos(a) + 0.016 * v + 0.017 * sin(f) * v,
        0.025 + r * cos(a),
        0.85 + 0.13 * sin(f),
      ]
    }
    sheet(b, 224, 7, ruff, pearl)
    stitch(b, 224, (t) => ruff(t, 1), 0.0012, gold, 4)
  }
}

function gown(b, jewels) {
  // Drum of the farthingale, sloping up toward the back, then pleats
  // falling to a small train. Open fronts reveal a second figured panel.
  const skirt = (a, v, off = 0) => {
    const f = 0.78 * sin(36 * a + 0.7 * v) + 0.36 * sin(21 * a - 1.2 * v)
    const width = 0.571 - 0.127 * v + 0.018 * f + off
    const depth = width * 0.82 + 0.099 * (1 - v) ** 3 * max(0, -cos(a))
    return [
      width * sin(a),
      0.017 + 0.008 * f + v * (0.868 - 0.073 * cos(a)),
      depth * cos(a),
      0.71 + 0.24 * v + 0.18 * f,
    ]
  }
  sheet(
    b,
    58,
    16,
    (u, v) => {
      const p = skirt((u - 0.5) * 1.69, v, -0.012)
      return [...p, 5 * u, 5 * v]
    },
    0xeac58c,
    cloth,
  )
  const edge = (v) => 0.66 - 0.47 * v
  const outer = (u, v, pad = 0) => skirt(lerp(edge(v), tau - edge(v), u), v, pad)
  sheet(b, 216, 15, (u, v) => [...outer(u, v), u * 16, v * 5.5], ivory, cloth)
  for (const k of [0, 1]) {
    for (const dx of [0.001, 0.011]) stitch(jewels, 44, (t) => outer(abs(k - dx), t, 0.004), 0.0055, gold)
    for (let i = 0; i <= 14; i++) {
      const p = outer(abs(k - 0.006), i / 14, 0.014)
      if (i % 2) bead(jewels, ...p.slice(0, 3), 0.019)
      else gem(jewels, ...p.slice(0, 3), 0.011, i % 4 ? ruby : onyx)
    }
  }
  for (const v of [0.014, 0.071, 0.083]) stitch(jewels, 216, (u) => outer(u, v, 0.004), 0.004, gold)
  // The frill sits over the hoop and turns into the narrow waist.
  sheet(
    b,
    240,
    10,
    (u, v) => {
      const a = u * tau,
        rib = sin(a * 40)
      const r = 0.144 + 0.33 * v + 0.014 * rib * v
      return [
        r * sin(a),
        1.007 - v * (0.149 + 0.064 * cos(a)) + 0.021 * rib * v,
        0.846 * r * cos(a),
        0.78 + 0.16 * rib,
        u * 15,
        1.6 * v,
      ]
    },
    ivory,
    cloth,
  )
  // Chest and pointed bodice.
  rings(
    b,
    40,
    [
      [1.194, 0.146, 0.123],
      [1.284, 0.176, 0.119],
      [1.324, 0.151, 0.091],
      [1.351, 0.082, 0.067],
      [1.385, 0.055, 0.053, 0, 0.009],
      [1.489, 0.055, 0.053, 0, 0.01],
    ],
    0xf2c2a5,
  )
  const bodice = (a, v, pad = 0) => {
    const front = max(0, cos(a))
    const w = 0.14 + 0.049 * v
    const depth = 0.129 + 0.03 * sin(1.87 * v)
    return [
      (w + pad) * sin(a),
      lerp(1.003 - 0.094 * front ** 5, 1.34 - 0.098 * front ** 6, v),
      (depth + pad) * cos(a),
      0.81 + 0.13 * front,
    ]
  }
  sheet(b, 72, 12, (u, v) => [...bodice(u * tau, v), u * 8, 2.51 * v], pearl, cloth)
  for (const v of [0, 0.974, 0.998]) stitch(jewels, 96, (u) => bodice(tau * u, v, 0.004), 0.0065, gold)
  for (let i = 0; i < 43; i++) {
    const a = (tau * i) / 43
    const p = bodice(a, 0.037, 0.01)
    bead(jewels, ...p.slice(0, 3), i % 2 ? 0.014 : 0.019)
  }
  const fall = (t) => [0, 0.949 - t * 0.414, 0.177 + 0.219 * Math.min(1, t / 0.36) + t * 0.024]
  stitch(jewels, 30, fall, 0.004, gold)
  for (let i = 0; i <= 15; i++) {
    const p = fall(i / 15)
    if (i % 2) bead(jewels, ...p, 0.021)
    else gem(jewels, ...p, 0.011, onyx)
  }
  // Jewelled collars, a pendant and the soft rose pinned to her ruff.
  for (let k = 0; k < 2; k++) {
    const strand = (t) => {
      const a = (t - 0.5) * 3.34
      return [
        (0.093 + 0.009 * k) * sin(a),
        1.358 - (0.021 + 0.015 * k) * cos(a),
        0.009 + (0.078 + 0.019 * k) * cos(a),
      ]
    }
    stitch(jewels, 28, strand, 0.0021, gold)
    for (let j = 0; j <= 28; j++) bead(jewels, ...strand(j / 28), 0.0102)
  }
  for (let j = 0; j < 3; j++) {
    const chain = (t) => {
      const a = t * 2 - 1
      return [0.112 * a, 1.328 - (0.058 + 0.094 * j) * (1 - a * a), 0.168 - 0.108 * a * a + 0.006 * j]
    }
    stitch(jewels, 32, chain, 0.003, gold)
    for (let k = 0; k <= 26; k++) {
      const p = chain(k / 26)
      if (j === 1 && k % 4 === 1) gem(jewels, ...p, 0.009, onyx)
      else bead(jewels, ...p, 0.011)
    }
  }
  gem(jewels, 0, 1.054, 0.171, 0.023)
  jewels.ball(0, 1.004, 0.175, 0.027, 0.046, 0.026, pearl)
  rose(b, 0.067, 1.299, 0.175)
}

function garter(b, jewels) {
  // Black doublet padded into a point, standing band and a lace-edged ruff.
  const cut = (a, v, extra = 0) => {
    const f = max(cos(a), 0),
      full = exp(-((v - 0.21) ** 2) / 0.096)
    const w = 0.154 + 0.056 * v - 0.12 * v ** 12
    const depth = 0.117 + 0.03 * sin(3.1 * v) + 0.069 * full * f - 0.054 * v ** 11
    return [
      (w + extra) * sin(a),
      1.029 - 0.082 * f ** 4 * (1 - v) + v * 0.454,
      (depth + extra) * cos(a) + 0.031 * v,
      0.88 + 0.084 * cos(a),
    ]
  }
  sheet(b, 80, 24, (u, v) => [...cut(u * tau, v), u * 8, v * 3], pearl, cloth)
  for (const s of sides)
    for (const a of [0.085, 1.09, 2.93]) stitch(b, 27, (u) => cut(s * a, u, 0.0024), 0.003, 0xaf8c54)
  for (let i = 0; i < 14; i++) {
    const [x, y, z] = cut(0, 0.071 + 0.06 * i, 0.006)
    jewels.ball(x, y, z, 0.012, 0.016, 0.012, gold)
  }
  rings(
    b,
    36,
    [
      [1.422, 0.064, 0.061, 0, 0.011],
      [1.573, 0.058, 0.05, 0, 0.044],
    ],
    0xdca280,
  )
  rings(
    b,
    36,
    [
      [1.433, 0.086, 0.082, 0, 0.028],
      [1.518, 0.073, 0.068, 0, 0.036],
    ],
    ivory,
  )
  const ruff = (u, v) => {
    const a = u * tau,
      folded = sin(a * 27)
    const r = 0.064 + v * (0.109 + 0.007 * cos(a * 27))
    return [
      r * sin(a),
      1.505 - 0.033 * cos(a) + 0.021 * folded * (0.21 + 0.79 * v),
      r * cos(a) + 0.038,
      0.76 + 0.19 * folded,
    ]
  }
  sheet(b, 270, 6, ruff, pearl)
  stitch(b, 270, (u) => ruff(u, 0.943), 0.0017, shade)
  for (let i = 0; i < 54; i++) stitch(b, 7, (u) => ruff((i + u) / 54, 1 + 0.084 * sin(u * PI)), 0.0014, ivory)
  for (const d of sides) {
    sheet(b, 4, 22, (u, v) => cut(d * (v * 1.09 + 0.16 * (u - 0.5)), 0.378 + 0.593 * v, 0.009), azure)
    stitch(b, 26, (u) => cut(d * (u * 1.09 + 0.068), 0.378 + 0.593 * u, 0.012), 0.0014, 0x7594b4)
  }
  const [x, y, z] = cut(0, 0.341, 0.011)
  gem(jewels, x, y, z, 0.024, azure)
  jewels.ball(x, y - 0.004, z + 0.028, 0.027, 0.017, 0.006, light)
  jewels.rod([x - 0.012, y + 0.017, z + 0.029], [x + 0.013, y - 0.016, z + 0.029], 0.002, light)
  bead(jewels, x - 0.004, y + 0.011, z + 0.026, 0.008)
  for (let i = 0; i < 17; i++) {
    const a = (tau * i) / 17
    sheet(
      b,
      6,
      5,
      (u, v) => {
        const angle = a + (u - 0.5) * 0.354
        return cut(angle, -0.11 * (1 - v) - 0.01 * sin(PI * u), 0.068 * (1 - v) + 0.009)
      },
      black,
    )
  }
  stitch(b, 64, (u) => cut(tau * u, 0, 0.003), 0.011, 0x5f341d, 9)
  for (const d of sides) {
    const leg = (y, r, depth = r, f = 0, shade = 1) => [
      y,
      r,
      depth,
      d * (0.144 - 0.047 * y),
      f + d * 0.087 * (0.8 - y),
      shade,
    ]
    rings(
      b,
      26,
      [
        leg(0.038, 0.039),
        leg(0.112, 0.038),
        leg(0.209, 0.043),
        leg(0.307, 0.062, 0.069, -0.009),
        leg(0.357, 0.067, 0.069, -0.006),
        leg(0.432, 0.054),
        leg(0.483, 0.059, 0.062, 0.011),
        leg(0.518, 0.054),
        leg(0.709, 0.087),
      ],
      0xaba799,
    )
    if (d === 1) {
      rings(b, 23, [leg(0.395, 0.065), leg(0.432, 0.057)], azure)
      for (const h of [0.399, 0.425]) rings(jewels, 23, [leg(h, 0.064), leg(h + 0.004, 0.064)], gold)
      jewels.box(0.19, 0.413, 0.04, 0.013, 0.031, 0.037, gold)
    }
    b.local(d * 0.141, 0, d * 0.067, d * 0.28, () => {
      rings(
        b,
        24,
        [
          [0.001, 0.057, 0.137, 0, 0.066],
          [0.019, 0.06, 0.142, 0, 0.067],
          [0.041, 0.059, 0.133, 0, 0.063],
          [0.066, 0.057, 0.106, 0, 0.043],
          [0.089, 0.056, 0.075, 0, 0.023],
          [0.094, 0.043, 0.046],
        ],
        0x302524,
      )
      for (let j = 0; j < 9; j++)
        b.ball(
          0.026 * sin(j * 0.7),
          0.083,
          0.084 + 0.01 * cos(j * 0.7),
          0.044,
          0.03,
          0.033,
          j % 2 ? shade : black,
          [0, j * 0.6, 0],
        )
    })
    const hose = (a, v, extra = 0) => {
      const r = 0.073 + 0.055 * pow(sin(PI * v), 0.54) + extra
      return [d * 0.108 + r * sin(a), 0.533 + 0.477 * v, 0.021 + r * 1.09 * cos(a), 0.73 + 0.18 * sin(PI * v)]
    }
    sheet(b, 48, 16, (u, v) => hose(u * tau, v), 0x75675c)
    for (let i = 0; i < 12; i++)
      sheet(
        b,
        6,
        16,
        (u, v) => {
          const a = ((i + 0.43 * u * 2) * tau) / 12 + d * 0.225 * v
          return hose(a, v, 0.003 + 0.016 * sin(PI * u) * sin(PI * v))
        },
        black,
      )
    for (const h of [0.02, 0.052]) stitch(b, 35, (u) => hose(u * tau, h, 0.006), 0.004, gold)
  }
  // A small velvet cloak thrown over the left shoulder.
  const fold = (u, v) => {
    const a = lerp(0.61, 3.72, u)
    const f = sin(39 * u - v * 1.3)
    const r = 0.13 + 0.156 * v + 0.017 * f
    return [
      r * sin(a) + 0.033,
      1.456 - 0.086 * u - v * (0.556 + 0.252 * sin(u * PI)),
      -0.016 + r * cos(a) - 0.05 * v,
      0.75 + 0.19 * f,
    ]
  }
  sheet(b, 92, 14, fold, velvet)
  for (const u of [0, 0.024, 1]) stitch(b, 26, (v) => fold(u, v), 0.005, gold)
  for (const v of [0.97, 1]) stitch(b, 92, (u) => fold(u, v), 0.005, 0xbb893e)
  for (let i = 0; i < 25; i++) {
    const p = fold((i + 0.5) / 25, 0.937)
    jewels.oval(...p.slice(0, 3), 0.011, 0.018, 0.011, gold)
  }
  gem(jewels, 0.144, 1.416, 0.102, 0.028, onyx)
}

function sleeves(b, shoulder, elbow, wrist, royal) {
  const colour = royal ? ivory : black
  along(b, shoulder, elbow, (h) => {
    const puff = (a, v, pad = 0) => {
      const r = 0.069 + 0.039 * sin(PI * v) + 0.016 * (1 - v) - 0.08 * exp(-v * 17) + pad
      return [r * sin(a), -0.067 + (h + 0.079) * v, r * cos(a), 0.81 + 0.16 * sin(PI * v)]
    }
    sheet(b, 48, 12, (u, v) => [...puff(u * tau, v), u * 4, v * 2.53], royal ? pearl : 0xab9f99, cloth)
    for (let i = 0; i < 11; i++) {
      const a = (u, v) => ((i + 0.45 + 0.22 * u) * tau) / 11 + v * 0.27
      sheet(b, 3, 11, (u, v) => puff(a(u, v), v, 0.003 + 0.004 * sin(PI * u)), royal ? 0xf2dba6 : black)
      stitch(b, 13, (v) => puff(a(0, v), v, 0.005), 0.0015, gold)
      if (royal) {
        for (const h of [0.39, 0.69]) bead(b, ...puff(a(0.5, h), h, 0.009).slice(0, 3), 0.013)
      }
    }
    for (const v of [0.23, 0.27, 0.911]) stitch(b, 48, (u) => puff(u * tau, v, 0.006), 0.005, colour)
  })
  b.ball(...elbow, 0.144, 0.14, 0.14, colour, null, 16)
  along(b, elbow, wrist, (h) => {
    const cut = (a, v, pad = 0) => {
      const r = 0.068 - 0.029 * v + 0.008 * sin(PI * v) + pad
      return [r * sin(a), h * v, r * cos(a), 0.77 + 0.11 * sin(8 * a)]
    }
    sheet(b, 42, 14, (u, v) => [...cut(u * tau, v), u * 3, 2.17 * v], royal ? pearl : 0xbeb5b4, cloth)
    for (const v of [0.03, 0.072, 0.85, 0.91]) stitch(b, 40, (u) => cut(u * tau, v, 0.003), 0.0027, gold)
    const cuff = (u, v) => {
      const a = tau * u
      const r = 0.034 + v * 0.039
      return [r * sin(a), h - 0.01 + v * (0.019 + 0.013 * sin(14 * a)), r * cos(a), 0.9 + 0.12 * sin(14 * a)]
    }
    sheet(b, 126, 5, cuff, pearl)
    stitch(b, 126, (u) => cuff(u, 1), 0.0013, ivory)
  })
}

// The hand is in the plane through the heel, middle finger and thumb.
// Each finger bends independently, with a short final joint and nail.
function hand(b, skin, d, pos, heading, tilt, roll, closed) {
  const saved = b.frame
  b.frame = new T.Matrix4().makeRotationFromEuler(new T.Euler(tilt, heading, roll, 'YXZ')).setPosition(...pos)
  sweep(
    b,
    [
      [0, 0, -0.02, 0.025],
      [0, 0, 0.001, 0.026, 0.95, 0.78],
      [0, 0, 0.033, 0.038, 1, 0.58],
      [0, 0, 0.071, 0.041, 1, 0.44],
      [0, 0, 0.083, 0.032, 1, 0.39],
      [0, 0, 0.089, 0.008],
    ],
    skin,
    14,
    [0, 1, 0],
  )
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * d * 0.019
    const l = [0.069, 0.076, 0.071, 0.055][i]
    const f = (t) => (closed ? 1 : 0.27 + 0.051 * i) * (0.11 + 2.81 * t)
    const path = vs(10, (t, k) => {
      const bend = f(t),
        arm = l * t * (closed ? 0.68 : 0.97)
      return [
        x * (0.94 + t * (closed ? 0.06 : 0.38)),
        -0.003 - arm * sin(0.54 * bend),
        0.072 + arm * cos(0.54 * bend) - abs(x) * 0.16,
        [0.012, 0.011, 0.01, 0.0095, 0.0091, 0.009, 0.0087, 0.0086, 0.008, 0.006, 0.002][k],
      ]
    })
    sweep(b, path, skin, 8, [0, 1, 0])
    if (!closed) {
      const [x, y, z] = path[8]
      b.ball(x, y + 0.006, z, 0.011, 0.005, 0.013, 0xffdac1, [0.63, 0, 0])
    }
  }
  sweep(
    b,
    [
      [-d * 0.014, 0, 0.011, 0.016],
      [-d * 0.035, -0.009, 0.028, 0.017],
      [-d * 0.046, -0.016, 0.049, 0.014],
      [-d * 0.044, -0.026, 0.065, 0.011],
      [-d * (closed ? 0.023 : 0.049), -0.028, 0.08, 0.01],
      [-d * (closed ? 0.016 : 0.051), -0.027, 0.085, 0.002],
    ],
    skin,
    10,
  )
  if (!closed) {
    b.ball(0.01 * d, 0, 0.085, 0.023, 0.023, 0.009, gold)
    b.oval(0.01 * d, 0.012, 0.086, 0.015, 0.008, 0.012, ruby)
  }
  b.frame = saved
}
function arms(b, jewels, skin, royal) {
  const data = royal
    ? [
        [[-0.182, 1.299, 0], [-0.255, 1.041, 0.108], [-0.166, 1.127, 0.331], 0.65, -0.32, -1.1],
        [[0.182, 1.299, 0], [0.243, 1.055, 0.105], [0.107, 1.117, 0.28], -1.02, 0.126, 0.55],
      ]
    : [
        [[-0.2, 1.393, 0.022], [-0.269, 1.131, 0.097], [-0.224, 1.256, 0.334], 0.11, -0.235, 2.91],
        [[0.2, 1.393, 0.022], [0.299, 1.113, 0.067], [0.259, 0.895, 0.185], -0.14, 1.038, 1.31],
      ]
  for (let i = 0; i < 2; i++) {
    const [shoulder, elbow, wrist, ...angles] = data[i]
    sleeves(b, shoulder, elbow, wrist, royal)
    hand(b, skin, sides[i], wrist, ...angles, royal ? i === 0 : i === 1)
  }
  if (royal) {
    // Open pleated fan, with pierced sticks and a gold pivot.
    const fan = (u, v) => {
      const a = lerp(-1.56, -0.32, u),
        r = 0.056 + 0.169 * v
      return [
        -0.145 + r * sin(a),
        1.143 + r * cos(a),
        0.364 + 0.035 * r + 0.007 * cos(u * tau * 13),
        0.77 + 0.22 * cos(u * tau * 13),
      ]
    }
    sheet(b, 78, 7, fan, 0xa34636)
    for (let i = 0; i <= 13; i++) {
      const p = fan(i / 13, 1).slice(0, 3)
      jewels.rod([-0.145, 1.143, 0.372], p, 0.0027, light)
      bead(jewels, ...p, 0.0075)
    }
    for (const v of [0.14, 0.73, 0.944]) stitch(jewels, 78, (u) => fan(u, v), 0.0023, gold)
    gem(jewels, -0.145, 1.143, 0.377, 0.01)
  } else {
    // Hat held low. The outside of the brim faces the room.
    b.ball(0.292, 0.655, 0.206, 0.318, 0.351, 0.035, black, [0, 0.47, 0], 28)
    b.ball(0.324, 0.648, 0.269, 0.209, 0.219, 0.167, 0x343039, [0, 0.47, 0], 24)
    stitch(
      jewels,
      40,
      (u) => [0.324 + 0.096 * cos(tau * u), 0.648 + 0.11 * sin(tau * u), 0.269 - 0.049 * cos(tau * u)],
      0.006,
      gold,
    )
    gem(jewels, 0.385, 0.712, 0.259, 0.016)
  }
}

function sculpture(root, royal) {
  const model = group(root)
  model.name = royal ? 'Elizabeth I' : 'Robert Devereux, Earl of Essex'
  const skin = royal ? 0xf7cdae : 0xe0a27a
  face(model, royal, skin, royal ? 0x913c1a : 0x763f27)
  const b = new Batch(),
    jewels = new Batch()
  if (royal) {
    gown(b, jewels)
    headdress(b, jewels)
    collars(b, jewels)
  } else garter(b, jewels)
  arms(b, jewels, skin, royal)
  b.finish(model, {
    base: material({ roughness: 0.83 }),
    silk: material({ map: silk(royal), roughness: 0.66 }),
  })
  jewels.finish(model, { base: material({ metalness: 0.19, roughness: 0.25 }) })
  for (const mesh of model.children) {
    mesh.updateMatrix()
    mesh.matrixAutoUpdate = false
  }
  return model
}

export function likenesses(root) {
  return { queen: sculpture(root, true), essex: sculpture(root, false) }
}
