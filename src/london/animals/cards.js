// What the pointer says about the animals of the surveyed streets. The
// market's cards (things/catalogue.js) are used where they fit; these add
// the kinds and places only the long streets have.
import { creatures as catalogue, foods, wares } from '../../things/catalogue.js'

const entry = (kind, name, also, note) => ({ kind, name, also, note })

export const cards = {
  ...catalogue,
  cart: wares.cart,
  sacks: foods.sack,
  hay: foods.hay,
  barrels: foods.beer,
  water: catalogue.watercart,
  timber: catalogue.timber,
  mastiff: entry('Dog', 'A mastiff on a chain', '', 'A heavy guard dog, kept chained in a yard or at a gate by day and let loose at night. Mastiffs were also kept for baiting on Bankside.'),
  spaniel: entry('Dog', 'A spaniel', '', 'A gentleman’s dog, kept for hawking and as a companion. It follows its master closely.'),
  butcherDog: entry('Dog', 'A butcher’s cur', '', 'Butchers kept dogs, and offal brought others. In this plague year the City ordered loose dogs kept in or killed, so the dogs left in the streets belong to someone.'),
  stray: entry('Dog', 'A cur', '', 'A mongrel nosing at a dung heap outside the walls. In plague years the City paid men to kill dogs found loose in the streets.'),
  droverDog: entry('Dog', 'A drover’s cur', '', 'Working dogs kept a drove together on the road and brought back any beast that strayed.'),
  follower: entry('Dog', 'A cur that has taken to you', '', 'A stray will follow anyone who stands still by it long enough, in hope of scraps, and bark at those who push past.'),
  hackney: entry('Horse', 'A hackney for hire', '', 'A saddle horse let out by the day or the journey. Inns and hackney men let them to travellers. “Hackneyed”, for something worn by common use, comes from these horses.'),
  innHorse: entry('Horse', 'A saddle horse at an inn', '', 'Left at the inn gate while its rider is within. Inns kept stables and ostlers for travellers’ horses.'),
  carrier: entry('Horse', 'A carrier’s horse', '', 'Carriers came to particular London inns on fixed days from the country towns, with goods and letters, and went back loaded.'),
  conduitHorse: entry('Horse', 'A pack horse at the conduit', '', 'Standing while its man fills his tankards or casks at the conduit.'),
  forSale: entry('Horse', 'A horse for sale', '', 'Tied at the rail in Smithfield. Stow, after FitzStephen, describes the horse market held there, where buyers came to look over hackneys, pack horses and cart horses.'),
  shown: entry('Horse', 'A horse being shown', '', 'Led up and down so a buyer can see how it moves. Dealers ran a horse to show off its paces, and to hide its faults.'),
  drinking: entry('Horse', 'A horse at the trough', '', 'Watering at the trough by Smithfield pond, once the larger Horsepool where the neighbourhood watered its horses.'),
  groom: entry('Groom', 'A horse-courser’s man', '', 'A dealer’s servant, leading a horse out to show its paces.'),
  dealer: entry('Dealer', 'A horse-courser', '', 'A horse dealer. Robert Greene’s pamphlets of 1591–2 warn of the stolen horses sold at Smithfield and of the tricks of horse-coursers.'),
}
