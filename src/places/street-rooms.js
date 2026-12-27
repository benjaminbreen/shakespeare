import { setItem } from '../things/ware-batch.js'
import { fitting, coffer } from '../things/fittings.js'
// The signboard, door and shop opening are part of the street. Every
// dimension here is local to the room, measured from that street wall.
import { mark } from '../things/labels.js'
import { stock as sell, every, dealing } from '../things/stock.js'
import { Ware } from '../things/ware.js'
import { printed, unbound } from '../things/books.js'
import { foods, wares } from '../things/catalogue.js'
import { fish } from './goods.js'
import { candleFlame } from './wicks.js'
import { carving, field } from './joinery.js'
import { plate } from './plate.js'
import { orchard } from './produce.js'
import { scales, splitLoaf, standingCup } from './turnery.js'
import { panel } from './house-cloth.js'
import { newTrades, shelfPiece, counterPiece } from './trade-goods.js'

const { PI, sin, cos, min, max, floor, abs } = Math
const both = [-1, 1]
const iron = 0x34302e, brass = 0xcc8b34, gold = 0xf8cb65, pewter = 0xc1c2b7
const dark = 0x44251e, oak = 0x824728, edge = 0xa96431, ash = 0xd4a660
const cream = 0xffedc8, ink = 0x2a181a, rust = 0xc15d33, red = 0xa72c26
const dyes = [0xa23435, 0xb97120, 0x2e6683, 0x376a59, 0x763445, 0x718036]
const glaze = [0x487362, 0xa44c29, 0xb18235, 0x637236, 0xe6c490]

export function streetRoom(m, tools) {
  const { D, W, L, flip, o, pick, hang } = m
  const s = o.doorX ? -Math.sign(o.doorX) : flip
  const theme = { ...m, ...tools, s, pattern: (o.seed >>> 6) % 3, dye: pick(dyes), trim: pick([cream, gold, ash]) }
  hang(s * min(0.78, L * 0.47), -min(1.82, D * 0.39), 2.085, 3.6)
  // Plaited matting wears at the entrance. A costly carpet hangs
  // across a merchant's table, safely above muddy shoes.
  const household = o.trade === 'house' || o.trade === 'inn'
  const dry = ['mercer', 'weaver', 'cloth', 'stationer', 'goldsmith'].includes(o.trade)
  if (D > 4.65 && (household || dry && W > 4.3 && o.seed % 3 !== 0)) {
    const u = min(W * 0.234, household ? 1.29 : 0.87)
    const v = min(D * (household ? 0.33 : 0.26), 2.76)
    const z = -min(0.35 * D, 3.53)
    // Bind strips of similar width together so the rushes keep the
    // same scale in a large tavern as on a narrow shop floor.
    fitting(m.b,'rug',0,.02,z,{w:2*u,d:v,h:.04})
    const strips = Math.ceil(2 * u / 1.18)
    const straw = [0xf7e5be, 0xcab892, 0xfff4de, 0xe9e6bb][(o.seed >>> 8) & 3]
    for (let i = 0; i < strips; i++) {
      const l = -u + 2 * u * i / strips
      const r = l + 2 * u / strips - .004
      panel(m.b, 8, [[l, .013, z - v / 2], [r, .013, z - v / 2],
        [r, .013, z + v / 2], [l, .013, z + v / 2]], 0, 1, 0, 1, straw)
    }
  }
  if (o.trade === 'inn') return W >= 5.75 && D >= 6.6 ? taproom(theme) : aleBench(theme)
  if (o.trade === 'house') return W >= 3.4 && D >= 5.2 ? home(theme) : lodging(theme)
  return dealing({ trade: [o.name, o.trade].join(' '), wealth: o.wealth }, () => shop(theme))
}

// A warm hearth behind the long table or family supper. Its two planes of
// fire and the mantle take their height from the raised oven or pot hook.
function fire(m, oven = false) {
  const { b, K, hearth, jug, pick, bowl } = m
  hearth(m, oven)
  const y = oven ? 0.926 : 0.169
  // A painted panel over the chimney, a pair of fire dogs and split
  // billets. Keep the front edge of the mantel clear of the chimney back.
  if (!oven) {
    const sun = m.o.name === 'The Sun'
    const width = sun ? 0.882 : 1.326, z = K + 1.467
    m.box(0, 2.103, z, width + 0.159, 1.01, 0.083, dark)
    m.box(0, 2.103, z + 0.04, width + 0.081, 0.922, 0.029, brass)
    m.box(0, 2.103, z + 0.059, width + 0.035, 0.889, 0.024, oak)
    const picture = sun ? 3 : m.o.trade === 'inn' || (m.o.seed & 8) ? m.pattern : 4
    panel(b, picture, [[-width / 2, 2.523, z + 0.074], [width / 2, 2.523, z + 0.074],
      [width / 2, 1.683, z + 0.074], [-width / 2, 1.683, z + 0.074]])
    for (const j of both) {
      const x = j * 0.516
      b.lathe(x, y, K + 1.338, [[0, 0.061], [0.041, 0.061], [0.12, 0.028], [0.29, 0.018], [0.33, 0.043]], iron, 8)
      b.ball(x, y + 0.365, K + 1.338, 0.09, 0.114, 0.09, brass)
      b.rod([x, y + 0.124, K + 1.337], [x, y + 0.124, K + 0.731], 0.026, iron)
    }
    m.box(0, y + 0.182, K + 1.267, 1.158, 0.101, 0.111, 0x411e11, 'wood', [0.31, 0.014, 0])
    for (let i = 0; i < 9; i++)
      m.box(-0.483 + i * 0.116, y + 0.192 + 0.01 * sin(i), K + 1.326, 0.067, 0.008, 0.006, 0xff6714, 'flame', [0, 0, 0.15 * sin(i)])
  }
  for (const j of both) {
    jug(j * 0.92, y + 1.262, K + 1.523, 0.86, pick(glaze), true)
    bowl(j * 0.535, y + 1.262, K + 1.534, 0.104, pick(glaze), null, true)
  }
}

