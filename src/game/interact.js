import { roomKey, roomOffers } from './house-life.js'
import { tableware } from '../things/tableware.js'
import { vitality } from '../world/vitality.js'
// What E would do where Will stands, the place name in the HUD, and what
// each key does.
import { toggleSound } from '../sound.js'
import { S, settings } from '../settings.js'
import { G, $, params } from './session.js'
import { zoomBy } from './camera.js'
import { styles } from './camera-styles.js'
import { place } from './player.js'
import { say, record, close, help, atlas, menu, toRose, skies } from './panels.js'
import { visit, fastTravel, placeNameAt } from './travel.js'
import { inFlight, flightMarker, skipFlight, canSkipFlight } from './flight.js'
import { clock, periodAt, reading } from '../world/clock.js'
import { pause } from './front.js'
import { rides } from './riding.js'
import { offer as prompted, cost } from './prompt.js'
import { county as countyOf } from '../country/index.js'
import { tips } from './pointer.js'

export function nearby() {
  const { ride } = G
  let choice = null,
    label = '',
    where = null
  // `at` is where the thing stands, if it is more than an arm's length off.
  function offer(s, f, at = null) {
    label = s
    choice = f
    where = at
  }
  const sm = G.walker.motion
  // In the saddle the only offer is to get down (src/game/riding.js).
  const mounted = !!G.mount
  if (!sm.swim && !mounted) {
    G.place.offers(G, offer)
    const before = label
    if (!tableware.held && !G.rest) G.thief.offers(offer,label)
    prompted.theft = label !== before
  } else prompted.theft = false
  // Someone standing by a door keeps the offer while Will faces them.
  const person = where && /^(Talk to|Trade with) /.test(label) ? [label, choice, where] : null
  const windowEntry = !sm.swim && !ride && !mounted && !G.thief.busy && G.place.entries?.offers(G, offer, { say, place, record })
  if (person && !windowEntry && where && where !== person[2] && !where.broad && cost(person[2].x, person[2].z) < cost(where.x, where.z)) offer(...person)
  if (!mounted) roomOffers(offer,label,sm.swim || windowEntry || sm?.air || sm?.climb || sm?.grip)
  if (!windowEntry) rides(offer, !!choice)
  G.hands?.offers(offer, label)
  // While a note is open and asking what he should do, E answers that.
  // At work on something he has no hand free for it.
  if (tips?.asking() || G.hands?.busy) choice = null
  G.target = vitality.down || (sm?.air && !windowEntry) || sm?.climb || G.thief.busy ? null : choice
  const swim = !!sm.swim
  if (lastSwim !== swim) {
    lastSwim = swim
    document.body.classList.toggle('swimming', swim)
  }
  const item = G.props?.held || tableware.held || ''
  if (lastHold !== item) {
    lastHold = item
    document.body.dataset.hold = item
    const verb = item === 'barrel' || (tableware.held && item !== 'log') ? 'Throw' : item === 'pike' ? 'Thrust' : 'Swing'
    $('toss').textContent = verb
    $('verb').textContent = verb
  }
  const padHidden = !!(ride || swim || G.mode)
  if (lastPadHidden !== padHidden) {
    lastPadHidden = padHidden
    $('actionPad').hidden = padHidden
  }
  prompted.label = label
  prompted.at = where
  const useHidden = !G.target || !!G.mode
  if (lastUseHidden !== useHidden) {
    lastUseHidden = useHidden
    $('use').hidden = useHidden
  }
  if (lastUseLabel !== label) {
    lastUseLabel = label
    $('use').innerHTML = '<kbd>E</kbd>' + label
    $('use').dataset.s = label
  }
  const placeLabel = inFlight()
    ? placeNameAt(flightMarker())
    : swim
      ? 'The Thames'
      : G.place.entries?.upper?.name || G.place.placeName(G.p)
  if (lastPlaceLabel !== placeLabel) {
    lastPlaceLabel = placeLabel
    $('place').textContent = placeLabel
  }
  shire()
}

let lastSwim = null,
  lastHold = null,
  lastPadHidden = null,
  lastUseHidden = null,
  lastUseLabel = null,
  lastPlaceLabel = null

// In the open country the line under the place's name gives the county. When he
// comes back it says again what London last put there.
let ours = '', town = '', lastCounty = null
function shire() {
  const here = countyOf(G.p)
  if (here === ours && lastCounty !== null) return
  const line = $('county')
  if (here) {
    if (line.textContent !== ours) town = line.textContent
    if (line.textContent !== here) line.textContent = here
    lastCounty = here
  } else if (ours && line.textContent === ours) {
    lastCounty = town || G.place.label
    line.textContent = lastCounty
  }
  ours = here
}

// Guard sudden scene jumps (R for The Rose, J for St Helen's) with a brief
// double-press confirmation in normal play. Automated checks and Shift bypass it.
const confirmedAt = { KeyR: 0, KeyJ: 0 }
function confirmJump(key, dest) {
  if (params.has('check') || params.has('hooks') || G.keys.has('ShiftLeft') || G.keys.has('ShiftRight')) return true
  const now = performance.now()
  if (now - confirmedAt[key] < 3200) {
    confirmedAt[key] = 0
    return true
  }
  confirmedAt[key] = now
  const letter = key === 'KeyR' ? 'R' : 'J'
  const haul = G.thief?.status?.count ? ' · unsecured takings stay behind' : ''
  say(`Press ${letter} again for ${dest}${haul}`, { now: true })
  return false
}

