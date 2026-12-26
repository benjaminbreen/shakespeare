# London in 1593

John Norden’s [map of London, 1593](https://commons.wikimedia.org/wiki/File:Maps_Of_Old_London_Norden_London.jpg) gives a contemporary view of the settlement, the river crossings and the major roads. The public domain reproduction comes from G. E. Mitton’s *Maps of Old London* (1908). At that scale a block of houses can stand for a whole street. The game reconstructs the spacing of buildings and the widths of roads and passages.

## Street data and attribution

The street data in [traces.js](traces.js) are a selection adapted and reprojected from **The Map of Early Modern London Project**, *The Map of Early Modern London*, ed. Janelle Jenstad, University of Victoria, edition 7.0, 5 May 2022, SVN revision 20565. The source data and the adapted street data are licensed under [Creative Commons Attribution-ShareAlike 4.0 International](https://creativecommons.org/licenses/by-sa/4.0/). Keep this attribution, the licence and a record of changes with copies of the data.

The two files on [MoEML’s data page](https://mapoflondon.uvic.ca/download_data.htm) serve different purposes.

- [JSON Agas](https://mapoflondon.uvic.ca/js/agasLocations.json) gives the paths of streets in the coordinates of the woodcut. The source set includes 329 entries marked as streets with line geometry.
- [JSON Locations](https://mapoflondon.uvic.ca/js/moeml_locations_geo.json) is *The Map of Early Modern London Gazetteer* (`moeml_gazetteer_20565`). It supplies longitude and latitude for a subset of places. Both files use the same place identifiers.

[MoEML’s account of the Agas map](https://mapoflondon.uvic.ca/map.htm) dates the original woodcut to about 1561. The surviving edition printed in 1633 includes changes such as the Royal Exchange. The game uses MoEML’s vector data. The London Metropolitan Archives scan has separate reproduction restrictions and is excluded. A gazetteer entry can refer to several periods. A reference to John Stow’s 1598 *Survey* gives evidence for a place near the game’s date, with some uncertainty about its exact name or extent in 1593.

## Projection

The first step places the gazetteer coordinates on a local plane centred near Cheapside. The intermediate coordinates are in metres, before compression to game scale.

```
north = (latitude  - 51.514) × 111260
east  = (longitude +  0.094) ×  69420
```

The bird’s-eye view varies in scale across the woodcut. We matched 207 sites by identifier, using the centre of each bounding box for features covering an area. We added both ends of 17 streets, including Cheapside and Cornhill, and three estimated controls at Aldgate and the two ends of London Bridge. A thin-plate spline fitted to these 244 controls maps the woodcut coordinates to the local plane. Four rounds of fitting reduced the influence of points with discrepancies over 55 metres.

The median discrepancy at the controls was about 21 metres. One in ten differed by more than 53 metres. These figures describe the fit to its own inputs. Errors can be larger between controls and at the edges of the map. The projected paths provide evidence for bends and relative positions. Joining streets, fitting them to the playable riverbanks and leaving room for the player introduce further changes.

## The City and its suburbs

The [112 adapted lines](traces.js) retain the MoEML identifiers. Each line is a selection from a named street. Several streets have the same name, and some lines describe only part of a street. We simplified the bends, compressed distances and adjusted junctions. The [City plan](plan.js) adds connecting lanes by hand. Four lanes north of Cheap pass through openings in the existing rows. The Royal Exchange occupies a shortened block between Cornhill and Threadneedle Street. St Paul’s, the bridge and the shops in Cheap retain their earlier game positions.

[Stow on the City bridges](https://mapoflondon.uvic.ca/stow_1598_bridges.htm) helps place the Fleet crossings. The game keeps the Fleet open to the Thames and carries the roads over it. The levels and widths of the water, the street grades, the line of the wall, its gaps and the dimensions of the gates are estimates. [Stow on Tower Ward](https://mapoflondon.uvic.ca/stow_1598_TOWE4.htm) describes the streets between the river and Fenchurch Street. The [building register](Buildings.md) records the evidence for the Tower precinct and other landmarks.

The outside route from Aldgate follows Houndsditch towards Bishopsgate. [Stow on Portsoken](https://mapoflondon.uvic.ca/stow_1598_PORT1.htm) describes the neighbourhood. We have given the road a short passage through garden fences to join the existing street outside Bishopsgate. Its precise course, field paths, the arrangement of the orchards and most plots and facades are inferred. The [northern road](../world/README.md) still shortens the distances to Shacklewell and Stoke Newington considerably. The western edge reaches the Strand. Westminster is outside this reconstruction.

## Southwark

The [Borough plan](borough.js) continues the streets in [Bankside](../bankside/README.md). Norden shows a church tower on the river side of the road leading east from London Bridge. The key identifies Battle Bridge as 21 and Bermondsey Street as 22. [MoEML’s account of Bridge Without Ward](https://mapoflondon.uvic.ca/BRID4.htm) explains why the street marked as Kent Street on the Agas map is Bermondsey Street here.

[John Stow’s 1598 account of Southwark](https://mapoflondon.uvic.ca/stow_1598_BRID4.htm) gives the circuit beyond the edge of Norden’s engraving. Pages 329–330 describe the roads. Pages 335–339 place Suffolk Lane opposite St George’s, with gaols and inn yards along the east side of Long Southwark. The route back to the bridge passes the Tabard, the George and the Hart in that order. Stow also places Bridge House east of St Olave’s and the entrance to the Maze opposite the gardens of the former Battle property. The parish church of St Mary Magdalen still stood beside the site of Bermondsey Abbey.

St Olave’s Street continues the game’s Tooley Street. Long Southwark follows the route now called Borough High Street. The bends in the southern roads take account of the gazetteer lines for [Bermondsey Street](https://mapoflondon.uvic.ca/BERM1.htm) and [Long Lane](https://mapoflondon.uvic.ca/LONG20.htm). The game shortens the approach to Bermondsey and keeps the older bridge head and stable yard in place. Individual alleys, shortcuts through gardens, yard dimensions and building designs are interpretations. The three inn halls represent separate properties, with their order also attested by the [Archaeology South-East survey of the George](https://nationaltrusthbsmr.esdm.co.uk/LLWS/LLFiles/188766/original_188766.pdf#page=16).

## Notes by subject

Each note says what the game draws, what it rests on and how sure we are.

- [What stood in the street](notes/street-furniture.md): kennels, posts, signs, lanterns, conduits, stocks and the marks of the plague.
- [What stands and lies about](../clutter/notes/clutter.md): the things at the walls, middens, puddles and litter, by rich, poor and country places.
- [The City's river front](notes/waterfront.md): revetments, stairs, docks, cranes, quay goods and warehouses.
- [Craft on the river](notes/river-craft.md): wherries, barges, lighters, the Pool and the swans.
- [Walls, pales, hedges and yards](notes/yards.md): what closes the street line where no house stands, and what lies behind the houses.
- [Markets, churchyards, inn yards and the fields](notes/grounds.md): the special grounds, where each stands and what it rests on.
- [People of the streets](notes/townsfolk.md): trades by street, the day's round, and how people deal with each other.
- [Animals of the streets](notes/animals.md): traffic, droves, Smithfield, dogs, cats and yard stock.
- [Loose things and games](notes/loose-things.md): casks and loads that roll, football, bowls, skittles and what a Londoner could knock over.
- [London Bridge](../bridge/README.md): arches, starlings, houses, Nonsuch House, the drawbridge and the waterworks.
- [Buildings](Buildings.md): the named buildings, the houses on the surveyed streets, Smithfield, kites and ravens.
- [Surfaces](../places/Surfaces.md): timber, walls, roofs, glass, paving and open ground.