// The embroidered border follows the folds in the hanging.
export function hanging({ b, box, dye, trim, pattern }, x, z, a, width) {
  fitting(b,'hanging',x,1.7,z,{w:width,d:.095,h:1.43,yaw:a})
  b.local(x, 0, z, a, () => {
    box(0, 2.44, 0, width + 0.14, 0.06, 0.07, oak)
    const fold = pattern === 10 ? 0.022 : 0.054
    const p = (t, h) => [width * (t - 0.5), h + 0.026 * cos(t * 10 * PI), fold * sin(t * 10 * PI)]
    for (let i = 0; i < 30; i++) {
      const l = i / 30, r = (i + 1) / 30, u = (l + r) / 2
      const stripe = (bottom, top, color) =>
        b.face(p(l, bottom), p(r, bottom), p(r, top), p(l, top), color, 'cloth')
      stripe(1.05, 1.08, trim)
      stripe(1.08, 1.21, dye)
      stripe(1.21, 1.23, trim)
      panel(b, pattern, [p(l, 2.28), p(r, 2.28), p(r, 1.23), p(l, 1.23)], l, r)
      stripe(2.28, 2.34, trim)
      stripe(2.34, 2.44, dye)
      if (pattern !== 10 && i % 2) b.rod(p(u, 1.05), p(u, 0.96), 0.01, trim, 4)
    }
  })
}

function loaf({ b, o }, x, y, z, r, small = false) {
  setItem(b, o, 'bread', x, y, z, () => {
    splitLoaf(b, x, y, z, r, small)
    return mark(b, x, y + r * .44, z, r, foods.bread)
  }, { r, h: r * .78 })
}

function supper(m, x, z) {
  m.box(x, 0.012, z, 0.395, 0.024, 0.326, ash)
  m.bowl(x, 0.024, z, 0.129, m.pick(glaze), 0xb5752d, false, () => {
    for (let i = 0; i < 6; i++)
      m.b.oval(x + 0.09 * m.R() - 0.045, 0.088, z + 0.12 * m.R() - 0.06, 0.032, 0.009, 0.021, 0x697539)
  })
  m.b.rod([x + 0.157, 0.035, z + 0.136], [x + 0.165, 0.035, z - 0.07], 0.007, pewter)
  m.b.oval(x + 0.165, 0.036, z - 0.091, 0.051, 0.018, 0.076, pewter)
}

function board({ b, box, band, R }) {
  box(0, 0.02, 0, 0.49, 0.04, 0.49, dark)
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
    const x = (i - 3.5) * 0.055, z = (j - 3.5) * 0.055
    b.face([x-.0275,.042,z-.0275], [x+.0275,.042,z-.0275], [x+.0275,.042,z+.0275], [x-.0275,.042,z+.0275],
      (i + j) % 2 ? ash : 0x633425)
    if ((i + j) % 2 || R() > 0.41) continue
    band(x, 0.051, z, 0.021, 0.015, j < 4 ? red : cream, 8)
  }
  for (let i = 0; i < 3; i++)
    band(-0.305, 0.008 + 0.016 * i, 0.127, 0.021, 0.016, red, 8)
}

function taproom(m) {
  const { b, L, D, K, s, block, table, box, stool, hang, R, pick, candle, cupboard, tub, cup, jug, bartmann } = m
  fire(m)
  const z = -D / 2 + 0.13, x = s * (L - 1.226)
  const length = min(D - 4.35, 3.56)
  // The ballad seller has left a sheet on the oak rail. A painted
  // river view hangs above the benches, out of reach of the customers.
  b.local(s * (L - 0.147), 1.844, z, -s * PI / 2, () => {
    box(0, 0, 0, 1.503, 0.79, 0.068, dark)
    box(0, 0, 0.034, 1.425, 0.713, 0.022, edge)
    panel(b, 4, [[-0.682, 0.325, 0.047], [0.682, 0.325, 0.047], [0.682, -0.325, 0.047], [-0.682, -0.325, 0.047]])
    for (const sign of both) {
      box(sign * 0.894, 0.082, 0.013, 0.204, 0.271, 0.018, oak)
      b.rod([sign * 0.894, 0.022, 0.018], [sign * 0.894, 0.081, 0.222], 0.026, iron)
      b.lathe(sign * 0.894, 0.072, 0.222, [[0, 0.027], [0.064, 0.117], [0.078, 0.106]], brass, 9)
      m.band(sign * 0.894, 0.204, 0.222, 0.032, 0.146, cream, 7)
      candleFlame(b, sign * 0.894, 0.277, 0.222, 0.064)
    }
  })
  const split = length > 2.86 && R() < 0.5
  const game = R() < 0.6
  const cz = split ? z + length / 4 + 0.09 : z + 0.23
  // Sitting down to supper or coming back for the rest of a game.
  for (const centre of split ? [cz, 2 * z - cz] : [z]) {
    const d = split ? length / 2 - 0.18 : length
    m.tableBlock(x, centre, 1.086, d, .837, () => {
      table(1.086, d, 0.837, oak, !split)
      b.local(0, 0.837, 0, 0, () => {
        if (centre >= z) {
          b.local(0, 0, cz - centre, -0.063, () => {
            if (game) board(m)
            else {
              bartmann(m, 0, 0, 0)
              loaf(m, -s * 0.275, 0, 0.1, 0.105)
            }
            cup(s * 0.381, 0, 0.153)
            cup(-s * 0.379, 0, -0.19, rust)
          })
        }
        if (centre <= z) {
          supper(m, -s * 0.228, -d / 2 + 0.28)
          jug(s * 0.234, 0, -d / 2 + 0.234, 1.26, pick(glaze))
          if (d > 2.78) {
            supper(m, s * 0.19, d * 0.39)
            loaf(m, -s * 0.179, 0, d * 0.39, 0.122)
          }
        }
      })
    })
    for (const sign of both)
      stool(x + sign * 0.835, centre, 0.413, split ? 0.54 : d - 0.29)
  }
  candle(x + s * 0.337, 0.837, split ? cz - 0.409 : z + length / 2 - 0.194, 0.28, 1.86)
  // The drawer has the casks to hand. Room to pass between the benches
  // and the rail runs straight back from the threshold.
  const rail = -s * (L - 0.64)
  const size = min(2.79, D - 5.07)
  m.tableBlock(rail, z, 0.843, size, 1.015, () => {
    table(0.843, size, 1.015, dark)
    for (let j = 0; j < 5; j++) {
      const v = (j / 4 - 0.5) * (size - 0.19)
      box(s * 0.38, 0.481, v, 0.056, 0.809, 0.057, edge)
      cup(s * 0.18, 1.015, v, pick([pewter, rust]))
    }
    box(s * 0.332, 0.457, 0, 0.064, 0.837, size - 0.087, oak)
    box(s * 0.41, 0.824, 0, 0.075, 0.043, size, ash)
    jug(-s * 0.13, 1.015, 0.23, 1.3, pick(glaze))
    b.local(-s * 0.172, 1.019, -0.309, 0.119, () => {
      panel(b, 5, [[-0.157, 0, -0.231], [0.157, 0, -0.231], [0.157, 0, 0.231], [-0.157, 0, 0.231]])
      mark(b, 0, 0.01, 0, 0.168, wares.ballad)
      for (let i = 0; i < 4; i++) {
        const u = 0.089 * sin(i * 2), v = 0.071 * cos(i * 2) + 0.095
        b.cyl(u, 0.004, v, 0.019, 0.019, 0.007, i ? pewter : brass, 9, null, 'metal')
      }
    })
  }, false)
  hanging(m, -s * (L - 0.178), z, s * PI / 2, size - 0.26)
  for (const j of [0, 1]) {
    const x = -s * (L - 0.61 - j * 0.69)
    if (abs(x) < 1.72 || (m.o.yardX != null && abs(x-m.o.yardX)<1)) continue
    tub(x, K + 0.64, 1.05)
    mark(b, x, 0.45, K + 0.64, 0.37, foods.beer)
  }
  if (D > 7.4) tub(rail, z + size / 2 + 0.44, 0.985)
  cupboard(s * (L - 0.395), K + 0.934, -s * PI / 2)
  hang(rail + s * 0.28, z, 1.92, 3.18)
  return {
    seats: both.map((side) => [x + side * 0.835, split ? 2 * z - cz : z - 0.46, -side * PI / 2]),
    title: game ? 'A game of draughts' : 'One jug between two',
    detail: game
      ? 'Three red men lie in a little tower beside the board. Someone has left a cup on each side.'
      : 'There are two cups and one small loaf. A bearded face looks out from the neck of the jug.',
    view: [x - s * 0.628, game ? 1.537 : 1.165, cz + 0.45],
    focus: [x, game ? 0.881 : 0.971, cz],
  }
}

