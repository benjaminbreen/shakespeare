// The checks, one line for each.
//
//   npm run check                 the short set: about a minute, no build needed
//   npm run check -- world plays  the named groups, or single checks by name
//   npm run check -- all          everything (npm run build first); only for a big change
//   npm run check -- --list       the groups and what is in them
//
// The short set is enough for everyday work. One that fails is run once more
// by itself, since a busy computer upsets the timed ones. Its output is kept
// in review/checks/<name>.log.
import { spawn } from 'node:child_process'
import { mkdir, writeFile } from 'node:fs/promises'
import { readdirSync } from 'node:fs'

const node = (file, ...args) => ['node', 'tests/' + file, ...args]
const each = (dir, suffix) =>
  readdirSync('tests/' + dir)
    .filter((f) => f.endsWith(suffix))
    .sort()
const groups = {
  // Plain logic with no browser: the clock, the save, ids, ground, the frame budget.
  world: [
    ...each('world', '.mjs').map((f) => ['world-' + f.slice(0, -4), node('world/' + f)]),
    ['street-layout', node('street-layout.mjs')],
    ['street-rooms', node('street-rooms.mjs')],
  ],
  // The writing system. stored.mjs is a helper, not a check.
  writing: each('writing', '.mjs')
    .filter((f) => f !== 'stored.mjs')
    .map((f) => ['writing-' + f.slice(0, -4), node('writing/' + f)]),
  // Walking each place, saving and reloading.
  walk: [
    ['walk', node('walk.mjs')],
    ['street-doors', node('street-doors.mjs')],
    ['atlas', node('atlas.mjs')],
    ['flight', node('flight.mjs')],
    ['streets', node('streets.mjs')],
    ['road-life', node('road-life.mjs')],
    ['streaming', node('streaming.mjs')],
    ['street-lots', node('street-lots.mjs')],
    ['storeys', node('storeys.mjs')],
    ['house-life', node('house-life.mjs')],
    ['tableware', node('tableware.mjs')],
    ['vitality', node('vitality.mjs')],
    ['east', node('east.mjs')],
    ['west-flow', node('west.mjs', 'flow')],
    ['west', node('west.mjs')],
    ['chain', node('chain.mjs')],
    ['home', node('home.mjs')],
    ['houses', node('houses.mjs')],
    ['court', node('court.mjs')],
    ['hands', node('hands.mjs')],
    ['agility', node('agility.mjs')],
    ['camera', node('camera.mjs')],
    // Will in plain sight, whichever way he faces, in every kind of room.
    ['indoors', node('indoors.mjs')],
    ['finish', node('finish.mjs')],
    ['light-setting', node('light-setting.mjs')],
    ['unroll', node('unroll.mjs')],
    ['street-light', node('street-light.mjs')],
    ['masonry', node('masonry.mjs')],
    ['magpie', node('magpie.mjs', '--file')],
    ['light-fingers', node('light-fingers.mjs', '--file')],
    ['scaffold-grab', node('scaffold-grab.mjs', 'release/The Western Walk.html')],
    ['places-layout', node('places.mjs', 'layout')],
    ['places', node('places.mjs')],
    ['light', node('light.mjs')],
    ['hearing', node('hearing.mjs')],
    ['sound-scenes', node('sound-scenes.mjs')],
    ['web', node('web.mjs')],
    // Opens in slices, dressed and with its shaders built; vertices packed.
    ['loading', node('loading.mjs')],
    ['title', node('title.mjs')],
    // Nothing overlaps, one prompt at a time, messages in turn.
    ['screen', node('screen.mjs')],
    ['calm-screen', node('calm-screen.mjs')],
    ['front', node('front.mjs')],
    ['south', node('south.mjs')],
    ['bankside', node('bankside.mjs')],
    ['bridge', node('bridge.mjs')],
    ['swimming', node('swimming.mjs')],
    ['strand', node('strand.mjs')],
    // Out of Southwark on foot and out of London by water.
    ['country', node('country.mjs')],
  ],
  // The City's people, market and chase.
  city: [
    ['town', node('town.mjs')],
    ['continuity', node('continuity.mjs')],
    // Capture this build's collision map before exercising its residents.
    ['cheap', node('cheap.mjs')],
    ['hill', node('hill.mjs')],
    ['cheap-flow', node('cheap-flow.mjs')],
    ['west-paths', node('west-paths.mjs', '--bounds')],
    ['street', node('street.mjs')],
    ['encounters', node('encounters.mjs')],
    // A theft seen and unseen, the constable, and a change of hat.
    ['trouble', node('trouble.mjs')],
  ],
  // Scripted playtests.
  plays: each('plays', '.play').map((f) => ['play-' + f.slice(0, -5), node('play.mjs', 'tests/plays/' + f)]),
  rose: [
    ['rose-measure', node('rose-measure.mjs')],
    ['rose', node('rose.mjs')],
    ['rose-stage', node('rose-stage.mjs')],
  ],
  // Bodies, clothes, movement and the workshop.
  figures: ['character-motion', 'faces', 'cloaks', 'wardrobe', 'drape', 'figures', 'footing', 'gait', 'leaps', 'props', 'score', 'stature', 'lab', 'workshop', 'workshop-motion'].map(
    (name) => [name, node(name + '.mjs')],
  ),
}

