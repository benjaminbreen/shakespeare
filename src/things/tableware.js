// The room owns untouched objects. The save owns only the handful that
// have moved. A dropped object may now be in a different house or town.
import * as T from 'three'
import { save } from '../world/save.js'
import { hold, reachable } from '../play/propModels.js'
import { streetSound } from '../sound.js'
import { collection, vacate, tipTable, edge } from './ware-batch.js'
import { showPiece, hidePiece, spillAt, splashFrame } from './ware-model.js'
import { foods, wares } from './catalogue.js'
import { watch } from './labels.js'
export { setTable, setItem } from './ware-batch.js'
export { firewood } from './ware-model.js'

const { sin, cos, abs, hypot, min, max, PI } = Math
const titles = {
  candle: 'candlestick',
  cup: 'cup',
  jug: 'wine jug',
  bowl: 'bowl',
  goblet: 'goblet',
  log: 'burning log',
  die: 'die',
  apple: 'apple',
  bread: 'loaf',
}
const record = save.section('tableware')
const alight = new Set(),
  loose = new Map(),
  tipped = new Map(),
  active = new Set()
const catalogue = { candle: wares.candle, goblet: wares.plate, apple: foods.apples }
watch(() => {
  const rows = []
  for (const p of loose.values())
    if (p.mesh?.parent) {
      const { x, y, z, r } = p
      rows.push({ x, y, z, r, tall: depth(p), thing: catalogue[p.kind] || foods[p.kind] })
    }
  return rows
})
const point = new T.Vector3(),
  grip = new T.Vector3(),
  origin = new T.Vector3()
let carried,
  action,
  time = 0,
  lifted = 0,
  changed = false
const nearby = (p, f, d) => abs(p.x - f.x) < d && abs(p.z - f.z) < d
const sound = (p, n) => streetSound(n || (p.kind === 'log' ? 'wood' : 'cup'), 0.85, 0, p)
const depth = (p) => (abs(cos(p.angle)) * p.h) / 2 + abs(sin(p.angle)) * p.r
const speed = (G) => hypot(G.walker?.vx || 0, G.walker?.vz || 0)
function remember() {
  if (!changed || record.newer()) return
  const items = []
  for (const p of loose.values()) {
    const { mesh, fire, ...state } = p
    items.push(state)
  }
  if (record.write({ items, boards: [...tipped] })) changed = false
}
const saved = record.read()
for (const p of saved?.items || []) {
  loose.set(p.origin + '|' + p.id, p)
  if (p.lit) alight.add(p)
  if (p.held) carried = p
}
for (const [key, sign] of saved?.boards || []) tipped.set(key, sign)

// The district root and room batches change only at a crossing or when
// the street streams a building. Reuse this floor index between changes.
let view
function floor(G) {
  const all = collection(G.place.root)
  const layer = G.place.entries?.upper?.id || ''
  const seed = G.place.id === 'bank' ? 0 : (G.district?.seed ?? G.seed ?? 0)
  if (view?.all === all && view.layer === layer && view.seed === seed) return view
  const items = new Map(),
    tables = [],
    pieces = []
  const layout = G.place.id + '-' + seed
  for (const f of all.values())
    if (f.layer === layer) {
      f.key = layout + '|' + f.id
      items.set(f.id, f)
      if (f.kind === 'table') {
        tables.push(f)
        if (!f.down && tipped.has(f.key)) tipTable(f, tipped.get(f.key), true)
      } else if (loose.has(f.key)) vacate(f)
    }
  view = { all, items, tables, pieces, layer, seed, layout }
  for (const p of loose.values()) {
    if (p.held || onFloor(p, view)) pieces.push(p)
    else if (p.mesh) hidePiece(p)
  }
  return view
}
function onFloor(p, here) {
  return p.place === here.layout && p.layer === here.layer
}
function contents(G) {
  return floor(G).items
}

