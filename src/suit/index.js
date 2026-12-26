// The debt, the seven, and the players and writers of 1593, joined to the game.
// See README.md.
import { save } from '../world/save.js'
import { clock } from '../world/clock.js'
import { travellers } from '../town/journeys.js'
import { G, params } from '../game/session.js'
import { find } from '../game/notices.js'
import { close, display } from '../game/panels.js'
import { price } from '../writing/life/trade.js'
import { borrowed, claimed, debt } from './debt.js'
import { byId, men, others, writers } from './men.js'
import { whereabouts } from './rounds.js'
import { converse } from './talk.js'

const source = 'https://shakespearedocumented.folger.edu/resource/document/shakespeare-burbage-crosse-shaa-and-3-others-each-sued-40'

export function installSuit() {
  for (const t of travellers('bank')) {
    if (!t.own?.man) continue
    t.own.talk = converse
    t.own.card = () => ({ kind: t.own.man.title, name: t.own.man.name, note: t.own.man.note })
  }
  const suit = debt({ store: save.section('suit'), day: () => clock.day() })
  const has = (id) => !!byId[id]?.start || G.feelings.company().some((p) => p.id === id)
  const where = (m) => m.place + '. ' + whereabouts(m.id) + '.'
  let since = 0, reminded = false

  // The notices come once each, in turn: the suit itself, and each court day as
  // it goes by unpaid. Coming back to a game with the debt unpaid brings one
  // reminder. They wait until he is in the street with nothing open.
  function update(dt) {
    since = G.mode ? 0 : since + dt
    if (since < 2.5) return
    since = 0
    const due = suit.due(), fresh = suit.told < due
    if (!due || (!fresh && reminded) || params.has('check')) return
    reminded = true
    if (fresh) suit.tell(due)
    const next = suit.next()
    find({
      mark: '§',
      title: !fresh ? 'You are in debt' : ['', 'You are sued for debt', 'The first court day is past', 'The last court day is past'][due],
      small: price(suit.owed()) + (next ? ' by ' + next.date.replace(/ \d+$/, '') : ' owed') + ' · press Y',
      stay: fresh ? 9 : 6,
      open: writ,
    })
  }

  // The suit in plain words, with what is known kept apart from what is guessed.
  function writ() {
    display(
      'help',
      'Court of Common Pleas · Michaelmas 1593',
      'Warman and Grymes against seven men',
      `<p>Anthony Warman and Hector Grymes sued William Shakespeare, Richard Burbage, Samuel Crosse, Robert Shaa, Bevis Todd, Arnold Shepparde alias van Cullen and William Pateson for ${price(claimed)} each. None of them came to court, and the sheriffs answered that they could not be found.</p>
       <p>A missed payment usually doubled a debt, so each man may have borrowed ${price(borrowed)}. What the money was for is not known. That they borrowed it to keep a company together, and that ${price(borrowed)} would settle it, are guesses made for this game.</p>
       <p><a href="${source}" target="_blank" rel="noopener">Read the record at Shakespeare Documented ↗</a></p>`,
      [['Close', close]],
    )
  }

  return Object.assign(suit, {
    has,
    update,
    writ,
    // For the Day page: what is owed and by when, what he knows of the other men
    // of the suit, and whom else he has met or been told of.
    account() {
      const next = suit.next()
      return {
        owed: suit.owed(),
        paid: suit.paid,
        by: next?.date || '',
        men: men.filter((m) => m.home).map((m) => ({
          name: m.name,
          with: has(m.id),
          where: has(m.id) || suit.known.includes(m.id) ? where(m) : '',
        })),
        circle: [...others, ...writers].filter((m) => has(m.id) || suit.known.includes(m.id)).map((m) => ({
          name: m.name, with: has(m.id), where: where(m),
        })),
      }
    },
  })
}
