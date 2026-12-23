# Undergrowth

What grows on the open ground of the surveyed streets in October 1593, and why each plant stands where it does. The layer is `src/london/undergrowth.js`; its plants are painted in `src/london/undergrowth-atlas.js`.

## Sources

- John Gerard, *The Herball or Generall Historie of Plantes* (1597). Gerard gardened in Holborn and often names the places about London where he found a plant growing. He is the main authority for what grew wild about the town in these years.
- William Turner, *A New Herball* (1551–68), for the common English names and the commonest weeds and waterside plants.
- Stow's *Survey of London* (1598) for the ditches, the moor and the fields north of the wall.

Neither herbal maps plants to particular streets. The placing below follows where these plants grow on disturbed, grazed and damp ground in southern England today, which is an interpretive choice. The notes do not quote the herbals; check a passage against the 1597 text before quoting it in the game.

## Where each plant grows

**Rough grass.** Tussocks and short grass in uneven patches on all open grass outside the City wall, thinner inside the wall, where the open ground is gardens and closes. Long pale dead grass at the foot of hedges, walls and pales, where neither scythe nor beast reaches.

**Trodden ground.** Within a few paces of a street or a house the ground is worn. Plantain (Turner's "waybread") and dandelion rosettes, knotgrass, groundsel and shepherd's purse, and a few tough tufts.

**Wall and hedge feet.** Nettles, docks, burdock, mallow and dead hemlock and cow parsley stalks; ivy against the wall; leaves blown into the angle. Elder, bramble, dog rose, hawthorn and blackthorn take hold in the hedge bottoms of the suburbs, and old man's beard (the plant Gerard named "traveller's joy") climbs through them.

**Rough pasture.** Thistles, ragwort and teasel in patches, docks and clover; bracken and bramble tangles on the rougher, ungrazed ground; scrub of bramble, blackthorn, hawthorn and dog rose in patches where the ground has been left alone. In October the haws, sloes and hips are ripe and the elder has black fruit on red stalks.

**Water.** Rushes, sedge and reed beside the City's ditches (the Fleet, the Tower ditch and Houndsditch, as the plan and the grounds layer give them), and now and then a pollard willow on the bank. Bankside's sewers and ponds are not yet in the plan the layer reads, so no waterside plants grow there yet.

**Under trees.** Drifts of fallen leaves (yellow under elm and ash, brown under oak and fruit trees), rank grass and nettles round the bole, an elder or bramble sown by birds, and now and then a cluster of toadstools.

**Unpaved lanes.** Two wheel ruts at a cart's gauge, puddles in the ruts and across the track where the ground lies low, a strip of grass and plantain between the ruts on the quieter lanes, and mud poached by hooves where one lane meets another.

## How they are drawn

Each plant is painted in centimetres at the size it stands in the game. `sizes` in `undergrowth-atlas.js` gives the width and height of each tile, and the cards take their shape from it. Shrubs are stems of wood with small sprays set along them; the `shrubs` table in `undergrowth.js` gives the height, spread, stems, side branches and number of sprays for each kind.

Leaves and stems between the camera and Will drop out of the picture (`src/world/clear.js`).

A square of ground has a fixed amount of room for plants. A few crowded squares are full, and what would be planted last is left out.

## What is kept clear

Nothing grows on a paved street, in a house, in a doorway or gateway, in water, or on the market standings, churchyards, conduits, inn yards, bowling alleys and skittle grounds, stalls, scaffolds and bridges that the other layers report. The bleaching grounds, the football ground in Little Moorfields and the butts have only short grass and rosettes, as ground kept short by use. Nothing the layer makes is solid.

## Left out on purpose

No horse chestnut, buddleia, rhododendron, Japanese knotweed or London plane, which had not reached England. No lawns, and no tidy verges.

## Interpretive choices

- The mix of plants in each kind of place, and how thickly they grow, is a judgement, not a record.
- Pollard willows by the ditches are drawn from their general use on wet ground; no source places a particular tree.
- The trees under which leaves gather are the planned trees of `green.js` and the lone trees the yards layer stands in open closes; the layer reads the second by the yards' own rule.

## The sward

`src/london/sward.js` draws blades of grass within about 17 m ahead of the camera, wherever the ground is painted green: the survey's fields, the turf of yards and closes, and Bankside's gardens. There is none on a road, in a house, in water, on ground painted bare, or on the hand-built streets, whose painted plan has only earth and stone.

Known: the closes, gardens, churchyards and fields it grows in are those of the plan, and Stow and the Agas map show the fields about the wall as open grass. That grazed grass is short and ungrazed grass long, and that grass in October is olive with much dead straw, is ordinary knowledge of English grassland.

Invented: the height of every patch (about 6 to 15 cm, to about 25 cm in rank places), how thickly the blades stand, where the long, pale and bare patches fall, and the exact colours. No source records any of these for 1593.
