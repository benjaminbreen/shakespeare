// Quiet synthetic waterfront, footfalls, bells and a lute inside the inn.
let ctx,
  mix,
  air,
  hearth,
  next = 0,
  step = 0,
  bar = 0,
  on = false
function noiseLoop() {
  const b = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate)
  let prev = 0
  for (let i = 0; i < b.length; i++) {
    prev = 0.88 * prev + 0.12 * (2 * Math.random() - 1)
    b.getChannelData(0)[i] = prev
  }
  return b
}
let noise
function hush(f) {
  const src = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter(),
    g = ctx.createGain()
  g.gain.value = 0
  src.buffer = noise
  src.loop = true
  filter.type = 'bandpass'
  filter.frequency.value = f
  filter.Q.value = 0.6
  src.connect(filter).connect(g).connect(mix)
  src.start()
  return g.gain
}
function note(f, v, len, t = 0, hit = false) {
  const src = hit ? ctx.createBufferSource() : ctx.createOscillator(),
    g = ctx.createGain()
  if (hit) {
    src.buffer = noise
    src.playbackRate.value = f
  }
  const now = ctx.currentTime + t
  if (!hit) src.frequency.value = f
  g.gain.value = 0
  g.gain.setValueAtTime(0, now)
  g.gain.linearRampToValueAtTime(v, now + 0.012)
  g.gain.exponentialRampToValueAtTime(0.00001, now + len)
  src.connect(g).connect(mix)
  src.start(now, hit ? Math.random() * 2 : 0)
  src.stop(now + len)
}
export function toggleSound() {
  if (!ctx) {
    ctx = new AudioContext()
    mix = ctx.createGain()
    mix.gain.value = 0
    mix.connect(ctx.destination)
    noise = noiseLoop()
    air = hush(620)
    hearth = hush(1840)
  }
  on = !on
  ctx.resume()
  mix.gain.setTargetAtTime(on ? 0.52 : 0, ctx.currentTime, 0.1)
  return on
}
export function sound(t, speed, room, river, ride) {
  if (!on) return
  const now = ctx.currentTime
  air.setTargetAtTime(
    (room ? 0.034 : river ? 0.34 : 0.155) * (0.82 + 0.22 * Math.sin(t * 2) + 0.09 * Math.sin(t * 3.2)),
    now,
    0.07,
  )
  hearth.setTargetAtTime((room ? 0.083 : river ? 0.065 : 0.028) * (0.84 + 0.21 * Math.sin(t * 6)), now, 0.06)
  if (speed > 0.08 && step < t) {
    step = t + 0.53 / Math.min(1.81, 0.69 + speed * 0.26)
    note(room ? 0.26 : 0.48, 0.25, 0.19, 0, true)
    note(room ? 106 : 74, 0.073, 0.104)
  }
  if (t > next) {
    if (room) {
      const f = [
        146.83, 220, 293.66, 349.23, 329.63, 293.66, 220, 196, 164.81, 246.94, 329.63, 392, 349.23, 329.63,
        293.66, 220,
      ][bar % 16]
      for (let j = 1; j < 6; j++) note(f * j, 0.084 / j, 1.27 / Math.sqrt(j))
      if (bar % 4 === 0) note(bar % 16 === 8 ? 123.47 : 110, 0.055, 2)
      next = t + (bar++ % 4 === 3 ? 0.92 : 0.39)
    } else {
      if (ride) note(0.35, 0.22, 0.84, 0, true)
      if (bar++ % 6 === 0) {
        for (let j of [1, 2, 2.77, 4.08, 5.4]) note(220 * j, 0.036 / j, 4.1 / Math.sqrt(j))
      }
      next = t + (ride ? 2.66 : 3.8)
    }
  }
}

