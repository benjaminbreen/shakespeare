// The crossing is drawn in one local frame. x is distance from Southwark,
// y is City height and z is east of the centre of the roadway.
import * as T from 'three'
import { Frame } from '../places/craft.js'
import { building } from '../places/building.js'
import { sign } from '../places/effects.js'
import { Skyline, skylineMaterial } from '../west/skyline.js'
import { both, tone } from '../south/kit.js'
import { water } from '../south/plan.js'
import { frame } from '../world/thames.js'
import {
  bay,
  bridgeHalf,
  bridgeHeight,
  bridgeCeiling,
  bridgeZ,
  pierHalf,
  shopRows,
  siding,
  spans,
  stoneGate,
  nonsuch,
} from './plan.js'

const { cos, sin, PI } = Math
const level = (d) => bridgeHeight(frame.x + d, bridgeZ)
const gilt = 0xe8ae40,
  red = 0xad3429,
  iron = 0x454450

function pier(b, x) {
  const y = level(x)
  b.box(x, (y + water - 1) / 2, 0, 1.96, y - water + 0.8, 2 * siding, tone.rag, null, 'stone')
  // Timbers round the foot of each pier. Taper the ends into the stream.
  b.box(x, water - 0.1, 0, 2.56, 1.45, 10.8, tone.flint, null, 'stone')
  for (const side of both) {
    for (let i = -4; i <= 4; i++) {
      b.box(x + side * 1.27, water + 0.07, i * 1.32, 0.17, 1.66, 0.17, tone.oak, null, 'wood')
    }
    for (const k of both) {
      const toe = [x, water + 0.6, side * 8.4]
      const root = [x + k * 1.35, water + 0.6, side * 5.4]
      b.face(root, toe, [x, water - 1, toe[2]], [root[0], water - 1, root[2]], tone.greyOak)
      b.face(root, toe, [x, toe[1], root[2]], [x, root[1], root[2]], tone.flint, 'stone')
      b.beam(root, toe, 0.19, 0.17, tone.tar)
    }
    for (const y of [0.22, 0.66]) b.box(x + side * 1.34, water + y, 0, 0.1, 0.14, 10.87, tone.tar, null, 'wood')
  }
}

function arch(b, i) {
  const x = bay * i
  const point = (t, z, ring = 0) => {
    const a = (PI * t) / 14
    const u = x + bay / 2 - (bay / 2 - pierHalf) * cos(a)
    const y = bridgeCeiling(frame.x + u, bridgeZ)
    return [u - ring * cos(a), y + ring * sin(a), z]
  }
  for (let j = 0; j < 14; j++) {
    const p = point(j, siding),
      q = point(j + 1, siding)
    b.face(p, q, point(j + 1, -siding), point(j, -siding), tone.flint, 'stone')
    for (const side of both) {
      const z = side * siding
      b.face(
        point(j, z),
        point(j + 1, z),
        [q[0], level(q[0]) - 0.14, z],
        [p[0], level(p[0]) - 0.14, z],
        tone.rag,
        'stone',
      )
      const f = z + side * 0.02
      b.face(
        point(j, f),
        point(j + 1, f),
        point(j + 1, f, 0.39),
        point(j, f, 0.39),
        j % 2 ? tone.dressing : tone.ashlar,
        'stone',
      )
    }
  }
}

function pavement(b, a, c) {
  const y = level(a),
    Y = level(c)
  b.face([a, y, siding], [c, Y, siding], [c, Y, -siding], [a, y, -siding], 0xe9ddcc, 'cobble')
  for (const side of both) {
    const s = side * siding,
      k = side * (bridgeHalf + 0.17)
    b.beam([a, y - 0.16, s], [c, Y - 0.16, s], 0.29, 0.39, tone.ashlar, 'stone')
    b.beam([a, y + 0.04, k], [c, Y + 0.04, k], 0.14, 0.63, tone.dressing, 'stone')
    // Fill only the breaks between houses, so the river can be seen from
    // the roadway between runs of shops.
    const t = (a + c) / (2 * bay)
    if ([stoneGate, nonsuch, ...shopRows].some(([u, v]) => t > u && t < v)) continue
    b.beam([a, y + 0.42, k], [c, Y + 0.42, k], 0.85, 0.32, tone.rag, 'stone')
    b.beam([a, y + 0.89, k], [c, Y + 0.89, k], 0.14, 0.42, tone.ashlar, 'stone')
  }
}

