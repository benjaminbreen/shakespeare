// The food, wool, hides and vessels on the market standings, shaped to be
// looked at from half a metre. Sizes are in metres. Each shape is built once
// and stamped into the stall's batch with a colour at every point.
import * as T from 'three'
import { raw } from '../players/geometry.js'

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
  b.add(mesh, x, y, z, sx, sy, sz, color, typeof turn === 'number' ? [0, turn, 0] : turn, skin)
  const c = b.bins.get(skin).color
  for (let i = 0, j = c.length - tints.length; i < tints.length; i++, j++) c[j] *= tints[i] * k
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

// ---- bread

// A crusted dome. The base is pale where it lay on the oven floor and the
// cuts have opened to show a paler crumb.
function bake(long) {
  const R = 0.1, H = long ? 0.103 : 0.118, mid = 0.038
  const sx = long ? 1.65 : 1, sz = long ? 0.66 : 1
  const floorC = lin(0xd2a86c), side = lin(0xb0702f), top = lin(0x7b421a), crumb = lin(0xcf9f5c), lip = lin(0x5e3012)
  const uneven = (a) => 1 + 0.04 * sin(3 * a + 1) + 0.025 * sin(5 * a + 2)
  const height = (x, z) => {
    const c = min(1, hypot(x / sx, z / sz) / R) ** (1 / 0.6)
    return mid + (H - mid) * sqrt(max(0, 1 - c * c)) ** 0.9
  }
  return model((part) => {
    part(20, 9, (u, v) => {
      const a = u * TAU, p = (v - 0.5) * PI, s = sin(p)
      const r = R * abs(cos(p)) ** 0.6 * uneven(a)
      const x = r * sin(a) * sx, z = r * cos(a) * sz
      const y = s > 0 ? mid + (H - mid) * s ** 0.9 : mid * (1 - (-s) ** 0.45)
      const h = y / H
      const c = h < 0.35 ? mix(floorC, side, (h - 0.08) / 0.27) : mix(side, top, (h - 0.45) / 0.45)
      return [x, y, z, dim(c, 1 + 0.2 * noise(x * 1.7, y, z * 1.7))]
    })
    const cuts = long
      ? [-0.066, 0, 0.066].map((o) => [[o - 0.018, -0.038], [o + 0.018, 0.038]])
      : [[[-0.056, -0.009], [0.056, 0.01]], [[0.01, -0.056], [-0.009, 0.056]]]
    for (const [[ax, az], [bx, bz]] of cuts) {
      const len = hypot(bx - ax, bz - az), nx = -(bz - az) / len, nz = (bx - ax) / len
      part(8, 4, (u, v) => {
        const across = v * 2 - 1, w = 0.0095 * sin(PI * u) ** 0.7 * across
        const x = ax + (bx - ax) * u + nx * w, z = az + (bz - az) * u + nz * w
        const raise = [-0.001, 0.0022, 0.0006, 0.0022, -0.001][round(v * 4)]
        return [x, height(x, z) + raise, z, round(v * 4) % 4 === 0 ? top : round(v * 4) === 2 ? crumb : mix(crumb, lip, 0.45)]
      })
    }
  })
}
const cob = bake(false), bloomer = bake(true)
export const bread = (b, x, y, z, turn, k, long) => stamp(b, long ? bloomer : cob, x, y, z, { turn, k })

// ---- pie

