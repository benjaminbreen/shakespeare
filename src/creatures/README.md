# Creatures: horses, carts, riders, droves, livestock, dogs and cats

One set of modules for every place. A place describes its roads and spots in
plain data and gets back one object; nothing here knows which district it is
drawing. The City is the first user (`cityAnimals` in `src/cheap/market.js`).

## Files

- `index.js` builds the animals with `creatures(root, plan)` for a direct visit or `yield* prepareCreatures(root, plan)` on a walking approach.
- `sculpt.js` – smooth bodies: rounded shapes tied to bones, blended into a
  distance field, meshed, and weighted to the bones so joints bend without
  seams. A shape may have its own blend radius, or press a hollow. A body can
  also be meshed in patches of different fineness (`patchSteps`), thinned
  where it is flat (`thin`), and made as one half and mirrored (`mirror`).
- `sections.js` – bodies made as tubes of cross-sections, for dogs and cats:
  each part is a line of rings with a width, a top and a bottom, and the
  parts are blended where they meet. One side is worked out and the other
  copied. Also `sheet`, for ears and eyelids.
- `paws.js` – how dogs and cats walk, trot, sniff, sit and bark. Each leg has
  four bones and is bent to reach the place where its foot is put.
- `rig.js` – the skinned-mesh rig: rigid parts as bones (`joint`), skinned
  surfaces in a model frame (`bind`, `skin`), rigid parts on a bound bone
  (`on`); also `loft` and `card`.
- `horse.js` – the horse: its skeleton, its gait, and the choice of build,
  coat, mane, tail and condition from the seed.
- `horse-form.js` – the shape of its body for each build, and how a fat or a
  lean one differs.
- `horse-coat.js` – coat colours, points, white markings, dust and rubbed
  places, and the way the hair lies.
- `horse-hair.js` – eyes, ears and hooves, and the mane, forelock, tail and
  feather as overlapping locks.
- `harness.js` – bridle or halter; cart harness (collar and hames, cart
  saddle, tugs, traces, hip straps, breeching, belly band); pack saddle with
  panniers or sacks, breast strap and crupper; riding saddle with cloth,
  girth, breastplate, stirrups and reins. Straps are laid on the horse's skin
  and moved by the same bones.
- `cart.js` – a two-wheeled cart built from the market cart in
  `src/places/goods.js`, with shafts and a load.
- `carter.js` – the man at the horse's head, or on its back: a street figure
  from `makePerson` with the same level of detail as the town's people, a
  hand on the bridle, or seated astride with his legs round the barrel and
  his feet in the irons. Kept thin so a shared people engine can replace it.
- `traffic.js` – the pool of teams (carts, pack horses, riders), their roads,
  stopping, stepping aside, standing places and sound.
- `drove.js` – a drover with a few cattle or a small flock of sheep, and his
  dog.
- `body.js` – what the four-legged beasts share: skeletons, skins kept for
  reuse, and `walk()`, which moves any of them.
- `cattle.js` – cattle and sheep; `pigs.js` – pigs; `dogs-cats.js` – the cur,
  mastiff, spaniel and hound, the sitting cat and the walking cat, with their
  coats. `beasts.js` gathers them.
- `thin.js` – what a herd draws of each animal: whole when near Will, with its
  corners gathered into fewer when more than fourteen lengths off, and nothing
  when it is hidden. A herd's `update()` ends with `rig.near(will.x, will.z)`.
  An animal must hang from `rig.top`, and is hidden by shrinking its root.
- `net.js` – the mesher for cattle, sheep and pigs. It uses small cells at the
  head and feet and large ones on the flanks, then joins vertices until a set
  number of triangles is left. A shape may have its own blend radius `k`, or
  be marked `cut` to hollow the body.
- `hoofed.js` – what cattle, sheep and pigs share: eyes with lids, ears, horns,
  nostrils, locks of hair, the grazing pose and a gait that bends each leg to
  put the hoof where it should stand.
