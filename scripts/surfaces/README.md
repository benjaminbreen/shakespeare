# Photographed surfaces

`public/art/photo-*.webp` are the timber, limewash, stone, brick, roof tile, paving, earth and cloth of the game. They are made from photographs by the script here. The game loads them in `src/world/photographs.js`.

## Sources

All the photographs are in the public domain (CC0 1.0). Eighteen are from Poly Haven (polyhaven.com) and one, `Fabric034`, is from ambientCG (ambientcg.com).

| Picture | Photographs |
|---|---|
| wood | brown_planks_03, rough_wood, weathered_brown_planks, brown_planks_09 |
| oak (indoors) | oak_veneer_01, and the wood picture |
| plaster | painted_plaster_wall, clay_plaster |
| stone | large_sandstone_blocks_01 |
| brick | medieval_red_brick |
| tiles | red_slate_roof_tiles_01 |
| cobble | cobblestone_floor_04 |
| earth | dirt_floor |
| cloth | caban, Fabric034, velour_velvet, rough_linen, brown_leather, fabric_leather_02, knitted_fleece |

The damask and the two sheets of folds in the cloth picture are not photographs. The script draws them.

Two choices rest on period detail. `medieval_red_brick` is laid in English bond with some burnt headers, as Tudor brickwork was. `red_slate_roof_tiles_01` is, despite its name, an old roof of plain clay peg tiles. The other clay roofs on offer are pantiles, half-round tiles or pressed nineteenth-century tiles.

## Making them again

1. Put the photographs in one folder, a folder for each, named as in the table. Each needs `diff.jpg` (colour), `nor.jpg` (OpenGL normals), `disp.jpg` (height) and `ao.jpg` (occlusion). Poly Haven's 2K JPG files were used. `Fabric034` has no occlusion and does not need it.
2. Run `node scripts/surfaces/make.mjs <that folder>`, or add names to make only some: `node scripts/surfaces/make.mjs photos brick tiles`. It needs `ffmpeg` and `cwebp`.
3. If a mean depth printed by the script has changed, copy it to `photographed` in `src/places/craft.js`.

## What the script does

- It brings each picture to a set average colour (`aims`), which is that of the painted swatch the photograph replaced. House tints multiply the picture, so they still give the same colours, and near and far houses agree.
- It evens out broad light and dark, which would show where the picture repeats.
- It takes out any average lean, so that a wall is not lit from one side only.
- It packs the relief in one picture: slope to the right in red, slope upward in green, and depth in blue, where 1 is the face and 0 the bottom of a joint.
- Timber is stored at half brightness, because pale oak would clip at white. `lift` in `photographs.js` doubles it again.

## Painted pictures

`painted-*.webp` are the cut-out sprigs, the shingles and the thatch. The game used to paint them each time it opened. The painters are now in `src/places/paint`, and `node scripts/surfaces/paint.mjs` runs them and saves the pictures. Run it after any change to a painter. `node tests/world/painted.mjs` fails if a picture is older than its painter.

`opening.webp` is the picture under the title while the game loads. `node scripts/surfaces/opening.mjs` takes it from the game.
