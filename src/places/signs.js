// The painted boards that hang along the streets. A house in London was
// known by its sign, and the sign seldom named the trade carried on there:
// one property in Cheapside held a mercer, a clothworker and a stationer
// at the Falcon, the Paul, the Golden Lion and the Crane. So the board is
// chosen apart from the trade, by where the house stands.
//
// All the boards share one sheet and one material. The sheet is painted a
// board at a time while the game loads, or at once when a board is wanted.
import * as T from 'three'
import { rng } from '../motion.js'
import { wind, Frame } from './craft.js'
import { bare, sway, unpainted } from './effects.js'
import { boards, boardCanvas, outlineOf } from './sign-boards.js'
import { headSign } from '../south/tavern-door.js'
import { mark } from '../things/labels.js'
import { signFor } from '../things/catalogue.js'
const { PI, floor, max, min, sin } = Math
const fract = (x) => x - floor(x)

// What each board shows, by number. The first ten are gilt devices on a
// plain ground. The rest are in sign-boards.js.
const gilt = ['Quill', 'Shears', 'Rose', 'Ship', 'Cup', 'Wheatsheaf', 'Half Moon', 'Crown', 'White Greyhound', 'Paul’s Head']
export const devices = [...gilt, ...boards.map((b) => b.name.replace(/^The /, ''))]

function giltBoard(g, w, h, device) {
  const ink = [
    '#95362b',
    '#194a50',
    '#6d2730',
    '#263349',
    '#314930',
    '#753621',
    '#2d434b',
    '#865428',
    '#982523',
    '#24414a',
  ][device]
  g.fillStyle = ink
  g.fillRect(0, 0, w, h)
  g.strokeStyle = g.fillStyle = '#f6cc6c'
  g.lineCap = 'round'
  for (const offset of [9, 16]) {
    g.lineWidth = offset === 9 ? 5 : 2
    g.strokeRect(offset, offset, w - 2 * offset, h - 2 * offset)
  }
  g.translate(128, 144)
  for (const x of [-90, 90])
    for (const y of [-107, 107]) g.fill(new Path2D('M' + x + ' ' + (y - 11) + 'l8 11 -8 11 -8 -11z'))
  const path = (d, fill = true) => g[fill ? 'fill' : 'stroke'](new Path2D(d))
  g.lineWidth = 6
  if (device === 8) {
    g.fillStyle = '#fffae2'
    path(
      'M-54 -39 Q-44 -19 -6 -26 C18 -32 29 -9 52 -12 Q74 -14 81 0 C88 15 84 28 101 38 C75 38 82 9 65 2 L48 -1 Q44 13 58 29 L57 50 L67 58 H47 L44 34 L21 15 L32 45 L13 56 L4 54 L22 40 L10 10 Q-6 -2 -28 11 L-38 48 L-28 57 L-48 57 L-48 17 L-61 37 L-82 40 L-89 35 L-67 29 L-64 3 L-65 -42 L-95 -44 L-99 -51 L-77 -59 Q-72 -70 -55 -68 L-31 -79 L-45 -62 L-29 -56 L-47 -54 Z',
    )
    g.fillStyle = '#312427'
    path('M-100 -52l8 1 -4 6Z M-76 -58l7 -2 -1 5Z')
    g.fillStyle = '#f5be53'
    path('M-68 -31L-48 -41L-44 -33L-67 -24Z')
    g.fillRect(-86, 64, 172, 3)
    g.font = 'bold 16px Georgia,serif'
    g.textAlign = 'center'
    g.fillText('G R E Y H O V N D', 0, 92)
  } else if (device === 0) {
    path(
      'M-60 90 Q-40 67 -36 38 Q-8 -61 79 -94 Q74 -64 64 -44 L44 -28 62 -35 Q42 16 18 25 L-8 31 11 33 -31 42 -55 93',
    )
    g.strokeStyle = ink
    g.lineWidth = 3
    path('M-37 54 Q12 -23 61 -71', false)
    for (let i = 0; i < 6; i++) path('M' + (i * 12 - 25) + ' ' + (29 - 16 * i) + 'l23 -10', false)
  } else if (device === 1) {
    for (let a of [-1, 1]) {
      g.save()
      g.scale(a, 1)
      g.lineWidth = 9
      path('M-18 50 A26 26 0 1 1 -70 50 A26 26 0 1 1 -18 50 M-23 38L43 -87Q51 -48 0 -4', false)
      g.restore()
    }
  } else if (device === 2) {
    for (let i = 0; i < 9; i++) {
      g.rotate((2 * PI) / 9)
      path('M0 -11Q-57 -75 0 -84Q57 -75 0 -11')
    }
    g.fillStyle = ink
    path('M-33 0A33 33 0 1 0 33 0A33 33 0 1 0 -33 0')
  } else if (device === 3) {
    path(
      'M-72 26 Q5 11 55 -82 Q93 -17 30 30 Q-7 53 -72 26 M-12 -2L-33 -83 Q6 -79 8 -29 M-82 18L-96 -23 Q-68 -5 -48 8 M39 -74L8 -90 53 -88',
    )
    path('M-80 65 Q-58 47 -35 65 T11 65 T57 65 T90 60', false)
  } else if (device === 4) {
    path('M-61 -73L64 -73Q66 -18 8 0L10 56 48 72 51 80 -50 80 -47 72 -9 56 -8 0 Q-65 -15 -61 -73')
  } else if (device === 5) {
    for (const s of [-1, 1]) {
      g.save()
      g.scale(s, 1)
      for (let i = 0; i < 5; i++) path('M3 ' + (41 - i * 20) + 'q41 -3 57 -47 -51 12 -57 47')
      g.restore()
    }
    path('M0 -42Q-32 -63 0 -96 Q32 -63 0 -42 M-5 20H5L8 87H-8Z')
  } else if (device === 6) path('M54 -79A85 85 0 1 0 54 79 A90 90 0 0 1 54 -79')
  else if (device === 9) headSign(g)
  else path('M-72 9 L-85 -60 -31 -19 0 -86 31 -19 85 -60 72 9 -72 9 M-70 21L70 21 63 48 -63 48Z')
  const r = rng(91)
  for (let i = 0; i < 4300; i++) {
    g.fillStyle = r() < 0.45 ? '#280e0929' : '#ffeead1a'
    g.fillRect(r() * 256 - 128, r() * 288 - 144, r() * 2, 1 + r() * 7)
  }
}

