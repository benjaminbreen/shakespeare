// Run with node tests/rose-measure.mjs. This checks the model against
// its published inputs and exports the same numbers without needing WebGL.
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import {
  survey,
  measures,
  col,
  inside,
  outside,
  metre,
  deck,
  tiers,
  signedArea,
  contains,
  edge,
  ground,
  along,
  gBay,
} from '../src/rose/plan.js'

const { min, max, hypot, atan2, PI, abs } = Math
const scale = 107 / 10,
  origin = [335, 234]
const north = ([x, z]) => [x, -z]
const length = ([x, z], [u, v]) => hypot(u - x, v - z)
const span = (list, i) => max(...list.map((p) => p[i])) - min(...list.map((p) => p[i]))
const convert = ([u, v]) => [(u - origin[0]) / scale, (v - origin[1]) / scale]
const near = (a, b, why, tol = 1e-8) => assert.ok(abs(a - b) < tol, why + ' (' + a + ' vs ' + b + ')')
const same = (a, b, why) => near(length(a, b), 0, why)
const pairs = (list) => list.map((p, i) => [p, list[(i + 1) % list.length]])
// An independent area calculation from a trapezoidal sum in X,Z.
const area = (list) => pairs(list).reduce((n, [[x, z], [u, v]]) => n - ((u - x) * (z + v)) / 2, 0)
const midpoint = ([x, z], [u, v]) => [(x + u) / 2, (z + v) / 2]
const refFront = [
  [294, 232],
  [375, 236],
]
const west = convert(refFront[0]),
  east = convert(refFront[1])
const base = survey(),
  alternative = survey(true, 3)
const segment = (i, list) => length(list[i], list[(i + 1) % 15])
const section = (i) => length(base.outer[i], base.inner[i])
const depths = base.outer.map((_, i) => section(i))
const low = min(...depths),
  high = max(...depths)
const gap = 6.24,
  rise = 0.23,
  run = 11.67757
const beta = 4 / 81
const degrees = (rise, run) => (atan2(rise, run) * 180) / PI
const perpendicular = ([x, z]) => (along(x) - z) / hypot(1, beta)
const pad = (n) => String(n).padStart(2, '0')
const frontEnd = (p, side) => p.stage.at(side === 'west' ? -1 : -2)

