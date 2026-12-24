import { tint, tau } from './geometry.js'
import { rings, sheet, sweep } from './sculpt.js'
import { bearingOf, boneAt, middle, scalpAt } from './skull.js'
import { kinds as K } from './surface.js'
import { S } from '../settings.js'

const { sin, cos, min, max, abs, hypot, PI } = Math
const mix = (a, b, t) => a + (b - a) * t
const ss = (x) => {
  const t = max(0, min(1, x))
  return t * t * (3 - 2 * t)
}
// Pass a smooth curve through the rows of a crown so it rounds over
// without visible bands.
function round(profile, steps) {
  if (S.figures.hats !== 'smooth') return profile
  const rows = profile.map(([y, x, z = x, o = 0, w = 0, l = 1]) => [y, x, z, o, w, l])
  const out = []
  for (let i = 0; i < rows.length - 1; i++) {
    const a = rows[Math.max(0, i - 1)],
      p = rows[i],
      q = rows[i + 1],
      c = rows[Math.min(rows.length - 1, i + 2)]
    // Keep the closing point of a crown exact.
    const n = q[1] === 0 ? Math.max(steps, 4) : steps
    for (let k = 0; k < n; k++) {
      const t = k / n
      out.push(
        p.map((v, j) => {
          const m = (q[j] - a[j]) * 0.5,
            e = (c[j] - v) * 0.5
          return v + (m + (3 * (q[j] - v) - 2 * m - e + (2 * (v - q[j]) + m + e) * t) * t) * t
        }),
      )
    }
  }
  out.push(rows.at(-1))
  for (const row of out) row[1] = Math.max(0, row[1])
  return out
}
// Every hat is made on one block, which is the head itself with the hair
// pressed flat on it (coiffure.js, tuckCrown): half its width and depth where
// the band goes round, and how far behind the middle of the head it lies. The
// band sits a finger or two above the brows and lower at the nape. `roll`
// drops it to one side.
const block = (y, tilt, over = 0, roll = 0) => ({ x: 0.0905 + over, z: 0.1035 + over, y, back: -0.0055, tilt, roll })
const seat = (h, x, y, z) => y + h.tilt * (z - h.back) + h.roll * x
// However a crown is shaped, it has the head inside it, with the hair or the
// coif: push any part that would cut into them out to where they end.
function clear(q, gap) {
  const at = [q[0] / 0.513, q[1] / 0.54, q[2] / 0.527]
  const [a, t, r] = bearingOf(at)
  if (!(r > 0.02)) return q
  const near = (boneAt(a, t) + gap / 0.52) / r
  if (near < 0.8) return q
  const out = (1 + near ** 24) ** (1 / 24)
  const [x, y, z] = at.map((v, k) => middle[k] + (v - middle[k]) * out)
  return [x * 0.513, y * 0.54, z * 0.527, q[3]]
}
// The brim is one thickness of felt with a rounded edge. The first and last
// rows meet the hatband inside the crown. `width` and `lie`, the height of the
// edge, are given for each angle from the face.
function brim(b, cloth, h, fine, width, lie, thick = 0.0036) {
  const section = [
    [0, -0.5, 0.36],
    [0.2, -0.5, 0.5],
    [0.55, -0.5, 0.64],
    [0.9, -0.5, 0.78],
    [0.985, -0.42, 0.86],
    [1, 0, 1.06],
    [0.985, 0.42, 1.14],
    [0.9, 0.5, 1.02],
    [0.55, 0.5, 0.97],
    [0.2, 0.5, 0.88],
    [0.05, 0.5, 0.66],
    [0, 0.5, 0.5],
  ]
  sheet(
    b,
    fine ? 64 : 40,
    section.length - 1,
    (u, v, i, j) => {
      const t = u * tau
      const [span, side, tone] = section[j]
      const wide = typeof width === 'function' ? width(t) : width
      const x = sin(t) * (h.x - 0.002 + wide * span),
        z = cos(t) * (h.z - 0.002 + wide * span) + h.back
      return [x, seat(h, x, h.y, z) + side * thick + lie(t) * span ** 1.6, z, tone]
    },
    cloth,
    { wrap: true },
  )
}
// An ostrich feather set in the band on the left, lying back round the crown.
function plume(b, h, color, high = 0.115) {
  // The quill rises from the band before the ear, lies back along the crown
  // and nods over at the end.
  const rib = (t) => {
    const a = -0.62 - 1.75 * t, out = 1.05 + 0.1 * sin(PI * t) + 0.2 * t ** 2.4
    const x = sin(a) * h.x * out, z = cos(a) * h.z * out + h.back - 0.012 * t
    return [x, seat(h, x, h.y + 0.012 + high * (sin(PI * 0.66 * t ** 0.86) * 0.92 - 0.28 * t ** 4), z), z]
  }
  b.kind = K.linen
  sweep(b, Array.from({ length: 13 }, (_, j) => [...rib(j / 12), 0.0016 * (1 - 0.6 * (j / 12)), 0.85]), tint(color, 0.8), 4)
  // Soft barbs fall from it on both sides, longest in the middle.
  const count = 26
  for (let i = 0; i < count; i++)
    for (const s of [-1, 1]) {
      const t = 0.1 + (0.9 * (i + 0.5 * (s > 0))) / count
      const p = rib(t), q = rib(min(1, t + 0.02)), o = rib(t - 0.02)
      const d = q.map((v, k) => v - o[k]), l = hypot(...d)
      const along = d.map((v) => v / l), a = Math.atan2(p[0], p[2] - h.back)
      const out = [sin(a), 0.15, cos(a)]
      const side = [along[1] * out[2] - along[2] * out[1], along[2] * out[0] - along[0] * out[2], along[0] * out[1] - along[1] * out[0]].map((v) => v * s)
      const long = (0.013 + 0.021 * sin(PI * min(1, 0.1 + 0.92 * t)) ** 0.7) * (0.88 + 0.24 * abs(sin(i * 2.7 + s)))
      const wide = 0.0062, shade = 0.86 + 0.2 * abs(sin(i * 1.9 + 2 * s))
      const point = (u, v) => {
        const w = (u - 0.5) * wide * (1 - 0.72 * v ** 2)
        const fall = v * v
        return [0, 1, 2]
          .map((k) => p[k] + side[k] * long * v * (1 - 0.25 * fall) + along[k] * (w + long * 0.75 * v ** 1.4) + out[k] * 0.006 * sin(PI * v) - (k === 1 ? 0.011 * fall : 0))
          .concat(shade * (0.74 + 0.34 * v))
      }
      sheet(b, 1, 4, point, color)
      sheet(b, 1, 4, point, color, { reverse: true })
    }
}

