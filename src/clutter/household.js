// Household and trade things that stand against a house wall: sea-coal, meal
// sacks, pots of herbs, a hen coop, bee skeps, sheep hurdles, a chopping
// block, oyster shells, tanner's bark and a wash tub.
//
// Each is drawn against a wall at z 0, standing out along +z from the ground
// at y, with x running along the wall about 0. `size` is the room each takes,
// [along the wall, out from it] in metres. All variation comes from r.
import { BufferGeometry, Float32BufferAttribute } from 'three'
import { heap, mul } from '../places/craft.js'
import { mark } from '../things/labels.js'

const { cos, sin, floor, max, min, PI, hypot } = Math
const tau = 2 * PI
const iron = 0x45423e

export const size = {
  coal: [1.2, 0.8],
  sacks: [1.2, 0.6],
  pots: [1.2, 0.45],
  coop: [1.1, 0.75],
  skeps: [1.5, 0.6],
  hurdles: [1.9, 0.5],
  chopping: [1.4, 0.9],
  shells: [1.0, 0.6],
  bark: [1.6, 0.9],
  wash: [1.2, 0.7],
}

const note = (kind, name, text) => ({ kind, name, also: '', note: text })
const notes = {
  coal: note('Fuel', 'A heap of sea-coal', 'Coal brought by ship from Newcastle lies tipped against the wall.'),
  sacks: note('Goods', 'Meal sacks', 'Full sacks of undyed canvas, tied at the neck with cord.'),
  pots: note('Garden', 'Pots of herbs', 'Rosemary, bay and gillyflowers in earthen pots, set where they get the light.'),
  coop: note('Beast', 'A hen coop', 'A slatted coop with a boarded lid and straw inside, where hens are shut up at night.'),
  skeps: note('Garden', 'Bee skeps', 'Hives of coiled straw on a plank bench. The bees give honey and wax.'),
  hurdles: note('Husbandry', 'Wattle hurdles', 'Panels of woven rods on upright stakes. A shepherd sets them up as a fold.'),
  chopping: note('Fuel', 'A chopping block', 'A hatchet stands in the block, with split wood and chips lying round it.'),
  shells: note('Refuse', 'Oyster shells', 'Oyster shells swept up against the wall with a broken pot. A birch broom leans by them.'),
  bark: note('Trade', 'Oak bark', 'Strips of oak bark and a heap of it ground small. Tanners steep hides with it.'),
  wash: note('Work', 'A wash tub', 'A tub of grey water on a stool, with a wooden bat for beating the linen.'),
}

// --- Shapes ------------------------------------------------------------------

const span = (r, a, b) => a + (b - a) * r()
const pick = (r, list) => list[floor(r() * list.length)]

// A turned shape, standing on its own foot at x, y, z. rows are
// [height, radius, shade, shift in x, shift in z]. `shape` alters the radius
// round about. rot tips the whole of it about its foot.
function turned(b, x, y, z, rows, colour, { n = 10, skin = 'base', rot, deep = 1, shape, tile = [1, 1] } = {}) {
  const pos = [], uv = [], index = [], shades = []
  let run = 0
  rows.forEach(([h, rad, shade = 1, ox = 0, oz = 0], j) => {
    if (j) run += hypot(h - rows[j - 1][0], rad - rows[j - 1][1])
    for (let i = 0; i <= n; i++) {
      // The seam is at the back.
      const a = (i / n) * tau + PI
      const k = rad * (shape ? shape(i % n, j, h) : 1)
      pos.push(sin(a) * k + ox, h, cos(a) * k * deep + oz)
      uv.push(((i / n) * tau * 0.25) / tile[0], run / tile[1])
      shades.push(shade)
      if (i && j) {
        const q = j * (n + 1) + i
        index.push(q - n - 2, q - n - 1, q, q - n - 2, q, q - 1)
      }
    }
  })
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  b.add(g, x, y, z, 1, 1, 1, colour, rot, skin)
  const c = b.bins.get(skin).color, start = c.length - shades.length * 3
  shades.forEach((s, i) => {
    for (let k = 0; k < 3; k++) c[start + i * 3 + k] *= s
  })
  g.dispose()
}
// A four-sided face of one colour, its picture laid at about true size.
const quad = (b, p, q, s, t, colour, skin = 'base') => {
  const uv = skin === 'wood' ? undefined : skin === 'straw' ? [0.2, 0.2] : [0.3, 0.3]
  b.face(p, q, s, t, colour, skin, uv)
}
const add = (p, q, k = 1) => [p[0] + q[0] * k, p[1] + q[1] * k, p[2] + q[2] * k]
// A leaf or a chip: a small diamond from `at` along `way`, `wide` across.
function leaf(b, at, way, wide, colour, skin = 'base') {
  const side = [way[2] - way[1] * 0.3, 0.2 * way[0], -way[0] + way[1] * 0.3]
  const k = wide / (hypot(...side) || 1) / 2
  const mid = add(at, way, 0.5)
  quad(b, at, add(mid, side, k), add(at, way), add(mid, side, -k), colour, skin)
}

// --- The pieces ----------------------------------------------------------------

