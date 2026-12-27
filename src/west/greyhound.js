// Harrison sold books in Paul's Cross Churchyard. The arrangement of this
// shop is conjectural. Sources and the proposed use of each room in Greyhound.md.
import { wrappedPaper } from '../places/room-goods.js'
import * as T from 'three'
import { texture, mul } from '../rose/fabric.js'
import { rng } from '../motion.js'
import { byId, bookFor } from '../things/books.js'
import { wares } from '../things/catalogue.js'
import { mark } from '../things/labels.js'
import { stock as sell } from '../things/stock.js'

const { sin, cos, PI } = Math
const oak = 0x965736,
  moulding = 0xb97b43,
  walnut = 0x543321,
  shadow = 0x392421
const linen = 0xf4e2b9,
  cord = 0xb68b57,
  ink = 0x2c1b1a,
  brass = 0xe3b25d
const brick = 0x923328,
  verdigris = 0x2e605b,
  sides = [-1, 1]
const skins = [0x683526, 0x82412e, 0x57392a, 0x926837, 0xab6632, 0x643028, 0x533127, 0x345251, 0xd7b988]

// Original lettering and ornaments. The headpiece and device are sketches
// in the manner of the surviving title, with an anchor and curling boughs.
function titlePage(g) {
  const colour = '#281c16'
  g.fillStyle = g.strokeStyle = colour
  g.textAlign = 'center'
  function line(text, y, size, face = '') {
    g.font = face + ' ' + size + 'px Georgia, serif'
    g.fillText(text, 300, y, 541)
  }
  function rose(x, y, r) {
    g.save()
    g.translate(x, y)
    for (let k = 0; k < 6; k++) {
      g.rotate(PI / 3)
      g.beginPath()
      g.ellipse(0, -r * 0.62, r * 0.27, r * 0.48, 0, 0, PI * 2)
      g.fill()
    }
    g.fillStyle = '#f7efd2'
    g.beginPath()
    g.arc(0, 0, r * 0.24, 0, PI * 2)
    g.fill()
    g.restore()
  }
  for (const y of [43, 51, 122, 130, 331, 664, 670]) g.fillRect(39, y, 522, 2.6)
  for (let i = -4; i <= 4; i++) {
    const x = 300 + i * 57
    rose(x, 86, i ? 16 : 26)
    for (const a of sides) {
      g.lineWidth = 3
      g.beginPath()
      g.moveTo(x - 28, 86)
      g.bezierCurveTo(x - 29, 86 + 39 * a, x + 29, 86 + 39 * a, x + 28, 86)
      g.stroke()
      rose(x + 24, 86 + 21 * a, 6)
    }
  }
  line('V E N V S', 204, 77)
  line('AND   ADONIS', 260, 51)
  line('Vilia miretur vulgus: mihi flauus Apollo', 292, 26, 'italic')
  line('Pocula Caſtalia plena miniſtret aqua.', 319, 26, 'italic')
  g.save()
  g.translate(300, 494)
  for (const r of [85, 90, 111, 116]) {
    g.lineWidth = r % 2 ? 2 : 4
    g.beginPath()
    g.ellipse(0, 0, r, r + 19, 0, 0, 2 * PI)
    g.stroke()
  }
  const motto = 'ANCHORA  SPEI'
  g.font = 'bold 17px Georgia, serif'
  for (let i = 0; i < motto.length; i++) {
    g.save()
    const t = (i - 6) * 0.177
    g.translate(99 * sin(t), -119 * cos(t))
    g.rotate(t)
    g.fillText(motto[i], 0, 6)
    g.restore()
  }
  g.lineWidth = 7
  g.beginPath()
  g.arc(0, -76, 11, 0, PI * 2)
  g.stroke()
  g.stroke(new Path2D('M0 -66V83 M-34 -43H34 M-60 41 Q-54 73 0 82 Q56 73 60 41'))
  for (const s of sides) {
    g.save()
    g.scale(s, 1)
    g.fill(new Path2D('M63 29L42 50L73 47Z M5 -30L35 -32L12 -27L12 60L7 66Z'))
    g.lineWidth = 3
    g.stroke(new Path2D('M30 -42 Q40 -70 53 -42 Q67 -16 37 2 Q21 13 39 35 M46 -2Q61 -22 78 -4 M23 49 L51 40'))
    g.stroke(
      new Path2D(
        'M5 -127C110 -211 205 -82 114 -90C75 -99 147 -113 161 -51Q164 6 126 9Q181 8 146 87Q135 114 46 128Q124 128 75 90',
      ),
    )
    for (let k = 0; k < 13; k++) {
      const t = k * 0.23 - 1.4
      const x = 137 * cos(t),
        y = 143 * sin(t)
      if (k % 3 === 1) rose(x, y, 15)
      else {
        g.beginPath()
        g.ellipse(x, y, 6, 20, 0.84 + t, 0, 2 * PI)
        g.fill()
      }
    }
    for (let i = 0; i < 7; i++) rose(38 + sin(i * 1.2) * 14, -41 + 12 * i, 5)
    for (let i = 0; i < 13; i++) {
      const y = 10 + i * 4
      g.fillRect(15 + i * 1.7, y, 52 - i * 2, 1)
    }
    g.restore()
  }
  rose(0, 119, 10)
  g.restore()
  line('L O N D O N', 711, 42)
  line('Imprinted by Richard Field, and are to be ſold at', 745, 26)
  line('the ſigne of the white Greyhound in', 777, 27)
  line('Paules Church-yard.', 807, 28)
  line('1593.', 842, 35)
}

