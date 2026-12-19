import { Group, MeshLambertMaterial } from 'three'
import { Frame, texture, wind } from './craft.js'
import { grove } from './grove.js'
import { lantern } from '../west/dressing.js'
import { rng } from '../motion.js'

const { PI, ceil } = Math
const sides = [-1, 1]
const oak = 0x805331, heartwood = 0x583421, iron = 0x392f24, brass = 0xe5af62

// The tip points along the lane. The flat part of the board turns
// towards the approaching traveller so the whole name can be read.
function fingerboard(b, name, dir, green) {
  const map = texture(768, 144, (g, w, h) => {
    const r = rng(name.length + 751)
    g.fillStyle = green ? '#233f39' : '#722f23'
    g.fillRect(0, 0, w, h)
    for (let i = 0; i < 570; i++) {
      g.fillStyle = r() < 0.53 ? '#eac59713' : '#1b0f0a18'
      g.fillRect(w * r(), h * r(), 6 + r() * 115, 0.3 + r() * 1.4)
    }
    g.strokeStyle = '#dbac59'
    g.lineWidth = 4
    g.strokeRect(7, 7, w - 14, h - 14)
    g.textAlign = 'center'
    g.fillStyle = '#fff0bc'
    g.font = 'bold 76px Georgia, serif'
    g.fillText(name, w / 2, 96, w - 90)
    for (const x of [29, w - 29]) {
      g.save()
      g.translate(x, h / 2)
      g.rotate(PI / 4)
      g.fillStyle = '#d3a455'
      g.fillRect(-7, -7, 14, 14)
      g.restore()
    }
  })
  const face = b.material('waypost' + dir, new MeshLambertMaterial({
    map, emissiveMap: map, emissive: 0x595144,
  }))
  const x = -0.81, X = 1.66, y = 2.49, h = 0.26, z = 0.22
  b.box((x + X) / 2, y, z - 0.066, X - x, h * 2, 0.132, heartwood, null, 'wood')
  b.wall([x + 0.02, z + 0.003], [X - 0.02, z + 0.003], y - h + 0.025, y + h - 0.025,
    0xffffff, face, null, [1, 1])
  const tip = -1.19
  for (const k of [z, z - 0.132]) {
    const p = [tip, y, k]
    b.face([x, y - h, k], [x, y + h, k], p, p, heartwood)
  }
  for (const s of sides) {
    const Y = y + s * h
    b.beam([tip, y, z - 0.066], [x, Y, z - 0.066], 0.038, 0.135, oak)
    b.beam([x, Y, z - 0.066], [X, Y, z - 0.066], 0.038, 0.139, oak)
    b.beam([tip + 0.095, y, z + 0.004], [x - 0.053, y + s * 0.147, z + 0.004], 0.031, 0.019, brass)
  }
}

// A pair of lamp brackets above the boards, with carved caps and
// diagonal stays. Each face names the place ahead on that approach.
function waypost(b, dir, name, green, lamps, block, gate) {
  // The long name clears the corner house earlier from the abutment.
  const raised = !green && dir > 0
  const x = 4.3 * dir, z = raised ? 0.97 : 3.54 * dir
  block(gate.x + x, gate.z + z, 0.56, 0.56)
  b.local(x, raised ? 0.386 : 0, z, (dir < 0 ? PI : 0) - 0.59, () => {
    b.box(0, 1.965, 0, 0.226, 3.95, 0.223, oak, null, 'wood')
    if (!raised) b.box(0, 0.199, 0, 0.414, 0.419, 0.424, 0xc7b191, null, 'stone')
    for (const y of [0.58, 2.01, 2.94, 3.87])
      b.box(0, y, 0, 0.248, 0.067, 0.242, iron, null, 'metal')
    b.beam([0, 1.69, 0.011], [0.92, 2.24, 0.107], 0.097, 0.092, heartwood)
    b.box(0, 3.978, 0, 0.323, 0.094, 0.331, heartwood, null, 'wood')
    b.cyl(0, 4.123, 0, 0.026, 0.222, 0.213, oak, 4, [0, PI / 4, 0])
    b.ball(0, 4.254, 0, 0.112, 0.114, 0.112, brass, null, 6)
    fingerboard(b, name, dir, green)
    b.local(0, 0.944, 0.029, 0, () => lantern(b, 0, lamps))
  })
}