export function coal(b, y, r) {
  mark(b, 0, y + 0.2, 0.4, 0.55, notes.coal)
  const s = r() < 0.5 ? -1 : 1
  const black = [0x1d1c1b, 0x2b2927, 0x121211, 0x3d3a36]
  const x = -s * 0.14, z = 0.37, high = span(r, 0.27, 0.34)
  heap(b, x, y, z, 0.32, high, 0x1b1a19, r)
  // Lumps over the face of the heap and round its foot.
  for (let i = 0; i < 36; i++) {
    const a = r() * tau, out = 0.12 + r() * 0.98
    const d = i < 6 ? span(r, 0.09, 0.13) : span(r, 0.04, 0.08)
    const h = max(0, high * (0.98 - out))
    b.oval(
      max(-0.53, min(0.53, x + cos(a) * 0.33 * out)),
      y + h + d * 0.2,
      max(0.07, min(0.72, z + sin(a) * 0.27 * out + (i < 6 ? 0.08 : 0))),
      d, d * span(r, 0.6, 0.9), d * span(r, 0.7, 1.1), pick(r, black), [r() * 3, r() * 3, r() * 3])
  }
  const oak = pick(r, [0x8b7a62, 0x796a55])
  if (r() < 0.55) {
    // A wooden shovel leant on the wall beside it.
    const foot = [s * 0.4, y + 0.02, 0.46], top = [s * 0.45, y + 1.02, 0.035]
    const way = [top[0] - foot[0], top[1] - foot[1], top[2] - foot[2]]
    const neck = add(foot, way, 0.29)
    const w = 0.12
    quad(b, add(foot, [-w, 0, 0]), add(foot, [w, 0, 0]), add(neck, [w * 0.85, 0, 0]), add(neck, [-w * 0.85, 0, 0]), oak, 'wood')
    quad(b, add(foot, [-w, 0, -0.022]), add(foot, [w, 0, -0.022]), add(neck, [w * 0.85, 0, -0.022]), add(neck, [-w * 0.85, 0, -0.022]), 0x5c4f40, 'wood')
    // Raised sides.
    for (const e of [-1, 1]) b.beam(add(foot, [e * w, 0, 0.01]), add(neck, [e * w * 0.85, 0, 0.01]), 0.025, 0.035, oak)
    b.beam(add(foot, way, 0.26), top, 0.036, 0.036, oak)
    b.beam(add(top, [-0.07, 0, 0]), add(top, [0.07, 0, 0]), 0.035, 0.035, oak)
    // Coal dust on the blade.
    for (let i = 0; i < 5; i++) b.oval(foot[0] + span(r, -0.07, 0.07), y + 0.05 + r() * 0.04, 0.45 - r() * 0.02, 0.04, 0.03, 0.04, pick(r, black))
  } else {
    basket(b, s * 0.37, y - 0.012, 0.34, 0.17, 0.28, r)
    for (let i = 0; i < 9; i++)
      b.oval(s * 0.37 + span(r, -0.1, 0.1), y + 0.25 + r() * 0.045, 0.34 + span(r, -0.1, 0.1), 0.085, 0.06, 0.08, pick(r, black), [r() * 3, r() * 3, 0])
  }
}
// A round wicker basket.
function basket(b, x, y, z, rad, h, r) {
  const rows = [[0, 0.02]]
  const n = 4
  for (let j = 0; j < n; j++) {
    const at = (j / n) * h, k = rad * (0.78 + 0.25 * (j / n))
    rows.push([at, k - 0.008, 0.6], [at + h / n / 2, k + 0.008, 1])
  }
  rows.push([h, rad * 1.03, 0.6], [h + 0.02, rad * 1.07, 1.1], [h, rad * 0.93, 0.6], [h * 0.55, rad * 0.8, 0.4])
  turned(b, x, y, z, rows, pick(r, [0xb0a080, 0x9d8d70]), { n: 10, skin: 'straw', tile: [2, 2], shape: (i, j) => 1 + (i % 2 ? 0.035 : -0.035) * (j % 4 < 2 ? 1 : -1) })
}

export function sacks(b, y, r) {
  mark(b, 0, y + 0.4, 0.3, 0.6, notes.sacks)
  const s = r() < 0.5 ? -1 : 1
  const canvas = () => pick(r, [0xb9ac8f, 0xa99c82, 0xc2b598, 0x9e927a])
  // Two that stand, leaning on the wall.
  sack(b, -s * 0.37 + span(r, -0.02, 0.02), y, 0.29, span(r, 0.72, 0.82), span(r, 0.175, 0.195), canvas(), r, [-0.13, span(r, -0.3, 0.3), s * 0.03])
  sack(b, -s * 0.01, y, 0.28, span(r, 0.62, 0.73), span(r, 0.17, 0.19), canvas(), r, [-0.15, span(r, -0.3, 0.3), -s * span(r, 0.02, 0.09)])
  // One slumped beside them.
  slumped(b, s * 0.35, y, 0.33, canvas(), r, s)
  if (r() < 0.5) {
    // A fourth, small, laid in front between them.
    const x = -s * 0.2
    turned(b, x - 0.17, y + 0.085, 0.47, [[0, 0.005], [0.02, 0.07], [0.09, 0.105], [0.2, 0.1], [0.28, 0.08], [0.33, 0.026, 0.7], [0.38, 0.05]], canvas(),
      { n: 10, skin: 'cloth', deep: 0.95, rot: [0, 0, -PI / 2 + 0.03], shape: () => 1 + span(r, -0.07, 0.07), tile: [0.54, 0.45] })
  }
}
// An upright sack: a broad settled foot, creases, a tied neck and its ears.
function sack(b, x, y, z, h, rad, colour, r, rot) {
  const rows = [
    [0, 0.02, 0.6], [0.015, 0.92, 0.7], [0.1, 1.1, 0.95], [0.26, 1.06, 1], [0.44, 0.93, 0.98],
    [0.6, 0.98, 1.05], [0.72, 0.86, 1], [0.8, 0.52, 0.9], [0.855, 0.24, 0.65], [0.9, 0.3, 0.9], [1, 0.52, 1.02], [0.975, 0.03, 0.6],
  ].map(([k, w, shade], j) => [k * h, w * rad, shade, j > 3 && j < 9 ? span(r, -0.014, 0.014) : j > 8 ? span(r, -0.04, 0.04) : 0, 0])
  const folds = Array.from({ length: 12 }, () => span(r, -0.09, 0.09))
  turned(b, x, y - 0.012, z, rows, colour, {
    n: 12, skin: 'cloth', rot, deep: 0.8, tile: [0.54, 0.45],
    shape: (i, j) => 1 + (j < 2 ? 0 : folds[i] * (j % 3 ? 1 : 0.4)) + (j > 8 ? (i % 2 ? 0.34 : -0.25) : 0),
  })
  // The cord round the neck.
  turned(b, x, y - 0.012, z, [[0.838 * h, rad * 0.255], [0.855 * h, rad * 0.32], [0.872 * h, rad * 0.265]], 0x6e5c40, { n: 9, rot, deep: 0.82 })
}
// A sack that has sagged: wide at the foot, its upper part fallen to one side.
function slumped(b, x, y, z, colour, r, s) {
  const rad = span(r, 0.185, 0.2)
  const rows = [
    [0, 0.02, 0.6, 0], [0.02, 0.98, 0.7, 0], [0.09, 1.16, 0.95, 0], [0.19, 1.05, 1, 0.008], [0.29, 0.86, 0.95, 0.02],
    [0.36, 0.74, 1.06, 0.04], [0.42, 0.45, 0.9, 0.08], [0.43, 0.2, 0.65, 0.11], [0.43, 0.28, 0.95, 0.135], [0.39, 0.4, 1, 0.175], [0.385, 0.03, 0.6, 0.165],
  ].map(([h, w, shade, ox]) => [h, w * rad, shade, s * ox * 0.6 - s * 0.03, 0])
  const folds = Array.from({ length: 12 }, () => span(r, -0.11, 0.11))
  turned(b, x - s * 0.015, y - 0.012, z, rows, colour, {
    n: 12, skin: 'cloth', deep: 0.95, tile: [0.54, 0.45],
    shape: (i, j) => 1 + (j < 2 ? 0 : folds[i] * (j % 2 ? 1 : 0.3)) + (j > 7 ? (i % 2 ? 0.3 : -0.2) : 0),
  })
}

