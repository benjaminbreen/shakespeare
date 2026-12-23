// Every check, one after another, with one line for each.
//
//   npm run check                 all of them (build first: npm run build)
//   npm run check -- world plays  only the named groups
//   npm run check -- --list       the groups and what is in them
//
// A check passes when it exits cleanly and prints no failure line. Its
// output is kept in review/checks/<name>.log. The film and preview scripts
// under tests/ make pictures for review and are not checks, so they are
// not run here.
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
const unknown = asked.filter((g) => !groups[g])
if (unknown.length) {
  console.error('No group called ' + unknown.join(', ') + '. Groups: ' + Object.keys(groups).join(', '))
  process.exit(2)
}
const chosen = asked.length ? asked : Object.keys(groups)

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
const failures = []
let count = 0
for (const group of chosen)
  for (const [name, command] of groups[group]) {
    const result = await run(name, command)
    count++
    console.log((result.failed ? 'FAIL  ' : 'pass  ') + name.padEnd(22) + result.seconds + 's')
    if (result.failed) failures.push(name)
  }
console.log(
  failures.length
    ? failures.length + ' of ' + count + ' failed: ' + failures.join(', ') + '. See review/checks/.'
    : 'All ' + count + ' checks passed.',
)
process.exit(failures.length ? 1 : 0)
