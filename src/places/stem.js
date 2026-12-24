// Bent round stems: creeper, brushwood, the canes of a vine.
import * as T from 'three'

const { sin, cos, PI, abs, max, min, hypot } = Math

export const bin = (b, skin) => {
  if (!b.bins.has(skin)) b.bins.set(skin, { pos: [], norm: [], color: [], uv: [], index: [] })
  return b.bins.get(skin)
}
// Build in a frame turned any way, where Frame.local only turns about y.
const spin = new T.Matrix4()
export function placed(b, x, y, z, turn, build) {
  const saved = b.frame
  b.frame = saved.clone().multiply(spin.makeRotationFromEuler(new T.Euler(...turn, 'YXZ')).setPosition(x, y, z))
  build()
  b.frame = saved
}

// A bent stem through `path`, [x, y, z, radius] at each point, with a skin of
// `n` sides. Without end caps it costs half as much as a row of rods.
const v = new T.Vector3()
export function stem(b, path, c, n = 4, skin = 'wood') {
  const out = bin(b, skin), first = out.pos.length / 3, tint = new T.Color(c)
  // Its cross direction is taken from the axis it runs along least, so a
  // stem does not twist where it turns.
  const go = [0, 1, 2].map((k) => path.reduce((sum, q, i) => sum + (i ? abs(q[k] - path[i - 1][k]) : 0), 0))
  const ref = go.indexOf(min(...go))
  let run = 0
  path.forEach(([x, y, z, r], i) => {
    const a = path[max(0, i - 1)], d = path[min(path.length - 1, i + 1)]
    const way = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], long = hypot(...way) || 1
    const side = [[0, -way[2], way[1]], [way[2], 0, -way[0]], [-way[1], way[0], 0]][ref]
    const q = hypot(...side) || 1, s = side.map((k) => k / q)
    const o = [way[1] * s[2] - way[2] * s[1], way[2] * s[0] - way[0] * s[2], way[0] * s[1] - way[1] * s[0]].map((k) => k / long)
    if (i) run += hypot(x - path[i - 1][0], y - path[i - 1][1], z - path[i - 1][2])
    for (let j = 0; j <= n; j++) {
      const t = (j / n) * 2 * PI, u = cos(t), w = sin(t), m = [0, 1, 2].map((k) => s[k] * u + o[k] * w)
      v.set(x + m[0] * r, y + m[1] * r, z + m[2] * r).applyMatrix4(b.frame)
      out.pos.push(v.x, v.y, v.z)
      v.set(...m).transformDirection(b.frame)
      out.norm.push(v.x, v.y, v.z)
      const k = 0.8 + 0.28 * max(0, m[1] * 0.5 + m[2] * 0.5)
      out.color.push(tint.r * k, tint.g * k, tint.b * k)
      out.uv.push(run / 1.4, j * 0.09)
      if (!i || !j) continue
      const e = first + i * (n + 1) + j
      out.index.push(e - n - 2, e - n - 1, e, e - n - 2, e, e - 1)
    }
  })
}
