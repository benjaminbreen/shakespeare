# Surfaces: timber, glass and paving

This note covers the colour and finish of house timber, window glass and street paving in every district. It says what each choice rests on and how sure we are. The code is shared: `timber`, `candle` and `muck` in `craft.js` are used by the City's houses (`building.js`), their far versions (`west/skyline.js`), Bankside's lane (`lane.js`), the far bank (`reach.js`), the City's ground (`land.js`) and the plain paving sheets (the `cobble` stock, used on Paul's hill and in courtyards).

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
- Stones in a narrow range of dun greys and browns (Kentish ragstone, flint and river pebble in tone), rounded cobbles about 14 by 20 cm rather than squared setts.
- Silt fills the joints everywhere and spreads over whole stones in broad patches, so the street is never spotless even when dry.
- More dirt, darker and wetter, gathers at the feet of walls, round stalls and trees (the plan's blue in `land.js`), along Bankside's quay where carts stand, and in the kennels. Straw and dung show where the dirt is heaviest.
- A kennel (gutter) runs down the middle of Bankside's lane, of Cheapside into the Poultry, and of the lanes behind Cheapside's rows. It is a lower, darker strip of smaller stones; in rain water runs in it.
- In rain the ground darkens, puddles form in the ruts, joints and hollows, and wet stone shines, as before.

Basis.
- Elizabethan London streets were paved, where paved at all, with pebbles, cobbles and rag, laid by householders responsible for the stretch before their doors. Squared granite setts belong to the nineteenth century. Fairly confident.
- Streets carried a central kennel in narrow streets; wide streets may have had channels on each side instead. We are not sure which Cheapside had. We drew one central kennel, interrupted by the Little Conduit, because that was the common London arrangement. Uncertain for Cheapside.
- Mud, dung, straw and refuse in the streets are well attested by the scavengers' and rakers' duties and repeated orders to clean the streets. Confident in the general point; the amounts drawn are a judgement.

Not done. The plain paving sheets (Paul's hill, Paul's Wharf, courtyards) have no kennel and no wall-foot dirt, because they carry no street plan. The reflections on wet paving (`finish.js`) only work at the City's street height, so Paul's Wharf in rain shows sheen but not mirrored reflections; that is unchanged.
