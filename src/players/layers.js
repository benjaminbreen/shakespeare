// Outer layers and linen worn over the body garment, shared by the street
// and the household. Each builder takes a surface, at(angle, height, pad),
// that returns a point just outside the garment beneath, so the same cut
// fits a thin apprentice and a stout alderman. Angles run from the front
// (0) round to the right side (PI / 2). See Dress.md for the evidence.
import { tau, tint } from './geometry.js'
import { sheet, rings, sweep } from './sculpt.js'
import { kinds as K } from './surface.js'

const { sin, cos, abs, max, min, PI } = Math
const both = [-1, 1]
const mix = (a, b, t) => a + (b - a) * t
const ramp = (t, a, b) => {
  const x = max(0, min(1, (t - a) / (b - a)))
  return x * x * (3 - 2 * x)
}
const linen = 0xf3e5c5,
  brass = 0xb7813d,
  iron = 0x6e6a66,
  silver = 0xd5d7c8,
  leather = 0x4a2a1a,
  cord = 0xd0ae78

// Interpolate a list of [height, half width, depth] rows.
function lookup(rows, y) {
  let i = 0
  while (i < rows.length - 2 && rows[i + 1][0] > y) i++
  const [h, x, z] = rows[i],
    [k, u, w] = rows[i + 1]
  const t = max(0, min(1, (y - h) / (k - h)))
  return [mix(x, u, t), mix(z, w, t)]
}

// Outer layers carry a mark in their texture coordinates (v moved up by
// whole units, which the cloth textures repeat over) so that the cloth
// solver can tell them from the skirt or coat beneath.
export const outerMark = 4
// These go round the body from the front and downwards, so the right side of the
// cloth has to be turned out, or the garment stands in its own shadow.
const outward = { reverse: true }
// A cloak or gown fastens below the gathered linen. Its highest facing
// must still clear the troughs of the pleats at the front of the throat.
export const pleated = (d) => d.collar === 'ruff' || d.collar === 'small'
const neckline = (d) => pleated(d) ? 0.534 : 0.545
// Whether a colour is near black, by its brightest channel.
function dark(c) {
  const n = typeof c === 'string' ? parseInt(c.slice(1), 16) : c
  return Math.max(n >> 16, (n >> 8) & 255, n & 255) < 0x2a
}
function marked(b, draw) {
  const uv = b.bins.get('base')?.uv
  const from = uv ? uv.length : 0
  draw()
  const after = b.bins.get('base').uv
  for (let i = from + 1; i < after.length; i += 2) after[i] += outerMark
}

// The widest garment worn beneath a cloak or gown, as rows of [height,
// half width, half depth] in the hips' frame, so the outer layer clears it.
// A woman's petticoat comes from wardrobe.js; a man's breeches and coat
// skirts are summarised here. The margin allows for the pleats.
export function beneath(d, skirt) {
  if (skirt) return skirt.map(([y, x, z]) => [y, x + 0.055, z + 0.055])
  const wide = d.breeches === 'loose' ? 0.3 : d.breeches === 'trunk' ? 0.29 : d.breeches === 'canions' ? 0.27 : 0.25
  const coat = d.outfit === 'coat' || d.apron !== 'none' ? 0.02 : 0
  return [
    [-0.44, wide - 0.03 + coat, 0.2 + coat],
    [-0.2, wide + coat, 0.22 + coat],
    [0.0, wide - 0.01 + coat, 0.21 + coat],
    [0.1, 0.24, 0.17],
  ]
}

