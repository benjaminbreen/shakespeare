// Plain masses for the way down to Paul's Wharf. Each is a named builder
// that draws into a Frame in the City's coordinates and reports its solid
// ground plan through `solid([x, X, z, Z])`. Sizes are in true proportion
// where Route.md gives a reason, and invented otherwise. See "What the
// blockout builds" at the end of Route.md.
import { fall, stair, wharfEdge, axis, fronts } from './plan.js'
import { tower } from '../places/landmarks.js'
const { PI, max, floor, ceil, sin, cos } = Math

export const tones = {
  stone: 0xcdbfa4,
  ashlar: 0xddd0b4,
  plaster: 0xe4d6ba,
  wash: 0xd9c49f,
  brick: 0xae6a4e,
  tile: 0x8f5238,
  old: 0x7b4a36,
  lead: 0x6f7b82,
  oak: 0x5d3c28,
  dark: 0x2b2420,
  glass: 0x8a9a98,
}

// A roof in a local frame whose ridge runs along local x. The eaves meet
// the wall head at ±span/2 and run on below it as an overhang.
function roof(b, len, span, rise, colour, wall, skin, o = 0.4) {
  const g = span / 2,
    W = g + o,
    L = len / 2 + o * 0.6,
    e = (-rise * o) / g
  b.face([L, e, -W], [-L, e, -W], [-L, rise, 0], [L, rise, 0], colour, 'tiles')
  b.face([-L, e, W], [L, e, W], [L, rise, 0], [-L, rise, 0], colour, 'tiles')
  b.face([len / 2, 0, g], [len / 2, 0, -g], [len / 2, rise, 0], [len / 2, rise, 0], wall, skin)
  b.face([-len / 2, 0, -g], [-len / 2, 0, g], [-len / 2, rise, 0], [-len / 2, rise, 0], wall, skin)
}

// Windows and a door on one face of a block. side is the way the face
// looks: 'n' (+x), 's' (-x), 'e' (+z), 'w' (-z).
const facing = { n: PI / 2, s: -PI / 2, e: 0, w: PI }
function openings(b, [x0, x1, z0, z1], side, base, h, { door = null, gap = 2.9, storey = 3.1 } = {}) {
  const along = side === 'n' || side === 's' ? z1 - z0 : x1 - x0
  const at = {
    n: [x1, (z0 + z1) / 2],
    s: [x0, (z0 + z1) / 2],
    e: [(x0 + x1) / 2, z1],
    w: [(x0 + x1) / 2, z0],
  }[side]
  b.local(at[0], base, at[1], facing[side], () => {
    const floors = max(1, floor((h - 0.9) / storey)),
      n = max(1, floor((along - 1.6) / gap))
    for (let f = 0; f < floors; f++)
      for (let i = 0; i < n; i++) {
        const u = -along / 2 + 0.8 + (i + 0.5) * ((along - 1.6) / n)
        if (door !== null && f === 0 && Math.abs(u - door) < 1.3) continue
        b.box(u, 1.75 + f * storey, 0.03, 0.82, 1.15, 0.1, tones.glass, null, 'glass')
      }
    if (door !== null) b.box(door, 1.2, 0.03, 1.3, 2.4, 0.12, tones.oak, null, 'wood')
  })
}

