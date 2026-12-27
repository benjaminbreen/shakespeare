// The food, wool, hides and vessels on the market standings, shaped to be
// looked at from half a metre. Sizes are in metres. Each shape is built once
// and stamped into the stall's batch with a colour at every point.
import * as T from 'three'
import { raw } from '../players/geometry.js'
import { tinted, tone, path, tipped, grid, tube as pipe } from './shapes.js'
import * as ware from '../things/fine/grocery.js'
import { of, on, strokes, merchant, seal } from '../things/fine/details.js'
import { layEggs } from './victuals/dairy.js'

const { sin, cos, abs, sign, min, max, sqrt, hypot, round, floor, exp, PI } = Math
const TAU = 2 * PI

// ---- shapes

const lin = (hex) => new T.Color(hex).toArray()
const dim = (c, k) => [c[0] * k, c[1] * k, c[2] * k]
const mix = (a, c, t) => a.map((v, i) => v + (c[i] - v) * max(0, min(1, t)))
const white = [1, 1, 1]
const sp = (v, e) => sign(v) * abs(v) ** e
// A repeatable unevenness from -1 to 1.
const noise = (x, y, z) => (sin(x * 61 + y * 23) + sin(y * 47 - z * 53) + sin(z * 71 + x * 37)) / 3

// Joins skins of points into one mesh. fn(u, v) gives [x, y, z, colour],
// with two texture coordinates after it where the skin has a map. Points
// that coincide within one skin share a normal.
function model(build) {
  const pos = [], uv = [], index = [], tints = [], skins = []
  const part = (nu, nv, fn) => {
    const first = pos.length / 3
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const [x, y, z, c = white, s = i / nu, t = j / nv] = fn(i / nu, j / nv)
        pos.push(x, y, z)
        uv.push(s, t)
        tints.push(...c)
        if (!i || !j) continue
        const k = first + j * (nu + 1) + i
        index.push(k - nu - 2, k - nu - 1, k, k - nu - 2, k, k - 1)
      }
    skins.push([first, pos.length / 3])
  }
  build(part)
  const mesh = raw(pos, uv, index), n = mesh.attributes.normal
  for (const [first, end] of skins) {
    const shared = new Map()
    const key = (i) => [0, 1, 2].map((k) => round(pos[i * 3 + k] * 2e4)).join()
    for (let i = first; i < end; i++) {
      const sum = shared.get(key(i)) || [0, 0, 0]
      sum[0] += n.getX(i)
      sum[1] += n.getY(i)
      sum[2] += n.getZ(i)
      shared.set(key(i), sum)
    }
    for (let i = first; i < end; i++) {
      const [x, y, z] = shared.get(key(i)), len = hypot(x, y, z) || 1
      n.setXYZ(i, x / len, y / len, z / len)
    }
  }
  return { mesh, tints }
}

function stamp(b, { mesh, tints }, x, y, z, { turn, size = 1, sx = size, sy = size, sz = size, k = 1, color = 0xffffff, skin = 'base' } = {}) {
  tinted(b, mesh, tints, x, y, z, [sx, sy, sz], color, typeof turn === 'number' ? [0, turn, 0] : turn, skin, k)
}

// A rod or limb through a line of points, with a radius at each. `flat`
// presses its section along x.
function tube(part, pts, radii, n, color, flat = 1) {
  // Close the ends.
  if (radii[0] > 0.003) {
    pts = [pts[0], ...pts]
    radii = [0, ...radii]
  }
  if (radii.at(-1) > 0.003) {
    pts = [...pts, pts.at(-1)]
    radii = [...radii, 0]
  }
  const last = pts.length - 1
  part(n, last, (u, v) => {
    const j = round(v * last), p = pts[j], a = pts[max(0, j - 1)], c = pts[min(last, j + 1)]
    const t = new T.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2])
    // A closing point lies on its neighbour; take the direction beyond.
    if (!t.lengthSq()) {
      const d = pts[j ? max(0, j - 2) : min(last, 2)]
      t.set(p[0] - d[0], p[1] - d[1], p[2] - d[2]).multiplyScalar(j ? 1 : -1)
    }
    t.normalize()
    const s = new T.Vector3(1, 0, 0)
    if (abs(t.x) > 0.9) s.set(0, 0, 1)
    s.addScaledVector(t, -s.dot(t)).normalize()
    const q = new T.Vector3().crossVectors(t, s)
    const r = radii[j], ca = cos(u * TAU) * r * flat, sa = sin(u * TAU) * r
    return [p[0] + s.x * ca + q.x * sa, p[1] + s.y * ca + q.y * sa, p[2] + s.z * ca + q.z * sa, typeof color === 'function' ? color(u, v) : color]
  })
}

// A rounded body. e1 squares it from above to below and e2 in plan; 1 is an
// ellipsoid. `bump` moves the skin in or out, as a share of its radius.
function lump(part, [cx, cy, cz], [rx, ry, rz], nu, nv, color, { e1 = 1, e2 = 1, bump } = {}) {
  part(nu, nv, (u, v) => {
    const t = u * TAU, p = (v - 0.5) * PI, c = abs(cos(p)) ** e1
    let x = rx * c * sp(cos(t), e2), y = ry * sp(sin(p), e1), z = rz * c * sp(sin(t), e2)
    const k = bump ? 1 + bump(x, y, z) : 1
    x *= k
    y *= k
    z *= k
    return [cx + x, cy + y, cz + z, typeof color === 'function' ? color(x, y, z, u, v) : color,
      u * TAU * (rx + rz) / 2 / 0.54, v * ry * PI / 0.45]
  })
}

