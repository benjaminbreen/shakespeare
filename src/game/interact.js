import { backwater } from '../world/riverways.js'
import { roomKey, roomOffers } from './house-life.js'
import { tableware } from '../things/tableware.js'
import { vitality } from '../world/vitality.js'
// What E would do where Will stands, the place name in the HUD, and what
// each key does.
import { walks } from '../places/settlements.js'
import { toggleSound } from '../sound.js'
import { S, settings } from '../settings.js'
import { G, $ } from './session.js'
import { zoomBy } from './camera.js'
import { styles } from './camera-styles.js'
import { place } from './player.js'
import { say, record, close, help, atlas, menu, toRose, skies } from './panels.js'
import { visit, reset } from './travel.js'
import { clock, periodAt, reading } from '../world/clock.js'
import { pause } from './front.js'
import { rides } from './riding.js'

export function nearby() {
  const { city, ride } = G
  let choice = null,
    label = ''
  function offer(s, f) {
    label = s
    choice = f
  }
  const sm = G.walker.motion
  // In the saddle the only offer is to get down (src/game/riding.js).
  const mounted = !!G.mount
  if (!sm.swim && !mounted) {
    G.place.offers(G, offer)
    if (!tableware.held && !G.rest) G.thief.offers(offer,label)
  }
  const windowEntry = !sm.swim && !ride && !mounted && !G.thief.busy && G.place.entries?.offers(G, offer, { say, place, record })
  if (!mounted) roomOffers(offer,label,sm.swim || windowEntry || sm?.air || sm?.climb || sm?.grip)
  if (!windowEntry) rides(offer, !!choice)
  G.target = vitality.down || (sm?.air && !windowEntry) || sm?.climb || G.thief.busy ? null : choice
  if (document.body.classList.contains('swimming') !== !!sm.swim)
    document.body.classList.toggle('swimming', !!sm.swim)
  const item = G.props?.held || tableware.held
  if (document.body.dataset.hold !== (item || '')) {
    document.body.dataset.hold = item || ''
    $('toss').textContent = (item === 'barrel' || (tableware.held && item !== 'log')) ? 'Throw' : item === 'pike' ? 'Thrust' : 'Swing'
    $('verb').textContent = $('toss').textContent
  }
  $('actionPad').hidden = !!(ride || sm.swim || G.mode)
  $('use').hidden = !G.target || !!G.mode
  if ($('use').dataset.s !== label) {
    $('use').innerHTML = '<kbd>E</kbd>' + label
    $('use').dataset.s = label
  }
  const placeLabel = sm.swim
    ? Math.abs(backwater(G.p.z)) > 1 ? 'The Thames · Strong tide' : 'The Thames'
    : G.place.entries?.upper?.name || G.place.placeName(G.p)
  if ($('place').textContent !== placeLabel) $('place').textContent = placeLabel
}

export function action(key) {
  if (vitality.down && !G.mode) return
  // A look or a listening has the keys to itself.
  if (G.sense && !G.mode) {
    if (key === 'KeyM') say(toggleSound() ? 'Sound on' : 'Sound off')
    else G.ideas.key(key)
    return
  }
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
    visit('helen')
    return
  }
  if (key === 'KeyK') G.city?.keep()
  if (key === 'KeyX') G.city?.world.whistle()
  if (key === 'KeyE') {
    if (!G.place.heist?.locked) G.target?.()
    return
  }
  if (key === 'KeyB') {
    G.weather = (G.weather + 1) % 3
    say(skies[G.weather])
  }
  if (key.startsWith('Digit') && G.ideas?.lately) return
  const shortcut = ['Digit7', 'Digit8', 'Digit9', 'Digit0'].indexOf(key)
  if (shortcut !== -1) visit(Object.keys(walks)[shortcut])
  if (key === 'KeyR') {
    toRose()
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
    say(styles[style].label)
  }
  if (key === 'Minus') zoomBy(0.5)
  if (key === 'Equal') zoomBy(-0.5)
  if (key === 'KeyV') {
    G.first = !G.first
    if (G.first && G.pitch > 0.48) G.pitch = 0.1
    say(G.first ? 'First person' : 'Third person')
  }
  if (key === 'KeyM') {
    const on = toggleSound()
    say(on ? 'Sound on' : 'Sound off')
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
    )
  }
  if (key === 'KeyP') pause()
  if (key === 'KeyH' || key === 'Escape') {
    G.hidden = false
    document.body.classList.remove('hide')
    help()
  }
  if (key === 'KeyF') return G.ideas?.press()
  if (key === 'Backslash') {
    G.hidden = !G.hidden
    document.body.classList.toggle('hide', G.hidden)
  }
  if (/^Digit[1-6]$/.test(key)) reset(+key.slice(-1))
}
