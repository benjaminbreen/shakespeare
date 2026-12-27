// The books. The one he looks at is taken up and opened: its title page
// first, and then the leaves go over to the place that the words are about.
// What can be read there is what the book says, in its own spelling, and
// none of them has a picture that it did not have.
import * as T from 'three'
import { finish as F } from '../../things/surfaces.js'
import { sheet } from '../../players/sculpt.js'
import { made } from './props.js'
import { sheetOf, leafOf, type, words, rule, ink } from './paper.js'
import { ease } from './act.js'
import verses from './ballads.js'

const { sin, cos, PI, max, min, exp, atan2 } = Math
// The leaf, wide and high, in metres.
const folio = [0.2, 0.3], quarto = [0.142, 0.19], octavo = [0.1, 0.148]
// The long s, everywhere but at the end of a word.
const long = (t) => t.replace(/s(?=[a-z])/g, 'ſ')

// Set `text` in a column `w` wide, with a dropped capital, spaced out to
// fill the line. Returns where the next line would go. With `dry` it is only
// measured.
function set(c, text, x, y, w, size, { drop = 3, verse = false, lead = 1.24, italic = false, dry = false } = {}) {
  c.textAlign = 'left'
  c.fillStyle = ink
  const face = `${italic ? 'italic ' : ''}${size}px Fell, Georgia, serif`
  c.font = face
  const big = size * lead * drop
  let inset = 0
  if (drop) {
    c.font = `${big * 1.12}px Fell, Georgia, serif`
    const first = text[0]
    inset = c.measureText(first).width + size * 0.3
    c.strokeStyle = ink
    c.lineWidth = max(1.5, size * 0.05)
    if (!dry) c.fillText(first, x + size * 0.06, y + big - size * lead * 0.98)
    c.font = face
    text = text[1].toUpperCase() + text.slice(2)
  }
  const lines = verse ? text.split(' / ') : []
  if (!verse) {
    let line = ''
    for (const word of text.split(' ')) {
      const room = w - (lines.length < drop ? inset : 0)
      if (line && c.measureText(long(line + ' ' + word)).width > room) {
        lines.push(line)
        line = word
      } else line += (line ? ' ' : '') + word
    }
    lines.push(line)
  }
  if (!dry) lines.forEach((line, i) => {
    const from = i < drop ? inset : 0, base = y + i * size * lead
    if (verse || i === lines.length - 1) return c.fillText(long(line), x + from, base)
    const parts = long(line).split(' '), wide = parts.reduce((n, p) => n + c.measureText(p).width, 0)
    // A line with one long word too few is left short.
    const gap = min(size * 0.72, (w - from - wide) / max(1, parts.length - 1))
    let at = x + from
    for (const p of parts) {
      c.fillText(p, at, base)
      at += c.measureText(p).width + gap
    }
  })
  return y + lines.length * size * lead
}
// A band of printer's flowers across the head of a page.
function flowers(c, x, y, w, h) {
  const n = Math.round(w / h / 1.1)
  c.strokeStyle = c.fillStyle = ink
  c.lineWidth = h * 0.07
  for (let i = 0; i < n; i++) {
    const a = x + ((i + 0.5) * w) / n, r = h * 0.42
    c.beginPath()
    for (let k = 0; k <= 48; k++) {
      const t = (k / 48) * PI * 2, q = r * (0.55 + 0.45 * cos(4 * t))
      c[k ? 'lineTo' : 'moveTo'](a + q * cos(t), y + h / 2 + q * sin(t))
    }
    c.fill()
    c.beginPath()
    c.arc(a, y + h / 2, r * 1.12, i % 2 ? 0 : PI, i % 2 ? PI : 2 * PI)
    c.stroke()
  }
  rule(c, x, y - h * 0.16, w, h * 0.05)
  rule(c, x, y + h * 1.1, w, h * 0.05)
}

