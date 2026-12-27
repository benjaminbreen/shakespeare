// The panels over the game: conversations, objects, records, the guide, the travel book and the settings menu.
import { lodgingsNote } from '../helens/home.js'
import { walks, shops } from '../places/settlements.js'
import { mixerHTML, wireMixer, readAloud, stopReading } from '../sound.js'
import { S, settings } from '../settings.js'
import { clearing, openSettings } from '../menu.js'
import { G, $, sin, cos, atan2, max, vec } from './session.js'
import { lite, refit, pace } from './stage.js'
import { fitting, place } from './player.js'
import { visit, reset, fastTravel, remember, warned } from './travel.js'
import { heard, read } from '../places/bankside.js'
import { clock, reading } from '../world/clock.js'
import { openRose } from '../rose/stage.js'
import { releaseStick } from './input.js'
import { restyle } from './camera.js'
import { say } from './notices.js'
import { here, ownWords, said, someone } from './speaking.js'
import { courted, goodwill, standing } from './goodwill.js'
export { say }

export const guide = $('panel')
export const skies = ['Clear', 'River mist', 'Rain']
// The words on show in a conversation, and whose mouth is saying them.
export let spoken = null,
  speaker = null

export function voice() {
  const now = G.mode === 'speech' && spoken ? G.focus : null
  if (speaker && speaker !== now) speaker.say = null
  speaker = now
  if (speaker) speaker.say = spoken
  // Read aloud, if the voices are on (src/audio/reading.js).
  const line = now ? spoken : null
  if (line === aloud) return
  if (aloud) stopReading('talk')
  aloud = line
  if (line) line.seconds = readAloud(line.text, { who: now })
}
let aloud = null

export function roam() {
  document.body.classList.add('roam')
}
// What Will last chose to say, while the answer to it is put on show, and the
// blank line under the choices (src/game/speaking.js).
let chosen = '', blank = null

