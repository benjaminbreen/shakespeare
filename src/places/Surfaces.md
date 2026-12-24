# Surfaces: timber, walls, roofs, glass and ground

This note covers the colour and finish of house timber, walls, roofs, window glass, street paving and open ground in every district. It says what each choice rests on and how sure we are. The code is shared: `timber`, `candle` and `muck` in `craft.js` are used by the City's houses (`building.js`), their far versions (`west/skyline.js`), Bankside's lane (`lane.js`), the far bank (`reach.js`), the City's ground (`land.js`) and the plain paving sheets (the `cobble` stock, used on Paul's hill and in courtyards).

## Photographs

Timber, limewash, stone, brick, roof tile, paving and bare earth are photographs of real surfaces, each with its relief, so the light picks out the grain, the joints and the edges. They took the place of swatches painted by the program. Lattice, thatch, shingles and glass are still painted.

- `src/world/photographs.js` loads them. `scripts/surfaces/README.md` lists the sources (all CC0) and says how to make them again.
- Each has the same average colour as the painted swatch it replaced. A house's tint multiplies the picture, so the palettes below did not change, and the far houses, which have the colour without the relief, still match the near ones.
- `photographed` and `layRelief` in `craft.js` say how dark the joints are and how much each surface shines.
- The first frame waits for the pictures. If one fails to come, the surface is one flat colour.
- On a phone they load at half size.
- The grain follows the length of every timber, upright in posts and studs, whether it is built as a box (`grain`) or as a flat strip (`strip`).

## Timber

What the game does. Each house draws its frame colour from one weighted palette:

| | City | Waterside | Country |
|---|---|---|---|
| Weathered grey oak | 41% | 37% | 46% |
| Honey or warm brown | 24% | 17% | 21% |
| Limewashed with the panels | 27% | 24% | 29% |
| Tarred or pitched, near black | 8% | 22% | 4% |

The rich fronts (`fine` in `building.js`: goldsmiths, mercers and about a quarter of City houses) keep the older oiled browns with their ivory mouldings and carving. Goldsmiths' Row (`west/gold.js`) is untouched.

Basis.
- Untreated oak exposed to weather turns silver grey within a few years; freshly worked oak is pale honey brown. This is ordinary timber behaviour and we are confident of it.
- The strong black-and-white look of English timber framing owes much to nineteenth-century restoration and taste, when frames were blackened with tar or paint. Before then many frames were left bare, and some were limewashed over with the infill. We are fairly confident of the general point, less so of the shares, which are our estimate and not drawn from a survey.
- Limewash over frame and panels alike was common on lesser houses. Fairly confident; the share is a guess.
- Tar or pitch on timber was most usual where it met water, on boats, quays and waterside sheds. Its use on house frames in 1590s London is uncertain, so it is kept to a minority and weighted towards the river.
- Red ochre painting of frames is recorded in some sixteenth-century buildings. We have not used it; uncertain how common it was in London.

Age. Panels below the windows are sometimes patched with fresher or older plaster (`timberFloor`); close studs stand a little unevenly; the feet of all walls carry splash and a slight green. These are design choices to show wear, not sourced details. Smoke staining under the eaves already came from the darker upper corners of each plaster panel and was left as it was.

Not done. Will's lodging in St Helen's (`helens/lodging.js`) has its own hand-set dark brown frame and was outside this change. It still reads dark-framed and should be brought onto the shared palette.

## Walls and roofs

What the game does.
- Three houses in four are plain limewash, in a range of chalk whites and creams. The rest carry a colour wash: yellow and buff ochres, a dull red-ochre pink, or a grey lime. The list is `lime` and `washes` in `building.js`. Bankside's own fronts (`lane.js`) use the same range.
- Painted woodwork (doors, shutters, stall boards) is red ochre or brown first, then bare or tarred oak, with a dull green now and then. Bright dyes are kept for the cloth and goods on the stalls.
- Roofs are plain clay peg tile, about 17 cm wide with 9 cm showing, laid in broken courses that sag a little, in orange-red, brown and soot-darkened tones. Old roofs carry broad darker patches, moss in the damp and a yellow-grey lichen (`roofWeather` in `craft.js`).
- Plaster carries rain marks below sills and eaves, splash and a little green at the foot, patches where the daub shows through, and paler patches of newer limewash over repairs (`wallWeather`).
- A flank that stands clear of its neighbours, at a street corner or beside a yard, is framed and glazed like a front. A flank against the next house is left plain. `fronts.js` works this out from the footprints, for every row in every district.
- Brick is laid in English bond: a course of stretchers, then a course of headers. The photograph has the bond, the dark burnt headers and the worn edges in it.

Basis.
- Limewash over lath and daub was the ordinary finish. Confident.
- English bond is the usual bond of Tudor brickwork, and dark overburnt headers are common in it. Confident of both from general knowledge; no source was checked for this change.
- Ochre and red-ochre washes were cheap earth pigments and are recorded on English buildings of the period. How common they were in London streets is uncertain; one house in four is our estimate.
- Blue and green paints needed costly pigments (azurite, verdigris, smalt). An earlier version of the game painted many walls teal and orange; we removed those. Fairly confident that such walls would have been rare.
- Thatch was forbidden in London by the building assize of 1212 and roofs were tiled from then on. Confident. Thatch stays in the villages.
- Moss, lichen and soot on old tile are ordinary weathering. The amounts are a judgement.

## Houses seen far off

A house beyond about 40 m is drawn by `west/skyline.js` as one simple mesh for a whole row. It used to be flat colour. It now samples the same plaster, tile, brick, stone and wood swatches as the near house, with the same wall and roof weathering, and keeps the rails, braces, close studs, barge boards, ridge tiles, shop openings and side windows. The swap between the two as Will walks up is hard to see. A far house costs about 280 triangles, twice what it did.

