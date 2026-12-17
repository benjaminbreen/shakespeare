// The panels over the game: the toast, conversations, objects, records,
// the guide, the travel book and the settings menu.
import { lodgingsNote } from '../helens/home.js'
import { walks, shops } from '../places/settlements.js'
import locationNotes from '../../London-sources.md?raw'
import goldNotes from '../west/Gold.md?raw'
import conduitNotes from '../west/Conduit.md?raw'
import cathedralNotes from '../west/Cathedral.md?raw'
import { mixerHTML, wireMixer } from '../sound.js'
import { S, settings } from '../settings.js'
import { clearing, openSettings } from '../menu.js'
import { G, $, sin, cos, atan2, max, vec } from './session.js'
import { lite, refit } from './stage.js'
import { fitting, place } from './player.js'
import { visit, reset, remember, warned } from './travel.js'
import { heard, read, sources } from '../places/bankside.js'

export const guide = $('panel')
export const skies = ['Clear', 'River mist', 'Rain']
let toastUntil = 0
// The words on show in a conversation, and whose mouth is saying them.
export let spoken = null,
  speaker = null

export function voice() {
  const now = G.mode === 'speech' && spoken ? G.focus : null
  if (speaker && speaker !== now) speaker.say = null
  speaker = now
  if (speaker) speaker.say = spoken
}

