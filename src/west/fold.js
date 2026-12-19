// Outside, turn, first fold, second fold. Each panel has a recto and
// verso. On closing the last fold page 1 faces up, with 8 underneath.
import * as T from 'three'
import { texture } from '../rose/fabric.js'
import { deskNoise } from '../sound.js'
import { quarto } from './greyhound.js'

const { sin, cos, PI } = Math
const width = 0.439,
  depth = 0.63
const duration = 4.35

function printedSheet() {
  return texture(1200, 880, (g, w, h) => {
    g.fillStyle = '#fff2cd'
    g.fillRect(0, 0, w, h)
    quarto(g)
    g.translate(600, 0)
    quarto(g, true)
    g.translate(-600, 0)
    g.fillStyle = '#94571b10'
    for (let y = 0; y < h; y += 5) g.fillRect(0, y, w, 1)
    // Faint chain lines in the paper.
    g.fillStyle = '#ffffdb5c'
    for (let x = 11; x < w; x += 42) g.fillRect(x, 0, 2, h)
  })
}

// Sample the paper by distance along the fibres. A few extra points near
// the hinge make a rounded crease. Integrating along the tangent keeps
// the length of each strip fixed even as the free edge lags behind.
function strip(span, count, hinge) {
  const points = []
  for (let i = -count; i <= count; i++) {
    const n = Math.abs(i)
    const d = n <= 4 ? (hinge * n) / 4 : hinge + ((span / 2 - hinge) * (n - 4)) / (count - 4)
    const p = Math.sign(i) * d
    points.push({ p, s: p, rise: 0, angle: 0 })
  }
  function bend(amount) {
    const curl = sin(amount * PI)
    for (let i = count - 1; i >= 0; i--) {
      const v = points[i],
        last = points[i + 1]
      const distance = last.p - v.p
      const ratio = (-v.p * 2) / span
      v.angle = Math.min(1, -v.p / hinge) * (PI * amount + curl * (0.22 - 0.69 * ratio))
      const a = (last.angle + v.angle) * 0.5
      v.s = last.s - distance * cos(a)
      v.rise = last.rise + distance * sin(a)
    }
  }
  return { points, bend }
}

export function foldingSheet(root, q) {
  // The second crease needs room for the two layers from the first.
  const across = strip(width, 16, 0.0076),
    along = strip(depth, 21, 0.0021)
  const cols = across.points.length,
    rows = along.points.length
  const side = cols * rows
  const geometry = new T.BufferGeometry()
  const positions = new T.Float32BufferAttribute(new Float32Array(side * 6), 3)
  const uv = new T.Float32BufferAttribute(new Float32Array(side * 4), 2)
  const triangles = []
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const k = j * cols + i
      const u = across.points[i].p / width,
        v = along.points[j].p / depth
      // Coordinates describe the sheet after the turn, ready for folding.
      uv.setXY(k, 0.25 - 0.496 * u, 0.5 - 0.996 * v)
      uv.setXY(k + side, 0.75 + 0.496 * u, 0.5 - 0.996 * v)
      if (i === 0 || j === 0) continue
      const a = k - cols - 1,
        b = k - cols,
        d = k - 1
      triangles.push(a, b, k, a, k, d, a + side, k + side, b + side, a + side, d + side, k + side)
    }
  }
  geometry.setIndex(triangles)
  geometry.setAttribute('position', positions.setUsage(T.DynamicDrawUsage))
  geometry.setAttribute('uv', uv)
  geometry.boundingSphere = new T.Sphere(new T.Vector3(0, 0.12, 0), 0.57)
  const map = printedSheet()
  const paper = new T.MeshStandardMaterial({ map, roughness: 0.9 })
  const sheet = new T.Mesh(geometry, paper)
  sheet.name = 'A dialogue · one sheet in quarto'
  sheet.castShadow = sheet.receiveShadow = true
  sheet.position.fromArray(q.transform([-0.87, 0.923, -6.62]))
  sheet.rotation.y = q.a
  root.add(sheet)

  function pose(t) {
    const turn = T.MathUtils.smoothstep(t, 0.14, 1.32)
    const first = T.MathUtils.smoothstep(t, 1.65, 2.92)
    const second = T.MathUtils.smoothstep(t, 3.24, duration)
    const lift = sin(PI * turn)
    along.bend(first)
    across.bend(second)
    let low = 0
    for (let j = 0; j < rows; j++) {
      const row = along.points[j]
      // Lift by one corner. The far end turns a fraction later.
      const roll = (turn - 1) * PI - (lift * 0.26 * row.p) / depth
      const c = cos(roll),
        s = sin(roll)
      // The edge first scoops underneath the sheet, then rolls over.
      // Integrating the arc prevents the paper stretching as it curls.
      const curvature = (3.65 * lift) / width
      for (let i = 0; i < cols; i++) {
        const col = across.points[i]
        const k = j * cols + i
        const x = col.s + row.rise * sin(col.angle)
        const y = col.rise + row.rise * cos(col.angle)
        const arc = roll + curvature * x
        const height = curvature > 0.001 ? (c - cos(arc)) / curvature : x * s + y * c
        low = Math.min(low, height)
        // Draw the packet towards the centre each time the edges meet.
        const u = (curvature > 0.001 ? (sin(arc) - s) / curvature : x * c - y * s) - second * width * 0.25
        const v = row.s - first * depth * 0.25
        positions.setXYZ(k, u, height, v)
        positions.setXYZ(k + side, u, height, v)
      }
    }
    geometry.computeVertexNormals()
    const normal = geometry.attributes.normal
    const gap = -low + 0.016 * lift
    for (let i = 0; i < positions.count; i++) {
      positions.setXYZ(
        i,
        positions.getX(i) + 0.00023 * normal.getX(i),
        positions.getY(i) + gap + 0.00023 * normal.getY(i),
        positions.getZ(i) + 0.00023 * normal.getZ(i),
      )
    }
    positions.needsUpdate = true
  }
  pose(0)
  let time = 0
  return {
    update(dt, fold) {
      const next = fold ? Math.min(duration, time + dt) : 0
      if (next === time) return
      for (const t of [0.16, 1.91, 3.48]) if (time < t && next >= t) deskNoise('page')
      time = next
      pose(time)
    },
    dispose() {
      sheet.removeFromParent()
      geometry.dispose()
      paper.dispose()
      map.dispose()
    },
  }
}
