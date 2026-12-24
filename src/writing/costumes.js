// What each part wears on the stage. Nothing here draws anything: company/dress.js
// puts these clothes on whoever is cast.
//
// The clothes follow the lists Philip Henslowe made of the wardrobe at the Rose
// in March 1598 (W. W. Greg, Henslowe Papers, 1907, pp. 113-21). What comes from
// a line of his is quoted beside it, in modern spelling. The rest is the dress of
// the street (players/Dress.md), or a guess.
import { cloth, tradeOf } from '../players/outfitter.js'

const dyes = {
  ...cloth,
  satin: '#e3d8bf', linen: '#dfd3b8', smock: '#d6cab0', gold: '#d8a850', copper: '#b06a38', silver: '#c8c5b8',
  peach: '#cf8d68', carnation: '#bd5f58', flame: '#b9502a', yellowSatin: '#c9a04a', white: '#d9d0ba', ash: '#8f8a80', popinjay: '#6d8038',
}
const hex = (name) => dyes[name] || name
const plain = {
  apron: 'none', breeches: 'plain', collar: 'band', hat: 'none', hatColor: 'black', shoes: 'ties', wear: 0.25, rank: 'citizen', under: 'none',
  outer: 'none', outerColor: 'black', gear: 'none', sleeves: 'full', badge: 'none', carry: 'none', aid: 'none',
}
// Body, sleeves, breeches or petticoat, edge, stockings.
const suit = (outfit, colors, more) => ({ outfit, colors, ...more })
const man = (...of) => ({ sex: 'm', ...suit(...of) })
const woman = (...of) => ({ sex: 'f', hat: 'coif', gear: 'keys', ...suit(...of) })
const rich = { collar: 'ruff', breeches: 'trunk', wear: 0.05, rank: 'gentry' }
const gown = (outerColor, more) => ({ outer: 'gown', outerColor, rank: 'merchant', wear: 0.15, ...more })

