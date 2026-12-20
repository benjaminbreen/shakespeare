# Shakespeare in Trouble | London, October 1593

## Where to resume

See [the London plan](src/world/README.md) for the current geography and checks, and [the development log](Continuity.md) for earlier builds. Read [the location register](London-sources.md) and [the Rose register](Rose-records.md) before changing historical features. This plan records the design agreed after A Day in Cheapside. It describes future work as well as existing systems. The log distinguishes them.

## The experience

Will tries to make a living and a play in plague-time London. He can follow a rumour, shun a creditor, visit a shop or spend the day drinking. Time and other people's business continue. The pleasure of walking should be overhearing and noticing things that could never have been assembled at a writing desk. Aim for a city where five minutes in one spot can be as absorbing as crossing it.

The first complete journey starts at Cheapside. Follow talk of a poem past Goldsmiths’ Row, the damaged Cross, St Michael le Querne and the Little Conduit. See the cathedral emerge over the roofs. Find John Harrison’s White Greyhound by its sign, look into the dedication of *Venus and Adonis*, overhear an opinion about it, then follow Paul’s Chain downhill to the public stair at Paul’s Wharf. Hire a wherry across the Thames. Walk through Bankside to the second Rose. Preserve a chase, the people involved, their knowledge and any material gathered throughout the journey. This is an imagined day's business. This scene does not establish Will’s location that autumn.

## Scale and travel

St Helen’s is a separate eastern destination reached with J or Travel. The exits to Spital Fields and Cheapside change scenes. For the eventual walk east, check Cornhill and the turn north into Bishopsgate Street against the street plans. Enter the close from the west under the belfry. Preserve the view from the desk to the twin church fronts. Will’s upper chamber currently uses a doorway transfer. The [lodging notes](src/helens/Lodgings.md) explain what is known about the site.

Build a continuous City and Bankside. The game loads short adjacent stretches in advance. Ordinary streets and shop doors have no loading screen. Use the river as a playable link, with an optional abbreviated journey. Explicit illustrated travel with elapsed time and possible encounters can serve the outlying villages, Westminster when distant, Hampton Court, Greenwich and Richmond. Keep the travel menu as a development and accessibility shortcut.

Keep human proportions, doors, key buildings, streets and important architectural groups near actual size. Compress less significant distance between them. Fix the order of junctions, orientation, crossings, slopes and landmark sightlines. Preserve an alternate way around an obstacle. Do not tile the old standalone districts. A place needs a consistent position and persistent identity on every visit.

The eventual targets are 12–18 minutes across the core on foot, 10–15 distinct neighbourhoods, 60–100 individually studied landmarks, about 600–1,200 buildings, 50–100 accessible interiors and thousands of people represented at different levels of detail. These are provisional design goals. Use enjoyable walking time, historical evidence and measured performance to revise them.

## Playtest decision

On 16 December 2026 the player approved the scale between Cheap and St Paul’s and asked for more life along the way. Keep these walking distances. Spend the next detail pass on changing business, people and encounters along the route. Use the Little Conduit, the passage and the discovery of the White Greyhound as comparisons for later districts.

Before the river expansion the player asked for a lighting, movement and physical interaction pass. See the street life entry in [the log](Continuity.md) for the playable result. Review the look and feel of the joined street first. Retain the running and climbing controls while extending the ground to slopes.

## Order of work

1. **Population.** Separate exploratory Character Lab randomization from game casting. Preserve manual edits. Generate households with homes, kinship, employers, apprentices and lodgers. Tie people to places, trades, languages and documented migration where evidence permits. Cast a predominantly English population with a convincing range of complexions, age, stature, health, wear and regional backgrounds. Retain Black Londoners and international residents as individuals. Do not treat the returns of aliens as a complexion census. Check actual opening compositions and assignment of dramatic roles. The original 1593 layout used the three darkest palette entries for 11 of 28 residents and assigned all three possible purse carriers to the darker half by chance.
2. **Continuity.** Give people, events, households, sites and possessions permanent IDs. Separate the world record from rendered meshes. Persist the purse, rumours, relationships, notebook and schedules. Save and restore a session. The chase must survive a change of area. Run full contact physics locally, travel and events more coarsely in the distance. Use local collision queries, stable contact keys, routes between named junctions, and door positions supplied by actual plots.
3. **First connected walk.** Join Cheapside to the north-east churchyard of old St Paul’s. Start with the western junction, bookshops, Paul’s Cross and the exterior of the cathedral. The player should follow a real sign and find something useful for the play. Test entering and leaving shops, doubling back at a run, walking with company, and reloading during a street incident. Ask for feedback on scale, legibility, atmosphere and discovery at this point.
4. **To the river.** Extend the south gate and Paul’s Chain past Carter Lane, Knightrider Street and Thames Street, then the public stair. Introduce elevation-aware ground, collision, stairs and footing. Reveal the water deliberately. Join the two shores in one coordinate system and integrate the existing wherry, bridge backdrop, Crow and Rose. Preserve the February demonstration and explicitly differentiate October conditions.
5. **A city with time.** Test an accelerated day of roughly 45–70 real minutes. Retain manual time and weather for inspection. Bells, markets, shutters, taverns, watchmen, crowd changes, letters, plague news and debts should follow the same calendar. Let missed appointments have consequences. Check the evidence and obtain permission before incorporating any unpublished source.
6. **Expansion.** Connect eastern Cheapside, Cornhill and the Royal Exchange, Eastcheap, Steelyard, inhabited London Bridge, Southwark and the Tower. Extend through Fleet Street, Temple, Blackfriars, Holborn, Newgate, Bridewell, Smithfield, Clerkenwell, Moorgate, Bishopsgate, Spital Fields and Shoreditch with the Theatre and Curtain. Add Paris Garden and the bear garden. Distinguish each by its economy, population, sound, colour and sources of dramatic material. Revisit the existing Stoke Newington and Shacklewell studies as separate journeys.
7. **The writing game.** Expand the street book to collect words, gestures, incidents and texts with provenance. At the garret or tavern, let Will use each for plot, character or dialogue, write by hand and collaborate with acquaintances. An optional inexpensive language model acts as the Muse. Preserve the player's control of every line. Test one rehearsable scene before a whole production. Eventually stage a downloadable play and performance video, with audience interpretation alongside deterministic casting, rehearsal, publicity and financial results. Keep free exploration, stealth, a simple physical combat system and the possibility of missing opening night in view.