assert.equal(inside.length, 15)
assert.equal(outside.length, 15)
assert.equal(inside.filter((_, i) => gBay(i)).length, 12)
assert.equal(base.levels, 3)
assert.equal(base.wide, false)
same(metre(origin), [0, 0], 'map origin')
near(length(metre([65, 471]), metre([172, 471])), 10, 'scale bar')
near(low, 3.3774413083, 'shortest cross wall')
near(high, 3.9296815031, 'longest cross wall')
assert(high - low > 0.55, 'Gallery depths were regularised')
for (const [ring, readings] of [
  [base.outer, outside],
  [base.inner, inside],
]) {
  assert.equal(ring.length, 15)
  assert.equal(new Set(ring.map((p) => p.join('/'))).size, 15)
  ring.forEach((p, i) => same(p, convert(readings[i]), 'Coordinate from image at bay ' + i))
  assert(area(ring) > 0)
  assert(area(ring.map(north)) < 0, 'Clockwise around the building on a north-up map')
  near(signedArea(ring), area(readings) / scale ** 2, 'Area agrees with scaled drawing')
}
near(area(base.outer), 436.0031443794, 'outer envelope')
near(area(base.inner), 215.7874050135, 'inside wall circuit')
let ringArea = 0
for (let i = 0; i < 15; i++) {
  const a = base.ring(i, 0),
    b = base.ring(i + 1, 0),
    c = base.ring(i, 1),
    d = base.ring(i + 1, 1)
  assert(contains(base.outer, ...a))
  same(base.point(i, 0.5, 0), midpoint(a, b), 'inner midpoint')
  same(base.point(i, 0.5, 1), midpoint(c, d), 'outer midpoint')
  const q = area([c, d, b, a])
  assert(q > 0, 'unfolded bay ' + i)
  ringArea += q
}
near(ringArea, area(base.outer) - area(base.inner), 'all 15 bays tile the envelope')
const expected = [
  { wide: false, front: hypot(81, 4) / scale, area: 47.5674731418, yard: 168.2199318718 },
  { wide: true, front: 8.4, area: 49.3102568694, yard: 166.4771481441 },
]
for (const { wide, front, area: stageArea, yard } of expected)
  for (const levels of [2, 3]) {
    const p = survey(wide, levels),
      m = measures(p)
    assert.equal(p.wide, wide)
    assert.equal(p.levels, levels)
    assert.deepEqual(p.outer, base.outer)
    assert.deepEqual(p.inner, base.inner)
    assert.deepEqual(p.stage.slice(0, 4), [p.inner[14], p.inner[0], p.inner[1], p.inner[2]])
    near(p.eave, levels === 3 ? 11.0936 : 8.3504, 'eave')
    near(m.ew, 232 / scale, 'outer E–W span')
    near(m.ns, 258 / scale, 'outer N–S span')
    near(m.depth, 60 / scale, 'front midpoint to northernmost rear point')
    near(m.front, front, 'lip length')
    near(m.area, stageArea, 'plan area of stage')
    near(m.yard, yard, 'plan area of yard')
    near(m.area, area(p.stage), 'stage orientation')
    near(m.yard, area(p.yard), 'yard orientation')
    near(m.area + m.yard, area(p.inner), 'no loss of area on changing front')
    const l = frontEnd(p, 'west'),
      r = frontEnd(p, 'east')
    if (!wide) {
      same(l, west, 'west end of front')
      same(r, east, 'east end of front')
    }
    same(p.yard[0], l, 'west joint')
    same(p.yard[1], r, 'east joint')
    same(midpoint(l, r), midpoint(west, east), 'front centre')
    near(length(l, r), front, 'measured front')
    for (const [x, z] of [l, r]) {
      near(z, along(x), 'lip skew')
      near(ground(x, z), 0, 'level at lip')
    }
    near(m.centres, gap, 'stage support spacing')
    near(length(...col), gap, 'stage support spacing in the scene')
    near(perpendicular(col[0]), perpendicular(col[1]), 'support axis parallel to lip')
    for (const point of col) {
      assert(contains(p.stage, ...point))
      assert(edge(point, p.stage) > 0.44, 'room for the base within the stage')
    }
    for (const [i, door] of p.doors.entries()) {
      assert(contains(p.yard, ...door.up))
      near(edge(door.end, p.outer), 0, 'passage end at envelope')
      near(edge(door.loc, p.inner), 0, 'passage at inner wall')
      near(length(...door.cut(door.loc)), i ? 1.47 : 2.03, 'passage width')
      near(length(door.loc, door.up), i ? 1.81 : 1.77, 'stair run')
    }
  }
for (const x of [-3, 0, 3]) {
  const z = along(x)
  for (const f of [-0.15, 0, 0.25, 0.5, 0.75, 1, 1.1]) {
    near(ground(x, z + run * f), rise * max(0, min(1, f)), 'bounded grade at ' + x)
  }
}
near(ground(...base.inner[8]), rise, 'south high point')
for (const [i, feet] of [12, 11, 9].entries())
  near(tiers[i + 1] - tiers[i], feet * 0.3048, 'tier height ' + i)
near(deck, 1.34, 'chosen stage height')

