# Shopfronts and signs

Every shop on the map takes its front from [shopfront.js](shopfront.js), its goods from [window-goods.js](window-goods.js), its trade from `shopAt` in [callings.js](../london/callings.js) and its sign from [signs.js](signs.js). This covers the surveyed streets, Cheapside, Goldsmiths’ Row, the Bridge, Southwark and the villages. A change to one of these files changes all of them.

## How a front is settled

`tenancy({ seed, trade, fine, poor, city, wealth, ledge })` chooses each part from the address and the tenant’s means. The same address always gives the same front.

| Part | Choices |
| --- | --- |
| Window | one opening, posts, small arches, bars, lattice |
| Board for the goods | falling shutter, legs, struts, narrow ledge, boxed counter |
| Roof over it | upper shutter, boards, tiles, cloth, lead, none |
| Wall beneath | studs, boards, panels, brick, stone, cellar door |
| Upper row | glass, lattice, none |

Richer tenants have more arches, panels, tiles and glass. Poorer ones have more bars, plain boards and shutters. The two ends of each table are in `shopfront.js`.

A wide shop has a window on each side of its door. A front too narrow for a door and a window has no shop. `keepsShop` in [building.js](building.js) makes this decision for both the drawn front and the registered one. Pass `shopFront` when the street has already settled it.

`windowGoods` returns false for a trade it does not cover, and the older displays in `building.js` are used.

## Trades and signs

`streetTrades` in [kinds.js](../london/folk/kinds.js) lists the trades of each street, and [townsfolk.md](../london/notes/townsfolk.md) gives the source. `share` in `callings.js` sets how many houses keep a shop. Trading streets have most, and lanes fewer than half.

All the painted boards are on one sheet with one material, so it must not be disposed with a street. `signwriter()` keeps a sign from appearing twice within 60 metres. To add a sign, add its drawing to [sign-boards.js](sign-boards.js).

## Evidence

- [John Bennell, “Shop and Office in Medieval and Tudor London”, *LAMAS Transactions* 40](https://archaeologydataservice.ac.uk/catalogue/adsdata/arch-4072-1/dissemination/pdf/LAMAS_Vol40_189-206_ShopAndOfficeInMedievalAndTudorLondon.pdf). Used for unglazed shop windows, Cheapside shops with two windows in Treswell’s drawing of 1585, boards on legs, falling stalls in 1567 and 1572, a latticed or glazed upper row, and cellar doors. It also gives the limit of four inches (0.1 m) for stalls on the Bridge.
- [St Mary le Bow 104/16, British History Online](https://www.british-history.ac.uk/node/3215). A mercer, a clothworker and a stationer were neighbours on one Cheapside property. Its signs were the Falcon, the Paul, the Golden Lion and the Crane. We therefore choose signs apart from trades.
- [John Stow, *A Survey of London*](https://www.gutenberg.org/ebooks/42959) for the trades of the streets.

## What is a guess

The sources do not say how common each kind of window, board or roof was. The shares in the tables are guesses, and so are the paint colours, the sizes, the stock in each window and the share of houses with shops. Which house holds which trade is invented. Most of the sign designs are ordinary devices of the time and are not tied to a recorded house.

## Checks

`node tests/street-rooms.mjs` furnishes rooms of every trade, including those with the door between two windows. `node tests/street-layout.mjs` checks doors and opening hours.