// A raised coffin: walls leaning out, a pinched rim and a lid with a vent
// and pastry leaves.
const coffin = model((part) => {
  const pale = lin(0xbf8a48), gold = lin(0xc08236), brown = lin(0x7c4317), dark = lin(0x2a170a)
  part(32, 4, (u, v) => {
    const a = u * TAU, y = v * 0.092
    const r = 0.136 + 0.016 * v + 0.004 * sin(PI * v) + 0.0012 * sin(a * 12) * v
    const c = mix(pale, gold, v * 1.4)
    return [r * sin(a), y, r * cos(a), dim(mix(c, brown, (v - 0.75) * 2), (v ? 1 : 0.6) * (1 + 0.14 * noise(a * 0.11, y, 0)))]
  })
  part(60, 4, (u, v) => {
    const a = u * TAU, pinch = sin(a * 12), t = v * PI
    const r = 0.153 - 0.016 * (1 - cos(t)) / 2 * 1.5 + 0.003 * pinch * sin(t)
    const y = 0.09 + 0.018 * sin(t) * (1 + 0.16 * pinch)
    return [r * sin(a), y, r * cos(a), dim(mix(gold, brown, 0.35 + 0.65 * sin(t) * (0.6 + 0.4 * pinch)), 1 + 0.06 * pinch)]
  })
  const lid = (r) => 0.094 + 0.018 * (1 - (r / 0.131) ** 2)
  part(28, 4, (u, v) => {
    const a = u * TAU, r = 0.131 * (1 - v), y = lid(r)
    return [r * sin(a), y, r * cos(a), dim(mix(brown, gold, v * 2.2), 1.04 + 0.16 * noise(r * sin(a), 0, r * cos(a)))]
  })
  part(12, 3, (u, v) => {
    const a = u * TAU, r = [0.022, 0.015, 0.0095, 0][round(v * 3)]
    const y = [0.111, 0.119, 0.114, 0.1135][round(v * 3)]
    return [r * sin(a), y, r * cos(a), v > 0.5 ? dark : mix(gold, brown, 0.3)]
  })
  for (const turn of [0.5, 2.6, 4.7])
    part(6, 4, (u, v) => {
      const w = v * 2 - 1, long = 0.028 + 0.064 * u, wide = 0.024 * sin(PI * u) ** 0.75 * w
      const x = long * sin(turn) + wide * cos(turn), z = long * cos(turn) - wide * sin(turn)
      const rib = w ? 0 : 1
      return [x, lid(hypot(x, z)) + 0.0015 + (1 - w * w) * 0.005 * sin(PI * u) - rib * 0.002, z, dim(gold, rib ? 0.75 : 1.22)]
    })
})
export const pie = (b, x, y, z, turn, k) => stamp(b, coffin, x, y, z, { turn, k })

// ---- meat

// A roast goose on its back along the spit, the neck end towards +z.
const roast = model((part) => {
  const under = lin(0x70330d), gold = lin(0xb0621c), top = lin(0x7e380b), bone = lin(0xd6bc8e), twine = lin(0x8a6a3e)
  const skin = (y, k = 1) => dim(y > 0 ? mix(gold, top, y / 0.085) : mix(gold, under, -y / 0.07), k)
  const girth = (t) => sin(PI * t) ** 0.6 * (0.84 + 0.2 * sin(PI * min(1, t * 0.9)))
  part(20, 12, (u, v) => {
    const a = u * TAU, r = girth(v), z = -0.165 + 0.335 * v
    // The breast is high and divided along the keel.
    const up = max(0, cos(a)), keel = 1 - 0.09 * exp(-((sin(a) * 4) ** 2)) * up
    const x = 0.102 * r * sin(a), y = 0.087 * r * cos(a) * (1 + 0.16 * up * v) * keel
    return [x, y, z, skin(y, 1 + 0.2 * noise(x, y, z))]
  })
  for (const s of [-1, 1]) {
    const c = (u, v) => dim(mix(gold, top, v), 0.9 + 0.2 * sin(u * TAU))
    tube(part, [[0.052 * s, -0.015, -0.012], [0.084 * s, -0.004, -0.054], [0.082 * s, 0.022, -0.11], [0.054 * s, 0.05, -0.165], [0.042 * s, 0.062, -0.19]], [0.015, 0.046, 0.033, 0.016, 0.011], 9, c)
    tube(part, [[0.043 * s, 0.061, -0.188], [0.033 * s, 0.072, -0.212], [0.031 * s, 0.075, -0.222], [0.03 * s, 0.076, -0.228]], [0.009, 0.008, 0.013, 0], 7, bone)
    tube(part, [[0.07 * s, 0.022, 0.13], [0.104 * s, 0.006, 0.09], [0.113 * s, -0.01, 0.035], [0.1 * s, -0.016, -0.008], [0.082 * s, -0.012, -0.03]], [0.014, 0.027, 0.02, 0.011, 0.002], 8, (u, v) => skin(0.02, 0.85 + 0.3 * sin(u * TAU)), 0.7)
  }
  // The neck skin folded over, the pope's nose and the trussing thread.
  tube(part, [[0, 0.008, 0.15], [0, 0.012, 0.172], [0, 0.006, 0.19], [0, -0.004, 0.198]], [0.044, 0.03, 0.02, 0], 9, skin(0.03, 0.8))
  tube(part, [[0, -0.01, -0.15], [0, -0.004, -0.172], [0, 0.008, -0.192]], [0.028, 0.02, 0], 8, skin(-0.02))
  for (const z of [-0.045, 0.075]) {
    const r = girth((z + 0.165) / 0.335)
    tube(part, Array.from({ length: 19 }, (_, i) => {
      const a = i / 18 * TAU
      return [0.104 * r * sin(a), 0.093 * r * cos(a) * (1 + (cos(a) > 0 ? 0.11 * cos(a) : 0)), z + 0.012 * cos(a)]
    }), Array(19).fill(0.0017), 4, twine)
  }
})
export const roastGoose = (b, x, y, z) => stamp(b, roast, x, y, z)

