// The title and pause screen, and what it asks of the game. It opens as soon
// as the page has its script, over a still picture (#start), while London is
// built behind that. It opens again on P or a press on the game's name.
import { title } from '../title.js'
import { save } from '../world/save.js'
import { timeOf } from '../writing/ledger.js'
import { walks } from '../places/settlements.js'
import { unpack } from '../people.js'
import { wakeSound, streetHeard } from '../sound.js'
import { $, G, params } from './session.js'
import { remember } from './travel.js'
import { menu, close, returning } from './panels.js'
import { releaseStick } from './input.js'

let screen = null
// Set for one page load after a save is loaded or a new game begun.
const straight = 'sit-straight-in'
// Whether there is a game to go back to. A first visit has none until the
// player begins. Read as the page loads, before travel saves the hour:
// has anything been kept in this browser, here or as an older ledger?
let begun = !save.empty || !!save.old.get('sit-writing-projects-1')

const names = { bank: 'Bankside', helen: 'St Helen’s' }
// One line for the game in play or a kept save: where and when.
const describe = (e) =>
  [names[e.place] || walks[e.place]?.name || '', Number.isFinite(e.minutes) ? timeOf({ minutes: e.minutes }) : '']
    .filter(Boolean)
    .join(' · ')

function still() {
  G.keys.clear()
  releaseStick()
  G.drag = null
}

export const paused = () => !!screen?.active()

export function pause(view) {
  if (!G.ready || screen.active() || G.writing?.active()) return
  close()
  still()
  // So the first line says where Will is now.
  remember()
  screen.open(view)
}

export function startFront() {
  screen = title({
    save,
    describe,
    playing: () => begun,
    ready: () => !!G.ready,
    flush() {
      // Nothing has been played yet, and there is no street to ask.
      if (!G.ready) return
      remember()
      G.writing?.store()
    },
    resume() {
      begun = true
      save.release()
      wakeSound(!!G.ready)
      if (G.ready) still()
      else wait('Opening the street …')
    },
    // Start the page again on the save now in play. The address loses any
    // place it names, because the save says where Will is, and the game
    // opens in the street, not on this screen again.
    reload() {
      try {
        sessionStorage.setItem(straight, '1')
      } catch {}
      const q = new URLSearchParams(location.search)
      const named = q.has('place') || q.has('room')
      q.delete('place')
      q.delete('room')
      if (named) location.search = q.toString()
      else location.reload()
    },
    settings: () => menu(),
  })
  // A check, a fitting from the Character Lab, a link or an offline page
  // that names a place, and the return from a settings change all go
  // straight to the street.
  const { tour, writing } = document.body.dataset
  let loaded = false
  try {
    loaded = !!sessionStorage.getItem(straight)
    sessionStorage.removeItem(straight)
  } catch {}
  const direct =
    params.has('check') ||
    unpack(location.hash) ||
    returning() ||
    params.has('place') ||
    params.has('room') ||
    tour ||
    writing ||
    loaded
  // The menu has the name too, so the one on the picture is not shown under it.
  if (!direct) {
    $('start').firstElementChild.hidden = true
    screen.open()
  }
}

// The name over the still picture, with a line under it.
function wait(text) {
  const words = $('start').firstElementChild
  words.hidden = false
  words.className = 'now'
  $('status').textContent = text
}

// The street is built. If the player is not at the title, they went straight
// to it or pressed Begin while it was being built, so there is a game to keep.
export function streetBuilt() {
  if (screen.active()) return
  begun = true
  save.release()
}
// The street has been drawn, and shows behind the title.
export function streetShown() {
  screen.settle()
  if (!params.has('check')) streetHeard()
}
