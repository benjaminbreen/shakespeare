// Upper floors are built only on the first climb in an address. Keep a
// single batch of boards, plaster, glass, cloth etc. for each floor.
import { Group, Vector3 } from 'three'
import { Frame } from './craft.js'
import { kit } from './interiors.js'
import { hanging, bed } from './street-rooms.js'
import { panel } from './house-cloth.js'
import { glazing, paneUV } from './glazing.js'
import { lamplight } from './hearth.js'
import { windowLight } from './effects.js'
import { fitting, coffer } from '../things/fittings.js'
import { planStoreys, furnishedPlan, inside } from './storeys.js'

const { PI, abs, max, min, ceil } = Math
const sides = [-1, 1]
const oak = 0x88532b,
  walnut = 0x533020,
  ash = 0xc68c48,
  iron = 0x443633
const board = (b, x, y, z, w, h, d, c = oak, skin = 'wood') => b.box(x, y, z, w, h, d, c, null, skin)

// Fit the joists around a framed opening. The bottom of the flight is
// wider in the houses with space for a stair than in the narrow shops.
function flight(b, a, h, rise, closed) {
  b.local(a.x, 0, a.z, a.yaw, () => {
    const run = a.run,
      stair = run > 0.75,
      n = Math.round(rise / (stair ? 0.237 : 0.28))
    const depth = stair ? 0.201 : 0.084
    for (const s of sides) {
      b.beam([s * 0.34, 0.016, run], [s * 0.34, rise, 0], 0.066, stair ? 0.164 : 0.096, walnut)
      b.beam([s * 0.34, 0.04, run + 0.052], [s * 0.34, rise, 0.052], 0.047, 0.028, ash)
      for (const y of [0.196, h - 0.23])
        board(b, s * 0.34, y, run * (1 - y / rise) + 0.084, 0.076, 0.06, 0.036, iron, 'metal')
    }
    for (let i = 1; i < n; i++) {
      const z = run * (1 - i / n)
      board(b, 0, (rise * i) / n, z, 0.702, 0.061, depth, oak)
      board(b, 0, (rise * i) / n + 0.008, z + depth / 2, 0.656, 0.041, 0.011, ash)
    }
    // A deep reveal keeps daylight from showing through the trap.
    if (closed) board(b, 0, h + 0.126, 0.28, 0.98, 0.043, 0.998, 0x2b1a12)
    for (const s of sides) {
      board(b, s * 0.449, h - 0.035, 0.28, 0.075, 0.138, 1.095, walnut)
      board(b, 0, h - 0.035, 0.28 + s * 0.514, 0.838, 0.138, 0.077, walnut)
    }
    fitting(b, 'timber', 0, 0.15, run, { w: 0.8, d: 0.54 })
    // Adjacent rungs take fire from each other up to the next storey.
    for (let i = 1; i <= Math.round(rise / 1.3); i++)
      fitting(b, 'timber', 0, (rise * i) / Math.round(rise / 1.3), run * (1 - i / Math.round(rise / 1.3)), {
        w: 0.74,
        d: 0.32,
      })
  })
}

// Its ends stop inside the walls. Level with the outer face, they would show
// through the plaster from the street.
function ceiling(b, width, back, front, h, a) {
  const left = 0.03 - width / 2,
    right = width / 2 - 0.03
  back += 0.03
  front -= 0.03
  const x = (a?.x ?? 0) + (a?.dx ?? 0) * 0.28,
    z = (a?.z ?? 0) + (a?.dz ?? 0) * 0.28
  const plank = (l, r, m, n) => {
    if (r - l > 0.01 && n - m > 0.01) board(b, (l + r) / 2, h, (m + n) / 2, r - l, 0.07, n - m, 0xdfc49d, 'plaster')
  }
  if (a) {
    plank(left, x - 0.46, back, front)
    plank(x + 0.46, right, back, front)
    plank(x - 0.46, x + 0.46, back, z - 0.46)
    plank(x - 0.46, x + 0.46, z + 0.46, front)
  } else plank(left, right, back, front)
  const n = ceil((front - back) / 0.64)
  for (let i = 0; i < n; i++) {
    const v = back + ((i + 0.5) * (front - back)) / n
    const beam = (l, r) => {
      if (r - l > 0.02) board(b, (l + r) / 2, h - 0.092, v, r - l, 0.134, 0.103, walnut)
    }
    if (a && abs(v - z) < 0.58) {
      beam(left, x - 0.47)
      beam(x + 0.47, right)
    } else beam(left, right)
  }
  for (const side of width > 5 ? sides : [0]) {
    const u = width * 0.231 * side
    if (a && abs(u - x) < 0.59) continue
    board(b, u, h - 0.147, (back + front) / 2, 0.148, 0.134, front - back, walnut)
    board(b, u, h - 0.214, (back + front) / 2, 0.077, 0.016, front - back, oak)
  }
}

