# Walls, pales, hedges and yards

[yards.js](../yards.js) closes the street line where no house stands on it and furnishes the ground behind the houses. It is a layer of [layers.js](../layers.js) and builds a square of 64 metres at a time around Will.

## Why

The plan leaves gaps between rows of houses and open ground inside each block. Left bare, a street reads as a row of detached buildings on a common. Stow's London was the opposite: inside the wall the frontages were continuous, and where there was no house there was a wall with a door in it. In the suburbs he describes street after street as built up with "gardens and pales", and beyond those the lanes ran between hedges.

## Along the street

The layer walks each side of every street and finds the stretches where neither a house nor another street lies behind the line of the fronts.

- Inside the wall a gap gets a brick garden wall about seven feet high, with a plinth, piers and a coping, or sometimes a pale. Each has a boarded door, or a pair of cart gates in a long run. Some stand open, so Will can go through.
- In the suburbs a short gap between houses gets a pale of cleft oak, a brick wall or a hedge.
- A long open stretch outside the wall gets a quickset hedge with a field gate now and then. The hedges come from the same planter as the country lanes.

Smithfield, Tower Hill, Moorfields and the quays are left open. So is the ground round any spot another layer has claimed. On the hand-built streets round Cheapside and St Paul's no wall is run along a street, since those streets were closed by hand, but the ground behind their houses is turfed and furnished like any other yard (see heart.md).

Confidence: the kinds of boundary are well attested (Stow throughout; the Agas map draws walls, pales and hedges). Where each one stands is generated, not surveyed.

## Behind the houses

A point with houses within a dozen paces counts as yard. The yard gets rough turf, worn bare towards the walls, and one thing in about three places out of four:

- beds of pot-herbs: coleworts, leeks, onions and parsnips, bean poles with the dry bine still on them, and pompions ripe in October (Gerard describes pompions in his Herball of 1597);
- an apple tree;
- a wood stack under a pentice;
- a privy, which Londoners called a house of office, at the far side of the yard;
- washing on a line;
- a hen coop;
- bee skeps on a bench under a pentice;
- a well with a windlass;
- a dunghill.

Yards outside the wall have more garden and more trees. Open ground with no house near is left as grass with a tree here and there.

Confidence: each item is ordinary for a London yard of the 1590s (the viewers' reports on nuisances, Stow, and Tusser's Five Hundred Points for the garden year). Their arrangement is generated. Plot boundaries inside a block are not drawn yet.

## Ground

The open-ground sheet is now grass wherever no street or house is within a few paces, and trodden earth near them. The ground shader lays its swatch twice at unrelated sizes and angles so that no repeat shows from a height. All bare earth has one colour (`BARE` in `src/places/craft.js`), a dun brown. Unpaved lanes are a shade darker down the middle and fade into the ground at their edges. Close to, the earth holds flints, small pale stones and single stalks of straw. London stands on gravel and clay, so stones in its trodden earth are to be expected; their number here is a guess.

## Solid things

Walls, pales, hedges, closed gates, privies, wells, coops and wood stacks stop Will. An open gate is a way through. A camera that would end up inside a wall or hedge is drawn in, as it is for a house.

Beyond the market's rectangle Will's footing comes from the place's own test (`free` in `src/places/place.js`), which asks the plan for houses and the street layers for everything else. `tests/world/yards.mjs` walks him at three walls.