// A leg of mutton, hung from the shank: origin at the bone end, the rump
// below. A cap of fat lies over the outer side.
const haunch = model((part) => {
  const red = lin(0x8a2a24), deep = lin(0x631a18), fat = lin(0xe2cda4), bone = lin(0xe6d8bc)
  const rows = [[-0.085, 0.022], [-0.115, 0.031], [-0.155, 0.043], [-0.2, 0.072], [-0.25, 0.098], [-0.31, 0.112], [-0.37, 0.108], [-0.42, 0.088], [-0.45, 0.066], [-0.453, 0]]
  part(20, rows.length - 1, (u, v) => {
    const j = round(v * (rows.length - 1)), a = u * TAU
    const [y, r] = rows[j]
    const x = r * sin(a) * (1 + 0.04 * sin(y * 40)), z = r * 0.82 * cos(a), h = 0.012 * sin(a) * sin(PI * v)
    // The fat stops in an uneven edge; seams of it run through the lean.
    const cover = cos(a - 1.9) - 0.62 + 0.3 * sin(y * 37 + a * 3) * sin(a * 2)
    let c = mix(red, deep, noise(x, y, z) * 0.9 + 0.2)
    if (j >= rows.length - 3) c = mix(red, deep, 0.15 + 0.4 * sin(a * 3))
    else c = mix(c, fat, cover * 3.2)
    if (j === rows.length - 3) c = mix(c, fat, 0.75)
    if (j < 2) c = mix(c, fat, 0.5)
    return [x + h, y, z, c]
  })
  tube(part, [[0, -0.002, 0], [0, -0.008, 0], [0, -0.022, 0], [0, -0.035, 0], [0, -0.095, 0]], [0, 0.021, 0.023, 0.013, 0.016], 9, bone)
})
export const legOfMutton = (b, x, y, z, o) => stamp(b, haunch, x, y, z, o)