export { bread, pie } from './victuals/bread.js'

// ---- meat

export { roastGoose } from './victuals/flesh.js'
export { legOfMutton, sideOfBeef, baconFlitch } from './victuals/flesh.js'

// ---- birds

export { hungBird, layBird } from './victuals/poultry.js'

// ---- dairy

export { cheeseWheel, butterBlock } from './victuals/dairy.js'

// ---- baskets, eggs and vessels

// A round wicker basket: stakes and weavers in and out, and a twisted rim.
function wicker(r0, r1, high) {
  const cane = lin(0xa87c44)
  return model((part) => {
    const nu = 28, nv = 4
    part(nu, nv, (u, v) => {
      const i = round(u * nu), j = round(v * nv), a = u * TAU
      const over = (i + j) % 2 ? 1 : -1
      const r = r1 + (r0 - r1) * v + 0.006 * over + 0.008 * sin(PI * v)
      return [r * sin(a), v * high, r * cos(a), dim(cane, over > 0 ? 1.12 : 0.66)]
    })
    // Inside and floor.
    part(18, 2, (u, v) => {
      const a = u * TAU, r = [r0 * 0.96, r1 * 0.94, 0][round(v * 2)]
      return [r * sin(a), [high, 0.03, 0.03][round(v * 2)], r * cos(a), dim(cane, [0.8, 0.45, 0.4][round(v * 2)])]
    })
    for (const [y, r, thick] of [[high + 0.003, r0, 0.014], [0.012, r1 + 0.004, 0.009]])
      part(24, 4, (u, v) => {
        const a = u * TAU, t = v * TAU, q = r + thick * cos(t)
        return [q * sin(a), y + thick * sin(t), q * cos(a), dim(cane, 0.95 + 0.25 * sin(a * 8 + t))]
      })
  })
}
const eggBasket = wicker(0.215, 0.19, 0.1)
const rootBasket = wicker(0.3, 0.26, 0.15)

// Loose straw: thin bent stems lying across a bed of it.
const litter = model((part) => {
  const straw = lin(0xcda050)
  part(18, 2, (u, v) => {
    const a = u * TAU, r = 0.205 * (1 - v)
    const y = 0.09 + 0.014 * v + 0.01 * noise(r * sin(a), 0, r * cos(a))
    return [r * sin(a), y, r * cos(a), dim(straw, 0.8 + 0.2 * noise(a, r, 0))]
  })
  for (let k = 0; k < 44; k++) {
    const a = k * 2.4, d = 0.185 * sqrt((k + 0.5) / 44), t = k * 4.1
    const x = d * sin(a), z = d * cos(a), dx = 0.045 * cos(t), dz = 0.045 * sin(t)
    const y = 0.103 + 0.012 * sin(k * 1.7)
    part(1, 2, (u, v) => {
      const w = (u - 0.5) * 0.007
      return [x + dx * (v * 2 - 1) - dz * w * 20, y + (v === 0.5 ? 0.012 : 0), z + dz * (v * 2 - 1) + dx * w * 20, dim(straw, 0.85 + 0.4 * abs(sin(k * 3.3)))]
    })
  }
})
// The same baskets, woven for a close look.
const woven = (b, x, y, z, bottom, top, high) => ware.weave(b, x, y, z, [bottom, bottom], [top, top], high, 0xa87c44, { stakes: 27, bow: 0.04 })
export function eggsInStraw(b, x, y, z, colors) {
  if (b.near) woven(b, x, y, z, 0.19, 0.215, 0.1)
  else stamp(b, eggBasket, x, y, z)
  stamp(b, litter, x, y, z)
  layEggs(b, x, y, z, colors)
}

// Carrots and parsnips lie along z, the cut leaf stalks at the -z end. Gerard
// in 1597 has the common carrot yellow, and knew a darker one.
function taproot(parsnip) {
  const skin = lin(parsnip ? 0xcbb784 : 0xb98228), tip = lin(parsnip ? 0xb39a68 : 0x936420)
  const soil = lin(0x6e5034), stalk = lin(0x66702f)
  const fat = parsnip ? 1.22 : 1
  return model((part) => {
    const zs = [-0.118, -0.11, -0.085, -0.04, 0.01, 0.06, 0.1, 0.135]
    const rs = [0, 0.018, 0.022, 0.0195, 0.0155, 0.011, 0.006, 0.001].map((r, j) => r * (j < 5 ? fat : 1))
    part(9, zs.length - 1, (u, v) => {
      const j = round(v * (zs.length - 1)), a = u * TAU
      const ring = j > 1 && j < 6 && j % 2 ? 0.93 : 1
      const bend = 0.01 * sin(zs[j] * 17 + 1)
      const c = mix(mix(skin, tip, (j - 3) / 4), soil, noise(a, zs[j] * 3, 1) * 0.8 - 0.1)
      return [bend + rs[j] * ring * sin(a), rs[j] * ring * cos(a), zs[j], dim(c, ring < 1 ? 0.78 : 1)]
    })
    for (let k = 0; k < 3; k++) {
      const x = (k - 1) * 0.011
      tube(part, [[x * 0.6, 0.004, -0.11], [x, 0.01, -0.135], [x * 2.4, 0.018 + 0.006 * k, -0.163 - 0.006 * k]], [0.006, 0.0055, 0.004], 4, stalk)
    }
  })
}
const carrot = taproot(false), parsnip = taproot(true)
export function rootCrop(b, x, y, z, turn, pale, k = 1, size = 1) {
  if (!b.near) return stamp(b, pale ? parsnip : carrot, x, y, z, { turn, k, size })
  const was = b.near.fine
  b.near.fine *= 0.2
  stamp(b, pale ? parsnip : carrot, x, y, z, { turn, k, size })
  b.near.fine = was
  // Earth in the creases and fine side roots, thickest towards the tip.
  const t = typeof turn === 'number' ? turn : 0, along = (d) => [x + Math.sin(t) * d * size, y, z + Math.cos(t) * d * size]
  ware.soil(b, ...along(0.01 + 0.04 * b.near.r()), 0.019 * size, 4, along(0.11))
  if (b.near.some(0.15)) b.near.tell('Earth is still caught on the roots, and fine hairs trail from the tips.')
}
export function basketOfRoots(b, x, y, z, turn = 0) {
  if (b.near) return woven(b, x, y, z, 0.26, 0.3, 0.15)
  stamp(b, rootBasket, x, y, z, { turn })
}

