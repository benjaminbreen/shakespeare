// See Cathedral.md. The origin is below the crossing. North is +X and east is +Z.
// Each arm is drawn looking out along its own +Z. The facades use the same convention.
import { Matrix4 } from 'three'
import { mul } from '../places/craft.js'
import { pinnacle, moulding, mullion, LIFT } from '../places/carving.js'

const { PI, sin, cos, abs } = Math
const sides = [-1, 1]
import { cathedralPlan } from '../world/sites.js'
const { eastEnd, westEnd, transept, aisle, high } = cathedralPlan
export { eastEnd }
const caen = 0xfff6d8,
  rag = 0xc9baa2,
  honey = 0xe3cda6,
  chalk = 0xf5e6c4,
  worn = 0xbfa987,
  soot = 0x766653,
  recess = 0x433a35,
  lead = 0x65747e,
  seam = 0x91a0a4,
  gold = 0xd3a44f,
  oak = 0x704127,
  tar = 0x392422

// Keep the fourth opening broader than the later bays, on both sides.
function divisions(length, count, choir) {
  const out = [aisle]
  for (let i = 1; i < count; i++)
    out.push(aisle + ((length - aisle) * (i + (choir && i >= 4 ? 0.2 : 0))) / (count + (choir ? 0.2 : 0)))
  return [...out, length]
}
const eastBays = divisions(eastEnd, 12, true)
const transeptBays = divisions(transept, 4, false)
export const cathedralBlocks = [
  [0, (eastEnd - westEnd) / 2, 2 * aisle + 0.66, eastEnd + westEnd + 0.82],
  [0, 0, 2 * transept + 0.82, 2 * aisle + 0.66],
  [18.3, 27.5, 5.4, 21],
]
for (const side of sides) {
  for (const z of eastBays.slice(1))
    cathedralBlocks.push([side * 16.88, z === eastEnd ? z - 0.75 : z, 2.62, 1.84])
  for (const x of transeptBays.slice(1))
    cathedralBlocks.push([side * (x === transept ? x - 0.75 : x), 16.88, 1.84, 2.62])
  for (const z of [-14.67, -7.16, 7.16, 14.67]) {
    cathedralBlocks.push([side * (transept + 1.2), z, 2.4, 2.02])
  }
  cathedralBlocks.push([side * (transept + 1.51), 0, 3.02, 10.62])
}
for (const x of [-14.67, -7.16, 7.16, 14.67]) cathedralBlocks.push([x, eastEnd + 1.2, 2.02, 2.4])
cathedralBlocks.push([0, -westEnd - 1.51, 10.62, 3.02])

// A strip with independently profiled inner and outer edges. Flat quads keep
// stone mouldings much cheaper than cylinders made for each arch segment.
function band(b, inner, outer, n, c, skin = 'base') {
  // Dressings on the photograph of stone are lifted to stay paler than walls.
  const shade = skin === 'stone' ? [LIFT, LIFT, LIFT, LIFT] : undefined
  let a = inner(0),
    d = outer(0)
  for (let i = 1; i <= n; i++) {
    const q = inner(i / n),
      r = outer(i / n)
    b.face(a, q, r, d, i % 3 === 1 ? mul(c, 0.94) : c, skin, null, shade)
    a = q
    d = r
  }
}
function ring(b, x, y, z, r, w, c, n = 16, rise = 0) {
  const circle = (u, v) => (t) => [x + u * cos(2 * PI * t), y + u * sin(2 * PI * t), v]
  band(b, circle(r - w, z), circle(r, z + rise), n, c)
}
function jewel(b, x, y, z, r, c, n = 12) {
  // Connect opposite sides of an even polygon in strips. Joining
  // semicircles on their diameter would give degenerate end normals.
  const half = (s) => (t) => {
    const a = PI * (1 / n + t * (1 - 2 / n))
    return [x + r * cos(a), y + s * r * sin(a), z]
  }
  band(b, half(-1), half(1), n / 2 - 1, c)
}
function foil(b, x, y, z, r, light = 0x31424a, n = 10) {
  jewel(b, x, y, z, r, light, n)
  ring(b, x, y, z + 0.012, r, 0.21 * r, honey, n, 0.055)
}
function arch(b, x, y, z, r, rise, w, depth, c, round = false, n = 5, fill = null, skin = 'base') {
  for (const s of sides) {
    const course = (width, offset) => (t) => {
      const u = round ? cos(PI * 0.5 * t) : 1 - t * t,
        v = round ? sin(PI * 0.5 * t) : t * (1.24 - 0.24 * t)
      return [x + s * (r + width) * u, y + (rise + width) * v, z + offset]
    }
    const edge = course(0, 0)
    if (fill != null)
      band(b, (t) => [x, y + rise * (round ? sin(PI * 0.5 * t) : t * (1.24 - 0.24 * t)), z], edge, n, fill)
    band(b, edge, course(w, depth), n, c, skin)
  }
}
function line(b, x, y, z, w, h, c, skin = 'base') {
  b.wall([x - w / 2, z], [x + w / 2, z], y, y + h, c, skin, skin === 'stone' ? [LIFT, LIFT, LIFT, LIFT] : undefined)
}