## Status of the order of work · 17 December 2026

This section records what exists. The steps above are unchanged.

- **Step 2, continuity.** One versioned save now holds the City walk, St Helen’s, the writing ledger and the clock, with named copies and a file to download. A registry of ids exists and holds the catalogue’s editions; people, households and sites are not yet in it. Coarser simulation in the distance is not started.
- **Step 4, to the river.** The walk from Paul’s Cross to Paul’s Wharf is built on ground that falls, with its named buildings, the stair and the water. Ground height is answered for any point, and Will, the camera and loose objects follow it. Bankside stands in the City’s coordinates across one river, so each shore is seen from the other. A wherry is rowed between Paul’s Wharf and Bankside in plain sight, and the Rose opens inside the game. Twelve invented people walk the hill as a second zone with its own routes, and feet are placed on the slope.
- **Step 5, a city with time.** One clock runs the street and the writing game. A day lasts an hour of play by default and the length is a setting. Manual time and weather remain. Bells mark the evening and the night. Markets, shutters, appointments and the rest do not yet follow the calendar.

Two points in [the route notes](src/south/Route.md) qualify the journey described under “The experience”. In 1593 the name Paul’s Chain belonged only to the stretch above Carter Lane, and the street below it was Paul’s Wharf Hill. The Rose was closed to public performance in October 1593.

## Engine and performance

Retain Three.js, the offline release, the architecture kit, character rigs, gesture format and working labs. Use a shared sky, terrain and river. Partition scenery by short streets and sightlines. Start with 40–70 m cells adjusted to architectural boundaries. Generate local geometry and textures in small budgeted jobs. Use shared materials and local geometry batches, preload neighbours, retain a buffer for reversal, release distant private resources. Keep major silhouettes visible beyond nearby geometry. Static code can stay bundled for offline use while scene data loads progressively.

| Distance | Starting budget |
| --- | --- |
| 0–20 m | Faces, feet, garments, touch, work, stock and detailed interiors |
| 20–60 m | Simplified animation and routes, detailed facades |
| 60–150 m | Reduced roofs and houses, coarse people and street movement |
| Beyond | Towers, roofs, smoke, water and atmospheric perspective |

Measure frame times and loading spikes on real walks, memory after many round trips, active characters, draw calls and triangles. Compare against the original market. Test both desktop browsers, phone controls, first and third person, change of weather, an active pursuit, a stop in a doorway and a sprint back over a boundary. Never count the number of residents as the number of fully rendered bodies.

## Historical and visual direction

- **Landmarks.** Keep measured plans, dimensions, references, uncertainty and reconstruction decisions like the Rose. Separate surviving fabric, dated views, later alterations and visual interpretation. Make statues and signs memorable enough to navigate by. Give each landmark a use in the life of the street.
- **Known properties.** Attach ownership, household, trade, dimensions and dates where recoverable. Start with the [Cheapside gazetteer](https://archives.history.ac.uk/ihrcms/cmh/resources.html), [People in Place](https://archives.history.ac.uk/people-in-place/pip.html) and [1593 returns](https://archives.history.ac.uk/cmh/arpt94.html). Document the difference between a resident and an invented passerby.
- **Infill.** Vary narrow plots, yards, workshops, stables and service buildings by district, wealth and building history. Seed each address separately so changing one shop does not move its neighbours.

Aim for the liveliness of Bruegel, Lucas van Valckenborch, Hoefnagel and Elizabethan manuscripts. Keep the slightly stylized character proportions. Develop painted carving and gilding, patched lime, sagging timber, worn thresholds, puddled ruts, straw and refuse. Use coloured bounce, window light through smoke, river haze, chimney smoke, brewing steam, cloth and weather. Put bells, workshop sounds, hawkers and watermen in space. Prioritize the view from a person's height.

## Western evidence to consult

[Stow, Bread Street ward](https://mapoflondon.uvic.ca/stow_1598_BREA3.htm) describes the shared four-storey Goldsmiths’ Row, ten houses, fourteen shops, painted lead woodmen riding beasts and regilding in 1594. The older finish is an interpretation. [Bennell, pp. 191–192, fig. 3](https://www.lamas.org.uk/wp-content/uploads/2024/09/Vol-40.pdf#page=199) reproduces Treswell's 1585 view. [Howlett's engraving](https://www.londonpicturearchive.org.uk/view-item?i=1671) was made in 1814. [NC State’s evidence audit](https://vpcross.chass.ncsu.edu/churchyard/resources/) identifies archaeological measurements and later images. Check dates carefully. [Lidster, p. 137](https://kclpure.kcl.ac.uk/portal/files/100427638/Amy_Lidster_PhD_Thesis.pdf#page=138) dates Harrison's shop and reproduces Blayney's plan for 1600. Check it against [the 1593 imprint](https://shakespearedocumented.folger.edu/node/114). [Paul’s Chain](https://mapoflondon.uvic.ca/PAUL1.htm) and [Paul’s Wharf](https://mapoflondon.uvic.ca/PAUL2.htm) support the journey south. A private hire to Bankside is plausible. This is not a claim for a scheduled ferry.