function detach(G, f) {
  if (f.place) return f
  if (loose.has(f.key)) return loose.get(f.key)
  vacate(f)
  const { id, kind, x, y, z, r, h, yaw, lit, color } = f
  const p = {
    id,
    kind,
    x,
    y: y + (kind === 'log' ? 0 : h / 2),
    z,
    r,
    h,
    color,
    lit,
    yaw,
    place: floor(G).layout,
    origin: floor(G).layout,
    layer: f.layer,
    held: false,
    vx: 0,
    vy: 0,
    vz: 0,
    angle: 0,
    spin: 0,
    flying: false,
  }
  loose.set(f.key, p)
  if (p.lit) alight.add(p)
  floor(G).pieces.push(p)
  return p
}

function take(G, f) {
  if (carried || G.props?.held || G.thief?.busy) return false
  const p = (carried = detach(G, f))
  p.held = true
  p.flying = false
  p.vx = p.vy = p.vz = p.spin = 0
  origin.set(p.x, p.y, p.z)
  lifted = 0.24
  sound(p)
  changed = true
  return true
}

function launch(p, x, y, z, spin) {
  p.vx = x
  p.vy = y
  p.vz = z
  p.spin = spin
  p.flying = true
  p.held = false
  p.thrown = false
  changed = true
}

function release(G, throwing) {
  if (!carried) return false
  const p = carried
  const pitch = G.pitch || 0
  const u = throwing ? 6.25 * cos(pitch) : 0.21
  const x = sin(G.yaw),
    z = -cos(G.yaw)
  // Don't release beyond a thin wall just because the palm crossed it.
  if (G.place.roomAt(G.p.x, G.p.z) !== G.place.roomAt(p.x, p.z)) {
    p.x = G.p.x
    p.z = G.p.z
  }
  launch(p, x * u, throwing ? 2.45 - 5 * sin(pitch) : -0.21, z * u, throwing ? 8.2 : 0)
  p.thrown = throwing
  if (throwing) sound(p, 'hurl')
  carried = action = null
  return true
}

function pose(G, dt) {
  const p = carried
  const here = floor(G)
  if (!onFloor(p, here)) {
    p.place = here.layout
    p.layer = here.layer
    changed = true
  }
  const log = p.kind === 'log'
  const limb = G.will?.limbs?.find((l) => l.d === -1)
  let raise = 0,
    reach = 0,
    side = 0
  if (action) {
    time += dt
    if (log) {
      // Draw back off the right shoulder and sweep across the chest.
      const arc = min(1, max(0, (time - 0.09) / 0.36))
      const fade = min(1, time / 0.11, (0.64 - time) / 0.19)
      side = -cos(PI * arc) * max(0, fade)
      raise = max(0, fade) * 0.21
      reach = sin(PI * arc)
    } else {
      raise = 0.25 * sin(min(1, time / 0.25) * PI)
      reach = -0.54 * sin(min(time / 0.145, 1) * PI) + min(1, max(0, (time - 0.09) / 0.14))
    }
  }
  const forward = 0.392 + 0.231 * reach
  point.set(-0.279 + 0.245 * side, 0.137 + raise, forward)
  lifted = max(0, lifted - dt)
  const t = 1 - lifted / 0.24,
    weight = t * t * (3 - 2 * t)
  if (limb) {
    reachable(limb, point)
    hold(limb, point, weight)
    limb.grasp?.((p.kind === 'bowl' ? 0.44 : 1.03) * weight, 1 - weight)
    G.will.spine.localToWorld(point)
  } else point.set(G.p.x + forward * sin(G.yaw), G.p.y + 1.14 + raise, G.p.z - forward * cos(G.yaw))
  grip.copy(point)
  p.yaw = (G.will?.root?.rotation.y ?? PI - G.yaw) + 0.98 * side
  p.angle = log ? 0.52 + 0.98 * reach : 0.34 * reach
  const offset = log ? 0.165 : p.kind === 'candle' ? p.h / 2 - 0.106 : p.kind === 'bowl' ? p.h / 2 : 0
  point.x += offset * sin(p.angle) * sin(p.yaw)
  point.z += offset * sin(p.angle) * cos(p.yaw)
  point.y += offset * cos(p.angle)
  if (p.kind === 'jug') {
    // Seat the handle in the fingers with the pot hanging below it.
    const grip = p.h * 0.425
    point.x -= grip * cos(p.yaw)
    point.y -= p.h * 0.159
    point.z += grip * sin(p.yaw)
  }
  if (lifted) point.lerp(origin, 1 - weight)
  p.x = point.x
  p.y = point.y
  p.z = point.z
  if (action && log && time >= 0.257 && !action.struck) {
    action.struck = true
    tableware.onStrike?.({ start: grip.clone(), tip: wick(p), kind: p.kind })
  }
  if (action && !log && time >= 0.226) release(G, true)
  if (action && log && time >= 0.64) action = null
}