- `coat.js` – the one material for every animal: hair, fur, wool, feathers,
  horn and wet noses, and markings in patches, stripes or mottling. See Coats
  below.
- `plumage.js` – the parts a bird is built from: a body swept from tail to
  bill, folded wings, single feathers.
- `poultry.js` – hens, cocks and geese; `pigeons.js` – town pigeons;
  `waterfowl.js` – swans and mallard; `flying.js` – kites and ravens over the
  town and gulls over the river.
- `dogs.js` – dogs that nose about a spot or follow an owner, and cats on
  sills or roofs.
- `livestock.js` – how pigs, hens and geese behave: feeding, wandering,
  scattering.

## How a place asks

Everything is in metres in the place's own coordinates. Every part is
optional.

```js
import { creatures } from '../creatures/index.js'

const animals = creatures(root, {
  seed,
  ground: heightAt, // (x, z) => height of the ground
  roads: [
    // kind: 'cart', 'pack', 'rider', 'any' (any of those) or 'drove'.
    // A road runs from its first point (where teams appear) to its last
    // (where they leave); both ends should be out of sight.
    { id: 'main', kind: 'any', path: [[x, z], ...], every: [35, 80], first: 5,
      stands: [{ at: 40, wait: [10, 20], chance: 0.5 }], // stops to load
      rate: [1, 0.4, 0] }, // morning, dusk, night (default [1, 0.4, 0])
    { id: 'drove', kind: 'drove', beasts: 'sheep', n: [8, 12], path: [...],
      every: [240, 480] },
  ],
  narrows: [{ x, z, r }], // where two teams cannot pass each other
  standing: [{ kind: 'rider', at: [x, z], a, hours: [0, 1], mounted: false }],
  teams: { cart: 2, pack: 1, rider: 1 }, // how many of each to keep
  busy: [1, 0.5, 0.1], // scales every road's rate, morning, dusk, night
  stock: [{ kind: 'hen', n: 6, at: [x, z], r: 2 }, // or area: [x0, x1, z0, z1]
    { kind: 'pig', n: 3, area: [...] }],
  dogs: [{ at: [x, z], r: 5, n: 1, kind: 'cur' }], // kind optional
  cats: [{ at: [x, y, z], a }], // y: the sill or roof it sits on
})
// After the street's sim exists: people walk round the animals, Will cannot
// pass through them, sounds play, and teams stepping aside keep off the
// place's solid boxes (an array, or a function that returns one).
animals.attach(sim, effect, () => world.layout)
// Each frame: will is { x, z, speed }; hour 0 morning, 1 dusk, 2 night;
// dog is a place's own dog, if it has one, which carts stop for.
animals.update(t, dt, will, people, hour, dog)
// For the pointer: everything that can be named, with its card.
things.push(...animals.things())
// On leaving the place:
animals.dispose()
```

### Building on the approach

The road loader spreads construction across frames while the next street is hidden. A new coat uses the existing body for that build. The first body takes longer, so [sculpt.js](sculpt.js) samples it in strips and [sections.js](sections.js) works a few rings at a time; the template is cached only after it finishes. Carts, harnesses and leaders are separate steps. A retired team gets its replacement in stages while it is out of sight.

Use `node tests/world/horse-steps.mjs` to compare staged and direct construction and `node tests/east.mjs` after a build to time the route through the gates in both directions.

### A village street

```js
creatures(root, {
  seed, ground,
  roads: [
    { id: 'through', kind: 'any', path: [[-80, 2], [0, 0], [90, -3]], every: [90, 200], rate: [1, 0.5, 0] },
    { id: 'to-market', kind: 'drove', beasts: 'cattle', n: [3, 5], path: [[-80, 2], [90, -3]], every: [300, 600] },
  ],
  teams: { cart: 1, pack: 1, rider: 1 },
  standing: [{ kind: 'pack', at: [12, 4], a: 1.6, hours: [0] }],
  stock: [{ kind: 'hen', n: 8, at: [6, 9], r: 3 }, { kind: 'goose', n: 5, at: [-20, 8], r: 4 }],
  dogs: [{ at: [4, 6], r: 6 }],
  cats: [{ at: [9.2, 1.1, 5.4], a: Math.PI }],
})
```

