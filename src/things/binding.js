import { BoxGeometry } from 'three'
import { sheet } from '../players/sculpt.js'
import { finish as F } from './surfaces.js'

// The page edges run parallel to the boards along all three exposed
// sides. The default box mapping would turn across the fore-edge.
const block = new BoxGeometry()
const { position, normal, uv } = block.attributes
for (let i = 0; i < position.count; i++) {
  if (normal.getX(i)) uv.setXY(i, position.getY(i) + 0.5, position.getZ(i) + 0.5)
}

// Front board faces +Z. Build a text block, a rounded leather back over
// the sewing supports, then the clasp. The book seller and the stack in a
// porter's arms use the same proportions.
export function binding(b, width, height, depth, colour, fine = false) {
  const w = width / 2,
    h = height / 2,
    d = depth / 2
  const brass = 0xe7b04c
  b.kind = F.pages
  b.add(block, 0, 0, 0, width - 0.008, height - 0.011, depth * 0.76, 0xf3dbad)
  const bin = b.bins.get('base')
  const start = bin.kind.length
  for (const s of [-1, 1]) {
    b.kind = F.hide
    b.box(0, 0, s * 0.85 * d, width, height, 0.3 * d, colour)
    b.kind = F.binding
    sheet(b, 1, 1, (u, v) => [s * (u - 0.5) * (width - 0.003), (v - 0.5) * (height - 0.003), s * (d + 0.00055)], colour)
  }
  b.kind = F.hide
  const spine = (y, r, breadth, c) =>
    sheet(
      b,
      9,
      1,
      (u, v) => [
        -w - 0.39 * r * Math.sin(Math.PI * u),
        y + (v - 0.5) * breadth,
        -r * Math.cos(Math.PI * u),
        0.74 + 0.25 * v,
      ],
      c,
    )
  spine(0, d, height, colour)
  for (const t of [-0.74, -0.32, 0.32, 0.74]) {
    spine(h * t, d + 0.0016, 0.006, colour)
    b.kind = F.metal
    spine(h * t, d + 0.0018, 0.00155, brass)
    b.kind = F.hide
  }
  const end = bin.kind.length
  if (fine) {
    b.kind = F.metal
    for (const s of [-1, 1]) {
      const y = s * h * 0.53
      b.box(w, y, 0, 0.005, 0.012, depth * 1.09, brass)
      b.box(w - 0.011, y, d + 0.001, 0.022, 0.011, 0.002, brass)
      b.oval(w - 0.022, y, d + 0.001, 0.014, 0.013, 0.003, brass)
      b.oval(w - 0.022, y, d + 0.0025, 0.004, 0.004, 0.002, 0x8a4a1e)
    }
    b.kind = F.linen
    b.box(0.031, -h, 0.004, 0.009, 0.037, 0.002, 0x8a2525, [0, 0, 0.13])
  }
  return { start, end }
}