// --- The sheet -------------------------------------------------------------

const W = 256, H = 288, across = 8, down = 6
let sheet = null
function open() {
  const canvas = document.createElement('canvas')
  canvas.width = W * across
  canvas.height = H * down
  const g = canvas.getContext('2d')
  // Between the boards, the brown of old oak. Seen small, it runs into them.
  g.fillStyle = '#5b3d2a'
  g.fillRect(0, 0, canvas.width, canvas.height)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  map.userData.persistent = true
  const paint = new T.MeshPhongMaterial({ map, side: T.DoubleSide, specular: 0x261807, vertexColors: true })
  paint.name = 'Painted signs'
  paint.userData.persistent = true
  unpainted(paint)
  sheet = { g, map, paint, done: new Set() }
  // Paint the rest between frames, one board at a time.
  const later = globalThis.requestIdleCallback ?? ((f) => setTimeout(f, 60))
  let next = 0
  const step = () => {
    while (sheet.done.has(next)) next++
    if (next >= devices.length) return
    draw(next)
    later(step, { timeout: 4000 })
  }
  later(step, { timeout: 4000 })
}
function draw(device) {
  if (sheet.done.has(device)) return
  sheet.done.add(device)
  const { g, map } = sheet, x = (device % across) * W, y = floor(device / across) * H
  if (device < gilt.length) {
    g.save()
    g.beginPath()
    g.rect(x, y, W, H)
    g.clip()
    g.translate(x, y)
    giltBoard(g, W, H, device)
    g.restore()
  } else g.drawImage(boardCanvas(device - gilt.length), x, y)
  map.needsUpdate = true
}
// The material of the boards. Give it to a builder as 'signs'.
export function signPaint() {
  if (!sheet) open()
  return sheet.paint
}

