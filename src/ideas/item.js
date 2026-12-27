// A close look at one thing in a shop: which one it is, what it is made of,
// what it costs, and an entry from an inventory of the time for one like it
// (src/things/ware.js). A book gives its title page, and can be read
// (src/reading). It is had as often as the player likes. If Will has a
// thought still to have about such a thing, it can be gone on to from here.
import { closeShot } from './shot.js'
import { between, sightOf, sized } from './sight.js'
import { opened } from './stages/books.js'
import { glide } from '../game/camera.js'
import { scene } from '../game/stage.js'
import { near } from '../things/labels.js'
import { show } from '../things/fine/show.js'
import { Ware } from '../things/ware.js'
import { canRead, read } from '../reading/reader.js'
import { air, closeUp } from '../world/radiance.js'
import { lookingIn } from '../world/cutaway.js'

const { max, min, hypot } = Math
export const isItem = (thing) => thing instanceof Ware || !!thing?.book

// How much to take in, and from how far above. What lies flat is looked down
// on, but not so steeply on a shelf, with another shelf over it.
function framing(m, from) {
  const [w, h, d] = m.box
  const flat = h / max(w, d)
  const lie = flat < 0.35 ? 0.5 : flat < 1.5 ? 0.3 : 0.12
  const level = max(0.04, min(lie, 0.5 - 0.62 * (m.y - from.y - 1)))
  return { x: m.x, y: m.y, z: m.z, foot: m.y - h / 2, frame: min(2.4, max(0.3, h * 1.75, w * 1.3, d * 0.9)), face: m.face, level }
}

// The words for a thing.
function wordsOf(thing) {
  if (thing.book) {
    const state = thing.state === 'sheets' ? 'In sheets, not yet bound.' : thing.state === 'bill' ? 'The title page, put up to show that the book is to be had here.' : ''
    return { kind: thing.kind, name: thing.name, also: thing.also, by: thing.by, text: [state, thing.note].filter(Boolean), guess: thing.book.format === 'broadside' ? 'The sheet is set out here from its own opening verses.' : 'This title page is set out from the library record of the book.' }
  }
  const { text, entry, price, guess } = thing.story
  return { kind: thing.kind, name: thing.name, text, entry, price, guess }
}

export function items({ g, view, gives, think, walled, still }) {
  let now = null
  function start(q) {
    const { m } = q
    glide(0.95)
    const beside = g.aspect() > 1.25
    const key = gives(m)
    // A book is taken up and opened. Anything else is looked at where it is.
    const book = m.thing.book && opened(m.thing)({ m, g, root: scene })
    const it = book || m.box ? m : sized(scene, m)
    const v = book ? book.view('thought') : framing(it, g.p)
    now = {
      q, t: 0, book,
      shot: closeShot({
        at: () => v, from: g.p, walled, aspect: g.aspect(), still, beside,
        sees: book ? null : sightOf(scene, it),
      }),
    }
    // The thing itself is drawn afresh, finely, and what lies by it.
    if (!book) {
      now.fine = show(scene, m, min(0.9, v.frame), g.p, 12, (street) => between(street, now.shot.eyes, it))
      Object.assign(closeUp, { x: m.x, y: m.y, z: m.z, r: max(1.4, v.frame * 2.4) })
      air.closely.value = 1
    }
    // What can be done next, in order: F for the first and E for the second.
    now.next = [
      canRead(m.thing.book) && { label: 'Read it', run: () => (finish({ quick: true }), read(m.thing.book)) },
      key && { label: 'What he makes of it', run: () => (finish({ quick: true }), think(key, m)) },
    ].filter(Boolean)
    g.sense = 'look'
    step(0)
    const words = wordsOf(m.thing)
    if (now.fine?.seen.length) words.text = [...words.text, now.fine.seen.join(' ')]
    view.item({ ...words, beside, next: now.next.map((n) => n.label) })
  }
  function step(dt) {
    g.composition = now.shot.step(dt)
    now.book?.step(dt, { stage: 'thought', since: now.t })
    now.fine?.step()
  }
  function finish({ quick = false } = {}) {
    if (!now) return
    now.book?.dispose()
    now.fine?.dispose()
    closeUp.r = air.closely.value = 0
    now = null
    g.sense = ''
    if (!quick) glide(0.8)
    g.composition = null
    view.leave(null)
  }
  function key(code) {
    if (!now) return
    const n = { KeyF: 0, Enter: 0, Space: 0, KeyE: 1 }[code]
    if (n !== undefined) {
      if (now.t < 0.35) return
      if (now.next[n]) now.next[n].run()
      else if (n === 0) finish()
      return
    }
    if (code === 'Escape' || code === 'KeyX' || (now.t > 0.6 && /^Key[WASD]$|^Arrow(Up|Down)$/.test(code))) finish()
  }
  return {
    start, finish, key,
    keep: () => [],
    update(dt) {
      if (!now) return
      now.t += dt
      step(dt)
    },
    get at() {
      return now && !now.book ? { m: now.q.m, line: 0.42 * min(1, max(0, 1.9 - now.t) / 1.2), fine: !!now.fine } : null
    },
    get on() {
      return !!now
    },
    state: () => now && { item: now.q.m.thing.name, away: now.shot.away, hidden: now.shot.hidden, fine: now.fine?.triangles(), next: now.next.map((n) => n.label) },
  }
}

// The thing in a shop that he is facing, for when he stops before it.
export function facing(g, cam, at, seen) {
  const { p } = g
  const room = (q) => g.place.roomAt?.(q.x, q.z) || null, here = room(p)
  const found = [], above = lookingIn(), a = g.will.root.rotation.y, sin = Math.sin(a), cos = Math.cos(a)
  for (const m of near(p.x, p.z, 3)) {
    if (!isItem(m.thing) || m.who || m.y - p.y > 2.2 || m.y < p.y) continue
    // From before it, and not through the wall behind.
    if (m.face !== undefined && Math.sin(m.face) * (p.x - m.x) + Math.cos(m.face) * (p.z - m.z) < 0.1) continue
    at.set(m.x, m.y, m.z).project(cam)
    if (at.z > 1) continue
    // With the camera behind him it is what is in the middle of the picture.
    // From above it is what he is turned towards.
    const away = hypot(m.x - p.x, m.z - p.z), turned = above ? 1 - (sin * (m.x - p.x) + cos * (m.z - p.z)) / max(away, 0.1) : 0
    if (above ? turned > 0.4 : Math.abs(at.x) > 0.3 || Math.abs(at.y) > 0.6) continue
    // What is in another room is not his to look at, unless he is in the
    // street and it faces him from a window.
    if (room(m) !== here && (here || m.face === undefined)) continue
    const off = (above ? turned : hypot(at.x * 1.6, at.y)) + away * 0.22
    found.push({ off, d: away, m })
  }
  // It may be behind a post or a shut leaf, and the next to it in plain sight.
  const best = found.sort((a, b) => a.off - b.off).slice(0, 6).find((q) => above || seen(q.m))
  if (!best) return null
  const name = best.m.thing.name
  const said = best.m.thing.book ? name : name.charAt(0).toLowerCase() + name.slice(1)
  return { key: 'item', kind: 'look', d: best.d, m: best.m, thing: best.m.thing, name, label: 'Look at ' + (said.length > 46 ? said.slice(0, said.lastIndexOf(' ', 44)) + ' …' : said) }
}
