// What the HUD does on its own: the title that gives way to the errand in
// hand, the keys for moving that go once each has been used, and Will's
// likeness in the crest.
import * as T from 'three'
import { S } from '../settings.js'
import { G, $, hypot, vec } from './session.js'
import { cam } from './stage.js'
import { help } from './panels.js'
import { pause, paused } from './front.js'
import { heartHud } from './hearts.js'
import { notices, say, telling } from './notices.js'
import { offer, prompt, nearest } from './prompt.js'

// Seconds of play for which the title stands before it gives way.
const titleFor = 6
let header,
  hearts,
  cameo,
  played = 0,
  held = false,
  letGo = 0,
  sitter = null

// The keys for moving, and how much use teaches each: seconds of walking,
// pixels of dragging, seconds of running, one jump. What has been learned
// belongs to the device, like the settings, and is kept under its own key.
const lessons = { walk: 2.4, look: 260, run: 1.2, jump: 1 }
const used = { walk: 0, look: 0, run: 0, jump: 0 }
const learnedKey = 'sit-keys-learned'
// Three more keys are shown only when they would be of use: Z by something
// that could be lifted, U once there is an idea to write with, and X while a
// dog's nose would help. Z and U go for good after three presses. The
// Notebook stays, since it carries a count. The guide (H) always lists them
// all, and under a finger they are buttons and stay (style.css).
const presses = { KeyU: 0, KeyZ: 0 }
// A hint that has been up this long goes, used or not. The guide has it.
const patience = 32
const shownFor = { walk: 0, look: 0, run: 0, jump: 0 }
const learned = new Set()
let dragged = 0

function teach(name, at) {
  if (learned.has(name)) return
  learned.add(name)
  if (name in presses) $('legend').dataset.known = Object.keys(presses).filter((k) => learned.has(k)).join(' ')
  if (at !== undefined) remember()
  const el = document.querySelector('[data-learn=' + name + ']')
  if (!el) return
  if (at === undefined) {
    el.hidden = true
    return
  }
  el.classList.add('learned')
  setTimeout(() => (el.hidden = true), 1500)
}
function remember() {
  try {
    localStorage.setItem(learnedKey, [...learned].join(' '))
  } catch {
    // Without storage the keys are taught again next time.
  }
}

function learn(dt) {
  if (G.mode || Object.keys(lessons).every((name) => learned.has(name))) return
  const k = G.keys
  const walking =
    ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown'].some((c) => k.has(c)) ||
    hypot(G.stickX, G.stickY) > 0.3
  if (walking) used.walk += dt
  if (walking && (k.has('ShiftLeft') || k.has('ShiftRight'))) used.run += dt
  if (k.has('Space')) used.jump = 1
  const travel = G.drag?.travel || 0
  if (travel > dragged) used.look += travel - dragged
  dragged = travel
  // One hint is up at a time (style.css), the first not yet learned.
  const up = Object.keys(lessons).find((name) => !learned.has(name))
  if (up) shownFor[up] += dt
  for (const name in lessons) if (used[name] >= lessons[name] || shownFor[name] > patience) teach(name, G.t)
}

// While the pointer rests, the picture has the screen to itself. The crow,
// the compass with the date, and whatever Will can do now stay. The buttons,
// the errand and the Notebook come back when the pointer moves, when a key
// takes the focus to them, or for a while when one of them has news.
const restAfter = 3200, newsFor = 9000, firstLook = 9000
let stirred = 0,
  hudHover = 0,
  hudFocus = false,
  wasResting = null
const news = { hue: 0, streetNotes: 0 }
const newsShown = { hue: false, streetNotes: false }
function stir() {
  stirred = performance.now()
}
function tell(id) {
  news[id] = performance.now()
}
function rest() {
  const now = performance.now(), plate = $('hud')
  if (G.mode || G.hidden || !S.interface.rest) stirred = now
  const resting = now - stirred > restAfter && !held && !hudHover && !hudFocus
  if (wasResting !== resting) {
    wasResting = resting
    plate.toggleAttribute('data-rest', resting)
  }
  for (const id in news) {
    const on = now - news[id] < newsFor
    if (newsShown[id] !== on) {
      newsShown[id] = on
      $(id).classList.toggle('news', on)
    }
  }
}