export function groundStairs(b, q, o) {
  if (!q.architecture) return
  const steps = (q.storeys = planStoreys(q, o.fittings))
  const up = steps?.[0].up
  const h = min(2.855, (steps?.[1].y ?? 3.05) - 0.174)
  ceiling(b, q.width, -q.depth, 0, h, up)
  if (!up) return
  o.block(...up.box)
  flight(b, up, h, steps[1].y, true)
}

function hatch(b, a, room) {
  b.local(a.x, 0.014, a.z, a.yaw, () => {
    board(b, 0, -0.009, 0.28, 0.946, 0.013, 1.061, 0x201612)
    const first = (b.bins.get('wood')?.pos.length || 0) / 3
    board(b, 0, 0, 0.28, 0.946, 0.027, 1.061, walnut)
    for (let j = -2; j <= 2; j++) board(b, 0.168 * j, 0.018, 0.28, 0.161, 0.026, 0.954, oak)
    for (const s of sides) {
      board(b, s * 0.443, 0.033, 0.28, 0.044, 0.031, 1.058, ash)
      board(b, 0, 0.033, 0.28 + s * 0.5, 0.926, 0.031, 0.043, ash)
      board(b, s * 0.29, 0.042, 0.014, 0.055, 0.022, 0.482, iron)
      for (const z of [-0.16, 0.13]) b.cyl(s * 0.29, 0.058, z, 0.015, 0.015, 0.016, ash, 7, null, 'wood')
    }
    board(b, 0, 0.041, 0.614, 0.158, 0.032, 0.134, iron)
    board(b, 0, 0.082, 0.614, 0.151, 0.035, 0.042, ash)
    room.hatch = fitting(b, 'timber', 0, 0.014, 0.28, { w: 0.94, d: 1.061, h: 0.085 })
    room.hatch.lid = [first, b.bins.get('wood').pos.length / 3]
  })
}

function roofWalk(b, q, f, room) {
  const { along } = q.architecture,
    length = along ? f.d : f.w,
    w = 1.87
  b.local(f.x, 0, f.z, along ? 0 : PI / 2, () => {
    for (let i = 0; i < 9; i++) {
      const x = ((i - 4) * w) / 9
      board(b, x, -0.031, 0, w / 9 - 0.004, 0.062, length, i % 2 ? 0x916442 : 0x806047)
    }
    const n = ceil(length / 1.43)
    for (const side of sides) {
      const x = side * (w / 2 - 0.059)
      board(b, x, 0.109, 0, 0.106, 0.23, length, walnut)
      board(b, x, 0.72, 0, 0.083, 0.077, length, oak)
      board(b, 0, 0.034, side * (length / 2 - 0.09), w, 0.15, 0.142, walnut)
      for (let i = 0; i <= n; i++) {
        const z = (i / n - 0.5) * (length - 0.19)
        board(b, x, 0.18, z, 0.098, 1.28, 0.091, walnut)
        board(b, x, 0.824, z, 0.124, 0.05, 0.124, ash)
        b.beam([0, -0.078, z], [x, -0.44, z], 0.106, 0.11, oak)
      }
    }
  })
  hatch(b, f.down, room)
}