const asked = process.argv.slice(2)
if (asked.includes('--list')) {
  for (const [name, list] of Object.entries(groups)) console.log(name + ': ' + list.map(([n]) => n).join(', '))
  process.exit(0)
}
// Left out of the short set: these take from ten seconds to two minutes.
const slow = new Set(
  ['heart-layers', 'close-views', 'outbuildings', 'small-life', 'still', 'drops', 'crowd', 'street-animals', 'yards', 'undergrowth', 'sward'].map((n) => 'world-' + n),
)
const every = Object.values(groups).flat()
const named = (n) => every.filter(([name]) => name === n)
const short = [
  ...groups.world.filter(([n]) => !slow.has(n)),
  ...['writing-scenes', 'writing-conversation', 'faces', 'play-home', 'play-city'].flatMap(named),
]
const unknown = asked.filter((g) => g !== 'all' && !groups[g] && !named(g).length)
if (unknown.length) {
  console.error('No group or check called ' + unknown.join(', ') + '. Groups: all, ' + Object.keys(groups).join(', '))
  process.exit(2)
}
const chosen = !asked.length ? short : asked.includes('all') ? every : asked.flatMap((g) => groups[g] || named(g))

function run(name, [command, ...args]) {
  return new Promise((resolve) => {
    const started = Date.now()
    let text = ''
    const child = spawn(command, args, { stdio: ['ignore', 'pipe', 'pipe'] })
    child.stdout.on('data', (d) => (text += d))
    child.stderr.on('data', (d) => (text += d))
    child.on('close', async (code) => {
      await writeFile('review/checks/' + name + '.log', text)
      const failed = code !== 0 || /^! |FAILED|AssertionError/m.test(text)
      if (failed && process.env.CI) console.error(text)
      resolve({ name, failed, seconds: Math.round((Date.now() - started) / 1000) })
    })
  })
}

await mkdir('review/checks', { recursive: true })
const report = (r) => console.log((r.failed ? 'FAIL  ' : 'pass  ') + r.name.padEnd(22) + r.seconds + 's')
const waiting = [...chosen], again = [], failures = []
// Some checks read the collision map that cheap writes, so it goes first.
const first = waiting.findIndex(([n]) => n === 'cheap')
if (first >= 0) {
  const check = waiting.splice(first, 1)[0], result = await run(...check)
  if (result.failed) again.push(check)
  else report(result)
}
await Promise.all(
  Array.from({ length: 4 }, async () => {
    while (waiting.length) {
      const check = waiting.shift(), result = await run(...check)
      if (result.failed) again.push(check)
      else report(result)
    }
  }),
)
for (const check of again) {
  const result = await run(...check)
  report(result)
  if (result.failed) failures.push(result.name)
}
console.log(
  failures.length
    ? failures.length + ' of ' + chosen.length + ' failed: ' + failures.join(', ') + '. See review/checks/.'
    : 'All ' + chosen.length + ' checks passed.',
)
process.exit(failures.length ? 1 : 0)