// A cloak hangs from the neck over both shoulders, wide enough to cover
// the arms hanging inside it, and falls open in front. The short cloak
// stops at the hip; the long one below the knee, and a woman's long cloak
// near the ground over her petticoat.
export function cloak(b, d, at, long, money = 1, under = beneath(d)) {
  marked(b, () => drawCloak(b, d, at, long, money, under))
}
function drawCloak(b, d, at, long, money, under) {
  const color = d.outerColor
  const hem = long ? (d.female ? under[0][0] + 0.38 : -0.5) - 0.04 * abs(sin(d.seed)) : -0.035 - 0.05 * abs(sin(d.seed * 3))
  const phase = d.seed * 0.37
  // Below the shoulders the cloak is an ellipse, deeper behind than in
  // front, and never closer to the body than the garment beneath.
  const rows = [
    [0.49, 0.245, 0.14],
    [0.462, 0.3, 0.162],
    [0.43, 0.318, 0.172],
    [0.36, 0.335, 0.18],
    [0.2, 0.345, 0.19],
    [0.0, 0.35, 0.2],
    [-0.25, 0.356, 0.212],
    [-0.55, 0.363, 0.226],
    [-0.9, 0.375, 0.245],
  ].map(([y, x, z]) => {
    // A long cloak stands off the arms hanging inside it.
    if (long && y < 0.4) {
      x += d.outfit === 'coat' || d.outfit === 'gown' ? 0.03 : 0.015
      // Most room at the hands, which swing a little forward inside.
      z += y < 0.2 ? 0.065 : 0.045
    }
    // Clear the full head of a sleeve: a gentleman's wings, a gown's puffs.
    if (y > 0.4) {
      const puff = d.outfit === 'gown' ? 0.045 : d.outfit === 'velvet' ? (long ? 0.045 : 0.035) : d.outfit === 'coat' ? 0.022 : 0.008
      x += y > 0.48 ? 0.56 * puff : puff
    }
    if (y > 0.15) return [y, x, z]
    const [X, Z] = lookup(under.slice().reverse(), max(under[0][0], min(y, under.at(-1)[0])))
    return [y, max(x, X), max(z, Z)]
  })
  const top = neckline(d)
  // A long cloak hangs over the arms, so its section is squarer than an
  // ellipse: full at the sides, where the elbows and hands move inside it.
  const round = long ? (c) => Math.sign(c) * abs(c) ** 0.6 : (c) => Math.sign(c) * abs(c) ** 0.85
  const carrying = long && ['basket', 'pail', 'lantern', 'book', 'bundle', 'bowl'].includes(d.carry)
  const leaning = long && ['stick', 'staff', 'crutch', 'bill'].includes(d.aid)
  // The hem falls 0.29 below the height named, past the shoulder cape.
  const span = 0.29 + (top - hem)
  function point(u, v, pad = 0) {
    // v runs from the neck to the hem, u from one front edge round the back.
    const y = top - v * span + 0.012 * (1 - abs(2 * u - 1)) * v
    // A long cloak closes over the arms. A short one is worn back on the
    // shoulders, its fronts falling behind the arms so the sleeves show.
    const opening = long ? mix(0.16, 0.42, ramp(v, 0, 0.35)) : mix(0.16, 1.72, ramp(v, 0.05, 0.45))
    // A long cloak parts on the side where the arm comes forward to carry.
    const parted = carrying ? opening + 0.75 * ramp(v, 0.12, 0.4) : opening
    const partedRight = leaning ? opening + 0.6 * ramp(v, 0.12, 0.4) : opening
    const a = mix(partedRight, tau - parted, u)
    const fold = sin(9 * a + phase + 2 * v) * ramp(v, 0.15, 1)
    const back = max(0, -cos(a))
    if (y > 0.49) {
      // Lie on the shoulders, blending from the bodice into the cloak shape.
      const t = ramp(y, 0.49, top)
      // Stand off over the head of the sleeve, fuller on a woman's smock.
      // Wider over a gentleman's shoulder wings or a gown's puffed sleeve heads.
      const over =
        (d.female ? (d.outfit === 'gown' ? 0.065 : 0.05) : d.outfit === 'velvet' ? 0.055 : d.outfit === 'coat' ? 0.028 : 0.016) *
        sin(a) ** 2
      const [x0, , z0] = at(a, y, 0.008 + 0.012 * (1 - t) + over + pad)
      const [X, Z] = lookup(rows, 0.49)
      const x1 = (X + pad) * round(sin(a)),
        z1 = (Z * (1 + 0.1 * back) + pad) * round(cos(a)) - 0.012
      return [mix(x1, x0, t), y, mix(z1, z0, t), 0.9 + 0.1 * t]
    }
    const [X, Z] = lookup(rows, y)
    // Folds stand out from the clearance, never in towards the body. A
    // short cloak stands a little further off, clear of the swinging elbow.
    const r = (1 + 0.02 * (fold + 1)) * (long ? 1 : 1 + 0.09 * ramp(0.43 - y, 0, 0.15) + 0.03 * ramp(0.1 - y, 0, 0.2))
    return [
      (X * r + pad) * round(sin(a)),
      y,
      (Z * (1 + 0.12 * back) * r + pad) * round(cos(a)) - 0.012,
      0.82 + 0.15 * fold + 0.06 * back,
    ]
  }
  b.kind = money >= 3 ? K.velvet : K.cloth
  const n = long ? 22 : 14
  sheet(b, 72, n, (u, v) => point(u, v), color, outward)
  // Edges turned back on the inside, or guarded with braid on a rich cloak.
  const edge = money >= 3 ? d.colors[3] : tint(color, 0.7)
  for (const s of [0, 0.985]) sheet(b, 1, n, (u, v) => point(s + 0.015 * u, v, 0.003), edge, outward)
  for (const v of money >= 3 ? [0.985, 0.94] : [0.985])
    sheet(b, 72, 1, (u, f) => point(u, v + 0.012 * f, 0.003), edge, outward)
  // A standing collar would push through the outer turn of a ruff.
  if (!pleated(d))
    rings(
      b,
      32,
      [
        [0.536, 0.074, 0.074, 0, -0.004],
        [0.556, 0.079, 0.08, 0, -0.008],
        [0.572, 0.083, 0.083, 0, -0.012],
      ],
      tint(color, 0.92),
      ([x, y, z, l]) => (abs(Math.atan2(x, z)) < 0.75 ? [x * 0.9, y - 0.03, z * 0.9 - 0.004, l] : [x, y, z, l]),
    )
  // Cord ties at the throat.
  b.kind = K.cloth
  for (const s of both) {
    const [x, y, z] = point(s < 0 ? 0.003 : 0.997, 0.04, 0.004)
    sweep(
      b,
      [
        [x, y, z, 0.0028],
        [x * 0.5, y - 0.02, z + 0.01, 0.0028],
        [x * 0.3, y - 0.05, z + 0.012, 0.0022],
      ],
      cord,
      5,
    )
  }
}

