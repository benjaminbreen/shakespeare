// Shared browser session for playtests and checks. By default it serves the
// sources with Vite, so no build is needed between an edit and a look.
//
//   const game = await start()
//   await game.open('helen')
//   await game.hold('w', 2)
//   await game.shot('close')
//   await game.close()
//
// Time is stepped by hand at a fixed rate. The same script gives the same
// pictures on every run.
import { chromium, webkit } from 'playwright'
import { mkdirSync, readFileSync, existsSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import path from 'node:path'

const pages = { lab: '/lab.html', street: '/lab.html?street', workshop: '/lab.html?workshop', rose: '/rose.html' }
const files = {
  lab: 'Character Lab',
  street: 'The Street',
  workshop: 'Workshop',
  rose: 'The Rose',
}
const hours = ['morning', 'dusk', 'night']
const skies = ['clear', 'mist', 'rain']
// Count how varied a company of generated people is. `rows` are their profiles.
const tally = (rows, pick) => {
  const out = {}
  for (const r of rows) out[pick(r) ?? '-'] = (out[pick(r) ?? '-'] || 0) + 1
  return Object.fromEntries(Object.entries(out).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)))
}
const bands = (rows, pick, edges, unit = '') => {
  const names = edges.map((e, i) => (i === edges.length - 1 ? e + unit + '+' : e + '–' + (edges[i + 1] - 1) + unit))
  const out = Object.fromEntries(names.map((k) => [k, 0]))
  for (const r of rows) {
    const v = pick(r)
    let i = edges.findLastIndex((e) => v >= e)
    out[names[Math.max(i, 0)]]++
  }
  return out
}
const top = (counts, n) => Math.max(0, ...Object.values(counts)) / n
export function census(rows) {
  const n = rows.length
  const key = (...f) => (r) => f.map((k) => (Array.isArray(r[k]) ? r[k].join('') : r[k])).join(' · ')
  const exact = tally(rows, key('outfit', 'hat', 'collar', 'colors'))
  const near = tally(rows, key('outfit', 'hat'))
  const layered = tally(rows, key('outfit', 'hat', 'collar', 'outer'))
  const shape = tally(rows, (r) => [r.outfit, r.hat, r.collar, r.outer || 'none', r.apron !== 'none' && r.apron ? 'apron ' + r.apron : r.breeches].join(' · '))
  const c = {
    n,
    women: rows.filter((r) => r.female).length,
    outfit: tally(rows, (r) => r.outfit),
    hat: tally(rows, (r) => r.hat),
    collar: tally(rows, (r) => r.collar),
    breeches: tally(rows, (r) => r.breeches),
    shoes: tally(rows, (r) => r.shoes),
    apron: tally(rows, (r) => r.apron),
    outer: tally(rows, (r) => r.outer || 'none'),
    rank: tally(rows, (r) => r.rank || '?'),
    skin: tally(rows, (r) => r.skin),
    hair: tally(rows, (r) => r.hair),
    age: bands(rows, (r) => r.age, [0, 14, 18, 30, 40, 50, 60]),
    // Grown people only; children are counted by age.
    height: bands(rows.filter((r) => r.age >= 18), (r) => r.height, [0, 148, 155, 165, 175, 180], ' cm'),
    stature: Object.fromEntries(
      ['men', 'women'].map((sex) => {
        const h = rows.filter((r) => r.age >= 18 && !!r.female === (sex === 'women')).map((r) => r.height)
        return [sex, h.length ? Math.round((10 * h.reduce((a, b) => a + b, 0)) / h.length) / 10 : 0]
      }),
    ),
    exactRepeats: n - Object.keys(exact).length,
    nearRepeats: n - Object.keys(near).length,
    silhouettes: Object.keys(shape).length,
    // The largest share of the sample any one value or combination takes.
    maxShare: {
      outfit: top(tally(rows, (r) => r.outfit), n),
      hat: top(tally(rows, (r) => r.hat), n),
      outfitHat: top(near, n),
      layered: top(layered, n),
      silhouette: top(shape, n),
      exact: top(exact, n),
    },
  }
  c.height = { ...c.height }
  return c
}
export function describe(c) {
  const row = (o) => Object.entries(o).map(([k, v]) => `${k} ${v}`).join(' · ')
  const lines = [
    `census of ${c.n} · ${c.women} women, ${c.n - c.women} men`,
    'outfit    ' + row(c.outfit),
    'hat       ' + row(c.hat),
    'collar    ' + row(c.collar),
    'breeches  ' + row(c.breeches),
    'shoes     ' + row(c.shoes),
    'apron     ' + row(c.apron),
    'outer     ' + row(c.outer),
    'rank      ' + row(c.rank),
    'skin      ' + row(c.skin),
    'hair      ' + row(c.hair),
    'age       ' + row(c.age),
    'height    ' + row(c.height) + ` (grown) · mean men ${c.stature.men} cm, women ${c.stature.women} cm`,
    `exact repeats ${c.exactRepeats} (same outfit, hat, collar and colours) · near repeats ${c.nearRepeats} (same outfit and hat)`,
    `commonest outfit + hat + collar + outer takes ${(100 * c.maxShare.layered).toFixed(1)}%`,
    `${c.silhouettes} distinct silhouettes among ${c.n} (outfit + hat + collar + breeches or apron) · commonest takes ${(100 * c.maxShare.silhouette).toFixed(0)}%`,
  ]
  return lines.join('\n')
}
const number = (n) => (typeof n === 'number' ? +n.toFixed(2) : n)