// Make the coverlet turn over the sides of the mattress and drape past
// the end. A high bed gets a canopy and gathered curtains at its head.
export function bed(m, x, z, canopy) {
  const { b, box, block, post, dye, trim } = m
  block(x, z, 1.31, 2.11, () => {
    fitting(b,'bed',0,.66,0,{w:1.3,d:2.04})
    box(0, 0.386, 0, 1.213, 0.144, 2.01, oak)
    box(0, 0.542, 0, 1.156, 0.18, 1.91, cream, 'cloth')
    box(0, 0.729, -0.976, 1.17, 0.91, 0.062, dark)
    for (let j = -1; j <= 1; j++) {
      box(j * 0.352, 0.878, -0.93, 0.307, 0.508, 0.044, edge)
      field(b, j * 0.352, 0.878, -0.904, 0.298, 0.486, oak)
      if (canopy || !j) carving(b, j * 0.352, 0.884, -0.903, 0.122)
    }
    for (const s of both) {
      b.ball(s * 0.241, 0.69, -0.699, 0.52, 0.164, 0.417, cream, [0.061, s * 0.092, 0])
      for (const e of both) {
        const h = canopy ? 2.17 : e < 0 ? 1.23 : 0.75
        post(s * 0.59, e * 0.98, 0, h, 0.098, oak)
        b.ball(s * 0.59, h, e * 0.98, 0.142, 0.19, 0.142, edge)
      }
    }
    const cloth = (i, j) => {
      const u = min(1, max(-1, (i - 6) / 5)), t = min(j, 15) / 15
      return [u * (0.58 + (i === 0 || i === 12 ? 0.054 : 0)),
        0.658 + 0.012 * sin(i * 2.07 + j * 0.57) - (i === 0 || i === 12 || j === 16 ? 0.28 : 0),
        -0.489 + t * 1.457 + (j === 16 ? 0.044 : 0)]
    }
    for (let i = 0; i < 12; i++) for (let j = 0; j < 16; j++)
      b.face(cloth(i, j), cloth(i + 1, j), cloth(i + 1, j + 1), cloth(i, j + 1), [0, 10, 12].includes(j) ? trim : dye, 'cloth')
    if (canopy) {
      for (const j of both) {
        for (const h of [0.908, 1.639, 1.773])
          b.lathe(j * 0.59, h, 0.98, [[0, 0.072], [0.036, 0.091], [0.071, 0.071]], edge, 8)
        for (let i = 0; i < 6; i++) {
          const u = j * (0.588 - 0.041 * i)
          b.cyl(u, 1.097, 0.977 + 0.036 * cos(i * PI), 0.034, 0.054, 1.556, dye, 7, null, 'cloth')
          m.band(u, 1.174, 0.977 + 0.036 * cos(i * PI), 0.051, 0.056, gold, 7)
        }
      }
      panel(b, m.pattern, [[-0.65, 2.035, 1.046], [0.65, 2.035, 1.046],
        [0.65, 1.891, 1.046], [-0.65, 1.891, 1.046]], 0, 1, 0.09, 0.35)
      for (const side of both) {
        const x = side * 0.658
        for (let i = 0; i < 3; i++) {
          const z = (i - 1.5) * 0.693
          panel(b, m.pattern, [[x, 2.034, z], [x, 2.034, z + 0.693], [x, 1.891, z + 0.693], [x, 1.891, z]], 0, 1, 0.09, 0.35)
        }
      }
      box(0, 2.082, 0, 1.289, 0.11, 2.071, dark)
      box(0, 1.948, 0, 1.308, 0.175, 2.086, dye, 'cloth')
      box(0, 1.869, 0, 1.31, 0.035, 2.09, trim, 'cloth')
      for (const j of both) for (let i = 0; i < 5; i++)
        b.cyl(j * (0.58 + 0.026 * cos(i * PI)), 1.132, -0.822 + i * 0.093, 0.071, 0.059, 1.57, dye, 7, null, 'cloth')
    }
  }, 0, canopy)
}

