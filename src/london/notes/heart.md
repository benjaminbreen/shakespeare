# The layers on the hand-built streets

Cheapside, St Paul's and the hill down to Paul's Wharf were built by hand before the survey existed. The survey (`plots.js`) keeps its own lots off that ground, so it holds no plots there and only a few of the streets. The layers that read the survey (`layers.js`) therefore saw the whole of it as empty, and left it alone. Behind the hand-built houses the ground was bare earth.

`heart.js` tells the layers what stands there, in the same terms as the survey's plan.

## What it supplies

- **Lots.** Every hand-built house comes from a row in `world/parcels.js`. The same rows are divided again, with the game's seed, into records shaped like the survey's plots. A row marked as a far row stands only where the survey has built nothing, the rule `west/streets.js` uses when it builds them.
- **What is solid.** The lots, and the place's own list of blocks: the cathedral, the conduits, the named buildings of the hill, walls and stalls. A block with a clear height under it (a lintel) is a passage and is not counted.
- **Where the streets are.** The place has its own rule for where a body may stand. All such ground outside the houses counts as street. The rule is asked once for each square metre and the answer kept.

The place cannot give its rule until it is built, so it hands it over at the end (`ways`, called from `places/settlements.js`). Until then the whole heart counts as street and nothing is built on it.

Each hand-built house is a little larger than its lot, because its block is the outside of its walls. When the rule arrives, each lot's back is moved out to the back of its own block. Without this nearly every house appeared to have something standing against its back wall, and none got a wing or a lean-to.

## Which layers use it

A layer opts in by starting with `whole(context)`, which gives it one plan for the survey and the heart together.

- `outbuildings.js` plans the heart's back premises on the first frame after the place is built, since the plan needs the place's blocks. With the seed the checks use this gives 227 buildings behind 613 houses: wings, lean-tos, galleries with stair turrets, kitchens, stables, rents and a few workshops. Every heart lot is treated as inside the wall.
- `yards.js` turfs and furnishes the ground behind the houses. It runs no wall along a street in the heart.
- `undergrowth.js` grows there as elsewhere. It also grows low plants on the heart's unpaved streets, which are trodden earth or grass on the place's ground sheet: mainly the churchyard round Paul's Cross. Growth there is thin, in patches, and never woody. The ground sheet is only painted for the level ground north of the hill, so the hill's own streets are all taken as paved.
- The planner in `src/clutter/` banks earth against the walls and furnishes the streets, by the same rules as everywhere else (see [clutter.md](../../clutter/notes/clutter.md)). `loose.js` keeps the movable things.

The other layers (grounds, townsfolk) do not use it and still keep off the heart. The animals come to it only for a midden or a hitching rail.

## What is left alone

A rim about six metres wide round the edge of the hand-built ground, where the quarter's own rule for open ground takes over from the place's. Nothing new is built in it.

## What the checks cover

`tests/world/heart-layers.mjs` takes Will to four spots in the heart and checks that back premises, turf and undergrowth are there, that no plant is rooted on paving or in a house, and that neither the back premises nor the yards put anything solid on a square metre where a body may stand.

## The wall along the river

While doing this it turned out that `walled()` in `city.js` closed the City wall's ring with a straight line between its two ends, at Blackfriars and the Tower. That line runs about 75 m inland, so Thames Street and the wharves counted as outside the wall: 234 surveyed houses there were built as suburban ones, and some had barns, cow-houses and sties behind them. The strip between the ring's ends and the bank now counts as within the wall.

## Confidence

That the ground behind City houses was closely built and gardened is well attested (Stow; the Agas map shows hardly an empty block within the wall). What stands behind each house is generated, by the same rules as on the surveyed streets. The ground north of the nave comes out as garden with trees, because it is open ground that nobody can reach. That happens to suit it: Stow records that the cloister of Pardon churchyard there was pulled down in 1549 and the plot made a garden for the petty canons. This is from memory of the Survey and was not checked against the text, and nothing here is drawn from a plan of the precinct.
