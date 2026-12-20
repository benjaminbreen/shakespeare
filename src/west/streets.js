import { frontage } from '../places/building.js'
import { occupancy } from '../places/thresholds.js'
import { divideRow } from '../world/parcels.js'
import { heightAt } from '../world/ground.js'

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
        trade: design.trade, ...design.entry })
    }
    return lot
  }
  function row(id, ...args) {
    const strips = divideRow(seed, id, ...args)
    for (const q of strips) q.lots = q.lots.map(furnish)
    for (const q of strips)
      fronts.add(q.id, q.lots, q.far && !q.close, root, sight?.(id))
  }
  return { row }
}