// `as` is printed the first time they come in. `like` is the court's finery
// (houses/costumes.js), `chain` a chain about the neck, `steel` a breastplate,
// `head` something made for the head, `false` a false beard and hair.
const wardrobe = {
  // "Harry the Fifth's velvet gown", "Harry the Fifth's satin doublet, laid with
  // gold lace", "three imperial crowns", "faced with white fur".
  king: man('velvet', 'satin satin crimson gold satin', { ...rich, ...gown('crimson', { facing: 0xe4dcc8, rank: 'gentry' }), chain: 1, head: 'crown', as: 'crowned' }),
  // "Woman's gown of cloth of gold", "four farthingales", "six head-tires".
  queen: woman('gown', 'crimson crimson satin gold black', { ...rich, hat: 'none', gear: 'none', like: 'lady', cut: 1, head: 'crown', as: 'crowned' }),
  // "Tamburlaine's coat with copper lace", "Tamburlaine's breeches of crimson velvet".
  tyrant: man('velvet', 'scarlet black crimson copper black', { ...rich, like: 'courtier', cut: 3, outer: 'cloak', outerColor: 'black', shoes: 'boots', gear: 'sword', hat: 'flat', as: 'armed' }),
  // "Peach-colour satin doublet", "short cloak of black velvet".
  prince: man('velvet', 'peach peach black gold satin', { ...rich, like: 'courtier', cut: 0, outer: 'cloak', gear: 'sword', hat: 'flat' }),
  // "Black satin doublet, laid thick with black and gold lace", "scarlet cloak with silver buttons".
  lord: man('velvet', 'black black black gold black', { ...rich, like: 'courtier', cut: 2, outer: 'cloak', outerColor: 'scarlet', gear: 'sword', hat: 'felt' }),
  oldLord: man('velvet', 'murrey murrey black gold black', { ...rich, ...gown('black', { facing: 0x4a3727, rank: 'gentry' }), chain: 1, hat: 'flat', under: 'coif', false: 'white' }),
  // "Yellow satin gown embroidered with silk and gold lace, for women".
  lady: woman('gown', 'yellowSatin yellowSatin black gold black', { ...rich, hat: 'none', gear: 'none', like: 'lady', cut: 0 }),
  gentlewoman: woman('gown', 'black black crimson silver black', { ...rich, hat: 'none', gear: 'none', like: 'lady', cut: 2 }),
  bride: woman('gown', 'white white satin gold black', { ...rich, hat: 'none', gear: 'none', like: 'lady', cut: 0 }),
  // "White satin doublet pinked", "carnation satin".
  lover: man('velvet', 'carnation carnation black silver satin', { ...rich, like: 'courtier', cut: 0, collar: 'band', hat: 'felt', outer: 'cloak', outerColor: 'sadGreen' }),
  bridegroom: man('velvet', 'white white murrey silver satin', { ...rich, like: 'courtier', cut: 0, hat: 'felt' }),
  heir: man('velvet', 'green popinjay black silver yellow', { ...rich, collar: 'small', hat: 'felt', gear: 'sword' }),
  gentleman: man('velvet', 'murrey murrey black gold black', { ...rich, hat: 'copotain', outer: 'cloak', gear: 'sword' }),
  // "Spanish doublet of crimson, pinked".
  ambassador: man('velvet', 'crimson crimson black silver black', { ...rich, like: 'courtier', cut: 5, chain: 1, hat: 'copotain', outer: 'cloak', gear: 'sword' }),
  steward: man('doublet', 'black black black sad black', { ...gown('black', { rank: 'citizen' }), collar: 'small', chain: 1, breeches: 'canions' }),

  // "Senator's gown, one hood, and five senators' capes".
  judge: man('doublet', 'black black black black black', { ...gown('scarlet', { facing: 0xe4dcc8 }), collar: 'small', hat: 'flat', under: 'coif', as: 'in scarlet' }),
  alderman: man('doublet', 'puke puke black black black', { ...gown('scarlet', { facing: 0x4a3727 }), collar: 'ruff', chain: 1, hat: 'flat' }),
  lawyer: man('doublet', 'black black black black black', { ...gown('black', { facing: 0x232026, rank: 'citizen' }), collar: 'small', hat: 'flat', under: 'coif', as: 'in a gown' }),
  clerk: man('doublet', 'sad sad sad black black', { hat: 'flat', gear: 'penner', wear: 0.4 }),
  physician: man('doublet', 'puke puke black black black', { ...gown('murrey', { facing: 0x232026, rank: 'citizen' }), collar: 'small', hat: 'flat', under: 'coif', as: 'in a gown' }),
  surgeon: man('doublet', 'sad sad black black grey', { apron: 'linen', hat: 'flat', collar: 'small' }),
  apothecary: man('doublet', 'green green sad black grey', { apron: 'linen', hat: 'flat', under: 'coif' }),
  scholar: man('doublet', 'sad sad black black darkGrey', { ...gown('black', { rank: 'citizen' }), hat: 'square', gear: 'penner', wear: 0.6, as: 'in a gown' }),
  // Bishops wore a white rochet beneath a black chimere.
  bishop: man('coat', 'white white white white black', { ...gown('black', { facing: 0x232026, rank: 'clergy' }), collar: 'small', hat: 'square' }),
  // "Three priests' coats", "surplice".
  preacher: man('doublet', 'black black black black black', { ...gown('black', { rank: 'clergy' }), hat: 'square' }),
  // "Friar's gown of grey", "four friars' gowns and four hoods to them".
  friar: man('coat', 'grey grey grey darkGrey undyed', { ...gown('grey', { facing: 0x5d594f, rank: 'citizen', closed: true }), collar: 'open', hat: 'hood', hatColor: 'grey', hooded: true, shoes: 'shoes', wear: 0.6, as: 'in a hood' }),
  abbot: man('coat', 'black black black sad black', { ...gown('sad', { facing: 0x232026, rank: 'citizen', closed: true }), collar: 'open', chain: 1, hat: 'hood', hatColor: 'sad', hooded: true, as: 'in a hood' }),
  nun: woman('kirtle', 'black black black sad black', { hat: 'rail', hatColor: 'linen', collar: 'partlet', gear: 'none', outer: 'gown' }),

  // "Man's gown, faced with white fur".
  merchant: man('doublet', 'black black black black black', { ...gown('puke', { facing: 0x4a3727 }), collar: 'ruff', hat: 'copotain', gear: 'purse' }),
  father: man('doublet', 'tawny tawny sad black grey', { ...gown('puke', { facing: 0x4a3727 }), collar: 'small', hat: 'flat', gear: 'purse' }),
  oldMan: man('doublet', 'russet russet brown sad grey', { ...gown('brown', { rank: 'poor' }), collar: 'band', hat: 'flat', under: 'coif', false: 'white', wear: 0.8 }),
  miser: man('doublet', 'darkGrey darkGrey sad sad grey', { ...gown('sad', { rank: 'poor' }), hat: 'bonnet', hatColor: 'darkGrey', under: 'coif', gear: 'keys', false: 'grey', wear: 1 }),
  citizen: man('doublet', 'woad woad sad black grey', { hat: 'felt', outer: 'cloak', outerColor: 'sad', gear: 'purse' }),
  husband: man('doublet', 'green green brown sad grey', { hat: 'felt', gear: 'purse' }),
  tenant: man('coat', 'russet russet brown brown undyed', { collar: 'open', hat: 'felt', hatColor: 'brown', shoes: 'startups', breeches: 'loose', rank: 'poor', wear: 0.7 }),
  debtor: man('doublet', 'watchet watchet sad grey grey', { collar: 'open', rank: 'poor', wear: 0.95 }),

  // "Three soldiers' coats", "greave armour".
  soldier: man('jerkin', 'buff madder madder copper buff', { steel: 4, breeches: 'loose', shoes: 'boots', gear: 'sword', hat: 'bonnet', head: 'helmet', wear: 0.6, as: 'armed' }),
  general: man('jerkin', 'black crimson crimson gold black', { ...rich, collar: 'band', steel: 5, shoes: 'boots', gear: 'sword', as: 'armed' }),
  knight: man('jerkin', 'buff murrey murrey gold black', { ...rich, collar: 'band', steel: 1, shoes: 'boots', gear: 'sword', as: 'armed' }),
  // A player of ordinary size was stuffed out for it.
  fatKnight: man('velvet', 'orangeTawny orangeTawny madder copper undyed', { ...rich, collar: 'ruff', hat: 'felt', shoes: 'boots', gear: 'sword', wear: 0.7, shape: { weight: 0.98, waist: 1, hips: 0.7 } }),

  constable: man('doublet', 'sad sad brown black grey', { hat: 'felt', outer: 'cloak', outerColor: 'brown', gear: 'purse', collar: 'small' }),
  beadle: man('coat', 'blue blue sad sad grey', { hat: 'flat', badge: 'badge', rank: 'servant' }),
  gaoler: man('jerkin', 'brown grey sad sad darkGrey', { collar: 'open', hat: 'bonnet', hatColor: 'sad', gear: 'keys', breeches: 'loose', shoes: 'startups', rank: 'poor', wear: 0.8 }),
  prisoner: man('shirt', 'smock smock sad sad grey', { collar: 'open', gear: 'none', shoes: 'shoes', rank: 'vagrant', wear: 1, as: 'in a shirt' }),
  thief: man('jerkin', 'darkGrey brown sad sad grey', { collar: 'open', hat: 'bonnet', hatColor: 'russet', breeches: 'loose', shoes: 'startups', gear: 'knife', rank: 'vagrant', wear: 1 }),
  spy: man('doublet', 'black black black sad black', { hat: 'broad', outer: 'cloak', outerColor: 'sad', shoes: 'boots', gear: 'none', as: 'cloaked' }),
  beggar: man('coat', 'grey undyed brown brown grey', { collar: 'open', hat: 'felt', hatColor: 'brown', breeches: 'loose', shoes: 'startups', rank: 'vagrant', wear: 1, as: 'in rags' }),

  messenger: man('jerkin', 'tawny buff brown sad grey', { hat: 'felt', hatColor: 'brown', outer: 'cloak', outerColor: 'russet', shoes: 'boots', gear: 'purse', wear: 0.6, as: 'booted' }),
  servant: man('coat', 'blue blue sad silver undyed', { hat: 'flat', badge: 'badge', rank: 'servant' }),
  page: man('doublet', 'watchet watchet madder silver undyed', { collar: 'ruff', breeches: 'trunk', hat: 'flat', hatColor: 'madder', wear: 0.05 }),
  apprentice: man('coat', 'blue blue blue sad undyed', { hat: 'flat', rank: 'apprentice' }),
  schoolboy: man('coat', 'green green brown sad undyed', { hat: 'flat', hatColor: 'sad', gear: 'penner' }),
  // "Pedant trusser": the tight hose of the comic schoolmaster.
  schoolmaster: man('doublet', 'black black sad black black', { ...gown('sad', { rank: 'citizen' }), breeches: 'canions', hat: 'flat', gear: 'penner', wear: 0.9 }),

  poet: man('doublet', 'black black black sad black', { hat: 'copotain', gear: 'penner', collar: 'band', wear: 0.9 }),
  player: man('velvet', 'flame flame black copper yellow', { ...rich, collar: 'small', hat: 'felt', rank: 'artisan', wear: 0.4 }),
  fiddler: man('jerkin', 'green madder tawny copper yellow', { hat: 'felt', hatColor: 'madder', rank: 'artisan', wear: 0.6 }),
  // "Fool's coat, cape, and bauble".
  fool: man('coat', 'green green green yellow green', { collar: 'open', hat: 'hood', hatColor: 'green', hooded: true, gear: 'none', head: 'coxcomb', halved: 'yellow', shoes: 'shoes', as: 'in motley' }),

  // "Yellow leather doublet for a clown", "five jerkins for them".
  clown: man('jerkin', 'yellow undyed russet brown undyed', { collar: 'open', breeches: 'loose', shoes: 'startups', hat: 'bonnet', hatColor: 'madder', rank: 'poor' }),
  tapster: man('jerkin', 'yellow linen brown brown grey', { sleeves: 'rolled', collar: 'open', apron: 'linen', breeches: 'loose', gear: 'none', rank: 'artisan' }),
  innkeeper: man('doublet', 'madder madder brown sad grey', { apron: 'linen', gear: 'none', hat: 'flat', collar: 'small', shape: { waist: 0.55 } }),
  carter: man('coat', 'undyed undyed brown brown grey', { collar: 'open', hat: 'felt', hatColor: 'brown', breeches: 'loose', shoes: 'startups', gear: 'purse', rank: 'poor', wear: 0.9 }),
  barber: man('doublet', 'watchet watchet sad black undyed', { apron: 'linen', gear: 'none', collar: 'small' }),
  tinker: man('jerkin', 'russet grey brown brown darkGrey', { sleeves: 'rolled', collar: 'open', apron: 'leather', gear: 'none', hat: 'bonnet', hatColor: 'sad', breeches: 'loose', shoes: 'startups', rank: 'poor', wear: 1 }),
  pedlar: man('coat', 'tawny tawny green sad grey', { collar: 'open', hat: 'broad', hatColor: 'brown', breeches: 'loose', gear: 'purse', shoes: 'startups', rank: 'poor', wear: 0.8 }),
  // "Two russet coats, and one black frieze coat".
  gardener: man('coat', 'russet undyed brown brown green', { collar: 'open', apron: 'leather', gear: 'none', hat: 'broad', hatColor: 'undyed', breeches: 'loose', shoes: 'startups', rank: 'poor', wear: 0.8 }),
  sexton: man('coat', 'black black sad sad darkGrey', { collar: 'open', hat: 'flat', gear: 'keys', shoes: 'startups', breeches: 'loose', rank: 'poor', wear: 0.9 }),
  porter: man('shirt', 'linen linen russet brown grey', { collar: 'open', apron: 'leather', gear: 'none', hat: 'bonnet', hatColor: 'madder', breeches: 'loose', shoes: 'startups', rank: 'poor', wear: 0.8 }),
  stranger: man('doublet', 'sadGreen sadGreen sad black brown', { hat: 'broad', outer: 'cloak', outerColor: 'brown', shoes: 'boots', gear: 'purse', wear: 0.6, as: 'booted' }),
  // "White shepherds' coats".
  shepherd: man('coat', 'white white undyed brown undyed', { collar: 'open', hat: 'broad', hatColor: 'undyed', breeches: 'loose', shoes: 'startups', gear: 'none', rank: 'poor' }),
  // "Six green coats for Robin Hood".
  forester: man('coat', 'green green russet brown russet', { hat: 'bonnet', hatColor: 'sadGreen', shoes: 'boots', gear: 'knife' }),
  patient: man('shirt', 'white white sad sad undyed', { collar: 'open', hat: 'coif', gear: 'none', shoes: 'shoes', as: 'in a nightcap' }),
  // "Ghost's suit, and ghost's bodice".
  ghost: man('coat', 'white white white ash white', { collar: 'open', hat: 'hood', hatColor: 'white', gear: 'none', shoes: 'shoes', wear: 0.8, as: 'all in white' }),
  // "A robe for to go invisible", "Merlin gown and cape".
  conjuror: man('doublet', 'black black black gold black', { ...gown('blue', { facing: 0xc09248 }), hat: 'square', under: 'coif', false: 'white', as: 'in a robe' }),
  devil: man('coat', 'madder black black black madder', { collar: 'open', hat: 'hood', hatColor: 'madder', hooded: true, gear: 'none', shoes: 'shoes' }),

  wife: woman('waistcoat', 'woad woad madder black black', { collar: 'small', apron: 'linen' }),
  housewife: woman('waistcoat', 'russet russet green black black', { collar: 'partlet', apron: 'linen' }),
  landlady: woman('waistcoat', 'murrey murrey madder black black', { collar: 'small', apron: 'linen', hat: 'felt', under: 'coif' }),
  widow: woman('waistcoat', 'black black black black black', { collar: 'kerchief', hat: 'hood', under: 'forehead', outer: 'gown', as: 'in black' }),
  aunt: woman('waistcoat', 'puke puke black black black', { collar: 'ruff', hat: 'copotain', under: 'coif', outer: 'gown', outerColor: 'murrey', rank: 'merchant' }),
  girl: woman('kirtle', 'watchet linen madder white black', { hat: 'none', collar: 'band', gear: 'none' }),
  maid: woman('kirtle', 'green linen russet brown grey', { apron: 'linen', collar: 'kerchief', gear: 'none', sleeves: 'rolled', rank: 'servant' }),
  nurse: woman('waistcoat', 'brown brown madder black black', { apron: 'linen', collar: 'kerchief', hat: 'kerchief', hatColor: 'linen', under: 'coif' }),
  // "White shepherds' coats"; "a green gown for Marian".
  shepherdess: woman('kirtle', 'green linen white brown undyed', { hat: 'broad', hatColor: 'undyed', under: 'coif', collar: 'open', gear: 'none', shoes: 'startups' }),
  // "One hood for the witch".
  witch: woman('kirtle', 'darkGrey grey brown sad darkGrey', { hat: 'hood', hatColor: 'sad', collar: 'kerchief', gear: 'none', rank: 'vagrant', wear: 1, shoes: 'startups', shape: { stoop: 0.75 }, as: 'in a hood' }),
  countrywoman: woman('kirtle', 'russet undyed grey brown undyed', { hat: 'broad', hatColor: 'brown', under: 'coif', collar: 'kerchief', gear: 'purse', shoes: 'startups', rank: 'poor', wear: 0.7 }),
  huckster: woman('kirtle', 'tawny linen woad brown grey', { hat: 'felt', hatColor: 'sad', under: 'coif', apron: 'linen', collar: 'kerchief', gear: 'purse', rank: 'poor', wear: 0.6 }),
  drab: woman('kirtle', 'grey undyed russet brown grey', { hat: 'kerchief', hatColor: 'smock', under: 'coif', collar: 'open', gear: 'none', rank: 'vagrant', wear: 1 }),
  citizeness: woman('waistcoat', 'sad sad green black black', { collar: 'small', hat: 'felt', under: 'coif', gear: 'purse' }),
  prisoneress: woman('kirtle', 'smock smock grey grey grey', { hat: 'none', collar: 'open', gear: 'none', rank: 'vagrant', wear: 1, as: 'in a smock' }),
  sickwoman: woman('kirtle', 'white white white white undyed', { hat: 'coif', under: 'forehead', collar: 'open', gear: 'none', as: 'in a nightcap' }),
}

