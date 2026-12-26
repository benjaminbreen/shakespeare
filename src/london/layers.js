// What lives on the surveyed streets, beyond their houses and fixed
// furniture. Each layer is one module and is made once for a quarter.
//
// A layer is a function of the quarter's context that returns an object.
// Every method is optional:
//
//   settle()            the place that built the heart is finished: its
//                       blocks, doors and streets can now be read
//   update(p, instant)  each frame; p is Will in the quarter's own axes
//   attach(host)        when the place's town exists (see below)
//   detach()            when that town goes; the layer keeps its plan
//   things(out)         push pointer targets, as a place's scene does
//   blocked(x, z, r)    true where something solid of the layer stands
//   fixed               true if what blocked() reports is built to stay; the
//                       other layers then meet it through context.solid
//   screens(x, y, z)    true where the layer would hide Will from an eye there
//   dispose()           the quarter is being put away
//   name                what tests may ask for it by (layers.named)
//
// The context:
//
//   id, bank            'city' or 'bank'
//   district            the quarter's node, in the quarter's axes
//   plan                roads, plots, buildings, obstruction(x, z, r), street(x, z)
//   cells, size         street lots binned in squares of `size` metres;
//                       a cell is { x, z, lots } and a lot has y and model
//   height(x, z)        ground height in the quarter's axes
//   paved(road)         whether a road is cobbled
//   solid(x, z, r)      houses, monuments and fences, and the fixed things of
//                       every layer once the layers are made
//   heart               the hand-built heart of the City, or null (heart.js).
//                       plan and solid above are the survey's alone. A layer
//                       that builds on the heart's ground as well begins with
//                       whole(context), which joins the two.
//   walled(x, z)        whether a point is inside the City wall
//   spots               places of note that a layer has made, for the layers
//                       after it: { kind, x, z, a?, r?, ... } in quarter axes.
//                       Push them when the layer is made, before any geometry.
//                       Kinds so far: 'market' (with goods: 'flesh', 'fish', …),
//                       'linen', 'tenters', 'butts', 'innyard', 'churchyard',
//                       'laystall', 'conduit', 'bridge', 'ditch', 'scaffold',
//                       'alley' (bowling), 'skittles', 'stall' (apples),
//                       'pitch' (the ground round a football),
//                       'midden' (a dungheap, with the area pigs root in) and
//                       'hitch' (a horse tied at a rail). These two are added
//                       as Will comes near, by the planner
//   furniture           what stands and lies about everywhere, worked out a
//                       square at a time (clutter/planner.js)
//   streets             kennels, posts and cartways (loose/ground.js)
//   wild                the planner of the country villages (country/clutter.js)
//   hand                the ground built by hand, or null (clutter/hand.js)
//   toPlace(x, z)       a point in the numbers of the place's town and sim
//   fromPlace(x, z)     and back
//   turn                add to a heading in quarter axes for a place heading
//   lift                add to a quarter height for a place height
//                       (these four change nothing on either bank: see below)
//
// The host comes from the place's town (src/town/index.js):
//
//   sim, town, world    the simulation, the town and its world
//   effect(name, s)     the town's sounds and marks
//   layout()            the solid boxes standing now
//   root                a node in the place's axes for things that move
//   will                Will as the sim has him: { x, z, speed, ... }
//   hour()              0 morning, 1 dusk, 2 night
//   converse(s, line, choices?)  Will speaks with one of the sim's people
//                       face to face: the close view and the speech panel.
//                       Use it for any talk Will begins; world.speak is for
//                       lines overheard in passing.
//   seed                the game's seed
//
// Both towns keep their people in the survey's own numbers: the City's
// place shares the quarter's axes, and Bankside's town works in the same
// world numbers although its buildings hang under a turned node. A layer
// can hand quarter points straight to the sim on either bank.
//
// Layers do not import each other. What one does that another should
// notice goes through stir.js.
import { grounds, prepareSites } from './grounds.js'
import { outbuildings } from './outbuildings.js'
import { yards } from './yards.js'
import { undergrowth } from './undergrowth.js'
import { clutter } from '../clutter/draw.js'
import { footings } from '../clutter/footings.js'
import { loose } from './loose.js'
import { animals } from './animals.js'
import { townsfolk } from './townsfolk.js'

// The back premises come before the yards, which keep their furniture and
// trees off them. The undergrowth comes after both, and grows against
// their walls.
const makers = [grounds, outbuildings, yards, undergrowth, clutter, footings, loose, animals, townsfolk]

export function* layers(context) {
  // While the layers are being made the quarter cannot yet ask them what
  // they have built, so each layer sees the fixed things of the layers
  // made before it through its own context.solid. Once all are made the
  // quarter's own solid() covers them.
  const list = []
  let making = true
  for (const make of makers) {
    const made = list.slice()
    const solid = (x, z, r = 0.28) => context.solid(x, z, r) || (making && made.some((l) => l.fixed && l.blocked(x, z, r)))
    const given = { ...context, solid }
    if (make === grounds) yield* prepareSites(given)
    let l = make(given)
    // A layer that takes long to plan is written as a generator.
    if (l?.next) l = yield* l
    if (l) list.push(l)
    yield
  }
  making = false
  let host = null
  return {
    settle() {
      for (const l of list) l.settle?.()
    },
    update(p, instant) {
      for (const l of list) l.update?.(p, instant)
    },
    // The first view, a layer at a time.
    *arrive(p) {
      for (const l of list) {
        l.update?.(p, true)
        yield
      }
    },
    attach(next) {
      if (host) this.detach()
      host = next
      for (const l of list) l.attach?.(host)
    },
    detach() {
      if (!host) return
      for (const l of list) l.detach?.()
      host = null
    },
    things(out) {
      for (const l of list) l.things?.(out)
    },
    blocked: (x, z, r) => list.some((l) => l.blocked?.(x, z, r)),
    // `but` leaves out a layer by its name.
    fixed: (x, z, r, but) => list.some((l) => l.fixed && l.name !== but && l.blocked(x, z, r)),
    screens: (x, y, z) => list.some((l) => l.screens?.(x, y, z)),
    // A layer by the name it gives itself, for tests.
    named: (name) => list.find((l) => l.name === name),
    dispose() {
      for (const l of list) l.dispose?.()
    },
  }
}