// Recessed lights. Stone is real relief. Exterior glass stays cool and dark
// even when the shop windows below light up in the evening.
function light(b, x, y, z, w, h, lights = 2, { round = false, deep = false, louvre = false } = {}) {
  const r = w * 0.5,
    rise = round ? r : Math.min(r * 1.49, h * 0.42),
    spring = y + h - rise
  const trim = deep ? 0.24 : 0.15,
    shade = louvre ? 0x24212a : 0x313944,
    // Windows within reach of the eye get chamfered tracery.
    near = y < 8 && !louvre
  arch(b, x, spring, z + 0.025, r, rise, trim, 0.28, worn, round, deep ? 10 : 5, shade, 'stone')
  arch(b, x, spring, z + 0.305, r + trim, rise + trim, trim * 0.62, 0.048, chalk, round, deep ? 10 : 5, null, 'stone')
  line(b, x, y, z + 0.025, w, spring - y + 0.002, shade)
  for (const s of sides) {
    b.box(x + s * (r + trim * 0.72), (y + spring) / 2, z + 0.157, trim * 1.7, spring - y, 0.35, chalk, null, 'stone')
    if (deep) {
      b.cyl(x + s * (r + 0.13), (y + spring) / 2, z + 0.348, 0.094, 0.13, spring - y, chalk, 7, null, 'stone')
      b.box(x + s * (r + 0.13), spring, z + 0.217, 0.46, 0.28, 0.54, chalk, null, 'stone')
    }
  }
  moulding(b, x, y - 0.22, z, w + trim * 4, 0.28, 0.45, chalk, { slope: 0.62 })
  const pitch = w / lights
  const top = lights === 1 ? spring : spring - 0.23
  for (let i = 0; i < lights; i++) {
    const u = x - r + (i + 0.5) * pitch
    if (!louvre) {
      b.wall(
        [u - pitch * 0.49, z + 0.05],
        [u + pitch * 0.49, z + 0.05],
        y,
        top,
        [0x738c92, 0x8b9293, 0x677989][i % 3],
        'glass',
        [0.53, 0.53, 0.95, 0.95],
      )
      if (deep) {
        // Leaded divisions and occasional colour survive in the high glass.
        for (let k = 1; k < (top - y) / 1.22; k++) line(b, u, y + k * 1.22, z + 0.075, pitch, 0.057, 0x242129)
        if (lights >= 3) {
          foil(b, u, top - 1.04, z + 0.08, pitch * 0.252, i % 2 ? 0x794341 : 0x2c5366)
          jewel(b, u, top - 1.04, z + 0.146, pitch * 0.115, 0xbb8c4d, 8)
        }
      }
    }
    if (i) {
      const p = u - pitch / 2
      if (near) mullion(b, p, y, top, z + 0.05, deep ? 0.19 : 0.16, deep ? 0.23 : 0.14, chalk)
      else if (deep) b.box(p, (y + top) / 2, z + 0.142, 0.154, top - y, 0.245, chalk, null, 'stone')
      else line(b, p, y, z + 0.128, 0.119, top - y, chalk, 'stone')
    }
    if (lights > 1 && !round) {
      const u0 = (pitch - 0.14) * 0.5,
        h0 = Math.min(0.68 * pitch, rise * 0.53)
      arch(b, u, top, z + 0.135, u0, h0, 0.118, 0.078, chalk, false, 4, 0x394757, 'stone')
      if (deep) {
        arch(b, u, top + h0 * 0.32, z + 0.211, u0 * 0.46, h0 * 0.46, 0.069, 0.03, chalk, true, 4)
        for (const s of sides)
          arch(b, u + s * u0 * 0.55, top, z + 0.207, u0 * 0.367, h0 * 0.382, 0.064, 0.031, honey, true, 3)
      }
    }
  }
  if (louvre) for (let k = 0.4; k < spring - y; k += 0.46) line(b, x, y + k, z + 0.091, w, 0.161, 0x68544b)
  if (lights >= 2 && !round) {
    const a = lights > 3 ? r * 0.28 : r * 0.236
    foil(b, x, spring + rise * 0.65, z + 0.131, a, 0x273647, deep ? 18 : 10)
    if (lights >= 3)
      for (const s of sides) {
        const u = x + s * r * 0.52
        foil(b, u, spring + rise * 0.39, z + 0.134, a * 0.72, 0x303b42)
        if (lights === 7) {
          // The seven lights and three eyelets belong to one window.
          arch(b, u, top, z + 0.087, r * 0.423, rise * 0.69, 0.153, 0.067, rag, false, 7)
          b.beam(
            [x + s * r * 0.428, top, z + 0.144],
            [x + s * r * 0.262, spring + rise * 0.661, z + 0.144],
            0.114,
            0.141,
            honey,
            'base',
          )
        }
      }
  }
}

function rose(b, x, y, z, r) {
  b.local(x, y, z, 0, () => {
    b.box(0, 0, -0.017, r * 2.14, r * 2.14, 0.17, soot)
    for (const side of sides) {
      b.box(0, side * r * 1.093, 0.13, r * 2.24, 0.28, 0.51, chalk)
      b.box(side * r * 1.093, 0, 0.13, 0.28, r * 2.24, 0.51, honey)
      for (const t of sides) {
        const a = side * r * 0.87,
          v = t * r * 0.87
        foil(b, a, v, 0.106, r * 0.179, 0x3a4548)
        for (const [u, w] of [
          [side * 0.57, t * 0.95],
          [side * 0.95, t * 0.57],
        ])
          foil(b, u * r, w * r, 0.106, r * 0.077)
      }
    }
    jewel(b, 0, 0, 0.122, r, 0x293942, 64)
    for (const [a, w, v, d, c] of [
      [1.028, 0.065, 0.136, 0.29, rag],
      [1.057, 0.029, 0.426, 0.042, chalk],
      [0.963, 0.034, 0.13, 0.058, soot],
      [0.874, 0.033, 0.2, 0.025, honey],
      [0.547, 0.046, 0.23, 0.065, rag],
      [0.266, 0.032, 0.21, 0.11, chalk],
    ])
      ring(b, 0, 0, v, r * a, r * w, c, 48, d)
    for (let i = 0; i < 12; i++)
      b.local(0, 0, 0, 0, () => {
        b.frame.multiply(new Matrix4().makeRotationZ((i * PI) / 6))
        // The radial bars divide twelve petalled lights and paired foils.
        const c = [0x873e39, 0x345f79, 0x557574][i % 3]
        b.face(
          [0, 0.26 * r, 0.172],
          [0.103 * r, 0.417 * r, 0.172],
          [0, 0.535 * r, 0.172],
          [-0.103 * r, 0.417 * r, 0.172],
          c,
          'base',
        )
        for (const s of sides) {
          b.beam(
            [s * 0.065 * r, 0.25 * r, 0.255],
            [s * 0.14 * r, 0.535 * r, 0.255],
            0.109,
            0.162,
            honey,
            'base',
          )
          b.beam([s * 0.14 * r, 0.515 * r, 0.204], [0, 0.692 * r, 0.204], 0.12, 0.118, rag, 'base')
          foil(b, s * r * 0.095, 0.734 * r, 0.194, 0.098 * r, s > 0 ? 0x7b523e : 0x496477)
        }
        foil(b, 0, 0.417 * r, 0.192, 0.061 * r, 0x98733e)
        b.box(0, 0.902 * r, 0.233, 0.175, 0.42, 0.225, chalk, [0, 0, PI / 4])
      })
    for (let i = 0; i < 6; i++)
      foil(b, cos((i * PI) / 3) * r * 0.143, sin((i * PI) / 3) * r * 0.143, 0.228, r * 0.076, 0x80433c)
    foil(b, 0, 0, 0.24, r * 0.085, 0xc48d4d)
  })
}