function wick(p) {
  const r = p.h * 0.5
  return new T.Vector3(
    p.x + r * sin(p.angle) * sin(p.yaw),
    p.y + r * cos(p.angle),
    p.z + r * sin(p.angle) * cos(p.yaw),
  )
}

function support(G, p) {
  let y = G.place.groundAt(p.x, p.z)
  for (const f of floor(G).tables) {
    if (!nearby(f, p, 3) || f.down) continue
    const h = f.y + f.h
    if (h > y && h <= p.y + 0.03 && edge(f, p) < 0) y = h
  }
  return y
}

function impact(p) {
  if (p.kind === 'jug' && !p.empty) {
    p.empty = true
    spillAt(p)
    tableware.onSpill?.({ x: p.x, y: p.y, z: p.z, kind: p.kind })
  }
}

// A thrown vessel can knock a second one over. Test just the projectile
// while it is fast, never the whole table against itself.
function knock(G, p) {
  const hit = (f) => {
    if (f.id === p.id || f.kind === 'table' || f.kind === 'log' || f.flying || !nearby(p, f, 0.66)) return false
    const d = p.y - (f.place ? f.y : f.y + f.h * 0.5)
    if (abs(d) > depth(p) + f.h * 0.5 || hypot(p.x - f.x, p.z - f.z) > (p.r + f.r) * 0.86) return false
    const q = detach(G, f)
    launch(q, p.vx * 0.57, max(1.1, p.vy * 0.27), p.vz * 0.57, 6)
    p.vx *= -0.18
    p.vz *= -0.18
    p.thrown = false
    impact(p)
    sound(p)
    return true
  }
  for (const f of floor(G).pieces) if (hit(f)) return
  for (const f of contents(G).values()) if (!loose.has(f.key) && hit(f)) return
}