// A rectangular range [x, X, z, Z] with a pitched roof, h metres from its
// floor to the wall head. On a slope a range whose ridge runs down the hill
// is cut into lengths that each take the ground at their upper end, with
// stone made up beneath.
export function range(b, plan, h, o = {}) {
  const [x0, x1, z0, z1] = plan
  const { wall = tones.plaster, roofing = tones.tile, skin = 'plaster', pitch = 0.9, step = 10 } = o
  const alongX = (o.ridge ?? (x1 - x0 >= z1 - z0 ? 'x' : 'z')) === 'x'
  const n = alongX && fall(x1) - fall(x0) > 0.6 ? ceil((x1 - x0) / step) : 1
  for (let i = 0; i < n; i++) {
    const a = x0 + ((x1 - x0) * i) / n,
      c = x0 + ((x1 - x0) * (i + 1)) / n
    const floor = fall(c),
      base = fall(a) - 0.5,
      top = floor + h
    const cx = (a + c) / 2,
      cz = (z0 + z1) / 2
    b.box(cx, (base + top) / 2, cz, c - a, top - base, z1 - z0, wall, null, skin)
    // A stone plinth where the ground falls away, and a course at the foot.
    b.box(cx, (base + floor + 0.45) / 2, cz, c - a + 0.08, floor + 0.45 - base, z1 - z0 + 0.08, tones.stone, null, 'stone')
    const span = alongX ? z1 - z0 : c - a,
      len = alongX ? c - a : z1 - z0
    b.local(cx, top, cz, alongX ? 0 : -PI / 2, () =>
      roof(b, len, span, (span / 2) * pitch, roofing, wall, skin),
    )
    for (const side of o.faces || []) {
      if ((side === 'n' && i < n - 1) || (side === 's' && i > 0)) continue
      const across = side === 'n' || side === 's'
      const [lo, hi, centre] = across ? [z0, z1, cz] : [a, c, cx]
      const door = o.door?.[0] === side && o.door[1] >= lo && o.door[1] <= hi
      // Local x runs along the face: +z on the south face, -z on the north, and so on.
      const sign = { n: -1, s: 1, e: 1, w: -1 }[side]
      openings(b, [a, c, z0, z1], side, floor, h, { door: door ? sign * (o.door[1] - centre) : null })
    }
  }
}

// St Paul's School, on the east side of the way past the east end.
// Colet's school of 1512; size invented.
export function school(b, solid) {
  const plan = [-68, -44, -60, -42]
  range(b, plan, 7.6, { ridge: 'x', wall: tones.ashlar, skin: 'stone', roofing: tones.lead, faces: ['w', 's'], door: ['w', -55] })
  range(b, [-50, -44, -60, -54], 9.4, { ridge: 'z', wall: tones.ashlar, skin: 'stone', roofing: tones.lead })
  solid(plan)
}

// A porch before the south transept door. The model draws the south front
// plainly, so the door the route is named for gets its own mass.
export function southDoor(b, solid) {
  const x = -79.6,
    z = -158
  b.local(x, 0, z, -PI / 2, () => {
    b.box(0, 3.4, 0.9, 7.4, 6.8, 1.9, tones.ashlar, null, 'stone')
    b.box(0, 1.9, 1.88, 2.6, 3.8, 0.12, tones.dark, null, 'wood')
    b.box(0, 4.15, 1.9, 3.3, 0.4, 0.2, tones.stone, null, 'stone')
    for (const s of [-1, 1]) b.box(s * 3.9, 3.9, 0.9, 0.8, 7.8, 2.2, tones.stone, null, 'stone')
    b.face([-3.9, 6.8, 1.85], [3.9, 6.8, 1.85], [0, 9.2, 1.85], [0, 9.2, 1.85], tones.ashlar, 'stone')
  })
  solid([x - 2.2, x, z - 4.3, z + 4.3])
}

// The chapter house and its two-storey cloister, with St Gregory's against
// the south-west of the nave, as one mass (Route.md, after Benham and Stow).
// The cloister's plan and heights are invented.
export function cloister(b, solid) {
  const x0 = -96,
    x1 = -52,
    z0 = -240,
    z1 = -178
  const walk = { wall: tones.stone, skin: 'stone', roofing: tones.lead, pitch: 0.5 }
  range(b, [x0, x1, z1 - 8, z1], 8, { ...walk, ridge: 'x', faces: ['e'] })
  range(b, [x0, x1, z0, z0 + 8], 8, { ...walk, ridge: 'x' })
  range(b, [x0, x0 + 8, z0 + 8, z1 - 8], 8, { ...walk, ridge: 'z', faces: ['s'] })
  // The chapter house of 1332 in the garth, octagonal under a lead roof.
  const cx = -74,
    cz = -209
  b.cyl(cx, 8, cz, 9.5, 9.5, 16, tones.ashlar, 8, null, 'stone')
  b.cyl(cx, 19, cz, 0.4, 10.4, 6, tones.lead, 8, null, 'base')
  // St Gregory's, the petty canons' church, against the nave.
  range(b, [-72, -52, -254, -240], 10, { ridge: 'z', wall: tones.stone, skin: 'stone', roofing: tones.old })
  b.local(0, 0, 0, 0, () => tower(b, -70.5, -251.5, 5, 17, 0xd2c3a6))
  solid([x0, x1, z0, z1])
  solid([-73, -52, -255, -240])
}