// The joint price is in Stonley's diary. This imagined daybook echoes it.
function account(g) {
  g.fillStyle = '#321e13'
  g.font = 'italic 49px Georgia, serif'
  g.fillText('Iune . 1593', 73, 73)
  g.fillRect(55, 88, 280, 2)
  g.font = 'italic 34px Georgia, serif'
  const rows = [
    ['viij', 'a psalter in calf', 'xviij'],
    ['', 'two paire of tables', 'xij'],
    ['x', 'a booke of songes', 'ix'],
    ['xij', 'a Suruey of Fraunce', ''],
    ['', 'Venus & Adonis', 'xij'],
    ['xiij', 'a quire of paper', 'iiij'],
    ['', 'a spelling booke', 'vj'],
  ]
  for (const [i, [day, entry, price]] of rows.entries()) {
    const y = 166 + i * 94
    g.fillText(day, 26, y)
    g.save()
    g.translate(120, y)
    g.rotate(-0.018 + 0.012 * sin(i))
    g.fillText(entry, 0, 0, 310)
    g.restore()
    if (price) {
      g.textAlign = 'right'
      g.fillText(price, 540, i === 4 ? y - 47 : y)
      g.textAlign = 'left'
      g.fillText('ᵈ', 544, i === 4 ? y - 53 : y - 6)
    }
  }
  g.strokeStyle = '#3b2818'
  g.lineWidth = 3
  g.stroke(new Path2D('M425 409 C456 408 421 465 459 484 C424 485 455 552 425 553'))
  g.fillStyle = '#a53f2080'
  for (const x of [91, 98, 469]) g.fillRect(x, 111, 1.5, 700)
  g.fillRect(28, 774, 526, 2)
}

// The conversation is invented. Leave each catchword at the foot of
// its page and the upper pair head to head with the lower.
export function quarto(g, inside = false) {
  const tract = {
    1: [
      'How ſhall I know the houſe?',
      'By a white dogge. He is ſtill',
      'in one place, come faire or',
      'foule weather.',
      'A good dogge that will keepe',
      'his maſters doore ſo well.',
      'Yet can he neither ſee a theefe',
      'nor barke at one.',
      'How ſo, I pray thee?',
    ],
    2: [
      'For that he is painted.',
      'I had rather haue ſuch a one',
      'than my maſters curre.',
      'And why ſo?',
      'He neuer letteth me come in',
      'but all the houſe knoweth it.',
      'Come in the ſooner.',
      'Then ſhould I loſe the beſt',
      'part of the day.',
      'What part is that?',
      'Why, the night.',
    ],
    3: [
      'Where waſt thou yeſternight?',
      'In the ſtreete, hearing a man',
      'ſing of one that was robbed.',
      'And what didſt thou while',
      'the man ſang?',
      'Marry, I held my purſe faſt',
      'with both my hands.',
      'Thou didſt well.',
      'Yet all my money went.',
      'How came that to paſſe?',
    ],
    4: [
      'I gaue him a penie for the',
      'ſong, and another for the',
      'ſame ſong againe.',
      'What haſt thou two mouthes',
      'to ſing it withall?',
      'One was for my ſiſter, who',
      'can neither write nor reade.',
      'Then ſend her the tune alſo.',
      'I cannot put it in a letter.',
      'How then?',
      'I will carrie it my ſelfe.',
    ],
    5: [
      'And whither goeſt thou now?',
      'To the water ſide, to take',
      'boate for the Banke.',
      'Thou ſhalt haue a paire of',
      'oares there for thy monie.',
      'Nay, I haue none left.',
      'How wilt thou croſſe?',
      'A foote, by London bridge.',
      'Thou art a great while in',
      'chooſing the longeſt way.',
      'I went firſt to ſee the boats.',
    ],
    6: [
      'Which of the boats liked thee',
      'beſt?',
      'A little one with a red ſeate.',
      'Why ſo?',
      'A wench ſate in it with a',
      'baſket in her lap.',
      'What had ſhe in her baſket?',
      'A world of good ware.',
      'What ware?',
      'I ſaw but the lid.',
    ],
    7: [
      'Then how canſt thou tell?',
      'By the number that came to',
      'bid for it.',
      'Haue a care. Thou wilt buy',
      'the lid and all.',
      'Why ſhould I not?',
      'Thou haſt no monie.',
      'Then I ſhall buy as much as',
      'another man may get for',
      'nothing.',
    ],
    8: [
      'There is one thing yet that',
      'I would willingly buy.',
      'What thing is that?',
      'An houre of the day that is',
      'paſt, to ſpend it better.',
      'And where wouldeſt thou',
      'beſtow it?',
      'In the ſame ſhoppe.',
    ],
  }
  const order = inside ? [3, 6, 2, 7] : [5, 4, 8, 1]
  const catchwords = inside ? ['I', 'Then', 'Where', 'There'] : ['Which', 'And', '', 'For']
  for (const [i, page] of order.entries()) {
    g.save()
    g.translate(i % 2 ? 450 : 150, i > 1 ? 660 : 220)
    if (i < 2) g.rotate(PI)
    g.fillStyle = '#392923'
    g.textAlign = 'center'
    g.font = 'italic 16px Georgia, serif'
    g.fillText('Of the Citie', 0, -176)
    g.fillText(String(page), page % 2 ? 100 : -100, -176)
    g.fillRect(-114, -168, 228, 1)
    let first = -150
    if (page === 1) {
      g.font = 'bold 26px Georgia, serif'
      g.fillText('A   D I A L O G V E', 0, -119, 217)
      g.fillRect(-86, -110, 172, 2)
      first = -87
    }
    g.textAlign = 'left'
    for (const [n, line] of tract[page].entries()) {
      const start = n === 0 || /[?.]$/.test(tract[page][n - 1])
      g.font = (start ? 'italic ' : '') + '18px Georgia, serif'
      g.fillText(line, start ? -92 : -108, first + 10 + n * 25, start ? 204 : 220)
    }
    g.textAlign = 'center'
    g.font = '16px Georgia, serif'
    if (page === 8) g.fillText('F I N I S.', 0, 115)
    if (page === 1) g.fillText('B', 12, 177)
    if (page === 3) g.fillText('B ij', 12, 177)
    g.fillText(catchwords[i], 92, 177)
    g.restore()
  }
  g.fillStyle = '#5b321c40'
  g.fillRect(298, 0, 3, 880)
  g.fillRect(0, 439, 600, 3)
}

