// North is -Z. Pixel readings are from the right-hand diagram of Clegg,
// fig. 78 (MOLA, interpreted plan, 560 by 521), not total-station points.
// Preserve the obliquity of the front and the unequal gallery depths.
export const outside = [
  [299, 140],
  [362, 139],
  [406, 156],
  [445, 183],
  [447, 246],
  [450, 298],
  [427, 351],
  [386, 385],
  [335, 397],
  [282, 390],
  [242, 354],
  [218, 305],
  [219, 251],
  [219, 187],
  [255, 159],
]
export const inside = [
  [310, 175],
  [353, 174],
  [390, 189],
  [414, 203],
  [410, 257],
  [412, 292],
  [397, 328],
  [369, 351],
  [335, 359],
  [300, 352],
  [272, 330],
  [256, 297],
  [256, 261],
  [251, 206],
  [279, 188],
]
export const metre = ([x, y]) => [(x - 335) / 10.7, (y - 234) / 10.7]
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
export const at = (a, y) => [a[0], y, a[1]]
export const signedArea = (p) =>
  p.reduce((s, [x, z], i) => {
    const b = p[(i + 1) % p.length]
    return s + x * b[1] - z * b[0]
  }, 0) / 2
export function contains(p, x, z) {
  let test = false
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [a, b] = p[j],
      [c, d] = p[i]
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) test = !test
  }
  return test
}
export function nearest([x, z], [a, b], [c, d]) {
  const u = Math.min(
    1,
    Math.max(0, ((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2 || 1)),
  )
  return [a + (c - a) * u, b + (d - b) * u]
}
export function edge(p, q) {
  return Math.min(...q.map((a, i) => dist(p, nearest(p, a, q[(i + 1) % q.length]))))
}
export const deck = 1.34,
  tiers = [deck, deck + 3.6576, deck + 7.0104, deck + 9.7536]
const separation = 6.24 / Math.hypot(1, 4 / 81)
export const col = [
  [-2.76, -0.76],
  [-2.76 + separation, -0.76 + (separation * 4) / 81],
]
export const along = (x) => ((x + 0.5 / 10.7) * 4) / 81
export const ground = (x, z) => 0.23 * Math.max(0, Math.min(1, (z - along(x)) / 11.67757))
export const gBay = (i) => i >= 2 && i <= 13
export function survey(wide = false, levels = 3) {
  const inner = inside.map(metre),
    outer = outside.map(metre)
  const a = metre([294, 232]),
    b = metre([375, 236])
  const left = mix(a, b, wide ? 0.5 - 4.2 / dist(a, b) : 0),
    right = mix(a, b, wide ? 0.5 + 4.2 / dist(a, b) : 1)
  const stage = [inner[14], inner[0], inner[1], inner[2], right, left]
  const yard = [left, right, ...inner.slice(2)]
  const point = (i, t, v = 0) => {
    const at = (k) => mix(inner[k % 15], outer[k % 15], v)
    return mix(at(i), at(i + 1), t)
  }
  const ring = (i, v) => point(i, 0, v)
  const portal = (i, width, depth, frac = 0.5) => {
    const loc = point(i, frac),
      end = point(i, frac, 1)
    const up = mix(loc, end, -depth / dist(loc, end))
    const cut = (pt) => {
      const [x, z] = pt,
        ratio = (width * 0.5) / dist(inner[i], inner[i + 1])
      const w = mix(inner[i], inner[i + 1], ratio).map((a, j) => a - inner[i][j])
      return [
        [x - w[0], z - w[1]],
        [x + w[0], z + w[1]],
      ]
    }
    return { loc, end, up, poly: [...cut(up), ...cut(end).reverse()], cut }
  }
  return {
    yard,
    stage,
    inner,
    outer,
    point,
    ring,
    wide,
    levels,
    ground,
    benches: [],
    doors: [portal(8, 2.03, 1.77), portal(11, 1.47, 1.81, 0.43)],
    eave: tiers[levels],
  }
}
export function measures(p) {
  const span = (points, i) => Math.max(...points.map((a) => a[i])) - Math.min(...points.map((a) => a[i]))
  return {
    ew: span(p.outer, 0),
    ns: span(p.outer, 1),
    front: dist(...p.stage.slice(-2)),
    depth: -Math.min(...p.stage.map((a) => a[1])),
    area: signedArea(p.stage),
    yard: signedArea(p.yard),
    centres: dist(...col),
  }
}