function fly(G, p, dt) {
  const count = max(1, Math.ceil(dt * 90)),
    t = dt / count
  for (let i = 0; i < count; i++) {
    const oldX = p.x,
      oldZ = p.z
    p.x += p.vx * t
    p.z += p.vz * t
    p.vy -= 9.81 * t
    p.y += p.vy * t
    p.angle += t * p.spin
    // The same walls that block a walker also block the throw. Ignore
    // low furniture above board height and allow the piece to leave the
    // table's own block without freezing inside it.
    const upper = G.place.entries?.upper
    const clear = (x, z) => {
      if (upper?.contains(oldX, oldZ)) return upper.open(x, z, min(0.073, p.r))
      if (G.place.free(x, z, min(0.073, p.r), p.y)) return true
      for (const f of floor(G).tables) {
        if (!f.down && p.y >= f.y + f.h - 0.02 && nearby(f, p, 3) && edge(f, { x, z }) < 0.08) return true
      }
      return false
    }
    if (!clear(p.x, p.z) && (clear(oldX, oldZ) || G.place.roomAt(p.x, p.z) !== G.place.roomAt(oldX, oldZ))) {
      if (hypot(p.vx, p.vz) > 2) {
        impact(p)
        sound(p)
      }
      if (!clear(p.x, oldZ)) {
        p.x = oldX
        p.vx *= -0.29
      }
      if (!clear(p.x, p.z)) {
        p.z = oldZ
        p.vz *= -0.29
      }
    }
    const base = support(G, p)
    if (p.thrown && hypot(p.vx, p.vz) > 2) knock(G, p)
    const contact = base + depth(p)
    if (p.y > contact) continue
    p.y = contact
    const hit = -p.vy
    if (hit > 1.7) {
      sound(p)
      if (p.spin || hit > 3.2) impact(p)
    }
    p.vy = hit > 1.22 ? hit * (p.kind === 'bread' ? 0.1 : 0.247) : 0
    p.vx *= 0.77
    p.vz *= 0.77
    p.spin *= 0.57
    // Tall vessels finish on their sides after tumbling. A gentle set
    // down on a table leaves a candlestick upright.
    if (p.vy === 0) {
      const lay = p.kind === 'log' || (p.h > 1.7 * p.r && (abs(p.angle) > 0.34 || hit > 3.6))
      const target = lay ? PI / 2 : 0
      const difference = target + Math.round((p.angle - target) / PI) * PI - p.angle
      p.angle += difference * 0.24
      p.y = base + depth(p)
      if (abs(difference) < 0.012 && hypot(p.vx, p.vz) < 0.09) {
        p.flying = false
        p.angle = target + Math.round((p.angle - target) / PI) * PI
        p.y = base + depth(p)
        changed = true
        break
      }
    }
  }
}

function candidate(G, board, reach) {
  if (carried || G.props?.held || G.thief?.busy || G.ride) return null
  const p = G.p
  const room = G.place.roomAt(p.x, p.z)
  const x = sin(G.yaw),
    z = -cos(G.yaw)
  let winner,
    score = Infinity
  function check(f) {
    if (!nearby(f, p, board ? 3.5 : 1.66)) return
    const y = f.y - p.y
    if (board ? y < -0.52 || y > 0.37 : y < -0.32 || y > 1.97) return
    const u = f.x - p.x,
      v = f.z - p.z,
      d = max(0.01, hypot(u, v))
    const dist = board ? edge(f, p) : d
    const aim = (u * x + v * z) / d
    if (dist > reach || aim < (dist < 0.42 ? -0.26 : 0.14)) return
    if (G.place.roomAt(f.x, f.z) !== room) return
    const diff = abs(1.18 - d * sin(G.pitch || 0) - y)
    const rank = dist * 0.43 - aim * 1.64 + (board ? 0 : diff * 0.37)
    if (rank < score) {
      winner = f
      score = rank
    }
  }
  const here = floor(G)
  if (board) {
    for (const f of here.tables) if (f.tippable && !f.down) check(f)
  } else {
    for (const f of here.items.values()) if (f.kind !== 'table' && !f.removed) check(f)
    for (const f of here.pieces) if (!f.flying) check(f)
  }
  return winner
}