// A painted panel over the counter. The hound repeats the shop's sign.
function hound(g) {
  g.translate(300, 440)
  g.scale(1, 1.45)
  g.fillStyle = '#732925'
  g.fillRect(-300, -310, 600, 620)
  g.strokeStyle = '#dbad62'
  g.lineWidth = 6
  for (const r of [267, 282]) g.strokeRect(-r, -r, r * 2, r * 2)
  for (const s of sides)
    for (const d of sides) {
      g.save()
      g.scale(s, d)
      g.lineWidth = 5
      g.stroke(
        new Path2D(
          'M248 112Q248 248 104 248 M202 213Q267 254 204 251 M230 183Q258 139 249 103 M214 208Q156 190 191 170Q213 162 210 185',
        ),
      )
      g.restore()
    }
  g.fillStyle = '#fff7db'
  g.fill(
    new Path2D(
      'M-142 -75Q-109 -20 -24 -42C34 -62 96 -4 152 -14C224 -18 191 78 239 82Q183 93 174 28L147 15Q108 33 138 74L144 115L164 132L123 132L112 89L66 43L94 100L47 129L24 123L70 87L39 15Q-28 0 -70 35L-98 114L-78 129L-123 129L-118 47L-145 92L-191 104L-211 92L-158 72L-146 -1L-162 -87L-227 -92L-235 -108L-182 -129Q-174 -148 -123 -145L-72 -169L-103 -137L-67 -122L-114 -114Z',
    ),
  )
  g.fillStyle = '#51221c'
  g.fill(
    new Path2D(
      'M-235 -108l18 1 -11 14Z M-177 -123l13 -3 -2 11Z M-144 -111Q-95 -47 -57 -46Q-104 -25 -144 -111',
    ),
  )
  g.fillStyle = '#f6c868'
  g.fill(new Path2D('M-160 -77L-134 -86L-122 -65L-154 -54Z'))
  g.fillRect(-182, 144, 364, 4)
  g.beginPath()
  g.arc(-127, -46, 10, 0, 2 * PI)
  g.fill()
}

