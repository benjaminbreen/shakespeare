import * as T from 'three'
import { Batch } from '../../players/geometry.js'
import { binding } from '../../things/binding.js'
import { finishObject } from '../../things/surfaces.js'

// A prop for any book or gift. Keep it on the hand as the elbow lifts,
// then turn the front board towards the reader. All measurements are
// local to the unscaled rig so the grip also works for a shorter seller.
export function volume() {
  const body = new T.Group()
  const batch = new Batch()
  const { start, end } = binding(batch, 0.137, 0.19, 0.043, 0xffffff, true)
  finishObject(batch, body)
  const mesh = body.children[0]
  const colours = mesh.geometry.attributes.color
  const light = colours.array.slice(3 * start, 3 * end)
  let last
  bind()
  const wrist = new T.Vector3()
  function place(person, mount, strength) {
    body.visible = strength > 0.04
    if (!body.visible) return
    const arm = person.limbs.find((l) => l.d === -1)
    const blend = (a, b) => a + (b - a) * strength
    arm.shoulder.rotation.x = blend(arm.shoulder.rotation.x, -0.24)
    arm.shoulder.rotation.y = blend(arm.shoulder.rotation.y, 0.43)
    arm.shoulder.rotation.z = blend(arm.shoulder.rotation.z, -0.135)
    arm.elbow.rotation.x = blend(arm.elbow.rotation.x, -1.68)
    arm.wrist.rotation.set(-0.28, 0.04, 0.1)
    person.head.rotation.x += 0.13 * strength
    arm.wrist.getWorldPosition(wrist)
    mount.worldToLocal(wrist)
    body.position.copy(wrist)
    body.position.x += 0.038
    body.position.z += 0.071
    body.position.y += 0.112
    body.rotation.set(-0.23, -0.46, -0.14)
    body.scale.setScalar(Math.min(1, strength * 3))
  }
  function free() {
    mesh.geometry.dispose()
    mesh.material.dispose()
    body.removeFromParent()
  }
  function bind(id) {
    const dyes = [0x482135, 0x205448, 0x584027, 0x283553, 0x633423]
    const dye =
      typeof id === 'string' && id !== 'petrarch'
        ? dyes[Array.from(id).reduce((n, c) => n + c.charCodeAt(0), 0) % dyes.length]
        : 0x742120
    if (last === dye) return
    last = dye
    const c = new T.Color(dye)
    for (let i = start; i < end; i++) {
      const value = light[3 * (i - start)]
      colours.setXYZ(i, c.r * value, c.g * value, c.b * value)
    }
    colours.needsUpdate = true
  }
  return { body, place, free, bind }
}
