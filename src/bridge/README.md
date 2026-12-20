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