// Houses of the precinct and Paul's Head and Paul's Bakehouse are corner
// blocks at the head of Paul's Chain (Stow: the Paul's Head on the east, the
// Bakehouse over against it). Their sizes are invented.
export function paulsHead(b, solid) {
  const plan = [-131.6, -113, fronts.chainEast, -178]
  range(b, [-122.4, -113, fronts.chainEast, -178], 9.6, { ridge: 'z', wall: tones.wash, faces: ['w'], door: ['w', -117.6] })
  range(b, [-131.6, -122.8, fronts.chainEast, -178], 9.2, { ridge: 'z', wall: tones.plaster, faces: ['w', 's'] })
  // The sign of the Paul's Head on a bracket over the street.
  b.box(-118, fall(-118) + 4.3, fronts.chainEast - 0.7, 0.12, 0.12, 1.5, tones.oak, null, 'wood')
  b.box(-118, fall(-118) + 3.5, fronts.chainEast - 1.25, 0.08, 1.1, 0.9, 0x7c2d23, null, 'wood')
  solid(plan)
}
export function bakehouse(b, solid) {
  const plan = [-131.6, -111.6, -212, fronts.chainWest]
  range(b, plan, 8.4, { ridge: 'x', wall: tones.brick, skin: 'brick', roofing: tones.old, faces: ['e', 's'], door: ['e', -121] })
  b.box(-116, fall(-116) + 11.5, -209, 1.6, 5, 1.6, tones.brick, null, 'brick')
  solid(plan)
}

// The South Chain: two posts each side of the carriageway, the chain slung
// across it, and a gap for walkers at each side.
export function southChain(b, solid) {
  const x = -111.5,
    y = fall(x)
  for (const z of [axis - 1.6, axis + 1.6]) {
    b.box(x, y + 0.6, z, 0.3, 1.2, 0.3, tones.oak, null, 'wood')
    b.box(x, y + 1.24, z, 0.36, 0.1, 0.36, tones.oak, null, 'wood')
    solid([x - 0.2, x + 0.2, z - 0.2, z + 0.2])
  }
  for (let i = 0; i < 12; i++) {
    const u = i / 12,
      v = (i + 1) / 12
    const h = (k) => y + 1.0 - 0.45 * sin(PI * k)
    b.beam([x, h(u), axis - 1.6 + 3.2 * u], [x, h(v), axis - 1.6 + 3.2 * v], 0.035, 0.035, 0x3d3a37, 'metal')
  }
}

// Doctors' Commons: "one other great house builded of stone" on the west
// side below Knightrider Street (Stow). Four ranges round a court; size
// invented.
export function doctorsCommons(b, solid) {
  const x0 = -197.5,
    x1 = -167.6,
    z0 = -227,
    z1 = fronts.hillWest
  const o = { wall: tones.ashlar, skin: 'stone', roofing: tones.lead, pitch: 0.7 }
  range(b, [x0, x1, z1 - 8.5, z1], 10.4, { ...o, ridge: 'x', faces: ['e'], door: ['e', -183] })
  range(b, [x0, x1, z0, z0 + 8], 9.6, { ...o, ridge: 'x' })
  range(b, [x1 - 8, x1, z0 + 8, z1 - 8.5], 9.6, { ...o, ridge: 'z', faces: ['n'] })
  range(b, [x0, x0 + 8, z0 + 8, z1 - 8.5], 9.6, { ...o, ridge: 'z' })
  // A stone gateway into the court.
  const y = fall(-183)
  b.box(-183, y + 2.2, z1 + 0.15, 3.6, 4.4, 0.3, tones.stone, null, 'stone')
  b.box(-183, y + 1.7, z1 + 0.22, 2.4, 3.4, 0.2, tones.dark, null, 'wood')
  solid([x0, x1, z0, z1])
}

