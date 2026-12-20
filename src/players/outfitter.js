// Who wears what in London in October 1593. Each layer is drawn from a
// table weighted by rank, trade, sex, age and the weather. The names of the
// cloths and the reasons for each weight are in Dress.md.
import { pick } from './random.js'
import { calling } from './callings.js'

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
// A calling from callings.js gives its rank and every hint; any other
// title is matched against the patterns above.
export function tradeOf(title = '') {
  const known = calling(title)
  if (known) return { rank: known[2], female: known[1] === 'f', ...known[5] }
  for (const [test, rule] of trades) if (test.test(title)) return rule
  return null
}

// The street mix differs by district. Gentry and merchants are rare
// everywhere. These are game weights, not a census.
const mixes = {
  bank: { poor: 34, artisan: 24, apprentice: 9, citizen: 14, servant: 8, merchant: 3, gentry: 5, clergy: 1, vagrant: 4 },
  city: { poor: 18, artisan: 22, apprentice: 15, citizen: 19, servant: 9, merchant: 9, gentry: 4, clergy: 3, vagrant: 2 },
  east: { poor: 26, artisan: 24, apprentice: 11, citizen: 20, servant: 6, merchant: 8, gentry: 2, clergy: 1, vagrant: 3 },
  helens: { poor: 12, artisan: 14, apprentice: 8, citizen: 20, servant: 16, merchant: 16, gentry: 10, clergy: 3, vagrant: 1 },
  village: { poor: 55, artisan: 12, citizen: 14, servant: 10, clergy: 2, vagrant: 3, gentry: 1 },
  court: { servant: 60, gentry: 25, clergy: 5, citizen: 10 },
}
// 'vagrant' is the wandering and begging poor, below the labouring poor.
export const ranks = ['poor', 'artisan', 'apprentice', 'citizen', 'merchant', 'gentry', 'clergy', 'servant', 'vagrant']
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
const means = { vagrant: 0, poor: 0, apprentice: 1, servant: 1, artisan: 1, clergy: 2, citizen: 2, merchant: 3, gentry: 4 }

// Bright, showy cloth bought new or second-hand: players, gallants and
// the women of the stews.
const bright = [c.scarlet, c.crimson, c.yellow, c.orangeTawny, c.watchet, c.green, c.murrey, c.tawny]
// Mourning and widowhood.
const mourning = [c.black, c.black, c.sad, c.puke, c.darkGrey]
// Household liveries. Blue was the commonest serving colour; great houses
// had their own colours.
export const liveries = [c.blue, c.blue, c.woad, c.tawny, c.blue, c.murrey, c.sadGreen, c.watchet, c.russet]

