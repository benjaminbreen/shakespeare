import { candle } from '../../menu.js'
import { createLifeWorld, services } from './world.js'
import { conversation } from './conversation.js'
import { overhear, refreshLanguage } from '../encounters.js'
import { overheard } from '../field/index.js'
import { skills } from './goods.js'
import { dresser, portraitStudio } from './figure.js'
import { counter } from './panels.js'
import { ring } from './sound.js'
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
  let target,
    progress = 0,
    pair
  dress(state().life.equipped)
  function listen({ city, p, dt }, quiet) {
    let contact
    for (const entry of pairs) {
      const q = world.at(entry.id)
      if (
        q?.partner &&
        q.distance < 6.2 &&
        Math.hypot(q.x - q.partner.x, q.z - q.partner.z) < 3.6 &&
        (!contact || q.distance < contact.distance)
      )
        contact = q
    }
    if (pair !== contact) progress = 0
    pair = contact
    if (!contact || has('visit-' + contact.id + '-0') || !city.world.road.line(p, contact, 0.02)) {
      progress = 0
      return {}
    }
    const { id, place, partner } = contact
    const status = overheard(p, contact, partner, quiet)
    progress = Math.max(0, progress + (status === 'clear' ? 1 : -2) * dt)
    if (progress >= 1.55) {
      progress = 0
      overhear({ state: state(), id, place, collect })
      return {}
    }
    const messages = {
      clear: 'Listening…',
      seen: 'Slip out of their sight.',
      near: 'Two voices · Sneak closer',
      noisy: 'Sneak to listen · Z',
    }
    return { message: !quiet && contact.distance < 2.25 ? '' : messages[status], amount: progress / 1.55 }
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
        ? conversation({ ...context, id: target.id, reaction: model.react, present: model.present, voice: model.say })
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
      if (e.ctrlKey || e.altKey || e.metaKey) return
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
      model.close()
      el.remove()
      root.querySelector('.desk-light')?.remove()
      root.classList.remove('life')
      delete root.dataset.skin
      delete document.body.dataset.sitting
    }
  }
  return {
    listen,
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