// A bunch of pot herbs: stems tied near one end, leaves towards +z.
const posy = model((part) => {
  const stem = lin(0x6d7038), leaf = lin(0x55682f), pale = lin(0x7c8a4c)
  for (let k = 0; k < 9; k++) {
    const a = k * 2.4, d = 0.022 * sqrt((k + 0.5) / 9)
    const x = d * sin(a), y = 0.024 + d * cos(a) * 0.8, long = 0.075 + 0.035 * abs(sin(k * 3.1))
    const tip = [x * 2.3, max(0.008, y + (y - 0.024) * 0.9), long]
    tube(part, [[x * 1.5, y, -0.12 - 0.012 * sin(k)], [x * 0.5, 0.022 + (y - 0.024) * 0.5, -0.055], tip], [0.0028, 0.0028, 0.0018], 3, stem)
    for (let j = 0; j < 4; j++) {
      const t = j / 4, side = j % 2 ? 1 : -1
      const root = [x * (0.8 + 1.5 * (1 - t)), y + (tip[1] - y) * (1 - t), long - 0.085 * t]
      const out = [side * (0.022 + 0.008 * sin(k + j)), 0.006 * sin(k * 2 + j), 0.024]
      const c = dim(mix(leaf, pale, abs(sin(k * 1.7 + j))), 0.9 + 0.2 * sin(k))
      part(2, 3, (u, v) => {
        const w = (u - 0.5) * 0.022 * sin(PI * (0.08 + 0.84 * v))
        return [root[0] + out[0] * v + w * 0.7, max(0.003, root[1] + out[1] * v + (u === 0.5 ? 0.003 : 0)), root[2] + out[2] * v - w * side * 0.7, u === 0.5 ? dim(c, 1.3) : c]
      })
    }
  }
  tube(part, Array.from({ length: 11 }, (_, i) => [0.018 * cos(i / 10 * TAU), 0.023 + 0.016 * sin(i / 10 * TAU), -0.062]), Array(11).fill(0.004), 4, lin(0x9a7444))
})
export function herbBunch(b, x, y, z, turn, k, form) {
  if (!b.near) return stamp(b, posy, x, y, z, { turn, k })
  const n = b.near.r, kinds = ware.herbKinds(form), kind = kinds[abs(round(x / 0.22)) % kinds.length]
  const at = (u, v, w) => [x + u * cos(turn) + w * sin(turn), y + v, z - u * sin(turn) + w * cos(turn)]
  ware.sprigs(b, kind, Array.from({ length: 7 }, (_, i) => {
    const a = i * 2.4, d = 0.022 * sqrt((i + 0.5) / 7)
    const X = d * sin(a), Y = 0.024 + d * cos(a) * 0.8
    return [at(X * 1.4, Y, -0.125 - 0.012 * n()), at(X * 2.6 + 0.014 * (n() - 0.5), max(0.012, Y + (Y - 0.024) * 1.1), 0.055 + 0.045 * n())]
  }))
  ware.tie(b, at(0, 0.024, -0.064), [sin(turn), 0, cos(turn)], 0.017)
  b.near.tell('Each bunch is tied near the cut ends with a few turns of rush.')
}

// The bed of soil and small roots under the ones on top.
const bedding = model((part) => {
  part(20, 3, (u, v) => {
    const a = u * TAU, r = 0.285 * (1 - v)
    const y = 0.11 + 0.055 * sqrt(v) + 0.012 * noise(r * sin(a), 0, r * cos(a))
    return [r * sin(a), y, r * cos(a), dim(lin(0x6a4a2c), 0.8 + 0.3 * noise(a, r, 1))]
  })
})
export function rootBed(b, x, y, z) {
  if (!b.near) return stamp(b, bedding, x, y, z)
  of(b, 'clay', () => stamp(b, bedding, x, y - 0.012, z))
  // Dry earth and grit shaken off the roots.
  for (let i = 0; i < 40; i++) {
    const t = i * 2.4, d = 0.27 * sqrt((i + 0.5) / 40)
    ware.soil(b, x + sin(t) * d, y + 0.11 + 0.055 * sqrt(1 - d / 0.285), z + cos(t) * d, 0.03, 6)
  }
}

