import { play } from './instruments.js'

// A ground in D minor. The drum has a double beat like the pulse in
// the crest. At close quarters the short bowed answer comes in early.
const bass = [38, 38, 41, 40, 38, 43, 41, 45]
const answer = [65, 64, 62, 60, 62, 65, 64, 61]
const pulse = [0, 0.69, 0.54, 0.44]

export function peril(ctx, stage, samples, air) {
  const drum = ctx.createGain()
  drum.gain.value = 0
  drum.connect(stage)
  let pressure = 0,
    beat = 0,
    next = 0

  function playBeat(at) {
    const span = pulse[pressure]
    const bar = Math.floor(beat / 4) % bass.length
    const step = beat % 4
    const note = bass[bar]
    const strong = step === 0 || step === 2
    const close = pressure > 1
    const strike = (instrument, pitch, offset, length, level, pan) =>
      play(drum, samples, instrument, pitch, at + offset * span, length * span, level, pan)

    if (strong || close) {
      strike('frame', strong ? bar % 2 : 2, 0, 1.46, strong ? 0.2 : 0.13, -0.12)
      strike('frame', 3 + (bar % 2), 0.29, 0.61, 0.095, 0.1)
    }
    if (step === 0) {
      strike('cello', note, 0, 3.7, 0.223, -0.15)
      if (close) strike('trem', answer[bar], 0, 2.9, 0.093, 0.18)
    }
    if (strong) strike('pizz', note + (step ? 7 : 12), 0, 0.85, 0.21, 0.14)
    if (step === 3 && (close || bar % 2))
      strike('viola', answer[(bar + 1) % answer.length] - 12, 0, 1.3, 0.18, 0.19)
    if (close) strike('pizz', note + (strong ? 7 : 12), 0.5, 0.53, 0.14, -0.25)
    if (pressure === 3) {
      strike('shaker', step % 2, 0.5, 0.44, 0.079, 0.22)
      if (step === 3) strike('frame', 4, 0.75, 0.49, 0.132, -0.13)
    }
    beat++
    next = at + span
  }

  return {
    tick(t, level) {
      if (pressure !== level) {
        if (!pressure) {
          next = t + 0.025
          beat = 0
        }
        // Keep music on the music fader, sharing the room and limiter.
        air.gain.setTargetAtTime(level ? 0.026 : 1, t, level ? 0.135 : 0.67)
        drum.gain.setTargetAtTime([0, 0.73, 1, 1.12][level], t, level ? 0.073 : 0.27)
        pressure = level
      }
      if (!pressure) return
      // Resume a suspended tab on the next beat without playing a backlog.
      if (next < t - 0.08) next = t + 0.025
      if (next < t + 0.16) playBeat(next)
    },
    get pressure() {
      return pressure
    },
  }
}
