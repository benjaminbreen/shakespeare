// What a look puts in the picture, so that the words are true of it: a fly
// in a boy's fingers, a small fish in a big one's mouth, the page he reads.
//
// A look in looks.js names its scene with `show`. A scene is a function of
// what is being looked at and gives back:
//   step(dt, { stage, since, eye, bearing })   each frame. `stage` is
//                    'thought', 'like' or 'line', `since` the seconds it has
//                    lasted, and `bearing` the side the camera stands on
//   view(stage)      where to look, if not at the thing itself: { x, y, z,
//                    foot, frame, face }, as `framed` in observe.js gives it
//   dispose()        takes away what it put there
//   hidden           true if the thing itself is not to be lit round
//   side             the side of a person the camera keeps to
//   near, cut        where the picture begins: so far from the eye, or so far
//                    before the thing. What is nearer is not drawn
//   deep             how far beyond the thing people are cleared away
// All but dispose may be left out. A scene is begun as the camera goes in and
// has about a second before anyone can see it.
//
//   people.js   what people do with their hands      props.js  what they hold
//   beasts.js   the larger animals
//   small.js    snails, beetles and the rest of the small creatures
//   heavens.js  clouds
//   places.js   a hive, a candle, a bowl on the grass
//   things.js   goods, washing, weeds         goods.js  the goods themselves
//   hand.js     Will’s own arm, which holds them up
//   books.js    an open book
import { scene as root } from '../../game/stage.js'
import { beasts } from './beasts.js'
import { things } from './things.js'
import { small } from './small.js'
import { heavens } from './heavens.js'
import { places } from './places.js'
import { books } from './books.js'
import { people, kits } from './people.js'
import { rehearse } from './act.js'

export const scenes = { ...beasts, ...small, ...heavens, ...places, ...things, ...books, ...people }

export function stage(name, q, g) {
  if (!name) return null
  const make = scenes[name]
  if (!make) throw Error('No such scene as ' + name)
  return make({ m: q.m, who: q.who, key: q.key, toward: q.toward, g, root }) || null
}

// The people who glow go about it before he comes near: the boy has his fly
// when Will first sees him. `list` is who might be looked at now, each with
// the name of the scene. Anyone who has left the list lets go of it.
const about = new Set()
export function tend(list, g) {
  for (const who of about)
    if (!who.act) about.delete(who)
    else if (!who.close || who.gone || who.away) {
      // Out of sight, and no longer posed.
      if (!who.act.watched) who.act.end()
    } else if (!who.act.watched) who.act.wanted = list.some((q) => q.who === who) && quiet(who)
  for (const { who, name } of list) if (kits[name] && quiet(who) && rehearse(kits[name], who, g)) about.add(who)
}
const quiet = (s) => s.speed < 0.05 && !s.react && !s.shock && !s.dropped && !(s.speech?.until > s.clock) && !['talk', 'listen', 'startle'].includes(s.action)