// Derby House, where the heralds kept office: three sides of a quadrangle
// with a hall in the south range and a gateway in the west range on the
// street (Survey of London, monograph 16). Proportions invented.
export function derbyHouse(b, solid) {
  const x0 = -195.5,
    x1 = -167.6,
    z0 = -163,
    z1 = fronts.hillEast
  const o = { wall: tones.brick, skin: 'brick', roofing: tones.tile, pitch: 0.95 }
  // The west range, broken by the gateway.
  const gx = -181.5
  range(b, [x0, gx - 2.2, z1, z1 + 7.5], 9, { ...o, ridge: 'x', faces: ['w'] })
  range(b, [gx + 2.2, x1, z1, z1 + 7.5], 9, { ...o, ridge: 'x', faces: ['w'] })
  const y = fall(gx + 2.2)
  b.box(gx, y + 7.2, z1 + 3.75, 4.4, 3.6, 7.5, tones.brick, null, 'brick')
  b.local(gx, y + 7.2 + 1.8, z1 + 3.75, 0, () => roof(b, 4.4, 7.5, 3.2, tones.tile, tones.brick, 'brick'))
  for (const s of [-1, 1]) b.box(gx + s * 2.0, y + 2.7, z1 + 0.2, 0.6, 5.4, 0.5, tones.stone, null, 'stone')
  b.box(gx, y + 5.5, z1 + 0.2, 4.6, 0.6, 0.5, tones.stone, null, 'stone')
  b.box(gx, y + 2.6, z1 + 0.5, 3.4, 5.2, 0.15, tones.oak, null, 'wood')
  // The north and south ranges, the hall to the south. A garden wall to the east.
  range(b, [x1 - 7, x1, z0, z1 + 7.5], 8.6, { ...o, ridge: 'z', faces: ['n'] })
  range(b, [x0, x0 + 8, z0, z1 + 7.5], 10.2, { ...o, ridge: 'z' })
  const wy = fall(x0)
  b.box((x0 + x1) / 2, wy + 1.4, z0 + 0.3, x1 - x0, 3.6, 0.5, tones.brick, null, 'brick')
  solid([x0, x1, z1, z0 + 0.6])
  solid([x0, x1, z1 + 7.5, z0])
}

// Woodmongers' Hall, on the east side below Derby House (Stow). Lower than
// its neighbours; size invented. Timber stacked in its yard.
export function woodmongers(b, solid) {
  const plan = [-228.5, -212.2, fronts.hillEast, -180]
  range(b, plan, 5.4, { ridge: 'x', wall: tones.wash, faces: ['w'], door: ['w', -220], pitch: 1 })
  for (let i = 0; i < 5; i++) {
    const x = -226 + i * 3,
      y = fall(x)
    for (let j = 0; j < 3; j++) b.cyl(x, y + 0.25 + j * 0.42, -178.6 + (j % 2) * 0.2, 0.2, 0.2, 2.6, 0x8a6a48, 6, [PI / 2, 0, 0], 'wood')
  }
  solid(plan)
  solid([-228, -213, -180, -177])
}

// St Benet's at the west corner of the hill and Thames Street (Stow). The
// pre-Fire church's form is not established; a plain nave and a corner tower.
export function stBenet(b, solid) {
  const x0 = -233.8,
    x1 = -219.2,
    z0 = -216,
    z1 = fronts.hillWest
  range(b, [x0, x1 - 0.2, z0, z1 - 4.6], 8, { ridge: 'z', wall: tones.stone, skin: 'stone', roofing: tones.lead, faces: ['s'] })
  range(b, [x0 + 2, x1, z1 - 4.6, z1], 6, { ridge: 'z', wall: tones.stone, skin: 'stone', roofing: tones.lead })
  b.local(0, fall(x0), 0, 0, () => tower(b, x0 + 2.6, z1 - 2.6, 5.2, 17.5, 0xcfc0a2))
  solid([x0, x1, z0, z1])
}

