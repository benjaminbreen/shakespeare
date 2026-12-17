// Tiny, short-lived events on the same effects bus as footsteps.
// Detuned partials for the coin and a woody answer for a missed beat.
const phrases = {
  coin: [
    [1246, 0.095, 0.005, 0.085],
    [1983, 0.045, 0.022, 0.072],
    [1661, 0.07, 0.084, 0.15],
    [3392, 0.024, 0.089, 0.07],
  ],
  skill: [
    [392, 0.081, 0, 0.2],
    [587, 0.075, 0.081, 0.21],
    [784, 0.065, 0.17, 0.29],
    [988, 0.045, 0.24, 0.38],
    [1175, 0.036, 0.32, 0.43],
  ],
  cloth: [
    [208, 0.047, 0, 0.046],
    [139, 0.052, 0.083, 0.062],
  ],
  use: [
    [294, 0.07, 0, 0.12],
    [440, 0.045, 0.066, 0.13],
  ],
  miss: [
    [147, 0.07, 0, 0.12],
    [181, 0.049, 0.011, 0.076],
  ],
}
export function ring(bus, key) {
  const tone = bus?.()
  if (!tone) return
  const { ctx, output } = tone
  const notes =
    typeof key === 'number'
      ? [
          [[392, 494, 587, 784][key], 0.101, 0, 0.21],
          [784, 0.04, 0.02, 0.15],
        ]
      : phrases[key]
  for (const [frequency, vol, delay, duration] of notes) {
    const osc = ctx.createOscillator(),
      env = ctx.createGain()
    const time = ctx.currentTime + delay
    osc.frequency.setValueAtTime(frequency, time)
    osc.frequency.exponentialRampToValueAtTime(frequency * (key === 'cloth' ? 0.42 : 0.997), time + duration)
    osc.type = key === 'cloth' || key === 'miss' ? 'triangle' : 'sine'
    env.gain.setValueAtTime(0.00001, time)
    env.gain.linearRampToValueAtTime(vol, time + 0.006)
    env.gain.exponentialRampToValueAtTime(0.00001, time + duration)
    osc.connect(env).connect(output)
    osc.start(time)
    osc.stop(time + duration + 0.015)
  }
}
