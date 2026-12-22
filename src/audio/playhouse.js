import { pieces } from './consort.js'
import { bus, voices, between } from './foley.js'
import { crowd, chuckle, cough, sampleVoice } from './speech.js'
import { space } from './instruments.js'

// The reconstructed audience belongs to February. Wind and footfalls
// remain when the yard empties. Keep the two dates on separate gains
// so a laugh or a lute note can fade out when the date changes.
export function playhouse(ctx, samples, noise, faders) {
  const action = bus(ctx, faders.steps)
  const room = bus(ctx, faders.world)
  const audience = bus(ctx, faders.speech, 0)
  const air = bus(ctx, faders.music, 0)
  const echo = space(action, faders.steps, .92, .49)
  const soles = voices(ctx, samples, noise, action)
  const boards = voices(ctx, samples, noise, room)
  const gathering = crowd(ctx, samples, audience)
  const reaction = voices(ctx, samples, noise, audience)
  const wind = ctx.createBufferSource(), tone = ctx.createBiquadFilter()
  wind.buffer = noise
  wind.loop = true
  tone.type = 'bandpass'
  tone.frequency.value = 334
  wind.connect(tone).connect(bus(ctx, room, .104))
  wind.start()
  const piece = pieces.find(p => p.id === 'rose')
  let next, bar, tune, event, entered, before, nextCreak = 0, step = 0, stride = 0
  function update(show, zone, walk, dt) {
    const t = ctx.currentTime
    if (show !== before) {
      before = show
      next = t + 2.1
      entered = t
      event = t + 3.42
      bar = 0
      tune?.gain.setTargetAtTime(0, t, .085)
      tune = bus(ctx, air)
      air.gain.setTargetAtTime(show ? 0 : .81, t, .15)
      audience.gain.setTargetAtTime(show ? 1 : 0, t, .12)
    }
    const inside = !['dig', 'lane', 'aerial'].includes(zone)
    if (show) {
      const beat = (t - entered) % 18
      const hush = beat > 10.1 && beat < 14
      gathering(inside ? (hush ? .027 : .255) : .037)
      if (t >= event && inside) {
        const pan = between(-.85,.85)
        if (beat < 7) chuckle(audience, samples, .35, pan)
        else if (beat < 11) sampleVoice(audience, samples, '@4', .4, pan)
        else cough(reaction, .38, pan)
        event = t - beat + (beat < 7 ? 10.2 : beat < 11 ? 13.01 : 21.42)
      }
    } else if (samples.instruments && t > next - .48) {
      if (t - next > .13) next = t + .03
      piece.playBar(tune, samples, bar++, next)
      next += piece.barSeconds
      if (bar === piece.bars) {
        bar = 0
        next += 67
      }
    }
    if (t >= nextCreak && samples.london) {
      nextCreak = t + (show ? between(2.6, 5.5) : between(6.8, 14))
      const pan = between(-.9, .9)
      boards.play('rope', .127, pan, between(.61, .84))
      boards.play('timber', .105, pan, between(.53, .82), .31)
      if (show) boards.play('cloth', .207, -pan, .76, .73)
    }
    if (walk > .15 && (inside || zone === 'lane')) {
      stride -= walk * dt
      if (stride <= 0) {
        const wood = ['stage','back','gallery'].includes(zone)
        soles.play(wood ? 'wood' : 'dirt', walk > 2.3 ? .69 : .54, ++step % 2 ? -.13 : .13, between(.94,1.04))
        stride = walk > 2.3 ? 1.11 : .73
      }
    } else stride = 0
  }
  function close() {
    wind.stop()
    for (const node of [action, room, audience, air, echo]) node.gain.setTargetAtTime(0, ctx.currentTime, .022)
  }
  return { update, close }
}