// Choose every dress field of d. The context may fix the rank, the trade,
// the weather, the hour, the house a servant wears the livery of, and
// whether the person is indoors, and may supply the cut.
// Children's clothes, over the adult choice for the same rank. Small boys
// and girls alike wore long coats or frocks and a close linen cap (a
// biggin) until a boy was breeched at six or seven. Girls dressed as small
// women, with an apron and coif. Older boys wore doublet and breeches like
// their fathers; from about fourteen an apprentice was dressed as one.
function dressChild(out, colors, { age, female, rule, rank, wet, indoors, one, chance, w, dyes, ragged }) {
  const small = age < 7
  out.gear = age >= 12 && !female && !ragged ? one(['purse', 'knife', 'none']) : 'none'
  out.badge = 'none'
  out.under = 'none'
  if (out.outer === 'cloak' || out.outer === 'gown') out.outer = 'none'
  if (!female && small) {
    // An unbreeched boy: a long coat closed to the hem over his petticoats.
    out.outfit = 'coat'
    out.outer = 'gown'
    out.outerColor = colors[0]
    out.breeches = 'plain'
    out.collar = w({ band: 60, open: 40 })
    out.apron = chance(0.4) ? 'linen' : 'none'
  } else if (!female) {
    if (out.outfit === 'velvet' || age < 10) out.outfit = w({ doublet: 50, coat: 30, jerkin: age >= 10 ? 20 : 0 })
    if (out.breeches !== 'loose') out.breeches = 'plain'
    if (out.outfit === 'shirt') out.outfit = 'doublet'
    out.collar = out.collar === 'ruff' ? 'small' : out.collar
    if (out.outer === 'longcloak' && !chance(0.4)) out.outer = 'none'
    if (out.apron === 'leather' && age < 12) out.apron = 'none'
  } else {
    if (out.outfit === 'gown') out.outfit = rank === 'gentry' || rank === 'merchant' ? 'waistcoat' : 'kirtle'
    if (out.outer === 'longcloak' && !chance(0.5)) out.outer = 'none'
    out.apron = rule.apron || (rank === 'gentry' ? 'none' : chance(0.75) ? 'linen' : 'none')
    out.collar = out.collar === 'ruff' ? 'small' : out.collar
  }
  // The head: small children in biggins; girls in coifs or bareheaded with
  // their hair loose; boys in caps or bareheaded.
  if (small) out.hat = chance(0.75) ? 'coif' : 'none'
  else if (female) {
    out.hat = indoors ? w({ coif: 60, none: 40 }) : w({ coif: 50, none: 25, felt: 8, hood: 6 + 14 * wet, kerchief: 6 + 6 * wet })
    if (out.hat === 'felt') out.under = 'coif'
  } else if (age < 14 || rank !== 'apprentice') out.hat = indoors ? 'none' : w({ none: 30, bonnet: 30, flat: 30, felt: 10 })
  if (out.hat === 'mantle') out.hat = 'hood'
  out.hatColor = out.hat === 'coif' || out.hat === 'kerchief' ? '#efe6d2' : out.hatColor
  // A child's clothes were often cut down from a grown person's.
  if (!ragged && chance(0.3)) colors = [colors[0], colors[0], colors[2], colors[3], colors[4]]
  out.aid = 'none'
  if (['knot', 'tankard', 'oar', 'lantern', 'book'].includes(out.carry) && age < 14) out.carry = 'none'
  return colors
}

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
    aged = age >= 60,
    young = age < 24
  const weather = context.weather || 'clear'
  const wet = weather === 'rain' ? 1 : weather === 'mist' ? 0.4 : 0
  const indoors = !!context.indoors
  const work = !!rule.work
  const ragged = !!rule.ragged || rank === 'vagrant'
  const grade = money >= 3 ? 'rich' : money >= 2 ? 'middling' : 'poor'
  const coarse = [c.russet, c.grey, c.brown, c.undyed, c.woad, c.darkGrey, c.tawny, c.green, c.russet, c.grey]
  const middling = [c.sad, c.brown, c.puke, c.woad, c.green, c.tawny, c.murrey, c.darkGrey, c.russet, c.blue]
  const rich = [c.black, c.black, c.sad, c.murrey, c.crimson, c.sadGreen, c.puke, c.buff, c.scarlet]
  // Worn cloth fades towards grey and brown.
  const faded = (x) => shade(mixHex(x, '#8a7f6c', 0.35), 0.92)
  let dyes = rule.bright ? bright : money >= 3 ? rich : money >= 2 ? middling : coarse
  if (rule.widow) dyes = mourning
  if (ragged) dyes = coarse.map(faded)
  const out = { rank }
  out.wear =
    Math.round(
      100 *
        (ragged ? 0.85 + 0.15 * rnd()
        : money >= 4 ? 0.02 + 0.2 * rnd()
        : money >= 3 ? 0.05 + 0.25 * rnd()
        : money >= 2 ? 0.15 + 0.35 * rnd()
        : 0.35 + 0.6 * rnd()),
    ) / 100
  out.badge = 'none'
  out.under = 'none'
  out.outer = 'none'
  out.gear = 'purse'
  out.apron = 'none'
  out.sleeves = 'full'
  out.carry = !indoors && rule.carry ? w(rule.carry) : 'none'
  out.aid = rule.aid ? w(rule.aid) : 'none'
  // A share of the old walk with a stick.
  if (out.aid === 'none' && aged && chance(0.2 + 0.03 * (age - 60))) out.aid = 'stick'
  let colors
  const trim = (x, f) => shade(x, f)

  if (!female) {
    // The body garment: doublet for most, a coarse coat for labour and
    // livery, a sleeveless jerkin over the doublet, shirt sleeves at work.
    const cut =
      context.cut ||
      (rule.cut && w(rule.cut)) ||
      (rule.soldier && 'jerkin') ||
      (rule.livery && 'coat') ||
      {
        vagrant: w({ coat: 40, jerkin: 30, doublet: 30 }),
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
    const house = context.livery || one(liveries)
    const body =
      rule.soldier ? one([c.buff, '#9a7b52', c.buff])
      : rank === 'apprentice' ? one([c.blue, c.woad, c.watchet, c.blue])
      : rule.livery || (rank === 'servant' && cut === 'coat') ? house
      : rank === 'servant' ? one([c.blue, c.woad, c.tawny, c.russet, c.sad])
      : rank === 'clergy' ? c.black
      : one(dyes)
    // A jerkin goes over a doublet of a second colour; at work the doublet
    // comes off and the shirt sleeves are rolled.
    if (cut === 'jerkin' || cut === 'shirt') out.sleeves = cut === 'shirt' || (work && chance(0.6)) ? 'rolled' : 'full'
    const linen = ragged ? one(['#bdb294', '#c4b998']) : one(linens)
    const sleeve =
      cut === 'shirt' ? linen
      : cut === 'jerkin' ? (out.sleeves === 'rolled' ? linen : one(money >= 2 ? middling : coarse))
      : cut === 'coat' ? shade(body, 0.9)
      : chance(money >= 3 || rule.bright ? 0.5 : 0.15) ? one(dyes) : body
    const legs = chance(0.45) ? shade(body, 0.85) : one(rank === 'clergy' ? [c.black] : money >= 2 ? [c.black, c.sad, c.puke, ...dyes] : coarse)
    const braid =
      money >= 4 ? one(['#d4a455', '#cdc4ad', '#1d1b1f'])
      : money >= 3 || rule.bright ? one([c.black, '#3b3235', '#b99a60'])
      : trim(body, 0.62)
    colors = [cut === 'shirt' ? linen : body, sleeve, legs, braid, one(stockings[grade])]
    if (rank === 'apprentice') colors[4] = one([c.grey, c.woad, c.blue, '#cfc5ad', c.russet])
    out.collar =
      rank === 'gentry' ? w({ ruff: 55, band: 35, small: 10 })
      : rank === 'merchant' ? w({ ruff: 35, small: 40, band: 25 })
      : rank === 'citizen' || rank === 'clergy' ? w({ small: 45, band: 50, ruff: 5 })
      : rank === 'apprentice' ? w({ band: 60, small: 25, open: 15 })
      : rank === 'servant' ? w({ band: 60, small: 25, open: 15 })
      : rule.bright ? w({ small: 50, ruff: 30, band: 20 })
      : w({ open: 55, band: 40, small: 5 })
    if (cut === 'shirt' || (cut === 'jerkin' && out.sleeves === 'rolled')) out.collar = 'open'
    out.breeches =
      rank === 'gentry' ? w({ trunk: 40, canions: 45, plain: 15 })
      : rank === 'merchant' ? w({ canions: 30, plain: 45, trunk: 25 })
      : rank === 'poor' || rank === 'vagrant' ? w({ loose: 55, plain: 45 })
      : rule.bright ? w({ trunk: 50, canions: 30, plain: 20 })
      : w({ plain: 55, loose: 35, canions: rank === 'citizen' ? 10 : 0 })
    // Mariners and watermen wore wide slops.
    if (rule.kind === 'waterman' || rule.soldier) out.breeches = 'loose'
    if (cut === 'velvet' && out.breeches === 'plain') out.breeches = 'trunk'
    // Most men out of doors wore a hat or cap. Apprentices wore the woollen
    // flat cap; working men knitted caps and felts; men of standing felts;
    // ministers the square cap.
    const bare = indoors ? 0.5 : ragged ? 0.15 : 0.04
    out.hat = chance(bare)
      ? 'none'
      : rule.hats
        ? w(rule.hats)
        : {
            vagrant: w({ bonnet: 40, felt: 45, flat: 15 }),
            poor: w({ bonnet: 34, flat: 22, felt: 30, copotain: 6, broad: 4 }),
            apprentice: 'flat',
            servant: w({ flat: 45, felt: 40, copotain: 15 }),
            artisan: w({ flat: 30, felt: 40, copotain: 15, bonnet: 15 }),
            citizen: w({ flat: 25, felt: 40, copotain: 35 }),
            clergy: w({ square: 60, flat: 25, copotain: 15 }),
            merchant: w({ copotain: 45, felt: 35, flat: 20 }),
            gentry: w({ copotain: 45, felt: 50, flat: 5 }),
          }[rank]
    out.hatColor =
      rank === 'apprentice' ? one([c.black, c.blue, c.sad, c.black])
      : rank === 'clergy' || out.hat === 'square' ? c.black
      : ragged ? faded(one(hatDyes.poor))
      : one(hatDyes[rule.bright ? 'middling' : grade])
    out.shoes =
      rank === 'gentry' ? w({ ties: 55, shoes: 15, boots: 30 })
      : work || ragged ? w({ startups: 55, shoes: 30, ties: 15 })
      : rank === 'poor' ? w({ startups: 35, shoes: 45, ties: 20 })
      : rank === 'merchant' ? w({ ties: 60, shoes: 30, boots: 10 })
      : w({ ties: 45, shoes: 45, startups: 10 })
    // The outer layer: a cloak for most men of any means in October, a long
    // gown for older men of standing, nothing over a working coat or a load.
    const laden = ['knot', 'tankard', 'oar'].includes(out.carry)
    const cloakP = indoors || laden ? 0 : { vagrant: 0.1, poor: 0.08, apprentice: 0.1, servant: 0.2, artisan: 0.3, citizen: 0.45, clergy: 0.2, merchant: 0.45, gentry: 0.75 }[rank] + 0.35 * wet
    const gownP = indoors ? 0.3 : 0
    if ((rank === 'clergy' || rule.gown || ((rank === 'citizen' || rank === 'merchant') && old)) && !laden && chance(rank === 'clergy' || rule.gown ? 0.9 : 0.65 + gownP))
      out.outer = 'gown'
    else if (cut !== 'coat' || wet) {
      if (chance(cloakP)) out.outer = rank === 'gentry' || (!wet && chance(0.6)) ? 'cloak' : 'longcloak'
    }
    out.outerColor =
      out.outer === 'gown' ? one(rank === 'clergy' ? [c.black] : [c.black, c.black, c.puke, c.murrey, c.sad])
      : ragged ? faded(one(coarse))
      : one(money >= 3 ? [c.black, c.black, c.murrey, c.sadGreen, c.crimson, c.puke] : money >= 2 ? [c.black, c.sad, c.puke, c.brown, c.green, c.murrey] : [c.russet, c.grey, c.darkGrey, c.brown, c.sad])
    out.gear =
      rule.gear ||
      (rank === 'gentry' ? 'sword'
      : rank === 'vagrant' ? one(['none', 'knife', 'none'])
      : rank === 'poor' ? one(['knife', 'purse', 'knife'])
      : one(['purse', 'knife', 'purse']))
    if (rank === 'servant' && chance(0.3)) out.gear = 'sword'
    if (rank === 'apprentice' && out.gear === 'sword') out.gear = 'purse'
    if (rule.apron && chance(0.75)) out.apron = rule.apron
    if (rank === 'servant' && cut === 'coat') out.badge = 'badge'
    if (rule.livery) out.badge = 'badge'
  } else {
    // Women: a kirtle laced over the smock, or a fitted waistcoat, with a
    // petticoat. Gentlewomen and rich wives wore a gown.
    const cut =
      context.cut ||
      (rule.cut && w(rule.cut)) ||
      {
        vagrant: w({ kirtle: 70, waistcoat: 30 }),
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
    const petticoat =
      rule.widow ? one([c.black, c.sad, c.puke, c.darkGrey])
      : ragged ? faded(one([c.madder, c.russet, c.grey, c.brown, c.woad]))
      : rule.bright ? one([c.scarlet, c.crimson, c.yellow, c.watchet, c.green])
      : money >= 3 ? one([c.scarlet, c.crimson, c.black, c.sadGreen, c.murrey, c.buff])
      : one([c.madder, c.madder, c.russet, c.woad, c.green, c.grey, c.tawny, c.madder, c.blue, c.yellow])
    const sleeve = cut === 'kirtle' ? (ragged ? '#bdb294' : one(linens)) : chance(0.7) ? bodice : one(dyes)
    const braid = money >= 4 ? one(['#d8ad60', '#cfc7b0']) : money >= 3 ? one([c.black, '#b99a60']) : shade(bodice, 0.6)
    colors = [bodice, sleeve, petticoat, braid, one(stockings[grade])]
    if (cut === 'gown') colors = [one(rich), one(rich), one([c.scarlet, c.crimson, c.buff, '#c8b48a', c.sadGreen]), braid, c.black]
    if (cut === 'gown' && rule.widow) colors = [c.black, c.black, one([c.black, c.sad]), c.black, c.black]
    out.collar =
      rank === 'gentry' ? 'ruff'
      : rule.widow ? w({ kerchief: 45, band: 25, partlet: 20, small: 10 })
      : rank === 'merchant' ? w({ ruff: 45, small: 35, partlet: 20 })
      : rank === 'citizen' ? w({ small: 30, partlet: 30, band: 25, ruff: 15 })
      : w({ kerchief: 35, band: 25, partlet: 20, open: 20 })
    if (cut === 'gown' && !rule.widow) out.collar = 'ruff'
    out.breeches = 'plain'
    // The outer layer comes before the head, because a woman in the wet
    // might pull her cloak up over her head.
    if (!indoors) {
      if (cut !== 'gown' && (money >= 2 || (money === 1 && chance(0.25))) && chance(money >= 3 ? 0.65 : rule.widow ? 0.7 : 0.4)) out.outer = 'gown'
      else if (chance(0.06 + 0.45 * wet + (rule.widow ? 0.15 : 0))) out.outer = 'longcloak'
    }
    // Married women covered their hair; a girl might go bareheaded. Out of
    // doors a hat often went over the coif. In the wet a woman might wear a
    // hood, a hat over her coif, a kerchief over her head, a linen rail, or
    // her cloak drawn up over it.
    const girl = young && chance(0.55)
    const hood = 8 + 10 * wet
    const hatTable = indoors
      ? { coif: 80, none: girl ? 40 : 0 }
      : rule.hats
        ? { ...rule.hats, hood: (rule.hats.hood || 0) + 6 * wet, kerchief: (rule.hats.kerchief || 0) + 4 * wet }
        : {
            vagrant: { coif: 30, kerchief: 30, hood: 10 + 6 * wet, felt: 10, none: 10 },
            poor: { coif: 34, felt: 20 + 8 * wet, hood, kerchief: 8 + 10 * wet, copotain: 4, broad: 4, rail: 2 + 5 * wet, none: girl ? 25 : 0 },
            apprentice: { coif: 40, felt: 25, none: 25 },
            servant: { coif: 50, felt: 16 + 8 * wet, hood, kerchief: 6 + 8 * wet, rail: 3 + 4 * wet, none: girl ? 25 : 0 },
            artisan: { coif: 28, felt: 30 + 8 * wet, copotain: 14, hood, kerchief: 4 + 6 * wet, rail: 4 + 5 * wet },
            citizen: { coif: 14, felt: 28 + 8 * wet, copotain: 36, hood, rail: 4 + 4 * wet },
            clergy: { coif: 30, felt: 40, copotain: 30 },
            merchant: { felt: 30 + 6 * wet, copotain: 46, hood, coif: 10 },
            gentry: { felt: 40, copotain: 30, none: 30 * (1 - wet) },
          }[rank]
    if (rule.widow) Object.assign(hatTable, { hood: 20, felt: 30, copotain: 10, coif: 25, kerchief: 0, broad: 0 })
    if (out.outer === 'longcloak' && !indoors) hatTable.mantle = 14 * wet + 2
    out.hat = w(hatTable)
    if (['felt', 'copotain', 'broad', 'kerchief', 'mantle'].includes(out.hat))
      out.under = rank === 'gentry' && out.hat !== 'kerchief' ? 'none' : 'coif'
    if ((out.hat === 'coif' || out.under === 'coif') && chance(rule.widow ? 0.7 : old ? 0.35 : 0.12)) out.under = 'forehead'
    out.hatColor =
      out.hat === 'hood' ? one(rule.widow ? [c.black] : [c.black, c.sad, c.puke, c.russet, c.blue, c.darkGrey, c.green, c.murrey, c.tawny])
      : out.hat === 'kerchief' || out.hat === 'rail' ? one(linens)
      : rule.widow ? c.black
      : one(hatDyes[grade])
    out.shoes = (rank === 'poor' || ragged) && chance(0.3) ? 'startups' : chance(0.5) ? 'ties' : 'shoes'
    out.apron =
      rule.apron || (rank === 'poor' || rank === 'servant' ? (chance(0.75) ? 'linen' : 'none') : rank === 'artisan' ? (chance(0.5) ? 'linen' : 'none') : 'none')
    if (cut === 'gown' || rule.bright) out.apron = 'none'
    out.outerColor =
      out.outer === 'gown' ? one(rule.widow ? [c.black] : money >= 3 ? [c.black, c.black, c.murrey, c.puke] : [c.black, c.puke, c.sad, c.russet, c.brown, c.murrey])
      : ragged ? faded(one(coarse))
      : one([c.russet, c.grey, c.sad, c.brown, c.black, c.puke, c.woad, c.green, c.madder])
    if (out.hat === 'mantle') out.hatColor = out.outerColor
    if (rank === 'poor' || rank === 'servant' || rank === 'artisan' || ragged)
      out.sleeves = chance(cut === 'kirtle' ? 0.5 : 0.2) ? 'rolled' : 'full'
    out.gear =
      (['keys', 'knife', 'purse'].includes(rule.gear) && rule.gear) ||
      (rank === 'vagrant' ? 'none'
      : rank === 'citizen' || rank === 'merchant' ? w({ keys: 60, purse: 25, knife: 15 })
      : w({ knife: 40, purse: 35, keys: 10, none: 15 }))
  }
  if (rank === 'clergy') out.outerColor = c.black
  if (age < 18) colors = dressChild(out, colors, { age, female, rule, rank, wet, indoors, one, chance, w, dyes, ragged })
  out.colors = colors.map((x) => x.toLowerCase())
  out.hatColor = out.hatColor.toLowerCase()
  out.outerColor = out.outerColor.toLowerCase()
  return out
}

function mixHex(a, b, t) {
  const p = parseInt(a.slice(1), 16),
    q = parseInt(b.slice(1), 16)
  const ch = (s) => Math.round(((p >> s) & 255) * (1 - t) + ((q >> s) & 255) * t)
  return '#' + [16, 8, 0].map((s) => ch(s).toString(16).padStart(2, '0')).join('')
}

export function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16)
  const ch = (s) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * f)))
  return '#' + [16, 8, 0].map((s) => ch(s).toString(16).padStart(2, '0')).join('')
}