// The parts that wear each. After a stroke is what a woman of the company wears
// instead, for a part that might be anybody's.
const parts = {
  king: 'king emperor caesar', queen: 'queen empress', tyrant: 'tyrant usurper sultan', prince: 'prince duke dauphin', oldLord: 'old-lord grandfather',
  lord: 'lord earl patron courtier baron count', lady: 'lady princess duchess countess', gentlewoman: 'gentlewoman', bride: 'bride',
  lover: 'lover suitor gallant', bridegroom: 'bridegroom', heir: 'heir son younger-son nephew brother', gentleman: 'gentleman sir captain',
  ambassador: 'ambassador diplomat spaniard', steward: 'steward usher chamberlain', judge: 'judge magistrate justice', alderman: 'alderman mayor sheriff senator',
  lawyer: 'lawyer notary attorney', clerk: 'clerk scrivener prompter secretary', physician: 'physician doctor', surgeon: 'surgeon', apothecary: 'apothecary',
  scholar: 'scholar theologian philosopher student', bishop: 'bishop archbishop cardinal', preacher: 'preacher curate parson priest minister vicar chaplain',
  friar: 'friar monk hermit', abbot: 'abbot prior', nun: 'nun abbess', merchant: 'merchant rich-man mercer goldsmith draper moneylender/aunt creditor/aunt lender/aunt',
  father: 'father uncle master churchwarden', oldMan: 'old-man widower blind-man old', miser: 'miser', citizen: 'citizen/citizeness buyer/citizeness caller/citizeness guest/citizeness witness/citizeness playgoer/citizeness',
  husband: 'husband landlord householder/housewife neighbour/housewife', tenant: 'tenant/countrywoman petitioner/countrywoman countryman yeoman', debtor: 'debtor/drab borrower/drab',
  soldier: 'soldier rebel sergeant', general: 'general', knight: 'knight', fatKnight: 'fat-knight', constable: 'constable bailiff watchman', beadle: 'beadle',
  gaoler: 'gaoler jailer turnkey', prisoner: 'prisoner/prisoneress traitor', thief: 'thief/drab rogue murderer gambler', spy: 'spy', beggar: 'beggar/drab',
  messenger: 'messenger post', servant: 'servant/maid serving-man footman', page: 'page', apprentice: 'apprentice', schoolboy: 'schoolboy boy', schoolmaster: 'schoolmaster pedant',
  poet: 'poet author playwright', player: 'player', fiddler: 'fiddler singer musician piper', fool: 'fool jester', clown: 'clown', tapster: 'tapster/landlady',
  innkeeper: 'innkeeper/landlady host', carter: 'carter carrier drover', barber: 'barber', tinker: 'tinker', pedlar: 'pedlar/huckster seller/huckster', gardener: 'gardener husbandman',
  sexton: 'sexton gravedigger', porter: 'porter', stranger: 'stranger/citizeness traveller', shepherd: 'shepherd', forester: 'forester hunter outlaw', patient: 'patient/sickwoman',
  ghost: 'ghost spirit angel', conjuror: 'conjuror wizard magician', devil: 'devil', wife: 'wife mistress goodwife dame', housewife: 'housewife', landlady: 'landlady hostess alewife',
  widow: 'widow', aunt: 'aunt mother-in-law mother', girl: 'girl daughter', maid: 'maid maidservant sister', nurse: 'nurse', shepherdess: 'shepherdess milkmaid', witch: 'witch',
}
const worn = {}
for (const [id, words] of Object.entries(parts)) {
  for (const word of words.split(' ')) {
    const [w, hers] = word.split('/')
    worn[w] = [id, hers]
  }
}
const byName = (name) => {
  if (/^(first|second) player$/i.test(name)) return null
  const words = String(name || '').toLowerCase().replace(/[^a-z\s-]/g, ' ').split(/\s+/).filter(Boolean)
  const joined = words.map((w, i) => w + '-' + (words[i + 1] || ''))
  // "Old Lord" before "Lord", then the last word that says anything: "the King's Barber".
  for (const w of [...joined, ...words.slice().reverse()]) if (Object.hasOwn(worn, w)) return worn[w]
  return null
}