// A boarded crossing over a covered drain. The top sits flush with
// the walking surface. The continuous bed closes even the narrow joints.
function crossing(b, r) {
  b.box(0, -0.088, 0, 7.85, 0.16, 3.46, 0x352619, null, 'wood')
  const plank = 0.269
  for (let j = -6; j <= 6; j++) {
    const z = j * plank
    const joint = (j % 2 ? -1 : 1) * (1.36 + 0.25 * r())
    for (const s of sides) {
      const end = s * 3.93
      const tint = [0x926644, 0xa77c54, 0x896147, 0xa47545][Math.floor(4 * r())]
      b.box((joint + end) / 2, -0.033, z, Math.abs(end - joint) - 0.011, 0.074,
        plank - 0.009, tint, null, 'wood', [1.59, 0.29])
      for (const x of [s * 3.24, joint + 0.064 * s])
        b.cyl(x, 0.007, z + 0.052 * (r() - 0.5), 0.017, 0.024, 0.008, iron, 6)
    }
  }
  for (const s of sides) {
    // Stone aprons carry the wheel tracks up to the first and last boards.
    for (let j = 0; j < 3; j++) {
      let x = -3.91
      while (x < 3.91) {
        const width = Math.min(3.91 - x, 0.47 + 0.56 * r())
        if (width > 0.035) b.box(x + width / 2, -0.064, s * (1.93 + j * 0.36), width - 0.014,
          0.131, 0.349, j % 2 ? 0xcdba99 : 0xb7a88d, null, 'stone')
        x += width
      }
    }
    for (const x of [s * 3.86, s * 4.28])
      b.box(x, 0.14, 0, 0.429, 0.32, 4.22, 0xb3a189, null, 'stone')
    b.box(s * 4.02, 0.343, 0, 0.88, 0.102, 4.29, 0xe1caaa, null, 'stone')
  }
}

function railing(b, side, start, end, r) {
  const count = ceil((end - start) / 2.31)
  const x = 4.08 * side
  let last
  for (let j = 0; j <= count; j++) {
    const z = start + (end - start) * j / count
    const high = 1.226 + 0.113 * r()
    b.post([x, z], 0, high, 0.149, oak)
    b.box(x, high, z, 0.167, 0.039, 0.169, 0xac8152, null, 'wood')
    if (j) {
      for (const y of [0.557, 1.073])
        b.bar([x, last], [x, z], y, 0.125, 0.083, oak)
      if (Math.abs(z) < 3.5) {
        for (const s of sides) b.beam([x + s * 0.046, 0.812 + s * 0.216, last],
          [x + s * 0.046, 0.812 - s * 0.216, z], 0.074, 0.062, heartwood)
      }
    }
    last = z
  }
}

// Both districts receive identical geometry in the axes of the road.
// Local -Z is north, even when walking back towards London.
export function countryRoad({ root, block, lamps }, gate) {
  const group = gate.group = new Group()
  group.name = 'Country road · ' + gate.id
  root.add(group)
  const b = new Frame(group)
  const green = gate.id === 'shacklewell'
  const seed = green ? 1981 : 2563
  const r = rng(seed)
  const verge = new Group()
  verge.position.set(gate.x, 0, gate.z)
  group.add(verge)
  const plants = grove(verge, seed)
  b.local(gate.x, 0, gate.z, 0, () => {
    crossing(b, r)
    waypost(b, 1, green ? 'Shacklewell' : 'Stoke Newington', green, lamps, block, gate)
    waypost(b, -1, green ? 'Spital Fields' : 'Shacklewell', green, lamps, block, gate)
    for (const side of sides) {
      // On the Stoke road, end the east rail before the house on the bend.
      const start = -11.7, end = !green && side === 1 ? 5.92 : 11.7
      railing(b, side, start, end, r)
      block(gate.x + side * 4.25, gate.z + (start + end) / 2, 0.56, end - start + 0.16, false)
      block(gate.x + side * 4.05, gate.z, 0.93, 4.33, false)
      plants.hedge(side * 4.97, start, side * 4.97, -2.29, 1.32)
      plants.hedge(side * 4.97, 2.28, side * 4.97, end, 1.19)
      for (let j = 0; j < 9; j++) {
        const z = start + r() * (end - start)
        if (Math.abs(z) > 2.38) plants.patch(side * 3.91, z, 0.45, 8)
      }
    }
  })
  b.complete()
  plants.finish()
  for (const mesh of verge.children)
    if (mesh.geometry?.attributes.flex && mesh.material.alphaTest)
      mesh.onBeforeRender = () => plants.update(wind.value)
}