// A coopered measure: upright staves, two hoops and a thick lip. Origin at
// its foot; 0.24 across the radius and 0.3 high.
const stavesModel = model((part) => {
  const oak = lin(0x8c6a45)
  const n = 18
  for (let i = 0; i < n; i++)
    part(3, 3, (u, v) => {
      const a = (i + u) / n * TAU, edge = u === 0 || u === 1
      const r = 0.232 + 0.01 * sin(PI * v) - (edge ? 0.004 : 0)
      return [r * sin(a), v * 0.3, r * cos(a), dim(oak, (0.86 + 0.28 * abs(sin(i * 2.7))) * (edge ? 0.55 : 1)), v * 0.147, a * 0.232 * 0.98 + i * 0.17]
    })
  part(36, 3, (u, v) => {
    const a = u * TAU, j = round(v * 3), r = [0.233, 0.235, 0.218, 0.214][j], y = [0.3, 0.312, 0.312, 0.27][j]
    return [r * sin(a), y, r * cos(a), dim(oak, [0.95, 1.2, 1.05, 0.6][j]), u * 0.7, v * 0.05]
  })
})
const hoops = model((part) => {
  const withy = lin(0x55402c)
  for (const y of [0.045, 0.245])
    part(36, 4, (u, v) => {
      const a = u * TAU, j = round(v * 4)
      const r = [0.236, 0.247, 0.249, 0.247, 0.236][j] + 0.004
      return [r * sin(a), y + [-0.022, -0.017, 0, 0.017, 0.022][j], r * cos(a), dim(withy, j % 4 ? 1 : 0.7)]
    })
})
// What fills it: grain struck level, or salt heaped up.
function filling(high) {
  return model((part) => {
    part(28, 5, (u, v) => {
      const a = u * TAU, r = 0.217 * (1 - v)
      const x = r * sin(a), z = r * cos(a), grit = noise(x * 4, 0, z * 4)
      return [x, 0.292 + high * (1 - (r / 0.217) ** 1.4) + 0.006 * grit, z, dim(white, 0.93 + 0.17 * grit)]
    })
  })
}
const level = filling(0.008), heaped = filling(0.095)
export function measure(b, x, y, z, color, heap) {
  const was = b.near?.fine
  if (b.near) b.near.fine *= 0.3
  stamp(b, stavesModel, x, y, z, { skin: 'wood' })
  stamp(b, hoops, x, y, z)
  stamp(b, heap ? heaped : level, x, y, z, { color })
  if (!b.near) return
  b.near.fine = was
  const n = b.near.r, salt = color > 0xd8d8d0, high = heap ? 0.095 : 0.008
  ware.pile(b, salt ? 'baysalt' : 'corn', x, z, 0.212, (q) => y + 0.296 + high * (1 - q ** 1.4), 1, 1.7)
  // The nails through the hoops, and the City’s seal by the lip.
  of(b, 'iron', () => {
    for (let i = 0; i < 12; i++) for (const v of [0.045, 0.245]) b.ball(x + sin((i / 12) * TAU) * 0.255, y + v, z + cos((i / 12) * TAU) * 0.255, 0.009, 0.009, 0.009, 0x6a625a)
  })
  ware.facing(b, [x + 0.04, y + 0.15, z + 0.2425], 0.17, () => strokes(b, merchant(n), { size: 0.085, thick: 0.006, color: 0x2a180e }))
  ware.facing(b, [x - 0.09, y + 0.275, z + 0.2215], -0.39, () => seal(b, 0.014, { lead: true, device: 1 }))
  b.near.tell('A lead seal with a crown is fixed by the lip, and a mark is burnt into the side.')
  ware.spill(b, salt ? 'baysalt' : 'corn', x + 0.05, y, z + 0.27, 0.09, 30, 1.2)
}

// ---- wool, sacks and hides

// A rolled fleece, lumpy with locks and tied with a twist of its own wool.
const fleeceModel = model((part) => {
  const lock = (x, y, z) => sin(x * 34 + 2 * sin(z * 25)) ** 2 * sin(y * 40 + x * 13) ** 2 + sin(z * 36 + y * 21 + 1) ** 2 * 0.6
  const waist = (x) => 1 - 0.15 * exp(-(x * x) / 0.0018)
  const body = (x, y, z) => (0.17 * (lock(x, y, z) - 0.6) + 0.07 * noise(x * 0.3, y * 0.3, z * 0.3)) * waist(x)
  part(30, 15, (u, v) => {
    const t = u * TAU, p = (v - 0.5) * PI
    // The axis of the roll lies along x.
    let x = 0.265 * sp(sin(p), 0.6), y = 0.15 * cos(p) ** 0.55 * sin(t), z = 0.19 * cos(p) ** 0.55 * cos(t)
    const k = 1 + body(x, y, z)
    y *= k * waist(x)
    z *= k * waist(x)
    x *= 1 + body(z, x, y) * 0.5
    const dirt = max(0, noise(x * 0.25, y * 0.25, z * 0.25))
    return [x, y * (y < -0.09 ? 0.85 : 1) + 0.148, z, dim([1, 0.93 - 0.04 * dirt, 0.79 - 0.12 * dirt], 0.68 + 0.3 * lock(x, y, z) + 0.6 * y)]
  })
  const band = Array.from({ length: 29 }, (_, i) => {
    const t = i / 28 * TAU
    return [0.012 * sin(t * 2), 0.148 + 0.136 * sin(t), 0.172 * cos(t)]
  })
  tube(part, band, band.map((_, i) => 0.02 + 0.004 * sin(i * 2.2)), 6, (u, v) => dim([1, 0.93, 0.79], 0.82 + 0.22 * sin(u * TAU * 2 + v * 80)))
  tube(part, [[0, 0.283, 0.03], [0.035, 0.32, 0.05], [0.07, 0.303, 0.085], [0.1, 0.27, 0.12]], [0.024, 0.02, 0.013, 0.003], 6, [1, 0.93, 0.79])
})
export const fleece = (b, x, y, z, color, turn) => (b.near ? b.local(x, y, z, turn, () => fineFleece(b, color)) : stamp(b, fleeceModel, x, y, z, { color, turn }))

