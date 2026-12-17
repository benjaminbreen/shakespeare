// Small sounds close to the listener. Render each material once on first use.
// A fixed sample rate keeps the cache small even on a high-rate audio device.
const rate = 32000
function sample(ctx, duration, wave) {
  const buffer = ctx.createBuffer(1, Math.round(duration * rate), rate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) {
    const t = i / rate
    data[i] = wave(t) * Math.min(1, t / 0.0016, (duration - t) / 0.008)
  }
  return buffer
}

// A struck board has unrelated resonances. The plucked string has a softer,
// nearly harmonic series with the high notes dying away first.
function ring(ctx, seconds, partials) {
  const modes = partials.map(([hz, amplitude, decay]) => {
    const angle = (Math.PI * 2 * hz) / rate
    const damping = Math.exp(-1 / (rate * decay))
    const a = 2 * Math.cos(angle) * damping
    const b = damping * damping
    let x = amplitude * Math.sin(angle),
      y = 0
    return () => {
      const next = a * x - b * y
      y = x
      x = next
      return y
    }
  })
  return sample(ctx, seconds, () => {
    let value = 0
    for (const mode of modes) value += mode()
    return value
  })
}
const wood = (ctx) =>
  ring(ctx, 0.125, [
    [321, 0.64, 0.021],
    [764, 0.39, 0.013],
    [1347, 0.25, 0.01],
    [2470, 0.21, 0.006],
  ])
const string = (ctx) =>
  ring(ctx, 0.81, [
    [293.66, 0.52, 0.151],
    [294.6, 0.18, 0.105],
    [587.42, 0.31, 0.099],
    [881.9, 0.19, 0.076],
    [1177, 0.09, 0.055],
    [1768, -0.08, 0.036],
    [2066, -0.05, 0.024],
  ])
function friction(ctx, nib) {
  let fast = 0,
    slow = 0,
    smooth = 0,
    grain = 0,
    pressure = 0
  const length = nib ? 0.074 : 0.173
  return sample(ctx, length, (t) => {
    const u = t / length
    // The nib catches on the fibres. A sheet bends with a broader rustle.
    fast += (Math.random() * 2 - 1 - fast) * (nib ? 0.63 : 0.28 + 0.19 * u)
    slow += (fast - slow) * (nib ? 0.24 : 0.07)
    pressure += (Math.random() - 0.5 - pressure) * 0.025
    const flex = Math.sin(Math.PI * u) * (0.73 + 0.24 * Math.cos(u * (nib ? 28 : 14)))
    smooth += (fast - slow - smooth) * (nib ? 0.51 : 0.28)
    grain += (smooth - grain) * 0.12
    const brush = nib ? 0.7 * smooth + 0.18 * (fast - slow) : 0.71 * smooth + 0.5 * grain
    return brush * flex * (1 + 6 * pressure)
  })
}
const paper = (ctx) => friction(ctx, false)
const quill = (ctx) => friction(ctx, true)

// Seconds between repetitions. Ignore key repeats that would cover a click.
const gap = {
  tick: 0.072,
  filter: 0.08,
  select: 0.066,
  combine: 0.09,
  open: 0.12,
  close: 0.12,
  drag: 0.09,
  drop: 0.09,
  star: 0.16,
  accept: 0.19,
  fold: 0.15,
  special: 0.52,
}
export function deskSound(findTone) {
  let context, last, buffers, recent
  return (event, tier = 'ordinary') => {
    const bus = findTone?.()
    if (!bus || !Object.hasOwn(gap, event)) return
    const { ctx, output } = bus
    if (!ctx || ctx.state === 'closed' || !output) return
    if (ctx !== context) {
      context = ctx
      buffers = new Map()
      last = {}
      recent = -Infinity
    }
    const now = ctx.currentTime
    if (now - (last[event] ?? -Infinity) < gap[event] || (event === 'tick' && now - recent < gap.tick)) return
    last[event] = recent = now

    const touch = 0.9 + Math.random() * 0.18
    function play(material, level, speed, delay = 0, pan = 0) {
      if (!buffers.has(material)) buffers.set(material, material(ctx))
      const source = ctx.createBufferSource(),
        gain = ctx.createGain(),
        seat = ctx.createStereoPanner()
      source.buffer = buffers.get(material)
      source.playbackRate.value = speed * (material === string ? 1 : touch)
      gain.gain.value = level * touch
      seat.pan.value = pan
      source.connect(gain).connect(seat).connect(output)
      source.start(now + delay)
    }
    // The walks share D and A. Leave the third open so both modes fit.
    const note = (steps, level, delay, pan) => play(string, level, 2 ** (steps / 12), delay, pan)
    switch (event) {
      case 'tick':
        play(wood, 0.034, 1.32)
        break
      case 'filter':
        play(paper, 0.093, 1.48, 0, -0.12)
        play(wood, 0.065, 1.24, 0.047)
        break
      case 'select':
        play(wood, 0.082, 1.04)
        play(quill, 0.082, 1.21)
        if (tier === 'rare' || tier === 'special') note(12, 0.05, 0.019)
        if (tier === 'special') note(19, 0.05, 0.083, 0.12)
        break
      case 'combine':
        play(wood, 0.063, 1.12)
        note(5, 0.058, 0.009, -0.12)
        note(12, 0.061, 0.069, 0.12)
        break
      case 'open':
        play(wood, 0.055, 0.79)
        play(paper, 0.143, 0.86, 0, -0.19)
        play(paper, 0.095, 1.29, 0.074, 0.17)
        break
      case 'close':
        play(paper, 0.12, 1.19, 0, 0.15)
        play(wood, 0.09, 0.71, 0.088, -0.08)
        break
      case 'drag':
        play(quill, 0.1, 0.73, 0, -0.19)
        play(paper, 0.076, 1.43, 0.018)
        break
      case 'drop':
        play(wood, 0.08, 0.94)
        play(quill, 0.113, 0.93, 0.017, 0.06)
        play(quill, 0.073, 1.33, 0.081, 0.15)
        break
      case 'star':
        note(12, 0.063, 0, -0.08)
        note(24, 0.048, 0.075, 0.14)
        break
      case 'accept':
        play(quill, 0.13, 0.76)
        play(quill, 0.101, 1.35, 0.08)
        note(7, 0.052, 0.09, -0.09)
        note(12, 0.055, 0.159, 0.12)
        break
      case 'fold':
        play(paper, 0.12, 0.93)
        play(quill, 0.1, 0.79, 0.089)
        play(wood, 0.048, 0.92, 0.13)
        break
      case 'special':
        play(paper, 0.15, 0.82, 0, -0.2)
        note(0, 0.112, 0.01, -0.12)
        note(7, 0.104, 0.091, 0.07)
        note(12, 0.117, 0.173, -0.06)
        note(14, 0.064, 0.247, 0.12)
        note(19, 0.116, 0.298, 0.17)
        note(12, 0.065, 0.455, 0.03)
        break
    }
  }
}