// St Peter's, Paul's Wharf, where Peter's Hill meets Thames Street, about
// 50 m east of the route (Stow; Lost London Churches). Seen along the street.
export function stPeter(b, solid) {
  const x0 = -233.6,
    x1 = -224
  range(b, [x0, x1, -150, -134], 7.5, { ridge: 'z', wall: tones.stone, skin: 'stone', roofing: tones.lead, faces: ['s'] })
  b.local(0, fall(x0), 0, 0, () => tower(b, x0 + 2.4, -150.5, 4.8, 18.5, 0xcdbea2))
  solid([x0, x1, -153, -134])
}

// Huntington House (east) and Scrope's Inn (west) stand either side of the
// wharf (Stow). Sizes invented.
export function huntington(b, solid) {
  const plan = [wharfEdge, fronts.thames[0], -184, -162]
  range(b, plan, 10.6, { ridge: 'z', wall: tones.plaster, roofing: tones.tile, faces: ['n', 's'] })
  range(b, [wharfEdge, fronts.thames[0], -184, -176], 11.4, { ridge: 'x', wall: tones.wash, faces: ['w'], door: ['w', -250] })
  solid(plan)
}
export function scropes(b, solid) {
  const plan = [wharfEdge, fronts.thames[0], -226, -204]
  range(b, plan, 9.2, { ridge: 'z', wall: tones.ashlar, skin: 'stone', roofing: tones.old, faces: ['n', 's'] })
  range(b, [wharfEdge, fronts.thames[0], -212, -204], 10, { ridge: 'x', wall: tones.ashlar, skin: 'stone', roofing: tones.old, faces: ['e'] })
  solid(plan)
}

// The river wall along the whole front, and the common stair (Stow: "a
// large landing place, with a common staire vpon the Riuer of Thames").
// Its form is not established; a stone flight out from the wall.
export function wharf(b, solid) {
  const top = fall(wharfEdge),
    low = -15.5
  // The face of the wall, east and west of the stair.
  for (const [z0, z1] of [
    [-470, stair.z],
    [stair.Z, 60],
  ]) {
    b.box(wharfEdge - 0.6, (top + low) / 2, (z0 + z1) / 2, 1.2, top - low, z1 - z0, tones.stone, null, 'stone')
    b.box(wharfEdge - 0.6, top + 0.12, (z0 + z1) / 2, 1.3, 0.24, z1 - z0, tones.ashlar, null, 'stone')
  }
  // Ten steps down to a landing at the water.
  const steps = 10,
    run = (stair.x - stair.X) / steps
  for (let i = 0; i < steps; i++) {
    const x = stair.x - run * (i + 0.5),
      y = top + ((stair.low - top) * (i + 1)) / steps
    b.box(x, (y + low) / 2, axis, run + 0.02, y - low, stair.Z - stair.z, tones.stone, null, 'stone')
  }
  const fx = (stair.X + stair.foot) / 2
  b.box(fx, (stair.low + low) / 2, axis, stair.X - stair.foot + 0.6, stair.low - low, stair.Z - stair.z + 1.2, tones.stone, null, 'stone')
  // Low walls either side of the flight, and posts to tie a boat.
  for (const s of [-1, 1]) {
    const z = axis + s * (1.5 + 0.3)
    for (let i = 0; i < steps; i++) {
      const x = stair.x - run * (i + 0.5),
        y = top + ((stair.low - top) * (i + 1)) / steps
      b.box(x, (y + 0.55 + low) / 2, z, run + 0.02, y + 0.55 - low, 0.6, tones.ashlar, null, 'stone')
    }
    solid([stair.foot - 0.6, stair.x, z - 0.3, z + 0.3])
    b.box(stair.foot - 0.2, stair.low + 0.5, axis + s * 1.9, 0.3, 1.0, 0.3, tones.oak, null, 'wood')
  }
  // A few mooring posts along the wharf edge.
  for (const z of [-202, -198, -189, -186]) b.box(wharfEdge + 0.4, top + 0.45, z, 0.32, 0.9, 0.32, tones.oak, null, 'wood')
}

