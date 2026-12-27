// Cheese, butter and eggs.
import { of, on, strokes, fly, merchant } from '../../things/fine/details.js'
import { tube, path } from '../shapes.js'
import { TAU, lin, dim, mix, clamp, noise, grain, white, spot, forms, model, stamp, limb, lump, coarser } from './kit.js'

const { sin, cos, abs, min, max, sqrt, hypot, floor, round, PI } = Math

// ---- cheese

// A pressed wheel one metre across the half and one high: soft edges, a
// sunken top and the weave of its cloth. A broached one has a wedge out,
// facing +z.
const wheelRows = [[0, 0], [0, 0.86], [0.08, 0.965], [0.22, 1], [0.5, 1.025], [0.8, 1], [0.93, 0.965], [1, 0.87], [0.945, 0.55], [0.935, 0]]
const wheels = forms((part, form, cut, fine) => {
  const rind = lin(form === 'green' ? 0xb4b066 : form === 'old' ? 0xb08438 : 0xc99f52)
  const top = lin(form === 'green' ? 0xc4c07a : form === 'old' ? 0xbc9448 : 0xd4b066), paste = lin(0xf0d992)
  const from = cut ? 0.42 : 0, sweep = TAU - 2 * from
  const nu = fine ? 72 : 24
  part(nu, wheelRows.length - 1, (u, v) => {
    const a = from + u * sweep, j = round(v * (wheelRows.length - 1)), [h, r] = wheelRows[j]
    const weave = j > 6 ? 0.04 * (round(u * nu) % 2 ? 1 : -1) * (j % 2 ? 1 : -0.6) : 0
    let c = j > 6 ? top : rind
    const x = r * sin(a), z = r * cos(a)
    // A bloom of mould on an old cheese.
    if (form === 'old') c = mix(c, lin(0xb8c0a8), (grain(x * 4, h * 3, z * 4) - 0.55) * 3)
    // The folds of the cloth it was pressed in, down the side.
    const fold = fine && j > 1 && j < 7 ? 0.14 * max(0, 1 - abs(((a * 3.1) % 1) - 0.5) * 9) : 0
    return [x, h, z, dim(c, (j < 2 ? 0.75 : 1) + weave - fold + 0.13 * noise(x * 0.2, h * 0.1, z * 0.2) - (j === 7 ? 0.16 : 0))]
  })
  if (!cut) return
  for (const a of [from, TAU - from])
    part(fine ? 16 : 2, wheelRows.length - 1, (u, v) => {
      const j = round(v * (wheelRows.length - 1)), [h, r] = wheelRows[j]
      const y = j < 2 ? 0.02 * j : j > 7 ? wheelRows[j][0] : h
      const out = min(1, u * 1.08) * r
      return [out * sin(a), y, out * cos(a), u > 0.92 ? rind : dim(paste, 0.9 + 0.1 * u + (fine ? 0.1 * grain(out * 9, y * 9, a) : 0))]
    })
})
export function cheeseWheel(b, x, y, z, radius, high, k, turn, cut) {
  const h = spot(b, x, y, z)
  const form = cut ? 'plain' : ['plain', 'old', 'plain', 'green', 'old', 'plain'][floor(h * 6)]
  const R = radius * (cut ? 1 : 0.94 + 0.12 * ((h * 13) % 1))
  const s = { sx: R, sy: high, sz: R, k, turn }
  stamp(b, wheels(form, cut ? 1 : 0, b.near ? 1 : 0), x, y, z, s)
  // Rushes wound about a green cheese.
  if (form === 'green')
    for (const t of [0.24, 0.72]) tube(b, path(b.near ? 60 : 12, (u) => [x + sin(u * TAU) * R * (1.02 + 0.006 * sin(u * 80)), y + high * (t + 0.025 * sin(u * TAU * 3 + t * 9)), z + cos(u * TAU) * R * (1.02 + 0.006 * sin(u * 80))]), 0.0032, 0x6e7434)
  const n = b.near
  if (!n) return
  const Y = high * 0.945 + 0.0006
  b.local(x, y, z, 0, () => {
    if (form === 'old') n.tell('A grey-green bloom has grown on the rind.')
    if (form === 'green') n.tell('It is a young cheese, bound about with rushes.')
    if (cut) {
      // Small holes in the cut paste.
      for (const a of [0.42, TAU - 0.42]) for (let i = 0; i < 14; i++) {
        const d = R * n.between(0.12, 0.82), yy = high * n.between(0.15, 0.82), s = n.between(0.0028, 0.0065)
        const into = a < PI ? -0.0004 : 0.0004
        b.ball(sin(a) * d + cos(a) * into, yy, cos(a) * d - sin(a) * into, s, s * 0.8, s, 0xc4a656)
      }
      n.tell('A wedge has been sold from it, and the cut shows small holes in the paste.')
    }
    if (!cut && n.some(0.55)) {
      // The maker's stamp pressed into the top.
      const mark = merchant(n.r), size = R * 0.55, cx = n.between(-0.1, 0.1) * R, cz = R * 0.12
      b.local(cx, Y, cz, n.between(-0.3, 0.3), () => {
        strokes(b, mark, { size, thick: 0.004, high: 0.0014, color: 0x7a5418, stuff: 'rind' })
        strokes(b, [path(20, (t) => [0.66 * sin(t * TAU), 0.66 * cos(t * TAU)])], { size, thick: 0.0028, high: 0.0012, color: 0x8a6420, stuff: 'rind' })
      })
      n.tell('A maker’s mark is stamped into the top.')
    } else if (!cut && n.some(0.6)) {
      // Where the taster drew out a core and put it back.
      const cx = 0.3 * R, cz = 0.4 * R
      of(b, 'rind', () => b.cyl(cx, Y + 0.0012, cz, 0.012, 0.012, 0.003, 0x8a6420, 18))
      of(b, 'wax', () => b.cyl(cx, Y + 0.0024, cz, 0.0096, 0.0096, 0.003, 0xf0dc9c, 18))
      n.tell('A round plug shows where a buyer has tasted it.')
    }
    if (n.some(0.22)) {
      const a = n.between(-0.5, 0.5) + (cut ? 0.95 : 0), px = sin(a) * R, pz = cos(a) * R
      for (let i = -2; i <= 2; i++) {
        const t = a + i * 0.05
        b.rod([sin(t) * R * 1.028, high * 0.26, cos(t) * R * 1.028], [sin(t) * R * 1.02, high * 0.06, cos(t) * R * 1.02], 0.0017, 0xf0dc9c, 5, 0.0026)
      }
      for (let i = 0; i < 9; i++) b.ball(px * 1.12 + n.between(-0.02, 0.02), 0.002, pz * 1.12 + n.between(-0.012, 0.012), 0.005, 0.003, 0.004, 0xf0dc9c)
      n.tell('Something with small teeth has been at the foot of it.')
    }
    if (n.level === 1 && n.some(0.1)) {
      on(b, [-0.35 * R, Y, 0.2 * R], [0, 1, 0], n.r() * 6, () => fly(b))
      n.tell('A fly has settled on top.')
    }
  })
}