function home(m) {
  const { b, s, W, D, L, K, stool, cupboard, table, block, crate, jug, candle, herbs, pick, R } = m
  fire(m)
  const z = -(D / 2 - 0.015), x = s * (L - 0.722)
  const d = min(1.97, D - 4.34)
  const writing = W > 4 && R() < 0.44
  if (D > 7.6 && W > 4.6) {
    // A painted cloth above the linen chest, suspended between the posts.
    const span = min(1.65, D * 0.172)
    const cloth = { ...m, pattern: 10 }
    hanging(cloth, -s * (L - 0.177), -D * 0.394, s * PI / 2, span)
    if (D > 10) hanging({ ...m, pattern: (m.pattern + 1) % 3 }, -s * (L - 0.177), -D * 0.59, s * PI / 2, span)
    if (W > 6) m.hang(-s * (L - 1.66), -D * 0.468, 2.08, 2.05)
  }
  m.tableBlock(x, z, 0.966, d, .815, () => {
    table(0.966, d, 0.815, oak, writing)
    b.local(0, 0.815, 0, -s * PI / 2, () => {
      if (d > 1.42) {
        const u = s * 0.518
        if (writing) {
          for (let i = 0; i < 3; i++) {
            m.box(u, 0.031 + i * 0.066, 0.05, 0.281, 0.053, 0.327, cream, 'base')
            m.box(u, 0.062 + i * 0.066, 0.05, 0.295, 0.013, 0.342, i === 1 ? edge : dark)
          }
        } else m.cup(u, 0, 0.071)
      }
      if (writing) letter(m)
      else {
        supper(m, 0, 0.113)
        jug(-0.182, 0, -0.211, 1.04, pick(glaze))
        loaf(m, 0.123, 0, -0.173, 0.118)
      }
    })
  }, !writing)
  candle(x + s * 0.348, 0.815, z + d / 2 - 0.146, 0.18)
  if (W > 4.64) stool(x - s * 0.789, z + 0.111)
  if (W > 4.6 && D > 6.33) {
    bed(m, -s * (L - 0.827), K + 2.879, R() < 0.55)
    if (D > 7.7) {
      const cx = -s * (L - 0.917), cz = K + 4.41
      block(cx,cz,1.36,.628,()=>coffer(b,0,0,0,1.36,.628))
    }
  } else if (W > 3.6) cupboard(-s * (L - 0.392), z, s * PI / 2)
  if (W > 5.3 && D > 6.3) cupboard(s * (L - 0.396), K + 0.941, -s * PI / 2)
  herbs(s * (L - 0.372), 2.145, z, 5)
  if (W > 5.2) hanging(m, s * (L - 0.171), z, -s * PI / 2, d * 0.81)
  return {
    title: writing ? 'A letter to go' : 'Supper for one',
    detail: writing
      ? 'A quill rests beside a folded letter. The seal is still bright red.'
      : 'Someone has dished up a little broth and left the spoon beside it. The loaf is still whole.',
    view: [x - s * 0.856, 1.524, z + 0.207],
    focus: [x, 0.893, z],
  }
}

function letter({ box, b, band }) {
  box(0, 0.002, 0.064, 0.337, 0.004, 0.218, cream, 'base')
  panel(b, 11, [[-0.168,0.005,-0.045],[0.168,0.005,-0.045],[0.168,0.005,0.173],[-0.168,0.005,0.173]])
  box(-0.07, 0.009, 0.132, 0.179, 0.009, 0.097, 0xf6d79e, 'base', [0, -0.156, 0])
  band(-0.07, 0.016, 0.132, 0.024, 0.008, red)
  band(-0.07, 0.021, 0.132, 0.017, 0.002, 0x731f18)
  b.lathe(0.172, 0, -0.132, [[0, 0.057], [0.071, 0.048], [0.083, 0.027], [0.094, 0.029], [0.094, 0.02]], ink)
  b.rod([0.171, 0.008, 0.148], [0.261, 0.025, -0.159], 0.003, ash, 5)
  for (let i = 0; i < 16; i++) {
    const u = i / 16, x = 0.202 + u * 0.059, z = 0.042 - u * 0.201
    const d = 0.028 * sin(PI * u)
    b.rod([x - d, 0.015 + u * 0.01, z - 0.036], [x, 0.015 + u * 0.01, z], 0.0061, cream, 4)
    b.rod([x + d, 0.015 + u * 0.01, z - 0.029], [x, 0.015 + u * 0.01, z], 0.0058, cream, 4)
  }
  mark(b, 0.218, 0.025, 0, 0.08, wares.quill)
  mark(b, 0.17, 0.05, -0.132, 0.058, wares.ink)
  mark(b, 0, 0.01, 0.065, 0.148, wares.paper)
}

