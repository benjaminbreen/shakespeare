// The clock's place in the save. The hour is written with every autosave,
// so time that passed while Will only walked is not lost.
import { clock } from './clock.js'
import { save } from './save.js'

const part = save.section('clock')

// Put the saved hour on the clock. False when the save holds none, as in a
// game begun before the clock was saved: the writing ledger's hour is used.
let found
export function restoreClock() {
  // Only once: a second caller must not turn the clock back.
  return (found ??= clock.restore(part.read()))
}
// The hour a new game begins at. Nothing is saved until it is played.
export function openAt(minutes) {
  clock.minutes = minutes
  found = true
}
export function keepClock() {
  save.note({ minutes: clock.minutes })
  return part.write(clock.snapshot())
}