export function pots(b, y, r) {
  mark(b, 0, y + 0.25, 0.22, 0.55, notes.pots)
  const plank = r() < 0.55
  if (plank) {
    const wood = pick(r, [0x8b7d6a, 0x776955])
    b.box(0, y + 0.085, 0.21, 1.14, 0.045, 0.3, wood, [0, span(r, -0.015, 0.015), 0], 'wood')
    for (const x of [-0.45, 0.45]) b.box(x, y + 0.025, 0.21, 0.14, 0.085, 0.28, 0x8d857a, [0, span(r, -0.15, 0.15), 0], 'wood')
  }
  const n = r() < 0.5 ? 4 : 5
  const kinds = ['rosemary', 'bay', 'gilly', 'rosemary', 'gilly'].slice(0, n)
  for (let i = n - 1; i > 0; i--) {
    const j = floor(r() * (i + 1))
    ;[kinds[i], kinds[j]] = [kinds[j], kinds[i]]
  }
  const each = 1.1 / n
  kinds.forEach((kind, i) => {
    const x = -0.55 + each * (i + 0.5) + span(r, -0.015, 0.015)
    const big = kind === 'bay' ? 1.15 : span(r, 0.75, 1.1)
    const rad = min(each * 0.45, 0.092 * big), h = 0.19 * big
    const at = y + (plank ? 0.105 : -0.012), z = 0.21 + span(r, -0.025, 0.035)
    const clay = pick(r, [0x8e5740, 0x9a6449, 0x7c4c39, 0x87604a])
    turned(b, x, at, z, [[0, 0.01], [0.004, rad * 0.68, 0.8], [h * 0.83, rad * 1.1, 1.08], [h, rad * 1.1, 1.08], [h, rad * 0.88, 0.7], [h * 0.9, rad * 0.86, 0.45], [h * 0.9, 0.005, 0.45]], clay, { n: 8 })
    plant(b, kind, x, at + h * 0.9, z, rad, r)
  })
}
function plant(b, kind, x, y, z, rad, r) {
  const around = (k) => {
    const a = r() * tau, d = r() * k
    return [x + cos(a) * d, y, z + sin(a) * d * 0.8]
  }
  if (kind === 'rosemary') {
    for (let i = 0; i < 8; i++) {
      const foot = around(rad * 0.6), h = span(r, 0.13, 0.27)
      const tip = [foot[0] + (foot[0] - x) * 0.9 + span(r, -0.02, 0.02), y + h, foot[2] + (foot[2] - z) * 0.9]
      b.rod(foot, tip, 0.004, 0x55493a, 3)
      const green = pick(r, [0x5c6b56, 0x4f604c, 0x6d7a66])
      for (let j = 0; j < 6; j++) {
        const p = add(foot, [tip[0] - foot[0], tip[1] - foot[1], tip[2] - foot[2]], 0.2 + j * 0.14)
        const a = r() * tau
        leaf(b, p, [cos(a) * 0.028, 0.03, sin(a) * 0.028], 0.011, green)
      }
    }
  } else if (kind === 'bay') {
    b.rod([x, y, z], [x, y + 0.24, z], 0.009, 0x4d3f30, 4)
    for (let i = 0; i < 48; i++) {
      const a = r() * tau, up = r()
      const d = rad * (1 - 0.6 * up) * span(r, 0.2, 1)
      const p = [x + cos(a) * d, y + 0.1 + up * 0.28, z + sin(a) * d * 0.8]
      leaf(b, p, [cos(a) * 0.045, span(r, 0.0, 0.05), sin(a) * 0.035], 0.033, pick(r, [0x3f5233, 0x4a5c38, 0x34462c]))
    }
  } else {
    // Gillyflowers going over: grey-green leaves, leaning stems, few heads.
    for (let i = 0; i < 30; i++) {
      const a = r() * tau
      leaf(b, around(rad * 0.7), [cos(a) * 0.06, span(r, 0.02, 0.08), sin(a) * 0.045], 0.018, pick(r, [0x73806a, 0x687556, 0x8a8060]))
    }
    for (let i = 0; i < 6; i++) {
      const foot = around(rad * 0.4), a = r() * tau, out = span(r, 0.02, 0.085)
      const tip = [x + cos(a) * out, y + span(r, 0.1, 0.2), z + sin(a) * out * 0.7]
      b.rod(foot, tip, 0.004, 0x687556, 3)
      const bloom = i < 4 ? pick(r, [0x8e5260, 0x97666a, 0x7d3f49]) : 0x7a6647
      b.oval(tip[0], tip[1], tip[2], 0.04, 0.026, 0.038, bloom, [r(), r() * 3, r()])
    }
  }
}