function shop(m) {
  const { o, b, box, block, R, W, L, K, D, s, table, candle, shelf, stool, tub, crate, herbs, hang, clothDrop } = m
  const { trade } = o
  const oven = trade === 'bakehouse' && D >= 6.4 && W > 3.79
  const loom = trade === 'weaver' && D >= 6.2
  const cloth = trade === 'mercer' || trade === 'cloth'
  const generous = D >= 5.35
  const w = min(W - 0.94, 1.79 + W * (0.099 + 0.07 * R()))
  const x = s * (L - w / 2 - 0.2) * (0.19 + R() * 0.74)
  const offset = oven ? 2.43 : loom ? 2.1 : generous ? min(2.53, D * (0.28 + R() * 0.071)) : D > 4.17 ? 1.14 : 0.655
  const z = K + min(offset, D * 0.5 - 0.981)
  const h = trade === 'fish' ? 0.795 : 0.93
  const fine = ['goldsmith', 'stationer', 'mercer'].includes(trade)

  if (oven) fire(m, true)
  else if (loom) warp(m)
  else if (cloth && D > 4.17) {
    const span = min(3.54, W - 0.99)
    box(0, 2.486, K + 0.21, span + 0.14, 0.056, 0.052, dark)
    for (const j of [-1, 0, 1])
      clothDrop(m, j * span / 3, 2.47, K + 0.26, span * 0.32, 1.29 + R() * 0.78, j ? m.pick(dyes) : m.dye)
  } else if (D > 4.17) {
    const sw = min(3.55, W - 1.11)
    shelf(0, K + 0.354, sw, 0.42, 4, 0.485, 0.438, (y, j, w) => stock(m, y, j, w))
  } else hanging(m, 0, K + 0.144, 0, W - 1.14)

  let vignette
  m.tableBlock(x, z, w, 0.828, h, () => {
    table(w, 0.828, h, fine ? dark : oak, fine)
    if (fine || cloth) {
      const design = fine ? 6 + (o.seed & 1) : m.pattern
      box(0, h + 0.01, 0, w * 0.714, 0.02, 0.83, m.dye, 'cloth')
      if (fine) panel(b, design, [[-w*0.357,h+0.0206,-0.415],[w*0.357,h+0.0206,-0.415],
        [w*0.357,h+0.0206,0.415],[-w*0.357,h+0.0206,0.415]], 0, 1, 0, 0.61)
      const edge = (t, v) => [w * 0.714 * (t - 0.5), h + 0.02 - v * (0.532 + 0.012 * sin(t * 31)),
        0.416 + v * (0.032 + 0.022 * sin(t * 43))]
      for (let j = 0; j < 24; j++) {
        const u = j / 24, v = (j + 1) / 24
        panel(b, design, [edge(u, 0), edge(v, 0), edge(v, 1), edge(u, 1)], u, v, fine ? 0.61 : 0, 1)
        const end = edge((u + v) / 2, 1)
        b.rod(end, [end[0], end[1] - 0.061, end[2] + 0.003], 0.008, m.trim, 4)
      }
    }
    b.local(0, h + (fine || cloth ? 0.02 : 0), 0, 0, () => { vignette = display(m) })
  }, trade === 'potter' || trade === 'bakehouse')
  candle(x - s * (w / 2 - 0.134), h, z - 0.242, 0.225, 2.5)
  if (generous) hang(x + s * 0.33, z + 0.365, 2.036, 2.9)
  if (['bakehouse', 'grocer', 'house', 'fruit'].includes(trade)) herbs(x + s * 0.49, 2.291, z - 0.245, 5)

  // Allow a clear turn just inside even the narrowest goldsmith's stall.
  // Side cases end before the counter. Broad shops have a second bank of
  // goods or a packing chest below the opposite wall.
  const space = -z - 2.8
  if (space >= 1.14) {
    const span = min(2.51, space - 0.09)
    const cz = -2.13 - span / 2
    shelf(s * (L - 0.39), cz, span, 0.457, 4, 0.395, 0.449, (y, j, width) => stock(m, y, j, width), -s * PI / 2)
    if (W >= 4.17) {
      if (trade === 'fish' || trade === 'bakehouse') {
        tub(-s * (L - 0.564), cz, 1.035)
        if (span > 2.15) tub(-s * (L - 0.564), cz - 0.676, 0.821)
      } else {
        crate(-s * (L - 0.564), cz, min(span, 1.42), 0.675, 0.624, s * PI / 2)
        hanging(m, -s * (L - 0.18), cz, s * PI / 2, min(span, 1.64))
        b.local(-s * (L - 0.564), 0.625, cz, s * PI / 2, () => {
          if (trade === 'stationer') {
            for (const j of both) b.local(j * 0.211, 0, 0, j * 0.112, () => sell(b, 'sheets', () => {
              box(0, 0.026, 0, 0.326, 0.052, 0.432, cream, 'base')
              panel(b, 5, [[-0.163, 0.054, -0.216], [0.163, 0.054, -0.216], [0.163, 0.054, 0.216], [-0.163, 0.054, 0.216]])
            }, { thing: unbound }))
          } else if (trade === 'goldsmith') {
            goblet(m, -0.241, 0, 0.019, pewter)
            goblet(m, 0.241, 0, 0.019, brass)
            m.bowl(0, 0, 0.082, 0.123, 0x875339)
          } else if (trade === 'weaver' || cloth) {
            for (let j = 0; j < 3; j++) fold(m, -0.147, 0.086 * j, 0, 0.541, dyes[j + m.pattern])
            for (const u of [0.245, 0.401]) {
              m.band(u, 0.112, 0, 0.061, 0.215, m.dye, 9)
              for (const v of [0.009, 0.22]) m.band(u, v, 0, 0.074, 0.018, ash, 9)
            }
          } else if (newTrades.includes(trade)) {
            for (const j of both) shelfPiece(m, j * 0.24, 0, m.pattern + (j > 0), 0.36)
          } else {
            m.jug(-0.201, 0, -0.03, 1.13, glaze[m.pattern])
            m.bowl(0.211, 0, 0.063, 0.153, rust)
          }
        })
      }
    }
  }
  // Leave space to work in front of the oven and the standing loom.
  const seller = !oven && !loom && generous && z - K > 1.74
    ? [x + s * 0.377, z - 0.821, -s * 0.17] : null
  if (W > 5.3 && generous) {
    const seat = min(L - 0.965, s * x + w / 2 - 0.27)
    stool(s * seat, z + 0.78, 0.458, 0.403, -s * 0.14, { back: 0.31 - D, front: -o.doorWidth - 0.22 })
  }
  return {
    seller, title: vignette[0], detail: vignette[1],
    view: [x - s * 0.214, h + 0.78, z + 1.104],
    focus: [x, h + (trade === 'goldsmith' ? 0.291 : 0.122), z],
  }
}

const volume = (m, ...a) => sell(m.b, 'book', () => spine(m, ...a), { thing: printed })
function spine(m, x, y, z, w, h, color) {
  const { box, b } = m
  box(x, y + h / 2, z, w, h, 0.189, color, 'base')
  for (const v of [0.18, 0.28, 0.79]) {
    const u = y + h * v
    b.wall([x - w/2, z + 0.095], [x + w/2, z + 0.095], u, u + 0.005, brass, 'metal')
  }
  b.face([x-0.012, y+h*0.56, z+0.095], [x, y+h*0.56-0.019, z+0.095],
    [x+0.012, y+h*0.56, z+0.095], [x, y+h*0.56+0.019, z+0.095], gold, 'metal')
  b.face([x-w*0.41, y+h+0.0004, z-0.09], [x+w*0.41, y+h+0.0004, z-0.09],
    [x+w*0.41, y+h+0.0004, z+0.081], [x-w*0.41, y+h+0.0004, z+0.081], cream, 'base')
}

const fold = (m, x, y, z, w, color) => sell(m.b, 'piece', () => length(m, x, y, z, w, color), { color })
function length({ box, b }, x, y, z, w, color) {
  box(x, y + 0.041, z, w, 0.082, 0.306, color, 'cloth')
  b.cyl(x, y + 0.041, z + 0.15, 0.041, 0.041, w, color, 8, [0, 0, PI / 2], 'cloth')
  for (const s of both) box(x + s * (w / 2 - 0.041), y + 0.041, z, 0.014, 0.087, 0.397, cream, 'cloth')
}

