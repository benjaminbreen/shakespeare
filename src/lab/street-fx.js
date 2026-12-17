// Trigger sounds on the same simulation tick as a foot plant or contact.
export function foley() {
  let ctx,
    buf,
    enabled = false
  function toggle() {
    ctx ??= new AudioContext()
    ctx.resume()
    if (!buf) {
      buf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate)
      const a = buf.getChannelData(0)
      for (let i = 0; i < a.length; i++) a[i] = 2 * Math.random() - 1
    }
    enabled = !enabled
    return enabled
  }
  function sound(pitch, gain, duration, rustle = false) {
    if (!enabled) return
    const at = ctx.currentTime
    const node = rustle ? ctx.createBufferSource() : ctx.createOscillator()
    const env = ctx.createGain()
    if (rustle) {
      node.buffer = buf
      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.value = pitch
      node.connect(filter).connect(env)
    } else {
      node.frequency.setValueAtTime(pitch, at)
      node.frequency.exponentialRampToValueAtTime(pitch * 0.45, at + duration)
      node.connect(env)
    }
    env.connect(ctx.destination)
    env.gain.setValueAtTime(0.0001, at)
    env.gain.exponentialRampToValueAtTime(gain, at + 0.006)
    env.gain.exponentialRampToValueAtTime(0.0001, at + duration)
    node.start(at)
    node.stop(at + duration)
  }
  return {
    toggle,
    step(strength = 1) {
      sound(137, 0.068 * strength, 0.103)
      sound(1650, 0.17 * strength, 0.088, true)
    },
    hit(e) {
      sound(116, 0.18 * e.force, 0.22)
      sound(630, 0.37 * e.force, 0.34, true)
    },
    write() {
      sound(2900, 0.12, 0.3, true)
      sound(1320, 0.023, 0.24)
    },
  }
}
