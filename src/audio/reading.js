// The recorded lines: who can say one, fetching it, and playing it.
//
// Every line the game speaks has been read by one or two of the voices in
// scripts/audio/cast.mjs. Each reading is a small file of its own under
// public/voices/, named from its words (voice-key.js) and fetched when it is
// first wanted. A line with no reading is only shown.
import { keyOf } from './voice-key.js'
import { listener } from './speech.js'
import { suits } from './suits.js'

const MOST = 70

export function reading(ctx, out, inner, scene, folder = 'voices/') {
  let index = null
  const buffers = new Map(), waiting = new Map()
  const ready = import('./spoken.js').then(({ spoken }) => {
    index = new Map()
    // A page opened from the disk may not fetch a file beside it.
    if (location.protocol === 'file:') return
    for (const [voice, keys] of Object.entries(spoken)) for (const k of keys.split(' ')) index.set(k, [...(index.get(k) || []), voice])
  })
  // Which reading of a line suits this person, as voice/key, or ''.
  function find(line, { voice, who } = {}) {
    const key = keyOf(line), all = index?.get(key)
    if (!all) return ''
    if (voice) return all.includes(voice) ? voice + '/' + key : ''
    const d = who?.d || who?.profile || who
    if (!d || d.female === undefined && d.age === undefined) return all.length === 1 ? all[0] + '/' + key : ''
    const fit = all.filter((v) => suits[v] && !!suits[v][0] === !!d.female)
    if (!fit.length) return ''
    const age = d.age ?? 35
    const off = (v) => Math.max(0, suits[v][1] - age, age - suits[v][2])
    fit.sort((a, b) => off(a) - off(b))
    // A child is not given a man's voice, nor an old man a boy's.
    return off(fit[0]) > 14 ? '' : fit[0] + '/' + key
  }
  function load(id) {
    if (buffers.has(id)) {
      const b = buffers.get(id)
      buffers.delete(id)
      buffers.set(id, b)
      return Promise.resolve(b)
    }
    if (waiting.has(id)) return waiting.get(id)
    const job = fetch(folder + id + '.mp3')
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(Error(r.status + ''))))
      .then((data) => ctx.decodeAudioData(data))
      .then((b) => {
        buffers.set(id, b)
        if (buffers.size > MOST) buffers.delete(buffers.keys().next().value)
        return b
      })
      .catch(() => null)
      .finally(() => waiting.delete(id))
    waiting.set(id, job)
    return job
  }
  const seconds = (id, line) => buffers.get(id)?.duration || 0.55 + line.length * 0.062

  const playing = new Set()
  function stop(channel) {
    for (const p of playing) {
      if (channel && p.channel !== channel) continue
      p.over = true
      p.gain?.gain.setTargetAtTime(0, ctx.currentTime, 0.04)
      try {
        p.src?.stop(ctx.currentTime + 0.2)
      } catch {
        // Not begun yet.
      }
      p.place?.stop()
      playing.delete(p)
    }
  }
  // Say it. `actor` is where the voice comes from; without one it is in
  // Will's own head. `close` brings a speaker near, as when he is listening.
  // Returns about how many seconds it takes, or 0 if there is no reading.
  function play(id, line, { actor = null, close = null, gain = 1, channel = 'street', rate = 1 } = {}) {
    if (!id) return 0
    stop(channel)
    const p = { channel, over: false }
    playing.add(p)
    load(id).then((buffer) => {
      if (!buffer || p.over) return playing.delete(p)
      const src = (p.src = ctx.createBufferSource()), g = (p.gain = ctx.createGain())
      src.buffer = buffer
      src.playbackRate.value = rate
      g.gain.value = gain
      src.connect(g)
      if (actor && !close) {
        p.place = listener(ctx, out, scene)
        p.place.follow(actor)
        g.connect(p.place.input)
      } else if (close) {
        const side = ctx.createStereoPanner()
        side.pan.value = close.pan || 0
        g.connect(side).connect(out)
      } else g.connect(inner)
      src.onended = () => playing.delete(p)
      src.start()
    })
    return seconds(id, line) / rate
  }
  return {
    ready, find, load, play, stop, seconds,
    has: (line, by) => !!find(line, by),
    busy: (channel) => [...playing].some((p) => !channel || p.channel === channel),
    tick() {
      for (const p of playing) p.place?.update()
    },
  }
}

// A small panelled room, for a voice inside the head: a few early
// reflections and a short dark tail.
export function closet(ctx, out) {
  const input = ctx.createGain(), wet = ctx.createGain(), room = ctx.createConvolver(), soft = ctx.createBiquadFilter()
  const n = Math.floor(ctx.sampleRate * 0.62), b = ctx.createBuffer(2, n, ctx.sampleRate)
  let seed = 1593
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1
  for (let c = 0; c < 2; c++) {
    const v = b.getChannelData(c)
    for (let i = 0; i < n; i++) v[i] = random() * Math.exp((-7.5 * i) / n) * 0.16
    for (const [ms, a] of [[7, 0.5], [13, 0.34], [21, 0.26], [34, 0.18]]) v[Math.floor(((ms + c * 1.7) / 1000) * ctx.sampleRate)] += a
  }
  room.buffer = b
  soft.type = 'lowpass'
  soft.frequency.value = 3400
  wet.gain.value = 0.3
  input.connect(out)
  input.connect(soft).connect(room).connect(wet).connect(out)
  return input
}