export function coop(b, y, r) {
  mark(b, 0, y + 0.3, 0.38, 0.55, notes.coop)
  const w = span(r, 0.88, 0.96), x0 = -w / 2, x1 = w / 2, back = 0.07, front = 0.6
  const hb = span(r, 0.62, 0.68), hf = span(r, 0.46, 0.52)
  const wood = pick(r, [0x857762, 0x776a58, 0x928470]), rod = pick(r, [0x8a7356, 0x7b6750])
  // Corner posts and rails.
  for (const x of [x0, x1])
    for (const [z, h] of [[back, hb], [front, hf]]) b.box(x, y + h / 2 - 0.01, z, 0.045, h + 0.01, 0.045, wood, null, 'wood')
  for (const h of [0.035, 0.24]) {
    b.box(0, y + h, front, w, 0.035, 0.03, wood, null, 'wood')
    for (const x of [x0, x1]) b.box(x, y + h, (back + front) / 2, 0.03, 0.035, front - back, wood, null, 'wood')
  }
  b.beam([x0, y + hf - 0.02, front], [x1, y + hf - 0.02, front], 0.035, 0.035, wood)
  // Wicker uprights in front and at the ends.
  const n = 13
  for (let i = 1; i < n; i++) {
    const x = x0 + (w * i) / n
    b.rod([x, y, front], [x + span(r, -0.012, 0.012), y + hf - 0.02, front], 0.01, rod, 4)
  }
  for (const x of [x0, x1])
    for (let i = 1; i < 7; i++) {
      const z = back + ((front - back) * i) / 7
      b.rod([x, y, z], [x, y + hb + ((hf - hb) * i) / 7 - 0.01, z], 0.01, rod, 4)
    }
  // The back and the floor are dark inside.
  b.box(0, y + hb / 2 - 0.01, back - 0.02, w, hb, 0.015, 0x4b4034, null, 'wood')
  b.box(0, y + 0.01, (back + front) / 2, w - 0.02, 0.03, front - back - 0.02, 0x4b4034, null, 'wood')
  // Boards of the lid, sloping to the front, and two battens over them.
  const slope = (z) => y + hb + 0.015 + ((hf - hb) * (z - back)) / (front - back)
  const boards = 6, each = (w + 0.1) / boards
  for (let i = 0; i < boards; i++) {
    const x = -(w + 0.1) / 2 + each * (i + 0.5), far = front + span(r, 0.05, 0.085)
    b.beam([x, slope(0.02), 0.02], [x, slope(far), far], 0.022, each - 0.012, pick(r, [wood, 0x8a7d6b, 0x6f6252]))
  }
  for (const z of [0.16, 0.5]) b.beam([x0 - 0.05, slope(z) + 0.02, z], [x1 + 0.05, slope(z) + 0.02, z], 0.02, 0.045, wood)
  // Straw on the floor and poking out between the rods.
  heap(b, span(r, -0.15, 0.15), y, 0.38, 0.22, 0.13, 0x8f7c50, r)
  for (let i = 0; i < 90; i++) {
    const spill = i > 45
    const p = [span(r, x0, x1) * 0.93, y + (spill ? 0.004 + r() * 0.015 : 0.03 + r() * 0.13), spill ? span(r, 0.54, 0.68) : span(r, 0.35, 0.59)]
    const a = r() * tau, l = span(r, 0.06, 0.13)
    leaf(b, p, [cos(a) * l * 0.8, spill ? 0.006 : span(r, -0.02, 0.06), sin(a) * l * 0.35 + (spill ? 0 : 0.04)], 0.009, pick(r, [0xc4ab72, 0xa8925f, 0xd2bd86]))
  }
}

