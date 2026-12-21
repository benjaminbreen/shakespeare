// The lantern a householder hung out on a winter evening: a candle behind
// thin panes of horn, in a tinned frame under a cone of pierced plate, on an
// iron bracket. The origin is the middle of the panes and the wall is behind,
// at z = -0.52. Horn lets through a warm, uneven light, brightest at the flame.
import { BoxGeometry, CylinderGeometry, Float32BufferAttribute, SphereGeometry, TorusGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const tin = [0.045, 0.036, 0.027]
const iron = [0.014, 0.012, 0.011]

function painted(g, colour) {
  const p = g.attributes.position, c = new Float32Array(p.count * 3)
  for (let i = 0; i < p.count; i++) c.set(typeof colour === 'function' ? colour(p.getX(i), p.getY(i), p.getZ(i)) : colour, i * 3)
  g.setAttribute('color', new Float32BufferAttribute(c, 3))
  g.deleteAttribute('uv')
  g.deleteAttribute('normal')
  return g
}

export function hornLantern() {
  const parts = []
  const add = (g, colour, x = 0, y = 0, z = 0) => parts.push(painted(g.translate(x, y, z), colour))
  // Above one, so that the panes stay the brightest things in the street.
  add(new CylinderGeometry(0.076, 0.083, 0.22, 6, 5, true), (x, y) => {
    const near = Math.exp(-(((y + 0.02) / 0.085) ** 2))
    return [1.1 + 2.3 * near, 0.44 + 1.18 * near, 0.09 + 0.43 * near]
  })
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3
    add(new CylinderGeometry(0.006, 0.006, 0.23, 4), tin, Math.sin(a) * 0.081, 0, Math.cos(a) * 0.081)
  }
  add(new CylinderGeometry(0.092, 0.096, 0.024, 6), tin, 0, -0.118, 0)
  add(new CylinderGeometry(0.094, 0.09, 0.016, 6), tin, 0, 0.114, 0)
  add(new CylinderGeometry(0.022, 0.1, 0.085, 6, 1, true), tin, 0, 0.164, 0)
  add(new SphereGeometry(0.026, 6, 4), tin, 0, 0.212, 0)
  // Light escaping by the piercings in the cone.
  for (let i = 0; i < 6; i++) {
    const a = ((i + 0.5) * Math.PI) / 3
    add(new BoxGeometry(0.012, 0.012, 0.012), [2.2, 1, 0.25], Math.sin(a) * 0.058, 0.158, Math.cos(a) * 0.058)
  }
  add(new TorusGeometry(0.03, 0.005, 4, 10), iron, 0, 0.262, 0)
  add(new BoxGeometry(0.02, 0.02, 0.56), iron, 0, 0.298, -0.25)
  add(new BoxGeometry(0.05, 0.26, 0.016), iron, 0, 0.22, -0.515)
  add(new BoxGeometry(0.014, 0.014, 0.36).rotateX(-0.62), iron, 0, 0.196, -0.37)
  return mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)))
}
