// Talk with the written people: the men of the debt suit, the two who sued
// them, and the players and writers of 1593. The kind word, the invitation to a
// play and the asking of somebody who would say yes are the same as for anybody
// else (src/game/goodwill.js). What is here is what only they can speak of.
import { G } from '../game/session.js'
import { close, display } from '../game/panels.js'
import { find } from '../game/notices.js'
import { recall } from '../town/journeys.js'
import { mapBook } from '../world/map-book.js'
import { price } from '../writing/life/trade.js'
import { works } from '../ideas/looks.js'
import { elsewhere } from '../ideas/talks.js'
import { ranks } from '../ideas/ranks.js'
import { byId, trust } from './men.js'
import { away, due, hours, pitchOf } from './rounds.js'

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')

export function converse(s) {
  G.focus = G.town.meet(s)
  recall()
  const { man } = s.own
  mark(G.suit.learn([man.id]))
  // A friendship made in Visits counts for something here, once.
  if (G.writing.friends().includes(man.id) && G.suit.raise('friend ' + man.id)) G.feelings.please(s, 20)
  const quit = man.creditor && !G.suit.owed()
  show(s, quit ? man.says.quit : man.says.greet[s.stage ?? 0])
}
// `note` is for the player, beneath what is said.
function show(s, line, note = '') {
  const { man } = s.own
  display('speech', man.title, man.name, '<p>“' + esc(line) + '”</p>' + (note && '<p class="aside">' + esc(note) + '</p>'),
    [...(man.creditor ? dues(s) : questions(s)), ['Leave', close]])
}

function questions(s) {
  const { man } = s.own, { id, says } = man, { suit, feelings } = G
  const out = []
  // To be asked is worth something, once: more to a man in the same trouble.
  if (says.debt && suit.owed())
    out.push(['What shall we do for Warman’s money?', () => {
      if (suit.raise(id)) feelings.please(s, 12)
      show(s, suit.late() ? says.late : says.debt)
    }])
  if (says.work)
    out.push(['What news have you?', () => {
      if (suit.raise('news ' + id)) feelings.please(s, 8)
      show(s, says.work)
    }])
  // The seven speak first of each other, and then of everybody else.
  const ask = (words, ids, line) => {
    if (line && ids.some((k) => !suit.has(k) && !suit.known.includes(k)))
      out.push([words, () => {
        tell(ids)
        show(s, line)
      }])
  }
  if (says.circle) {
    ask('Where shall I find the others?', says.know, says.others)
    ask('What other players and writers are in London?', says.more, says.circle)
  } else ask('What other players and writers are in London?', says.know, says.others)
  // A tale is not asked of a man before his news is.
  if (says.gives && suit.raised('news ' + id) && !suit.raised('tale ' + id)) {
    // Asked again when he answers: a kind word may have come between.
    const ready = () => feelings.toward(s) >= trust
    if (ready() || says.holds)
      out.push(['Have you a tale that would make a play?', () => (ready() ? give(s) : show(s, says.holds, 'Has an idea for you, once he thinks better of you.'))])
  }
  if (suit.has(id)) out.push(['What would you have me write?', () => show(s, says.ours)])
  else if (feelings.need(s)) out.push(['Will you come in with us, and play?', () => show(s, says.keeps, feelings.need(s))])
  return out
}

// What he tells Will goes in the Notebook as a brilliant idea, with what
// Shakespeare made of such a thing. That he had it from this man is invented.
function give(s) {
  const { man } = s.own, { idea, says } = man
  const [work, date] = works[idea.from] || elsewhere[idea.from]
  G.suit.raise('tale ' + man.id)
  const kept = G.writing.keepIdea({
    id: 'tale-' + man.id, kind: 'voice', title: idea.title, text: idea.text, quote: idea.quote, source: 'Told to Will · Became ' + work + ', ' + date,
    witness: man.name, tags: ['overheard', ...idea.tags], rarity: 'special',
  })
  const best = ranks.at(-1)
  if (kept) find({ mark: best.mark, title: idea.title, small: best.name, rank: best.key })
  show(s, says.gives)
}

// Where somebody may be found goes on the map, and on the Day page.
const mark = (ids) => {
  const book = mapBook(G.seed)
  for (const id of ids) book.mark(pitchOf(id), byId[id].name + '. ' + (away(id) ? 'Home about ' + due(id) : hours(id)))
}
function tell(ids) {
  const fresh = G.suit.learn(ids)
  mark(fresh)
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
