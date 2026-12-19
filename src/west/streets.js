import * as T from 'three'
import { Frame, stocks } from '../places/craft.js'
import { building, frontage } from '../places/building.js'
import { occupancy } from '../places/thresholds.js'
import { sign } from '../places/effects.js'
import { rng } from '../motion.js'
import { heightAt } from '../world/ground.js'

// A strip keeps its coarse silhouette and collision data for the whole
// walk. Replace only its render group. No simulation state lives here.
export function streets({ root, block, land, plots, seed, chimneys, register }) {
  const strips = []
  function draw(strip, near) {
    const group = new T.Group()
    group.name = strip.id + (near ? ' · trade' : ' · roofs')
    const b = new Frame(group)
    for (const { x, y: ground, z, a, device, design, footing } of strip.lots) {
      b.local(x, ground, z, a, () => {
        const { chimney } = building(b, { ...design, entry: near && design.entry, quality: near ? 'near' : 'far' })
        // On a hill the sill is level with the door. Stone fills the fall beneath it.
        if (footing > 0.03)
          b.box(0, -footing / 2 - 0.1, -design.depth / 2, design.width + 0.08, footing + 0.2, design.depth + 0.08, 0x8a8073, null, 'stone')
        if (near && device != null) sign(b, -design.width * 0.3, device)
        if (!near && chimney && device != null) {
          const [u, y, v] = chimney
          chimneys.push([x + Math.cos(a) * u + Math.sin(a) * v, ground + y, z - Math.sin(a) * u + Math.cos(a) * v])
        }
      })
    }
    b.complete({}, near)
    root.add(group)
    return group
  }
  const shared = new Set(Object.values(stocks()))
  function drop(group) {
    group.removeFromParent()
    const own = new Set()
    group.traverse((o) => {
      if (o.geometry) own.add(o.geometry)
      if (o.material && !shared.has(o.material)) {
        own.add(o.material)
        if (o.material.map && !o.material.map.userData.persistent) own.add(o.material.map)
      }
    })
    for (const m of own) m.dispose()
  }
  // Collinear lots with fixed endpoints. Changing a roof or a trade has
  // no effect on the plot or the random sequence of a neighbour. A far row
  // stands behind the walk: it has no doors on it, takes no ground and is
  // drawn as roofs alone. `close` lists lots of a far row that the walk
  // does pass, whose strips are drawn in full when Will is near.
  function row(id, x, z, a, length, n, levels = 3, depth = 7.6, far = false, close = []) {
    let hash = seed
    for (const c of id) hash = (Math.imul(31, hash) + c.charCodeAt(0)) | 0
    const r = rng(hash),
      span = Array.from({ length: n }, () => 0.84 + r() * 0.32)
    const k = length / span.reduce((a, b) => a + b, 0)
    let u = -length / 2,
      strip
    const s = Math.sin(a),
      c = Math.cos(a)
    for (let i = 0; i < n; i++) {
      if (i % 4 === 0) {
        strip = { id: id + '.' + i, lots: [], far }
        strips.push(strip)
      }
      if (close.includes(i)) strip.close = true
      const key = (hash + Math.imul(156607, i + 1)) | 0
      const detail = rng(key)
      const w = span[i] * k - 0.06,
        d = depth * (0.91 + 0.18 * detail()),
        h = levels + (detail() < 0.37 ? 1 : 0)
      const v = 0.29 * detail()
      const X = x + c * (u + w / 2) + s * v,
        Z = z - s * (u + w / 2) + c * v
      u += w + 0.06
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
      if (!far || close.includes(i)) {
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
      strip.lots.push({
        x: X,
        y,
        z: Z,
        a,
        device: design.trade === 'stationer' && (i % 2 || device != null) ? 0 : device,
        design,
        footing: y - low,
      })
      plots.push([fx, fz, w, d, h])
      if (design.entry) {
        land.plot(fx, fz, w, d, a)
        register({ x: X, z: Z, y, a, width: w, depth: d, seed: key, district: 'city',
          trade: design.trade, ...design.entry })
      }
    }
  }
  function finish() {
    for (const strip of strips) strip.proxy = draw(strip, false)
  }
  let loads = 0,
    releases = 0,
    peak = 0
  // `sight` may give how far off a strip's roofs are drawn, for a walk
  // that is also seen from a long way off.
  function update(p, instant = false, sight = null) {
    const pending = []
    for (const strip of strips) {
      const d = Math.min(...strip.lots.map((l) => Math.hypot(l.x - p.x, l.z - p.z)))
      strip.dist = d
      if (strip.detail && d > 71) {
        drop(strip.detail)
        strip.detail = null
        releases++
      }
      strip.proxy.visible = !strip.detail && d < (sight ? sight(strip) : 148)
      if ((!strip.far || strip.close) && !strip.detail && d < 49) pending.push(strip)
    }
    for (const strip of pending.sort((a, b) => a.dist - b.dist)) {
      const start = performance.now()
      strip.detail = draw(strip, true)
      strip.proxy.visible = false
      peak = Math.max(peak, performance.now() - start)
      loads++
      if (!instant) break
    }
  }
  function stats() {
    return {
      loads,
      releases,
      peak,
      active: strips.filter((s) => s.detail).map((s) => s.id),
      total: strips.length,
    }
  }
  return { row, update, finish, stats }
}
