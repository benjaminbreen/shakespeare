// The crowd's clothes and bodies, cut from the close figures' own patterns.
//
// Every garment, head and thing carried is sewn once by the builders in
// src/players/, on a figure of plain proportions, and then thinned to three
// weights of mesh: 0 for the near crowd, 1 for the middle of a street, 2 for
// far off and for shadows. A person of the crowd is drawn from six to ten of
// these pieces. Their own colours and build are applied by the shader
// (draw.js), so one piece serves everybody who wears it.
//
// A vertex keeps which colour of the wearer it takes, or its own colour if it
// is linen, leather or brass; the bones it follows; and which measure of the
// body widens it.
import * as T from 'three'
import { Batch, group } from '../../players/geometry.js'
import { measure } from '../../players/measure.js'
import { Figure } from '../../players/detail.js'
import { fitWear, kinds } from '../../players/surface.js'
import { calf, creases, makePerson, shoe, tailor } from '../../players.js'
import { hose, petticoat, skirt, sleeve, top } from '../../players/wardrobe.js'
import { beneath, cloak, gown as longGown, gownSleeve, outerMark, sword } from '../../players/layers.js'
import { aid, held, load } from '../../players/carried.js'
import { fingers, palm } from '../../players/hands.js'
import { headwear } from '../../players/caps.js'
import { makeTraits, lockMaterial } from '../../players/likeness.js'
import { chinDepthBelowPivot, portraitSteps } from '../../players/portrait.js'
import { bookStack } from '../../lab/performance.js'
import { waterBearer } from '../../west/water.js'
import { wares } from '../wares.js'
import { forGame } from '../../people.js'

const { abs, atan2, floor, hypot, max, min, PI, round } = Math
const ramp = T.MathUtils.smoothstep
const slide = (t) => ramp(t, 0, 1)
export const tiers = 3

// The crowd's own skeleton. The cloth of a long skirt, cloak or gown hangs
// from two rings of eight, one down to the knee and one from there to the hem.
export const bones = [
  'Hips', 'Doublet', 'Head', 'Shoulder-', 'Elbow-', 'Wrist-', 'Shoulder+', 'Elbow+', 'Wrist+',
  'Thigh-', 'Knee-', 'Ankle-', 'Thigh+', 'Knee+', 'Ankle+', 'Held', 'Aid', 'Goods',
]
export const clothBone = bones.length
export const boneCount = clothBone + 16
const boneOf = Object.fromEntries(bones.map((name, i) => [name, i]))

// Colours a person brings. 0 is the piece's own colour.
export const regions = {
  own: 0, body: 1, sleeve: 2, legs: 3, trim: 4, hose: 5, hat: 6, outer: 7, skin: 8, hair: 9, beard: 10,
}
// Measures of the body, in the order a chain of them runs up a garment, so a
// vertex between two of them can take a share of each.
export const zones = {
  hem: 0, hip: 1, waist: 2, bulk: 3, breadth: 4, neck: 5, outer: 6, outerBreadth: 7, outerNeck: 8,
  arm: 9, hand: 10, thigh: 11, calf: 12, ankle: 13, head: 14, own: 15,
}

// The plain figure. Pure red, green and so on stand for the wearer's colours
// and are told apart when the piece is taken to bits.
const red = '#ff0000', green = '#00ff00', blue = '#0000ff', yellow = '#ffff00', cyan = '#00ffff', magenta = '#ff00ff'
const plain = {
  height: 177.5, age: 30, shoulders: 0, weight: 0, waist: 0, hips: 0, limbs: 0, stoop: 0, legs: 0, wear: 0,
  apron: 'none', outer: 'none', under: 'none', hat: 'none', carry: 'none', aid: 'none', gear: 'none', badge: 'none',
  collar: 'band', breeches: 'plain', shoes: 'shoes', sleeves: 'full', letterPouch: false,
}
export function figure(female, more = {}) {
  const base = forGame(female ? 'woman' : 'porter', female ? 27 : 78)
  const d = {
    ...base, ...plain, outfit: female ? 'kirtle' : 'doublet', seed: 4, slot: 4, personalSeed: 4, female, fine: false,
    colors: [red, green, blue, yellow, cyan], skin: magenta, hatColor: red, outerColor: red, ...more,
  }
  const m = measure(d)
  const traits = makeTraits({ ...d, skin: '#c98f6b', hair: '#5a3a26' })
  const drop = 0.01 + 0.004 * traits.neck
  d.neckDrop = drop / m.torso
  d.chinY = 0.639 - (drop + 0.54 * m.headSize * chinDepthBelowPivot(traits)) / m.torso
  d.neckScale = 1
  d.neckWidth = 1
  return { d, m, traits, drop }
}
export const reference = { man: figure(false), woman: figure(true) }

// Where each bone rests on the plain figure. Men and women share it.
const M = reference.man.m
const at = {
  Hips: [0, M.hip, 0],
  Doublet: [0, M.hip, 0],
  Head: [0, M.hip + 0.639 * M.torso - reference.man.drop, 0.023],
}
for (const [mark, d] of [['-', -1], ['+', 1]]) {
  const x = d * 0.197 * M.breadth, y = M.hip + 0.45 * M.torso
  at['Shoulder' + mark] = [x, y, 0]
  at['Elbow' + mark] = [x, y - 0.309, 0]
  at['Wrist' + mark] = [x, y - 0.563, 0]
  const hip = d * 0.091 * M.hipSpan
  at['Thigh' + mark] = [hip, M.hip, 0]
  at['Knee' + mark] = [hip, M.hip - M.L, 0]
  at['Ankle' + mark] = [hip, M.hip - 2 * M.L, 0]
}
at.Held = [at['Wrist-'][0], at['Wrist-'][1] - 0.085, 0.012]
at.Aid = [at['Wrist+'][0], at['Wrist+'][1] - 0.085, 0.012]
at.Goods = [0, M.hip + 0.2, 0.34]
export const rest = at
export const knee = 0.47 * M.leg

