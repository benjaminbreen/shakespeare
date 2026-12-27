// One prompt at a time. E deals with people, doors and tools, and F looks and
// listens. Both keys always work, but only one of them is named on the
// screen: the one that belongs to the nearest thing, with the way Will faces
// counted in. The other waits until he turns or takes a step.
//
// With a keyboard an E prompt stands under the picture and an F label by the
// thing itself. Under a finger the same words go beside one round button at
// the right thumb (#act), which does whichever of the two is named.
import { G, $, hypot, cos, atan2 } from './session.js'

// What E would do now: the words, where the thing is (null when it is at
// hand, and `broad` when it belongs to the whole room or yard), and whether it
// is a theft. src/game/interact.js keeps this.
export const offer = { label: '', at: null, theft: false }
export const broad = { broad: true }

const AT_HAND = 1,
  // Anything in particular within reach comes before the room in general.
  BROAD = 2.4,
  FACING = 0.6,
  // Talk is over in a minute, and a thing will keep.
  TALK = 1.2,
  // Goods are everywhere in a shop. Someone to speak to comes before them.
  PERSON = 1,
  // How much nearer the other must be before the prompt changes hands.
  HOLD = 0.45
export const cost = (x, z, d = hypot(x - G.p.x, z - G.p.z)) => d - FACING * cos(atan2(x - G.p.x, G.p.z - z) - G.yaw)

// 'E', 'F' or ''.
export function nearest() {
  const look = G.ideas?.near
  if (!G.target || G.mode) return look && !G.mode ? 'F' : ''
  if (!look) return 'E'
  // A hand that is out for a purse is not asked to admire the view.
  if (offer.theft) return 'E'
  const e = (!offer.at ? AT_HAND - FACING / 2 : offer.at.broad ? BROAD : cost(offer.at.x, offer.at.z)) - (G.prompt === 'E' ? HOLD : 0)
  const f = (look.sky ? 9 : cost(look.m.x, look.m.z, look.d) - (look.talk ? TALK : 0) + (look.key === 'item' && /^(Talk to|Trade with) /.test(offer.label) ? PERSON : 0)) - (G.prompt === 'F' ? HOLD : 0)
  return f < e ? 'F' : 'E'
}

// Put it on the screen. `waits` holds both back while something more
// pressing is being said. While a message is up (`later`) neither key is named
// under the picture or by the thing, though both work. The round button keeps
// its words, since they say what a touch will do.
export function prompt(waits, later) {
  // A note that is asking what he should do has the screen to itself.
  const which = (G.prompt = waits || G.picked?.() ? '' : nearest())
  $('use').toggleAttribute('data-waits', which !== 'E' || later)
  G.ideas?.label(which === 'F' && !later)
  const act = $('act'),
    words = which === 'E' ? offer.label : which === 'F' ? G.ideas.near.label : ''
  const away = !!(G.mode || G.hidden || G.thief?.busy || (!which && (G.ride || G.mount || G.walker?.motion.swim)))
  if (act.hidden !== away) act.hidden = away
  if (act.dataset.s === words) return
  act.dataset.s = words
  act.classList.toggle('ready', !!words)
  act.firstElementChild.textContent = words
  act.setAttribute('aria-label', words || 'Look about')
}