// --- Which board -----------------------------------------------------------

// The boards in a settled order that keeps like away from like.
const order = [10, 16, 25, 11, 6, 34, 21, 14, 38, 27, 12, 40, 15, 23, 30, 13, 7, 36, 19, 31, 24, 42, 18, 29, 3, 35, 20, 26, 41, 17, 33, 2, 22, 39, 28, 43, 32, 37]
// Boards that suited a house of drink.
const drink = [14, 12, 4, 19, 33, 25, 36, 6, 26, 23, 15, 40, 30, 22, 7, 17, 29]
// Square by square, so that the same board is not met twice in seventy metres.
const square = (x, z, n) => ((floor(x / 13) * 5 + floor(z / 13) * 11) % n + n) % n
export function deviceAt(x, z, trade, seed = 0) {
  const own = fract(sin((seed % 9973) * 12.9898) * 43758.5453)
  if (trade === 'inn') return drink[square(x, z, drink.length)]
  // Only a few boards did name the trade.
  if (own < 0.14) {
    if (trade === 'stationer') return own < 0.07 ? 0 : 37
    if (trade === 'cloth' || trade === 'mercer') return 1
    if (trade === 'bakehouse') return 5
  }
  return order[square(x, z, order.length)]
}

// For a list of houses known beforehand: the board for each as it is
// added, passing over any that hangs within sixty metres already.
export function signwriter() {
  const hung = []
  return (x, z, trade, seed) => {
    const near = hung.filter((q) => (q.x - x) ** 2 + (q.z - z) ** 2 < 3600)
    let device = deviceAt(x, z, trade, seed)
    const list = trade === 'inn' ? drink : order
    for (let i = 0; i < list.length && near.some((q) => q.device === device); i++)
      device = list[(list.indexOf(device) + 1) % list.length]
    hung.push({ x, z, device })
    return device
  }
}

// --- The board -------------------------------------------------------------

// One board, its middle at (0, y) and its faces to front and back.
const wide = 0.97 / W
function outline(device) {
  const o = device < gilt.length ? [[-128, -142], [128, -142], [128, 142], [-128, 142]] : outlineOf(device - gilt.length)
  return o.map(([x, y]) => [x * wide, -y * wide])
}
export function painted(b, device, y = 0, size = 1, thick = 0.117) {
  signPaint()
  draw(device)
  const edge = outline(device), n = edge.length, z = thick / 2
  const coords = () => b.bins.get('signs').uv
  const oak = 0x764224
  const i = device % across, j = floor(device / across)
  // The outline from the top left goes round by the right, so its face
  // looks to the back unless it is taken the other way.
  for (const s of [-1, 1]) {
    // The painted face stands 7 mm proud of the oak, and stops short of the
    // sawn edge. Any less, and the two flicker from across the street.
    for (const [k, c, depth] of [[1, oak, z], [0.945, 0xffffff, z + 0.007]]) {
      for (let q = 1; q < n - 1; q += 2) {
        const at = [0, q, q + 1, min(q + 2, n - 1)].map((v) => edge[v])
        if (s > 0) at.reverse()
        b.face(...at.map(([u, v]) => [u * k * size, y + v * k * size, s * depth]), c, 'signs', [1, 1])
        const uv = coords()
        at.forEach(([u, v], m) => {
          const t = uv.length - 8 + m * 2
          uv[t] = c === oak ? bare : (i + 0.5 + (s * u * k) / 0.97) / across
          uv[t + 1] = c === oak ? bare : 1 - (j + 0.5 - (v * k) / (H * wide)) / down
        })
      }
    }
  }
  for (let q = 0; q < n; q++) {
    const [u, v] = edge[q], [p, r] = edge[(q + 1) % n]
    b.face([u * size, y + v * size, z], [p * size, y + r * size, z], [p * size, y + r * size, -z], [u * size, y + v * size, -z], oak, 'signs', [1, 1])
    coords().fill(bare, coords().length - 8)
  }
  return edge
}
// How high the edge of a board stands at `x`, for the irons.
function topAt(edge, x) {
  let top = -1
  edge.forEach(([u, v], q) => {
    const [p, r] = edge[(q + 1) % edge.length]
    if (u !== p && (x - u) * (x - p) <= 0) top = max(top, v + ((r - v) * (x - u)) / (p - u))
  })
  return top
}
const spread = (edge) => (topAt(edge, 0) - topAt(edge, 0.314) > 0.1 ? 0.12 : 0.314)
export function irons(b, edge, y, size, bar, width, c, skin = 'signs') {
  const from = b.bins.get(skin)?.uv.length ?? 0
  for (const s of [-1, 1]) {
    const x = s * spread(edge)
    b.post([x * size, 0], y + (topAt(edge, x) - 0.04) * size, bar, width, c, skin)
  }
  if (skin === 'signs') b.bins.get(skin).uv.fill(bare, from)
}

