import { between } from './foley.js'
import { bells } from './bells.js'
import { work } from './materials.js'

// Unequal loop lengths and slow changes of colour keep the beds moving.
// Short location-specific events retain their own distance and direction.
export function ambience(ctx, noise, out, world) {
  const { play, hit } = world
  const ring = bells(hit)
  function bed(freq, q, pan, pitch) {
    const s = ctx.createBufferSource(),
      f = ctx.createBiquadFilter(),
      g = ctx.createGain(),
      seat = ctx.createStereoPanner()
    s.buffer = noise
    s.loop = true
    s.playbackRate.value = pitch
    f.type = 'bandpass'
    f.frequency.value = freq
    f.Q.value = q
    g.gain.value = 0
    seat.pan.value = pan
    s.connect(f).connect(g).connect(seat).connect(out)
    s.start(ctx.currentTime, Math.random() * 2)
    return (value, tone = freq) => {
      g.gain.setTargetAtTime(value, ctx.currentTime, 0.38)
      f.frequency.setTargetAtTime(tone, ctx.currentTime, 0.54)
    }
  }
  const wind = bed(279, 0.83, -0.47, 0.68)
  const air = bed(920, 0.7, 0.41, 1.26)
  const leaves = bed(4570, 0.81, -0.32, 1.82)
  const rumble = bed(131, 1.19, 0.15, 0.59)
  const drizzle = bed(3560, 0.64, 0.26, 1.73)
  const ember = bed(1560, 1.1, -0.06, 1.08)
  const current = bed(562, 0.62, 0.01, 0.55)
  const due = {}
  let last = -1,
    blade
  return function update(e) {
    const t = ctx.currentTime
    // Blade angles are animation time. Debounce splashes on the audio clock.
    const dip = Math.sin(2.36 * e.t) > 0.14
    if (e.ride && dip && blade === false) {
      for (const side of [-1, 1]) play('splash', 0.32, side * 0.77, between(0.69, 0.84), side > 0 ? 0.06 : 0)
      play('leather', 0.24, -0.25, 0.58, 0.18)
    }
    blade = e.ride ? dip : null
    if (t - last < 0.095) return
    last = t
    ring(e, t)
    const { room, arch, rain, fields, river, street, fire, night } = e
    const daylight = night ? 0.21 : e.period ? 0.61 : 1
    const open = room ? 0.16 : 1 - arch * 0.63
    const gust = 0.73 + 0.18 * Math.sin(t * 0.64) + 0.126 * Math.sin(0.19 * t + 1.7)
    const wash = river * (0.8 + 0.21 * Math.sin(t * 1.51))
    current(e.bridge * wash * 0.135, 429 + 83 * gust)
    wind(open * (0.083 + 0.073 * fields + 0.092 * wash) * gust, 163 + 138 * gust)
    air(open * (0.027 + 0.048 * wash) * (gust + 0.28), 642 + 436 * wash)
    leaves(open * gust * (fields ? 0.029 : 0.011) * (rain ? 0.41 : 1))
    rumble((room ? 0.065 : 0.044) + 0.205 * street * open * daylight + 0.085 * fire)
    drizzle(rain ? (room ? 0.052 : arch ? 0.06 : 0.091) * gust : 0, room ? 970 : 2450)
    ember(fire * (0.019 + 0.005 * Math.sin(t * 7.55)))
    function chance(key, lo, hi, fn) {
      if (due[key] === undefined)
        due[key] = t + (lo > 6 ? between(lo * 0.24, lo * 0.81) : between(0.1, Math.min(hi, 2.9)))
      if (t < due[key]) return
      due[key] = t + between(lo, hi)
      fn()
    }
    if (river > 0.06)
      chance('wash', 1.05, 2.45, () =>
        play('river', (room ? 0.038 : 0.185) * river, 0.61 * e.riverPan + between(-0.35, 0.35), between(0.78, 1.08)),
      )
    if (e.quay > 0.07 && !room)
      chance('ropes', 4.3, 11, () => {
        play('rope', e.quay * 0.25, e.riverPan, between(0.66, 0.94))
        if (!night) play('timber', e.quay * 0.21, e.riverPan, 0.78, between(0.61, 1.32))
      })
    if (e.wheelNear > 0.05 && !room) {
      const turn = e.mill ? 1.62 : 1.09
      chance('wheel', turn, turn + 0.08, () => {
        const g = e.wheelNear
        play('timber', g * 0.16, e.wheelPan, e.mill ? 0.52 : 0.76)
        hit(137, 66, g * 0.053, 0.4, e.wheelPan)
        play('splash', g * 0.28, e.wheelPan, between(0.55, 0.71), turn * 0.36)
        if (e.mill) play('block', g * 0.21, e.wheelPan, 0.81, turn * 0.63)
      })
    }
    if (!night && !rain)
      chance('birds', 8.8, 19.5, () => {
        const gull = !fields && river > 0.48
        const pan = between(-0.83, 0.83)
        play(gull ? 'gull' : fields ? 'chirp' : 'bird', open * (gull ? 0.155 : 0.11), pan, between(0.94, 1.08))
        if (gull) play('gull', open * 0.094, -pan, 1.18, 1.24)
        if (fields) play('chirp', open * 0.087, pan * 0.89, between(0.83, 1.13), between(0.5, 1.1))
      })
    if (!room && !rain)
      chance('rustle', 5.8, 14, () => {
        play(night || fields ? 'leaves' : 'wing', 0.116 * open, between(-0.9, 0.9), between(0.85, 1.24))
      })
    if (fire)
      chance('hearth', 0.14, 0.74, () => {
        const gain = fire * between(0.084, 0.27)
        hit(between(1310, 4020), 680, gain, between(0.033, 0.101), e.firePan, 0, 0.92)
        hit(412, 219, gain * 0.19, 0.083, e.firePan, 0.014)
        if (Math.random() < 0.36) hit(3340, 1327, gain * 0.51, 0.044, e.firePan, 0.092, 0.7)
      })
    if (rain) {
      chance('shower', 3.3, 5.2, () => {
        play('shower', room ? 0.105 : 0.16, between(-0.56, 0.56), between(0.81, 1.02), 0, room ? 1400 : 0)
      })
      chance('thunder', 54, 119, () => {
        play('thunder', room ? 0.108 : 0.195, between(-0.54, 0.54), between(0.79, 1), 0, room ? 430 : 1400)
      })
      chance('drip', 0.13, 0.86, () => {
        play('drop', room ? 0.054 : 0.122, between(-0.92, 0.92), between(0.73, 1.32))
        hit(room ? 1620 : 4220, 551, 0.146, 0.071, between(-0.84, 0.84), 0.08, 1.34)
      })
    }
    if (!room && fields && night && !rain) {
      chance('owl', 19, 46, () => {
        const pan = between(-0.87, 0.87)
        play('owl', 0.121, pan, 0.92)
        play('owl', 0.092, pan, 0.87, 1.8)
      })
      chance('field', 1, 4.1, () => {
        const pan = between(-0.7, 0.7)
        for (let i = 0; i < 5; i++) hit(4340, 4050, 0.035, 0.091, pan, 0.099 * i, 39)
      })
    }
    if (e.smithfield > 0.08 && !night && !room) {
      chance('pen', 7, 21, () => {
        play('neigh', 0.24 * e.smithfield, e.smithPan, between(0.94, 1.05))
        play('leather', 0.17 * e.smithfield, e.smithPan, 0.78, 0.18)
      })
    }
    if (street > 0.29 && !night && !e.bridge && !e.smithfield)
      chance('horse', 15, 32, () => {
        const side = Math.random() < 0.5 ? -1 : 1
        for (let i = 0; i < 9; i++)
          play(
            'hoof',
            daylight * open * street * (0.136 - 0.018 * Math.abs(i - 4)),
            side * (0.86 - i * 0.215),
            between(0.82, 1.06),
            0.276 * i + (i % 2) * 0.068,
          )
      })
    work(e, chance, world)
  }
}