// The shop fronts look into the street. Their backs project over the stone
// arches on oak braces. An apron closes the gap below each level sill.
function shops(b, near) {
  for (const [start, end, count] of shopRows) {
    const width = ((end - start) * bay) / count
    for (let i = 0; i < count; i++) {
      const x = start * bay + (i + 0.5) * width
      const y = level(x) + 0.1
      for (const side of both) {
        const seed = 1307 + Math.round(x * 37) + side * 145
        const fine = near && (i % 2 ? 1 : -1) === side
        b.local(x, y, side * (bridgeHalf + 0.25), side > 0 ? PI : 0, () => {
          building(b, {
            seed,
            width: width - 0.05,
            depth: 3.8,
            district: 'city',
            levels: 2 + (seed % 2),
            trade: seed % 3 ? 'mercer' : 'goldsmith',
            quality: fine ? 'near' : 'far',
          })
          b.box(0, -0.23, -1.85, width, 0.46, 3.97, tone.oak, null, 'wood')
          if (!near) return
          for (const k of both) {
            const a = k * width * 0.4
            b.beam([a, -1.47, -1.52], [a, -0.37, -3.74], 0.23, 0.24, tone.greyOak)
            b.box(a, -0.43, -2.29, 0.2, 0.23, 3.32, tone.tar, null, 'wood')
          }
          // A river-facing light above a projecting timber beam.
          if (!fine)
            for (const u of [-0.85, 0.85]) {
              b.box(u, 4.36, -3.87, 1.29, 1.55, 0.12, tone.oak, null, 'wood')
              b.box(u, 4.36, -3.94, 1.12, 1.38, 0.05, 0xc9bda3, null, seed % 3 ? 'glass' : 'glow')
              b.box(u, 4.36, -3.99, 0.07, 1.43, 0.06, tone.oak, null, 'wood')
            }
          // Dyed cloths and suspended shop boards above head height.
          if (fine) {
            sign(b, -1.42, seed % 8)
            return
          }
          const dye = [red, 0x446978, 0x9e783e, 0x476349][seed % 4]
          b.box(0, 2.68, 0.5, width * 0.76, 0.05, 1.12, dye, [0.28, 0, 0], 'cloth')
          b.box(0, 2.47, 1.03, width * 0.76, 0.17, 0.035, dye, null, 'cloth')
          b.box(0, 2.4, 1.04, width * 0.76, 0.025, 0.04, gilt, null, 'cloth')
        })
      }
    }
  }
}