// A close linen coif follows the head over the pinned-up hair, covers the ears
// and is drawn in at the nape. Points on the head are given by azimuth a (0 at
// the face) and polar angle t from the crown.
const skull = (a, t, grow = 0) => {
  // The hair is wound low at the back of the head under the linen, below the
  // band of a hat, and the string at the nape draws the cloth in beneath it.
  const back = max(0, -cos(a))
  const knot = 0.021 * back ** 2 * Math.exp(-(((t - 2) / 0.24) ** 2))
  const [x, y, z] = scalpAt(a, t, 0.012)
  // The ears lie under it.
  const ear = 0.0125 * ss((abs(sin(a)) - 0.8) / 0.18) * Math.exp(-(((y - 0.092) / 0.05) ** 2))
  const out = grow + knot + ear
  // The face and the hair are drawn at this scale (players.js).
  return [x * 0.513 + out * sin(t) * sin(a), y * 0.54 + out * cos(t), z * 0.527 + out * sin(t) * cos(a)]
}
function coif(b, d, covered, setBack = 0) {
  const grow = covered ? 0.003 : 0.0045
  b.kind = K.linen
  const c = 0xeee2c6
  // How far down the cap comes at each azimuth: behind the hairline in front,
  // a curved cheek over the ear at the sides, the nape behind.
  const reach = (a) => {
    const x = abs(a)
    return x < 0.86
      ? 0.94 + setBack + 0.1 * x * x
      : x < 1.36
        ? mix(1.014 + setBack, 2.24, ss((x - 0.86) / 0.5))
        : mix(2.24, 2.4, ss((x - 1.36) / 1.5))
  }
  const point = (u, v, pad = 0) => {
    // More of the columns go to the front edge, which turns fastest.
    const w = 2 * u - 1
    const a = PI * (w - 0.1 * sin(2 * PI * w))
    const t = v * reach(a)
    const back = max(0, -cos(a))
    // Drawn in by a string at the nape: small gathers low at the back, and a
    // few soft creases where the linen is pulled over the knot of hair.
    const low = ss((v - 0.52) / 0.48)
    const gather = back * low * (0.0028 * sin(25 * a) + 0.0014 * sin(41 * a + 1))
    const pull = 0.0012 * sin(7 * a + 9 * v) * ss((v - 0.25) / 0.3)
    // The front edge is wired and stands a little off the hair.
    const wire = (covered ? 0 : 0.0035) * ss((v - 0.86) / 0.14) * (1 - back)
    const p = skull(a, t, grow + pad + gather + pull + wire)
    return [...p, (0.9 + 0.1 * cos(t)) * (1 + 26 * gather + 20 * pull)]
  }
  sheet(b, 64, 16, (u, v) => point(u, v), c, { wrap: true })
  // A narrow turned hem along the edge.
  sheet(b, 64, 2, (u, v) => point(u, 0.955 + 0.045 * v, 0.0012 + 0.0016 * sin(PI * v)), tint(c, 1.05), { wrap: true })
  // The seam over the crown from brow to nape.
  sweep(
    b,
    Array.from({ length: 13 }, (_, i) => [...skull(PI, (i / 12) * 1.75 - 0.1, grow + 0.0012), 0.0011]),
    tint(c, 0.84),
    4,
  )
  // A man ties his under the chin or lets the strings hang.
  if (!d.female)
    for (const side of [-1, 1]) {
      const [x, y, z] = skull(side * 1.36, 2.16, grow + 0.001)
      sweep(
        b,
        [
          [x, y + 0.006, z, 0.0026, 1, 0.4],
          [x * 0.985, y - 0.018, z + 0.004, 0.0026, 1, 0.4],
          [x * 0.95, y - 0.042, z + 0.003, 0.0026, 0.95, 0.4],
          [x * 0.955, y - 0.062, z + 0.006, 0.0024, 0.9, 0.4],
        ],
        tint(c, 0.96),
        6,
      )
    }
}
// A triangle of linen across the brow, worn under or with the coif.
function foreheadCloth(b) {
  b.kind = K.linen
  sheet(
    b,
    24,
    3,
    (u, v) => {
      const a = 1.1 * (2 * u - 1)
      const point = 0.12 * (1 - abs(2 * u - 1)) ** 2
      const t = mix(0.88, 1.09 + point, v)
      return [...skull(a, t, 0.0068 + 0.0016 * sin(PI * v)), 0.95 - 0.08 * v]
    },
    0xf4ead3,
  )
}