// A forequarter of beef hung hock up: origin at the hock, ribs on +z.
const quarter = model((part) => {
  const red = lin(0x7d211c), deep = lin(0x4f100f), fat = lin(0xdcc498), bone = lin(0xe9dcc0)
  // y, half width, half depth, lean to the side
  const rows = [[0, 0, 0, 0], [-0.015, 0.038, 0.03, 0], [-0.08, 0.046, 0.038, 0.004], [-0.17, 0.09, 0.07, 0.012], [-0.27, 0.152, 0.098, 0.02], [-0.38, 0.166, 0.092, 0.012], [-0.48, 0.138, 0.07, 0], [-0.58, 0.148, 0.068, -0.012], [-0.69, 0.16, 0.066, -0.018], [-0.79, 0.15, 0.058, -0.02], [-0.87, 0.118, 0.044, -0.012], [-0.91, 0.07, 0.028, 0], [-0.925, 0, 0, 0.01]]
  const at = (y) => {
    let j = 1
    while (j < rows.length - 1 && rows[j][0] > y) j++
    const a = rows[j - 1], b = rows[j], t = (a[0] - y) / (a[0] - b[0])
    return a.map((v, i) => v + (b[i] - v) * t)
  }
  const face = (x, y) => {
    const [, w, d, lean] = at(y), s = (x - lean) / (w || 1)
    return d * sqrt(max(0, 1 - s * s)) ** 0.8
  }
  part(22, rows.length - 1, (u, v) => {
    const j = round(v * (rows.length - 1)), a = u * TAU
    const [y, w, d, lean] = rows[j]
    const x = lean + w * sp(sin(a), 0.85), z = d * sp(cos(a), 0.85)
    // Fat over the back, thick at the haunch; marbling on the inner face.
    const back = -cos(a) - 0.15 + 0.35 * sin(y * 23 + a * 2)
    let c = mix(red, deep, noise(x, y * 0.6, z) * 1.2 + 0.25)
    c = mix(c, fat, max(back * 2.5, (noise(x * 0.8, y * 1.3, z) - 0.45) * 2))
    if (j < 3) c = mix(c, fat, 0.55)
    return [x, y, z, c]
  })
  for (let k = 0; k < 6; k++) {
    const y0 = -0.43 - 0.07 * k
    const pts = [0, 1, 2, 3, 4, 5].map((i) => {
      const t = i / 5, [, w, , lean] = at(y0)
      const x = lean - w * 0.55 + w * 1.45 * t, y = y0 - 0.055 * t * t
      return [x, y, face(x, y) - 0.004]
    })
    tube(part, pts, [0.002, 0.007, 0.008, 0.008, 0.006, 0.002], 6, mix(bone, red, 0.38 + 0.03 * k))
  }
  // The cut shank bone.
  tube(part, [[0, 0.012, 0], [0, 0.008, 0], [0, -0.04, 0]], [0, 0.022, 0.02], 8, bone)
})
export const sideOfBeef = (b, x, y, z, o) => stamp(b, quarter, x, y, z, o)

// A flitch: a flat side of pig. The face towards +z is streaked, the back is
// rind. Origin at the middle of the top edge.
const flitch = model((part) => {
  const rind = lin(0x6a421f), fat = lin(0xc4a876), pink = lin(0x84483a), dark = lin(0x6b3529)
  const width = (t) => 0.145 + 0.02 * sin(t * 3.4 + 0.4) + 0.008 * sin(t * 13) - 0.04 * max(0, 0.16 - t) / 0.16
  const edge = (s, t) => [s * width(t) + 0.008 * sin(t * 6), -0.7 * t - (t === 1 ? 0.022 * sin(s * 4 + 1) : 0)]
  // Back fat down one side, then the lean of the loin and the belly with a
  // thin seam between, and a little fat again at the other edge.
  const bands = [[0, rind], [0.05, rind], [0.07, fat], [0.23, fat], [0.27, pink], [0.36, dark], [0.46, pink], [0.55, pink], [0.57, fat], [0.6, fat], [0.62, pink], [0.72, dark], [0.86, pink], [0.89, fat], [0.96, fat], [1, rind]]
  part(bands.length - 1, 10, (u, v) => {
    const i = round(u * (bands.length - 1)), [at, c] = bands[i]
    const s = at * 2 - 1 + (i && i < bands.length - 1 ? 0.09 * sin(v * 9 + at * 8) + 0.04 * sin(v * 23 + at * 21) : 0)
    const [x, y] = edge(s, v)
    const salt = 1 + 0.16 * noise(x, y * 0.5, at) - (v === 0 || v === 1 ? 0.35 : 0)
    return [x, y, 0.036 - 0.012 * abs(at * 2 - 1) ** 4, dim(c, salt)]
  })
  part(6, 10, (u, v) => {
    const [x, y] = edge(u * 2 - 1, v)
    return [x, y, -0.036 + 0.01 * abs(u * 2 - 1) ** 4, dim(rind, 1 + 0.2 * noise(x, y, 0))]
  })
  // The edge all round, with a line of lean between the rind and the fat.
  const round4 = [
    ...Array.from({ length: 10 }, (_, i) => [-1, i / 10]),
    ...Array.from({ length: 6 }, (_, i) => [i / 3 - 1, 1]),
    ...Array.from({ length: 10 }, (_, i) => [1, 1 - i / 10]),
    ...Array.from({ length: 6 }, (_, i) => [1 - i / 3, 0]),
    [-1, 0],
  ]
  const depth = [[0.026, fat], [0.008, fat], [0.002, pink], [-0.012, pink], [-0.018, fat], [-0.026, rind]]
  part(round4.length - 1, depth.length - 1, (u, v) => {
    const i = round(u * (round4.length - 1)), [z, c] = depth[round(v * (depth.length - 1))]
    const [s, t] = round4[i], [x, y] = edge(s, t)
    return [x, y, z, dim(c, 1 + 0.12 * sin(i * 2.3))]
  })
  tube(part, [[-0.014, -0.02, 0.038], [-0.006, 0.035, 0], [0.008, 0.035, 0], [0.016, -0.02, 0.038]], [0.004, 0.004, 0.004, 0.004], 5, lin(0x9a7444))
})
export const baconFlitch = (b, x, y, z, o) => stamp(b, flitch, x, y, z, o)

