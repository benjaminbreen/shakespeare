// The river through the country. The near water is the one sheet that
// river.js draws everywhere, bent here to follow the course; beyond it a
// plain ribbon runs on as far as can be seen.
import * as T from 'three'
import { frame, midstream, width } from '../world/thames.js'
import { water } from '../south/plan.js'
import { thames, city } from './lie.js'

const { min, max, sqrt, round, abs } = Math

// Bend the sheet, whose middle lies at `along` in Bankside's numbers. Its
// long side runs down the river. Straight through London, nothing is done.
export function bend(sea, along, bounds) {
  const p = sea.geometry.attributes.position
  const plain = (sea.userData.plain ??= p.array.slice()), a = p.array
  const from = frame.z + along - 360, to = frame.z + along + 360
  const straight = from >= city.z && to <= city.Z
  let low = frame.x - 4, high = frame.x + 112
  if (!straight || sea.userData.bent) {
    let last = NaN, c = 0, wide = 1
    for (let i = 0; i < a.length; i += 3) {
      const x = plain[i]
      if (x !== last) {
        last = x
        const t = thames(frame.z + along + x)
        c = t.x - midstream
        // Square to the stream, near enough, and under both banks.
        wide = (t.half / (width / 2)) * sqrt(1 + t.slope * t.slope)
        low = min(low, midstream + c - 62 * wide)
        high = max(high, midstream + c + 62 * wide)
      }
      // The sheet's own middle, 5 m or so off midstream, stays with it.
      a[i + 2] = plain[i + 2] * wide - c
    }
    p.needsUpdate = true
    sea.userData.bent = !straight
  }
  bounds.min.set(low, water - 0.1, from)
  bounds.max.set(high, water + 0.1, to)
}

// The rest of it, a row every 20 m for a mile and a half either way.
const rows = 260, gap = 20
export function distantWater(parent) {
  const pos = new Float32Array(rows * 6), index = []
  for (let i = 1; i < rows; i++) index.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i, 2 * i - 1, 2 * i + 1)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(pos, 3))
  geo.setIndex(index)
  const material = new T.MeshBasicMaterial({ side: T.DoubleSide })
  const mesh = new T.Mesh(geo, material)
  mesh.name = 'The Thames, far off'
  mesh.frustumCulled = false
  parent.add(mesh)
  let at = NaN
  return {
    mesh,
    update(z) {
      const k = round(z / 200) * 200
      if (k === at) return
      at = k
      for (let i = 0; i < rows; i++) {
        const w = k + (i - rows / 2) * gap, t = thames(w), wide = t.half * sqrt(1 + t.slope * t.slope) + 2
        pos.set([t.x - wide, water - 0.34, w, t.x + wide, water - 0.34, w], i * 6)
      }
      geo.attributes.position.needsUpdate = true
    },
    tone: material.color,
  }
}
