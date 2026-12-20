// A recipe records every setting, including seeds for small facial details.
// A slot identifies a person in the playtest. Rerolling keeps that slot.
import { random, pick } from './players/random.js'
import { dressFor, ranks, rankFor, tradeOf } from './players/outfitter.js'

export const colors = {
  skin: ['#f3c9a9', '#edb887', '#da9b77', '#c3805d', '#a86647', '#925637', '#73412c', '#522e22'],
  hair: ['#231a19', '#34201a', '#573322', '#843f27', '#aa7141', '#c79a61', '#877867', '#d2c7ae'],
  iris: ['#271f17', '#553423', '#7e532a', '#74704b', '#495343', '#4e6973', '#828b83'],
  dye: [
    '#e6d6b7',
    '#c1a580',
    '#8d755a',
    '#76533c',
    '#412e27',
    '#292931',
    '#4a3a4f',
    '#76252e',
    '#a4382b',
    '#ac5432',
    '#c09248',
    '#827238',
    '#526049',
    '#285452',
    '#28485d',
    '#5c7690',
  ],
}
const paints = {
  shirt: [
    'd6c5a2 b6a379 705141 705c42 68645b',
    'e4d7bd c1a486 42454c 825539 85684d',
    'c6b392 b09268 474e3e 765132 796547',
  ],
  jerkin: [
    '633723 ebd4ae 3b3f37 b49062 6a5d53',
    '955433 c4af80 543830 795431 453937',
    '513931 d1be92 344254 a58359 756855',
  ],
  coat: [
    '495043 8a6a49 674630 987745 403c33',
    '954732 643124 373236 a98e61 6c644c',
    '2e4a64 51677a 37383c 816e52 6c6b60',
  ],
  doublet: [
    '6e5034 726140 334841 9d7950 604842',
    '7e312a 843729 624936 b89062 4a3834',
    '415061 26354a 4a403b 7e6c4c 443936',
  ],
  velvet: [
    '193f4d 2c5b60 172437 deb566 2f2f38',
    '39233a 8b2a39 261e30 c59450 362b37',
    '4c2830 712432 28272b d8a555 3c2b2e',
  ],
  kirtle: [
    '864329 e5d9b5 893e2b b28d62 655141',
    '3b5550 d9cbae 334841 8a6843 674b3e',
    '88522b d9bd93 69513e 573b25 63594b',
  ],
  waistcoat: [
    '384943 517269 863b2f ac8953 564432',
    '8f793f 926736 2d4143 694627 67473e',
    'b8a379 c5ad86 6a4634 a87850 564034',
  ],
  gown: [
    '314542 3a514d 74342f c39551 54433e',
    '572f38 773d45 373344 cb9e52 4f3842',
    '33333c 4b4049 694731 d1aa66 473a38',
  ],
}
export const eyes = [
  'faceWidth',
  'jaw',
  'nose',
  'bridge',
  'eyes',
  'cheeks',
  'brow',
  'mouth',
  'weather',
  'length',
  'chin',
  'tilt',
  'lids',
]
export const build = ['height', 'shoulders', 'weight', 'waist', 'hips', 'limbs', 'stoop', 'legs']
export const keys = {
  face: ['seed', 'age', ...eyes, 'skin', 'hair', 'iris', 'hairStyle', 'beard'],
  body: build,
  dress: [
    'colors',
    'outfit',
    'apron',
    'breeches',
    'collar',
    'hat',
    'hatColor',
    'shoes',
    'wear',
    'rank',
    'under',
    'outer',
    'outerColor',
    'gear',
    'sleeves',
    'badge',
  ],
}
// Layers added after the first saved recipes. A recipe or link without
// them takes them from the cast row it belongs to.
const later = ['rank', 'under', 'outer', 'outerColor', 'gear', 'sleeves', 'badge']
export const outfits = (f) =>
  f ? ['kirtle', 'waistcoat', 'gown'] : ['shirt', 'jerkin', 'coat', 'doublet', 'velvet']
