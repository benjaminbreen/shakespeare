// Bishopsgate is west. The hall faces the forecourt, the stair opens north
// from the parlour and the second way out leads into St Helen’s Close.
// See Crosby-and-Windsor.md and Godfrey's conjectural plan, plate 18.
import { Frame } from '../places/craft.js'
import { finishes, windowLights, vault, bayWindow, screen, floor, surround } from './crosby-craft.js'
import { furnish } from './crosby-rooms.js'
import { plain } from '../places/shell.js'

const half = Math.PI / 2
const stone = 0xffefcf,
  pale = 0xefdcb1,
  shadow = 0x9b846d,
  oak = 0x6c3921
const both = [-1, 1]
const y = 0.04

// The high end of the 53 by 27 foot clear span starts at z=12. Keep the
// eight bays and the extra 13 feet below the gallery independent of the
// compressed court. The secondary ranges and wall thicknesses are reduced.
const west = -44.7,
  east = -36.47,
  north = 12,
  south = 28.15,
  gallery = 32.11
const mid = (east + west) / 2
const span = (south - north) / 8

export function* crosby(site, parts) {
  const { root, house, lamps, chimneys } = site
  const { front, cap, stack, archway, lamp, window } = parts
  const b = new Frame(root)
  b.boards = []
  const fabric = yield* finishes()
  house.anchors = {
    start: [-61.5, 30, half, 0],
    coat: [-53.6, y, 31.64, Math.PI],
    porter: [-55.45, y, 28.8, -1.9],
    keeper: [-42.1, y, 29.6, -1.45],
    screen: [-43.2, y, 28.15],
    hearth: [-37.25, 0.22, 16.25],
    arras: [-39.25, y, 13.1, 0, 4.3, 2.9],
    clerk: [-39.7, y, 14.68, 0],
    man: [-39.32, y, 16.69, 3.35],
    postern: [-46.3, y, 14.6],
    close: [-43.6, y, 5],
    lodging: [-39.8, y, 8],
    kitchen: [-33.1, y, 30],
    landing: [-49, 2.04, 5.5],
    upstairs: [-48.25, 4.04, 10.75],
  }

  // A wall runs between two end coordinates, leaving a full-depth opening
  // in its masonry and collision at every door. The wood screen is separate.
  function wall(ns, fixed, start, end, bottom, top, doors = [], skin = 'stone', tint = stone) {
    const solid = (a, c, lower) => {
      if (c <= a || lower >= top) return
      const center = (a + c) / 2
      const x = ns ? fixed : center,
        z = ns ? center : fixed
      const w = ns ? 0.4 : c - a,
        d = ns ? c - a : 0.4
      b.box(x, (lower + top) / 2, z, w, top - lower, d, tint, null, skin)
      house.box(x, z, w, d, lower, top)
    }
    let a = start
    for (const [v, width, height] of doors) {
      solid(a, v - width / 2, bottom)
      solid(v - width / 2, v + width / 2, bottom + height)
      a = v + width / 2
    }
    solid(a, end, bottom)
  }
  const NS = (...args) => wall(true, ...args)
  const EW = (...args) => wall(false, ...args)
  // Stone rebates on both sides, with a shallow four-centred head above.
  function door(x, z, angle, width, height, level = y) {
    for (const side of both)
      b.local(x, level, z, angle + (side < 0 ? Math.PI : 0), () => surround(b, width, height))
  }

  function foregate() {
    house.room('foregate', 'Crosby Place · Foregate', -56, 27.83, -51.1, 32.17, y, 3.5).open = true
    house.box(-53.55, 16.415, 4.9, 22.83, 0, 9.4)
    house.box(-53.55, 34.585, 4.9, 4.83, 0, 9.4)
    house.box(-53.55, 30, 4.9, 4.34, 3.65, 8.15)
    b.local(-56, 0, 15.75, -half, () => front(b, 21.5))
    b.local(-56, 0, 35.25, -half, () => front(b, 3.5))
    b.local(-53.55, 0, 30, -half, () => {
      const apex = archway(b, 7, 4.9, 2.17, 2.83, 1.33)
      b.box(0, apex + 1.646, 0, 7, 3.292, 4.9, stone, null, 'stone')
      b.box(0, apex + 0.168, 0, 7.22, 0.29, 5.068, pale)
      for (const h of [apex + 0.32, apex + 3.17]) b.box(0, h, 0, 7.37, 0.12, 5.33, stone)
      cap(b, 7.23, 5.18, apex + 3.31, 1.08)
      window(b, 0, apex + 0.871, 2.456, 3.98, 1.91, 6, true)
      for (const s of both) lamp(b, s * 2.995, 3.2, 2.45)
    })
    lamps.push([[-56.51, 2.94, 27.005], 1.52], [[-56.51, 2.94, 32.995], 1.52])
    // Courtyard front of the tenements and an open pair of heavy doors.
    b.local(-51.1, 0, 21.1, half, () => {
      for (let i = -2; i <= 2; i++) {
        for (const h of [3.55, 6.59]) window(b, i * 2.26, h, 0.05, 1.48, 1.72, 3, i === -1, false)
        b.box(i * 2.26 - 1.09, 4.68, 0.05, 0.115, 9.36, 0.15, oak, null, 'wood')
      }
      for (const h of [0.24, 2.86, 5.98, 9.3]) b.box(0, h, 0.04, 11.5, 0.16, 0.18, oak, null, 'wood')
      for (const dx of [-3.7, -0.9, 1.9, 4.2]) window(b, dx, 1.05, 0.079, 1.5, 1.24, 3, false, false)
    })
    for (const s of both) {
      const z = 30 + 2.05 * s
      b.box(-54.77, 1.39, z, 2.15, 2.75, 0.095, oak, null, 'wood')
      for (let i = 0; i < 8; i++)
        b.box(-55.7 + i * 0.27, 1.39, z - s * 0.06, 0.25, 2.71, 0.062, 0x815337, null, 'wood')
      for (const h of [0.34, 1.86, 2.42]) b.box(-54.77, h, z - s * 0.11, 2.1, 0.084, 0.047, 0x392724)
    }
    floor(b, -56, 27.82, -51.1, 32.18, y, 'cobble', 0xd8c6a0)
    floor(b, -51.1, 14.69, -45, 32.16, 0.019, 'cobble', 0xd4c7ae)
    // The conjectural south wing, V, closes the court.
    house.box(-48, 34.555, 6.2, 4.89, 0, 8.1)
    b.box(-48, 4.05, 34.555, 6.2, 8.1, 4.89, 0xdeaa88, null, 'brick')
    b.local(-48, 0, 34.55, 0, () => cap(b, 6.22, 4.98, 8.1, 1.15))
    b.local(-48, 0, 32.11, Math.PI, () => window(b, 0, 1.83, 0.01, 3.19, 4.85, 4))
  }

  function* hall() {
    const hall = house.room('hall', 'Crosby Place · Great hall', -44.9, 11.8, -36.27, south, y, 9.4)
    house.room('passage', 'Screens passage', -45.1, south, -36.27, 32.31, y, 3.47)
    const bay = house.room('bay', 'Great hall · Bay window', -47.8, 16.03, -44.69, 20.08, y, 7.85)
    bay.joins = hall
    NS(-44.9, north, gallery, y, 10.2, [
      [13.75, 1.6, 2.3],
      [north + span * 3, span * 2, 8.35],
      [30, 2.49, 2.97],
    ])
    NS(-36.27, north, gallery, y, 10.2, [[30, 2.13, 2.56]])
    EW(11.8, -45.1, -36.07, y, 10.2)
    EW(32.31, -45.1, -36.07, y, 10.2)
    floor(b, west, north, east, south, y, 'lozenges')
    floor(b, -45.1, south, -36.07, gallery, y, 'stone', 0xd5b68e)
    door(-44.9, 30, -half, 2.49, 2.97)
    door(-36.27, 30, -half, 2.13, 2.56)
    door(-44.9, 13.75, half, 1.6, 2.3)
    // The gallery stops at the last truss. Only the court side has lights.
    b.box(mid, 3.61, 30.1, 8.24, 0.26, 4.05, oak, null, 'wood')
    for (let i = 0; i <= 6; i++) b.box(mid, 3.4, 28.26 + i * 0.62, 8.24, 0.19, 0.135, 0x4a291e, null, 'wood')
    b.box(mid, 9.8, 30.06, 8.24, 0.23, 4.15, 0x56321f, null, 'wood')
    screen(b, house)
    yield* vault(b, mid, north, east - west, span)
    b.local(mid, 0, 22, half, () => cap(b, 21.03, 9.32, 10.16, 2.79))
    for (const s of both) {
      const X = s < 0 ? west : east
      const front = X + s * 0.4
      for (let i = 0; i < 8; i++) {
        if (s < 0 && (i === 2 || i === 3)) continue
        const z = north + span * (i + 0.5)
        const bottom = i < 2 ? 4.99 : 4.07
        b.local(X, bottom, z, -s * half, () => windowLights(b, 1.76, 4.54 + 4.07 - bottom, 2, s < 0 && i < 2))
        if (s > 0 || i >= 4)
          b.local(front, bottom, z, s * half, () => window(b, 0, 0, 0, 1.71, 4.54, 2, i % 3 === 1))
      }
      for (const h of [9.82, 10.16]) b.box(front, h, 22, 0.21, 0.15, 20.8, pale)
      if (s > 0) continue
      for (const z of [29.13, 31.03]) {
        b.local(front, 4.07, z, -half, () => window(b, 0, 0, 0, 1.8, 4.54, 2, false))
        b.local(X, 4.07, z, half, () => windowLights(b, 1.8, 4.54))
      }
      for (const h of [0.32, 3.65]) b.box(front, h, 24.18, 0.23, 0.18, 8.22, pale)
      for (let i = 4; i <= 8; i++) b.box(front - 0.05, 4.87, north + span * i, 0.19, 9.74, 0.13, shadow)
    }
    yield
    bay.sides = bayWindow(b, house, west, north + span * 3, span)
    b.local(-45.1, 0, 28.03, -half, () => lamp(b, 0, 2.91, 0))
    lamps.push([[-45.61, 2.65, 28.03], 2.32])
    b.box(-35.99, 7.15, 16.25, 0.55, 8.99, 1.34, stone, null, 'stone')
    b.local(-36.28, 0, 16.25, half, () => stack(b, 0, 0, 11.25))
    chimneys.push([-36.28, 14.48, 16.56])
  }

  function northRange() {
    house.room('parlour', 'Great parlour', -51.1, 8.88, -44.9, 14.8, y, 3.75)
    house.room('greatChamber', 'Great chamber', -51.1, 8.88, -44.9, 14.6, 4.04, 8.2)
    house.room('vestibule', 'Passage to the Close', -44.9, 4.8, -42.15, 11.8, y, 3.71)
    house.room('lodging', 'North lodging', -42.15, 4.8, -36.27, 11.8, y, 3.71)
    NS(-44.9, 4.94, north, y, 9.15, [[10.4, 1.52, 2.31]])
    NS(-42.15, 5, 11.6, y, 3.92, [[8, 1.33, 2.28]], 'plaster')
    NS(-36.27, 5, 11.6, y, 9.15)
    EW(5, -51.1, -36.07, y, 9.15, [[-43.6, 1.48, 2.36]])
    EW(14.6, -51.1, -45.1, y, 9.15, [[-46.3, 1.39, 2.22]])
    EW(8.9, -51.1, -45.1, y, 4.04, [[-50, 1.43, 2.3]], 'plaster')
    EW(8.9, -51.1, -45.1, 4.04, 9.15, [[-48.25, 1.43, 2.3]], 'plaster')
    NS(-47.4, 5.2, 8.7, y, 9.15, [], 'plaster')
    // The stair occupies the space between the rear of the tenements and the
    // vestibule. Its lower and upper doors are side by side at different heights.
    house.box(-46.25, 6.95, 1.9, 3.5, 0, 9.15)
    staircase(b, house)
    door(-44.9, 10.4, half, 1.52, 2.31)
    door(-42.15, 8, half, 1.33, 2.28)
    door(-43.6, 5, Math.PI, 1.48, 2.36)
    door(-46.3, 14.6, 0, 1.39, 2.22)
    door(-50, 8.9, 0, 1.43, 2.3)
    door(-48.25, 8.9, 0, 1.43, 2.3, 4.04)
    floor(b, -51.12, 8.7, -44.7, 14.8, y, 'wood', 0x98663c)
    floor(b, -45.09, 4.8, -36.47, 11.6, y, 'stone', 0xe6cba5)
    floor(b, -51.11, 8.7, -45.09, 14.4, 4.04, 'wood', 0xb58457)
    b.box(-48.1, 3.885, 11.75, 6.05, 0.29, 5.46, oak, null, 'wood')
    b.box(-40.55, 3.865, 8.4, 8.4, 0.31, 6.47, 0xb18658, null, 'wood')
    b.box(-43.58, 9, 8.3, 14.94, 0.3, 6.59, oak, null, 'wood')
    b.box(-48.07, 9, 13.23, 6.06, 0.3, 3.11, oak, null, 'wood')
    b.local(-43.57, 0, 8.4, 0, () => cap(b, 15.17, 7.39, 9.13, 1.48))
    b.local(-48, 0, 13.25, half, () => cap(b, 3.32, 6.45, 9.13, 1.38))
    stack(b, -46.23, 8.47, 10.44)
    chimneys.push([-46.23, 13.63, 8.47])
    // The south wall of the parlour and great chamber shares the same
    // stacked windows. One upper light is blind where the hall bay returns.
    for (const H of [0, 4]) {
      b.local(-49.06, H + 0.84, 14.4, Math.PI, () => windowLights(b, 2.83, 2.12, 4))
      b.local(-49.06, H + 0.84, 14.8, 0, () => windowLights(b, 2.83, 2.12, 4))
      for (const d of both) {
        b.box(-49.06 + d * 1.64, H + 2.05, 14.91, 0.22, 3.96, 0.29, pale)
        b.box(-49.06 + d * 1.64, H + 0.4, 14.96, 0.32, 0.78, 0.37, shadow)
      }
    }
    b.local(-46.29, 5, 14.4, Math.PI, () => windowLights(b, 1.47, 2.07))
    b.local(-46.29, 5, 14.8, 0, () => window(b, 0, 0, 0, 1.47, 2.07, 2, false))
    b.local(-39.28, 1.06, 5.2, 0, () => windowLights(b, 2.59, 1.99, 4))
    b.local(-49.1, 2.9, 5.2, 0, () => windowLights(b, 1.96, 2.13, 3))
    b.local(-43.6, 0, 4.8, Math.PI, () => {
      lamp(b, -1.09, 2.9, 0)
      for (const h of [0.48, 4.14, 8.02, 9.05]) {
        if (h > 2.4) b.box(0, h, 0.071, 15.04, 0.146, 0.205, pale)
        else for (const d of both) b.box(d * 4.29, h, 0.071, 6.41, 0.145, 0.202, shadow)
      }
      for (const x of [-6.7, -3.1, -1.55, 1.57, 3.93, 6.97]) {
        b.box(x, 4.15, 0.072, 0.182, 8.27, 0.197, pale)
        b.box(x, 0.5, 0.123, 0.314, 1.0, 0.292, shadow)
      }
      for (const x of [-5.1, -2.31, 0, 2.71, 5.48]) window(b, x, 5, 0.046, 1.9, 2.55, 3, x === 0)
      window(b, -4.32, 1.06, 0.03, 2.59, 1.99, 4)
      window(b, 5.48, 2.87, 0.04, 1.96, 2.13, 3)
      for (let i = -7; i <= 7; i++) b.box(i * 0.97, 8.55, 0.053, 0.61, 0.63, 0.139, shadow)
    })
    lamps.push([[-42.51, 2.64, 4.29], 1.8])
  }

  function kitchen() {
    // East wing and wash yard are a proposal. The north side sits behind
    // the existing Crane frontages. The yard has a wall along the map edge.
    house.room('kitchen', 'The kitchen', -36.27, 25.35, -27.2, 32.76, y, 3.85)
    NS(-27.2, 25.15, 32.76, y, 6.42, [], 'brick', 0xf7c19e)
    EW(25.35, -36.07, -27.4, y, 6.42, [], 'plaster')
    EW(32.56, -36.07, -27.4, y, 6.42, [[-31.73, 1.65, 2.37]], 'brick', 0xe2b898)
    NS(-36.27, 32.51, 36.66, 0, 3.27, [], 'brick')
    NS(-27.2, 32.76, 36.66, 0, 3.27, [], 'brick')
    EW(36.46, -36.07, -27.4, 0, 3.27, [], 'brick')
    floor(b, -36.07, 25.55, -27.4, 32.76, y, 'stone', 0xb69770)
    floor(b, -36.07, 32.76, -27.4, 36.31, 0.02, 'cobble', 0xe2cf9f)
    door(-31.73, 32.56, 0, 1.65, 2.37)
    b.box(-31.73, 3.96, 28.93, 8.72, 0.21, 7.19, oak, null, 'wood')
    for (let i = 0; i < 7; i++) b.box(-35.66 + i * 1.31, 3.73, 28.93, 0.181, 0.3, 7.19, oak, null, 'wood')
    b.local(-31.7, 0, 28.94, 0, () => cap(b, 9.14, 8.05, 6.41, 2.3, 0xdfac7b, 'tiles'))
    stack(b, -33.65, 26.12, 6.82)
    chimneys.push([-33.65, 10.04, 26.12])
    for (const x of [-34.04, -29.44]) {
      b.local(x, 1.27, 32.36, Math.PI, () => windowLights(b, 1.72, 1.58, 3))
      b.local(x, 1.27, 32.76, 0, () => window(b, 0, 0, 0.01, 1.72, 1.58, 3, true, false))
    }
  }
  yield
  foregate()
  yield
  yield* hall()
  yield
  northRange()
  yield
  kitchen()
  yield* furnish(b, house, lamps)
  yield
  b.complete(fabric)
  for (const o of root.children)
    if (o.material === fabric.sunlight || o.material === fabric.lights || o.material === fabric.coals)
      o.castShadow = false
}

