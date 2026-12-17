// What E would do where Will stands, the place name in the HUD, and what
// each key does.
import { atHome } from '../helens/home.js'
import { districtName, landmarks } from '../west/walk.js'
import { readWalk } from '../cheap/save.js'
import { walks } from '../places/settlements.js'
import { toggleSound } from '../sound.js'
import { G, $, sin, cos, atan2, hypot } from './session.js'
import { inRoom, free, place, roamMoves } from './player.js'
import { say, display, close, roam, record, inspect, help, atlas, menu, toRose, skies } from './panels.js'
import { visit, reset } from './travel.js'
import { cast, words, speak, book, boardBoat, endRide } from '../places/bankside.js'

export function nearby() {
  const { district, city, p, yaw, ride, writing } = G
  let best = 2.54,
    choice = null,
    label = ''
  function offer(s, f) {
    label = s
    choice = f
  }
  if (district) {
    const q = district.roomAt(p.x, p.z),
      rec = district.recipe
    const door = district.rooms.find((k) => hypot(p.x - k.x, p.z - k.z) < 3.44)
    const facingDoor = door && cos(atan2(door.x - p.x, p.z - door.z) - yaw) > 0.9
    const conversation = city?.near()
    const trader = city && writing?.near()
    const site = city && !city.world.will.motion.climb && city.world.will.y < 0.12 && landmarks(p)
    if (district.close)
      atHome({
        district,
        p,
        residents: G.residents,
        offer,
        record,
        display,
        close,
        say,
        visit,
        place,
        inspect,
        talk: (actor, trade, name, line, buttons) => {
          G.focus = actor
          display('speech', trade, name, line, buttons)
        },
        profile: G.will.profile,
        sleep: () => G.writing.bedtime(),
        rememberLine: (name, line) => G.writing.keep(name, line, 'voice', true),
        get lines() {
          return G.bookOfCheap?.lines || readWalk(G.seed)?.lines || []
        },
      })
    else if (q?.key === 'greyhound')
      offer('Read the dedication', () => {
        G.focus = q
        G.city.dedication()
      })
    else if (q) offer('Examine · ' + q.title, () => record(q, true))
    else if (
      trader &&
      !facingDoor &&
      (!conversation ||
        conversation[0] === 'Talk to ' + trader.name ||
        // Deliberately facing the stall at arm's length takes precedence
        // over a loose prop. Keep the purse and Peter's sheet reachable.
        (trader.distance < 1.58 &&
          cos(atan2(trader.x - p.x, p.z - trader.z) - yaw) > 0.88 &&
          !/^(Call out|Return the purse|Give Peter)/.test(conversation[0])))
    )
      offer(trader.label, () => G.writing.meet(trader))
    else if (conversation && !facingDoor) offer(...conversation)
    else if (site && !door) offer(site[0], site[1] === 'hill' ? city.sermon : () => G.city.evidence(site[1]))
    else if (hypot(p.x - rec.marker[0], p.z - rec.marker[1]) < 5.9) offer(rec.subject, () => record(rec))
    else {
      const near = door
      if (near)
        offer('Enter · ' + near.name, () => {
          const x = near.x - sin(near.a) * 1.21,
            z = near.z - cos(near.a) * 1.21
          if (free(x, z, 0.282)) {
            place(x, z, -near.a, 0.057)
            roam()
          }
        })
    }
  } else if (ride) {
    if (ride.elapsed > 1.2) offer('Land now', endRide)
  } else {
    for (const m of cast) {
      const a = m.root.position,
        d = hypot(p.x - a.x, p.z - a.z)
      if (
        !G.inspecting &&
        d < best &&
        inRoom() === (a.x < -4 && a.z > 8) &&
        free((p.x + a.x) / 2, (p.z + a.z) / 2, 0.02)
      ) {
        best = d
        offer('Talk to ' + words[m.line][0], () => speak(m))
      }
    }
    if (p.z > 29.6) offer('Go to the Rose playhouse', toRose)
    if (inRoom() && hypot(p.x + 9.55, p.z - 9.73) < 2.24) offer('Read Ovid', book)
    if (p.z < -2.75) offer(p.x < 14 ? 'Take the wherry east' : 'Take the wherry west', boardBoat)
  }
  const sm = city?.world.will.motion || G.traveller.motion
  G.target = sm?.air || sm?.climb ? null : choice
  const item = city?.props.held
  if (document.body.dataset.hold !== (item || '')) {
    document.body.dataset.hold = item || ''
    $('toss').textContent = item === 'barrel' ? 'Throw' : 'Swing'
    $('verb').textContent = $('toss').textContent
  }
  $('actionPad').hidden = !!(ride || G.mode)
  $('use').hidden = !G.target || !!G.mode
  if ($('use').dataset.s !== label) {
    $('use').innerHTML = '<kbd>E</kbd>' + label
    $('use').dataset.s = label
  }
  const placeLabel = district
    ? district.roomAt(p.x, p.z)?.name || district.close?.name(p) || (city ? districtName(p) : district.recipe.name)
    : ride
      ? 'On the Thames'
      : inRoom()
        ? 'The Crow'
        : p.z < 0
          ? 'Water stairs'
          : p.z < 6
            ? 'The wharf'
            : 'Bankside'
  if ($('place').textContent !== placeLabel) $('place').textContent = placeLabel
}

export function action(key) {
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
  if (key === 'Space' && !G.ride) {
    ;(G.city?.moves || roamMoves).jump()
    return
  }
  if (key === 'KeyJ') {
    visit('helen')
    return
  }
  if (key === 'KeyQ') G.city?.props.act()
  if (key === 'KeyC') G.city?.props.drop()
  if (key === 'KeyK') G.city?.keep()
  if (key === 'KeyX') G.city?.world.whistle()
  if (key === 'KeyE') {
    G.target?.()
    return
  }
  if (key === 'KeyB') {
    G.weather = (G.weather + 1) % 3
    say(skies[G.weather])
  }
  const shortcut = ['Digit7', 'Digit8', 'Digit9', 'Digit0'].indexOf(key)
  if (shortcut !== -1) visit(Object.keys(walks)[shortcut])
  if (key === 'KeyR') {
    toRose()
    return
  }
  if (key === 'KeyV') {
    G.first = !G.first
    $('view').title = G.first ? 'Third person (V)' : 'First person (V)'
    if (G.first && G.pitch > 0.48) G.pitch = 0.1
    say(G.first ? 'First person' : 'Third person')
  }
  if (key === 'KeyM') {
    const on = toggleSound()
    say(on ? 'Sound on' : 'Sound off')
  }
  if (key === 'KeyT') {
    G.period = (G.period + 1) % 3
    say([G.city ? 'Market morning' : 'Afternoon', 'Sundown', 'Moonlight'][G.period])
  }
  if (key === 'KeyH' || key === 'Escape') {
    G.hidden = false
    document.body.classList.remove('hide')
    help()
  }
  if (key === 'KeyF') {
    G.hidden = !G.hidden
    document.body.classList.toggle('hide', G.hidden)
  }
  if (/^Digit[1-6]$/.test(key)) reset(+key.slice(-1))
}