// One flat table so point sets stay usable after sorting and filtering.
// "Pixel" columns only hold direct readings. Projected models have
// separate columns to prevent copying an inference as an observation.
const rows = [
  [
    'Group',
    'Feature',
    'Model',
    'Evidence',
    'Value',
    'Unit',
    'Published comparator',
    'Model minus comparator',
    'East (m)',
    'North (m)',
    'Scene X (m)',
    'Scene Y (m)',
    'Scene Z (m)',
    'Read U (px)',
    'Read V (px)',
    'Projected U (px)',
    'Projected V (px)',
    'Scale (px/m)',
    'Method',
    'Limits',
    'Source',
    'Link',
  ],
]
const chapter = 'https://reconstructingtherose.tome.press/chapter/'
const ref = {
  right: ['MOLA via Clegg, fig. 78 right', '5-1-alterations-to-the-playhouse'],
  left: ['MOLA via Clegg, fig. 78 left', '5-1-alterations-to-the-playhouse'],
  stage: ['Clegg §5.8, Phase II stage', '5-8-the-stage'],
  pier: ['Clegg §5.8.4, fig. 90, citing Bowsher and Miller p. 59', '5-8-4-stage-pillars'],
  yard: ['Clegg §5.4, Phase II yard', '5-4-the-yard'],
  level: ['Clegg §5.8.1, space beneath stage', '5-8-1-trap-door'],
  fortune: [
    'Dulwich College, Muniment 22, 8 January 1599/1600, recto',
    'https://henslowe-alleyn.org.uk/documents/259/Transcript_muns1-22-01r.pdf#page=2',
  ],
  model: ['Shakespeare in Trouble, model parameters', '../src/rose/plan.js'],
}
const f = (n, k = 4) => (n == null ? '' : Number(n.toFixed(k)))
const row = (group, name, method, opts = {}) => {
  const {
    value,
    unit = '',
    note = '',
    source = 'right',
    model = 'All',
    status = 'Computed from plan',
    pixels,
    p = pixels && convert(pixels),
    y,
    reported,
  } = opts
  const [title, path] = ref[source]
  const [x, z] = p || []
  assert(!pixels || p.every(Number.isFinite))
  if (pixels) same(convert(pixels), p, 'pixel reading ' + name)
  rows.push([
    group,
    name,
    model,
    status,
    f(value, 6),
    unit,
    f(reported, 6),
    value != null && reported != null ? f(value - reported, 6) : '',
    f(x),
    z == null ? '' : f(-z),
    f(x),
    f(y),
    f(z),
    ...(pixels || ['', '']),
    p ? f(origin[0] + scale * x, 3) : '',
    p ? f(origin[1] + scale * z, 3) : '',
    p || source === 'right' || source === 'left' ? scale : '',
    method,
    note,
    title,
    path.includes('/') ? path : chapter + path + '/',
  ])
}
const metric = (group, name, value, unit, method, options = {}) =>
  row(group, name, method, { value, unit, ...options })
const model = 'Scaled front',
  wide = 'Wide front test'
const assumptions = { source: 'model', status: 'Model choice' }
const axis = 'Clockwise from the north bay, 00–14. Each junction starts a bay. The next junction ends it.'
row(
  'Guide',
  'The Rose, Bankside, 1593',
  'Phase II. Reference readings from two 560-pixel-wide diagrams (517 and 521 pixels high) in Roger Clegg, Reconstructing the Rose, fig. 78.',
  {
    status: 'Scope',
    note: 'The plates separate surviving traces on the left from reconstructed bays on the right. The sets share a printed scale, not surveyed coordinates.',
  },
)
row(
  'Guide',
  'Readings and calculations',
  'Blank cells do not apply. A numerical zero is a value. Distances are horizontal unless labelled otherwise.',
  {
    status: 'Precision',
    note: 'Printed lines are several pixels wide. Extra digits let readers check the calculations. They do not measure archaeological precision.',
  },
)
row(
  'Guide',
  'Local origin',
  'East = X = (U − 335) / 10.7. North = −Z = (234 − V) / 10.7. Y increases upward.',
  {
    pixels: origin,
    status: 'Model origin',
    note: 'U increases to the right and V down from the upper left. Y = 0 at the foot of the stage. Blank heights indicate plan coordinates only.',
  },
)
row('Guide', 'Bay numbers', axis, {
  status: 'Convention',
  note: 'The north end includes the tiring house. Fifteen bays do not imply fifteen equal gallery sections.',
})
row(
  'Guide',
  'Polygon paths',
  'Outer and inner circuits use 00 to 14, then close. Stage visits inner 14, 00, 01, 02, east lip, west lip. Yard visits west lip, east lip, inner 02 to 14.',
  {
    status: 'Convention',
    note: 'Area = sum of Xᵢ × Zᵢ₊₁ − Xᵢ₊₁ × Zᵢ, divided by 2. Clockwise on this north-up plan gives positive area in X,Z.',
  },
)
metric(
  'Scale',
  'Bar length',
  107,
  'px',
  'Right endpoint U = 172, left endpoint U = 65, near V = 471. The scale bar represents 10 m.',
  { status: 'Print reading' },
)
metric('Scale', 'Image calibration', scale, 'px/m', '107 px / 10 m. Applied uniformly along both axes.', {
  status: 'Calibration',
})
metric('Scale', 'One pixel', 1 / scale, 'm', '1 / 10.7.', {
  note: 'A sense of resolution only. No statistical error bound is implied.',
})
metric(
  'Envelope',
  'Bay count',
  base.inner.length,
  'bays',
  'Count successive pairs on the interpreted inner circuit.',
)
metric('Envelope', 'East to west', span(base.outer, 0), 'm', 'Maximum outer X minus minimum outer X.', {
  note: 'Plan span between centres of lines, excluding roof overhang.',
})
metric('Envelope', 'North to south', span(base.outer, 1), 'm', 'Maximum outer Z minus minimum outer Z.')
metric('Envelope', 'Inside outer circuit', area(base.outer), 'm²', 'Plan area to outer wall line.')
metric('Envelope', 'Inside inner circuit', area(base.inner), 'm²', 'Stage area plus yard area.')
metric('Envelope', 'Between the circuits', ringArea, 'm²', 'Sum of 15 bay quadrilaterals.', {
  note: 'Includes the northern range. This is not the net public seating area.',
})
for (const [name, v] of [
  ['Shortest', low],
  ['Longest', high],
])
  metric(
    'Envelope',
    name + ' junction depth',
    v,
    'm',
    'Straight line joining an outer and inner point with the same number.',
    { note: 'Not a perpendicular wall offset.' },
  )