// Baynard's Castle, west of the wharf, its river front rising from the
// water. Rebuilt by Henry VII "in a more palatial style" (MoEML); held by
// the Earl of Pembroke. Its distance from the wharf and the reach of its
// front are not established. Placed for the view up the river.
export function baynards(b, solid) {
  const x0 = -278,
    x1 = -242,
    z0 = -312,
    z1 = -258,
    low = -15
  const top = fall(x1) + 14
  b.box((x0 + x1) / 2, (top + low) / 2, (z0 + z1) / 2, x1 - x0, top - low, z1 - z0, tones.ashlar, null, 'stone')
  for (let i = 0; i <= 4; i++) {
    const z = z0 + ((z1 - z0) * i) / 4
    b.cyl(x0, (top + 3 + low) / 2, z, 3.2, 3.4, top + 3 - low, tones.ashlar, 8, null, 'stone')
    b.cyl(x0, top + 4.2, z, 0.2, 3.6, 2.4, tones.lead, 8, null, 'base')
  }
  for (let i = 0; i < 18; i++) b.box(x0 + 0.2, top + 0.5, z0 + 1.5 + i * 3, 0.6, 1, 1.4, tones.ashlar, null, 'stone')
  // Ranges within the court, seen above the walls.
  range(b, [x0 + 6, x1 - 6, z0 + 8, z0 + 16], 17, { ridge: 'x', wall: tones.ashlar, skin: 'stone', roofing: tones.lead, pitch: 0.6 })
  range(b, [x0 + 6, x1 - 6, z1 - 16, z1 - 8], 17, { ridge: 'x', wall: tones.ashlar, skin: 'stone', roofing: tones.lead, pitch: 0.6 })
  for (let i = 0; i < 9; i++) b.box(x0 - 0.05, low + 4 + (i % 3) * 4.5, z0 + 6 + Math.floor(i / 3) * 18, 0.1, 1.6, 1.0, tones.glass, null, 'glass')
  solid([x0, x1, z0, z1])
}

// Plain closures where a cross street leaves the walk: a cart left across
// the way, or a gate.
export function cart(b, solid, x, z, a = 0) {
  const y = fall(x)
  b.local(x, y, z, a, () => {
    b.box(0, 0.95, 0, 3.0, 0.14, 1.5, 0x8a6446, null, 'wood')
    for (const s of [-1, 1]) {
      b.box(0, 1.2, s * 0.72, 3.0, 0.4, 0.06, 0x7a583c, null, 'wood')
      b.cyl(0.3, 0.62, s * 0.86, 0.62, 0.62, 0.1, 0x5a3d28, 12, [PI / 2, 0, 0], 'wood')
      b.beam([1.5, 0.95, s * 0.5], [3.4, 0.45, s * 0.55], 0.09, 0.09, 0x6e4e34, 'wood')
    }
    for (let i = 0; i < 5; i++) b.cyl(-0.9 + i * 0.45, 1.3, 0, 0.2, 0.2, 1.4, 0x9a7b55, 7, [PI / 2, 0, 0], 'wood')
  })
  const c = cos(a),
    s = sin(a)
  const w = Math.abs(c) * 4.4 + Math.abs(s) * 1.8,
    d = Math.abs(s) * 4.4 + Math.abs(c) * 1.8
  solid([x - w / 2, x + w / 2, z - d / 2, z + d / 2])
}
export function gate(b, solid, x0, x1, z) {
  const x = (x0 + x1) / 2,
    y = fall(x)
  for (const px of [x0 + 0.2, x1 - 0.2]) b.box(px, y + 1.2, z, 0.3, 2.4, 0.3, tones.oak, null, 'wood')
  b.box(x, y + 1.05, z, x1 - x0 - 0.4, 2.1, 0.1, 0x6b4a32, null, 'wood')
  b.box(x, y + 2.25, z, x1 - x0, 0.16, 0.2, tones.oak, null, 'wood')
  solid([x0, x1, z - 0.3, z + 0.3])
}
// A house standing across the end of a lane, where it turns out of sight.
export function blind(b, solid, x0, x1, z0, z1) {
  range(b, [x0, x1, z0, z1], 7.6, { ridge: 'x', wall: tones.wash, faces: ['e'] })
  solid([x0, x1, z0, z1])
}
