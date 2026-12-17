// Short procedural noises follow the gesture and stop on pause.
export function ambience() {
  let ctx,
    enabled = false,
    last = '',
    clock = -1,
    prev = -1,
    buffer
  function toggle() {
    ctx ??= new AudioContext()
    ctx.resume()
    if (!buffer) {
      buffer = ctx.createBuffer(1, ctx.sampleRate * 0.65, ctx.sampleRate)
      const a = buffer.getChannelData(0)
      for (let i = 0; i < a.length; i++) a[i] = 2 * Math.random() - 1
    }
    enabled = !enabled
    return enabled
  }
  function tap(frequency, volume, duration, tone = false) {
    const source = tone ? ctx.createOscillator() : ctx.createBufferSource()
    const env = ctx.createGain(),
      at = ctx.currentTime
    if (tone) {
      source.frequency.value = frequency
      source.connect(env)
    } else {
      source.buffer = buffer
      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.value = frequency
      source.connect(filter).connect(env)
    }
    env.connect(ctx.destination)
    env.gain.setValueAtTime(0.0001, at)
    env.gain.exponentialRampToValueAtTime(volume, at + 0.009)
    env.gain.exponentialRampToValueAtTime(0.0001, at + duration)
    source.start(at)
    source.stop(at + duration)
  }
  function update(id, time, p, i) {
    if (!enabled) return
    const c = ctx.currentTime
    if (id !== last) {
      prev = -1
      last = id
    }
    if (p.ink && c > clock) {
      tap(1280, 0.016, 0.143, true)
      tap(540, 0.068, 0.15)
      clock = c + 0.43
    }
    if (p.scratch && c > clock) {
      tap(2540 + 630 * Math.sin(28 * time), i === 3 ? 0.22 : 0.095, 0.056 + Math.random() * 0.08)
      clock = c + 0.036 + Math.random() * 0.052
    }
    if (id !== 'write') {
      const f = {
        sew: 2800,
        weigh: 1460,
        baker: 185,
        potter: 396,
        herbal: 799,
        pastry: 151,
        paint: 3400,
        print: 1252,
        inn: 844,
        bind: 1144,
      }[id]
      if (prev !== i) {
        tap(f, 0.082, 0.212)
        if (id === 'weigh' || id === 'inn') tap(f, 0.028, 0.233, true)
      }
      if (c > clock && ['herbal', 'baker', 'potter', 'pastry', 'print', 'inn'].includes(id)) {
        tap(f * (1 + 0.15 * Math.sin(time * 8)), 0.021 + 0.034 * Math.abs(Math.sin(5.2 * time)), 0.361)
        clock = c + 0.149
      }
    }
    prev = i
  }
  return { toggle, update }
}