// A crocketed spirelet h high standing on y, r across its foot.
function finial(b, x, y, z, h, r, c = chalk) {
  pinnacle(b, x, y - h * 0.667, z, h * 1.667, r, c, { shaft: false })
}
// The unseen sides keep a bare spike.
function spike(b, x, y, z, h, r, c = chalk) {
  b.cyl(x, y + h * 0.5, z, 0.038, r, h, c, 4, [0, PI / 4, 0])
}
function tabernacle(b, x, y, z, rich = false) {
  b.box(x, y + 0.96, z, 1.03, 1.92, 1.03, honey, null, 'stone')
  b.box(x, y + 1.92, z, 1.28, 0.23, 1.28, chalk, null, 'stone')
  if (rich) {
    line(b, x, y + 0.17, z + 0.521, 0.59, 1.08, soot)
    arch(b, x, y + 1.25, z + 0.522, 0.296, 0.46, 0.088, 0.085, chalk, false, 4, soot)
    moulding(b, x, y + 0.12, z + 0.515, 0.66, 0.2, 0.22, chalk)
    for (const s of sides) b.cyl(x + s * 0.436, y + 0.852, z + 0.471, 0.091, 0.121, 1.66, chalk, 6, null, 'stone')
  }
  finial(b, x, y + 1.98, z, 2.71, 0.84, honey)
}

// A flyer is solid masonry between an arc and a sloping coping, open beneath.
// a and q are in the y,z plane. x runs across the thickness of the flyer.
function flyer(b, x, a, q, width) {
  const section = (t, side, top) => [
    x + side * width * 0.5,
    top ? a[0] + 2.82 + t * (q[0] - a[0] - 1.71) : a[0] + (q[0] - a[0]) * (1 - (1 - t) ** 2.2),
    a[1] + (q[1] - a[1]) * t,
  ]
  for (const s of sides)
    band(
      b,
      (t) => section(t, s, false),
      (t) => section(t, s, true),
      7,
      caen,
      'stone',
    )
  band(
    b,
    (t) => section(t, -1, false),
    (t) => section(t, 1, false),
    7,
    chalk,
    'stone',
  )
  b.beam(section(0, 0, true), section(1, 0, true), 0.238, width + 0.217, chalk, 'stone')
}

// Draw the side wall from outside. A pier begins at z=0, the wall plane.
function pier(b, x, rich) {
  const y = 18.6
  for (const [base, top, w, d, c] of [
    [0, 1.24, 1.79, 2.54, 0xd9c9ae],
    [1.24, 5.4, 1.52, 2.32, caen],
    [5.4, 12.5, 1.365, 2.01, 0xf6e8cc],
    [12.5, 17.4, 1.246, 1.78, caen],
    [17.4, y, 1.181, 1.54, caen],
  ]) {
    b.box(x, (base + top) / 2, d * 0.49, w, top - base, d, c, null, 'stone', [w / 2.4, (top - base) / 1.95])
    // A drip course, then a weathered slope back to the thinner stage above.
    b.box(x, top, d * 0.48, w + 0.07, 0.13, d * 0.96, chalk, null, 'stone')
    const inset = top > 17.4 ? 0.1 : top > 12.4 ? 0.26 : top > 5.3 ? 0.25 : top > 1.3 ? 0.33 : 0.23
    moulding(b, x, top - 0.1, d, w + 0.11, 0.52, 0.09, chalk, { slope: 0.8, inset })
  }
  b.box(x, 20.26, 0.77, 1.177, 3.33, 1.42, caen, null, 'stone')
  b.box(x, 21.94, 0.74, 1.413, 0.31, 1.6, chalk, null, 'stone')
  moulding(b, x, 22.03, 1.54, 1.53, 0.3, 0.13, chalk)
  tabernacle(b, x, 22.245, 0.766, rich)
  flyer(b, x, [19.15, 0.21], [26.89, high - aisle - 0.14], 0.749)
  b.box(x, 28.491, high - aisle + 0.159, 0.847, 10.84, 0.54, chalk, null, 'stone')
  moulding(b, x, 33.6, high - aisle + 0.43, 1.056, 0.32, 0.14, chalk, { inset: 0.56 })
  finial(b, x, 33.9, high - aisle + 0.115, 2.37, 0.735)
  if (rich) {
    // Worn stone course ends and a projecting drip over each crypt bay.
    for (let i = 0; i < 3; i++)
      b.box(x + 0.342 * cos(x + 4 * i), 1.8 + i * 1.06, 2.303, 0.598, 0.166, 0.046, i === 1 ? soot : rag, null, 'stone')
    b.box(x, 16.79, 1.959, 0.362, 0.29, 0.934, chalk, [-0.08, 0, 0], 'stone')
    b.box(x, 16.817, 2.389, 0.147, 0.132, 0.124, recess)
  }
}
function crypt(b, x, z, w) {
  light(b, x, 1.13, z, w, 2.62, 2)
  for (let i = -2; i <= 2; i++) {
    b.box(x + (i * w) / 6, 1.963, z + 0.207, 0.051, 1.79, 0.079, 0x453d38)
  }
  b.box(x, 1.883, z + 0.221, w, 0.066, 0.087, 0x413d38)
}
function stringcourses(b, width, choir) {
  const heights = choir ? [0.527, 1.114, 4.69, 5.011, 16.51, 17.16, 17.52] : [0.61, 1.13, 10.94, 16.62, 17.47]
  for (const h of heights) {
    moulding(b, 0, h - 0.13, 0, width + 0.082, 0.27, 0.34, h < 1 ? honey : chalk)
  }
}