export function close() {
  blank?.leave()
  blank = null
  if ($('scrim').contains(document.activeElement)) document.activeElement.blur()
  if (G.mode === 'playback') G.city?.leaveFilm()
  G.mode = ''
  G.focus = null
  G.keys.clear()
  $('scrim').hidden = true
  $('scrim').className = ''
  if (G.composition?.menu) G.composition = null
}
export function display(type, label, title, body, buttons = []) {
  G.mode = type
  const line = type === 'speech' && /“([^”]+)”/.exec(body)
  spoken = line ? { text: line[1] } : null
  G.keys.clear()
  $('scrim').hidden = false
  $('scrim').className = type
  guide.innerHTML =
    '<button aria-label="Close" class="x">×</button><span class="label">' +
    label +
    '</span><h2 id="paneltitle">' +
    title +
    '</h2>' +
    body
  guide.firstChild.onclick = close
  for (const [s, fn] of buttons) {
    const b = document.createElement('button')
    b.className = 'choose'
    b.textContent = s
    b.onclick = (e) => {
      chosen = s
      fn(e)
      chosen = ''
    }
    guide.append(b)
  }
  blank?.leave()
  blank = null
  if (spoken) {
    const id = title + '|' + label
    said(id, spoken.text, chosen)
    const words = [...guide.querySelectorAll('p')].find((p) => p.textContent.includes(line[0]))
    const notes = [...guide.querySelectorAll('p.aside')].map((p) => p.textContent)
    const s = courted()
    // How they stand towards Will, in a line of its own when it is worth saying.
    const mood = Object.assign(document.createElement('p'), { className: 'aside' })
    const show = (text) => {
      if (text) {
        words.textContent = '“' + text + '”'
        spoken = { text }
      }
      kind?.offer()
      mood.textContent = standing(s)
      mood.hidden = !mood.textContent
    }
    const kind = words && s && goodwill(s, (says, by) => {
      said(id, says, by)
      show(says)
    })
    blank = words && ownWords({
      id,
      about: () => ({ ...someone(title, label, notes), where: here() }),
      answered: show,
    })
    if (kind) {
      words.after(mood)
      show()
      guide.insertBefore(kind, guide.lastElementChild)
    }
    // Leaving stays last.
    if (blank) guide.insertBefore(blank, guide.lastElementChild)
  }
  guide.scrollTop = 0
  G.writing?.panel(type, title, guide)
}
// The Rose opens over the game, in the same page, and the game waits
// beneath it: the loop stops while it is open. See src/rose/stage.js for
// what it asks of the page that opens it.
let rose = null
export const inRose = () => !!rose
export function toRose() {
  if (rose) return
  close()
  remember()
  const still = () => {
    G.keys.clear()
    releaseStick()
    G.drag = null
  }
  still()
  $('hud').inert = true
  rose = openRose({
    clock: { period: () => G.period },
    leave() {
      rose.close()
      rose = null
      $('hud').inert = false
      still()
    },
  })
}
export function help() {
  const { city, place } = G
  display(
    'help',
    'Shakespeare in Trouble',
    place.guide.title,
    `<p>${place.guide.text}</p>
 ${place.entries?.lots.length ? '<p>Try a latch with E. Shops open at seven in the morning, bakers at six. Both close at six in the evening. Alehouses stay open until midnight. To break a latch, pick up a barrel or pike with E, face the door and press Q. For a quiet way in, face the ledge above a window and press Space to catch it. Shimmy to the middle and press E. From the roof, C lowers you over the edge.</p>' : ''}
 <p>In a house, face a stair, ladder, window or roof hatch and use E when prompted. Look at a seat, chest or bed to use it. Lie down and choose sleep to end the day and recover your health. Move to get up.</p>
 <p>Take a loose object with E. Use Q to throw it or swing a log, and C to put it down. With empty hands, Q can overturn a table. The screen names one key at a time, for the thing nearest to Will.</p>
 <p>Keep flames clear of cloth and wood. A burning log will hurt your hand. Smother a small fire up close or throw a full jug at it.</p>
 ${mixerHTML()}
 <div class="grid">${[
   ['WASD', place.course || city ? 'Walk, or shimmy along a ledge' : 'Walk'],
   ['Shift', 'Run'],
   ['Space', place.course || city ? 'Jump, catch a ledge, climb or release a swing' : 'Jump or catch a ledge'],
   ['E', 'Interact, pick up, lift a glinting item, or climb'],
   ['F', 'Observe what glows, or stop and listen'],
   ['Q', place.heist ? 'Cut, ambush, dive, throw, or toss a pebble' : 'Throw, thrust, swing, overturn a table, or toss a pebble'],
   ['C', place.heist ? 'Parry, put down, hang from a lip, or drop' : 'Put down, hang from a lip, or drop'],
   ['Z', 'Sneak and spot valuables'],
   ...(place.heist ? [['X', 'Lunge']] : city ? [['X', 'Whistle for the dog']] : []),
   ['Drag', 'Look around'],
   ['Scroll', 'Zoom'],
   [', .', 'Camera: behind, from above, walks with you'],
   ['V', 'First person'],
   ['N', 'Notebook'],
   ['U', 'Muse (write a scene)'],
   ['I', 'Will’s satchel & skills'],
   ['Y', 'Day & Almanack'],
   ['G', 'Travel · The Magpie'],
   ['R', 'The Rose (press twice)'],
   ['J', 'St Helen’s (press twice)'],
   ['T', 'Time of day'],
   ['B', 'Weather'],
   ['M', 'Sound'],
   ['Esc / P', 'Pause & saved games'],
   ['H', 'Guide'],
   ['O', 'Settings'],
   ['\\', 'Hide interface'],
 ]
   .map(([k, s]) => '<div><b>' + k + '</b>' + s + '</div>')
   .join('')}</div>
 <p>Views on Bankside</p><div class="views">${['Lane', 'Inn', 'Stairs', 'Bridge view', 'Look back', fitting?.name || 'Will'].map((s, i) => '<button data-go="' + (i + 1) + '">' + s + '</button>').join('')}</div>
 ${heard || read ? '<p>In mind &nbsp; ' + [heard ? 'A king at his own gate' : '', read ? 'A private word through a wall' : ''].filter(Boolean).join(' · ') + '</p>' : ''}`,
    [
      ...(place.heist ? [] : [['The Magpie · Players’ lodgings', () => visit('magpie')], ['Historical sources', place.guide.sources]]),
      [
        lite ? 'Restore fine detail' : 'Use lighter graphics',
        () => {
          settings.set('picture.quality', lite ? 'fine' : 'light')
          close()
          say(lite ? 'Light graphics' : 'Fine detail')
        },
      ],
      ['Settings', () => menu()],
      ['Will’s satchel & skills', () => G.writing.open('person')],
      ['Notebook', () => G.writing.book()],
      ['Write with the Muse', () => G.writing.open('scope')],
      ['Will’s day & Almanack', () => G.writing.open('day')],
      ['Enter the Rose ↗', toRose],
      [
        'Character Lab ↗',
        () =>
          window.open(
            (location.protocol === 'file:' ? 'Character Lab.html' : 'lab.html') + location.hash,
            '_blank',
            'noopener',
          ),
      ],
      ['Return', close],
    ],
  )
  wireMixer(guide)
  guide.querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => reset(+b.dataset.go)))
}
export function inspect(item, title, body, buttons) {
  G.focus = item
  display('object', 'St Helen’s &nbsp; · &nbsp; October 1593', title, body, buttons)
}

