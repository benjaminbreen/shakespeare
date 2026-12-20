import { Frustum, LOD, Matrix4, Sphere } from 'three'
import { fitWear } from './surface.js'

const view = new Frustum(), cameraMatrix = new Matrix4(), bounds = new Sphere()

// Keep the same cut, seam vertices, skin weights and materials at both
// distances. A second set of triangles simply steps over intermediate rows
// of the original pattern. Unstructured pieces retain their own triangles.
export function streetPattern(geometry, panels, cloth = false) {
  const full = geometry.index.array
  let count = full.length
  for (const panel of panels) {
    const { columns, rows, wrap } = panel
    const dx = columns >= 18 && !cloth ? 3 : columns >= (wrap ? 6 : 3) ? 2 : 1
    // A waistband or cuff may have a sudden change of profile at any row.
    const dy = cloth ? 1 : rows >= 14 ? 3 : rows >= 4 ? 2 : 1
    panel.dx = dx
    panel.dy = dy
    count -= 6 * (columns * rows - Math.ceil(columns / dx) * Math.ceil(rows / dy))
  }
  const index = new full.constructor(full.length + count)
  index.set(full)
  let start = 0, k = full.length
  for (const { first, offset, columns, rows, reverse, dx, dy } of panels) {
    if (dx === 1 && dy === 1) continue
    while (start < first) index[k++] = full[start++]
    for (let y = 0; y < rows; y += dy) {
      const height = Math.min(rows - y, dy) * (columns + 1)
      for (let x = 0; x < columns; x += dx) {
        const a = offset + y * (columns + 1) + x
        const b = a + Math.min(columns - x, dx)
        index[k++] = a
        index[k++] = reverse ? b + height : b
        index[k++] = reverse ? b : b + height
        index[k++] = a
        index[k++] = reverse ? a + height : b + height
        index[k++] = reverse ? b + height : a + height
      }
    }
    start = first + columns * rows * 6
  }
  index.set(full.subarray(start), k)
  geometry.index.array = index
  geometry.index.count = index.length
  geometry.setDrawRange(0, full.length)
  return { geometry, first: full.length, count }
}

// Three calls update with the actual camera before visiting the meshes.
// Use the projected size so a portrait or zoom restores all the detail
// even when the sitter is far from Will. No second skeleton or materials.
export class Figure extends LOD {
  patterns = []
  distant = false
  defer = false
  update(camera) {
    if (!camera.isPerspectiveCamera) return
    this.defer = true
    this.costume ??= this.getObjectByName('Costume')
    if (this.costume) fitWear(this.costume, true)
    bounds.center.setFromMatrixPosition(this.matrixWorld)
    bounds.center.y += 0.9 * this.scale.y
    bounds.radius = 1.4 * this.scale.y
    const projection = camera.projectionMatrix
    const focal = projection.elements[5]
    view.setFromProjectionMatrix(cameraMatrix.multiplyMatrices(projection, camera.matrixWorldInverse))
    if (!view.intersectsSphere(bounds)) return
    const e = camera.matrixWorldInverse.elements, p = bounds.center
    const distance = -(p.x * e[2] + p.y * e[6] + p.z * e[10] + e[14])
    const far = distance > focal * this.scale.y * (this.distant ? 2.8 : 3.1)
    const changed = far !== this.distant
    if (changed) {
      this.distant = far
      for (const { geometry, first, count } of this.patterns)
        geometry.setDrawRange(far ? first : 0, far ? count : first)
    }
    this.drawFace?.(far, changed)
    this.drawCloth?.()
  }
}
