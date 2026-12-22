import { pieces } from './consort.js'
import { space } from './instruments.js'
import { peril } from './peril.js'

// First try a piece for this place, then something from the same walk.
// A full turn still includes all the music, even if Will stays put.
const neighbours = {
  city: ['chain', 'ordinary', 'fields'],
  chain: ['city', 'home', 'fourth'],
  home: ['copy', 'fourth', 'rose'],
  river: ['penny', 'rose', 'ordinary'],
  penny: ['river', 'fields', 'rose'],
  ordinary: ['city', 'penny', 'river'],
  fields: ['penny', 'home', 'river'],
  rose: ['river', 'home', 'copy'],
  fourth: ['chain', 'copy', 'home'],
  magpie: ['watch', 'rose', 'ordinary'],
  watch: ['magpie', 'home', 'rose'],
  copy: ['home', 'rose', 'fourth'],
}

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
  function next({ tune, night }, time) {
    if (!waiting.length) waiting = pieces.slice()
    const options = waiting.filter((p) => p !== previous)
    const nearby = options.filter((p) => neighbours[tune]?.includes(p.id))
    const sameTime = options.filter((p) =>
      night ? !['city', 'fields', 'ordinary'].includes(p.id) : !['watch', 'magpie'].includes(p.id),
    )
    const pool = nearby.length ? nearby : sameTime.length ? sameTime : options
    const choice = options.find((p) => p.id === tune) || pool[Math.floor(Math.random() * pool.length)]
    current = previous = choice
    waiting.splice(waiting.indexOf(choice), 1)
    channel = ctx.createGain()
    channel.connect(air)
    channel.gain.value = { home: 1.09, river: 0.89, fields: 0.94 }[choice.id] ?? 1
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
      if (!current && t >= Math.max(quietUntil, due)) next(env, t + 0.12)
      if (!current) return
      // Skip elapsed bars if the host put this tab to sleep.
      while (bar < current.bars && start + bar * current.barSeconds < t + 0.75) {
        const at = start + bar * current.barSeconds
        if (at >= t - 0.12) current.playBar(channel, samples, bar, at, env.progress)
        bar++
      }
    },
    // Restore the walking score on the audio clock even when a book or
    // rehearsal has paused the scene. Closing either can release it early.
    ballad(seconds = 12) {
      const t = ctx.currentTime
      quietUntil = t + seconds
      stage.gain.cancelScheduledValues(t)
      stage.gain.setTargetAtTime(0.035, t, 0.07)
      stage.gain.setTargetAtTime(1, quietUntil, 0.44)
    },
    stopBallad() {
      const t = ctx.currentTime
      quietUntil = t
      stage.gain.cancelScheduledValues(t)
      stage.gain.setTargetAtTime(1, t, 0.31)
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
