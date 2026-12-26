# Building a place

The streets and rooms use metres. The camera looks towards negative Z at yaw zero. Each house has its origin at the centre of the street wall, with the street towards positive Z. Its room extends back along negative Z. The entrance to a named room sits in the middle of the wall. Other doors have a horizontal offset called `doorX`. Changing the street side turns the whole house, furniture, lights, object view, entry and collision bounds together.

## Ordinary houses and shops

The builders in [settlements.js](settlements.js), [streets.js](../west/streets.js), [gold.js](../west/gold.js), [hill.js](../south/hill.js) and [lane.js](../lane.js) give [entries.js](entries.js) the same measurements they use to draw each opening. The register holds the walls, door, window ledge and address. Rooms load when an open doorway comes into view or Will gets inside. Walking away releases the meshes. The address seed restores the same furnishings on a return visit.

[thresholds.js](thresholds.js) sets the hours and the chances of finding a house locked, shut or open. Broken latches stay in the saved game. A person inside can always unbolt the door. [street-rooms.js](street-rooms.js) fits the furniture, lights, work and seating to the trade and the available space. The game's named interiors keep their own entrances and interactions.

[Shopfronts.md](Shopfronts.md) covers shop windows, stock, trades by street and signs.

Run `npm run check -- world` for the layout and furniture checks. After building the game, run `node tests/street-doors.mjs` to check the latch, ledge, window, pike, barrel, saved damage and shop hours in Chromium.

## Scenery around the player

[cells.js](../world/cells.js) indexes occupied 32 m squares in atlas coordinates. Each district keeps its own plots and queries the same grid coordinates as its neighbours. Bankside plots come from the quay builder, so use `plotPoint` to convert them once. Will and the bridge already use City coordinates on both shores.

[fronts.js](fronts.js) groups nearby houses for drawing. Give it a single plot with `fronts.plot` or a short row with `fronts.add`. Register each walkable address with `entries.register` when laying out the street. Collision, ledges and saved addresses stay available after a mesh leaves memory. Keep landmarks and named interiors with their own builders.

The game draws distant roofs first and assembles nearby shopfronts one house per frame. Arriving by fast travel or reaching a door can finish a batch immediately. Roofs, shopfronts, awnings, moving doors and room furnishings have separate ranges. Walking back and forth near the edge of a cell keeps the last buildings ready for the return trip. Run `node tests/streaming.mjs` against the sources to check repeated trips on both shores, including unloading and revisiting a shop.

## A new named interior

1. Open [interiors.js](interiors.js). Add an arrangement function beside the six examples. Receive the existing kit, which supplies the interior limits, a seeded random stream and helpers for casework, pots, candles, hearths and work surfaces. The shared lining builds floors, panelling and ceiling timbers.
2. Put each solid group of furniture inside the kit’s block function. It rotates the piece, records its footprint and supplies the soft shadow. Use the candle and hanging lamp helpers to register the light source. Keep the first two metres behind the centre of the door clear. Place the inspection camera and its target in the same local coordinates. Return title, detail, source, url, view and focus.
3. Add a key to roomTypes. Give it a menu name, a sign device from [signs.js](signs.js) and the arrangement function. Set panel to low or tall for wainscot, stone for a paved floor and hearth for a rear chimney. When the sign needs a new design, add its drawing to [sign-boards.js](sign-boards.js).
4. Assign the key to a plot in [settlements.js](settlements.js) and include it in the walk’s shops list. A room forces the fully detailed version of the envelope. Existing walk-in buildings span 7.52–8.23 m and the ceiling sits at 3.05 m. The doorway has 1.72 m of clear width. These are game dimensions.
5. Give the original source and the limits of the comparison in [the register](../../London-sources.md). Test both a walk from the street and the context action. Check the close view with the source panel open.

For Will’s upper chamber see [the room](../helens/lodging-room.js) and [door actions](../helens/home.js). The room sets a floor height in metres. The door transfers the player between the street and an enclosed upstairs space. The room and its furniture share the street’s horizontal collision map. Keep the space directly below inaccessible.

## Objects

The [object guide](../things/README.md) describes how to add loose objects to a street or room. The builder places them. The town handles their movement, sound, contact with people, pointer labels and saves. Keep work surfaces, occupied seats and secured loads in the fixed layout.

## A new district

Set the district’s axes, starting point and shared crossings in [atlas.js](../world/atlas.js). Each end of a crossing must lead to the same point on the atlas. Register public walking lines in [streets.js](../world/streets.js) and travel stops in [sites.js](../world/sites.js). Add a walk record for the county, shops, landmark and historical note. Add the layout alongside the other builders in [settlements.js](settlements.js) and check the walkable boundary in [limits.js](../world/limits.js).

Lay down the street centre lines before placing houses. Use land.way for traffic, plot for a house, enclosure or hedge for boundaries, and garden and tree for vegetation. Use multiples of a quarter turn for houses and straight orthogonal boundaries. The current collision bounds are axis-aligned. The ground stays level in the playable area. Only the horizon rolls.

[building.js](building.js) generates elevations from plot width, depth, storeys, district, trade, seed and detail. The far option saves geometry and keeps the roof silhouette. [craft.js](craft.js) supplies textures and material batches. [land.js](land.js) paints ground weights for paving, soil, wear and contact. [grove.js](grove.js) builds the planted layers from the boughs painted in [leaves.js](leaves.js). Each kind of tree has its habit in one table there. Leaves between the camera and Will drop out ([clear.js](../world/clear.js)), so a new plant material needs `keepClear`. [effects.js](effects.js) handles shop signs, windows, smoke and rain. [river.js](../river.js) supplies the shared sun, weather, shadows, pond and Thames reflections.

Keep landmarks separate from the random choices. Address-specific detail should use its own generator so a change of stock leaves the street plan alone. The active district owns its geometry, lights and private textures. The material library and plant atlases persist between visits.

## Checks

Run `npm run build` before the offline checks. Use `node tests/places.mjs` for the main views, `node tests/places.mjs webkit` for WebKit, `node tests/places.mjs rooms` for objects and doors, `node tests/places.mjs layout` for a second layout and phone controls, and `node tests/places.mjs look` for light and weather. The tests write stills to review. The tour uses `node tests/places-preview.mjs video` with Playwright and FFmpeg. Its camera moves are staged in the game.

Append `?place=hamlet&seed=1742&room=farm` to the main game URL to start outside the dairy on layout 1742. Named places are bank, city, edge, village, hamlet, helen, windsor and magpie.