function loft(b, q, f) {
  const { along, ridge, eave, front, offset = 0 } = q.architecture
  const width = along ? q.width : q.depth + front
  const d = along ? q.depth + front : q.width
  const top = ridge - f.y - 0.12,
    bottom = max(-0.026, eave - f.y - 0.076)
  b.local(0, 0, (front - q.depth) / 2, along ? 0 : PI / 2, () => {
    for (const s of sides) {
      const x = s * (width / 2 - 0.13)
      b.face(
        [x, bottom, -d / 2],
        [offset, top, -d / 2],
        [offset, top, d / 2],
        [x, bottom, d / 2],
        0x975735,
        'wood',
        [width * 0.39, d * 0.41],
      )
      const n = ceil(d / 0.86)
      for (let i = 0; i < n; i++) {
        const z = ((i + 0.5) / n - 0.5) * d
        b.beam([x, bottom - 0.03, z], [offset, top - 0.03, z], 0.116, 0.115, walnut)
      }
      // Seal the gable ends on the room side of the exterior timbers.
      const z = s * (d / 2 - 0.146)
      b.face(
        [-width / 2, bottom, z],
        [offset - 0.012, top, z],
        [offset + 0.012, top, z],
        [width / 2, bottom, z],
        0xe4c095,
        'plaster',
      )
      board(b, offset, (top + bottom) / 2, z - 0.039 * s, 0.139, top - bottom, 0.129, walnut)
    }
    board(b, offset, top - 0.078, 0, 0.16, 0.179, d, walnut)
  })
}

function walls(b, q, f, room) {
  const { width: w, depth: d } = q,
    z = (f.front - d) / 2,
    D = d + f.front
  const tint = [0xfee3ba, 0xf2cd9f, 0xf7e5c6, 0xf8d8b2][room.seed & 3]
  const n = ceil(D / 0.224)
  for (let j = 0; j < n; j++)
    board(
      b,
      0,
      -0.042,
      -d + ((j + 0.5) * D) / n,
      w,
      0.084,
      D / n - 0.003,
      [0x985928, 0xa36b3f, 0xa56136, 0x995e37][j % 4],
    )
  const h = f.h
  if (f.rafters) loft(b, q, f)
  else ceiling(b, w, -d, f.front, h - 0.137, f.up)
  if (!f.garret) {
    for (const side of sides) {
      const x = side * (w / 2 - 0.143)
      board(b, x, h / 2, z, 0.065, h, D, tint, 'plaster')
      board(b, 0, h / 2, side > 0 ? f.front - 0.134 : -d + 0.134, w, h, 0.069, tint, 'plaster')
      for (const y of [0.097, 0.86, h - 0.138]) {
        board(b, x - side * 0.039, y, z, 0.074, 0.128, D, walnut)
        board(b, 0, y, side > 0 ? f.front - 0.192 : -d + 0.19, w, 0.127, 0.081, walnut)
      }
      const N = ceil(D / 1.53)
      for (let j = 0; j <= N; j++) {
        const v = -d + 0.264 + ((D - 0.528) * j) / N
        board(b, x - side * 0.035, h / 2, v, 0.085, h, 0.148, walnut)
        if (j === 0 || j === N - 1)
          b.beam([x - side * 0.041, 0.89, v], [x - side * 0.041, h - 0.148, v + (D - 0.528) / N], 0.089, 0.101, oak)
      }
    }
    for (const x of [0, w * 0.294, -w * 0.294]) board(b, x, h / 2, -d + 0.199, 0.124, h, 0.081, walnut)
  }
  const sideWindow = f.garret && !q.architecture.along
  const win = sideWindow ? f.right - 0.251 : f.garret ? f.x : q.windowX
  const width = f.garret ? 0.96 : min(2.22, w * 0.442, w - 2 * abs(win) - 0.51)
  const y = f.garret ? 0.98 : 1.36,
    height = f.garret ? 0.819 : 1.11
  const front = sideWindow ? f.z : f.front - 0.251
  const lights = max(2, Math.round(width / 0.52))
  b.local(win, y, front, sideWindow ? -PI / 2 : PI, () => {
    const r = width / 2,
      t = height / 2
    b.face(
      [-r, -t, 0],
      [r, -t, 0],
      [r, t, 0],
      [-r, t, 0],
      0xfff9df,
      'glow',
      paneUV(glazing(q.seed, true, false), width, height, lights),
    )
    for (let j = 0; j <= lights; j++) {
      const x = (width * j) / lights - r
      board(b, x, 0, 0.041, j === 0 || j === lights ? 0.104 : 0.047, height + 0.124, 0.095, walnut)
    }
    for (const s of sides) {
      board(b, 0, t * s, 0.048, width + 0.27, 0.091, 0.224, oak)
      board(b, 0, t * s + 0.055, 0.094, width + 0.3, 0.026, 0.156, ash)
    }
    board(b, 0, height * 0.193, 0.041, width, 0.049, 0.075, oak)
  })
  const rise = q.storeys[room.level + 1].y - f.y
  flight(b, f.up, f.rafters ? rise - 0.36 : h - 0.14, rise, !f.rafters)
  hatch(b, f.down, room)
  room.windows = sideWindow ? [[win - 0.26, y, front, true]] : [[win, y, front - 0.26]]
  room.windowX = win
  room.awningWidth = width / 0.8
  room.leadwork = paneUV(glazing(q.seed, true, false), width, height, lights)
  room.sky = new Vector3(...room.viewAt(room.windows[0]))
}

