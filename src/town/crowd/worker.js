// Cuts the crowd's clothes and studies its movements off the main thread.
import { pack } from './pack.js'

const work = pack()
for (;;) {
  const step = work.next()
  if (!step.done) continue
  const s = step.value
  const arrays = [s.position, s.normal, s.bone, s.paint, s.stuff, s.index, s.table.data]
  postMessage(s, arrays.map((a) => a.buffer))
  break
}