export async function start({
  source = 'dev',
  engine = 'chromium',
  size = [1360, 820],
  density = 1,
  hz = 30,
  out = 'review/play',
  headed = false,
  // PLAY_HMR=0 keeps the page as it is while files are being changed.
  hmr = process.env.PLAY_HMR !== '0',
  // A phone: fingers instead of a mouse.
  touch = false,
  log = console.log,
} = {}) {
  mkdirSync(out, { recursive: true })
  let server,
    base = null
  if (source === 'dev') {
    const { createServer } = await import('vite')
    // Copies of the repository that share node_modules would also share, and
    // upset, one store of prepared packages. VITE_CACHE gives a copy its own.
    const cacheDir = process.env.VITE_CACHE
    server = await createServer({ ...(cacheDir && { cacheDir }), server: { host: '127.0.0.1', port: 0, hmr }, logLevel: 'error' })
    await server.listen()
    base = 'http://127.0.0.1:' + server.httpServer.address().port
  } else if (source === 'built') {
    const { preview } = await import('vite')
    server = await preview({ preview: { host: '127.0.0.1', port: 0, open: false }, logLevel: 'error' })
    base = 'http://127.0.0.1:' + server.httpServer.address().port
  } else if (/^https?:/.test(source)) base = source.replace(/\/$/, '')
  else if (!existsSync(source)) throw Error('No such page: ' + source)

  const browser =
    engine === 'webkit'
      ? await webkit.launch({ headless: !headed })
      : await chromium.launch({
          channel: 'chromium',
          headless: !headed,
          args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
        })
  const context = await browser.newContext({
    viewport: { width: size[0], height: size[1] },
    deviceScaleFactor: density,
    acceptDownloads: true,
    ...(touch && { isMobile: true, hasTouch: true }),
  })
  const page = await context.newPage()
  const errors = []
  const fail = (s) => {
    errors.push(String(s))
    game.log('! ' + String(s).slice(0, 600))
  }
  page.on('console', (m) => m.type() === 'error' && fail(m.text()))
  page.on('pageerror', (e) => fail(e.stack || e.message))
  page.on('response', (r) => r.status() >= 400 && fail(r.status() + ' ' + r.url()))
  await page.addInitScript((hz) => {
    let clock = 2000,
      queue = []
    window.requestAnimationFrame = (f) => queue.push(f)
    window.advance = () => {
      clock += 1000 / hz
      const tasks = queue
      queue = []
      for (const f of tasks) f(clock)
    }
  }, hz)

  const shots = new Map()
  let address = null,
    sheets = null
  const run = (fn, arg) => page.evaluate(fn, arg)
  const game = {
    page,
    errors,
    out,
    hz,
    shots,
    // Where progress lines go. A caller may swap this for its own collector.
    log,
    get address() {
      return address
    },
    // A place is a walk (city, helen, bank, edge, …) or a page (lab, rose,
    // street, workshop). `keep` leaves saved walks and drafts in place.
    async open(place = 'city', room = '', { keep = false, query = '' } = {}) {
      let url
      if (base) {
        url = new URL(pages[place] || '/', base)
        if (!pages[place]) url.searchParams.set('place', place)
      } else {
        const file = pages[place] ? path.join(path.dirname(source), files[place] + '.html') : source
        url = new URL(pathToFileURL(file).href)
        if (!pages[place]) url.searchParams.set('place', place)
      }
      if (room) url.searchParams.set('room', room)
      url.searchParams.set('check', '1')
      for (const [k, v] of new URLSearchParams(query)) url.searchParams.set(k, v)
      // The game saves the walk as its page closes. Stop that page saving, or
      // the walk just cleared comes straight back.
      if (!keep && address)
        await run(() => {
          localStorage.clear()
          Storage.prototype.setItem = () => {}
        }).catch(() => {})
      errors.length = 0
      address = url.href
      await page.goto(address)
      return game.settle()
    },
    // Wait for a freshly loaded page to be ready to play.
    async settle() {
      await run(() => document.fonts.ready)
      await page.addStyleTag({ content: '#hud,#scrim,#start,#wash{transition:none!important}' })
      for (let i = 0; i < 40; i++) {
        await game.steps(3)
        if (await run(() => !window.debugGame || window.debugGame().ready)) break
        await page.waitForTimeout(50)
      }
      await game.steps(6)
      return game
    },
    // Change settings as the menu does. `values` is {key: value}. A setting
    // that rebuilds the figures reloads the page and keeps Will's place.
    async setting(values) {
      const result = await run((v) => window.gameSettings.set(v), values)
      if (result.reload) await game.applySettings()
      return result
    },
    async preset(name) {
      const result = await run((n) => window.gameSettings.preset(n), name)
      if (result?.reload) await game.applySettings()
      return result
    },
    async applySettings() {
      if (!(await run(() => window.gameSettings.pending().length))) return false
      await Promise.all([
        page.waitForNavigation({ waitUntil: 'load' }),
        run(() => void setTimeout(() => window.gameSettings.apply(), 0)),
      ])
      await game.settle()
      return true
    },
    settings: () => run(() => window.gameSettings.describe()),
    reload: () => {
      const url = new URL(address)
      const place = url.searchParams.get('place') || Object.keys(pages).find((k) => address.includes(pages[k]))
      return game.open(place, url.searchParams.get('room') || '', { keep: true })
    },
    // Advance the game. Only the last frame is drawn.
    steps: (n = 1) =>
      run((n) => {
        for (let i = 0; i < n; i++) {
          window.skipDrawing = i !== n - 1
          window.advance()
        }
      }, Math.max(1, Math.round(n))),
    seconds: (s) => game.steps(s * hz),
    key: async (k, frames = 2) => {
      await page.keyboard.press(k)
      await game.steps(frames)
    },
    // Hold keys for a stretch of game time: hold('w', 2) or hold(['Shift', 'w'], 1.5).
    async hold(keys, seconds = 1) {
      keys = [].concat(keys)
      for (const k of keys) await page.keyboard.down(k)
      await game.seconds(seconds)
      for (const k of keys.reverse()) await page.keyboard.up(k)
      await game.steps(1)
    },
    // Drag the view with the mouse as a player would.
    async drag(dx, dy = 0) {
      const [w, h] = [page.viewportSize().width, page.viewportSize().height]
      await page.mouse.move(w / 2, h / 2)
      await page.mouse.down()
      const n = Math.max(2, Math.ceil(Math.hypot(dx, dy) / 40))
      for (let i = 1; i <= n; i++) await page.mouse.move(w / 2 + (dx * i) / n, h / 2 + (dy * i) / n)
      await page.mouse.up()
      await game.steps(2)
    },
    turn: (degrees, tilt = 0) =>
      game.drag(((degrees * Math.PI) / 180 / 0.0047) * 1, ((tilt * Math.PI) / 180 / (0.0047 * 0.63)) * 1),
    async click(text) {
      const found = await run((text) => {
        const all = [...document.querySelectorAll('button, a, [role=button]')].filter((el) => {
          const r = el.getBoundingClientRect()
          return r.width && r.height && !el.closest('[hidden]')
        })
        const el =
          (/^[#.[]/.test(text) && document.querySelector(text)) ||
          all.find((el) => el.textContent.trim() === text) ||
          all.find((el) => el.textContent.trim().toLowerCase().includes(text.toLowerCase()))
        const label = el ? el.textContent.trim().slice(0, 60) : null
        el?.click()
        return label
      }, text)
      if (found === null) throw Error('Nothing to click: ' + text)
      await game.steps(2)
      return found
    },
    type: async (selector, text) => {
      await page.locator(selector).fill(text)
      await game.steps(2)
    },
    state: () => run(() => window.debugGame?.() || window.streetState?.() || window.workCheck?.() || window.roseTest?.()),
    view: () => run(() => window.playtest?.view()),
    people: () => run(() => window.playtest?.people() || []),
    prompt: () => run(() => (document.getElementById('use')?.hidden ? '' : document.getElementById('use')?.dataset.s) || ''),
    panel: () =>
      run(() => (document.getElementById('scrim')?.hidden ? '' : document.getElementById('panel')?.innerText) || ''),
    set: async (o) => {
      await run((o) => window.playtest.set(o), o)
      await game.steps(2)
    },
    // Changes of hour and weather ease in over a couple of seconds.
    async time(name) {
      const period = Math.max(0, hours.indexOf(name))
      await run((period) => window.playtest.set({ period }), period)
      await run(() => {
        for (let i = 0; i < 70; i++) window.advance()
      })
    },
    async weather(name) {
      const weather = Math.max(0, skies.indexOf(name))
      await run((weather) => window.playtest.set({ weather }), weather)
      await run(() => {
        for (let i = 0; i < 70; i++) window.advance()
      })
    },
    // Put Will at a spot, facing `heading` degrees. The camera goes behind him.
    at: async (x, z, heading = 0, pitch = 0.048, first = false) => {
      await run((a) => window.inspectView(...a), [x, z, (heading * Math.PI) / 180, pitch, first])
      await game.steps(3)
    },
    // Walk Will to a spot or a named person with the real controls, so walls,
    // doors and people still get in the way. Reports how the walk ended.
    async goto(target, { run: hurry = false, within, limit = 25 } = {}) {
      const keys = hurry ? ['Shift', 'w'] : ['w']
      const aim = async () => {
        if (typeof target !== 'string') return { x: target[0], z: target[1] }
        const who = (await game.people()).find((p) => p.name === target)
        if (!who) throw Error('Nobody called ' + target + ' is close.')
        return who
      }
      const reach = within ?? (typeof target === 'string' ? 1.5 : 0.5)
      let last = null,
        stuck = 0,
        result = 'timeout'
      for (const k of keys) await page.keyboard.down(k)
      try {
        for (let time = 0; time < limit; time += 6 / hz) {
          const [{ x, z }, q] = [await aim(), await game.state()]
          const [px, , pz] = q.p
          const far = Math.hypot(x - px, z - pz)
          if (far < reach) {
            result = 'arrived'
            break
          }
          stuck = last && Math.hypot(px - last[0], pz - last[1]) < 0.03 ? stuck + 1 : 0
          if (stuck > 7) {
            result = 'blocked ' + far.toFixed(1) + ' m short'
            break
          }
          last = [px, pz]
          await run((yaw) => window.playtest.set({ yaw }), Math.atan2(x - px, pz - z))
          await game.steps(6)
        }
      } finally {
        for (const k of keys.reverse()) await page.keyboard.up(k)
      }
      await game.steps(2)
      const q = await game.state()
      game.log(`goto ${target} · ${result} · now at ${number(q.p[0])}, ${number(q.p[2])}`)
      return result
    },
    cam: async (eye, aim, fov = 51, subject = true) => {
      await run((a) => window.composeView(...a), [eye, aim, fov, subject])
      await game.steps(2)
    },
    free: async () => {
      await run(() => window.composeView(null))
      await game.steps(2)
    },
    // Frame a person by name: face, bust, body, hands or feet.
    async follow(name, part = 'face', options = {}) {
      const ok = await run((a) => window.playtest.follow(...a), [name, part, options])
      if (!ok) {
        const names = (await game.people()).map((p) => p.name)
        throw Error('Nobody called ' + name + ' is close. Here: ' + names.join(', '))
      }
      await game.steps(2)
    },
    async shot(name, { quiet = false, clip, settle = 2 } = {}) {
      if (settle) await game.steps(settle)
      await page.waitForTimeout(60)
      const file = path.join(out, name + '.jpg')
      await page.screenshot({ path: file, quality: 92, clip })
      shots.set(name, file)
      if (!quiet) {
        const q = (await game.state()) || {}
        game.log(
          [
            'shot ' + file,
            q.walk,
            q.p && 'at ' + [q.p[0], q.p[2]].map(number).join(', '),
            q.draws && q.draws + ' draws',
            q.tri && Math.round(q.tri / 1000) + 'k tris',
            (await game.prompt()) && 'E: ' + (await game.prompt()),
          ]
            .filter(Boolean)
            .join(' · '),
        )
      }
      return file
    },
    // Lay named shots out on one sheet for a quick comparison.
    async sheet(name, names = [...shots.keys()], { columns = 4, width = 420, captions = {}, wide = false } = {}) {
      sheets ??= await context.newPage()
      const cells = names
        .filter((n) => shots.has(n))
        .map(
          (n) =>
            `<figure><img src="data:image/jpeg;base64,${readFileSync(shots.get(n)).toString('base64')}"><figcaption>${captions[n] ?? n}</figcaption></figure>`,
        )
      const cols = Math.min(columns, cells.length || 1)
      await sheets.setViewportSize({ width: cols * (width + 8) + 8, height: 60 })
      await sheets.setContent(
        `<style>body{margin:8px;background:#1b1716;display:grid;grid-template-columns:repeat(${cols},${width}px);gap:8px;font:13px/1.2 system-ui;color:#e9d9b6}
         figure{margin:0}img{width:100%;display:block}figcaption{padding:3px 2px 5px}figcaption small{opacity:.7}</style>` + cells.join(''),
      )
      const file = path.join(out, name + '.jpg')
      await sheets.screenshot({ path: file, quality: 88, fullPage: true })
      game.log('sheet ' + file + ' · ' + cells.length + ' pictures')
      return file
    },
    // Walk a camera round one person and put the views on a sheet.
    async orbit(name, part = 'body', views = 8) {
      const names = []
      for (let i = 0; i < views; i++) {
        await game.follow(name, part, { around: (2 * Math.PI * i) / views })
        const label = `${name}-${part}-${Math.round((360 * i) / views)}`
        await game.shot(label, { quiet: true })
        names.push(label)
      }
      return game.sheet(`${name}-${part}-round`, names, { columns: Math.min(4, views), width: 400 })
    },
    // Hold keys and take a picture every few frames: a strip of one movement.
    async strip(name, keys, count = 6, every = 4, lead = 24) {
      keys = [].concat(keys)
      const names = []
      for (const k of keys) await page.keyboard.down(k)
      try {
        await game.steps(lead)
        for (let i = 0; i < count; i++) {
          await game.steps(every)
          names.push(`${name}-${i + 1}`)
          await game.shot(names.at(-1), { quiet: true, settle: 0 })
        }
      } finally {
        for (const k of keys.reverse()) await page.keyboard.up(k)
      }
      await game.steps(2)
      return game.sheet(name, names, { columns: count, width: Math.min(420, Math.floor(1700 / count)) })
    },
    // Stand n generated people in rows on plain ground, one tile each, and save
    // contact sheets: census-bodies (full length) and census-faces. `view` is
    // front, back or side. The sheets are named for the view too when it is
    // not the front. Everything the census put in the game is taken out again.
    async census(n = 60, seed = 1, cols = 12, view = 'front', where = {}) {
      const turn = { front: 0, back: Math.PI, side: Math.PI / 2 }[view]
      if (turn === undefined) throw Error('census view is front, back or side, not ' + view)
      const was = { size: page.viewportSize(), view: await game.view() }
      const geometries = (await game.state())?.geometries
      await game.time('morning')
      await game.weather(where.weather === 'rain' ? 'rain' : 'clear')
      const rows = await run(([n, seed, where]) => window.playtest.census.start(n, seed, where), [n, seed, where])
      game.lastCensus = census(rows)
      const context = Object.values(where).join('-').replace(/[^\w-]/g, '')
      const suffix = (view === 'front' ? '' : '-' + view) + (context ? '-' + context : '')
      const files = []
      try {
        for (const [part, w, h] of [['body', 230, 430], ['face', 260, 300]]) {
          await page.setViewportSize({ width: w, height: h })
          // The first view after the cut can come out black, so let the
          // first person stand a few frames before any picture is taken.
          await run(([part, turn]) => window.playtest.census.show(0, part, turn), [part, turn])
          await game.steps(8)
          const names = [],
            captions = {}
          for (let i = 0; i < rows.length; i++) {
            await run(([i, part, turn]) => window.playtest.census.show(i, part, turn), [i, part, turn])
            names.push(`census-${part}-${i}`)
            await game.shot(names.at(-1), { quiet: true, settle: 2 })
            const r = rows[i]
            captions[names.at(-1)] =
              `<b>${r.seed}</b> ${r.job || r.kind} · ${r.age}<br><small>${r.outfit}${r.outer && r.outer !== 'none' ? ' + ' + r.outer : ''}${r.apron && r.apron !== 'none' ? ' + ' + r.apron + ' apron' : ''} · ${r.hat === 'none' ? 'bareheaded' : r.hat}</small>`
          }
          files.push(await game.sheet(`census-${part === 'body' ? 'bodies' : 'faces'}${suffix}`, names, { columns: cols, width: w, captions }))
          for (const k of names) shots.delete(k)
        }
      } finally {
        await run(() => window.playtest.census.stop())
        await page.setViewportSize(was.size)
        await run((v) => window.playtest.set({ period: v.period, weather: v.weather }), was.view)
        await game.steps(70)
      }
      const after = (await game.state())?.geometries
      game.log(describe(game.lastCensus))
      game.log(`geometries ${geometries} before, ${after} after`)
      return game.lastCensus
    },
    // Milliseconds to simulate and draw one frame of the current view.
    async bench(groups = 9, frames = 8) {
      const ms = await run(
        ([groups, frames]) => {
          const gl = document.querySelector('canvas').getContext('webgl2')
          const px = new Uint8Array(4)
          const sync = () => gl.readPixels(5, 5, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px)
          const times = []
          window.skipDrawing = false
          for (let g = -1; g < groups; g++) {
            sync()
            const t = performance.now()
            for (let i = 0; i < frames; i++) window.advance()
            sync()
            if (g >= 0) times.push((performance.now() - t) / frames)
          }
          return times.sort((a, b) => a - b)
        },
        [groups, frames],
      )
      const q = await game.state()
      const result = {
        median: number(ms[ms.length >> 1]),
        best: number(ms[0]),
        worst: number(ms.at(-1)),
        draws: q?.draws,
        tris: q?.tri,
      }
      game.log('bench ' + JSON.stringify(result))
      return result
    },
    async close() {
      await browser.close()
      await server?.close()
    },
  }
  return game
}
