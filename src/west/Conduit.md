# St Michael le Querne and the Little Conduit

This junction combines Ralph Treswell’s 1585 view with John Stow’s description published in 1598. The game places both in October 1593. It assumes the main features remained in place during those years.

## Walking the junction

Walking west through Cheap, you meet a water supply in the street. Go either side. The stallboards are along the south wall of St Michael. The church door is shut. Farther west you can walk through the building from one street to the other.

[Stow, *A Survey of London* (1598), Farringdon Within, pp. 276–277](https://mapoflondon.uvic.ca/stow_1598_FARR1.htm) puts the Little Conduit at the east end of St Michael, near Paul’s gate. He says an earlier cross here was removed in 1390. The Cheapside Cross elsewhere on this walk is a separate monument. He describes “a small passage for people on foote” through the west end of the church. He places Panyer Alley farther west. The two should remain separate if the street grows.

In [conduit.js](conduit.js), positive X is north and positive Z is east. The origin for the conduit is its centre. The church starts at the middle of its east wall. The passage runs across local Z −22 m, world Z −73.5 m. Keep both approaches clear. The piers are 2.48 m apart before mouldings. The opening narrows to about 2.19 m at the plinth. Stow gives no width or section. The vault and the route under the tower are interpretations.

## Evidence for the church

- [John Bennell, “Shop and Office in Medieval and Tudor London”, *Transactions of the London and Middlesex Archaeological Society* 40 (1989), pp. 191–192, fig. 3](https://www.lamas.org.uk/wp-content/uploads/2024/09/Vol-40.pdf#page=199) reproduces Treswell. Bennell identifies a roofed stall beside the tower, extending one bay along the nave, plus boards in front and to either side of the church door. The books and pamphlets here suggest the neighbouring book trade. The stock, division of the counter and identity of these traders are unknown.
- [John Schofield, “Saxon and Medieval Parish Churches in the City of London”, p. 56](https://colat.org.uk/wp-content/uploads/2023/08/saxon-and-medieval-parish-churches.pdf#page=33) identifies the pentice above the entrance and two sundials, one on the tower’s south face and one at the east end. The model uses a fan of lines on the south face and parallel lines on the east face. The dial designs and colours are conjectural. They are scenery, with no guarantee that the game sun gives the local hour.
- [Schofield, gazetteer no. 86, pp. 121–122](https://colat.org.uk/wp-content/uploads/2023/08/saxon-and-medieval-parish-churches.pdf#page=98) cautions that the two walls recorded at GM40 could belong to either building. Stow’s measurements for a 1430 enlargement are strips granted on two sides. Neither source supplies a complete ground plan.
- [The Lost London Churches Project](https://lostlcp.com/st-michael-le-querne/) collects the 1585 south elevation and later map views. [The London Archives, record 1920](https://www.londonpicturearchive.org.uk/view-item?i=1671), catalogues Bartholomew Howlett’s 1814 engraving after Treswell. The later engraving depends on the earlier drawing.

The church measures 25 by 10.4 m in the game. Its tower rises to about 22 m at the battlements. These are provisional dimensions. The bay spacing, tracery, glass, roof, vane, rear elevation and precise placement of the openings are design choices. Check the original scale and projection against John Schofield’s edition of *The London Surveys of Ralph Treswell* (1987), plate 1, before treating this as a measured reconstruction.

## Evidence for the conduit

- [Noah Paul Phelps, *Transport for Early Modern London* (2017), pp. 133–134, fig. 10 and n. 76](https://files01.core.ac.uk/download/pdf/214366519.pdf#page=144) estimates about 32 by 16 feet from Treswell’s scale. That gives roughly 9.75 by 4.88 m. Phelps’s text calls this the east end of the street. The figure caption, Stow and the site beside St Michael put it at the west end. The model takes the long side east–west and uses a 9.92 by 5.01 m upper step. Basins and the lower step project beyond it. The orientation, heights and offsets need further checking.
- [Robert Wilkinson, *Londina Illustrata*, vol. 1, account of the Little Conduit](https://dl.tufts.edu/teiviewer/parent/k0698j802/chapter/c3), reads an antelope, eagle and Tudor dragon on the buttresses. The game follows that later identification. The arrangement of the six figures, shields, paint and gilding is speculative.
- [Stephen Michael Cornish, *The Building Pathology of Early Modern London* (2015), p. 136, n. 33](https://eprints.bbk.ac.uk/id/eprint/40131/1/stephen%20micheal%20cornishphd.pdf#page=139) identifies conical water carriers’ vessels in Treswell. [*Londina Illustrata*, account of water bearers](https://dl.tufts.edu/teiviewer/parent/k0698j802/chapter/c34) describes tapered wooden tankards, iron hoops, a carrying handle and a cover. The small vessels standing on the stone steps follow these accounts.
- [David Lewis, “The First London Water Conduit”, *Transactions of the London and Middlesex Archaeological Society* 55 (2004), pp. 39–68](https://www.yumpu.com/en/document/view/49204375/vol-55), proposes metal taps above a stone catch basin for an earlier conduit. The five outlets, niche design, basin layout, stone supports and visible flow here are an analogy. The Great Conduit stood at the other end of Cheap.

## Luke’s water round

[The carrier animation](water.js) takes the wooden vessel described in *Londina Illustrata* above and gives it a lid that opens on a hinge. That account also describes carrying the full tankard on the shoulder. Luke lowers it by the handle, steadies it under the north tap, lifts it onto his shoulder and tips it into a tub. The return trip leaves the empty vessel hanging from one hand. Luke, his customer, this particular journey and the mechanics of the lift are invented. The short filling and pouring times keep the whole exchange visible on a walk.

The free north spout is at X 2.864, Z −48.19. The receiving tub is at X 6.95, Z −28. If either moves, change the contact points in [water.js](water.js), Luke’s two stops in [folk.js](../cheap/folk.js) and the scenery in [walk.js](walk.js) together.
