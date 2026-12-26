// Pieces that stand at a wall and belong to no one trade: stone and timber
// for mending, a rail to tie a horse to and its trough. The rest are in
// london/dressing.js and household.js. Each is drawn against a wall at z 0,
// standing out along +z from the ground at y.
import { heap } from '../places/craft.js'
import { mark } from '../things/labels.js'

const { cos, floor, sin, PI } = Math
const iron = 0x2f2622
const note = (kind, name, text) => ({ kind, name, also: '', note: text })
export const notes = {
  rail: note('Post', 'A hitching rail', 'Two posts and a rail with rings, where a rider can tie his horse and go about his business on foot.'),
  trough: note('Water', 'A horse trough', 'Filled by the pail, for horses at the rail and carts going by.'),
  stone: note('Work', 'Mason’s stone', 'Squared stone for mending the wall, which is patched a piece at a time.'),
  timber: note('Work', 'Oak baulks', 'Squared oak laid up on bearers to keep it off the wet ground.'),
  sand: note('Work', 'Sand and lime', 'Heaped for mortar.'),
  spur: note('Post', 'A corner post', 'Set at the corner of a house to take the knocks of cart wheels.'),
}

// Squared blocks in two courses, one slid off, a length of moulding and a
// heap of sand.
export function ashlar(b, y, r) {
  mark(b, 0, y + 0.4, 0.7, 0.8, notes.stone)
  const block = (x, h, z, w, a, c) => b.box(x, y + h, z, w, 0.34, 0.42, c, [0, a, 0], 'stone')
  const tone = () => [0xe6dcc2, 0xd8cdb2, 0xcabfa6][floor(r() * 3)]
  for (const [row, z] of [0.42, 0.9].entries())
    for (let x = -1.2, i = 0; x < 0.45; i++) {
      const w = 0.55 + r() * 0.25
      block(x + w / 2, 0.15, z, w - 0.03, (r() - 0.5) * 0.08, tone())
      if (!row && i < 2) block(x + w / 2 + 0.1, 0.49, z + 0.1, w - 0.05, (r() - 0.5) * 0.2, tone())
      x += w
    }
  b.box(-0.5, y + 0.13, 1.42, 0.6, 0.34, 0.4, tone(), [0.16, 0.5, 0.12], 'stone')
  // The drum of a shaft, on its side.
  b.cyl(0.62, y + 0.17, 1.2, 0.19, 0.19, 0.62, 0xd8cdb2, 12, [0, 0.5, PI / 2], 'stone')
  heap(b, 0.95, y, 0.6, 0.55, 0.36, 0xb7a27c, r)
  mark(b, 0.95, y + 0.2, 0.6, 0.4, notes.sand)
  for (let i = 0; i < 9; i++) {
    const s = 0.05 + 0.09 * r()
    b.box((r() - 0.5) * 2.6, y + s * 0.2, 1 + 0.5 * r(), s * 1.5, s, s, tone(), [r(), r() * 3, r()], 'stone')
  }
}
export function baulks(b, y, r) {
  mark(b, 0, y + 0.35, 0.5, 0.9, notes.timber)
  for (const x of [-1, 1]) b.box(x, y + 0.05, 0.48, 0.12, 0.1, 0.9, 0x6d5d49)
  for (const [h, n] of [[0.22, 4], [0.45, 3], [0.68, 1]])
    for (let i = 0; i < n; i++) {
      const l = 2.7 + r() * 0.6
      b.box((r() - 0.5) * 0.3, y + h, 0.15 + 0.23 * (i + (4 - n) * 0.5) + (r() - 0.5) * 0.02, l, 0.21, 0.21, [0xb08d62, 0x9d8763, 0xc09a68][floor(r() * 3)], [(r() - 0.5) * 0.06, (r() - 0.5) * 0.03, 0])
    }
}
export function hitch(b, y, r) {
  mark(b, 0, y + 0.9, 0.5, 0.8, notes.rail)
  const z = 0.55
  for (const x of [-1, 1]) {
    b.pole(x, y - 0.3, z, 0.085, 1.42, 0x857a6c, [0.02 * (r() - 0.5), r(), 0])
    b.cyl(x, y + 1.02, z, 0.09, 0.09, 0.04, iron, 8)
  }
  // The rail, rubbed pale by reins, and a ring by each post.
  b.rod([-1.16, y + 0.93, z], [1.16, y + 0.9, z], 0.05, 0xa08e74, 8)
  for (const x of [-0.6, 0.6]) {
    b.cyl(x, y + 0.91, z, 0.056, 0.056, 0.05, iron, 8, [0, 0, PI / 2])
    for (let i = 0; i < 7; i++) {
      const p = (k) => [x, y + 0.79 + 0.065 * cos((k / 7) * 2 * PI), z + 0.06 + 0.065 * sin((k / 7) * 2 * PI)]
      b.rod(p(i), p(i + 1), 0.009, iron, 4)
    }
  }
  // An end of rope left tied.
  for (let i = 0; i < 4; i++) b.cyl(0.12 + i * 0.022, y + 0.915, z, 0.06, 0.06, 0.02, 0xb59a68, 8, [0, 0, PI / 2], 'cloth')
  b.rod([0.16, y + 0.88, z + 0.05], [0.2, y + 0.5, z + 0.07], 0.011, 0xb59a68, 4)
}
export function trough(b, y, r) {
  mark(b, 0, y + 0.35, 0.34, 0.6, notes.trough)
  const oak = 0x86745c, wet = 0x5b5040, z = 0.34
  for (const x of [-0.5, 0.5]) b.box(x, y + 0.06, z, 0.16, 0.14, 0.5, 0x9a8f7d, null, 'stone')
  b.box(0, y + 0.15, z, 1.4, 0.06, 0.46, wet)
  for (const s of [-1, 1]) {
    b.box(0, y + 0.33, z + s * 0.23, 1.44, 0.36, 0.05, s > 0 ? oak : wet, [s * 0.08, 0, 0])
    b.box(s * 0.68, y + 0.33, z, 0.05, 0.36, 0.44, oak)
    b.cyl(s * 0.52, y + 0.32, z, 0.265, 0.265, 0.03, iron, 4, [0, PI / 4, 0])
  }
  // Water a hand below the rim, with a little straw on it.
  b.box(0, y + 0.43, z, 1.3, 0.012, 0.42, 0x39433f, null, 'base')
  for (let i = 0; i < 4; i++) b.box((r() - 0.5) * 1.1, y + 0.44, z + (r() - 0.5) * 0.3, 0.12, 0.004, 0.01, 0xc9aa60, [0, r() * 3, 0], 'base')
}
