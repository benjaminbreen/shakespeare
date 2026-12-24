// What one person of the crowd is drawn with: which pieces, in which
// colours, cut to which measure. It reads the same profile as the close
// figure (src/people.js) and the same measures (src/players/measure.js), so
// the two agree on height, build, clothes, colours and what is carried.
import { Color } from 'three'
import { bearing } from '../../players/footing.js'
import { makeTraits } from '../../players/likeness.js'
import { measure } from '../../players/measure.js'
import { stock } from './store.js'

const { max } = Math
export const lookTexels = 24
const cache = new Map()
function linear(hex) {
  if (!cache.has(hex)) cache.set(hex, new Color(hex))
  return cache.get(hex)
}
// How far each part of the body is from the plain figure's, in width and in
// depth. The order is `zones` in cut.js and the formulas `tailor` in
// src/players.js.
function spread(d, m) {
  const { weight = 0, hips = 0, limbs = 0 } = d, c = m.compact
  const neck = [1 + 0.045 * weight + 0.37 * c, 1 + 0.04 * weight + 0.37 * c]
  const thigh = 0.985 + 0.076 * hips + 0.113 * weight + 0.066 * limbs + 0.36 * c
  const belly = 0.5 * max(0, 0.15 * (d.waist || 0) + 0.12 * weight)
  const hand = 1 + 0.102 * limbs + 0.35 * c
  return [
    [1 + 0.095 * hips + 0.036 * weight, 1 + 0.096 * hips + 0.044 * weight],
    [m.hipSpan, m.hipSpan], [m.waist, m.waist * (1 + belly)], [m.bulk, m.bulk], [m.breadth, m.bulk], neck,
    [max(1, m.breadth, m.hipSpan), max(1, m.bulk, m.hipSpan)], [m.breadth, m.bulk], neck,
    [m.arm, m.arm], [hand, hand], [thigh, thigh + 0.015 - 0.065 * hips], [m.calfScale, m.calfScale],
    [1 + 0.42 * (m.calfScale - 1), 1 + 0.42 * (m.calfScale - 1)], [m.headSize, m.headSize], [1, 1],
  ]
}
const plain = {}
// How far the arms hang from the sides to clear the hips and a gown, as
// `armOutAt` in src/players.js.
function clearance(d, m) {
  const allowance = (d.outfit === 'gown' ? 0.095 : d.outfit === 'waistcoat' ? 0.038 : 0) +
    (d.outer === 'gown' ? (d.female ? 0.07 : 0.05) : d.outer === 'cloak' ? 0.02 : 0)
  const clear = (max(0.165 * m.waist, 0.194 * m.hipSpan) + 0.042 * m.arm - 0.197 * m.breadth) / 0.41
  return allowance + max(0.06, Math.min(0.42, clear + 0.02))
}
const none = (x) => !x || x === 'none'
const headOf = (d) => d.age < 15 ? 'child' : d.age > 57 && !d.female ? 'old' : d.female ? 'woman' : 'man'

// Which pieces a person wears and carries. Every name is one of `patterns`.
export function wardrobe(d, job, inHand) {
  const sex = d.female ? 'woman' : 'man'
  const has = stock.number
  const list = []
  const add = (name) => name in has && list.push(name)
  const rolled = d.sleeves === 'rolled' ? '.rolled' : ''
  const top = 'top.' + sex + '.' + d.outfit
  if (!add(top + rolled) && !add(top) && !add(top + '.rolled')) add(d.female ? 'top.woman.kirtle' : 'top.man.doublet')
  if (!(d.collar === 'open' && d.outfit === 'shirt' && add('neck.open.shirt')) && !add('neck.' + d.collar)) add('neck.band')
  if (d.female) {
    if (!add('skirt.' + d.outfit)) add('skirt.kirtle')
    add('feet.woman')
  } else {
    if (!add('legs.' + d.breeches)) add('legs.plain')
    if (!add('feet.' + d.shoes)) add('feet.shoes')
  }
  if (!none(d.apron)) if (!add('apron.' + sex + '.' + d.apron)) add('apron.woman.linen')
  if (!none(d.outer)) add('outer.' + sex + '.' + d.outer)
  add('face.' + headOf(d))
  if (!d.female && d.age >= 16) add('beard.' + d.beard)
  const covered = !none(d.hat) || !none(d.under) ? '.covered' : ''
  if (!add('hair.' + sex + '.' + (d.hairStyle === 'straight' ? 'straight' : 'wave') + covered)) add('hair.' + sex + '.wave' + covered)
  if (none(d.hat)) !none(d.under) && add('hat.' + d.under)
  else add('hat.' + d.hat)
  add('hands')
  if (inHand) add('ware.' + inHand)
  else {
    if (!none(d.carry)) add('carry.' + d.carry)
    if (!none(d.aid)) add('carry.' + d.aid)
  }
  if (d.gear === 'sword' && !d.female) add('carry.sword')
  return list
}