function* sideWall(b, length, marks, s, gothic, choir, eave, rich, distant) {
  const span = length - aisle,
    offset = high - aisle
  yield* b.localSteps(s * aisle, 0, (length + aisle) * 0.5, (s * PI) / 2, function* () {
    if (!distant) stringcourses(b, span, choir)
    for (const y of [22.56, eave - 1.27, eave - 0.27, eave])
      moulding(b, s * 3.5, y - 0.15, offset, span + 7, 0.3, 0.34, chalk)
    const station = (z) => s * ((length + aisle) * 0.5 - z)
    if (!distant) light(b, station(11.45), 22.972, offset, 3.15, eave - 24.88, 2)
    for (let i = 1; i < marks.length; i++) {
      if (i % 2 === 1 && !distant) yield
      const x = station((marks[i - 1] + marks[i]) * 0.5)
      const pitch = marks[i] - marks[i - 1]
      const width = pitch * (gothic ? 0.64 : 0.45)
      if (distant) {
        // In the north-east yard the other elevations appear in silhouette.
        // Keep the buttress rhythm and ridge, omit unseen tracery and metalwork.
        line(b, x, 4.4, 0.034, width, 10, 0x38414c)
        line(b, x, 23.04, offset + 0.039, width, 7.41, 0x38414c)
        if (gothic) {
          const u = station(marks[i]) + s * 0.57
          b.box(u, 10.97, 0.764, 1.377, 21.94, 1.574, honey)
          b.beam([u, 21, 0.137], [u, 27.15, offset], 1.212, 0.843, honey, 'base')
          spike(b, u, 21.95, 0.764, 4.496, 0.974)
          spike(b, u, eave, offset, 2.336, 0.702)
        }
      } else if (gothic) {
        light(b, x, choir ? 5.66 : 3.84, 0, width, choir ? 9.86 : 11.36, 3, { deep: rich })
        if (choir) crypt(b, x, 0, 2.271)
        light(b, x, 22.972, offset, width * 0.951, eave - 24.88, 3)
        pier(b, station(marks[i]) + (i === marks.length - 1 ? s * 0.75 : 0), rich)
      } else {
        light(b, x, 3.72, 0, width, 6.22, 1, { round: true })
        foil(b, x, 13.954, 0.048, 1.576, 0x4a5861, 16)
        ring(b, x, 13.954, 0.124, 1.796, 0.243, chalk, 20, 0.206)
        light(b, x, 23.07, offset, width, 7.195, 2)
        const u = station(marks[i]) + s * 0.58
        b.box(u, 8.762, 0.137, 1.18, 17.524, 0.411, caen, null, 'stone')
        b.box(u, eave - 5.411, offset + 0.12, 0.845, 10.822, 0.33, rag)
      }
    }
  })
}

function* arm(b, angle, length, marks, { choir = false, nave = false, north = false, full = false, south = false } = {}) {
  yield* b.localSteps(0, 0, 0, angle, function* () {
    const eave = choir ? 34.21 : 32.57,
      summit = choir ? 43.57 : 39.62
    b.box(0, 8.653, (length + aisle) * 0.5, aisle * 2, 17.666, length - aisle, caen, null, 'stone')
    b.box(
      0,
      (17.37 + eave) * 0.5,
      (length + 8) * 0.5,
      high * 2,
      eave - 17.37,
      length - 8,
      caen,
      null,
      'stone',
    )
    for (const s of sides) {
      const eastAisle = north ? s < 0 : s > 0
      const rich = choir ? s > 0 : north && eastAisle
      yield* sideWall(
        b,
        length,
        marks,
        s,
        choir || (!nave && eastAisle),
        choir,
        eave,
        rich,
        !full && !south && !north && !rich && !(nave && s < 0),
      )
      // Upper pitched roof and the lead over each aisle.
      for (const [u, v, y, h, start] of [
        [s * aisle, s * high, 17.459, 22.038, aisle],
        [s * (high + 0.118), 0, eave - 0.026, summit, 8],
      ]) {
        b.face([u, y, start], [u, y, length], [v, h, length], [v, h, start], lead, 'plaster', [3, 4])
        const count = Math.floor((length - start) / 1.573)
        for (let i = 0; i < count; i++) {
          const z = start + ((i + 0.5) * (length - start)) / count
          b.face(
            [u, y + 0.034, z],
            [u, y + 0.034, z + 0.069],
            [v, h + 0.034, z + 0.069],
            [v, h + 0.034, z],
            seam,
            'base',
          )
        }
        b.beam([u, y, length + 0.07], [v, h, length + 0.07], 0.376, 0.49, honey, 'base')
      }
      const a = [s * high, 17.41, length],
        end = [s * aisle, 17.41, length]
      b.face(a, end, [s * high, 22.038, length], [s * high, 22.038, length], caen, 'stone', [3, 2])
    }
    b.box(0, summit, (length + 8) * 0.5, 0.314, 0.319, length - 7.75, seam)
    b.face(
      [-high, eave, length],
      [high, eave, length],
      [0, summit, length],
      [0, summit, length],
      caen,
      'stone',
      [6, 4.6],
    )
    yield
    b.local(0, 0, length, 0, () => {
      if (choir) eastFront(b)
      else otherFront(b, nave, north, full, south)
    })
  })
}

