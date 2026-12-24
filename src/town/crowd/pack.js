// Everything the crowd is drawn from, gathered into a few plain arrays: all
// the pieces of clothing in one mesh (cut.js) and all the movements in one
// table (moves.js). It takes a second or two of work, so it is a generator,
// and is run away from the game in a worker (worker.js) where there is one.
import { make, patterns, reference, rest, bones, boneCount, tiers, headBlock } from './cut.js'
import { clips, goodsAs, heldAs, paces, study, table } from './moves.js'

const byte = (x) => Math.max(0, Math.min(255, Math.round(x)))
export function* pack() {
  yield* study()
  const made = []
  let vertices = 0, corners = 0
  for (const name in patterns) {
    const piece = make(name)
    for (const { count, index } of piece) {
      vertices += count
      corners += index.length
    }
    made.push([name, piece])
    yield
  }
  const position = new Float32Array(3 * vertices), normal = new Int8Array(4 * vertices)
  const bone = new Uint8Array(4 * vertices), paint = new Uint8Array(4 * vertices), stuff = new Uint8Array(4 * vertices)
  const index = new Uint32Array(corners), pieces = {}
  let v = 0, i = 0
  for (const [name, weights] of made) {
    pieces[name] = weights.map((from) => {
      const start = i
      for (const k of from.index) index[i++] = v + k
      position.set(from.pos, 3 * v)
      for (let j = 0; j < from.count; j++, v++) {
        const n = 4 * v
        for (let a = 0; a < 3; a++) {
          normal[n + a] = Math.round(127 * from.norm[3 * j + a])
          // A tone runs to twice the wearer's colour. The square root keeps
          // the dark ones apart.
          paint[n + a] = byte(255 * Math.sqrt(Math.max(0, from.paint[4 * j + a]) / 2))
        }
        bone[n] = from.bone[4 * j]
        bone[n + 1] = from.bone[4 * j + 1]
        bone[n + 2] = byte(255 * from.bone[4 * j + 2])
        bone[n + 3] = byte(17 * from.bone[4 * j + 3])
        paint[n + 3] = from.paint[4 * j + 3] + 16 * from.stuff[5 * j]
        for (let a = 0; a < 4; a++) stuff[n + a] = byte(255 * from.stuff[5 * j + 1 + a])
      }
      return [start, i - start]
    })
    yield
  }
  const plain = (sex) => {
    const { m, drop } = reference[sex]
    return { ...m, drop }
  }
  return {
    position, normal, bone, paint, stuff, index, pieces, clips, paces, goodsAs, heldAs, tiers, boneCount,
    joints: bones.map((name) => rest[name]), man: plain('man'), woman: plain('woman'),
    heads: { man: headBlock(false), woman: headBlock(true), old: headBlock(false, 66), child: headBlock(false, 9) },
    table: { width: table.width, height: table.height, data: table.data },
  }
}
