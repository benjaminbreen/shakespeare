import { save } from './save.js'

// A pip is half a heart. Fights and flashes last for seconds of play.
// Keep the remaining health with the walk, including a pending collapse.
export function makeVitality(record) {
  const max = 12
  const saved = record.read()
  let hp = Number.isInteger(saved?.hp) && saved.hp >= 0 && saved.hp <= max ? saved.hp : max
  let cause = hp === 0 ? saved.cause : ''
  let reveal = 0,
    combat = 0,
    grace = 0,
    fallen = hp === 0 ? 1.2 : 0
  let revision = 0,
    change = 0

  function set(next) {
    change = next - hp
    if (change === 0) return 0
    hp = next
    revision++
    reveal = 4
    record.write(hp ? { hp } : { hp, cause })
    return Math.abs(change)
  }

  const health = {
    max,
    get hp() {
      return hp
    },
    get down() {
      return hp === 0
    },
    get fighting() {
      return combat > 0
    },
    get low() {
      return hp < max / 2
    },
    get visible() {
      return health.low || reveal > 0 || (combat > 0 && hp < max)
    },
    get revision() {
      return revision
    },
    get change() {
      return change
    },
    // Turn the music up in steps. A fight opens with the full drum part.
    get pressure() {
      if (!hp) return 0
      return Math.max(health.fighting ? 2 : 0, hp === 1 ? 3 : hp <= 3 ? 2 : health.low ? 1 : 0)
    },
    fight(seconds = 5) {
      if (hp && Number.isFinite(seconds)) combat = Math.max(combat, seconds)
    },
    hurt(amount = 1, source = 'fire') {
      if (!hp || grace > 0 || !Number.isInteger(amount) || amount < 1) return 0
      grace = 0.72
      cause = source
      if (amount >= hp) fallen = 1.2
      return set(Math.max(0, hp - amount))
    },
    heal(amount = max) {
      if (!hp || !Number.isInteger(amount) || amount < 1) return 0
      if (amount >= max) combat = 0
      return set(Math.min(max, hp + amount))
    },
    onRecover: null,
    tick(dt) {
      if (!(dt > 0)) return
      if (combat) combat = Math.max(0, combat - dt)
      if (grace) grace = Math.max(0, grace - dt)
      if (reveal) reveal = Math.max(0, reveal - dt)
      if (!fallen) return
      fallen = Math.max(0, fallen - dt)
      if (fallen) return
      combat = 0
      grace = 4
      set(max / 2)
      health.onRecover?.(cause)
    },
    state() {
      return {
        hp,
        max,
        down: health.down,
        low: health.low,
        visible: health.visible,
        fighting: health.fighting,
        pressure: health.pressure,
        grace,
      }
    },
  }
  return health
}

export const vitality = makeVitality(save.section('vitality'))