// ---- birds

// A bird hung by its feet, origin between them. `plumage` takes the colour
// of its skin or feathers; `trim` has its own colours.
function fowl(goose, plucked) {
  const s = goose ? 1.3 : 1
  const neck = goose ? 0.34 : 0.16
  const leg = lin(goose ? 0xc4722a : 0xb3934e), beak = lin(goose ? 0xd08130 : 0xbfa268), red = lin(0x8c2a20)
  const low = -0.46 * s - neck
  const plumage = model((part) => {
    const rows = [[-0.14, 0], [-0.165, 0.38], [-0.21, 0.74], [-0.27, 0.96], [-0.33, 1], [-0.39, 0.88], [-0.44, 0.6], [-0.47, 0.3], [-0.48, 0]]
    const shadeAt = (x, y, z) => dim(white, 1 + (plucked ? 0.07 : 0.16) * noise(x * 1.4, y * 1.4, z * 1.4) - 0.14 * max(0, -z / (0.09 * s)))
    part(14, rows.length - 1, (u, v) => {
      const [y, r] = rows[round(v * (rows.length - 1))], a = u * TAU
      const x = 0.105 * s * r * sin(a), z = 0.088 * s * r * cos(a)
      return [x, y * s, z, shadeAt(x, y, z)]
    })
    for (const d of [-1, 1]) {
      // A thigh, then the wing lying along the side, shoulder lowest.
      tube(part, [[d * 0.05 * s, -0.24 * s, 0], [d * 0.058 * s, -0.17 * s, 0.004], [d * 0.056 * s, -0.125 * s, 0]], [0.042 * s, 0.028 * s, 0.012 * s], 7, dim(white, 0.92))
      const wing = [[d * 0.07 * s, -0.445 * s, 0.01], [d * 0.107 * s, -0.385 * s, 0.012], [d * 0.118 * s, -0.3 * s, 0.006], [d * 0.109 * s, -0.22 * s, -0.012], [d * 0.085 * s, -0.14 * s, -0.035]]
      tube(part, wing, [0.012, 0.052 * s, 0.06 * s, 0.04 * s, 0.002], 8, (u, v) => dim(white, 0.9 + 0.08 * sin(u * TAU * 2 + v * 9)), 0.32)
      if (!plucked)
        for (const [at, wide, long] of [[-0.39, 0.048, 0.07], [-0.32, 0.056, 0.085], [-0.245, 0.042, 0.11]])
          part(10, 2, (u, v) => {
            const w = u * 2 - 1, tip = v * long * s * (1 + (round(u * 10) % 2 ? -0.28 : 0.08))
            const y = at * s + tip + 0.018 * s * w * w
            return [d * (0.126 - 0.02 * w * w - 0.016 * v * (at > -0.3 ? 1.6 : 0.5)) * s, y, w * wide * s + 0.004, dim(white, [0.62, 1.02, 0.74][round(v * 2)])]
          })
    }
    // The tail, uppermost.
    part(10, 2, (u, v) => {
      const w = u * 2 - 1, spread = 0.02 + v * (plucked ? 0.014 : 0.06)
      const y = -0.165 * s + v * s * (plucked ? 0.04 : 0.085) * (1 - 0.3 * w * w) * (round(u * 10) % 2 ? 0.82 : 1)
      return [w * spread * s, y, -0.035 * s - 0.02 * v * s + 0.012 * w * w, dim(white, 0.95 - 0.25 * v)]
    })
    tube(part, [[0, -0.43 * s, 0], [0, -0.47 * s - neck * 0.25, -0.006], [0, -0.46 * s - neck * 0.6, 0], [0.008, low + 0.015, 0.018], [0.018, low - 0.02, 0.035]],
      [0.044 * s, 0.025 * s, 0.018 * s, 0.019 * s, 0.022 * s], 9, (u, v) => dim(white, 0.94 + 0.08 * sin(v * 20)))
    lump(part, [0.02, low - 0.033, 0.043], [0.028 * s, 0.033 * s, 0.033 * s], 10, 6, white)
  })
  const trim = model((part) => {
    for (const d of [-1, 1]) {
      tube(part, [[d * 0.056 * s, -0.135 * s, 0], [d * 0.046 * s, -0.075 * s, 0.002], [d * 0.033, -0.012, 0.002], [d * 0.036, 0.006, 0.004]], [0.012 * s, 0.009 * s, 0.009 * s, 0.006], 6, leg)
      for (const [tx, tz] of [[-0.02, 0.03], [0.006, 0.042], [0.028, 0.02]])
        tube(part, [[d * 0.034, -0.008, 0.002], [d * 0.034 + tx * 0.6 * s, 0.006, tz * 0.6 * s], [d * 0.034 + tx * s, -0.004, tz * s]], [0.006, 0.0045, 0.001], 4, leg)
      lump(part, [0.02 + d * 0.026 * s, low - 0.03, 0.05], [0.004, 0.004, 0.004], 6, 4, lin(0x1c120c))
    }
    // The cord round both shanks.
    tube(part, Array.from({ length: 13 }, (_, i) => [0.048 * cos(i / 12 * TAU), -0.028 + 0.004 * sin(i), 0.016 * sin(i / 12 * TAU)]), Array(13).fill(0.0045), 4, lin(0x9a7444))
    tube(part, [[0, -0.028, 0], [0, 0.015, 0], [0, 0.052, 0]], [0.0045, 0.0045, 0.0045], 4, lin(0x9a7444))
    const bill = goose ? 0.066 : 0.042
    tube(part, [[0.022, low - 0.044, 0.062], [0.024, low - 0.06, 0.068 + bill * 0.45], [0.025, low - 0.072, 0.068 + bill]], [(goose ? 0.018 : 0.012), (goose ? 0.012 : 0.006), 0.001], 7, beak, goose ? 1 : 0.8)
    if (goose) return
    // Comb along the crown and wattles under the beak.
    part(10, 1, (u, v) => {
      const a = 0.25 + u * 1.9, tooth = round(u * 10) % 2 ? 1 : 0.5
      const r = 0.031 + v * 0.02 * tooth * sin(PI * (0.1 + 0.8 * u))
      return [0.021, low - 0.033 + r * sin(a), 0.043 + r * cos(a) * 1.05, red]
    })
    for (const d of [-1, 1]) lump(part, [0.022 + d * 0.008, low - 0.078, 0.064], [0.006, 0.02, 0.011], 7, 5, red)
  })
  return { plumage, trim }
}
const birds = {
  fowl: [fowl(false, false), fowl(false, true)],
  goose: [fowl(true, false), fowl(true, true)],
}
export function hungBird(b, x, y, z, color, goose, plucked, turn) {
  const bird = birds[goose ? 'goose' : 'fowl'][plucked ? 1 : 0]
  stamp(b, bird.plumage, x, y, z, { color, turn })
  stamp(b, bird.trim, x, y, z, { turn })
}