function overturn(G, f) {
  if (!f || f.down) return false
  const a = f.yaw + (f.w < f.d ? PI / 2 : 0)
  const sign = (f.x - G.p.x) * sin(a) + (f.z - G.p.z) * cos(a) < 0 ? -1 : 1
  const x = sign * sin(a),
    z = sign * cos(a)
  tipTable(f, sign)
  tipped.set(f.key, sign)
  changed = true
  active.add(f)
  sound(f, 'wood')
  function scatter(item) {
    if (item.kind === 'table' || item.held || item.flying || !nearby(item, f, 3)) return
    const dy = item.y - (item.place ? item.h / 2 : 0) - f.y - f.h
    if (abs(dy) > 0.098 || edge(f, item) > 0.024) return
    const p = detach(G, item)
    const lateral = sin(8 * p.x + 7 * p.z) * 1.36
    // Near-edge settings slide back past the legs. Those on the rising
    // side arc over the board, so a whole supper doesn't pile up in a line.
    const nearEdge = (p.x - f.x) * x + (p.z - f.z) * z < -0.17
    const along = (nearEdge ? -1.22 : 1.8) + 0.53 * cos(17 * p.z - 5 * p.x)
    launch(p, x * along + z * lateral, 1.28 + 0.6 * lateral, z * along - x * lateral, 6 + 4 * lateral)
  }
  for (const p of floor(G).pieces) scatter(p)
  for (const p of contents(G).values()) if (!loose.has(p.key)) scatter(p)
  return f.id
}

function extinguish(p) {
  if (!p?.lit) return false
  p.lit = false
  alight.delete(p)
  p.fire?.removeFromParent()
  changed = true
  return true
}

// A log continues to burn down even when its room has streamed out.
function age(dt) {
  for (const p of alight) {
    const log = p.kind === 'log'
    if (!log && (p.held || abs(sin(p.angle)) <= 0.75)) continue
    p.fuel = (p.fuel ?? (log ? 48 : 11)) - dt
    changed = true
    if (p.fuel <= 0) extinguish(p)
  }
}

export const tableware = {
  age,
  get held() {
    return carried?.kind || null
  },
  get swing() {
    return !!action && carried?.kind === 'log'
  },
  remember,
  offer(G, offer) {
    const f = candidate(G, false, 1.62)
    if (!f) return false
    offer('Take ' + (f.kind === 'log' && !f.lit ? 'log' : titles[f.kind]), () => take(G, f))
    return true
  },
  tipOffer(G, offer) {
    const f = candidate(G, true, 0.97)
    if (!f) return false
    offer('Overturn table', () => overturn(G, f))
    return true
  },
  tip(G) {
    return overturn(G, candidate(G, true, 0.97))
  },
  act(G) {
    if (!carried) return false
    if (!action) {
      action = {}
      time = 0
      if (carried.kind === 'log') sound(carried, 'swish')
    }
    return true
  },
  drop(G) {
    return release(G, false)
  },
  snuff(id) {
    return extinguish(view?.pieces.find((p) => p.id === id))
  },
  flames(G) {
    const list = []
    for (const p of floor(G).pieces)
      if (p.lit) {
        const { x, y, z } = wick(p)
        list.push({ x, y, z, id: p.id, kind: p.kind, held: p.held })
      }
    return list
  },
  inspect(G) {
    const list = []
    for (const f of contents(G).values())
      if (!loose.has(f.key)) {
        const { id, kind, x, y, z, h, r, w, d, down, lit, held, tippable } = f
        list.push({ id, kind, x, y, z, h, r, w, d, down, lit, held, tippable })
      }
    for (const p of floor(G).pieces) {
      const { id, kind, x, y, z, h, r, held, lit, flying, empty } = p
      list.push({ id, kind, x, y, z, h, r, held, lit, flying, empty, down: true })
    }
    return list
  },
  update(G, dt) {
    if (!G.place?.root) return
    const here = floor(G)
    const { items } = here
    for (const f of active) {
      f.turn(dt)
      if (!f.turn) {
        active.delete(f)
        sound(f, 'thud')
      }
    }
    if (carried) pose(G, dt)
    else if (speed(G) > 3.8) overturn(G, candidate(G, true, 0.38))
    for (const p of here.pieces) {
      const source = p.origin === here.layout && items.get(p.id)
      if (p.flying) fly(G, p, dt)
      if (nearby(G.p, p, 23)) {
        if (globalThis.document) showPiece(p, source, G.place.stage || G.place.root)
      } else if (p.mesh) hidePiece(p)
    }
    age(dt)
    splashFrame(G, here, dt)
  },
}