// ---------------------------------------------------------------- Sewing

// A batch that remembers where each sheet, ball and rod begins, so that it
// can be thinned row by row afterwards.
class Workbasket extends Batch {
  blocks = []
  panels = []
  taken = 0
  constructor() {
    super()
    // An apron looks for the cloth it is sewn to.
    this.bins.set('base', { pos: [], norm: [], color: [], uv: [], index: [], kind: [], shade: [] })
  }
  add(geometry, ...rest) {
    const bin = this.bins.get(rest[8] ?? 'base')
    const offset = bin ? bin.pos.length / 3 : 0, first = bin ? bin.index.length : 0
    super.add(geometry, ...rest)
    const now = this.bins.get(rest[8] ?? 'base')
    const block = { offset, count: now.pos.length / 3 - offset, first, length: now.index.length - first }
    if (this.panels.length > this.taken) {
      const p = this.panels[this.panels.length - 1]
      Object.assign(block, { columns: p.columns, rows: p.rows, wrap: p.wrap })
      this.taken = this.panels.length
    } else if (geometry.type === 'SphereGeometry')
      Object.assign(block, { columns: geometry.parameters.widthSegments, rows: geometry.parameters.heightSegments, wrap: true, ball: true })
    else if (geometry.type === 'CylinderGeometry')
      Object.assign(block, { columns: geometry.parameters.radialSegments, rows: 1, wrap: true, rod: true })
    this.blocks.push(block)
  }
}

// A cloth's colour is a wearer's colour times a tone, or its own.
const tone = [0, 0, 0]
function dye(r, g, b, map) {
  const top = max(r, g, b)
  if (top < 1e-5) return (tone[0] = tone[1] = tone[2] = 0)
  let code = 0
  if (r > 0.4 * top) code |= 1
  if (g > 0.4 * top) code |= 2
  if (b > 0.4 * top) code |= 4
  const pure = min(r, g, b) < 0.004 * top
  const region = pure ? map[code] : undefined
  if (region === undefined) {
    tone[0] = r
    tone[1] = g
    tone[2] = b
    return 0
  }
  tone[0] = tone[1] = tone[2] = top
  return region
}
const R = regions
const dress = { 1: R.body, 2: R.sleeve, 4: R.legs, 3: R.trim, 6: R.hose, 5: R.skin }
const covering = { ...dress, 1: R.outer }
const capping = { ...dress, 1: R.hat }
const own = {}

// Which measure of the body a point follows, from the height it was cut at.
// It mirrors `tailor` in src/players.js.
function zoneAt(name, y, mark) {
  if (name === 'Doublet' || name === 'Skirt' || name === 'Hips') {
    if (name === 'Skirt' && mark) {
      if (y < 0.36) return zones.outer + ramp(y, 0.2, 0.36)
      return zones.outerBreadth + slide((y - 0.455) / 0.098)
    }
    if (y < 0) return name === 'Skirt' ? 1 - ramp(-y, 0, 0.79) : zones.hip
    return zones.hip + slide((y + 0.01) / 0.119) + slide((y - 0.145) / 0.18) + slide((y - 0.3) / 0.115) + slide((y - 0.455) / 0.098)
  }
  if (name === 'Head') return zones.head
  if (name === 'Shoulder' || name === 'Elbow') return zones.arm
  if (name === 'Wrist') return zones.hand
  if (name === 'Thigh') return zones.thigh + slide((-y - 0.18) / 0.23)
  if (name === 'Knee') return zones.calf + slide((-y - 0.22) / 0.181)
  return zones.own
}

// The bones a point follows. `x`, `y`, `z` are measured from its own bone.
const pull = { a: 0, b: 0, w: 0 }
function follow(name, side, x, y, z, kind, how) {
  const mark = side < 0 ? '-' : '+'
  const set = (a, b = a, w = 0) => {
    pull.a = a
    pull.b = b
    pull.w = w
  }
  if (name === 'Doublet') {
    if (kind === kinds.skin) return set(1, 2, ramp(y - at.Head[1] + at.Hips[1], -0.08, 0.009))
    if (y < 0.068 && how === 'tabs') return set(1, x < 0 ? 9 : 12, 0.35 * ramp(-y, -0.04, 0.068) * ramp(abs(x), 0, 0.08))
    return set(1)
  }
  if (name === 'Skirt') {
    // The waist stays with the ribs.
    const up = ramp(y, -0.1, 0.055)
    if (y > -0.1 || how === 'cape') return set(0, 1, up)
    if (how === 'coat') return set(0, x < 0 ? 9 : 12, 0.62 * ramp(-y, 0.08, 0.3) * ramp(abs(x), 0.01, 0.1))
    const turn = (atan2(x, z) / (PI / 4) + 8) % 8
    const i = floor(turn) % 8
    const ring = clothBone + (-y > knee ? 8 : 0)
    return set(ring + i, ring + ((i + 1) % 8), turn - floor(turn))
  }
  if (name === 'Shoulder') {
    const bend = 0.5 * (1 - ramp(y + 0.309, 0, 0.105))
    if (bend > 0.004) return set(boneOf['Shoulder' + mark], boneOf['Elbow' + mark], bend)
    return set(boneOf['Shoulder' + mark], 1, 0.6 * ramp(y, -0.075, 0.05) * ramp(-side * x, 0, 0.065))
  }
  if (name === 'Elbow') return set(boneOf['Elbow' + mark], boneOf['Shoulder' + mark], 0.5 * ramp(y, -0.105, 0))
  if (name === 'Thigh') return set(boneOf['Thigh' + mark], how === 'breeches' ? 1 : 0, ramp(y, -0.13, 0.021))
  if (name === 'Hips' || name === 'Head' || name in boneOf) return set(boneOf[name])
  return set(boneOf[name + mark])
}