// A lock of wool from `at`, lying along `way` and lifting clear at the tip.
function lock(b, at, way, out, long, thick, color) {
  const n = b.near, bend = n.between(-0.5, 0.5), side = [way[1] * out[2] - way[2] * out[1], way[2] * out[0] - way[0] * out[2], way[0] * out[1] - way[1] * out[0]]
  const wave = n.between(0, TAU)
  pipe(b, path(7, (t) => {
    const s = long * (bend * t * t + 0.09 * sin(t * 11 + wave)), up = thick * (0.15 + 1.1 * t * t)
    return [0, 1, 2].map((k) => at[k] + way[k] * long * t + side[k] * s + out[k] * up)
  }), (t) => thick * (0.5 + 1.5 * t * (1 - t)) * (1 - t ** 3) + 0.0008, color, 'base', 6)
}
// Seen closely, the roll is covered in its locks, which lie over each other
// from the band outwards, and is bound with a rope twisted out of itself.
function fineFleece(b, color) {
  const n = b.near, seed = n.between(0, 90)
  const chance = (i, j, k = 0) => abs(sin((i * 12.99 + j * 78.23 + k * 37.7 + seed) * 43.7) * 4375.5) % 1
  const waist = (x) => 1 - 0.2 * exp(-(x * x) / 0.0022)
  const skin = (t, p, up = 0) => {
    const x = 0.265 * sp(sin(p), 0.6), w = waist(x) * (1 + 0.06 * noise(x * 0.3, sin(t) * 0.05, cos(t) * 0.05))
    const c = cos(p) ** 0.55, y = (0.15 * w + up) * c * sin(t)
    return [x + up * sin(p), y * (y < -0.09 ? 0.86 : 1) + 0.148, (0.19 * w + up) * c * cos(t)]
  }
  // How high the wool lies there, 0 to 1. A lock is wide at the root, and
  // narrows and waves to a tip that lies on the next.
  const row = 0.032
  const locks = (t, p) => {
    const along = (abs(p) / (PI / 2)) * 0.4, half = p < 0 ? 40 : 0
    let best = 0.08
    for (let i = floor(along / row) - 2; i <= along / row + 0.5; i++) {
      if (i < 0) continue
      const count = max(6, round((TAU * 0.172 * cos(min(1.45, (i * row * PI) / 0.8)) ** 0.55) / 0.036))
      const turn = (t / TAU) * count + chance(i, half)
      for (const j of [floor(turn), floor(turn) - 1, floor(turn) + 1]) {
        const id = ((j % count) + count) % count, a = chance(i, id, half), c = chance(i, id, half + 1)
        const q = (along / row - i - 0.8 * a) / (1.7 + 0.9 * c)
        if (q < 0 || q > 1) continue
        const across = turn - j - 0.5 - 0.5 * (c - 0.5) - (0.5 * (a - 0.5) * q + 0.13 * sin(q * 9 + c * 20)) * q
        const wide = 0.72 * (1 - q ** 2.4) * (0.55 + 0.45 * min(1, q * 5)), side = across / (wide + 1e-4)
        if (abs(side) > 1) continue
        best = max(best, (0.34 + 0.55 * q + 0.16 * a) * sqrt(1 - side * side) ** 0.8 * (1 + 0.07 * sin(q * 42 + a * 9 + across * 6)))
      }
    }
    return min(1.1, best)
  }
  const was = n.fine, fine = min(1, was)
  n.fine = 0.01
  const nu = round(214 * sqrt(fine)), nv = round(140 * sqrt(fine)), high = new Map()
  const at = (u, v) => {
    const key = round(u * nu) % nu * 1000 + round(v * nv)
    if (!high.has(key)) high.set(key, locks(u * TAU, (v - 0.5) * PI * 0.998))
    return high.get(key)
  }
  grid(b, nu, nv, (u, v) => skin(u * TAU, (v - 0.5) * PI * 0.998, 0.021 * at(u, v) - 0.012), color, 'base', { round: true, shade: (u, v) => 0.5 + 0.56 * at(u, v) })
  // Two strands turned about each other.
  for (const s of [0, PI]) pipe(b, path(130, (t) => {
    const a = t * TAU, k = a * 13 + s
    return [0.011 * sin(k), 0.148 + (0.126 + 0.011 * cos(k)) * sin(a), (0.158 + 0.011 * cos(k)) * cos(a)]
  }), 0.0125, tone(color, 1.03), 'base', 9)
  n.fine = was
  n.tell('The locks are long and crimped, white at the tips and yellow with grease lower down.')
  if (n.some(0.6)) {
    of(b, 'straw', () => {
      for (let i = 0; i < 7; i++) {
        const t = n.between(0.4, 2), p = n.between(-0.9, 0.9), at = skin(t, p, 1.07)
        pipe(b, [at, [at[0] + n.between(-0.03, 0.03), at[1] + n.between(0, 0.012), at[2] + n.between(-0.02, 0.02)]], 0.0009, 0xb89a52, 'base', 4)
      }
    })
    n.tell('Bits of straw and a burr have come in with it from the field.')
    const at = skin(1.05, 0.55, 1.06)
    of(b, 'plain', () => {
      b.ball(...at, 0.007, 0.007, 0.007, 0x7d6a3a, null, 8)
      for (let i = 0; i < 40; i++) {
        const h = n.between(-1, 1), a = n.between(0, TAU), q = sqrt(1 - h * h)
        pipe(b, [at, [at[0] + 0.0105 * q * cos(a), at[1] + 0.0105 * h, at[2] + 0.0105 * q * sin(a)]], 0.0004, 0x8f7a45, 'base', 3)
      }
    })
  }
}

