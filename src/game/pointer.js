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

// Where a thing is in the window now: its middle, and how far it reaches to
// either side of that, in pixels. Null when it is behind the eye.
function standing(m) {
  const g = m.body || m.who || m, r = canvasBox()
  const p = vec(g.x, m.body ? m.body.y + m.body.h * 0.55 : m.y, g.z)
  const far = p.distanceTo(cam.position)
  p.project(cam)
  if (p.z > 1) return null
  return {
    x: r.left + ((p.x + 1) * r.width) / 2,
    y: r.top + ((1 - p.y) * r.height) / 2,
    r: (m.r / far) * cam.projectionMatrix.elements[5] * (r.height / 2),
  }
}

export function startPointer() {
  watch(() => {
    const { will, p } = G
    const out = []
    const stand = (o, h, thing) => out.push({ x: o.x, y: o.y + 0.86 * h, z: o.z, r: 0.3, tall: 0.82 * h, thing })
    if (will.root.visible && !G.first && !G.ride) stand(p, will.height, willCard), (out.at(-1).self = true)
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
    if (!G.ride && G.place.entries && !G.place.entries.upper) for (const m of G.place.entries.doors()) out.push(m)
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
    // What he could do with it, and the doing of it (src/hands).
    verbs: (m) => G.hands?.verbs(m) || null,
    run: (m, verb) => G.hands.run(m, verb),
    learned: () => !G.hands || G.hands.learned,
    where: standing,
    // He has gone off on some other business.
    leaves: () => !!(G.hands?.going || G.hands?.busy || G.moving > 0.4),
    blocked: () => !!G.mode || !!G.sense || !!G.composition || !G.ready || !!G.writing?.active(),
  })
  G.picked = () => tips.asking()
  // For scripts and the console: what the game says a point of the window is,
  // what the note is showing, and the titles the books are drawn from.
  window.gameThings = {
    at: (x, y) => tips.at(x, y),
    shown: () => tips.shown(),
    books: () => bookTitles(),
  }
}