// The numbers the shader wants for this person, `lookTexels` groups of four.
export function look(d) {
  const sex = d.female ? 'woman' : 'man'
  const m = measure(d), from = stock[sex]
  plain[sex] ??= spread({}, { ...from, compact: 0 })
  const traits = makeTraits(d)
  const [body, sleeve, legs, trim, hose] = d.colors
  const out = new Float32Array(4 * lookTexels)
  const paints = [0xffffff, body, sleeve, legs, trim, hose, d.hatColor, none(d.outer) ? body : d.outerColor, traits.skin, traits.hair, traits.whiskers]
  paints.forEach((hex, i) => {
    const c = linear(hex ?? 0x777777)
    out[4 * i] = c.r
    out[4 * i + 1] = c.g
    out[4 * i + 2] = c.b
  })
  // The dress shader's own share: how worn the clothes are.
  out[3] = Math.min(1, max(0, Number(d.wear) || 0))
  const base = plain[sex]
  spread(d, m).forEach(([x, z], i) => {
    out[44 + 2 * i] = x / base[i][0]
    out[45 + 2 * i] = z / base[i][1]
  })
  const youth = m.youth
  const drop = 0.01 + 0.004 * traits.neck + 0.002 * (d.weight || 0) + 0.012 * youth
  const b = bearing(d), stand = bearing({ ...d, stoop: 0, weight: 0, aid: 'none', carry: 'none', outer: 'none', age: 30 })
  const stoop = 0.196 * (d.stoop || 0) + b.head - stand.head
  let k = 76
  // The length of the leg, of the trunk; how much higher the arms and head sit.
  out[k++] = m.hip / from.hip
  out[k++] = m.torso / from.torso
  out[k++] = 0.45 * (m.torso - from.torso)
  out[k++] = 0.639 * (m.torso - from.torso) - drop + from.drop
  // Arms and legs further apart; how the back is carried standing and walking.
  out[k++] = 0.197 * (m.breadth - from.breadth)
  out[k++] = 0.091 * (m.hipSpan - from.hipSpan)
  out[k++] = stoop
  out[k++] = stoop + (d.carry === 'knot' ? 0 : b.lean - stand.lean)
  out[k++] = clearance(d, m) - clearance({ outfit: d.female ? 'kirtle' : 'doublet' }, from)
  // The last eleven values were spare. The whole head, including beard
  // and hair, follows the same changes of proportion before posing.
  const head = stock.heads[headOf(d)]
  out[k++] = traits.faceBreadth - head.faceBreadth
  out[k++] = traits.faceLength - head.faceLength - 0.18 * (traits.youth - head.youth)
  out[k++] = traits.chin + traits.jawAngle - head.chin - head.jawAngle
  out[k++] = 0.527 * (traits.tip - head.tip)
  out[k++] = 0.527 * (traits.chinDepth - head.chinDepth)
  out[k++] = traits.mouth / head.mouth - 1
  out[k++] = 0.54 * (traits.midface - head.midface)
  linear(traits.iris).toArray(out, k)
  out[k + 3] = 0.513 * (traits.eye - head.eye)
  return { sex, height: m.height, stride: m.height * (m.hip / from.hip), texels: out }
}