// Two pairs of corbels, with empty niches. See Schofield's reading of Hollar.
function emptyNiche(b, x, y, z, h) {
  const r = 0.46,
    top = y + h
  line(b, x, y, z + 0.021, 2 * r, h, soot)
  arch(b, x, top, z + 0.021, r, 0.71, 0.14, 0.19, honey, false, 6, soot)
  for (const s of sides) {
    b.box(x + s * 0.525, y + h * 0.5, z + 0.129, 0.127, h, 0.233, chalk)
    b.beam([x + s * 0.704, top, z + 0.166], [x, top + 1.032, z + 0.166], 0.184, 0.245, honey, 'base')
  }
  b.cyl(x, y - 0.24, z, 0.63, 0.24, 0.531, rag, 8)
  b.box(x, y + 0.037, z + 0.14, 1.251, 0.17, 0.891, chalk)
  finial(b, x, top + 0.885, z + 0.174, 0.801, 0.251)
}
function frontPiers(b, east) {
  for (const s of sides)
    for (const inner of [false, true]) {
      const x = s * (inner ? 7.16 : 14.67),
        h = inner ? (east ? 35.5 : 31.991) : 19.193
      for (const [y, top, w, d, c] of [
        [0, 1.412, 1.979, 2.396, 0xe8d8be],
        [1.412, 5.12, 1.77, 2.091, caen],
        [5.12, 12.68, 1.591, 1.89, caen],
        [12.68, 17.498, 1.458, 1.722, 0xfff8e6],
        [17.498, h, 1.38, 1.42, caen],
      ]) {
        b.box(x, (y + top) / 2, d * 0.49, w, top - y, d, c, null, 'stone', [w / 2.42, (top - y) / 1.9])
        b.box(x, top, d * 0.48, w + 0.12, 0.16, d * 0.96, chalk, null, 'stone')
        const inset = top > 17.4 ? 0.25 : top > 12.6 ? 0.3 : top > 5.1 ? 0.19 : top > 1.4 ? 0.2 : 0.3
        moulding(b, x, top - 0.12, d, w + 0.17, 0.58, 0.11, chalk, { slope: 0.8, inset })
      }
      if (east && inner) {
        emptyNiche(b, x, 7.18, 1.878, 3.265)
        emptyNiche(b, x, 20.724, 1.416, 2.47)
        b.box(x, 27.52, 0.762, 1.641, 0.246, 1.693, chalk)
      }
      tabernacle(b, x, h + 0.161, 0.741, east)
    }
}
function eastFront(b) {
  stringcourses(b, aisle * 2, true)
  for (const s of sides) {
    for (const x of [3.47, 10.9]) crypt(b, s * x, 0, 2.672)
    light(b, s * 10.9, 5.71, 0, 4.673, 9.88, 3, { deep: true })
    foil(b, s * 9.29, 18.878, 0.121, 0.926)
  }
  light(b, 0, 5.467, 0, 11.04, 11.278, 7, { deep: true })
  rose(b, 0, 25.488, 0.079, 5.732)
  for (let i = -2; i <= 2; i++) {
    const h = 5.98 - 1.542 * abs(i)
    light(b, i * 1.772, 33.179, 0, 1.105, h, 1)
  }
  moulding(b, 0, 32.12, 0, high * 2, 0.5, 0.56, chalk)
  frontPiers(b, true)
  finial(b, 0, 43.554, 0, 1.625, 0.644)
}