// A page of a book. `b` is its entry below.
const title = (b) => (c, W, H, r) => {
  const mid = W / 2
  let y = b.border ? H * 0.1 : H * 0.115
  if (b.border) {
    c.strokeStyle = ink
    c.lineWidth = W * 0.005
    c.strokeRect(W * 0.08, H * 0.055, W * 0.84, H * 0.89)
    c.lineWidth = W * 0.0025
    c.strokeRect(W * 0.1, H * 0.069, W * 0.8, H * 0.862)
  } else flowers(c, W * 0.17, H * 0.062, W * 0.66, H * 0.035)
  for (const [text, size, style = ''] of b.title) {
    let s = size * W
    c.font = `${style} ${s}px Fell, Georgia, serif`
    s *= min(1, (W * 0.76) / c.measureText(long(text)).width)
    y += s * 0.98
    words(c, long(text), mid, y, s, { style })
    y += s * 0.3
  }
  // The printer's mark, and where it is sold.
  const foot = H * 0.9 - b.imprint.length * H * 0.032, room = foot - y - H * 0.03
  if (room > H * 0.12) {
    const s = min(room * 0.86, H * 0.2), top = y + (room - s) / 2 - H * 0.01
    c.strokeStyle = c.fillStyle = ink
    c.lineWidth = W * 0.004
    c.beginPath()
    c.ellipse(mid, top + s / 2, s * 0.42, s * 0.5, 0, 0, 7)
    c.stroke()
    c.beginPath()
    c.ellipse(mid, top + s / 2, s * 0.35, s * 0.43, 0, 0, 7)
    c.stroke()
    for (let i = 0; i < 9; i++) {
      c.beginPath()
      c.moveTo(mid, top + s * 0.78)
      c.quadraticCurveTo(mid + (i - 4) * s * 0.03, top + s * 0.5, mid + (i - 4) * s * 0.062, top + s * (0.2 + 0.012 * (i - 4) ** 2))
      c.stroke()
      c.beginPath()
      c.ellipse(mid + (i - 4) * s * 0.062, top + s * (0.2 + 0.012 * (i - 4) ** 2), s * 0.022, s * 0.04, (i - 4) * 0.2, 0, 7)
      c.fill()
    }
    c.fillRect(mid - s * 0.11, top + s * 0.77, s * 0.22, s * 0.05)
  }
  b.imprint.forEach((text, i) => words(c, long(text), mid, foot + (i + 1) * H * 0.032, min(H * 0.026, (W * 0.78) / (text.length * 0.42)), { style: i ? '' : 'italic' }))
}
const passage = (b) => (c, W, H, r) => {
  // The outer margin is wide enough for a note.
  const noted = !!b.note, right = b.side !== 'left'
  const x = W * (noted && !right ? 0.27 : 0.11), w = W * (noted ? 0.62 : 0.78)
  words(c, long(b.head), x + w / 2, H * 0.066, W * 0.041, { style: 'italic' })
  rule(c, x, H * 0.078, w, W * 0.002)
  let y = H * 0.125
  if (b.cut) {
    b.cut(c, x, H * 0.095, w, w * 0.62, r)
    y = H * 0.095 + w * 0.62 + H * 0.055
  }
  // In as large a type as will bring the passage to the foot of the page.
  let size = W * 0.09
  const how = { verse: b.verse, drop: b.verse ? 0 : 3, lead: b.lead }
  if (b.verse) {
    c.font = '100px Fell, Georgia, serif'
    size = min(size, (w * 100) / max(...b.text.split(' / ').map((l) => c.measureText(long(l)).width)))
  }
  while (size > W * 0.03 && set(c, b.text, x, y + size * 0.3, w, size, { ...how, dry: true }) > H * 0.915) size *= 0.975
  y = set(c, b.text, x, y + size * 0.3, w, size, how)
  // The first word of the next page, for the binder.
  if (b.next) words(c, long(b.next), x + w, max(y, H * 0.88) + size * 0.1, size, { align: 'right' })
  if (noted) {
    const n = W * 0.031, nx = right ? W * 0.765 : W * 0.075
    set(c, b.note, nx, H * 0.15, W * 0.175, n, { drop: 0, italic: true, lead: 1.2 })
  }
}
// The page that faces it, of which only the ends of the lines are seen.
const beside = (b) => {
  const parts = b.text.split(b.verse ? ' / ' : ' '), n = parts.length >> 1
  return passage({ ...b, cut: null, note: null, next: null, text: [...parts.slice(n), ...parts.slice(0, n)].join(b.verse ? ' / ' : ' ') })
}
// One that goes by as the leaves are turned.
const plain = (b, n) => (c, W, H, r) => {
  words(c, long(b.head), W / 2, H * 0.066, W * 0.041, { style: 'italic' })
  rule(c, W * 0.11, H * 0.078, W * 0.78, W * 0.002)
  const size = W * 0.05
  type(c, r, W * 0.11, H * 0.125, W * 0.78, Math.floor((H * 0.8) / (size * 1.24)), size * 0.87, { verse: b.verse })
  words(c, String(n), W * 0.86, H * 0.066, W * 0.036)
}