// A plucked bird laid on its back, legs drawn towards +z. Origin on the board.
const dressedBird = model((part) => {
  const shadeAt = (x, y, z) => dim(white, 0.82 + 3 * max(0, y) + 0.08 * noise(x * 1.5, y, z * 1.5))
  part(16, 10, (u, v) => {
    const a = u * TAU, r = sin(PI * v) ** 0.65 * (1.06 - 0.22 * v)
    const up = max(0, cos(a)), x = 0.1 * r * sin(a), y = 0.066 * r * cos(a) * (cos(a) > 0 ? 1.12 : 1), z = -0.14 + 0.27 * v
    return [x, 0.068 + y - 0.008 * exp(-((sin(a) * 4) ** 2)) * up * r, z, shadeAt(x, y, z)]
  })
  for (const d of [-1, 1]) {
    tube(part, [[d * 0.05, 0.075, 0.02], [d * 0.08, 0.085, 0.072], [d * 0.066, 0.095, 0.122], [d * 0.04, 0.088, 0.17], [d * 0.033, 0.084, 0.19]], [0.015, 0.038, 0.026, 0.012, 0.009], 8, dim(white, 0.95))
    tube(part, [[d * 0.033, 0.084, 0.188], [d * 0.026, 0.078, 0.225], [d * 0.022, 0.068, 0.24]], [0.008, 0.007, 0], 6, [0.8, 0.62, 0.3])
    tube(part, [[d * 0.07, 0.078, -0.1], [d * 0.104, 0.07, -0.05], [d * 0.108, 0.055, 0.005], [d * 0.088, 0.048, 0.045]], [0.012, 0.024, 0.016, 0.003], 7, dim(white, 0.9), 0.7)
  }
  tube(part, [[0, 0.06, -0.125], [0, 0.04, -0.162], [0.02, 0.022, -0.182]], [0.032, 0.018, 0.012], 7, dim(white, 0.9))
})
export const layBird = (b, x, y, z, color, turn) => stamp(b, dressedBird, x, y, z, { color, turn })

