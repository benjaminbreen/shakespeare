// The City walk's part of the save: one record for each street layout.
// The save itself keeps a copy in memory where the browser gives no storage.
import { save } from '../world/save.js'

const prefix = 'sit-london-v1-'
const valid = (data, seed) =>
  data?.world?.seed === seed &&
  !!data.world.actors?.will &&
  [0, 1, 2].includes(data.world.period) &&
  Array.isArray(data.lines) &&
  Array.isArray(data.leaves) &&
  Number.isFinite(data.camera?.yaw)
const part = save.section('city', {
  version: 1,
  // Walks kept under the old keys, and the layout last walked.
  legacy: (old) => ({
    items: old
      .keys(prefix)
      .filter((k) => /^\d+$/.test(k.slice(prefix.length)))
      .map((k) => ({ sub: k.slice(prefix.length), data: old.parse(k) })),
    note: { seed: Number(old.get(prefix + 'latest')) || undefined },
  }),
})
export function lastLayout() {
  part.adopt()
  // A game begun in the countryside can have residents and memories
  // before Will has ever set foot in Cheapside.
  const meta = save.meta()
  const n = Number(meta?.seed)
  if (!Number.isInteger(n) || n < 1 || n > 999999) return 1593
  if (meta.place && meta.place !== 'city') return n
  return readWalk(n) ? n : 1593
}
export function readWalk(seed) {
  const data = part.read(seed)
  return valid(data, seed) ? data : null
}
export function saveWalk(city, book, camera) {
  const world = city.world.snapshot()
  const data = { world, lines: book.lines.slice(), leaves: book.leaves.slice(), camera }
  if (book.twoCups) data.twoCups = { ...book.twoCups }
  const ok = part.write(data, world.seed)
  save.note({ seed: world.seed, place: 'city' })
  return ok && save.lasting
}
