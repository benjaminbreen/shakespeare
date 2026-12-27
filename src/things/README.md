# Objects in the world

A place decides where an object starts and how it is drawn. Its kind determines how it responds to a bump, strike or push. The same town code runs on every walk.

| Object | How to place it | What runs during play |
| --- | --- | --- |
| Scenery, a fitted bench, an occupied seat or a stack | Build it with the room or street. Add a fixed collision box if it blocks the way. | The existing scenery and road checks |
| A loose cask, crate or stool | Register it once on the site root. Leave its original spot out of the fixed collision boxes. | Local contact checks and a movement step while awake |
| A small barrel or hand tool | Add a starting position in [street-tools.js](../play/street-tools.js). Keep a leaning tool beside its support in the list. | Pickup, grip, release, flight and contact with people and loose loads |

Use [physical.js](physical.js) for shared properties and [catalogue.js](catalogue.js) for pointer notes. Things for sale have their own, in [Goods.md](Goods.md). A kind can have both a loose and a portable form. Keep decorative copies in their original material batches.

## Place a loose object

[street-cargo.js](../places/street-cargo.js) provides reusable casks and packing cases. Its placement pass chooses at most 18 deliveries per generated plan, with fewer in small settlements. It reserves door approaches, gate crossings and work stops. It uses the morning layout so a closed market has the same addresses.

For a hand-placed group, pass the site root and a list to `placeCargo`. Use metres in the site's world coordinates. A round object's `r` is its radius. For a square crate it is half the width. The height is `h`. Supply `y` for a fixed floor or omit it to follow the ground.

```js
placeCargo(root, [
  { id: 'shop-27/side-door', kind: 'barrel', x: 3, z: -5, r: 0.37, h: 0.94 },
])
```

The wharf and generated streets use the same instanced models. Set `fixed: true` for a piece in a stack and keep the stack's collision box. If the drawing parent differs from the site root, pass that root as the third argument to `placeCargo`. Bankside uses this to draw in world coordinates while keeping the saved identities of its deliveries.

For an existing model, call `objectsFor(root).add({ id, kind, x, z, r, h, bounds, draw })`. A stable id names the original spot even after the object moves. Use `bounds` to keep a seat on its floor and out of the door swing. The callback `draw(x, z, leanX, leanZ, yaw)` updates the model and its contact shadow. [geometry.js](geometry.js) can move just the affected vertices in a larger mesh. Avoid baking a permanent shadow at the starting point.

Registration returns a removal function. A streamed room calls it on geometry disposal. [room-objects.js](../places/room-objects.js) shows how the room keeps its wood in a shared mesh. A room plan opts in by giving the stool a free strip of floor. The builder checks clearance before removing the fixed box.

## Carrying and releasing

[handling.js](../play/handling.js) sets the timing for a lift, throw or controlled release. [performance.js](../lab/performance.js) turns the body and bends the knees before the feet settle. [props.js](../play/props.js) then places the object and solves the grips. During a controlled release the object stays in hand through the lowering phase. The last grip sets the starting pose for recovery. [trade.js](../town/trade.js) uses the same wrist placement for working pedestrians.

## Cost and saves

[scene.js](scene.js) connects builders to the town in either load order. [field.js](field.js) indexes loose objects in 2.5 metre cells. Walkers, camera probes and moving objects query their surroundings. Only awake objects integrate movement. If a new object or tool needs more than 2.5 metres of contact range, extend the search and its tests.

[memory.js](memory.js) saves changed positions and angles by place and layout. Bankside has a fixed plan. [transfers.js](transfers.js) records where a portable object went when Will carried it through a gate. The City also saves its full inventory and animation. Large loads stay within their local bounds. The solver uses upright shapes, with rocking and spin for selected kinds.

[fire-watch.js](fire-watch.js) keeps the surfaces of a burning room in the `embers` save section. When the room leaves view, the same heat and spread rules advance once a second. Travel and sleep also advance the fire and consume fuel in loose logs and fallen candles. Once the room cools, the game drops its fuel records and keeps the scorch marks and chest lids in `rooms`. Run `node tests/road-life.mjs` to check a fire across a river crossing and reload.

Run `npm run check -- world` for placement, contact, sleep, streaming and persistence tests. Use `npm run play -- tests/plays/wharf.play` for a glancing blow and a chain of pushes. The scripts `deliveries.play`, `stools.play` and `carry.play` in the same directory cover outdoor loads, room furniture and a barrel taken through a gate. Compare the same camera positions and settings when measuring draws, triangles or frame time.

## Things people let fall

`src/town/drops.js` serves every place. A knock or fright calls
`drops.jolt(s, nx, nz, force, speed, by)`: from a bump (`town/index.js`), a
swung tool or a rolling thing (`play/props.js`), and a crash or a horse close
by (stir `noise`, `population.fuss`). The chance depends on the force, on what
is held (the table `odds`) and on whether the person is firm.

What goes is recorded on the person as `s.dropped`. Its `mask` says which hands
are empty, and both ways of drawing people read it (`town/index.js` `bare`,
`town/distant.js` `dress`). The shapes are built by the same code that draws
the things in the hand (`town/drop-shapes.js`). Box-like things fall as the
`slab` body in `rolling.js`. Nothing about a spill is saved.

Owners gather only what lies on their own level and out of the water. Milk is
drawn by its own material, which in the City looks up the height of each paving
stone as the ground does (`places/land.js`), so the joints fill first. If the
ground’s stone pattern changes there, change it in `milkMaterial` too.

A dog or cat with something in its mouth (`creatures/mouth.js`) and a shying
pack horse emit a stir `drop`; the town gives the thing a body.

Limits: four spills and 56 pieces at once. A carried lantern has no light, so
dropping it puts nothing out.

Check: `node tests/world/drops.mjs`.