// The pointer has come onto the crest, or left the header.
function hold(on) {
  if (held === on) return
  held = on
  header.toggleAttribute('data-held', on)
  if (on) sitter.sit()
  else letGo = performance.now()
  face()
}

function face() {
  const now = held || (!G.place.heist && played < titleFor) ? 'title' : 'errand'
  if (header.dataset.face !== now) header.dataset.face = now
}

// Will's head and shoulders, drawn in the ring of the crest: the very
// figure that walks the street, as he stands at this moment, against the
// blue of a limner's miniature. It has a renderer of its own, made the
// first time it is asked for, and draws only while the crest is held.
function likeness(canvas) {
  let renderer,
    ready = false,
    failed = false,
    width = 0
  const room = new T.Scene(),
    lens = new T.PerspectiveCamera(25, 1, 0.05, 9),
    mount = new T.Group()
  mount.matrixAutoUpdate = false
  room.add(mount)
  const lamp = (tone, power, x, y, z) => {
    const l = new T.DirectionalLight(tone, power)
    l.position.set(x, y, z)
    room.add(l)
  }
  room.add(new T.HemisphereLight(0xfff2e8, 0x8d97b4, 1.15))
  lamp(0xffe2b8, 2.3, -1.6, 1.9, 2.6)
  lamp(0xffc980, 2.4, 1.9, 1.5, -1.7)
  lamp(0xbcd6ff, 0.5, 2.6, 0.6, 1.4)
  const eyes = vec(),
    size = new T.Matrix4()

  // Stand Will in the room for one drawing, then put him back. His own
  // place in the street is undone, not changed: the walk, the save and the
  // contact of his feet all read it.
  function seated(draw) {
    const will = G.will,
      actor = will?.root
    if (!actor?.parent) return
    const parent = actor.parent,
      visible = actor.visible
    actor.updateMatrix()
    mount.matrix
      .copy(actor.matrix)
      .invert()
      .premultiply(size.makeScale(will.height, will.height, will.height))
    mount.matrixWorldNeedsUpdate = true
    mount.add(actor)
    actor.visible = true
    try {
      room.updateMatrixWorld(true)
      // The camera keeps to his eyes, so the face holds still in the ring
      // while he walks, and stands a little to his left.
      eyes.set(0, 0.075, 0.03)
      will.head.localToWorld(eyes)
      const k = will.height,
        a = 0.36
      lens.position.set(eyes.x + Math.sin(a) * 1.08 * k, eyes.y + 0.02 * k, eyes.z + Math.cos(a) * 1.08 * k)
      lens.lookAt(eyes.x, eyes.y - 0.052 * k, eyes.z)
      draw()
    } finally {
      actor.visible = visible
      mount.remove(actor)
      parent.add(actor)
    }
  }
  function fit() {
    const w = canvas.clientWidth
    if (!w || w === width) return
    width = w
    renderer.setPixelRatio(Math.min(devicePixelRatio * 1.28, 3))
    renderer.setSize(w, w, false)
  }
  function make() {
    try {
      renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
    } catch {
      failed = true
      return
    }
    fit()
    // The first drawing builds his materials for this renderer. Where the
    // browser can, that is done off to one side, and the crow stays until
    // the likeness is ready.
    seated(() => {
      const done = () => (ready = true)
      if (renderer.compileAsync) renderer.compileAsync(room, lens).then(done, done)
      else done()
    })
  }
  return {
    sit() {
      if (!renderer && !failed) make()
    },
    // Each frame. `showing` while the crest is held. `closing` for a moment
    // after, so that the ring shuts on a living face.
    frame(showing, closing) {
      const drawn = ready && !failed && (showing || closing)
      if (drawn) {
        fit()
        seated(() => renderer.render(room, lens))
      }
      cameo.classList.toggle('sitting', drawn && showing)
    },
  }
}

