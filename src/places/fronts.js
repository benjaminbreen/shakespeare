// Permanent plot records own the address, collision and climb routes.
// Only the render batches move in and out of memory. The same scheduler
// serves rows of shops, individual houses and the two shores.
import { Group } from 'three'
import { plotPoint, spatialCells } from '../world/cells.js'
import { prune } from '../things/labels.js'
import { Frame, stocks } from './craft.js'
import { building } from './building.js'
import { sign, signwriter } from './signs.js'
import { Skyline, skylineMaterial } from '../west/skyline.js'
import { castAsOne } from '../world/chunks.js'
import { later, opening } from '../game/slices.js'
import { vantage } from '../world/vantage.js'

export function frontages(root, district, horizon = 148) {
  const cells = spatialCells(), query = cells.viewer()
  const live = new Set(), choose = signwriter()
  const shared = new Set(Object.values(stocks()))
  let skyline
  let houses = 0, total = 0, loads = 0, releases = 0, peak = 0
  let visits = 0, frame = 0, u = Infinity, v = 0, wasAerial = false, moreAerial = false
  const longViews = [], pending = []

  // Which flanks of a house stand clear of its neighbours: [left, right]
  // as seen from inside looking out at the street. A clear flank, at a
  // corner or beside a yard, is framed and glazed like a front. A caller
  // that knows more (walls, churches) may set design.open itself.
  const footprints = new Map()
  const bin = (x, z) => Math.floor(x / 16) * 4096 + Math.floor(z / 16)
  function stands(x, z, self) {
    for (let i = -16; i <= 16; i += 16)
      for (let j = -16; j <= 16; j += 16)
        for (const q of footprints.get(bin(x + i, z + j)) || []) {
          if (q === self) continue
          const u = (x - q.x) * q.c - (z - q.z) * q.s, v = (x - q.x) * q.s + (z - q.z) * q.c
          if (Math.abs(u) < q.w / 2 && v < 0 && v > -q.d) return true
        }
    return false
  }
  function exposure(lot) {
    const q = lot.print
    return [-1, 1].map(side => [-1.5, -q.d / 2].every(v => {
      const u = side * (q.w / 2 + 0.75)
      return !stands(q.x + q.c * u + q.s * v, q.z - q.s * u + q.c * v, q)
    }))
  }

  // Group a few houses per draw. The long side of a block can span
  // several cells, so index the batch at every occupied doorway.
  function add(id, lots, far = false, parent = root, sight = null) {
    if (!lots.length) return
    for (const lot of lots) record(lot)
    // Keep both sides of a changing sightline ready. Approaching land
    // by boat can reveal the entire hillside in the same frame.
    const range = Math.max(horizon, sight?.range || 0)
    const row = { id, lots, far, parent, sight, range }
    if (range > horizon) longViews.push(row)
    for (const { x, z } of lots) {
      const tile = cells.at(...plotPoint(district, x, z))
      if (tile.items.at(-1) !== row) tile.items.push(row)
    }
    total++
  }

  // Isolated plots use short runs inside one cell. Keep scenery behind
  // the street separate, since those houses have no detailed model.
  function record(lot) {
    if (lot.print) return
    // Corner posts reach past the edge of a house and over the next one's, and side
    // walls share a line. The next house is often in another batch. A few
    // millimetres out of line, the two do not flicker (world/flush.js). Houses
    // recorded in turn differ the most.
    lot.stand = (++houses * 0.7548777) % 1
    lot.aside = (houses * 0.5698403) % 1 - 0.5
    // `device` says that a board hangs here. What it shows goes by where the
    // house stands (signs.js).
    if (lot.device != null) lot.board = choose(lot.x, lot.z, lot.design.trade, lot.design.seed)
    const q = lot.print = { x: lot.x, z: lot.z, s: Math.sin(lot.a || 0), c: Math.cos(lot.a || 0), w: lot.design.width, d: lot.design.depth }
    const k = bin(q.x - q.s * q.d / 2, q.z - q.c * q.d / 2)
    if (!footprints.has(k)) footprints.set(k, [])
    footprints.get(k).push(q)
  }
  function plot(lot, far = false, sight = null) {
    record(lot)
    const tile = cells.at(...plotPoint(district, lot.x, lot.z))
    const key = (far ? 'distant' : 'street') + (sight ? '.long' : '')
    if (!tile[key] || tile[key].length === 4) {
      tile[key] = [lot]
      add(key + '.' + tile.i + '.' + tile.j + '.' + total, tile[key], far, root, sight)
    } else tile[key].push(lot)
  }

  function begin(row, near) {
    const group = new Group()
    group.name = row.id + (near ? ' · trade' : ' · roofs')
    group.visible = false
    // The far shadow and the stored light (world/radiance.js) read the
    // plain houses for every row, whichever of the two is being shown.
    group.userData.massing = near ? 'fine' : 'plain'
    row.parent.add(group)
    return near ? new Frame(group) : new Skyline(group)
  }
  function draw(b, lot, near) {
    const { x, y = 0, z, a, device, board, design, footing, signX } = lot
    if (lot.print) design.open ??= exposure(lot)
    const s = Math.sin(a || 0), c = Math.cos(a || 0)
    const out = near ? 0.0008 + 0.004 * lot.stand : 0.003 + 0.015 * lot.stand
    const by = (near ? 0.005 : 0.018) * lot.aside
    b.local(x + s * out + c * by, y, z + c * out - s * by, a, () => {
      building(b, { ...design, entry: near && design.entry, shopFront: design.entry ? design.entry.shop : design.shopFront, quality: near ? 'near' : 'far' })
      if (footing > 0.03)
        b.box(0, -footing / 2 - 0.1, -design.depth / 2, design.width + 0.08, footing + 0.2, design.depth + 0.08, 0x8a8073, null, 'stone')
      if (!near || device == null) return
      sign(b, signX ?? -design.width * 0.3, board)
    })
  }
  function drop(group) {
    group.removeFromParent()
    const own = new Set()
    group.traverse(o => {
      if (o.geometry) own.add(o.geometry)
      if (o.material && !shared.has(o.material) && !o.material.userData.persistent) {
        own.add(o.material)
        if (o.material.map && !o.material.map.userData.persistent) own.add(o.material.map)
      }
    })
    for (const m of own) m.dispose()
  }

  function proxy(row) {
    const b = begin(row, false)
    for (const lot of row.lots) draw(b, lot, false)
    if (!skyline) {
      skyline = skylineMaterial()
      shared.add(skyline)
    }
    b.complete({ skyline }, false)
    row.proxy = b.g
    live.add(row)
  }
  // Assemble off screen, and reveal the whole batch in one frame.
  function advance(row, instant) {
    const start = performance.now()
    const b = row.build ??= begin(row, true)
    do {
      draw(b, row.lots[row.next++], true)
    } while (instant && row.next < row.lots.length)
    if (row.next === row.lots.length) {
      b.complete()
      // One caster for the row in place of one for each material.
      castAsOne(b.g)
      row.build = null
      row.detail = b.g
      row.detail.visible = row.dist < 40
      if (row.detail.visible) row.proxy.visible = false
      loads++
    }
    peak = Math.max(peak, performance.now() - start)
  }

  // On a gate approach, build the visible roofs one batch at a time
  // while the district is hidden. This work can yield to the game.
  function* prepare({ x, z }) {
    for (const tile of query(...plotPoint(district, x, z), horizon + 40)) {
      for (const row of tile.items) {
        if (row.proxy) continue
        proxy(row)
        yield
      }
    }
  }
  // What an arrival builds at once (`scan` with `instant`), a house at a
  // time, for a game still opening. The update that follows finds it built.
  // With `yaw`, the way Will faces, only the houses in front of him and near
  // enough to be shown in full are done now. The others stay plain until the
  // street is shown (`row.waits`).
  function* finishRow(row) {
    row.waits = false
    row.next = 0
    while (!row.detail && row.proxy) {
      advance(row, false)
      yield
    }
  }
  function* arrive({ x, z, yaw }) {
    const u = Math.sin(yaw), v = -Math.cos(yaw)
    const rows = new Set(longViews)
    for (const tile of query(...plotPoint(district, x, z), horizon + 24))
      for (const row of tile.items) rows.add(row)
    for (const row of rows) {
      let d2 = Infinity, seen = yaw === undefined
      for (const l of row.lots) {
        d2 = Math.min(d2, (l.x-x)**2 + (l.z-z)**2)
        // The camera stands some way behind him, and a house has some width.
        seen ||= (l.x-x)*u + (l.z-z)*v > -9
      }
      const d = Math.sqrt(d2)
      if (d > row.range + 12) continue
      if (!row.proxy) {
        proxy(row)
        yield
      }
      if (row.far || row.detail || d >= 49) continue
      row.dist = d
      if (yaw !== undefined && opening() && (!seen || d >= 40)) {
        row.waits = true
        later(() => finishRow(row))
      } else yield* finishRow(row)
    }
  }
  function scan(x, z, instant) {
    frame++
    pending.length = 0
    const aerial = vantage.flight && !instant
    const reach = aerial ? Math.max(horizon, 235) : horizon
    const tiles = query(...plotPoint(district, x, z), reach + 24)
    visits = tiles.length
    const deferred = []
    function consider(row) {
      if (row.check === frame) return
      row.check = frame
      let d2 = Infinity
      for (const l of row.lots) d2 = Math.min(d2, (l.x-x)**2 + (l.z-z)**2)
      const d = row.dist = Math.sqrt(d2)
      const span = aerial ? Math.max(row.range, 235) : row.range
      if (d > span + (row.proxy ? 24 : 12)) return
      row.inRange = frame
      const sight = aerial ? span : (row.sight?.from(x, z) ?? horizon)
      if (!row.proxy) {
        if (aerial) {
          deferred.push(row)
          return
        }
        proxy(row)
      }
      if (row.detail) row.detail.visible = d < (row.detail.visible ? 46 : 40)
      row.proxy.visible = !row.detail?.visible && d < sight
      if (aerial || row.far || row.detail || row.waits || d >= 49) return
      if (!row.build) row.next = 0
      if (instant || d < 12) advance(row, true)
      else pending.push(row)
    }
    for (const tile of tiles) for (const row of tile.items) consider(row)
    // The few visible from across the water have a longer sightline.
    for (const row of longViews) consider(row)
    let more = false
    if (deferred.length) {
      deferred.sort((a, b) => a.dist - b.dist)
      const limit = Math.min(60, deferred.length)
      for (let i = 0; i < limit; i++) {
        const row = deferred[i]
        proxy(row)
        row.proxy.visible = row.dist < Math.max(row.range, 235)
      }
      more = deferred.length > limit
    }
    pending.sort((a,b) => b.dist - a.dist)
    evict()
    return more
  }
  function evict() {
    let dropped = false
    // In flight the streets at the far end are built before Will is there.
    const far = vantage.flight ? 235 : 0
    // Keep a warm band behind the player. Never depend on another visit
    // to the cell to retire a partial build, e.g. after fast travel.
    for (const row of live) {
      const d = row.inRange === frame ? row.dist : Infinity
      if (row.detail && d > (far || 71)) {
        drop(row.detail)
        row.detail = null
        releases++
        dropped = true
      }
      if (row.build && d > (far || 53)) {
        drop(row.build.g)
        row.build = null
        dropped = true
      }
      if (row.inRange !== frame) {
        drop(row.proxy)
        row.proxy = null
        live.delete(row)
      }
    }
    if (!live.size && skyline) {
      skyline.dispose()
      shared.delete(skyline)
      skyline = null
    }
    if (dropped) prune()
  }
  function sleep() {
    frame++
    visits = 0
    u = Infinity
    pending.length = 0
    evict()
  }
  function update({ x, z }, instant = false) {
    // Re-evaluate distances once per metre. Spend at most one house
    // per frame on the sorted queue while the player stands still.
    const aerial = vantage.flight && !instant
    if (instant || !frame || moreAerial || aerial !== wasAerial || (x-u)**2 + (z-v)**2 >= 1) {
      u = x
      v = z
      wasAerial = aerial
      moreAerial = scan(x, z, instant)
    }
    if (pending.length) {
      const row = pending.at(-1)
      advance(row, false)
      if (row.detail) pending.pop()
    }
  }
  function stats() {
    return {
      loads, releases, peak, total, shells: live.size, cells: cells.count, visits,
      active: [...live].filter(row => row.detail).map(row => row.id),
    }
  }
  return { add, plot, prepare, arrive, update, sleep, stats }
}