// The pre-Jones portals are conjectural. The north surround takes the square
// flower from a surviving fragment as a motif without assigning its original site.
function portal(b, north) {
  const spring = 5.76,
    r = 3.266
  for (let j = 0; j < 4; j++) {
    const v = 0.093 + j * 0.221,
      u = r + j * 0.389
    arch(b, 0, spring, v, u, u * 0.982, 0.394, 0.219, j % 2 ? honey : rag, true, 11, j === 0 ? recess : null)
    for (const s of sides) {
      const x = s * (u + 0.165)
      b.box(x, 3.211, v, 0.415, 5.221, 0.471, j % 2 ? worn : honey)
      b.cyl(x, 3.159, v + 0.271, 0.189, 0.204, 5.183, chalk, 8)
      for (const y of [1.034, spring]) b.box(x, y, v + 0.213, 0.563, 0.29, 0.637, rag)
    }
  }
  line(b, 0, 0.823, 0.123, 2 * r, spring - 0.821, recess)
  for (let i = -10; i < 10; i++)
    b.box((i + 0.5) * 0.281, 3.243, 0.168, 0.274, 4.928, 0.113, i % 3 ? oak : tar, null, 'wood')
  for (const y of [1.29, 3.23, 5.178])
    for (const s of sides) b.box(s * 1.927, y, 0.238, 1.813, 0.112, 0.084, 0x312a29)
  b.box(0, 3.27, 0.214, 0.17, 5.16, 0.148, tar)
  b.box(0, 5.764, 0.264, 6.51, 0.34, 0.46, worn)
  for (let j = 0; j < 5; j++)
    b.box(0, 0.824 - j * 0.173, 1.47 + j * 0.29, 9.34 + j * 0.318, 0.181, 0.749, rag)
  b.box(0, 0.407, 0.779, 9.31, 0.95, 1.533, worn, null, 'stone')
  if (north) {
    for (let i = -7; i <= 7; i++) {
      const t = i * 0.204,
        x = 4.544 * sin(t),
        y = spring + 4.487 * cos(t)
      b.box(x, y, 1.034, 0.326, 0.326, 0.186, chalk, [0, 0, -t + 0.77])
      b.oval(x, y, 1.128, 0.253, 0.262, 0.158, worn)
    }
    for (const s of sides) ring(b, s * 0.484, 2.42, 0.342, 0.181, 0.048, 0x907347)
  }
}
function otherFront(b, nave, north, full, south = false) {
  for (const s of sides) {
    if (nave) {
      b.box(s * 11.53, 20.617, -3.805, 7.962, 41.237, 8.617, 0xeee1d0, null, 'stone')
      for (const y of [1.51, 11.61, 27.26, 39.63, 41.21]) b.box(s * 11.53, y, -3.805, 8.376, 0.245, 8.79, rag)
      for (const k of sides) light(b, s * 11.53 + k * 1.624, 29, 0.512, 1.981, 8.424, 1, { louvre: true })
    } else {
      light(b, s * 10.83, 3.26, 0, 4.267, 11.936, 3)
      moulding(b, s * 10.731, 1.09, 0, 8.8, 0.36, 0.31, chalk)
      moulding(b, s * 10.731, 17.27, 0, 8.8, 0.4, 0.33, chalk)
    }
  }
  if (!full && !north && !south) {
    line(b, 0, 1, 0.09, 6.124, 8.019, recess)
    for (let i = -1; i <= 1; i++) light(b, i * 3.26, 11.733, 0, 2.53, 14.79, 1)
    return
  }
  // Seen from the south churchyard the south door stands behind its porch,
  // which src/south/churchyard.js builds.
  if (!south || north || full) portal(b, north)
  for (let i = -1; i <= 1; i++)
    light(b, 3.641 * i, 11.696, 0, 2.98, 8.493 - abs(i) * 1.932, 1, { round: true, deep: north })
  moulding(b, 0, 10.78, 0, high * 2, 0.54, 0.5, chalk)
  moulding(b, 0, 20.33, 0, high * 2, 0.42, 0.5, chalk)
  // A plainer wheel for the conjectural transept, distinct from the east rose.
  jewel(b, 0, 26.727, 0.132, 4.526, 0x35434a, 40)
  for (const r of [1.277, 4.46, 4.792]) ring(b, 0, 26.727, 0.155, r, 0.285, rag, 36, 0.156)
  for (let i = 0; i < 12; i++) {
    const u = sin((i * PI) / 6),
      v = cos((i * PI) / 6)
    b.beam(
      [u * 1.197, 26.727 + v * 1.197, 0.21],
      [u * 4.32, 26.727 + v * 4.32, 0.21],
      0.182,
      0.234,
      honey,
      'base',
    )
    foil(b, 3.432 * sin(((i + 0.5) * PI) / 6), 26.727 + 3.432 * cos(((i + 0.5) * PI) / 6), 0.186, 0.761)
  }
  light(b, 0, 33.243, 0, 1.924, 3.74, 1, { round: true })
  if (!nave) frontPiers(b, false)
}

function crossing(b) {
  const half = 8.433,
    top = 62.2
  b.box(0, 8.617, 0, aisle * 2, 17.674, aisle * 2, rag, null, 'stone')
  b.box(0, (17.325 + top) / 2, 0, 2 * half, top - 17.325, 2 * half, 0xf7eedb, null, 'stone')
  for (const [y, w, h, c] of [
    [43.52, 0.438, 0.427, rag],
    [44.18, 0.765, 0.248, honey],
    [49.93, 0.474, 0.362, rag],
    [50.27, 0.661, 0.218, chalk],
    [58.65, 0.361, 0.516, worn],
    [59.099, 0.926, 0.31, honey],
    [60.381, 0.663, 0.231, rag],
    [62.064, 0.841, 0.277, chalk],
  ])
    b.box(0, y, 0, half * 2 + w, h, half * 2 + w, chalk, null, 'stone')
  for (let i = 0; i < 4; i++)
    b.local(0, 0, 0, (i * PI) / 2, () => {
      for (const side of sides) {
        const p = side * (half - 0.597)
        b.box(p, 46.55, half + 0.177, 1.243, 31, 0.76, honey, null, 'stone')
        b.box(p, 47.451, half + 0.533, 0.452, 28.752, 0.367, chalk, null, 'stone')
        for (const y of [42.42, 49.918, 58.72, 61.992])
          b.box(p, y, half + 0.314, 1.446, 0.427, 1.242, chalk, null, 'stone')
        // Paired deep flyers tie the tower back to the clerestory.
        flyer(b, p, [34.13, half + 6.421], [39.989, half + 0.061], 0.893)
        flyer(b, p, [39.148, half + 6.421], [45.338, half + 0.061], 0.72)
        b.box(p, 37.29, half + 6.471, 1.32, 9.591, 1.414, caen, null, 'stone')
        b.box(p, 42.114, half + 6.471, 1.609, 0.331, 1.82, chalk, null, 'stone')
        finial(b, p, 42.238, half + 6.471, 2.94, 0.931, honey)
      }
      for (let j = -2; j <= 2; j++) light(b, j * 2.714, 44.692, half, 1.751, 4.724, 1, { louvre: true })
      for (let j = -1; j <= 1; j++) light(b, j * 4.462, 50.793, half, 3.321, 7.077, 2, { louvre: true })
      for (let j = -4; j <= 4; j++) line(b, j * 1.479, 59.444, half + 0.045, 0.81, 0.716, soot)
    })
}