export const options = {
  hairStyle: ['wave', 'curl', 'straight', 'coil', 'recede', 'braid'],
  beard: ['clean', 'shadow', 'short', 'full', 'pointed', 'moustache'],
  hat: ['none', 'flat', 'felt', 'coif', 'bonnet', 'hood', 'copotain'],
  under: ['none', 'coif', 'forehead'],
  collar: ['open', 'band', 'ruff', 'small', 'kerchief', 'partlet'],
  outer: ['none', 'cloak', 'longcloak', 'gown'],
  apron: ['none', 'linen', 'leather'],
  breeches: ['plain', 'loose', 'trunk', 'canions'],
  shoes: ['shoes', 'boots', 'ties', 'startups'],
  gear: ['none', 'purse', 'knife', 'keys', 'penner', 'sword', 'tools'],
  sleeves: ['full', 'rolled'],
  badge: ['none', 'badge'],
  rank: ranks,
}
export const schemes = (outfit) => paints[outfit].map((p) => p.split(' ').map((x) => '#' + x))

// Heights and measures are art direction. This cast is not a demographic sample.
// Each row defines a strong silhouette that can also be varied independently.
const cast = [
  // kind, slot, name, trade, age, cm, shoulder, build, waist, hips, arms, posture, legs, face, skin/hair, hair, beard, clothing, hat
  [
    'porter',
    64,
    'Tom',
    'Apprentice',
    19,
    157,
    -0.51,
    -0.33,
    -0.31,
    -0.35,
    -0.24,
    -0.12,
    -0.16,
    [-0.73, -0.28, -0.59, -0.24, 0.36, -0.19, 0.72, -0.5, -0.63],
    1,
    5,
    'curl',
    'clean',
    'shirt',
    0,
    'open',
    'none',
    'plain',
    'bonnet',
    '#6d3826',
    'ties',
    0.58,
  ],
  [
    'woman',
    49,
    'Joan',
    'Fish seller',
    62,
    143,
    -0.34,
    0.69,
    0.76,
    0.52,
    0.17,
    0.69,
    -0.63,
    [0.85, 0.1, -0.12, 0.69, -0.69, 0.64, -0.64, -0.5, 0.65],
    2,
    3,
    'braid',
    'clean',
    'kirtle',
    0,
    'band',
    'linen',
    'plain',
    'coif',
    '#d7caac',
    'shoes',
    0.76,
  ],
  [
    'will',
    36,
    'Will',
    'Playwright',
    29,
    168,
    -0.21,
    -0.06,
    -0.12,
    -0.16,
    0.05,
    0.1,
    -0.18,
    [-0.4, -0.35, -0.17, 0.54, -0.12, -0.35, 0.28, -0.25, -0.38],
    2,
    2,
    'wave',
    'pointed',
    'velvet',
    1,
    'ruff',
    'none',
    'trunk',
    'none',
    '#252329',
    'ties',
    0.18,
  ],
  [
    'porter',
    78,
    'John',
    'Wharf porter',
    43,
    182,
    0.15,
    0.23,
    0.27,
    0.3,
    0.6,
    0.21,
    0.06,
    [0.36, 0.68, 0.72, -0.52, 0.43, 0.29, -0.46, 0.73, 0.42],
    6,
    0,
    'coil',
    'short',
    'jerkin',
    0,
    'open',
    'none',
    'loose',
    'flat',
    '#9b3829',
    'startups',
    0.85,
  ],
  [
    'woman',
    27,
    'Alice',
    'Seamstress',
    25,
    158,
    -0.46,
    -0.28,
    -0.46,
    0.03,
    -0.23,
    -0.29,
    -0.14,
    [0.18, -0.85, -0.46, -0.72, 0.69, 0.06, 0.39, 0.55, -0.72],
    1,
    3,
    'braid',
    'clean',
    'waistcoat',
    0,
    'open',
    'linen',
    'plain',
    'felt',
    '#302c2b',
    'shoes',
    0.27,
  ],
  [
    'waterman',
    13,
    'Simon',
    'Waterman',
    56,
    162,
    -0.34,
    0.02,
    0.24,
    -0.15,
    0.38,
    0.78,
    -0.39,
    [-0.91, 0.23, -0.06, 0.94, -0.13, -0.83, -0.8, -0.39, 0.86],
    3,
    2,
    'recede',
    'full',
    'coat',
    2,
    'open',
    'none',
    'plain',
    'none',
    '#794020',
    'ties',
    0.8,
  ],
  [
    'woman',
    11,
    'Bess',
    'Innkeeper',
    41,
    164,
    -0.05,
    0.44,
    0.25,
    0.58,
    0.35,
    0.01,
    -0.13,
    [0.53, 0.42, 0.07, 0.4, 0.64, 0.83, 0.38, 0.41, 0.14],
    1,
    1,
    'braid',
    'clean',
    'waistcoat',
    1,
    'band',
    'linen',
    'plain',
    'hood',
    '#4e302d',
    'shoes',
    0.35,
  ],
  [
    'player',
    4,
    'Ned',
    'Player',
    23,
    155,
    0.07,
    0.38,
    0.27,
    0.18,
    0.46,
    -0.45,
    -0.62,
    [0.19, -0.3, -0.33, -0.24, 0.12, 0.38, -0.15, 0.51, -0.62],
    2,
    2,
    'curl',
    'shadow',
    'velvet',
    0,
    'ruff',
    'none',
    'trunk',
    'none',
    '#624633',
    'ties',
    0.12,
  ],
  [
    'porter',
    120,
    'Hal',
    'Porter',
    53,
    151,
    -0.19,
    0.68,
    0.91,
    0.53,
    0.67,
    0.36,
    -0.45,
    [0.72, 0.63, 0.69, 0.12, 0.3, 0.33, -0.42, 0.1, 0.62],
    3,
    3,
    'recede',
    'moustache',
    'shirt',
    2,
    'open',
    'leather',
    'loose',
    'bonnet',
    '#56502f',
    'startups',
    0.9,
  ],
  [
    'woman',
    94,
    'Agnes',
    'Bookbinder',
    35,
    149,
    -0.57,
    -0.35,
    -0.17,
    -0.14,
    -0.35,
    0.19,
    -0.21,
    [-0.78, 0.46, 0.11, 0.3, -0.14, -0.64, 0.34, 0.57, -0.09],
    5,
    0,
    'coil',
    'clean',
    'kirtle',
    1,
    'band',
    'leather',
    'plain',
    'coif',
    '#d6c5ac',
    'shoes',
    0.55,
  ],
  [
    'player',
    105,
    'James',
    'Clerk',
    47,
    166,
    -0.57,
    0.04,
    0.26,
    -0.08,
    -0.28,
    0.53,
    -0.19,
    [-0.6, -0.47, 0.12, 0.92, -0.58, -0.54, 0.83, -0.65, 0.27],
    1,
    3,
    'straight',
    'short',
    'coat',
    0,
    'band',
    'none',
    'plain',
    'felt',
    '#342b23',
    'shoes',
    0.15,
  ],
  [
    'porter',
    157,
    'Hugh',
    'Messenger',
    31,
    174,
    -0.43,
    -0.36,
    -0.26,
    -0.28,
    0.09,
    0.18,
    0.42,
    [-0.6, 0.6, -0.24, 0.1, 0.73, -0.62, 0.18, -0.6, 0.68],
    4,
    0,
    'coil',
    'shadow',
    'jerkin',
    1,
    'open',
    'none',
    'loose',
    'none',
    '#22475d',
    'boots',
    0.79,
  ],
  [
    'woman',
    42,
    'Anne',
    'Mercer',
    50,
    170,
    -0.25,
    0.26,
    -0.39,
    0.67,
    0.11,
    -0.53,
    -0.2,
    [0.11, -0.12, -0.11, 0.48, 0.41, 0.12, 0.15, -0.72, 0.18],
    2,
    1,
    'braid',
    'clean',
    'gown',
    1,
    'ruff',
    'none',
    'plain',
    'felt',
    '#271923',
    'ties',
    0.04,
  ],
  [
    'player',
    66,
    'Kit',
    'Student',
    21,
    185,
    -0.88,
    -0.84,
    -0.65,
    -0.76,
    -0.69,
    0.29,
    0.76,
    [-0.77, -0.42, -0.54, 0.42, 0.69, -0.51, -0.21, 0.28, -0.71],
    0,
    4,
    'straight',
    'clean',
    'doublet',
    0,
    'band',
    'none',
    'plain',
    'none',
    '#3a302d',
    'ties',
    0.31,
  ],
  [
    'waterman',
    39,
    'Rob',
    'Wherryman',
    39,
    172,
    0.02,
    0.34,
    0.49,
    0.2,
    0.45,
    0.01,
    -0.12,
    [0.39, 0.65, 0.68, 0.44, -0.04, 0.28, -0.68, 0.26, 0.78],
    3,
    1,
    'curl',
    'short',
    'doublet',
    2,
    'open',
    'none',
    'loose',
    'bonnet',
    '#942d1e',
    'shoes',
    0.71,
  ],
]
// The layers of each cast member that the columns above do not record.
const layers = {
  Tom: { rank: 'apprentice', gear: 'none' },
  Joan: { rank: 'poor', gear: 'knife', under: 'forehead' },
  Will: { rank: 'citizen', gear: 'none' },
  John: { rank: 'poor', gear: 'knife' },
  Alice: { rank: 'artisan', gear: 'purse' },
  Simon: { rank: 'poor', gear: 'knife' },
  Bess: { rank: 'citizen', gear: 'keys' },
  Ned: { rank: 'artisan', gear: 'purse' },
  Hal: { rank: 'poor', gear: 'knife' },
  Agnes: { rank: 'artisan', gear: 'knife' },
  James: { rank: 'citizen', gear: 'penner' },
  Hugh: { rank: 'artisan', gear: 'purse' },
  Anne: { rank: 'merchant', gear: 'keys' },
  Kit: { rank: 'gentry', gear: 'purse' },
  Rob: { rank: 'poor', gear: 'knife' },
}
// Shirt sleeves were rolled by this rule before the recipe recorded them.
function rolledBefore(outfit, slot, wear) {
  const blouse = ['shirt', 'jerkin', 'kirtle'].includes(outfit)
  return outfit === 'shirt' || (blouse && (slot % 3 !== 0 || wear > 0.55)) || (outfit === 'waistcoat' && slot % 2 === 1)
}
export const roll = cast.map(
  (
    [
      kind,
      slot,
      name,
      job,
      age,
      height,
      shoulders,
      weight,
      waist,
      hips,
      limbs,
      stoop,
      legs,
      features,
      skin,
      hair,
      hairStyle,
      beard,
      outfit,
      hue,
      collar,
      apron,
      breeches,
      hat,
      hatColor,
      shoes,
      wear,
    ],
    index,
  ) => ({
    kind,
    slot,
    name,
    job,
    female: kind === 'woman',
    age,
    height,
    shoulders,
    weight,
    waist,
    hips,
    limbs,
    stoop,
    legs,
    ...Object.fromEntries(
      eyes.map((key, i) => [key, features[i] ?? (Math.round(49 * Math.sin((i + 1) * slot)) / 100 || 0)]),
    ),
    skin: colors.skin[skin],
    hair: colors.hair[hair],
    iris: colors.iris[[5, 3, 1, 0, 4, 2, 1, 1, 3, 0, 5, 2, 1, 6, 1][index]],
    hairStyle,
    beard,
    outfit,
    colors: schemes(outfit)[hue],
    collar,
    apron,
    breeches,
    hat,
    hatColor,
    shoes,
    wear,
    under: 'none',
    outer: 'none',
    outerColor: '#3c3631',
    gear: 'purse',
    sleeves: rolledBefore(outfit, slot, wear) ? 'rolled' : 'full',
    badge: 'none',
    ...layers[name],
    seed: slot,
  }),
)
export const clone = (d) => JSON.parse(JSON.stringify(d))
export const limits = (key) =>
  key === 'age' ? [18, 79] : key === 'height' ? [134, 193] : key === 'wear' ? [0, 1] : [-1, 1]