export function startHud() {
  header = $('hud').querySelector('header')
  hearts = heartHud($('hud'))
  cameo = $('cameo')
  sitter = likeness($('likeness'))
  const plate = $('hud')
  for (const el of [plate.querySelector('nav'), $('hue'), $('streetNotes')]) {
    if (!el) continue
    el.addEventListener('pointerenter', () => { hudHover++ })
    el.addEventListener('pointerleave', () => { hudHover = Math.max(0, hudHover - 1) })
  }
  const nav = plate.querySelector('nav')
  if (nav) {
    nav.addEventListener('focusin', (e) => {
      hudFocus = e.target.matches?.(':focus-visible') ?? false
    })
    nav.addEventListener('focusout', () => { hudFocus = false })
  }
  try {
    for (const name of (localStorage.getItem(learnedKey) || '').split(' ')) if (name in lessons || name in presses) teach(name)
  } catch {
    // Nothing kept.
  }
  window.addEventListener('keydown', (e) => {
    if (e.repeat || !(e.code in presses) || !G.ready || e.target.closest?.('input, textarea, [contenteditable]')) return
    if (++presses[e.code] === 3) teach(e.code, G.t)
  })
  // A drag turns the view and is not a wish to see the buttons.
  window.addEventListener('pointermove', (e) => {
    if (!e.buttons && Math.abs(e.movementX) + Math.abs(e.movementY) > 1) stir()
  })
  window.addEventListener('pointerdown', (e) => {
    if (e.target.closest?.('nav, header, #legend')) stir()
  })
  stirred = performance.now() + firstLook
  cameo.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'touch') hold(true)
  })
  header.addEventListener('pointerleave', () => hold(false))
  cameo.addEventListener('focus', () => {
    if (cameo.matches(':focus-visible')) hold(true)
  })
  cameo.addEventListener('blur', () => hold(false))
  cameo.onclick = () => {
    cameo.blur()
    hold(false)
    if (!G.mode && !G.ride) G.writing?.open('person')
  }
  $('errand').onclick = help
  $('logotype').onclick = () => pause()
  // A new errand is written in afresh.
  const errand = $('hue')
  new MutationObserver(() => {
    tell('hue')
    if (header.dataset.face !== 'errand') return
    errand.classList.remove('fresh')
    void errand.offsetWidth
    errand.classList.add('fresh')
  }).observe($('task'), { childList: true, characterData: true, subtree: true })
  errand.addEventListener('animationend', () => errand.classList.remove('fresh'))
}

// Each frame of play.
export function hud(dt) {
  if (!G.mode) played += dt
  hearts(dt, G.ready && !G.mode && !paused() && !G.writing?.active())
  face()
  // A line the search or the theft is holding up. The eye tells it while the
  // eye is open, and otherwise it goes with the rest of the news.
  const passing = (!G.composition && !G.place.heist?.done && (G.trouble?.line || G.thief.passing)) || null
  const told = awareness(passing)
  courseHud()
  strip()
  notices(dt, told ? null : passing)
  learn(dt)
  rest()
  sitter.frame(held, performance.now() - letGo < 560)
}

