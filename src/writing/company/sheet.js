import * as T from 'three'
import { rng } from '../../motion.js'
const { sin, cos, PI } = Math
// A printed sheet with its origin where the hand takes it, near the foot, and
// the print towards the holder, like the other papers (props.js).
export function handbill() {
  const R = rng(4135)
  // A single broadside. The printed rules suggest columns of type at stage
  // distance.
  const paper = document.createElement('canvas')
  paper.width = 384
  paper.height = 512
  const g = paper.getContext('2d')
  g.fillStyle = '#f6e3b8'
  g.fillRect(0, 0, 384, 512)
  g.fillStyle = g.strokeStyle = '#473225'
  g.lineWidth = 2
  g.strokeRect(21, 24, 342, 464)
  g.strokeRect(26, 28, 332, 456)
  g.fillRect(48, 72, 288, 5)
  for (let i = 0; i < 20; i++) {
    g.beginPath()
    g.arc(57 + 14 * i, 54, i % 2 ? 4 : 7, 0, 2 * PI)
    g.fill()
  }
  // Woodcut sun with a face.
  g.save()
  g.translate(192, 164)
  g.beginPath()
  for (let i = 0; i < 32; i++) {
    let r = i % 2 ? 51 : 79
    const a = (i / 16) * PI
    g.lineTo(r * cos(a), r * sin(a))
  }
  g.closePath()
  g.fill()
  g.fillStyle = '#f6e3b8'
  g.beginPath()
  g.arc(0, 0, 41, 0, 2 * PI)
  g.fill()
  g.fillStyle = '#473225'
  for (let side of [-1, 1]) {
    g.beginPath()
    g.arc(16 * side, -6, 3.3, 0, 2 * PI)
    g.fill()
    g.beginPath()
    g.moveTo(6 * side, -6)
    g.quadraticCurveTo(17 * side, -17, 27 * side, -7)
    g.quadraticCurveTo(16 * side, 0, 6 * side, -6)
    g.stroke()
    g.beginPath()
    g.moveTo(3 * side, -12)
    g.quadraticCurveTo(15 * side, -24, 28 * side, -13)
    g.stroke()
    for (let i = 0; i < 5; i++) {
      g.beginPath()
      g.moveTo((15 + i * 4) * side, 7 + i * 1.4)
      g.lineTo((10 + i * 4) * side, 18 + i * 1.4)
      g.stroke()
    }
  }
  g.lineWidth = 3
  g.beginPath()
  g.moveTo(-15, 18)
  g.quadraticCurveTo(3, 12, 15, 18)
  g.quadraticCurveTo(1, 26, -15, 18)
  g.fill()
  g.beginPath()
  g.moveTo(1, -8)
  g.lineTo(-4, 7)
  g.lineTo(3, 7)
  g.stroke()
  for (let j = 0; j < 32; j++) {
    g.rotate(PI / 16)
    g.beginPath()
    g.moveTo(0, 41)
    g.lineTo(1, 69)
    g.stroke()
  }
  g.restore()
  g.fillRect(47, 252, 290, 3)
  for (let i = 0; i < 19; i++) {
    const y = 264 + i * 11
    let u = 47 + (i % 5 === 0 ? 16 : 0)
    while (u < 330) {
      const n = Math.round(5 + R() * 10)
      for (let j = 0; j < n && u < 336; j++, u += 5) {
        const rise = R() > 0.6 ? 2 : 0
        g.fillRect(u, y - rise, 2 + 2 * R(), 5 + rise)
      }
      u += 4 + 4 * R()
    }
  }
  const print = new T.CanvasTexture(paper)
  print.colorSpace = T.SRGBColorSpace
  print.anisotropy = 4
  const paperGeometry = new T.PlaneGeometry(0.214, 0.291, 12, 9)
  const broadside = new T.Mesh(
    paperGeometry,
    new T.MeshStandardMaterial({ map: print, roughness: 1, side: T.DoubleSide }),
  )
  const attr = paperGeometry.attributes.position
  for (let i = 0; i < attr.count; i++) {
    const u = (i % 13) / 12, v = Math.floor(i / 13) / 9
    // Turned about, so that the print faces the reader.
    attr.setXYZ(i, (0.5 - u) * 0.211, 0.23 - v * 0.29, 0.014 * sin(u * PI * 2.1 - 0.4) + 0.012 * sin(v * 5.3) * v)
  }
  paperGeometry.computeVertexNormals()
  broadside.castShadow = true
  broadside.receiveShadow = true
  return broadside
}
