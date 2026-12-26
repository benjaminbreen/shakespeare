# Goldsmiths’ Row in October 1593

[John Stow, *A Survey of London* (1598), Bread Street ward](https://mapoflondon.uvic.ca/stow_1598_BREA3.htm) places Thomas Wood’s range between Bread Street and the Cross. Search the transcription for “1491”. Stow gives the builder, date, ten dwellings, fourteen shops and a shared four-storey frame. The street front bore the Goldsmiths’ arms and cast lead figures of woodmen riding monsters. Stow explains the pun on Wood’s name. He dates a fresh coat of paint and gilding to Richard Martin’s mayoralty in 1594. Our figures show an imagined earlier finish.

## What we drew from other evidence

- [Janelle Jenstad, “Goldsmiths’ Row”, *The Map of Early Modern London*](https://mapoflondon.uvic.ca/GOLD6.htm) places the Row on the south side between Bread Street and Friday Street. Her account of the Cowdray procession picture describes standing cups and other plate at the windows. The Tudor painting was lost in 1793.
- [Nigel Jeffries, *Transactions of the London and Middlesex Archaeological Society* 66 (2015), pp. 19–21](https://www.lamas.org.uk/images/documents/Transactions66/017-046%20Cheapside.pdf#page=3) distinguishes Wood’s building from the wider area known by the same name. The discussion of the 1785 copy of the procession picture and of Cheapside shop boards informs the gabled roofs and display ledges. The excavations at One New Change were nearby. We have no measured plan of Wood’s property from them.
- The [Goldsmiths’ Company history](https://www.thegoldsmiths.co.uk/history) distinguishes the earlier arms from the crest and supporters granted in 1571. [The Company’s account of the leopard](https://www.thegoldsmiths.co.uk/company-news/stalked-by-leopards) dates its use on the arms to the late fifteenth century. We used the [Bibliographical Society’s description](https://armorial.bibsoc.org.uk/stamp-owners/GOL003.html) for the red and blue quarters, gold faces, covered cups and buckles. The sculpture uses the shield alone. We simplified the small buckles to angular rings.
- [London Museum on Cheapside](https://www.londonmuseum.org.uk/collections/london-stories/cheapside-londons-original-high-street/) describes the scale of the display of silver. A [London cup and cover of 1581/82 at the Met](https://www.metmuseum.org/art/collection/search/205654) provides an example of silver with partial gilding. The covered vessels in the game vary in scale and include pieces substantially larger than this 16.5 cm example.

## Model decisions

When facing the shops from Cheapside, east is to the left. In [gold.js](gold.js) the front is at local z = 0, with positive z toward the street. The 48 m frontage, depth, 11.01 m eaves, roof pitches, mouldings, oriels, colours, shutter positions and stock are estimates or inventions. We put two riders and a shield on the first jetty of each modelled goldsmith’s house so Will can see the joke at street level. The number and arrangement of figures, the wild men’s clubs, the creatures’ horns and the state of the gilding are conjectural.

| Portion from east to west | Local x | Houses | Shops |
| --- | --- | ---: | ---: |
| Eastern range | −24 to 5.06 m | 7 | 10 |
| Playable stationer | 5.06 to 12.94 m | 1 | 1 |
| Western range | 12.94 to 24 m | 2 | 3 |

The stationer is a fictitious shop retained from the earlier walk. Its separate architecture interrupts Stow’s uniform frame. The caller supplies that building, its room and its doorway. A future revision could move the stationer to an adjoining block and continue the timberwork uninterrupted. The other shops are street displays. Each tenant’s window, board, roof and stock come from the [shared shopfronts](../places/Shopfronts.md), so they differ within Wood’s uniform frame. The differences are invented, as are the variations in the beasts, the woodmen’s colours and the wear of the gilding.
