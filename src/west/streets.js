import { frontage } from '../places/building.js'
import { occupancy } from '../places/thresholds.js'
import { divideRow, streetOf } from '../world/parcels.js'
import { shopAt } from '../london/callings.js'
import { heightAt } from '../world/ground.js'
import { quarter } from '../london/plots.js'

export function streets({ root, land, plots, seed, chimneys, register, fronts, sight }) {
  function furnish({ id, i, previousId, key, detail, X, Z, a, s, c, w, d, h, far, accessible }) {
    const design = {
      seed: key,
      district: 'city',
      width: w,
      depth: d,
      levels: h,
      trade: ['weaver', 'mercer', 'bakehouse', ''][Math.floor(detail() * 4)],
    }
    if (id === 'yard.books' || id === 'yard.corner') design.trade = 'stationer'
    const device = !far && detail() < 0.45 ? 2 + Math.floor(6 * detail()) : null
    const fx = X - (s * d) / 2,
      fz = Z - (c * d) / 2
    // Each house stands at the height of the street before its door.
    // footing is how far the ground falls away under the rest of it.
    if (accessible) {
      design.trade = occupancy(design, device)
      if (device == null && detail() < 0.38) {
        const neighbours = { weaver: 'potter', mercer: 'cloth', bakehouse: 'grocer' }
        design.trade = neighbours[design.trade] || design.trade
      }
      // Private houses, inns and bookshops stay as they were drawn. What
      // another shop sells goes by its street, as in the surveyed City.
      if (!['house', 'inn', 'stationer'].includes(design.trade)) {
        const shop = shopAt(streetOf(id), X, Z, 'city', key)
        design.trade = shop.trade
        design.name = shop.name
      }
      design.entry = frontage(design)
    }
    const y = heightAt(X + c * (design.entry?.doorX || 0), Z - s * (design.entry?.doorX || 0))
    let low = y
    for (const [du, dv] of [[-w / 2, 0], [w / 2, 0], [-w / 2, -d], [w / 2, -d]])
      low = Math.min(low, heightAt(X + c * du + s * dv, Z - s * du + c * dv))
    const board = design.trade === 'stationer' && (i % 2 || device != null) ? 0 : device
    const stack = design.entry?.architecture.chimney
    if (board != null && stack && chimneys) {
      const [u, v, t] = stack
      chimneys.push([X + c*u + s*t, y + v, Z - s*u + c*t])
    }
    const lot = {
      x: X,
      y,
      z: Z,
      a,
      device: board,
      design,
      footing: y - low,
    }
    plots.push([fx, fz, w, d, h])
    if (design.entry) {
      land.plot(fx, fz, w, d, a)
      register({ previousId, x: X, z: Z, y, a, width: w, depth: d, seed: key, district: 'city',
        trade: design.trade, name: design.name, ...design.entry })
    }
    return lot
  }
  // A far row was the backdrop behind these streets when they were all of
  // London there was. The survey (london/plots.js) has since built the
  // ground round them with houses, streets and markets of its own. A
  // backdrop house left standing there is a pale shell inside a surveyed
  // house, or alone in Leadenhall market. So a far house stands only on
  // the hand-built ground (the same bounds as yards.js), and there only
  // where the survey has put nothing.
  const survey = quarter('city')
  const heart = (x, z) => x < 41 && z > -260 && z < 157 && !(x < -116 && z > 32)
  const stands = ({ X, Z, s, c, w, d, far }) => {
    if (!far) return true
    const fx = X - (s * d) / 2, fz = Z - (c * d) / 2
    return heart(fx, fz) && !survey.obstruction(fx, fz, Math.min(w, d) / 2 - 0.3)
  }
  function row(id, ...args) {
    const strips = divideRow(seed, id, ...args)
    for (const q of strips) q.lots = q.lots.filter(stands).map(furnish)
    for (const q of strips)
      fronts.add(q.id, q.lots, q.far && !q.close, root, sight?.(id))
  }
  return { row }
}
