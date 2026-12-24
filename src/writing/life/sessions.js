import { candle } from '../../menu.js'
import { createLifeWorld, services } from './world.js'
import { conversation } from './conversation.js'
import { overhear, refreshLanguage } from '../encounters.js'
import { skills } from './goods.js'
import { dresser, portraitStudio } from './figure.js'
import { counter } from './panels.js'
import { ring } from './sound.js'
import { readAloud, stopReading } from '../../sound.js'
import styles from './life.css?raw'

// A world resident, a scripted introduction and a counter all refer to
// the same people. Game time and archives continue to belong to the ledger.
export function sessions({
  host,
  state,
  has,
  collect,
  save,
  record,
  open,
  spend,
  sound,
  chime,
  notify,
  unlock,
  time,
}) {
  const world = createLifeWorld(host)
  const dress = dresser(host.will),
    show = portraitStudio()
  const pairs = services.filter((q) => q.with)
  let target
  dress(state().life.equipped)
  // Two who are talking near Will, for him to listen to (src/ideas/listen.js).
  // What he hears is a first meeting with the one who has the language.
  function talks() {
    const p = host.will.root.position
    for (const { id } of pairs) {
      const q = world.at(id)
      if (!q?.partner || q.distance > 12 || has('visit-' + id + '-0') || Math.hypot(q.x - q.partner.x, q.z - q.partner.z) > 3.6) continue
      if (!host.live().city?.world.road.line(p, q, 0.02)) continue
      return [{ choices: ['ships'], two: [q.citizen, q.partner.citizen], done: () => overhear({ state: state(), id, place: q.place, collect }) }]
    }
    return []
  }
  function mount(root, view) {
    root.innerHTML = '<style>' + styles + '</style>'
    root.classList.add('life')
    root.dataset.skin = document.body.dataset.theme || 'overlay'
    document.body.dataset.sitting = view
    const person = view === 'person'
    if (root.dataset.skin === 'candle')
      root.insertAdjacentHTML('beforeend', '<div class="desk-light">' + candle + '</div>')
    const subject = person ? host.will : target.figure()
    const s = state(),
      place = person ? document.getElementById('place')?.textContent : target.place
    const el = document.createElement('div')
    el.className = 'sitter ' + (person ? 'own' : 'other')
    root.append(el)
    const model = show(el, subject, !person)
    const close = () => open('')
    const context = { root, state: s, place, close, collect, save, spend, sound, chime, notify, record }
    const dispose =
      view === 'conversation'
        ? conversation({ ...context, id: target.id, reaction: model.react, present: model.present, voice: (text) => {
            model.say(text)
            if (text) readAloud(text, { who: subject })
            else stopReading('talk')
          } })
        : counter({
            ...context,
            target: person ? null : target,
            model,
            time,
            sought: person ? host.sought : null,
            chat: person
              ? null
              : () => {
                  close()
                  host.live().city?.talkTo(target.citizen)
                },
            ring: (event) => ring(host.findTone, event),
            finish(result, op, id) {
              if (result.skill) {
                const person = skills[result.skill]?.person
                if (person) refreshLanguage({ state: s, id: person, collect, place })
                unlock('visit')
              }
              dress(s.life.equipped)
              if (result.entry) collect({ ...result.entry, place }, 'quiet')
              record(result.event)
              if (result.minutes) return spend(result.minutes)
              save()
              return false
            },
          })
    function key(e) {
      if (e.ctrlKey || e.altKey || e.metaKey || e.composedPath()[0] instanceof HTMLInputElement) return
      if (e.code === 'KeyI' && !e.repeat) {
        e.preventDefault()
        e.stopImmediatePropagation()
        if (person) close()
        else open('person')
      }
    }
    window.addEventListener('keydown', key, true)
    return () => {
      window.removeEventListener('keydown', key, true)
      dispose?.()
      stopReading('talk')
      model.close()
      el.remove()
      root.querySelector('.desk-light')?.remove()
      root.classList.remove('life')
      delete root.dataset.skin
      delete document.body.dataset.sitting
    }
  }
  return {
    talks,
    mount,
    near: world.near,
    restore: () => dress(state().life.equipped),
    worn: () => ({ ...state().life.equipped }),
    streetUpdate(frame) {
      world.update({ ...frame, visits: state().visits })
    },
    meet(resident) {
      target = resident
      world.hide()
      open(resident.kind === 'shop' ? 'shop' : 'conversation')
    },
  }
}