metric('Stage', 'Skew at front', degrees(4, 81), 'degrees', 'arctan(4 / 81), turning south from east.')
metric(
  'Stage',
  'Depth from midpoint',
  measures(base).depth,
  'm',
  'Front midpoint Z minus northernmost stage Z.',
  { reported: 5.6, source: 'stage', note: 'Axis aligned. The rear wall is faceted.' },
)
metric(
  'Stage',
  'Front width difference',
  measures(alternative).front - measures(base).front,
  'm',
  'Wide test minus scaled front.',
  {
    source: 'stage',
    note: 'The publication calls 8.4 m a maximum length. Its relation to these endpoints is uncertain because the front was only partly exposed.',
  },
)
for (const p of [base, alternative]) {
  const m = measures(p),
    name = p.wide ? wide : model
  const why = p.wide
    ? 'Keep the midpoint and bearing. Place each endpoint 4.2 m from the midpoint.'
    : 'Distance from (294,232) to (375,236) in pixels, divided by 10.7.'
  const status = p.wide ? 'Sensitivity test' : 'Interpreted plan'
  metric('Stage', 'Front length', m.front, 'm', why, {
    model: name,
    status,
    source: 'stage',
    reported: 8.4,
    note: 'Comparison with the published maximum length is conditional.',
  })
  metric('Stage', 'Plan area', m.area, 'm²', 'Six points, including all three rear wall segments.', {
    model: name,
    status,
    source: 'stage',
    reported: 47.6,
    note: 'Published area approximate. The alternative changes the side returns and keeps the rear fixed.',
  })
  metric('Yard', 'Plan area', m.yard, 'm²', 'Area inside inner wall line less stage footprint.', {
    model: name,
    status,
    source: 'yard',
    reported: 163,
    note: 'The model includes stair footprints and follows wall lines. The published estimate is approximate. The difference remains unresolved.',
  })
  for (const side of ['west', 'east'])
    row('Stage', side + ' lip', why, {
      model: name,
      status,
      p: frontEnd(p, side),
      pixels: p.wide ? undefined : refFront[side === 'west' ? 0 : 1],
      y: deck,
      source: p.wide ? 'stage' : 'right',
      note: 'Y is the model deck. The source plan provides no height.',
    })
}
const bases = [
  [306, 226],
  [372, 230],
]
const baseline = length(...bases) / scale
metric(
  'Supports',
  'Plinth interval on print',
  baseline,
  'm',
  'Distance between two approximate centre readings on the excavated diagram.',
  {
    status: 'Print reading',
    source: 'left',
    reported: gap,
    note: 'Difference from the published interval is less than one pixel at this scale.',
  },
)
metric(
  'Supports',
  'Model centre spacing',
  length(...col),
  'm',
  'Use the published distance in preference to the print measurement.',
  {
    status: 'Published constraint',
    source: 'pier',
    reported: gap,
    note: 'Brick plinths with reused ship timber below. Shape and ornament of posts above the stage are conjectural.',
  },
)
for (const [i, p] of col.entries()) {
  const side = i ? 'East' : 'West'
  row('Supports', side + ' plinth on print', 'Approximate centre of the marked base on the left plan.', {
    pixels: bases[i],
    source: 'left',
    status: 'Trace on print',
  })
  row(
    'Supports',
    side + ' column axis',
    i
      ? 'West centre plus 6.24 × (81,4) / hypot(81,4).'
      : 'Model anchor X = −2.76 and Z = −0.76 near the west plinth.',
    {
      p,
      status: 'Position fitted to plan',
      source: 'pier',
      note: 'Y omitted because the footing elevation is not specified here.',
    },
  )
  metric(
    'Supports',
    side + ' axis shift',
    length(convert(bases[i]), p),
    'm',
    'Distance between printed centre and fitted axis.',
    { source: 'left' },
  )
  metric(
    'Supports',
    side + ' setback',
    perpendicular(p),
    'm',
    'Perpendicular distance from fitted centre to the front line.',
    { note: 'The support line stays fixed when the front is widened.' },
  )
}
metric('Yard', 'South rise', ground(...base.inner[8]), 'm', '1.23 m OD at south less 1.00 m OD at stage.', {
  source: 'yard',
  reported: 0.23,
  status: 'Published constraint',
  note: 'The scene uses a local vertical origin at the stage front.',
})
metric(
  'Yard',
  'Southward grade length',
  run,
  'm',
  'S = Z − (X + 0.5 / 10.7) × 4 / 81. Y = 0.23 × clamp(S / 11.67757, 0, 1).',
  {
    ...assumptions,
    note: 'A smooth model of the published fall. Terrain north of the front line is held at zero.',
  },
)
metric(
  'Yard',
  'Southward slope',
  degrees(rise, run),
  'degrees',
  'arctan(0.23 / 11.67757) along the Z direction.',
  {
    source: 'yard',
    reported: 2,
    note: 'The published 2° and 0.23 m change do not both hold over this run. The model retains the change in level.',
  },
)
metric(
  'Levels',
  'Deck above local datum',
  deck,
  'm',
  'The stage and first gallery share a model floor height.',
  {
    source: 'level',
    status: 'Hypothesis',
    note: 'The discussion concerns potential clearance below the stage. No surviving stage floor fixes this elevation.',
  },
)
for (const [i, feet] of [12, 11, 9].entries()) {
  metric('Levels', 'Storey ' + (i + 1), tiers[i + 1] - tiers[i], 'm', feet + ' feet × 0.3048.', {
    model: i === 2 ? 'Three tiers' : 'All',
    source: 'fortune',
    status: 'Later analogy',
    note: 'The 1600 contract describes another playhouse. These heights are comparative choices for the Rose.',
  })
}
for (const n of [2, 3])
  metric(
    'Levels',
    'Gallery eave',
    survey(false, n).eave,
    'm',
    'Deck plus the first ' + n + ' storey heights.',
    {
      ...assumptions,
      model: n === 2 ? 'Two tiers' : 'Three tiers',
      note: 'Wall frame level before the roof. Neither elevation is preserved.',
    },
  )

