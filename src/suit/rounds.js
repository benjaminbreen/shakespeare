// When and where each man is to be found, from the walk he takes every day.
import { travellers } from '../town/journeys.js'

const journey = (id) => travellers('bank').find((t) => t.own?.id === id).journey
export const pitchOf = (id) => journey(id).pitch
// When he is at his place, to the half hour inside it: "From half past ten till four".
export function hours(id) {
  const { back, sample, leave } = journey(id)
  let from = leave
  while (from < back && sample(from).stage !== 1) from++
  return 'From ' + clock(Math.ceil(from / 30) * 30) + ' till ' + clock(Math.floor(back / 30) * 30)
}
const numbers = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven']
const clock = (m) => (m % 60 ? 'half past ' : '') + numbers[Math.floor(m / 60) % 12]
