import * as T from 'three'
import { Batch } from '../players/geometry.js'
import { rng } from '../motion.js'

function grain() {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 384
  const ctx = c.getContext('2d'),
    rnd = rng(524)
  const data = ctx.createImageData(c.width, c.height)
  const striations = Array.from({ length: 1000 }, () => rnd() - 0.5)
  for (let y = 0; y < c.height; y++)
    for (let x = 0; x < c.width; x++) {
      const u = x / c.width,
        v = y / c.height
      const k = (y * 1024 + x) * 4
      const b = 1.1 * Math.sin(5 * u + v * 17) + Math.sin(u * 13 + v * 10) * 0.53
      const ring = Math.hypot(u - 0.72, (v - 0.31) * 0.7)
      const w = 420 * v + b * 2.7 + Math.cos(v * 50 + u * 2) * 1.5 + Math.exp(-ring * 23) * 6
      const q =
        1 +
        0.047 * Math.sin(w) +
        striations[Math.floor(w + 53)] * 0.13 +
        0.088 * rnd() +
        0.05 * Math.sin(w * 0.2) -
        0.083 * Math.cos(ring * 470) * Math.exp(-ring * 15) -
        0.25 * Math.exp(-ring * 44)
      data.data[k] = 181 * q
      data.data[k + 1] = 110 * q
      data.data[k + 2] = 62 * q
      data.data[k + 3] = 255
    }
  ctx.putImageData(data, 0, 0)
  for (let i = 0; i < 1600; i++) {
    const x = rnd() * 1024,
      y = rnd() * 384
    ctx.strokeStyle = i % 3 ? '#481f1121' : '#fbe8aa38'
    ctx.lineWidth = rnd() + 0.13
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + (i % 7 ? 65 : 11) * rnd(), y + (rnd() - 0.5) * (i % 7 ? 2 : 36))
    ctx.stroke()
  }
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}
const oak = 0x754022,
  shadow = 0x3e2115,
  amber = 0xbc7d39,
  edge = 0x975530,
  metal = 0xc49b58