export function action(key) {
  if (G.mode === 'travel') {
    if (key === 'KeyM') {
      const on = toggleSound()
      say(on ? 'Sound on' : 'Sound off', { now: true })
    } else if ((key === 'Escape' || key === 'Space' || key === 'Enter') && canSkipFlight()) {
      skipFlight()
    }
    return
  }
  if (vitality.down && !G.mode) return
  // A look or a listening has the keys to itself.
  if (G.sense && !G.mode) {
    if (key === 'KeyM') toggleSound()
    else G.ideas.key(key)
    return
  }
  // A note that offers him things to do is answered first (src/hands).
  if (!G.mode && (tips?.key(key) || G.hands?.key(key))) return
  if (key === 'KeyG') {
    if (G.mode === 'playback') close()
    if (G.mode === 'atlas') close()
    else atlas()
    return
  }
  if (key === 'KeyM' && G.mode === 'help') {
    toggleSound()
    return
  }
  if (key === 'KeyO') {
    if (G.mode === 'settings') close()
    else if (!G.mode || G.mode === 'help') menu()
    return
  }
  if (key === 'KeyN' && !G.ride) {
    G.writing.book()
    return
  }
  if (G.mode) {
    if (key === 'Escape' || key === 'KeyH' || key === 'KeyE') close()
    return
  }
  if (!G.ride && G.writing?.field.key(key, true)) return
  if (!G.ride && key === 'KeyY') {
    G.writing.open('day')
    return
  }
  if (G.walker.motion.swim && ['KeyQ','KeyX','KeyE','KeyC'].includes(key)) return
  if (G.mount && ['Space','KeyQ','KeyC','KeyY'].includes(key)) return
  if (G.thief.busy && ['Space','KeyQ','KeyX','KeyE','KeyC'].includes(key)) return
  if (roomKey(key)) return
  if (!G.ride && G.props?.held && key === 'KeyQ') return G.props.act()
  if (!G.ride && G.props?.held && key === 'KeyC') return G.props.drop()
  if (!G.ride && G.place.heist?.key(key, G)) return
  if (!G.ride && key==='KeyQ' && G.thief.toss()) return
  const moves = G.town.moves
  if (key === 'KeyC' && !G.ride && !G.props?.held && !G.place.heist?.locked && moves.drop()) return
  if (key === 'Space' && !G.ride) {
    if (!G.place.heist?.locked) moves.jump()
    return
  }
  if (key === 'KeyJ') {
    if (confirmJump('KeyJ', 'St Helen’s')) fastTravel('helen')
    return
  }
  if (key === 'KeyX') G.city?.world.whistle()
  if (key === 'KeyE') {
    if (!G.place.heist?.locked) G.target?.()
    return
  }
  if (key === 'KeyB') {
    G.weather = (G.weather + 1) % 3
    say(skies[G.weather], { now: true })
  }
  if (key === 'KeyR') {
    if (confirmJump('KeyR', 'the Rose')) toRose()
    return
  }
  // Full stop and comma step forward and back through the ways the camera
  // follows Will. Minus and equals zoom, as the wheel does.
  if (key === 'Period' || key === 'Comma') {
    const all = Object.keys(styles)
    const at = Math.max(0, all.indexOf(S.camera.style))
    // From first person, come back out to the style already chosen.
    const style = G.first ? all[at] : all[(at + (key === 'Period' ? 1 : all.length - 1)) % all.length]
    G.first = false
    settings.set('camera.style', style)
    say(styles[style].label, { now: true })
  }
  if (key === 'Minus') zoomBy(0.5)
  if (key === 'Equal') zoomBy(-0.5)
  if (key === 'KeyV') {
    G.first = !G.first
    if (G.first && G.pitch > 0.48) G.pitch = 0.1
    say(G.first ? 'First person' : 'Third person', { now: true })
  }
  if (key === 'KeyM') {
    const on = toggleSound()
    say(on ? 'Sound on' : 'Sound off', { now: true })
  }
  if (key === 'KeyT') {
    // Morning, sundown and moonlight in turn, then back to the hour the clock shows.
    const natural = periodAt(clock.hour()),
      next = ((clock.held ?? natural) + 1) % 3
    G.period = next === natural ? null : next
    say(
      clock.held === null
        ? 'By the clock · ' + reading()
        : [G.city ? 'Market morning' : 'Afternoon', 'Sundown', 'Moonlight'][G.period],
      { now: true },
    )
  }
  if (key === 'KeyP' || key === 'Escape') {
    if (G.hidden) {
      G.hidden = false
      document.body.classList.remove('hide')
    }
    pause()
  }
  if (key === 'KeyH') {
    G.hidden = false
    document.body.classList.remove('hide')
    help()
  }
  if (key === 'KeyF') return G.ideas?.press()
  if (key === 'Backslash') {
    G.hidden = !G.hidden
    document.body.classList.toggle('hide', G.hidden)
  }
}