### Bankside's lane

Carts between the quay and the lane, a horse standing at the inn door, hens
in a yard, pigs in an alley and a dog:

```js
creatures(root, {
  seed, ground,
  roads: [
    { id: 'quay-up', kind: 'cart', path: [quay, ...lane], every: [60, 140], stands: [{ at: 6, wait: [20, 40], chance: 0.8 }] },
    { id: 'lane-down', kind: 'cart', path: [...lane].reverse().concat([quay]), every: [70, 160] },
  ],
  narrows: [{ x: laneMouth[0], z: laneMouth[1], r: 5 }],
  teams: { cart: 2, rider: 1 },
  standing: [{ kind: 'rider', at: innDoor, a: alongLane, hours: [0, 1] }],
  stock: [{ kind: 'hen', n: 6, area: yard }, { kind: 'pig', n: 2, area: alley }],
  dogs: [{ at: alleyMouth, r: 4, kind: 'mastiff' }],
})
```

Adding `traffic=off` to the address leaves every place's roads empty and no
team standing, for checks that walk Will along fixed lines.

## Coats

Each point of an animal carries three things besides its colour, and
`coatMaterial()` draws the coat from them:

- `coat` (vec3): where the point is in the coat's own pattern. On hair and
  wool it is a place on the body in metres; on feathers it counts feathers
  round and along; on a single feather it is the place across and along, with
  1 in the last number.
- `nap` (vec4): how much hair, wool and feather there is, and how glossy it
  is. Use the names in `naps`: `hair`, `fur`, `wool`, `feather`, `down`,
  `quill`, `horn`, `wet`, `eye`, `bare`, `fleece` (wool in hanging locks) and
  `brindle` (hair with dark streaks). `fleece` and `brindle` are told apart
  from feathers by a third number below 0.2, so keep it there.
- `flow` (vec3): which way the hair or feathers lie.

A geometry without them still draws, as bare skin. Change the material's
cache key when its code changes.

To look at the animals away from the game, run
`node tests/creatures-stage.mjs <folder> hen,goose,swan` for a picture of
each. `turn`, `close`, `lift` and `aim` may follow, to set the camera.

## What is modelled

**Horses** come in three builds from the seed: a heavy cart horse of about
14 to 15 hands, a lighter pack or riding horse of about 13½ to 14½, and a
pony of about 12. The body is one skin over a skeleton. Bone lies close under
it on the head, knees and hocks: a wedge-shaped head with a flat cheek,
nostrils, lips and lidded eyes; a neck with a crest, a windpipe and a groove
between; shoulder blade, breast, barrel, flank, quarters and gaskin; tendons
behind the cannon. The seed also makes a horse fatter or leaner. On a lean one
the ribs and hips show.

Coats are bay, dark bay, brown, chestnut, flaxen chestnut, dun, black, roan,
and grey, either dappled or flea-bitten. Bays, browns and chestnuts are the
commonest. Points shade into the body colour, white markings have uneven
edges, and the legs and belly are dusty. Pack and cart horses may have white
hairs where the harness has rubbed. Manes are long, short or hogged; tails full
or docked. Heavy horses have feather at the heel.

The harness is fitted by finding the skin beneath each strap, so it follows
the build and the condition of the horse. How the saddle, hames and pack frame
are made is a judgement, not taken from a surviving example.

`horse({ coarse })` sets the fineness. Below 1.5 a horse is about 20,000
triangles, for places where Will passes close; above it, about 7,000.

The walk is the four-beat lateral sequence (left hind, left fore, right hind,
right fore) with the head nodding and the barrel swinging in time. Each hoof is
placed by working back from where it stands on the ground, so a planted hoof
does not slide. At a halt the horse rests a hind leg, swishes, flicks its ears,
tosses or lowers its head and sometimes snorts.

