import * as T from 'three'
import { heightAt } from '../world/ground.js'
import { physical } from '../things/physical.js'

// The dotted guide estimates the first contact with scenery. Travellers
// can still cross its path while the cask is in the air.
export function castGuide(group, world, actor, ui, onGround) {
  const count = 14
  const beads = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({ color: 0xffdf91, transparent: true, opacity: 0.81, depthWrite: false }),
    count,
  )
  const ring = new T.Mesh(
    new T.RingGeometry(0.275, 0.302, 40),
    new T.MeshBasicMaterial({
      color: 0xffdf91,
      transparent: true,
      opacity: 0.87,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  )
  group.add(beads, ring)
  beads.frustumCulled = false
  beads.visible = ring.visible = false
  const tmp = new T.Object3D()
  const up = new T.Vector3(),
    face = new T.Vector3(0, 0, 1)
  return function aim(visible) {
    const p = world.will
    beads.visible = ring.visible = false
    if (!visible || p.props.phase !== 'hold' || p.props.items[p.props.index]?.kind !== 'barrel') return
    const yaw = ui.heading(),
      dx = Math.sin(yaw),
      dz = -Math.cos(yaw)
    const vx = dx * 7.37 + p.vx * 0.34,
      vz = dz * 7.37 + p.vz * 0.34
    // Heights are in the world: Will's ground plus his height above it.
    const origin = heightAt(p.x, p.z) + actor.height * 1.24 + p.y
    const path = { x: p.x, z: p.z }
    let floor = 0,
      samples = 0
    // Match the integration step of the live objects.
    for (let i = 0; i < 90; i++) {
      const t = i / 60
      path.x = p.x + dx * 0.535 + vx * t
      path.z = p.z + dz * 0.535 + vz * t
      if (!onGround(path.x, path.z, physical.barrel.carry.radius)) {
        beads.count = samples
        return
      }
      const y = origin + 2.78 * t - 7.1 * t * (t + 1 / 60)
      const ground = heightAt(path.x, path.z)
      floor = ground
      for (const b of world.road.nearby(path)) {
        if (path.x < b.x - 0.22 || path.x > b.X + 0.22 || path.z < b.z - 0.22 || path.z > b.Z + 0.22) continue
        if (!b.top) {
          beads.count = samples
          return
        }
        // A deck or chest top is measured from the ground it stands on.
        floor = Math.max(floor, ground + b.top)
      }
      if (y <= floor + 0.236) {
        ring.visible = true
        ring.position.set(path.x, floor + 0.025, path.z)
        // Lie in the slope of the ground, or flat on a deck or level ground.
        const gx = floor > ground ? 0 : (heightAt(path.x + 0.3, path.z) - heightAt(path.x - 0.3, path.z)) / 0.6,
          gz = floor > ground ? 0 : (heightAt(path.x, path.z + 0.3) - heightAt(path.x, path.z - 0.3)) / 0.6
        if (gx || gz) ring.quaternion.setFromUnitVectors(face, up.set(-gx, 1, -gz).normalize())
        else ring.rotation.set(-Math.PI / 2, 0, 0)
        break
      }
      if (i > 5 && i % 4 === 0 && samples < count) {
        tmp.position.set(path.x, y, path.z)
        tmp.scale.setScalar(0.022 + 0.006 * Math.sin(8 * world.sim.clock - 0.86 * samples))
        tmp.updateMatrix()
        beads.setMatrixAt(samples++, tmp.matrix)
        beads.instanceMatrix.needsUpdate = true
        beads.visible = true
      }
    }
    beads.count = samples
  }
}
