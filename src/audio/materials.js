// Sounds triggered by the town, the houses and Will. Keep hand movements
// and impacts in the same acoustic space as footsteps. Pass trade and
// animal sounds to the surroundings slider.
import { between } from './foley.js'
import { bell } from './bells.js'

export function forge({ play, hit }, gain, pan, pitch = 1) {
  const gap = between(0.24, 0.34)
  for (const [i, strength] of [1, 0.68, 0.91].entries()) {
    const at = i * gap + (i === 2 ? 0.09 : 0)
    const g = gain * strength
    play('iron', g * 0.41, pan, pitch, at)
    hit(378 * pitch, 96, g * 0.045, 0.08, pan, at)
    hit(1184 * pitch, 1180 * pitch, g * 0.033, 0.29, pan, at)
    hit(1720 * pitch, 1713 * pitch, g * 0.021, 0.39, pan, at)
  }
}

function pebble({ play, hit }, gain, pan, floor) {
  // Loose earth absorbs the first impact. The stone skips over boards
  // and paving with successively shorter gaps between contacts.
  const hard = floor === 'stone', wood = floor === 'wood'
  if (!hard && !wood) {
    play(floor === 'dirt' ? 'dirt' : 'leaves', gain * 0.44, pan, 1.62)
    hit(880, 210, gain * 0.61, 0.13, pan, 0, 1)
    return
  }
  const pitch = between(1.24, 1.53)
  for (const [at, fraction] of [[0, 1], [0.147, 0.51], [0.239, 0.23]]) {
    play(hard ? 'rock' : 'timber', gain * fraction * 0.68, pan, pitch, at)
    const f = (hard ? 1950 : 470) * pitch
    hit(f, f * 0.97, gain * fraction * 0.083, 0.099, pan, at)
    hit(hard ? 3870 : 1260, 520, gain * fraction * 0.47, 0.067, pan, at, 1.4)
  }
}

export function materials(action, world) {
  return function material(name, amount, pan, source, env) {
    const outside = amount * (env.room ? 0.24 : 1)
    switch (name) {
      case 'pebble':
        pebble(action, amount, pan, source?.surface || env.surface)
        break
      case 'stool':
        action.play('timber', 0.23 * amount, pan, 0.91)
        action.play('cloth', 0.31 * amount, pan, 0.78, 0.027)
        for (let i = 0; i < 6; i++)
          action.hit(420 - i * 24, 220 + i * 19, 0.21 * amount, 0.146, pan, 0.03 + i * 0.041, 9)
        action.hit(264, 157, 0.12 * amount, 0.47, pan, 0.012, 7)
        action.hit(1340, 561, 0.35 * amount, 0.47, pan, 0.04, 2)
        action.play('wood', 0.18 * amount, pan, 0.75, 0.27)
        break
      case 'cup':
        action.play('clink', 0.45 * amount, pan, between(1.03, 1.16))
        action.hit(344, 173, 0.046 * amount, 0.086, pan)
        break
      case 'latch':
        action.play('bolt', 0.22 * amount, pan, between(0.72, 0.93))
        action.play('door', 0.31 * amount, pan, between(0.8, 1.16), 0.064)
        action.hit(610, 141, 0.35 * amount, 0.143, pan, 0.074, 1.55)
        action.hit(196, 118, 0.078 * amount, 0.14, pan, 0.08)
        break
      case 'pen':
        action.play('quill', 0.22 * amount, pan, between(0.85, 1.25))
        break
      case 'wood':
      case 'cask':
      case 'crate':
        action.play('timber', 0.23 * amount, pan, between(0.88, 1.09))
        if (name === 'cask' && amount > 0.54) action.play('iron', 0.13 * amount, pan, 0.79, 0.033)
        // The existing impact synthesis supplies the resonant body.
        return false
      case 'hammer':
        forge(world, outside, pan)
        break
      case 'water':
        if (!world.play('trickle', 0.35 * outside, pan, between(0.92, 1.08))) {
          world.play('river', 0.24 * outside, pan, 1.3)
        }
        world.play('drop', 0.14 * outside, pan, between(0.78, 1.36), 0.054)
        break
      case 'handbell':
        world.play('iron', 0.084 * outside, pan, 1.32)
        bell(world.hit, 930, 0.084 * outside, pan, 0.25)
        break
      case 'hoof':
        if (!world.play('hoof', 0.32 * outside, pan, between(0.88, 1.16))) {
          world.hit(1520, 600, 0.17 * outside, 0.065, pan, 0, 1.3)
        }
        world.hit(186, 91, 0.046 * outside, 0.089, pan)
        break
      case 'snort':
      case 'mew':
      case 'bleat':
        world.play(name, 0.42 * outside, pan, between(0.89, 1.08), name === 'mew' ? 0.32 : 0)
        break
      // A cat under his hand: a soft beat, in and out with her breath.
      case 'purr':
        for (let i = 0; i < 46; i++) {
          const breath = 0.45 + 0.55 * Math.abs(Math.sin((i / 46) * Math.PI * 2))
          action.hit(i < 23 ? 148 : 126, 92, 0.2 * amount * breath, 0.034, pan, i * 0.041, 1.2)
        }
        break
      // A man doing a lion, inside a head of paste and canvas.
      case 'roar':
        action.play('snort', 0.52 * amount, pan, 0.4)
        action.play('snort', 0.34 * amount, pan, 0.53, 0.16)
        action.hit(210, 84, 0.24 * amount, 1.15, pan, 0.03, 1.5)
        action.hit(430, 150, 0.17 * amount, 0.92, pan, 0.07, 2.2)
        break
      default:
        return false
    }
    return true
  }
}

