import { Group } from 'three'
import { Frame } from '../places/craft.js'
import { streetSound } from '../sound.js'

const { PI, cos, sin, abs } = Math
const oak = 0x744329,
  dark = 0x44291c,
  iron = 0x392f2a,
  brass = 0xbd873e
// Centre of opening, width, height, long axis, side of swing. The outer
// walls and the reveals belong to the builders of the respective rooms.
const crosby = [
  ['parlour', 'parlour', -44.9, 0.04, 13.75, 1.6, 2.3, 'z', -1],
  ['stair', 'stair', -50, 0.04, 8.9, 1.43, 2.3, 'x', -1],
  ['chamber', 'great chamber', -48.25, 4.04, 8.9, 1.43, 2.3, 'x', -1],
]
const castle = [
  ['service', 'chamberers’ door', 2, 4.2, 2.7, 1.6, 2.35, 'z', -1],
  ['presence', 'Presence Chamber', 4.5, 4.2, 0.5, 2, 2.6, 'x', 1],
  ['gallery', 'gallery', -9, 4.2, -1.5, 2, 2.6, 'z', -1],
  ['closet', 'writing closet', -15, 4.2, 0.5, 1.6, 2.35, 'x', -1],
]

function joinery(root, w, h, fine) {
  const g = new Group()
  root.add(g)
  const b = new Frame(g)
  b.box(w / 2, h / 2, 0, w, h, 0.086, dark, null, 'wood')
  const n = fine ? 3 : 5
  for (const face of [-1, 1]) {
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) * w) / n
      b.box(x, h / 2, face * 0.043, w / n - 0.011, h - 0.02, 0.025, oak + i * 0x030201, null, 'wood')
      if (fine)
        for (let j = 0; j < 3; j++) {
          const y = ((j + 0.5) * h) / 3
          b.box(x, y, face * 0.056, w / n - 0.092, h / 3 - 0.107, 0.032, dark, null, 'wood')
          b.box(x, y, face * 0.068, w / n - 0.115, h / 3 - 0.13, 0.026, 0x935635, null, 'wood')
          b.box(x, y, face * 0.086, w / n - 0.17, h / 3 - 0.19, 0.018, oak, null, 'wood')
        }
    }
    for (const y of [0.2, h - 0.2]) {
      const L = fine ? w * 0.28 : w * 0.73
      b.box(L / 2, y, 0.104 * face, L, 0.071, 0.023, iron)
      b.box(L, y, 0.104 * face, 0.102, 0.102, 0.024, iron, [0, 0, PI / 4])
      for (let i = 0; i < 4; i++)
        b.ball(0.045 + (i * (L - 0.045)) / 3, y, 0.116 * face, 0.019, 0.019, 0.014, brass)
    }
    b.box(w - 0.17, 1.12, face * 0.102, 0.166, 0.196, 0.032, iron, [0, 0, PI / 4])
    for (let j = 0; j < 12; j++) {
      const a = (j * PI) / 6
      b.box(w - 0.17 + 0.073 * cos(a), 1.05 + 0.073 * sin(a), face * 0.144, 0.026, 0.044, 0.025, brass, [
        0,
        0,
        a,
      ])
    }
    b.ball(w - 0.17, 1.13, face * 0.127, 0.034, 0.031, 0.045, brass)
  }
  b.complete()
  return g
}

export function doors(root, house, windsor, opened) {
  return (windsor ? castle : crosby).map(([id, name, x, y, z, w, h, axis, sign]) => {
    const along = axis === 'x',
      angle = along ? 0 : -PI / 2
    const leaf = joinery(root, w - 0.025, h - 0.028, windsor)
    leaf.position.set(x - (along ? w / 2 : 0), y + 0.012, z - (along ? 0 : w / 2))
    const slab = house.box(x, z, along ? w : 0.13, along ? 0.13 : w, y, y + h, 'door')
    const folded = house.box(
      leaf.position.x - (along ? 0 : (sign * w) / 2),
      leaf.position.z - (along ? (sign * w) / 2 : 0),
      along ? 0.11 : w,
      along ? w : 0.11,
      y,
      y + h,
      'door',
    )
    let t = opened[id] ? 1 : 0
    function update(dt) {
      t = Math.max(0, Math.min(1, t + (opened[id] ? 1 : -1) * dt * 2.65))
      leaf.rotation.y = angle + ((sign * PI) / 2) * t * t * (3 - 2 * t)
      slab.off = t > 0.76
      folded.off = !slab.off
    }
    update(0)
    return {
      id,
      name,
      at: [x, y, z],
      update,
      toggle(p, say) {
        const b = opened[id] ? slab : folded
        if (p.x > b.x - 0.29 && p.x < b.X + 0.29 && p.z > b.z - 0.29 && p.z < b.Z + 0.29)
          return say('Stand clear of the door.')
        if (abs(p.y - y) > 0.8) return
        opened[id] = !opened[id]
        streetSound('latch', 1, 0)
      },
    }
  })
}