**Teams** are made afresh from the seed each time one sets out, so a morning's
horses, carts, loads and carters do not repeat. A team stops for anyone in
front, waits longer for Will, and after a while steps aside to pass someone
who does not move, but only where that side is clear of the place's solid
boxes. Carts are led on foot; riders sit astride and go at a walk.

**Droves** are three to six cattle or eight to fourteen sheep, ahead of a
drover with his dog behind.

**Cattle** stand about 1.15 to 1.25 m at the withers and are lean: hooks, pins
and tail head show, the barrel hangs, and there is a deep brisket with a loose
dewlap. They have cloven hooves with dewclaws, knees and hocks that bend, a wide
poll, a long straight face and a broad wet muzzle. Horns vary in length and
sweep and are dark at the tip; some beasts are polled. Cows have a small udder,
bullocks a sheath. Coats are red, red-brown, black, dun, brindle, pied and
white-faced, with mud on the lower legs.

**Sheep** stand about 60 cm at the shoulder on long thin legs. The fleece is in
locks that hang down the sides, with loose ones along the lower edge, and is
stained below and behind. Faces and legs are bare: white, tan, black or
speckled. Rams have a ridged spiral horn; ewes have short horns or none. Tails
are long. The eye has a slit pupil that lies level.

Cattle and sheep have a near body and a far one (`coarse` above 1). The far one
has about a sixth of the triangles. To graze, the lower neck goes down and the
head opens forward until the nose reaches the ground. `graze()` in `hoofed.js`
works out the bends from the skeleton.

**Dogs** come in four kinds. The numbers are heights at the shoulder.

- *Curs*, 40 to 49 cm: ears pricked, half pricked or tipped over, tail up in a
  sickle or carried low. Coats are smooth or rough, plain, patched, ticked,
  brindled, or black and tan.
- *Mastiffs*, 66 to 74 cm: broad short-muzzled head with loose lips and a
  creased brow, small drop ears, heavy neck with a dewlap. Fawn or brindle,
  with a dark mask that fades out below the eyes, and a leather collar.
- *Spaniels*, 34 to 40 cm: long low-set ears, and longer hair on the chest,
  belly, legs and tail. Liver, or white with liver or black.
- *Hounds* of the greyhound kind, 61 to 67 cm: deep narrow chest, tucked-up
  belly, arched loin, long neck and head, small folded ears, long low tail.

All have a jaw that opens, a wet nose with nostrils, lidded eyes and, on the
full bodies, toes and claws. They nose about their spot or follow their owner,
and get out of the way of Will, of runners and of moving teams. A dog that
carries a bone or a loaf has it between its teeth (`m.mouth`). Patch, the
piebald dog of Cheapside, is a cur in a coat given by `src/cheap/market.js`;
it sets `m.sit` and `m.yelp` before `walk()` to make him sit and bark.

**Cats** are small and short-coated: brown or grey tabby, black, black and
white, sandy red, or tortoiseshell. They sit on a sill or a roof, watch Will
go by and flick their tails. The walking cat is a second body; the same seed
gives both the same coat, size and eyes.

Light bodies (`coarse` 3, used on the surveyed streets) have the same shape
and markings with about a quarter of the triangles. They have no toes, claws
or whiskers.

**Pigs** stand about 65 to 75 cm at the shoulder, narrow, with an arched back,
long legs, a long straight snout with a flat disc, pricked or half-fallen ears
and a mane of bristles from poll to loins. They are rusty, sandy, dark brindle,
black, dirty white with dark spots, or black with a pale band. The snout goes to
the ground to root, and they trot when they bolt. All pigs share one body.

**Hens** are small and mixed in colour, about one in eight of them a cock;
**geese** white, grey or saddled. Pigs, hens and geese feed, walk a few steps,
and scatter from Will, from anyone running and from a moving cart, the birds
with their wings out.