// The sea off North Berwick, with a ship going down and the women about it,
// each in her sieve. The pamphlet has a woodcut of it.
function sieves(c, x, y, w, h, r) {
  const at = (u, v) => [x + u * w, y + v * h]
  const line = (points, wide = 0.006, close = false, fill = null) => {
    c.beginPath()
    points.forEach(([u, v, a, b], i) => (i === 0 ? c.moveTo(...at(u, v)) : a === undefined ? c.lineTo(...at(u, v)) : c.quadraticCurveTo(...at(a, b), ...at(u, v))))
    if (close) c.closePath()
    if (fill) (c.fillStyle = fill), c.fill()
    c.lineWidth = wide * w
    c.stroke()
  }
  const pale = '#efe3c4'
  c.save()
  c.beginPath()
  c.rect(x, y, w, h)
  c.clip()
  c.strokeStyle = ink
  c.lineCap = c.lineJoin = 'round'
  // A black sky with wind in it.
  for (let i = 0; i < 13; i++) line([[-0.02, 0.02 + i * 0.034], [0.3 + 0.3 * r(), 0.03 + i * 0.034, 0.12, 0.01 + i * 0.034 + 0.03 * r()]], 0.0035)
  for (let i = 0; i < 13; i++) line([[0.62 + 0.2 * r(), 0.02 + i * 0.03], [1.02, 0.03 + i * 0.03, 0.85, 0.05 + i * 0.03]], 0.0035)
  // The ship, over on her side.
  line([[0.1, 0.42], [0.42, 0.62, 0.22, 0.62], [0.47, 0.44, 0.46, 0.55], [0.4, 0.49], [0.17, 0.42]], 0.007, true, pale)
  for (let i = 0; i < 4; i++) line([[0.16 + i * 0.02, 0.45 + i * 0.035], [0.44 - i * 0.01, 0.5 + i * 0.03, 0.3, 0.52 + i * 0.03]], 0.003)
  line([[0.24, 0.47], [0.33, 0.1]], 0.009)
  line([[0.36, 0.49], [0.43, 0.2]], 0.007)
  line([[0.24, 0.19], [0.42, 0.25], [0.36, 0.38, 0.42, 0.34], [0.21, 0.32, 0.29, 0.37]], 0.005, true, pale)
  for (let i = 0; i < 6; i++) line([[0.25 + i * 0.027, 0.2 + i * 0.01], [0.225 + i * 0.027, 0.325 + i * 0.008, 0.26 + i * 0.027, 0.27]], 0.0025)
  // Waves, row behind row, and a sieve in each trough.
  const wave = (v, step, off) => {
    c.beginPath()
    for (let u = -0.05 + off; u < 1.05; u += step) {
      c.moveTo(...at(u, v))
      c.quadraticCurveTo(...at(u + step * 0.45, v - 0.085), ...at(u + step * 0.78, v - 0.045))
      c.quadraticCurveTo(...at(u + step * 0.7, v - 0.012), ...at(u + step, v))
    }
    c.lineWidth = 0.0055 * w
    c.stroke()
    for (let u = -0.05 + off; u < 1.05; u += step) for (let k = 1; k < 4; k++) line([[u + step * 0.12 * k, v + 0.004], [u + step * (0.4 + 0.1 * k), v - 0.045 + k * 0.006, u + step * 0.3, v - 0.05 + k * 0.012]], 0.0025)
  }
  const woman = (u, v, s, d) => {
    const p = (a, b) => [u + d * a * s, v + b * s]
    line([p(-0.075, -0.1), p(0.075, -0.1), [...p(0, 0.02), ...p(0.07, 0.02)], [...p(-0.075, -0.1), ...p(-0.07, 0.02)]], 0.005, true, pale)
    for (let i = -3; i < 4; i++) line([p(i * 0.022, -0.098), p(i * 0.014, 0)], 0.002)
    for (let i = 0; i < 3; i++) line([p(-0.07 + i * 0.008, -0.075 + i * 0.026), p(0.07 - i * 0.008, -0.075 + i * 0.026)], 0.002)
    // Gown, arms and cap, and one with a flagon.
    line([p(-0.045, -0.1), [...p(-0.022, -0.225), ...p(-0.045, -0.17)], p(0.022, -0.225), [...p(0.048, -0.1), ...p(0.045, -0.17)]], 0.005, true, ink)
    line([p(0.018, -0.21), p(0.075, -0.235), p(0.1, -0.3)], 0.011)
    line([p(-0.018, -0.21), p(-0.06, -0.16)], 0.011)
    c.beginPath()
    c.ellipse(...at(...p(0, -0.262)), 0.021 * s * w, 0.03 * s * w * 0.8, 0, 0, 7)
    c.fillStyle = pale
    c.fill()
    c.lineWidth = 0.004 * w
    c.stroke()
    line([p(-0.03, -0.262), [...p(0, -0.335), ...p(-0.032, -0.325)], [...p(0.022, -0.29), ...p(0.028, -0.325)], [...p(-0.03, -0.262), ...p(-0.005, -0.285)]], 0.004, true, ink)
    if (d > 0) line([p(0.083, -0.3), p(0.117, -0.3), p(0.122, -0.36), p(0.108, -0.385), p(0.092, -0.385), p(0.078, -0.36)], 0.004, true, pale)
  }
  wave(0.64, 0.13, 0)
  woman(0.62, 0.7, 0.82, 1)
  woman(0.87, 0.68, 0.76, -1)
  wave(0.76, 0.15, 0.05)
  woman(0.2, 0.86, 1, 1)
  woman(0.46, 0.84, 0.94, -1)
  woman(0.76, 0.88, 1.04, 1)
  wave(0.9, 0.17, 0.02)
  wave(1.0, 0.19, 0.07)
  c.restore()
  c.strokeStyle = ink
  c.lineWidth = w * 0.008
  c.strokeRect(x, y, w, h)
}