// Short foley voices are mixed through the game's existing mute control.
// The ballad has a new tune. The two voices in the street answer one another.
export function streetSound(name, amount, pan) {
  if (!on) return
  const bus = ctx.createStereoPanner()
  bus.pan.value = pan
  bus.connect(mix)
  const start = ctx.currentTime
  function play(f, to, amp, len, delay = 0, shape = 'sine', q = 2) {
    const at = start + delay
    const noiseHit = shape === 'noise',
      s = noiseHit ? ctx.createBufferSource() : ctx.createOscillator(),
      e = ctx.createGain()
    if (noiseHit) {
      s.buffer = noise
      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.Q.value = q
      filter.frequency.setValueAtTime(f, at)
      filter.frequency.exponentialRampToValueAtTime(to, at + len)
      s.connect(filter).connect(e)
    } else {
      s.type = shape
      s.frequency.setValueAtTime(f, at)
      s.frequency.exponentialRampToValueAtTime(to, at + len)
      s.connect(e)
    }
    e.gain.setValueAtTime(0.0001, at)
    e.gain.exponentialRampToValueAtTime(maxGain(amp * amount), at + minAttack(len))
    e.gain.exponentialRampToValueAtTime(0.0001, at + len)
    e.connect(bus)
    s.start(at, noiseHit ? Math.random() * 1.2 : 0)
    s.stop(at + len + 0.01)
  }
  const minAttack = (n) => Math.min(0.044, n * 0.17),
    maxGain = (g) => Math.max(0.00011, g)
  if (name === 'wood') {
    play(105, 75, 0.14, 0.19)
    play(303, 207, 0.088, 0.135)
    play(1750, 339, 0.44, 0.18, 0, 'noise')
    play(482, 433, 0.023, 0.32, 0.02)
  } else if (name === 'swish' || name === 'hurl') {
    play(410, 1830, 0.29, 0.16, 0, 'noise', 0.69)
    play(1950, 298, 0.48, 0.23, 0.088, 'noise', 0.76)
    if (name === 'hurl') play(184, 92, 0.108, 0.26, 0.09)
  } else if (name === 'launch') {
    play(430, 1400, 0.28, 0.21, 0, 'noise', 0.95)
    play(144, 78, 0.074, 0.105)
  } else if (name === 'land') {
    for (const t of [0, 0.064]) {
      play(183, 50, 0.148, 0.148, t)
      play(1300, 165, 0.41, 0.171, t, 'noise', 0.93)
    }
  } else if (name === 'scuff') {
    play(2500, 479, 0.44, 0.34, 0, 'noise', 1.12)
    play(351, 205, 0.13, 0.24, 0, 'noise', 2.8)
  } else if (name === 'rung') {
    play(211, 167, 0.071, 0.129)
    play(1102, 305, 0.29, 0.09, 0, 'noise')
  } else if (name === 'paper') {
    for (let k = 0; k < 7; k++) play(1120 + k * 203, 4900 - k * 241, 0.36, 0.21, k * 0.18, 'noise', 0.92)
  } else if (name === 'water') {
    play(350, 223, 0.12, 0.41, 0, 'noise', 0.67)
    for (let i = 0; i < 5; i++) play(560 + i * 79, 993 + i * 121, 0.019, 0.078, i * 0.081)
  } else if (name === 'hammer') {
    for (const delay of [0, 0.24, 0.55]) {
      play(395, 88, 0.035, 0.083, delay)
      for (const f of [785, 1288, 1780, 2482]) play(f, f - 11, 0.044, 0.32, delay)
    }
  } else if (name === 'yard') {
    for (const f of [124, 248, 296, 471, 708, 950]) play(f, f - 0.7, (0.093 * 155) / f, 4.6, 0)
    play(506, 230, 0.15, 0.1, 0, 'noise')
  } else if (name === 'song') {
    const song = [
      293.66, 392, 440, 523.25, 493.88, 392, 440, 392, 329.63, 293.66, 0, 293.66, 329.63, 392, 440, 493.88,
      523.25, 587.33, 523.25, 440, 392, 0, 392, 440, 523.25, 440, 392, 329.63, 293.66, 261.63, 293.66,
    ]
    song.forEach((v, i) => {
      if (v === 0) return
      const t = 0.35 * i
      for (let h = 1; h <= 4; h++) play(v * h, v * h * 0.997, 0.135 / h, 0.87 / Math.sqrt(h), t)
      if (i % 4 === 0) play(i % 8 ? 196 : 146.83, i % 8 ? 195.7 : 146.65, 0.114, 1.42, t)
    })
  } else if (name === 'coin') {
    for (let j = 0; j < 4; j++) play(927 + j * 536, 926 + j * 536, 0.061, 0.47, j * 0.067)
  } else if (name === 'whistle') {
    play(1270, 2060, 0.28, 0.197)
    play(1800, 1288, 0.26, 0.28, 0.165)
    play(1381, 1907, 0.12, 0.225, 0.368)
  } else if (name === 'step' || name === 'bump') {
    play(127, 66, name === 'step' ? 0.031 : 0.19, 0.17)
    play(1465, 487, name === 'step' ? 0.23 : 0.73, 0.21, 0, 'noise')
  } else if (name === 'flurry') {
    for (let i = 0; i < 12; i++) play(1720, 328, 0.29, 0.21, i * 0.083, 'noise')
  } else if (name === 'bark') {
    for (const t of [0, 0.206]) {
      play(392, 118, 0.13, 0.193, t, 'triangle')
      play(865, 306, 0.61, 0.179, t, 'noise', 3)
    }
  } else play(3120, 1397, 0.61, 0.28, 0, 'noise')
}
