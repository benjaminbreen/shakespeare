// Who wears what in London in October 1593. Each layer is drawn from a
// table weighted by rank, trade, sex, age and the weather. The names of the
// cloths and the reasons for each weight are in Dress.md.
import { pick } from './random.js'

// Woollen cloth colours. Most people wore undyed or cheaply dyed wool. The
// strong reds and true blacks needed costly dyeing and belong to money.
export const cloth = {
  undyed: '#c7b996',
  grey: '#7b766b',
  darkGrey: '#4b4843',
  russet: '#6c4835',
  brown: '#584130',
  sad: '#3c3631',
  tawny: '#875a30',
  orangeTawny: '#9c5a2c',
  woad: '#4c6784',
  watchet: '#7c90a0',
  blue: '#2f4862',
  green: '#4d5a3a',
  sadGreen: '#2c3d33',
  yellow: '#a3873f',
  madder: '#8e3526',
  murrey: '#57262f',
  puke: '#3a3132',
  black: '#1d1b1f',
  scarlet: '#a2241c',
  crimson: '#771b2a',
  buff: '#b49466',
}
const c = cloth
// Shirt and smock linen, from unbleached to whitened.
const linens = ['#d8ccad', '#e0d5bb', '#c9bc9b', '#e8dfca']
// Knitted or cut-cloth stockings.
const stockings = {
  poor: [c.grey, c.russet, c.brown, c.darkGrey, c.woad, '#b9ad91'],
  middling: [c.grey, c.darkGrey, c.black, c.woad, c.green, '#cfc5ad', c.russet],
  rich: [c.black, '#ddd3bd', c.black, c.yellow, '#8d6f5c', c.sadGreen],
}
// Felt and knitted caps and hats.
const hatDyes = {
  poor: [c.darkGrey, c.brown, c.russet, c.grey, c.sad, c.madder],
  middling: [c.black, c.sad, c.black, c.brown, c.darkGrey, c.puke],
  rich: [c.black, c.black, c.sad, c.puke],
}

