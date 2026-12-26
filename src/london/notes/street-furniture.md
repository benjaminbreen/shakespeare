# What stood in the street

[dressing.js](../dressing.js) furnishes the long streets that the City and the Borough build from the survey, one 40 m cell at a time. This note says what each thing rests on and how sure we are. "Sure" means the thing is well attested for London about 1593. "Likely" means it is attested in general but the form or the place is our choice. "Guess" means we found no direct evidence and took the plainest form.

It puts up what belongs to the street and the house fronts: kennels, posts, signs, lanterns, plague marks, conduits and stocks. Things that stand at the walls (benches, tubs, billets, carts, scaffolds, laystalls, wells) are placed by the planner that serves the whole map; see [clutter.md](../../clutter/notes/clutter.md). The evidence for both is here.

Positions are chosen from the lot seed or the cell position, so a street looks the same on every visit. What dressing.js places adds no collision.

## The street

**The kennel.** Sure for the thing, likely for the layout. The open channel that carried rain and slops down the street is called the kennel throughout the period. A single channel down the middle of most streets is the common arrangement. On the 8 m streets (Fleet Street, Holborn, Aldgate Street, Long Southwark) we lay two channels near the sides instead; that is a choice, since the evidence for side channels in London is mostly later. The kennel is a flat strip of smaller, darker stones a centimetre or two above the road, with loose straw, dung and the odd sherd in it. A plank bridges a side kennel at a door, and three flat stones cross a central kennel where a lane comes in. Only stretches with houses on them get a kennel, so the hand-built quarters keep their own ground.

**Posts.** Likely. Oak posts set out from the houses to keep carts off people walking by the walls appear in London street orders and views, though most of the clear pictures are seventeenth century. We put them only on streets 5.8 m wide or more, about every 3.7 m, never in front of a door or at a lane mouth. Each is a round post with a worn head; some carry an iron band. The shape is our choice. About one in five has an iron ring. About one in eight has a printed bill pasted on it.

**A sheriff's posts.** Sure for the custom, invented for the places. A sheriff or the Lord Mayor set a pair of painted posts at his door, where proclamations were fixed; Shakespeare's "stand at your door like a sheriff's post" (Twelfth Night, 1.5, c. 1601) relies on everyone knowing them. We put one pair in Fleet Street and one in Aldgate Street. Which houses had them in 1593 we do not know. The colours (red with gilt bands, green panel) are a guess.

## Signs and drink

**Signs.** Sure. Every inn and tavern and most shops hung a painted board, which also served as the address. Stow names inns and houses by their signs throughout the *Survey*. Most boards here are static, carved and painted devices in the round (bell, star, sun, three tuns, cross keys, crown, half moon) on a coloured ground, hung from an iron bracket at the first floor. Inns hang theirs from a post of their own at the edge of the way. One board per cell, at an inn or tavern, is the shared swinging painted sign from places/effects.js; the cell's draw-call budget allows no more.

**Taverns and the ivy bush.** Sure. A bush of ivy on a pole marked a house selling wine ("good wine needs no bush", As You Like It, epilogue). Taverns were few: an act of 1553 limited the City to forty. They are rare here and mostly on the main streets. The shape of the bush is invented: a bunch of ivy tied at the stalks under the pole, with a few brown leaves, hanging a little to one side. It is `bush` in places/climber.js, which every alehouse and tavern in the game shares. Its sprigs are cut-out cards from the sheet in places/sprigs.js, which adds one draw call and one for the shadow to a cell that has a bush.

**Alehouses, the red lattice and the chequers.** Sure for the lattice, likely for the chequers. An alehouse window was open lattice painted red ("red-lattice phrases", Merry Wives 2.2; "through a red lattice", 2 Henry IV 2.2). Chequers painted on the door post are an old sign of a drinking house; the red and white colouring is our choice. About one house in twenty is an alehouse, a few more in lanes and suburbs, and some have two casks at the door.

**Inns.** Sure for the type. The great inns stood on the roads out of the City and in Long Southwark. Each inn here gets a sign post, and is likely to have a stone horse-block with tying rings, a hitching rail, and dung and straw from the stable. Inn yards and gateways are not drawn by the house fronts and are not added here.

## At the door

