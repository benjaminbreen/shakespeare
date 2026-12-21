# The City's river front, Temple to St Katharine's

This note covers the north bank of the Thames as the game draws it: the river wall, the foreshore, the public stairs, the quays from Broken Wharf to Tower Dock, and the small things along them. It says what each rests on and how sure we are.

Code: `src/south/riverwall.js` (frontages, foreshore, ladders, privies, washing stage, net poles), `src/south/waterside.js` (`wharf`, `flight`, the stairs), `src/bridge/city.js` (`waterfront`: warehouses, cranes, goods, the Steelyard and St Magnus), `src/bankside/strand.js` (the timber jetties, both banks).

The walking edge (`wharfEdge`), the coping line, the stairs Will climbs and all collision are where they were. Everything new on the bank is drawn outboard of the edge or below it. The quay goods have collision and keep the line x = −256.6 clear, which `tests/bridge.mjs` walks.

## The river wall

What the game does. The old wall was one pale ashlar face 1.6 km long. It is now a run of frontages 5–14 m long, seeded by position. By length about half are oak post-and-plank, three tenths Kentish ragstone rubble and the rest ashlar (or brick with stone dressings on the Strand). Each stands a few centimetres to 0.75 m out from the old line and its top varies by about 10 cm. Timber fronts have posts at 1.1–1.7 m, planks behind them, walings, land-tie ends with keys, some raking braces down to the foreshore, a capping plank, and a green-black foot; about a quarter are tarred. Rag fronts are battered, with rough coping slabs, weed at the foot, rubbing posts, the odd brick repair and drain mouth. Ashlar has an offset course and a moulded coping.

Which reach gets which mix is set in `zones` in `riverwall.js`: mostly timber at Broken Wharf, the Vintry, Somers Quay, Wool Quay and St Katharine's; rag at Scrope's Inn, Huntington House, the Steelyard and St Magnus; ashlar at the Queenhithe head, Dowgate, the bridge foot, Billingsgate and the Tower Wharf.

Basis.
- Excavations along the City waterfront (Trig Lane, Swan Lane, Billingsgate, the Custom House site, Seal House) found successive timber revetments of posts and planks, front- and back-braced, pushed out into the river property by property, and in places replaced by stone walls from the fourteenth and fifteenth centuries (for Trig Lane, a stone river wall of about 1440). See Milne and Milne, *Medieval Waterfront Development at Trig Lane* (1982), and Milne, *Timber Building Techniques in London c. 900–1400* (1992). Confident of the general picture: a patchwork, owner by owner, at slightly different lines.
- The mix by 1593 is our estimate. Excavation dates most of what it found before 1500; how much timber survived to the 1590s is not known. We kept timber as the largest share on the advice of the brief and the evidence that renewal in timber continued.
- Ashlar at the Tower Wharf, the bridge foot and dock mouths is a judgement. The Tower Wharf was rebuilt in stone in the fourteenth century; fairly confident there. The others are plausible, not attested.
- Exact frontages, owners and widths are invented. Positions follow the game's own plan, not a survey.

## The foreshore

A strip of gravel and mud 1–4 m wide at the wall's foot, narrowing to nothing at each stair, the bridge and Baynard's Castle so boats keep their water. On it: flints and pebbles, oyster shells, sherds of red earthenware and some green-glazed (Surrey-Hampshire border ware, common in London at this date), bone, lines of old revetment stumps, a few mooring chains, puddles, weed by the wall, and here and there a worn-out boat.

Basis. Foreshore finds along the City bank are rich in exactly these things; old revetment stumps are still exposed at low water. Confident in kind; the amounts are a design choice. The game has no tide, so this is a narrow low-water strip at all hours, as on the south bank. It is drawn only, not walkable or swimmable as ground; a swimmer passes through it.

## The stairs

- Paul's Wharf: the common stair in stone, worn hollow and green below, as before (Stow).
- Queenhithe, Billingsgate: stone, the same build.
- Old Swan stairs and Temple Stairs: an oak stair on raking bearers with a hand rail, and the landing as a timber stage on piles with tall mooring posts. The Temple's landing was known as the Temple Bridge, a timber landing stage. Fairly confident for the Temple; the Old Swan's form is not recorded and timber is a guess.
- Blackfriars Stairs and Tower Stairs: stone, with a water gate across the head of the stair. A gate at Blackfriars is invented. At the Tower a royal stair and gate existed; its form here is simplified.

The steps, landings, side walls and their collision keep their old positions; only their dress changed.

## Docks and inlets

