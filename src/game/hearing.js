import { G } from './session.js'
import { clock } from '../world/clock.js'
import { playTune } from '../sound.js'

// What music there is where Will stands. It goes by the simulation clock, so
// a player with the sound off is offered the same tunes. F learns one, as it
// does anything else (src/ideas/).
let place, since, heard, jingle = 0, nextMusic = 0
let release
// The tune he could learn now: its name, where he is, and who is making it.
let tune = null
const labels = { ordinary: 'The Crow', penny: 'On the Thames', carman: 'Paul’s Head', casement: 'St Helen’s' }
export function tunes() {
  if (!tune || G.writing.hasLine('tune-' + tune.id)) return []
  const { id, where, by } = tune
  const d = by ? Math.hypot(by.x - G.p.x, by.z - G.p.z) : 0
  return [{
    key: 'tune-' + id, kind: 'look', d, reach: 4.6, name: 'the tune', label: 'Learn the tune',
    // Music with nobody in sight has no place to put a light.
    sky: !by, m: { x: by?.x ?? G.p.x, y: G.p.y + 0.95, z: by?.z ?? G.p.z, r: 0.4, tall: 1.7, still: true },
    part: { start: () => G.writing.learnTune(id, where) },
  }]
}
export function hearMusic() {
  const { city, town, writing, ride, p, t, mode, focus } = G
  tune = null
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
    if (score.stage === 'tune' && score.beat) {
      const by = [Ned, Rose].filter(s => city.world.audible(s, 10.6)).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]
      if (by) tune = { id: 'pawn', where: 'Cheapside', by }
    }
  }
  const evening = G.district?.id === 'windsor' && clock.hour() >= 19 && clock.hour() < 20.5
  const here = ride ? 'penny'
    : room === 'inn' && inside.musician ? 'ordinary'
    : room === 'paulshead' ? 'carman'
    // Heard at the desk, and still to be had for a while when he gets up.
    : room === 'chamber' && (focus?.writing || (place === 'casement' && heard && t - since < 120)) ? 'casement'
    : evening && ['landing','chamberers','presence','gallery'].includes(room) ? 'fourth'
    : null
  if (here !== place) {
    release?.()
    place = here
    since = t
    nextMusic = t + .48
    heard = false
  }
  if (!here) return
  if (heard && t - since >= 2.5 && here !== 'fourth') tune = { id: here, where: labels[here], by: ride ? null : inside?.musician }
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
