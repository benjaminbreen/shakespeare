import * as T from 'three'
import { texture } from '../places/craft.js'
import { rng } from '../motion.js'

// A set of sheets pinned to a shutter. The woodcut device and lettering are
// new designs. No surviving shop elevation is being asserted here.
export function greyhoundWindow(b) {
  const red = 0x9d3029,
    gold = 0xe6b754,
    oak = 0x704427,
    leather = [0x654029, 0x41463a, 0x7f3925, 0x9c692f],
    paper = 0xffebbb
  const r = rng(414)
  const map = texture(512, 674, (g, w, h) => {
    g.fillStyle = '#eddaa7'
    g.fillRect(0, 0, w, h)
    g.strokeStyle = g.fillStyle = '#3a271a'
    g.textAlign = 'center'
    for (const i of [21, 26, 39]) g.strokeRect(i, i, w - 2 * i, h - 2 * i)
    g.font = 'bold 62px Georgia,serif'
    g.fillText('V E N V S', 256, 147)
    g.font = '32px Georgia,serif'
    g.fillText('AND', 256, 194)
    g.font = 'bold 55px Georgia,serif'
    g.fillText('A D O N I S.', 256, 267)
    g.fillRect(72, 296, 368, 2)
    g.lineWidth = 4
    for (const k of [76, 83, 91]) {
      g.beginPath()
      g.ellipse(256, 417, k, k, 0, 0, Math.PI * 2)
      g.stroke()
    }
    g.lineWidth = 11
    g.stroke(new Path2D('M256 364V473M222 395H290M208 440Q256 498 304 440'))
    g.lineWidth = 6
    g.beginPath()
    g.arc(256, 366, 10, 0, Math.PI * 2)
    g.stroke()
    g.font = '25px Georgia,serif'
    g.fillText('L O N D O N', 256, 570)
    g.fillText('1 5 9 3', 256, 606)
    for (let i = 0; i < 3800; i++) {
      g.fillStyle = '#51331b1c'
      g.fillRect(r() * w, r() * h, r() * 2, 4 * r())
    }
  })
  b.material('ad', new T.MeshPhongMaterial({ map, side: T.DoubleSide }))
  for (const side of [-1, 1])
    b.local(side * 2.38, 0, 0, 0, () => {
      b.box(0, 0.93, 0.46, 2.24, 0.076, 0.73, oak, null, 'wood')
      for (const m of [-1, 1]) {
        b.beam([m * 0.868, 0.34, 0.09], [m * 0.868, 0.924, 0.733], 0.075, 0.085, oak)
        b.box(m * 1.092, 0.987, 0.436, 0.04, 0.067, 0.701, gold)
      }
      b.box(0, 0.906, 0.846, 2.21, 0.173, 0.023, red, null, 'cloth')
      b.box(0, 0.844, 0.863, 2.22, 0.018, 0.017, gold, null, 'metal')
      b.box(0.44 * side, 1.59, 0.247, 0.834, 1.22, 0.083, oak, null, 'wood')
      for (let j = 0; j < 3; j++)
        b.box(side * 0.44 + (j - 1) * 0.261, 1.59, 0.294, 0.249, 1.19, 0.025, 0x583528, null, 'wood')
      for (let j = 0; j < 2; j++)
        for (let k = 0; k < 2; k++) {
          const u = 0.44 * side + (j - 0.5) * 0.357,
            h = 1.884 - k * 0.48
          b.wall([u - 0.159, 0.314], [u + 0.159, 0.314], h - 0.21, h + 0.21, 0xffffff, 'ad', null, [1, 1])
          b.ball(u, h + 0.197, 0.325, 0.012, 0.012, 0.012, 0x241911)
        }
      for (let i = 0; i < 7; i++) {
        const x = (i - 3) * 0.304,
          n = 2 + Math.floor(r() * 4)
        for (let j = 0; j < n; j++)
          b.local(x, 0.97 + j * 0.048, 0.577 + r() * 0.041, r() * 0.35 - 0.175, () => {
            const c = leather[Math.floor(r() * leather.length)]
            b.box(0, 0.022, 0, 0.227, 0.039, 0.315, paper)
            b.box(0, 0.045, 0, 0.235, 0.007, 0.335, c)
            b.box(-0.114, 0.022, 0, 0.013, 0.046, 0.323, c)
          })
      }
      for (let j = -7; j < 7; j++) {
        const u = j * 0.178,
          v = u + 0.178,
          c = (j + side) % 4 === 0 ? 0xc55031 : red
        b.face([u, 2.541, 0.055], [v, 2.541, 0.055], [v, 2.199, 1.131], [u, 2.199, 1.131], c, 'cloth')
        const scallop = (x, d) => [x, 2.202 - d, 1.134]
        for (const m of [0, 1]) {
          const a = u + m * 0.089
          b.face(
            scallop(a, 0),
            scallop(a + 0.089, 0),
            scallop(a + 0.089, m ? 0.086 : 0.159),
            scallop(a, m ? 0.159 : 0.086),
            c,
            'cloth',
          )
        }
      }
      b.box(0, 2.212, 1.123, 2.54, 0.026, 0.041, gold)
      for (const side of [-1, 1])
        b.beam([side * 1.168, 1.747, 0.054], [side * 1.168, 2.201, 1.09], 0.04, 0.043, oak)
    })
}