**Pigeons** are rock-dove grey with two dark bars, or the mixed colours of
birds that have long lived near people. They have folded wings for the ground
and open ones for the air. The head stays still while the body walks up to it.

**Swans** and **mallard** are two instanced meshes each, one for near and one
for far. The neck bends at four joints in the shader, so each bird holds its
own differently. What they do is in `src/london/river-life.js`.

**Kites, ravens and gulls** share one set of parts set to different measures.
The shader flies the kites and ravens; the gulls' paths are worked out in
script, a few sums a bird. About a third of the gulls are brown young birds.

## Small creatures

`small.js` puts out the things Will may stop to look at closely: a snail, a
cross spider in its web, a robin, a moth at a lantern, a dor beetle, a toad, a
wasp on a windfall, a red admiral on ivy and a black rat. The models are one
file each in `small/`, built from the grids in `small/kit.js`.

```js
const small = smallLife({ root, ground, free, lamps, seed })
small.update(t, dt, { x, z, speed, y, yaw, hour, rain }) // each frame
small.things(out) // { x, y, z, r, tall, face, doing, look, thing }
small.calm(item, true) // while being watched: no fleeing, best behaviour
small.dispose()
```

At most three are about, of different kinds, chosen by hour and rain (the
`chance` of each file). Each is put 4 to 13 m off, outside the view or beyond
9 m, by an edge for choice, and removed beyond 26 m. Bodies are drawn within
8.5 m, and their posts, webs and bushes within 16 m, so `things()` lists only
what is within 8.5 m. A new model is built a step a frame the first time.

The snail, robin, toad, rat, moth and butterfly are about life size. The
spider and beetle are drawn 1.3 times life and the wasp 1.4 times, to be made
out. The rat is the black rat, since the brown rat had not reached England.
The butterfly sits on ivy because Michaelmas daisies are American and came to
English gardens later.

`node tests/small-life-stage.mjs <folder> snail,toad` photographs them from
35 cm; `node tests/world/small-life.mjs` checks the placing.

## Basis, and what is less certain

- Horse size. The general view of historians of the horse is that most
  working horses in sixteenth-century England were small by modern
  standards, mostly between about 13 and 15 hands (1.32–1.52 m), with the
  great horse kept by the rich for war the exception. I am fairly confident
  of that range; the exact heights here are a judgement within it.
- Carmen were licensed and regulated by the City, and carts were commonly led
  on foot rather than driven from a seat. Two-wheeled carts were the usual
  town vehicle.
- Riding: those who travelled went on horseback; long stirrups and a nearly
  straight leg were the usual seat. The three kinds of rider (gentleman,
  servant on an errand, countryman) are a game choice.
- Cattle and sheep reached London on foot, driven to Smithfield. The small
  flock that sometimes crosses Cheapside westward is a game choice to show a
  drove, not a record of a particular route.
- Pre-improvement cattle and sheep were smaller and more varied than modern
  breeds; the colours here are a spread of what is described for the period,
  not a breed list. The pied cattle and belted pigs may be over-represented.
  The measures, the share of each colour and the share with horns are
  judgements.
- Pigs follow descriptions of pre-improvement English pigs. City orders
  against swine in the streets were repeated, which suggests pigs were still
  kept; they are placed in side lanes.
- Mastiffs were kept as guard dogs and for baiting on Bankside; curs and
  spaniels are attested generally. Heights, proportions and coats are a
  judgement from living dogs of these types; no breed was then kept to a
  written standard.
- Water carts: water-bearers more often carried tankards on foot; a cart with
  a water butt is a plausible load, not a documented one.
- Swans, kites and ravens are described by visitors of the period. The number
  of each, where they keep, and the colours of poultry and pigeons are our
  choice. Their behaviour is that of the same species now.
- Blinkers, bells and brasses are left out because I could not confirm them
  for London carts of the 1590s.