function goblet({ b, o }, x, y, z, color, onShelf = false, jewels) {
  setItem(b, o, 'goblet', x, y, z, () => {
    standingCup(b, x, y, z, color, onShelf)
    jewels?.()
    return mark(b, x, y + .117, z, .102, wares.plate)
  }, { color })
}

function stock(m, y, j, w) {
  const { b, o, box, pick, R, bowl, jug } = m
  const n = max(1, floor(w / 0.401))
  for (let i = 0; i < n; i++) {
    const x = w * ((i + 0.5) / n - 0.5)
    // Leave a gap here and there in a long run of goods.
    const slot = (i * 7 + j * 3 + (o.seed >>> 3)) % 13
    if (n >= 4 && slot === 0) continue
    if (newTrades.includes(o.trade)) {
      shelfPiece(m, x, y, slot + j, min(0.36, w / n - 0.04))
      continue
    }
    switch (o.trade) {
      case 'stationer':
        if (R() < 0.27) {
          for (let k = 0; k < 4; k++) {
            const turn = R() * 0.14
            sell(b, 'sheets', () => box(x, y + 0.029 + k * 0.058, 0, 0.286, 0.056, 0.247, k % 2 ? ash : cream, 'base', [0, turn, 0]), { thing: unbound })
          }
        } else for (let k = 0; k < 4; k++)
          volume(m, x + 0.091 * (k - 1.5), y, 0.041, 0.088, 0.193 + R() * 0.134, pick([dark, red, oak, rust, m.dye]))
        break
      case 'goldsmith': {
        const choice = (i + 2*j + slot) % 6
        if (choice < 2) sell(b, 'charger', () => plate(b, x, y, -0.024, 0.946, choice ? gold : pewter, 3))
        else if (choice < 4) sell(b, choice === 2 ? 'goblet' : 'covered', () => plate(b, x, y, 0, 0.925, choice === 3 ? brass : pewter, choice - 2))
        else if (choice === 4) sell(b, 'salt', () => plate(b, x, y, 0, 1, pewter, 2))
        else goblet(m, x, y, 0, brass, true)
        break
      }
      case 'bakehouse': loaf(m, x, y, 0, 0.131 + R() * 0.051, true); break
      case 'cloth': case 'mercer': case 'weaver':
        for (let k = 0, h = 2 + floor(R() * 3); k < h; k++) fold(m, x, y + k * 0.084, 0, w / n - 0.051, pick(dyes))
        break
      case 'fruit':
        bowl(x, y, 0, 0.174, pick(glaze), 0xb78737, true)
        for (let k = 0; k < 5; k++)
          b.ball(x + sin(k * 1.257) * 0.077, y + 0.127, cos(k * 1.257) * 0.077, 0.099, 0.106, 0.099, pick([gold, red, 0xbdb54c]), null, 6)
        break
      default:
        if ((i + j) % 3) jug(x, y, 0.032, 0.575 + R() * 0.457, pick(glaze), true)
        else bowl(x, y, 0, 0.163, pick(glaze), null, true)
    }
  }
}

// A narrow loom, its warp already divided about the two heddles.
function warp(m) {
  const { b, box, K, block, post, dye, trim } = m
  block(0, K + 0.88, 2.128, 1.425, () => {
    mark(b, 0, 1.11, 0, 0.88, wares.loom)
    for (const s of both) {
      for (const v of both) {
        post(0.938 * s, v * 0.63, 0, 2.097, 0.108, oak)
        b.beam([0.938 * s, 1.62, v * 0.63], [s * 0.635, 1.993, v * 0.63], 0.088, 0.08, edge)
      }
      box(0.938 * s, 2.053, 0, 0.144, 0.119, 1.406, dark)
      box(0, 2.064, s * 0.63, 2.091, 0.114, 0.118, edge)
      box(0, 0.098, s * 0.63, 2.099, 0.154, 0.147, dark)
      box(0.151 * s, 0.19, 0.175, 0.097, 0.056, 0.994, edge, 'wood', [-0.115, 0, 0])
      b.cyl(0, 0.871, s * 0.63, 0.069, 0.069, 2.1, oak, 10, [0, 0, PI / 2])
      b.cyl(0, 0.871, s * 0.63, 0.13, 0.13, 1.422, s > 0 ? dye : cream, 12, [0, 0, PI / 2], 'cloth')
      for (const y of [0.916, 1.415, 2.031]) box(0, y, s * 0.112, 1.825, 0.058, 0.08, ash)
      for (let i = 0; i < 29; i++) {
        const x = ((i - 14) + s * 0.25) * 0.048
        b.rod([x, 1, -0.63], [x, 1.198 + s * 0.09, s * 0.112], 0.006, cream, 3)
        b.rod([x, 1.198 + s * 0.09, s * 0.112], [x, 1.129, 0.334], 0.006, cream, 3)
        b.rod([x, 0.92, s * 0.112], [x, 1.416, s * 0.112], 0.0035, ash, 3)
      }
      for (const v of both) b.rod([v * 0.823, 0.915, s * 0.112], [v * 0.823, 2.045, s * 0.112], 0.012, cream)
      b.beam([s * 0.624, 1.135, 0.334], [s * 0.624, 1.008, 0.674], 0.019, 0.019, trim, 'cloth')
    }
    b.face([-0.7, 1.129, 0.334], [0.7, 1.129, 0.334], [0.7, 1.004, 0.674], [-0.7, 1.004, 0.674], dye, 'cloth')
  }, 0, true)
}

