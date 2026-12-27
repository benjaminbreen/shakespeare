import * as T from 'three'
import { Batch, raw } from '../players/geometry.js'
import { rng } from '../motion.js'
import { at, dist, mix } from './plan.js'
import { partFlush } from '../world/flush.js'
const { sin, cos, PI, floor } = Math
const rnd = rng(1593)
const paint = new T.Color()
export const mul = (color, v) => new T.Color(color).multiplyScalar(v)
export function texture(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const map = new T.CanvasTexture(c)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 8
  map.colorSpace = T.SRGBColorSpace
  return map
}
const wool = (kind) =>
  texture(512, 512, (g, w, h) => {
    const image = g.createImageData(w, h)
    const r = Array.from({ length: 1024 }, () => rnd() - 0.5)
    for (let y = 0, i = 0; y < h; y++)
      for (let x = 0; x < w; x++, i += 4) {
        const s = (2 * PI * x) / w,
          t = (2 * PI * y) / h
        const k = sin(4 * s + cos(t * 6) * 0.8) + cos(9 * t + sin(s * 7)) + sin(s * 19 - t * 15 + sin(t * 8))
        const q = y + 2.3 * sin(s * 2 + t) + 1.8 * cos(s * 3 - 2 * t) + 0.74 * k
        const veins = sin(1.7 * q) + 0.5 * sin(0.78 * q) + 0.33 * sin(0.18 * q)
        const n =
          kind === 'wood'
            ? 210 + 26 * r[floor(q + 150)] + 10 * veins + 10 * k + (rnd() - 0.5) * 29
            : kind === 'straw'
              ? 208 +
                47 * r[floor(x + 0.8 * sin(3 * t) + 1.6 * sin(t * 2 + s) + 42)] +
                36 * sin(x * 3 + 0.6 * k) +
                34 * rnd() -
                18
              : 216 + 8 * k + 55 * (rnd() - 0.5)
        image.data[i] = n + 4
        image.data[i + 1] = n
        image.data[i + 2] = n - 5
        image.data[i + 3] = 255
      }
    g.putImageData(image, 0, 0)
    if (kind === 'wood')
      for (let i = 0; i < 420; i++) {
        g.strokeStyle = i % 2 ? '#32180038' : '#fffedd39'
        g.lineWidth = 0.4 + rnd() * 1.4
        const u = rnd() * w,
          v = rnd() * h,
          r = rnd() * 210
        g.beginPath()
        g.moveTo(u, v)
        g.quadraticCurveTo(u + 0.7 * r, v - 2, u + r, v + rnd() * 2)
        g.stroke()
      }
    if (kind === 'floor') {
      for (let i = 0; i < 2380; i++) {
        const x = rnd() * w,
          y = rnd() * h,
          a = rnd() * 6,
          r = 1 + 4 * rnd()
        g.fillStyle = ['#593d2870', '#ffeeae50', '#100e1170', '#ffdb9e61', '#ffffff4b'][i % 5]
        g.beginPath()
        g.ellipse(x, y, r, r * (0.15 + rnd() * 0.82), a, 0, 2 * PI)
        g.fill()
      }
    }
  })