// A short piece of work, heard from the room or through its open door.
// Spare the Paul’s Head any chance clink. The glass belongs to the story.
export function work(e, chance, world) {
  const { trade, tradeGain: gain, tradePan, room, hour } = e
  if (!trade || !gain || e.writing || trade === 'paulshead') return
  const ale = trade === 'inn'
  if (!ale && (e.night || (hour >= 18 && !['hall', 'bay', 'kitchen'].includes(trade)))) return
  const pan = room && !tradePan ? between(-0.56, 0.56) : tradePan
  const cutoff = gain < 1 ? 1980 : 0
  function play(name, amount, rate, delay = 0) {
    world.play(name, amount * gain, pan, rate, delay, cutoff)
  }
  function task(fn, low = 5, high = 11) {
    chance(trade, low, high, fn)
  }
  switch (trade) {
    case 'stationer':
    case 'greyhound':
      task(() => {
        play('page', 0.15, between(0.81, 1.09))
        play('quill', 0.128, 0.89, 0.34)
        play('quill', 0.115, 1.21, 1.57)
      })
      break
    case 'goldsmith':
      task(() => forge(world, 0.32 * gain, pan, 1.55))
      break
    case 'weaver':
      task(() => {
        for (let k = 0; k < 3; k++) {
          play('cloth', 0.15, 1.18, k * 0.76)
          play('timber', 0.12, 1.51, k * 0.76 + 0.32)
          play('wood', 0.088, 0.89, k * 0.76 + 0.46)
        }
      }, 3.6, 7.7)
      break
    case 'cloth':
    case 'mercer':
    case 'parlour':
    case 'greatChamber':
    case 'chamberers':
      task(() => {
        play('cloth', 0.23, between(0.68, 0.91))
        play('cloth', 0.17, 1.12, 0.42)
        play('iron', 0.083, 1.54, 0.83)
      })
      break
    case 'bakehouse':
    case 'farm':
    case 'fish':
    case 'kitchen':
      task(() => {
        for (const t of [0, 0.42, 0.8]) play('block', 0.23, between(0.75, 0.89), t)
        if (trade === 'kitchen') play('iron', 0.16, 0.71, 1.34)
        else if (trade === 'farm' || trade === 'fish') play('trickle', 0.095, 1.29, 1.86)
      })
      break
    case 'hall':
    case 'bay':
    case 'inn':
    case 'potter':
      task(() => {
        play('clink', 0.17, between(0.6, 1.06))
        play('wood', 0.12, 1.38, 0.35)
        if (ale) play('trickle', 0.11, 1.22, 0.56)
      })
      break
  }
}
