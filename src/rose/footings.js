import * as T from 'three'
import { Frame, texture, profile, mul } from './fabric.js'
import { traces, plinths } from './chart.js'
import { metre, mix, dist, at, col } from './plan.js'
import { rng } from '../motion.js'
// This is a relief key to a published archaeological drawing. All heights,
// section sizes and masonry units are illustrative. Gaps are intentional.
export function footings(g, p) {
  const b = new Frame(g),
    r = rng(654)
  profile(g, p.outer, 0.012, 0x665342, 'floor')
  const surface = [
    [-22, -18],
    [19, -18],
    [19, 23],
    [-22, 23],
  ]
  profile(g, surface, -0.03, 0x85705b, 'floor')
  const gold = 0xffce6e,
    bright = 0xfff4ce
  for (let i = -14; i < 16; i++) {
    b.bar([i, -11], [i, 16], 0.02, 0.006, 0.008, 0x92795a, 'base')
    b.bar([-13, i], [12, i], 0.02, 0.006, 0.008, 0x92795a, 'base')
  }
  function mark(a, c, y = 0.08) {
    const n = Math.ceil(dist(a, c) * 2.65)
    for (let i = 0; i < n; i++)
      b.bar(mix(a, c, i / n), mix(a, c, (i + 0.63) / n), y, 0.026, 0.063, gold, 'base')
  }
  for (const loop of [p.inner, p.outer, p.stage]) {
    loop.forEach((a, i) => mark(a, loop[(i + 1) % loop.length]))
  }
  for (let i = 0; i < 15; i++) mark(p.inner[i], p.outer[i])
  for (const [i, run] of traces.entries())
    for (let k = 1; k < run.length; k++) {
      const a = metre(run[k - 1]),
        c = metre(run[k]),
        width = i === 11 ? 0.33 : i === 3 || i === 4 ? 0.205 : 0.298
      b.bar(a, c, 0.135, 0.27, width, 0xa59076, 'floor')
      const n = Math.ceil(dist(a, c) / 0.25)
      for (let j = 0; j < n; j++)
        b.bar(
          mix(a, c, j / n),
          mix(a, c, (j + 0.98) / n),
          0.302,
          0.098 + 0.024 * r(),
          width + 0.025 * r(),
          mul(bright, 0.77 + 0.35 * r()),
          'floor',
        )
    }
  for (const [i, q] of col.entries()) {
    const t = metre(plinths[i])
    for (let j = -1; j <= 1; j++)
      b.bar([t[0] - 0.44, t[1] + j * 0.265], [t[0] + 0.44, t[1] + j * 0.265], 0.092, 0.127, 0.244, 0x93502c)
    b.box(t[0], 0.326, t[1], 0.685, 0.342, 0.685, 0xac4d36)
    for (let j = 0; j < 6; j++)
      for (let k = 0; k < 3; k++)
        b.box(
          t[0] + (k - 1) * 0.225,
          0.52,
          t[1] + (j - 2.5) * 0.112,
          0.218,
          0.093,
          0.105,
          mul(0xe17144, 0.61 + r() * 0.52),
        )
    b.cyl(q[0], 0.589, q[1], 0.077, 0.077, 0.045, gold)
    b.bar(q, [q[0], -2.17], 0.59, 0.022, 0.033, bright, 'base')
  }
  b.bar([col[0][0], -1.99], [col[1][0], -1.99], 0.59, 0.028, 0.038, bright, 'base')
  function note(text, x, z, w, color = '#fff8d8') {
    const h = 1.05
    const map = texture(Math.round((w / h) * 100), 100, (g, u, v) => {
      g.fillStyle = '#211d17ef'
      g.fillRect(0, 0, u, v)
      g.font = '600 57px Archivo, sans-serif'
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillStyle = color
      g.fillText(text, u / 2, 52, u - 32)
    })
    const label = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map, transparent: true, side: T.DoubleSide }),
    )
    label.position.set(x, 0.68, z)
    label.rotation.x = -Math.PI / 2
    g.add(label)
  }
  note('6.24 m', 0.34, -1.99, 2.47)
  note('Wall traces', -5.28, 1.3, 3.9)
  note('Inferred line', 5.02, 4.01, 4.35, '#ffd26b')
  note('1 m grid', -0.43, 7.5, 3.03)
  b.complete()
}
