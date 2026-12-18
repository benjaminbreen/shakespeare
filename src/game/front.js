// The title and pause screen, and what it asks of the game. It opens when
// the game starts plainly, and again on P or a press on the game's name.
import { title } from '../title.js'
import { save } from '../world/save.js'
import { timeOf } from '../writing/ledger.js'
import { walks } from '../places/settlements.js'
import { fitting } from './player.js'
import { G, $, params } from './session.js'
import { remember } from './travel.js'
import { menu, close } from './panels.js'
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
  if (!screen || screen.active() || G.writing?.active()) return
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
    flush() {
      remember()
      G.writing?.store()
    },
    resume() {
      begun = true
      still()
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
  $('hud').querySelector('header').addEventListener('click', () => pause())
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
    fitting ||
    params.has('place') ||
    params.has('room') ||
    tour ||
    writing ||
    loaded ||
    G.mode
  // Already in the street, there is a game to return to.
  if (direct) begun = true
  else pause()
}
