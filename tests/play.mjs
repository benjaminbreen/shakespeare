// Scripted playtests against the dev server. No build needed.
//
//   node tests/play.mjs "open helen; walk 2; shot close"
//   node tests/play.mjs tests/plays/home.play
//   node tests/play.mjs serve            keep one game open …
//   node tests/play.mjs do "walk 1; shot a"   … and send it commands
//   node tests/play.mjs stop
//
// Options: --size 1360x820  --density 2  --built  --file "release/Will at Home.html"
//          --webkit  --headed  --out review/play  --port 4599
// Run `node tests/play.mjs help` for the commands.
import { start } from './kit.mjs'
import { createServer } from 'node:http'
import { readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs'
import path from 'node:path'

const help = `
open <place> [room] [keep]   city, helen, bank, edge, lab, rose, street, workshop. keep = keep saved walk
reload                       load the same page again after an edit
size <w> <h>                 viewport in CSS pixels
step [n] · wait <seconds>    advance the game
key <key> · use · jump       press a key (use = E, jump = Space)
hold <keys> <seconds>        hold keys, e.g. hold Shift+w 2
hover|focus <selector>       put the pointer on a control, or the focus in it
press <key> [times]          press a key on the focused control, e.g. press ArrowDown 3
pause [seconds]              wait in real time, for a menu animation to finish
walk|run|back|left|right <seconds>
turn <degrees> [tilt]        drag the view as a player would
at <x> <z> [heading] [pitch] put Will at a spot
goto <x> <z> | <name> [run]  walk there with the real controls; reports arrived, blocked or timeout
first|hud|lite on|off · zoom <n>
setting <key> <value> [<key> <value> …]   change settings, e.g. setting camera.fov 60 figures.hair locks
settings [group|changed]     list settings with their ranges and present values
preset <name>                recommended, classic, cinema or light
menu [tab]                   open the settings menu
time morning|dusk|night · weather clear|mist|rain
look <name> [face|bust|body|hands|feet] [around°] [distance]   camera on one person
orbit <name> [part] [views]  turnaround sheet of one person
strip <name> <keys> [n] [every]  hold keys and picture every few frames, e.g. strip run Shift+w 6 3
cam <ex ey ez> <ax ay az> [fov] · free
click <text or selector> · type <selector> <text>
shot <name> · sheet <name> [shots…] [cols=4]
census [n] [seed] [cols] [front|back|side] [place] [weather] [hour] [rank] [key=value]   n generated people on plain ground: sheets census-bodies and census-faces, and a count of the variety
people · state [key] · view · prompt · panel · bench · errors
expect <expression>          JavaScript over s (state), prompt, panel, view, census (the last census, e.g. census.maxShare.exact < 0.1)
see <expression>             JavaScript run in the page, e.g. see document.body.dataset.theme === 'candle'
things [word]                list what the pointer can name in view, e.g. things book
over <name or kind>          put the pointer on the nearest such thing and print its note
point <x> <y> · tip · keep   pointer to a spot of the window; print the note; click to keep it open
`
const onOff = (v) => v !== 'off' && v !== '0' && v !== 'false'
const parts = ['face', 'bust', 'body', 'hands', 'feet']
const rad = (deg) => (Number(deg || 0) * Math.PI) / 180
const unquote = (s) => s.replace(/^(['"])(.*)\1$/, '$2')
function tokens(line) {
  return [...line.matchAll(/"([^"]*)"|'([^']*)'|(\S+)/g)].map((m) => m[1] ?? m[2] ?? m[3])
}
const commands = {
  open: (g, [place, room, keep]) => g.open(place, room === 'keep' ? '' : room, { keep: keep === 'keep' || room === 'keep' }),
  reload: (g) => g.reload(),
  size: async (g, [w, h]) => {
    await g.page.setViewportSize({ width: +w, height: +h })
    await g.page.waitForTimeout(80)
    await g.steps(4)
  },
  step: (g, [n = 1]) => g.steps(+n),
  wait: (g, [s = 1]) => g.seconds(+s),
  key: (g, [k]) => g.key(k),
  use: (g) => g.key('e', 4),
  jump: (g) => g.key('Space'),
  hold: (g, [keys, s = 1]) => g.hold(keys.split('+'), +s),
  walk: (g, [s = 1]) => g.hold('w', +s),
  run: (g, [s = 1]) => g.hold(['Shift', 'w'], +s),
  back: (g, [s = 1]) => g.hold('s', +s),
  left: (g, [s = 1]) => g.hold('a', +s),
  right: (g, [s = 1]) => g.hold('d', +s),
  turn: (g, [deg, tilt = 0]) => g.turn(+deg, +tilt),
  at: (g, [x, z, heading = 0, pitch = 0.048]) => g.at(+x, +z, +heading, +pitch),
  goto: (g, a) => {
    const run = a.includes('run')
    const rest = a.filter((s) => s !== 'run')
    return isNaN(+rest[0])
      ? g.goto(rest[0], { run, within: +rest[1] || undefined })
      : g.goto([+rest[0], +rest[1]], { run, within: +rest[2] || undefined })
  },
  first: (g, [v]) => g.set({ first: onOff(v) }),
  hud: (g, [v]) => g.set({ hud: onOff(v) }),
  lite: (g, [v]) => g.set({ lite: onOff(v) }),
  zoom: (g, [n]) => g.set({ zoom: +n }),
  async setting(g, a, log) {
    const values = {}
    for (let i = 0; i + 1 < a.length; i += 2) values[a[i]] = a[i + 1]
    const r = await g.setting(values)
    if (!r.ok) throw new Error((r.errors || [r.error]).join('; '))
    log('set ' + Object.entries(values).map(([k, v]) => `${k} = ${v}`).join(', ') + (r.reload ? ' · figures rebuilt' : ''))
  },
  async preset(g, [name], log) {
    const r = await g.preset(name)
    if (!r?.ok) throw new Error(r?.error || 'no such preset')
    log('preset ' + name + (r.reload ? ' · figures rebuilt' : ''))
  },
  async settings(g, [which], log) {
    const all = await g.settings()
    for (const group of all) {
      if (which && which !== 'changed' && which !== group.id) continue
      const rows = group.settings.filter((i) => which !== 'changed' || i.value !== i.default)
      if (!rows.length) continue
      log(`${group.title}`)
      for (const i of rows) {
        const range =
          i.type === 'range' ? `${i.min}–${i.max}` : i.type === 'select' ? i.options.map((o) => o.value).join('|') : 'on|off'
        log(`  ${i.key} = ${i.value}${i.value !== i.default ? ` (default ${i.default})` : ''}  [${range}]  ${i.label}`)
      }
    }
  },
  menu: (g, [tab]) => g.page.evaluate((t) => window.gameSettings.open(t), tab),
  time: (g, [name]) => g.time(name),
  weather: (g, [name]) => g.weather(name),
  look: (g, [name, ...rest]) => {
    const part = parts.includes(rest[0]) ? rest.shift() : 'face'
    return g.follow(name, part, { around: rad(rest[0]), distance: +rest[1] || undefined, rise: +rest[2] || 0 })
  },
  orbit: (g, [name, part = 'body', views = 8]) => g.orbit(name, part, +views),
  strip: (g, [name, keys, count = 6, every = 4]) => g.strip(name, keys.split('+'), +count, +every),
  cam: (g, a) => g.cam(a.slice(0, 3).map(Number), a.slice(3, 6).map(Number), +a[6] || 51),
  free: (g) => g.free(),
  click: async (g, a, log, rest) => log('clicked ' + (await g.click(unquote(rest)))),
  type: (g, [selector], log, rest) => g.type(selector, unquote(rest.slice(selector.length).trim())),
  // Put the pointer on something, or the focus in it, as a player would.
  hover: async (g, a, log, rest) => {
    await g.page.hover(unquote(rest))
    await g.steps(2)
  },
  focus: async (g, a, log, rest) => {
    await g.page.focus(unquote(rest))
    await g.steps(2)
  },
  // Real time, for a menu animation to finish. Game time does not move.
  pause: async (g, [s = 0.8]) => {
    await g.page.waitForTimeout(+s * 1000)
    await g.steps(1)
  },
  press: async (g, [k, n = 1]) => {
    for (let i = 0; i < +n; i++) await g.page.keyboard.press(k)
    await g.steps(2)
  },
  shot: (g, [name = 'shot']) => g.shot(name),
  sheet: (g, [name, ...rest]) => {
    const cols = rest.find((s) => /^cols=/.test(s))
    const names = rest.filter((s) => !/^cols=/.test(s))
    return g.sheet(name, names.length ? names : undefined, { columns: cols ? +cols.slice(5) : 4 })
  },
  async census(g, a, log) {
    const view = ['front', 'back', 'side'].find((v) => a.includes(v))
    const [n, seed, cols] = a.filter((v) => !isNaN(+v)).map(Number)
    // Any other words are the generator's context: a place, the weather, an
    // hour, a rank, or key=value for anything else (trade=Waterman).
    const where = {}
    for (const w of a.filter((v) => isNaN(+v) && !['front', 'back', 'side'].includes(v))) {
      if (w.includes('=')) where[w.split('=')[0]] = w.split('=').slice(1).join('=').replace(/_/g, ' ')
      else if (['bank', 'city', 'east', 'court', 'village', 'helens'].includes(w)) where.place = w
      else if (['clear', 'rain', 'mist'].includes(w)) where.weather = w
      else if (['morning', 'noon', 'evening', 'night'].includes(w)) where.hour = w
      else if (w === 'women' || w === 'men') where.female = w === 'women'
      else where.rank = w
    }
    await g.census(n || 60, seed || 1, cols || 12, view, where)
  },
  async people(g, a, log) {
    const all = await g.people()
    const me = all[0]
    for (const p of all.sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z)))
      log(
        `${p.name.padEnd(10)} ${String(p.job || p.kind).padEnd(12)} ${Math.hypot(p.x - me.x, p.z - me.z).toFixed(1)} m  at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}${p.shown ? '' : '  (hidden)'}`,
      )
  },
  async state(g, [key], log) {
    const s = await g.state()
    const brief = ({ doors, plots, city, profiles, ...rest }) => ({
      ...rest,
      city: city && { stage: city.stage, models: city.models, heard: city.heard, held: city.props?.held, actors: city.actors?.length },
    })
    log(JSON.stringify(key ? key.split('.').reduce((o, k) => o?.[k], s) : brief(s), (k, v) => (typeof v === 'number' ? +v.toFixed(3) : v)))
  },
  view: async (g, a, log) => log(JSON.stringify(await g.view())),
  prompt: async (g, a, log) => log('E: ' + ((await g.prompt()) || '(nothing offered)')),
  panel: async (g, a, log) => log((await g.panel()) || '(no panel open)'),
  bench: (g) => g.bench(),
  errors: (g, a, log) => log(g.errors.length ? g.errors.join('\n') : 'no errors'),
  async expect(g, a, log, expr) {
    const ok = new Function('s', 'prompt', 'panel', 'view', 'census', 'return (' + expr + ')')(
      await g.state(),
      await g.prompt(),
      await g.panel(),
      await g.view(),
      g.lastCensus,
    )
    if (!ok) throw Error('Expected ' + expr)
    log('ok ' + expr)
  },
  // The same, with the expression run in the page: it can read the document
  // and window.gameSettings.
  async see(g, a, log, expr) {
    if (!(await g.page.evaluate('Boolean(' + expr + ')'))) throw Error('Expected in the page ' + expr)
    log('ok ' + expr)
  },
  // Print what an expression comes to in the page.
  async js(g, a, log, expr) {
    log(JSON.stringify(await g.page.evaluate(expr)))
  },
  // What the pointer can name. `things` lists what is in view, `over` puts
  // the pointer on one of them by name or kind, `point` on a spot of the
  // window, `tip` prints the note on show and `keep` clicks to hold it open.
  async things(g, [filter = ''], log) {
    const all = await g.page.evaluate('window.playtest.things()')
    const want = filter.toLowerCase()
    const rows = all
      .filter((q) => q.seen && (q.name + ' ' + q.kind).toLowerCase().includes(want))
      .sort((m, n) => m.distance - n.distance)
    log(`${all.length} named things here, ${rows.length} in view${want ? ' matching ' + filter : ''}`)
    for (const q of rows.slice(0, 40))
      log(`${q.name.padEnd(30)} ${String(q.kind).padEnd(22)} ${q.distance.toFixed(1).padStart(5)} m  at ${Math.round(q.x)}, ${Math.round(q.y)}`)
  },
  async point(g, [x, y], log) {
    await g.page.mouse.move(+x, +y)
    await g.steps(3)
    await g.page.waitForTimeout(260)
    await g.steps(2)
    await commands.tip(g, [], log)
  },
  async over(g, a, log, rest) {
    const want = unquote(rest).toLowerCase()
    const all = await g.page.evaluate('window.playtest.things()')
    const found = all
      .filter((q) => q.seen && (q.name + ' ' + q.kind).toLowerCase().includes(want))
      .sort((m, n) => m.distance - n.distance)[0]
    if (!found) throw Error('Nothing in view called ' + rest)
    await commands.point(g, [found.x, found.y], log)
  },
  async tip(g, a, log) {
    const t = await g.page.evaluate('window.playtest.tip()')
    log(t ? `tip: ${t.kind} · ${t.name}${t.also ? ' · ' + t.also : ''}${t.by ? ' · ' + t.by : ''}${t.note ? ' — ' + t.note : ''}${t.link ? ' [' + t.link + ']' : ''}${t.held ? ' (kept open)' : ''}` : 'tip: none')
  },
  async keep(g, a, log) {
    const at = await g.page.evaluate('(() => { const r = document.getElementById("tip").getBoundingClientRect(); return [r.left - 20, r.top - 16] })()')
    await g.page.mouse.down()
    await g.page.mouse.up()
    await g.steps(3)
    await commands.tip(g, [], log)
    return at
  },
  help: (g, a, log) => log(help.trim()),
}

// Run a script. A failed command stops the script and reports where.
async function play(game, text, log) {
  const lines = text
    .split(/[\n;]/)
    .map((s) => s.replace(/(^|\s)#(\s.*)?$/, '').trim())
    .filter(Boolean)
  const before = game.errors.length
  game.log = log
  for (const line of lines) {
    const [name, ...args] = tokens(line)
    const command = commands[name]
    if (!command) throw Error('Unknown command: ' + line)
    try {
      await command(game, args, log, line.slice(name.length).trim())
    } catch (e) {
      throw Error(`${line} → ${e.message.split('\n')[0]}`)
    }
  }
  if (game.errors.length > before) throw Error(game.errors.length - before + ' page error(s). See above.')
}

const argv = process.argv.slice(2)
const flag = (name, fallback) => {
  const i = argv.indexOf('--' + name)
  if (i < 0) return fallback
  const [, value] = argv.splice(i, 2)
  return value
}
const toggle = (name) => {
  const i = argv.indexOf('--' + name)
  if (i >= 0) argv.splice(i, 1)
  return i >= 0
}
const size = flag('size', '1360x820').split('x').map(Number)
const options = {
  size,
  density: +flag('density', 1),
  out: flag('out', 'review/play'),
  source: flag('file') || (toggle('built') ? 'built' : 'dev'),
  engine: toggle('webkit') ? 'webkit' : 'chromium',
  headed: toggle('headed'),
}
const port = +flag('port', 4599)
const pidFile = path.join(options.out, '.session')
const [mode = 'help', ...rest] = argv

if (mode === 'help') console.log(help.trim())
else if (mode === 'serve') {
  const game = await start(options)
  let busy = Promise.resolve()
  const server = createServer((req, res) => {
    let body = ''
    req.on('data', (c) => (body += c))
    req.on('end', () => {
      if (req.url === '/stop') {
        res.end('stopped\n')
        server.close()
        game.close().then(() => {
          rmSync(pidFile, { force: true })
          process.exit(0)
        })
        return
      }
      // One script at a time, in the order received.
      busy = busy.then(async () => {
        const out = []
        const log = (s) => out.push(String(s))
        try {
          await play(game, body, log)
        } catch (e) {
          out.push('FAILED ' + e.message)
          res.statusCode = 500
        }
        res.end(out.join('\n') + '\n')
      })
    })
  })
  server.listen(port, '127.0.0.1', () => {
    writeFileSync(pidFile, String(port))
    console.log('Playtest session on port ' + port + '. Send commands with: node tests/play.mjs do "…"')
  })
} else if (mode === 'do' || mode === 'stop') {
  const to = existsSync(pidFile) ? +readFileSync(pidFile, 'utf8') : port
  const text = rest[0] === '-' ? readFileSync(0, 'utf8') : rest.join(' ')
  const body = existsSync(text) ? readFileSync(text, 'utf8') : text
  try {
    const r = await fetch('http://127.0.0.1:' + to + (mode === 'stop' ? '/stop' : '/run'), { method: 'POST', body })
    process.stdout.write(await r.text())
    if (!r.ok) process.exitCode = 1
  } catch {
    console.error('No playtest session is running. Start one with: node tests/play.mjs serve')
    process.exitCode = 1
  }
} else {
  const text = existsSync(mode) ? readFileSync(mode, 'utf8') : [mode, ...rest].join(' ')
  const game = await start(options)
  try {
    await play(game, text, console.log)
  } catch (e) {
    console.error('FAILED ' + e.message)
    process.exitCode = 1
  } finally {
    await game.close()
  }
}