// The initials and title follow the 1592 edition. A newly drawn cony
// and playing card label this particular copy on its green wrapper.
function cony(g) {
  const ink = '#201c14',
    stock = '#efebc6'
  g.fillStyle = stock
  g.fillRect(0, 0, 600, 880)
  g.lineWidth = 4
  g.strokeStyle = g.fillStyle = ink
  g.textAlign = 'center'
  for (const x of [14, 22]) g.strokeRect(x, x, 600 - 2 * x, 880 - 2 * x)
  function line(s, y, size, style = '') {
    g.font = style + ' ' + size + 'px Georgia, serif'
    g.fillText(s, 300, y, 510)
  }
  line('T H E', 92, 57)
  line('Third and laſt part of', 155, 54)
  line('Conny-catching.', 222, 65, 'bold')
  line('With the new deuiſed knauiſh arte of', 276, 32, 'italic')
  line('Foole-taking.', 321, 42, 'italic')
  for (const y of [343, 351, 705, 713]) g.fillRect(53, y, 494, 3)
  g.lineWidth = 6
  const stroke = (data) => g.stroke(new Path2D(data))
  const fill = (data, colour = ink) => {
    g.fillStyle = colour
    g.fill(new Path2D(data))
    g.fillStyle = ink
  }
  g.save()
  g.translate(174, 578)
  g.rotate(-0.39)
  g.strokeRect(-74, -101, 148, 202)
  for (const d of sides) {
    g.save()
    if (d < 0) g.rotate(PI)
    fill('M0 -11 C-58 -59 -25 -84 0 -61 C25 -84 58 -59 0 -11Z')
    g.restore()
  }
  g.restore()
  const rabbit =
    'M213 518 Q165 515 151 495 Q155 482 188 465 Q197 443 219 444 C187 422 153 401 155 371 Q195 369 238 433 Q227 378 254 364 Q282 397 260 441 Q292 453 296 501 C370 475 462 501 463 564 C504 523 536 599 466 608 Q459 654 430 660 L264 660 Q251 641 300 635 Q267 625 254 605 L241 641 L254 655 L211 656 Q204 633 218 600 Q179 567 213 518Z'
  fill(rabbit, stock)
  stroke(rabbit)
  fill(
    'M205 466 Q226 453 230 474 Q207 489 205 466Z M151 495 L167 488 L160 501Z M232 441 Q195 387 168 383Z M250 431 L253 378 Q231 394 250 431Z',
  )
  g.lineWidth = 3
  stroke(
    'M161 501Q173 502 183 497M186 486L125 473M187 490L118 484M184 495L123 496 M301 635Q338 617 373 627C249 571 407 498 416 565 M296 501Q285 534 253 522 M249 598L251 565 M462 563L467 608',
  )
  for (let i = 0; i < 15; i++) {
    const x = 315 + i * 7
    g.beginPath()
    g.moveTo(x, 523 - 19 * sin((PI * i) / 14))
    g.lineTo(x + 16, 532 - 13 * sin((PI * i) / 14))
    g.stroke()
  }
  for (let k = 0; k < 4; k++) {
    for (let i = 0; i < 7; i++) g.fillRect(220 + 7 * i + k * 14, 545 + 17 * k - i * 1.4, 3, 9)
    g.fillRect(98 + 19 * k, 665 + k * 6, 408 - 42 * k, 3)
  }
  line('By R. G.', 766, 44, 'italic')
  line('1 5 9 2.', 832, 48)
}

// All the fixed illustrations share one texture and one draw.
function sheets({ o, b }) {
  const map = texture(1200, 1760, (g) => {
    const random = rng(149)
    for (const [tile, draw] of [titlePage, account, cony, hound].entries()) {
      g.save()
      g.translate((tile % 2) * 600, tile < 2 ? 0 : 880)
      g.beginPath()
      g.rect(0, 0, 600, 880)
      g.clip()
      g.fillStyle = '#fff2cd'
      g.fillRect(0, 0, 600, 880)
      draw(g)
      g.restore()
    }
    for (let y = 0; y < 1760; y += 5) {
      g.fillStyle = '#954c1310'
      g.fillRect(0, y, 1200, 1)
    }
    for (let i = 0; i < 18000; i++) {
      g.fillStyle = i % 3 ? '#6f412c12' : '#fffeee3a'
      g.fillRect(random() * 1200, random() * 1760, random() * 4 + 1, random() * 3 + 1)
    }
  })
  const key = 'greyhoundInk'
  o.material(
    key,
    new T.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.88, side: T.DoubleSide }),
  )
  return (tile, x, y, z, w, h, tilt = PI / 2) => {
    const point = (u, v) => [x + (u * w) / 2, y + (v * h * cos(tilt)) / 2, z - (v * h * sin(tilt)) / 2]
    b.face(point(-1, -1), point(1, -1), point(1, 1), point(-1, 1), 0xffffff, key, [1, 1])
    const { uv } = b.bins.get(key)
    for (let i = uv.length - 8; i < uv.length; i += 2) {
      uv[i] = 0.003 + (tile % 2) * 0.5 + 0.494 * uv[i]
      uv[i + 1] = 0.003 + (tile < 2 ? 0.5 : 0) + 0.494 * uv[i + 1]
    }
  }
}