let shared
export function stocks() {
  if (shared) return shared
  const material = (map) =>
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.89, side: T.DoubleSide, map })
  const wood = material(wool('wood')),
    base = material(null),
    floor = material(wool('floor')),
    straw = material(wool('straw'))
  const plaster = material(
    texture(1024, 1024, (g, w, h) => {
      g.fillStyle = '#f6edd7'
      g.fillRect(0, 0, w, h)
      for (let i = 0; i < 3400; i++) {
        g.fillStyle = i % 2 ? '#e4cfb12b' : '#fffdf546'
        const u = rnd() * w,
          v = rnd() * h
        g.beginPath()
        g.ellipse(u, v, rnd() * 42, rnd() * 13, rnd() * 3, 0, Math.PI * 2)
        g.fill()
      }
      for (let i = 0; i < 60000; i++) {
        g.fillStyle = i % 3 ? '#79502722' : '#ffffff8a'
        g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 2)
      }
      for (let i = 0; i < 16; i++) {
        let x = rnd() * w,
          y = rnd() * h
        g.strokeStyle = '#86695044'
        g.lineWidth = rnd() * 1.5
        g.beginPath()
        g.moveTo(x, y)
        for (let j = 0; j < 8; j++) g.lineTo((x += rnd() * 14 - 7), (y += rnd() * 12))
        g.stroke()
      }
    }),
  )
  const brick = material(
    texture(1024, 512, (g, w, h) => {
      g.fillStyle = '#e0c098'
      g.fillRect(0, 0, w, h)
      for (let j = 0; j < 16; j++)
        for (let i = -1; i < 9; i++) {
          const x = 128 * (i + 0.5 * (j % 2)),
            y = j * 32
          g.fillStyle = [
            '#a65436',
            '#bb7147',
            '#af623e',
            '#955637',
            '#ac5431',
            '#653124',
            '#c06d44',
            '#8c503c',
          ][Math.floor(rnd() * 8)]
          g.fillRect(x + 2, y + 2, 123, 27)
          g.fillStyle = '#1c0a0540'
          g.fillRect(x, y + 29, 125, 3)
          for (let k = 0; k < 175; k++) {
            g.fillStyle = k % 2 ? '#4b0b0040' : '#ffe9be33'
            g.fillRect(x + 128 * rnd(), y + 32 * rnd(), 1 + rnd() * 7, rnd() * 4)
          }
        }
    }),
  )
  const shingles = material(
    texture(512, 512, (g, w, h) => {
      g.fillStyle = '#45352e'
      g.fillRect(0, 0, w, h)
      for (let j = 0; j < 8; j++)
        for (let i = -1; i < 12; i++) {
          const x = 42.667 * (i + (j % 2) * 0.5),
            y = j * 64
          const c = 109 + rnd() * 66
          g.fillStyle = 'rgb(' + c + ',' + (c - 21) + ',' + (c - 42) + ')'
          g.fillRect(x, y, 41, 58 + rnd() * 5)
          for (let k = 0; k < 16; k++) {
            g.fillStyle = '#2d1f1733'
            g.fillRect(x + 40 * rnd(), y, 1, 61)
          }
          g.fillStyle = '#2a150d55'
          g.fillRect(x, y, 42, 6)
        }
    }),
  )
  shared = { base, wood, plaster, brick, floor, straw, shingles }
  return shared
}
export class Frame extends Batch {
  constructor(g) {
    super()
    this.g = g
  }
  beam(p, q, w, d, c, skin = 'wood') {
    const a = new T.Vector3(...p),
      b = new T.Vector3(...q),
      m = a.clone().lerp(b, 0.5),
      v = b.clone().sub(a)
    this.box(
      ...m.toArray(),
      v.length(),
      w,
      d,
      c,
      new T.Quaternion().setFromUnitVectors(new T.Vector3(1, 0, 0), v.normalize()),
      skin,
      [v.length() * 0.49, w * 0.98],
    )
  }
  bar(p, q, y, h, d, c, skin = 'wood') {
    this.beam(at(p, y), at(q, y), h, d, c, skin)
  }
  post(p, y0, y1, w, c, skin = 'wood') {
    this.beam(at(p, y0), at(p, y1), w, w, c, skin)
  }
  face(p, q, r, s, c, skin = 'wood', uv, shading = [1, 1, 1, 1]) {
    const len = (a, b) => Math.hypot(...a.map((v, i) => b[i] - v))
    const wh = {
      floor: [0.44, 0.44],
      brick: [1 / 1.76, 1 / 0.88],
      straw: [0.68, 0.5],
      plaster: [0.38, 0.38],
      shingles: [0.58, 0.68],
    }[skin] || [0.42, 0.94]
    const [u, v] = uv || [len(p, q) * wh[0], len(q, r) * wh[1]]
    const bin = this.bins.get(skin) || { pos: [], norm: [], color: [], uv: [], index: [] }
    this.bins.set(skin, bin)
    const points = [p, q, r, s].map((a) => new T.Vector3(...a).applyMatrix4(this.frame))
    const norm = points[1].clone().sub(points[0]).cross(points[3].clone().sub(points[0])).normalize()
    const start = bin.pos.length / 3
    const tint = paint.set(c)
    for (let i = 0; i < 4; i++) {
      const a = points[i], k = shading[i] ?? 1
      bin.pos.push(a.x, a.y, a.z)
      bin.norm.push(norm.x, norm.y, norm.z)
      bin.color.push(tint.r * k, tint.g * k, tint.b * k)
    }
    bin.index.push(start, start + 1, start + 2, start, start + 2, start + 3)
    bin.uv.push(0, 0, u, 0, u, v, 0, v)
  }
  wall(p, q, y, h, c, skin = 'plaster', shading, uv) {
    this.face(at(p, y), at(q, y), at(q, h), at(p, h), c, skin, uv, shading)
  }
  along(p, q, y, fn) {
    const m = mix(p, q, 0.5)
    this.local(m[0], y, m[1], Math.atan2(p[1] - q[1], q[0] - p[0]), () => fn(dist(p, q)))
  }
  // Set apart the faces that lie flush with each other. It is done as a batch is
  // finished. A long build can call it as it goes, to spread the work.
  part(materials = this.accents) {
    return partFlush(this.bins, this.apart, materials)
  }
  finish(parent, materials, cast) {
    this.part(materials)
    super.finish(parent, materials, cast)
  }
  complete(extra = {}, cast = true) {
    this.finish(this.g, { ...stocks(), ...extra }, cast)
  }
}
export function profile(parent, points, heights, color, skin = 'wood', freq = 0.6) {
  const ids = T.ShapeUtils.triangulateShape(
    points.map(([x, z]) => new T.Vector2(x, z)),
    [],
  )
  const pos = points.flatMap((p, i) => at(p, typeof heights === 'function' ? heights(...p) : heights))
  const g = raw(
    pos,
    points.flatMap(([x, z]) => [x * freq, z * freq]),
    ids.flat(),
  )
  const c = new T.Color(color).toArray()
  g.setAttribute(
    'color',
    new T.Float32BufferAttribute(
      points.flatMap(() => c),
      3,
    ),
  )
  const m = new T.Mesh(g, stocks()[skin])
  m.receiveShadow = true
  parent.add(m)
  return m
}
export const plank = 0x96613c,
  oak = 0x734631,
  dark = 0x4b3026,
  yellow = 0xe2af58,
  lime = 0xffeac4,
  black = 0x302220,
  red = 0x95382b,
  green = 0x345954