const turned = new T.Matrix4()
// The shadow pass draws everything with one shared material, which keeps
// the picture of the last thing drawn that had one. After a street was let
// go it drew once more with a painted board's, and so loaded that picture
// again with nobody left to free it. The boards cast through their own.
const boardShadow = new T.MeshDepthMaterial()
// A board on its bracket over the street, x along the front of the house.
export function sign(b, x, device) {
  b.local(x, 2.82, 1.18, PI / 2, () => {
    const iron = 0x3c2922,
      oak = 0x764224
    b.box(-0.265, 0.91, 0, 1.94, 0.098, 0.114, oak, null, 'wood')
    b.beam([-1.16, 0.4, 0], [-0.53, 0.913, 0], 0.072, 0.08, iron)
    b.ball(0.714, 0.91, 0, 0.178, 0.178, 0.178, 0xe8b051)
    // The board, its two painted faces and the irons it hangs by swing
    // together about the bar. They are built around the hinge, 0.913 m
    // above the middle of the board.
    const hung = new Frame(b.g),
      drop = -0.913
    const edge = painted(hung, device, drop)
    irons(hung, edge, drop, 1, 0, 0.027, iron)
    hung.finish(b.g, { signs: sheet.paint })
    const board = b.g.children.at(-1),
      hinge = b.frame.clone().multiply(new T.Matrix4().makeTranslation(0, -drop, 0))
    const seed = fract(sin(hinge.elements[12] * 12.9898 + hinge.elements[14] * 78.233) * 43758.5453)
    board.name = 'Sign · ' + devices[device]
    mark(b, 0, 0, 0, 0.56, signFor(devices[device]), 0.06)
    board.userData.sign = { device, name: devices[device], width: 0.97, height: 1.08, drop: -drop }
    board.customDepthMaterial = boardShadow
    board.matrixAutoUpdate = false
    board.matrix.copy(hinge)
    const pivot = new T.Vector3(), axis = new T.Vector3()
    board.onBeforeShadow = board.onBeforeRender = () => {
      pivot.setFromMatrixPosition(hinge).applyMatrix4(board.parent.matrixWorld)
      axis.setFromMatrixColumn(hinge, 0).transformDirection(board.parent.matrixWorld)
      board.matrix.copy(hinge).multiply(turned.makeRotationX(sway(wind.value, seed, pivot, axis)))
      board.matrixWorld.multiplyMatrices(board.parent.matrixWorld, board.matrix)
    }
  })
}