// One part of a piece: what a bone's builder draws, fitted and measured.
// `map` says whose colours the pure ones are; `how` picks how the cloth moves.
function sew(who, name, side, draw, { map = dress, how = '', from = 0, only } = {}) {
  const { d, m } = who
  const b = new Workbasket()
  const key = name === 'Skirt' ? 'Hips' : name in at ? name : name + (side < 0 ? '-' : '+')
  const pos = new T.Vector3(...at[key])
  b.frame.makeTranslation(pos.x, pos.y, pos.z)
  draw(b)
  const bin = b.bins.get('base')
  if (!bin) return null
  const n = bin.pos.length / 3
  if (!n) return null
  const zone = new Float32Array(n), mark = new Uint8Array(n)
  for (let i = 0; i < n; i++) {
    mark[i] = bin.uv[2 * i + 1] > outerMark - 0.5 ? 1 : bin.uv[2 * i] > 1.5 ? 2 : 0
    zone[i] = zoneAt(name, bin.pos[3 * i + 1] - pos.y, mark[i] === 1)
  }
  creases(name, bin, pos, 0)
  tailor(d, { ...m, hatSize: m.headSize })(name, bin, pos, 0)
  const part = { name, side, pos, bin, blocks: b.blocks, zone, mark, map, how }
  if (from || only) part.blocks = b.blocks.filter((block, i) => i >= from && (!only || only(block, bin, mark)))
  part.worn = soiling(part, n)
  return part
}
// The close figures' own measure of where cloth soils and gathers.
function soiling({ name, pos, bin }, n) {
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(bin.pos, 3))
  const surface = new Float32Array(2 * n)
  for (let i = 0; i < n; i++) surface[2 * i] = bin.kind[i]
  geometry.setAttribute('surface', new T.BufferAttribute(surface, 2))
  geometry.setAttribute('skinIndex', new T.BufferAttribute(new Uint16Array(4 * n), 4))
  const inverse = new T.Matrix4().makeTranslation(-pos.x, -pos.y, -pos.z)
  fitWear({ isSkinnedMesh: true, geometry, parent: null, bindMatrix: new T.Matrix4(),
    skeleton: { boneInverses: [inverse], bones: [{ name }] } }, true)
  return geometry.attributes.worn.data.array
}

// -------------------------------------------------------------- Thinning