// What the scene itself does to somebody's clothes.
const nightcap = { outfit: 'shirt', collar: 'open', hat: 'coif', under: 'none', gear: 'none', steel: 0, head: null, like: null, chain: 0, badge: 'none', apron: 'none' }
const situations = {
  // A prisoner of any rank has been stripped to the doublet.
  cell: { a: (c) => ({ ...c, hat: 'none', under: 'none', outer: 'none', gear: 'none', collar: 'open', head: null, chain: 0, steel: 0, apron: 'none', wear: 1, as: c.as === 'in a shirt' || c.as === 'in a smock' ? c.as : '' }) },
  sickbed: {
    b: (c) => (c.sex === 'f' ? { ...wardrobe.sickwoman } : { ...c, ...nightcap, colors: `white white ${c.colors.split(' ').slice(2).join(' ')}`, as: 'in a nightcap' }),
  },
  // Seven years on the road.
  return: { a: (c) => (c.sex === 'f' ? c : { ...c, shoes: 'boots', wear: Math.max(0.75, c.wear ?? 0), ...(c.outer || c.steel || c.outfit === 'coat' ? {} : { outer: 'cloak', outerColor: 'brown' }) }) },
}
// A husband and wife with a murder to do are people of rank.
const better = { deed: { husband: 'gentleman', wife: 'gentlewoman' } }

// `female` is the player who has the part. Null leaves them in their own clothes,
// which is what happens to a part whose name says nothing.
export function costumeFor(name, { situation, side, female = false } = {}) {
  const found = byName(name)
  if (!found) {
    const rule = /player/i.test(name) ? null : tradeOf(String(name || ''))
    return rule ? { id: 'trade:' + String(name).toLowerCase(), trade: String(name), sex: rule.female ?? female ? 'f' : 'm', as: '' } : null
  }
  const [his, hers] = found
  let id = female && hers ? hers : his
  id = better[situation]?.[id] || id
  let c = { ...plain, ...wardrobe[id] }
  const change = situations[situation]?.[side]
  if (change) c = { ...plain, ...change(c) }
  return {
    ...c, id: change ? id + ':' + situation : id, as: c.as || '',
    colors: c.colors.split(' ').map(hex), hatColor: hex(c.hatColor), outerColor: hex(c.outerColor), halved: c.halved && hex(c.halved),
  }
}
export const costumes = Object.keys(wardrobe)
// The women of the company (company.js), for a part that might be anybody's.
export const women = ['alice', 'bess', 'anne']
