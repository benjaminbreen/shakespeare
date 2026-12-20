// The palace and the church use the same cut stone and window kit as the
// way down from Paul's. In the kit's compass north is +X, east is +Z.
import { Frame } from '../places/craft.js'
import { tower } from '../places/landmarks.js'
import { hall, tone, both, buttress } from '../south/kit.js'
import { survey, mix, at } from '../rose/plan.js'

const { PI, sin, cos, abs, min, max, ceil } = Math
const gate = (u) => ({ u, y: 0, h: 3.35, w: 2.14, head: 'four', fill: 'gate', label: true })
const lights =
  (count, y = 2, h = 3.9, w = 1.86) =>
  ({ len }) =>
    Array.from({ length: count }, (_, j) => ({
      u: (len * (j + 0.5)) / count,
      y,
      h,
      w,
      label: true,
      lights: w > 2 ? 3 : 2,
      head: 'point',
    }))

function masonry(b, block) {
  function range(plan, height, faces, options = {}) {
    const [x, X, z, Z] = plan
    block(x - 0.08, z - 0.08, X + 0.08, Z + 0.08).top = height + 2
    hall(b, plan, height, {
      wall: tone.ashlar,
      skin: 'stone',
      cornice: tone.rag,
      quoins: tone.dressing,
      roof: { ends: 'coped', pitch: 0.76, c: tone.slate },
      faces,
      ...options,
    })
  }

  // The great hall on Clink Street. Three screens-passage doors and a
  // rose of eighteen divisions on the west gable.
  range(
    [79, 105, 15, 26],
    9.5,
    {
      e: lights(5, 4.2, 4.52, 2.29),
      w: lights(5, 4.2, 4.52, 2.29),
      s: () => [gate(2.56), gate(5.5), gate(8.44)],
      n: lights(2, 4, 4.3),
    },
    { roof: { ends: 'coped', pitch: 1.02, c: tone.slate } },
  )
  b.local(79, 10, 20.5, -PI / 2, () => {
    const pt = (i, r, z = 0.12) => [cos((PI * i) / 9) * r, sin((PI * i) / 9) * r, z]
    const spoke = (p, q, w) => b.beam(p, q, w, w, tone.dressing, 'stone')
    b.cyl(0, 0, 0.04, 2.32, 2.32, 0.045, 0x273e43, 36, [PI / 2, 0, 0])
    for (let i = 0; i < 18; i++) {
      for (const r of [2.35, 2.05, 0.52]) spoke(pt(i, r), pt(i + 1, r), r > 2.1 ? 0.24 : 0.119)
      const inner = pt(i + 0.5, 1.19)
      for (const j of [i, i + 1]) spoke(inner, pt(j, 2.07), 0.093)
      if (i % 3 === 0) {
        spoke(inner, pt(i + 0.5, 0.52), 0.133)
        spoke(inner, pt(i + 3.5, 1.19), 0.131)
      }
    }
  })
  const chamber = lights(4, 2, 2.75)
  range(
    [79, 86, 26, 45],
    6.24,
    { n: chamber, s: chamber, e: () => [gate(3.5)] },
    {
      chimneys: [
        [82, 29],
        [82, 42],
      ],
      roof: { c: tone.tile },
    },
  )
  range([98, 105, 26, 45], 7.8, { n: lights(4), s: lights(4), e: lights(1) })
  // A passage from the court under the south gate.
  for (const x of [79, 94])
    range([x, x + 11, 45, 50], 5.68, {
      e: lights(2, 1.83, 2.45),
      w: lights(2, 1.83, 2.45),
    })
  b.box(92, 4.6, 47.5, 4.16, 2.15, 5, tone.ashlar, null, 'stone')
  b.box(92, 5.86, 47.5, 5.6, 0.53, 5.8, tone.rag, null, 'stone')
  for (const x of [90, 91, 92, 93, 94]) b.box(x, 6.44, 49.98, 0.6, 0.76, 0.56, tone.ashlar, null, 'stone')
  block(90, 45, 94, 50, 'lintel').bottom = 3.5

  // St Saviour's cruciform silhouette and crossing tower.
  const bays = lights(7, 2.35, 5.46, 2.13)
  range(
    [113, 141, 36, 46],
    9,
    {
      e: bays,
      w: bays,
      s: () => [gate(5), { u: 5, y: 4, w: 4.2, h: 4.45, lights: 5, head: 'point', label: true }],
      n: lights(2, 1.94, 6, 3.1),
    },
    {
      dress(side, { len }) {
        if (side !== 'e' && side !== 'w') return
        for (let i = 0; i <= 7; i++) buttress(b, (i * len) / 7, 7.3, 0.62, 0.69)
      },
    },
  )
  for (const [z, Z, end] of [
    [31, 36, 'w'],
    [46, 51, 'e'],
  ]) {
    range([123, 131, z, Z], 9.3, { [end]: lights(2, 2.6, 5.59, 2.31) }, { ridge: 'z' })
  }
  tower(b, 127, 41, 7.68, 24.2, tone.ashlar)
}