// A trade title maps to a rank and the things carried for that work.
// The first rule to match wins.
const trades = [
  [/apprentice|bound to|’s boy|'s boy|prentice/i, { rank: 'apprentice' }],
  [/maid|kitchen|laundress|nurse/i, { rank: 'servant', female: true, apron: 'linen' }],
  [/serving|servant|in .* service|groom|footman|man to |livery/i, { rank: 'servant' }],
  [/parson|curate|preacher|minister|vicar|clergy|chaplain/i, { rank: 'clergy', gear: 'purse' }],
  [/alderman|lawyer|counsellor|attorney|justice|doctor|physician/i, { rank: 'merchant', gown: true, gear: 'purse' }],
  [/clerk|scrivener|copy|copies|notary|writ|schoolmaster/i, { rank: 'citizen', gear: 'penner' }],
  [/mercer|draper|goldsmith|merchant|grocer|haberdasher|vintner|master of/i, { rank: 'merchant', gear: 'purse' }],
  [/gentle|gallant|captain|courtier|student|lord|knight/i, { rank: 'gentry', gear: 'sword' }],
  [/widow/i, { rank: 'citizen' }],
  [/keeps|mistress|host|innkeeper|alewife|landlady/i, { rank: 'citizen', gear: 'keys' }],
  [/porter|carrier|carman|labour|sweeper|scavenger|ditcher|coal|brick/i, { rank: 'poor', gear: 'knife', work: true }],
  [/water|wherry|boat|sailor|fisher/i, { rank: 'poor', gear: 'knife', work: true }],
  [/seller|hawker|wife|herb|apple|oyster|fish|bread|milk|ballad|singer/i, { rank: 'poor', gear: 'knife' }],
  [/smith|binder|cutler|joiner|carpenter|cooper|tailor|shoemaker|cobbler|tanner|baker|cook|brewer|turner|mason|journeyman|weaver|dyer/i,
    { rank: 'artisan', gear: 'tools', apron: 'leather' }],
  [/seamstress|silkwoman|spinster|knitter|apothecary|barber|chandler|stationer|bookseller|printer|player|messenger/i,
    { rank: 'artisan' }],
]
export function tradeOf(title = '') {
  for (const [test, rule] of trades) if (test.test(title)) return rule
  return null
}

// The street mix differs by district. Gentry and merchants are rare
// everywhere. These are game weights, not a census.
const mixes = {
  bank: { poor: 36, artisan: 24, apprentice: 9, citizen: 14, servant: 8, merchant: 3, gentry: 5, clergy: 1 },
  city: { poor: 20, artisan: 22, apprentice: 15, citizen: 19, servant: 8, merchant: 9, gentry: 4, clergy: 3 },
  east: { poor: 28, artisan: 24, apprentice: 11, citizen: 20, servant: 6, merchant: 8, gentry: 2, clergy: 1 },
  court: { servant: 60, gentry: 25, clergy: 5, citizen: 10 },
}
export const ranks = ['poor', 'artisan', 'apprentice', 'citizen', 'merchant', 'gentry', 'clergy', 'servant']
function weighted(rnd, table) {
  const entries = Object.entries(table).filter(([, w]) => w > 0)
  let u = rnd() * entries.reduce((s, [, w]) => s + w, 0)
  for (const [k, w] of entries) if ((u -= w) < 0) return k
  return entries.at(-1)[0]
}
export function rankFor(rnd, place = 'city') {
  return weighted(rnd, mixes[place] || mixes.city)
}
// Money buys strong dye and fine cloth; wear is how long it has been worn.
const means = { poor: 0, apprentice: 1, servant: 1, artisan: 1, clergy: 2, citizen: 2, merchant: 3, gentry: 4 }

// Choose every dress field of d. The context may fix the rank, the trade,
// the weather and whether the person is indoors, and may supply the cut.
export function dressFor(d, rnd, context = {}) {
  const one = (xs) => pick(rnd, xs)
  const chance = (p) => rnd() < p
  const w = (table) => weighted(rnd, table)
  const female = !!d.female
  const rule = tradeOf(context.trade ?? d.job) || {}
  const rank = context.rank || (ranks.includes(rule.rank) ? rule.rank : null) || rankFor(rnd, context.place)
  const money = means[rank]
  const age = d.age ?? 35
  const old = age >= 48,
    young = age < 24
  const weather = context.weather || 'clear'
  const wet = weather === 'rain' ? 1 : weather === 'mist' ? 0.4 : 0
  const indoors = !!context.indoors
  const work = !!rule.work
  const grade = money >= 3 ? 'rich' : money >= 2 ? 'middling' : 'poor'
  const coarse = [c.russet, c.grey, c.brown, c.undyed, c.woad, c.darkGrey, c.tawny, c.green, c.russet, c.grey]
  const middling = [c.sad, c.brown, c.puke, c.woad, c.green, c.tawny, c.murrey, c.darkGrey, c.russet, c.blue]
  const rich = [c.black, c.black, c.sad, c.murrey, c.crimson, c.sadGreen, c.puke, c.buff, c.scarlet]
  const dyes = money >= 3 ? rich : money >= 2 ? middling : coarse
  const out = { rank }
  out.wear = Math.round(100 * (money >= 4 ? 0.02 + 0.2 * rnd() : money >= 3 ? 0.05 + 0.25 * rnd() : money >= 2 ? 0.15 + 0.35 * rnd() : 0.35 + 0.6 * rnd())) / 100
  out.badge = 'none'
  out.under = 'none'
  out.outer = 'none'
  out.gear = 'purse'
  out.apron = 'none'
  out.sleeves = 'full'
  let colors
  const trim = (x, f) => shade(x, f)

  if (!female) {
    // The body garment: doublet for most, a coarse coat for labour and
    // livery, a sleeveless jerkin over the doublet, shirt sleeves at work.
    const cut = context.cut || {
      poor: w({ coat: 30, jerkin: 24, doublet: 26, shirt: work && !wet ? 14 : 3 }),
      apprentice: w({ doublet: 55, coat: 35, jerkin: 10 }),
      servant: w({ coat: 75, doublet: 20, jerkin: 5 }),
      artisan: w({ doublet: 44, jerkin: 22, coat: 24, shirt: rule.apron && !wet ? 10 : 0 }),
      citizen: w({ doublet: 70, jerkin: 15, coat: 15 }),
      clergy: 'doublet',
      merchant: w({ doublet: 70, velvet: 20, jerkin: 10 }),
      gentry: w({ velvet: 55, doublet: 45 }),
    }[rank]
    out.outfit = cut
    const body =
      rank === 'apprentice' ? one([c.blue, c.woad, c.watchet, c.blue])
      : rank === 'servant' ? one([c.blue, c.blue, c.woad, c.blue, c.tawny, c.russet])
      : rank === 'clergy' ? c.black
      : one(dyes)
    // A jerkin goes over a doublet of a second colour; at work the doublet
    // comes off and the shirt sleeves are rolled.
    if (cut === 'jerkin' || cut === 'shirt') out.sleeves = cut === 'shirt' || (work && chance(0.6)) ? 'rolled' : 'full'
    const linen = one(linens)
    const sleeve =
      cut === 'shirt' ? linen
      : cut === 'jerkin' ? (out.sleeves === 'rolled' ? linen : one(money >= 2 ? middling : coarse))
      : cut === 'coat' ? shade(body, 0.9)
      : chance(money >= 3 ? 0.5 : 0.15) ? one(dyes) : body
    const legs = chance(0.45) ? shade(body, 0.85) : one(rank === 'clergy' ? [c.black] : money >= 2 ? [c.black, c.sad, c.puke, ...dyes] : coarse)
    const braid =
      money >= 4 ? one(['#d4a455', '#cdc4ad', '#1d1b1f'])
      : money >= 3 ? one([c.black, '#3b3235', '#b99a60'])
      : trim(body, 0.62)
    colors = [cut === 'shirt' ? linen : body, sleeve, legs, braid, one(stockings[grade])]
    if (rank === 'apprentice') colors[4] = one([c.grey, c.woad, c.blue, '#cfc5ad', c.russet])
    out.collar =
      rank === 'gentry' ? w({ ruff: 55, band: 35, small: 10 })
      : rank === 'merchant' ? w({ ruff: 35, small: 40, band: 25 })
      : rank === 'citizen' || rank === 'clergy' ? w({ small: 45, band: 50, ruff: 5 })
      : rank === 'apprentice' ? w({ band: 60, small: 25, open: 15 })
      : rank === 'servant' ? w({ band: 60, small: 25, open: 15 })
      : w({ open: 55, band: 40, small: 5 })
    if (cut === 'shirt' || (cut === 'jerkin' && out.sleeves === 'rolled')) out.collar = 'open'
    out.breeches =
      rank === 'gentry' ? w({ trunk: 40, canions: 45, plain: 15 })
      : rank === 'merchant' ? w({ canions: 30, plain: 45, trunk: 25 })
      : rank === 'poor' ? w({ loose: 55, plain: 45 })
      : w({ plain: 55, loose: 35, canions: rank === 'citizen' ? 10 : 0 })
    if (cut === 'velvet' && out.breeches === 'plain') out.breeches = 'trunk'
    // Most men out of doors wore a hat or cap. Apprentices wore the woollen
    // flat cap; working men knitted caps and felts; men of standing felts.
    const bare = indoors ? 0.5 : 0.04
    out.hat = chance(bare)
      ? 'none'
      : {
          poor: w({ bonnet: 34, flat: 22, felt: 30, copotain: 6 }),
          apprentice: 'flat',
          servant: w({ flat: 45, felt: 40, copotain: 15 }),
          artisan: w({ flat: 30, felt: 40, copotain: 15, bonnet: 15 }),
          citizen: w({ flat: 25, felt: 40, copotain: 35 }),
          clergy: w({ flat: 70, copotain: 30 }),
          merchant: w({ copotain: 45, felt: 35, flat: 20 }),
          gentry: w({ copotain: 45, felt: 50, flat: 5 }),
        }[rank]
    out.hatColor =
      rank === 'apprentice' ? one([c.black, c.blue, c.sad, c.black])
      : rank === 'clergy' ? c.black
      : one(hatDyes[grade])
    out.shoes =
      rank === 'gentry' ? w({ ties: 55, shoes: 15, boots: 30 })
      : work ? w({ startups: 55, shoes: 30, ties: 15 })
      : rank === 'poor' ? w({ startups: 35, shoes: 45, ties: 20 })
      : rank === 'merchant' ? w({ ties: 60, shoes: 30, boots: 10 })
      : w({ ties: 45, shoes: 45, startups: 10 })
    // The outer layer: a cloak for most men of any means in October, a long
    // gown for older men of standing, nothing over a working coat.
    const cloakP = indoors ? 0 : { poor: 0.08, apprentice: 0.1, servant: 0.2, artisan: 0.3, citizen: 0.45, clergy: 0.2, merchant: 0.45, gentry: 0.75 }[rank] + 0.35 * wet
    const gownP = indoors ? 0.3 : 0
    if ((rank === 'clergy' || rule.gown || ((rank === 'citizen' || rank === 'merchant') && old)) && chance(rank === 'clergy' || rule.gown ? 0.9 : 0.65 + gownP))
      out.outer = 'gown'
    else if (cut !== 'coat' || wet) {
      if (chance(cloakP)) out.outer = rank === 'gentry' || (!wet && chance(0.6)) ? 'cloak' : 'longcloak'
    }
    out.outerColor =
      out.outer === 'gown' ? one(rank === 'clergy' ? [c.black] : [c.black, c.black, c.puke, c.murrey, c.sad])
      : one(money >= 3 ? [c.black, c.black, c.murrey, c.sadGreen, c.crimson, c.puke] : money >= 2 ? [c.black, c.sad, c.puke, c.brown, c.green, c.murrey] : [c.russet, c.grey, c.darkGrey, c.brown, c.sad])
    out.gear = rule.gear || (rank === 'gentry' ? 'sword' : rank === 'poor' ? one(['knife', 'purse', 'knife']) : one(['purse', 'knife', 'purse']))
    if (rank === 'servant' && chance(0.3)) out.gear = 'sword'
    if (rank === 'apprentice' && out.gear === 'sword') out.gear = 'purse'
    if (rule.apron && chance(0.75)) out.apron = rule.apron
    if (rank === 'servant' && cut === 'coat') out.badge = 'badge'
  } else {
    // Women: a kirtle laced over the smock, or a fitted waistcoat, with a
    // petticoat. Gentlewomen and rich wives wore a gown.
    const cut = context.cut || {
      poor: w({ kirtle: 60, waistcoat: 40 }),
      apprentice: w({ kirtle: 50, waistcoat: 50 }),
      servant: w({ kirtle: 50, waistcoat: 50 }),
      artisan: w({ kirtle: 40, waistcoat: 60 }),
      citizen: w({ waistcoat: 60, kirtle: 30, gown: 10 }),
      clergy: 'waistcoat',
      merchant: w({ waistcoat: 45, gown: 40, kirtle: 15 }),
      gentry: w({ gown: 80, waistcoat: 20 }),
    }[rank]
    out.outfit = cut
    const bodice = one(dyes)
    // Madder-red petticoats were common among working women.
    const petticoat = money >= 3 ? one([c.scarlet, c.crimson, c.black, c.sadGreen, c.murrey, c.buff]) : one([c.madder, c.madder, c.russet, c.woad, c.green, c.grey, c.tawny, c.madder, c.blue, c.yellow])
    const sleeve = cut === 'kirtle' ? one(linens) : chance(0.7) ? bodice : one(dyes)
    const braid = money >= 4 ? one(['#d8ad60', '#cfc7b0']) : money >= 3 ? one([c.black, '#b99a60']) : shade(bodice, 0.6)
    colors = [bodice, sleeve, petticoat, braid, one(stockings[grade])]
    if (cut === 'gown') colors = [one(rich), one(rich), one([c.scarlet, c.crimson, c.buff, '#c8b48a', c.sadGreen]), braid, c.black]
    out.collar =
      rank === 'gentry' ? 'ruff'
      : rank === 'merchant' ? w({ ruff: 45, small: 35, partlet: 20 })
      : rank === 'citizen' ? w({ small: 30, partlet: 30, band: 25, ruff: 15 })
      : w({ kerchief: 35, band: 25, partlet: 20, open: 20 })
    if (cut === 'gown') out.collar = 'ruff'
    out.breeches = 'plain'
    // Married women covered their hair; a girl might go bareheaded.
    // Out of doors a hat often went over the coif.
    const girl = young && chance(0.55)
    const hatTable = indoors
      ? { coif: 80, none: girl ? 40 : 0 }
      : {
          poor: { coif: 40, felt: 22, hood: 18 + 30 * wet, copotain: 4, none: girl ? 25 : 0 },
          apprentice: { coif: 40, felt: 25, none: 25 },
          servant: { coif: 55, felt: 20, hood: 10 + 30 * wet, none: girl ? 25 : 0 },
          artisan: { coif: 30, felt: 35, copotain: 15, hood: 10 + 30 * wet },
          citizen: { coif: 15, felt: 30, copotain: 40, hood: 15 + 30 * wet },
          clergy: { coif: 30, felt: 40, copotain: 30 },
          merchant: { felt: 30, copotain: 50, hood: 10 + 30 * wet, coif: 10 },
          gentry: { felt: 40, copotain: 30, none: 30 },
        }[rank]
    out.hat = w(hatTable)
    if (out.hat === 'felt' || out.hat === 'copotain') out.under = rank === 'gentry' ? 'none' : 'coif'
    if ((out.hat === 'coif' || out.under === 'coif') && chance(old ? 0.35 : 0.12)) out.under = 'forehead'
    out.hatColor = out.hat === 'hood' ? one([c.black, c.sad, c.puke, c.russet, c.blue, c.darkGrey]) : one(hatDyes[grade])
    out.shoes = rank === 'poor' && chance(0.3) ? 'startups' : chance(0.5) ? 'ties' : 'shoes'
    out.apron =
      rule.apron || (rank === 'poor' || rank === 'servant' ? (chance(0.75) ? 'linen' : 'none') : rank === 'artisan' ? (chance(0.5) ? 'linen' : 'none') : 'none')
    if (cut === 'gown') out.apron = 'none'
    // A loose gown over the kirtle for wives of means; a hooded cloak in the wet.
    if (!indoors) {
      if (cut !== 'gown' && (money >= 2 || (money === 1 && chance(0.25))) && chance(money >= 3 ? 0.65 : 0.4)) out.outer = 'gown'
      else if (chance(0.06 + 0.5 * wet)) out.outer = 'longcloak'
    }
    out.outerColor = out.outer === 'gown' ? one(money >= 3 ? [c.black, c.black, c.murrey, c.puke] : [c.black, c.puke, c.sad, c.russet, c.brown, c.murrey]) : one([c.russet, c.grey, c.sad, c.brown, c.black, c.puke])
    if (rank === 'poor' || rank === 'servant' || rank === 'artisan')
      out.sleeves = chance(cut === 'kirtle' ? 0.5 : 0.2) ? 'rolled' : 'full'
    out.gear = (['keys', 'knife', 'purse'].includes(rule.gear) && rule.gear) || (rank === 'citizen' || rank === 'merchant' ? w({ keys: 60, purse: 25, knife: 15 }) : w({ knife: 40, purse: 35, keys: 10, none: 15 }))
  }
  if (rank === 'clergy') out.outerColor = c.black
  out.colors = colors.map((x) => x.toLowerCase())
  out.hatColor = out.hatColor.toLowerCase()
  out.outerColor = out.outerColor.toLowerCase()
  return out
}

export function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16)
  const ch = (s) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * f)))
  return '#' + [16, 8, 0].map((s) => ch(s).toString(16).padStart(2, '0')).join('')
}
