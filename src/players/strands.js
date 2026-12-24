// Hair is laid in ribbons, each a few millimetres to a couple of centimetres
// wide, with the single hairs drawn on it by `lockMaterial` in likeness.js.
// That shader reads two things from here:
//   uv     across the ribbon, counted in hairs, and along it from root to tip.
//          Hairs come out of the skin over the first quarter of the length, so
//          a ribbon that starts at 0.25 is cut off square at the root.
//   along  the way the hair runs, for its shine, and in the fourth place how
//          many of its hairs are there, from 0 to 1. Nought is a solid lock.
const { sqrt, max, min, hypot } = Math

// The width of one hair as it is drawn. Real ones are ten times finer, and
// would be lost between the dots of the picture.
export const pitch = 0.00125
export const grown = 0.25

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (v) => {
  const l = hypot(v[0], v[1], v[2]) || 1
  return [v[0] / l, v[1] / l, v[2] / l]
}

export function strands(b) {
  if (!b.bins.has('hair')) b.bins.set('hair', { pos: [], norm: [], color: [], uv: [], index: [], kind: [], shade: [] })
  const bin = b.bins.get('hair')
  bin.along ??= []
  // A sheet of hair. `at(i, j)` gives each corner its place, the way it
  // faces, the way its hairs run, its colour, their number and place along.
  function sheet(columns, rows, at, { share = 1, close = false } = {}) {
    const w = columns + 1, first = bin.pos.length / 3
    b.panels?.push({ first: bin.index.length, offset: first, columns, rows, reverse: false, wrap: false, close })
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= columns; i++) {
        const { p, n, t, color, light, lane, v } = at(i, j)
        bin.pos.push(p[0], p[1], p[2])
        bin.norm.push(n[0], n[1], n[2])
        bin.color.push(color.r * light, color.g * light, color.b * light)
        bin.uv.push(lane, v)
        bin.along.push(t[0], t[1], t[2], share)
        const k = first + j * w + i
        if (i && j) bin.index.push(k - w - 1, k - w, k, k - w - 1, k, k - 1)
      }
    return { first: 3 * first, size: 3 * w, rows }
  }
  // The rows of `path` are [x, y, z] with the outward direction of the head
  // beside them in `out`. `wide(v)` is the half width at each row and `most`
  // the half width that its hairs are counted over.
  function ribbon(path, out, {
    wide, most, color, light = () => 1, share = 1, start = grown, end = 1, bow = 0.5, twist = 0, lane = 0, columns = 2, close = false,
  }) {
    const rows = path.length - 1
    let t, n, side, half, shade, row = -1
    const lay = (j) => {
      row = j
      const p = path[j], a = path[max(0, j - 1)], c = path[min(rows, j + 1)]
      t = unit([c[0] - a[0], c[1] - a[1], c[2] - a[2]])
      n = out[j]
      const lean = t[0] * n[0] + t[1] * n[1] + t[2] * n[2]
      n = unit([n[0] - lean * t[0], n[1] - lean * t[1], n[2] - lean * t[2]])
      const flat = cross(t, n)
      // Turn the ribbon a little about its own length, so that neighbours
      // overlap edge over face, like tiles, and not in one smooth sheet.
      side = [flat[0] + twist * n[0], flat[1] + twist * n[1], flat[2] + twist * n[2]]
      half = wide(j / rows)
      shade = light(j / rows)
    }
    return sheet(columns, rows, (i, j) => {
      if (j !== row) lay(j)
      const u = (2 * i) / columns - 1, p = path[j], v = j / rows
      // The middle stands up and the edges lie down on what is beneath.
      const rise = bow * half * (0.5 - u * u)
      return {
        p: [0, 1, 2].map((k) => p[k] + side[k] * half * u + n[k] * rise),
        n: unit([0, 1, 2].map((k) => n[k] + side[k] * u * 0.55)),
        // The hairs keep their number as the ribbon narrows and draw together.
        t, color, light: shade, lane: lane + (u * most) / pitch, v: start + (end - start) * v,
      }
    }, { share, close })
  }
  return { bin, ribbon, sheet }
}

// A curve through the given points, cut into so many lengths: equal ones, or
// shorter toward the root, where hair turns most, for a `lead` above 1.
export function evenly(points, rows, lead = 1) {
  const reach = [0]
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]]
    reach.push(reach[i - 1] + sqrt((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 + (b[2] - a[2]) ** 2))
  }
  const whole = reach.at(-1)
  let i = 0
  return Array.from({ length: rows + 1 }, (_, j) => {
    const at = whole * (j / rows) ** lead
    while (i < points.length - 2 && reach[i + 1] < at) i++
    const t = min(1, (at - reach[i]) / (reach[i + 1] - reach[i] || 1))
    return points[i].map((v, k) => v + (points[i + 1][k] - v) * t)
  })
}
export { cross, unit }
