import { playTune, stageCue } from '../sound.js'
import { arrangement } from './tunes.js'

// A take's title also travels with an adopted improvisation in the script's
// credits. Keep the original timing until the player rewrites the words.
function business(line, title) {
  if (title === 'The late bow' && line.gesture === 'bow')
    return [[0, 'cough'], [0.66, 'bow']]
  if (title === 'The missing words' && line.gesture === 'silent')
    return [[0.12, 'cough'], [0.53, 'cough']]
  if (line.gesture === 'stumble') {
    const trip = [[0.22, 'stumble'], [0.65, 'step']]
    if (title === 'A dancing lesson' || title === 'A cup too many')
      trip.push([0.9, 'step'], [1.15, 'step'], [1.52, 'step'])
    return trip
  }
  if (line.gesture === 'bow') return [[0.34, 'bow']]
  if (line.gesture === 'entrance') return [[0.19, 'step'], [0.63, 'step'], [1.07, 'step']]
  if (line.gesture === 'double') return [[0.78, 'step']]
  if (/\b(?:sheet|libel|broadside)\b/i.test(line.text)) return [[0.15, 'page']]
  return []
}

export function stageSound(play, scene) {
  const timers = []
  let stop
  function cancel() {
    for (const timer of timers) clearTimeout(timer)
    timers.length = 0
    stop?.()
    stop = null
  }
  function cue(line, elapsed = 0) {
    cancel()
    if (line.tune) stop = playTune(line.tune, arrangement(line.gesture), elapsed)
    const title = line.title || play.sources.find((credit) =>
      credit.engine === 'Rehearsal' && credit.sceneId === scene.id && credit.value === line.text
    )?.title
    for (const [at, sound] of business(line, title)) {
      if (at >= elapsed) timers.push(setTimeout(() => stageCue(sound), (at - elapsed) * 1000))
    }
  }
  // Not among the timers, so that the next line doesn't cut the laugh short.
  function yard(how) {
    if (how === 'laughed' || how === 'coughed') stageCue(how === 'laughed' ? 'laugh' : 'cough')
  }
  return { cue, cancel, yard }
}