const calf = 0x6b4226, vellum = 0xd9c79a, blue = 0x43505c
// Each book: its size, what binds it, its title page, the head of the page
// he turns to, and the passage as it was printed.
const library = {
  romeus: {
    leaf: octavo, thick: 0.013, skin: vellum, verse: true, lead: 1.5,
    title: [['The Tragicall hi-', 0.105], ['storie of Romeus', 0.09], ['and Iuliet:', 0.075], ['Contayning in it a rare example of', 0.046], ['true constancie: with the subtill coun-', 0.043], ['sels and practises of an old Fryer,', 0.044], ['and their ill euent.', 0.044]],
    imprint: ['At London,', 'Imprinted by R. Robinson.', '1587.'],
    head: 'The Argument.',
    text: 'Loue hath inflamed twayne by sodayn sight. / And both do graunt the thing that both desyre. / They wed in shrift by counsell of a frier. / Yong Romeus clymes fayre Iuliets bower by night. / Three monthes he doth enioy his cheefe delight. / By Tybalts rage, prouoked vnto yre, / He payeth death to Tybalt for his hyre. / A banisht man he scapes by secret flight. / New mariage is offred to his wyfe. / She drinkes a drinke that seemes to reue her breath. / They bury her, that sleping yet hath lyfe. / Her husband heares the tydinges of her death. / He drinkes his bane. And she with Romeus knyfe, / When she awakes, her selfe (alas) she sleath.',
  },
  holinshed: {
    leaf: folio, thick: 0.075, skin: calf, border: true,
    title: [['THE', 0.05], ['Third volume of Chronicles,', 0.072], ['first compiled by', 0.045], ['Raphaell Holinshed,', 0.062], ['and by him extended to the', 0.042], ['yeare 1577.', 0.042]],
    imprint: ['Now newlie recognised, augmented, and continued', 'Finished in Ianuarie 1587.'],
    head: 'The historie of Scotland.',
    note: 'The prophesie of three women supposing to be the weird sisters or feiries.',
    text: 'It fortuned as Makbeth and Banquho iournied towards Fores, where the king then laie, they went sporting by the waie togither without other companie, saue onelie themselues, passing thorough the woods and fields, when suddenlie in the middest of a laund, there met them three women in strange and wild apparell, resembling creatures of elder world, whome when they attentiuelie beheld, woondering much at the sight, the first of them spake and said; All haile Makbeth, thane of Glammis. The second of them said; Haile Makbeth thane of Cawder. But the third said; All haile Makbeth that heereafter shalt be king of Scotland.', next: 'Then',
  },
  leir: {
    leaf: folio, thick: 0.075, skin: calf, like: 'holinshed',
    head: 'The second Booke of the historie of England.',
    note: 'Leir the tenth ruler. A triall of loue.',
    text: 'Leir the sonne of Baldud was admitted ruler ouer the Britaines, in the yeare of the world 3105, at what time Ioas reigned in Iuda. This Leir was a prince of right noble demeanor, gouerning his land and subiects in great wealth. He made the towne of Caerleir now called Leicester, which standeth vpon the riuer of Sore. It is written that he had by his wife three daughters without other issue, whose names were Gonorilla, Regan, and Cordeilla, which daughters he greatly loued, but specially Cordeilla the yoongest farre aboue the two elder.',
  },
  plutarch: {
    leaf: folio, thick: 0.07, skin: calf, border: true,
    title: [['THE LIVES', 0.105], ['OF THE NOBLE GRE-', 0.07], ['CIANS AND ROMANES,', 0.066], ['COMPARED', 0.05], ['TOGETHER BY THAT GRAVE LEARNED', 0.04], ['PHILOSOPHER AND HISTORIOGRAPHER,', 0.04], ['Plutarke of Chæronea:', 0.052, 'italic']],
    imprint: ['Translated out of Greeke into French by Iames Amyot,', 'and out of French into Englishe, by Thomas North.'],
    head: 'IVLIVS CÆSAR.',
    note: 'Cæsar slaine and had 23. wounds apon him.',
    text: 'He was driuen either casually, or purposedly, by the counsell of the conspirators, against the base whereupon Pompeys image stoode, which ranne all of a goare bloude, till he was slaine. Thus it seemed, that the image tooke iust reuenge of Pompeys enemie, being throwen downe on the ground at his feete, and yelding vp his ghost there, for the number of wounds he had vpon him. For it is reported, that he had three and twenty wounds apon his body.',
  },
  ovid: {
    leaf: quarto, thick: 0.034, skin: vellum, verse: true, lead: 1.95, border: true,
    title: [['THE', 0.05], ['XV. BOOKES', 0.1], ['of P. Ouidius Naso, entytuled', 0.05], ['Metamorphosis,', 0.085], ['translated oute of Latin into', 0.045], ['English meeter, by Ar-', 0.045], ['thur Golding Gentleman.', 0.045], ['A worke very pleasaunt', 0.038, 'italic'], ['and delectable.', 0.038, 'italic']],
    imprint: ['Imprynted at London,', 'by Willyam Seres.'],
    head: 'The fourth Booke.',
    text: 'The wall that parted house from house had riuen therein a crany / Which shronke at making of the wall. This fault not markt of any / Of many hundred yeares before (what doth not loue espie?) / These louers first of all found out, and made a way whereby / To talke togither secretly, and through the same did goe / Their louing whisprings verie light and safely to and fro. / Now as at one side Pyramus and Thisbe on the tother / Stoode often drawing one of them the pleasant breath from other: / O thou enuious wall (they sayd) why letst thou louers thus? / What matter were it if that thou permitted both of vs / In armes eche other to embrace?',
  },
  rosalynde: {
    leaf: quarto, thick: 0.013, skin: blue, border: true,
    title: [['ROSALYNDE.', 0.11], ['Euphues golden Le-', 0.07], ['gacie, found after his death', 0.05], ['in his Cell at Si-', 0.05], ['lexedra.', 0.05]],
    imprint: ['Fetcht from the Canaries', 'by T. L. Gent.'],
    head: 'Euphues golden Legacie.',
    text: 'I (thou seest) am of a tall stature, and would very well become the person and apparell of a page: thou shalt be my mistresse, and I will play the man so properly, that (trust me) in what company so euer I come I will not be discouered; I will buy me a suite, and haue my rapier very handsomely at my side, and if any knaue offer wrong, your page will shew him the point of his weapon.',
  },
  scot: {
    leaf: quarto, thick: 0.05, skin: calf,
    title: [['The discouerie', 0.12], ['of witchcraft,', 0.095], ['Wherein the lewde dealing of witches', 0.042], ['and witchmongers is notablie detected,', 0.042], ['the knauerie of coniurors, the impietie', 0.042], ['of inchantors, the follie of soothsaiers...', 0.042]],
    imprint: ['By Reginald Scot Esquire.', '1584.'],
    head: 'The discouerie of Witchcraft.',
    note: 'Of Robin goodfellow.',
    text: 'In deede your grandams maides were woont to set a boll of milke before him and his cousine Robin good-fellow, for grinding of malt or mustard, and sweeping the house at midnight: and you haue also heard that he would chafe exceedingly, if the maid or good-wife of the house, hauing compassion of his nakednes, laid anie clothes for him, beesides his messe of white bread and milke, which was his standing fee.', next: 'For',
  },
  bright: {
    leaf: octavo, thick: 0.026, skin: vellum,
    title: [['A TREATISE', 0.105], ['OF MELANCHOLIE.', 0.09], ['CONTAINING THE CAVSES', 0.05], ['thereof, & reasons of the strange', 0.046], ['effects it worketh in our minds', 0.046], ['and bodies.', 0.046]],
    imprint: ['By T. Bright Doctor of Phisicke.', 'Imprinted at London. 1586.'],
    head: 'Of Melancholie.',
    text: 'Firme in opinion, and hardly remoued wher it is resolued: doubtfull before, and long in deliberation: suspicious, painefull in studie, and circumspect, giuen to fearefull and terrible dreames: in affection sad, and full of feare, hardly moued to anger, but keeping it long, and not easie to be reconciled.',
  },
  arcadia: {
    leaf: folio, thick: 0.045, skin: calf, border: true,
    title: [['THE', 0.055], ['COVNTESSE', 0.1], ['OF PEMBROKES', 0.085], ['ARCADIA.', 0.12], ['Written by Sir Philip', 0.05], ['Sidney Knight.', 0.05], ['Now since the first edition augmented and ended.', 0.036, 'italic']],
    imprint: ['LONDON', 'Printed for William Ponsonbie.', 'Anno Domini, 1593.'],
    head: 'Arcadia. Lib. 2.',
    text: 'There they perceaued an aged man, and a young, scarcely come to the age of a man, both poorely arayed, extreamely weather-beaten; the olde man blinde, the young man leading him: and yet through all those miseries, in both these seemed to appeare a kind of noblenesse, not sutable to that affliction.',
  },
  scotland: {
    leaf: quarto, thick: 0.005, skin: blue, cut: sieves,
    title: [['Newes from', 0.115], ['Scotland,', 0.115], ['Declaring the Damnable life', 0.056], ['and death of Doctor Fian, a', 0.05], ['notable Sorcerer, who was burned at', 0.042], ['Edenbrough in Ianuary last.', 0.042], ['1591.', 0.05]],
    imprint: ['Published according to the Scottish Coppie.', 'Printed for William Wright.'],
    head: 'Newes from Scotland.',
    text: 'To the number of two hundreth: and that all they together went by Sea each one in a Riddle or Ciue, and went in the same very substantially with Flaggons of wine making merrie and drinking by the waye.',
  },
  euphues: {
    leaf: quarto, thick: 0.02, skin: calf,
    title: [['EVPHVES.', 0.13], ['THE ANATOMY', 0.085], ['OF WYT.', 0.085], ['Very pleasant for all Gentle-', 0.05], ['men to reade, and most neces-', 0.05], ['sary to remember.', 0.05]],
    imprint: ['By Iohn Lylly Master of Arte.', 'Oxon.'],
    head: 'Euphues.',
    text: 'The freshest colours soonest fade, the teenest Rasor soonest tourneth his edge, the finest cloathe is soonest eaten wyth Moathes, and the Cambricke sooner stayned then the course Canuas.',
  },
  groatsworth: {
    leaf: quarto, thick: 0.007, skin: blue,
    title: [['GREENS,', 0.12], ['GROATS-VVORTH', 0.1], ['of witte, bought with a', 0.056], ['million of Repentance.', 0.056]],
    imprint: ['Written before his death and published at his', 'dyeing request.', '1592.'],
    head: 'Groats-worth of wit.',
    text: 'Yes trust them not: for there is an vpstart Crow, beautified with our feathers, that with his Tygers hart wrapt in a Players hyde, supposes he is as well able to bombast out a blanke verse as the best of you: and beeing an absolute Iohannes fac totum, is in his owne conceit the onely Shake-scene in a countrey.',
  },
  // The title page is what he looks at: there is no name on it.
  tamburlaine: {
    leaf: octavo, thick: 0.018, skin: vellum, still: true,
    title: [['Tamburlaine', 0.14], ['the Great.', 0.1], ['Who, from a Scythian Shephearde,', 0.047], ['by his rare and woonderfull Conquests,', 0.043], ['became a most puissant and migh-', 0.047], ['tye Monarque.', 0.047], ['And (for his tyranny, and terrour in', 0.045], ['Warre) was tearmed,', 0.045], ['The Scourge of God.', 0.07]],
    imprint: ['LONDON.', 'Printed by Richard Ihones: at the signe', 'of the Rose and Crowne neere Hol-', 'borne Bridge. 1590.'],
    head: 'Tamburlaine the Great.', text: '',
  },
  essais: {
    leaf: quarto, thick: 0.045, skin: vellum, border: true,
    title: [['ESSAIS', 0.14], ['DE MICHEL SEI-', 0.075], ['GNEVR DE', 0.075], ['MONTAIGNE.', 0.1], ['Cinquiesme edition, augmentée', 0.045, 'italic'], ['d’vn troisiesme liure', 0.045, 'italic']],
    imprint: ['A PARIS,', 'Chez Abel l’Angelier. 1588.'],
    head: 'Des Cannibales.',
    text: 'C’est vne nation, diroy ie à Platon, en laquelle il n’y a aucune espece de trafique; nulle cognoissance de lettres; nulle science de nombres; nul nom de magistrat, ny de superiorité politique; nul vsage de seruice, de richesse, ou de pauureté; nuls contrats; nulles successions; nuls partages; nulles occupations, qu’oysiues.',
  },
  venus: {
    leaf: quarto, thick: 0.007, skin: blue, verse: true, lead: 1.35, straw: true,
    title: [['VENVS', 0.15], ['AND ADONIS', 0.125], ['Vilia miretur vulgus: mihi flauus Apollo', 0.04, 'italic'], ['Pocula Castalia plena ministret aqua.', 0.04, 'italic']],
    imprint: ['LONDON', 'Imprinted by Richard Field, and are to be sold at', 'the signe of the white Greyhound in', 'Paules Church-yard. 1593.'],
    head: 'VENVS AND ADONIS.',
    text: 'Euen as the sunne with purple-colourd face, / Had tane his last leaue of the weeping morne, / Rose-cheekt Adonis hied him to the chace, / Hunting he lou’d, but loue he laught to scorne: /    Sick-thoughted Venus makes amaine vnto him, /   And like a bold fac’d suter ginnes to woo him. /   / Thrise fairer then my selfe, (thus she began) / The fields chiefe flower, sweet aboue compare, / Staine to all Nimphs, more louely then a man, / More white, and red, then doues, or roses are: /    Nature that made thee with her selfe at strife, /    Saith that the world hath ending with thy life.',
  },
}

