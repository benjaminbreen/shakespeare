# Back premises

[outbuildings.js](../outbuildings.js) builds what stood against and behind the surveyed houses on both banks. It is a layer of [layers.js](../layers.js), made before [yards.js](../yards.js).

## Why

Every surveyed house used to be a single gabled box with a blank back wall, and the rows behind the streets read as boxes set down on a table. London houses of the 1590s were seldom like that. A shop and hall on the street usually had a narrower range behind for the kitchen, a lean-to for the buttery or the wash-house, a stair or a gallery against the back, and across the yard further buildings: a detached kitchen, a stable, a warehouse, a workshop, or small houses let to tenants.

## Sources

- Ralph Treswell's surveys of London properties for Christ's Hospital and the Clothworkers' Company, most of them drawn between 1607 and 1614, edited by John Schofield as *The London Surveys of Ralph Treswell* (London Topographical Society, 1987). They are ground plans with the rooms named, and they are the standard evidence for what lay behind a London house: kitchens, butteries, galleries, stairs, privies, yards, stables and warehouses, and alleys of small tenements.
- John Stow, *A Survey of London* (1598). Stow describes the suburbs filling with small houses, alleys and sheds, and the gardens outside the wall built over with summer houses, "some of them like Midsummer pageants, with towers, turrets, and chimney tops".
- The proclamation of 1580 and the Act of 1593 against new building and the dividing of houses within three miles of the City, which are evidence that landlords were crowding tenements into yards and alleys.
- The City's long-standing rule against new thatched roofs. Thatch is used here only outside the wall and on the Bankside.

## What is built

The layer plans everything from the survey alone when the quarter is made, so what it reports as solid is the same from the start. For each house it measures the free ground behind the back wall, keeping clear of streets, the open grounds and spots of the other layers, and other houses.

Against the back wall, at most one of:

- a rear range: a lower kitchen or parlour range running back from the house, one storey with a garret or two storeys for a better house, flush with one party wall so that a passage runs down the other side. Most have a stack outside the far gable for the kitchen hearth; a short one may have a lean-to roof against the house. Doors and windows face the passage.
- a gallery at first-floor height on posts, with a boarded or railed front and a pent roof, often with a stair turret at the other end of the back wall.
- an outshut: a lean-to buttery, wash-house or shed under one slope of tile or board.

In the yard, one building in the City and up to two in the suburbs:

- a detached kitchen with a big stack, for houses of some wealth;
- a brewhouse with a louvre in the ridge and a stack, in the brewing streets by the Tower and in Southwark;
- a stable with a loft door, and a cart hovel open along one side, behind bigger houses and in the carriers' streets (Holborn, Aldersgate Street, Aldgate Street, Long Southwark, Kent Street and others);
- workshops by trade: a forge with a brick hearth, hood and stack; a cooper's or joiner's open shed with casks or seasoning timber; a dyer's vats and copper; a tanner's pits and drying rail; a tallow chandler's brick melting house with a tall stack;
- in the suburbs and on the Bankside: weatherboarded or daubed barns and cow-houses, many thatched; sties; a dovecote behind a house of standing; a summer house with a turret and vane in the gardens north of the wall and in Southwark's gardens;
- a row of three to five small houses of one room up and one down under one roof, each with its own door and window, where there is ground of the right shape.

Each building's walls are plaster on a timber frame, brick nogging, brick, a brick ground floor under a framed upper storey, weatherboard (grey, brown or tarred, more often tarred by the water) or wattle and daub. A range joined to a house takes that house's limewash, timber and tile colours from `design()` in [building.js](../../places/building.js), without changing anything the house itself draws. Poorer premises sag at the ridge, lean at one end, carry patches of newer or older tiles or straw, and now and then a raking shore against a wall.

## What is interpretive

- Which house has what is generated from the plot's seed, its size, the wealth `design()` gives it, and whether it stands inside the wall, in the suburbs or on the Bankside. None of it is surveyed.
- The trades given to streets are reasonable guesses, not records: smiths and farriers where horses came in (Smithfield, Cow Lane, Holborn, the Southwark roads); coopers along Thames Street and the quays; brewers by St Katharine's, East Smithfield and on the Southwark waterfront; dyers on Thames Street and by the Fleet; tanners in Bermondsey and by Turnmill Brook; tallow chandlers near the Newgate and Eastcheap shambles.
- Sizes and proportions follow Treswell's plans in a general way. The heights of back ranges, galleries and turrets are judged.

## Solid things and the other layers

Every building is solid. A gallery stops Will only at its posts. A stack built outside an end wall is solid too. The yards layer places no privy, wood stack or tree where an outbuilding stands, and the layers made later (loose things, animals, townsfolk) see the outbuildings through `context.solid` while they plan. `tests/world/outbuildings.mjs` checks both banks: none stands in a street, on an open ground or inside a house or another outbuilding, and Will is stopped at three of them.

## Cost

Buildings are made a 64 m square at a time as Will comes within about 96 m, a few a frame, and dropped beyond 128 m. All squares share six meshes, one for each material: plaster, brick, tiles, thatch, boards, and the framing, doors and windows, which cast no shadow ([slab.js](../slab.js)). The materials are the shared stocks, so no new shader is built while walking. Framing, doors and windows are flat strips on the walls rather than boxes.