export function redraw(person, section, seed, cut, where = {}) {
  const d = clone(person),
    rnd = random(seed),
    one = (xs) => pick(rnd, xs)
  const range = (lo, hi) => Math.round(100 * (lo + rnd() * (hi - lo))) / 100 || 0
  if (section === 'face' || section === 'all') {
    d.seed = seed
    d.age = Math.round(range(18, 77))
    for (let k of eyes) d[k] = range(-1, 1)
    for (let key of ['skin', 'hair', 'iris']) d[key] = one(colors[key])
    d.hairStyle = one(options.hairStyle.filter((x) => (d.female ? x !== 'recede' : x !== 'braid')))
    d.beard = d.female ? 'clean' : one(options.beard)
  }
  if (section === 'body' || section === 'all') {
    const frame = range(-0.95, 0.95)
    for (const k of build.slice(1)) d[k] = range(-0.95, 0.95)
    // Use a mixed company, with many middling figures, several shorter
    // ranges and a few tall outliers. The sliders still cover the extremes.
    const heights = d.female ? [135, 145, 154, 165, 173, 181] : [140, 154, 162, 173, 181, 191]
    const bands = [0, 0.09, 0.34, 0.85, 0.95, 1]
    const u = rnd()
    const i = bands.findIndex((q) => q > u)
    const f = (u - bands[i - 1]) / (bands[i] - bands[i - 1])
    const round = (n) => Math.round(n * 100) / 100 || 0
    d.weight = round(d.weight * 0.69 + frame * 0.31)
    d.height = Math.round(heights[i - 1] * (1 - f) + heights[i] * f)
    d.shoulders = round(d.shoulders * 0.5 + range(-0.93, 0.58) * 0.5 + d.weight * 0.055)
    d.waist = round(d.waist * 0.43 + d.weight * 0.57)
    d.hips = round(d.hips * 0.69 + d.weight * 0.31)
    d.limbs = round(d.limbs * 0.69 + d.weight * 0.27 + 0.055)
    d.legs = round(d.legs * 0.85 - 0.12)
  }
  if (section === 'dress' || section === 'all') {
    // One wardrobe for everyone: the layers come from the same tables
    // whether the person is a cast member, a passer-by or a household servant.
    const context = { place: 'city', ...where }
    if (cut && outfits(d.female).includes(cut)) context.cut = cut
    Object.assign(d, dressFor(d, rnd, context))
  }
  return d
}

