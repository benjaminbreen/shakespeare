// Crossing the Thames by wherry, between Paul's Wharf and Bankside.
//
// The two shores are not yet drawn in one set of numbers. Bankside keeps
// its own, with its own river and its far view of the City, and the City
// walk ends at the foot of Paul's Wharf stairs. So a crossing changes
// place behind a short veil, and the river is always seen from Bankside's
// side:
//
//   going south   the veil falls as Will steps down to the boat at Paul's
//                 Wharf, and lifts in mid-stream with Bankside ahead
//   going north   the wherry rows out from Bankside's west stairs, the
//                 veil falls in mid-stream, and lifts at the foot of Paul's
//                 Wharf stairs
//
// The ride takes its time from the clock like any other walking, so no
// time is added for it. No fare is charged: the fare of 1593 is not
// established (src/south/Route.md).
//
// When both shores stand in one frame the veil can go: the boat then rows
// the whole way and this file needs only to hand Will from one place to
// the other at the middle of the river.
import { G, $, clamp } from './session.js'
import { visit, reset } from './travel.js'
import { say } from './panels.js'
import { arrive, endRide } from '../places/bankside.js'

// Seconds of game time for the veil to fall and to lift.
const down = 0.4,
  up = 0.7
let veil = null,
  fade = null

function cover() {
  if (veil) return veil
  veil = document.createElement('div')
  veil.id = 'veil'
  veil.style.cssText = 'position:fixed;inset:0;background:#14110f;opacity:0;pointer-events:none'
  // Over the picture and under the HUD.
  $('hud').before(veil)
  return veil
}

// Is a crossing under way: the veil is falling, down or lifting.
export const crossingNow = () => !!fade

// Begin a crossing to the City ('city') or to Bankside ('bank').
export function cross(to) {
  if (fade) return
  fade = { to, t: 0, turned: false }
}

// Each frame: move the veil, and change place while it is down.
export function crossing(dt) {
  if (!fade) return
  fade.t += dt
  if (!fade.turned && fade.t >= down) {
    fade.turned = true
    // The change of place may take a moment the first time the City is
    // built. Count the lift of the veil from after it.
    fade.t = down
    if (fade.to === 'city') {
      if (G.ride) endRide()
      visit('city', 'wharf')
      say('Paul’s Wharf')
    } else {
      reset(3)
      arrive()
    }
  }
  const k = fade.turned ? 1 - (fade.t - down) / up : fade.t / down
  cover().style.opacity = clamp(k, 0, 1)
  if (fade.turned && k <= 0) fade = null
}
