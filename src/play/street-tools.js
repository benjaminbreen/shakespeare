// The same two-handed props work away from the City. The lane keeps its
// collision boxes in quay coordinates. The actor and the props use world
// metres, even where the whole street has turned through a right angle.
import * as T from 'three'
import { streetProps } from './props.js'
import { lanes } from '../cheap/course.js'
import { toWorld, frame } from '../world/thames.js'
import { streetSound } from '../sound.js'

const positions = {
  bank: [[-2.98, 24.85], [2.78, 22.6], [22.05, 5.19], [-22.56, 4.93]],
  edge: [[-4.53, 11.7], [4.16, 16.3]],
  village: [[-4.35, 6.25], [4.03, -19.6]],
  hamlet: [[-5.78, 3.86], [6.12, 10.2]],
  helen: [[-24.2, 12.28], [5.08, 12.23], [-65.43, -1.61], [12.6, 29.1]],
  magpie: [[5.68, 13.32]],
}

function north(b) {
  const box = { ...b, x: frame.x - b.Z, X: frame.x - b.z, z: frame.z + b.x, Z: frame.z + b.X }
  if (b.parts) Object.defineProperty(box, 'parts', { get: () => b.parts.map(north) })
  return box
}

export function outfit(place, actor, heading, say) {
  if (!positions[place.id]) return
  const bank = place.id === 'bank'
  const items = positions[place.id].flatMap(([x, z]) => [
    ['barrel', ...(bank ? toWorld(x, z) : [x, z])],
    ['pike', ...(bank ? toWorld(x + 0.45, z) : [x + 0.45, z])],
  ])
  const group = new T.Group()
  group.name = 'Casks and pikes'
  if (bank) {
    place.root.updateMatrix()
    group.applyMatrix4(place.root.matrix.clone().invert())
  }
  place.root.add(group)
  const road = lanes(bank ? place.blocks.map(north) : place.blocks, false)
  const will = { index: 0, r: 0.282, d: { height: actor.height * 177 }, vx: 0, vz: 0, angle: 0 }
  const sim = {
    clock: 0, people: [will],
    limits: { minX: -500, maxX: 500, minZ: -500, maxZ: 500 },
  }
  const props = streetProps(group, { sim, will, road, folk: [] }, actor, { heading, say },
    (name, p) => streetSound(name, 0.76, 0, p), place.entries, items)
  props.update = (dt, p, walker) => {
    const { y, angle, vx, vz } = walker
    Object.assign(will, { x: p.x, z: p.z, y, angle, vx, vz })
    sim.clock += dt
    props.step(dt)
    if (props.held) walker.angle = will.angle
  }
  return props
}
