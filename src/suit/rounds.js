// When and where each man is to be found, from the walk he takes every day.
import { travellers } from '../town/journeys.js'
import { clock as time } from '../world/clock.js'

const journey = (id) => travellers('bank').find((t) => t.own?.id === id).journey
export const pitchOf = (id) => journey(id).pitch
// When he is at his place, to the half hour inside it: "From half past ten till four".
export function hours(id) {
  const { back, sample, leave, from: home } = journey(id)
  let from = leave
  while (from < back && sample(home + from).stage !== 1) from++
  return 'From ' + clock(Math.ceil(from / 30) * 30) + ' till ' + clock(Math.floor(back / 30) * 30)
}
// Those still on the road come home later in the month.
export const away = (id) => time.now() < journey(id).from
export function due(id) {
  const day = journey(id).from / 1440
  return day < 31 ? day + 1 + ' October' : day - 30 + ' November'
}
// Where and when to look for him, for the Day page.
export const whereabouts = (id) => (away(id) ? 'On the road till about ' + due(id) + '. Then f' + hours(id).slice(1) : hours(id))
const numbers = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven']
const clock = (m) => (m % 60 ? 'half past ' : '') + numbers[Math.floor(m / 60) % 12]
