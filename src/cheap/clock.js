// The City's people as a place for the town engine (src/town/): the
// market's cast and road, the hill down to Paul's Wharf as a second zone,
// the words people use for greetings and bumps, and the City's story
// (story.js) as the scenario.
import { population } from '../town/population.js'
import { limitsFor } from '../world/limits.js'
import { lanes } from './course.js'
import { roster } from './folk.js'
import { answer, pairs, calls, chat } from './tales.js'
import { hillZone, hillNames } from './hill.js'
import { story } from './story.js'

// The market's rectangle. People of the market keep inside it; Will may
// walk on where the place opens beyond it.
export const bounds = limitsFor('city')

// What the town engine says on the City's behalf. 'neighbours' is the
// record in tales.js behind these lines.
const voice = {
  source: 'neighbours',
  known: (s) =>
    s.memory.wrong
      ? 'Mind my shoulder this time, Will.'
      : s.memory.favour
        ? 'Well met, Will! I owe you a good turn.'
        : 'Here’s my poet come again.',
  met: (s, friend, period) => (period ? 'Good even, ' : 'Good morrow, ') + friend.name + '!',
  bump: (s, moving) =>
    !moving
      ? 'Your pardon, sir! I never saw you there.'
      : s.memory.wrong > 1
        ? 'Again, Will? Am I your parish post?'
        : answer[s.humour],
  stir: {
    sweep: 'Off, you thieves! Leave one crumb for my broom!',
    porter: 'Make a lane there! A lane!',
  },
}

// Everything the engine needs to run the City's people.
export function city({ seed, player, wardrobe, solids, memories, hear, hit, record, effect, announce }) {
  const cast = roster(seed, wardrobe, memories).map((row) => ({ ...row, topic: chat[row.name][0] }))
  return {
    seed,
    player,
    cast,
    memories,
    solids,
    bounds,
    // The booths come down after the market morning.
    layout: (period) => solids.filter((b) => !period || !b.booth),
    zones: [
      { id: 'market', road: (layout) => lanes(layout), pairs, calls, cries: 'any' },
      // The south walk keeps its own routes, talk and random numbers
      // (hill.js), so the market behaves as it did before it came.
      { ...hillZone(seed, solids), members: hillNames, giveWay: true, cries: 'near', talk: { chatAt: 3.1, cryAt: 2.2 } },
    ],
    voice,
    scenario: (town) => story(town, announce),
    hear,
    hit,
    record,
    effect,
  }
}

export function community(args) {
  return population(city(args))
}
