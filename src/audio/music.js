import { pieces } from './consort.js'
import { space } from './instruments.js'
import { peril } from './peril.js'

// Keep the beat on the audio clock, independent of the walk simulation.
// Finish a piece across doors and district changes. Draw from the unplayed
// titles after an interval with only the world audible.
export function musicians(ctx, out, samples) {
  const stage = ctx.createGain()
  stage.connect(out)
  space(stage, out, 2.57, 0.86)
  const air = ctx.createGain()
  air.connect(stage)
  const danger = peril(ctx, stage, samples, air)
  let current, previous, start, end, channel, bar
  let waiting = [],
    due,
    quietUntil = 0
  function next(preferred, time) {
    if (!waiting.length) waiting = pieces.slice()
    const options = waiting.filter((p) => p !== previous)
    const choice =
      options.find((p) => p.id === preferred) || options[Math.floor(Math.random() * options.length)]
    current = previous = choice
    waiting.splice(waiting.indexOf(choice), 1)
    channel = ctx.createGain()
    channel.connect(air)
    channel.gain.value = { home: 1.09, city: 1, river: 0.89, fields: 0.94 }[choice.id]
    start = time
    bar = 0
    end = start + choice.bars * choice.barSeconds + 2.9
    due = end + 38 + Math.random() * 42
  }
  return {
    tick(env, pressure = 0) {
      if (!samples.instruments) return
      const t = ctx.currentTime
      danger.tick(t, pressure)
      if (due === undefined) due = t + 1.2
      if (current && t >= end) current = null
      if (pressure) return
      if (!current && t >= Math.max(quietUntil, due)) next(env.tune, t + 0.12)
      if (!current) return
      // Skip elapsed bars if the host put this tab to sleep.
      while (bar < current.bars && start + bar * current.barSeconds < t + 0.75) {
        const at = start + bar * current.barSeconds
        if (at >= t - 0.12) current.playBar(channel, samples, bar, at)
        bar++
      }
    },
    // Leave room for the ballad when the player passes the singers.
    ballad() {
      const t = ctx.currentTime
      quietUntil = t + 12
      stage.gain.cancelScheduledValues(t)
      stage.gain.setTargetAtTime(0.055, t, 0.12)
      stage.gain.setTargetAtTime(1, t + 11.1, 0.58)
    },
    skip() {
      const t = ctx.currentTime
      due = t + 0.08
      if (current) {
        channel.gain.setTargetAtTime(0, t, 0.18)
        current = null
        due = t + 0.84
      }
    },
    state() {
      const pressure = danger.pressure
      if (pressure) return { title: 'The Watch Is Out', id: 'peril', pressure }
      return { title: current?.title || '', id: current?.id, bar, start, end, due, pressure }
    },
  }
}
