// The notes that name what the pointer is over.
import { tooltips } from '../things/tooltip.js'
import { titles as bookTitles } from '../things/books.js'
import { watch } from '../things/labels.js'
import * as picture from '../finish.js'
import { G, vec } from './session.js'
import { world, cam } from './stage.js'
import { words } from '../places/bankside.js'

export let tips

// What the pointer can name among things that move: Will, and the people
// of the walks outside the City. The City reports its own.
const willCard = {
  kind: 'Player and poet',
  name: 'William Shakespeare',
  note: 'Twenty-nine years old this October. Venus and Adonis, printed this year, is the first book to carry his name.',
}
const cards = new Map()

function sightline(px, py) {
  const r = world.getBoundingClientRect()
  const origin = cam.getWorldPosition(vec())
  const far = vec(((px - r.left) / r.width) * 2 - 1, 1 - ((py - r.top) / r.height) * 2, 0.5).unproject(cam)
  return { origin, direction: far.sub(origin).normalize() }
}

export function startPointer() {
  watch(() => {
    const { will, p, city } = G
    const out = []
    const stand = (o, h, thing) => out.push({ x: o.x, y: o.y + 0.86 * h, z: o.z, r: 0.3, tall: 0.82 * h, thing })
    if (will.root.visible && !G.first && !G.ride) stand(p, will.height, willCard)
    if (city) return out.concat(city.things())
    for (const m of G.place.household?.people || []) {
      if (m.root.visible) stand(m.root.position,m.height,{kind:m.trade,name:m.name})
    }
    for (const m of G.residents) {
      if (!m.root.visible) continue
      if (!cards.has(m)) {
        const own = G.place.who(m)
        cards.set(m, {
          kind: (own ? own.trade : words[m.line]?.[1]) || 'Londoner',
          name: own?.name || words[m.line]?.[0] || 'A passer-by',
        })
      }
      stand(m.root.position, m.height, cards.get(m))
    }
    return out
  })
  tips = tooltips({
    canvas: world,
    ray: sightline,
    depth(px, py) {
      const r = world.getBoundingClientRect()
      return picture.depthAt?.(px - r.left, py - r.top) ?? null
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