// How far the thinned surface may stand from the pattern, in metres, the
// smallest piece worth keeping, and how far apart the rows of hanging cloth
// may be, since a straight skirt needs them to bend over a knee.
const measures = [
  { off: 0.0042, least: 0.011, hang: 0.17, limb: 6, lift: 0.002 },
  { off: 0.0105, least: 0.034, hang: 0.26, limb: 5, lift: 0.006 },
  { off: 0.026, least: 0.075, hang: 0.48, limb: 4, lift: 0.012 },
]
const P = [0, 0, 0]
function apart(pos, p, a, b) {
  // The distance of p from the straight line a to b.
  const ax = pos[a], ay = pos[a + 1], az = pos[a + 2]
  const ux = pos[b] - ax, uy = pos[b + 1] - ay, uz = pos[b + 2] - az
  const vx = pos[p] - ax, vy = pos[p + 1] - ay, vz = pos[p + 2] - az
  const uu = ux * ux + uy * uy + uz * uz
  const t = uu > 1e-12 ? max(0, min(1, (vx * ux + vy * uy + vz * uz) / uu)) : 0
  return hypot(vx - t * ux, vy - t * uy, vz - t * uz)
}
// Keep the lines of a sheet that matter: add the one furthest from the
// surface so far until none is further than `off`.
function lines(count, seeds, off, error) {
  const keep = [...seeds]
  const worst = (a, b) => {
    let far = off, at = -1
    for (let j = a + 1; j < b; j++) {
      const e = error(j, a, b)
      if (e > far) {
        far = e
        at = j
      }
    }
    return at
  }
  for (let i = 0; i < keep.length - 1;) {
    const j = worst(keep[i], keep[i + 1])
    if (j < 0) i++
    else keep.splice(i + 1, 0, j)
  }
  return keep
}
function thin(part, tier, out, options = {}) {
  const { bin, blocks, zone, mark, map, worn, side, pos } = part
  const rule = { ...measures[tier], ...options[tier] }
  const { pos: q, norm: n } = bin
  for (const block of blocks) {
    const { offset, count, columns, rows, wrap, rod } = block
    // Leave out what is too small to see: buttons, stitches, piping.
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity
    for (let i = offset; i < offset + count; i++) {
      x0 = min(x0, q[3 * i]); x1 = max(x1, q[3 * i])
      y0 = min(y0, q[3 * i + 1]); y1 = max(y1, q[3 * i + 1])
      z0 = min(z0, q[3 * i + 2]); z1 = max(z1, q[3 * i + 2])
    }
    const span = [x1 - x0, y1 - y0, z1 - z0].sort((a, b) => a - b)
    if (span[2] < rule.least || (span[1] < rule.least * 0.42 && span[2] < rule.least * 14)) continue
    if (options.skip?.(block, { part, tier, span, x0, x1, y0, y1, z0, z1 })) continue
    if (!columns) {
      emit(part, out, block, tier)
      continue
    }
    const w = columns + 1
    const col = 3 * offset
    const id = (i, j) => col + 3 * (j * w + i)
    const stepC = max(1, floor(columns / 12)), stepR = max(1, floor(rows / 12))
    const R0 = [0, rows]
    // Rows of a long garment, close enough to follow the knee.
    const hanging = part.name === 'Skirt' && y1 - y0 > 0.3 && part.how !== 'coat'
    if (hanging && rows > 2) {
      const need = Math.ceil((y1 - y0) / rule.hang)
      for (let k = 1; k < need; k++) {
        const goal = y0 + ((y1 - y0) * k) / need
        let best = 0, near = Infinity
        for (let j = 1; j < rows; j++) {
          const e = abs(q[id(columns >> 1, j) + 1] - goal)
          if (e < near) {
            near = e
            best = j
          }
        }
        if (best && !R0.includes(best)) R0.push(best)
      }
      R0.sort((a, b) => a - b)
    }
    const J = lines(rows, R0, rule.off, (j, a, b) => {
      let e = 0
      for (let i = 0; i < w; i += stepC) e = max(e, apart(q, id(i, j), id(i, a), id(i, b)))
      return e
    })
    const seeds = wrap ? (columns >= 6 ? [0, round(columns / 3), round((2 * columns) / 3), columns] : [0, 1, 2, 3, 4, 5, 6].filter((i) => i <= columns)) : [0, columns]
    const I = lines(columns, seeds, rule.off, (i, a, b) => {
      let e = 0
      for (let j = 0; j <= rows; j += stepR) e = max(e, apart(q, id(i, j), id(a, j), id(b, j)))
      return e
    })
    // An even count of sides round a limb looks better than the first few
    // the measure happened to choose.
    let around = I
    if (wrap) {
      const sides = min(columns, max(span[1] > 0.03 ? rule.limb : 3, I.length - 1, options.sides?.[tier] || 0))
      around = Array.from({ length: sides + 1 }, (_, i) => round((i * columns) / sides))
      around = around.filter((v, i) => !i || v !== around[i - 1])
    }
    grid(part, out, around, J, (i, j) => offset + j * w + i, tier, options)
    if (rod && tier === 0 && span[1] > 0.05) emit(part, out, block, tier, 2 * columns)
  }
  return out
}
// The thinned corners of a sheet, and two triangles between each four.
function grid(part, out, I, J, id, tier, options) {
  const base = out.count
  for (const j of J) for (const i of I) corner(part, out, id(i, j), tier, options)
  const w = I.length
  for (let j = 1; j < J.length; j++)
    for (let i = 1; i < w; i++) {
      const d = base + j * w + i, c = d - 1, b = d - w, a = b - 1
      face(out, a, b, d)
      face(out, a, d, c)
    }
}
function emit(part, out, block, tier, skip = 0) {
  const { index } = part.bin
  const seen = new Map()
  const take = (i) => {
    if (!seen.has(i)) {
      seen.set(i, out.count)
      corner(part, out, i, tier, {})
    }
    return seen.get(i)
  }
  for (let k = block.first + 3 * skip; k < block.first + block.length; k += 3)
    face(out, take(index[k]), take(index[k + 1]), take(index[k + 2]))
}
// Turn each triangle to face the way its corners do, and drop the slivers.
function face(out, a, b, c) {
  const { pos, norm } = out
  const [A, B, C] = [3 * a, 3 * b, 3 * c]
  const ux = pos[B] - pos[A], uy = pos[B + 1] - pos[A + 1], uz = pos[B + 2] - pos[A + 2]
  const vx = pos[C] - pos[A], vy = pos[C + 1] - pos[A + 1], vz = pos[C + 2] - pos[A + 2]
  const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx
  if (x * x + y * y + z * z < 1e-13) return
  const facing = x * (norm[A] + norm[B] + norm[C]) + y * (norm[A + 1] + norm[B + 1] + norm[C + 1]) + z * (norm[A + 2] + norm[B + 2] + norm[C + 2])
  if (facing < 0) out.index.push(a, c, b)
  else out.index.push(a, b, c)
}
function corner(part, out, i, tier, options) {
  const { bin, zone, mark, map, worn, side, pos, name, how } = part
  const { pos: q, norm: n, color, kind, shade } = bin
  let x = q[3 * i], y = q[3 * i + 1], z = q[3 * i + 2]
  const l = hypot(n[3 * i], n[3 * i + 1], n[3 * i + 2]) || 1
  const nx = n[3 * i] / l, ny = n[3 * i + 1] / l, nz = n[3 * i + 2] / l
  // Coarse cloth cuts its corners. Lift what lies on top clear of it.
  // An apron stands further off the skirt toward its hem, where the folds
  // beneath it are deepest.
  const lift = (options.lift?.[tier] ?? 0) * (options.lift ? ramp(pos.y - y, -0.1, 0.4) : 1) || (mark[i] ? measures[tier].lift * (mark[i] === 1 ? 1.5 : 1) : 0)
  x += nx * lift
  y += ny * lift * 0.3
  z += nz * lift
  let region = 0
  if (part.paint) region = part.paint(i, tone)
  else region = dye(color[3 * i], color[3 * i + 1], color[3 * i + 2], map)
  if (part.move) {
    P[0] = x
    P[1] = y
    P[2] = z
    part.move(P)
    ;[x, y, z] = P
  }
  follow(name, side, q[3 * i] - pos.x, q[3 * i + 1] - pos.y, q[3 * i + 2] - pos.z, kind[i], how)
  out.pos.push(x, y, z)
  out.norm.push(nx, ny, nz)
  out.bone.push(pull.a, pull.b, pull.w, part.zoneOf ?? zone[i])
  out.paint.push(tone[0], tone[1], tone[2], region)
  out.stuff.push(kind[i], shade[i], worn ? worn[4 * i + 1] : 0, worn ? worn[4 * i + 2] : 0, worn ? worn[4 * i + 3] : 0)
  out.count++
}
const sheaf = () => ({ pos: [], norm: [], bone: [], paint: [], stuff: [], index: [], count: 0 })