function gate(b, [a, c], manor = false) {
  const x = ((a + c) * bay) / 2,
    width = (c - a) * bay,
    half = width / 2
  const y = level(x)
  const top = manor ? 13 : 10.95,
    wall = manor ? tone.wash : tone.rag,
    skin = manor ? 'plaster' : 'stone'
  b.local(x, y, 0, 0, () => {
    // The arch leaves headroom for the chase camera as well as the walker.
    b.box(0, (top + 4.85) / 2, 0, width, top - 4.85, 10.2, wall, null, skin)
    for (const side of both) {
      b.box(0, 1.93, side * 4.03, width, 5.96, 2.22, wall, null, skin)
      for (let j = 0; j < 8; j++) {
        const delta = PI / 16
        const arc = (i) => [0, 3.37 + 1.49 * sin(i * delta), side * 2.92 * cos(i * delta)]
        const p = arc(j),
          q = arc(j + 1)
        const edge = (u, k) => [k * half, u[1], u[2]]
        b.face(edge(p, -1), edge(p, 1), edge(q, 1), edge(q, -1), wall, skin)
        for (const k of both)
          b.face(edge(p, k), edge(q, k), [k * half, 4.9, q[2]], [k * half, 4.9, p[2]], wall, skin)
      }
      const edge = side * (half + 0.05)
      for (const height of manor ? [5.1, 7.83, 10.42, 12.97] : [5.1, 10.88]) {
        b.box(edge, height, 0, 0.23, 0.21, 10.3, manor ? tone.oak : tone.dressing, null, manor ? 'wood' : skin)
        b.box(
          0,
          height,
          side * 5.16,
          width,
          0.21,
          0.19,
          manor ? tone.oak : tone.dressing,
          null,
          manor ? 'wood' : skin,
        )
      }
      for (const h of manor ? [6.5, 9.12, 11.72] : [8.1]) {
        const count = manor ? 5 : 2
        for (let i = 0; i < count; i++) {
          const u = 1.46 * (i - (count - 1) / 2)
          b.box(u, h, side * 5.16, 1.26, 1.87, 0.17, tone.oak, null, 'wood')
          b.box(u, h, side * 5.26, 1.06, 1.63, 0.06, 0xf7efcf, null, i % 2 ? 'glass' : 'glow')
          b.box(u, h, side * 5.32, 0.072, 1.7, 0.09, tone.oak, null, 'wood')
          b.box(u, h + 0.24, side * 5.32, 1.16, 0.07, 0.067, tone.oak, null, 'wood')
          b.box(
            u,
            h - 0.91,
            side * 5.27,
            1.3,
            0.12,
            0.2,
            manor ? gilt : tone.ashlar,
            null,
            manor ? 'metal' : 'stone',
          )
        }
        for (let i = -2; i <= 2; i++) {
          const z = i * 1.41
          b.box(edge, h, z, 0.18, 1.81, 1.11, tone.oak, null, 'wood')
          b.box(edge + 0.1 * side, h, z, 0.04, 1.63, 0.96, 0xc7ccba, null, i % 2 ? 'glass' : 'glow')
          b.box(edge + 0.14 * side, h, z, 0.08, 1.72, 0.06, tone.oak, null, 'wood')
          b.box(edge + 0.14 * side, h + 0.24, z, 0.08, 0.065, 0.97, tone.oak, null, 'wood')
          if (manor) b.box(edge, h - 1.06, z, 0.19, 0.14, 1.24, gilt, null, 'metal')
        }
      }
      for (const k of both) {
        const tx = side * (half - 0.65),
          tz = k * 4.86
        b.cyl(tx, top / 2, tz, 1.33, 1.41, top + 2.7, wall, 8, null, skin)
        for (const h of [4.94, 7.96, top + 1.35])
          b.cyl(tx, h, tz, 1.44, 1.44, 0.29, manor ? tone.oak : tone.dressing, 8, null, manor ? 'wood' : skin)
        if (manor) {
          b.cyl(tx, top + 3.36, tz, 0.055, 1.65, 3.89, iron, 8, null, 'metal')
          b.cyl(tx, top + 5.53, tz, 0.12, 0.18, 0.76, gilt, 8, null, 'metal')
        } else {
          for (let j = 0; j < 8; j++)
            b.box(
              tx + 1.07 * cos((j * PI) / 4),
              top + 1.76,
              tz + 1.07 * sin((j * PI) / 4),
              0.48,
              0.75,
              0.47,
              tone.ashlar,
              [0, (-j * PI) / 4, 0],
              skin,
            )
        }
      }
    }
    if (!manor) {
      for (let i = -4; i <= 4; i++)
        for (const side of both) b.box(side * (half - 0.23), top + 0.36, i * 0.92, 0.55, 0.8, 0.5, wall, null, skin)
    } else {
      for (const side of both)
        b.box(0, top + 1.21, side * 2.61, width + 0.27, 0.22, 6.04, tone.slate, [side * 0.47, 0, 0], 'tiles')
      for (const side of both)
        b.face(
          [side * half, top, -5.3],
          [side * half, top, 5.3],
          [side * half, top + 2.57, 0],
          [side * half, top + 2.57, 0],
          wall,
          'plaster',
        )
    }
  })
}

export function londonBridge(scene) {
  const root = new T.Group()
  root.name = 'London Bridge'
  root.position.set(bridgeZ - frame.z, -frame.y, 0)
  root.rotation.y = -frame.turn
  scene.add(root)
  const b = new Frame(root)
  for (let i = 0; i < spans; i++) {
    if (i) pier(b, i * bay)
    arch(b, i)
  }
  // End abutments close the first and final arch against each quay.
  for (const i of [0, spans]) {
    const x = i * bay,
      y = level(x)
    b.box(x + (i ? -0.48 : 0.48), (water + y - 1) / 2, 0, pierHalf, y - water + 0.78, 9.5, tone.rag, null, 'stone')
  }
  const seams = [0, spans, ...stoneGate, ...nonsuch, ...shopRows.flatMap(([a, c]) => [a, c])].sort((a, b) => a - b)
  for (let i = 1; i < seams.length; i++) pavement(b, seams[i - 1] * bay, seams[i] * bay)
  gate(b, stoneGate)
  gate(b, nonsuch, true)
  b.complete()
  // At the other end of a neighbourhood the ordinary City skyline
  // material shows the same roofs in one draw without all the stall goods.
  const street = new T.LOD()
  street.position.set((bay * spans) / 2, water + 6, 0)
  root.add(street)
  for (const near of [true, false]) {
    const group = new T.Group()
    group.position.copy(street.position).negate()
    const front = near ? new Frame(group) : new Skyline(group)
    shops(front, near)
    front.complete(near ? {} : { skyline: skylineMaterial() }, near)
    street.addLevel(group, near ? 0 : 78, 0.08)
  }
}
