import { takes } from './takes.js'
import { london } from './london-takes.js'
import { clamp } from './environment.js'

export function between(lo, hi) {
  return lo + (hi - lo) * Math.random()
}
export function bus(ctx, destination, level = 1) {
  const node = ctx.createGain()
  node.gain.value = level
  if (destination) node.connect(destination)
  return node
}

// Discrete reflections followed by diffuse, darker echoes. Mix into
// each space on the way IN so the last clap can decay after the exit.
function roomSend(ctx, input, output, long) {
  const rate = ctx.sampleRate
  const seconds = long ? 1.54 : 0.44
  const ir = ctx.createBuffer(2, Math.ceil(rate * seconds), rate)
  const taps = long
    ? [
        [0.021, 0.29],
        [0.044, 0.37],
        [0.081, -0.24],
        [0.113, 0.19],
        [0.176, 0.14],
        [0.261, -0.087],
      ]
    : [
        [0.008, 0.38],
        [0.015, -0.19],
        [0.022, 0.23],
        [0.036, 0.14],
        [0.059, -0.09],
      ]
  for (let ch = 0; ch < 2; ch++) {
    const data = ir.getChannelData(ch)
    const first = Math.ceil(rate * (long ? 0.029 : 0.012))
    const level = (long ? 0.94 : 0.63) * Math.sqrt(28 / data.length)
    let v = 0
    for (let i = first; i < data.length; i++) {
      const age = (i - first) / data.length
      v += (between(-1, 1) - v) * (0.46 - 0.43 * age)
      data[i] = v * level * Math.exp(-5 * age)
    }
    taps.forEach(([delay, value], i) => {
      const shift = (ch ? 1 : -1) * (i % 2 ? 1 : -1) * (long ? 0.0027 : 0.00093)
      data[Math.round(rate * (delay + shift))] += value
    })
  }
  const reverb = ctx.createConvolver()
  reverb.normalize = false
  reverb.buffer = ir
  const send = bus(ctx, reverb, 0)
  input.connect(send)
  const cutoff = ctx.createBiquadFilter()
  cutoff.frequency.value = long ? 5300 : 3700
  reverb.connect(cutoff).connect(output)
  return send.gain
}

export function acoustics(ctx, output) {
  const input = bus(ctx, output)
  const room = roomSend(ctx, input, output, false)
  const arch = roomSend(ctx, input, output, true)
  let last = ''
  return {
    input,
    update(env) {
      const key = [env.room, env.arch.toFixed(2), env.narrow].join('-')
      if (key === last) return
      last = key
      const t = ctx.currentTime
      const hall = ['hall', 'bay', 'gallery', 'presence', 'kitchen-court'].includes(env.room)
      const small = ['chamber', 'closet', 'lodging'].includes(env.room)
      room.setTargetAtTime(env.room ? (small ? 0.43 : 0.86) : env.narrow * 0.58, t, 0.056)
      arch.setTargetAtTime(env.arch * 1.02 + (hall ? 0.64 : env.room ? 0.046 : env.narrow * 0.18), t, 0.083)
    },
  }
}

// The sampler and the procedural voices use the same pan law and clock.
// The little fades also cover MP3 padding differences between browsers.
export function voices(ctx, samples, noise, out) {
  const last = {}
  function place(src, volume, pan, at, length, attack, release, offset, cutoff) {
    const g = ctx.createGain(),
      seat = ctx.createStereoPanner()
    seat.pan.value = Math.max(-1, Math.min(1, pan))
    g.gain.setValueAtTime(0, at)
    g.gain.linearRampToValueAtTime(volume, at + attack)
    g.gain.setValueAtTime(volume, at + length - release)
    g.gain.linearRampToValueAtTime(0, at + length)
    if (cutoff) {
      const soft = ctx.createBiquadFilter()
      soft.frequency.value = cutoff
      soft.Q.value = -2
      src.connect(soft).connect(g)
    } else src.connect(g)
    g.connect(seat).connect(out)
    src.start(at, offset)
    src.stop(at + length + 0.005)
  }
  function play(name, gain, pan = 0, pitch = 1, delay = 0, cutoff = 0) {
    const buffer = london[name] ? samples.london : samples.footwork
    const choices = london[name] || takes[name]
    if (!buffer || !choices || gain < 0.001) return false
    let n = Math.floor(Math.random() * choices.length)
    if (n === last[name]) n = (n + 1) % choices.length
    last[name] = n
    const [offset, len] = choices[n]
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.playbackRate.value = pitch
    place(
      source,
      gain,
      pan,
      ctx.currentTime + delay,
      len / pitch,
      0.003,
      Math.min(0.035, len * 0.21),
      offset,
      cutoff || (name === 'grass' || name === 'leaves' ? 3450 : 0),
    )
    return true
  }
  function hit(f, to, gain, len, pan = 0, delay = 0, q = 0, attack = 0.024) {
    if (gain < 0.0001) return
    const t = ctx.currentTime + delay,
      g = ctx.createGain(),
      seat = ctx.createStereoPanner()
    const src = q ? ctx.createBufferSource() : ctx.createOscillator()
    let node = src
    if (q) {
      src.buffer = noise
      node = ctx.createBiquadFilter()
      node.type = 'bandpass'
      node.Q.value = q
      src.connect(node)
    }
    node.frequency.setValueAtTime(f, t)
    node.frequency.exponentialRampToValueAtTime(to, t + len)
    g.gain.setValueAtTime(0.00001, t)
    g.gain.linearRampToValueAtTime(gain, t + Math.min(attack, len * 0.081))
    g.gain.exponentialRampToValueAtTime(0.00001, t + len)
    seat.pan.value = Math.max(-1, Math.min(1, pan))
    node.connect(g).connect(seat).connect(out)
    src.start(t, q ? Math.random() * 0.77 : 0)
    src.stop(t + len + 0.012)
  }
  return { play, hit }
}