// ---- butter

// A square block patted into ridges, or a round pat with a print on it, on
// dock leaves.
const blocks = forms((part, form, fine) => {
  const butter = lin(0xecd278)
  if (form === 'block') {
    lump(part, [0, 0.045, 0], [0.1, 0.045, 0.065], fine ? 64 : 24, fine ? 32 : 10, (x, y) => dim(butter, y < -0.02 ? 0.82 : 1 + 0.06 * sin(x * 190) * (y > 0.02 ? 1 : 0)), {
      e1: 0.3, e2: 0.22, bump: (x, y, z) => (y > 0.025 ? 0.03 * sin(x * 190) : 0) + 0.015 * noise(x, y, z),
    })
  } else {
    // Round, the sides marked by the wooden pats.
    const rows = [[0, 0], [0, 0.07], [0.008, 0.082], [0.05, 0.078], [0.064, 0.068], [0.07, 0.05], [0.071, 0]]
    part(fine ? 72 : 20, rows.length - 1, (u, v) => {
      const a = u * TAU, j = round(v * (rows.length - 1)), [y, r] = rows[j]
      const flute = j > 1 && j < 5 ? 0.0028 * sin(a * 22) : 0
      return [(r + flute) * sin(a), y, (r + flute) * cos(a), dim(butter, (j < 2 ? 0.82 : 1) + flute * 30)]
    })
  }
})
const dock = forms((part, fine) => {
  const green = lin(0x4f6a2c), rib = lin(0x93a45c)
  part(fine ? 24 : 6, fine ? 24 : 5, (u, v) => {
    const w = u * 2 - 1, z = -0.14 + 0.29 * v, half = 0.1 * sin(PI * clamp(v * 0.92 + 0.04)) ** 0.75
    const wave = fine ? 0.004 * sin(v * 31 + w * 4) * abs(w) : 0
    const vein = abs(w) < 0.07 || (fine && abs(((v * 7 - abs(w) * 1.6) % 1 + 1) % 1 - 0.5) < 0.06)
    return [half * w, 0.0022 + wave + 0.008 * w * w, z, vein ? rib : dim(green, 0.9 + 0.25 * grain(w * 6, v * 9, 1))]
  })
})
const prints = {
  rose: (b, y) => {
    for (let i = 0; i < 5; i++) b.ball(sin((i / 5) * TAU) * 0.02, y, cos((i / 5) * TAU) * 0.02, 0.022, 0.007, 0.022, 0xf2da82)
    b.ball(0, y + 0.002, 0, 0.014, 0.008, 0.014, 0xd8b852)
  },
  sheaf: (b, y) => {
    for (let i = -3; i <= 3; i++) {
      b.rod([i * 0.0026, y, 0.028], [i * 0.0012, y + 0.001, 0.004], 0.0017, 0xf2da82, 5)
      b.rod([i * 0.0012, y + 0.001, 0.004], [i * 0.0085, y, -0.02], 0.0017, 0xf2da82, 5)
      b.ball(i * 0.01, y, -0.026 + 0.003 * abs(i), 0.007, 0.006, 0.014, 0xf2da82, [0, -i * 0.25, 0])
    }
    b.rod([-0.009, y + 0.003, 0.004], [0.009, y + 0.003, 0.004], 0.0022, 0xd8b852, 6)
  },
  cow: (b, y) => {
    b.ball(-0.004, y, 0.002, 0.04, 0.007, 0.022, 0xf2da82)
    b.ball(0.022, y, -0.008, 0.016, 0.007, 0.012, 0xf2da82)
    for (const x of [-0.018, -0.01, 0.006, 0.013]) b.rod([x, y + 0.001, 0.008], [x, y + 0.001, 0.028], 0.0022, 0xf2da82, 5)
    for (const x of [0.022, 0.029]) b.rod([x, y + 0.001, -0.012], [x + 0.002, y + 0.001, -0.022], 0.0012, 0xd8b852, 5)
    b.rod([-0.024, y + 0.001, 0], [-0.032, y + 0.001, 0.018], 0.0013, 0xd8b852, 5)
    b.rod([-0.034, y, 0.031], [0.034, y, 0.031], 0.0016, 0xd8b852, 5)
  },
}
export function butterBlock(b, x, y, z, turn) {
  const h = spot(b, x, y, z), form = h < 0.55 ? 'round' : 'block'
  b.local(x, y, z, turn, () => {
    stamp(b, dock(b.near ? 1 : 0), 0, 0, 0, { turn: 0.5 + h })
    stamp(b, blocks(form, b.near ? 1 : 0), 0, 0.004, 0, {})
    const n = b.near
    if (!n) return
    n.tell('A dock leaf is laid under it to keep it clean.')
    if (form === 'round') {
      const which = n.pick(['rose', 'sheaf', 'cow'])
      prints[which](b, 0.076)
      tube(b, path(36, (t) => [0.043 * sin(t * TAU), 0.0755, 0.043 * cos(t * TAU)]), 0.0022, 0xf2da82)
      n.tell({ rose: 'The top is printed with a rose.', sheaf: 'The top is printed with a sheaf of wheat.', cow: 'The top is printed with a cow.' }[which])
    } else if (n.some(0.5)) {
      // A thin slice taken off the end leans beside it, showing the grain.
      b.box(0.122, 0.04, 0.004, 0.012, 0.074, 0.108, 0xf6e294, [0, 0, 0.3])
      n.tell('A slice has been cut from one end for a buyer to taste.')
    }
  })
}