// The rows of a woman's petticoat, so a gown worn over it can clear it.
// A man's gown hangs straight from the chest.
// A long gown: open in front, falling from the shoulders, its fronts and
// collar faced with fur or velvet. The sleeves are drawn by gownSleeve.
export function gown(b, d, at, skirt, money = 2) {
  marked(b, () => drawGown(b, d, at, skirt, money))
}
function drawGown(b, d, at, skirt, money) {
  const color = d.outerColor
  // Civic and merchant gowns were faced with fur; a minister's with black.
  const female = d.female
  // The facing turned back down the fronts and lying as a collar: a darker
  // cloth of the gown's own colour, or fur on a rich man's black gown.
  const facing = d.facing ?? (d.rank === 'clergy' ? 0x232026 : money >= 3 && dark(color) ? 0x4a3727 : tint(color, 0.66))
  const hem = female ? skirt[0][0] - 0.004 : -0.78
  const phase = d.seed * 0.53
  const chest = 0.34
  function shell(a, y, pad = 0) {
    if (y >= chest) return at(a, y, 0.02 + 0.012 * ramp(y, 0.5, chest) + pad)
    const [x0, , z0] = at(a, chest, 0.032)
    const fold = sin(11 * a + phase + 6 * y) * ramp(-y, -0.2, 0.5)
    if (female) {
      // Out over the hips of the petticoat beneath.
      const [X, Z] = lookup(skirt.slice().reverse(), min(y, skirt.at(-1)[0]))
      const t = ramp(y, chest, 0.02)
      const sx = sin(a),
        cz = cos(a)
      // Clear the petticoat's pleats, which stand out up to 0.045.
      const x1 = (X + 0.055) * sx * (1 + 0.03 * (fold + 1)),
        z1 = (Z + 0.055) * cz * (1 + 0.03 * (fold + 1))
      return [mix(x0, x1, t) + pad * sx, y, mix(z0, z1, t) + pad * cz, 0.85 + 0.15 * fold]
    }
    // A man's gown hangs from the shoulders and flares a little to the hem,
    // fullest behind, clear of the breeches beneath.
    const [X, Z] = lookup(beneath(d).slice().reverse(), max(-0.44, min(y, 0.1)))
    const flare = ramp(y, chest, -0.05)
    const spread = 0.06 * flare + 0.09 * ramp(y, -0.05, hem)
    const r = 1 + 0.03 * (fold + 1)
    const len0 = Math.hypot(x0, z0) || 1
    const need = Math.hypot(X * sin(a), Z * cos(a)) - len0
    // Room at the hips for the purse, penner or knife at the belt.
    const belt = 0.03 * sin(a) ** 2 * ramp(y, -0.3, -0.12) * ramp(y, 0.2, 0.05)
    const grow = max(spread, need * flare) + belt
    return [
      (x0 + ((grow + pad) * x0) / len0) * r,
      y,
      (z0 + ((grow * (cos(a) < 0 ? 1.3 : 1) + pad) * z0) / len0) * r,
      0.84 + 0.14 * fold,
    ]
  }
  const top = neckline(d)
  const point = (u, v, pad = 0) => {
    const y = mix(top, hem, v)
    // A small boy's long coat is closed to the hem, and so is a friar's gown.
    const opening = female ? mix(0.13, 0.58, ramp(v, 0.1, 0.9)) : (d.age ?? 30) < 7 || d.closed ? 0.05 : mix(0.22, 0.52, ramp(v, 0.1, 1))
    return shell(mix(opening, tau - opening, u), y, pad)
  }
  b.kind = money >= 3 && !female ? K.velvet : K.cloth
  sheet(b, 84, 28, (u, v) => point(u, v), color, outward)
  // Turned-back fronts and the hem.
  b.kind = money >= 3 ? K.velvet : K.cloth
  // Broad where it turns back below the collar, narrowing to a hand's
  // breadth down the front.
  const width = (v) => (female ? 0.022 : mix(0.05, 0.022, ramp(v, 0.05, 0.35)))
  sheet(b, 2, 28, (u, v) => point(width(v) * u, v, 0.004), facing, outward)
  sheet(b, 2, 28, (u, v) => point(1 - width(v) + width(v) * u, v, 0.004), facing, outward)
  sheet(b, 84, 1, (u, f) => point(u, 0.988 + 0.012 * f, 0.003), facing, outward)
  // A broad collar lying on the shoulders.
  sheet(
    b,
    48,
    4,
    (u, v) => {
      const a = mix(0.25, tau - 0.25, u)
      const back = max(0, -cos(a))
      const y = mix(top + 0.003, (female ? 0.5 : 0.455) - 0.02 * back, v)
      return at(a, y, 0.028 + 0.006 * v)
    },
    facing,
    outward,
  )
}

