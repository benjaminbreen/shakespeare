// Leave everything on the furniture in its original draw call. Only a piece
// that leaves the table gets its own transform. Ranges use the Frame's skin
// names until complete() assigns the actual materials.
import * as T from 'three'
import { frame, toWorld } from '../world/thames.js'
import { fitting } from './fittings.js'
import { unmark } from './labels.js'
import { labelled } from './stock.js'
import { read, changed, cut } from '../world/pack.js'

const { abs, sin, cos, round, PI } = Math
const collections = new WeakMap(),
  batches = new Set()
let revision = 0
const defaultSize = {
  bowl: [0.16, 0.097],
  cup: [0.063, 0.16],
  goblet: [0.093, 0.226],
  jug: [0.11, 0.275],
  bread: [0.13, 0.1],
  apple: [0.05, 0.095],
  candle: [0.093, 0.525],
  die: [0.018, 0.036],
  log: [0.066, 0.61],
}

export function collection(root) {
  const previous = collections.get(root)
  if (previous?.revision === revision) return previous.items
  const items = new Map()
  // A household may attach its own group below the district root.
  // Rebuild only after a room has been furnished or released.
  for (const batch of batches) {
    for (const f of batch.rows) {
      let group = f.owner
      while (group && group !== root) group = group.parent
      if (group === root) items.set(f.id, f)
    }
  }
  collections.set(root, { revision, items })
  return items
}

function pending() {
  return {
    rows: [],
    install(meshes, mats) {
      if (!meshes.length) return
      for (const f of this.rows) {
        for (const part of f.parts) {
          const mesh = meshes.find((m) => m.material === mats[part.key])
          part.geo = mesh.geometry
          part.mat = mesh.material
        }
      }
      batches.add(this)
      revision++
      meshes[0].geometry.addEventListener('dispose', () => {
        batches.delete(this)
        revision++
      })
    },
  }
}

function capture(b, o, kind, x, y, z, draw, opts) {
  if (!o?.objectsRoot) return kind === 'table' ? draw() : labelled(b, draw, o)
  const p = new T.Vector3(x, y, z).applyMatrix4(b.frame)
  const a = Math.atan2(b.frame.elements[8], b.frame.elements[10])
  const [X, Z] = o.onBankside ? toWorld(p.x, p.z) : [p.x, p.z]
  const Y = p.y + (o.onBankside ? frame.y : 0)
  const id = [
    o.id || [o.district, o.room, o.seed].join('.'),
    kind,
    round(X * 1000),
    round(Y * 1000),
    round(Z * 1000),
  ].join(':')
  const f = {
    ...opts,
    id,
    kind,
    local: p,
    a,
    yaw: a + (o.onBankside ? frame.turn : 0),
    x: X,
    y: Y,
    z: Z,
    owner: o.objectsRoot,
    layer: o.level && o.lot ? o.id : '',
    parts: [],
    lit: kind === 'candle' || kind === 'log',
    held: false,
    down: false,
  }
  const rows = (b.looseItems ??= pending()).rows
  const start = rows.length
  const bins = new Map()
  const lamps = o.lamps?.length
  for (const [key, bin] of b.bins) bins.set(key, [bin.pos.length / 3, bin.index.length])
  const mark = kind === 'table' ? draw() : labelled(b, draw, o)
  if (mark?.thing) f.mark = mark
  if (kind === 'candle' && o.lamps?.length > lamps) f.lamp = o.lamps[lamps]
  for (const [key, bin] of b.bins) {
    let [v, i] = bins.get(key) || [0, 0]
    if (bin.index.length === i) continue
    // A table's range excludes its movable contents.
    for (let j = start; j < rows.length; j++)
      for (const r of rows[j].parts) {
        if (r.key !== key) continue
        if (r.first > i) f.parts.push({ key, start: v, end: r.start, first: i, last: r.first })
        v = r.end
        i = r.last
      }
    if (i !== bin.index.length)
      f.parts.push({ key, start: v, end: bin.pos.length / 3, first: i, last: bin.index.length })
  }
  if (f.parts.length) rows.push(f)
  return f
}

export function setItem(b, o, kind, x, y, z, draw, opts) {
  const [r, h] = defaultSize[kind]
  return capture(b, o, kind, x, y, z, draw, { r, h, ...opts })
}

export function setTable(b, o, w, d, h, draw, tippable = true, bounds = o?.parts?.at(-1)) {
  if (!o?.objectsRoot) return draw()
  const surface = fitting(b, 'table', 0, h, 0, { w, d, h })
  const table = capture(b, o, 'table', 0, 0, 0, draw, { w, d, h, r: Math.max(w, d) / 2, tippable, bounds, surface })
  surface.tableId = table.id
  return table
}