function display(m) {
  const { o, b, box, bowl, jug, s, pick, dye, R } = m
  if (newTrades.includes(o.trade)) return counterPiece(m)
  switch (o.trade) {
    case 'stationer':
      letter(m)
      b.local(-0.497 * s, 0.005, 0.051, -0.127, () => {
        panel(b, 5, [[-0.151, 0, -0.221], [0.151, 0, -0.221], [0.151, 0, 0.221], [-0.151, 0, 0.221]])
        mark(b, 0, 0, 0, 0.157, wares.ballad)
      })
      for (let i = 0; i < 5; i++) {
        const v = i * 0.053
        b.local(0.518 * s, v, 0, sin(i * 3.97) * 0.129, () => sell(b, 'book', () => {
          const color = pick([dark, red, oak])
          box(0, 0.003, 0, 0.247, 0.006, 0.327, color, 'base')
          box(0, 0.026, 0, 0.239, 0.04, 0.318, cream, 'base')
          for (const t of [0.014, 0.021, 0.039])
            b.wall([-0.114, 0.1594], [0.118, 0.1594], t, t + 0.001, 0xc99c62, 'base')
          box(0, 0.05, 0, 0.247, 0.008, 0.327, color)
          box(-0.119, 0.025, 0, 0.017, 0.051, 0.327, color)
          if (i === 4) {
            panel(b, 12, [[-0.122,0.055,-0.162],[0.122,0.055,-0.162],
              [0.122,0.055,0.162],[-0.122,0.055,0.162]])
          }
        }, { thing: printed }))
      }
      return ['A folded letter', 'Five books lie ready for the carrier. A folded letter with a red seal waits beside them.']
    case 'goldsmith': {
      sell(b, 'scales', () => scales(m))
      // A tray of loose stones and a short strand of pearls.
      b.local(-s * 0.546, 0, 0.058, 0.103, () => sell(b, 'jewels', () => {
        box(0, 0.016, 0, 0.267, 0.033, 0.34, brass, 'metal')
        box(0, 0.034, 0, 0.246, 0.009, 0.319, 0x5d1e2b, 'cloth')
        for (let i = 0; i < 22; i++) {
          const t = i * PI * 2 / 22
          b.ball(0.079 * cos(t), 0.051, 0.104 * sin(t), 0.024, 0.024, 0.024, cream, null, 6)
        }
        for (const j of [-1, 0, 1]) {
          b.cyl(0, 0.044, j * 0.052, 0.026, 0.024, 0.014, gold, 8, null, 'metal')
          b.oval(0, 0.055, j * 0.052, 0.031, 0.019, 0.041, j === 0 ? 0xa72135 : 0x047460)
        }
      }))
      goblet(m, s * 0.555, 0, 0.145, gold, false, () => {
        for (let i = 0; i < 8; i++)
          b.oval(s * 0.555 + 0.088 * cos(i * PI / 4), 0.17, 0.145 + 0.088 * sin(i * PI / 4),
            0.015, 0.041, 0.015, i % 2 ? 0x98192f : 0x257964)
      })
      return ['A little balance', 'Five silver coins sit in one pan. The single weight in the other has pulled the beam down on its side.']
    }
    case 'cloth': case 'mercer': case 'weaver':
      for (let i = 0; i < 3; i++) fold(m, s * 0.426, i * 0.085, 0.02, 0.374, pick(dyes))
      sell(b, o.trade === 'weaver' ? 'web' : 'roll', () => {
        b.cyl(-s * 0.126, 0.093, -0.073, 0.092, 0.092, 0.697, dye, 14, [0, 0, PI / 2], 'cloth')
        b.cyl(-s * 0.126, 0.093, -0.073, 0.028, 0.028, 0.791, ash, 10, [0, 0, PI / 2])
        for (const side of both) {
          for (const off of [0.285, 0.299]) b.cyl(-s * 0.126 + side * off, 0.093, -0.073,
            0.094, 0.094, off === 0.285 ? 0.007 : 0.012, m.trim, 14, [0,0,PI/2], 'cloth')
        }
      }, { color: dye })
      sell(b, 'rod', () => {
        box(0, 0.018, 0.259, 1.017, 0.036, 0.042, ash)
        for (let i = -15; i <= 15; i++) box(i * 0.031, 0.037, 0.259, 0.005, 0.003, i % 4 ? 0.015 : 0.04, ink)
      })
      return ['A measuring rod', 'A length of cloth has just been rolled up. The dark cuts along the rod are deeper at every fourth mark.']
    case 'bakehouse':
      for (let i = -1; i <= 1; i++) for (const j of both) loaf(m, i * 0.369, 0, j * 0.172, 0.134 + R() * 0.036)
      return ['The morning batch', 'Six loaves stand cooling on the board. Each one has split open along the three cuts in its crust.']
    case 'fish':
      box(0, 0.028, 0, 1.054, 0.056, 0.645, 0x95887c, 'stone')
      for (let i = -2; i <= 2; i++) b.local(i * 0.19, 0.091, 0, (i % 2 ? PI : 0) + 0.07, () => sell(b, 'fish', () => fish(b)))
      return ['A row of fish', 'Five fish laid head to tail. The dark stripe down each back shades into silver at the belly.']
    case 'fruit':
      for (const j of both) {
        bowl(j * 0.273, 0, 0, 0.25, pick(glaze), null, false, () => {
          for (let i = 0; i < 9; i++) {
            // Six fit round the bowl. Rest the next three in alternate gaps.
            const a = 0.21 * j + (i < 6 ? i : i * 2 + 0.5) * PI / 3
            const r = i < 6 ? 0.126 : 0.071
            const x = j * 0.273 + r * cos(a), z = r * sin(a)
            const y = j > 0 ? (i < 6 ? 0.115 : 0.202) : (i < 6 ? 0.1 : 0.174)
            orchard(b, x, y, z, 0.122, j < 0 ? pick([red, rust]) : pick([0x9b812b, 0xa6a745]), j > 0, a, i % 3 === 1)
          }
          return mark(b, j * 0.273, 0.164, 0, 0.203, new Ware(j < 0 ? 'apples' : 'pears', o.seed + j, { color: j < 0 ? red : 0x9b812b }))
        })
      }
      return ['Autumn fruit', 'The apples have been piled in one bowl and the pears in the other. The stalks are still on them.']
    case 'grocer':
      for (let i = -1; i <= 1; i++) {
        bowl(i * 0.389, 0, 0, 0.174, pick(glaze), [0x774525, 0x40281f, 0xc89051][i + 1], false, () => {
          const count = i ? 17 : 85
          for (let k = 0; k < count; k++) {
            const d = Math.sqrt(k / count)
            const r = d * (i ? 0.108 : 0.141)
            const x = i * 0.389 + r * cos(2.4 * k), z = r * sin(2.4 * k)
            if (!i) b.oval(x, 0.085 + 0.003 * sin(k), z, 0.014, 0.015, 0.014, k % 3 ? 0x35251d : 0x513723)
            else b.oval(x, 0.092, z, 0.028, 0.022, 0.055 + 0.021 * cos(k), i < 0 ? rust : ash, [0, k, 0])
          }
          return mark(b, i * 0.389, 0.08, 0, 0.17, new Ware('spice', o.seed + i, { form: 'bowl', what: ['cinnamon', 'pepper', 'ginger'][i + 1] }))
        })
      }
      return ['A pinch of pepper', 'Dark peppercorns fill the middle bowl. The two beside it hold pieces of bark and dried root.']
    case 'potter':
      for (let i = -2; i <= 2; i++) jug(i * 0.308, 0, 0.048 * sin(i), 1.42 - abs(i) * 0.276, pick(glaze))
      return ['Five jugs', 'A row of jugs, the handles all turned the same way, with the tallest in the middle.']
    default:
      throw Error('No street display for ' + o.trade)
  }
}

