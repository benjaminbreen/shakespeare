import * as T from 'three'
import { Frame, stocks } from '../places/craft.js'
import { Skyline, skylineMaterial } from './skyline.js'
import { building, frontage } from '../places/building.js'
import { occupancy } from '../places/thresholds.js'
import { sign } from '../places/effects.js'
import { rng } from '../motion.js'
import { heightAt } from '../world/ground.js'

// A strip keeps its coarse silhouette and collision data for the whole
// walk. Replace only its render group. No simulation state lives here.
export function streets({ root, block, land, plots, seed, chimneys, register }) {
  const strips = []
  // Reuse each painted sign while it hangs anywhere along this walk.
  const signs = new Map()
  const skyline = skylineMaterial()
  function begin(strip, near) {
    const group = new T.Group()
    group.name = strip.id + (near ? ' · trade' : ' · roofs')
    group.visible = false
    root.add(group)
    return near ? new Frame(group) : new Skyline(group)
  }
  function draw(b, { x, y: ground, z, a, device, design, footing }, near) {
    b.local(x, ground, z, a, () => {
      const { chimney } = building(b, { ...design, entry: near && design.entry, quality: near ? 'near' : 'far' })
      // On a hill the sill is level with the door. Stone fills the fall beneath it.
      if (footing > 0.03)
        b.box(0, -footing / 2 - 0.1, -design.depth / 2, design.width + 0.08, footing + 0.2, design.depth + 0.08, 0x8a8073, null, 'stone')
      if (device == null) return
      if (near) {
        const skin = 'device' + device
        const cached = signs.get(device)
        if (cached) b.material(skin, cached.paint)
        sign(b, -design.width * 0.3, device)
        if (cached) cached.count++
        else signs.set(device, { paint: b.accents[skin], count: 1 })
      } else if (chimney) {
        const [u, y, v] = chimney
        chimneys.push([x + Math.cos(a) * u + Math.sin(a) * v, ground + y, z - Math.sin(a) * u + Math.cos(a) * v])
      }
    })
  }
  const shared = new Set(Object.values(stocks()))
  function drop(group) {
    group.removeFromParent()
    const own = new Set()
    group.traverse((o) => {
      if (o.geometry) own.add(o.geometry)
      if (o.userData.sign) {
        const { device } = o.userData.sign
        if (--signs.get(device).count) return
        signs.delete(device)
      }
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
  // A depth in metres varies by 9% either way. In a confined yard give
  // the two limits instead, optionally per plot where the boundary turns.
  // Keep the same random draw so shopfronts, trades and addresses stay put.
  function row(id, x, z, a, length, n, levels = 3, depth = 7.6, far = false, { close = [], endTrim = 0, omit = [] } = {}) {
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
      const limit = typeof depth === 'function' ? depth(i) : depth
      // Trim a party wall where two rows meet without shifting any of
      // the plot centres. Saved door and household IDs use those centres.
      const pitch = span[i] * k
      const w = pitch - 0.06 - (i === 0 || i === n - 1 ? endTrim : 0),
        d = Array.isArray(limit) ? limit[0] + (limit[1] - limit[0]) * detail() : limit * (0.91 + 0.18 * detail()),
        h = levels + (detail() < 0.37 ? 1 : 0)
      const v = 0.29 * detail()
      const middle = u + (pitch - 0.06) / 2
      const X = x + c * middle + s * v,
        Z = z - s * middle + c * v
      u += pitch
      // Leave a passage without renumbering the rest of a saved street.
      if (omit.includes(i)) continue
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
  function* prepare() {
    for (const strip of strips) {
      if (strip.proxy) continue
      const b = begin(strip, false)
      for (const lot of strip.lots) draw(b, lot, false)
      b.complete({ skyline }, false)
      strip.proxy = b.g
      strip.proxy.visible = true
      yield
    }
  }
  function finish() {
    for (const _ of prepare()) { /* synchronous start */ }
  }
  let loads = 0,
    releases = 0,
    peak = 0
  // Normally add one lot per tick and present a whole strip at once.
  // The group stays attached but hidden while the remaining shops are
  // being made, so pruning other streets cannot lose its item labels.
  function advance(strip, instant) {
    const start = performance.now()
    const b = strip.build ??= begin(strip, true)
    do {
      draw(b, strip.lots[strip.next++], true)
    } while (instant && strip.next < strip.lots.length)
    if (strip.next === strip.lots.length) {
      b.complete()
      strip.build = null
      strip.detail = b.g
      strip.detail.visible = strip.dist < 40
      if (strip.detail.visible) strip.proxy.visible = false
      loads++
    }
    peak = Math.max(peak, performance.now() - start)
  }
  // `sight` may give how far off a strip's roofs are drawn, for a walk
  // that is also seen from a long way off.
  function update(p, instant = false, sight = null) {
    let nearest = null
    for (const strip of strips) {
      let distance = Infinity
      for (const l of strip.lots)
        distance = Math.min(distance, (l.x - p.x) ** 2 + (l.z - p.z) ** 2)
      const d = strip.dist = Math.sqrt(distance)
      if (strip.detail && d > 71) {
        drop(strip.detail)
        strip.detail = null
        releases++
      }
      if (strip.build && d > 53) {
        drop(strip.build.g)
        strip.build = null
      }
      // Keep the geometry warm around a turn, but do not render the
      // whole eviction margin at full detail behind a moving player.
      // Start making stock at 49 m, before it enters view at 40 m.
      // A second radius avoids a visible swap on each step back and forth.
      if (strip.detail) strip.detail.visible = d < (strip.detail.visible ? 46 : 40)
      strip.proxy.visible = !strip.detail?.visible && d < (sight ? sight(strip) : 148)
      if ((strip.far && !strip.close) || strip.detail || d >= 49) continue
      if (!strip.build) strip.next = 0
      if (instant) advance(strip, true)
      else if (!nearest || d < nearest.dist) nearest = strip
    }
    if (nearest) advance(nearest, nearest.dist < 15)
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
  return { row, update, prepare, finish, stats }
}