const isColor = (s) => typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s)
// Accept numeric geometry, known choices and six digit colours only.
// Names and roles come from the game's roster, including in a saved file.
export function recipe(data, strict = false) {
  const standard = roll.find((a) => a.slot === data?.slot)
  if (!standard) throw Error('Unknown cast member')
  let out = clone(standard)
  for (let k of [...keys.body, ...keys.face, ...keys.dress]) {
    const x = data[k],
      [lo, hi] = limits(k)
    if (x === undefined && later.includes(k)) continue
    let valid
    if (k === 'colors') valid = Array.isArray(x) && x.length === 5 && x.every(isColor)
    else if (k === 'seed') valid = Number.isInteger(x) && x >= 0 && x <= 2147483647
    else if (k === 'outfit') valid = outfits(out.female).includes(x)
    else if (options[k]) valid = options[k].includes(x)
    else if (k === 'outerColor') valid = isColor(x)
    else if (typeof out[k] === 'number') valid = Number.isFinite(x) && x >= lo && x <= hi
    else valid = isColor(x)
    if (valid) out[k] = x
    else if (strict) throw Error('Invalid field – ' + k)
  }
  return out
}
export function forGame(kind, seed, where = {}) {
  const base = roll.find((p) => p.slot === seed && p.kind === kind)
  if (base) {
    const tone = { 78: 3, 157: 2 }[seed]
    return tone === undefined ? base : { ...base, skin: colors.skin[tone] }
  }
  return londoner(seed, { kind, ...where })
}