function staircase(b, house) {
  // The 1566 deed and the two surviving door positions locate the stair.
  // A return flight with ten treads each way fits the shortened north range.
  house.stair(-50, 8.76, y, -50, 6.2, 2.04, 1.56)
  house.stair(-48.25, 6.2, 2.04, -48.25, 8.35, 4.04, 1.56)
  // The camera takes both flights and the landings as one tall room.
  house.well = plain(-50.98, 5.56, -47.67, 8.5, y - 0.03, 8.7)
  house.room('landing', 'The stair', -51.1, 5.1, -47.5, 6.29, 2.04, 8.67).shell = house.well
  house.room('foot', 'Great parlour · Stair', -51.1, 8.68, -49.1, 9.15, y, 6.6).shell = house.well
  house.room('head', 'Great chamber · Stair', -49.12, 8.3, -47.5, 9.15, 4.04, 8.67).shell = house.well
  b.box(-48.29, 3.944, 8.69, 1.59, 0.19, 0.69, oak, null, 'wood')
  b.box(-49.35, 1.935, 5.69, 3.5, 0.21, 1.02, oak, null, 'wood')
  b.box(-49.12, 2.02, 7.48, 0.19, 4.04, 2.55, 0xa47850, null, 'wood')
  house.box(-49.12, 7.48, 0.19, 2.55, 0, 5.04)
  for (const side of both) {
    const x = -49.125 + side * 0.875
    const rise = side < 0 ? 0 : 2
    const pitch = side < 0 ? 0.256 : 0.215
    for (let i = 0; i < 10; i++) {
      const h = rise + y + (i + 0.5) * 0.2,
        z = 6.2 + (side < 0 ? 9.5 - i : i + 0.5) * pitch
      b.box(x, h - 0.013, z, 1.75, 0.174, pitch, 0x825236, null, 'wood')
      b.box(x, h + 0.057, z - 0.013 * side, 1.75, 0.086, pitch + 0.033, 0xb58758, null, 'wood')
    }
    const dx = x + side * 0.741
    for (const h of [0.08, 0.97]) {
      b.beam([dx, rise + h, 7.48 - side * 1.28], [dx, rise + 2 + h, side < 0 ? 6.2 : 8.35], 0.09, 0.087, oak)
    }
  }
  for (let i = 0; i < 9; i++) {
    const h = i * 0.25,
      z = 6.2 + i * 0.269
    b.box(-49.12, h + 2.55, z, 0.075, 1.19, 0.087, oak, null, 'wood')
    b.ball(-49.12, h + 3.14, z, 0.149, 0.14, 0.149, pale)
  }
  b.beam([-49.12, 3.1, 6.2], [-49.12, 5.1, 8.35], 0.11, 0.11, oak)
}