// ---------------------------------------------------------------- Pieces

const sides = [-1, 1]
const man = (more) => figure(false, more), woman = (more) => figure(true, more)
const throat = (block, bin) => bin.kind[block.offset] === kinds.skin && block.rows === 13
// The body of a garment ends where the neck begins (`neck` in wardrobe.js).
function body(who, how = '') {
  const part = sew(who, 'Doublet', 0, (b) => (who.at = top(b, who.d)), { how })
  const n = part.blocks.findIndex((block) => throat(block, part.bin))
  if (n >= 0) part.blocks = part.blocks.slice(0, n)
  return part
}
function arms(who) {
  return sides.flatMap((s) => [
    sew(who, 'Shoulder', s, (b) => sleeve(b, who.d, false, s)),
    sew(who, 'Elbow', s, (b) => sleeve(b, who.d, true, s)),
  ])
}
const shod = (who, s) => sew(who, 'Ankle', s, (b) => shoe(b, who.d.shoes))

const skin = '#c98f6b', dark = '#5a3a26'
const linear = (hex) => new T.Color(hex)
// Start from neutral measurements. Keep the same jaw beneath every cut
// of beard, then fit them together to the wearer's face in draw.js.
export function headBlock(female, age = 30) {
  return makeTraits({ seed: 9, slot: 9, female, age, skin, hair: dark })
}
// A head without its hat. The face keeps its own modelling and colouring,
// taken as a share of the plain figure's skin and hair.
function head(who, { age = 30, beard = 'clean', style = 'wave', covered = false, wants = 'face' }) {
  const root = new Figure()
  const kit = {
    bare: !covered, collar: 'band', hat: covered && !who.d.female, veil: covered && who.d.female, cut: 1,
    hairMat: lockMaterial({ base: plainCloth }, false), figure: root, crowd: true,
  }
  const traits = { ...headBlock(who.d.female, age), beard, hairStyle: style, freckles: 0, pocks: 0, mole: 0, scar: false, earrings: false, stubble: 0, grey: 0, veins: 0 }
  traits.hair = linear(dark).getHex()
  traits.whiskers = linear(dark).getHex()
  const face = group(root, ...at.Head)
  const size = who.m.headSize
  face.scale.set(0.513 * size, 0.54 * size, 0.527 * size)
  const steps = portraitSteps(face, { base: plainCloth }, traits, kit, false)
  let express
  for (;;) {
    const step = steps.next()
    if (step.done) {
      express = step.value
      break
    }
  }
  // Settle the lids and lips into a quiet face.
  express?.(0, 0, 0, 0, 0, 0, true, '', { run: 0, phase: 0, turn: 0, air: {}, preview: true }, 0)
  root.drawFace?.(false, true)
  root.updateMatrixWorld(true)
  const [front, hair] = root.patterns
  const flesh = linear(skin), lock = linear(dark)
  const parts = []
  const eye = new T.Vector3()
  const take = (pattern, isHair) => {
    const g = pattern.geometry.clone().applyMatrix4(face.matrixWorld)
    const { position, normal, color, uv } = g.attributes
    const count = position.count
    const bin = { pos: position.array, norm: normal.array, color: color.array, index: pattern.geometry.index.array,
      kind: new Uint8Array(count).fill(isHair ? kinds.cloth : kinds.skin), shade: new Float32Array(count).fill(1) }
    const blocks = pattern.panels.map((p) => ({ offset: p.offset, count: (p.columns + 1) * (p.rows + 1), first: p.first, length: 6 * p.columns * p.rows, columns: p.columns, rows: p.rows, wrap: p.wrap }))
    const part = { name: 'Head', side: 0, pos: new T.Vector3(...at.Head), bin, blocks, mark: new Uint8Array(count), zoneOf: zones.head, uv }
    // The ball of the eye. Its shader place goes in the measures of wear.
    if (!isHair) {
      part.worn = new Float32Array(4 * count)
      for (let i = 0; i < count; i++) {
        if (uv.getX(i) <= 5) continue
        bin.kind[i] = eyeball
        part.worn[4 * i + 1] = (uv.getX(i) - 10) / 6 + 0.5
        part.worn[4 * i + 2] = uv.getY(i) / 6 + 0.5
      }
    }
    part.paint = (i, out) => {
      const u = uv.getX(i)
      if (!isHair && u > 5) {
        out[0] = out[1] = out[2] = 1
        return R.own
      }
      const whiskers = !isHair && ((u >= 2 && u < 3) || u < -5)
      const brow = !isHair && u >= 3
      const ink = isHair || whiskers || brow ? lock : flesh
      const r = bin.color[3 * i], G = bin.color[3 * i + 1], bl = bin.color[3 * i + 2]
      out[0] = min(1.98, r / ink.r)
      out[1] = min(1.98, G / ink.g)
      out[2] = min(1.98, bl / ink.b)
      return whiskers ? R.beard : ink === lock ? R.hair : R.skin
    }
    return part
  }
  if (wants === 'hair') parts.push(take(hair, true))
  else {
    const part = take(front, false)
    const { uv } = part
    const kindOf = (block) => {
      const u = uv.getX(block.offset + (block.count >> 1))
      return u > 5 ? 'eye' : u >= 3 ? 'brow' : (u >= 2 && u < 3) || u < -5 ? 'beard' : 'skin'
    }
    part.blocks = part.blocks.filter((block) => (kindOf(block) === 'beard') === (wants === 'beard'))
    parts.push(part)
  }
  root.traverse((o) => o.geometry?.dispose())
  return parts
}
export const eyeball = 7
const plainCloth = new T.MeshStandardMaterial()