const N = 18
// The two open halves: how the uppermost leaf lies, from the gutter (0) to
// the fore-edge (1). It rises steeply out of the fold and slopes away.
const lie = (thick, s) => thick * (1 - exp(-8 * s)) * (1 - 0.12 * s) + 0.0035 * sin(PI * min(1, s * 1.15))
function leafAt(d, w, h, thick) {
  const g = new T.PlaneGeometry(1, h, N, 1), p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + 0.5, s = d > 0 ? u : 1 - u
    p.setXYZ(i, d * s * w, p.getY(i), lie(thick, s))
  }
  g.computeVertexNormals()
  return g
}

function open(name, own = library[name]) {
  const b = own.like ? { ...library[own.like], ...own } : own
  const [w, h] = b.leaf, side = b.side === 'left' ? -1 : 1
  // It lies open near the front, or well into it.
  const left = max(0.0015, b.thick * (b.still ? 0.02 : side < 0 ? 0.55 : 0.4)), right = max(0.0015, b.thick - left)
  const g = new T.Group(), page = (id, draw) => sheetOf('book-' + name + '-' + id, w, h, draw, { tone: '#eadcb9', across: 900 })
  const lay = (material, d, thick) => {
    const m = new T.Mesh(leafAt(d, w, h, thick), material)
    m.receiveShadow = m.castShadow = true
    g.add(m)
    return m
  }
  const front = page('title', title(b))
  const there = b.still ? null : page('passage', passage(b))
  const blank = page('blank', () => {}), facing = b.still ? null : page('facing', beside(b))
  lay(blank, -1, left)
  lay(b.still ? front : side > 0 ? there : facing, 1, right)
  g.add(made((k) => {
    // The edges of the leaves, and the boards under them.
    k.kind = F.paper
    for (const [d, thick] of [[-1, left], [1, right]]) {
      const n = max(2, Math.round(thick / 0.0022)) * 2
      const tone = (v, i, j) => (j % 2 ? 0.84 : 1.02)
      sheet(k, 1, n, (u, v, i, j) => [d * w * 0.997, (d > 0 ? u - 0.5 : 0.5 - u) * h, lie(thick, 1) * (1 - v) - 0.0005, tone(v, i, j)], 0xdac99f)
      for (const e of [-1, 1]) sheet(k, 14, n, (u, v, i, j) => [d * w * u, e * h * 0.499, lie(thick, u) * (1 - v) - 0.0005, tone(v, i, j)], 0xdac99f)
    }
    k.kind = b.skin === calf ? F.leather ?? F.paper : F.paper
    const over = b.thick > 0.03 ? 0.005 : b.skin === blue ? 0 : 0.002, board = b.thick > 0.03 ? 0.005 : 0.0018
    for (const d of [-1, 1]) k.box((d * (w + over)) / 2, 0, -board / 2 - 0.001, w + over, h + 2 * over, board, b.skin)
  }))
  if (b.straw) g.add(made((k) => {
    k.kind = F.paper
    k.rod([w * 0.62, h * 0.32, right + 0.002], [w * 0.7, h * 0.62, right + 0.007], 0.0013, 0xd8b45a, 6)
    k.rod([w * 0.7, h * 0.62, right + 0.007], [w * 0.735, h * 0.645, right + 0.012], 0.0012, 0xc79f49, 6)
  }))
  // The leaves that go over: the title first, then a few of the rest.
  const turning = []
  if (!b.still) {
    const under = page('under', plain(b, 3)), last = side > 0 ? facing : there
    const count = b.thick < 0.01 ? 1 : 4
    for (let i = 0; i < count; i++) {
      const leaf = new T.Group(), geometry = new T.PlaneGeometry(1, h, N, 1), back = new T.PlaneGeometry(1, h, N, 1)
      const recto = new T.Mesh(geometry, (i ? under : front).clone()), verso = new T.Mesh(back, (i === count - 1 ? last : under).clone())
      recto.material.side = T.FrontSide
      verso.material.side = T.FrontSide
      recto.castShadow = true
      recto.receiveShadow = verso.receiveShadow = true
      recto.frustumCulled = verso.frustumCulled = false
      leaf.add(recto, verso)
      g.add(leaf)
      turning.push({ leaf, geometry, back, i, at: -1 })
    }
  }
  const bend = (t, k) => {
    if (t.at === k) return
    t.at = k
    const angle = PI * k, free = sin(angle) ** 0.6, level = 0.0006 * (turning.length - t.i)
    const over = 0.0006 * (t.i + 1)
    for (const [q, d] of [[t.geometry, 1], [t.back, -1]]) {
      const p = q.attributes.position
      // Along the leaf, bending as the air holds it back.
      const line = [[0, 0]]
      for (let s = 1; s <= N; s++) {
        const a = angle - 0.95 * free * (s / N - 0.25) + (k < 0.12 ? 0.2 * free : 0), step = w / N
        line.push([line[s - 1][0] + cos(a) * step, line[s - 1][1] + sin(a) * step])
      }
      for (let i = 0; i < p.count; i++) {
        const row = i % (N + 1), s = d > 0 ? row : N - row, u = s / N
        const rest = k < 0.5 ? [u * w, lie(right, u) + level] : [-u * w, lie(left, u) + over]
        const [x, z] = line[s], y = i < N + 1 ? h / 2 : -h / 2
        p.setXYZ(i, rest[0] + (x - rest[0]) * free, y, max(rest[1] * (1 - free) + z * free, Math.abs(x) < w ? lie(k < 0.5 ? right : left, u) * free * 0.9 : 0))
      }
      p.needsUpdate = true
      q.computeVertexNormals()
    }
  }
  return { g, b, w, h, side, left, right, turning, bend }
}

