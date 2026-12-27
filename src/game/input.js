// The keyboard, dragging to look, the wheel, a pinch, the touch stick and
// the HUD buttons.
import { S } from '../settings.js'
import { G, $, hypot, max, clamp } from './session.js'
import { world } from './stage.js'
import { close, roam } from './panels.js'
import { action } from './interact.js'
import { tableware } from '../things/tableware.js'
import { tips } from './pointer.js'
import { zoomBy, tiltRange } from './camera.js'
import { inFlight, skipFlight, canSkipFlight } from './flight.js'

let stick, knob

export function releaseStick() {
  G.stickX = G.stickY = 0
  knob.style.transform = ''
}
function moveStick(e) {
  const rect = stick.getBoundingClientRect(),
    x = e.clientX - rect.left - rect.width / 2,
    y = rect.height * 0.5 - e.clientY + rect.top
  const f = max(rect.width * 0.33, hypot(x, y))
  G.stickX = x / f
  G.stickY = y / f
  knob.style.transform = 'translate(' + G.stickX * 29 + 'px,' + -G.stickY * 29 + 'px)'
}

export function startInput() {
  const { keys } = G
  for (const [id, k] of Object.entries({
    atlas: 'G',
    view: 'V',
    audio: 'M',
    cog: 'O',
    folio: 'H',
    use: 'E',
  }))
    $(id).onclick = (e) => {
      e.currentTarget.blur()
      action('Key' + k)
    }
  for (const [id, key] of [
    ['leap', 'Space'],
    ['cut', 'KeyQ'],
    ['pebble', 'KeyQ'],
    ['thrust', 'KeyX'],
    ['defend', 'KeyC'],
    ['toss', 'KeyQ'],
    ['putDown', 'KeyC'],
  ]) {
    $(id).onclick = (e) => {
      e.currentTarget.blur()
      action(key)
    }
  }
  // Under the thumb there is one button, and it does what the prompt says.
  $('act').onclick = (e) => {
    e.currentTarget.blur()
    action(G.prompt === 'E' ? 'KeyE' : 'KeyF')
  }
  $('streetNotes').onclick = (e) => {
    e.currentTarget.blur()
    action('KeyN')
  }
  $('scrim').onclick = (e) => {
    if (e.target === $('scrim')) close()
  }
  window.addEventListener('keydown', (e) => {
    if (G.writing?.active()) return
    if (e.ctrlKey || e.metaKey || e.altKey) return
    if (
      (e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) &&
      e.code !== 'Escape'
    )
      return
    // A slider takes no letters, so O still closes the settings from one.
    if (e.target instanceof HTMLInputElement && e.target.type !== 'range' && e.code !== 'Escape') {
      if (e.code === 'Enter' && e.target.id === 'planNo') $('changePlan').click()
      return
    }
    if (
      ['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown'].includes(e.code) &&
      !G.mode
    )
      e.preventDefault()
    // Will can still walk while the settings are open, to try a change.
    if (!G.mode || (G.mode === 'settings' && /^(Key[WASD]|Shift(Left|Right))$/.test(e.code))) keys.add(e.code)
    if (!e.repeat) action(e.code)
  })
  window.addEventListener('keyup', (e) => keys.delete(e.code))
  window.addEventListener('blur', () => {
    keys.clear()
    G.drag = null
    releaseStick()
  })
  const busy = () => G.mode && G.mode !== 'settings'
  // A second finger on the street while the first is looking: the two
  // pinch to zoom, and the look waits until one of them lifts.
  let pinch = null
  const gap = (e) => hypot(e.clientX - G.drag.x, e.clientY - G.drag.y)
  world.addEventListener('contextmenu', (e) => e.preventDefault())
  world.addEventListener('pointerdown', (e) => {
    if (inFlight()) {
      if (canSkipFlight()) skipFlight()
      return
    }
    if (busy()) return
    if (G.drag) {
      if (!pinch && e.pointerType === 'touch') {
        pinch = { id: e.pointerId, gap: gap(e) }
        // Two fingers are never a tap.
        G.drag.travel = Infinity
      }
      return
    }
    G.drag = { x: e.clientX, y: e.clientY, id: e.pointerId, travel: 0, start: e.timeStamp }
    world.setPointerCapture(e.pointerId)
  })
  world.addEventListener('pointermove', (e) => {
    const { drag } = G
    if (!drag || busy()) return
    if (pinch) {
      if (e.pointerId === drag.id) {
        drag.x = e.clientX
        drag.y = e.clientY
      }
      if (e.pointerId === pinch.id || e.pointerId === drag.id) {
        // The second finger is not captured, so its place is only known
        // from its own moves. Measure on those.
        if (e.pointerId === pinch.id) {
          const now = gap(e)
          zoomBy(Math.log(max(1, pinch.gap) / max(1, now)) * 3.4)
          pinch.gap = now
        }
        roam()
      }
      return
    }
    if (e.pointerId !== drag.id) return
    const k = (e.pointerType === 'touch' ? 0.006 : 0.0047) * S.camera.sensitivity
    G.yaw += (e.clientX - drag.x) * k
    G.pitch = clamp(G.pitch + (e.clientY - drag.y) * k * 0.63 * (S.camera.invertY ? -1 : 1), ...tiltRange())
    drag.travel += hypot(e.clientX - drag.x, e.clientY - drag.y)
    drag.x = e.clientX
    drag.y = e.clientY
    roam()
  })
  const unpinch = (e) => {
    if (pinch?.id === e.pointerId) pinch = null
  }
  world.addEventListener('pointerup', unpinch)
  world.addEventListener('pointercancel', unpinch)
  world.onlostpointercapture =
    world.onpointerup =
    world.onpointercancel =
      (e) => {
        const { drag } = G
        if (drag?.id === e.pointerId) {
          if (e.type === 'pointerup' && drag.travel < 7 && e.button === 0 && !G.mode) {
            // A press that does not move, on a named thing, keeps its note
            // open. Otherwise a quick click acts only when Will holds something,
            // is sneaking with a pebble ready, or is in a Magpie fight.
            const armed = !!(tableware.held || G.props?.held)
            const taken = !armed && !G.sense && tips.click(e)
            const fighting = !!(G.place.heist?.guard.danger || G.place.heist?.guard.option)
            if (!taken && e.timeStamp - drag.start < 350 && (armed || fighting || G.thief.canToss())) action('KeyQ')
          }
          G.drag = null
          pinch = null
        }
      }
  world.onwheel = (e) => {
    if (inFlight()) return
    // A line-stepped wheel reports lines, not pixels.
    zoomBy(clamp(e.deltaY * (e.deltaMode ? 0.13 : 0.004), -1.2, 1.2))
  }
  stick = $('stick')
  knob = stick.firstChild
  stick.onpointerdown = (e) => {
    stick.setPointerCapture(e.pointerId)
    moveStick(e)
  }
  stick.onpointermove = (e) => {
    if (stick.hasPointerCapture(e.pointerId)) moveStick(e)
  }
  stick.onlostpointercapture = releaseStick
}
