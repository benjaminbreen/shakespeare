# Goods for sale, and books

## Goods

`stock(b, kind, draw)` in [stock.js](stock.js) draws one thing for sale and labels it. It measures what was drawn, so the label has the true size, colour and front. Use it for anything new that is for sale. `each` and `every` wrap a drawing function in the same way.

[ware.js](ware.js) has the kinds: the name, what it is, a few facts, and which entries in [records.js](records.js) suit it. Each thing on the map takes its own name and entry from where it stands, so the same cup always tells the same story. A name goes by the colour that is drawn. Where a price was not recorded it is reckoned from the entries and called a guess.

[records.js](records.js) has 324 entries from shop and household inventories, wills, accounts and customs lists of 1546 to 1620. They were read from scans of editions that are out of copyright. Most come from the north of England, because those inventories were printed first. Only 24 of the entries are from London, so a London shop is described from a shop in Newcastle, Durham or Kirkby Lonsdale more often than it should be. The spelling is the edition's.

A thing that has only a loose label, from `mark()`, can be looked at too. The close look measures it from the scene.

## The close look

[../ideas/item.js](../ideas/item.js) runs it. [../ideas/sight.js](../ideas/sight.js) tests lines through the real triangles near the thing, so that the camera does not stand behind a post, a shutter or the next cup. A book is drawn by [../ideas/stages/books.js](../ideas/stages/books.js), with its title page set from the library record. That page is a reconstruction, and the screen says so.

In the street, goods are drawn a little finer than the buildings, because they are seen from so near. The shapes are in [../places/shapes.js](../places/shapes.js), [../places/window-goods.js](../places/window-goods.js), [../places/trade-goods.js](../places/trade-goods.js) and [../places/market-fare.js](../places/market-fare.js).

## Drawing a thing finely

When Will looks closely at a thing for sale, it is drawn again by the same function, finely, in the same place. The one in the street is hidden until he looks away. What lies within reach of it is redrawn too, one thing a frame. [fine/show.js](fine/show.js) does this for anything drawn by `stock()`, `each()`, `every()` or `setItem()`. No list of goods is kept anywhere, so a new kind of thing gets a fine version without more work.

[fine/draw.js](fine/draw.js) has finer versions of the batch's `box`, `cyl`, `rod`, `ball`, `lathe`, `add` and the rest, and of `grid()`, `turned()` and `tinted()` in the shapes. They put a curve through the points and keep the corners that were sharp.

[fine/stuffs.js](fine/stuffs.js) has the surfaces: wool, felt, leather, glaze, crust and so on, 29 in all. One shader draws them in true size, with no pictures. `usual()` there says what each kind of thing is made of. A drawing function can say otherwise for the next pieces:

```
b.stuff = 'felt'                     until it is changed
of(b, 'cord', () => b.rod(…))        for these pieces only
```

A post, a bar or an iron stay that crosses the view is left out while he looks (`between()` in [../ideas/sight.js](../ideas/sight.js)). Anything wider, such as a shutter or the goods next to it, is not, and the camera goes round it.

### Adding details

A drawing function has `b.near` when it is drawing for a close look. In the street `b.near` is not set.

```
if (b.near) {
  const r = b.near.r                 random numbers that belong to this one thing
  if (b.near.some(0.4)) …            for four in ten of them
  b.near.pick(list), b.near.between(a, b)
  b.near.tell('The lining is stitched in red silk.')
}
```

- `b.near.level` is 1 for the thing looked at and 0.45 for its neighbours. Leave out what is very fine when it is below 1.
- `tell()` puts a sentence among the words beside the picture. Say only what has just been drawn. Two at most are used.
- [fine/details.js](fine/details.js) has stitches, cords, tassels, seals, merchants' marks, tallies, studs, crumbs, a fly, a wasp, a ladybird and a snail.
- Shapes that differ from one thing to the next in outline (a tall hat and a flat cap) belong in the street as well. Choose them with the shop's own random numbers, before any `if (b.near)`, so that both versions are alike.
- Numbers drawn from the shop's generator inside `if (b.near)` do no harm. They are put back afterwards.
- Keep to about 60,000 triangles for one thing. `gameIdeas.state().act.fine` gives the count.

### Looking at them

`gameIdeas.bench('Potter', seed, wealth)` in a playtest sets up a shop window of that trade in front of Will and answers with what is on it. The trades are in [../places/sample-window.js](../places/sample-window.js). `node tests/world/goods.mjs Potter` draws the windows of one trade without a browser and says what is wrong with them.

## Reading

The texts are in `public/books`, one folder for each book, 26 MB in all. Only the part being read is fetched. They were made by the scripts in `scripts/books`:

```
node scripts/books/fetch.mjs <cache>        the transcriptions and the scans' own text
node scripts/books/fetch-pages.mjs <cache>  the scans' text page by page
node scripts/books/build.mjs <cache>        public/books
node scripts/books/build.mjs <cache> --index
node scripts/books/verses.mjs               the ballad sheets
```

[../../scripts/books/sources.js](../../scripts/books/sources.js) says which transcription goes with which book, and names the edition where it differs. The transcriptions are in the public domain (CC0). They were keyed by hand from microfilm. Where the film could not be read there is a gap. On the ballad sheets a lost letter is filled in only where one word fits.

The words and the page pictures are lined up by comparing the transcription with the scan's machine-read text. Where that does not work the two are read apart.

The words on the page are the Text Creation Partnership's. The pictures belong to the libraries that made them and are fetched from the Internet Archive as they are wanted. They are not copied into this repository.