const scene = (name, own) => ({ m, g, root }) => {
  const book = own?.loose ? loose(name, own) : open(name, own), { b, w, h, side } = book
  const yaw = atan2(g.p.x - m.x, g.p.z - m.z), tilt = 0.62
  const group = book.g
  group.name = 'Open book · ' + name
  // The camera looks past it to the right, and down, which would tip it over.
  group.rotation.set(-tilt, yaw, g.aspect() > 1.25 ? -0.085 : 0, 'YXZ')
  // Taken down from its shelf or up from the board, and held before him at
  // the height of his chest.
  const far = max(0.3, Math.hypot(g.p.x - m.x, g.p.z - m.z)), off = min(0.62, far * 0.6) / far
  const X = g.p.x + (m.x - g.p.x) * off, Z = g.p.z + (m.z - g.p.z) * off
  const y = max(min(m.y + (m.tall || 0) + 0.055, g.p.y + 1.25), g.p.y + 1.0) + (h / 2) * cos(tilt), top = y - h / 2
  group.position.set(X, y, Z)
  root.add(group)
  for (const t of book.turning) book.bend(t, 0)
  let age = 0
  const right = [cos(yaw), -sin(yaw)]
  return {
    hidden: true,
    face: yaw,
    step(dt, { stage, since }) {
      age += dt
      const k = ease(0, 0.55, age)
      group.position.y = y - 0.09 * (1 - k)
      group.rotation.x = -tilt - 0.5 * (1 - k)
      group.scale.setScalar(0.75 + 0.25 * k)
      const on = stage === 'thought' ? 0 : stage === 'like' ? since : 9
      for (const t of book.turning) book.bend(t, ease(0.1 + t.i * 0.16, 0.85 + t.i * 0.2, on))
    },
    view(stage) {
      const close = stage !== 'thought'
      // The page he reads, or the title alone on the right, with the edge of
      // the one that faces it.
      const d = close && !b.still ? side : 1
      const across = b.loose ? 0 : d * w * 0.5
      return {
        x: X + right[0] * across, z: Z + right[1] * across, y, foot: top,
        frame: max(w * 1.52, h * 1.07) * (close ? 1 : 1.22), face: yaw, level: tilt - 0.02, flat: true,
        // A shelf or a post before it is left out of the picture.
        cut: 0.06 + Math.hypot(w * 2, h) / 2,
      }
    },
    dispose() {
      group.removeFromParent()
      group.traverse((o) => {
        o.geometry?.dispose()
        if (o.parent && book.turning.some((t) => t.leaf === o.parent)) o.material.dispose()
      })
    },
  }
}

