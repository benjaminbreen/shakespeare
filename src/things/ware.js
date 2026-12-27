// One thing for sale, or in use, with a name and a history of its own.
//
// The catalogue says what a jug is. This says which jug: the colour it was
// drawn in, what it is made of, what it costs, and an entry from a real
// inventory or account book for one like it (records.js). The choice goes by
// where the thing lies, so the same jug is the same jug on another day.
//
//   stock.js      draws a thing and labels it as one of these
//   labels.js     turns a catalogue entry into one of these as it is marked
//   src/ideas/item.js   the close look that shows all this
//
// To add a kind of thing, add it to `kinds`. `from` names the lists in
// records.js that it draws on. What is said of all things of a kind is well
// attested for the time. The price is worked out from the entry, and which
// stuff a particular piece is made of is a guess; the close look says so.
import { Color } from 'three'
import { records, sources } from './records.js'

const { floor, sin, abs, round } = Math
const part = (v) => v - floor(v)
const an = (s) => (/^[aeiou]/i.test(s) ? 'an ' : 'a ') + s
const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1)

// ---- colours, as they were called

const hsl = {}, ink = new Color()
// [name, words to look for in an entry, how it was got]
const dyes = {
  black: ['black', /bla[ck]+/, 'Black came from oak galls and copperas, which in time rotted the cloth.'],
  grey: ['sheep’s-colour', /shep|russ|kelt/, 'The grey is the sheep’s own. Undyed wool was cheaper, and did not fade.'],
  white: ['white', /whi?[iy]?t/, 'It has not been dyed.'],
  crimson: ['crimson', /crim|crym|re[ae]d|scarl/, 'The best crimsons were dyed in grain, with the dried bodies of insects, and cost far more than the rest.'],
  red: ['red', /re[ae]d|crim|crym|scarl|stam/, 'The red is madder, a root grown in Zeeland and sold by the hundredweight.'],
  murrey: ['murrey', /murr|viol|viell/, 'Murrey is the colour of mulberries. Madder over a woad blue gives it.'],
  russet: ['russet', /russ|tawn|taun|sad/, 'Russet was the countryman’s colour, got with a little madder and a little woad.'],
  tawny: ['tawny', /tawn|taun|tavn|orenge|russ/, 'Tawny is a brown with orange in it. Bishops’ men wore it.'],
  yellow: ['yellow', /y[ae]l+ow/, 'The yellow is weld, a weed that grew on waste ground and was also sown for the dyers.'],
  straw: ['straw-coloured', /y[ae]l+ow|whi?[iy]?t/, 'A pale yellow, from a weak bath of weld.'],
  green: ['green', /gre[ea]?n/, 'No one plant gives a good green. The cloth was dyed blue with woad and then yellow with weld.'],
  sad: ['sad green', /gre[ea]?n|sad/, 'Sad meant dark. The green is weld over a deep woad blue.'],
  watchet: ['watchet', /ble[wu]|sk[yi]/, 'Watchet is a pale blue, from a woad vat that was nearly spent.'],
  blue: ['blue', /ble[wu]|sk[yi]/, 'The blue is woad. Blue coats were the wear of serving men and apprentices.'],
  violet: ['violet', /viol|viell/, 'Violet is a red over a blue, two dyeings and two prices.'],
}
const undyed = ['', /./, '']
export function dyeOf(hex) {
  if (hex == null) return undyed
  ink.set(hex).getHSL(hsl, 'srgb')
  const h = hsl.h * 360, { s, l } = hsl
  if (l < 0.17 || (l < 0.22 && s < 0.25)) return dyes.black
  if (s < 0.13) return l > 0.66 ? dyes.white : l < 0.27 ? dyes.black : dyes.grey
  if (l > 0.7 && h > 20 && h < 70) return s < 0.5 || l > 0.8 ? dyes.white : dyes.straw
  if (h >= 338 || h < 12) return h > 320 && h < 352 && l < 0.33 ? dyes.murrey : l < 0.34 ? dyes.crimson : dyes.red
  if (h < 34) return s < 0.4 ? dyes.russet : dyes.tawny
  if (h < 66) return l > 0.55 && s < 0.45 ? dyes.straw : s < 0.2 ? dyes.grey : l < 0.3 || s < 0.38 ? dyes.russet : dyes.yellow
  if (h < 165) return l < 0.27 ? dyes.sad : dyes.green
  if (h < 255) return l > 0.46 ? dyes.watchet : dyes.blue
  return h < 300 ? dyes.violet : dyes.murrey
}

// ---- cloth

const silks = {
  velvet: [/velv|vellv/, 'Velvet has a short pile, woven over wires that are cut away. Most came from Genoa and Lucca by way of the Antwerp and Hamburg merchants.'],
  satin: [/sat[ht]?[ae]n|satten/, 'Satin is woven so that the silk of the warp lies on the face of it, and takes the light.'],
  damask: [/dama/, 'Damask has its pattern in the weave, dull on bright, in one colour.'],
  taffeta: [/taf/, 'Taffeta is a thin plain silk with some stiffness. It rustles.'],
  sarsenet: [/sars/, 'Sarsenet is the thinnest of the silks, used for linings and scarves.'],
}
const wools = {
  broadcloth: [/brod|broad|brome/, 'Broadcloth was woven on a loom so wide that two men sat at it, then fulled, stretched and shorn until the threads could not be seen. The best of it was the country’s great export.'],
  kersey: [/car?s|kers|cars/, 'Kersey is a narrow, close, ribbed cloth, made in Devon, Hampshire and Yorkshire. It stretches a little, so stockings were cut from it.'],
  frieze: [/fre[sez]+|kelt|pennist/, 'Frieze is a coarse cloth with a long nap, warm and nearly rainproof. Much of it came from Wales and the north.'],
  bays: [/bays|flann|cotton/, 'Bays is a light, loose woollen with a nap. Weavers who had fled the wars in Flanders brought the making of it to Colchester and Sandwich.'],
}
const linens = {
  lockram: [/lok|locr/, 'Lockram is a common linen from Brittany, for shirts, smocks and sheets.'],
  holland: [/holl/, 'Holland is a fine close linen from the Low Countries, bleached on the grass at Haarlem.'],
  canvas: [/canv/, 'Canvas is stout hemp or flax, for doublets and their linings, and for sacks.'],
  cambric: [/camer|lawn/, 'Cambric is the finest linen, named from Cambrai. Ruffs were made of it.'],
}
// Which stuff a piece in this shop would be, by the trade and the seed.
function stuff(q) {
  if (q.skin) return q.skin
  const { trade = '', wealth = 0.5 } = q.o
  const of = (set, names) => ((q.set = set), (q.stuff = names[floor(q.r(3) * names.length)]))
  if (/mercer/i.test(trade)) of(silks, wealth > 0.55 ? ['velvet', 'satin', 'damask', 'taffeta', 'satin'] : ['taffeta', 'sarsenet', 'taffeta', 'satin'])
  else if (q.dye === dyes.white && !/weav/i.test(trade)) of(linens, wealth > 0.6 ? ['holland', 'cambric', 'holland'] : ['lockram', 'canvas', 'lockram', 'holland'])
  else of(wools, wealth > 0.62 ? ['broadcloth', 'broadcloth', 'kersey'] : wealth > 0.3 ? ['kersey', 'broadcloth', 'bays', 'kersey', 'frieze'] : ['frieze', 'kersey', 'bays', 'frieze'])
  return (q.skin = q.set)
}
const cloth = (form) => ({
  type: 'Cloth', base: 'cloth',
  name: (q) => (stuff(q), form(q)),
  note: (q) => (stuff(q), q.set[q.stuff][1]),
  tell: (q) => [q.dye[2], ...(q.set === silks ? ['The Queen’s proclamations laid down who might wear silk, by rank and income. They were repeated because they were ignored.'] : q.set === linens ? ['Linen was sold by the ell, which in England was forty-five inches.'] : ['Cloth for sale carried a lead seal from the alnager, to say that it was of the lawful length and breadth.'])],
  from: (q) => (q.set === silks ? ['silk'] : q.set === linens ? ['linen'] : [q.stuff === 'bays' ? 'frieze' : q.stuff]),
  want: (q) => q.set[q.stuff][0],
})