// The upper sleeve of a gown, puffed over the shoulder. A man's gown also
// has a long hanging sleeve behind the arm.
export function gownSleeve(b, d, side, money = 2) {
  const color = d.outerColor
  b.kind = money >= 3 && !d.female ? K.velvet : K.cloth
  // Wide enough to cover a full smock sleeve gathered beneath it.
  const r = d.female ? 0.106 : 0.102
  rings(
    b,
    30,
    [
      [-0.2, r * 0.88, r * 0.93, 0, -0.004],
      [-0.18, r * 0.95, r * 1.01, 0, -0.006],
      [-0.09, r, r * 1.06, 0, -0.008],
      [-0.01, r * 0.98, r * 1.05, 0, -0.006],
      [0.04, r * 0.82, r * 0.88, 0, -0.004],
      [0.062, r * 0.5, r * 0.55],
      [0.07, 0],
    ],
    color,
    ([x, y, z, l], a) => [x * (1 + 0.04 * sin(8 * a)), y, z * (1 + 0.04 * sin(8 * a)), l * (0.9 + 0.1 * sin(8 * a))],
  )
  if (d.female) return
  // The hanging sleeve: a flattened tube falling behind the arm to the
  // knee, with the arm passing out through a slit at the elbow.
  rings(
    b,
    16,
    [
      [-0.66, 0, 0, 0, -0.06],
      [-0.65, 0.044, 0.02, 0, -0.06],
      [-0.4, 0.048, 0.024, 0, -0.064],
      [-0.2, 0.05, 0.026, 0, -0.07],
      [-0.12, 0.052, 0.03, 0, -0.062],
    ],
    tint(color, 0.95),
    ([x, y, z, l], a) => [x, y, z, l * (0.86 + 0.14 * cos(a))],
  )
}

