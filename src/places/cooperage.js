// Casks and wheels for goods seen in the street: on drays, on the quays, on
// a cart tipped up by a wall, under a spout. The casks Will can take hold of
// have a finer model (street-cargo.js). `rot` turns either from upright: the
// axis of a cask and of a wheel stands along y until then.
import { BufferGeometry, Euler, Float32BufferAttribute, Matrix4, Quaternion, Vector3 } from 'three'
import { turned } from './turnery.js'

const { PI, cos, sin } = Math

// Height, radius and shade, from one end to the other. The staves swell in
// the middle, the heads are sunk, and split hoops go on in pairs. The last
// number lightens every other stave.
const half = [
  [-0.45, 0.781, 0.4], [-0.5, 0.792, 1.18], [-0.5, 0.841, 1.43],
  [-0.461, 0.873, 0.76], [-0.456, 0.91, 0.41], [-0.399, 0.93, 0.51],
  [-0.396, 0.899, 0.84], [-0.287, 0.949, 0.88, 0.21], [-0.283, 0.987, 0.42],
  [-0.243, 0.992, 0.54], [-0.239, 0.96, 0.72, 0.23],
]
export const barrel = [...half, [0, 1, 1, 0.26], ...half.map(([h, ...rest]) => [-h, ...rest]).reverse()]

function within(b, x, y, z, rot, draw) {
  const saved = b.frame
  b.frame = saved.clone().multiply(new Matrix4().compose(
    new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(...(rot || [0, 0, 0]))), new Vector3(1, 1, 1)))
  draw()
  b.frame = saved
}

// Both heads of a cask one metre in radius and in length: five boards each,
// cut to the curve, with a dark joint at the edges of every board.
const boards = (() => {
  const pos = [], normal = [], uv = [], index = [], shade = []
  const wide = 0.79, reach = (u) => Math.sqrt(Math.max(0, wide * wide - u * u))
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
    const tone = 0.74 + 0.1 * ((i * 7) % 4), u = wide * (0.4 * i - 1), first = pos.length / 3
    for (const [k, dark] of [[0, 0.42], [0.07, 1], [0.5, 1.04], [0.93, 1], [1, 0.42]]) {
      const x = u + wide * 0.4 * k, z = reach(x)
      for (const end of [-1, 1]) {
        pos.push(x, 0.46 * s, end * z)
        normal.push(0, s, 0)
        uv.push(0.4 * end * z + 0.31 * i, 0.3 * x + 0.17 * i)
        shade.push(dark * tone)
      }
    }
    for (let k = 0; k < 4; k++) {
      const a = first + 2 * k
      if (s > 0) index.push(a, a + 1, a + 2, a + 2, a + 1, a + 3)
      else index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3)
    }
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3))
  geo.setAttribute('normal', new Float32BufferAttribute(normal, 3))
  geo.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geo.setIndex(index)
  return { geo, shade }
})()

// (x, y, z) is the middle of the cask.
export function cask(b, x, y, z, radius, length, colour, rot = null, skin = 'wood') {
  within(b, x, y, z, rot, () => {
    turned(b, 0, 0, 0, barrel, colour, skin, 14, radius, length)
    b.add(boards.geo, 0, 0, 0, radius, length, radius, colour, null, skin)
    const { color } = b.bins.get(skin), from = color.length - 3 * boards.shade.length
    boards.shade.forEach((k, i) => { for (let c = 0; c < 3; c++) color[from + 3 * i + c] *= k })
  })
}

// Felloes in a ring with an iron tyre, spokes set into a turned nave.
const rim = [[-0.5, 0.85, 0.7], [-0.5, 0.955, 1.05], [-0.5, 0.965, 0.42], [-0.44, 1, 0.5], [0.44, 1, 0.5], [0.5, 0.965, 0.42], [0.5, 0.955, 1.05], [0.5, 0.85, 0.7], [-0.5, 0.85, 0.55]]
const nave = [[-0.5, 0, 0.7], [-0.5, 0.62, 1.1], [-0.42, 0.7, 0.45], [-0.3, 0.74, 0.5], [-0.27, 0.84], [0, 1, 1.05], [0.27, 0.84], [0.3, 0.74, 0.5], [0.42, 0.7, 0.45], [0.5, 0.62, 1.1], [0.5, 0, 0.7]]
export function wheel(b, x, y, z, radius, colour, rot = null, spokes = 10) {
  within(b, x, y, z, rot, () => {
    const thick = 0.13 * radius + 0.02
    turned(b, 0, 0, 0, rim, colour, 'wood', 2 * spokes, radius, thick)
    turned(b, 0, 0, 0, nave, colour, 'wood', 9, 0.17 * radius, 0.42 * radius)
    for (let i = 0; i < spokes; i++) {
      const a = (2 * PI * (i + 0.5)) / spokes
      b.beam([0.14 * radius * cos(a), 0, 0.14 * radius * sin(a)], [0.87 * radius * cos(a), 0, 0.87 * radius * sin(a)],
        0.075 * radius + 0.008, 0.6 * thick, colour)
    }
  })
}
