# Rooms and wares in 1593

These are proposed furnishings. A surviving object can tell us how a potter shaped a rim or a silversmith divided a cup into bands. It rarely tells us who owned a similar piece or where it stood.

## Walls, beds and floors

The painted vines beside the wainscot and the cloth behind Will’s bed draw on the [Shakespeare Birthplace Trust’s account of painted decoration](https://www.shakespeare.org.uk/explore-shakespeare/shakespedia/shakespeares-birthplace/tudor-painting-and-decorating/). The hangings on display at the Birthplace are replicas. The flower patterns in the game are new designs. Will’s bed, the colour of the curtains and the arrangement of his desk are imagined.

We lay strips of rush matting across the boards in some houses and inns. The [National Trust lists plaited rush matting among Tudor floor coverings](https://www.nationaltrust.org.uk/discover/history/architecture/interior-design-through-the-ages). We put some costly carpets on tables, as in the portrait discussed in the [Met’s account of the Holbein carpet](https://www.metmuseum.org/art/collection/search/456970). The mix of possessions in any one shop is a choice for the game.

## Fire and table

The spit, supports and dripping pan at Windsor suggest the work of a large kitchen. The surviving [Tudor roasting hearth at Hampton Court](https://www.hrp.org.uk/hampton-court-palace/the-favourite/) is a comparison. The positions and dimensions at Windsor are conjectural.

The goldsmith’s stock and covered cups borrow the contrast of gilt bands and silver from a [London standing cup of 1593](https://www.clevelandart.org/art/1968.241). The apothecary’s jar uses the chevrons and pale tin glaze of a [London Museum drug jar](https://www.londonmuseum.org.uk/collections/v/object-113253/albarello-drug-jar/).

## Adding a room

Use a separate `Frame` for indoor fittings and set `boards` to an empty array before drawing them. The frame records cut edges while batching the wood. Keep the outer walls in the street frame. Use the `lime` material on their inner faces. Reuse the profiles in [turnery.js](turnery.js) for vessels and the sheet in [house-cloth.js](house-cloth.js) for small textiles.

Place the furniture, its collision bounds and the lamp positions in the same local coordinates. [light.js](../houses/light.js) bakes the shade and the spread of each light into the room when it comes into view. A window on a side wall takes a fourth entry of `true` so the light falls across the room. The live lights are shared with the street. Their intensity and colour favour legibility at play distance.

Run `npm run check -- world` for grain direction, lighting, layouts and object geometry. After rebuilding, `node tests/street-doors.mjs` checks entry and damage to doors.