// A kerchief: a square of linen folded corner to corner, laid over the
// shoulders and pinned or tucked at the breast.
export function kerchief(b, at, d) {
  b.kind = K.linen
  const cloth = d.outdoor ? tint(d.colors[2], 1.24) : linen
  for (const side of both) {
    const point = (u, v, pad = 0) => {
      const a = side * mix(0.17 + u * 1.1, 0.01 + 0.057 * u, v)
      return at(a, mix(0.534 - 0.053 * u, 0.303 + 0.064 * u, v), 0.006 + 0.009 * sin(u * PI) + pad)
    }
    sheet(b, 10, 8, (u, v) => point(u, v), cloth)
    for (const t of [0.11, 0.23])
      sheet(b, 1, 8, (u, v) => point(t + 0.023 * u, v, 0.001), d.outdoor ? d.colors[3] : tint(cloth, 0.86))
  }
  // Behind, the point of the fold falls between the shoulder blades.
  sheet(
    b,
    16,
    6,
    (u, v) => {
      const a = PI + (2 * u - 1) * mix(1.3, 0.02, v)
      return at(a, mix(0.535, 0.33, v), 0.007 + 0.004 * sin(PI * u))
    },
    cloth,
  )
}

// A partlet covers the neck and upper chest under an open bodice, with its
// own small collar. A pair of ties closes the front.
export function partlet(b, at, d) {
  const pale = d.variant !== 5
  const cloth = pale ? linen : 0x282330
  const thread = pale ? d.colors[0] : d.colors[3]
  b.kind = pale ? K.linen : K.cloth
  const point = (a, v, extra = 0) => {
    const hem = 0.35 + 0.076 * sin(a) ** 4
    return at(a, hem + v * (0.529 - hem), 0.016 + extra + 0.0023 * sin(28 * a) * v)
  }
  sheet(b, 64, 10, (u, v) => point(u * tau, v), cloth, { wrap: true })
  for (const h of [0.019, 0.084])
    sheet(b, 64, 1, (u, v) => point(u * tau, h + 0.021 * v, 0.002), thread, { wrap: true })
  for (const side of both) {
    sheet(b, 2, 10, (u, v) => point(side * (0.01 + 0.026 * u), v, 0.002), thread)
    sheet(
      b,
      2,
      10,
      (u, v) => {
        const [x, y, z] = point(side * (0.061 + 0.14 * v + 0.03 * sin(v * tau) + u * 0.035), 0, 0.003)
        return [x, y - 0.085 * v, z + 0.007 * sin(v * PI)]
      },
      thread,
    )
  }
}

// Things hung at the girdle or belt. The surface is the belt line itself.
// side: -1 for the left hip, +1 for the right.
function hang(b, at, angle, y, draw) {
  const [x, h, z] = at(angle, y, 0.012)
  b.local(x, h, z, angle, () => draw())
}

export function keys(b, at, angle = -0.84, y = 0.112) {
  b.kind = K.metal
  const [x, h, z] = at(angle, y, 0.029)
  b.box(x, h - 0.015, z, 0.03, 0.068, 0.019, 0x573c28)
  sweep(
    b,
    Array.from({ length: 15 }, (_, j) => [
      x + 0.029 * cos((j * PI) / 7),
      h - 0.053 + 0.029 * sin((j * PI) / 7),
      z + 0.032,
      0.0036,
    ]),
    brass,
    5,
  )
  for (let j = 0; j < 3; j++) {
    const u = x + 0.021 * (j - 1),
      a = u + 0.026 * (j - 1),
      k = h - 0.191 + 0.012 * j
    b.rod([u, h - 0.073, z + 0.038], [a, k, z + 0.067], 0.0047, silver, 6)
    b.box(a + 0.007, k + 0.008, z + 0.067, 0.021, 0.016, 0.007, brass, [0, 0, 0.24 * (j - 1)])
  }
}

// An eating knife in a leather sheath, worn at the hip by men and women.
export function knife(b, at, angle, y) {
  hang(b, at, angle, y, () => {
    b.kind = K.leather
    b.rod([0, 0.0, 0.006], [0, -0.03, 0.012], 0.003, leather, 5)
    // Sheath: a flattened taper.
    b.lathe(
      0,
      -0.14,
      0.016,
      [
        [0, 0.001],
        [0.004, 0.004],
        [0.06, 0.008],
        [0.11, 0.011],
        [0.112, 0],
      ],
      0x5a3320,
      8,
      0.45,
    )
    b.kind = K.cloth
    b.cyl(0, -0.012, 0.016, 0.008, 0.009, 0.046, 0x3a2a20, 8)
    b.kind = K.metal
    b.ball(0, 0.012, 0.016, 0.01, 0.008, 0.01, iron, null, 6)
  })
}