export function footwork(ctx, { play, hit }) {
  let lastStep = -1
  return function strike(event, env, surface, speed, side, weight = 1, npc = 0, bearing = 0) {
    const t = ctx.currentTime
    const run = clamp((speed - 1.65) / 3.5)
    const pan = npc ? bearing : side * 0.119
    const mat = surface === 'mat'
    const board = surface === 'wood'
    const hard = board || surface === 'stone'
    const wet = env.rain && !env.room && env.arch < 0.55
    const pitch = between(0.932, 1.031) + 0.057 * run + side * 0.016
    const level = (npc || 1) * between(0.91, 1.044)
    function plant(v, delay = 0, stereo = pan) {
      const gain = level * v
      const clip = mat ? 'grass' : surface
      const ok = play(
        clip,
        gain * (mat ? 0.31 : surface === 'grass' ? 0.46 : board ? 1.13 : surface === 'dirt' ? 0.84 : 1),
        stereo,
        mat ? 0.72 : pitch,
        delay,
      )
      // Weight of the heel and the slower roll down onto the sole.
      const f = (board ? 186 : hard ? 156 : 123) * pitch
      hit(f, f * 0.47, gain * (board ? 0.179 : mat ? 0.065 : 0.122), board ? 0.174 : 0.116, stereo, delay)
      if (!ok || hard)
        hit(
          board ? 691 : hard ? 2270 : 850,
          320,
          (ok ? 0.21 : 0.71) * gain,
          0.088,
          stereo,
          delay + 0.003,
          1.15,
        )
      if (board) hit(373 * pitch, 272, gain * 0.052, 0.164, stereo, delay + 0.026)
      if (wet) play('splash', gain * (hard ? 0.27 : 0.43), stereo, pitch * 1.22, delay + 0.02)
      if (!npc) {
        if (!hard && !mat && Math.random() < 0.43) play('leaves', gain * 0.135, stereo, pitch, delay + 0.031)
        play('leather', gain * (0.102 + 0.078 * run), -stereo, pitch, delay + 0.051)
      }
    }
    if (event === 'step') {
      if (!npc && t - lastStep < 0.106) return false
      if (!npc) lastStep = t
      plant((0.64 + 0.19 * run) * (0.69 + 0.31 * clamp(speed / 1.45)))
      if (run > 0.4 && !npc) play('cloth', 0.129 * run, -pan, pitch, 0.072)
    } else if (event === 'launch') {
      lastStep = t
      plant(0.42)
      play('takeoff', 0.39, pan, pitch)
      play('cloth', 0.33, -pan, pitch * 0.83, 0.046)
      hit(440, 1360, 0.48, 0.4, -pan, 0.04, 0.74)
    } else if (event === 'land') {
      lastStep = t
      const strength = 0.41 + 0.54 * weight
      plant(0.65 * strength)
      plant(0.41 * strength, 0.052 + 0.048 * (1 - run), -pan)
      play('land', 0.61 * strength, pan, 0.96 * pitch)
      hit(158, 47, 0.343 * strength, 0.245, 0)
      play('leather', 0.25 * strength, -pan, 0.91, 0.12)
      play('cloth', 0.31 * strength, 0, 0.82, 0.048)
    } else if (event === 'scuff') {
      lastStep = t
      plant(0.47)
      play(hard ? 'takeoff' : 'leaves', 0.43, -pan, 0.73)
      hit(hard ? 2860 : 1630, 419, 0.69, 0.39, pan, 0.004, 0.96)
      hit(680, 187, 0.45, 0.21, -pan, 0.066, 1.54)
    } else if (event === 'rung') {
      play('wood', 0.32, pan, 1.18 * pitch)
      hit(268 * pitch, 146, 0.122, 0.136, pan)
      play('leather', 0.21, -pan, pitch * 0.9, 0.029)
    }
    return true
  }
}