Each was an inlet cut back into the bank. The game's ground is solid at the edge, and the brief forbids changing it, so none is cut.
- Queenhithe: marked by the two timber arms already in `world/strand.js` and an ashlar head wall between them.
- Dowgate: an arched outfall in an ashlar front at z ≈ −69 for the Walbrook, which by this date ran mostly in culvert. Fairly confident of the outfall; the arch is our design.
- Billingsgate and Tower Dock: stone returns standing out about 1.1 m either side of the mouth, with fender posts. These are markers, not a reconstruction.
- The Fleet mouth: an arch across the mouth in ashlar, for the bridge near Bridewell, so there is no plain wall across the river's mouth. The game's Fleet is a strip of water at street level (`london/city.js`); it does not meet the river water. Uncertain; a stopgap.
- Puddle Dock is not marked. It lay between Blackfriars and Baynard's Castle, and the game puts Blackfriars Stairs (z −318) right against the castle's corner tower (z −312), leaving no room. Marking it elsewhere would put it in the wrong order.

## The quays and their goods

All on the quay strip between the edge and the warehouses, within 3 m of the edge.
- Broken Wharf (z −162 to −141, not walkable): billets in stacks, faggots, a post crane. Follows the brief and the game's woodmongers on Paul's Wharf Hill; we have not checked Stow for wood wharves here. Medium.
- Queenhithe: sacks of meal and malt, two corn measures with a strike, salt in sacks, a post crane. Stow gives Queenhithe as the chief landing for corn and salt above the bridge. Fairly confident of the goods; the crane is a guess.
- The Three Cranes in the Vintry: three timber cranes (two post-and-jib, one treadwheel house) with tuns, pipes and hogsheads. Stow: "three Cranes of timber placed on the Vintrie wharfe by the Thames side, to crane vp wines there". Confident there were three; their forms are interpretation.
- The Steelyard: a treadwheel crane house, tarred; wax in round cakes, flax and hemp bales, pitch and tar barrels, stockfish bundles, wainscot boards, iron bars, Rhenish wine casks. Stow lists the Hanse merchants' goods as grain, cables, ropes, masts, pitch, tar, flax, hemp, linen, wainscots, wax and steel. Fairly confident. The Steelyard crane is shown in Hollar (1647); its form in 1593 is not known. Rhenish wine at the Steelyard rests on later sources.
- Fish Wharf by Fishmongers' Hall, above the bridge: creels of fish and a tub. Medium.
- Billingsgate: fish and oyster baskets, salt, sea-coal by the sack, a post crane. Stow names fish, salt, grain and fruit among its goods, and sea-coal was landed below the bridge. Fairly confident.
- The Custom House quay: a treadwheel crane, wool in sarplers, cloth in corded bales and a great beam for weighing. The Custom House stood on Wool Quay, where wool had long been weighed. Fairly confident of the place and trade; the beam's form is our design.
- Tower Dock: a post crane and timber baulks. Medium.
- Mooring posts along the quays.

Cranes. A treadwheel crane is drawn as a boarded house with a gabled roof, the wheel inside (open on the quay side so it can be seen), and a jib out from the river gable. A simple crane is a braced post with a jib, strut and windlass. Both kinds were in use at medieval and Tudor ports; we have not matched these to a particular London view. Fairly confident of the types; proportions are estimates. The treadwheel houses stand a little out over the water so the quay walk stays clear.

## Warehouses

The flat-roofed brick sheds behind the quays at Queenhithe, the Vintry, Fishmongers' and below St Magnus are replaced by warehouse bays 4.5–6.5 m wide, each gabled to the river: brick, ragstone or tarred boarding below, a jettied upper floor framed and plastered or boarded above, a loading door in the gable and a hoist beam with a pulley and rope; a few have a sack on the rope. Plain clay tile roofs. Same footprint and collision as before. Lucams (dormer hoists) are later and are not used. Weatherboarding on waterside stores is plausible for the period but not well documented in London; medium confidence.

## Privies, ladders and the rest

- Privies: one corbelled from the upper floor of Huntington House's river range over the coping, and three common ones on posts over the water reached by a plank (the Vintry, below Billingsgate, near St Katharine's), with a stain on the wall below. Treswell's surveys (1585–1612) record privies in waterside houses, and medieval London had public latrines over the Thames. The particular sites are invented. Medium.
- Ladders down the revetment at intervals. Ordinary; confident in kind.
- A washing stage below St Magnus with a bucking tub, a basket of linen and a beetle. Conjecture; we have no source for one at this spot.
- Net poles with nets drying on the foreshore at St Katharine's. Fishermen and watermen lived below the Tower; the poles are plausible, not attested here. Low to medium.

## Other changes

- St Magnus had a slate roof; it now has lead. Slate roofs do not belong in 1593 London.
- The timber jetties of `bankside/strand.js` were bright new honey colour; they are now weathered grey-brown, on both banks.

## Left rough

- The Steelyard hall's ridge has small pale pieces standing above it (from the shared `hall` roof); not touched.
- Rag fronts use the cobble texture on a vertical face. It reads as rubble at a distance and a little too regular close to.
- No figures work the cranes or the stairs; people belong to the shared people system.
- Litter on the foreshore is too small to read from midstream.