// Settings. Most take effect at once. A change to how figures are built
// reloads the page and returns Will to the same spot.
export function startSettings() {
  settings.on((key, value) => {
    if (key === 'picture.quality' || key === 'picture.scale') refit()
    if (key === 'picture.steady') {
      pace.on = value
      refit()
    }
    if (key === 'camera.distance') G.zoom = value
    if (key === 'camera.style') restyle()
    if (key.startsWith('interface.')) dressMenus()
  })
  dressMenus()
}
// The theme and text size of every panel.
function dressMenus() {
  document.body.dataset.theme = S.interface.theme
  document.body.classList.toggle('nohints', !S.interface.hints)
  document.documentElement.style.setProperty('--menu-scale', S.interface.textSize)
}
const resumeKey = 'shakespeare-resume'
export function applySettings(tab) {
  if (!settings.pending().length) return false
  remember()
  try {
    sessionStorage.setItem(
      resumeKey,
      JSON.stringify({
        walk: G.place.id,
        seed: G.seed,
        at: [G.p.x, G.p.z, G.yaw, G.pitch],
        period: G.period,
        weather: G.weather,
        first: G.first,
        zoom: G.zoom,
        tab,
      }),
    )
  } catch {
    // Without session storage the walk reopens at its usual start.
  }
  location.reload()
  return true
}
// Is this page the return from such a reload?
export function returning() {
  try {
    return !!sessionStorage.getItem(resumeKey)
  } catch {
    return false
  }
}
// After a reload for a figure setting, put Will back where he stood.
export function resume() {
  try {
    const resume = JSON.parse(sessionStorage.getItem(resumeKey) || 'null')
    sessionStorage.removeItem(resumeKey)
    if (resume && resume.walk === G.place.id && resume.seed === G.seed) {
      ;({ period: G.period, weather: G.weather, first: G.first, zoom: G.zoom } = resume)
      place(...resume.at)
      if (resume.tab) menu(resume.tab)
    }
  } catch {
    // Nothing to resume.
  }
}
export function menu(tab) {
  G.hidden = false
  document.body.classList.remove('hide')
  openSettings({
    display,
    close,
    say: (s) => say(s, { now: true }),
    panel: guide,
    tab,
    apply: applySettings,
    preview,
    follow(label) {
      G.first = false
      say(label, { now: true })
    },
    scene: {
      now: () => ({ period: G.period, held: clock.held !== null, weather: G.weather }),
      set(o) {
        if ('period' in o) G.period = o.period
        if ('weather' in o) G.weather = o.weather
      },
    },
  })
}
// Let the menu put the camera on Will while the player adjusts him.
function preview(part) {
  if (!part) {
    G.composition = null
    return
  }
  const { will } = G
  const [drop, away, lens] = part === 'face' ? [-0.01, 1.02, 27] : [-0.74, 3.5, 34]
  const from = G.yaw
  G.composition = {
    subject: true,
    menu: true,
    track() {
      will.root.updateWorldMatrix(true, true)
      const k = will.height
      const aim = will.head.localToWorld(vec(0, 0.075, 0.03)).toArray()
      const facing = vec(0, 0, 1).transformDirection(will.head.matrixWorld)
      const a = atan2(facing.x, facing.z) + (G.yaw - from)
      // Stand Will in the part of the screen the menu leaves clear: beside
      // it, or above it on a narrow screen and from further off.
      const { across, open } = clearing()
      const d = (away * k * (G.zoom / 3.93)) / open
      const half = Math.tan((lens * Math.PI) / 360) * d
      const shift = (0.5 - across) * 2 * half * (innerWidth / innerHeight)
      aim[0] += cos(a) * shift
      aim[1] += drop * k
      aim[2] -= sin(a) * shift
      // Bankside is well below the City's zero. Keep the portrait at
      // Will's own height when the street descends to the river.
      const eye = [aim[0] + sin(a) * d, max(will.root.matrixWorld.elements[13] + 0.12, aim[1]), aim[2] + cos(a) * d]
      aim[1] -= (1 - open) * half
      return { eye, aim, fov: lens }
    },
  }
}