// A penner (pen case) and inkhorn hung by a cord, the mark of a clerk.
export function penner(b, at, angle, y) {
  hang(b, at, angle, y, () => {
    b.kind = K.cloth
    b.rod([0, 0, 0.006], [0.012, -0.07, 0.02], 0.0018, cord, 4)
    b.rod([0, 0, 0.006], [-0.02, -0.08, 0.018], 0.0018, cord, 4)
    b.kind = K.leather
    b.cyl(0.014, -0.135, 0.02, 0.011, 0.011, 0.13, 0x3b2a20, 10)
    b.ball(0.014, -0.07, 0.02, 0.012, 0.008, 0.012, 0x3b2a20, null, 8)
    b.kind = K.metal
    // A horn bottle with a stopper.
    b.lathe(
      -0.022,
      -0.135,
      0.022,
      [
        [0, 0],
        [0.004, 0.016],
        [0.03, 0.017],
        [0.045, 0.009],
        [0.055, 0.007],
        [0.057, 0],
      ],
      0x6c5a3c,
      10,
    )
  })
}

// A hammer through a loop and a small leather pouch, for a craftsman.
export function tools(b, at, angle, y) {
  hang(b, at, angle, y, () => {
    b.kind = K.leather
    b.box(0, -0.055, 0.02, 0.075, 0.09, 0.03, 0x6a4128)
    b.box(0, -0.02, 0.036, 0.077, 0.036, 0.006, 0x58331f)
    b.kind = K.cloth
    b.rod([0.05, -0.02, 0.018], [0.07, -0.2, 0.03], 0.007, 0x8a6a45, 6)
    b.kind = K.metal
    b.box(0.05, -0.015, 0.018, 0.022, 0.06, 0.02, iron, [0, 0, 0.1])
  })
}

// A drawstring purse from the belt.
export function purse(b, at, angle, y, color = 0x4a2a1a) {
  hang(b, at, angle, y, () => {
    b.kind = K.leather
    b.rod([0, 0.012, 0.006], [0, -0.068, 0.042], 0.006, color, 6)
    b.lathe(
      0,
      -0.107,
      0.045,
      [
        [-0.073, 0],
        [-0.065, 0.039],
        [-0.036, 0.056],
        [0.004, 0.049],
        [0.042, 0.022],
        [0.06, 0.032],
      ],
      tint(color, 1.61),
      16,
      0.61,
      0.21,
    )
    rings(
      b,
      20,
      [
        [-0.0645, 0.028, 0.018, 0, 0.045],
        [-0.06, 0.0295, 0.0195, 0, 0.045],
        [-0.0555, 0.028, 0.018, 0, 0.045],
      ],
      cord,
    )
    for (const f of both) b.rod([0, -0.061, 0.062], [0.031 * f, -0.122, 0.084], 0.0024, cord, 4)
  })
}

