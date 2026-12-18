// Two small contact marks share the person's existing ground quad and
// radial texture. Update the vertices in actor space, so the street floor,
// indoor floor or scaffold that carries the broad shadow carries these too.
import { BufferAttribute, BufferGeometry, DynamicDrawUsage, Sphere, Vector3 } from 'three'

const contacts = new WeakMap()
function addSoles(root, shadow) {
  const old = shadow.geometry
  const mesh = new BufferGeometry()
  const pos = new BufferAttribute(new Float32Array(36), 3).setUsage(DynamicDrawUsage)
  pos.array.set(old.attributes.position.array)
  const color = new BufferAttribute(new Float32Array(48).fill(1), 4).setUsage(DynamicDrawUsage)
  for (let i = 0; i < 4; i++) color.setW(i, 0.84)
  const uv = old.attributes.uv.array
  mesh.setAttribute('position', pos)
  mesh.setAttribute('color', color)
  mesh.setAttribute('uv', new BufferAttribute(new Float32Array([...uv, ...uv, ...uv]), 2))
  mesh.setIndex([0, 2, 1, 2, 3, 1, 4, 6, 5, 6, 7, 5, 8, 10, 9, 10, 11, 9])
  mesh.boundingSphere = new Sphere(new Vector3(), 1.3)
  shadow.geometry = mesh
  shadow.material.vertexColors = true
  shadow.material.needsUpdate = true
  old.dispose()
  contacts.set(root, mesh)
  return mesh
}

// The same character can leave the street, board a boat or jump.
export function hideContacts(root) {
  contacts.get(root)?.setDrawRange(0, 6)
}

export function showContacts(actor, shadow, feet) {
  if (!shadow.isMesh) return
  const { root, height, hips } = actor
  const geo = contacts.get(root) || addSoles(root, shadow)
  const { position, color } = geo.attributes
  let k = 4
  for (const a of feet.legs) {
    const yaw = a.yaw - root.rotation.y
    const c = Math.cos(yaw),
      s = Math.sin(yaw)
    const roll = Math.cos(a.pitch),
      lean = Math.sin(a.pitch)
    const x = hips.position.x + a.thigh.position.x + a.tx
    const z = hips.position.z + a.tz
    // Fade the two ends separately so a lifted heel never leaves a print.
    for (let i = 0; i < 4; i++, k++) {
      const gap = height * ((a.sole ?? a.ty) - roll * 0.079 - lean * (i < 2 ? -0.076 : 0.19))
      const alpha = Math.max(0, 1 - 8 * Math.max(0, gap))
      const across = i % 2 ? 0.119 : -0.119
      const along = (i < 2 ? -0.167 : 0.281) * roll - 0.079 * lean
      position.setXYZ(k, height * (x + across * c + along * s), 0, height * (z - across * s + along * c))
      color.setW(k, 0.66 * alpha * alpha)
    }
  }
  geo.setDrawRange(0, 18)
  position.needsUpdate = color.needsUpdate = true
}
