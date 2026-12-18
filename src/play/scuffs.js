import * as T from 'three'
import { heightAt } from '../world/ground.js'
import { rng } from '../motion.js'
import { wet } from '../places/craft.js'

// A small pool of loose grit, straw and water. Launch in the direction
// of the shoe's last motion so the skid trail keeps going when Will turns.
export function scuffs(parent) {
  const cap = 96,
    random = rng(1610)
  const mesh = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshLambertMaterial(), cap)
  mesh.count = 0
  mesh.frustumCulled = false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  parent.add(mesh)
  const tmp = new T.Object3D(),
    tone = new T.Color()
  const dirt = [0xe6b076, 0xab5c31, 0x865639, 0xe7b85c, 0x9a5727, 0xce9742]
  const pool = Array.from({ length: cap }, () => ({ age: 3 }))
  let cursor = 0
  function strike(kind, s) {
    const skid = kind === 'scuff',
      atRest = kind === 'land'
    const n = skid ? 27 : atRest ? 17 : 9
    const speed = skid ? 0.36 : -0.064
    for (let i = 0; i < n; i++) {
      const p = pool[cursor++ % cap]
      const a = random() * Math.PI * 2,
        energy = 0.4 + random() * 1.36
      p.x = s.x + 0.16 * Math.cos(a)
      // Height above the ground; the ground is read where the grit falls.
      p.y = s.y + 0.04
      p.z = s.z + 0.17 * Math.sin(a)
      p.vx = Math.cos(a) * energy + speed * s.vx
      p.vz = Math.sin(a) * energy + speed * s.vz
      p.vy = 0.6 + 1.84 * random()
      p.age = -(i / n) * (skid ? 0.154 : 0.035)
      p.life = p.vy / 5.9 + 0.136
      p.size = 0.009 + random() ** 2 * 0.025
      p.length = random() < 0.29 ? 2.3 : 0.93
      p.angle = a
      p.color = wet.value > 0.43 ? 0xcce0eb : dirt[i % 6]
    }
  }
  function update(dt) {
    mesh.count = 0
    for (const p of pool) {
      if (p.age >= p.life || p.age > 1) continue
      p.age += dt
      const u = p.age
      if (u < 0 || u > p.life) continue
      const h = Math.max(0.003, u * (p.vy - 5.9 * u))
      const x = p.x + p.vx * u,
        z = p.z + p.vz * u
      tmp.position.set(x, heightAt(x, z) + p.y + h, z)
      tmp.rotation.set(11 * u, p.angle + u * 9, p.angle + 13 * u)
      const k = p.size * (1 - (u / p.life) ** 2)
      tmp.scale.set(k * p.length, k * 0.31, k * 0.72)
      tmp.updateMatrix()
      mesh.setMatrixAt(mesh.count, tmp.matrix)
      mesh.setColorAt(mesh.count++, tone.setHex(p.color))
    }
    mesh.visible = !!mesh.count
    if (mesh.count) mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true
  }
  return { strike, update }
}
