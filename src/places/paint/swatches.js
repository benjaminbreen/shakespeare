// Paints the shingles and the thatch, a repeat of each. The game does not run
// this: it reads public/art/painted-shingles.webp and painted-straw.webp, which
// lie in the stack of building pictures (../skins.js). After a change here,
// paint them again with `node scripts/surfaces/paint.mjs`.
import { rng } from '../../motion.js'
import { stroke, pigment, wave, octaves } from './brush.js'

const { sin, PI, floor } = Math
// They were drawn on a sheet of 768, and are painted at the size of the stack.
const n = 768, size = 1024

function sheet(key, draw) {
  const r = rng(435 + key.charCodeAt(1) * 7 + key.length * 31)
  const pick = (arr) => arr[floor(r() * arr.length)]
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const g = canvas.getContext('2d', { willReadFrequently: true })
  g.scale(size / n, size / n)
  const tone = wave(r, size, octaves)
  draw(g, r, pick)
  const fleck = key === 'straw'
    ? (x, y) => 0.86 * tone(x, y) + 19 * sin(((2 * PI * y) / size) * 4) - 17
    : (x, y) => tone(x, y) * 0.82 + (r() - 0.5) * 24
  pigment(g, size, fleck)
  return { data: g.getImageData(0, 0, size, size).data, width: size, height: size }
}

export const straw = () =>
  sheet('straw', (g, r, pick) => {
    g.fillStyle = '#aa7739'
    g.fillRect(0, 0, n, n)
    for (let k = 0; k < 15500; k++) {
      const x = r() * n,
        y = r() * n,
        l = r() * 142 + 34
      const c = pick(['#ffebb28f', '#f4c86ea9', '#b58f4799', '#4f25066a', '#ffdfa158'])
      for (const v of [y, y - n]) stroke(g, x, v, x + 4 * sin(16 * x) + 2, v + l, c, 0.5 + r() * 2)
    }
  })

export const shingles = () =>
  sheet('shingles', (g, r, pick) => {
    const rows = 13, count = 12, gap = 1.1, high = n / rows
    g.fillStyle = '#594139'
    g.fillRect(0, 0, n, n)
    for (let j = 0; j < rows; j++) {
      const initial = (-(j % 2) * n) / 19
      let left = initial
      for (let k = 0; k < count; k++) {
        const end = initial + ((k + 1 + (k === count - 1 ? 0 : (r() - 0.5) * 0.16)) * n) / count
        const w = end - left, y = j * high + gap + (r() - 0.5) * 5
        const color = pick(['#806346', '#946844', '#65452c', '#876645'])
        for (const x of [left, left + n, left - n]) {
          if (x + w < 0 || x > n) continue
          const l = x + gap, bottom = y + high - gap * 2
          g.fillStyle = color
          g.beginPath()
          g.roundRect(l, y, w - gap * 2, high - gap * 2, 3)
          g.fill()
          g.save()
          g.clip()
          const wash = g.createLinearGradient(x, y, x, bottom)
          wash.addColorStop(0, '#150e0b00')
          wash.addColorStop(0.17, '#ead19d0d')
          wash.addColorStop(0.56, '#43201108')
          wash.addColorStop(0.92, '#120b08b0')
          wash.addColorStop(1, '#21130993')
          g.fillStyle = wash
          g.fillRect(x, y, w, high)
          for (let q = 0; q < 24; q++) {
            const t = r()
            stroke(g, x + w * t, y + r() * high, x + w * t + 0.17 * w, y + high * r(), q % 2 ? '#fffad90c' : '#200e0509', 2.3)
          }
          stroke(g, l + 1, y, l + 1, bottom, '#ffe2ad42', 2.3)
          g.restore()
        }
        left = end
      }
    }
  })