// ---- everything

const dish = 'Glazed inside, so that it can be wiped clean. Bare earthenware drinks up whatever is put in it.'
const assay = 'Silver was tried at Goldsmiths’ Hall. The letter stamped beside the leopard’s head gave the year, and for 1593 it was Q.'
const sixpenny = 'A labourer in London earned about tenpence a day.'

// type   what the pointer calls it        base   its entry in the catalogue,
// name   which one it is                         which gives Will his thoughts
// note   what such a thing is             tell   what can be added to that:
//                                                the first line, and one other
// from   lists in records.js              want   what to look for in them
export const kinds = {
  // cloth
  piece: cloth((q) => `A folded length of ${q.dye[0]} ${q.stuff}`),
  hung: cloth((q) => `${capital(q.dye[0])} ${q.stuff}, hung to be seen`),
  bolt: cloth((q) => `A bolt of ${q.dye[0]} ${q.stuff}`),
  roll: cloth((q) => `A roll of ${q.dye[0]} ${q.stuff}`),
  lace: {
    type: 'Haberdashery', base: 'cloth', name: (q) => (q.dye[0] === 'white' ? 'A card of bone lace' : `A roll of ${q.dye[0]} lace`),
    note: 'Lace could mean two things: a braid sewn along a seam to cover it, or an openwork edging made with bobbins. The bobbins were often of bone.',
    tell: ['It is sold by the yard from the roll, or by weight if there is gold or silver in it.', 'A rich doublet might take more yards of lace than of cloth.'], from: ['lace'],
    want: (q) => (q.dye[0] === 'white' ? /bon|pirl|bobb/ : /velvet|statut|crowne|hearing/),
  },
  hank: {
    type: 'Haberdashery', base: 'silk', name: (q) => `${capital(q.dye[0])} ribbon`,
    note: 'Ribbon tied shoes, garters, sleeves and hair. The plain linen kind for tying up bundles was called inkle.',
    tell: (q) => [q.dye[2], 'It was woven on narrow looms, a good many of them in London, and many of those by strangers from the Low Countries.'], from: ['ribbon'], want: (q) => q.dye[1],
  },
  thread: {
    type: 'Haberdashery', base: 'cloth', name: (q) => `A spool of ${q.dye[0]} thread`,
    note: 'Linen thread for seams, silk for show. Coventry was known for a blue thread that did not fade.',
    tell: ['It is sold by weight, so the buyer looks to see that it has not been damped.', 'A pound of thread cost more than a pound of sugar.'], from: ['thread'], want: (q) => q.dye[1],
  },
  points: {
    type: 'Haberdashery', base: 'silk', name: () => 'A bunch of points',
    note: 'Laces with a metal tag at each end. They tied a man’s hose to his doublet, through a row of eyelets at the waist.',
    tell: ['A man needed about a dozen to be decently trussed, and could not well do up the back ones by himself.', 'Boys gambled for them at a game called blow-point.'], from: ['points'],
  },
  pins: {
    type: 'Haberdashery', base: 'cloth', name: () => 'A paper of pins',
    note: 'Brass wire, cut and pointed, with a head of finer wire wound on. They were stuck in rows through a folded paper to be sold.',
    tell: ['They held on ruffs, coifs, veils and stomachers. A gentlewoman might wear a hundred at once.', 'They came from the Low Countries by the million, in spite of the pinners of London.'], from: ['pins'],
  },
  purse: {
    type: 'Goods', base: 'gloves', name: (q) => `A ${q.dye[0]} purse`, hide: true,
    note: 'A small bag drawn shut with a string and hung from the girdle.',
    tell: ['A thief took one by cutting the strings. A horn thumb-stall guarded his thumb from the knife.', 'Men had begun to have pockets in their hose. Many still trusted a purse at the belt.'], from: ['purse'], want: (q) => (/crimson|green|red/.test(q.dye[0]) ? /taff|velv|silk/ : /leth|spruse|turk/),
  },
  gloves: {
    type: 'Goods', base: 'gloves', name: (q) => (q.dye[0] === 'white' || q.dye[0] === 'straw-coloured' ? 'A pair of pale kid gloves' : 'A pair of leather gloves'),
    note: 'Sheep, kid or doeskin, dressed with alum and egg yolk to keep it soft.',
    tell: ['The gauntlet is the place for ornament: a fringe, spangles or a line of stitching.', 'They were given at weddings and funerals, and to judges. A perfumed pair was a gift for a queen.', 'John Shakespeare of Stratford was a glover and whittawer. Will grew up over the shop.'], from: ['gloves'],
  },
  hat: {
    type: 'Goods', base: 'cloth', name: (q) => ({ tall: `A tall ${q.dye[0]} felt hat`, cap: `A flat ${q.dye[0]} cap`, bonnet: `A ${q.dye[0]} bonnet`, nightcap: `A ${q.dye[0]} night cap` })[q.o.form] || `A ${q.dye[0]} felt hat`,
    note: (q) => (/cap|bonnet/.test(q.o.form) ? 'Knitted from wool, then felted in water and shorn until it looked like cloth.' : 'Wool or fur felted on a cone and shaped on a wooden block. The best were of beaver.'),
    tell: (q) => (/cap|bonnet/.test(q.o.form)
      ? ['By a statute of 1571 every common man over six years old was to wear a cap of English wool on Sundays, to keep the cappers in work.', 'It was the mark of a citizen or a prentice. Gentlemen had gone over to hats.']
      : ['Frenchmen and Dutchmen in Southwark and Blackfriars made the finest felts, to the annoyance of the Haberdashers.', 'A hat stayed on indoors, and at table. It came off for the Queen, and in church.']),
    from: ['hat'], want: (q) => (/cap|bonnet/.test(q.o.form) ? /cap/ : /felt|beav|hatt/),
  },
  garment: {
    type: 'Old clothes', base: 'cloth', name: (q) => `A ${q.dye[0]} ${q.o.form === 'petticoat' ? 'petticoat' : 'gown'}, second-hand`,
    note: (q) => (q.o.form === 'petticoat' ? 'A petticoat was a skirt, worn under a gown or without one.' : 'The upper dress of a woman, or the long open robe of an older man.'),
    tell: ['Good cloth outlasted its first owner. It was turned, cut down and sold again, down to the last servant.', 'The plague orders forbade the sale of clothes from a house that had been visited. It was hard to enforce.', 'Players bought from brokers. Noblemen’s servants were left clothes that they could not lawfully wear, and sold them.'],
    from: (q) => [q.o.form === 'petticoat' ? 'petticoat' : 'gown'], want: (q) => q.dye[1],
  },
  oldcloth: {
    type: 'Old clothes', base: 'cloth', name: (q) => `A ${q.dye[0]} ${['cloak', 'coverlet', 'gown', 'cloak'][floor(q.r(3) * 4)]}, second-hand`,
    note: 'A broker’s shop sold what others had pawned, outgrown or left behind them.',
    tell: ['The plague orders forbade the sale of clothes and bedding from a house that had been visited. It was hard to enforce.', 'Stow says Houndsditch was full of brokers, and of others who dealt in old clothes.'],
    from: (q) => [/cover/.test(q.name) ? 'coverlet' : /cloak/.test(q.name) ? 'cloak' : 'gown'], want: (q) => q.dye[1],
  },
  doublet: {
    type: 'Clothes', base: 'cloth', name: (q) => `A ${q.dye[0]} doublet${/broker|uphol/i.test(q.o.trade) ? ', second-hand' : ''}`,
    note: 'A man’s close jacket, buttoned to the neck and stiffened with canvas. It was padded with wool or bran to give it a belly.',
    tell: ['The holes round the waist are for the points that hold up the hose.', 'The sleeves were often made apart and tied in at the shoulder.', 'The padding was called bombast, and so was the kind of verse that is all padding.'], from: ['doublet'], want: (q) => q.dye[1],
  },
  hose: {
    type: 'Clothes', base: 'cloth', name: (q) => `A pair of ${q.dye[0]} hose`,
    note: 'Hose could mean breeches, stockings, or both together. Upper stocks covered the thigh and nether stocks the leg.',
    tell: ['Knitted stockings had driven out those cut from cloth, because they clung and did not bag at the knee.', 'In 1589 William Lee, a curate of Calverton in Nottinghamshire, made a frame that could knit. The Queen is said to have refused him a patent for it.'], from: ['hose'], want: (q) => q.dye[1],
  },
  boots: {
    type: 'Goods', base: 'shoes', name: () => 'A pair of boots',
    note: 'Boots were for riding. The long kind came up over the knee.',
    tell: ['Old ones were given new feet, which was called vamping.', 'A buskin was the shorter kind, to the calf. The word also stood for tragedy, because Greek actors had worn them.'], from: ['boots'],
  },
  shoes: {
    type: 'Goods', base: 'shoes', name: () => 'A pair of shoes',
    note: 'Neat’s leather, sewn with waxed thread and tied over the instep with a latchet.',
    tell: ['The sole is stitched to a strip called a welt, so that it can be taken off and replaced.', 'A walking man wore out a pair in a few months.', 'Cobblers mended and cordwainers made. Neither was to do the other’s work.'], from: ['shoes'],
  },
  leather: {
    type: 'Goods', base: 'shoes', name: () => 'A roll of leather',
    note: 'Ox or cow hide, tanned for a year or more in pits of oak bark and water, then dressed with tallow by a currier.',
    tell: ['By statute it had to be searched and sealed before it was sold. The Leadenhall was the place for it.', 'The tanners were at Bermondsey, on the far side of the river, because of the smell.'], from: ['shoes', 'boots'],
  },
  shears: {
    type: 'Tool', base: 'cloth', name: () => 'A pair of shears',
    note: 'A tailor’s shears are iron, with steel laid along the edges.',
    tell: ['He cuts by eye and by a strip of parchment marked with the customer’s measures.', 'What was left over from the cutting he was said to throw into hell, a hole under the board, and sell.'], from: ['shears'],
  },
  cut: {
    type: 'Work', base: 'cloth', name: (q) => `Cut pieces of ${q.dye[0]} cloth`,
    note: 'The parts of a doublet, cut and not yet sewn. The customer brought his own cloth, and the tailor charged for the making.',
    tell: ['A tailor and two men could make a suit in a day or two if they were pressed.', 'Making cost a good deal less than stuff. In a rich man’s bill it is the smallest line.'], from: ['doublet'], want: (q) => q.dye[1],
  },
  scraps: {
    type: 'Work', base: 'cloth', name: () => 'Snippets of cloth', note: 'What falls from the shears. The bigger pieces were kept for patches and the small went to stuff cushions.', tell: ['Rags of linen were saved apart. The papermakers bought them.'], from: ['broadcloth', 'kersey'],
  },
  cushion: {
    type: 'Work', base: 'cloth', name: () => 'A pressing cushion and a pincushion', note: 'Seams were pressed open over a hard cushion with a heavy iron called a goose.', tell: ['The tailor’s goose is named for the shape of its handle.'], from: ['shears', 'pins'], want: () => /press|pyn|pin/,
  },
  yarn: {
    type: 'Goods', base: 'loom', name: (q) => `A skein of ${q.dye[0]} yarn`,
    note: 'Spun by women, at a wheel or with a distaff, as they had time between other work.',
    tell: (q) => [q.dye[2], 'It took the yarn of many spinners to keep one weaver at work.'], from: ['yarn'],
  },
  loom: {
    type: 'Tool', base: 'loom', name: () => 'A small loom',
    note: 'The threads that run its length are the warp. They lift in turns for the shuttle to pass between.',
    tell: ['London’s weavers made ribbon, silk and light stuffs. Their company complained every few years of the strangers who worked faster.', 'The cloth is wound up on the beam at the front as it is made.'], from: ['loom'],
  },
  basket: {
    type: 'Vessel', base: 'basket', name: () => 'A wicker basket', note: 'Woven from osiers, which are willow rods cut each winter from beds beside the Thames.', tell: ['The work needs a knife, a bodkin and wet hands.'], from: ['basket'],
  },
  web: {
    type: 'Cloth', base: 'loom', name: (q) => `A roll of ${q.dye[0]} cloth, new from the loom`, note: 'It is still greasy and open. It must go to the fuller to be thickened and to the shearman to be cropped.', tell: (q) => [q.dye[2]], from: ['kersey', 'frieze', 'broadcloth'], want: (q) => q.dye[1],
  },
  rod: {
    type: 'Tool', base: 'cloth', name: () => 'An ell wand', note: 'A measuring stick. The English ell was forty-five inches and the Flemish twenty-seven, so it mattered whose was used.', tell: ['The ward’s inquest tried the shopkeepers’ measures against the City’s own.'], from: ['linen'],
  },
  // the grocer and the chandler
  sugar: {
    type: 'Grocery', base: 'sack', name: (q) => (q.r(5) < 0.5 ? 'A sugar loaf' : 'A loaf of refined sugar'),
    note: 'Sugar was boiled, clarified and poured into a clay mould with a hole at the point, where the syrup drained away. It came out as a cone, and was wrapped in blue paper.',
    tell: ['It came raw from Barbary, the Canaries and Brazil. There were sugar-houses in London to refine it.', 'It was broken with a hammer and cut with nippers. Physicians thought it good for a cough.', 'A pound of it cost about as much as a stone of beef.'], from: ['sugar'],
  },
  currants: {
    type: 'Grocery', base: 'sack', name: () => 'A sack of currants', note: 'Small dried grapes. The name is Corinth, though most came from the islands of Zante and Cephalonia.', tell: ['The Levant Company shipped them home by the ton. English cooks put them in everything: pies, puddings, sauces for fish.'], from: ['currants'], want: () => /curr/,
  },
  prunes: {
    type: 'Grocery', base: 'sack', name: () => 'A sack of prunes', note: 'Dried plums, most of them from France.', tell: ['Stewed prunes stood in a dish in the window of a brothel. Everyone knew what it meant.', 'They were the cheapest of the dried fruits.'], from: ['currants'], want: () => /pro?w?u?n/,
  },
  raisins: {
    type: 'Grocery', base: 'sack', name: () => 'A sack of great raisins', note: 'Whole grapes dried in the sun of Malaga and Valencia. Great raisins were these, and small ones were currants.', tell: ['The war with Spain had not stopped them. They came in neutral ships, or as prizes.'], from: ['currants'], want: () => /ras/,
  },
  rice: {
    type: 'Grocery', base: 'sack', name: () => 'A sack of rice', note: 'Rice came from Italy and Spain. It was boiled in milk with sugar and cinnamon, or ground to thicken a sauce.', tell: ['It was sold by the pound to people who could afford a change from wheat and oats.'], from: ['rice'],
  },
  ginger: {
    type: 'Grocery', base: 'sack', name: () => 'A sack of ginger', note: 'The dried root, in lumps called races. It was the cheapest of the hot spices.', tell: ['Grated ginger went into ale, gingerbread and most sauces for meat.', 'The Grocers’ Company had garblers, who opened the bags and picked out dirt and bad pieces.'], from: ['pepper'], want: () => /ging/,
  },
  spice: {
    type: 'Grocery', base: 'sack', name: (q) => `A ${q.o.form || 'box'} of ${(q.what = q.o.what || ['cloves', 'mace', 'pepper', 'saffron', 'nutmegs', 'cinnamon'][floor(q.r(3) * 6)])}`,
    note: (q) => ({
      cloves: 'The dried flower buds of a tree that grew only on a few small islands in the Moluccas.',
      mace: 'The red net that grows round a nutmeg, dried. It cost more than the nut.',
      pepper: 'It came round Africa to Lisbon, or overland to Venice, and was sold on from there.',
      saffron: 'The threads from the middle of a crocus. It was grown in Essex, round Walden, and picked at this time of year.',
      nutmegs: 'The seed of a tree from the Banda islands. A gentleman might carry one, with a small grater.',
      ginger: 'The dried root, in lumps called races. It was the cheapest of the hot spices.',
      cinnamon: 'Bark from Ceylon, brought by the Portuguese. It scented wine, sweet dishes and gloves.',
    })[(q.name, q.what)],
    tell: ['It is weighed on the small scales, to the quarter-ounce.', 'Last year the great carrack Madre de Dios was taken and brought to Dartmouth with some hundreds of tons of spice in her. Much was stolen before the Queen’s officers came.'],
    from: ['pepper'], want: (q) => ({ cloves: /clov/, mace: /mace/, saffron: /saf/ })[(q.name, q.what)] || /ging|clov/,
  },
  cones: {
    type: 'Grocery', base: 'sack', name: () => 'Spice in twists of paper', note: 'A farthing’s or a penny’s worth, weighed out ready.', tell: ['The paper was often a printed sheet. Unsold books went to the grocers.'], from: ['pepper'],
  },
  scales: {
    type: 'Tool', base: 'scales', name: () => 'A pair of scales', note: 'Two brass pans on a beam. Goldsmiths and apothecaries weighed by the troy pound of twelve ounces, and most others by the avoirdupois pound of sixteen.',
    tell: ['New standard weights had been sent out to every market town in 1588. London’s were kept at the Guildhall.', 'A man caught with a false beam stood in the pillory.'], from: ['scales'],
  },
  candles: {
    type: 'Goods', base: 'candle', name: () => 'Tallow candles on a rod', note: 'Mutton and beef fat melted together. The wicks were dipped, cooled and dipped again until the candle was thick enough.',
    tell: ['They had to be snuffed every few minutes or they guttered and stank.', 'Wax chandlers were a separate company, with churches and great houses for customers.', 'Between Hallowtide and Candlemas each householder was to hang out a lantern with a candle in it.'], from: ['candle'],
  },
  candle: {
    type: 'Goods', base: 'candle', name: () => 'A tallow candle', note: 'Mutton and beef fat on a wick of cotton or flax. It smoked and smelt. Wax was for those who could pay for it.', tell: ['It wants snuffing every few minutes.', 'Rats eat them.'], from: ['candle'],
  },
  bundle: {
    type: 'Goods', base: 'candle', name: () => 'A pound of candles', note: 'Tied up by weight. They were made at so many to the pound, and the smaller were called watching candles.', tell: ['The price of tallow was fixed by the City, and so was that of candles.', 'Butchers sold their fat to the chandlers by the stone.'], from: ['candle'],
  },
  rushlights: {
    type: 'Goods', base: 'candle', name: () => 'A bundle of rushlights', note: 'A peeled rush drawn once through hot fat. It burned for perhaps half an hour.', tell: ['Country people made their own. In town they were the poorest light that could be bought.'], from: ['candle'],
  },
  soap: {
    type: 'Goods', base: 'candle', name: () => 'Cakes of hard soap', note: 'Castile soap was made in Spain from olive oil and the ash of a seaside plant. It was for washing people. Linen was done with soft soap or with lye.', tell: ['English soap was mostly soft, and the worst of it smelt of fish oil.', 'A shaving ball was the same, scented and rolled round.'], from: ['soap'], want: () => /cast|sop/,
  },
  firkin: {
    type: 'Goods', base: 'firkin', name: () => 'A firkin of soft soap', note: 'Soft soap was boiled from potash and tallow or train oil, and sold from the cask by the pound.', tell: ['The Flemish was thought better than the English and cost more.'], from: ['soap'], want: () => /f[iea]rk/,
  },
  crock: {
    type: 'Vessel', base: 'jug', name: () => 'An earthen crock', note: dish, tell: ['It would be tied over with a bladder or a cloth and kept for butter, lard or honey.'], from: ['pot'], want: () => /earth/,
  },
  // the baker, the cook and the butcher
  loaf: {
    type: 'Food', base: 'bread', name: (q) => (q.o.r > 0.115 ? 'A twopenny loaf' : 'A penny loaf'), note: 'The price of a loaf never changed. When corn was dear the loaf was smaller, and the Assize of Bread laid down its weight.',
    tell: ['Each baker pricked his own mark into the dough, so that short weight could be traced to him.', 'He gave thirteen to the dozen, to be on the safe side.', sixpenny], from: ['bread'],
  },
  brown: {
    type: 'Food', base: 'bread', name: () => 'A brown loaf', note: 'Wheat with the bran left in, or wheat and rye together. It was heavier and cheaper than white and kept for longer.', tell: ['The white bakers and the brown bakers were at odds for years over who might bake what.', 'The poor ate this when they could and bread of beans and oats when they could not.'], from: ['bread'],
  },
  manchet: {
    type: 'Food', base: 'bread', name: () => 'A manchet', note: 'The finest white bread, a small round loaf from flour sifted twice through cloth.', tell: ['It was for gentlemen’s tables. Physicians said it was easy on the stomach.'], from: ['bread'], want: () => /whe?at/,
  },
  pie: {
    type: 'Food', base: 'pie', name: () => 'A raised pie', note: 'The crust was thick and stood by itself without a dish. It was there to hold the meat, and was not always eaten.', tell: ['The hole in the lid lets out the steam. Afterwards the cook poured in butter or gravy.', 'Cooks were ordered not to bake stale meat over again.', 'A customer could bring his own meat to be baked, for a small charge.'], from: ['pie'], want: () => /pas/,
  },
  roast: {
    type: 'Food', base: 'mutton', name: () => 'A roast joint', note: 'Turned before the fire on a spit, by a boy or a dog in a wheel.', tell: ['Cookshops fed those who lodged in rooms with no hearth of their own.', 'It was cut and weighed for the buyer, who had brought a dish.'], from: ['meat'],
  },
  joint: {
    type: 'Food', base: 'mutton', name: () => 'A joint of mutton', note: 'Sheep walked to Smithfield from as far as Wales, and were killed in the Shambles behind the shops.', tell: ['On Fridays, Saturdays and all through Lent no butcher was to sell. The rule was for the sake of the fishing fleet.', 'The entrails were carted to the river.'], from: ['meat'],
  },
  beef: {
    type: 'Food', base: 'mutton', name: () => 'A side of meat', note: 'Hung until it was tender. In October the beasts were at their fattest, and people began to salt them down for the winter.', tell: ['At Martinmas, in November, country households killed what they could not feed until spring.'], from: ['meat'], want: () => /be+fe/,
  },
  puddings: {
    type: 'Food', base: 'mutton', name: () => 'A string of puddings', note: 'Guts washed and filled with blood or liver, oatmeal, suet and herbs.', tell: ['Puddings also meant entrails. Stow says Pudding Lane was named for those the Eastcheap butchers carried down it to their dung boats.'], from: ['meat'],
  },
  fish: {
    type: 'Food', base: 'fish', name: () => 'Fish on the slab', note: 'Sea fish came up on the tide to Billingsgate and was sold the same morning.', tell: ['Fridays and Saturdays were fish days by law. The reason given was the navy, which needed fishermen, and not religion.', 'Salt cod and ling kept for a year and had to be beaten with a mallet and soaked before they could be eaten.'], from: ['fish'],
  },
  cheese: {
    type: 'Food', base: 'cheese', name: (q) => ['A Suffolk cheese', 'An Essex cheese', 'A Banbury cheese', 'A Cheshire cheese'][floor(q.r(3) * 4)], note: 'The hard cheeses of Suffolk and Essex were made from skimmed milk and went to sea with sailors. Better ones came from Cheshire and Banbury.', tell: ['Banbury cheese was thin, so a thin man was called one.', 'A cheese was rubbed with butter and turned every day until it was sold.'], from: ['cheese'],
  },
  butter: {
    type: 'Food', base: 'butter', name: () => 'Butter', note: 'Fresh butter was sold by the pound in leaves of dock. Salt butter came in tubs and pots and had to be washed.', tell: ['The Thames-side villages sent it in by boat each morning.', 'In summer it was a sauce. Everything boiled was served in it.'], from: ['butter'],
  },
  // fruit and roots
  apples: {
    type: 'Food', base: 'apples', name: (q) => ({ red: 'Queenings, a red apple', crimson: 'Queenings, a red apple', tawny: 'Red streaked apples', russet: 'Russetings', yellow: 'Pippins', green: 'Costards', 'sad green': 'Costards', 'straw-coloured': 'Pippins' })[q.dye[0]] || 'Apples from Kent', note: 'Fresh from the October harvest. Henry VIII’s fruiterer planted a great orchard of French grafts at Teynham in Kent, and most good English apples came from there.',
    tell: ['Costards were the big ribbed kind, and gave their name to costermongers, and to heads.', 'They were eaten at the play, and thrown.', 'Physicians thought them cold and windy, and better baked.'], from: ['apples'],
  },
  pears: {
    type: 'Food', base: 'pears', name: (q) => ['Wardens', 'Poppering pears', 'Katherine pears'][floor(q.r(3) * 3)], note: 'Wardens were hard keeping pears that had to be cooked. They were baked in pies coloured with saffron.', tell: ['The poppering pear was from Poperinge in Flanders. Its shape was a standing joke.', 'They were laid on straw in a loft and looked over each week for rot.'], from: ['apples'], want: () => /peare/,
  },
  walnuts: { type: 'Food', base: 'fruit', name: () => 'Walnuts', note: 'Gathered in September and October. They were eaten after dinner with salt.', tell: ['The green husks stained the fingers brown, and gipsies were said to use them for that.', 'Oil pressed from them was used by painters.'], from: ['apples'] },
  medlars: { type: 'Food', base: 'fruit', name: () => 'Medlars', note: 'A small brown fruit with an open end. It could not be eaten until it had gone soft and seemed to be rotten.', tell: ['They were laid in straw for some weeks to ripen, which was called bletting.', 'It had a ruder name, from the look of it, and was a gift to comic writers.'], from: ['apples'] },
  onions: { type: 'Food', base: 'onions', name: () => 'A rope of onions', note: 'Plaited by the dried tops, and hung to keep through the winter.', tell: ['St Omer in Flanders sent them over by the shipload.', 'A player who could not weep used one in a napkin.'], from: ['onions'] },
  garlic: { type: 'Food', base: 'garlic', name: () => 'A rope of garlic', note: 'Called the poor man’s treacle, meaning his remedy. It was eaten against the plague, and carried.', tell: ['The smell of it was held to mark a common man, and plays make jokes about it.'], from: ['onions'] },
  herbs: { type: 'Food', base: 'herbs', name: (q) => q.o.form || ['Bunches of thyme and sage', 'Bunches of rosemary', 'Bunches of parsley and savory', 'Bunches of marjoram'][floor(q.r(3) * 4)], note: 'Tied and sold by the bunch, for the pot, for strewing and for burning in a sickroom.', tell: ['The herb-wives came in before light from Lambeth and Hackney.', 'In a plague year rosemary was dear. People held it to their noses in the street.'], from: [] },
  turnips: { type: 'Food', base: 'turnips', name: () => 'Turnips', note: 'A cheap root for the pottage pot. Gerard’s Herball, four years after this, says the best small ones were grown at Hackney and sold at the Cross in Cheapside.', tell: ['They were roasted in embers, or boiled and buttered.'], from: [] },
  coleworts: { type: 'Food', base: 'coleworts', name: () => 'Cabbages', note: 'Coleworts were the loose kind. Those with a hard head were cabbages, and many of them were brought from Holland.', tell: ['They were boiled for a long time with a piece of bacon, if there was one.'], from: [] },
  sack: { type: 'Goods', base: 'sack', name: (q) => ['A sack of wheat meal', 'A sack of oatmeal', 'A sack of malt', 'A sack of rye'][floor(q.r(3) * 4)], note: 'Corn and meal were brought in by cart and pack horse, or down the river from Henley and Reading.', tell: ['It was sold by the bushel, struck level with a stick.', 'To buy it up on the road and hold it for a better price was called forestalling, and was a crime.'], from: ['meal'] },
  // pots
  jug: {
    type: 'Vessel', base: 'jug', name: (q) => (/green|blue|watchet/.test(q.dye[0]) ? 'A green-glazed jug' : /red|tawny|russet|crimson/.test(q.dye[0]) ? 'A red earthenware jug' : q.dye[0] ? 'A stoneware jug' : 'An earthen jug'),
    note: (q) => (/stone/.test(q.name) ? 'Stoneware was fired so hard that it needed no glaze but the salt thrown into the kiln. It came down the Rhine from Raeren and Cologne.' : 'English earthenware, thrown on a wheel and glazed with lead. The green has copper in it.'),
    tell: ['It holds about a quart. An alehouse was to sell by a sealed measure, and most brought out one of these.', 'Such pots were cheap, and broke. The ditches are full of them.', 'Some were given a silver lid by their owners, and cost ten times as much.'], from: ['pot'], want: (q) => (/stone/.test(q.name) ? /ston/ : /earth|pipk/),
  },
  bottle: { type: 'Vessel', base: 'jug', name: () => 'A stoneware bottle', note: 'Narrow at the neck, to be stopped with a rag or a cork.', tell: ['It came over full of Rhenish wine, and was used for years afterwards.', 'A man took one to the fields or on a journey.'], from: ['pot'], want: () => /ston|flack/ },
  chafer: { type: 'Vessel', base: 'jug', name: () => 'A chafing dish', note: 'It holds a few hot coals. A plate set on the knobs round the rim keeps warm at the table.', tell: ['The holes are to let the coals breathe.', 'Cooks used one for sauces that would spoil on the great fire.'], from: ['pot'], want: () => /earth|pipk/ },
  pipkin: { type: 'Vessel', base: 'jug', name: () => 'A pipkin', note: 'A small cooking pot on three feet, with a handle. It stood in the embers at the edge of the fire.', tell: ['It was used to warm milk, melt butter or boil an egg.', 'The bottom is black inside a week.'], from: ['pot'], want: () => /pipk|earth/ },
  dishes: { type: 'Vessel', base: 'bowl', name: (q) => (q.n > 1 ? 'A stack of dishes' : 'An earthen dish'), note: dish, tell: ['Most tables were laid with wood. Better ones had pewter.', 'Two people often ate from one dish.'], from: ['pot', 'pewter'], want: () => /earth|dysh/ },
  porringers: { type: 'Vessel', base: 'bowl', name: () => 'Porringers', note: 'A small bowl with a handle, for broth and pottage.', tell: ['Pottage was most people’s dinner on most days: oats or peas with whatever there was.'], from: ['pot', 'pewter'], want: () => /earth|ston/ },
  bowl: { type: 'Vessel', base: 'bowl', name: () => 'A bowl', note: 'Turned from ash or sycamore, or thrown in clay. Most people ate from wood.', tell: ['It is wiped with bread and put back on the shelf.'], from: ['pot', 'pewter'], want: () => /dysh|earth/ },
  cup: { type: 'Vessel', base: 'cup', name: (q) => (q.o.form === 'pewter' ? 'A pewter cup' : q.dye[0] ? 'An earthen cup' : 'A cup'), note: (q) => (q.o.form === 'pewter' ? 'Pewter is tin with a little lead or copper in it. It was the poor man’s silver, and the pewterers’ hall kept a strict watch on what went into it.' : 'Wood, horn, earthenware or pewter, according to the house. Glasses were for the rich.'), tell: ['A cup went round the table. You wiped your mouth before you drank and the rim after.'], from: ['pewter', 'pot'] },
  tankard: { type: 'Vessel', base: 'tankard', name: () => 'A water tankard', note: 'A tall tub of staves, holding about three gallons. Water-bearers filled them at the conduits and carried them on the shoulder.', tell: ['The water-bearers had a brotherhood of their own, with rules about who went first at the conduit.'], from: [] },
  // the goldsmith
  goblet: { type: 'Plate', base: 'plate', name: (q) => (/yellow|tawny|straw/.test(q.dye[0]) ? 'A gilt standing cup' : q.dye[0] ? 'A silver standing cup' : 'A standing cup'), note: 'A cup on a tall stem, for wine and for show. It was given at christenings, to judges, and to the Queen at New Year.', tell: [assay, 'Plate was money that could be drunk from. When it was needed it was melted.', 'It was priced by the ounce, with something added for the fashion, which was the workmanship.'], from: ['cup'] },
  covered: { type: 'Plate', base: 'plate', name: () => 'A covered cup, parcel gilt', note: 'Parcel gilt means gilded in part. The gold was painted on in mercury and the mercury burnt off, which killed gilders young.', tell: [assay, 'A company’s great cup was passed round at its feasts.'], from: ['cup'], want: () => /cover|couer/ },
  salt: { type: 'Plate', base: 'plate', name: () => 'A silver salt', note: 'The salt stood before the master of the house, and people sat above it or below it.', tell: [assay, 'One took salt with the point of a clean knife, never with the fingers.'], from: ['salt'] },
  charger: { type: 'Plate', base: 'plate', name: () => 'A silver dish', note: 'A broad dish to set on a cupboard and be looked at. The steps of the cupboard showed how much its owner had.', tell: [assay, 'A basin and ewer of the same went round before dinner, for people to wash their hands.'], from: ['plate'] },
  spoon: { type: 'Plate', base: 'plate', name: () => 'A silver spoon', note: 'Everyone carried a knife, but a silver spoon was something to be left in a will.', tell: ['Godparents gave spoons with an apostle at the end, a dozen if they were rich.', 'Forks were for sweetmeats. To eat meat with one was an Italian affectation.', assay], from: ['spoon'] },
  rings: { type: 'Plate', base: 'plate', name: () => 'Rings on a roll', note: 'Gold, plain or with a stone. Many had a line of verse, called a posy, cut on the inside.', tell: ['Signet rings were for sealing letters. The device was cut in reverse.', 'People left money in their wills for rings to be made, and worn in memory of them.'], from: ['ring'] },
  chain: { type: 'Plate', base: 'plate', name: () => 'A chain', note: 'A gentleman wore his about his neck, several times round, and could pay with it, link by link.', tell: ['Stewards of great houses wore one as a mark of office.', 'Goldsmiths complained of gilt copper sold as gold.'], from: ['chain'] },
  // the stationer and the scrivener
  sheets: { type: 'Print', base: 'paper', name: () => 'A book in sheets', note: 'New books were sold unbound, as a pile of folded sheets. The buyer chose the binding, and paid for it separately.', tell: ['A halfpenny a sheet was about the going rate.', 'Unsold sheets went to the grocer, the pastry-cook and the privy.'], from: ['book', 'paper'], want: () => /vnb|unb/ },
  paper: { type: 'Writing', base: 'paper', name: () => 'Paper by the quire', note: 'Twenty-four or twenty-five sheets make a quire and twenty quires a ream. It was made from linen rags, nearly all of it in France.', tell: ['In 1589 John Spilman, the Queen’s jeweller, got a patent for a white-paper mill at Dartford, with the sole right to gather rags.', 'Hold a sheet to the light and the maker’s mark shows: a pot, a hand, a bunch of grapes.', 'A play took a dozen sheets or so to write out.'], from: ['paper'] },
  ballad: { type: 'Print', base: 'ballad', name: () => 'A broadside ballad', note: 'Verses printed on one side of a sheet, under a woodcut that had done for others. The seller sang it to a tune that everyone knew.', tell: ['A penny would buy one, or a halfpenny. They were pasted up on alehouse walls.', 'Hangings, monsters, floods and unkind lovers were the usual matter.', 'Each was meant to be entered at Stationers’ Hall, for fourpence.'], from: ['ballad'] },
  quill: { type: 'Writing', base: 'quill', name: () => 'Goose quills', note: 'From the wing, the first five feathers being the best. They were hardened in hot sand, and most of the feather stripped off.', tell: ['A feather from the left wing curves away from the eye of a right-handed man.', 'It wants mending with a penknife every page or two. A scrivener got through several in a day.'], from: ['quills'] },
  ink: { type: 'Writing', base: 'ink', name: () => 'An inkhorn', note: 'Oak galls, copperas and gum arabic, steeped in wine or rainwater. It goes on pale and darkens as it dries.', tell: ['The horn was hung from the girdle with a case of pens, called a penner.', 'An inkhorn term was a word that smelt of the study.'], from: ['quills'] },
  inkpot: { type: 'Writing', base: 'ink', name: () => 'A pot of ink', note: 'Oak galls, copperas and gum arabic, steeped in wine or rainwater. It goes on pale and darkens as it dries.', tell: ['A copy-book of 1571 makes it with a quart of wine, five ounces of galls, three of copperas and two of gum.', 'Ink could be bought ready made, but most who wrote much brewed their own.'], from: ['quills'] },
  bond: { type: 'Writing', base: 'paper', name: () => 'A bond with its seal', note: 'A promise to pay, written by a scrivener and sealed by the debtor. If he missed the day he owed double.', tell: ['The first half was in Latin and began Noverint universi, know all men. Noverint became a name for the men who wrote them.', 'It was cancelled by cutting off the seal.', 'Scriveners also found lenders for borrowers, at ten in the hundred.'], from: ['paper'], want: () => /large|small|pott/ },
  desk: { type: 'Writing', base: 'paper', name: () => 'A writing slope', note: 'A box with a sloping lid. The slope keeps the pen nearly level, so that the ink runs evenly.', tell: ['The secretary hand was for English and the italic for Latin, and a good clerk had both.'], from: ['quills', 'paper'] },
  letter: { type: 'Writing', base: 'paper', name: () => 'A folded letter', note: 'There were no envelopes. A letter was folded small, tucked into itself and sealed with wax.', tell: ['It went by a carrier or a friend. The posts were for the Queen’s business.'], from: ['paper'] },
  ledger: {
    type: 'Writing', base: 'paper', name: () => 'The shop book', note: 'Most people bought on trust. What they owed was written here, and crossed through when it was paid.', tell: ['Such a book could be brought as evidence in court for a year after the debt was made.', 'When a shopkeeper died, the debts in his book were listed with his goods. They were often worth more.'], from: ['paper'], want: () => /large|small|pott/,
  },
  sleeve: {
    type: 'Work', base: 'cloth', name: (q) => `A ${q.dye[0]} sleeve, half made`, note: 'Sleeves were cut in two pieces and curved to the bend of the arm. Many were tied in with points and could be changed.', tell: ['The tailor would try it on the customer before he sewed it up.'], from: ['doublet'], want: (q) => q.dye[1],
  },
  pepper: {
    type: 'Grocery', base: 'sack', name: () => 'A sack of pepper', note: 'It came from Malabar and Sumatra, round Africa to Lisbon, or overland to Venice. English merchants still bought it from others.', tell: ['The great carrack Madre de Dios was taken last year with some hundreds of tons of it. The Queen had it sold off slowly, to keep up the price.', 'The Grocers’ Company had begun as the Pepperers.', 'It was put on almost everything, and thought good for a cold stomach.'], from: ['pepper'], want: () => /pep/,
  },
  manchets: {
    type: 'Food', base: 'bread', name: () => 'Manchets in a basket', note: 'The finest white bread, in small round loaves, from flour sifted twice through cloth.', tell: ['It was for gentlemen’s tables. Physicians said it was easy on the stomach.', 'A woman might carry them round to houses in a basket such as this, and keep one for every twelve that she sold.'], from: ['bread'], want: () => /whe?at/,
  },
  sand: {
    type: 'Writing', base: 'ink', name: () => 'A pounce pot', note: 'It holds powdered cuttlebone or gum sandarac. Rubbed into the paper, it keeps the ink from spreading.', tell: ['Fine sand was shaken over a wet page to dry it.'], from: ['quills'],
  },
  penknife: { type: 'Tool', base: 'knives', name: () => 'A penknife', note: 'For cutting the point of a quill, and for scraping out mistakes.', tell: ['A writer held it in the left hand to keep the paper flat.'], from: ['knives'] },
  jewels: {
    type: 'Plate', base: 'plate', name: () => 'Stones and a string of pearls', note: 'Loose stones waiting to be set. Rubies and emeralds came overland from the East, or in Spanish ships from the Indies.', tell: ['Many red stones sold as rubies were spinels or garnets, and some were glass.', 'Pearls came from the Gulf, the Caribbean and Scotland. The Queen wore them by the hundred, and some of hers were false.'], from: ['ring', 'chain'],
  },
  hide: { type: 'Goods', base: 'shoes', name: () => 'A dressed hide', note: 'Tanned for a year or more in pits of oak bark and water, then worked with tallow by a currier until it was supple.', tell: ['By statute leather had to be searched and sealed before it was sold.', 'The tanners were at Bermondsey, on the far side of the river, because of the smell.'], from: ['shoes', 'boots'] },
  last: { type: 'Tool', base: 'shoes', name: () => 'A shoemaker’s last', note: 'A wooden foot that the shoe is built round. Both shoes of a pair were made on the same one, and took the shape of the feet as they were worn.', tell: ['A shoemaker’s tools were called Saint Hugh’s bones.'], from: ['shoes'] },
  sheathed: { type: 'Goods', base: 'knives', name: () => 'A knife in its sheath', note: 'The sheath is leather, and hangs at the girdle. Women wore a pair of knives in one, often as a wedding gift.', tell: ['Everyone cut up their own meat, so everyone carried one.'], from: ['knives'] },
  smoked: { type: 'Food', base: 'fish', name: () => 'Red herring', note: 'Herring salted and hung in smoke for some weeks, until it is dark and hard and will keep for months.', tell: ['Yarmouth lived by them. Six years after this Thomas Nashe wrote a whole book in their praise.', 'They were cheap, and salt enough to make a man buy drink.'], from: ['fish'], want: () => /her+[iy]ng/ },
  skate: { type: 'Food', base: 'fish', name: () => 'A skate', note: 'A flat fish with wings, which are the part that is eaten.', tell: ['Skate was thought better for being kept a day or two.'], from: ['fish'] },
  baysalt: { type: 'Goods', base: 'sack', name: (q) => `A ${q.o.form || 'sack'} of bay salt`, note: 'Grey salt dried by the sun on the coast of France, south of the Loire. The coarse grains were best for curing.', tell: ['White salt was boiled from brine at Droitwich and Nantwich, and was for the table.', 'Everyone needed it in October, to put down beef and pork for the winter.'], from: [] },
  bushel: { type: 'Tool', base: 'sack', name: () => 'A bushel of corn', note: 'A round wooden measure. The stick across it is a strickle, drawn over the top to strike the corn level.', tell: ['The measure was sealed by the City’s officers. A man who used a false one stood in the pillory.'], from: ['meal'] },
  chopping: { type: 'Tool', base: 'mutton', name: () => 'A butcher’s block', note: 'A section of elm on three legs. Elm has a twisted grain and does not split under the cleaver.', tell: ['It is scraped down at the end of the day and strewn with salt.'], from: ['meat'] },
  bacon: { type: 'Food', base: 'mutton', name: () => 'A flitch of bacon', note: 'The side of a pig, salted for some weeks and hung in the chimney.', tell: ['It was the meat that most country families ate, when they ate any.'], from: ['meat'], want: () => /bac/ },
  fowl: { type: 'Food', base: '', name: (q) => ['A capon', 'A hen', 'A pullet'][floor(q.r(3) * 3)], note: 'Brought in alive from Hertfordshire and Essex, or killed the day before and carried in a pannier.', tell: ['A capon was a cock gelded and fattened. Tenants gave one to the landlord at Christmas.', 'The City set the price of poultry, and the poulterers were always asking for more.'], from: ['poultry'] },
  goose: { type: 'Food', base: '', name: () => 'A stubble goose', note: 'Geese were turned out on the stubble after harvest and were fattest at Michaelmas, at the end of September.', tell: ['The feathers went to fletchers, scriveners and bed-makers.'], from: ['poultry'] },
  roastgoose: { type: 'Food', base: 'mutton', name: () => 'A goose on the spit', note: 'Roasted over coals in an iron brazier and sold by the piece.', tell: ['The fat was caught and kept. It was good for boots and for chests.'], from: ['poultry'] },
  eggs: { type: 'Food', base: 'butter', name: () => 'A basket of eggs', note: 'Bedded in straw, from hens that ran in yards. They were scarce in winter, when hens stop laying.', tell: ['They were sold so many for a groat. The number changed with the season and the price did not.'], from: [] },
  coop: { type: 'Food', base: '', name: () => 'A coop of live hens', note: 'They keep longest alive. The buyer blew up the feathers to see how fat they were.', tell: ['They were carried in overnight on packhorses.'], from: ['poultry'] },
  buttertub: { type: 'Food', base: 'butter', name: () => 'A tub of salt butter', note: 'It was washed before it was eaten. Suffolk and Essex sent it up by sea in firkins of fifty-six pounds.', tell: ['Suffolk butter was praised, and Suffolk cheese was not. The cream could go into only one of them.'], from: ['butter'], want: () => /f[iea]rk|salt/ },
  keg: { type: 'Vessel', base: 'firkin', name: () => 'A keg', note: 'Staves held by hoops, with no nail or glue in it. A half-barrel was a kilderkin and a quarter a firkin.', tell: ['Coopers burnt a mark on each cask, and answered for its size.'], from: ['barrel'] },
  fleece: { type: 'Goods', base: '', name: () => 'A rolled fleece', note: 'The wool of one sheep, shorn in June and wound up with the clean side out.', tell: ['Wool from the Welsh border was the finest, and that of Lincolnshire the longest.', 'The clothier had it sorted by hand. One fleece holds several sorts.'], from: ['yarn'] },
  woolpack: { type: 'Goods', base: '', name: () => 'A woolpack', note: 'Two hundred and forty pounds of wool, trodden down in canvas and sewn up. It was a load for one horse.', tell: ['Wool had been the wealth of England for four hundred years. The Lord Chancellor sat on a sack of it.'], from: ['yarn'] },
  roots: { type: 'Food', base: 'herbs', name: () => 'A basket of roots and greens', note: 'Carrots, turnips, beet and coleworts. Strangers from the Low Countries had shown the English how to grow better ones.', tell: ['They were pottage for the poor. The rich had begun to eat them as salads.'], from: [] },
  oranges: { type: 'Food', base: 'fruit', name: () => 'Oranges', note: 'Seville oranges, which are sour. The juice was squeezed on meat and fish, and the peel candied.', tell: ['Women sold them at the playhouses.', 'One stuck with cloves was held to the nose against bad air.'], from: [] },
  onionsack: { type: 'Food', base: 'onions', name: (q) => `A ${q.o.form || 'sack'} of onions`, note: 'They came by boat from Flanders as well as from Kent, and kept through the winter.', tell: ['Many poor people ate one raw, with bread.'], from: ['onions'] },
  pewterpot: { type: 'Vessel', base: 'cup', name: () => 'A pewter pot', note: 'For ale, with a lid or without. It was to hold a full quart or a full pint, under a seal.', tell: ['Pots were stolen so often that many were marked with the name of the house.'], from: ['pewter'] },
  // iron, arrows
  knife: { type: 'Goods', base: 'knives', name: () => 'A table knife', note: 'People brought their own knife to table, in a sheath at the girdle.', tell: ['Each London cutler struck his own mark on the blade, and it was registered with his company.', 'Sheffield whittles were cheaper, and were sold at fairs.', 'Steel was laid along the edge, and the rest was iron.'], from: ['knives'] },
  kettle: { type: 'Goods', base: 'ironware', name: () => 'A pot on three legs', note: 'Cast in one piece, to stand in the fire or hang over it. Iron ones were cast in the Weald. The older sort were brass.', tell: ['A whole dinner could be boiled in it at once, the pudding in a cloth.', 'It was among the most valuable things in many kitchens, and was left by will.'], from: ['kettle'] },
  horseshoe: { type: 'Goods', base: 'ironware', name: () => 'A horseshoe', note: 'Forged hot and nailed on cold, or nearly. Smiths made them up by the dozen, to be fitted later.', tell: ['It lasted about six weeks on the roads.', 'One nailed over a door kept out witches.'], from: ['ironware'], want: () => /shoe/ },
  nails: { type: 'Goods', base: 'ironware', name: () => 'A box of nails', note: 'Made one at a time from rod, by families in Staffordshire and Worcestershire. The size was named for its price: a tenpenny nail was tenpence the hundred.', tell: ['A carpenter bought them by the hundred, and counted them.'], from: ['ironware'], want: () => /na[iy]?l/ },
  arrows: { type: 'Goods', base: 'arrows', name: () => 'A sheaf of arrows', note: 'Twenty-four to the sheaf. The shaft is ash or birch, the feathers grey goose, glued and bound with thread.', tell: ['By law every man under sixty was to have a bow. The captains now wanted muskets.', 'Two of the three feathers are of one colour. The odd one stands away from the bow.', 'Stow remembered Grub Street full of bowyers and fletchers. Now it was bowling alleys and dicing houses.'], from: ['arrows'], want: () => /arro/ },
  bow: { type: 'Goods', base: 'arrows', name: () => 'Bow staves', note: 'Yew was the best wood, and came from the Alps by way of Venice and the Rhine. English bows were often of elm, ash or witch hazel.', tell: ['The back of the bow is sapwood, which stretches, and the belly heartwood, which does not like to be squeezed.', 'Bowyers were ordered to make four of cheap wood for every one of yew.'], from: ['arrows'], want: () => /bow/ },
  canvas: { type: 'Cloth', base: 'cloth', name: () => 'A roll of canvas', note: 'Hemp cloth, for quivers, cases and sacks.', tell: ['It was sold by the ell and came from Normandy and Brittany.'], from: ['linen'], want: () => /canv/ },
}
// Entries of the catalogue that are made into one of these as they are
// marked, wherever they lie.
export const wareOf = {
  bread: 'loaf', cheese: 'cheese', butter: 'butter', apples: 'apples', pears: 'pears', turnips: 'turnips', coleworts: 'coleworts',
  onions: 'onions', garlic: 'garlic', herbs: 'herbs', jug: 'jug', bowl: 'bowl', cup: 'cup', tankard: 'tankard',
  candle: 'candle', paper: 'paper', quill: 'quill', ink: 'ink', ballad: 'ballad', loom: 'loom', plate: 'goblet', cloth: 'piece', silk: 'hung',
  gloves: 'gloves', shoes: 'shoes', knives: 'knife', ironware: 'kettle', mutton: 'joint', pie: 'pie', arrows: 'arrows',
}

