# London Bridge and the river streets

The river spans 97.9 metres in the bridge builder’s local frame. The [London projection](../world/geography.js) varies the width and bearing of the two shores. Ten arches carry a continuous street
from Southwark to New Fish Street. The game shortens the bridge, straightens
several lanes and groups many smaller plots into one. The frontages on the
span are scenery. On land the shops use the City's door and interior system.

## Evidence for the layout

John Stow’s 1598 survey postdates the game by five years. His account of
[the bridge towers](https://mapoflondon.uvic.ca/stow_1598_towers.htm)
distinguishes the tower rebuilt in timber in 1577–79 from the gate at
Southwark. The two passages in the game follow this distinction. The
dimensions, turrets, shops and colours are interpretations.

[Bridge Ward Within](https://mapoflondon.uvic.ca/stow_1598_BRID3.htm)
places St Magnus east of the approach and describes the fish trade and the
common stair at the Old Swan. [Dowgate Ward](https://mapoflondon.uvic.ca/stow_1598_DOWN1.htm)
places the Steelyard east of Dowgate and Cosin Lane. The game uses a
warehouse and crane for part of the complex. [Bread Street Hill](https://mapoflondon.uvic.ca/BREA2.htm)
joins Old Fish Street to Thames Street. The continuous public quay,
additional stairs at Queenhithe and positions of individual shops are
gameplay choices.

[New Fish Street](https://mapoflondon.uvic.ca/NEWF1.htm) met
[Eastcheap](https://mapoflondon.uvic.ca/EAST2.htm) by the market.
[Gracechurch Street](https://mapoflondon.uvic.ca/GRAC1.htm) continued north
to Cornhill. The game inherited two different scales for the wharf and
Cheapside. The sharp eastward bend through the market yards is invented
to join them. The streets at the far end follow the connection between
[Lombard Street](https://mapoflondon.uvic.ca/LOMB1.htm), Gracechurch and
[the Stocks by Walbrook](https://mapoflondon.uvic.ca/stow_1598_WALB2.htm).
The market stalls and the individual households are fictional.

Below the bridge the river bends towards a distant silhouette of the Tower.
[Historic Royal Palaces](https://www.hrp.org.uk/blog/imagining-anne-boleyns-coronation-in-1533/)
dates the four lead cupolas on the White Tower to Henry VIII’s works in
1532–33. The walls, shoreline, shipping and scale here are illustrative.
The Tower is outside the playable stretch.

## Extending the crossing

Use City coordinates throughout the plan. The bridge group translates and
turns once into the Bankside scene. The street and its camera use the same
heights. A swimmer at the same map point uses the underside of the arch and
the footprint of the timber around its piers. Add new streets to the plan,
then set their frontages in city.js. Keep the mouths of intersecting lanes
clear of the corner plots.

The active town changes at midstream. Both banks stay in the same
coordinate frame. The handoff in `game/travel.js` carries motion, feet,
camera direction and held props. `world/riverways.js` distinguishes a
swimmer under a span from a pedestrian on the street above. The tide at
the two ends of the playable reach is a boundary effect. Boat hulls have
elliptical collision shapes.

The north-bank road rectangles also supply the map and paving.
`south/walk.js` cuts only the footprints each strip of ground intersects.
A new route above the slope also needs a mark on the flat City paving.
For rows with a new way through, omit the relevant lot by index to
preserve the neighbouring addresses and their saved state.

Run `node tests/bankside.mjs` for the connected ground, both yard doors
and the passage under the palace. Run `node tests/swimming.mjs` for an
uninterrupted round trip by water and a swim through an arch.
Run `node tests/world/bridge.mjs` to check the geometry.
Run `node tests/bridge.mjs --views` for the street and door checks, a crossing
with movement controls, and screenshots in `review/bridge`.

## The bridge as it stood about 1593 · 20 December 2026

`span.js` now draws the bridge from the evidence below. Collision follows
the drawing: `plan.js` holds the starling outline, the pointed intrados and
the timber footings in the stream, and `waterOpen` and `bridgeCeiling` read
them. The deck height, the street, the gates' extents and the shop rows are
unchanged.

The main sources are John Norden's engraved view of the bridge from the
west (drawn 1597), Wyngaerde's panorama (about 1544) and the Agas woodcut
for form, Visscher (1616) as a later check, Stow's *Survey* (1598) and
Hentzner's account of 1598. Gordon Home's *Old London Bridge* (1931) and
Patricia Pierce's *Old London Bridge* (2001) summarise the building
history. Where these are silent the plainer choice was taken.

| What | Basis | How sure |
| --- | --- | --- |
| Pointed (two-centred) arches on broad piers with cutwaters both ends | All views; the arches were medieval and pointed | Confident |
| Boat-shaped starlings of close piles, planked over, filled with chalk and rubble, much wider than the piers | Views and descriptions of the starlings and of "shooting the bridge" | Confident of the form; the width here is chosen to leave the swim and boat routes open |
| Ten openings, not twenty | The real bridge had nineteen arches and a drawbridge. The game's river is 97.9 m, not about 270 m, and the tests need the middle of each of the ten bays open to a swimmer for the length of the starlings. A pier in the middle of each bay would block that; an off-centre one leaves openings about a metre wide. So the ten bays stay, made narrower by the larger piers and starlings | Compression, stated |
| Houses of three or four storeys, backs jettied over the river on raking struts, gabled to the water, some with two gables or a lean-to, privies boarded out on brackets, some stacks | Norden's view shows the crowded, broken skyline, the overhangs and the struts; privies discharging into the river are described in the modern histories | Confident of the general form; every individual house is invented |
| Three rooms built across the roadway (hautpas), underside 3.45 m above the deck | Recorded on the bridge in the sixteenth century; positions invented | Fairly confident they existed; number and places are a choice |
| Open gaps with parapets where the river shows | Several gaps are shown in Norden and Visscher; the places follow the existing street plan | Fairly confident |
| Mercers and haberdashers in the shops | The commonest tenants by this date in the modern histories; the shop fronts come from the shared house builder, which has mercers' fittings but no haberdashers' | Fairly confident |
| Nonsuch House on the site of the Drawbridge Gate: four storeys of timber, bands of windows, carved and painted panels, four corner towers with onion cupolas and gilt vanes, a shaped gable on each long side | Stow records the timber house set up in 1577–79 where the drawbridge tower stood; later accounts say it was framed in the Netherlands. Norden shows the towers and cupolas | Confident of towers, cupolas and window bands; the colours, the shaped gables and the leaded roof are an interpretation |
| The drawbridge opening south of Nonsuch: no stone arch, a fixed timber floor, the leaf with iron straps, rails and slack chains | The drawbridge was seldom or never raised by this date | Confident it was there; its length is compressed and the leaf runs from the pier to Nonsuch's south front |
| The Great Stone Gate near the Southwark end with heads on poles | Heads moved here from the Drawbridge Gate in 1577; Hentzner counted above thirty in 1598. Thirty-two small dark heads on staves | Confident |
| The royal arms over the gate arch, quarterly France and England, crowned | Royal arms on the City's gates are usual; this panel is not attested in a view | Plausible, uncertain |
| Pointed gate arch with portcullis grooves and the foot of the portcullis showing | Usual for a medieval gatehouse | Plausible |
| The former Chapel of St Thomas on the east side of the middle pier, with its undercroft at starling level, a water door, a great east window partly boarded, a domestic stack | The chapel was on the centre pier, projecting downstream, and became a house and warehouse in the 1550s | Confident of place and use; it is drawn shorter than the real chapel |
| Peter Morice's waterworks at the City end: two undershot wheels in the mouths of the first two arches, their frames, a crank and rocking beam, a timber water house on piles upstream with a tower carrying a lead cistern, a lead main to the wharf | Morice's lease of the first arch (1581–82) and of a second soon after; the first jet over St Magnus' steeple | Confident of the wheels; the water house's form and position are a reconstruction from later views |
| The City's corn mills on piles upstream at the Southwark end, with two wheels beneath, weatherboarded, a hoist house | Built about 1588–91 on the starlings on the west side; plain in Norden | Fairly confident; set a little upstream of the starlings here so the houses behind keep their overhangs |
| A cage and the stocks in stone recesses at the gap north of the middle houses, with oak posts at their mouths | A cage and stocks stood on the bridge in the sixteenth century | Uncertain of their exact place; the recesses are outside the walkable deck |
| Three painted signs | Shared sign boards | Design choice |

The waterwheels turn with the game clock, the same way the hanging signs
swing: two meshes, each turned about its axle before it is drawn.

What is not done. The water does not fall through the arches; the rapids in
`river.js` still follow the old, narrower starlings (half-width 1.35 m;
`starlingHalf` and `starlingReach` in `plan.js` now give 2.05 m and 8.4 m).
The rooms over the roadway have no interiors. There are no figures in the
cage or the stocks. The chapel is narrower than the real one so that the
bays on each side stay open.