ref.south = ['Clegg §4.5.2, discussion of the earlier southern entry', '4-5-2-main-entrance-to-the-playhouse']
ref.west = [
  'Clegg §4.6, discussion of western brick walls',
  '4-6-ingressus-or-entrance-into-the-lower-gallery',
]
for (const [i, door] of base.doors.entries()) {
  const name = i ? 'West' : 'South'
  const source = i ? 'west' : 'south'
  const note = i
    ? 'Model uses the interval between the surviving walls. Function and arrangement of the steps remain hypotheses.'
    : 'Door position and width are model choices informed by evidence of traffic.'
  metric(
    'Passages',
    name + ' passage width',
    length(...door.cut(door.loc)),
    'm',
    'Distance between model passage sides at inner wall.',
    {
      source,
      note,
      reported: i ? 1.47 : undefined,
      status: i ? 'Published interval applied' : 'Model choice',
    },
  )
  metric(
    'Passages',
    name + ' stair run',
    length(door.loc, door.up),
    'm',
    'Horizontal distance from the inner wall to the yard landing.',
    { ...assumptions },
  )
  row('Passages', name + ' landing', 'Centre of stair foot in the yard.', {
    ...assumptions,
    p: door.up,
    y: ground(...door.up),
  })
  row('Passages', name + ' gallery', 'Centre of opening in the inner wall.', {
    ...assumptions,
    p: door.loc,
    y: deck,
  })
  row('Passages', name + ' at outer circuit', 'Projection of passage axis onto outer line.', {
    ...assumptions,
    p: door.end,
    y: deck,
    note: i
      ? 'Construction point only. No exterior opening implied.'
      : 'Threshold of the assumed doorway to the lane.',
  })
}
for (let i = 0; i < 15; i++) {
  const id = pad(i),
    j = pad((i + 1) % 15)
  const context = gBay(i) ? 'Gallery' : 'Northern range'
  const note =
    i >= 2 && i <= 7
      ? 'The east side is largely inferred.'
      : 'These are vertices of the completed circuit, even where traces survive nearby.'
  const status = 'Interpreted plan'
  row('Outer wall', 'O' + id, context + ' begins here. Join to O' + j + '.', {
    pixels: outside[i],
    status,
    note,
  })
  row('Inner wall', 'I' + id, context + ' begins here. Join to I' + j + '.', {
    pixels: inside[i],
    status,
    note,
  })
  metric('Bay depths', 'Junction ' + id, section(i), 'm', 'Distance from I' + id + ' to O' + id + '.', {
    note: 'Distance between the two wall lines at a junction.',
  })
  metric('Bay widths', 'Outer ' + id, segment(i, base.outer), 'm', 'Distance from O' + id + ' to O' + j + '.')
  metric('Bay widths', 'Inner ' + id, segment(i, base.inner), 'm', 'Distance from I' + id + ' to I' + j + '.')
}
// Checkpoints from the separate excavation plate. These points are hints
// about wall runs and breaks. They do not close the eastern circuit.
const runs = [
  [
    'Northwest outer',
    [
      [253, 161],
      [239, 171],
      [218, 188],
      [218, 196],
      [218, 247],
    ],
  ],
  [
    'Western cross wall',
    [
      [219, 253],
      [251, 260],
    ],
  ],
  [
    'Western return',
    [
      [218, 270],
      [218, 281],
    ],
  ],
  [
    'Western passage north',
    [
      [218, 270],
      [238, 272],
    ],
  ],
  [
    'Western passage south',
    [
      [218, 287],
      [240, 289],
    ],
  ],
  [
    'West and southwest',
    [
      [218, 285],
      [219, 308],
      [224, 321],
    ],
  ],
  [
    'Southwest fragment A',
    [
      [229, 325],
      [233, 337],
    ],
  ],
  [
    'Southwest fragment B',
    [
      [239, 350],
      [248, 360],
    ],
  ],
  [
    'South fragment',
    [
      [279, 386],
      [287, 391],
    ],
  ],
  [
    'Western inner',
    [
      [251, 208],
      [253, 242],
      [255, 259],
      [253, 293],
      [264, 311],
      [274, 331],
      [283, 338],
    ],
  ],
  [
    'Northern inner',
    [
      [251, 208],
      [278, 190],
      [312, 174],
      [341, 172],
      [355, 175],
      [386, 188],
    ],
  ],
  [
    'Stage side and front',
    [
      [282, 193],
      [294, 231],
      [374, 236],
      [382, 238],
    ],
  ],
  [
    'Near eastern plinth',
    [
      [359, 235],
      [371, 234],
    ],
  ],
  [
    'Southern inner A',
    [
      [303, 350],
      [313, 352],
    ],
  ],
  [
    'Southern inner B',
    [
      [318, 353],
      [329, 355],
    ],
  ],
]
for (const [i, [name, points]] of runs.entries()) {
  for (const [k, pixels] of points.entries()) {
    row(
      'Excavation traces',
      'Run ' + pad(i + 1) + ' point ' + pad(k + 1),
      name + '. Join successive points in this run only.',
      {
        status: 'Trace on print',
        pixels,
        source: 'left',
        note: 'Selected points on the excavated diagram. Small interruptions and foundation widths omitted. No surveyed heights.',
      },
    )
  }
}

const cell = (x) => (typeof x === 'number' ? String(x) : '"' + x.replaceAll('"', '""') + '"')
for (const line of rows) {
  assert.equal(line.length, rows[0].length)
  for (const x of line)
    assert(typeof x === 'number' ? Number.isFinite(x) : typeof x === 'string' && !/^[=+@-]/.test(x))
}
const output = new URL('../release/', import.meta.url)
mkdirSync(output, { recursive: true })
writeFileSync(
  new URL('Rose measurements.csv', output),
  '\uFEFF' + rows.map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n',
)
console.log(
  'Rose checks passed for both frontages and both tier counts. Wrote',
  rows.length - 1,
  'data rows to release/Rose measurements.csv.',
)