export function roam() {
  document.body.classList.add('roam')
}
export function say(s) {
  $('toast').textContent = s
  $('toast').classList.add('on')
  toastUntil = G.t + 2.3
}
// Take the toast down once its time is up.
export function hideToast() {
  if (G.t > toastUntil) $('toast').classList.remove('on')
}
export function close() {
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
    b.onclick = fn
    guide.append(b)
  }
  guide.scrollTop = 0
  G.writing?.panel(type, title, guide)
}
export function toRose() {
  location.href = (location.protocol === 'file:' ? 'The Rose.html' : 'rose.html') + location.hash
}
export function help() {
  const { district, city } = G
  display(
    'help',
    'Shakespeare in Trouble',
    district?.recipe.name || 'A walk on Bankside',
    `<p>${city ? 'Follow the Cross and the conduit west into Paul’s Churchyard. A white dog marks Harrison’s bookshop. Or go east and listen to the singers in Cheapside. Press E to talk, X to whistle for Patch, K to keep a gesture after a bump and N to open the commonplace book. At the Little Conduit, climb the scaffold on the left or pick up the broom or barrels on the right. Aim by turning the view. Tap or click to swing or throw.' : district?.close ? 'Look for the green door on the north side of the close. E takes you upstairs. At the table you can write your own lines and copy remarks from neighbours or Cheapside. Visit the pump, both doors of the church and the washing by the little garden. Press J to return to the close.' : district ? 'Walk through a signed doorway and press E to examine the work inside. G opens the travel book. Look for an entry beside the local landmark.' : 'Find Ned in the lane. Walk through the open door beneath the crow to read the book by the window. Follow the street down to the water for a wherry ride.'}</p>
 ${mixerHTML()}
 <div class="grid">${[
   ['WASD', 'Walk'],
   ['Shift', 'Run'],
   ['Space', 'Jump'],
   ...(city
     ? [
         ['E', 'Climb or pick up'],
         ['Q', 'Throw or swing'],
         ['C', 'Put down'],
       ]
     : []),
   ['Drag', 'Look around'],
   ['Scroll', 'Zoom'],
   ['V', 'Change view'],
   ['E', 'Interact'],
   ['T', 'Time of day'],
   ['G', 'Travel'],
   ['I', 'Will’s satchel & skills'],
   ['N', 'Commonplace book'],
   ['U', 'Muse'],
   ['Y', 'Day & Almanack'],
   ['J', 'St Helen’s'],
   ['B', 'Weather'],
   ['M', 'Sound'],
   ['F', 'Hide interface'],
   ['O', 'Settings'],
   ['H', 'Guide'],
   ['R', 'The Rose'],
 ]
   .map(([k, s]) => '<div><b>' + k + '</b>' + s + '</div>')
   .join('')}</div>
 <p>Views on Bankside</p><div class="views">${['Lane', 'Inn', 'Stairs', 'Bridge view', 'Look back', fitting?.name || 'Will'].map((s, i) => '<button data-go="' + (i + 1) + '">' + (i + 1) + ' · ' + s + '</button>').join('')}</div>
 ${heard || read ? '<p>In mind &nbsp; ' + [heard ? 'A king at his own gate' : '', read ? 'A private word through a wall' : ''].filter(Boolean).join(' · ') + '</p>' : ''}`,
    [
      ['Historical sources', district ? () => record(G.district.recipe) : sources],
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
      ['Commonplace book', () => G.writing.book()],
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
    if (key === 'camera.distance') G.zoom = value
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
        walk: G.district?.id || 'bank',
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
// After a reload for a figure setting, put Will back where he stood.
export function resume() {
  try {
    const resume = JSON.parse(sessionStorage.getItem(resumeKey) || 'null')
    sessionStorage.removeItem(resumeKey)
    if (resume && resume.walk === (G.district?.id || 'bank') && resume.seed === G.seed) {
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
    say,
    panel: guide,
    tab,
    apply: applySettings,
    preview,
    scene: {
      now: () => ({ period: G.period, weather: G.weather }),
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
      const eye = [aim[0] + sin(a) * d, max(0.12, aim[1]), aim[2] + cos(a) * d]
      aim[1] -= (1 - open) * half
      return { eye, aim, fov: lens }
    },
  }
}

function saveNotes() {
  const url = URL.createObjectURL(
    new Blob([[locationNotes, goldNotes, conduitNotes, cathedralNotes, lodgingsNote].join('\n\n')], {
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
    G.district.recipe.name + ' &nbsp; · &nbsp; ' + (object ? item.name : 'October 1593'),
    item.title || item.subject,
    '<p>' +
      (item.detail || item.text) +
      '</p><div class="notes"><a href="' +
      item.url +
      '" target="_blank" rel="noopener noreferrer">' +
      (item.source || item.credit) +
      ' ↗</a></div>',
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
    ['bank', 'Bankside', '1', ['The Crow', 'Water stairs']],
    ...Object.entries(walks).map(([id, r], i) => [
      id,
      r.name,
      id === 'helen' ? 'J' : String((i + 7) % 10),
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
  ]
  const rows = entries
    .map(
      ([id, name, key, rooms], i) => `<div class="route ${(G.district?.id || 'bank') === id ? 'here' : ''}">
 <button data-id="${id}"><svg viewBox="0 0 44 33" aria-hidden="true"><path d="${seals[i]}"/></svg><span>${name}</span><kbd>${key}</kbd></button>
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
    `<div class="routes">${rows}</div>
  <div class="edition"><button data-stop="west">Little Conduit</button><button data-stop="yard">Paul’s Cross</button><button data-stop="sermon">Cathedral</button></div>
  <div class="hours">${options([city ? 'Market morning' : 'Afternoon', 'Sundown', 'Moonlight'], G.period, 'hour')}</div>
  <div class="hours">${options(skies, G.weather, 'sky')}</div>
  <div class="edition"><label>Layout № <input id="planNo" type="number" required inputmode="numeric" min="1" max="999999" value="${seed}"></label><button id="changePlan">Vary the streets</button>${seed === 1593 ? '' : '<button id="restorePlan">Original</button>'}</div>
  ${city ? '<div class="edition"><button id="saveWalk">Save walk</button><button id="newWalk">New morning…</button></div>' : ''}
  <p class="fine">Choose a street or doorway. Each walk compresses distance. Landmarks stay fixed while houses and planting vary outside Bankside.</p>
  <div class="edition"><button id="entry">Historical notes ↗</button><button id="playhouse">The Rose ↗</button></div>`,
  )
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
        '<p>This restarts the walk for this layout. Your Commonplace Book, Almanack, plays and saved gestures remain.</p>',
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
  for (const el of guide.querySelectorAll('[data-stop]')) el.onclick = () => visit('city', el.dataset.stop)
  guide.querySelectorAll('[data-id]').forEach(
    (el) =>
      (el.onclick = () => {
        const { id, room } = el.dataset
        if (id === 'bank') reset(room === undefined ? 1 : +room + 2)
        else visit(id, walks[id].shops[room])
      }),
  )
  for (const button of guide.querySelectorAll('.hours button'))
    button.onclick = () => {
      if (button.dataset.hour !== undefined) G.period = Number(button.dataset.hour)
      else G.weather = Number(button.dataset.sky)
      close()
    }
  function vary(n) {
    G.seed = n
    visit(G.district?.id || 'city')
    say('Layout № ' + n + ' · ' + G.district.recipe.name)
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
  $('entry').onclick = () => (G.district ? record(G.district.recipe) : sources())
  $('playhouse').onclick = toRose
}
