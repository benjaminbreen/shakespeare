// What lives on the surveyed streets, beyond their houses and fixed
// furniture. Each layer is one module and is made once for a quarter.
//
// A layer is a function of the quarter's context that returns an object.
// Every method is optional:
//
//   update(p, instant)  each frame; p is Will in the quarter's own axes
//   attach(host)        when the place's town exists (see below)
//   detach()            when that town goes; the layer keeps its plan
//   things(out)         push pointer targets, as a place's scene does
//   blocked(x, z, r)    true where something solid of the layer stands
//   fixed               true if what blocked() reports is built to stay; the
//                       other layers then meet it through context.solid
//   screens(x, y, z)    true where the layer would hide Will from an eye there
//   dispose()           the quarter is being put away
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
//   walled(x, z)        whether a point is inside the City wall
//   spots               places of note that a layer has made, for the layers
//                       after it: { kind, x, z, a?, r?, ... } in quarter axes.
//                       Push them when the layer is made, before any geometry.
//                       Kinds so far: 'market' (with goods: 'flesh', 'fish', …),
//                       'linen', 'tenters', 'butts', 'innyard', 'churchyard',
//                       'laystall', 'conduit', 'bridge', 'ditch', 'scaffold',
//                       'alley' (bowling), 'skittles', 'stall' (apples),
//                       'pitch' (the ground round a football)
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
import { grounds } from './grounds.js'
import { yards } from './yards.js'
import { undergrowth } from './undergrowth.js'
import { loose } from './loose.js'
import { animals } from './animals.js'
import { townsfolk } from './townsfolk.js'

// The undergrowth comes after the yards, whose walls it grows against.
const makers = [grounds, yards, undergrowth, loose, animals, townsfolk]

export function layers(context) {
  const list = makers.map((make) => make(context)).filter(Boolean)
  let host = null
  return {
    update(p, instant) {
      for (const l of list) l.update?.(p, instant)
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
    fixed: (x, z, r) => list.some((l) => l.fixed && l.blocked(x, z, r)),
    screens: (x, y, z) => list.some((l) => l.screens?.(x, y, z)),
    dispose() {
      for (const l of list) l.dispose?.()
    },
  }
}
