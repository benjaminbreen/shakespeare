import { calls } from './calls.js'
import { between } from './foley.js'

// The town chooses the most audible speaker. Follow that individual
// through the end of the line, even while Will turns or walks indoors.
export function distantVoice(source, scene) {
  const x = source.x - scene.p.x, z = source.z - scene.p.z
  const distance = Math.hypot(x, z)
  const wall = scene.room && scene.roomAt?.(source.x, source.z)?.key !== scene.room
  const side = (x * Math.cos(scene.yaw) + z * Math.sin(scene.yaw)) / Math.max(2.4, distance)
  return {
    pan: side * .84,
    gain: (wall ? .26 : 1) * Math.min(1, Math.max(0, (16 - distance) / 5)) / (1 + .129 * distance),
    cutoff: wall ? 830 : Math.max(1700, 12500 / (1 + .27 * distance)),
  }
}

export function listener(ctx, out, scene) {
  const gain = ctx.createGain(), position = ctx.createStereoPanner()
  const filter = ctx.createBiquadFilter()
  filter.Q.value = -.8
  gain.connect(filter).connect(position).connect(out)
  let actor, district, last = -1
  function follow(at) {
    if (!actor) return
    const state = scene()
    if (state.district !== district || state.ride || actor.gone || actor.away) {
      gain.gain.setTargetAtTime(0, at, .06)
      actor = null
      return
    }
    const space = distantVoice(actor, state)
    for (const [param, value] of [[position.pan,space.pan], [gain.gain,space.gain], [filter.frequency,space.cutoff]]) {
      if (last < 0) param.setValueAtTime(value, at)
      else param.setTargetAtTime(value, at, .045)
    }
    last = at
  }
  return {
    input: gain,
    follow(source) {
      actor = source
      district = scene().district
      follow(ctx.currentTime)
    },
    update() {
      if (ctx.currentTime - last >= .055) follow(ctx.currentTime)
    },
    stop() {
      actor = null
      gain.gain.setTargetAtTime(0, ctx.currentTime, .017)
    },
  }
}

export function sampleVoice(out, samples, line, amount, pan = 0, rate = 1, delay = 0, length = Infinity) {
  if (!samples.calls || !Object.hasOwn(calls, line)) return 0
  const [offset, seconds] = calls[line]
  const ctx = out.context, at = ctx.currentTime + delay
  const duration = Math.min(seconds / rate, length)
  const src = ctx.createBufferSource(), g = ctx.createGain(), side = ctx.createStereoPanner()
  src.buffer = samples.calls
  src.playbackRate.value = rate
  side.pan.value = pan
  src.connect(g).connect(side).connect(out)
  g.gain.setValueAtTime(0, at)
  g.gain.linearRampToValueAtTime(amount, at + .01)
  g.gain.setValueAtTime(amount, at + duration - .058)
  g.gain.linearRampToValueAtTime(0, at + duration)
  src.start(at, offset, duration * rate)
  return duration
}

// `read(line, actor)` finds a recorded reading of the line, if the spoken
// voices are on, and `readings` plays it (reading.js). The old calls are used
// where there is none. `aloud()` is false when the voices are turned off, and
// then nothing is said.
export function callers(ctx, samples, out, scene, log, read = () => '', readings = null, aloud = () => true) {
  let current, priority = 0, due = 0, quietUntil = 0
  const recent = new Map()
  function stop() {
    current?.stop()
    readings?.stop('street')
    current = null
    due = priority = 0
  }
  function say(actor, line, rank = 1) {
    if (!aloud()) return
    const id = actor && read(line, actor)
    if (!id && (!samples.calls || !Object.hasOwn(calls, line))) return
    const now = ctx.currentTime
    if (now < due && rank <= priority) return
    // Leave the breath between two singers free of short street cries.
    if (rank < 4 && (now < quietUntil || recent.get(line) > now)) return
    stop()
    if (id) {
      priority = rank
      due = now + readings.play(id, line, { actor, gain: rank >= 4 ? 1.35 : 1.15 }) + 0.15
      recent.set(line, now + 20)
      log('voice', { line, id })
      return
    }
    current = listener(ctx, out, scene)
    if (actor) current.follow(actor)
    priority = rank
    const duration = sampleVoice(current.input, samples, line, rank >= 4 ? .88 : .66,
      0, rank >= 4 ? 1 : between(.964, 1.035))
    due = now + duration + (rank >= 4 ? .04 : 1.1)
    if (rank >= 4) quietUntil = due + 1.5
    recent.set(line, now + 42)
    log('voice', { line })
  }
  return {
    say, stop,
    tick() {
      if (!current) return
      if (ctx.currentTime > due) stop()
      else current.update()
    },
  }
}

// A group heard at a distance. Stagger brief snatches and suppress the
// intelligible high frequencies. No constant crowd over empty streets.
const fragments = Object.keys(calls).filter(k =>
  !/^@|purse|thief|Patch|After him|By the singers|clock|father/i.test(k) && calls[k][1] > 1 && calls[k][1] < 2.5)
export function crowd(ctx, samples, out) {
  const filter = ctx.createBiquadFilter()
  const fade = ctx.createGain()
  filter.frequency.value = 820
  filter.Q.value = -.9
  fade.gain.value = 0
  filter.connect(fade).connect(out)
  let due = 0, previous = 0
  return (level) => {
    const t = ctx.currentTime
    if (level !== previous) {
      fade.gain.setTargetAtTime(level, t, level ? .49 : .14)
      previous = level
    }
    if (!level || t < due || !samples.calls) return
    due = t + between(.46, .74)
    for (let i = 0; i < 3; i++) {
      const line = fragments[Math.floor(Math.random() * fragments.length)]
      sampleVoice(filter, samples, line, between(.61, .94), between(-.93, .93), between(.73, 1.14),
        i * .14, between(.44, 1.35))
    }
  }
}

export function cough(foley, volume, pan) {
  for (const [after, force] of [[0, 1], [.112, .52]]) {
    foley.hit(1590, 463, volume * force * 1.82, .24, pan, after, 1.27)
    foley.hit(510, 218, volume * force * 1.42, .185, pan, after, 3.2)
    foley.hit(184, 112, volume * force * .09, .126, pan, after)
  }
}

export function chuckle(out, samples, volume, pan) {
  const take = Math.random() < .5 ? '@0' : '@1'
  for (let j = 0; j < 3; j++)
    sampleVoice(out, samples, take, volume * (1 - j * .23), pan, 1.18 - j * .085, j * .16, .158)
}