export function skeps(b, y, r) {
  mark(b, 0, y + 0.55, 0.3, 0.7, notes.skeps)
  const wood = pick(r, [0x857762, 0x776a58]), top = span(r, 0.36, 0.42)
  b.box(0, y + top, 0.31, 1.44, 0.055, 0.42, wood, [0, span(r, -0.012, 0.012), 0], 'wood')
  for (const x of [-0.56, 0.56]) b.box(x + span(r, -0.04, 0.04), y + top / 2 - 0.02, 0.31, 0.09, top, 0.36, 0x756856, [0, span(r, -0.1, 0.1), 0], 'wood')
  const n = r() < 0.65 ? 3 : 2
  for (let i = 0; i < n; i++) {
    const x = n === 3 ? (i - 1) * 0.47 : (i ? 0.33 : -0.33) + span(r, -0.08, 0.08)
    skep(b, x + span(r, -0.02, 0.02), y + top + 0.022, 0.31 + span(r, -0.02, 0.03), span(r, 0.18, 0.212), span(r, 0.37, 0.46), r)
  }
}
function skep(b, x, y, z, rad, h, r) {
  const coils = 7, rows = []
  const out = (t) => rad * Math.sqrt(max(0, 1 - t ** 2.6)) * (0.96 + 0.08 * min(1, t * 3))
  for (let j = 0; j < coils; j++) {
    const a = j / coils, c = (j + 0.5) / coils
    rows.push([a * h, out(a) - 0.012, 0.48], [c * h, out(c) + 0.009, 1.05])
  }
  rows.push([h * 0.985, 0.045, 0.6], [h * 1.03, 0.025, 1], [h * 1.04, 0.002, 0.8])
  turned(b, x, y, z, rows, pick(r, [0xd0c3a0, 0xbcae8c, 0xaa9c80]), { n: 12, skin: 'straw', tile: [0.7, 1.6] })
  // The way in, at the foot.
  b.box(x + span(r, -0.02, 0.02), y + 0.025, z + rad * 0.95, 0.065, 0.04, 0.035, 0x17120d, null, 'base')
}

export function hurdles(b, y, r) {
  mark(b, 0, y + 0.55, 0.25, 0.85, notes.hurdles)
  const n = r() < 0.5 ? 3 : 4, lean = span(r, 0.23, 0.27), s = r() < 0.5 ? -1 : 1
  for (let k = 0; k < n; k++) {
    const w = span(r, 1.6, 1.68), h = span(r, 0.95, 1.08)
    // Each rests against the one behind, set a little aside and askew.
    const x = s * ((k - (n - 1) / 2) * 0.048) + span(r, -0.02, 0.02), tip = span(r, -0.025, 0.025)
    const foot = 0.29 + k * 0.055
    const at = (u, v, off = 0) => [x + u + v * tip, y - 0.015 + v * cos(lean) + max(-0.012, u * tip * 0.4), foot - v * sin(lean) + off]
    const wood = pick(r, [0x8b7b64, 0x786a57, 0x9a8b73])
    const posts = 6
    for (let i = 0; i < posts; i++) {
      const u = -w / 2 + (w * i) / (posts - 1), end = i === 0 || i === posts - 1
      b.beam(at(u, 0), at(u, h + (end ? 0.07 : span(r, 0, 0.04))), end ? 0.05 : 0.032, end ? 0.045 : 0.03, wood)
    }
    const rows = 12
    for (let j = 0; j < rows; j++) {
      const v = 0.09 + ((h - 0.13) * j) / (rows - 1), thick = span(r, 0.032, 0.048)
      const tone = pick(r, [0x8d7a60, 0x6f604c, 0xa08d70, 0x7d6b52])
      let last = null
      for (let i = 0; i < posts; i++) {
        const u = -w / 2 + (w * i) / (posts - 1)
        const off = (i + j) % 2 ? 0.02 : -0.02
        const here = [u + (i === 0 ? -0.04 : i === posts - 1 ? 0.04 : 0), v + span(r, -0.012, 0.012), off]
        if (last) {
          const [u0, v0, o0] = last, [u1, v1, o1] = here
          quad(b, at(u0, v0 - thick / 2, o0), at(u1, v1 - thick / 2, o1), at(u1, v1, o1 + 0.012), at(u0, v0, o0 + 0.012), tone, 'wood')
          quad(b, at(u0, v0, o0 + 0.012), at(u1, v1, o1 + 0.012), at(u1, v1 + thick / 2, o1), at(u0, v0 + thick / 2, o0), tone, 'wood')
        }
        last = here
      }
    }
  }
}

