# Building a place

The streets and rooms use metres. The camera looks towards negative Z at yaw zero. Every house has a local origin at the centre of its front door, with the street towards positive Z. A room extends from the door to minus its depth. Changing the street side turns the whole house, furniture, lights, object view, entry and collision bounds together.

## A new interior

1. Open [interiors.js](interiors.js). Add an arrangement function beside the six examples. Receive the existing kit, which supplies the interior limits, a seeded random stream and helpers for casework, pots, candles, hearths and work surfaces. The shared lining builds floors, panelling and ceiling timbers.
2. Put each solid group of furniture inside the kit’s block function. It rotates the piece, records its footprint and supplies the soft shadow. Use the candle and hanging lamp helpers to register the light source. Keep the first two metres behind the centre of the door clear. Place the inspection camera and its target in the same local coordinates. Return title, detail, source, url, view and focus.
3. Add a key to roomTypes. Give it a menu name, a sign device from effects.js and the arrangement function. Set panel to low or tall for wainscot, stone for a paved floor and hearth for a rear chimney. When the sign needs a new design, add its drawing to signboard.
4. Assign the key to a plot in [settlements.js](settlements.js) and include it in the walk’s shops list. A room forces the fully detailed version of the envelope. Existing walk-in buildings span 7.52–8.23 m and the ceiling sits at 3.05 m. The doorway has 1.72 m of clear width. These are game dimensions.
5. Give the original source and the limits of the comparison in [the register](../../London-sources.md). Test both a walk from the street and the context action. Check the close view with the source panel open.

For Will’s upper chamber see [the room](../helens/lodging-room.js) and [door actions](../helens/home.js). The room sets a floor height in metres. The door transfers the player between the street and an enclosed upstairs space. The room and its furniture share the street’s horizontal collision map. Keep the space directly below inaccessible.

## A new district

Add a walk record for the title, county, starting position and heading, shop names, local north, fixed landmark and historical note. Add a layout function alongside city, edge, village and hamlet, register it in settlement, assign the facade style, and add the walkable boundary to the table in [place.js](place.js). Extend the number-key shortcuts in src/game/interact.js and the drawn emblems in the travel book in src/game/panels.js when adding a district. St Helen’s uses J.

Lay down the street centre lines before placing houses. Use land.way for traffic, plot for a house, enclosure or hedge for boundaries, and garden and tree for vegetation. Use multiples of a quarter turn for houses and straight orthogonal boundaries. The current collision bounds are axis-aligned. The ground stays level in the playable area. Only the horizon rolls.

[building.js](building.js) generates elevations from plot width, depth, storeys, district, trade, seed and detail. The far option saves geometry and keeps the roof silhouette. [craft.js](craft.js) supplies textures and material batches. [land.js](land.js) paints ground weights for paving, soil, wear and contact. [grove.js](grove.js) builds the planted layers. [effects.js](effects.js) handles shop signs, windows, smoke and rain. [river.js](../river.js) supplies the shared sun, weather, shadows, pond and Thames reflections.

Keep landmarks separate from the random choices. Address-specific detail should use its own generator so a change of stock leaves the street plan alone. The active district owns its geometry, lights and private textures. The material library and plant atlases persist between visits.

## Checks

Run `npm run build` before the offline checks. Use `node tests/places.mjs` for the main views, `node tests/places.mjs webkit` for WebKit, `node tests/places.mjs rooms` for objects and doors, `node tests/places.mjs layout` for a second layout and phone controls, and `node tests/places.mjs look` for light and weather. The tests write stills to review. The tour uses `node tests/places-preview.mjs video` with Playwright and FFmpeg. Its camera moves are staged in the game.

For example, append `?place=hamlet&seed=1742&room=farm` to the main game URL to start outside the dairy on layout 1742. Named places are bank, city, edge, village, hamlet and helen.
