// One painted sheet of cut-out sprigs for every climber, bush and potted herb
// in the game, and the card that carries one of them. craft.js makes the
// material, which is the skin called 'ivy'.
//
// A tile holds a whole sprig of several leaves, so that a wall of ivy costs a
// few dozen cards. The cut end of the sprig is at the top of its tile. A card
// is held by that end wherever it points, and the wind moves the other.
//
// The sheet is 2048 x 1024, in two rows, and is painted by paint/sprigs.js. The scale of a tile is given in
// pixels to a centimetre, so an ivy leaf comes out 4 to 8 cm long, a vine
// leaf 9 to 14 cm and a marigold head about 4 cm.
import * as T from 'three'
import { bin } from './stem.js'
import { tiles, WIDE, HIGH, ROW } from './paint/sprigs.js'

// The width and height a tile covers, in metres.
export const spread = Object.fromEntries(
  Object.entries(tiles).map(([k, [, , w, s]]) => [k, [w / s / 100, ROW / s / 100]]))

// --- Cards -------------------------------------------------------------------

const p = new T.Vector3(), n = new T.Vector3(), tint = new T.Color()
// A sprig held at `at`, running along `way`, its face turned to `out` (both of
// about unit length). `size` scales it from life. The card is creased down the
// middle by `fold`, and its light falls away on either side of the crease.
// `shade` is the tone at the held end and at the tip.
export function card(b, name, at, way, out, { size = 1, fold = 0.18, shade = [0.8, 1], colour = 0xffffff, flip = false } = {}) {
  const [left, row, w] = tiles[name], [wide, long] = spread[name]
  const sheet = bin(b, 'ivy'), first = sheet.pos.length / 3
  const s = [way[1] * out[2] - way[2] * out[1], way[2] * out[0] - way[0] * out[2], way[0] * out[1] - way[1] * out[0]]
  const e = b.frame.elements
  tint.set(colour)
  const edge = 3
  for (let j = 0; j < 2; j++)
    for (let i = -1; i < 2; i++) {
      const u = i * wide * 0.5 * size, v = j * long * size, lift = (i ? -fold : fold) * wide * 0.5 * size
      p.set(...[0, 1, 2].map((c) => at[c] + s[c] * u + way[c] * v + out[c] * lift)).applyMatrix4(b.frame)
      sheet.pos.push(p.x, p.y, p.z)
      // Leaves in a mass are lit by the sky as well as by the way they face.
      const x = out[0] + s[0] * i * 0.55, y = out[1] + s[1] * i * 0.55 + 0.42, z = out[2] + s[2] * i * 0.55
      n.set(e[0] * x + e[4] * y + e[8] * z, e[1] * x + e[5] * y + e[9] * z, e[2] * x + e[6] * y + e[10] * z).normalize()
      sheet.norm.push(n.x, n.y, n.z)
      sheet.color.push(tint.r * shade[j], tint.g * shade[j], tint.b * shade[j])
      const across = ((flip ? -i : i) + 1) / 2
      sheet.uv.push((left + edge + across * (w - 2 * edge)) / WIDE, 1 - (row * ROW + edge + j * (ROW - 2 * edge)) / HIGH)
    }
  // The crease shares its corners, wound to face `out`.
  for (const i of [0, 1]) sheet.index.push(first + i, first + i + 4, first + i + 3, first + i, first + i + 1, first + i + 4)
}
