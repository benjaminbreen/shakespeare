# Creatures: horses, carts and livestock

One set of modules for every place. A place hands over a plan (routes for
carts, patches of ground for livestock); nothing here knows which district it
is drawing.

## Files

- `rig.js` – the shared skinned-mesh rig. Every rigid part is a bone with its
  vertices stored in that bone's frame, so all the horses, carts and carters'
  harness in a place are one draw, and all the livestock another. Also `loft`
  (bodies from cross-sections) and `card` (hair).
- `horse.js` – the horse model and its gait.
- `cart.js` – a two-wheeled cart built from the market cart in
  `src/places/goods.js`, with shafts and a load.
- `harness.js` – bridle or halter, cart harness, pack saddle.
- `carter.js` – the man at the horse's head: a `makePerson` figure with a
  reaching right arm. Kept thin so a shared people engine can replace it.
- `traffic.js` – the pool of teams, their routes, stopping and sound.
- `livestock.js` – pigs, hens and geese.

## What is modelled

Horses come in three builds from the seed: heavy cart horse (about 14½ to 15½ hands
at the withers), lighter pack or riding horse, and pony. Coats are bay, dark
bay, chestnut, flaxen chestnut, dappled grey, white-grey, black and dun (with
a dorsal stripe); face markings and white socks or stockings vary. Heavy
horses have feather on the lower leg.

Legs are jointed (shoulder, elbow, knee, fetlock, hoof in front; hip, stifle,
hock, fetlock, hoof behind) and placed by working back from where each hoof
stands, so a planted hoof does not slide. The walk is the four-beat lateral
sequence: left hind, left fore, right hind, right fore, with the head nodding
in time. At a halt the horse squares up, then shifts its weight, rests a hind
hoof on its toe, swishes its tail, flicks its ears, tosses or lowers its head
and sometimes snorts.

The cart follows the horse as a trailer on its axle; the wheels turn with the
distance each rolls. Loads are barrels, sacks, hay, timber or a water butt.
The carter walks at the horse’s head with his hand on the
bridle. Pack horses carry wicker panniers or slung sacks and are led on a
halter by a countryman.

Pigs are long-legged, long-snouted and bristled, sandy, red-brown, black,
spotted or belted; they root with their snouts. Hens are small and mixed in
colour, with the odd cock; geese are grey or grey and white. All of them feed
in place, walk a few steps, and scatter from Will coming close, from anyone
running and from a moving cart.

## Basis, and what is less certain

- Carmen were licensed and regulated by the City; carts were commonly led on
  foot rather than driven from a seat. Two-wheeled carts were the usual town
  vehicle.
- Horse sizes follow the general view that sixteenth-century working horses
  were smaller than modern heavy breeds; the exact heights are a judgement.
- Pig types follow descriptions of pre-improvement English pigs (long legs,
  long snouts, bristle, mixed colour). The belted coat is a guess at variety
  and may be anachronistic.
- Water carts: water-bearers more often carried tankards on foot; a cart with
  a water butt is included as a plausible trade load, not a documented one.
- Blinkers, bells and brasses are left out because I could not confirm them
  for London carts of the 1590s.
- Swine in the streets: City orders against them were repeated, which
  suggests pigs were still kept. They are placed in a side lane, not on the
  main streets.

## How a place asks for traffic

```js
import { traffic } from '../creatures/traffic.js'
import { livestock } from '../creatures/livestock.js'

const stock = livestock(root, { seed, ground: heightAt, flocks: [
  { kind: 'hen', n: 6, area: [x0, x1, z0, z1] },
] })
const carts = traffic(root, {
  seed,
  ground: heightAt,
  routes: [
    // path in metres; stands are stops to load, 'at' metres along the path
    { id: 'main', kind: 'any' /* or 'cart' or 'pack' */, path: [[x, z], ...],
      every: [35, 80], stands: [{ at: 40, wait: [10, 20], chance: 0.5 }],
      rate: [1, 0.4, 0] /* morning, dusk, night */ },
  ],
  narrows: [{ x, z, r }], // places two teams cannot pass each other
  night: { at: [x, z], a }, // one cart left standing after dark
  teams: { cart: 4, pack: 2 },
  extra: () => stock.movers, // other moving obstacles to hand to the sim
})
// After the street's sim exists:
carts.attach(sim, effect) // sim.movers keeps people out; effect plays sounds
stock.attach(effect)
// Each frame:
carts.update(t, dt, willPosition, people, dog, period)
stock.update(t, dt, willPosition, sim.people, carts.movers)
// For the pointer:
things.push(...carts.things(cards), ...stock.things(cards))
```

Routes keep to the carriageway; teams only appear and leave at route ends
when Will is not standing there. Teams stop for anyone in front, wait longer
for Will, and step a little aside to pass someone who does not move.

The City's plan is `cityTraffic` and `cityStock` in `src/cheap/market.js`.
Adding `traffic=off` to the address leaves the streets without carts or
livestock, for checks that walk Will along fixed lines.
