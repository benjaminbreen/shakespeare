// West Smithfield, the live-cattle and horse market outside the wall.
// Stow (1598) describes the pens where sheep were parted and penned for
// sale on market days, and Smithfield pond, once the larger Horsepool
// where the neighbourhood watered its horses, by his day a small pool
// enclosed with brick. The field was unpaved until 1614-15. The layout
// of the pens, the rail and the trough is our own.
import * as T from 'three'
import { Frame } from '../places/craft.js'
import { rng } from '../world/random.js'

const oak = 0x8a745c, grey = 0xb3a792, wattle = 0x9c8768

// Returns the rectangles Will cannot walk through: [x, X, z, Z].
export function smithfield(group, height, water) {
  const b = new Frame(group), r = rng(1123), solids = []
  const y = (x) => height(x)
  // A gate hurdle: six cleft bars between two heads, an upright and two
  // braces, tied to a driven stake at each end. Open enough to see the
  // sheep through, and light enough for one man to carry.
  function hurdle(x, z, X, Z) {
    const len = Math.hypot(X - x, Z - z), a = Math.atan2(X - x, Z - z)
    b.local((x + X) / 2, y((x + X) / 2), (z + Z) / 2, a, () => {
      const lean = (r() - 0.5) * 0.06, tone = r() < 0.5 ? grey : wattle
      for (let k = 0; k < 6; k++)
        b.box(lean * (k / 5), 0.16 + k * 0.155 + 0.02 * r(), 0, 0.03, 0.045, len - 0.16, tone, null, 'wood', [len, 0.1])
      for (const t of [-0.5, 0, 0.5]) b.box(lean * 0.5, 0.55, t * (len - 0.2), 0.04, 0.9, 0.05, tone, null, 'wood', [0.1, 1])
      for (const t of [-1, 1])
        b.beam([0.02, 0.2, t * 0.06], [0.02, 0.9, t * (len / 2 - 0.2)], 0.045, 0.03, tone)
      for (const end of [-1, 1]) b.box(0, 0.58, (end * len) / 2, 0.075, 1.16 + 0.12 * r(), 0.075, oak, null, 'wood', [0.1, 1.2])
    })
  }
  // Sheep pens in double rows with a drift way between, as at any fair.
  const pen = 3.4, x0 = 214, z0 = -326
  for (let row = 0; row < 2; row++) {
    const z = z0 + row * (2 * pen + 3)
    for (let i = 0; i < 9; i++) {
      const x = x0 + i * pen
      for (let k = 0; k < 2; k++) {
        const a = z + k * pen
        hurdle(x, a, x + pen, a)
        hurdle(x, a, x, a + pen)
        if (i === 8) hurdle(x + pen, a, x + pen, a + pen)
      }
      hurdle(x, z + 2 * pen, x + pen, z + 2 * pen)
      // Trodden straw and a heap of dung in some.
      if (r() < 0.6) {
        const u = x + pen / 2, v = z + pen * (0.5 + Math.floor(r() * 2))
        b.box(u, y(u) + 0.03, v, 2.2, 0.06, 2.1, 0xb9a064, null, 'straw', [2, 2])
      }
    }
    solids.push([x0 - 0.2, x0 + 9 * pen + 0.2, z - 0.2, z + 2 * pen + 0.2])
  }
  // The horse rail, where a dealer ties his string to be looked over.
  const rail = [196, -309, 210, -307]
  {
    const [x, z, X, Z] = rail, n = 7
    for (let i = 0; i <= n; i++) {
      const u = x + ((X - x) * i) / n, v = z + ((Z - z) * i) / n
      b.box(u, y(u) + 0.6, v, 0.14, 1.25, 0.14, oak, null, 'wood')
    }
    b.local((x + X) / 2, y((x + X) / 2), (z + Z) / 2, Math.atan2(X - x, Z - z), () => {
      b.box(0, 1.08, 0, 0.1, 0.1, Math.hypot(X - x, Z - z) + 0.3, grey, null, 'wood')
      b.box(0, 0.62, 0, 0.07, 0.08, Math.hypot(X - x, Z - z) + 0.3, grey, null, 'wood')
    })
    solids.push([x - 0.2, X + 0.2, Math.min(z, Z) - 0.25, Math.max(z, Z) + 0.25])
  }
  // A dug-out elm trough by the pond.
  b.local(203.5, y(203.5), -316.5, 0.3, () => {
    b.box(0, 0.26, 0, 0.62, 0.5, 2.9, 0x5e4c3a, null, 'wood')
    b.box(0, 0.5, 0, 0.44, 0.03, 2.7, 0x39413a, null, 'base')
  })
  solids.push([203, 204, -318, -315])
  // Smithfield pond in its brick kerb.
  const pos = [], index = [], cx = 197.5, cz = -318.5, n = 18
  const rim = (i, grow = 0) => {
    const a = (i / n) * Math.PI * 2
    return [cx + Math.cos(a) * (2.6 + grow), cz + Math.sin(a) * (3.7 + grow)]
  }
  for (let i = 0; i < n; i++) {
    const [x, z] = rim(i + 0.5, 0.17), [u, v] = rim(i), [U, V] = rim(i + 1)
    b.local(x, y(cx), z, Math.atan2(U - u, V - v), () =>
      b.box(0, 0.12, 0, 0.36, 0.42, Math.hypot(U - u, V - v) + 0.06, 0xa4664c, null, 'brick'))
  }
  solids.push([cx - 2.9, cx + 2.9, cz - 4, cz + 4])
  b.complete()
  pos.push(cx, y(cx) + 0.14, cz)
  for (let i = 0; i < n; i++) {
    pos.push(rim(i)[0], y(cx) + 0.14, rim(i)[1])
    index.push(0, 1 + ((i + 1) % n), 1 + i)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setIndex(index)
  geo.computeVertexNormals()
  const pond = new T.Mesh(geo, water)
  pond.name = 'Smithfield pond'
  pond.receiveShadow = true
  group.add(pond)
  return solids
}