export function* greyhoundShop(m) {
  const { b, o, R, pick, box, block, stool, shelf, table, candle, band } = m
  const print = sheets(m)
  yield
  const paint = (x, y, z, w, h, d, c, a = null) => box(x, y, z, w, h, d, c, 'base', a)
  const dot = (x, y, z, r, c = brass) => b.ball(x, y, z, r, r, r, c, null, 5)
  const fabric = (x, y, z, w, h, d, c) => box(x, y, z, w, h, d, c, 'cloth')
  const note = (x, y, z, r, item, h = 0) => mark(b, x, y, z, r, item, h)
  // The packing room has its own windowless light. A short counter and
  // two projecting book presses leave a narrower passage to its door.
  function screen(x, w) {
    o.block(x, -4.77, w, 0.19, true)
    b.local(x, 0, -4.77, 0, () => {
      box(0, 1.47, 0, w, 2.94, 0.114, 0xf1cea1, 'plaster')
      const n = Math.ceil(w / 0.86)
      for (let j = 0; j <= n; j++) {
        const a = (j / n - 0.5) * (w - 0.121)
        box(a, 1.47, 0, 0.125, 2.94, 0.175, walnut)
        if (j < n) {
          const mid = a + ((w - 0.121) / n) * 0.5
          box(mid, 0.563, 0, (w - 0.121) / n, 1.123, 0.147, oak)
          for (const d of sides) box(mid, 0.568, 0.08 * d, (w - 0.121) / n - 0.2, 0.842, 0.034, 0x71422a)
        }
      }
      for (const y of [0.1, 1.091, 2.305, 2.817]) {
        box(0, y, 0, w, 0.121, 0.19, walnut)
        box(0, y + 0.066, 0, w, 0.016, 0.2, moulding)
      }
    })
  }
  screen(-1.256, 4.972)
  screen(3.245, 0.99)
  box(1.99, 2.652, -4.77, 1.54, 0.69, 0.13, 0xe3c3a2, 'plaster')
  box(1.99, 2.307, -4.77, 1.81, 0.187, 0.229, walnut)
  for (const s of sides) {
    const x = 1.99 + s * 0.729
    box(x, 1.141, -4.77, 0.099, 2.278, 0.244, oak)
    b.beam([x, 1.92, -4.77], [x - s * 0.328, 2.271, -4.77], 0.138, 0.158, walnut)
    box(x, 2, -4.77, 0.136, 0.161, 0.266, moulding)
    box(x, 0.17, -4.77, 0.167, 0.34, 0.269, walnut)
  }
  for (let i = 0; i < 4; i++)
    b.beam([1.34 + i * 0.34, 2.39, -4.68], [1.51 + i * 0.34, 2.78, -4.68], 0.051, 0.041, oak)
  // A frieze and a carved frame for the painted dog, in sight from the street.
  for (const [w, h, z, c] of [
    [1.025, 0.995, -4.651, walnut],
    [0.967, 0.937, -4.621, moulding],
    [0.936, 0.906, -4.595, walnut],
  ]) {
    box(0.004, 1.704, z, w, h, 0.052, c)
  }
  print(3, 0.004, 1.704, -4.565, 0.85, 0.835, 0)
  for (const s of sides) for (const d of sides) dot(0.004 + s * 0.455, 1.704 + d * 0.44, -4.552, 0.03)
  for (const z of [-1.436, -4.648, -6.31]) {
    box(0, 2.846, z, 7.39, 0.201, 0.189, walnut)
    for (const s of sides) b.beam([s * 3.611, 2.162, z], [s * 2.968, 2.775, z], 0.131, 0.129, oak)
  }

  yield
  // The light edges are the fore-edges of the books. The larger volumes
  // have clasps and raised bands. Keep some of the stock in the sheet.
  function stock(y, j, w) {
    const end = w * 0.5 - 0.019
    let x = -end
    while (x < end - 0.044) {
      if (end - x > 0.299 && R() < 0.13) {
        const n = 2 + Math.floor(R() * 3)
        for (let k = 0; k < n; k++) {
          const c = pick(skins)
          const off = 0.017 * sin(x * 21 + k * 19)
          b.local(x + 0.132, y + 0.033 + 0.067 * k, off, 0.065 * cos(x * 19 + k * 13), () => {
            paint(0, 0, 0, 0.243, 0.067, 0.298, c)
            paint(-0.005, 0, 0.152, 0.22, 0.051, 0.006, mul(linen, 0.61 + 0.32 * R()))
            if (k === 1) paint(0.039, -0.006, 0.166, 0.025, 0.002, 0.054, brick, [0, 0.1, 0.04])
          })
          if (k === n - 1) note(x + 0.129, y + 0.031 + 0.068 * k, 0.132, 0.09, bookFor(R() * 100, 0.302))
        }
        x += 0.264
        continue
      }
      const w = Math.min(0.036 + R() * 0.046, end - x)
      const x0 = x + w * 0.5
      const h = 0.171 + 0.112 * R() + (j === 0 ? 0.04 : 0)
      const fore = 0.102 + 0.045 * R()
      const c = pick(skins)
      paint(x0, y + h * 0.5, fore - 0.112, w - 0.004, h, 0.224, c)
      if (R() < 0.72) {
        b.wall(
          [x + 0.006, fore + 0.001],
          [x + w - 0.006, fore + 0.001],
          y + 0.005,
          y + h - 0.005,
          mul(linen, 0.4 + 0.47 * R()),
          'base',
          [0.7, 0.87, 1, 0.81],
        )
        if (R() < 0.22) paint(x0, y + h * 0.55, fore + 0.006, w, 0.012, 0.008, c, [0, 0, 0.09 * sin(97 * x)])
        else if (sin(x * 93) > 0.46) {
          for (let i = 0; i < 3; i++) {
            const u = x0 + i * 0.003 - 0.004
            const v = y + h * 0.8 - 0.014 + 0.008 * sin(i * 29 + x)
            b.wall([u, fore + 0.002], [u + 0.0019, fore + 0.002], v, v + 0.018, walnut, 'base')
          }
        }
      } else
        for (const t of [0.22, 0.74, 0.82])
          b.wall(
            [x, fore + 0.002],
            [x + w - 0.003, fore + 0.002],
            y + h * t,
            y + h * t + 0.005,
            R() < 0.45 ? brass : mul(c, 1.45),
            'base',
          )
      note(x0, y + h * 0.5, fore - 0.022, w * 0.52, bookFor(1932 + x0 * 211 + y * 903 + R() * 71, h), h * 0.4)
      x += w
    }
  }
  for (const s of sides) {
    const angle = (-s * PI) / 2
    const x = s * 2.038
    shelf(x, -2.226, 1.304, 0.402, 5, 0.401, 0.382, stock, angle)
    // Pegged standard and overhanging cornice at the free end.
    for (const z of [-1.586, -2.866]) {
      box(x, 1.416, z, 0.138, 2.832, 0.12, walnut)
      for (const y of [0.15, 2.322, 2.698]) box(x, y, z, 0.216, 0.111, 0.188, oak)
    }
    box(x, 2.497, -2.226, 0.461, 0.155, 1.352, oak)
    for (let i = 0; i < 8; i++) box(x, 2.603, -2.786 + i * 0.16, 0.472, 0.073, 0.082, moulding)
    // Small broadside leaves pinned to the exposed end.
    print(0, x, 1.501, -1.498, 0.251, 0.37, 0)
    dot(x, 1.664, -1.484, 0.012)
    // Stacks of gathered paper take up much more shelf room than a bound
    // example. The heavier parcels go on the lower boards.
    shelf(
      s * 3.352,
      -2.825,
      2.703,
      0.418,
      4,
      0.585,
      0.402,
      (y, k, width) => {
        if (k >= 2) return stock(y, k, width)
        for (let i = 0; i < 6; i++) {
          const x = (i - 2.5) * 0.413
          parcel(x, y, 0.008, 0.34, 0.355, 0.134 + 0.126 * R(), (R() - 0.5) * 0.08, (i + k) % 4 === 1, null, true)
        }
      },
      angle,
    )
  }
  shelf(-2.702, -4.428, 1.645, 0.381, 4, 0.636, 0.394, stock)
  yield
  // A turned-down wrapper. The torn corner and the stripes across the edge
  // break up the stacks of repeated copies of one edition.
  function wrapper(w, d, h, col) {
    const edge = [],
      fold = [],
      loose = []
    for (let n = 0; n <= 9; n++) {
      const t = n / 9
      const x = w * (0.07 + 0.43 * t)
      const f = 0.002 * sin(n * 17) + 0.002
      const z = d * 0.5 + 0.014
      const y = h + 0.003 + f
      fold.push([x, y, -d * 0.46])
      edge.push([x, y, z])
      loose.push([x - 0.017 * t, h * (0.22 + 0.42 * t + 0.08 * sin(43 * t)), z + 0.009 + f * 3])
      if (!n) continue
      b.face(edge[n - 1], edge[n], fold[n], fold[n - 1], col, 'base', null, [0.87, 0.97, 1, 0.91])
      b.face(loose[n - 1], loose[n], edge[n], edge[n - 1], col, 'base', null, [0.62, 0.83, 1, 0.91])
    }
  }
  // One on a shelf is seen from the front, and one on a table from any side.
  function parcel(x, y, z, w, d, depth, angle = 0, tied = true, cover, shelved = false) {
    b.local(x, y, z, angle, () => sell(b, 'paper', () => {
      if (b.near) {
        wrappedPaper(b, w, d, depth, { covered: Boolean(cover) })
        if (cover) wrapper(w, d, depth, cover)
        return
      }
      const cut = depth / 5
      for (let k = 0; k < 5; k++) {
        const off = 0.008 * sin(x * 49 + k * 12.1 + y * 9)
        paint(
          off,
          (k + 0.5) * cut,
          (R() - 0.5) * 0.023,
          w + (R() - 0.5) * 0.017,
          cut - 0.0009,
          d,
          mul(linen, 0.57 + 0.38 * R()),
          [0, 0.025 * cos(x * 17 + k * 31 + y * 33), 0],
        )
        if (w > 0.35)
          b.wall(
            [-0.44 * w + off, d * 0.5 + 0.013],
            [0.41 * w + off, d * 0.5 + 0.013],
            (k + 0.22) * cut,
            (k + 0.26) * cut,
            0xb2966a,
            'base',
          )
      }
      if (cover) wrapper(w, d, depth, cover)
      if (tied) {
        paint(0, depth + 0.002, 0, w + 0.009, 0.004, 0.008, cord)
        paint(0, depth + 0.003, 0, 0.008, 0.004, d + 0.01, cord)
        for (const s of sides) {
          paint(0, depth / 2, s * (d / 2 + 0.007), 0.008, depth, 0.006, cord)
          paint(s * (w / 2 + 0.004), depth / 2, 0, 0.005, depth, 0.008, cord)
          const knot = depth + 0.011
          b.rod([0, knot, 0], [s * 0.036, knot + 0.002, s * 0.028], 0.0027, cord, 4)
          b.rod([s * 0.036, knot + 0.002, s * 0.028], [s * 0.081, knot - 0.002, s * 0.023], 0.0027, cord, 4)
        }
        dot(0, depth + 0.007, 0, 0.018, cord)
      }
    }, { loose: !shelved }))
  }
  function volume(x, y, z, angle, c) {
    b.local(x, y, z, angle, () => {
      paint(0, 0.043, 0, 0.243, 0.067, 0.322, linen)
      for (const h of [0.006, 0.081]) paint(0, h, 0, 0.26, 0.012, 0.332, c)
      paint(-0.124, 0.043, 0, 0.021, 0.084, 0.328, c)
      for (const s of sides) {
        paint(s * 0.096, 0.088, 0, 0.004, 0.002, 0.275, cord)
        paint(0, 0.088, s * 0.139, 0.198, 0.002, 0.004, cord)
        paint(0.112, 0.089, s * 0.088, 0.049, 0.005, 0.015, brass)
        paint(0.135, 0.048, s * 0.088, 0.006, 0.082, 0.016, brass)
      }
      paint(0, 0.089, 0, 0.058, 0.003, 0.058, brass, [0, 0.785, 0])
      paint(0, 0.091, 0, 0.042, 0.002, 0.042, c, [0, 0.785, 0])
      note(0, 0.073, 0, 0.108, bookFor(41 + x * 72 + z * 193, 0.32))
    })
  }
  function quills(x, y, z) {
    sell(b, 'inkpot', () => {
      b.lathe(x, y, z, [[0, 0.055], [0.037, 0.062], [0.065, 0.045], [0.085, 0.049], [0.097, 0.039]], 0x2d514a, 12)
      band(x, y + 0.098, z, 0.045, 0.007, brass)
      band(x, y + 0.104, z, 0.033, 0.007, ink)
    }, { loose: true })
    for (const d of sides) sell(b, 'quill', () => {
      const length = d === 1 ? 0.324 : 0.254
      b.rod([x, y + 0.104, z], [x + d * 0.103, y + 0.104 + length, z], 0.0028, linen, 5)
      b.oval(x + d * 0.088, y + 0.041 + length, z, 0.029, 0.173, 0.009, linen, [0, 0, -d * 0.34])
    }, { loose: true })
  }
  // The daybook is open toward the window seat. Ruled in red, a brace in
  // the margin joins both entries to the same twelve pence.
  block(-2.454, -0.72, 2.068, 0.746, () => {
    table(2.068, 0.746, 0.968, oak)
    paint(0, 0.985, 0, 1.448, 0.024, 0.583, 0x58412a)
  })
  b.local(-2.49, 0, -0.69, PI, () => {
    paint(-0.124, 1.002, 0, 0.546, 0.014, 0.375, walnut)
    for (const x of [0, -0.254]) {
      paint(x, 1.018, 0, 0.249, 0.021, 0.359, linen)
      if (x === 0) print(1, x, 1.03, 0, 0.247, 0.35)
    }
    paint(-0.12, 1.032, 0.051, 0.012, 0.004, 0.323, brick)
  })
  quills(-2.777, 0.999, -0.687)
  for (let i = 0; i < 6; i++)
    band(-2.966 + 0.065 * cos(i), 1, -0.688 + 0.066 * sin(i), 0.026, 0.005, i % 3 ? 0xb8b1a0 : brass)
  volume(-1.89, 0.998, -0.736, 0.09, 0x6c3025)
  stool(-3.144, -1.342, 0.411, 0.398, -0.173)
  block(2.47, -0.707, 2.021, 0.697, () => {
    table(2.021, 0.697, 0.932, oak)
    for (let i = 0; i < 4; i++)
      parcel(-0.688 + i * 0.457, 0.932, 0, 0.345, 0.429, 0.154 + 0.108 * R(), 0.244 * R())
  })

  const height = 0.953
  block(-0.44, -3.24, 3.03, 0.84, () => {
    table(3.03, 0.84, height, oak, true)
    box(0, 0.469, 0.29, 2.841, 0.721, 0.075, walnut)
    for (let i = -2; i <= 2; i++) {
      box(0.553 * i, 0.484, 0.334, 0.536, 0.639, 0.033, moulding)
      box(0.553 * i, 0.484, 0.347, 0.452, 0.551, 0.036, oak)
      box(0.553 * i, 0.484, 0.38, 0.198, 0.198, 0.021, walnut, 'wood', [0, 0, 0.785])
    }
  })
  fabric(-0.043, height + 0.007, -3.231, 0.825, 0.014, 0.847, verdigris)
  fabric(-0.043, 0.671, -2.803, 0.825, 0.593, 0.022, verdigris)
  for (const s of sides) {
    fabric(-0.043 + s * 0.371, 0.666, -2.786, 0.019, 0.583, 0.011, brass)
    fabric(-0.043 + s * 0.371, height + 0.018, -3.228, 0.019, 0.01, 0.847, brass)
  }
  for (const y of [0.392, 0.438]) fabric(-0.043, y, -2.787, 0.823, 0.018, 0.014, brass)
  for (let j = 0; j < 29; j++)
    b.rod(
      [-0.434 + j * 0.028, 0.377, -2.807],
      [-0.436 + j * 0.028, 0.295 + 0.011 * sin(j), -2.785],
      0.008,
      j % 2 ? cord : verdigris,
      4,
    )
  for (let j = 0; j < 3; j++)
    volume(
      -1.366 + 0.027 * sin(j * 13),
      height + j * 0.091,
      -3.144 + 0.034 * sin(11 * j),
      0.248 * sin(j * 4),
      skins[j],
    )
  // A page marker rests between two books and curls over the front edge.
  b.face(
    [-1.4, 1.134, -2.924],
    [-1.362, 1.134, -2.918],
    [-1.354, 1.134, -3.065],
    [-1.392, 1.134, -3.065],
    brick,
    'cloth',
  )
  b.face(
    [-1.408, 1.06, -2.913],
    [-1.37, 1.046, -2.909],
    [-1.362, 1.134, -2.918],
    [-1.4, 1.134, -2.924],
    brick,
    'cloth',
  )
  parcel(-0.816, height, -3.149, 0.421, 0.493, 0.162, -0.112, true, 0x517787)
  parcel(0.816, height, -3.189, 0.344, 0.433, 0.093, 0.067)
  // Tilt both the display board and title leaf towards the customer's eye.
  box(0, 1.012, -3.175, 0.388, 0.077, 0.359, walnut)
  box(0, 1.2, -3.102, 0.346, 0.385, 0.041, oak, 'wood', [-0.536, 0, 0])
  paint(0, 1.21, -3.074, 0.242, 0.349, 0.021, linen, [-0.536, 0, 0])
  print(0, 0, 1.22, -3.055, 0.235, 0.345, 0.536)
  box(0, 1.049, -2.965, 0.38, 0.023, 0.068, moulding)
  for (const s of sides) dot(s * 0.15, 1.049, -2.928, 0.016)
  const focus = [0, 1.22, -3.055]
  note(...focus, 0.19, byId('venus-and-adonis-1593'))
  candle(-0.508, height, -3.317, 0.237, 1.86)
  m.hang(1.104, -1.309, 2.207, 1.79)

  // Behind the screen, tied gatherings and repeats of one unfinished sheet.
  block(-0.967, -6.693, 2.744, 0.995, () => table(2.744, 0.995, 0.878))
  parcel(-0.87, 0.878, -6.62, 0.442, 0.633, 0.042, 0, false)
  // The printed top sheet is free to turn and fold. See fold.js.
  parcel(-1.892, 0.878, -6.569, 0.369, 0.492, 0.168, 0.096, true, 0x507080)
  volume(-1.442, 0.878, -6.508, -0.23, brick)
  for (const [x, z, w, d, a] of [
    [-0.036, -6.73, 0.16, 0.073, 0.22],
    [-0.107, -6.654, 0.107, 0.039, -0.49],
    [-0.085, -6.74, 0.083, 0.108, 0.57],
  ]) {
    paint(x, 0.881 + 0.007 * Math.abs(a), z, w, 0.002, d, linen, [0, a, 0])
  }
  // A loose loop of packing cord beside the pamphlets.
  const turn = (t) => [-0.045 + 0.081 * cos(t), 0.882 + t * 0.00067, -6.432 + 0.06 * sin(t)]
  for (let n = 0; n < 19; n++) b.rod(turn(n * 0.59), turn((n + 1) * 0.59), 0.0034, cord, 4)
  b.rod(turn(19 * 0.59), [-0.107, 0.882, -6.54], 0.0034, cord, 4)
  b.rod([-0.107, 0.882, -6.54], [-0.196, 0.882, -6.52], 0.0034, cord, 4)
  for (let i = 0; i < 7; i++)
    b.local(0.224, 0.881 + 0.016 * i, -6.506, i === 6 ? -0.063 : (R() - 0.5) * 0.346, () => {
      paint(0, 0.006, 0, 0.178, 0.012, 0.249, linen)
      paint(0, 0.014, 0, 0.181, 0.003, 0.253, i % 2 ? 0x66837a : 0x829a83)
      paint(-0.089, 0.007, 0, 0.004, 0.016, 0.251, 0x50675c)
      for (const d of sides) paint(-0.084, 0.016, d * 0.063, 0.022, 0.002, 0.004, cord)
      if (i === 6) print(2, 0.005, 0.0166, 0.001, 0.145, 0.219)
    })
  for (let i = 0; i < 3; i++)
    b.rod(
      [-0.486 + 0.026 * i, 0.883, -6.658],
      [-0.389 + 0.023 * i, 0.887, -6.434],
      0.007,
      i === 1 ? 0x754827 : 0xe9cf9d,
      6,
    )
  candle(-0.271, 0.878, -6.901, 0.265, 2.4)
  shelf(2.049, -7.031, 2.829, 0.521, 4, 0.418, 0.434, (y, j) => {
    for (let i = 0; i < 5; i++) {
      const n = (j * 7 + i) % 6
      if (!n) continue
      const cover = n === 2 ? 0x956049 : n === 5 ? 0x627b87 : null
      parcel((i - 2) * 0.507, y, 0, 0.397, 0.426, 0.139 + n * 0.028, (R() - 0.5) * 0.177, n % 2 === 1, cover, true)
    }
  })
  m.crate(-3.015, -6.662, 1.309, 0.739, 0.611, PI / 2)
  parcel(-3.01, 0.611, -6.656, 0.563, 0.74, 0.183, 0.074)
  m.hang(-2.604, -5.835, 2.134, 1.72)
  return {
    title: 'Venus and Adonis',
    detail:
      'The imprint gives Richard Field’s name and the sign of the White Greyhound. Look for Shakespeare’s name at the foot of the dedication. This is a new setting of the title page.',
    source: 'Shakespeare Documented · Bodleian Arch. G. e. 31 (2)',
    url: 'https://shakespearedocumented.folger.edu/node/114',
    focus,
    view: [0.035, 1.48, -2.624],
  }
}