function fittings(b, q, f, room, put) {
  const { left: l, right: r, back: k, front: v } = room.bounds
  const m = kit(b, room)
  m.pattern = (room.seed >>> 3) % 3
  m.dye = m.pick([0x953732, 0x3e6262, 0x365a7a, 0x7c3844, 0xb76b31])
  m.trim = m.pick([0xf0c15f, 0xffdeb3, 0xf0ce95])
  const sides = room.seed % 2 ? [r - 0.89, l + 0.89] : [l + 0.89, r - 0.89]
  if (!f.garret) {
    const canopy = f.h > 2.53 && (q.trade === 'inn' || (room.seed & 2) === 0)
    for (const z of [k + 1.38, k + 2.71, (k + v) / 2, v - 1.46, v - 2.6]) {
      const x = sides.find((x) => put(x, z, 1.31, 2.11, canopy))
      if (x != null) {
        bed(m, x, z, canopy)
        break
      }
    }
    const x = f.down.x > 0 ? l + 0.34 : r - 0.34
    b.local(0, min(-0.083, f.h - 2.86), 0, 0, () => {
      hanging(m, x, (k + v) / 2, x > 0 ? -PI / 2 : PI / 2, min(2.08, (v - k) * 0.373))
    })
    const radius = min(0.46 * q.width, 0.29 * (v - k), 1.22)
    const z = (v + k) / 2
    panel(b, 8, [
      [-radius, 0.012, z - radius],
      [radius, 0.012, z - radius],
      [radius, 0.012, z + radius],
      [-radius, 0.012, z + radius],
    ])
    fitting(b, 'rug', 0, 0.017, z, { w: 2 * radius, d: 2 * radius, h: 0.04 })
  }
  // The wall behind the bed can hold a coffer or a chest of linen.
  let chest = false
  for (const z of [k + 0.57, v - 0.64, k + 2.56, v - 2.05]) {
    const x = sides.find((x) => put(x, z, 1.0, 0.53))
    if (x != null) {
      coffer(b, x, 0, z, 1, 0.53, z > (k + v) / 2 ? PI : 0)
      chest = true
      break
    }
  }
  // A narrow box turns lengthways against the side wall. In a garret
  // low storage fits under the eaves beyond the standing space.
  if (!chest && f.garret) {
    const along = q.architecture.along
    const x = along ? l - 0.136 : f.x
    const z = along ? f.z : k - 0.136
    coffer(b, x, 0, z, 1.045, 0.49, along ? PI / 2 : 0)
  } else if (!chest) {
    for (let z = k + 0.73; z < v - 0.73; z += 0.29) {
      const x = [r - 0.516, l + 0.516].find((x) => put(x, z, 0.47, 0.899))
      if (x != null) {
        coffer(b, x, 0, z, 0.899, 0.47, x > 0 ? -PI / 2 : PI / 2)
        break
      }
    }
  }
  let table = false
  for (const z of [v - 0.764, k + 0.764, (v + k) / 2, k + 1.79, v - 2.35]) {
    const x = sides.find((x) => put(x, z, 1.23, 0.72))
    if (x == null) continue
    table = true
    m.tableBlock(x, z, 1.23, 0.72, 0.805, () => m.table(1.23, 0.72, 0.805, oak, !!(room.seed & 2)))
    m.candle(x - 0.346, 0.805, z, 0.201, 2.68)
    m.jug(x + 0.298, 0.805, z - 0.085, 1.13, 0x5d7543)
    m.bowl(x + 0.061, 0.805, z + 0.119, 0.127, 0xb86a38)
    const dir = z > (v + k) / 2 ? -1 : 1
    if (put(x, z + dir * 0.789, 0.47, 0.4)) m.stool(x, z + dir * 0.789, 0.47, 0.4, dir > 0 ? PI : 0)
    break
  }
  if (!table) {
    const side = f.garret && !q.architecture.along
    const x = side ? r - 0.427 : f.garret ? f.x - 0.53 : q.windowX
    const z = side ? f.z + 0.53 : f.front - 0.427
    board(b, x, 0.747, z, side ? 0.399 : 0.694, 0.078, side ? 0.694 : 0.399, oak)
    m.candle(x, 0.786, z, 0.224, 2.7)
  }
  for (const x of [l + 0.38, r - 0.38])
    for (let z = k + 0.53; z < v - 0.31; z += 1.94) fitting(b, 'timber', x, 0.16, z, { w: 1, d: 1 })
}