// A woolpack: a long canvas bag stuffed tight, sewn along the top and ends,
// its corners tied off into ears to lift it by. Origin at the ground.
const packModel = model((part) => {
  const half = [0.53, 0.35, 0.36], e1 = 0.42, e2 = 0.3
  const sag = (x, y, z) => 0.028 * noise(x * 0.16, y * 0.2, z * 0.16) - 0.035 * exp(-(((abs(x) - 0.2) / 0.05) ** 2)) * max(0, noise(y * 0.1, z * 0.1, x * 0.1) + 0.2)
  lump(part, [0, 0.35, 0], half, 30, 13, (x, y, z) => dim(white, 0.9 + 0.22 * y + 0.9 * sag(x, y, z)), {
    e1, e2, bump: sag,
  })
  // A seam along the top and down each end, and the stitches across it.
  const top = (x) => 0.35 + half[1] * max(0, 1 - abs(x / half[0]) ** (2 / e1)) ** (e1 / 2)
  const thread = [0.34, 0.25, 0.16]
  const seam = Array.from({ length: 21 }, (_, i) => {
    const x = -0.505 + i * 0.0505
    return [x, top(x) * (1 + sag(x, top(x) - 0.35, 0) * 0.5) + 0.004, 0]
  })
  tube(part, seam, Array(21).fill(0.007), 4, [0.7, 0.62, 0.48])
  seam.forEach(([x, y], i) => {
    if (i && i < 20) tube(part, [[x - 0.012, y + 0.004, -0.022], [x, y + 0.01, 0], [x + 0.012, y + 0.004, 0.022]], [0.0038, 0.0038, 0.0038], 3, thread)
  })
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const at = (k) => [sx * (0.425 + 0.11 * k), 0.605 + 0.11 * k, sz * (0.245 + 0.075 * k)]
      tube(part, [at(-0.2), at(0.3), at(0.55), at(0.75), at(1.05), at(1.1)], [0.07, 0.038, 0.02, 0.036, 0.042, 0], 9, (u, v) => dim(white, v > 0.3 && v < 0.5 ? 0.6 : 0.95 + 0.1 * sin(u * TAU * 4)))
      tube(part, [at(0.5), at(0.6)], [0.026, 0.026], 9, thread)
    }
})
export function woolpack(b, x, y, z, color, turn) {
  stamp(b, packModel, x, y, z, { color, turn, skin: 'cloth' })
  if (!b.near) return
  const n = b.near
  b.local(x, y, z, turn, () => {
    // The long side, for what is painted and sewn on it.
    const side = (X, Y, off = 0.002) => [X, Y, 0.36 * (1 + 0.028 * noise(X * 0.16, (Y - 0.35) * 0.2, 0.36 * 0.16) - 0.035 * exp(-(((abs(X) - 0.2) / 0.05) ** 2)) * max(0, noise((Y - 0.35) * 0.1, 0.036, X * 0.1) + 0.2)) + off]
    const red = n.some(0.5), mark = red ? 0x8c3a24 : 0x2c2622, cx = n.between(-0.06, 0.06)
    of(b, 'plain', () => {
      const brush = (line, size, X, Y) => {
        for (let i = 1; i < line.length; i++) pipe(b, path(6, (t) => side(X + size * (line[i - 1][0] + (line[i][0] - line[i - 1][0]) * t), Y - size * (line[i - 1][1] + (line[i][1] - line[i - 1][1]) * t), 0)), 0.0055, mark, 'base', 5)
      }
      for (const line of merchant(n.r)) brush(line, 0.27, cx, 0.37)
      for (let i = 0; i < 4 + floor(n.between(0, 3)); i++) brush([[0, 0], [0.12, 1]], 0.06, 0.27 + i * 0.022, 0.22)
    })
    n.tell(`The owner’s mark is painted on the canvas in ${red ? 'red ochre' : 'black'}, with strokes for the number of the pack.`)
    // Sewn down the side where two breadths of canvas meet.
    of(b, 'cord', () => {
      for (const X of [-0.31]) {
        pipe(b, path(20, (t) => side(X, 0.11 + 0.48 * t, 0.001)), 0.0028, tone(color, 0.8), 'base', 5)
        for (let i = 0; i < 24; i++) pipe(b, [side(X - 0.008, 0.115 + i * 0.02), side(X, 0.12 + i * 0.02, 0.0045), side(X + 0.008, 0.125 + i * 0.02)], 0.0014, 0x6d5434, 'base', 4)
      }
    })
    // Wool drawn out through a slit, for a buyer to try.
    if (n.some(0.7)) {
      const X = n.between(0.1, 0.2), Y = 0.55
      of(b, 'fleece', () => {
        const was = n.fine
        n.fine = 0.01
        for (let i = 0; i < 30; i++) lock(b, side(X + n.between(-0.035, 0.035), Y + n.between(-0.006, 0.006), -0.006), [n.between(-0.5, 0.5), -n.between(0.2, 0.9), n.between(0.15, 0.6)], [0, 0.3, 0.95], n.between(0.03, 0.065), n.between(0.005, 0.009), tone(0xeadcb8, n.between(0.88, 1.08)))
        n.fine = was
      })
      n.tell('Someone has cut a slit and drawn out a lock to try the wool.')
    }
    // The seal of the staple, on the tie of one ear.
    const ear = [0.485, 0.665, 0.29]
    of(b, 'cord', () => pipe(b, [ear, [0.5, 0.64, 0.335], [0.497, 0.59, 0.352]], 0.0018, 0x8d6c46, 'base', 5))
    on(b, [0.497, 0.572, 0.356], [0, 0, 1], 0, () => seal(b, 0.019, { lead: true, device: 1 }))
  })
}