async function saveNotes() {
  let text
  try {
    const { sourceRegister } = await import('./location-notes.js')
    text = sourceRegister(lodgingsNote)
  } catch {
    say('The location notes could not be loaded. Please try again.')
    return
  }
  const url = URL.createObjectURL(
    new Blob([text], {
      type: 'text/markdown;charset=utf-8',
    }),
  )
  const a = document.createElement('a')
  a.href = url
  a.download = 'London-sources.md'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}
export function record(item, object = false) {
  G.focus = object ? item : null
  display(
    object ? 'object' : 'evidence',
    G.place.name + ' &nbsp; · &nbsp; ' + (object ? item.name : 'October 1593'),
    item.title || item.subject,
    '<p>' +
      (item.detail || item.text) +
      '</p>' + (item.url ? '<div class="notes"><a href="' +
      item.url +
      '" target="_blank" rel="noopener noreferrer">' +
      (item.source || item.credit) +
      ' ↗</a></div>' : ''),
    object
      ? [['Return to the walk', close]]
      : [
          ['Download all location notes', saveNotes],
          ['Return to the walk', close],
        ],
  )
}
export function atlas() {
  const { city, seed } = G
  const entries = [
    ['bank', 'Bankside', '', ['The Crow', 'Water stairs']],
    ...Object.entries(walks).map(([id, r]) => [
      id,
      r.name,
      id === 'windsor' ? '4 h' : '',
      r.shops.map((k) => shops[k]),
    ]),
  ]
  const seals = [
    'M1 24q7 -4 14 0t14 0t14 0M2 29q7 -4 14 0t14 0t14 0M5 15h32l-5 6H12ZM21 14V1L10 12h9m5 -8l7 8h-7',
    'M2 29V11l8 -8 8 8v18H2m0 -12h16M6 16v-4h7v4m-7 13v-8h7v8m5 -12l7 -8 8 8v12H17m6 -1v-9h5v9m7 0V6l2 -5 3 5v22M0 30h43',
    'M1 29h41M4 29V16h13v13m5 0V15h16v14m-18 -15L30 4l10 10ZM26 15v10m8 -10v10m-12 0h16M10 16V4M5 9l5 -7 5 7 -2 4H7z',
    'M1 30h41M4 29V6h3v3h4V6h4v23M7 16h4v-3H7zM15 18l15 -7 11 8 -26 -1m1 11h23V18m-18 2v6m6 -6v6m6 -6v6',
    'M1 29h40M6 29V16l9 -7 9 7v13m-20 -12h22m-15 12v-8h5v8m3 -8h2m10 7V15L27 9l3 -5 4 -2 5 3 3 5 -2 6 -6 2v10m-4 -19 4 5 4 -5',
    'M2 29h40M6 29V15L18 4l12 11v14M3 15 18 2l15 13M15 29V19q3-4 6 0v10m12 0V9l4-6 4 6v20M9 16h3v5H9zM24 16h3v5h-3z',
    'M1 30h42M4 30V8h4v3h4V8h4v22m12 0V8h4v3h4V8h4v22M16 16h12m-9 14v-7q3-6 6 0v7M10 16v5m24-5v5M22 15V2l7 2-7 3',
    'M3 30h37M7 29V13l14-10 14 10v16M14 29V18h14v11M4 14l17-13 17 13M21 7v8m-4-4h8',
  ]
  const rows = entries
    .map(
      ([id, name, key, rooms], i) => `<div class="route ${G.place.id === id ? 'here' : ''}">
 <button data-id="${id}"><svg viewBox="0 0 44 33" aria-hidden="true"><path d="${seals[i]}"/></svg><span>${name}</span>${key && `<kbd>${key}</kbd>`}</button>
 <div>${rooms.map((s, j) => `<button data-id="${id}" data-room="${j}">${s}</button>`).join('')}</div></div>`,
    )
    .join('')
  function options(items, now, kind) {
    return items
      .map((s, i) => `<button aria-pressed="${i === now}" data-${kind}="${i}">${s}</button>`)
      .join('')
  }
  display(
    'atlas',
    'Travels &nbsp; · &nbsp; October 1593',
    'London <i>&amp;</i> environs',
    `${G.place.household?.orders?'<div class="edition"><button id="courtDay">The day at court · Hours and errands</button></div>':''}
    <div class="edition"><button id="openSurvey">Map of London · Routes &amp; fast travel</button></div>
    <div class="routes">${rows}</div>
  <div class="edition"><button data-stop="west">Little Conduit</button><button data-stop="yard">Paul’s Cross</button><button data-stop="sermon">Cathedral</button><button data-stop="chain">South Chain</button><button data-stop="wharf">Paul’s Wharf</button></div>
  <div class="edition"><button data-bank="roseYard">Maiden Lane</button><button data-bank="palace">Palace yards</button><button data-bank="stable">Stable yard</button><button data-bank="bridgeFoot">London Bridge</button><button data-stop="queenhithe">Queenhithe</button></div>
  <div class="hours">${options([city ? 'Market morning' : 'Afternoon', 'Sundown', 'Moonlight'], G.period, 'hour')}<button aria-pressed="${clock.held === null}" data-hour="clock" title="Let the light follow the hour">By the clock · ${reading()}</button></div>
  <div class="hours">${options(skies, G.weather, 'sky')}</div>
  <div class="edition"><label>Layout № <input id="planNo" type="number" required inputmode="numeric" min="1" max="999999" value="${seed}"></label><button id="changePlan">Vary the streets</button>${seed === 1593 ? '' : '<button id="restorePlan">Original</button>'}</div>
  ${city ? '<div class="edition"><button id="saveWalk">Save walk</button><button id="newWalk">New morning…</button></div>' : ''}
  <p class="fine">${G.thief?.count ? 'Travel now and you’ll leave the goods behind. ' : ''}Choose a street or doorway. Allow four hours each way for Windsor. Each walk compresses distance. Landmarks stay fixed while houses and planting vary outside Bankside.</p>
  <div class="edition"><button id="entry">${G.place.heist ? 'The manuscript thief · Guide' : 'Historical notes ↗'}</button><button id="playhouse">The Rose ↗</button></div>`,
  )
  $('openSurvey').onclick = () => { close(); $('chart').click() }
  if (city) {
    $('saveWalk').onclick = () => {
      remember()
      close()
      say(warned ? 'Kept in this tab' : 'Walk saved in this browser')
    }
    $('newWalk').onclick = () =>
      display(
        'evidence',
        'October 1593',
        'Begin again',
        '<p>This restarts the walk for this layout. Your notebook, Almanack, plays and saved gestures remain.</p>',
        [
          [
            'Start a new morning',
            () => {
              G.period = G.weather = 0
              G.first = false
              visit('city', null, true)
              remember()
            },
          ],
          ['Keep walking', close],
        ],
      )
  }
  for (const el of guide.querySelectorAll('[data-bank]')) el.onclick = () => fastTravel('bank', el.dataset.bank)
  for (const el of guide.querySelectorAll('[data-stop]')) el.onclick = () => fastTravel('city', el.dataset.stop)
  guide.querySelectorAll('[data-id]').forEach(
    (el) =>
      (el.onclick = () => {
        const { id, room } = el.dataset
        if (id === 'bank') fastTravel('bank', room === undefined ? 'lane' : +room + 2)
        else fastTravel(id, walks[id].shops[room])
      }),
  )
  for (const button of guide.querySelectorAll('.hours button'))
    button.onclick = () => {
      if (button.dataset.hour === 'clock') G.period = null
      else if (button.dataset.hour !== undefined) G.period = Number(button.dataset.hour)
      else G.weather = Number(button.dataset.sky)
      close()
    }
  function vary(n) {
    G.seed = n
    // Only the generated walks have layouts. From Bankside, go to the City.
    visit(Object.hasOwn(walks, G.place.id) ? G.place.id : 'city')
    say('Layout № ' + n + ' · ' + G.place.name)
  }
  const number = $('planNo')
  number.oninput = () => {
    $('changePlan').textContent = G.seed === number.valueAsNumber ? 'Vary the streets' : 'Use layout'
  }
  $('changePlan').onclick = () => {
    if (!number.reportValidity() || !number.value) return
    const seed = G.seed
    vary(seed === number.valueAsNumber ? ((seed * 101 + 137) % 999999) + 1 : number.valueAsNumber)
  }
  if ($('restorePlan')) $('restorePlan').onclick = () => vary(1593)
  if ($('courtDay')) $('courtDay').onclick=G.place.household.orders
  $('entry').onclick = G.place.heist ? help : () => G.place.guide.sources()
  $('playhouse').onclick = toRose
}
