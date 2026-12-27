# The London plan

The game compresses distances between landmarks and invents many of the connecting plots. [Norden’s 1593 plan](https://collections.soane.org/ARC15852) gives the broad arrangement of the City, the Thames and Southwark. The bends are an interpretation. See [the source register](../../London-sources.md), [the City walk](../south/Route.md) and [the Borough](../bankside/README.md) for the evidence behind individual streets.

## Coordinates

[atlas.js](atlas.js) locates each district in survey metres, measured north and east from Cheap. Convert local X and Z with `toAtlas` and change back with `fromAtlas`. Use [thames.js](thames.js) once for plots drawn in Bankside’s own axes. The bridge, Will and the boats already use City axes in play.

[geography.js](geography.js) bends the survey around the river and adjusts street bearings inland. The full map and compass use this projection. The 3D view is drawn in survey metres as built, so a house stands in one place whatever the camera does. An earlier version bent the far view around the camera, which made houses slide over the ground as Will walked. Walking distances, collisions, saves and shadows use survey metres too. A ruler on the paper map gives an approximate distance.

London and the road to Stoke Newington have playable connections. The Magpie yard opens at the green gate. Windsor occupies a separate inset and takes four game hours by road. The streets outside the City gates reach Holborn, Clerkenwell, Spital Fields and Whitechapel. The Tower stop takes Will to Tower Hill. The fortress is closed. The road out on the Strand ends before Westminster.

## Shared street plans

The [City](../london/plan.js) and [Southwark](../london/borough.js) plans supply the road graph, pavement, labels, and [oriented plots](../london/plots.js). Streets with source IDs in [traces.js](../london/traces.js) follow selected Agas paths. See [the survey notes](../london/Sources.md) for the projection and licence. Keep measured paths and added connections distinct. When changing the line of a street, check its relationship to both its neighbours and the water.

The [street builder](../london/city.js) hands every surveyed lot to the same [house builder and streamer](../places/fronts.js) as Cheapside, so a house on Holborn is as detailed as one in the core. Behind the street houses [plots.js](../london/plots.js) adds back ranges across a yard. [dressing.js](../london/dressing.js) furnishes the street in 40 m cells. Most houses on these streets are exteriors. Their footprints and the public ways remain available when the models unload. The older shops, houses and interiors use the address system below.

## Adding a street

1. In a new district, add its frame and thresholds in [atlas.js](atlas.js). Check that each end of a crossing resolves to the same survey point.
2. Give the public line to [streets.js](streets.js). Use `.pave()` on ordinary ground. Where a bridge, drain or stair has its own builder, share its measurements with the line. [routes.js](routes.js) finds junctions for the map, walking directions and travellers. Will can walk anywhere the ground and obstacles allow.
3. Keep plot keys stable when adding a row. Use [parcels.js](parcels.js) or [country-plots.js](country-plots.js) for layouts that the map can draw before a visit. [survey.js](survey.js) records actual walls, doors and storeys when a street loads. Give named stops in [sites.js](sites.js) a clear arrival point.
4. Register houses and doors with the [place builders](../places/README.md). Each district indexes plots in 32 m cells. Nearby fronts and visible rooms load separately. [roads.js](../game/roads.js) prepares the adjoining district as Will approaches its boundary.

## Time and saves

[journey.js](journey.js) prices map journeys by walking and rowing distance. [map-book.js](map-book.js) saves discoveries, the destination and notes for each layout. [Travellers](../town/journeys.js) use the same clock and public lines. [Objects](../things/README.md) keep their addresses across crossings. Fires continue on registered surfaces when a room unloads. Unbuilt rooms and houses next door do not catch fire.

## Light between the houses

[radiance.js](radiance.js) works out how the town alters daylight, moonlight and lantern light. It keeps a shadow map of the houses 290 metres across, for everything past the sharp shadows round Will, and a box of light samples 1.5 metres apart. Each sample records how much sky it sees and how much light reaches it from walls, paving, windows and lanterns. All lit materials read both, because the file changes three's shared lighting code when it loads. A new material needs nothing added.

The houses are taken from what already casts a shadow. Rows built by [fronts.js](../places/fronts.js) are always read from their plain version, so nothing changes in the light as the detailed one replaces it. Set `userData.moves` on a large object that travels, or it will be treated as a building.

Haze thins with height and takes the colour of the sky it is seen against, so a tower stands clear of the street on a fine day and fades into the cloud in rain.

[finish.js](../finish.js) adds the shade in smaller hollows, up to about a metre across: under a stall or a jetty, at the foot of a wall, round people's shoes. It is worked out from the depth of the picture at half size and then smoothed. The setting “Shade in corners” sets its strength. Shadow samples are all taken at one angle, because three's own turning of them from pixel to pixel showed as a crosshatch on smooth surfaces.

The work is spread over many frames: about 1 ms on a frame that needs it, and nothing while Will stands still. The Light setting for graphics turns it off. The strength of the returned light and of the lanterns was set by eye.

## Lanterns and lit windows

[lanterns.js](lanterns.js) lights the street near Will by up to eight lamps: lanterns, open doors and lit windows, chosen by their distance from a point a few metres ahead of the camera. They light every material and glow in the air around them. The six nearest people throw a shadow from the strongest lamp. About half the lit windows go dark after curfew. The number of lit windows, their brightness and the height of the moon are choices made for looks, not sourced.

## Grass

[sward.js](../london/sward.js) grows blades of grass round the camera on fields, gardens and worn turf, in two draws. It reads the same noise as the ground, so the blades take the colour of the turf they stand on.

## Keeping the picture quick

A `for` loop in any shader slows the whole program on a Mac in Chrome, even where the loop is skipped. The first version of the lamps cost about 5 ms by day with none lit. [unroll.js](unroll.js) writes each loop out in full before the shader is compiled. Put new shader code through it, or write no loops.

[still.js](still.js) changes how three places objects. An object that has not moved since the last frame, and whose parents have not, is not worked out again. Nothing needs to be marked as still. Code that writes to an object's `matrix` directly must set `matrixAutoUpdate = false`, as three already asks.

The title opens as soon as the page has its script, over a still picture of Cheapside, and the town is built behind it ([front.js](../game/front.js)). `node scripts/surfaces/opening.mjs` takes that picture again. If the player presses Begin early, the picture stays until the street is ready. Work that the first frame can do without goes to `later` in [slices.js](../game/slices.js) and is done while the title is up. The carts and horses are dressed that way.

Nearly every surface of a building has the same material, `walls` in [skins.js](../places/skins.js), so a house is mostly one draw. Each vertex carries the number of its skin: plaster, stone, brick, wood and so on. A bin is joined to the others only if it still has the stock material, so a builder that changes one keeps it apart. To add a skin, give it a number there and a branch in the shader.

[warm.js](../game/warm.js) builds shaders before the first frame. While the town is being built it takes the materials made so far, asks for their programs and draws one triangle with each. Before the first frame it goes through one frame without drawing it, notes every shader asked for, and has the graphics driver build them on its own threads. After that, anything that needs a new shader is left out of the picture for the few frames until it is ready. `window.loading.shaders` gives the number built, the number waiting and the longest wait in milliseconds.

The game also waits for the crowd's clothes before its first frame. They are cut in a worker. The single-file page carries the worker's code as text, because a page opened from a file cannot load one from beside it.

Solid things are drawn in five bands by distance, nearest first, so less is drawn and then covered (`setOpaqueSort` in [stage.js](../game/stage.js)).

The player’s view keeps depth the other way round, in floating point ([true-depth.js](true-depth.js)), so timbers and windows across the river do not flicker against their walls. A shader in the main scene that writes its own `gl_Position.z` takes `farPlane` or `atLens` from there. The mirror of the river is cut off at the waterline (`clipBelow` in [river.js](../river.js)).

Two faces in exactly one plane still flicker, at any distance. [flush.js](flush.js) finds them in each batch before it is made into a mesh and moves one out by a millimetre (four for houses seen from far off). `Frame.finish` and `complete` do this by themselves. It cannot see two faces in separate batches, so those need a few millimetres between them in the code that places them, as the houses of a street have in [fronts.js](../places/fronts.js) and crossing streets in [city.js](../london/city.js).

[budget.js](budget.js) keeps the pace. A screen that runs at 120 is drawn on every beat, or on every second one when that cannot be held. If sixty a second cannot be held either, the sun's shadows are drawn half as fine, and then fewer pixels are drawn, if the graphics card is what is slow. Cards known by name to be quick also have four samples to an edge and a sun shadow of 4096 pixels.

## Checks

- `npm run check -- world` checks coordinates, crossings, routes, saved state and the simulation.
- `node tests/streets.mjs 1593 1601 379` checks the street lines and doorways against three generated layouts.
- `node tests/atlas.mjs` exercises map controls, fast travel, notes, the green gate and reload. Add `--file` after `npm run build` to test the standalone game.
- `node tests/streaming.mjs` and `node tests/road-life.mjs` check return visits, travellers, carried objects and fires.
- `node tests/loading.mjs` checks that no step of the opening is long, that the first frame has its people and shaders, and how much memory the town's shapes take. `node tests/world/still.mjs` checks that still objects are left alone and stand where three would put them.
- `node tests/street-light.mjs` reads the stored light on Cheapside by day and night and at Smithfield.
- `node tests/strand.mjs`, `node tests/bridge.mjs`, `node tests/swimming.mjs` and `node tests/east.mjs` cover the shore, bridge, river and country road.