export function chopping(b, y, r) {
  mark(b, 0, y + 0.3, 0.45, 0.65, notes.chopping)
  const s = r() < 0.5 ? -1 : 1
  const x = s * span(r, -0.08, 0.1), z = 0.46, h = span(r, 0.4, 0.48), rad = span(r, 0.18, 0.21)
  const ridge = Array.from({ length: 14 }, () => span(r, -0.08, 0.08))
  turned(b, x, y - 0.015, z, [[0, rad * 1.14, 0.8], [0.07, rad * 1.02], [h * 0.6, rad * 0.97], [h, rad, 1.05]], 0x66574a,
    { n: 14, skin: 'wood', tile: [0.5, 2.2], shape: (i) => 1 + ridge[i] })
  // The cut top: bark rim, pale wood, rings and a crack.
  turned(b, x, y - 0.015, z, [[h, rad], [h + 0.004, rad * 0.9], [h + 0.005, rad * 0.62, 0.7], [h + 0.006, rad * 0.56], [h + 0.007, rad * 0.26, 0.75], [h + 0.008, rad * 0.2], [h + 0.009, 0.004, 0.7]], 0xac9470,
    { n: 14, skin: 'wood', tile: [0.5, 1], shape: (i) => 1 + ridge[i] })
  const top = y - 0.015 + h
  b.box(x - 0.05, top + 0.009, z + 0.07, 0.016, 0.003, rad * 1.1, 0x4a3c2c, [0, span(r, -0.6, 0.6), 0], 'base')
  // The hatchet, its edge sunk in the top and its haft rising to one side.
  const head = [x + s * 0.02, top + 0.05, z]
  quad(b, add(head, [-0.075 * s, -0.062, 0]), add(head, [0.045 * s, -0.062, 0]), add(head, [0.032 * s, 0.065, 0]), add(head, [-0.028 * s, 0.065, 0]), 0x6d6a66)
  b.box(head[0], head[1] + 0.045, head[2], 0.07, 0.085, 0.05, iron, [0, 0, -s * 0.1], 'base')
  b.beam(add(head, [0, 0.04, 0]), add(head, [s * 0.34, 0.2, 0.05]), 0.033, 0.026, 0xa08a6a)
  // Split billets round the foot.
  const billet = (cx, cy, cz, turn, long, roll) => {
    const d = [cos(turn) * long / 2, 0, sin(turn) * long / 2], n = [-sin(turn), 0, cos(turn)]
    const k = span(r, 0.05, 0.068)
    const section = [0, 1, 2].map((i) => {
      const a = roll + (i * tau) / 3
      return add([0, sin(a) * k, 0], n, cos(a) * k)
    })
    const c = [cx, cy, cz], fresh = pick(r, [0xf0dab0, 0xdcc298, 0xffeac4])
    section.forEach((p, i) => {
      const q = section[(i + 1) % 3]
      // One side keeps its bark.
      quad(b, add(add(c, p), d, -1), add(add(c, p), d), add(add(c, q), d), add(add(c, q), d, -1), i ? fresh : 0x6a5a48, 'wood')
    })
    for (const e of [-1, 1]) {
      const [p, q, t] = section.map((p) => add(add(c, p), d, e))
      quad(b, p, q, t, t, 0xe6cca0, 'wood')
    }
  }
  const n = floor(span(r, 7, 10))
  for (let i = 0; i < n; i++) {
    const side = i % 2 ? 1 : -1
    billet(side * span(r, 0.36, 0.5), y + 0.028, span(r, 0.2, 0.68), span(r, -0.9, 0.9), span(r, 0.24, 0.34), PI / 2 + tau * floor(r() * 3) / 3)
  }
  billet(-s * 0.42, y + 0.11, span(r, 0.35, 0.5), span(r, -0.5, 0.5), 0.3, PI / 2)
  billet(span(r, -0.3, 0.3), y + 0.03, 0.14, span(r, -0.3, 0.3), 0.32, -PI / 2 + 0.2)
  for (let i = 0; i < 80; i++) {
    const a = r() * tau, out = span(r, 0.2, 0.55)
    const p = [max(-0.6, min(0.6, x + cos(a) * out * 1.2)), y + 0.003 + r() * 0.012, max(0.06, min(0.83, z + sin(a) * out * 0.8))]
    const t = r() * tau, l = span(r, 0.03, 0.09)
    leaf(b, p, [cos(t) * l, span(r, 0, 0.02), sin(t) * l], l * 0.45, pick(r, [0xbfa57c, 0xa58d68, 0xd1ba90]))
  }
}

export function shells(b, y, r) {
  mark(b, 0, y + 0.15, 0.25, 0.5, notes.shells)
  const s = r() < 0.5 ? -1 : 1
  const x = -s * 0.08, z = 0.25, high = span(r, 0.13, 0.18)
  heap(b, x, y, z, 0.24, high, 0x5f584b, r)
  const shell = (cx, cy, cz, d, tiltX, tiltZ, turn) => {
    const n = 6, out = pick(r, [0x8f8a7d, 0xa9a391, 0x777166, 0x9b9079])
    const inner = pick(r, [0xc4beae, 0xb3ae9e, 0xd0cab8])
    const rim = []
    for (let i = 0; i < n; i++) {
      const a = (i / n) * tau, k = d * span(r, 0.75, 1.15)
      const u = cos(a) * k * 0.62, w = sin(a) * k * 0.45
      const px = u * cos(turn) - w * sin(turn), pz = u * sin(turn) + w * cos(turn)
      rim.push([cx + px, cy + px * tiltZ + pz * tiltX, cz + pz])
    }
    const up = r() < 0.5
    const hump = [cx, cy + d * (up ? 0.2 : -0.14), cz]
    const lift = (p) => add(p, [0, 0.004, 0])
    for (let i = 0; i < n; i++) {
      const p = rim[i], q = rim[(i + 1) % n]
      quad(b, hump, p, q, q, i % 2 ? (up ? out : inner) : up ? 0x857f72 : 0xbab4a3)
      // The pale lip.
      if (i % 2) quad(b, lift(p), lift(q), q, p, inner)
    }
  }
  for (let i = 0; i < 42; i++) {
    const a = r() * tau, o = Math.sqrt(r()) * 1.35
    const d = span(r, 0.06, 0.095)
    const px = x + cos(a) * 0.25 * o, pz = max(0.09, min(0.5, z + sin(a) * 0.2 * o))
    shell(px, y + max(0.012, high * (1.02 - o * o * 0.9)) + r() * 0.015, pz, d,
      span(r, -0.35, 0.35) + (o < 1 ? sin(a) * o * -0.4 : 0), span(r, -0.35, 0.35) + (o < 1 ? -cos(a) * o * 0.4 : 0), r() * tau)
  }
  // A broken pot on its side.
  const jag = Array.from({ length: 11 }, () => r())
  const px = x + span(r, -0.14, 0.14), rows = [[0, 0.015], [0.01, 0.065, 0.8], [0.08, 0.098], [0.14, 0.09], [0.19, 0.082, 1.1], [0.185, 0.068, 0.45], [0.04, 0.07, 0.3]]
  turned(b, px, y + 0.072, 0.4, rows, 0x8a5641, {
    n: 11, rot: [0.1, -s * span(r, 0.6, 1.1), PI / 2 * -s + 0.05], shape: (i, j) => (j === 4 || j === 5 ? 0.94 + jag[i] * 0.14 : j === 3 && jag[i] < 0.4 ? 0.95 : 1),
  })
  // Sherds by it.
  for (let i = 0; i < 4; i++) {
    const p = [px + span(r, -0.14, 0.14), y + 0.006, span(r, 0.46, 0.55)]
    leaf(b, p, [span(r, -0.08, 0.08), 0.02, span(r, -0.03, 0.03)], 0.05, pick(r, [0x8a5641, 0x70432f]))
  }
  // A birch besom, head down, leaning on the wall.
  const foot = [s * 0.36, y - 0.01, 0.36], tip = [s * 0.42, y + 1.2, 0.035]
  const way = [tip[0] - foot[0], tip[1] - foot[1], tip[2] - foot[2]]
  const bind = add(foot, way, 0.3)
  b.beam(add(foot, way, 0.2), tip, 0.032, 0.032, 0x9a8a70)
  for (let i = 0; i < 24; i++) {
    const a = r() * tau, o = Math.sqrt(r())
    const end = [foot[0] + cos(a) * o * 0.12, foot[1] + r() * 0.05, foot[2] + sin(a) * o * 0.075]
    const neck = add(bind, [cos(a) * 0.022, span(r, -0.02, 0.05), sin(a) * 0.022])
    b.rod(end, neck, 0.005, pick(r, [0x66533f, 0x7b664c, 0x554636]), 3)
  }
  for (const k of [0.265, 0.33]) b.rod(add(foot, way, k), add(foot, way, k + 0.02), 0.038, 0x3f3327, 7)
}

