// Draws a thing for sale and labels it. The label is put round whatever was
// drawn, and takes its colour from it, so that a shop need only say what
// kind of thing it is drawing:
//
//   stock(b, 'hat', () => hat(…))
//
// `b` is the batch being built. A thing drawn inside another is part of it.
// Between dealing() and the next, everything belongs to one shop, and its
// trade and wealth go to choosing what the thing is made of.
import { Color } from 'three'
import { mark } from './labels.js'
import { Ware } from './ware.js'

const { max, min, hypot, atan2, sin, cos } = Math
let shop = {}, inside = 0
const tint = new Color()

export function dealing(now, build) {
  const was = shop
  shop = now || {}
  try {
    return build()
  } finally {
    shop = was
  }
}
const ends = (b) => new Map([...b.bins].map(([skin, bin]) => [skin, bin.pos.length]))
// The room taken by what has been drawn since, squared to the way the thing
// faces, and its colour.
function drawn(b, before) {
  const e = b.frame?.elements, face = e ? atan2(e[8], e[10]) : 0, ca = cos(face), sa = sin(face)
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]
  let most = 0, hue = null
  for (const [skin, bin] of b.bins) {
    const from = before.get(skin) || 0, n = bin.pos.length - from
    if (n <= 0) continue
    for (let i = from; i < bin.pos.length; i += 3) {
      const X = bin.pos[i], Y = bin.pos[i + 1], Z = bin.pos[i + 2]
      const x = X * ca - Z * sa, z = X * sa + Z * ca
      if (x < lo[0]) lo[0] = x
      if (x > hi[0]) hi[0] = x
      if (Y < lo[1]) lo[1] = Y
      if (Y > hi[1]) hi[1] = Y
      if (z < lo[2]) lo[2] = z
      if (z > hi[2]) hi[2] = z
    }
    if (n > most && bin.color?.length >= bin.pos.length) {
      most = n
      hue = [0, 0, 0]
      for (let i = from; i < bin.color.length; i++) hue[(i - from) % 3] += bin.color[i]
      hue = hue.map((v) => v / (n / 3))
    }
  }
  return hi[0] >= lo[0] ? { lo, hi, hue, face, ca, sa } : null
}

// o.thing    a label of its own, such as a book, in place of a ware
// o.color    its colour, if what is drawn round it would mislead
// o.made     a list to add the label to, for a shop that may be drawn again
export function stock(b, kind, draw, o = {}) {
  if (inside || !b.bins) return draw()
  const before = ends(b), rough = b.fine
  inside++
  b.fine = true
  let out
  try {
    out = draw()
  } finally {
    inside--
    b.fine = rough
  }
  const box = drawn(b, before)
  if (!box) return out
  const [u, y, v] = [0, 1, 2].map((k) => (box.lo[k] + box.hi[k]) / 2)
  const x = u * box.ca + v * box.sa, z = v * box.ca - u * box.sa
  const [w, h, d] = [0, 1, 2].map((k) => box.hi[k] - box.lo[k])
  const { made, thing, ...rest } = o
  const color = o.color ?? (box.hue ? tint.setRGB(...box.hue.map((v) => min(1, v))).getHex() : undefined)
  const seed = x * 911 + y * 53 + z * 17
  const label = thing ? (typeof thing === 'function' ? thing(seed, { w, h, d }) : thing) : new Ware(kind, seed, { ...shop, ...rest, color })
  // The corners have been through the batch's frame already.
  const m = mark({ g: b.g || b.root || (b.isObject3D ? b : null) }, x, y, z, max(0.035, 0.5 * min(hypot(w, d) * 0.86, max(w, d))), label, h > max(w, d) ? h / 2 : 0)
  if (m) {
    m.face = box.face
    m.box = [w, h, d]
  }
  made?.push(m)
  return out
}
// The same for a function that draws: each(kind, draw)(c, …) labels what it
// draws in the shop `c`. `kind` may be a function of the same arguments, and
// `more` gives options from them.
export const each = (kind, draw, more = null) => (c, ...a) =>
  stock(c.b, typeof kind === 'function' ? kind(c, ...a) : kind, () => draw(c, ...a), { made: c.made, ...more?.(c, ...a) })
// And for one that is given the batch itself.
export const every = (kind, draw, more = null) => (b, ...a) =>
  stock(b, typeof kind === 'function' ? kind(b, ...a) : kind, () => draw(b, ...a), more?.(b, ...a))