// Cloth laid over the head that falls to the shoulders: a hood with its cape, a
// linen rail, or a cloak drawn up. One sheet covers the crown as far as the
// edge above the brow. A second hangs from the level of the temples, open at
// the face, and spreads on the shoulders. `drop` lists [height, half width,
// depth in front, depth behind], the half width at which the opening is cut
// last, all from the middle of the head.
function drawn(b, cloth, { grow, front, drop, folds, depth, edge, soft, seed }) {
  const level = 1.42
  const reach = (a) => {
    const x = abs(a)
    return x < 0.8 ? front + 0.07 * x * x : mix(front + 0.045, level, ss((x - 0.8) / 0.32))
  }
  const crease = (a, v) => soft * (sin(6 * a + seed) * 0.6 + sin(11 * a + 2 * v + seed)) * ss((v - 0.35) / 0.5)
  sheet(
    b,
    56,
    11,
    (u, v) => {
      const a = PI * (2 * u - 1)
      const t = v * reach(a)
      const lift = crease(a, v)
      return [...skull(a, t, grow + lift), 0.88 + 0.1 * cos(t) + 22 * lift]
    },
    cloth,
    { wrap: true },
  )
  // The two lie together from here to the temples, so that no join shows.
  const lap = [1.04, 1.17, 1.3, level].map((t) => {
    const [x, y] = skull(PI / 2, t, grow)
    return [y, x, skull(0, t, grow)[2], -skull(PI, t, grow)[2], 1.12]
  })
  const rows = [...lap, ...drop]
  const last = rows.length - 1
  const fall = (u, v, pad = 0) => {
    const s = v * last, i = min(last - 1, Math.floor(s))
    const at = (k) => {
      const [p, q, c, n] = [rows[max(0, i - 1)], rows[i], rows[i + 1], rows[min(last, i + 2)]].map((r) => r[k])
      const t = s - i, m = (c - p) / 2, e = (n - q) / 2
      return q + (m + (3 * (c - q) - 2 * m - e + (2 * (q - c) + m + e) * t) * t) * t
    }
    const open = at(4)
    const a = mix(open, tau - open, u), c = cos(a), sn = sin(a)
    // Folds start at the neck, run out over the shoulders and deepen as they go.
    const run = ss((v - 0.42) / 0.55)
    const wave = sin(folds * a + seed + 0.5 * sin(3 * a)), pipe = 0.62 * wave + 0.38 * sin((folds * 0.56) * a + 2.1 * seed)
    const out = depth * run * pipe + crease(a, 1) * (1 - run) + pad
    const x = (at(1) + out) * sn, z = (c > 0 ? at(2) : at(3)) * c + out * c
    // The hem lies higher where it goes over the shoulder.
    const over = 0.036 * ss((v - 0.72) / 0.28) * sn ** 4
    return [x, at(0) + over + 0.3 * out * run, z, 0.9 + (0.26 * depth * run * pipe) / 0.011]
  }
  sheet(b, 64, 24, (u, v) => fall(u, v, 0.0005 * (1 - v)), cloth)
  // The edge about the face, turned back once.
  const rim = (u, v) => {
    const a = mix(-1.02, 1.02, u)
    return [...skull(a, reach(a) - 0.075 * (1 - v), grow + crease(a, 1) + 0.0035 * sin(PI * min(1, 0.25 + v))), 0.86 + 0.2 * v]
  }
  sheet(b, 34, 3, rim, edge)
  for (const k of [0, 1])
    sheet(b, 3, 24, (u, v) => fall(k ? 1 - 0.035 * (1 - u) : 0.035 * u, v, 0.0025), edge)
}