// The relaxed hand: palm, thumb and curled fingers in one, following the wrist.
function hands() {
  const who = man()
  const parts = []
  for (const s of sides) {
    parts.push(sew(who, 'Wrist', s, (b) => palm(b, s, magenta, 0)))
    // The fingers have bones of their own on the close figure. Here they are
    // curled once, as `grasp` curls them on a walker, and left so.
    const wrist = new T.Vector3(...at['Wrist' + (s < 0 ? '-' : '+')])
    const made = []
    const rig = {
      // Fingernails are smaller than a pixel on the shared hands.
      // Their blended colour also obscures the skin dye marker.
      nails: false,
      part(parent, x, y, z, name, draw) {
        const bone = new T.Bone()
        bone.position.set(x, y, z)
        parent.add(bone)
        if (draw) made.push({ bone, draw })
        return bone
      },
      blend() {},
    }
    const root = new T.Group()
    root.position.copy(wrist)
    const grasp = fingers(rig, root, s, magenta, 1, false)
    grasp?.(0.74, 0)
    root.updateMatrixWorld(true)
    for (const { bone, draw } of made) {
      const part = sew(who, 'Wrist', s, (b) => {
        b.frame.copy(bone.matrixWorld)
        draw(b)
      })
      const tip = bone.children.find((o) => o.isBone)
      if (tip) {
        const from = new T.Matrix4().copy(bone.matrixWorld).invert()
        const bend = new T.Matrix4().multiplyMatrices(
          new T.Matrix4().copy(tip.matrixWorld),
          new T.Matrix4().makeTranslation(-tip.position.x, -tip.position.y, -tip.position.z),
        ).multiply(from)
        const v = new T.Vector3(), local = new T.Vector3(), w = new T.Vector3()
        const len = -tip.position.y / 0.45 || 0.07
        part.move = (p) => {
          local.fromArray(p).applyMatrix4(from)
          const share = ramp(-local.y / len, 0.31, 0.6)
          if (share <= 0) return
          v.fromArray(p)
          w.copy(v).applyMatrix4(bend)
          v.lerp(w, share).toArray(p)
        }
      }
      part.finger = true
      parts.push(part)
    }
  }
  return parts
}

// Goods from wares.js, set down in the frame that carries them.
function goods(job) {
  let cargo
  if (job === 'books') cargo = bookStack()
  else if (job === 'water') cargo = waterBearer(makePerson('porter', 4, { ...reference.man.d, streetDetail: true })).cargo
  else cargo = wares({ spine: new T.Group(), height: 1 }, job, 4, {})
  cargo.removeFromParent()
  cargo.position.set(0, 0, 0)
  cargo.quaternion.identity()
  cargo.updateMatrixWorld(true)
  const parts = []
  cargo.traverse((mesh) => {
    if (!mesh.isMesh) return
    const g = mesh.geometry.applyMatrix4(mesh.matrixWorld)
    const n = g.attributes.position.count
    const pos = new Float32Array(3 * n)
    for (let i = 0; i < n; i++) {
      pos[3 * i] = g.attributes.position.getX(i) + at.Goods[0]
      pos[3 * i + 1] = g.attributes.position.getY(i) + at.Goods[1]
      pos[3 * i + 2] = g.attributes.position.getZ(i) + at.Goods[2]
    }
    const color = g.attributes.color ? Float32Array.from(g.attributes.color.array) : new Float32Array(3 * n).fill(0.4)
    const index = g.index ? g.index.array : Uint32Array.from({ length: n }, (_, i) => i)
    parts.push({
      name: 'Goods', side: 0, pos: new T.Vector3(...at.Goods), how: '', map: own, zoneOf: zones.own, mark: new Uint8Array(n),
      bin: { pos, norm: Float32Array.from(g.attributes.normal.array), color, index, kind: new Uint8Array(n), shade: new Float32Array(n).fill(1) },
      loose: true,
    })
    g.dispose()
    mesh.material.dispose?.()
  })
  return parts
}

// Small overlays sit a few millimetres proud of the cloth beneath. In the
// coarser meshes they would sink into it, and they are too fine to miss.
const overlay = (thick) => (block, { tier, span }) => tier > 0 && span[0] < thick && span[1] < 0.06

// Every piece there is: a name, and what to sew. The list is short enough to
// make while a place opens, one piece in a frame or two.
export const patterns = {}
const define = (name, make, options = {}) => (patterns[name] = { make, options })

for (const outfit of ['shirt', 'jerkin', 'doublet', 'velvet', 'coat'])
  for (const rolled of outfit === 'shirt' ? [true] : outfit === 'jerkin' ? [false, true] : [false])
    define('top.man.' + outfit + (rolled ? '.rolled' : ''), () => {
      const who = man({ outfit, collar: 'band', sleeves: rolled ? 'rolled' : 'full' })
      const parts = [body(who, outfit === 'coat' || outfit === 'shirt' ? '' : 'tabs'), ...arms(who)]
      if (outfit === 'coat') parts.push(sew(who, 'Skirt', 0, (b) => skirt(b, who.d), { how: 'coat' }))
      return parts
    }, { skip: overlay(0.02), sides: [14, 10, 6] })
