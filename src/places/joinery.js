import { mul } from '../rose/fabric.js'
import { turned } from './turnery.js'
import { panel } from './house-cloth.js'

const pair = [-1, 1]
const dark = 0x482416, light = 0xa56738, oak = 0x834524

// Draw-leaf table NT 760833. Scale the swelling cup and cover between
// square blocks, keeping the foot stretchers and tabletop at their old heights.
const leg = [
  [0, 0.075, 0.63], [0.077, 0.072], [0.104, 0.047, 0.71],
  [0.203, 0.044], [0.313, 0.091, 0.83, 0.19], [0.481, 0.116, 0.72, 0.39],
  [0.537, 0.107], [0.552, 0.119, 1.31], [0.588, 0.118, 1.2],
  [0.667, 0.070, 0.63], [0.74, 0.048], [0.834, 0.044, 0.67],
  [0.869, 0.066], [0.925, 0.063], [1, 0.086, 0.69],
]

// A beveled frame around the recessed centre. Costs four faces in the
// same batch, with the shadow saved into the underside of the top rail.
export function field(b, x, y, z, w, h, c, size = 0.024) {
  const a = w / 2, u = a - size, d = h / 2, v = d - size
  const p = z + 0.013
  b.face([x - a, y + d, p], [x + a, y + d, p], [x + u, y + v, z], [x - u, y + v, z], dark)
  b.face([x - a, y - d, p], [x + a, y - d, p], [x + u, y - v, z], [x - u, y - v, z], light)
  for (const s of pair)
    b.face([x + s*a, y - d, p], [x + s*a, y + d, p], [x + s*u, y + v, z], [x + s*u, y - v, z], c)
  b.face([x - u, y - v, z], [x + u, y - v, z], [x + u, y + v, z], [x - u, y + v, z],
    c, 'wood', undefined, [0.86, 0.84, 0.63, 0.66])
}

export function carving(b, x, y, z, r) {
  panel(b, 13, [[x-r,y+r,z], [x+r,y+r,z], [x+r,y-r,z], [x-r,y-r,z]])
}

export function trestle(b, box, x, z, h, c) {
  box(x, 0.105, z, 0.122, 0.21, 0.122, c)
  turned(b, x, 0.205, z, leg, c, 'wood', 8, 1, h - 0.443)
  box(x, h - 0.178, z, 0.154, 0.127, 0.154, c)
  box(x, h - 0.216, z, 0.167, 0.018, 0.167, light)
}

export function dresser(b, box, w, h, d, y0) {
  box(0, h - 0.118, d/2, w + 0.06, 0.039, 0.042, dark)
  box(0, h - 0.047, d/2 + 0.018, w + 0.105, 0.014, 0.029, light)
  for (const s of pair) {
    const x = s * (w/2 - 0.036)
    box(x, h/2, d/2, 0.078, h - 0.128, 0.038, oak)
    box(x, y0 - 0.06, d/2, 0.097, 0.047, 0.052, light)
    box(x, h - 0.18, d/2, 0.098, 0.07, 0.052, light)
  }
  if (y0 > 0.62 || y0 < 0.345) return
  const count = Math.max(1, Math.round(w / 0.742)), span = (w - 0.155)/count
  for (let i = 0; i < count; i++) {
    const x = (i + 0.5 - count/2) * span
    const y = y0/2 + 0.009
    box(x, y, d/2 - 0.033, span - 0.009, y0 - 0.14, 0.056, mul(oak, 0.79 + 0.17 * (i%2)))
    field(b, x, y, d/2, span - 0.065, y0 - 0.198, oak)
    box(x, y + 0.014, d/2 + 0.013, 0.043, 0.043, 0.009, dark, 'wood', [0, 0, 0.785])
    b.cyl(x, y + 0.014, d/2 + 0.026, 0.014, 0.008, 0.02, 0xcb8842, 6, [1.571, 0, 0], 'metal')
  }
}
