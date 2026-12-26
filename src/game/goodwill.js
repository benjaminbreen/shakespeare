// One choice in a conversation that changes with how the person feels about
// Will (src/town/feelings.js): a kind word, then asking them to hear his play,
// then asking them into his company. It works the same with a model or without.
import { kindness } from '../town/feelings.js'
import { temper } from '../town/nature.js'
import { clock } from '../world/clock.js'
import { G } from './session.js'

const words = {
  praise: (s) => kindness(s, G.feelings.nature(s), clock.day()),
  play: () => 'Will you come and hear my play at the Rose?',
  company: (s) => (s.own?.key ? 'Will you come in with us, and play?' : 'Will you be a player, and join my company?'),
}

// The townsperson the panel is about, if it is one of those who keep a memory
// of Will. An officer who has stopped him is not to be courted.
export function courted() {
  const s = G.town?.addressed
  return G.feelings && s?.memory && s.d && G.town.drawn(s)?.actor === G.focus && !G.trouble?.search?.now ? s : null
}

export const standing = (s) => (s ? G.feelings.note(s) : '')

// `answered(says, said)` puts their reply on show.
export function goodwill(s, answered) {
  const button = document.createElement('button')
  button.className = 'choose'
  let what = ''
  button.offer = () => {
    what = G.feelings.next(s)
    button.hidden = !what
    button.dataset.goodwill = what
    button.textContent = what ? '“' + words[what](s) + '”' : ''
  }
  button.onclick = () => {
    const said = words[what](s)
    const { says } = what === 'praise' ? G.feelings.praise(s) : what === 'play' ? G.feelings.invite(s) : G.feelings.enlist(s)
    answered(says, said)
    button.offer()
  }
  button.offer()
  return button
}

// What came of words the player typed, as the model heard them.
export function took(s, { took, asked }) {
  if (took === 'better' && !asked) G.feelings.praise(s)
  if (took === 'worse' && !asked) G.feelings.slight(s)
  if (asked === 'play') G.feelings.invite(s)
  if (asked === 'company') G.feelings.enlist(s)
}

// What the model is told of how they are and how they feel.
export function heart(s) {
  if (!s) return {}
  const f = G.feelings, him = G.trouble?.knows(s)
  return {
    nature: temper(f.nature(s)),
    feels: f.feels(s),
    ...(him && { knows_of_him: him }),
    if_asked: {
      to_hear_his_play: f.comes(s) || f.note(s).startsWith('Will come') ? 'They say they will come.' : 'They will not come.',
      to_join_his_company: f.joins(s) ? 'They say yes.' : 'They say no.',
    },
  }
}
