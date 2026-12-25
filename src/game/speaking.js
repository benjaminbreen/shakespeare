// The last choice in a conversation: a blank line, for words of the player's
// own. A model answers as the person spoken to (src/writing/talk.js). With no
// model to ask, as in a published copy, the choice is not there.
import { answerTo, writer, writers } from '../writing/connect.js'
import { longest, typed } from '../writing/talk.js'
import { clock } from '../world/clock.js'
import { courted, heart, took } from './goodwill.js'
import { G, $ } from './session.js'

let helpers = []
writers().then((list) => (helpers = list))

// What each person and Will have said to one another since the page was opened,
// by who they are. The words written for them are kept with the rest, so that an
// answer can follow from either.
const talks = new Map()
const talkWith = (id) => {
  if (!talks.has(id)) talks.set(id, [])
  return talks.get(id)
}
export function said(id, line, by = '') {
  const talk = talkWith(id)
  if (line && talk.at(-1)?.answer !== line) talk.push({ ...(by && { said: by }), answer: line })
}

const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const parts = ['in the morning', 'late in the day', 'at night']
export function here(place = $('place')?.textContent) {
  const date = new Date(Date.UTC(1593, 9, 1 + clock.day())), hour = clock.hour()
  const month = date.toLocaleString('en-GB', { month: 'long', timeZone: 'UTC' })
  const time = (hour >= 20 || hour < 6 ? 2 : hour >= 16 ? 1 : 0) === G.period ? `, about ${Math.round(hour) % 12 || 12} of the clock` : ''
  return `${place || 'A street in London'}. ${days[clock.day() % 7]}, ${date.getUTCDate()} ${month} 1593, ${parts[G.period]}${time}. ${['Dry', 'Mist from the river', 'Rain'][G.weather]}.`
}

// Who the speech panel is about, from what the town knows of them.
export function someone(name, trade, notes = []) {
  const s = G.town?.addressed
  const own = s && G.town.drawn(s)?.actor === G.focus ? s : null
  const look = own?.d || G.focus?.profile || G.focus?.d
  const who = look?.age ? (look.age < 15 ? (look.female ? 'girl' : 'boy') : look.female ? 'woman' : 'man') : ''
  const { visits = 0, favour = 0, wrong = 0 } = own?.memory || {}
  const knows = [name, ...talkWith(name + '|' + trade).map((t) => t.answer)].some((t) => /\bWill\b|Shakespeare/.test(t || ''))
  const near = G.district?.id === 'helen'
  return {
    person: [name + ', ' + trade.toLowerCase(), who && `a ${who} of about ${Math.round(look.age)}`].filter(Boolean).join(', ') + '.' + notes.map((t) => ' ' + t + '.').join(''),
    talking_to:
      knows || near
        ? 'Will Shakespeare, a player and maker of plays, not yet thirty, whom they know' + (near ? ' as a lodger in the parish' : '')
        : 'A man not yet thirty, decently dressed, whom they do not know by name',
    before:
      wrong > favour ? 'He has done them some wrong, and they bear him a grudge.' : favour ? 'He has done them a good turn.' : visits > 1 ? 'They have passed a word or two before this.' : 'Nothing. They have not met before.',
    ...heart(courted()),
  }
}

// The line itself. `about` gives what the model is told when it is wanted, and
// `answered` puts the reply on show.
export function ownWords({ id, about, answered }) {
  const who = writer(helpers)
  if (!who) return null
  const form = document.createElement('form')
  form.className = 'own-words'
  form.innerHTML = `<input type="text" maxlength="${longest}" autocomplete="off" enterkeyhint="send" placeholder="Say something else" aria-label="Say something of your own"><small role="status"></small>`
  const [field, note] = form.children
  const stop = new AbortController()
  form.onsubmit = async (e) => {
    e.preventDefault()
    const words = typed(field.value)
    if (!words || field.readOnly) return
    field.readOnly = true
    form.classList.add('waiting')
    note.textContent = ''
    const talk = talkWith(id), s = courted()
    const heard = await answerTo({ ...about(), so_far: talk.slice(-10), said: words }, who, stop.signal)
    field.readOnly = false
    form.classList.remove('waiting')
    if (!form.isConnected) return
    if (!heard) {
      note.textContent = 'They did not hear you.'
      return
    }
    talk.push({ said: words, answer: heard.says })
    field.value = ''
    if (s) took(s, heard)
    answered(heard.says)
  }
  form.leave = () => stop.abort()
  return form
}