export function bark(b, y, r) {
  mark(b, 0, y + 0.3, 0.4, 0.75, notes.bark)
  const s = r() < 0.5 ? -1 : 1
  const outside = [0x625a4e, 0x524a40, 0x756c5c, 0x5c4f40], inside = [0x9a7550, 0x86623f, 0xab8760, 0x8f7052]
  // A curled strip, lying along x, bark side out or in.
  const strip = (cx, cy, cz, long, rad, turn, roll, lift) => {
    const n = 4, open = span(r, 2.4, 3.6)
    const o = pick(r, outside), i = pick(r, inside)
    const [first, then] = r() < 0.62 ? [o, i] : [i, o]
    const shades = [mul(first, 0.8), mul(first, 1.12)]
    // The two ends are torn aslant.
    const skew = [span(r, -0.05, 0.05), span(r, -0.05, 0.05)]
    const at = (u, k, inner) => {
      u += skew[u < 0 ? 0 : 1] * (k / n - 0.5)
      const a = roll + (k / n - 0.5) * open
      const d = rad - (inner ? 0.011 : 0)
      const across = sin(a) * d
      return [cx + u * cos(turn) - across * sin(turn), cy + cos(a) * d - rad * 0.55 + u * lift, cz + u * sin(turn) + across * cos(turn)]
    }
    const ends = [-long / 2, long / 2]
    for (let k = 0; k < n; k++) {
      quad(b, at(ends[0], k), at(ends[1], k), at(ends[1], k + 1), at(ends[0], k + 1), shades[k % 2])
      quad(b, at(ends[0], k, true), at(ends[1], k, true), at(ends[1], k + 1, true), at(ends[0], k + 1, true), then)
      // The pale broken edge at each end.
      for (const u of ends) quad(b, at(u, k), at(u, k + 1), at(u, k + 1, true), at(u, k, true), 0xb89a70)
    }
  }
  // The stack, on two bearers.
  const sx = -s * 0.3
  for (const e of [-0.27, 0.27]) b.box(sx + e, y + 0.02, 0.33, 0.07, 0.07, 0.56, 0x6d5f4d, null, 'wood')
  const courses = [5, 5, 4, 3, 2]
  courses.forEach((n, j) => {
    for (let i = 0; i < n; i++) {
      const z = 0.33 + (i - (n - 1) / 2) * 0.112 + span(r, -0.015, 0.015)
      const long = span(r, 0.5, 0.8)
      strip(sx + span(r, -0.07, 0.07), y + 0.09 + j * 0.068, z, long, span(r, 0.05, 0.075), span(r, -0.12, 0.12), span(r, -1.2, 1.2), span(r, -0.05, 0.05))
    }
  })
  // Ground bark, and a few strips dropped by it.
  const hx = s * 0.37
  heap(b, hx, y, 0.45, 0.3, span(r, 0.24, 0.3), 0x80583a, r)
  for (let i = 0; i < 50; i++) {
    const a = r() * tau, o = span(r, 0.2, 1.1)
    leaf(b, [hx + cos(a) * 0.32 * o, y + 0.008 + max(0, 0.25 * (0.95 - o)), max(0.07, min(0.82, 0.45 + sin(a) * 0.27 * o))],
      [span(r, -0.05, 0.05), span(r, 0, 0.025), span(r, -0.05, 0.05)], 0.022, pick(r, [0xa0744c, 0x6c4830, 0x8e6844]))
  }
  for (let i = 0; i < 3; i++) strip(span(r, -0.35, 0.3), y + 0.022, 0.73 + span(r, -0.05, 0.06), span(r, 0.22, 0.36), 0.045, span(r, -0.45, 0.45), span(r, -0.6, 0.6), 0)
  // A wooden fork leaning on the wall, its tines in the heap.
  const foot = [s * 0.56, y + 0.02, 0.42], top = [s * 0.62, y + 1.25, 0.035]
  const way = [top[0] - foot[0], top[1] - foot[1], top[2] - foot[2]]
  const head = add(foot, way, 0.28), wood = 0xa79373
  b.beam(head, top, 0.036, 0.036, wood)
  b.beam(add(head, [-0.11, 0, 0]), add(head, [0.11, 0, 0]), 0.045, 0.04, wood)
  for (const e of [-0.095, -0.032, 0.032, 0.095]) b.beam(add(head, [e, 0, 0]), add(foot, [e * 1.15, 0, 0.03]), 0.022, 0.022, wood)
}