export function headwear(b, d) {
  const { hat, hatColor, colors, fine } = d
  const crown = (rows) => round(rows, fine ? 3 : 2)
  const under = d.under || 'none'
  const seed = d.seed || 1
  const chance = (k) => abs(sin(seed * k)) % 1
  // A friar has no linen under his hood.
  if ((['coif', 'hood', 'rail', 'mantle', 'kerchief'].includes(hat) || under !== 'none') && !d.hooded) coif(b, d, hat !== 'coif')
  if (under === 'forehead') foreheadCloth(b)
  if (hat === 'none' || hat === 'coif') return
  const cloth = hatColor
  const edge = tint(cloth, 0.62)
  // Over a coif a hat is cut a little larger. Nobody sets one on quite level.
  const over = under !== 'none' ? 0.0062 : 0
  const cocked = (d.rank === 'gentry' ? 0.13 : 0.06) * (2 * chance(5.7) - 1)
  const make = (y, tilt) => block(y + 0.007 * (chance(3.3) - 0.5), tilt + 0.05 * (chance(8.9) - 0.5), over, cocked)
  let h
  // A crown on the block, from rows of [height over the band, width, depth],
  // the last two as shares of the band.
  const raise = (rows, deform, color = cloth, ease = true, around = fine ? 56 : 36) => {
    const made = rows.map(([y, x, z = x, l = 1]) => [h.y + y, h.x * x, h.z * z, 0, h.back, l])
    rings(b, around, ease ? crown(made) : made, color, (p, ...rest) => {
      const q = deform ? deform(p, ...rest) : p
      return clear([q[0], seat(h, q[0], q[1], q[2]), q[2], q[3]], over ? 0.0125 : 0.0065)
    })
  }
  b.kind = K.cloth

  if (hat === 'hood' || hat === 'rail' || hat === 'mantle') {
    // Three soft coverings drawn the same way over the coif: a cloth hood set
    // back from the brow with a short cape; a linen rail laid over the head and
    // falling loose to the shoulders; and a cloak drawn up over the head, which
    // comes forward and meets the cloak at the neck. A friar's hood and a
    // fool's close under the chin.
    const rail = hat === 'rail', mantle = hat === 'mantle', cowl = d.hooded
    b.kind = rail ? K.linen : K.cloth
    drawn(b, cloth, {
      seed,
      grow: rail ? 0.0125 : mantle ? 0.02 : cowl ? 0.011 : 0.0125,
      front: mantle ? 0.96 : rail ? 0.84 : 0.9,
      folds: rail ? 11 : 9,
      depth: rail ? 0.011 : 0.0085,
      soft: rail ? 0.0016 : 0.0011,
      edge: rail ? tint(cloth, 1.03) : mantle ? tint(cloth, 0.86) : tint(cloth, 0.78),
      drop: rail
        ? [[0.03, 0.108, 0.102, 0.145, 1.2], [-0.04, 0.122, 0.106, 0.15, 1.18], [-0.1, 0.168, 0.116, 0.166, 1.02], [-0.152, 0.226, 0.13, 0.182, 0.95], [-0.215, 0.252, 0.142, 0.196, 0.92]]
        : mantle
          ? [[0.03, 0.114, 0.11, 0.151, 1.05], [-0.035, 0.124, 0.112, 0.15, 0.86], [-0.085, 0.158, 0.112, 0.162, 0.5], [-0.14, 0.215, 0.122, 0.178, 0.34], [-0.19, 0.25, 0.134, 0.19, 0.3]]
          : cowl
            ? [[0.03, 0.1, 0.104, 0.122, 1.06], [-0.03, 0.092, 0.104, 0.114, 0.62], [-0.062, 0.1, 0.098, 0.112, 0.09], [-0.1, 0.154, 0.104, 0.14, 0.05], [-0.148, 0.218, 0.12, 0.166, 0.05], [-0.2, 0.246, 0.132, 0.182, 0.05]]
            : [[0.032, 0.101, 0.1, 0.139, 1.12], [-0.03, 0.095, 0.098, 0.122, 0.86], [-0.066, 0.106, 0.094, 0.116, 0.52], [-0.102, 0.152, 0.1, 0.138, 0.4], [-0.146, 0.212, 0.115, 0.162, 0.42], [-0.184, 0.234, 0.124, 0.174, 0.45]],
    })
    return
  }
  if (hat === 'kerchief') {
    // A linen kerchief over the coif, folded to a triangle, its point
    // hanging at the nape and its ends tied under the chin.
    b.kind = K.linen
    const reach = (a) => {
      const x = abs(a)
      return x < 0.9 ? 0.86 + 0.08 * x * x : mix(0.925, 2.06, ss((x - 0.9) / 0.55))
    }
    const grow = 0.0105
    const drape = (a, t, v, pad = 0) => {
      const back = max(0, -cos(a))
      // Drawn from the brow and the crown towards the knot under the chin.
      const pull = (0.0021 * sin(9 * a + 5 * t) + 0.0013 * sin(16 * a - 3 * t + seed)) * ss((v - 0.3) / 0.5)
      return [...skull(a, t, grow + pad + pull + 0.004 * back * v), 0.92 + 0.07 * cos(t) + 24 * pull]
    }
    sheet(b, 60, 13, (u, v) => {
      const a = PI * (2 * u - 1)
      return drape(a, v * reach(a), v)
    }, cloth, { wrap: true })
    sheet(b, 40, 2, (u, v) => {
      const a = mix(-1.5, 1.5, u)
      return drape(a, reach(a) * (0.95 + 0.05 * v), 1, 0.0008 + 0.0022 * sin(PI * v))
    }, tint(cloth, 1.04))
    // The point behind.
    sheet(
      b,
      14,
      8,
      (u, v) => {
        const a = PI + (2 * u - 1) * mix(1.05, 0.02, v)
        const p = skull(a, mix(1.8, 2.05, ss(v * 2)), grow + 0.0045 + 0.003 * sin(5 * PI * u) * v)
        return [p[0], p[1] - 0.085 * v * v, p[2] - 0.016 * v, 0.84 + 0.12 * sin(5 * PI * u) * v]
      },
      cloth,
    )
    // The ends, tied under the chin.
    for (const side of [-1, 1])
      sweep(
        b,
        [
          [...skull(side * 1.36, 1.86, grow), 0.011, 0.9, 0.4],
          [side * 0.071, -0.004, 0.024, 0.0085, 0.95, 0.5],
          [side * 0.043, -0.03, 0.052, 0.0065, 1, 0.6],
          [side * 0.012, -0.041, 0.069, 0.005, 1, 0.8],
          [side * 0.018, -0.058, 0.08, 0.008, 1, 0.4],
          [side * 0.026, -0.08, 0.087, 0.0085, 0.95, 0.3],
        ],
        tint(cloth, 0.97),
        7,
      )
    b.ball(0, -0.041, 0.071, 0.017, 0.014, 0.014, tint(cloth, 0.94), null, 8)
    return
  }
  if (hat === 'square') {
    // A minister's square cap: a close black cap rising to a flat top
    // with four corners, to the front, back and sides.
    h = make(0.1, 0.12)
    raise(
      [
        [-0.012, 0.97, 0.97, 0.7],
        [-0.004, 1.025, 1.02, 0.9],
        [0.012, 1.03, 1.025],
        [0.05, 1.03, 1.03],
        [0.084, 1.07, 1.06],
        [0.098, 1.09, 1.08],
        [0.1035, 1.04, 1.03, 1.12],
        [0.105, 0.6, 0.6, 1.04],
        [0.1055, 0],
      ],
      ([x, y, z, l], a) => {
        const corner = abs(cos(2 * a)) ** 2.4
        const up = ss((y - h.y - 0.028) / 0.066)
        const k = 1 + (0.27 * corner - 0.05) * up
        // Four seams run up to the corners, and the top sags between them.
        const seam = (1 - corner) * up * ss((hypot(x / h.x, z / h.z) - 0.1) / 0.7)
        return [x * k, y + (0.007 * corner - 0.004 * seam) * up, z * k + (k - 1) * 0.012, l * (0.86 + 0.14 * corner)]
      },
    )
    return
  }
  if (hat === 'felt' || hat === 'copotain' || hat === 'broad') {
    // Felt with a shaped crown and a cord or ribbon band. The height, the
    // brim and the set of it vary from hat to hat; the copotain has the tall
    // crown, and a broad hat a wide brim against sun and rain.
    const k = chance(7.31)
    const tall = hat === 'copotain', broad = hat === 'broad'
    h = make(tall ? 0.098 : 0.095, tall ? 0.1 : 0.14)
    const cut = tall ? 3 : broad ? 0 : seed % 3
    const width = tall ? 0.046 + 0.01 * k : broad ? 0.092 + 0.018 * k : [0.055, 0.05, 0.064][cut] + 0.006 * k
    // Flat and a little out of true; turned up on the left; or gone soft in the
    // rain, so that it dips before and behind.
    const set = broad ? 2 : tall ? 0 : [0, 0, 1, 2, 2][seed % 5]
    const wander = (t) => 0.0042 * sin(2 * t + seed) + 0.0026 * sin(3 * t + 2.3 * seed)
    const lie = [
      (t) => 0.001 - 0.004 * cos(2 * t) + 0.8 * wander(t),
      (t) => 0.001 - 0.007 * cos(t) + 0.034 * max(0, sin(t)) ** 2.4 + wander(t),
      (t) => (broad ? -0.021 : -0.011) - (broad ? 0.007 : 0.005) * cos(2 * t) + 1.7 * wander(t),
    ][set]
    brim(b, cloth, h, fine, (t) => width * (1 + 0.05 * sin(2 * t + seed) + (tall ? 0 : 0.07 * cos(t))), lie)
    const high = tall ? 0.142 + 0.022 * k : broad ? 0.112 : [0.128, 0.124, 0.126][cut] + 0.008 * k
    // The profiles, as shares of the height and of the band: round and soft;
    // cut like a loaf, with a flat top; gathered into the band and slack above
    // it; and the sugar loaf.
    const profile = [
      [[-0.05, 0.98], [0.04, 1], [0.24, 0.96], [0.46, 0.9], [0.66, 0.835], [0.82, 0.76], [0.925, 0.64], [0.982, 0.45], [1, 0.22], [0.998, 0]],
      [[-0.05, 0.98], [0.04, 1], [0.24, 0.97], [0.48, 0.92], [0.7, 0.87], [0.85, 0.815], [0.945, 0.72], [0.99, 0.55], [1, 0.3], [0.992, 0]],
      [[-0.05, 0.98], [0.04, 0.995], [0.15, 1.005], [0.34, 0.985], [0.55, 0.93], [0.74, 0.855], [0.88, 0.74], [0.96, 0.55], [0.995, 0.3], [1, 0]],
      [[-0.04, 0.98], [0.03, 1], [0.22, 0.93], [0.44, 0.835], [0.64, 0.74], [0.8, 0.655], [0.915, 0.55], [0.975, 0.4], [1, 0.2], [1, 0]],
    ][cut]
    // It leans a little, and has been taken off by the front of the crown.
    const lean = (tall ? 0.004 : 0.009) * sin(seed * 3.7), back = tall ? -0.003 : -0.004 - 0.006 * k
    const worn = tall ? 0.35 : 0.6 + 0.7 * (d.wear ?? 0.4)
    raise(
      profile.map(([y, x]) => [y * high, x]),
      ([x, y, z, l], a) => {
        const up = max(0, (y - h.y) / high)
        const low = ss((up - 0.07) / 0.1) * (1 - ss((up - 0.25) / 0.5))
        const pleat = cut === 2 ? (0.5 + 0.5 * sin(13 * a + 1.4 * sin(2 * a + seed))) ** 2.2 : 0
        const dent = worn * (0.02 * sin(2 * a + seed) + 0.013 * sin(3 * a + 5 * up + 2 * seed)) * ss(up / 0.5) * (1.1 - up)
        const pinch = worn * 0.06 * Math.exp(-(((abs(a > PI ? a - tau : a) - 0.42) / 0.3) ** 2)) * Math.exp(-(((up - 0.74) / 0.2) ** 2))
        const w = 1 - 0.035 * pleat * low + dent - pinch
        const out = hypot(x / h.x, (z - h.back) / h.z)
        return [
          x * w + lean * up * up,
          y + worn * out * (0.006 * sin(a + seed) + 0.005 * sin(2 * a + 2 * seed)) * ss((up - 0.55) / 0.4),
          z * w + back * up * up,
          l * (1 - 0.2 * pleat * low + 1.6 * dent - 1.2 * pinch) * mix(0.72, 1, ss((up + 0.02) / 0.14)),
        ]
      },
    )
    if (d.rank === 'gentry' || d.rank === 'merchant' || (tall && seed % 2)) {
      // A silk band, wound round and creased, its ends tucked in at the side.
      b.kind = K.velvet
      const silk = d.rank === 'gentry' ? tint(colors[3], 0.75) : tint(cloth, 0.7)
      raise(
        [
          [0.001, 0.98, 0.98, 0.5],
          [0.002, 1.018, 1.016, 0.8],
          [0.006, 1.035, 1.03],
          [0.01, 1.026, 1.022, 0.76],
          [0.015, 1.037, 1.032, 1.05],
          [0.02, 1.024, 1.02, 0.86],
          [0.022, 0.975, 0.975, 0.6],
        ],
        ([x, y, z, l], a, s, c, j) => {
          const twist = 0.0012 * sin(9 * a + 1.7 * j)
          return [x + s * twist, y + 0.0014 * sin(7 * a + j), z + c * twist, l * (1 + 60 * twist)]
        },
        silk,
        false,
      )
      b.kind = K.cloth
    } else if (seed % 3) {
      // A twisted cord band.
      for (let i = 0; i < 2; i++)
        sweep(
          b,
          Array.from({ length: 61 }, (_, j) => {
            const a = (j / 60) * tau
            const tw = 20 * a + i * PI
            const x = sin(a) * (h.x + 0.0022 + 0.0016 * cos(tw)),
              z = cos(a) * (h.z + 0.0022 + 0.0016 * cos(tw)) + h.back
            return [x, seat(h, x, h.y + 0.0065 + 0.0018 * sin(tw), z), z, 0.0023]
          }),
          tint(colors[3], 0.8),
          5,
        )
    } else {
      // A narrow band of the same felt, its ends knotted at the side.
      raise(
        [
          [0.001, 0.985, 0.985, 0.6],
          [0.002, 1.02, 1.018, 1],
          [0.007, 1.028, 1.024],
          [0.013, 1.022, 1.019, 1.07],
          [0.015, 0.975, 0.975, 0.74],
        ],
        null,
        tint(cloth, 0.6),
        false,
      )
      const x = -h.x - 0.003, z = -0.018
      b.ball(x, seat(h, x, h.y + 0.008, z), z, 0.008, 0.012, 0.012, tint(cloth, 0.55), null, 8)
    }
    if (d.rank === 'gentry' && !broad) plume(b, h, [0xe9e0cb, 0xb9603a, 0x2f2b33, 0xd9b45e][(seed >> 2) % 4], tall ? 0.125 : 0.105)
    return
  }
  if (hat === 'bonnet') {
    // A knitted cap drawn down on the head, its edge turned up once and a
    // button at the crown where the knitting was finished off. It is slack at
    // the top and hangs a little behind.
    b.kind = K.knit
    h = make(0.097, 0.2)
    const slack = 0.6 + 0.9 * chance(4.1)
    raise(
      [
        [-0.014, 0.97],
        [0.012, 1.02],
        [0.034, 1.04],
        [0.058, 1.01],
        [0.08, 0.89],
        [0.097, 0.68],
        [0.107, 0.42],
        [0.11, 0.18],
        [0.1095, 0],
      ],
      ([x, y, z, l], a) => {
        const up = max(0, y - h.y) / 0.11
        const sag = slack * ss((up - 0.35) / 0.6)
        const roll = 0.0035 * sin(3 * a + 7 * up + seed) * ss(up / 0.3) * (1 - ss((up - 0.75) / 0.25)) * slack
        return [x + roll * sin(a) + 0.004 * sag * sin(seed), y - 0.006 * sag * (0.5 - 0.5 * cos(a)), z + roll * cos(a) - 0.011 * sag, l * (1 + 16 * roll)]
      },
    )
    raise(
      [
        [-0.022, 0.955, 0.955, 0.5],
        [-0.0225, 1.0, 1.0, 0.74],
        [-0.018, 1.05, 1.044, 0.92],
        [0.0, 1.068, 1.06],
        [0.011, 1.066, 1.058, 1.04],
        [0.0155, 1.045, 1.04, 0.98],
        [0.015, 1.0, 1.0, 0.7],
      ],
      ([x, y, z, l], a) => [x * (1 + 0.006 * sin(5 * a + seed)), y + 0.0018 * sin(4 * a + seed), z, l],
      tint(cloth, 0.9),
      false,
    )
    b.ball(0.004 * slack * sin(seed), seat(h, 0, h.y + 0.1085, h.back - 0.011 * slack), h.back - 0.011 * slack, 0.012, 0.007, 0.012, tint(cloth, 0.82), null, 8)
    return
  }
  if (d.outfit === 'velvet' && !over) {
    // A gentleman's bonnet of velvet or silk: a high crown set in fine pleats
    // into a jewelled band, and a narrow brim.
    h = make(0.1, 0.13)
    b.kind = K.velvet
    raise(
      [
        [-0.004, 0.97],
        [0.012, 1.01],
        [0.03, 1.09],
        [0.055, 1.15],
        [0.08, 1.12],
        [0.101, 0.97],
        [0.114, 0.7],
        [0.12, 0.38],
        [0.121, 0],
      ],
      ([x, y, z, l], a) => {
        const up = max(0, y - h.y) / 0.121
        const pleat = (0.5 + 0.5 * sin(24 * a)) ** 1.6 * (1 - ss((up - 0.12) / 0.75)) * ss(up / 0.06)
        const w = 1 - 0.05 * pleat + 0.018 * sin(2 * a + seed) * up
        return [x * w + 0.007 * up * up * sin(seed), y + 0.004 * sin(3 * a + seed) * up * hypot(x / h.x, z / h.z), z * w - 0.008 * up * up, l * (1.02 - 0.34 * pleat)]
      },
    )
    brim(b, tint(cloth, 0.9), h, fine, (t) => 0.028 + 0.004 * cos(t), (t) => -0.002 - 0.003 * cos(2 * t), 0.004)
    b.kind = K.metal
    for (let i = 0; i < 18; i++) {
      const a = ((i + 0.5) * tau) / 18, x = sin(a) * (h.x + 0.0022), z = cos(a) * (h.z + 0.0022) + h.back
      b.ball(x, seat(h, x, h.y + 0.008, z), z, 0.0066, 0.0066, 0.0066, i % 3 ? colors[3] : tint(0xe9e2cf, 0.95), null, 8)
    }
    plume(b, h, [0xe9e0cb, 0xb9603a, 0x2f2b33, 0xd9b45e][(seed >> 2) % 4], 0.112)
    return
  }
  // A flat cap: a round of soft cloth gathered into a close band, spilling over
  // it all round, more on one side, above a flat brim.
  h = make(0.111, 0.21)
  h.x *= 0.985
  h.z *= 0.985
  const heavy = 2.2 * chance(6.1) + (chance(2.7) < 0.5 ? 0.9 : 3.2)
  raise(
    [
      [0.002, 0.97, 0.97, 0.42],
      [0.008, 1.03, 1.02, 0.55],
      [0.017, 1.17, 1.13, 0.72],
      [0.03, 1.31, 1.24, 0.88],
      [0.044, 1.37, 1.29],
      [0.058, 1.31, 1.24],
      [0.072, 1.11, 1.06],
      [0.082, 0.82, 0.8],
      [0.088, 0.5, 0.5],
      [0.0905, 0.22, 0.22],
      [0.091, 0],
    ],
    ([x, y, z, l], a, s, c) => {
      const up = max(0, y - h.y)
      const out = hypot(x / h.x, (z - h.back) / h.z)
      // Gathers at the band run out to nothing at the edge.
      const below = (1 - ss((up - 0.034) / 0.02)) * ss((up - 0.004) / 0.008)
      const gather = (0.5 + 0.5 * sin(20 * a + 1.3 * sin(3 * a + seed))) ** 1.5 * below
      // On top a few long creases run in towards the middle.
      const above = ss((up - 0.05) / 0.02)
      const crease = (0.5 + 0.5 * sin(5 * a + seed + 2.2 * out + 0.9 * sin(2 * a))) ** 3 * above * ss((out - 0.15) / 0.5)
      // The weight of the cloth hangs to one side.
      const side = 0.5 + 0.5 * cos(a - heavy)
      const rim = ss((out - 0.8) / 0.45)
      const w = 1 + 0.07 * side * rim - 0.045 * gather
      return [
        x * w,
        y - 0.017 * side * rim * ss((up - 0.012) / 0.03) - 0.0045 * crease + 0.0025 * sin(3 * a + seed) * rim,
        z * w,
        l * (1 - 0.3 * gather - 0.13 * crease),
      ]
    },
    cloth,
    true,
    fine ? 72 : 40,
  )
  brim(b, tint(cloth, 0.88), h, fine, (t) => 0.029 + 0.005 * cos(t), (t) => -0.0035 - 0.003 * cos(t) + 0.0022 * sin(2 * t + seed), 0.0045)
  if (d.outfit === 'doublet' && d.rank !== 'poor') {
    // A small brass button pins the cap at one temple.
    const a = 0.95, x = sin(a) * h.x * 1.02, z = cos(a) * h.z * 1.02 + h.back
    b.kind = K.metal
    b.ball(x, seat(h, x, h.y + 0.009, z), z, 0.0085, 0.0085, 0.0085, colors[3], null, 12)
  }
}
