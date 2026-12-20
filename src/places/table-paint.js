import { rng } from '../motion.js'

const { PI } = Math

// Details on the common painted sheet. The unreadably small lines of
// the letter suggest handwriting without adding another line of dialogue.
export function paintTable(g, n) {
  const rand = rng(n * 1593)
  function rect(x, y, w, h, color) {
    g.fillStyle = color
    g.fillRect(x, y, w, h)
  }
  function leaf(x, y, w, h, c, a = 0) {
    g.fillStyle = c
    g.beginPath()
    g.ellipse(x, y, w, h, a, 0, PI * 2)
    g.fill()
  }
  function script(x, y, limit) {
    g.strokeStyle = '#4e2818'
    while (x < limit) {
      const count = 2 + Math.floor(rand() * 8)
      g.lineWidth = 0.83 + rand() * 0.72
      g.beginPath()
      g.moveTo(x - 2, y)
      for (let i = 0; i < count && x < limit; i++) {
        const high = rand() < 0.29 ? 13 : 5
        const low = rand() < 0.12 ? 8 : 2
        g.bezierCurveTo(x + 3, y - high, x + 6, y - high, x + 2, y)
        g.quadraticCurveTo(x, y + low, x + 3.8, y - 0.47)
        x += 2.34 + rand() * 2.56
      }
      g.stroke()
      x += 5 + rand() * 7
    }
  }
  if (n === 11) {
    rect(0, 0, 256, 256, '#efd6a3')
    rect(121, 0, 2, 256, '#97734840')
    rect(123, 0, 2, 256, '#fff6cd9c')
    rect(0, 127, 256, 2, '#6a31152b')
    for (let k = 0; k < 330; k++) leaf(rand() * 256, rand() * 256, rand() ** 4 * 6 + 0.32, rand() * 2.24, '#904f2118')
    g.fillStyle = '#733521'
    g.font = 'italic 24px serif'
    g.fillText('S', 17, 34)
    script(32, 30, 115)
    for (let j = 0; j < 9; j++) script(j ? 22 : 36, 51 + 14.9 * j, j === 8 ? 129 : 215 + 19 * rand())
    script(119, 198, 216)
    g.strokeStyle = '#5e301c'
    g.lineWidth = 1.56
    g.beginPath()
    g.moveTo(94, 222)
    g.bezierCurveTo(182, 222, 174, 194, 151, 211)
    g.bezierCurveTo(130, 235, 179, 204, 189, 218)
    g.bezierCurveTo(198, 230, 252, 208, 218, 211)
    g.bezierCurveTo(188, 220, 177, 242, 160, 230)
    g.stroke()
    return
  }
  const gilt = n === 12 ? '#e4b961' : '#c88746'
  const low = n === 12 ? '#37150e' : '#441e12'
  const body = n === 12 ? '#712c21' : '#864a27'
  rect(0, 0, 256, 256, body)
  for (let i = 0; i < 320; i++) rect(rand() * 256, 0, rand(), 256, '#36140614')
  for (const inset of [7, 16, 22]) {
    g.strokeStyle = inset === 16 ? low : gilt
    g.lineWidth = inset === 16 ? 6 : 2
    g.strokeRect(inset, inset, 256 - 2 * inset, 256 - 2 * inset)
  }
  g.save()
  g.translate(128, 128)
  for (let j = 0; j < 4; j++) {
    for (let k = -5; k <= 5; k++) leaf(17 * k, -16 + 128, 3.9, 1.69, gilt, 0.2)
    for (const d of [-1, 1]) {
      leaf(87, 82 + d * 7, 17, 6, low, d * 0.82)
      leaf(86, 81 + d * 7, 14, 3.8, gilt, d * 0.82)
    }
    g.rotate(PI / 2)
  }
  for (const [r, c] of [[78, low], [74, gilt], [71, low], [68, body]]) leaf(0, 0, r, r, c)
  for (let i = 0; i < 12; i++) {
    leaf(2, 41, 11, 24, low, 0.17)
    leaf(1, 39, 9, 22, gilt, 0.17)
    leaf(1, 38, 3, 18, body, 0.17)
    leaf(14, 58, 3.7, 4.5, gilt)
    g.rotate(PI / 6)
  }
  for (const [r, c] of [[23, low], [20, gilt], [16, body], [9, gilt]]) leaf(0, 0, r, r, c)
  g.restore()
}