for (const outfit of ['kirtle', 'waistcoat', 'gown'])
  for (const rolled of outfit === 'gown' ? [false] : [false, true])
    define('top.woman.' + outfit + (rolled ? '.rolled' : ''), () => {
      const who = woman({ outfit, collar: 'band', sleeves: rolled ? 'rolled' : 'full' })
      return [body(who), ...arms(who)]
    }, { skip: overlay(0.02) })
for (const collar of ['open', 'band', 'ruff', 'small', 'kerchief', 'partlet'])
  for (const outfit of collar === 'open' ? ['shirt', 'doublet'] : ['doublet'])
    define('neck.' + collar + (outfit === 'shirt' ? '.shirt' : ''), () => {
      const who = collar === 'kerchief' || collar === 'partlet' ? woman({ collar, outfit: 'waistcoat' }) : man({ outfit, collar })
      const part = sew(who, 'Doublet', 0, (b) => top(b, who.d))
      const n = part.blocks.findIndex((block) => throat(block, part.bin))
      part.blocks = part.blocks.slice(n)
      return [part]
    }, { 0: { off: 0.003 }, 1: { off: 0.007 }, 2: { off: 0.017 } })
for (const breeches of ['plain', 'loose', 'trunk', 'canions'])
  define('legs.' + breeches, () => {
    const who = man({ breeches })
    return [
      sew(who, 'Hips', 0, (b) => b.ball(0, 0.004, 0, 0.351, 0.228, 0.231, blue)),
      ...sides.map((s) => sew(who, 'Thigh', s, (b) => hose(b, who.d, s), { how: 'breeches' })),
    ]
  }, { skip: overlay(0.012), 1: { least: 0.05 } })
for (const shoes of ['shoes', 'boots', 'ties', 'startups'])
  define('feet.' + shoes, () => {
    const who = man({ shoes })
    return sides.flatMap((s) => [sew(who, 'Knee', s, (b) => calf(b, cyan, shoes, s, false)), shod(who, s)])
  }, { skip: overlay(0.02), 2: { off: 0.018, least: 0.05 } })
define('feet.woman', () => sides.map((s) => shod(woman(), s)), { 2: { off: 0.02 } })
for (const outfit of ['kirtle', 'waistcoat', 'gown'])
  define('skirt.' + outfit, () => {
    const who = woman({ outfit })
    return [sew(who, 'Skirt', 0, (b) => skirt(b, who.d))]
  }, { skip: (block, info) => (info.tier > 0 && info.y1 - info.y0 < 0.09 && block.rows <= 2) || (info.tier > 0 && info.span[2] < 0.2), sides: [20, 13, 8] })
for (const cloth of ['linen', 'leather'])
  for (const female of cloth === 'linen' ? [false, true] : [false])
    define('apron.' + (female ? 'woman.' : 'man.') + cloth, () => {
      const who = figure(female, { apron: cloth, outfit: female ? 'kirtle' : 'doublet' })
      return [sew(who, 'Skirt', 0, (b) => skirt(b, who.d), { how: female ? '' : 'coat', only: (block, bin, mark) => mark[block.offset] === 2 || block.columns === 92 && block.rows === 6 })]
    }, { skip: (block, info) => info.tier > 0 && info.y1 - info.y0 < 0.03, lift: [0.017, 0.024, 0.036] })
for (const outer of ['cloak', 'longcloak', 'gown'])
  for (const female of [false, true])
    define('outer.' + (female ? 'woman.' : 'man.') + outer, () => {
      const who = figure(female, { outer, outfit: female ? 'kirtle' : 'doublet' })
      const jacket = top(new Workbasket(), who.d)
      const parts = [
        sew(who, 'Skirt', 0, (b) => {
          const under = female ? petticoat(who.d) : null
          if (outer === 'gown') longGown(b, who.d, jacket, under, 2)
          else cloak(b, who.d, jacket, outer === 'longcloak', 2, beneath(who.d, under))
        }, { map: covering, how: outer === 'cloak' ? 'cape' : '' }),
      ]
      if (outer === 'gown') for (const s of sides) parts.push(sew(who, 'Shoulder', s, (b) => gownSleeve(b, who.d, s, 2), { map: covering }))
      return parts
    }, { skip: overlay(0.02) })
for (const hat of ['flat', 'felt', 'coif', 'bonnet', 'hood', 'copotain', 'square', 'broad', 'kerchief', 'rail', 'mantle'])
  define('hat.' + hat, () => {
    const who = figure(['coif', 'hood', 'kerchief', 'rail', 'mantle'].includes(hat), { hat })
    return [sew(who, 'Head', 0, (b) => headwear(b, who.d), { map: capping })]
  }, { 0: { off: 0.0036 }, 1: { off: 0.008 }, 2: { off: 0.018 }, skip: overlay(0.008) })
define('hat.forehead', () => {
  const who = woman({ hat: 'none', under: 'forehead' })
  return [sew(who, 'Head', 0, (b) => headwear(b, who.d), { map: capping })]
}, { 1: { off: 0.008 }, 2: { off: 0.018 } })
const faces = { 0: { off: 0.0023, least: 0.008 }, 1: { off: 0.006, least: 0.02 }, 2: { off: 0.014, least: 0.05 } }
define('face.man', () => head(man(), {}), faces)
define('face.woman', () => head(woman(), {}), faces)
define('face.old', () => head(man(), { age: 66 }), faces)
define('face.child', () => head(man(), { age: 9 }), faces)
for (const beard of ['short', 'full', 'pointed', 'moustache'])
  define('beard.' + beard, () => head(man(), { beard, wants: 'beard' }), { 0: { off: 0.004, least: 0.008 }, 1: { off: 0.008, least: 0.03 }, 2: { off: 0.016, least: 0.05 } })
