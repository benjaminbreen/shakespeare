// The notes that name what the pointer is over.
import { tooltips } from '../things/tooltip.js'
import { titles as bookTitles } from '../things/books.js'
import { watch } from '../things/labels.js'
import * as picture from '../finish.js'
import { G, vec } from './session.js'
import { world, cam } from './stage.js'

export let tips

// What the pointer can name among things that move: Will, and the people
// of the walks outside the City. The City reports its own.
const willCard = {
  kind: 'Player and poet',
  name: 'William Shakespeare',
  note: 'Twenty-nine years old this October. Venus and Adonis, printed this year, is the first book to carry his name.',
}

let worldBox = null
const dropBox = () => { worldBox = null }
if (typeof addEventListener === 'function') {
  addEventListener('resize', dropBox)
  addEventListener('scroll', dropBox, { passive: true })
}
if (typeof ResizeObserver === 'function' && world) new ResizeObserver(dropBox).observe(world)
const canvasBox = () => worldBox || (worldBox = world.getBoundingClientRect())

function sightline(px, py) {
  const r = canvasBox()
  const origin = cam.getWorldPosition(vec())
  const far = vec(((px - r.left) / r.width) * 2 - 1, 1 - ((py - r.top) / r.height) * 2, 0.5).unproject(cam)
  return { origin, direction: far.sub(origin).normalize() }
}

export function startPointer() {
  watch(() => {
    const { will, p } = G
    const out = []
    const stand = (o, h, thing) => out.push({ x: o.x, y: o.y + 0.86 * h, z: o.z, r: 0.3, tall: 0.82 * h, thing })
    if (will.root.visible && !G.first && !G.ride) stand(p, will.height, willCard)
    for (const m of G.place.household?.people || []) {
      if (m.root.visible) {
        // One card each, so that whoever is being watched can be followed.
        if (m.plate?.name !== m.name || m.plate.kind !== m.trade) m.plate = { kind: m.trade, name: m.name }
        stand(m.root.position, m.height, m.plate)
        // The Queen herself may be looked at closely (src/ideas/looks.js).
        if (m.kind === 'queen') Object.assign(out.at(-1), { stands: true, face: m.root.rotation.y })
      }
    }
    G.ideas?.things(out)
    return out.concat(G.town.things())
  })
  tips = tooltips({
    canvas: world,
    ray: sightline,
    depth(px, py, sync = false) {
      const r = canvasBox()
      const d = picture.depthAt?.(px - r.left, py - r.top, sync)
      return d === undefined ? undefined : d ?? null
    },
    blocked: () => !!G.mode || !!G.composition || !G.ready || !!G.writing?.active(),
  })
  // For scripts and the console: what the game says a point of the window is,
  // what the note is showing, and the titles the books are drawn from.
  window.gameThings = {
    at: (x, y) => tips.at(x, y),
    shown: () => tips.shown(),
    books: () => bookTitles(),
  }
}
