# Bankside and the Borough

Coordinates are in metres. X increases eastward and Z increases inland. The quay is at Z zero. `world/thames.js` places this plan opposite the City. `plan.js` gives the walkable lines to the map and tests. Actual movement uses the walls, doors and objects in the scene. The lines impose no limit on walking.

## The evidence

* [REED, History of the Rose Property](https://ereed.org/collections/rosep/background-property/) locates the Little Rose behind the riverfront. Rose Alley did not run through to Maiden Lane in 1593. Will can cut through the property on either side of the playhouse. Its outline reuses the interpreted excavation plan in `rose/plan.js`, reduced to fit the yard.
* [REED, History of the Properties](https://ereed.org/collections/bghop/properties/) describes the Bear Garden, the Pike Gardens, the raised way along Maid Lane and tenants’ bridges over the drains. [The sewer records](https://ereed.org/records/rosep-ridm96753192/) discuss ditches on both sides of the lane. The game bends the causeway around the ponds and playhouse plots. The exact course, fishponds, crossings and shortcuts through the gardens and Bear yard are invented.
* [MoEML, Maiden Lane](https://mapoflondon.uvic.ca/edition/6.4/MAID7.htm) and [Bridge Without Ward](https://mapoflondon.uvic.ca/edition/6.6/BRID4.htm) inform the relation of the inland road and riverfront to Long Southwark and Tooley Street. The eastern end of Maiden Lane and the approach through the market are particularly compressed. St Saviour’s is the parish church.
* [Historic England, Winchester Palace](https://historicengland.org.uk/listing/the-list/list-entry/1002054) informs the north range, the west gable with its three doors and rose window, the court, the south gate and the idea of an undercroft. The two usable entrances, passage and contents are conjectural.
* The path beside the palace is a shortcut past an orchard. A [heritage study of Stoney Street](https://docs.planning.org.uk/20230905/54/RZYFB6KBID600/cltl2k02ntdfsr6d.pdf#page=7) dates the division of the bishop’s garden and the laying out of the later street to the mid-seventeenth century.

These are relative positions. A shorter riverfront and a much smaller Borough keep destinations within walking distance of The Crow. The inn, yard entrances, stalls, stables, individual plots, building heights and walls at the edge of the game are interpretations. The palings and gates mark the present limits of play.

## Adding a street

Add a line in `plan.js`, a row with its own seed in `plots.js` and any local gates, sheds, drains or crossings in `yards.js`. The plot's origin is the middle of its frontage. A rear passage needs a clear approach on the far side. The door register receives every plot at load time. Distant roofs and nearby joinery share seeds and geometry changes independently of the collision map.

Run `node tests/bankside.mjs` to start a local test server, check each route against the walls and walk through both rear doors. Pass `--views` to capture the buildings in `review/southwark/view.jpg`.