// Collapse triangles in the shared room mesh. Keep position, colour and UV
// intact to recover the glaze and exact silhouette of this particular piece.
export function vacate(f) {
  if (f.removed) return
  f.removed = true
  if (f.mark) unmark(f.mark)
  if (f.lamp) {
    if (Array.isArray(f.lamp)) f.lamp[1] = 0
    if (f.lamp.street) f.lamp.street[1] = 0
    f.lamp.power = 0
    f.lamp.douse?.()
  }
  for (const part of f.parts) {
    const { geo, start, first, last } = part
    const index = geo.index
    part.indices = index.array.slice(first, last).map((i) => i - start)
    index.array.fill(start, first, last)
    index.addUpdateRange(first, last - first)
    index.needsUpdate = true
  }
}

export function replica(f) {
  const g = new T.Group()
  const q = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), -f.a)
  for (const { key, mat, geo, start, end, indices } of f.parts) {
    if (key === 'contactShade' || key === 'flame' || key === 'blaze') continue
    const piece = new T.BufferGeometry()
    for (const [name, attr] of Object.entries(geo.attributes)) {
      piece.setAttribute(name, cut(attr, start, end))
    }
    piece.setIndex(new T.BufferAttribute(indices, 1))
    piece.translate(-f.local.x, -f.local.y - f.h / 2, -f.local.z)
    piece.applyQuaternion(q)
    const m = new T.Mesh(piece, mat)
    m.castShadow = m.receiveShadow = true
    g.add(m)
  }
  return g
}

// Rock onto the short edge while keeping the fallen board within the
// original footprint. Transform the original vertices, never the last pose.
export function tipTable(f, sign, instant = false) {
  const x = f.w < f.d
  const span = x ? f.w : f.d
  const axis = new T.Vector3(x ? 0 : sign, 0, x ? -sign : 0).applyAxisAngle(new T.Vector3(0, 1, 0), f.a)
  const centre = f.local.clone()
  const q = new T.Quaternion(),
    v = new T.Vector3()
  const data = []
  for (const { geo, start, end } of f.parts)
    for (const key of ['position', 'normal']) {
      const attr = geo.attributes[key]
      data.push({ attr, start, src: read(attr, start, end - start), pos: key === 'position' })
    }
  f.down = true
  f.surface.y = f.y + span
  f.surface.local.y = f.local.y + span
  f.surface.h = span
  f.surface[x ? 'w' : 'd'] = f.h
  f.surface.down = true
  if (f.solid) f.solid[x ? 2 : 3] = Math.min(span, f.h)
  const box = f.bounds
  if (box && abs((box.x + box.X) / 2 - f.local.x) < 0.05 && abs((box.z + box.Z) / 2 - f.local.z) < 0.05) {
    const alongX = abs(cos(f.a)) > 0.5 === x
    const shrink = Math.max(0, span - f.h) * 0.5
    if (alongX) {
      box.x += shrink
      box.X -= shrink
    } else {
      box.z += shrink
      box.Z -= shrink
    }
    box.high = false
    if (box.top) box.top = f.local.y + span
  }
  let t = instant ? 1 : 0
  f.turn = (dt) => {
    t = Math.min(1, t + dt / 0.59)
    const a = (PI / 2) * (t < 0.8 ? (t / 0.8) ** 1.56 : 1 - 0.054 * sin(PI * (t - 0.8) * 5))
    q.setFromAxisAngle(axis, a)
    const lift = (abs(cos(a)) * f.h + abs(sin(a)) * span) / 2
    for (const { attr, start, src, pos } of data) {
      for (let i = 0; i < src.length; i += 3) {
        v.fromArray(src, i)
        if (pos) {
          v.sub(centre)
          v.y -= f.h / 2
        }
        v.applyQuaternion(q)
        if (pos) {
          v.add(centre)
          v.y += lift
        }
        attr.setXYZ(start + i / 3, v.x, v.y, v.z)
      }
      changed(attr, start, src.length / 3)
    }
    if (t >= 1) f.turn = null
  }
  f.turn(0)
}

export function edge(f, p) {
  const x = p.x - f.x,
    z = p.z - f.z
  const u = abs(x * cos(f.yaw) - z * sin(f.yaw)) - f.w / 2
  const v = abs(z * cos(f.yaw) + x * sin(f.yaw)) - f.d / 2
  return Math.max(u, v)
}
