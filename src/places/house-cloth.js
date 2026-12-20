// A shared sheet of designs for painted cloth, printed leaves and woven
// borders. Draw once for the whole walk. A room releases its own material.
import { MeshPhongMaterial, DoubleSide } from 'three'
import { texture } from './craft.js'
import { rng } from '../motion.js'
import { plait, vine } from './painted-cloth.js'
import { paintTable } from './table-paint.js'

let sheet = null
const gilt = '#e6b653', flax = '#f0d9a4', ink = '#342522'
function paint(g) {
  const r = rng(7137)
  function disk(x, y, d, fill, h = d, a = 0) {
    g.fillStyle = fill
    g.beginPath()
    g.ellipse(x, y, d, h, a, 0, 2 * Math.PI)
    g.fill()
  }
  function box(x, y, w, h, fill) {
    g.fillStyle = fill
    g.fillRect(x, y, w, h)
  }
  function flower(x, y, size, c) {
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4
      disk(x + size * 0.64 * Math.cos(a), y + size * 0.64 * Math.sin(a), size * 0.43, c, size * 0.2, a)
    }
    disk(x, y, size * 0.38, ink)
    disk(x, y, size * 0.24, gilt)
  }
  function braid(y) {
    for (const d of [-6, 6]) box(0, y + d, 256, 1.5, gilt)
    for (let i = 0; i < 16; i++) {
      disk(i * 16 + 3, y, 2, flax)
      disk(i * 16 + 11, y, 5.1, gilt, 2.3, i % 2 ? 0.67 : -0.67)
    }
  }
  function tile(n, color, draw) {
    g.save()
    g.translate(n % 4 * 256, Math.floor(n / 4) * 256)
    g.beginPath()
    g.rect(0, 0, 256, 256)
    g.clip()
    box(0, 0, 256, 256, color)
    g.save()
    draw()
    g.restore()
    for (let i = 0; i < 256; i += 2) {
      box(0, i, 256, 1, i % 4 ? '#22140b23' : '#ffebb415')
      box(i, 0, 1, 256, '#170d0d13')
    }
    g.restore()
  }
  for (const [n, ground] of ['#732536', '#184854', '#923c22'].entries()) tile(n, ground, () => {
    braid(15)
    braid(241)
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
      const x = 32 + 64 * i, y = 59 + j * 69
      for (const u of [-1, 1]) for (const v of [-1, 1]) {
        disk(x + u * 17, y + v * 16, 16.5, '#b1864c', 3.5, -0.76 * u * v)
        disk(x + u * 23, y + v * 22, 9, '#c5985d', 2.7, 0.79 * u * v)
        disk(x + u * 8, y + v * 9, 1.85, flax)
      }
      flower(x, y, (i + j) % 2 ? 16 : 11, i % 2 ? gilt : flax)
    }
  })
  // A painted sun for an alehouse chimney.
  tile(3, '#243740', () => {
    for (let i = 0; i < 68; i++) disk(256 * r(), 256 * r(), 1 + 1.3 * r(), flax)
    for (let i = 0; i < 24; i++) {
      g.save()
      g.translate(128, 128)
      g.rotate(i * Math.PI / 12)
      g.beginPath()
      g.moveTo(-11, 45)
      g.quadraticCurveTo(-4, 73, i % 2 ? 8 : 0, i % 2 ? 94 : 115)
      g.quadraticCurveTo(2, 72, 11, 45)
      g.fillStyle = i % 2 ? '#cb6929' : gilt
      g.fill()
      g.restore()
    }
    disk(128, 128, 60, ink)
    disk(128, 128, 57, '#bf5d22')
    disk(128, 128, 53, gilt)
    for (const x of [106, 150]) {
      disk(x, 119, 13, ink, 6)
      disk(x, 120, 11, flax, 4)
      disk(x, 119, 4, ink)
      disk(x, 107, 12, '#713620', 2.8)
    }
    disk(128, 130, 4, '#ba5a25', 12)
    disk(128, 149, 16, '#743522', 3.5)
    for (const x of [23, 233]) for (const y of [23, 233]) flower(x, y, 15, flax)
  })
  // Houses get a painted cloth of a walled town across water.
  tile(4, '#d8b57d', () => {
    disk(178, 59, 28, '#ffdda1')
    for (let i = 0; i < 12; i++) disk(256 * r(), 40 + 43 * r(), 15 + 23 * r(), '#f8d8a785', 3)
    for (let i = 0; i < 31; i++) {
      const x = 256 * r(), y = 88 + 64 * r()
      box(x - 13, y, 26, 165 - y, '#6c513e')
      box(x - 12, y + 2, 23, 155 - y, i % 3 ? '#ab8154' : '#d8b67e')
      box(x - 15, y - 7, 30, 9, '#88412b')
      for (let k = 0; k < 3; k++) box(x - 9 + k * 7, y + 7, 3, 11, ink)
      if (i % 7 === 0) box(x - 2, y - 48, 4, 42, '#4c3833')
    }
    box(0, 163, 256, 93, '#3c6565')
    for (let i = 0; i < 95; i++) box(256 * r(), 163 + 93 * r(), r() * 43, 1.4, '#e5cea684')
    for (const x of [59, 186]) {
      const y = x > 100 ? 182 : 211
      box(x - 31, y, 62, 6, ink)
      box(x - 24, y + 6, 48, 4, ink)
      box(x, y - 68, 2, 68, ink)
      for (let j = 0; j < 49; j++) box(x - 23, y - j - 7, 22 + 5 * Math.sin(j * 0.066), 1.2, flax)
    }
    braid(13)
    braid(241)
  })
  tile(5, '#ecd4a1', () => {
    for (const i of [9, 13]) {
      g.strokeStyle = ink
      g.strokeRect(i, i, 256 - 2 * i, 256 - 2 * i)
    }
    g.fillStyle = ink
    g.font = 'bold 23px serif'
    g.textAlign = 'center'
    g.fillText('A NEW BALLAD', 128, 42, 206)
    box(37, 52, 182, 69, ink)
    for (let i = 0; i < 5; i++) flower(64 + 32 * i, 86, 16 + 9 * (i % 2), flax)
    for (let j = 0; j < 16; j++) for (const x of [25, 133])
      for (let k = 0; k < 9 + 6 * r(); k++) box(x + k * 6.5, 130 + j * 6.5, 5, 2 + r() * 2, ink)
  })
  for (const n of [6, 7]) tile(n, n === 6 ? '#4e3432' : '#855324', () => {
    if (n === 7) {
      box(20, 20, 216, 216, '#264646')
      box(26, 26, 204, 204, '#a34730')
      for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
        const x = 44 + i * 42, y = 44 + j * 42
        flower(x, y, 12, (i + j) % 2 ? gilt : flax)
      }
      g.save()
      g.translate(128, 128)
      g.rotate(Math.PI / 4)
      for (const [size, c] of [[61, gilt], [54, ink], [49, '#256060'], [42, '#743324']])
        box(-size, -size, 2 * size, 2 * size, c)
      flower(0, 0, 36, flax)
      g.restore()
    } else for (let j = 0; j < 6; j++) {
      const y = 38 + j * 36
      for (let i = 0; i < 6; i++) {
        const x = 38 + i * 36
        g.save()
        g.translate(x, y)
        g.rotate(Math.PI / 4)
        box(-12, -12, 24, 24, (i + j) % 2 ? '#1f4c4a' : '#a53a25')
        box(-8, -8, 16, 16, (i + j) % 2 ? '#dda961' : '#e3bd82')
        box(-5, -5, 10, 10, '#882a1b')
        g.restore()
      }
    }
    for (let i = 0; i < 4; i++) {
      braid(10)
      g.translate(256, 0)
      g.rotate(Math.PI / 2)
    }
  })
  tile(8, '#9a7948', () => plait(g, r))
  tile(9, flax, () => vine(g, true))
  tile(10, flax, () => vine(g, false))
  for (let n = 11; n <= 13; n++) tile(n, flax, () => paintTable(g, n))
}

// One material batch for cloth and print. The corners run from top left
// to bottom left. The two-pixel inset keeps the neighbouring tiles out.
export function panel(b, n, points, l = 0, r = 1, top = 0, bottom = 1, tint = 0xffffff) {
  if (!b.accents.needle) {
    if (!sheet && typeof document !== 'undefined') {
      sheet = texture(1024, 1024, paint)
      sheet.userData.persistent = true
    }
    b.material('needle', new MeshPhongMaterial({
      map: sheet, side: DoubleSide, vertexColors: true, shininess: 3,
    }))
  }
  b.face(...points, tint, 'needle', [1, 1], [1, 1, 0.87, 0.91])
  const uv = b.bins.get('needle').uv
  let k = uv.length - 8
  for (const [x, y] of [[l, top], [r, top], [r, bottom], [l, bottom]]) {
    uv[k++] = ((n % 4) * 256 + 2 + x * 252) / 1024
    uv[k++] = 1 - (Math.floor(n / 4) * 256 + 2 + y * 252) / 1024
  }
}
