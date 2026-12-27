# Goods for sale, and books

## Goods

`stock(b, kind, draw)` in [stock.js](stock.js) draws one thing for sale and labels it. It measures what was drawn, so the label has the true size, colour and front. Use it for anything new that is for sale. `each` and `every` wrap a drawing function in the same way.

[ware.js](ware.js) has the kinds: the name, what it is, a few facts, and which entries in [records.js](records.js) suit it. Each thing on the map takes its own name and entry from where it stands, so the same cup always tells the same story. A name goes by the colour that is drawn. Where a price was not recorded it is reckoned from the entries and called a guess.

[records.js](records.js) has 324 entries from shop and household inventories, wills, accounts and customs lists of 1546 to 1620. They were read from scans of editions that are out of copyright. Most come from the north of England, because those inventories were printed first. Only 24 of the entries are from London, so a London shop is described from a shop in Newcastle, Durham or Kirkby Lonsdale more often than it should be. The spelling is the edition's.

A thing that has only a loose label, from `mark()`, can be looked at too. The close look measures it from the scene.

## The close look

[../ideas/item.js](../ideas/item.js) runs it. [../ideas/sight.js](../ideas/sight.js) tests lines through the real triangles near the thing, so that the camera does not stand behind a post, a shutter or the next cup. A book is drawn by [../ideas/stages/books.js](../ideas/stages/books.js), with its title page set from the library record. That page is a reconstruction, and the screen says so.

Goods are drawn a little finer than the buildings, because they are seen from so near. The shapes are in [../places/shapes.js](../places/shapes.js), [../places/window-goods.js](../places/window-goods.js), [../places/trade-goods.js](../places/trade-goods.js) and [../places/market-fare.js](../places/market-fare.js).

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