// ---- eggs

// An egg lying along z, one end more pointed.
const eggShape = forms((part, fine) => {
  part(fine ? 24 : 9, fine ? 16 : 6, (u, v) => {
    const a = u * TAU, p = (v - 0.5) * PI, z = 0.029 * sin(p)
    const r = 0.022 * cos(p) * (1 - 0.14 * sin(p))
    return [r * sin(a), r * cos(a), z, dim(white, 0.9 + 0.1 * max(0, cos(a)))]
  })
})
const shells = [0xfff0d0, 0xf2cc92, 0xd4925a, 0xf6dcae, 0xe6c494]
export function layEggs(b, x, y, z, colors) {
  coarser(b, 0.3, () => {
    const n = b.near, cracked = n ? floor(n.r() * colors.length) : -1, crack = n && n.some(0.6)
    const feathered = n ? floor(n.r() * colors.length) : -1
    colors.forEach((color, i) => {
      const t = i * 2.4, d = 0.14 * sqrt(i / colors.length), h = spot(b, x, y, z, i + 1)
      const ex = x + cos(t) * d, ey = y + 0.122 + 0.004 * sin(i * 2), ez = z + sin(t) * d
      const turn = [0.2 * sin(i * 3), t + h * 4, 0], size = 0.92 + 0.18 * ((h * 7) % 1)
      stamp(b, eggShape(n ? 1 : 0), ex, ey, ez, { color: shells[floor(h * shells.length)], turn, size })
      if (!n) return
      const top = ey + 0.0222 * size
      // Speckles, mostly on the browner ones.
      if (h > 0.55)
        for (let k = 0; k < 9; k++) {
          const a = n.between(-1.3, 1.3), along = n.between(-0.019, 0.019), r = 0.0215 * size * sqrt(1 - (along / 0.031) ** 2), s = n.between(0.0014, 0.0032)
          const c = cos(turn[1]), sn = sin(turn[1]), px = sin(a) * r
          b.ball(ex + px * c + along * sn, ey + cos(a) * r, ez - px * sn + along * c, s, s * 0.35, s, 0x6e4a2a, [0, 0, -a])
        }
      if (i === cracked && crack) {
        const pts = [[-0.013, -0.006], [-0.006, 0.001], [-0.002, -0.004], [0.004, 0.003], [0.008, -0.001], [0.015, 0.004]]
        for (let k = 1; k < pts.length; k++) {
          const at = ([px, pz]) => [ex + px, ey + 0.0224 * size * sqrt(max(0, 1 - (px / 0.022) ** 2 - (pz / 0.029) ** 2)) + 0.0004, ez + pz]
          b.rod(at(pts[k - 1]), at(pts[k]), 0.00075, 0x4a3520, 4)
        }
        n.tell('One egg is cracked.')
      }
      if (i === feathered) {
        of(b, 'feather', () => {
          b.ball(ex + 0.006, top + 0.001, ez + 0.002, 0.01, 0.0016, 0.038, 0x9a6a3a, [0.1, 0.9, 0])
          b.rod([ex - 0.012, top + 0.0012, ez - 0.012], [ex + 0.022, top + 0.0022, ez + 0.016], 0.0006, 0xe8dcc0, 4)
        })
        n.tell('A brown feather is stuck to one of the shells.')
      }
    })
    if (n)
      of(b, 'straw', () => {
        for (let i = 0; i < 110; i++) {
          const a = n.r() * TAU, d = n.between(i < 60 ? 0.1 : 0.02, 0.185), t = a + PI / 2 + n.between(-0.6, 0.6), l = n.between(0.025, 0.055)
          const px = x + sin(a) * d, pz = z + cos(a) * d, py = y + (d < 0.13 ? 0.104 : 0.108) + n.between(0, 0.006)
          // A flat stem: four corners, seen from above.
          const rise = n.between(0, 0.012), sx = cos(t) * 0.0016, sz = -sin(t) * 0.0016
          b.face([px - sin(t) * l - sx, py - 0.004, pz - cos(t) * l - sz], [px - sin(t) * l + sx, py - 0.004, pz - cos(t) * l + sz], [px + sin(t) * l + sx * 0.5, py + rise, pz + cos(t) * l + sz * 0.5], [px + sin(t) * l - sx * 0.5, py + rise, pz + cos(t) * l - sz * 0.5], n.pick([0xd8ac58, 0xc09040, 0xe4c474]), 'base')
        }
      })
  })
}