export function wash(b, y, r) {
  mark(b, 0, y + 0.5, 0.36, 0.55, notes.wash)
  const s = r() < 0.5 ? -1 : 1
  const x = -s * 0.1, z = 0.36, seat = span(r, 0.34, 0.39), rad = span(r, 0.28, 0.3), deep = span(r, 0.28, 0.32)
  const oak = pick(r, [0x8a7a62, 0x766853, 0x958670])
  // The stool.
  const turn = span(r, -0.3, 0.3)
  for (const a of [turn, turn + tau / 3, turn - tau / 3])
    b.beam([x + sin(a) * 0.24, y - 0.015, z + cos(a) * 0.24], [x + sin(a) * 0.15, y + seat, z + cos(a) * 0.15], 0.05, 0.05, 0x6b5d4a)
  b.cyl(x, y + seat, z, 0.22, 0.21, 0.05, oak, 14, null, 'wood')
  // The tub, staved and hooped, with water in it.
  const floorAt = y + seat + 0.025
  turned(b, x, floorAt, z, [[0, 0.02], [0, rad * 0.86], [deep, rad], [deep, rad - 0.03, 0.8], [0.04, rad * 0.86 - 0.035, 0.55]], oak,
    { n: 22, skin: 'wood', tile: [2.2, 0.84], shape: (i) => (i % 2 ? 1 : 0.985) })
  // Dark joints between the staves.
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * tau + 0.1
    b.rod([x + sin(a) * rad * 0.855, floorAt, z + cos(a) * rad * 0.855], [x + sin(a) * rad * 0.993, floorAt + deep, z + cos(a) * rad * 0.993], 0.004, 0x3d3227, 3)
  }
  for (const k of [0.18, 0.78]) {
    const at = rad * (0.86 + 0.14 * k)
    turned(b, x, floorAt, z, [[deep * k - 0.022, at - 0.004], [deep * k - 0.018, at + 0.009], [deep * k + 0.018, at + 0.011], [deep * k + 0.022, at + 0.002]], 0x4b433a, { n: 22 })
  }
  const water = floorAt + deep - 0.05
  b.cyl(x, water, z, rad - 0.035, rad - 0.035, 0.006, 0x747872, 22)
  for (let i = 0; i < 9; i++) {
    const a = r() * tau, o = r() * rad * 0.65
    const k = 0.006 + r() * 0.012
    b.cyl(x + cos(a) * o, water + 0.004, z + sin(a) * o, k, k, 0.006, 0x989a93, 6)
  }
  // A wet shirt hung over the rim: out of the water, over, and down.
  const rim = floorAt + deep, a0 = s * span(r, 0.45, 0.85)
  const path = [
    [rad - 0.17, water - rim - 0.01], [rad - 0.085, water - rim + 0.025], [rad - 0.045, 0.02], [rad - 0.012, 0.035],
    [rad + 0.025, 0.02], [rad + 0.033, -0.07], [rad + 0.02, -0.17], [rad + 0.022, -0.27],
  ]
  const across = 7
  const folds = Array.from({ length: across + 1 }, (_, i) => (i % 2 ? 0.022 : -0.006) + span(r, -0.006, 0.006))
  const hang = Array.from({ length: across + 1 }, () => span(r, -0.07, 0.04))
  const cloth = pick(r, [0xc6c2b4, 0xb5b09f, 0xbdb3a0])
  const at = (i, j) => {
    const [d, h] = path[j]
    const wide = 0.95 + 0.08 * (j % 3)
    const a = a0 + (i / across - 0.5) * wide
    const k = d + (j > 3 ? folds[i] * min(1, (j - 3) / 2) : j === 0 ? folds[i] : 0)
    const drop = j === path.length - 1 ? hang[i] : j === path.length - 2 ? hang[i] * 0.4 : 0
    return [x + sin(a) * k, rim + h + drop + (j > 1 && j < 5 ? max(0, folds[i]) * 0.5 : 0), z + cos(a) * k]
  }
  for (let j = 0; j < path.length - 1; j++)
    for (let i = 0; i < across; i++) {
      const shade = [0xffffff, 0xd8d8d8][i % 2]
      quad(b, at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), shade === 0xffffff ? cloth : 0x9f9a8c, 'cloth')
    }
  // A sleeve trailing lower.
  const sleeve = [...path.slice(2, 6), [rad + 0.035, -0.2], [rad + 0.02, -0.38]]
  const a1 = a0 - s * 0.62
  for (let j = 0; j < sleeve.length - 1; j++) {
    const p = (j, e) => {
      const [d, h] = sleeve[j]
      const a = a1 + e * (0.17 - j * 0.015) - s * j * j * 0.012
      return [x + sin(a) * (d + 0.004), rim + h, z + cos(a) * (d + 0.004)]
    }
    quad(b, p(j, -0.5), p(j, 0.5), p(j + 1, 0.5), p(j + 1, -0.5), j % 2 ? 0xaaa595 : cloth, 'cloth')
  }
  // The bat: a flat paddle with a round handle, stood against the stool.
  const foot = [s * 0.4, y - 0.005, 0.48], tip = [s * 0.29, y + 0.62, 0.4]
  const way = [tip[0] - foot[0], tip[1] - foot[1], tip[2] - foot[2]]
  b.beam(foot, add(foot, way, 0.6), 0.14, 0.04, 0xbba784)
  b.beam(add(foot, way, 0.58), tip, 0.042, 0.034, 0xbba784)
  // Wet on the ground.
  for (let i = 0; i < 3; i++) {
    const k = 0.04 + r() * 0.06
    b.cyl(x + span(r, -0.2, 0.2), y + 0.001 + i * 0.001, z + span(r, 0, 0.18), k, k, 0.002, 0x6c5d47, 9)
  }
}
