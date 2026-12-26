# What stands and lies about

One planner decides what stands at the walls and lies in the way, in every place that can be walked: the City and Southwark, the streets built by hand, Bankside, St Helen's, Spital Fields, Shacklewell, Stoke Newington, Windsor, and the villages of the open country. The yard of the Magpie is laid out for its story and is left out.

No street or quarter is named in the rules. To change what is found somewhere, change the rule for that kind of place.

## How it works

- [ground.js](../ground.js) describes a place to the planner: its walls, its houses and doors, what is underfoot, and how rich or rural each spot is. The country has its own version in [country/clutter.js](../../country/clutter.js), since it has no end. The separate places are joined up in [village.js](../village.js).
- [wealth.js](../wealth.js) gives each house a figure from 0 to 1, from its trade, its size, the width of its street and its district. A spot takes the average of the houses within 32 m.
- [planner.js](../planner.js) works out one square of 40 m at a time, when Will first comes near. A square is the same on every visit.
- [table.js](../table.js) lists what can stand at a wall, with the odds of each by wealth, by how rural the place is, by trade and by kind of wall.
- [wares.js](../wares.js) has the goods set out at shop doors and set down in the street.
- [draw.js](../draw.js) draws the fixed things, [footings.js](../footings.js) the earth at the foot of the walls and the puddles, and [london/loose.js](../../london/loose.js) keeps everything that can be kicked, carried or knocked over.

What this comes to:

- **Rich streets** have pots of herbs, horse blocks, cellar flaps, and goods in sacks and barrels. There is little litter.
- **Poor streets** have sea-coal, wash tubs, dung, oyster shells, middens and puddles, and the most litter.
- **Villages** have firewood and chopping blocks, bee skeps, hen coops, hurdles and tipped carts. Litter is thin.
- **Church and castle walls** have squared stone, timber and benches.
- **Inns** have a hitching rail, a trough, casks and stable litter. **Trades** have their own things: bark at a tanner's, sacks at a baker's, a grindstone at a cutler's.

Solid pieces stop people. Litter does not: Will kicks it and everyone else steps over it.

## What it rests on

"Sure", "likely" and "guess" mean what they do in [street-furniture.md](../../london/notes/street-furniture.md), which also covers benches, tubs, billets, cellar flaps, carts, scaffolds, laystalls and wells. The odds of everything, and the wealth given to each trade, are a judgement.

**Dung, middens and pigs.** Sure. The City ordered again and again that dung be cleared and pigs kept off the streets, which shows how seldom either was done. Where each midden lies is a guess.

**Hitching rail and horse trough.** Likely. Rings and posts for horses are attested; the rail and the plank trough are the plainest forms.

**Stone and timber at church walls.** Guess. St Paul's lost its spire in 1561 and was repaired piecemeal afterwards, and other churches were patched as money allowed. We have no record of a mason's yard at any of these spots in October 1593.

**Sea-coal.** Sure that London burned it by 1593, and that it was thought a poor man's fuel. A heap in the street is a guess at how it was kept.

**Bee skeps, hen coops, hurdles.** Sure for the things. The slatted coop is our form.

**Oak bark.** Sure. Tanners steeped hides in ground oak bark. Finding it at the street door is a guess.

**Water tubs and pails.** Likely. Water was carried by the pail from the conduits and wells. A full pail slops when it is knocked and empties when it goes over; the wet patch dries in about a minute and a half.

**Litter.** Sure for oyster shells, bones and broken pots, which are common in London digs of the period. Likely for apple cores, cabbage leaves, old shoes, and waste paper by the bookstalls.
