// Who goes about together. `company(make)` answers the throng's question of
// who comes into a street next: a party of one or more, each a row of the
// town's cast from `make(kind, seed, extra)`. The kinds are those of
// src/london/folk/kinds.js, and walkersFor there says who is met in which
// street at which hour.
import { walkersFor } from '../../london/folk/kinds.js'
import { stanceOf } from './stance.js'

const { floor } = Math

// Those who stop to talk with one another.
const talk = [
  ['housewife', 'housewife'], ['housewife', 'housewife', 'maid'], ['maid', 'maid'], ['maid', 'apprentice'], ['citizen', 'citizen'],
  ['citizen', 'citizen', 'merchant'], ['citizen', 'housewife'], ['journeyman', 'journeyman'], ['journeyman', 'journeyman', 'porter'],
  ['merchant', 'citizen'], ['gentleman', 'gentleman'], ['porter', 'carman'], ['apprentice', 'apprentice'], ['apprentice', 'apprentice', 'journeyman'],
  ['citizen', 'journeyman'], ['housewife', 'countrywoman'], ['lawyer', 'citizen'], ['maid', 'maid', 'housewife'], ['citizen', 'citizen', 'citizen', 'journeyman'],
]
const abreast = [
  ['housewife', 'housewife'], ['maid', 'maid'], ['housewife', 'maid'], ['citizen', 'citizen'], ['citizen', 'housewife'], ['journeyman', 'journeyman'],
  ['apprentice', 'apprentice'], ['merchant', 'merchant'], ['gentleman', 'gentleman'], ['citizen', 'journeyman'], ['apprentice', 'errand'],
]
const looking = ['housewife', 'housewife', 'maid', 'gentlewoman', 'citizen', 'countrywoman', 'journeyman', 'merchant', 'gentleman']
const waiting = ['porter', 'carman', 'idler', 'idler', 'apprentice', 'soldier', 'journeyman', 'beggar']
const evening = [['citizen', 'citizen'], ['journeyman', 'journeyman'], ['gentleman', 'servingman'], ['citizen', 'housewife'], ['journeyman', 'journeyman', 'journeyman']]
const country = {
  walk: [['countrywoman', 3], ['milk', 1.5], ['carman', 1], ['drover', 1], ['labourer', 3], ['traveller', 1.5], ['boy', 1], ['girl', 0.7], ['maid', 1], ['beggar', 0.4]],
  talk: [['countrywoman', 'countrywoman'], ['labourer', 'labourer'], ['labourer', 'carman'], ['countrywoman', 'labourer']],
  wait: ['idler', 'labourer', 'drover'],
}

export function company(make, { district = () => 'city', near = () => ({}) } = {}) {
  let serial = 0
  return function party(where, random) {
    const pick = (list) => list[floor(random() * list.length)]
    const { hour, rain, still, name } = where
    const part = district(where)
    const rural = part === 'country'
    const seeds = floor(random() * 0x3fffffff)
    const one = (kind, i) => {
      const row = make(kind, seeds + 7919 * i, { serial: ++serial, ...where, district: part })
      row.profile.stance = stanceOf(row.profile, random())
      return row
    }
    const rows = (kinds) => kinds.map(one)
    const of = (kind, kinds, more) => ({ kind, rows: rows(kinds), ...more })
    const walker = () => {
      const list = rural ? country.walk : walkersFor({ name, district: part, hour, rain, near: near(where) })
      let r = random() * list.reduce((s, [, w]) => s + w, 0)
      for (const [kind, w] of list) if ((r -= w) < 0) return kind
      return list[0][0]
    }
    const u = random()
    if (hour === 2) return u < 0.55 ? of('one', [walker()]) : of('two', ['watchman', 'watchman'], { side: 0 })
    if (still) {
      if (where.ring && random() < 0.3) {
        const n = 4 + floor(random() * 4)
        return of('ring', ['ballad', ...Array.from({ length: n }, () => pick(['listener', 'listener', 'maid', 'apprentice', 'housewife', 'boy', 'citizen', 'countrywoman']))])
      }
      if (u < 0.05 && !hour && !rain) return of('play', Array.from({ length: 2 + floor(random() * 2) }, () => (random() < 0.7 ? 'boy' : 'girl')))
      if (rural) return u < 0.6 ? of('two', pick(country.talk)) : of('one', [pick(country.wait)], { does: 'wait' })
      if (u < 0.3) return of('one', [pick(looking)], { does: 'browse' })
      if (u < 0.44) return of('two', [pick(looking), pick(['housewife', 'maid', 'citizen'])], { does: 'browse' })
      if (u < 0.56) return of('one', [pick(waiting)], { does: 'wait' })
      const kinds = pick(hour ? evening : talk)
      return of(kinds.length === 2 ? 'two' : 'three', kinds)
    }
    if (u < 0.17) return of('two', rural ? pick(country.talk) : pick(hour ? evening.filter((q) => q.length === 2) : abreast))
    if (u < 0.22 && where.room > 2.8) return of('three', rural ? ['labourer', 'labourer', 'boy'] : hour ? ['journeyman', 'journeyman', 'journeyman'] : pick(talk.filter((q) => q.length === 3)))
    if (u < 0.28 && !rural) return random() < 0.55 ? of('train', ['gentleman', 'servingman'], { side: random() < 0.5 ? -0.9 : 0.9 }) : of('train', ['gentlewoman', 'maid'], { side: random() < 0.5 ? -0.9 : 0.9 })
    if (u < 0.35 && !hour) return of('parent', [rural ? 'countrywoman' : 'housewife', random() < 0.5 ? 'boy' : 'girl'])
    const kind = walker()
    if (kind === 'gentleman' || kind === 'gentlewoman') return of('train', [kind, kind === 'gentleman' ? 'servingman' : 'maid'], { side: random() < 0.5 ? -0.9 : 0.9 })
    // The better sort take the wall; those with loads keep the middle.
    const wall = kind === 'merchant' || kind === 'lawyer' || kind === 'citizen' || kind === 'housewife'
    const side = 2 * random() - 1
    return of('one', [kind], { side: wall ? Math.sign(side) * (0.45 + 0.5 * Math.abs(side)) : 0.8 * side })
  }
}

// What the throng's mind asks of a guest, as the `plan` hook of
// src/town/population.js wants it.
export function follow(s, p) {
  const a = s.mind
  p.goal = a.going ? a.goal : s
  p.facing = a.facing
  p.pace = a.going || s.pace
  p.action = a.action
}
