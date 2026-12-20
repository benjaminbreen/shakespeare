// Render the original 48 Londoners, a saved cast or a new street sample.
//   node tests/portraits.mjs --out review/first
//   node tests/portraits.mjs --seeds 3087,16974,29318 --views bare-side,clay-three --fine
//   node tests/portraits.mjs --live 200 --batch 40 --out review/new
//   node tests/portraits.mjs --expressions --seeds 3087,16974 --views dressed-front --fine
//   node tests/portraits.mjs --input review/new/profiles.json --age 8,18,55 --seeds 3087
// "bare" hides hats and hair. "clay" also removes facial hair and pigment.
// An age override keeps the original build and clothes for comparing heads.
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { start } from './kit.mjs'

const { values } = parseArgs({
  options: {
    out: { type: 'string', default: 'review/portraits' },
    views: { type: 'string', default: 'bare-side,dressed-front,dressed-three' },
    input: { type: 'string' },
    live: { type: 'string' },
    seeds: { type: 'string' },
    age: { type: 'string' },
    batch: { type: 'string', default: '48' },
    fine: { type: 'boolean' },
    expressions: { type: 'boolean' },
  },
})
const { out, fine = false, live, input } = values
const poses = values.expressions ? [
  ['Rest', { smile: 0 }],
  ['Smile', { emotion: 'warm', smile: 0.63 }],
  ['Wary', { emotion: 'wary', gaze: -0.52 }],
  ['Speech', { jaw: 0.81, brow: 0.43 }],
  ['Blink', { blink: 1 }],
] : [['', undefined]]
const turns = { front: 0, three: 0.7, side: Math.PI / 2 }
const views = values.views.split(',').map((name) => {
  if (!/^(bare|dressed|clay)-(front|three|side)$/.test(name)) throw Error('Invalid portrait view ' + name)
  const [style, angle] = name.split('-')
  return { name, turn: turns[angle], bare: style === 'bare', clay: style === 'clay' }
})
function integer(s, lo, hi) {
  const n = Number(s)
  if (!Number.isInteger(n) || n < lo || n > hi) throw Error(`Expected an integer from ${lo} to ${hi}, got ${s}`)
  return n
}
const batch = integer(values.batch, 1, 96)
const ages = values.age?.split(',').map((s) => integer(s, 4, 79))
if (input && live) throw Error('Choose either --input or --live')
const count = live === undefined ? 0 : integer(live, 1, 10000)
// The first 48 census profiles at seed 1 from fe229d2. A seed alone no
// longer reproduces their original ages, jobs and clothing.
const fixture = input ?? new URL('./fixtures/portraits.json', import.meta.url)
const saved = count ? null : JSON.parse(readFileSync(fixture, 'utf8'))
const game = await start({ size: [240, 280], out, hmr: false })
const run = (fn, data) => game.page.evaluate(fn, data)
try {
  await game.open('bank')
  await game.set({ hud: false, period: 0, weather: 0 })
  await game.seconds(3)
  let rows = saved ?? (await run((n) => window.playtest.census.sample(n, 1), count))
  if (values.seeds) {
    const cast = rows
    rows = values.seeds.split(',').flatMap((s) => {
      const found = cast.filter((r) => r.seed === Number(s))
      if (!found.length) throw Error('Missing portrait seed ' + s)
      return found
    })
  }
  if (ages) rows = rows.flatMap((row) => ages.map((age) => ({ ...row, age })))
  if (!rows.length) throw Error('Empty portrait cast')
  for (const { seed, kind, age } of rows) {
    if (!Number.isSafeInteger(seed) || !/^[a-z]+$/i.test(kind) || !Number.isFinite(age))
      throw Error('Invalid portrait profile. Expected a numeric seed, a kind and an age.')
  }
  const manifest = resolve(out, 'profiles.json')
  if (!input || manifest !== resolve(input)) writeFileSync(manifest, JSON.stringify(rows, null, 2) + '\n')
  for (let offset = 0; offset < rows.length; offset += batch) {
    const group = rows.slice(offset, offset + batch)
    const suffix = rows.length > batch ? '-' + String(1 + offset / batch).padStart(2, '0') : ''
    for (const { name, turn, bare, clay } of views) {
      const names = [], captions = {}
      const sheet = name + (fine ? '-fine' : '') + (values.expressions ? '-expressions' : '') + suffix
      await run(([data, options]) => void window.playtest.census.replay(data, options), [group, { fine, bare, clay }])
      for (const [i, row] of group.entries()) {
        for (const [pose, acting] of poses) {
          const opts = acting && { reacting: true, reset: true, ...acting }
          await run(([i, angle, opts]) => window.playtest.census.show(i, 'head', angle, opts), [i, turn, opts])
          const tile = `${sheet}-${offset + i}-${row.seed}` + (pose && '-' + pose)
          await game.shot(tile, { quiet: true, settle: names.length ? 2 : 8 })
          if (game.errors.length) throw Error(game.errors.join('\n'))
          names.push(tile)
          captions[tile] = `<b>${row.seed}</b> ${pose || row.kind} · ${row.age}`
        }
      }
      await game.sheet(sheet, names, { width: 240, columns: values.expressions ? poses.length : 8, captions })
      game.shots.clear()
      await run(() => window.playtest.census.stop())
    }
  }
} finally {
  await game.close()
}