// ---- dairy

// A pressed wheel with soft edges, a sunken top and the weave of its cloth.
// `cut` leaves out a wedge facing +z.
function wheel(cut) {
  const rind = lin(0xc99f52), top = lin(0xd4b066), paste = lin(0xf0d992)
  const rows = [[0, 0], [0, 0.86], [0.08, 0.965], [0.22, 1], [0.5, 1.025], [0.8, 1], [0.93, 0.965], [1, 0.87], [0.945, 0.55], [0.935, 0]]
  const from = cut ? 0.42 : 0, sweep = TAU - 2 * from
  return model((part) => {
    const nu = 32
    part(nu, rows.length - 1, (u, v) => {
      const a = from + u * sweep, j = round(v * (rows.length - 1)), [h, r] = rows[j]
      const weave = j > 6 ? 0.07 * (round(u * nu) % 2 ? 1 : -1) * (j % 2 ? 1 : -0.6) : 0
      const c = j > 6 ? top : rind
      return [r * sin(a), h, r * cos(a), dim(c, (j < 2 ? 0.75 : 1) + weave + 0.13 * noise(sin(a) * r * 0.2, h * 0.1, cos(a) * r * 0.2) - (j === 7 ? 0.16 : 0))]
    })
    if (!cut) return
    for (const a of [from, TAU - from])
      part(2, rows.length - 1, (u, v) => {
        const j = round(v * (rows.length - 1)), [h, r] = rows[j], k = round(u * 2)
        const y = j < 2 ? 0.02 * j : j > 7 ? rows[j][0] : h
        const out = [0, 0.93, 1][k] * r
        return [out * sin(a), y, out * cos(a), k === 2 ? rind : dim(paste, k ? 1 : 0.9)]
      })
  })
}
const whole = wheel(false), broached = wheel(true)
export const cheeseWheel = (b, x, y, z, radius, high, k, turn, cut) =>
  stamp(b, cut ? broached : whole, x, y, z, { sx: radius, sy: high, sz: radius, k, turn })

