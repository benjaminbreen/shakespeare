// The map and street builders read the same plot arguments. Keep the
// order, including distant rows, as saved addresses depend on it.
import { rectangle, yardGate } from './atlas.js'
import { rng } from './random.js'

const { PI, floor, sin } = Math
const east = PI / 2, west = -east
const rows = (n, f) => Array.from({ length: n }, (_, i) => f(i))
export const plotRandom = seed => rng(seed ^ 35127)

export function countryPlan(id, r) {
  const street = [], back = [], orchard = []
  const levels = () => 1 + floor(r() * 2)
  if (id === 'edge') {
    street.push([-5.75, 3, east, 7.64, 7.9, 2, 'weaver'], [6.51, 9.56, west, 7.64, 8.1, 2, 'bakehouse'])
    for (const m of [-1, 1]) {
      let z = m < 0 ? 7 : 13.6
      while (z < 62) {
        const w = 4.45 + 2.9 * r(), far = z > 35.5
        street.push([m * ((far ? 7.16 : 5.8) + 1.46 * r()), z + 0.63 + w / 2, -m * east, w,
          (far ? 6.45 : 8.4) + 3 * r(), 2 + (r() < 0.31 ? 1 : 0), null, far])
        z += w + 0.69
      }
      for (let i = 0; i < 7; i++)
        street.push([m * (26 + r() * 2), 9 + i * 7.53, -m * east, 5 + r() * 2, 8.9, levels(), null, i > 3])
    }
    street.push([-6.91 - r() * .92, -5.08, east, 6.21 + r() * .94, 9.45, 2],
      [-7.76 - r(), -14.9 + r(), east, 5.96 + r() * 1.52, 9.35, 1], [15.31, .24, PI, 9.66, 4.93, 2])
    for (let j = 0; j < 9; j++) back.push([-9 - r() * 3, -40 - j * 7, east, 4.6 + r() * 1.75, 6, 2, null, true])
  } else if (id === 'village') {
    street.push([-6.79, 1, east, 8.23, 8, 2, 'inn'], [8.46, 10.28, west, 7.52, 8.49, 2, 'farm'])
    for (const m of [-1, 1]) {
      let z = m === 1 ? 25 : 21
      for (let i = 0; i < 5; i++) {
        back.push([m * (6.61 + 2 * r()), z + 3, -m * east, 5 + 2.61 * r(), 9.15, levels(), null, z > 36])
        z += 9 + 4 * r()
      }
    }
    for (let i = 0; i < 5; i++)
      back.push([-8.97 - 1.56 * r(), -16 - 9.7 * i, east, 5.5 + 2 * r(), 9.26, levels(), null, i > 2])
    back.push([6.99, -35, west, 8.1, 9.1, 2])
  } else if (id === 'hamlet') {
    street.push([-8.42, 1.31, east, 7.73, 7.66, 1, 'farm'], [10.93, -17.18, 0, 7.72, 7.73, 2, 'bakehouse'],
      [18.82 + r() * 1.8, .29 - r() * .73, west, 5.44 + 2.1 * r(), 9.1, 1],
      [-9.9 - r() * 1.9, -13.8 + r() * .45, east, 5.27 + r() * 2.9, 7.51 + r() * 1.24, levels()],
      [9.55 + r() * 2, 13.95 + 1.58 * r(), PI, 6.97 + 1.25 * r(), 6.41, 1],
      [14.7, -34.6, 0, 11.44, 8.47, 2, null, false, 'edge'])
    // These trees share the plot seed. The row behind them comes next.
    for (let i = 0; i < 12; i++)
      orchard.push([-12 - floor(i / 4) * 4.63 + r(), -18.94 - (i % 4) * 4.72 + r(), 3.89 + 1.37 * r(), 'apple'])
    for (let j = 0; j < 6; j++)
      back.push([7.54 + 8.6 * j, 23.75 + 6 * r(), PI, 4.91 + 2.28 * r(), 8.5, 1, null, j > 3])
    for (let j = 0; j < 4; j++)
      back.push([-12 - j * 9.71, 20.61 + 7 * r(), PI, 4.81 + 2.51 * r(), 8.5, levels(), null, j > 2])
  }
  return { street, back, orchard }
}

export function helenPlan() {
  const rear = [
    ...rows(6, i => [3.51 + 5.83 * i, -16, 0, 5.76, 12, i % 3 === 2 ? 3 : 2, null, false, 'city', true]),
    ...rows(6, i => [-39 + i * 5.62, -19.2, 0, 5.5, 8, 2 + (i % 2), null, false, 'city', true]),
  ]
  const side = rows(2, i => [-40.08 + i * 4.53, -4, 0, 4.45, 8, 2, null, false, 'city', true])
  const crane = rows(10, i => [-33.64 + 4.694 * i, 14.81 + .18 * sin(i * 3.61), PI, 4.622, 8.94,
    [0,1,6,9].includes(i) ? 3 : 2, null, false, 'city', true])
  const south = [
    ...rows(5, i => [10.96, 26.9 + 6.08 * i, east, 5.93, 8, 2 + (i % 2), null, i > 1, 'city', true]),
    ...rows(5, i => [22.15, 29.48 + 5.08 * i, west, 4.91, 7.3, 3, null, i > 1, 'city', true]),
  ]
  const shops = []
  for (let i = -10; i < 10; i++) {
    const z = i * 6.83 + 3.42
    const inn = Math.abs(z - yardGate.from[1]) < .1
    // Keep the lot number stable. The inn's rear range stands behind the gate.
    const lots = [[inn ? -75 : -68.4, z, east, 6.77, 9.5, 2 + (i % 3 ? 1 : 0), null, inn || Math.abs(z) > 32, 'city']]
    if (z < -7 || z > 41) lots.push([-56, z, west, 6.76, 8.44, 2 + (i % 2 ? 1 : 0), null, Math.abs(z) > 32, 'city'])
    shops.push({i, z, inn, lots})
  }
  return { rear, side, crane, south, shops }
}

export function countryLots(id, seed) {
  let plots
  if (id === 'helen') {
    const { rear, side, crane, south, shops } = helenPlan()
    plots = [...rear, ...side, ...crane, ...south, ...shops.flatMap(q => q.lots)]
  } else {
    const {street, back} = countryPlan(id, plotRandom(seed))
    plots = [...street, ...back]
  }
  const out = []
  for (const [x,z,a,w,d,,,far] of plots) {
    if (far) continue
    const c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a))
    out.push(rectangle(id,x-c*w/2,x+c*w/2-s*d,z+s*w/2,z-s*w/2-c*d))
  }
  return out
}
