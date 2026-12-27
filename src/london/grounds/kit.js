// Small pieces shared by the open grounds. Everything goes into the
// ordinary Frame materials (craft.js), so a whole site costs a handful of
// draw calls. Sizes are in metres; y is the height of the ground under the
// piece unless said otherwise.
import { mark } from '../../things/labels.js'
import * as ware from '../../things/fine/grocery.js'

const { sin, cos, PI, floor, hypot, atan2, max, min } = Math
export const sides = [-1, 1]

export const colour = {
  oakGrey: 0x857a6c, oakNew: 0xa67c52, elm: 0x6f5a45, ash: 0xb78452, iron: 0x3b322c,
  hemp: 0xc2975d, wattle: 0x9c8768, linen: 0xf3efe4, holland: 0xe9e2cf, lockram: 0xd9cdb2,
  turf: 0x7d8f3c, turfDark: 0x667a31, trodden: 0x9c8a5e, mud: 0x6b5a42, clay: 0x9a7d58,
  fresh: 0x7a5e3e, lime: 0xe8e2d2, stone: 0xb9ad98, ragstone: 0xa39a86, brick: 0xa4664c,
  water: 0x3c4434, tile: 0x9c4f36,
  straw: 0xc8ae6a, hay: 0xbfa35e, dung: 0x4a3c2b,
}

// Notes for the pointer. Same shape as things/catalogue.js entries.
export const note = (kind, name, text) => ({ kind, name, also: '', note: text })

// A frame over the site: local (u, v) on the ground, turned with the site.
// y(u, v) is the ground height there in the site's own axes.
export function site(b, flat, s, height) {
  const c = cos(s.a), n = sin(s.a)
  const world = (u, v) => [s.x + u * c + v * n, s.z - u * n + v * c]
  const y = (u, v) => height(...world(u, v))
  return { b, flat, s, y, world, height, mark: (x, h, z, r, thing, tall) => mark(b, x, h, z, r, thing, tall) }
}

// A sheet of ground following the fall, lifted a little above the field.
export function patch(S, u0, u1, v0, v1, tint, lift = 0.014, step = 3, skin = 'ground', jitter = 0) {
  const nu = Math.max(1, Math.ceil((u1 - u0) / step)), nv = Math.max(1, Math.ceil((v1 - v0) / step))
  for (let i = 0; i < nu; i++)
    for (let j = 0; j < nv; j++) {
      const a = u0 + ((u1 - u0) * i) / nu, A = u0 + ((u1 - u0) * (i + 1)) / nu
      const c = v0 + ((v1 - v0) * j) / nv, C = v0 + ((v1 - v0) * (j + 1)) / nv
      const p = (u, v) => [u, S.y(u, v) + lift, v]
      const t = jitter ? shade(tint, 1 - jitter / 2 + jitter * frac(sin(a * 12.9 + c * 78.2) * 437.5)) : tint
      S.flat.face(p(a, c), p(a, C), p(A, C), p(A, c), t, skin, [(A - a) / 2.4, (C - c) / 2.4])
    }
}
const frac = (x) => x - floor(x)
export function shade(hex, k) {
  const r = min(255, ((hex >> 16) & 255) * k), g = min(255, ((hex >> 8) & 255) * k), b = min(255, (hex & 255) * k)
  return (r << 16) | (g << 8) | b
}

// An irregular blot of ground (mud, straw, a trodden patch), as a fan of
// triangles with a ragged edge, following the fall.
export function blot(S, u, v, rx, rz, tint, lift = 0.018, rand = Math.random, n = 14, skin = 'ground') {
  const c = [u, S.y(u, v) + lift, v]
  const edge = []
  for (let i = 0; i < n; i++) {
    const t = (i / n) * 2 * PI, k = 0.7 + 0.45 * rand()
    const x = u + cos(t) * rx * k, z = v + sin(t) * rz * k
    edge.push([x, S.y(x, z) + lift * 0.6, z])
  }
  for (let i = 0; i < n; i++) S.flat.face(c, edge[(i + 1) % n], edge[i], edge[i], tint, skin, [rx / 1.2, rz / 1.2])
}

// A low mound: an elongated dome, as for a grave or a heap.
export function mound(S, u, v, w, h, d, tint, a = 0, skin = 'ground') {
  const y = S.y(u, v)
  const n = 6
  const ring = (i, k) => {
    const t = (i / n) * 2 * PI, r = [1, 0.8, 0.45][k]
    const x = (cos(t) * w * r) / 2, z = (sin(t) * d * r) / 2
    return [u + x * cos(a) + z * sin(a), y + [0, 0.55, 0.92][k] * h, v - x * sin(a) + z * cos(a)]
  }
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 2; k++) S.flat.face(ring(i, k), ring(i + 1, k), ring(i + 1, k + 1), ring(i, k + 1), shade(tint, 0.86 + 0.08 * k), skin, [w / 2.4, h])
    S.flat.face(ring(i, 2), ring(i + 1, 2), [u, y + h, v], [u, y + h, v], tint, skin, [w / 2.4, w / 2.4])
  }
}