// ---- money

// Pence as they would be written: 1s. 8d.
export function money(p) {
  if (p < 0.6) return 'a farthing'
  if (p < 3) {
    const whole = floor(p + 0.12), rest = ['', '¼', '½', '¾'][floor((p + 0.125 - whole) * 4) & 3]
    return (whole || '') + rest + 'd.'
  }
  p = p < 24 ? round(p) : p < 120 ? 2 * round(p / 2) : p < 360 ? 6 * round(p / 6) : 12 * round(p / 12)
  const l = floor(p / 240), s = floor((p % 240) / 12), d = p % 12
  return [l && l + 'l.', s && s + 's.', d && d + 'd.'].filter(Boolean).join(' ')
}

let catalogue = {}
// The catalogue gives itself to this, so that neither needs the other first.
export const lend = (all) => (catalogue = all)

export class Ware {
  constructor(ware, seed, o = {}) {
    this.ware = ware
    this.seed = seed
    this.o = o
  }
  get def() {
    return kinds[this.ware]
  }
  // What is known of this one, worked out the first time it is asked for.
  get q() {
    if (this.known) return this.known
    const { seed, o, def } = this
    let sorted = false
    const r = (i) => ((sorted ||= i === 3), part(abs(sin(seed * 12.9898 + i * 78.233) * 43758.5453)))
    const q = (this.known = { o, n: o.n || 1, r, dye: dyeOf(o.color) })
    q.name = capital(def.name(q).replace(/ {2,}/g, ' ').trim())
    // Which sort it is was chosen by its place, and not by how it is drawn.
    q.sorted = sorted
    return q
  }
  say(what, or = '') {
    const v = this.def[what]
    return (typeof v === 'function' ? v(this.q) : v) ?? or
  }
  get kind() {
    return this.def.type
  }
  get name() {
    return this.q.name
  }
  get note() {
    return this.say('note')
  }
  // The catalogue's own entry, for what Will might think of it.
  get base() {
    return catalogue[this.def.base] || null
  }
  // Everything the close look says.
  get story() {
    if (this.told) return this.told
    const { q } = this, tell = this.say('tell', []), one = tell.length > 1 ? tell[floor(q.r(7) * tell.length)] : tell[0]
    const lists = this.say('from', []), want = this.def.want?.(q)
    const all = lists.flatMap((k) => records[k] || [])
    // One that names the stuff and the colour, or the stuff. For want of the
    // colour another colour will do, but not another thing.
    const like = want ? all.filter((e) => want.test(e[0].toLowerCase())) : all, near = want === q.dye[1]
    const dyed = like.filter((e) => q.dye[1].test(e[0].toLowerCase()))
    const from = q.set && dyed.length ? dyed : like.length ? like : near ? all : []
    const e = from[floor(q.r(11) * from.length)]
    let entry = null, price = ''
    if (e) {
      const [said, plain, who, place, year, what, source, page, rate] = e
      entry = { said, plain: capital(plain) + (/[.?!]$/.test(plain) ? '' : '.'), who, place, year, what, source: sources[source][0] + (page ? ', ' + page : ''), link: sources[source][1], near: near && !like.length }
      if (rate) price = `About ${money(rate[0] * (0.95 + 0.3 * q.r(13)))} ${rate[1]}`
    }
    const guessed = [q.set ? 'that it is ' + q.stuff : q.sorted && 'which sort it is', price && 'the price'].filter(Boolean)
    const guess = guessed.length ? `Guessed, from what such shops had: ${guessed.join(', and ')}.` : ''
    return (this.told = { guess, text: [this.note, one || tell.find(Boolean)].filter(Boolean), entry, price })
  }
}