// ---- Any book on a stall ---------------------------------------------------
// The title page of a book in the list (src/things/booklist.js), set out from
// its title and imprint as they are printed there: the first words largest,
// and the rest smaller as they go on.
const small = new Set(['the', 'a', 'an', 'of', 'and', 'or', 'to', 'in', 'by', 'his', 'with', 'for', 'de', 'la'])
function setting(book) {
  const all = (book.original || book.title).replace(/\[[^\]]*\]/g, '').replace(/\s+/g, ' ').trim().split(' ')
  // The name of the book ends at the first stop, or after a few words.
  const stop = all.findIndex((w, i) => /[.:,;]$/.test(w) && i < 7 && !/^(M|Mr|S|Sir|Syr|P|St)\.$/i.test(w))
  let n = stop >= 0 ? stop + 1 : Math.min(all.length, 5)
  while (n < all.length && n < 7 && small.has(all[n - 1].toLowerCase())) n++
  const lines = [], fill = (words, wide, sizes, style) => {
    let line = '', k = 0
    const put = () => {
      if (line) lines.push([line, sizes[min(k++, sizes.length - 1)], ...(style ? [style] : [])])
      line = ''
    }
    for (const w of words) {
      if (line && (line + ' ' + w).length > wide) put()
      line += (line ? ' ' : '') + w
    }
    put()
  }
  const head = all.slice(0, n), lead = small.has(head[0]?.toLowerCase()) && head.length > 2 ? head.shift() : ''
  if (lead) lines.push([lead.toUpperCase(), 0.05])
  const loud = head.join(' ').length < 34
  fill(head.map((w) => (loud ? w.toUpperCase().replace(/U/g, 'V') : w)), 15, [0.115, 0.1, 0.085, 0.075])
  fill(all.slice(n), 34, [0.05, 0.046, 0.042, 0.04])
  if (lines.length > 11) lines.length = 11
  const imprint = [...(book.printer || '').replace(/\s*\[[^\]]*\]/g, '').split(/, (?=sold|at |in )/), String(book.year || '')].filter(Boolean)
  if (book.place) imprint.unshift(book.place.toUpperCase())
  return { title: lines, imprint: imprint.slice(0, 5).map((t) => (t.length > 58 ? t.slice(0, t.lastIndexOf(' ', 56)) : t)) }
}
const leaves = { folio, octavo, duodecimo: [0.075, 0.13], sextodecimo: [0.062, 0.105] }
// A ballad is one sheet, printed on one side: its name and tune, a rule, and
// the verses in two columns.
const ballad = (b) => (c, W, H) => {
  const lines = b.lines, half = Math.ceil(lines.length / 2)
  // The column ends with a verse, if one ends near the middle.
  const gap = [0, 1, -1, 2, -2, 3, -3].map((k) => half + k).find((k) => lines[k] === '') ?? half
  let y = H * 0.06
  for (const [text, size, style = ''] of b.title) {
    let s = size * W * 0.86
    c.font = `${style} ${s}px Fell, Georgia, serif`
    s *= min(1, (W * 0.84) / c.measureText(long(text)).width)
    y += s
    words(c, long(text), W / 2, y, s, { style })
    y += s * 0.26
  }
  if (b.tune) words(c, long(b.tune), W / 2, (y += W * 0.045), W * 0.038, { style: 'italic' })
  y += H * 0.02
  flowers(c, W * 0.08, y, W * 0.84, H * 0.022)
  y += H * 0.048
  const columns = [lines.slice(0, gap), lines.slice(gap).filter((s, i) => i || s)], most = max(...columns.map((l) => l.length))
  c.font = '100px Fell, Georgia, serif'
  const widest = max(...lines.map((s) => c.measureText(long(s)).width)) / 100
  const size = min((W * 0.405) / widest, (H * 0.9 - y) / most / 1.16), lead = min(1.4, (H * 0.9 - y) / most / size)
  columns.forEach((column, k) => column.forEach((s, i) => s && words(c, long(s), W * (k ? 0.53 : 0.08), y + (i + 1) * size * lead, size, { align: 'left' })))
  rule(c, W * 0.5, y + size * 0.4, W * 0.0015, H * 0.9 - y)
  rule(c, W * 0.08, H * 0.918, W * 0.84, W * 0.002)
  words(c, long(b.imprint.filter((t) => !/^\d+$/.test(t)).join(', ')), W / 2, H * 0.945, W * 0.026, { style: 'italic' })
}
function loose(name, b) {
  const [w, h] = b.leaf, g = new T.Group()
  g.add(leafOf(sheetOf('sheet-' + name, w, h, ballad(b), { tone: '#f3e8c8', across: 1024 }), w, h, { curl: 0.02, sag: 0.012 }))
  return { g, b, w, h, side: 1, turning: [], bend() {} }
}