// A post driven into the ground.
export function post(S, u, v, h, w = 0.13, tint = colour.oakGrey, lean = 0) {
  const y = S.y(u, v)
  S.b.box(u, y + h / 2 - 0.1, v, w, h + 0.2, w, tint, [lean, (u * 7 + v * 3) % 1, lean * 0.6], 'wood')
}

// Posts and rails between two points.
export function railing(S, p, q, { h = 1.05, rails = 2, every = 2.4, tint = colour.oakGrey, w = 0.12 } = {}) {
  const len = hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(len / every))
  for (let i = 0; i <= n; i++) post(S, p[0] + ((q[0] - p[0]) * i) / n, p[1] + ((q[1] - p[1]) * i) / n, h, w, tint)
  for (let i = 0; i < n; i++) {
    const a = [p[0] + ((q[0] - p[0]) * i) / n, p[1] + ((q[1] - p[1]) * i) / n]
    const c = [p[0] + ((q[0] - p[0]) * (i + 1)) / n, p[1] + ((q[1] - p[1]) * (i + 1)) / n]
    for (let k = 1; k <= rails; k++) {
      const t = (h * k) / (rails + 0.4)
      S.b.beam([a[0], S.y(...a) + t, a[1]], [c[0], S.y(...c) + t, c[1]], 0.07, 0.05, shade(tint, 0.95 + 0.1 * ((i + k) % 2)))
    }
  }
}

// A quickset hedge of hawthorn. Gaps are left where the list says.
export function hedge(S, p, q, r, { h = 1.4, gaps = [] } = {}) {
  const len = hypot(q[0] - p[0], q[1] - p[1])
  const at = (d) => [p[0] + ((q[0] - p[0]) * d) / len, p[1] + ((q[1] - p[1]) * d) / len]
  let from = 0
  for (const [g0, g1] of [...gaps, [len, len]]) {
    if (g0 - from > 0.5) S.plants().hedge(...at(from), ...at(g0), h, S.y)
    from = g1
  }
}

// A sheet of linen laid flat on the grass to bleach, pegged at the
// corners and the middle of the long sides.
export function laid(S, u, v, w, d, a, tint, r) {
  const y = S.y(u, v) + 0.03
  const c = cos(a), s = sin(a)
  const P = (x, z, lift = 0) => [u + x * c + z * s, y + lift, v - x * s + z * c]
  // A shallow ruck along the middle keeps it from looking like paint.
  const ruck = 0.02 + r() * 0.04
  S.b.face(P(-w / 2, -d / 2), P(-w / 2, d / 2), P(0, d / 2, ruck), P(0, -d / 2, ruck), tint, 'cloth', [w / 1.1, d / 0.9])
  S.b.face(P(0, -d / 2, ruck), P(0, d / 2, ruck), P(w / 2, d / 2), P(w / 2, -d / 2), shade(tint, 0.96), 'cloth', [w / 1.1, d / 0.9])
  for (const [x, z] of [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2], [0, -d / 2], [0, d / 2]]) {
    const [px, py, pz] = P(x, z)
    S.b.box(px, py + 0.04, pz, 0.03, 0.12, 0.03, colour.ash, [0.3, 0, 0.1], 'wood')
  }
}

// A trestle table: two trestles and boards, the front edge on local +z.
export function trestle(S, u, v, a, w = 2.4, d = 0.9, h = 0.82, tint = colour.ash) {
  const y = S.y(u, v)
  S.b.local(u, y, v, a, () => {
    for (const x of [-w / 2 + 0.25, w / 2 - 0.25]) {
      for (const z of [-1, 1]) S.b.beam([x - 0.18, 0, z * d * 0.38], [x, h - 0.05, z * d * 0.3], 0.06, 0.06, colour.oakGrey)
      S.b.box(x, h - 0.06, 0, 0.09, 0.07, d * 0.9, colour.oakGrey, null, 'wood')
    }
    for (let k = 0; k < 3; k++) S.b.box(0, h, -d / 2 + d / 6 + (k * d) / 3, w, 0.05, d / 3 - 0.01, shade(tint, 0.9 + 0.08 * k), null, 'wood')
  })
  return y + h + 0.025
}

