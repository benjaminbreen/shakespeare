import { G } from './session.js'
import { clock } from '../world/clock.js'
import { playTune } from '../sound.js'

// Use the simulation clock to award a tune. Deaf players and those who
// have muted or disabled the audio can keep the same material in the book.
let place, since, heard, learned, jingle = 0, nextMusic = 0
let release
export function hearMusic() {
  const { city, town, writing, ride, p, t, mode, focus } = G
  if (!writing) return
  const inside = ride ? null : G.place.roomAt(p.x, p.z)
  const room = inside?.key
  const score = city?.world.score
  if (score && !G.period && !mode && !ride) {
    const { Ned, Rose } = city.world.byName
    if (score.stage === 'chase' && t > jingle && score.thief.speed > .5) {
      jingle = t + .56 + Math.random() * .63
      town.effect('purse', score.thief, .72)
    }
    if (score.stage === 'tune' && score.beat && !writing.hasLine('tune-pawn') && [Ned, Rose].some(s => city.world.audible(s, 10.6)))
      writing.learnTune('pawn', 'Cheapside')
  }
  const evening = G.district?.id === 'windsor' && clock.hour() >= 19 && clock.hour() < 20.5
  const here = ride ? 'penny'
    : room === 'inn' && inside.musician ? 'ordinary'
    : room === 'paulshead' ? 'carman'
    : room === 'chamber' && focus?.writing ? 'casement'
    : evening && ['landing','chamberers','presence','gallery'].includes(room) ? 'fourth'
    : null
  if (here !== place) {
    release?.()
    place = here
    since = t
    nextMusic = t + .48
    learned = heard = false
  }
  if (!here) return
  if (!learned && heard && t - since >= 2.5 && here !== 'fourth') {
    const label = { ordinary: 'The Crow', penny: 'On the Thames', carman: 'Paul’s Head', casement: 'St Helen’s' }
    writing.learnTune(here, label[here])
    learned = true
  }
  if (here === 'fourth' && focus?.card?.id === 'ruth') {
    nextMusic = t + 40
    return
  }
  if (t < nextMusic || (heard && here !== 'fourth') || G.thief.listening) return
  if (here === 'carman' && mode) return
  const actor = here === 'fourth' ? { x: 2, z: -1.1 } : inside?.musician
  const style = here === 'fourth' ? 'trio' : here === 'ordinary' ? 'dance' : here === 'penny' ? 'whistle' : 'air'
  release = playTune(here, style, 0, actor)
  heard = true
  nextMusic = t + 47
}