// How thick it is and what it is bound in go by its size and what it is. A
// play or a pamphlet is stitched in blue paper.
export const opened = (card) => {
  const { book, state } = card, leaf = leaves[book.format] || quarto
  if (book.format === 'broadside') {
    // What tune it goes to stands under the name.
    const [name, tune] = book.original.split(/[.,:]? (?=(?:And is to bee songe )?to the tune)/i)
    return scene(book.id, { loose: true, still: true, leaf: [0.21, 0.3], thick: 0, lines: verses[book.id] || [], tune, ...setting({ ...book, original: name }) })
  }
  const slight = leaf === quarto && ['play', 'pamphlet', 'ballad', 'almanack', 'sermon', 'plague'].includes(book.kind)
  const thick = state ? 0.004 : slight ? 0.007 : { folio: 0.062, quarto: book.kind === 'poetry' ? 0.015 : 0.026, octavo: 0.024 }[book.format] || 0.018
  const skin = state || slight ? blue : book.id.length % 2 || leaf === folio ? calf : vellum
  return scene(book.id + (state || ''), { leaf, thick, skin, still: true, border: book.id.length % 3 === 0, head: '', text: '', ...setting(book) })
}

export const books = Object.fromEntries(Object.keys(library).map((name) => [name, scene(name)]))
