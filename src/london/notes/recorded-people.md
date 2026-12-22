# Recorded people on the surveyed streets

Some of the householders at the doors of the surveyed streets are real people. This note says which records they come from, how each is placed, what is and is not known about them, and how to add more.

The code is `src/london/folk/recorded.js`. The data is `src/london/folk/recorded-people.js`, which is made by the scripts in `scripts/londoners/` and is not edited by hand.

## What is recorded and what is invented

For a recorded person the game takes three things from the record: the name as the record spells it, the style or trade the record gives, and the street or parish it names. Everything else is made by the same generator as for anyone else: face, age, dress, the door within the street, the hour they stand at it, and every word they say. No speech is put in a recorded person's mouth as theirs.

The pointer card of a recorded person ends with the record and what it does not tell, for example: "Recorded as an innkeeper of West Smithfield in a Court of Requests suit of 1594 (TNA REQ 2/187/5). Which house in the street is not recorded."

Everyone without such a line is invented. Their names are drawn from the same records (below), so the names are of the period, but the person is not a recorded one. The generator never gives an invented person the full name of a recorded one.

The hand-built walks (Cheapside, the hill to Paul's Wharf, St Helen's, Bankside) are not touched. Their people are still invented.

## The records

Both come from The National Archives' Discovery catalogue, fetched by `scripts/londoners/harvest.mjs` on 20 December 2026. The catalogue is Crown copyright and is reused under the Open Government Licence v3.0.

- **Wills, PROB 11.** Registered copies of wills proved in the Prerogative Court of Canterbury. A catalogue entry reads "Will of James Chadwicke, Barber Surgeon of London of Gracechurch Street, City of London" with the date of probate. 3,464 entries of October 1593 to 1608 that name London, Southwark or Middlesex were fetched.
- **Court of Requests pleadings, REQ 2.** A catalogue entry names the parties with their trades and homes and gives the matter, for example "William Ireland of West Smithfield, innkeeper". 2,917 entries were fetched; 1,344 of them are dated by the catalogue.
- **Court of Requests order books, REQ 1/44 to 1/46.** The table of 2,973 orders read from the AALT photographs (kept outside this repository) is used for one thing: where both parties' surnames and the plaintiff's forename agree with a catalogued suit, the month of the court's first order is added to that suit, and a suit the catalogue leaves undated is dated by it. 89 suits are joined this way; seven of the people kept carry an order month. The readings themselves are not copied into the game.

## Who is kept

`scripts/londoners/people.mjs` keeps a person only if all of these hold. Anything it cannot read with confidence is left out.

- **Alive about October 1593.** A will proved between 1 February 1594 and the end of 1608, or a party to a suit of 1590 to 1596. Wills proved from October 1593 to January 1594 are left out, because the testator may have died before October.
- **A place the survey has.** A named street that has doors in the survey, a parish whose streets are in the survey, or "of London" or "of Southwark".
- **A householder's style.** Trades, gentlemen, merchants, widows, wives, yeomen and the like. Servants, apprentices and single women are left out, as are members of the inns of court, who kept chambers.
- **A forename whose sex is plain** from the other wills.

This leaves 1,415 people: 1,202 from wills and 213 from suits, 124 of them women.

## How each is placed

| Tier | The record says | Where they stand | People | How sure |
|---|---|---|---|---|
| 1 | a street: "of Gracechurch Street", "of West Smithfield" | a door in that street | 48 | The street is recorded. The house is not. |
| 2 | a parish: "of Saint Sepulchre" | a door in one of the surveyed streets of that parish | 635 | The parish is recorded. The street within it is a choice, and the list of streets for each parish (`scripts/londoners/gazetteer.mjs`) was set down from memory of Stow and the parish maps and has not been checked against a parish map. |
| 3 | "of London" with a trade | a shop of that trade, in a street where the game already puts the trade after Stow | 732 | Only the trade and the City are recorded. The street is not. This tier puts a real name on a shop and claims no more; set `tiers[3] = false` in `recorded.js` to leave it out. |

A man with a trade takes a shop door and the shop takes his trade. A gentleman, merchant, widow or wife takes a house door. In the City 943 of the 1,331 have a door (43 by street, 464 by parish, 436 by trade); the rest find no free door of the right kind in their streets and do not appear.

## Limits

- **A will gives the style at death.** A man called "Grocer of St Sepulchre" in a will of 1602 may have lived elsewhere, or been an apprentice, in 1593. The card gives the date so this can be judged.
- **A company is not always a trade.** "Draper of London" means a freeman of the Drapers' Company. Under the custom of London he might follow another trade.
- **Wills are of the better off.** The Prerogative Court took the estates of the richer sort. The poor are missing from this list.
- **Common names.** Two entries with the same name and place are taken as one person. Two men of the same name in one parish would be merged.
- **Catalogue spellings.** Names are as the catalogue gives them and vary ("Smith", "Smithe").
- **Southwark.** Only 84 people fall in the surveyed Borough streets, and St Saviour's parish is left out (see below).
- **Nothing here has been checked against the documents themselves**, only against the catalogue.

## Names for everyone else

Invented people on the surveyed streets take a forename and a surname from the London wills of 1593 to 1608, each as often as it occurs there. So John, Thomas and William are about half of the men, as they are in the wills, and the surnames are those of London testators in their spellings.

## Sources looked at and not yet used

Checked on 20 December 2026. "Reachable" means a script could fetch it that day.

- **Token books of St Saviour's Southwark** (Ingram and Nelson, tokenbooks.folger.edu). Heads of household alley by alley at Easter 1593: Clink and Paris Garden (book 244, 742 rows) and Boroughside (book 187, 821 rows). Philip Henslowe is at the Bell on the Bankside and Francis Langley in Paris Garden. Reachable, one page per book. No trades. The site states no licence, so the editors should be asked before the lists are put in the game. Its alleys (Rose Alley, Maid Lane, Swan Alley, Pike's Alley) are not in the survey; using it means drawing those alleys or casting the hand-built Bankside from it.
- **London Consistory Court depositions, 1586 to 1611** (London Record Society 32, on British History Online). Each witness with parish, trade and age; about half are Londoners. Free to read, "all rights reserved".
- **Historical Gazetteer of London before the Great Fire: Cheapside** (Keene and Harding, on British History Online). Tenants and trades property by property for five Cheapside parishes. Free to read, "all rights reserved". This is the source for casting the hand-built Cheapside with its real tenants, and it would be done by hand.
- **The 1582 subsidy roll** (London Record Society 29, on British History Online). Names and assessments by ward and parish, no trades, eleven years early.
- **Parish registers** on archive.org: St Helen's Bishopsgate (Harleian Society 31) gives fathers' trades at baptisms in 1593; St Vedast Foster Lane (Harleian Society 29 and 30). Out of copyright. The text is rough and needs reading against the scans.
- **Returns of aliens** (Kirk and Kirk, Huguenot Society 10, on archive.org). The 1593 subsidy certificates name strangers by ward, some by street, without trades. The fuller 1593 return (Scouloudi, 1985) is not online.
- **Not reachable:** Geoffrey Marsh's book on St Helen's parish; the St Botolph Aldgate clerks' memoranda; the livery companies' apprenticeship database (its terms forbid reuse without permission); Bridewell court books for 1580 to 1597.

## Making the list again

```bash
node scripts/londoners/harvest.mjs
```

```bash
node scripts/londoners/people.mjs
```

The second command takes the path of `req1_orders.csv` as an argument; without the file it dates suits from the catalogue alone. `node tests/world/street-folk.mjs` checks that every recorded person stands in a street their record allows.