// A surveyed, uneven polygon for the Rose, a lower open wooden ring in
// the Bear Garden. Follow each short wall with narrow collision boxes.
function ring(b, block, rose) {
  const plan = survey()
  const outer = rose
    ? plan.outer.map(([x, z]) => [x * 0.875, 50 + z * 0.875])
    : Array.from({ length: 12 }, (_, i) => [-33 + 8 * sin((i * PI) / 6), 37 + 8 * cos((i * PI) / 6)])
  const inner = rose
    ? plan.inner.map(([x, z]) => [x * 0.875, 50 + z * 0.875])
    : outer.map(([x, z]) => mix([x, z], [-33, 37], 0.28))
  const h = rose ? 8.14 : 3.49
  const oak = 0x60412e
  const wall = rose ? tone.wash : 0x946547
  const skin = rose ? 'plaster' : 'wood'
  for (let i = 0; i < outer.length; i++) {
    const j = (i + 1) % outer.length
    const p = outer[i],
      q = outer[j]
    // A wide entrance to the Bear Garden with a path through the ring.
    const opening = !rose && (i === 0 || i === 6)
    if (!opening) {
      const n = ceil(max(abs(p[0] - q[0]), abs(p[1] - q[1])) / 0.56)
      for (let k = 0; k < n; k++) {
        const [x, z] = mix(p, q, k / n),
          [X, Z] = mix(p, q, (k + 1) / n)
        block(min(x, X) - 0.09, min(z, Z) - 0.09, max(x, X) + 0.09, max(z, Z) + 0.09).top = h
      }
    }
    b.wall(p, q, opening ? 2.65 : 0, h, wall, skin, [0.58, 0.61, 0.92, 0.91])
    b.post(p, 0, h, 0.23, oak)
    if (rose) {
      b.bar(p, q, 0.25, 0.5, 0.19, tone.darkBrick, 'brick')
      for (const y of [0.56, 3.01, 5.52]) {
        b.bar(p, q, y, 0.17, 0.16, oak)
        b.post(mix(p, q, 0.5), y, y + 2.48, 0.14, oak)
        for (const t of [0, 1]) b.beam(at(mix(p, q, t), y + 0.1), at(mix(p, q, 0.5), y + 1.45), 0.119, 0.133, oak)
      }
      if (i === 8) {
        b.along(p, q, 0, () => {
          b.box(0, 1.31, -0.08, 2.2, 2.62, 0.18, 0x75462c, null, 'wood')
          for (const s of both) {
            b.box(s * 1.11, 1.35, -0.21, 0.2, 2.7, 0.18, oak, null, 'wood')
            b.box(0, 1.36 + s * 0.82, -0.187, 2.17, 0.12, 0.04, 0x403939)
          }
          b.box(0, 2.77, -0.34, 2.84, 0.19, 1.13, oak, null, 'wood')
          // A carved and painted rose over the door.
          b.box(0, 4.18, -0.14, 1.76, 1.8, 0.18, 0x27564f, null, 'wood')
          for (let j = 0; j < 5; j++)
            b.ball(0.39 * sin((2 * PI * j) / 5), 4.18 + 0.39 * cos((2 * PI * j) / 5), -0.23, 0.71, 0.71, 0.26, 0xb3362c)
          b.ball(0, 4.18, -0.33, 0.53, 0.53, 0.19, 0xf5ba36)
        })
      }
    } else {
      b.post(inner[i], 0, h, 0.22, oak)
      block(inner[i][0] - 0.1, inner[i][1] - 0.1, inner[i][0] + 0.1, inner[i][1] + 0.1).top = h
      b.bar(inner[i], inner[j], h - 0.2, 0.22, 0.17, oak)
      if (!opening) b.bar(mix(p, inner[i], 0.53), mix(q, inner[j], 0.53), 0.46, 0.16, 0.57, 0xb58a57)
    }
    const ridge = h + (rose ? 1.85 : 1.23)
    const a = mix(p, inner[i], 0.5),
      c = mix(q, inner[j], 0.5)
    for (const [u, v] of [
      [p, q],
      [inner[i], inner[j]],
    ]) {
      b.face(at(u, h), at(v, h), at(c, ridge), at(a, ridge), 0xe9c992, 'straw')
      b.bar(u, v, h - 0.11, 0.23, 0.34, 0xc09c63, 'straw')
    }
    b.bar(a, c, ridge, 0.19, 0.34, 0xd8b778, 'straw')
  }
  if (!rose) {
    b.post([-33, 37], 0, 1.5, 0.24, oak)
    block(-33.12, 36.88, -32.88, 37.12).top = 1.5
  }
}

export function precincts(scene, block) {
  const b = new Frame(scene)
  masonry(b, block)
  b.complete()
  const rings = new Frame(scene)
  ring(rings, block, true)
  ring(rings, block, false)
  rings.complete()
}
