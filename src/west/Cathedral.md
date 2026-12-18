# Old St Paul’s and Paul’s Cross in October 1593

[cathedral.js](cathedral.js) models the exterior seen from the Cross Churchyard. The origin lies below the crossing tower. +X points north and +Z east. [walk.js](walk.js) places the cathedral, the pulpit and the nearby streets. Lengths below are in metres. The last decimals in construction coordinates keep parts aligned in the game.

## What stood here in 1593

[John Stow, *A Survey of London* (1598), Farringdon Within](https://mapoflondon.uvic.ca/stow_1598_FARR1.htm), under “Pulpit Crosse”, describes a timber preaching station on stone steps under lead, rebuilt by Bishop Thomas Kemp. He records the lightning fire of 4 June 1561, the loss of the spire and the new lead roofs. The tower therefore ends squarely above the roofs. The separate medieval belfry had also gone.

[John Schofield, “Reconstructing St Paul’s Cathedral, 1520–1640”](https://www.academia.edu/79409728/Pauls_Cross_and_the_Culture_of_Persuasion_in_England_1520_1640), pp. 23–35, describes the surviving foundations, fragments and building campaigns. The Romanesque nave, east sides of the transepts rebuilt from 1256 and Gothic choir extension begun in 1269 explain the different rhythms along the north walls. His account underlies the exclusions of the separate belfry, the dismantled north cloister walks and Inigo Jones’s west portico of 1633. The surviving library and other precinct buildings need their own studies.

## Dimensions and reconstruction choices

| Part | Model | Basis and uncertainty |
| --- | --- | --- |
| Long axis | −94 to +84, body width 31.2 | [Arthur Dimock, *The Cathedral Church of Saint Paul* (1900), ch. III, pp. 36–43](https://www.gutenberg.org/files/25266/25266-h/25266-h.htm) estimates slightly over 580 ft, with a 252 ft nave, 104 ft across the transept and 224 ft of choir. The game rounds the whole to 178 m. |
| North and south arms | 88 across the main walls, about 92.8 including paired projecting piers | Dimock gives 293 ft, Schofield p. 25 gives 300 ft or 91.5 m. Our wall positions approximate both accounts. The individual projections are inferred. |
| Ridge heights | Choir 43.57, nave 39.62 | Dimock’s 143 ft and 130 ft, rounded. The lead seams and pitches are interpreted. |
| Crossing tower | 62.2 high, 16.87 square | Schofield p. 28 and note 3 derive 204 ft from Hooke and Hollar. This is considerably lower than Dimock’s 260 ft. The width, louvers, mouldings and parapet are approximate. |
| Choir | Twelve bays on each side, a wider fourth bay from the west | Dimock pp. 39–40 describes geometrical tracery, flying buttresses, niches, pinnacles and crockets. The extra width of the fourth opening and individual window patterns are estimates. |
| East front | Seven lights about 11.28 high below a rose in a square, two aisle windows, four crypt openings | Dimock’s 37 ft window and description of the corner circles. Schofield pp. 30–31 describes Hollar’s east view and two tiers of statue niches. Both tiers are shown empty. The dates of individual losses are unknown. |
| North transept | Four side bays, round portal, simpler wheel and flower ornament | Dimock’s bay count. The façade is conjectural. The square flower adapts a carved stone from the 1150s discussed by Schofield pp. 25–27. Its original location is unknown. |

[NC State’s survey of the evidence, figs. 3–15](https://vpcross.chass.ncsu.edu/churchyard/resources/) identifies the limits of the images. Gipkyn’s early seventeenth-century diptych shortens the building. Hollar’s 1650s views record a north front already changed by Jones. The game uses published descriptions and interpretations of those views. Its tracery, weathering, Caen stone colours, leadwork, glazing and doors are new designs. The small coloured roundels suggest the decorated choir glass recorded in 1609, without identifying specific arms.

## The pulpit and covered seats

- [NC State’s dimensions of the yard](https://vpcross.chass.ncsu.edu/churchyard/view/) put the Cross about 40 ft north of the choir and 150 ft east of the transept. The game uses a centre at (+27.8, +61.3). Its book rest faces west, following NC State’s comparison of three conflicting views. The surrounding game streets compress distances.
- [Penrose’s report of the excavation, *Archaeologia* 47 (1883), pp. 381–392](https://vpcross.chass.ncsu.edu/wp-content/uploads/2012/11/Pauls-Cross-Archaeologia-Article.pdf) is the underlying record. We used the figures reported by NC State and Schofield p. 34. Only part of the octagon survived. Taking 17 and 34 ft as widths across the flats gives a 5.18 m timber station and 10.36 m base. The resulting 11.22 m across the outer corners is close to Schofield’s 11.3 m. This reconciliation is an inference. The nine steps, platform height, panelled rails, roof curve and 8.68 m overall height are estimates.
- [*Memorials of Old London*, vol. I, pp. 120–121](https://www.gutenberg.org/files/28742/28742-h/28742-h.htm) describes Kempe’s arms and the cross on the roof in the diptych. It dates the brick enclosure to **1595**, so the steps stand clear. [W. K. Riland Bedford, *The Blazon of Episcopacy*, London, no. 35](https://upload.wikimedia.org/wikipedia/commons/f/f0/The_blazon_of_episcopacy_%28IA_gri_33125008299022%29.pdf#page=164) gives three gold sheaves on red with a gold border. Four small shields under the eaves repeat the device with the scalloped border simplified.
- NC State places the [Sermon House around 1569](https://vpcross.chass.ncsu.edu/background/) and locates it [against the north choir wall](https://vpcross.chass.ncsu.edu/listen-ambient-sounds/). The game’s 21 m covered gallery, benches, doors, framing and roof are conjectural.

## A voice from that autumn

Adam Hill preached [*The crie of England*](https://www.earlyenglishprintedsermons.org/A03344) at the Cross in September 1593. Entry 273 connects ill-treatment of the poor with plague. A listener could recall this in October. The printed edition (STC 13465, ESTC S115191) dates to 1595. Keep it off the 1593 bookstalls.

## Extending the walk

The default mesh simplifies the far elevations. Calling `cathedral(b, {full: true})` adds their missing detail. `cathedral(b, {south: true})` gives the south elevations their detail and leaves out the south portal, which the porch in `src/south/churchyard.js` covers; the walk shows that copy from the south churchyard and the hill. The collision list covers the full building even in the cheaper view. Before opening the western and southern approaches, review the conjectural west end and add the bishop’s precinct, library, chapter house, cloister and St Gregory’s. The cathedral and Sermon House are currently exterior scenery.