export function finish(g, b) {
  b.finish(g, {
    base: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.81, side: T.DoubleSide }),
  })
}
export function furniture(group, Y, seated) {
  const b = new Batch(),
    rnd = rng(570)
  const top = new T.MeshStandardMaterial({ color: 0xc19b7d, map: grain(), roughness: 0.72 })
  for (let i = 0; i < 4; i++) {
    const m = new T.Mesh(new T.BoxGeometry(1.58, 0.049, 0.1882), top)
    m.position.set(0, Y - 0.0245, 0.205 + 0.18875 * (i + 0.5))
    m.rotation.y = (i % 2) * Math.PI
    m.receiveShadow = m.castShadow = true
    group.add(m)
  }
  b.box(0, Y - 0.055, 0.58, 1.55, 0.012, 0.73, shadow)
  b.box(0, Y - 0.065, 0.58, 1.532, 0.011, 0.717, edge)
  for (const x of [-0.666, 0.666]) {
    for (const z of [0.29, 0.875]) {
      b.lathe(
        x,
        0,
        z,
        [
          [0, 0.047],
          [0.035, 0.05],
          [0.058, 0.039],
          [0.16, 0.034],
          [0.184, 0.045],
          [0.204, 0.033],
          [0.26, 0.033],
          [0.33, 0.044],
          [Y - 0.33, 0.058],
          [Y - 0.31, 0.059],
          [Y - 0.26, 0.042],
          [Y - 0.25, 0.062],
          [Y - 0.23, 0.055],
          [Y - 0.215, 0.05],
          [Y - 0.08, 0.052],
        ],
        oak,
        24,
      )
      b.box(x, Y - 0.132, z, 0.112, 0.149, 0.112, oak)
      for (const y of [Y - 0.225, Y - 0.245, 0.188]) b.cyl(x, y, z, 0.057, 0.057, 0.008, edge, 18)
      b.box(x, 0.125, z, 0.091, 0.08, 0.091, oak)
      b.cyl(x, Y + 0.0001, z, 0.008, 0.008, 0.001, shadow, 10)
    }
    b.box(x, 0.13, 0.58, 0.053, 0.063, 0.58, oak)
    b.box(x, Y - 0.135, 0.58, 0.069, 0.125, 0.58, oak)
    for (const y of [Y - 0.082, Y - 0.191]) b.box(x, y, 0.58, 0.08, 0.008, 0.54, edge)
  }
  b.box(0, Y - 0.132, 0.87, 1.31, 0.123, 0.064, oak)
  b.box(0, Y - 0.098, 0.295, 1.32, 0.05, 0.055, oak)
  b.box(0, 0.127, 0.882, 1.34, 0.059, 0.053, oak)
  for (let i = -1; i <= 1; i++) {
    const x = i * 0.406
    b.box(x, Y - 0.132, 0.909, 0.397, 0.103, 0.011, shadow)
    b.box(x, Y - 0.132, 0.916, 0.383, 0.089, 0.012, edge)
    b.box(x, Y - 0.132, 0.924, 0.357, 0.069, 0.008, oak)
    b.ball(x, Y - 0.13, 0.934, 0.043, 0.041, 0.019, metal)
    b.rod([x, Y - 0.13, 0.932], [x, Y - 0.13, 0.951], 0.008, metal)
    b.ball(x, Y - 0.13, 0.953, 0.032, 0.03, 0.018, metal)
  }
  if (seated)
    b.local(0, 0, -0.09, 0, () => {
      const a = 0x613521
      b.box(0, 0.412, -0.046, 0.482, 0.055, 0.426, a)
      b.box(0, 0.448, -0.046, 0.451, 0.029, 0.397, 0x782e20)
      for (const x of [-0.196, 0.196]) {
        for (const z of [-0.206, 0.119]) {
          b.lathe(
            x,
            0,
            z,
            [
              [0, 0.028],
              [0.032, 0.026],
              [0.091, 0.024],
              [0.095, 0.031],
              [0.11, 0.023],
              [0.182, 0.025],
              [0.256, 0.033],
              [0.297, 0.021],
              [0.34, 0.036],
              [0.35, 0.027],
              [0.417, 0.027],
            ],
            a,
            14,
          )
        }
        b.box(x, 0.133, -0.04, 0.032, 0.037, 0.346, a)
        b.box(x, 0.76, -0.244, 0.05, 0.72, 0.051, a, [-0.092, 0, 0])
        b.ball(x, 1.126, -0.279, 0.073, 0.081, 0.073, edge)
        b.ball(x, 1.17, -0.279, 0.031, 0.038, 0.031, amber)
        for (let k = 0; k < 8; k++) b.ball(x * 1.18, 0.447, -0.213 + k * 0.05, 0.013, 0.013, 0.013, metal)
      }
      b.box(0, 1.042, -0.277, 0.378, 0.12, 0.051, a)
      b.box(0, 1.101, -0.277, 0.412, 0.021, 0.061, edge)
      for (let i = -3; i <= 3; i++) {
        b.box(0.044 * i, 0.811, -0.257, 0.027, 0.385, 0.035, i % 2 ? oak : edge, [-0.092, 0, 0])
        b.ball(0.044 * i, 1.042, -0.306, 0.024, 0.036, 0.021, amber)
      }
      b.box(0, 0.138, 0.12, 0.397, 0.038, 0.041, a)
    })
  finish(group, b)
  // Contact shadows below the table and the sitter.
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const q = c.getContext('2d'),
    g = q.createRadialGradient(64, 64, 1, 64, 64, 64)
  g.addColorStop(0, '#170b05d4')
  g.addColorStop(0.52, '#160b0574')
  g.addColorStop(1, '#1b0c0300')
  q.fillStyle = g
  q.fillRect(0, 0, 128, 128)
  const cloth = new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false })
  for (const [x, z, w, d] of [
    [0, 0.46, 2.5, 1.55],
    [0, 0, 1.21, 1.21],
    [-0.665, 0.88, 0.4, 0.3],
    [0.665, 0.88, 0.4, 0.3],
  ]) {
    const m = new T.Mesh(new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2), cloth)
    m.position.set(x, 0.003, z)
    group.add(m)
  }
}
