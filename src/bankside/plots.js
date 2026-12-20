// Each run has a fixed frontage line, depth limit and number of tenements.
// Varying the spacing never blocks the next passage. Independent seeds keep
// changing a yard from changing the locks or stock on the next street.
import { rng } from '../motion.js'

const { PI } = Math
const N = PI,
  S = 0,
  W = -PI / 2,
  E = PI / 2
export function plots() {
  const houses = []
  function plot(seed, x, z, a, width, depth, levels, trade, rear = false) {
    houses.push({ seed, x, z, a, width, depth, levels, trade, district: 'bank', waterside: z < 20, rear })
  }
  function row(seed, a, front, left, right, depth, trades, levels = 2) {
    const r = rng(seed)
    const kinds = trades.split(' ')
    let start = left
    kinds.forEach((trade, j) => {
      const end = left + ((right - left) * (j + 1)) / kinds.length + (j === kinds.length - 1 ? 0 : r() - 0.5)
      const across = (start + end) / 2,
        set = front + (r() - 0.5) * 0.42
      const [x, z] = a === N || a === S ? [across, set] : [set, across]
      plot(seed + j, x, z, a, end - start - 0.09, depth - r() * 1.04, levels + +(r() > 0.7), trade)
      start = end
    })
  }
  // Wharves and the backs of the houses. The two inns have working
  // passage doors opening onto a lane behind the street wall.
  row(17040, N, 8, -70, -52, 10, 'fish house inn')
  plot(17060, 54, 8.1, N, 8, 9, 2, 'fish')
  plot(17061, 63, 8, N, 8, 10, 3, 'inn', true)
  row(17080, N, 26, 28, 44, 10, 'house weaver')
  row(17100, W, 51, 47, 65, 7, 'weaver house potter')
  row(17120, E, 69.5, 53, 65, 9, 'house inn')
  row(17140, W, 51, 28, 43, 7, 'house house')
  row(17160, S, 9.4, 115, 141, 7.1, 'fish house cloth inn', 3)
  // Merchant plots along the bridge approach, parish church on the west.
  row(17180, E, 145, 22, 34, 8, 'bakehouse grocer', 3)
  plot(17200, 145, 71, E, 10, 11, 3, 'inn', true)
  row(17220, E, 145, 76.3, 92, 11, 'house potter', 3)
  row(17240, E, 145, 99, 120, 12, 'inn cloth house')
  row(17260, W, 158, 16, 39, 10, 'fish bakehouse mercer', 3)
  row(17280, W, 158, 43, 63, 11, 'grocer potter house')
  row(17300, W, 158, 81, 109, 12, 'inn house cloth weaver', 3)
  row(17320, S, 9.4, 162, 187, 7.1, 'house fish house')
  // The lots become less dense as we leave the road to the bridge.
  row(17340, N, 70, 108, 128, 11, 'bakehouse weaver house')
  row(17360, W, 79, 77, 91, 11, 'house potter')
  row(17380, W, 79, 101, 115, 9, 'house house')
  row(17400, E, 69, 79, 92, 10, 'inn house')
  row(17420, S, 63, 20, 40, 10, 'house weaver inn')
  row(17440, N, 80, -42, -23, 9, 'inn house house')
  return houses
}