// Covered seating against the north wall of the choir, open towards the yard.
function sermonHouse(b) {
  b.local(20.86, 0, 27.5, PI / 2, () => {
    const run = 20.81,
      d = 5.242,
      pitch = run / 8
    b.box(0, 1.394, -d * 0.5, run, 2.862, d, 0xe4cfb3, null, 'plaster')
    b.box(0, 0.352, -d * 0.494, run + 0.126, 0.764, d + 0.109, 0xe4cfb3, null, 'stone')
    b.box(0, 3.013, -d * 0.47, run + 0.269, 0.462, d + 0.224, oak, null, 'wood')
    b.box(0, 3.412, -d * 0.503, run + 0.048, 0.393, d, tar, null, 'wood')
    b.box(0, 5.621, -5.057, run, 4.7, 0.132, tar, null, 'wood')
    for (let i = 0; i <= 8; i++) {
      const x = -run * 0.5 + pitch * i
      b.box(x, 1.718, 0.054, 0.184, 2.176, 0.197, tar, null, 'wood')
      b.box(x, 4.84, 0.119, 0.194, 4.174, 0.201, oak, null, 'wood')
      b.box(x, 6.391, 0.129, 0.298, 0.323, 0.296, tar, null, 'wood')
      b.beam([x, 5.872, 0.204], [x, 6.657, 0.826], 0.136, 0.145, oak)
      b.beam([x, 6.616, 0.81], [x, 8.321, -5.27], 0.163, 0.169, tar)
      if (i === 8) continue
      const mid = x + 0.5 * pitch
      b.box(mid, 4.039, 0.134, pitch, 0.848, 0.173, 0x803e28, null, 'wood')
      b.box(mid, 4.498, 0.14, pitch, 0.087, 0.297, tar)
      for (let j = -1; j <= 1; j++) {
        b.box(mid + j * 0.744, 4.018, 0.238, 0.628, 0.635, 0.071, 0x582d20, null, 'wood')
        b.box(mid + j * 0.744, 4.018, 0.282, 0.52, 0.535, 0.051, 0x8d432c, null, 'wood')
      }
      for (const s of sides)
        b.beam([mid + s * 0.477, 6.583, 0.149], [mid + s * pitch * 0.5, 5.891, 0.149], 0.149, 0.187, tar)
      if (i === 0 || i === 7) {
        b.box(mid, 1.264, 0.096, 1.568, 2.512, 0.254, tar, null, 'wood')
        for (let j = -3; j <= 3; j++)
          b.box(mid + j * 0.2, 1.212, 0.24, 0.196, 2.424, 0.052, oak, null, 'wood')
        for (const y of [0.613, 1.937]) b.box(mid - 0.346, y, 0.286, 0.732, 0.076, 0.053, tar)
      } else
        for (const s of sides) b.beam([mid + s * 0.973, 0.734, 0.027], [mid, 2.741, 0.027], 0.122, 0.176, oak)
    }
    for (let i = 0; i < 3; i++) {
      b.box(0, 3.716 + i * 0.193, -0.768 - 0.76 * i, run, 0.38, 0.752, tar, null, 'wood')
      b.box(0, 3.96 + i * 0.193, -0.768 - 0.76 * i, run, 0.139, 0.552, oak, null, 'wood')
    }
    b.box(0, 6.64, 0.113, run + 0.361, 0.231, 0.374, tar, null, 'wood')
    b.face(
      [-10.833, 6.738, 0.935],
      [10.833, 6.738, 0.935],
      [10.833, 8.45, -5.264],
      [-10.833, 8.45, -5.264],
      0xcea78c,
      'tiles',
    )
    for (const s of sides) b.box(s * 10.35, 5.362, -3.55, 0.163, 4.486, 3.342, tar, null, 'wood')
  })
}

// With south set, the south elevations of the choir, nave and transept get
// their full detail, for the view from the south churchyard. Without it they
// are drawn in silhouette, as the north yard sees them.
export function cathedral(b, options) {
  for (const _ of cathedralSteps(b, options)) { /* synchronous build */ }
}
export function* cathedralSteps(b, { full = false, south = false } = {}) {
  crossing(b)
  yield
  yield* arm(b, 0, eastEnd, eastBays, { choir: true, full, south })
  yield
  yield* arm(b, PI, westEnd, divisions(westEnd, 11, false), { nave: true, full, south })
  for (const s of sides) {
    yield
    yield* arm(b, (s * PI) / 2, transept, transeptBays, { north: s > 0, full, south })
  }
  yield
  // Valleys where aisle roofs meet at the four corners of the crossing.
  for (const x of sides)
    for (const z of sides) {
      const a = [x * aisle, 17.48, z * aisle],
        q = [x * high, 22.038, z * high]
      b.face(a, [x * high, 22.038, z * aisle], q, q, lead, 'plaster')
      b.face(a, [x * aisle, 22.038, z * high], q, q, lead, 'plaster')
      b.beam(a, q, 0.139, 0.162, seam, 'base')
    }
  sermonHouse(b)
}

// Red shields with the three gold sheaves of Thomas Kempe. The position
// and number are an interpretation of the diptych described in the ledger.
function kempe(b) {
  for (const [w, z, c] of [
    [0.32, 3.126, gold],
    [0.281, 3.135, 0x932921],
  ]) {
    line(b, 0, 4.702 - w, z, w * 2, w * 1.43, c)
    b.face(
      [-w, 4.702 - w, z],
      [w, 4.702 - w, z],
      [0, 4.702 - w * 1.801, z],
      [0, 4.702 - w * 1.801, z],
      c,
      'base',
    )
  }
  for (const [x, y] of [
    [-0.133, 4.714],
    [0.133, 4.714],
    [0, 4.431],
  ]) {
    const blade = (u, v) => [x + u, y + v, 3.147]
    for (const s of sides) {
      b.face(
        blade(-0.034, 0),
        blade(0.034, 0),
        blade(0.086, 0.108 * s),
        blade(-0.086, 0.108 * s),
        gold,
        'base',
      )
    }
    line(b, x, y - 0.011, 3.156, 0.12, 0.024, chalk)
  }
}