// A full sack, unit high and 0.26 across the radius: slumped, creased and
// either tied at the neck or rolled down on what is in it.
function bag(open) {
  const rows = open
    ? [[0, 0], [0.005, 0.86], [0.08, 1.02], [0.26, 1.06], [0.45, 0.99], [0.62, 0.9], [0.76, 0.87], [0.83, 0.9]]
    : [[0, 0], [0.005, 0.86], [0.08, 1.02], [0.26, 1.06], [0.45, 0.99], [0.62, 0.87], [0.76, 0.68], [0.85, 0.44], [0.91, 0.24], [0.945, 0.23], [0.99, 0.36], [1.04, 0.46], [1.01, 0]]
  const R = 0.26
  return model((part) => {
    part(30, rows.length - 1, (u, v) => {
      const a = u * TAU, [h, q] = rows[round(v * (rows.length - 1))]
      const neck = !open && h > 0.6 ? min(1, (h - 0.6) / 0.25) : 0
      const fold = 0.055 * sin(a * 3 + h * 7) * sin(PI * min(1, h * 1.1)) + 0.14 * neck * sin(a * 7 + h * 3) + 0.035 * sin(a * 5 - h * 13)
      const r = R * q * (1 + fold)
      // The weight settles to one side and the neck leans after it.
      const slump = 0.03 * sin(PI * min(1, h * 1.6)) - 0.035 * neck
      const y = h + (h > 1 ? 0.035 * sin(a * 5) : 0) + 0.014 * sin(a * 2 + 1) * h
      return [r * sin(a) + slump * (h < 0.5 ? 1 : 0.6), y, r * cos(a) * 0.93, dim(white, (h < 0.06 ? 0.7 : 1) + 1.7 * fold - 0.1 * neck), u * 1.6 / 0.54, h * 0.7 / 0.45]
    })
    if (open)
      part(30, 5, (u, v) => {
        const a = u * TAU, t = v * TAU * 0.8 - 1.9
        const r = R * 0.9 * (1 + 0.035 * sin(a * 3 + 2)) + 0.028 * cos(t)
        const y = 0.855 + 0.033 * sin(t) + 0.012 * sin(a * 2 + 1)
        return [r * sin(a), y, r * cos(a) * 0.93, dim(white, 0.86 + 0.16 * sin(t) + 0.06 * sin(a * 9)), u * 1.6 / 0.54, v * 0.12]
      })
  })
}
const tied = bag(false), slack = bag(true)
const tie = model((part) => {
  for (const [y, lift] of [[0.915, 0], [0.937, 0.006]])
    part(18, 4, (u, v) => {
      const a = u * TAU, t = v * TAU, r = 0.062 + 0.01 * cos(t)
      return [r * sin(a) - 0.012, y + 0.01 * sin(t) + lift * sin(a), r * cos(a) * 0.93, dim(white, 0.9 + 0.2 * sin(t))]
    })
  tube(part, [[0, 0.925, 0.058], [0.02, 0.89, 0.1], [0.032, 0.83, 0.135], [0.036, 0.79, 0.165]], [0.008, 0.008, 0.008, 0.01], 5, white)
})
// What shows in an open sack, heaped a little.
const contents = model((part) => {
  part(30, 5, (u, v) => {
    const a = u * TAU, r = 0.232 * (1 - v)
    const x = r * sin(a), z = r * cos(a) * 0.93, grit = noise(x * 3.5, 0, z * 3.5)
    return [x, 0.83 + 0.085 * (1 - (r / 0.232) ** 2) + 0.012 * grit, z, dim(white, 0.9 + 0.22 * grit - 0.3 * (1 - v) ** 6)]
  })
})
export function fullSack(b, x, z, width, high, color, turn, fill, cord) {
  const size = { sx: width / 0.26, sz: width / 0.26, sy: high, turn }
  const was = b.near?.fine
  if (b.near) b.near.fine *= 0.3
  stamp(b, fill == null ? tied : slack, x, 0, z, { ...size, color, skin: 'cloth' })
  if (fill == null) stamp(b, tie, x, 0, z, { ...size, color: cord })
  else stamp(b, contents, x, 0, z, { ...size, color: fill })
  if (!b.near) return
  b.near.fine = was
  const n = b.near, onions = n.kind === 'onionsack'
  // A point on the cloth, a round from the front and v of the way up.
  const open = fill != null
  const rows = [[0, 0.86], [0.08, 1.02], [0.26, 1.06], [0.45, 0.99], [0.62, open ? 0.9 : 0.87], [0.76, open ? 0.87 : 0.68], [0.85, open ? 0.9 : 0.44]]
  const face = (a, v) => {
    let i = 1
    while (i < rows.length - 1 && rows[i][0] < v) i++
    const [h0, q0] = rows[i - 1], [h1, q1] = rows[i], m = a - turn, neck = !open && v > 0.6 ? min(1, (v - 0.6) / 0.25) : 0
    const fold = 0.055 * sin(m * 3 + v * 7) * sin(PI * min(1, v * 1.1)) + 0.14 * neck * sin(m * 7 + v * 3) + 0.035 * sin(m * 5 - v * 13)
    const q = width * (q0 + (q1 - q0) * min(1, max(0, (v - h0) / (h1 - h0)))) * (1 + fold) + 0.006
    return [[x + sin(a) * q, v * high, z + cos(a) * q], [sin(a), 0, cos(a)]]
  }
  if (open) {
    const top = (q) => high * (0.836 + 0.085 * (1 - q * q))
    const what = onions ? 'onions' : n.kind === 'baysalt' ? 'baysalt' : (fill >> 16) < 0xe0 ? 'corn' : 'meal'
    if (onions) {
      for (let i = 0; i < 14; i++) {
        const a = i * 2.4, d = sqrt((i + 0.4) / 14) * width * 0.72
        ware.onion(b, x + sin(a) * d, top(d / width) - 0.02, z + cos(a) * d, 1.1 + 0.3 * n.r(), tone(fill, 0.8 + 0.4 * n.r()), { turn: n.r() * 6, peel: i % 5 === 0 })
      }
      n.tell('The onions still have their dry roots and papery coats.')
    } else ware.pile(b, what, x, z, width * 0.86, top, 1, what === 'meal' ? 1.8 : 1.6)
  }
  ware.sackThings(b, open && !onions ? (fill >> 16) < 0xe0 ? 'corn' : n.kind === 'baysalt' ? 'baysalt' : 'meal' : null, x, 0, z, width, high, face, color)
}

