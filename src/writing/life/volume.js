import * as T from 'three'

// A prop for any book or gift. Keep it on the hand as the elbow lifts,
// then turn the front board towards the reader. All measurements are
// local to the unscaled rig so the grip also works for a shorter seller.
export function volume() {
  const body = new T.Group()
  const cover = new T.MeshStandardMaterial({ color: 0x742120, roughness: 0.85 })
  const gold = new T.MeshStandardMaterial({ color: 0xffcb67, roughness: 0.32, metalness: 0.21 })
  const text = new T.MeshStandardMaterial({ color: 0xe2c289 })
  function add(shape, material, x, y, z) {
    const part = new T.Mesh(shape, material)
    part.position.set(x, y, z)
    body.add(part)
    return part
  }
  function bar(mat, x, y, z, w, h, d) {
    return add(new T.BoxGeometry(w, h, d), mat, x, y, z)
  }
  bar(text, 0, 0, 0, 0.126, 0.181, 0.03)
  for (const side of [-1, 1]) {
    bar(cover, 0, 0, 0.018 * side, 0.137, 0.19, 0.007)
    for (const r of [0, 0.005]) {
      bar(gold, side * (0.059 - r), 0, 0.02155, 0.0015, 0.169 - r * 2, 0.001)
      bar(gold, 0, side * (0.084 - r), 0.02155, 0.118 - r * 2, 0.0015, 0.001)
    }
  }
  bar(cover, -0.066, 0, 0, 0.011, 0.19, 0.04)
  for (const y of [-0.08, -0.05, 0.05, 0.08]) bar(gold, -0.067, y, 0, 0.012, 0.003, 0.042)
  add(new T.TorusGeometry(0.027, 0.0017, 4, 30), gold, 0, 0, 0.022)
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    bar(gold, 0.035 * Math.sin(a), 0.035 * Math.cos(a), 0.022, 0.002, 0.009, 0.001).rotation.z = -a
  }
  for (let i = 0; i < 5; i++) {
    const a = (i * 2 * Math.PI) / 5
    add(new T.SphereGeometry(0.008, 6, 5), gold, 0.013 * Math.sin(a), 0.013 * Math.cos(a), 0.022).scale.z =
      0.2
  }
  bar(gold, 0.066, 0, 0, 0.018, 0.017, 0.046)
  bar(cover, 0.031, -0.096, 0.004, 0.009, 0.037, 0.002)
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
    body.traverse((m) => m.geometry?.dispose())
    for (const mat of [cover, gold, text]) mat.dispose()
    body.removeFromParent()
  }
  function bind(id) {
    const dyes = [0x482135, 0x205448, 0x584027, 0x283553, 0x633423]
    const dye =
      typeof id === 'string' && id !== 'petrarch'
        ? dyes[Array.from(id).reduce((n, c) => n + c.charCodeAt(0), 0) % dyes.length]
        : 0x742120
    cover.color.setHex(dye)
  }
  return { body, place, free, bind }
}