// Paul’s Cross. Penrose's 17 / 34 ft widths converted to radii of the
// circumcircles. The upper floor, posts and roof profile are estimates.
const apothem = (17 * 0.3048) / 2,
  sector = PI / 4
export function pulpit(b) {
  const deck = 1.693,
    eaves = 4.611
  const octagon = (y, h, r, c, skin = 'stone', rt = r) => {
    b.cyl(0, y + h * 0.5, 0, rt / cos(PI / 8), r / cos(PI / 8), h, c, 8, [0, PI / 8, 0], skin)
  }
  for (let i = 0; i < 9; i++) {
    const a = 2 * apothem - (i * (apothem - 0.124)) / 9,
      y = (i * deck) / 9
    octagon(y - 0.036, deck / 9 + 0.027, a - 0.047, worn, 'base')
    const face = a - 0.039
    const w = face * Math.tan(PI / 8)
    for (let j = 0; j < 8; j++)
      b.local(0, 0, 0, j * sector, () => {
        b.wall([-w, face], [w, face], y - 0.017, y + deck / 9 - 0.069, caen, 'stone', [0.73 * w, 0.1])
      })
    octagon(y + deck / 9 - 0.072, 0.072, a, i % 3 ? worn : honey, 'plaster', a - 0.013)
  }
  octagon(deck - 0.076, 0.162, apothem + 0.04, oak, 'wood')
  octagon(deck + 0.089, 0.049, apothem, 0xaa794a, 'wood')
  for (let i = 0; i < 8; i++)
    b.local(0, 0, 0, i * sector, () => {
      const half = apothem * Math.tan(PI / 8),
        z = apothem - 0.091
      const post = half - 0.041
      b.box(-post, (eaves + deck) * 0.5, z, 0.176, eaves - deck, 0.176, tar, null, 'wood')
      for (const [y, h, w, c] of [
        [2.13, 0.651, 0.234, oak],
        [2.48, 0.128, 0.296, tar],
        [2.772, 0.147, 0.253, oak],
        [4.154, 0.061, 0.231, gold],
        [4.251, 0.161, 0.248, oak],
        [4.395, 0.114, 0.297, tar],
      ])
        b.box(-post, y, z, w, h, w, c, null, 'wood')
      if (i !== 0) {
        b.box(0, 2.284, z, 2 * half, 0.951, 0.132, 0x633320, null, 'wood')
        for (let j = -1; j <= 1; j++) {
          const x = j * 0.617
          b.box(x, 2.291, z + 0.073, 0.527, 0.674, 0.059, tar, null, 'wood')
          b.box(x, 2.291, z + 0.117, 0.442, 0.568, 0.053, 0x8e4826, null, 'wood')
          b.box(x, 2.319, z + 0.154, 0.232, 0.232, 0.053, oak, [0, 0, PI / 4], 'wood')
          b.oval(x, 2.313, z + 0.197, 0.059, 0.059, 0.032, gold)
        }
        for (const y of [1.918, 2.676, 2.773])
          b.box(0, y, z, half * 2 + 0.014, 0.076, 0.262, oak, null, 'wood')
        b.box(0, 2.72, z + 0.139, 1.932, 0.033, 0.038, 0xb88a52)
      }
      for (const s of sides) b.beam([s * (post - 0.041), 3.739, z], [s * 0.256, 4.47, z], 0.114, 0.119, oak)
      b.box(0, 4.458, z, 2 * half, 0.225, 0.241, tar, null, 'wood')
      b.box(0, 4.578, z, 2 * half + 0.052, 0.071, 0.288, 0xac7741)
      if (i % 2 === 0) kempe(b)
      if (i === 4) {
        // The preacher's book rest faces west.
        b.box(0, 2.878, z + 0.049, 1.374, 0.108, 0.585, 0x7c492b, [-0.259, 0, 0], 'wood')
        b.box(0, 2.904, z - 0.219, 1.361, 0.103, 0.054, tar)
      }
    })
  octagon(eaves - 0.044, 0.238, apothem + 0.339, tar, 'wood')
  const roof = [
    [4.746, 3.077],
    [4.84, 3.117],
    [4.963, 2.608],
    [5.21, 2.279],
    [5.586, 1.949],
    [6.058, 1.651],
    [6.492, 1.278],
    [6.872, 0.741],
    [7.164, 0.339],
    [7.522, 0.136],
  ]
  for (let j = 1; j < roof.length; j++) {
    const [y, r] = roof[j - 1],
      [v, u] = roof[j]
    octagon(y, v - y, r, j === 1 ? 0x47484e : lead, 'plaster', u)
    for (let i = 0; i < 8; i++) {
      const a = i * sector + PI / 8
      const end = (h, d) => [(d * sin(a)) / cos(PI / 8), h, (d * cos(a)) / cos(PI / 8)]
      b.beam(end(y, r), end(v, u), 0.061, 0.062, seam, 'base')
    }
  }
  b.cyl(0, 7.537, 0, 0.114, 0.179, 0.283, lead, 8)
  b.ball(0, 7.682, 0, 0.357, 0.368, 0.357, gold)
  b.box(0, 8.138, 0, 0.09, 0.848, 0.086, gold, null, 'metal')
  b.box(0, 8.268, 0, 0.671, 0.085, 0.086, gold, null, 'metal')
  for (const [x, y] of [
    [-0.364, 8.268],
    [0.364, 8.268],
    [0, 8.611],
  ])
    b.oval(x, y, 0, 0.14, 0.152, 0.142, gold)
}