const callings = {
  poor: 'Labourer',
  artisan: 'Craftsman',
  apprentice: 'Apprentice',
  citizen: 'Householder',
  merchant: 'Merchant',
  gentry: 'Gentleman',
  clergy: 'Minister',
  servant: 'Serving man',
}
const womenCallings = {
  poor: 'Huckster',
  artisan: 'Craftsman’s wife',
  apprentice: 'Apprentice',
  citizen: 'Householder',
  merchant: 'Merchant’s wife',
  gentry: 'Gentlewoman',
  clergy: 'Minister’s wife',
  servant: 'Maidservant',
}
// A random Londoner of October 1593 from a seed and a context. The context
// may give kind ('porter', 'waterman', 'player', 'woman'), female, rank (one
// of options.rank), trade (a title such as 'Bookbinder'), age, place ('bank',
// 'city', 'east' or 'court'), weather ('clear', 'mist', 'rain') and indoors.
// The same seed and context always give the same person.
export function londoner(seed, where = {}) {
  const rule = tradeOf(where.trade) || {}
  const female = where.female ?? (where.kind ? where.kind === 'woman' : rule.female ?? random(seed ^ 0x51ed)() < 0.46)
  const kind =
    where.kind ||
    (female ? 'woman' : /water|wherry|boat/i.test(where.trade || '') ? 'waterman' : ['poor', 'apprentice', 'servant'].includes(where.rank || rule.rank) ? 'porter' : 'player')
  const template = roll.find((d) => d.kind === kind && d.female === female) || roll.find((d) => d.female === female)
  // Face and build come from the same stream as before, so a seed keeps its face.
  const d = redraw({ ...template, kind, female }, 'all', seed)
  const rank = where.rank || rule.rank || rankFor(random(seed ^ 0x2b1), where.place)
  if (where.age) d.age = where.age
  else if (rank === 'apprentice') d.age = 18 + (seed % 6)
  else if (rank === 'servant' && female) d.age = 18 + (seed % 14)
  if (d.age < 30 && d.hairStyle === 'recede') d.hairStyle = female ? 'braid' : 'wave'
  if (d.age < 40 && ['#877867', '#d2c7ae'].includes(d.hair)) d.hair = colors.hair[2 + (seed % 4)]
  if (rank === 'apprentice') d.beard = seed % 3 ? 'clean' : 'shadow'
  d.job = where.trade || (female ? womenCallings : callings)[rank]
  Object.assign(d, dressFor(d, random(seed + 2), { place: 'city', ...where, rank }))
  d.skin = colors.skin[Math.abs(seed * 31) % 4]
  d.seed = seed
  d.slot = template.slot
  return d
}
export function unpack(hash) {
  if (!hash.startsWith('#fit=')) return null
  try {
    return recipe(JSON.parse(decodeURIComponent(hash.slice(5))), true)
  } catch {
    return null
  }
}
export function link(data) {
  return '#fit=' + encodeURIComponent(JSON.stringify(data))
}

// Only include changes in the URL when previewing a complete company.
export function castLink(data) {
  const rows = data.map((d) => {
    const base = roll.find((p) => p.slot === d.slot)
    const entry = { slot: d.slot }
    for (const k of Object.values(keys).flat()) {
      if (JSON.stringify(d[k]) !== JSON.stringify(base[k])) entry[k] = d[k]
    }
    return entry
  })
  return '#cast=' + encodeURIComponent(JSON.stringify(rows))
}

export function castFromLink(hash) {
  if (!hash.startsWith('#cast=')) return null
  try {
    const rows = JSON.parse(decodeURIComponent(hash.slice(6)))
    if (!Array.isArray(rows) || rows.length !== roll.length) return null
    return roll.map((p) => {
      const row = rows.find((d) => d.slot === p.slot)
      if (!row) throw Error('Missing cast member')
      return recipe({ ...p, ...row }, true)
    })
  } catch {
    return null
  }
}