// A block of butter with rounded edges, patted into ridges, one end cut.
const block = model((part) => {
  const butter = lin(0xecd278)
  lump(part, [0, 0.045, 0], [0.1, 0.045, 0.065], 32, 16, (x, y) => dim(butter, y < -0.02 ? 0.82 : 1 + 0.05 * sin(x * 190) * (y > 0.02 ? 1 : 0)), {
    e1: 0.3, e2: 0.22, bump: (x, y, z) => (y > 0.025 ? 0.025 * sin(x * 190) : 0) + 0.015 * noise(x, y, z),
  })
})
export const butterBlock = (b, x, y, z, turn) => stamp(b, block, x, y, z, { turn })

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
// An egg lying along z, one end more pointed.
const egg = model((part) => {
  part(9, 6, (u, v) => {
    const a = u * TAU, p = (v - 0.5) * PI, z = 0.036 * sin(p)
    const r = 0.026 * cos(p) * (1 - 0.14 * sin(p))
    return [r * sin(a), r * cos(a), z, dim(white, 0.86 + 0.14 * max(0, cos(a)))]
  })
})
export function eggsInStraw(b, x, y, z, colors) {
  stamp(b, eggBasket, x, y, z)
  stamp(b, litter, x, y, z)
  colors.forEach((color, i) => {
    const t = i * 2.4, d = 0.14 * sqrt(i / colors.length)
    stamp(b, egg, x + cos(t) * d, y + 0.128 + 0.004 * sin(i * 2), z + sin(t) * d, { color, turn: [0.14 * sin(i * 3), t, 0] })
  })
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
export const rootCrop = (b, x, y, z, turn, pale, k = 1, size = 1) =>
  stamp(b, pale ? parsnip : carrot, x, y, z, { turn, k, size })
export function basketOfRoots(b, x, y, z, turn = 0) {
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
export const herbBunch = (b, x, y, z, turn, k) => stamp(b, posy, x, y, z, { turn, k })

// The bed of soil and small roots under the ones on top.
const bedding = model((part) => {
  part(20, 3, (u, v) => {
    const a = u * TAU, r = 0.285 * (1 - v)
    const y = 0.11 + 0.055 * sqrt(v) + 0.012 * noise(r * sin(a), 0, r * cos(a))
    return [r * sin(a), y, r * cos(a), dim(lin(0x6a4a2c), 0.8 + 0.3 * noise(a, r, 1))]
  })
})
export const rootBed = (b, x, y, z) => stamp(b, bedding, x, y, z)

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
  stamp(b, stavesModel, x, y, z, { skin: 'wood' })
  stamp(b, hoops, x, y, z)
  stamp(b, heap ? heaped : level, x, y, z, { color })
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
export const fleece = (b, x, y, z, color, turn) => stamp(b, fleeceModel, x, y, z, { color, turn })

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
export const woolpack = (b, x, y, z, color, turn) => stamp(b, packModel, x, y, z, { color, turn, skin: 'cloth' })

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
  stamp(b, fill == null ? tied : slack, x, 0, z, { ...size, color, skin: 'cloth' })
  if (fill == null) stamp(b, tie, x, 0, z, { ...size, color: cord })
  else stamp(b, contents, x, 0, z, { ...size, color: fill })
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

// A sitting hen, facing +z. `plumage` takes its colour.
const hen = {
  plumage: model((part) => {
    lump(part, [0, 0.1, -0.01], [0.085, 0.085, 0.12], 12, 8, (x, y, z) => dim(white, 0.9 + 1.4 * y + 0.12 * noise(x, y, z)), {
      bump: (x, y, z) => (z < 0 ? max(0, y) * -z * 18 : 0),
    })
    tube(part, [[0, 0.13, 0.06], [0, 0.19, 0.095], [0, 0.232, 0.108]], [0.05, 0.03, 0.026], 8, white)
    lump(part, [0, 0.24, 0.112], [0.027, 0.028, 0.032], 8, 5, white)
    part(8, 2, (u, v) => {
      const w = u * 2 - 1, spread = v * 0.045
      return [w * spread, 0.14 + v * 0.11 * (1 - 0.3 * w * w), -0.1 - v * 0.045, dim(white, 0.85 - 0.25 * v)]
    })
  }),
  trim: model((part) => {
    tube(part, [[0, 0.238, 0.14], [0, 0.23, 0.158], [0, 0.222, 0.17]], [0.01, 0.005, 0], 6, lin(0xbf9a58))
    part(8, 1, (u, v) => [0, 0.262 + v * (round(u * 8) % 2 ? 0.026 : 0.008), 0.088 + 0.048 * u, lin(0x8c2a20)])
    lump(part, [0, 0.212, 0.138], [0.006, 0.013, 0.007], 6, 4, lin(0x8c2a20))
    for (const d of [-1, 1]) lump(part, [d * 0.026, 0.247, 0.124], [0.0045, 0.0045, 0.0045], 6, 4, lin(0x1c120c))
  }),
}
export function sittingHen(b, x, y, z, color, turn) {
  stamp(b, hen.plumage, x, y, z, { color, turn })
  stamp(b, hen.trim, x, y, z, { turn })
}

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