// A rapier on hangers at the left hip, sloping back, and a dagger behind
// the right hip. Drawn in the hips' frame so it rides the pelvis.
export function sword(b, hipSpan = 1) {
  const s = -1
  const top = [s * 0.205 * hipSpan, 0.04, 0.02]
  const tip = [s * 0.27 * hipSpan, -0.72, -0.34]
  b.kind = K.leather
  b.rod(top, tip, 0.012, 0x2a1f1c, 8, 0.009)
  b.kind = K.metal
  b.ball(tip[0], tip[1], tip[2], 0.011, 0.014, 0.011, brass, null, 6)
  // Hilt: grip, pommel, quillons and a knuckle guard.
  const dir = tip.map((v, i) => v - top[i])
  const len = Math.hypot(...dir)
  const up = dir.map((v) => -v / len)
  const at = (t) => top.map((v, i) => v + up[i] * t)
  b.rod(at(0.02), at(0.13), 0.0085, 0x2a2420, 6)
  const p = at(0.145)
  b.ball(p[0], p[1], p[2], 0.019, 0.019, 0.019, 0x9a9690, null, 8)
  const q = at(0.025)
  b.rod([q[0], q[1], q[2] + 0.08], [q[0], q[1], q[2] - 0.08], 0.0045, 0x8a8680, 5)
  sweep(
    b,
    Array.from({ length: 9 }, (_, i) => {
      const t = i / 8
      const c = at(0.025 + 0.11 * t)
      return [c[0] + s * 0.04 * sin(PI * t), c[1], c[2] + 0.025 * sin(PI * t), 0.0035]
    }),
    0x8a8680,
    5,
  )
  rings(
    b,
    14,
    [
      [-0.012, 0.03, 0.03],
      [0, 0.036, 0.036],
      [0.006, 0.0, 0.0],
    ],
    0x8a8680,
    ([x, y, z, l]) => {
      // Small cup over the ricasso, turned to lie along the blade.
      const c = at(0.018)
      return [c[0] + x, c[1] + y * 0.4, c[2] + z, l]
    },
  )
  // Hangers from the belt.
  b.kind = K.leather
  for (const t of [0.18, 0.3]) {
    const c = top.map((v, i) => v + (dir[i] * t) / len)
    b.rod([s * 0.17 * hipSpan, 0.085, -0.05 + 0.1 * t], c, 0.004, 0x3a261c, 4)
  }
  // Dagger behind the right hip, near level.
  const d0 = [0.12 * hipSpan, 0.07, -0.19 * hipSpan],
    d1 = [-0.05 * hipSpan, 0.02, -0.215 * hipSpan]
  b.rod(d0, d1, 0.009, 0x2a1f1c, 6, 0.006)
  b.kind = K.metal
  b.rod([d0[0] + 0.01, d0[1], d0[2]], [d0[0] + 0.08, d0[1] + 0.01, d0[2] + 0.005], 0.006, 0x2a2420, 6)
  b.ball(d0[0] + 0.088, d0[1] + 0.01, d0[2] + 0.005, 0.012, 0.012, 0.012, 0x9a9690, null, 6)
  b.rod([d0[0] + 0.01, d0[1] - 0.04, d0[2]], [d0[0] + 0.01, d0[1] + 0.04, d0[2]], 0.004, 0x8a8680, 5)
}

// A household badge sewn on the left sleeve of a livery coat. The device is
// a plain roundel with a raised boss; the real devices were the arms or
// emblem of the master.
export function badge(b, at, color = silver) {
  b.kind = K.metal
  const [x, y, z] = at(-PI / 2, 0.205, 0.004)
  b.cyl(x - 0.002, y, z, 0.03, 0.03, 0.006, color, 12, [0, 0, PI / 2])
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6
    b.ball(x - 0.006, y + 0.017 * sin(a), z + 0.017 * cos(a), 0.004, 0.008, 0.008, tint(color, 0.8), null, 5)
  }
  b.ball(x - 0.007, y, z, 0.006, 0.012, 0.012, tint(color, 1.1), null, 6)
}

// Empty outer sleeves that hang from the shoulders of a gown.
export function hangingSleeves(b, at, d) {
  b.kind = K.velvet
  for (const side of both) {
    const [x, y, z] = at(side * 1.87, 0.45)
    const point = (u, v, pad = 0) => {
      const w = 2 * u - 1
      const fold = sin(5 * PI * u + 0.8 * v)
      const flare = 1 - (1 - v) ** 2
      return [
        x + side * (0.018 + 0.274 * flare + (0.016 + 0.065 * flare) * w + 0.009 * fold + pad),
        y - v * (0.965 - 0.081 * w * w + 0.036 * w),
        z - 0.015 - 0.262 * flare - (0.041 + 0.088 * flare) * w + 0.022 * fold + pad,
        0.85 + 0.21 * fold,
      ]
    }
    sheet(b, 32, 16, (u, v) => point(u, v), tint(d.colors[0], 1.3))
    for (const u of [0.004, 0.928]) sheet(b, 2, 16, (f, v) => point(u + 0.068 * f, v, 0.0018), d.colors[3])
    for (const v of [0.951, 0.979]) sheet(b, 32, 1, (u, f) => point(u, v + 0.009 * f, 0.002), d.colors[3])
  }
}
