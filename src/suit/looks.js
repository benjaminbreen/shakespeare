// What each of the seven, and the two who sued them, looks like: the same
// figure in the street and on the stage. No portrait of them survives but
// Will's and Burbage's, and all of it here is invented.
import { londoner, roll, schemes } from '../people.js'
import { byId } from './men.js'

const written = {
  // Will's own figure, as he is first dressed.
  will: () => roll.find((d) => d.kind === 'will'),
  burbage: () => ({
    ...roll[10],
    age: 26,
    height: 176,
    shoulders: 0.33,
    weight: 0.13,
    skin: '#e6b287',
    hair: '#39231e',
    hairStyle: 'curl',
    beard: 'pointed',
    hat: 'none',
    collar: 'ruff',
    outfit: 'velvet',
    colors: schemes('velvet')[0],
    breeches: 'trunk',
  }),
}
const made = new Map()
export function lookOf(id) {
  if (!made.has(id)) {
    const { look, name, title } = byId[id]
    let d
    if (written[id]) d = { ...written[id](), name }
    else {
      const { seed, age, trade = 'Player', ...rest } = look
      d = { ...londoner(seed, { kind: 'player', trade, age, place: 'city' }), carry: 'none', aid: 'none', ...rest, name }
    }
    if (title) d.job = title
    made.set(id, d)
  }
  return made.get(id)
}