// A penthouse on four poles, falling towards the front (+z). `sag` is how
// far the middle of the cloth drops, `lean` tips the poles sideways, `skin`
// is 'cloth' or 'wood' (a board roof), and `patch` a second colour for one
// panel, as for a mended cloth.
export function penthouse(S, u, v, a, w, d, tint, hi = 2.35, lo = 2.0, { sag = 0.08, lean = 0, skin = 'cloth', patch = null, valance = true } = {}) {
  const y = S.y(u, v)
  S.b.local(u, y, v, a, () => {
    const L = (x, h) => x + lean * h
    for (const x of [-w / 2, w / 2])
      for (const [z, h] of [[-d / 2, hi], [d / 2, lo]]) S.b.beam([x, 0, z], [L(x, h), h, z], 0.07, 0.07, colour.oakGrey)
    S.b.beam([L(-w / 2, hi), hi, -d / 2], [L(w / 2, hi), hi, -d / 2], 0.06, 0.06, colour.oakGrey)
    S.b.beam([L(-w / 2, lo), lo, d / 2], [L(w / 2, lo), lo, d / 2], 0.06, 0.06, colour.oakGrey)
    const n = 4
    const board = skin === 'wood'
    for (let i = 0; i < n; i++) {
      const x0 = -w / 2 + (w * i) / n, x1 = x0 + w / n
      const m0 = board ? 0 : sin((PI * i) / n) * sag, m1 = board ? 0 : sin((PI * (i + 1)) / n) * sag
      const t = patch != null && i === 2 ? patch : shade(tint, 0.92 + 0.08 * (i % 2))
      S.b.face([L(x0, hi), hi + 0.04 - m0 * 0.3, -d / 2 - 0.05], [L(x0, lo), lo + 0.04 - m0, d / 2 + 0.08], [L(x1, lo), lo + 0.04 - m1, d / 2 + 0.08], [L(x1, hi), hi + 0.04 - m1 * 0.3, -d / 2 - 0.05], t, skin, board ? [w / n / 0.6, d / 0.9] : [w / n / 0.54, d / 0.45])
    }
    // A valance along the low edge.
    if (valance && !board) S.b.face([L(-w / 2, lo), lo + 0.04, d / 2 + 0.08], [L(w / 2, lo), lo + 0.04, d / 2 + 0.08], [L(w / 2, lo), lo - 0.2, d / 2 + 0.09], [L(-w / 2, lo), lo - 0.2, d / 2 + 0.09], shade(tint, 0.8), 'cloth', [w / 0.54, 0.5])
  })
}

// A wicker basket with a heap of something round in it.
export function basket(S, x, y, z, r0, h, tint, fill, rnd, n = 9, size = 0.08) {
  if (S.b.near) return closeBasket(S.b, x, y, z, r0, h, fill, rnd, n, size)
  S.b.cyl(x, y + h / 2, z, r0, r0 * 0.82, h, 0xa57a45, 9, null, 'wood')
  S.b.cyl(x, y + h + 0.005, z, r0 * 1.03, r0 * 1.03, 0.025, 0x8c6236, 9, null, 'wood')
  if (fill == null) return
  for (let i = 0; i < n; i++) {
    const t = i * 2.4, d = r0 * 0.75 * Math.sqrt(i / n)
    S.b.oval(x + cos(t) * d, y + h + size * 0.4 + (1 - d / r0) * size, z + sin(t) * d, size, size * 0.9, size, shade(fill, 0.85 + 0.3 * rnd()), [0, t, 0])
  }
}

// The same basket woven, and what is in it one by one.
function closeBasket(b, x, y, z, r0, h, fill, rnd, n, size) {
  // The street's basket swells a little over its foot.
  if (h > 0.02) ware.weave(b, x, y, z, [r0 * 0.82, r0 * 0.82], [r0, r0], h, 0xa57a45, { stakes: 27, bow: 0.05 })
  if (fill == null) return
  const L = ware.lot(), r = b.near.r, onions = b.near.kind === 'onionsack'
  for (let i = 0; i < n; i++) {
    const t = i * 2.4, d = r0 * 0.75 * Math.sqrt(i / n)
    const X = x + cos(t) * d, Y = y + h + size * 0.1 + (1 - d / r0) * size * 0.55, Z = z + sin(t) * d, color = shade(fill, 0.85 + 0.3 * rnd())
    if (onions) ware.onion(b, X, Y - size * 0.45, Z, size * 13.5, color, { turn: t, peel: i % 4 === 0 })
    else ware.orange(L, X, Y, Z, size * 1.02, color, r)
  }
  // More under them, filling the basket.
  if (!onions) for (let i = 0; i < 10; i++) {
    const t = i * 2.4 + 2, d = r0 * 0.5 * Math.sqrt((i + 0.5) / 10)
    ware.orange(L, x + cos(t) * d, y + h + size * 0.2, z + sin(t) * d, size, shade(fill, 0.85), r)
  }
  for (let i = 0; i < 14; i++) {
    const t = i * 2.4 + 1, d = r0 * 0.7 * Math.sqrt((i + 0.5) / 14)
    const X = x + cos(t) * d, Z = z + sin(t) * d, color = shade(fill, 0.75)
    if (onions) ware.onion(b, X, y + h - size * 0.8, Z, size * 14, color, { turn: t * 2 })
    else ware.orange(L, X, y + h - size * 0.25, Z, size, color, r)
  }
  if (onions) return b.near.tell('The onions still have their dry roots and papery coats.')
  L.draw(b, 'fruit')
  b.near.tell('Each orange has a pitted skin and the dry green star of its stalk.')
}