const mark = vec()
const devices = {
  purse: 'M17 14L15 10L20 12L25 10L23 14Q33 27 20 27Q7 27 17 14M16 15H25M20 18V24M18 21H22',
  letter: 'M11 13H29V25H11ZM11 13L20 20L29 13M12 24L17 18M28 24L23 18',
  book: 'M20 14Q16 11 11 12V25Q16 24 20 27Q24 24 29 25V12Q24 11 20 14V27M14 16L17 17M14 19L17 20',
  key: 'M18 17A4 4 0 1 0 18.1 17M18 17L27 26L29 24M23 22L25 20',
  ring: 'M20 16A5.5 5.5 0 1 0 20.1 16M20 16L15 12L17 10H23L25 12Z',
  silk: 'M12 16Q18 6 22 17Q26 7 28 14Q26 20 21 18L27 26L23 25L20 20L16 27L12 26L19 18Q15 20 12 16Z',
}
// Will's own eye on who is watching him. Returns whether it told `passing`.
function awareness(passing) {
  const panel = $('watchful'),
    marker = $('quarry'),
    pebble = $('pebble')
  const a = G.thief.status
  // The search for Will, if one is on (src/game/trouble.js).
  const hunt = G.trouble?.status
  const visible = !G.mode && !G.hidden && !G.ride && !G.composition && !G.place.heist?.done
  panel.hidden = !visible || !(a.quiet || a.count || a.key || a.exposure || hunt)
  const hot = a.alert || a.exposure > 0.05 || !!hunt?.hot
  if (!panel.hidden) {
    const name = passing
      ? passing.text
      : hunt && (hunt.hot || !a.exposure)
      ? hunt.text
      : a.hidden
      ? 'Under cover'
      : a.watcher
        ? a.watcher.name + ' sees you'
        : a.alert
          ? 'Spotted'
          : a.exposure > 0.05
            ? 'Suspicious'
            : a.quiet
              ? 'Unseen'
              : a.count
                ? 'Getting away'
                : 'Key in hand'
    const haul = [a.key && (a.quiet || a.count) ? 'Brass key' : '', a.count ? a.count + ' in hand' : '']
      .filter(Boolean)
      .join(' · ')
    panel.classList.toggle('danger', hot && !a.hidden)
    if ($('attention').textContent !== name) $('attention').textContent = name
    if ($('takings').textContent !== haul) $('takings').textContent = haul
    panel.style.setProperty('--seen', Math.min(1, hunt?.sure || a.exposure || a.watcher?.seen * 0.55 || 0))
    pebble.hidden = !G.thief.canToss()
    if (!pebble.hidden) {
      const label = a.cooldown ? 'Ready in ' + Math.ceil(a.cooldown) + 's' : 'Throw pebble'
      if (pebble.lastChild.textContent !== label) pebble.lastChild.textContent = label
      pebble.disabled = !!a.cooldown
    }
  }
  const open = !panel.hidden
  const item = a.focused
  marker.hidden = true
  if (!visible || !item || item.edge || G.place.household?.peek()) return open
  const kind = item.boxed && G.thief.locked ? 'key' : item.item.kind
  mark.copy(item.point)
  mark.y += item.actor ? 1.13 * item.actor.height : item.boxed ? 0.55 : 0.4
  cam.updateMatrixWorld()
  mark.project(cam)
  if (mark.z > 1 || mark.z < -1 || Math.abs(mark.x) > 0.93 || Math.abs(mark.y) > 0.77) return open
  marker.hidden = false
  if (marker.dataset.kind !== kind) {
    marker.dataset.kind = kind
    $('token').setAttribute('d', devices[kind])
  }
  marker.classList.toggle('danger', hot && !a.hidden)
  marker.style.left = 50 + mark.x * 50 + '%'
  marker.style.top = 50 - mark.y * 50 + '%'
  return open
}
// The keys on show, and how many ideas the Notebook holds.
let scraps = -1
function strip() {
  const count = G.writing?.count() || 0
  if (scraps !== count) {
    // The first idea of all says where it has gone.
    if (scraps === 0 && count === 1 && !matchMedia('(pointer: coarse)').matches) say('N opens the Notebook')
    $('scraps').textContent = (scraps = count) || ''
    tell('streetNotes')
  }
  const { near, quiet } = G.thief.status
  const keys = [(near || quiet) && 'KeyZ', count && 'KeyU', G.city?.world.score?.stage === 'chase' && 'KeyX'].filter(Boolean).join(' ')
  if ($('legend').dataset.now !== keys) $('legend').dataset.now = keys
}
const touchControls = matchMedia('(pointer:coarse), (max-width:690px)')
function promptText(text) {
  if (!touchControls.matches) return text
  return text
    .replace(/A D|W S/g, 'Stick')
    .replace(/\bSpace\b/g, '↑')
    .replace(/\bZ  /g, 'Sneak  ·  ')
    .replace(/\b[QCX] (?:· )?/g, '')
    .replace(/·  Stick$/, 'with the stick')
}
function courseHud() {
  const { heist } = G.place
  const work = G.hands?.hint()
  const theft = G.thief.hint() || work
  const cue = $('cue'),
    lip = $('lip'),
    errand = $('errand')
  const active = !G.mode && !G.hidden && !G.ride && !G.composition
  const route = active ? G.town.moves.guide() : null
  const courseHint = active && heist ? heist.cue(route) : route
  const grip = G.walker.motion.grip
  // What he must do in the room he is in, or to come by what flies past.
  const room = active && !G.thief.busy ? G.writing?.field.clue : null
  let hint = active && theft && !grip && !heist?.guard.danger ? theft : courseHint || room
  // At work on something, or asked what he will do, he wants no other advice.
  if (hint && hint !== work && !hint.danger && (G.hands?.busy || G.picked?.())) hint = null
  // Advice and a prompt are not both given. Advice on a theft comes before a
  // prompt about something else, and a prompt before any other advice.
  const taking = !!hint && offer.theft && !hint.meter
  const pressing = !!hint && !taking && (hint.danger || !!hint.meter)
  const stalking = !!hint && hint === theft && !offer.theft
  const waits = !!hint && !heist && (pressing || stalking)
  if (hint && !pressing && !waits && nearest()) hint = null
  prompt(waits, telling())
  if (errand.hidden !== !heist) errand.hidden = !heist
  if (heist && errand.lastChild.textContent !== heist.objective)
    errand.lastChild.textContent = heist.objective
  if (cue.hidden !== !hint?.text) cue.hidden = !hint?.text
  if (!cue.hidden) {
    const text = promptText(hint.text)
    if (cue.firstChild.textContent !== text) cue.firstChild.textContent = text
    cue.classList.toggle('danger', !!hint.danger)
    cue.classList.toggle('now', !!hint.meter && hint.odds === 1)
    if (cue.lastChild.hidden !== !hint.meter) cue.lastChild.hidden = !hint.meter
    if (hint.meter) cue.lastChild.style.transform = 'scaleX(' + hint.meter + ')'
  }
  const option = heist?.guard.option
  const fight = option === 'cut' || option === 'seize' || (heist?.guard.danger && !route?.drop)
  const hide = (button, value) => {
    if (button.hidden !== value) button.hidden = value
  }
  hide($('cut'), !fight && !option)
  hide($('thrust'), !fight)
  hide($('defend'), !fight && !route?.drop)
  const primary = option === 'dive' ? 'Dive' : option === 'seize' ? 'Disarm' : 'Cut'
  const secondary = fight ? 'Parry' : G.walker.motion.grip ? 'Drop' : 'Hang'
  if ($('cut').textContent !== primary) $('cut').textContent = primary
  if ($('defend').textContent !== secondary) $('defend').textContent = secondary
  if (!route?.aim || heist?.guard.danger || option) return hide(lip, true)
  const { x, y, z } = route.aim
  cam.updateMatrixWorld()
  mark.set(x, y + G.place.groundAt(x, z) + 0.09, z).project(cam)
  if (Math.abs(mark.x) > 0.96 || Math.abs(mark.y) > 0.95 || mark.z > 1 || mark.z < -1) return hide(lip, true)
  lip.style.left = 50 + mark.x * 50 + '%'
  lip.style.top = 50 - mark.y * 50 + '%'
  lip.classList.toggle('risk', route.odds < 1)
  hide(lip, false)
}

// What Will overhears in the street, the same in every place: the line
// the town says he hears best (src/town/), under the picture, with the
// speaker's name before it. It is shown when nothing else is: a message goes
// before it, and so does the name of a key, unless the words are for Will. A
// line that has once given way does not come back.
let heard = -1,
  missed = -1
export function overheard(s) {
  const echo = $('echo')
  const early = s && (telling() || (s.speech.to?.id !== 'will' && (G.prompt || !$('cue').hidden)))
  if (s && early && s.speech.id === heard) missed = heard
  echo.hidden = !s || early || s.speech.id === missed
  if (echo.hidden || s.speech.id === heard) return
  heard = s.speech.id
  $('voice').textContent = s.name
  $('words').textContent = s.speech.line
}
