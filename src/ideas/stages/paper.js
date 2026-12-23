// Printed and written sheets, drawn once and kept: a ballad, a bond, the
// open pages of a book. Everything is drawn in the units of the picture,
// with the origin at the top left.
import * as T from 'three'

const kept = new Map()
export const ink = '#2b1d16'
export const Fell = '"Fell", Georgia, serif'

// A sheet `w` by `h` metres. `draw(c, W, H, r)` paints it: a canvas, its
// size, and a source of chance that is the same every time.
export function sheetOf(name, w, h, draw, { tone = '#efe3c4', across = 1024 } = {}) {
  if (kept.has(name)) return kept.get(name)
  const page = document.createElement('canvas')
  page.width = across
  page.height = Math.round((across * h) / w)
  const c = page.getContext('2d'), W = page.width, H = page.height, r = chances(name)
  const paint = () => {
    c.save()
    c.fillStyle = tone
    c.fillRect(0, 0, W, H)
    tooth(c, W, H, r)
    draw(c, W, H, chances(name))
    c.restore()
  }
  paint()
  const map = new T.CanvasTexture(page)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  // The game's own type may not have come in yet.
  document.fonts?.load?.('40px Fell').then(() => {
    paint()
    map.needsUpdate = true
  }, () => {})
  const m = new T.MeshPhongMaterial({ map, shininess: 4, specular: 0x1c1812, side: T.DoubleSide })
  kept.set(name, m)
  return m
}
export function chances(name) {
  let a = 2166136261
  for (const k of String(name)) a = Math.imul(a ^ k.charCodeAt(0), 16777619)
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
// Rag paper: cloudy, with the wires of the mould and a few brown specks.
function tooth(c, W, H, r) {
  for (let i = 0; i < 90; i++) {
    const x = r() * W, y = r() * H, s = (0.05 + 0.2 * r()) * W
    const g = c.createRadialGradient(x, y, 0, x, y, s)
    const dark = r() < 0.5
    g.addColorStop(0, dark ? 'rgba(120,86,44,.05)' : 'rgba(255,250,232,.09)')
    g.addColorStop(1, 'rgba(120,86,44,0)')
    c.fillStyle = g
    c.fillRect(x - s, y - s, 2 * s, 2 * s)
  }
  c.fillStyle = 'rgba(110,80,44,.035)'
  for (let x = 0; x < W; x += W / 46) c.fillRect(x, 0, 1.2, H)
  for (let i = 0; i < 60; i++) {
    c.fillStyle = `rgba(92,60,30,${0.12 + 0.2 * r()})`
    c.fillRect(r() * W, r() * H, 1 + 2 * r(), 1 + 2 * r())
  }
  const e = c.createLinearGradient(0, 0, W, 0)
  e.addColorStop(0, 'rgba(120,80,36,.2)')
  e.addColorStop(0.06, 'rgba(120,80,36,0)')
  e.addColorStop(0.94, 'rgba(120,80,36,0)')
  e.addColorStop(1, 'rgba(120,80,36,.2)')
  c.fillStyle = e
  c.fillRect(0, 0, W, H)
}
// Lines of type too small to read, in a column. Words have the lengths and
// the rise and fall of real ones, and the last line falls short.
export function type(c, r, x, y, w, lines, size, { colour = ink, ragged = 0, verse = false } = {}) {
  c.fillStyle = colour
  for (let i = 0; i < lines; i++) {
    let end = verse ? w * (0.62 + 0.36 * r()) : i === lines - 1 ? w * (0.3 + 0.5 * r()) : w * (1 - ragged * r())
    for (let a = i || verse ? 0 : size; a < end; ) {
      const word = Math.min(end - a, size * (0.7 + 3.2 * r() * r() + 0.8))
      for (let k = 0; k < word; k += size * 0.42) {
        const tall = r() < 0.27 ? 0.36 : 0, drop = !tall && r() < 0.12 ? 0.22 : 0
        c.globalAlpha = 0.72 + 0.28 * r()
        c.fillRect(x + a + k, y + i * size * 1.42 - size * (0.42 + tall), size * 0.15, size * (0.42 + tall + drop))
        if (r() < 0.6) c.fillRect(x + a + k, y + i * size * 1.42 - size * (r() < 0.5 ? 0.42 : 0.07), size * 0.34, size * 0.09)
      }
      a += word + size * 0.44
    }
  }
  c.globalAlpha = 1
}
// A clerk's hand: loops and strokes along a line, with long tails.
export function script(c, r, x, y, w, lines, size, { colour = '#3a2618', gap = 1.5 } = {}) {
  c.strokeStyle = colour
  c.lineCap = 'round'
  for (let i = 0; i < lines; i++) {
    const base = y + i * size * gap
    for (let a = 0; a < w; ) {
      const n = 2 + Math.floor(r() * 7)
      c.beginPath()
      c.lineWidth = size * (0.07 + 0.05 * r())
      let k = x + a
      c.moveTo(k, base)
      for (let j = 0; j < n && k < x + w; j++) {
        const high = r() < 0.2 ? 0.95 : r() < 0.14 ? -0.62 : 0.4
        c.quadraticCurveTo(k + size * 0.02, base - size * high, k + size * 0.17, base - size * high * 0.9)
        c.quadraticCurveTo(k + size * 0.22, base + size * 0.02, k + size * 0.33, base - size * 0.02)
        k += size * 0.33
      }
      c.stroke()
      a = k - x + size * 0.38
    }
  }
}
export function words(c, text, x, y, size, { font = Fell, style = '', align = 'center', colour = ink, wide } = {}) {
  c.fillStyle = colour
  c.textAlign = align
  c.font = `${style} ${size}px ${font}`.trim()
  c.fillText(text, x, y, wide)
}
export function rule(c, x, y, w, thick = 2, colour = ink) {
  c.fillStyle = colour
  c.fillRect(x, y, w, thick)
}

// The sheet itself, a little curled. It stands in x and y and faces +z.
export function leafOf(material, w, h, { curl = 0.03, sag = 0.02, n = 14 } = {}) {
  const g = new T.PlaneGeometry(w, h, n, n)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / w, y = p.getY(i) / h
    p.setZ(i, -curl * (4 * x * x - 0.6) + sag * (0.5 - y) ** 2 + 0.003 * Math.sin(x * 9 + y * 5))
  }
  g.computeVertexNormals()
  const m = new T.Mesh(g, material)
  m.castShadow = m.receiveShadow = true
  return m
}
