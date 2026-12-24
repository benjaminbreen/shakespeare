// Small tools for the swatch maker: pictures as floating-point planes that
// wrap at their edges. ffmpeg reads them and cwebp writes them.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

const linear = Float32Array.from({ length: 256 }, (_, i) => (i <= 10 ? i / 255 / 12.92 : ((i / 255 + 0.055) / 1.055) ** 2.4))
const encoded = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const smooth = (v, a, b) => ((v = clamp((v - a) / (b - a))), v * v * (3 - 2 * v))
export const luma = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b

// Three planes in linear light, or as they are stored when `raw`.
export function read(file, w, h, raw = false) {
  const data = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-vf', `scale=${w}:${h}:flags=area`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 2 ** 28 })
  const planes = [0, 1, 2].map(() => new Float32Array(w * h))
  for (let i = 0; i < w * h; i++) for (let c = 0; c < 3; c++) planes[c][i] = raw ? data[3 * i + c] / 255 : linear[data[3 * i + c]]
  return { w, h, planes }
}
export const plane = (w, h, fill = 0) => new Float32Array(w * h).fill(fill)
// Read a plane between its pixels, wrapping round.
export function tap({ w, h }, p, x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j
  const at = (a, b) => p[(((b % h) + h) % h) * w + (((a % w) + w) % w)]
  return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v
}
// Three box blurs one after another come close to a Gaussian one.
export function blur(p, w, h, r) {
  let a = p
  for (let k = 0; k < 3; k++) {
    const b = new Float32Array(w * h), c = new Float32Array(w * h), n = 2 * r + 1
    for (let y = 0; y < h; y++) {
      let s = 0
      for (let x = -r; x <= r; x++) s += a[y * w + (((x % w) + w) % w)]
      for (let x = 0; x < w; x++) {
        b[y * w + x] = s / n
        s += a[y * w + ((x + r + 1) % w)] - a[y * w + ((((x - r) % w) + w) % w)]
      }
    }
    for (let x = 0; x < w; x++) {
      let s = 0
      for (let y = -r; y <= r; y++) s += b[(((y % h) + h) % h) * w + x]
      for (let y = 0; y < h; y++) {
        c[y * w + x] = s / n
        s += b[((y + r + 1) % h) * w + x] - b[((((y - r) % h) + h) % h) * w + x]
      }
    }
    a = c
  }
  return a
}
export const mean = (p) => p.reduce((s, v) => s + v, 0) / p.length
export function percentile(p, q) {
  const s = Float32Array.from(p).sort()
  return s[Math.min(s.length - 1, Math.floor(q * s.length))]
}
function save(file, w, h, value, options) {
  const data = Buffer.alloc(3 * w * h)
  for (let i = 0; i < w * h; i++) for (let c = 0; c < 3; c++) data[3 * i + c] = Math.round(255 * clamp(value(i, c)))
  const dir = mkdtempSync(path.join(tmpdir(), 'swatch-'))
  try {
    const ppm = path.join(dir, 'a.ppm')
    writeFileSync(ppm, Buffer.concat([Buffer.from(`P6\n${w} ${h}\n255\n`), data]))
    execFileSync('cwebp', ['-quiet', '-mt', '-m', '6', '-sharp_yuv', ...options, ppm, '-o', file])
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}
// Three plain measures from 0 to 1, not a colour.
export const saveMeasures = (file, { w, h, planes }, quality = 76) =>
  save(file, w, h, (i, c) => planes[c][i], ['-q', String(quality)])
export const saveColour = (file, { w, h, planes }, quality = 82) => save(file, w, h, (i, c) => encoded(planes[c][i]), ['-q', String(quality)])
// Slopes to the right and up in red and green, depth in blue.
export const saveRelief = (file, { w, h, nx, ny, depth }, quality = 88) =>
  save(file, w, h, (i, c) => (c === 2 ? depth[i] : 0.5 + 0.5 * clamp(c ? ny[i] : nx[i], -1, 1)), ['-q', String(quality)])
