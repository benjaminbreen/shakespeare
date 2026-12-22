import { partFor } from './tunes.js'
import { pieces } from './consort.js'
import { play } from './instruments.js'

// The tune at the street corner, at the desk and in rehearsal comes from
// the same notes. All scheduling uses the audio clock, including after a
// pause halfway through an actor's cue.
function whistle(out, note, at, span, gain) {
  const ctx = out.context
  const pitch = 880 * 2 ** ((note - 69) / 12)
  const osc = ctx.createOscillator()
  const env = ctx.createGain()
  osc.frequency.setValueAtTime(pitch * .968, at)
  osc.frequency.exponentialRampToValueAtTime(pitch, at + .046)
  for (let t = .19; t < span; t += .047)
    osc.frequency.linearRampToValueAtTime(pitch * (1 + .004 * Math.sin(t * 32)), at + t)
  env.gain.setValueAtTime(0, at)
  env.gain.linearRampToValueAtTime(.16 * gain, at + .042)
  env.gain.linearRampToValueAtTime(.124 * gain, at + span * .77)
  env.gain.linearRampToValueAtTime(0, at + span)
  osc.connect(env).connect(out)
  osc.start(at)
  osc.stop(at + span)
}

export function performance(out, samples, id, style, offset = 0) {
  const part = partFor(id, style)
  if (!part) return 0
  const { pulse, end, meter, melody, bass, pickup = 0 } = part
  const verse = ['ned', 'rose', 'reckoning'].indexOf(style)
  const first = verse < 0 ? pickup : verse * meter
  const last = verse < 0 ? end : first + meter
  const start = out.context.currentTime + .028
  const dance = style === 'dance', entrance = style === 'entrance'
  const duration = verse < 0 ? part.duration : 3.26
  if (style === 'trio' || style === 'quartet') {
    const fourth = pieces.find(p => p.id === 'fourth')
    for (let k = 0; k < bass.length; k++) {
      const t = k * meter * pulse - offset
      if (t >= 0) fourth.playTrio(out, samples, k, start + t)
    }
    if (style === 'trio') return duration
  }
  const plucked = id === 'carman' ? 'keys' : 'lute'
  const solo = dance ? 'violin' : entrance || verse === 1 || id === 'penny' ? 'recorder' : plucked
  const wind = solo === 'recorder' || solo === 'violin'
  for (let i = first; i < last; i++) {
    const bar = Math.floor(i / meter), beat = i % meter
    const pitch = melody[i]
    const t = (i - first) * pulse - offset
    if (t < -.02) continue
    const at = start + t
    let span = 1
    while (i + span < last && melody[i + span] === null) span++
    if (style === 'whistle' || style === 'quartet') {
      if (pitch) whistle(out, pitch, at, span * pulse * .91, beat ? .73 : .86)
      continue
    }
    if (pitch) {
      const stress = beat === 0 ? 1.1 : span === 1 ? .83 : 1
      const level = verse >= 0 ? .15 : wind ? .225 : .34
      play(out, samples, solo, pitch, at, span * pulse + (wind ? .033 : .38), stress * level, .08)
      if (dance && beat % 3 === 0) play(out, samples, 'cittern', pitch + 12, .011 + at, .47, .112, -.24)
    }
    const root = bass[bar]
    if (!root) continue
    const half = Math.floor(meter / 2)
    if (beat === 0 || beat === half) {
      const strong = !beat
      const note = strong ? root : root + 7
      play(out, samples, dance ? 'pizz' : plucked, note, at, half * pulse + .28, strong ? .226 : .138, -.17)
      if (dance || entrance)
        play(out, samples, 'frame', strong ? bar % 2 : 3, at, .65, strong ? .147 : .082, -.31)
      if (verse < 0 && strong && !dance)
        play(out, samples, 'viol', root, at, meter * pulse + .09, .112, .17)
    } else if (dance && beat === meter - 1 && bar % 2)
      play(out, samples, 'frame', 4, at, .31, .064, -.2)
  }
  return duration - offset
}