export function chamber(parent, q, level, local, bank) {
  const f = q.storeys[level]
  const group = new Group()
  parent.add(group)
  const b = new Frame(group)
  b.boards = []
  const { bounds, solids, put } = furnishedPlan(q, f)
  const y = q.viewAt([0, f.y, 0])[1]
  const name = f.name + ' · ' + q.name
  group.name = name
  const rel = (X, Z) => q.rel(...local(X, Z))
  const room = {
    id: q.id + '.' + level,
    lot: q,
    room: group,
    name,
    seed: q.seed ^ (level * 63791),
    level,
    street: true,
    outside: !!f.roof,
    roof: !!f.roof,
    y,
    ceiling: y + (f.roof ? Infinity : f.h - 0.21),
    objectsRoot: parent,
    onBankside: bank,
    bounds,
    solids,
    lamps: [],
    parts: [],
    heightAt: () => y,
    width: q.width,
    depth: q.depth,
    doorX: q.doorX,
    windowX: q.windowX,
    lens: q.lens,
    contains(X, Z) {
      const { x, z } = rel(X, Z)
      return x > bounds.left && x < bounds.right && z > bounds.back && z < bounds.front
    },
    open(X, Z, r) {
      const { x, z } = rel(X, Z)
      return inside(bounds, solids, x, z, r)
    },
    viewAt: ([x, h, z]) => q.viewAt([x, h + f.y, z]),
    block(x, z, w, d, high) {
      room.parts.push(q.box(x, z, w, d, high))
    },
    lamp(x, h, z, power, kind) {
      const [u, v] = q.project(x, z)
      room.lamps.push({
        pos: new Vector3(...room.viewAt([x, h, z])),
        local: [u, q.baseY + f.y + h, v],
        power,
        kind,
      })
    },
  }
  b.local(q.x, q.baseY + f.y, q.z, q.a, () => {
    if (f.roof) roofWalk(b, q, f, room)
    else {
      walls(b, q, f, room)
      fittings(b, q, f, room, put)
    }
  })
  b.complete()
  if (!f.roof) {
    const light = lamplight(room.lamps)
    if (light) group.add(light)
    const transform = ([x, h, z]) => {
      const [u, v] = q.project(x, z)
      return [u, q.baseY + f.y + h, v]
    }
    if (!f.garret || q.architecture.along) windowLight(group, room, transform, solids, 0.89)
  }
  return room
}