## Ground out of doors

What the game does.
- The great streets and the lanes inside the wall are cobbled (see Paving below). Suburb lanes narrower than 6 m, Turnmill Street and West Smithfield are earth.
- Earth uses the `ground` stock in `craft.js`: beaten soil with damp hollows that darken and shine in rain, trodden straw and dung, and rough yellowing grass where the sheet is coloured green (fields and the edges of the suburbs).
- Paved ways are laid a little under the house fronts and rounded at corners, so no bare strip shows between the cobbles and a wall.
- On the surveyed streets the open sheet is grass wherever no street or house is within a few paces, and trodden earth near them. Back yards and the open ground inside a block get worn turf from the yards layer (`src/london/notes/yards.md`).
- The ground stock lays its swatch twice, at unrelated sizes and angles, so no repeat shows from a tower or the bridge. Under full grass it lays it once.
- An unpaved lane has two cart ruts, or one worn hollow where it is too narrow for a cart. Water stands in the lowest places, with a dark wet shore. Close by there are flints, straw stalks and the prints of heels and hoofs. The layout of all of these is invented.
- The stones of a paved way sink into the earth at its edge.
- Straw, flints and prints are worked out only on bare earth and only near the camera. They were a large part of the cost of a field.

Basis.
- Statutes of the 1530s and 1540s ordered the main streets of the suburbs paved at the cost of the householders. Lesser lanes outside the wall stayed gravel or mud. Fairly confident of the general picture; which of our lanes were paved in 1593 is a judgement from their width.
- West Smithfield was paved in 1614-15. Before that it was a trampled field, notorious for mire. Confident.

## Glass

Each house keeps one pattern of leadwork at every viewing distance. `glazing.js` draws diamonds, two sizes of rectangular panes, hexagons, clipped corners and diamonds with small roundels above the transom. The mix of patterns and the distribution of ornament are artistic choices. Plainer houses keep to diamonds and rectangles. Some also have a lattice of laths in place of glass.

By day each pane catches a little of the sky. At night the same rooms glow at the same strength in near and distant views. Both use `candle` in `craft.js`. The six designs share a texture so changing the pattern between houses adds no draw calls.

Basis.
- Domestic window glass of the period was mostly small quarries set in lead, often diamond-shaped, and pale green or grey in tint from impurities in the batch. Confident.
- Coloured glass in houses was mostly heraldic panels in the windows of the rich. The teal and orange panes the game had before read as church glass and were wrong for ordinary houses. Confident.
- Glass was still costly enough in the 1590s that many poorer houses, back rooms and upper chambers had shutters, wooden lattices or oiled cloth or paper instead. Fairly confident in the general point. The shares used (about a fifth of City houses counted as poorer, and among those a third to a half of lights left bare; more on the City's edge and in the country; plain houses in Bankside's lane) are our estimate.
- Candle and rush light was dim. A street at night would have shown few and faint lit windows. The game keeps more and warmer windows than strict realism suggests so the streets stay inviting.

The game omits oiled cloth and paper windows. The transparent ground-floor windows at the Paul's Head and Greyhound still use `quarries.js`.

## Paving

What the game does. One street surface for all districts:
- Stones in a narrow range of dun greys and browns (Kentish ragstone, flint and river pebble in tone), irregular worn stones about 10 to 15 cm across rather than squared setts.
- Silt fills the joints everywhere and spreads over whole stones in broad patches, so the street is never spotless even when dry.
- More dirt, darker and wetter, gathers at the feet of walls, round stalls and trees (the plan's blue in `land.js`), along Bankside's quay where carts stand, and in the kennels. Straw and dung show where the dirt is heaviest.
- How well a way is kept differs from street to street. The great streets are soundly paved. In the lanes the stones have sunk in patches and gravel, mud, small pebbles and straw lie over them (`gravel` and `sunken` in `craft.js`). `neglect` in `london/city.js` sets this for the surveyed streets by width, with some variation by name, and makes the lanes near the river worse. `kept` in `south/ward.js` sets it for the lanes of Bread Street Ward, and the stone figure in `world/streets.js` for the rest. On Bankside the quay is paved, the stones give out up the lanes, and the road by the Rose is gravel and mud.
- A kennel (gutter) runs down the middle of Bankside's lane, of Cheapside into the Poultry, of the lanes behind Cheapside's rows and of the surveyed streets. It is a lower, darker strip of smaller stones; in rain water runs in it.
- In rain the ground darkens, puddles form in the ruts, joints and hollows, and wet stone shines, as before.

Basis.
- Elizabethan London streets were paved, where paved at all, with pebbles, cobbles and rag, laid by householders responsible for the stretch before their doors. Squared granite setts belong to the nineteenth century. Fairly confident.
- Streets carried a central kennel in narrow streets; wide streets may have had channels on each side instead. We are not sure which Cheapside had. We drew one central kennel, interrupted by the Little Conduit, because that was the common London arrangement. Uncertain for Cheapside.
- Mud, dung, straw and refuse in the streets are well attested by the scavengers' and rakers' duties and repeated orders to clean the streets. Confident in the general point; the amounts drawn are a judgement.
- Which lanes were the badly kept ones is a guess. No source for the state of particular streets in 1593 was consulted. That minor lanes were worse than the market streets is an ordinary inference from paving being left to each householder.

Not done. The plain paving sheets (Paul's hill, Paul's Wharf, courtyards) have no kennel and no wall-foot dirt, because they carry no street plan. The Light setting for graphics has no mirrored reflections. Puddles there take a plain colour from the sky, darkened as if houses stood round them.