// A dressed hide laid on the board, the grain side up, and hanging over its front edge.
// Origin at the board's top, middle. The outline has the stumps of the legs.
function skinModel(phase) {
  const grain = white, flesh = [1.9, 1.85, 1.75]
  const n = 15, m = 18
  const half = (t) => 0.3 + 0.022 * sin(t * 13 + phase) + 0.015 * sin(t * 29 + phase * 2) + 0.085 * (exp(-(((t - 0.13) / 0.07) ** 2)) + exp(-(((t - 0.84) / 0.07) ** 2)))
  // Distance along the hide from the back edge, then over the front.
  const path = (d) => {
    if (d < 0.82) return [0.008, -0.39 + d]
    const bend = min(1, (d - 0.82) / 0.07), a = bend * PI / 2
    const rest = max(0, d - 0.89)
    return [0.008 - 0.045 * (1 - cos(a)) - rest, 0.43 + 0.045 * sin(a) + rest * 0.08]
  }
  return model((part) => {
    part(n, m, (u, v) => {
      // Columns crowd the sides, to leave a narrow pale edge.
      const w = [-1, -0.955, -0.85, -0.72, -0.58, -0.43, -0.27, -0.1, 0.1, 0.27, 0.43, 0.58, 0.72, 0.85, 0.955, 1][round(u * n)]
      const end = 0.04 * sin(w * 5 + phase) - 0.05 * w * w
      const d = v * 1.34 + (v === 1 ? end : v === 0 ? -end * 0.5 : 0)
      let [y, z] = path(max(0, d))
      const x = w * half(v) * (1 + 0.04 * sin(v * 7 + w * 3))
      const ripple = (sin(x * 19 + d * 7 + phase) + sin(x * 8 - d * 17)) * 0.007
      if (d < 0.84) y += max(0, ripple)
      else z += ripple * 2
      const rim = u === 0 || u === 1 || v === 0 || v === 1
      const spine = exp(-((w * 3.4) ** 2))
      return [x, y, z, rim ? flesh : dim(grain, 1 + 0.14 * noise(x * 0.45, d * 0.45, phase) - 0.16 * spine + 0.05 * noise(x * 2.5, d * 2.5, phase) - 0.3 * exp(-(((d - 0.86) / 0.05) ** 2)))]
    })
  })
}
const hides = [skinModel(0.6), skinModel(2.9), skinModel(4.4)]
export const drapedHide = (b, x, y, z, color, i) => stamp(b, hides[i % 3], x, y, z, { color })

// ---- coop

export { sittingHen } from './victuals/poultry.js'

// A crate of laths on a board floor, 0.9 by 0.55 by 0.6, open to the eye
// between them. Origin at the ground, middle.
export function lathCrate(b, x, z) {
  const lath = 0xa57a45, frame = 0x7a5a32, w = 0.9, d = 0.6, h = 0.555
  b.box(x, 0.025, z, w, 0.04, d, frame, null, 'wood')
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) b.box(x + sx * (w / 2 - 0.018), h / 2, z + sz * (d / 2 - 0.018), 0.036, h, 0.036, frame, null, 'wood')
  for (const y of [0.075, h - 0.016]) {
    for (const s of [-1, 1]) {
      b.box(x, y, z + s * (d / 2 - 0.012), w - 0.07, 0.03, 0.022, frame, null, 'wood')
      b.box(x + s * (w / 2 - 0.012), y, z, 0.022, 0.03, d - 0.07, frame, null, 'wood')
    }
  }
  for (let i = 1; i < 10; i++)
    for (const s of [-1, 1]) b.box(x - w / 2 + i * w / 10, h / 2 + 0.01, z + s * (d / 2 - 0.012), 0.016, h - 0.05, 0.01, lath, [0, 0, 0.012 * sin(i * 3 + s)], 'wood')
  for (let i = 1; i < 6; i++)
    for (const s of [-1, 1]) b.box(x + s * (w / 2 - 0.012), h / 2 + 0.01, z - d / 2 + i * d / 6, 0.01, h - 0.05, 0.016, lath, null, 'wood')
  for (let i = 1; i < 6; i++) b.box(x, h - 0.004, z - d / 2 + i * d / 6, w - 0.02, 0.009, 0.022, lath, null, 'wood')
  for (let k = 0; k < 14; k++) b.box(x + 0.36 * sin(k * 2.4), 0.05, z + 0.22 * cos(k * 3.1), 0.11, 0.006, 0.008, 0xc8ae6a, [0, k * 1.3, 0])
}