// On shallow plots the bed fits across the rear wall. A pair of clogs
// tucked below its foot leaves the whole front of the room clear.
function lodging(m) {
  const { b, s, D, L, K, post, box, block, dye, trim, crate, candle, herbs } = m
  const x = -s * 0.716, z = K + 0.651
  block(0, z, 2.024, 1.006, () => {
    fitting(b,'bed',0,.553,0,{w:1.006,d:2.024,yaw:s*PI/2})
    for (const side of both) {
      const u = side * 0.939
      for (const v of both) post(u, v * 0.428, 0, side === s ? 0.571 : 0.967, 0.113, dark)
      box(u, 0.436, 0, 0.091, side === s ? 0.216 : 0.884, 0.884, oak)
      box(0, 0.281, side * 0.419, 1.888, 0.173, 0.091, edge)
      b.oval(0.645 * s + side * 0.089, 0.073, 0.318, 0.138, 0.129, 0.291, 0xa86632, [0, side * 0.178, 0])
    }
    box(0, 0.344, 0, 1.795, 0.174, 0.817, cream, 'straw')
    box(0, 0.458, 0, 1.801, 0.065, 0.841, cream, 'cloth')
    b.ball(x, 0.562, 0, 0.371, 0.19, 0.75, cream, [0, -0.041, 0.068])
    for (let i = 0; i < 15; i++) {
      const dx = s * (i * 0.09 - 0.431)
      const color = [0, 10, 12].includes(i) ? trim : dye
      const height = 0.522 + 0.011 * sin(2.32 * i)
      box(dx, height, 0, 0.091, 0.061, 0.936, color, 'cloth')
      box(dx, height - 0.128, 0.467, 0.091, 0.312 + 0.017 * cos(i), 0.027, color, 'cloth')
    }
    box(x, 1.237, -0.229, 0.586, 0.063, 0.343, edge)
    for (const j of both) b.beam([x + j * 0.195, 0.923, -0.393], [x + j * 0.195, 1.21, -0.112], 0.042, 0.057, oak)
  })
  candle(x, 1.269, z - 0.18, 0.147, 2.23)
  hanging(m, -x * 0.523, K + 0.179, 0, 1.013)
  herbs(-x, 2.228, z - 0.123, 4)
  if (D >= 4.929) {
    const t = s * (L - 0.483)
    block(t,-D*.499,1.305,.611,()=>coffer(b,0,0,0,1.305,.611,0,.507),-s*PI/2)
  }
  return {
    title: 'A pair of clogs',
    detail: 'The bed takes up nearly the whole wall. At its foot a pair of clogs peeps out from under the striped coverlet.',
    view: [-x - s * 0.361, 0.586, z + 1.097],
    focus: [s * 0.596, 0.187, z + 0.396],
  }
}

// Where there is no space for a serving rail, the cask is tapped over a
// short bench. The pouring lip and tap face into the room.
function aleBench(m) {
  const { b, W, D, K, L, s, block, box, table, cup, jug, candle, stool, pick, tub, bartmann } = m
  const w = min(W - 0.792, 2.846), z = K + 0.656, x = -s * 0.296
  m.tableBlock(0, z, w, 0.973, .876, () => {
    table(w, 0.973, 0.876, oak)
    for (const v of both) {
      box(x + v * 0.188, 0.98, -0.109, 0.129, 0.208, 0.602, dark)
      for (const t of [0.166, 0.317]) {
        b.cyl(x, 1.312, -0.112 + v * t, 0.343, 0.343, 0.039, iron, 14, [PI / 2, 0, 0], 'metal')
      }
    }
    b.cyl(x, 1.312, -0.112, 0.331, 0.331, 0.687, edge, 14, [PI / 2, 0, 0], 'wood')
    mark(b, x, 1.312, -0.112, 0.345, foods.beer)
    for (let i = -3; i <= 3; i++) {
      const dx = i * 0.076
      box(x + dx, 1.312, 0.234, 0.073, 2 * Math.sqrt(0.09 - dx * dx), 0.014, i % 2 ? oak : edge)
    }
    b.rod([x, 1.113, 0.233], [x, 1.113, 0.402], 0.023, brass)
    b.rod([x, 1.113, 0.389], [x, 1.06, 0.389], 0.016, gold)
    b.rod([x, 1.113, 0.337], [x, 1.198, 0.337], 0.011, brass)
    box(x, 1.201, 0.337, 0.112, 0.028, 0.028, gold, 'metal')
    cup(x, 0.877, 0.38)
    bartmann(m, 0.163 * s, 0.877, 0.133)
    jug(0.52 * s, 0.877, -0.115, 1.135, pick(glaze))
    cup(0.68 * s, 0.877, 0.223, rust)
  }, false)
  candle(s * (w / 2 - 0.131), 0.876, z - 0.202, 0.286)
  hanging(m, 0, K + 0.144, 0, w - 0.142)
  if (D > 5.31 && W < 3.38) {
    tub(s * (L - 0.461), -D * 0.51, 0.926)
    tub(s * (L - 0.461), -D * 0.51 + 0.687, 0.881)
  } else if (D > 5.31) {
    const tx = s * (L - 0.701), tz = -D * 0.472
    m.tableBlock(tx, tz, 0.791, 1.293, .814, () => {
      table(0.791, 1.293, 0.814)
      b.local(0, 0.814, 0, 0, () => { board(m) })
      cup(0.15, 0.814, 0.441)
      cup(-0.15, 0.814, -0.441)
    })
    if (W > 4.4) {
      stool(tx - s * 0.692, tz, 0.396, 0.925)
      tub(-s * (L - 0.567), tz)
    }
  }
  return {
    seats: W > 4.4 && D > 5.31 ? [[s * (L - 1.393), -D * 0.472, s * PI / 2]] : [],
    title: 'The tap',
    detail: 'The cask lies on two blocks. A pewter cup stands under the brass tap to catch the drips.',
    view: [x + s * 0.376, 1.263, z + 1.117],
    focus: [x, 1.115, z + 0.357],
  }
}
