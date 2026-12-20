// A recipe records every setting, including seeds for small facial details.
// A slot identifies a person in the playtest. Rerolling keeps that slot.
import { random, pick } from './players/random.js'
import { dressFor, ranks, rankFor, tradeOf } from './players/outfitter.js'
import { ageFor, calling, callingFor, normal } from './players/callings.js'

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
    'carry',
    'aid',
  ],
}
// Layers added after the first saved recipes. A recipe or link without
// them takes them from the cast row it belongs to.
const later = ['rank', 'under', 'outer', 'outerColor', 'gear', 'sleeves', 'badge', 'carry', 'aid']
export const outfits = (f) =>
  f ? ['kirtle', 'waistcoat', 'gown'] : ['shirt', 'jerkin', 'coat', 'doublet', 'velvet']
export const options = {
  hairStyle: ['wave', 'curl', 'straight', 'coil', 'recede', 'braid'],
  beard: ['clean', 'shadow', 'short', 'full', 'pointed', 'moustache'],
  hat: ['none', 'flat', 'felt', 'coif', 'bonnet', 'hood', 'copotain', 'square', 'broad', 'kerchief', 'rail', 'mantle'],
  under: ['none', 'coif', 'forehead'],
  collar: ['open', 'band', 'ruff', 'small', 'kerchief', 'partlet'],
  outer: ['none', 'cloak', 'longcloak', 'gown'],
  apron: ['none', 'linen', 'leather'],
  breeches: ['plain', 'loose', 'trunk', 'canions'],
  shoes: ['shoes', 'boots', 'ties', 'startups'],
  gear: ['none', 'purse', 'knife', 'keys', 'penner', 'sword', 'tools'],
  sleeves: ['full', 'rolled'],
  badge: ['none', 'badge'],
  carry: ['none', 'basket', 'pail', 'tankard', 'lantern', 'bowl', 'book', 'bundle', 'oar', 'knot'],
  aid: ['none', 'stick', 'staff', 'crutch', 'bill'],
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
  key === 'age' ? [4, 79] : key === 'height' ? [95, 193] : key === 'wear' ? [0, 1] : [-1, 1]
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

const callingByRank = {
  poor: ['Labourer', 'Huckster'],
  artisan: ['Craftsman', 'Craftsman’s wife'],
  apprentice: ['Apprentice', 'Maidservant'],
  citizen: ['Householder', 'Housewife'],
  merchant: ['Merchant', 'Merchant’s wife'],
  gentry: ['Gentleman', 'Gentlewoman'],
  clergy: ['Minister', 'Minister’s wife'],
  servant: ['Serving man', 'Maidservant'],
  vagrant: ['Beggar', 'Beggar woman'],
}

// Skin tone. Most Londoners were of the lighter tones, darker for those who
// worked out of doors. A small number of Africans lived in London and
// Southwark, recorded as servants, mariners, musicians and craftsmen, more
// of them by the river and in merchant and gentry households; and merchants
// and mariners from southern Europe were about the Exchange and the river.
// The basis is in People.md. Returns the tone and an origin for the hair.
function complexion(rnd, rank, title, place, outdoors) {
  const river = place === 'bank' || /water|mariner|sailor/i.test(title)
  const household = (rank === 'servant' && (place === 'helens' || place === 'court')) || /retainer/i.test(title)
  const african = 0.012 * (river ? 2.5 : 1) * (household ? 2 : 1) * (/player/i.test(title) ? 2 : 1)
  const southern = /stranger/i.test(title) ? 0.3 : river || place === 'helens' ? 0.03 : 0.012
  const u = rnd()
  const tone = (weights) => {
    let v = rnd() * weights.reduce((a, b) => a + b, 0)
    return weights.findIndex((x) => (v -= x) < 0)
  }
  if (u < african) return { skin: 4 + tone([1, 3, 3, 2]), origin: 'african' }
  if (u < african + southern) return { skin: 2 + tone([3, 4, 2]), origin: 'southern' }
  return { skin: tone(outdoors ? [15, 30, 35, 20] : [38, 36, 21, 5]), origin: 'english' }
}

// Height while growing, as a share of the height the child will reach.
// Children in the 1590s were probably shorter for their age and grew for
// longer than children now; these shares are rough and on the low side.
const growth = {
  boy: [[4, 0.57], [6, 0.64], [8, 0.7], [10, 0.76], [12, 0.81], [14, 0.86], [16, 0.93], [18, 0.99]],
  girl: [[4, 0.6], [6, 0.68], [8, 0.74], [10, 0.8], [12, 0.87], [14, 0.94], [16, 0.98], [18, 1]],
}
function growing(age, female, grown) {
  const table = growth[female ? 'girl' : 'boy']
  const i = Math.max(0, table.findIndex(([a]) => a > age) - 1)
  const [a0, f0] = table[i],
    [a1, f1] = table[Math.min(i + 1, table.length - 1)]
  return grown * (a1 > a0 ? f0 + ((f1 - f0) * (age - a0)) / (a1 - a0) : f0)
}

// A random Londoner of October 1593 from a seed and a context. The context
// may give kind ('porter', 'waterman', 'player', 'woman'), female, rank (one
// of options.rank), trade (a title such as 'Bookbinder' or a calling from
// callings.js), age, place ('bank', 'city', 'east', 'helens', 'village' or
// 'court'), hour ('morning', 'noon', 'evening', 'night' or 0–24), weather
// ('clear', 'mist', 'rain'), livery (a house colour) and indoors. Without a
// trade or rank the person's calling is drawn for the place and hour. The
// same seed and context always give the same person.
export function londoner(seed, where = {}) {
  const pickFrom = random(seed ^ 0x51ed)
  const place = where.place || 'city'
  const fixedSex = where.female ?? (where.kind ? where.kind === 'woman' : undefined)
  let title = where.trade
  if (!title && where.rank) {
    const female = fixedSex ?? (where.rank === 'apprentice' ? pickFrom() < 0.1 : pickFrom() < 0.42)
    title = callingByRank[where.rank][female ? 1 : 0]
  }
  if (!title) title = callingFor(pickFrom, place, where.hour, fixedSex)[0]
  const known = calling(title)
  const rule = tradeOf(title) || {}
  const female = fixedSex ?? (known ? known[1] === 'f' : rule.female ?? pickFrom() < 0.42)
  const rank = where.rank || rule.rank || rankFor(random(seed ^ 0x2b1), place)
  const kind =
    where.kind ||
    (female ? 'woman' : rule.kind || (['poor', 'apprentice', 'servant', 'vagrant'].includes(rank) ? 'porter' : 'player'))
  const template = roll.find((d) => d.kind === kind && d.female === female) || roll.find((d) => d.female === female)
  // Face and build come from the same stream as before, so a seed keeps its face.
  const d = redraw({ ...template, kind, female }, 'all', seed)
  const rnd = random(seed ^ 0x7a3)
  // Age follows the calling: apprentices and maids young, masters and
  // ministers older, beggars of any age.
  const [youngest, oldest] = limits('age')
  const span = known ? known[4] : { apprentice: [18, 20, 24], servant: [18, 24, 45], vagrant: [18, 40, 79] }[rank] || [18, 32, 70]
  d.age = where.age ?? Math.max(youngest, Math.min(oldest, ageFor(rnd, span)))
  // Stature: men and women from separate spreads, a little taller with
  // means, a little shorter with great age.
  const lift = { gentry: 2, merchant: 1.5, citizen: 0.8, clergy: 1, vagrant: -1.5, poor: -1 }[rank] || 0
  const shrink = Math.max(0, d.age - 60) * 0.12
  const [short, tall] = limits('height')
  const grown = (female ? 158 : 170) + (female ? 5.5 : 6.3) * normal(rnd) + lift - shrink
  d.height = Math.round(Math.max(short, Math.min(tall, d.age < 18 ? growing(d.age, female, grown) : grown)))
  if (d.age < 18) {
    // Children: slight, unlined, beardless, and never grey.
    d.weight = Math.round(100 * Math.min(d.weight, 0.1) * 0.6) / 100
    d.stoop = 0
    d.beard = d.age >= 16 && !female && seed % 3 === 0 ? 'shadow' : 'clean'
  }
  // The old stoop and stiffen; the young stand straight.
  if (d.age >= 55) d.stoop = Math.round(100 * Math.min(1, Math.max(d.stoop, (d.age - 55) / 28 + 0.2 * rnd()))) / 100
  else if (d.age < 35) d.stoop = Math.round(100 * Math.min(d.stoop, 0.4)) / 100
  // Hair greys from the forties.
  const grey = d.age < 40 ? 0 : Math.min(0.95, (d.age - 40) / 30)
  if (rnd() < grey) d.hair = colors.hair[d.age > 62 && rnd() < 0.6 ? 7 : 6]
  else if (['#877867', '#d2c7ae'].includes(d.hair)) d.hair = colors.hair[2 + (seed % 4)]
  if (d.age < 30 && d.hairStyle === 'recede') d.hairStyle = female ? 'braid' : 'wave'
  if (rank === 'apprentice' && d.age >= 16) d.beard = seed % 3 ? 'clean' : 'shadow'
  d.job = title
  Object.assign(d, dressFor(d, random(seed + 2), { place, ...where, trade: title, rank }))
  const outdoors = !!rule.work || ['poor', 'vagrant'].includes(rank)
  const { skin, origin } = complexion(rnd, rank, title, place, outdoors)
  d.skin = colors.skin[skin]
  if (origin === 'african') {
    d.hair = d.age > 55 && rnd() < 0.5 ? colors.hair[6] : colors.hair[0]
    d.hairStyle = female ? (rnd() < 0.5 ? 'braid' : 'coil') : rnd() < 0.8 ? 'coil' : 'curl'
    d.iris = colors.iris[rnd() < 0.6 ? 0 : 1]
  } else {
    if (origin === 'southern') {
      if (!grey || d.hair !== colors.hair[6]) d.hair = colors.hair[Math.floor(rnd() * 3)]
      d.iris = colors.iris[Math.floor(rnd() * 3)]
    }
    // Tight coils go with African hair.
    if (d.hairStyle === 'coil') d.hairStyle = female ? 'braid' : 'curl'
  }
  // Wind and sun weather the faces of those who work out of doors.
  if (outdoors) d.weather = Math.round(100 * Math.max(d.weather, 0.2 + 0.6 * rnd())) / 100
  // The poorest go bare-legged.
  if (rule.ragged && !female && rnd() < 0.4) d.colors[4] = d.skin
  d.seed = seed
  // The lab slot identifies a pattern shared by many residents. Clothing
  // cuts and motion should stay with the person across changes of face.
  d.personalSeed = seed >>> 0
  d.slot = template.slot
  return d
}

// A master with servants in his livery walking behind, from one seed. The
// servants share the house colour; the master is a gentleman, merchant or
// gentlewoman of the place.
export function retinue(seed, where = {}) {
  const rnd = random(seed ^ 0x3c1)
  const lady = rnd() < 0.3
  const master = londoner(seed, { ...where, trade: lady ? 'Gentlewoman' : rnd() < 0.7 ? 'Gentleman' : 'Merchant stranger' })
  const livery = ['#2f4862', '#2f4862', '#4c6784', '#875a30', '#57262f', '#2c3d33', '#7c90a0'][Math.floor(rnd() * 7)]
  const count = 2 + (rnd() < 0.4 ? 1 : 0)
  const servants = Array.from({ length: count }, (_, i) =>
    londoner((seed + 7919 * (i + 1)) & 0x7fffffff, { ...where, trade: lady && i === 0 ? 'Maidservant' : 'Retainer', livery }),
  )
  return [master, ...servants]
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
