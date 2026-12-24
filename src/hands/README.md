# Things to do with things

Clicking on something in the street opens a note beside it. The note says what
it is, adds one line about it, and lists what Will could do. He walks over and
does it.

A number or a click chooses. E takes the first on the list. Escape, a click
elsewhere or a step in any direction puts the note away. Escape or a movement
key also calls Will off something he has been sent to do.

Only things that can be done at that moment are listed, and there are never
more than four. If there is nothing to be done the note only says what the
thing is, as before.

| Thing | What is offered |
| --- | --- |
| A person | Talk to them |
| A door | Go in, or try it if it is locked |
| A tool or a small cask | Pick it up |
| Anything with a thought in it | Look closely |
| A packing crate | See below |

## Packing crates

A shut crate gives one clue about what is in it: a smell, a rattle, a sound.

- **Ask to see inside.** Offered by day when a trader is near. They come over
  and open it, he looks, and they nail it down when he goes. Someone who
  thinks badly of him refuses.
- **Ease up the lid.** About five seconds with his knife. It makes little
  noise. Anyone who watches him at it for a couple of seconds calls out.
- **Kick it in.** Under two seconds, and loud. Things roll out into the
  street, and whoever sees it calls out.
- **Sit on it.**

A club or a pike also breaks one open, in two blows.

Every crate holds a thought (`src/ideas/looks-crates.js`). Some hold a few
small things that can be taken, by the same rules as any other theft. Three
have something to do in them: a tennis ball can be thrown, the lion's head can
be roared through, and the kittens can be stroked. One with only straw left in
it is a place to hide from the constable.

What is in a crate is settled once a day by where it stands and what has been
found before (`contents.js`). An opened crate stays open until the next day.

## Adding to it

A new kind of thing needs a branch in `verbs()` in `index.js`. Each entry is a
`label`, a short `note` if one helps, and `run`. `go()` walks him there and
`start()` gives him something to do for a length of time.

New contents need an entry in `contents.js`, a model in `goods.js` and a look
in `src/ideas/looks-crates.js`. The model has to show what the look says.

## What is known and what is guessed

Known:

- Seville oranges were called Civil oranges. Shakespeare puns on it in *Much
  Ado About Nothing*.
- Sugar was refined in London from the 1540s and sold in cones wrapped in
  paper.
- Spectacles and dolls came in quantity from the Low Countries. Dolls were
  called babies.
- Ralph Bowes held the patent for playing cards. Many cards were made in Rouen.
- Bartholomew Fair was cut back in 1593 because of the plague, and the
  playhouses were shut for most of the year.
- Richard Field printed *Venus and Adonis* in 1593. It was sold at the sign of
  the White Greyhound in Paul's Churchyard. Shakespeare's name is not on the
  title page but is under the dedication.
- Tennis balls were stuffed with hair.

Guessed:

- That crates like these stood about in the street, and how they were nailed.
- The prices, which are only meant to be of the right order.
- What each trader says, and which kinds of goods turn up in which street.
- The lion's head. It is built to fit the line about the lion's neck in *A
  Midsummer Night's Dream*.
