// A town for a place as src/places/place.js describes it: Bankside, St
// Helen's, the generated walks and the houses in them. The place gives
// its ground through free, groundAt and roomAt, its climbing through
// course, its people through folk(), and what talking to one of them
// does through talk(). The City builds its own town on the same engine,
// with its story (src/cheap/street.js).
import { town } from './index.js'
import { road } from './road.js'
import { business } from './trade.js'

// Generous outer limits. The place's own `free` holds Will and its people.
const everywhere = { minX: -1e4, maxX: 1e4, minZ: -1e4, maxZ: 1e4 }

// `people` is what folk() gave: { cast, streets: { pairs, calls }, voice,
// card }, as src/town/README.md describes. `talk(s)` opens a conversation
// with a person; `trade(figure, s)` gives their work pose and goods.
export function settle(place, { actor, shadow, ui, seed, memories = {}, people = {}, goods, talk, trade }) {
  const solids = () => place.solids ?? place.blocks
  const indoors = (x, z) => {
    const room = place.roomAt(x, z)
    return !!room && !room.outside
  }
  return town({
    seed,
    player: actor.profile,
    cast: people.cast || [],
    memories,
    solids: solids(),
    layout: solids,
    bounds: everywhere,
    zones: [
      { id: place.id },
      // Everyone lives on the place's own ground, which is rarely a
      // rectangle: the quay, a lane between hedges, a house's rooms.
      {
        id: 'streets',
        members: () => true,
        open: (x, z, r) => place.free(x, z, r),
        road: (layout) => road(layout),
        giveWay: true,
        cries: 'near',
        ...people.streets,
      },
    ],
    voice: people.voice,
    root: place.stage ?? place.root,
    actor,
    shadow,
    ui,
    ground: {
      free: (x, z, r, y) => place.free(x, z, r, y),
      floor: (x, z) => place.groundAt(x, z, true),
      height: (x, z) => place.groundAt(x, z, true),
      room: (x, z) => place.roomAt(x, z),
      indoors,
    },
    entries: place.entries,
    goods,
    site: place.district ?? place,
    household: place.household,
    climb: { course: place.course || undefined },
    trade: trade || ((figure, s) => business(figure, s.carry ? 'books' : s.job, s.d.personalSeed ?? s.d.slot)),
    card: people.card,
    talk,
    scene: { shown: place.shown && ((s, eye) => place.shown(s, eye)) },
  })
}
