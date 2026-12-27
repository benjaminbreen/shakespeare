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
  mastiff: entry('Dog', 'A mastiff on a chain', '', 'A heavy guard dog, chained in a yard or at a gate by day and let loose at night. Mastiffs are also kept for the baiting on Bankside.'),
  spaniel: entry('Dog', 'A spaniel', '', 'A gentleman’s dog, kept for hawking and for company. It follows close at its master’s heel.'),
  butcherDog: entry('Dog', 'A butcher’s cur', '', 'Butchers keep dogs, and offal draws others. In this plague year the City has ordered loose dogs kept in or killed, so a dog left in the street belongs to someone.'),
  stray: entry('Dog', 'A cur', '', 'A mongrel nosing at a dung heap outside the walls. In plague years the City pays men to kill dogs found loose in the streets.'),
  droverDog: entry('Dog', 'A drover’s cur', '', 'A working dog keeping a drove together on the road and turning back any beast that strays.'),
  follower: entry('Dog', 'A cur that has taken to you', '', 'A stray will follow anyone who stands still long enough in hope of scraps, and bark at those who push past.'),
  hackney: entry('Horse', 'A hackney for hire', '', 'A saddle horse let out by the day or the journey by inns and hackney men. “Hackneyed”, for something worn by common use, comes from these horses.'),
  innHorse: entry('Horse', 'A saddle horse at an inn', '', 'Left at the inn gate while its rider is within, waiting for the ostler.'),
  carrier: entry('Horse', 'A carrier’s horse', '', 'Carriers come to set London inns on set days from the country towns with goods and letters, and go back loaded.'),
  conduitHorse: entry('Horse', 'A pack horse at the conduit', '', 'Standing patient while its man fills his tankards or casks at the conduit.'),
  forSale: entry('Horse', 'A horse for sale', '', 'Tied at the rail in Smithfield. Stow, after FitzStephen, describes the horse market held there, where buyers came to look over hackneys, pack horses and cart horses.'),
  shown: entry('Horse', 'A horse being shown', '', 'Led up and down so a buyer can see how it moves. A dealer will run a horse to show off its paces, and to hide its faults.'),
  drinking: entry('Horse', 'A horse at the trough', '', 'Watering by Smithfield pond, all that remains of the wide Horsepool where the neighbourhood once watered its teams.'),
  groom: entry('Groom', 'A horse-courser’s man', '', 'A dealer’s servant, leading a horse out to show its paces.'),
  dealer: entry('Dealer', 'A horse-courser', '', 'A horse dealer. Robert Greene’s pamphlets of 1591–2 warn of the stolen horses sold at Smithfield and of the tricks of horse-coursers.'),
}
