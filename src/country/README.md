# The country outside London

London stands in open country that has no edge. Will can walk, ride or swim out of the City or Southwark on any side and keep going.

Nothing is stored. Everything about a spot is worked out from its two numbers, so a field, a tree or a village is the same however he comes to it, and the same after a reload. The country uses the City's numbers: +X north, +Z east, one unit a metre, height 0 at the paving of Cheapside.

The two villages north of the City that have their own hand-made ground, Shacklewell and Stoke Newington, are separate places and are still reached by road or map.

## Which file does what

Plain sums, with no three.js. The checks load these directly.

- `lie.js`: where the town's ground ends, the course of the Thames, and the height of the land.
- `places.js`: villages, roads and counties. Sixty or so real places near London; beyond them, one invented village to a square of about 1.1 km.
- `fields.js`: the field boundaries, what each field is used for, and what divides it from the next.
- `growth.js`: every tree, length of hedge, fence, gate, stack and scarecrow in a square.
- `villages.js`: where each village's houses, church, green, pond and mill stand.
- `solids.js`: what stops Will.
- `ways.js`: the roads as the townspeople and droves use them.

Drawing.

- `ground.js`: the ground in squares, fine near Will and coarse far off, with the roads on top.
- `water.js`: the river past the ends of London.
- `stock.js`, `plants.js`: a small stock of trees and hedges, copied near Will and shown as flat pictures from about 100 m.
- `houses.js`: the villages, and plain shapes of them and of London from far off.
- `weeds.js`: thistles, docks, stubble stalks, bracken and nettles near Will.
- `flocks.js`: sheep, cattle and horses in their fields.
- `sights.js`: scarecrows, and the views of a mill and of London that Will can observe.
- `screen.js`: which of it London hides from him, so that it is not drawn. `src/london/curtain.js` does the same for the City's streets behind the wharves, seen from Southwark. Both work only for a lens at street level.

`index.js` is what the rest of the game calls. `update` builds what has come into range, for a couple of milliseconds a frame. `regard` chooses what to draw for the camera. `height`, `free` and `wet` answer questions about a spot.

## Rules worth keeping

- The picture, the solid and the shadow of a thing must come from the same list. Add new things to `growth.js` or `villages.js` and let the others read them.
- Keep the first group of files free of three.js.
- The town covers most of the country from inside it, so `regard` draws nothing there.
- `src/lane.js` colours the last few metres of Southwark to match `ground.js`. Change the two together.

## Checks

- `tests/world/country.mjs`: roads stay clear and reach their villages, houses keep off the roads, the river runs on, and two visits give the same fields. Under a second.
- `tests/country.mjs`: walks to Newington, jumps a fence, reloads, stands far out in Kent and swims past the old end of the river. `--views` saves pictures in `review/country`.

What is known and what is guessed is in [Sources.md](Sources.md).