- **Lanterns.** Sure for the order, adjusted for the date. From 1416 the City told householders to hang a lantern with a candle at the door on dark evenings between Allhallows (1 November) and Candlemas (2 February), and the order was repeated in the sixteenth century. On 1 October the season had not begun, so we hang a horn lantern at about one door in seven, and at every inn and tavern, rather than one in four. The horn panes use the shared glow material and light with the hour; no new lights are added.
- **Benches.** Likely. Plain plank benches at the door.
- **Cellar flaps.** Likely. Treswell's surveys show cellars under street fronts, and openings to the street were common. The two-leaf trap with a stone sill is our form.
- **Water tub under the eaves.** Guess. A cask catching the drip of the eaves. Lead rainwater pipes were on better houses by the 1590s; we have not drawn them.
- **Billets and faggots.** Sure. Split billets and bound faggots of brushwood were the standard fuel sizes under the assize of fuel. The stacks are `rick` and `faggot` in places/fuel.js. Billets by a house wall are shown sawn short for the hearth, which is a guess. Sea-coal is heaped at the poorer houses and at smiths'.
- **Hand-barrow, grindstone, a car stood on end.** Likely for the objects, guessed for their placing. The City licensed carmen and their two-wheeled cars. A car stood on its tail against a wall is out of the way.
- **Scaffold.** Likely. Fir poles lashed with rope, putlogs to the wall, boards, and heaps of lime and sand with a few new tiles, at about one house in twenty-five. The arrangement is invented: the lowest ledger is above head height, and a shovel, a hod, a mortar tub and the tiles stand away from the door.
- **Ladders, buckets and hooks.** Likely. City orders required ladders, leather buckets and long iron hooks for pulling down burning thatch and timber, kept by parishes and companies. Each church and hall in a built-up cell has a rail of six tarred leather buckets with painted badges and two long hooks on staples, on the wall nearest a street. A few house fronts carry a ladder.

## Refuse and water

**Laystalls.** Likely. The common dunghills where rakers tipped street refuse stood at the edges, by the river and outside the wall. We put one, at most, in some cells by the river front and just outside the City ditch, on open ground beside the road. Their exact sites are not known to us.

**Wells and pumps.** Likely. Stow lists many common wells and says several had lately been fitted with pumps. A well-head with a windlass, or a pump with a trough, stands on open ground beside a street here and there, never two close together. The positions are not historical.

**Conduits.** Sure for each conduit, approximate for each position. Each is a stone conduit house built against a house front beside the door, so it needs no collision: a lead cistern face, three brass cocks over a stone trough, a step, the City's arms (a red cross on white with the sword), and water-bearers' tankards standing by.

- *Fleet Street*, by the end of Shoe Lane. Rebuilt in 1582 with a tower, images and chimes. The tower here has two niche figures and a bell under a lead cap. The real standard stood in the roadway and was larger.
- *Holborn Conduit*, where Snow Hill meets Holborn by Holborn Bridge. Rebuilt in 1577 by William Lamb. Some accounts put it at the top of Snow Hill and others at the foot; the game's Snow Hill meets Holborn at the Holborn Bridge end, and the conduit is there. This should be checked against Stow.
- *Aldgate*, just within the gate. Built 1535.
- *Gracechurch Street*, near the corner of Fenchurch Street. Built 1491. Placed on the nearest generated house, about 10 m from the corner.
- *Dowgate* is not placed: the game's plan has no Dowgate street, and we could not place it with confidence.

## Justice

**Stocks and whipping posts.** Sure that each ward kept stocks and many a cage and a whipping post. Stow mentions the cage and stocks by the Tun on Cornhill. We put stocks at four places near parish churches in the City (St Sepulchre, St Botolph Aldgate, Holborn near St Andrew, and by St Olave Hart Street), two with a whipping post, and one pair in Long Southwark near the Marshalsea. They stand against a house front rather than on open ground, so they need no collision. No pillory is placed, because we could not name a site in these streets with confidence. No cage is drawn here; [grounds.md](grounds.md) has the one at Leadenhall. The whipping post's footing, bands and wrist irons are invented.

## The plague of 1593

- **Shut-up houses.** Sure. A house with a case was shut with its people inside. A red cross about a foot long was set on the door with "Lord have mercy upon us" above it, and the door was locked from outside. In 1593 the crosses were ordered to be painted in oil because the paper ones were taken down. Each marked door here has a painted cross, a printed bill above it ("Lord haue mercy vpon vs.", in the printing of the day) and a hasp, staple and padlock. About one house in 29 is marked overall: fewer on the great streets, more in lanes, outside the walls and in the Borough. The choice is fixed by the lot seed.
- **Rue and wormwood.** Likely. Plague advice recommended bitter herbs; bunches hang at a few doors, and at the window of each shut house.
- **Printed bills.** Sure for the weekly bill of burials, which was printed from the epidemic of 1592–93, and for royal proclamations ("By the Queene."). The bills on posts show a heading and lines of type too small to read; we have not invented figures.
- **No watchman.** Shut-up houses had a watchman at the door day and night. People belong to the shared people system; a watchman is not added here.

## Not done

- A raker's cart beside the laystalls.
- A brewer's sling (the pole and slings for carrying a barrel between two men).
- Cages, the pillory, and the cross and standard in the streets that are not built from the survey.

## Cost

One Frame per cell, built when the cell comes within the near distance and dropped with it. What the planner places in a surveyed street is drawn in the same Frame. A cell has at most 7 meshes (cobble, wood, base, stone, straw, glow and the shared paper sheet). The paper texture and the swinging boards' paintings are made once and shared.