// A coopered tub.
export function tub(S, x, y, z, r0, h, tint = 0x6e5136, top = null) {
  S.b.cyl(x, y + h / 2, z, r0, r0 * 0.88, h, tint, 10, null, 'wood')
  for (const k of [0.2, 0.8]) S.b.cyl(x, y + h * k, z, r0 * (1.02 - 0.1 * k) , r0 * (1.02 - 0.1 * k), 0.03, colour.iron, 10)
  if (top != null) S.b.cyl(x, y + h * 0.88, z, r0 * 0.92, r0 * 0.92, 0.02, top, 10)
}

// A sack standing on its end.
export function sackUp(S, x, y, z, h, tint, a = 0) {
  S.b.oval(x, y + h * 0.45, z, 0.46, h * 0.95, 0.38, tint, [0, a, 0])
  S.b.cyl(x, y + h * 0.95, z, 0.06, 0.12, 0.12, shade(tint, 0.9), 6, null, 'cloth')
}

// Rope or cord between two points with a little sag.
export function cord(S, p, q, sag = 0.08, r = 0.012, tint = colour.hemp) {
  const n = 4
  let last = p
  for (let i = 1; i <= n; i++) {
    const t = i / n
    const pt = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t - sin(PI * t) * sag, p[2] + (q[2] - p[2]) * t]
    S.b.rod(last, pt, r, tint, 4)
    last = pt
  }
}

// A small timber shed with a tiled or thatched roof, door on +z.
export function shed(S, u, v, a, w, d, h, { roof = 'tiles', tint = colour.oakGrey, wall = 0x8d7a62, door = true, open = false } = {}) {
  const y = S.y(u, v)
  S.b.local(u, y, v, a, () => {
    const wallSkin = 'wood'
    if (!open) {
      S.b.box(0, h / 2, -d / 2 + 0.05, w, h, 0.1, wall, null, wallSkin)
      for (const x of [-w / 2 + 0.05, w / 2 - 0.05]) S.b.box(x, h / 2, 0, 0.1, h, d, shade(wall, 0.95), null, wallSkin)
      if (door) {
        S.b.box(-w / 4 - 0.4, h / 2, d / 2 - 0.05, w / 2 - 0.8, h, 0.1, wall, null, wallSkin)
        S.b.box(w / 4 + 0.4, h / 2, d / 2 - 0.05, w / 2 - 0.8, h, 0.1, wall, null, wallSkin)
        S.b.box(0, h - 0.2, d / 2 - 0.05, 1.6, 0.4, 0.1, wall, null, wallSkin)
        S.b.box(0, (h - 0.4) / 2, d / 2 - 0.02, 1.5, h - 0.4, 0.05, 0x2a221b, null, 'base')
      } else S.b.box(0, h / 2, d / 2 - 0.05, w, h, 0.1, wall, null, wallSkin)
      for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) S.b.box(x, h / 2, z, 0.16, h, 0.16, tint, null, 'wood')
    } else for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) S.b.box(x, h / 2, z, 0.16, h, 0.16, tint, null, 'wood')
    // Gable roof running along w.
    const ridge = h + Math.min(w, d) * 0.45, over = 0.3
    for (const s of sides) {
      S.b.face([-w / 2 - over, h - 0.1, s * (d / 2 + over)], [w / 2 + over, h - 0.1, s * (d / 2 + over)], [w / 2 + over, ridge, 0], [-w / 2 - over, ridge, 0],
        roof === 'tiles' ? colour.tile : 0xa89058, roof, [w / 2.33, d / 1.9])
      S.b.face([s * w / 2, h, -d / 2], [s * w / 2, h, d / 2], [s * w / 2, ridge - 0.05, 0], [s * w / 2, ridge - 0.05, 0], wall, wallSkin, [d / 2.2, 1])
    }
  })
}

export { mark }