const locks = { 0: { off: 0.0065, least: 0.03 }, 1: { off: 0.013, least: 0.05 }, 2: { off: 0.045, least: 0.08, limb: 3 } }
for (const style of ['wave', 'straight'])
  for (const covered of [false, true])
    for (const female of [false, true])
      if (!female || style === 'wave')
        define('hair.' + (female ? 'woman' : 'man') + '.' + style + (covered ? '.covered' : ''), () =>
          head(figure(female), { style: female ? 'braid' : style, covered, wants: 'hair' }), locks)
define('hands', hands, { 0: { off: 0.0036, least: 0.012, limb: 4 }, 1: { off: 0.009, least: 0.05 }, 2: { off: 0.02, least: 0.05 } })
for (const item of ['basket', 'pail', 'lantern', 'bowl', 'book', 'bundle'])
  define('carry.' + item, () => {
    const who = man({ carry: item })
    return [sew(who, 'Held', 0, (b) => held(b, item, who.d), { map: dress })]
  }, { 0: { off: 0.005, least: 0.02 }, 1: { least: 0.06 } })
for (const item of ['stick', 'staff', 'crutch', 'bill'])
  define('carry.' + item, () => {
    const who = man({ aid: item })
    const part = sew(who, 'Aid', 0, (b) => {
      const tilt = item === 'bill' ? [-0.55, -0.08] : item === 'crutch' ? [0.02, 0] : [0.08, 0]
      b.frame.multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(tilt[0], 0, tilt[1])))
      aid(b, item, who.d)
    }, { map: dress })
    return [part]
  }, { 1: { least: 0.06 }, 2: { least: 0.07 } })
define('carry.oar', () => {
  const who = man({ carry: 'oar' })
  return [sew(who, 'Held', 0, (b) => {
    b.frame.multiply(new T.Matrix4().makeRotationX(0.05))
    aid(b, 'oar', who.d)
  }, { map: dress })]
}, { 2: { least: 0.06 } })
for (const item of ['knot', 'tankard'])
  define('carry.' + item, () => {
    const who = man({ carry: item })
    return [sew(who, 'Doublet', 0, (b) => load(b, item, who.d, -1), { map: dress })]
  }, { 0: { off: 0.006, least: 0.03 }, 1: { off: 0.012, least: 0.09 }, 2: { least: 0.12 } })
define('carry.sword', () => {
  const who = man({ gear: 'sword' })
  return [sew(who, 'Hips', 0, (b) => sword(b, who.m.hipSpan))]
}, { 1: { least: 0.06 }, 2: { least: 0.2 } })
export const jobs = ['bread', 'apple', 'porter', 'carrier', 'mercer', 'goldsmith', 'apothecary', 'sweep', 'ballad', 'books', 'water']
for (const job of jobs) define('ware.' + job, () => goods(job), { loose: [0.02, 0.05, 0.09] })

// Goods come as plain triangles, with no rows to leave out. Gather their
// corners into cells and keep one corner of each.
function clump(part, cell, out) {
  const { pos, norm, index, color } = part.bin
  const cells = new Map(), to = new Int32Array(pos.length / 3)
  for (let i = 0; i < to.length; i++) {
    const facing = (norm[3 * i] > 0 ? 1 : 0) + (norm[3 * i + 1] > 0 ? 2 : 0) + (norm[3 * i + 2] > 0 ? 4 : 0)
    const key = [0, 1, 2].map((a) => round(pos[3 * i + a] / cell)).join() + '/' + facing
    if (!cells.has(key)) cells.set(key, { n: 0, sum: new Float64Array(9), at: -1 })
    const c = cells.get(key)
    c.n++
    for (let a = 0; a < 3; a++) {
      c.sum[a] += pos[3 * i + a]
      c.sum[3 + a] += norm[3 * i + a]
      c.sum[6 + a] += color[3 * i + a]
    }
    to[i] = c.id ??= cells.size - 1
  }
  const base = out.count
  for (const { n, sum } of cells.values()) {
    const l = hypot(sum[3], sum[4], sum[5]) || 1
    out.pos.push(sum[0] / n, sum[1] / n, sum[2] / n)
    out.norm.push(sum[3] / l, sum[4] / l, sum[5] / l)
    out.bone.push(boneOf.Goods, boneOf.Goods, 0, zones.own)
    out.paint.push(sum[6] / n, sum[7] / n, sum[8] / n, 0)
    out.stuff.push(kinds.linen, 1, 0, 0, 0)
    out.count++
  }
  const seen = new Set()
  for (let k = 0; k < index.length; k += 3) {
    const a = to[index[k]], b = to[index[k + 1]], c = to[index[k + 2]]
    if (a === b || b === c || a === c) continue
    const key = [a, b, c].sort((x, y) => x - y).join()
    if (seen.has(key)) continue
    seen.add(key)
    face(out, base + a, base + b, base + c)
  }
  return out
}

// Sew one piece and thin it to its three weights.
export function make(name) {
  const { make: sewn, options } = patterns[name]
  const parts = sewn().filter(Boolean)
  return Array.from({ length: tiers }, (_, tier) => {
    const out = sheaf()
    for (const part of parts) {
      if (part.loose) clump(part, options.loose[tier], out)
      // Fingers become a mitten in the middle distance and go beyond it.
      else if (!part.finger || tier === 0) thin(part, tier, out, options)
    }
    return out
  })
}
