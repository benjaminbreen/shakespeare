// Talk with the men of the debt suit and the two who sued them. The kind word,
// the invitation to a play and the asking into the company are the same as for
// anybody else (src/game/goodwill.js); what is here is about the debt.
import { G } from '../game/session.js'
import { close, display } from '../game/panels.js'
import { find } from '../game/notices.js'
import { recall } from '../town/journeys.js'
import { mapBook } from '../world/map-book.js'
import { price } from '../writing/life/trade.js'
import { byId } from './men.js'
import { hours, pitchOf } from './rounds.js'

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')

export function converse(s) {
  G.focus = G.town.meet(s)
  recall()
  const { man } = s.own
  // A friendship made in Visits counts for something here, once.
  if (G.writing.friends().includes(man.id) && G.suit.raise('friend ' + man.id)) G.feelings.please(s, 20)
  const quit = man.creditor && !G.suit.owed()
  show(s, quit ? man.says.quit : man.says.greet[s.stage ?? 0])
}
function show(s, line) {
  const { man } = s.own
  display('speech', man.title, man.name, '<p>“' + esc(line) + '”</p>', [...(man.creditor ? dues(s) : questions(s)), ['Leave', close]])
}

function questions(s) {
  const { man } = s.own, { says } = man
  const out = []
  if (G.suit.owed())
    out.push(['What shall we do for Warman’s money?', () => {
      // To be asked is worth something to a man in the same trouble.
      if (G.suit.raise(man.id)) G.feelings.please(s, 12)
      show(s, G.suit.late() ? says.late : says.debt)
    }])
  if (says.know.some((id) => !G.suit.has(id)))
    out.push(['Where shall I find the others?', () => {
      tell(says.know)
      show(s, says.others)
    }])
  if (G.suit.has(man.id)) out.push(['What would you have me write?', () => show(s, says.ours)])
  return out
}

// Where a man may be found goes on the map, and on the Day page.
function tell(ids) {
  const fresh = G.suit.learn(ids)
  const book = mapBook(G.seed)
  for (const id of fresh) {
    const man = byId[id]
    book.mark(pitchOf(id), man.name + '. ' + hours(id))
  }
  if (fresh.length) find({ mark: '✎', title: fresh.map((id) => byId[id].name).join(' and '), small: 'Marked on your map' })
}

function dues(s) {
  const { says } = s.own.man, owed = G.suit.owed(), purse = G.writing.purse().pence
  if (!owed) return []
  const out = [['What must I pay?', () => show(s, G.suit.late() ? says.late : says.debt)]]
  const offer = (label, pence) => out.push([label + ' ' + price(pence), () => {
    const taken = G.suit.pay(pence)
    G.writing.takings([{ pence: -taken }], 0, 'paid ' + s.own.man.name + ' ' + price(taken))
    if (taken) G.feelings.please(s, 6)
    show(s, G.suit.owed() ? says.part : says.clear)
  }])
  if (purse >= owed) offer('Pay all of it,', owed)
  else {
    if (purse > 240) offer('Pay', 240)
    if (purse > 0) offer('Pay all you have,', purse)
  }
  return out
}
