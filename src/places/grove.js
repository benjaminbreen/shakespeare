// A planted landscape in metres. Branches follow their own tapering paths.
// Sprays sit on those branches at fixed angles in space, even when seen
// from the other side of a lane or from a gallery above the crown.
import * as T from 'three'
import { rng } from '../motion.js'
import { streetGust } from '../world/air.js'
import { bough, foliage as leafMaterial, foliageShadow } from './leaves.js'
import { clearGLSL, clearUniforms } from '../world/clear.js'
import { mark } from '../things/labels.js'
import { plants as flora, chosen } from '../things/catalogue.js'

const { sin, cos, abs, min, max, hypot, PI, ceil, floor, round, sqrt } = Math
const tau = PI * 2,
  v = (...a) => new T.Vector3(...a)
const up = v(0, 1, 0)
const offset = (angle, r, y = 0) => v(sin(angle) * r, y, cos(angle) * r)
const tint = (c, k = 1) => new T.Color(c).multiplyScalar(k)
const mix = (c, d, t) => new T.Color(c).lerp(new T.Color(d), t)
const choose = (r, set) => set[floor(r() * set.length)]
const hue = (c, k) => tint(c, k).lerp(new T.Color(0xffcc70), max(0, k - 1) * 0.075)
// How each tree grows. half: half the width of the crown against its height.
// foot: where the leaves begin. leader: how far up the stem goes. masses: how
// many limbs end in a body of leaf, and `count` the boughs in each. girth:
// the width of the crown at each level of it. spray: the length of a bough.
// The colours are for the first days of October by the old calendar, which
// are the middle of ours: mostly green, some trees well turned.
const oakBark = [0x857860, 0x7a6f59, 0x8b7e66]
const habits = {
  oak: {
    half: 0.43, trunk: 0.034, foot: 0.3, leader: 0.6, masses: 13, count: 12, inner: 0.7, flat: 0.62, lift: 0.05, spray: 0.137, wide: 1.02,
    girth: (q) => sqrt(max(0.05, 1 - ((q - 0.34) / 0.72) ** 2)), tiles: [bough.oak, bough.oak, bough.broad], bark: oakBark,
    green: [0x8f9a4a, 0x7f8f45, 0x98994c, 0x86924c], turned: [0xc08a3a, 0xb0702f, 0xc9a24a], turns: 1,
  },
  elm: {
    half: 0.31, trunk: 0.026, foot: 0.26, leader: 0.84, masses: 15, count: 9, inner: 0.5, flat: 0.72, lift: 0.1, spray: 0.122, wide: 1,
    girth: (q) => 0.62 + 0.42 * sin(PI * min(1, 0.12 + q * 0.95)) - 0.2 * sin(PI * q * 2.6) * (1 - q) - 0.42 * q ** 5, tiles: [bough.elm], bark: [0x74685a, 0x6b6156, 0x7d705f],
    green: [0x8d9c4a, 0x99a14c, 0x82944a], turned: [0xe0b840, 0xd2a43a, 0xd8c050], turns: 1.15,
  },
  apple: {
    half: 0.5, trunk: 0.03, foot: 0.27, leader: 0.55, masses: 11, count: 11, inner: 0.6, flat: 0.62, lift: -0.05, spray: 0.145, wide: 1,
    girth: (q) => sqrt(max(0.05, 1 - ((q - 0.36) / 0.72) ** 2)), tiles: [bough.broad], bark: [0x80756a, 0x776b60, 0x857b6c],
    green: [0x8f9f50, 0x9aa552, 0x869a50], turned: [0xcfb04a, 0xc08c3c], turns: 0.7,
  },
  willow: {
    half: 0.34, trunk: 0.044, foot: 0.3, leader: 0.4, masses: 16, count: 10, inner: 0.6, flat: 1.25, lift: 0.8, spray: 0.15, wide: 0.7,
    girth: (q) => 0.5 + 0.5 * sin(PI * min(1, 0.18 + q * 0.8)), tiles: [bough.willow], bark: [0x7c6f5c, 0x867864],
    green: [0xa4b07c, 0x98a873, 0xadb67e], turned: [0xd2c465, 0xc8b858], turns: 0.7,
  },
  poplar: {
    half: 0.27, trunk: 0.03, foot: 0.28, leader: 0.88, masses: 14, count: 10, inner: 0.5, flat: 0.85, lift: 0.3, spray: 0.115, wide: 0.95,
    girth: (q) => 0.55 + 0.45 * sin(PI * min(1, 0.16 + q * 0.86)), tiles: [bough.poplar], bark: [0x857b6a, 0x7a705f],
    green: [0x9aa650, 0xa8aa50, 0x8f9f4c], turned: [0xe2bc42, 0xd8b03c], turns: 1.3,
  },
  ash: {
    half: 0.34, trunk: 0.026, foot: 0.34, leader: 0.72, masses: 12, count: 9, inner: 0.35, flat: 0.7, lift: 0.15, spray: 0.14, wide: 1,
    girth: (q) => sqrt(max(0.06, 1 - ((q - 0.44) / 0.66) ** 2)), tiles: [bough.ash], bark: [0x8f887a, 0x857e70, 0x968e7e],
    green: [0x93a452, 0x9cab58, 0x88994e], turned: [0xd6c85c, 0xc9b54e], turns: 0.9,
  },
  // Dark, close and broad, its lowest boughs near the ground.
  yew: {
    half: 0.5, trunk: 0.062, foot: 0.17, leader: 0.6, masses: 14, count: 12, inner: 1, flat: 0.6, lift: -0.12, spray: 0.19, wide: 1.1,
    girth: (q) => sqrt(max(0.05, 1 - ((q - 0.3) / 0.76) ** 2)), tiles: [bough.yew], bark: [0x7a5442, 0x6f4c3c],
    green: [0x4f6440, 0x47593a, 0x566a42], turned: [0x6a7440], turns: 0.4,
  },
  hawthorn: {
    half: 0.46, trunk: 0.03, foot: 0.17, leader: 0.55, masses: 11, count: 11, inner: 0.7, flat: 0.75, lift: 0.05, spray: 0.16, wide: 1,
    girth: (q) => sqrt(max(0.05, 1 - ((q - 0.36) / 0.72) ** 2)), tiles: [bough.hawthorn], bark: [0x6d6255, 0x75695a],
    green: [0x86904a, 0x8f8f46, 0x7a8646], turned: [0xa8562e, 0xb4762f, 0x96462a], turns: 1.1,
  },
}
function canvas(w, h, paint) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  paint(c.getContext('2d'), w, h)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 2
  return t
}
// Bark: long plates with dark cracks between them that run together and
// part again, and a little lichen.
function barkTexture() {
  const r = rng(371)
  const tx = canvas(256, 512, (c, w, h) => {
    c.fillStyle = '#cfc8ba'
    c.fillRect(0, 0, w, h)
    c.lineCap = c.lineJoin = 'round'
    // Every stroke is drawn again across each edge, so that the sheet repeats.
    const line = (points, wide, colour) => {
      c.lineWidth = wide
      c.strokeStyle = colour
      for (const dx of [-w, 0, w])
        for (const dy of [-h, 0, h]) {
          c.beginPath()
          for (const [x, y] of points) c.lineTo(x + dx, y + dy)
          c.stroke()
        }
    }
    for (let i = 0; i < 260; i++) {
      const x = r() * w, y = r() * h, long = 20 + 70 * r(), k = r()
      line([[x, y], [x + 6 * (r() - 0.5), y + long * 0.5], [x + 8 * (r() - 0.5), y + long]], 3 + 9 * r(), k < 0.5 ? '#e9e2d23c' : k < 0.8 ? '#a99e8c40' : '#9fa67e3a')
    }
    for (let i = 0; i < 24; i++) {
      // A crack wanders from the foot of the sheet to the top.
      const x0 = ((i + 0.5 * r()) / 24) * w, phase = r() * tau, points = []
      for (let j = 0; j <= 32; j++) {
        const y = (j / 32) * h
        points.push([x0 + 8 * sin((tau * y) / h + phase) + 5 * sin((3 * tau * y) / h + phase * 2) + 2.5 * sin((7 * tau * y) / h + i), y])
      }
      line(points, 5.5, '#4d42352e')
      for (let j = 0; j < 32; j++) {
        if (r() < 0.16) continue
        const wide = 1.4 + 3.4 * r()
        line([points[j], points[j + 1]], wide, '#4a3e3190')
        line([[points[j][0] + wide * 0.8, points[j][1]], [points[j + 1][0] + wide * 0.8, points[j + 1][1]]], 1.3, '#f6efdf8c')
        // Short cracks across, which break the ridge into plates.
        if (r() < 0.5) line([points[j], [points[j][0] + 5 + 9 * r(), points[j][1] + 8 * (r() - 0.5)]], 0.8 + r(), '#4a3e3158')
      }
    }
    for (let i = 0; i < 70; i++) {
      c.fillStyle = i % 3 ? '#9aa8703a' : '#dfe3cb58'
      const x = r() * w, y = r() * h
      for (let j = 0; j < 5; j++) {
        c.beginPath()
        c.ellipse(x + r() * 12, y + r() * 16, 1 + r() * 4, 1 + r() * 5, 0, 0, tau)
        c.fill()
      }
    }
  })
  tx.wrapS = tx.wrapT = T.RepeatWrapping
  tx.anisotropy = 4
  return tx
}
// A branch, fence or leaf goes into one indexed surface. Front and back
// normals of each spray follow the light on a rounded mass of foliage.
function surface() {
  const xyz = [],
    normals = [],
    rgb = [],
    uv = [],
    flex = [],
    ix = [],
    // Triangles that can be left out where they would not be missed.
    spare = []
  function point(p, n, color, u, w, weight = 0) {
    const index = xyz.length / 3
    xyz.push(p.x, p.y, p.z)
    normals.push(n.x, n.y, n.z)
    rgb.push(color.r, color.g, color.b)
    uv.push(u, w)
    flex.push(weight)
    return index
  }
  function join(a, b, c, d, extra) {
    ;(extra ? spare : ix).push(a, b, c, c, d, a)
  }
  function paint(g, mat, cast = true, depth) {
    if (!ix.length) return
    const geo = new T.BufferGeometry()
    for (const [name, items, size] of [
      ['position', xyz, 3],
      ['normal', normals, 3],
      ['color', rgb, 3],
      ['uv', uv, 2],
      ['flex', flex, 1],
    ])
      geo.setAttribute(name, new T.Float32BufferAttribute(items, size))
    const core = ix.length
    for (const i of spare) ix.push(i)
    geo.setIndex(ix)
    geo.computeBoundingSphere()
    const mesh = new T.Mesh(geo, mat)
    mesh.castShadow = cast
    mesh.receiveShadow = true
    if (depth) mesh.customDepthMaterial = depth
    g.add(mesh)
    if (spare.length) {
      // The spare boughs stand last in the list, so the whole of a far
      // group, or its shadow, is drawn from the first part alone.
      const { center, radius } = geo.boundingSphere, all = ix.length, at = new T.Vector3()
      mesh.onBeforeShadow = () => (geo.drawRange.count = core)
      mesh.onBeforeRender = (renderer, scene, camera) => {
        const away = at.copy(center).applyMatrix4(mesh.matrixWorld).distanceTo(camera.position) - radius
        geo.drawRange.count = away > 38 ? core : all
      }
    }
    xyz.length = normals.length = rgb.length = uv.length = flex.length = ix.length = spare.length = 0
  }
  return { point, join, ix, paint }
}
let grain, contactTexture, earth
function groundTexture() {
  const r = rng(119)
  const map = canvas(512, 512, (g, w, h) => {
    g.fillStyle = '#e6e2dd'
    g.fillRect(0, 0, w, h)
    for (let i = 0; i < 3620; i++) {
      const x = w * r(),
        y = h * r(),
        s = 1 + r() ** 3 * 18
      g.fillStyle = i % 4 === 0 ? '#ffffff58' : '#5a452421'
      g.beginPath()
      g.ellipse(x, y, s, s * (0.41 + 0.31 * r()), r() * PI, 0, tau)
      g.fill()
    }
    for (let i = 0; i < 5470; i++) {
      const x = r() * w,
        y = r() * h,
        s = 0.59 + r() ** 3 * 4.1
      g.fillStyle = '#50231264'
      g.beginPath()
      g.ellipse(x, y + s * 0.59, s * 1.41, s, 0.6, 0, tau)
      g.fill()
      g.fillStyle = i % 4 ? '#f5d4a88a' : '#ffffff9e'
      g.beginPath()
      g.ellipse(x, y, s * 1.21, s * 0.77, 0.63, 0, tau)
      g.fill()
    }
    const px = g.getImageData(0, 0, w, h)
    for (let i = 0; i < px.data.length; i += 4) {
      const f = (r() - 0.5) * 36
      px.data[i] += f
      px.data[i + 1] += f
      px.data[i + 2] += f
    }
    g.putImageData(px, 0, 0)
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return map
}
function contactMap() {
  return canvas(128, 128, (c, w, h) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, '#201809be')
    g.addColorStop(0.25, '#2e1c118f')
    g.addColorStop(0.62, '#36221544')
    g.addColorStop(1, '#321e1400')
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
  })
}
export function grove(parent, seed = 1593) {
  const random = rng(seed),
    r = random,
    rnd = (a, b) => a + (b - a) * r()
  const soil = surface(),
    leaves = surface(),
    meadow = surface(),
    wood = surface(),
    solid = surface(),
    shade = surface()
  const clock = { value: 0 }
  const drift = []
  // Plants are placed in the coordinates of the district that owns them.
  const here = { root: parent }
  function pool(x, y, z, a, d, angle = 0) {
    const c = offset(angle, a),
      q = offset(angle + PI * 0.5, d),
      p = v(x, y, z)
    const point = (s, t) =>
      shade.point(
        p.clone().addScaledVector(c, s).addScaledVector(q, t),
        up,
        tint(0xffffff),
        (1 + s) / 2,
        (1 + t) / 2,
      )
    shade.join(point(-1, -1), point(-1, 1), point(1, 1), point(1, -1))
  }
  // A ring can sweep around the tangent of an irregular path. Parallel
  // transport keeps the grain continuous where a limb changes direction.
  function stem(list, sizes, color, sides = 5, target = wood, flute = 0.06) {
    let u,
      vv,
      t = 0
    for (let i = 0; i < list.length; i++) {
      const p = list[i],
        radius = sizes[i]
      const axis = list[min(list.length - 1, i + 1)]
        .clone()
        .sub(list[max(i - 1, 0)])
        .normalize()
      if (i === 0) u = abs(axis.x) > 0.84 ? v(0, 0, 1) : v(1, 0, 0)
      else t += p.distanceTo(list[i - 1])
      vv = axis.clone().cross(u).normalize()
      u = vv.clone().cross(axis)
      const shade = target === wood ? 0.82 + 0.18 * sin(i * 1.2) : 1
      for (let j = 0; j <= sides; j++) {
        const a = (tau * (j % sides)) / sides + flute * 0.59 * i
        const radial = u.clone().multiplyScalar(cos(a)).addScaledVector(vv, sin(a))
        const slope = radius * (1 + flute * sin(a * 3 + 0.3 * i) + 0.5 * flute * cos(a * 7))
        const normal = radial.clone().addScaledVector(axis, 0.09).normalize()
        const k = target.point(
          p.clone().addScaledVector(radial, slope),
          normal,
          tint(color, shade * (1 + flute * cos(5 * a))),
          (j / sides) * max(0.39, min(2.8, sizes[0] * 6)),
          t * 0.56,
          // How thin the wood is here, for what may be cleared from sight.
          target === wood ? max(0, 1 - radius * 9) : 0,
        )
        if (j && i) target.join(k - sides - 2, k - sides - 1, k, k - 1)
      }
    }
  }
  const pole = (a, b, w, c, tip = w) => stem([a, b], [w, tip], c, 4, wood, 0)
  function oval(p, w, h, d, c, n = 6) {
    const a = tint(c),
      ring = []
    const low = solid.point(p.clone().addScaledVector(up, -h), v(0, -1, 0), tint(a, 0.64), 0, 0)
    const high = solid.point(p.clone().addScaledVector(up, h), up, tint(a, 1.1), 0, 0)
    for (let i = 0; i < n; i++) {
      const o = offset((i * tau) / n, 1)
      ring.push(solid.point(p.clone().add(v(o.x * w, 0, o.z * d)), o, a, 0, 0))
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      solid.ix.push(ring[i], ring[j], high, ring[i], low, ring[j])
    }
  }
  // An apple or a haw: two rings and two ends. It clears from sight with
  // the leaves round it.
  function fruit(p, rad, c) {
    const a = tint(c), dark = tint(c, 0.7), n = 6, ring = []
    const low = solid.point(p.clone().addScaledVector(up, -rad * 0.82), v(0, -1, 0), dark, 0, 0, 1)
    const high = solid.point(p.clone().addScaledVector(up, rad * 0.78), up, a, 0, 0, 1)
    for (const [y, q] of [[-0.45, 0.86], [0.42, 0.92]])
      for (let i = 0; i < n; i++) {
        const o = offset((i * tau) / n, q, y)
        ring.push(solid.point(p.clone().addScaledVector(o, rad), o.normalize(), y < 0 ? dark : a, 0, 0, 1))
      }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      solid.ix.push(ring[i], low, ring[j], ring[i], ring[j], ring[n + j], ring[i], ring[n + j], ring[n + i], ring[n + i], ring[n + j], high)
    }
  }
  function cube(p, w, h, d, col) {
    const c = tint(col)
    for (let i = 0; i < 6; i++) {
      const n = i < 4 ? offset((i * PI) / 2, 1) : v(0, i === 4 ? 1 : -1, 0)
      const u = i < 4 ? offset(((i + 1) * PI) / 2, 1) : v(1, 0, 0),
        b = i < 4 ? up : v(0, 0, i === 4 ? -1 : 1)
      const point = (s, t) => {
        const pos = p.clone().add(
          n
            .clone()
            .addScaledVector(u, s)
            .addScaledVector(b, t)
            .multiply(v(w / 2, h / 2, d / 2)),
        )
        return soil.point(pos, n, c, (pos.x + pos.y) * 0.84, (pos.z + pos.y) * 0.84)
      }
      soil.join(point(-1, -1), point(1, -1), point(1, 1), point(-1, 1))
    }
  }
  function spray(
    target,
    tile,
    p,
    horizontal,
    vertical,
    col,
    normal,
    flex,
    spread = 0.58,
    baseShade = 0.78,
    anchor = 0.25,
  ) {
    const at = (i, j) => {
      const u = i - 0.5,
        w = j - 0.5
      const n = normal
        .clone()
        .addScaledVector(horizontal, (spread * u) / (0.001 + horizontal.length()))
        .addScaledVector(vertical, (spread * w) / (0.001 + vertical.length()))
        .normalize()
      return target.point(
        p.clone().addScaledVector(horizontal, u).addScaledVector(vertical, w),
        n,
        tint(col, j ? 1.1 : baseShade),
        ((tile % 4) + 0.009 + 0.982 * i) / 4,
        1 - (floor(tile / 4) + 0.991 - 0.982 * j) / 4,
        flex * (j ? 1 : anchor),
      )
    }
    target.join(at(0, 0), at(1, 0), at(1, 1), at(0, 1))
  }
  // One bough of the leaf sheet, as a card. It springs from `p` along
  // `axis`, and `face` is roughly the way its upper side looks. `light` is
  // where its leaves catch the light from.
  const cardAxis = v(), cardSide = v(), corner = v(), cornerLight = v(), paintColour = new T.Color()
  function sprig(tile, p, axis, face, long, wide, colour, light, shade, flex, twist = 0, extra = false) {
    cardAxis.copy(axis).normalize()
    cardSide.crossVectors(cardAxis, face)
    if (cardSide.lengthSq() < 1e-4) cardSide.set(cardAxis.z, 0.01, -cardAxis.x)
    cardSide.normalize()
    const flip = r() < 0.5, first = []
    for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      corner.copy(p).addScaledVector(cardAxis, long * (j - 0.06)).addScaledVector(cardSide, wide * (i - 0.5))
      // A little twist, so that no two cards lie in one plane.
      if (j) corner.addScaledVector(face, long * twist * (i ? 1 : -1))
      cornerLight.copy(light).addScaledVector(cardSide, 0.45 * (i - 0.5)).addScaledVector(cardAxis, 0.35 * (j - 0.3)).normalize()
      paintColour.copy(colour).multiplyScalar(shade * (j ? 1.06 : 0.74))
      first.push(
        leaves.point(
          corner,
          cornerLight,
          paintColour,
          ((tile % 4) + 0.012 + 0.976 * (flip ? 1 - i : i)) / 4,
          1 - (floor(tile / 4) + 0.996 - 0.984 * j) / 4,
          flex * (j ? 1 : 0.45),
        ),
      )
    }
    leaves.join(...first, extra)
  }
  // The leaves about the end of a limb: boughs that overlap like slates
  // round a low dome, their tips standing out from it.
  const about = v(), along = v(), away = v(), spot = v(), sun = v()
  function mass(p, radius, flat, out, o) {
    const n = max(3, round(o.count * (0.85 + 0.3 * r()))), phase = r() * tau
    for (let i = 0; i < n; i++) {
      const y = 1 - (1.45 * (i + 0.5)) / n, a = phase + i * 2.39996, q = sqrt(max(0, 1 - y * y))
      about.set(sin(a) * q, y, cos(a) * q)
      spot.copy(about).multiplyScalar(radius * (0.34 + 0.3 * r()))
      spot.y *= flat
      spot.add(p)
      // Outwards from the tree and from the dome, and up towards the light.
      along.copy(out).multiplyScalar(0.55).addScaledVector(about, 0.85)
      along.x += (r() - 0.5) * 0.9
      along.z += (r() - 0.5) * 0.9
      along.y += o.lift + (r() - 0.5) * 0.5
      // Some lie along the dome and some stand out from it.
      along.addScaledVector(about, -along.dot(about) * r() * 0.95)
      away.copy(about).addScaledVector(up, 0.5)
      away.x += (r() - 0.5) * 0.9
      away.z += (r() - 0.5) * 0.9
      sun.copy(about).multiplyScalar(0.6).addScaledVector(out, 0.55).addScaledVector(up, 0.42)
      const long = o.long * (0.78 + 0.46 * r())
      // Leaves inside and below stand in the shade of the rest.
      const shade = (0.66 + 0.3 * max(0, y) + 0.12 * q) * (0.86 + 0.26 * r()) * o.shade
      const turned = r() ** 2.2 * o.turn * (0.5 + 0.9 * max(0, y))
      leafTone.copy(o.colour).lerp(o.turned, min(0.92, turned))
      sprig(choose(r, o.tiles), spot, along, away, long, long * o.wide, leafTone, sun, shade, o.flex, (r() - 0.5) * 0.3, i % 5 > 2)
    }
  }
  const leafTone = new T.Color()

  function tree(x, y, z, height, species = 'oak', far = false) {
    if (height <= 0) return
    const o = habits[species] || habits.oak, h = height
    const w = o.half * h * rnd(0.88, 1.12), thick = o.trunk * h * rnd(0.86, 1.2)
    if (!far) {
      const what = flora[species] || flora.oak
      mark(here, x, y + h * 0.66, z, Math.max(0.6, w * 0.46), what)
      mark(here, x, y + h * 0.2, z, thick + 0.14, what, h * 0.2)
    }
    const apple = species === 'apple', bush = species === 'hawthorn'
    // Willows are cut at head height and grow again as a fan of rods. Some
    // hedgerow elms, oaks and ashes were cut the same way for firing.
    const pollard = species === 'willow' || (!apple && !bush && species !== 'poplar' && species !== 'yew' && r() < 0.14)
    const bark = choose(r, o.bark)
    const base = v(x, y, z), start = r() * tau
    const foot = pollard ? min(0.42 * h, max(1.9, h * rnd(0.24, 0.32))) : o.foot * h * rnd(0.88, 1.12)
    const lean = offset(start, h * rnd(0.01, 0.045))
    // Where the stem stands at a given height. It leans and wanders.
    const stemAt = (q) => base.clone().addScaledVector(up, q * h).addScaledVector(lean, q).add(offset(start + 1.7 + q * 4, thick * 0.6 * sin(q * 7)))
    const topOf = pollard ? foot / h + 0.02 : o.leader
    const rings = far ? [0, 0.045, 0.2, 0.5, 1] : [0, 0.03, 0.09, 0.22, 0.42, 0.66, 1]
    const wide = far ? [1.5, 1.08, 0.94, 0.78, pollard ? 1.05 : 0.2] : [1.7, 1.24, 1.02, 0.94, 0.84, 0.66, pollard ? 1.15 : 0.16]
    const trunkList = rings.map((q, i) => stemAt(i ? q * topOf : -0.06 / h))
    stem(trunkList, wide.map((k) => k * thick), bark, far ? 7 : 11, wood, 0.12)
    if (!far) pool(x, y + 0.015, z, thick * 4.2, thick * 3.87)
    if (!far)
      for (let j = 0; j < 7; j++) {
        const a = (j * tau) / 7 + rnd(-0.34, 0.34)
        stem(
          [base.clone().addScaledVector(up, thick * 2.1), base.clone().add(offset(a, thick, thick * 0.54)), base.clone().add(offset(a, thick * rnd(1.76, 3.12), -0.06))],
          [thick * 0.41, thick * 0.32, 0.003], bark, 5, wood, 0.13,
        )
      }
    // The knuckled head where the rods were cut, winter after winter: a
    // little wider than the trunk, dark with old wounds and lost in the shoots.
    if (pollard) oval(stemAt(topOf - 0.012), thick * 1.24, thick * 0.92, thick * 1.24, tint(bark, 0.52), far ? 7 : 9)

    // How far this tree has turned, and to what.
    const colour = tint(choose(r, o.green), rnd(0.9, 1.14)), turned = new T.Color(choose(r, o.turned))
    const turn = min(1.5, 0.28 + 1.5 * r() ** 2.6) * o.turns
    const size = o.spray * h * (far ? 1 : 0.8), flex = min(0.085, 0.011 * h)
    const masses = round(o.masses * (far ? 1 : 1.15)), spin = r() * tau
    for (let j = 0; j < masses; j++) {
      const q = (j + 0.5) / masses, a = spin + j * 2.39996 + rnd(-0.3, 0.3)
      // Height in the crown and how wide the crown is there.
      const level = o.shape === 'round' ? q ** 0.9 : q
      const girth = o.girth(level), reach = w * girth * rnd(0.62, 0.86)
      const at = stemAt(foot / h + (1 - foot / h) * (0.08 + 0.8 * level)).add(offset(a, reach))
      const radius = w * rnd(0.36, 0.5) * (0.72 + 0.42 * girth)
      const out = offset(a, girth, 0.25 + 0.9 * level ** 2).normalize()
      // The limb that carries it leaves the stem lower down and bends up.
      const root = pollard ? stemAt(topOf - 0.01) : stemAt(min(topOf * 0.93, (foot / h) * 0.86 + (o.leader - (foot / h) * 0.86) * level * 0.86))
      const span = root.distanceTo(at)
      const bend = root.clone().lerp(at, 0.5).add(offset(a + 1.6, span * rnd(-0.09, 0.09), span * (pollard ? 0.1 : -0.07)))
      const girthAt = thick * (pollard ? 0.26 : 0.5 - 0.3 * level) * (0.7 + 0.4 * r())
      if (far) stem([root, bend, at], [girthAt, girthAt * 0.62, girthAt * 0.2], bark, 4, wood)
      else stem([root, root.clone().lerp(bend, 0.55).addScaledVector(up, span * 0.02), bend, at], [girthAt, girthAt * 0.8, girthAt * 0.6, girthAt * 0.2], bark, 6, wood)
      // Side branches, seen where the leaves are thin.
      const forks = far ? 2 : 4
      for (let k = 0; k < forks; k++) {
        const from = bend.clone().lerp(at, (k / forks) * 0.8), b = a + (k % 2 ? 1 : -1) * rnd(0.6, 1.3)
        const tip = from.clone().add(offset(b, radius * rnd(0.7, 1.05), radius * rnd(0.15, 0.6)))
        stem([from, from.clone().lerp(tip, 0.5).addScaledVector(up, radius * 0.06), tip], [girthAt * 0.34, girthAt * 0.22, 0.004], bark, 3, wood)
      }
      const tone = mix(colour, tint(choose(r, o.green)), rnd(0.1, 0.5))
      mass(at, radius, o.flat, out, {
        tiles: o.tiles, count: o.count * (far ? 1 : 1.7), colour: tone, turned, turn, lift: o.lift, long: size, wide: o.wide,
        shade: 0.82 + 0.26 * level, flex,
      })
      if (apple || bush) {
        for (let n = 0; n < (far ? 3 : 7); n++) {
          const p = at.clone().add(offset(tau * r(), radius * rnd(0.5, 1), -radius * rnd(0, 0.5)))
          const rad = apple ? rnd(0.03, 0.045) : 0.012
          fruit(p, rad, apple ? choose(r, [0x9c3a20, 0xb0552a, 0xb99a3a, 0x8d9a3c]) : 0x8e2a1c)
        }
      }
    }
    // Leaves within, thin and in shade, that close the crown round its stem.
    const inner = round(masses * o.inner)
    for (let j = 0; j < inner; j++) {
      const q = (j + 0.5) / inner, a = spin + 1.2 + j * 2.39996, girth = o.girth(q)
      const p = stemAt(foot / h + (1 - foot / h) * (0.14 + 0.74 * q)).add(offset(a, w * girth * rnd(0.12, 0.42)))
      mass(p, w * 0.3, 0.8, offset(a, 0.7, 0.5).normalize(), {
        tiles: o.tiles, count: 4, colour, turned, turn: turn * 0.5, lift: o.lift, long: size * 1.12, wide: o.wide, shade: 0.6 + 0.24 * q, flex: flex * 0.7,
      })
    }
    if (far) return
    if (apple) {
      for (let j = 0; j < 6; j++) {
        const p = base.clone().add(offset(spin + j * 2.39, w * (0.22 + 0.4 * abs(cos(j * 3.717))), 0.034))
        oval(p, 0.036, 0.034, 0.035, j % 3 === 0 ? 0xb99a3a : 0x9c3a20)
        pool(p.x, y + 0.011, p.z, 0.092, 0.089)
      }
    }
    // Fallen leaves collect between roots. A few descend with the wind.
    for (let k = 0; k < 36; k++) {
      const p = base.clone().add(offset(r() * tau, w * sqrt(r()) * 0.93, rnd(0.012, 0.026)))
      const a = r() * tau, s = rnd(0.036, 0.075)
      spray(meadow, 15, p, offset(a, s), offset(a + 1.57, s * 1.23, 0.006), mix(turned, 0x9a6a30, r()), up, 0, 0.22, 0.89)
    }
    for (let k = 0; k < 6; k++)
      drift.push([base.clone().add(offset(tau * r(), w * rnd(0.18, 0.84))), h * rnd(0.38, 0.76), mix(turned, 0xc99a3a, 0.28), r()])
  }

  function patch(x, z, radius = 0.78, count = 12, level = 0) {
    // The dry stems stand above a shorter, cooler basal layer.
    const tall = rnd(0.16, 0.465),
      tone = choose(r, [0x7f8e36, 0x646f33, 0x8e9238, 0xb49c49, 0x6f8537])
    for (let k = 0; k < count; k++) {
      const p = offset(r() * tau, radius * sqrt(r())).add(v(x, level - 0.009, z))
      const a = tau * r(),
        h = tall * rnd(0.47, 1.16)
      const col = tint(tone, rnd(0.83, 1.29)),
        kind = r() < 0.2 ? 11 : r() < 0.5 ? 8 : 9
      for (let j = 0; j < 2; j++) {
        const n = a + j * PI * 0.5
        const stem = offset(n + PI * 0.5, h * rnd(-0.235, 0.235), h)
        spray(
          meadow,
          kind,
          p.clone().addScaledVector(stem, 0.5),
          offset(n, h * (kind === 11 ? 1.44 : 1.07)),
          stem,
          col,
          offset(n, 0.29, 1),
          h * 0.19,
          0.43,
          0.31,
          0,
        )
      }
      if (r() < 0.29) {
        const H = h * rnd(1.16, 1.69)
        spray(
          meadow,
          10,
          p.clone().add(v(0, 0.5 * H, 0)),
          offset(a, 0.76 * H),
          v(0, H, 0),
          choose(r, [0xe3bf71, 0xdab66b, 0xb29549]),
          up,
          H * 0.24,
          0.37,
          0.42,
          0,
        )
      }
      if (r() < 0.123) {
        const n = r() * tau,
          L = h * 0.76,
          C = choose(r, [0x839145, 0x689452, 0x647c45])
        for (let j = 0; j < 3; j++) {
          const dir = n + j * 2.1,
            axis = offset(dir, L * 0.54, L * rnd(0.22, 0.69))
          spray(
            meadow,
            13,
            p.clone().addScaledVector(axis, 0.5),
            offset(dir + 1.57, L * 0.42),
            axis,
            C,
            up,
            L * 0.09,
            0.24,
            0.37,
            0,
          )
        }
      }
    }
  }
  // `ground` gives the height of the ground, where it is not level.
  function hedge(x1, z1, x2, z2, high = 1.3, ground = null) {
    const a = v(x1, 0, z1),
      b = v(x2, 0, z2),
      len = b.distanceTo(a)
    if (len < 0.05) return
    const dir = Math.atan2(x2 - x1, z2 - z1),
      normal = dir + PI / 2,
      n = ceil(len / 0.79)
    const col = choose(r, [0x738033, 0x535e2b, 0x849034, 0x727538, 0x7d913d])
    const slant = choose(r, [-1, 1]), hedgeTurned = new T.Color(0xa8562e)
    for (let i = 0; i < n; i++) {
      const p = a.clone().lerp(b, (i + 0.5) / n)
      if (ground) p.y = ground(p.x, p.z)
      if (i % 2 === 0) mark(here, p.x, p.y + high * 0.5, p.z, Math.max(0.55, high * 0.5), flora.hedge)
      const h = high * (1 + 0.093 * sin(i * 1.18) + rnd(-0.066, 0.094))
      const k = col === 0x535e2b ? 0.075 : 0.207
      const base = mix(col, 0xbe6e2c, k * r())
      pool(p.x, p.y + 0.012, p.z, min(0.98, (len / n) * 1.47), 0.64, dir)
      const middle = p.clone().add(offset(normal, rnd(-0.16, 0.16), high * 0.356))
      const tip = middle.clone().add(offset(dir, 0.39 * slant, h * 0.31))
      stem([p, middle, tip], [0.046, 0.033, 0.017], 0x705034, 4, wood)
      if (i % 5 === 0) pole(p, p.clone().add(v(0.07, h * 0.973, 0.02)), 0.033, 0x795231)
      const leafy = { tiles: habits.hawthorn.tiles, turned: hedgeTurned, turn: 0.5, lift: 0.2, long: 0.62, wide: 0.95 }
      mass(middle, 0.56, (0.4 * h) / 0.56, offset(normal, choose(r, [-0.4, 0.4])), { ...leafy, count: 11, colour: tint(base, 1.2), shade: 0.8, flex: 0.012 })
      mass(tip, 0.54, (0.36 * h) / 0.54, offset(normal, 0, 0.6), { ...leafy, count: 12, colour: tint(base, 1.45), shade: 1, flex: 0.02 })
      for (let j = 0; j < 2; j++) {
        const side = r() > 0.5 ? -0.41 : 0.41
        const s = p
          .clone()
          .add(offset(dir, rnd(-0.248, 0.25), h * rnd(0.45, 0.883)))
          .add(offset(normal, side * 1.1))
        const c = r() < 0.7 ? 0xc83820 : 0x94251b
        for (let k = 0; k < 4; k++)
          oval(s.clone().add(offset(k * 1.85, 0.028, rnd(-0.033, 0.022))), 0.016, 0.018, 0.016, c, 4)
      }
      patch(p.x, p.z, 0.77, 5, p.y)
    }
  }
  function wattle(x1, z1, x2, z2, h) {
    const len = hypot(x2 - x1, z2 - z1)
    if (len < 0.2) return
    const a = v(x1, 0.03, z1),
      b = v(x2, 0.03, z2)
    const n = ceil(len / 0.46),
      dir = Math.atan2(x2 - x1, z2 - z1)
    for (let k = 0; k <= n; k++) {
      const bot = a.clone().lerp(b, k / n)
      bot.y = -0.011
      const top = bot.clone().add(offset(dir, rnd(-0.042, 0.042), h + rnd(0.045, 0.158)))
      pole(bot, top, 0.033, 0x87644a, 0.025)
      oval(top, 0.025, 0.009, 0.025, 0xc29a67, 4)
    }
    const num = ceil(h / 0.069)
    for (let j = 0; j < num; j++) {
      let back
      for (let k = 0; k <= n; k++) {
        const p = a
          .clone()
          .lerp(b, k / n)
          .add(offset(dir + PI / 2, (j + k) % 2 ? 0.048 : -0.048, (j * h) / num + 0.025 + rnd(-0.009, 0.009)))
        if (k) pole(back, p, rnd(0.019, 0.031), choose(r, [0x8f633a, 0xae814e, 0x705034, 0x805434]))
        back = p
      }
    }
  }
  function crop(x, y, z, s, kind) {
    const p = v(x, y, z),
      a = r() * tau
    const root = kind === 0,
      cabbage = kind === 1
    pool(x, y + 0.008, z, (cabbage ? 0.356 : 0.217) * s, (cabbage ? 0.332 : 0.206) * s)
    const col = choose(r, root ? [0x6d9238, 0x7c943d, 0x74944c] : [0x407656, 0x6e8d53, 0x51744c, 0x65805b])
    if (root) {
      oval(p.clone().addScaledVector(up, -0.008), 0.068, 0.07, 0.068, 0xf0dbc0)
      oval(p.clone().addScaledVector(up, 0.032), 0.053, 0.032, 0.053, 0x966873)
    } else if (cabbage) {
      oval(p.clone().addScaledVector(up, 0.117), 0.118, 0.11, 0.116, mix(col, 0xb8c581, 0.62), 8)
    }
    const n = root ? 6 : cabbage ? 10 : 7
    const rad = root ? 0.192 : cabbage ? 0.248 : 0.134
    for (let j = 0; j < n; j++) {
      const d = j * 2.4 + a,
        size = s * rnd(0.8, 1.15)
      const h = root ? 0.142 : cabbage ? 0.144 : 0.382
      const length = rad * size
      const stem = offset(d, length * rnd(0.6, 1.14), h * size * rnd(0.72, 1.52))
      const center = p
        .clone()
        .addScaledVector(stem, 0.5)
        .addScaledVector(up, root ? 0.044 : 0.025)
      const cross = offset(d + 1.57, kind === 2 ? 0.058 : length * 1.06)
      spray(
        meadow,
        kind === 2 ? 13 : 12,
        center,
        cross,
        stem,
        tint(col, rnd(0.85, 1.24)),
        offset(d, 0.34, 1),
        h * 0.14,
        0.85,
        0.39,
        0,
      )
    }
  }
  function garden(x, z, width, depth) {
    if (width < 1.5 || depth < 1.5) return
    const f = 0.44 + r() * 0.22,
      gate = min(1.14, width * 0.21)
    const west = x - width / 2,
      east = x + width / 2,
      near = z + depth / 2,
      far = z - depth / 2
    cube(v(x, 0.003, z), width, 0.019, depth, 0xb2936c)
    wattle(west, near, west, far, f)
    wattle(east, near, east, far, f)
    wattle(west, far, east, far, f)
    wattle(west, near, x - gate * 0.5, near, f)
    wattle(x + gate * 0.5, near, east, near, f)
    const beds = max(1, floor((width - gate - 0.38) / 2.84)),
      length = ((width - gate - 0.38) * 0.5) / beds
    const sections = max(1, ceil(depth / 3.77))
    const rise = (depth - 0.2) / sections,
      dx = length - 0.185,
      dz = rise - 0.23
    const phase = floor(4 * r())
    for (let side of [-1, 1])
      for (let k = 0; k < beds; k++)
        for (let j = 0; j < sections; j++) {
          const cx = x + side * (gate / 2 + length * (k + 0.5)),
            cz = far + 0.1 + rise * (j + 0.5)
          const kind = (phase + k + (side + 1) / 2 + j * 3) % 4
          cube(v(cx, 0.058, cz), dx, 0.116, dz, 0x694a31)
          const bed = [
            ['turnips', 'carrots', 'parsnips', 'onions', 'leeks'],
            ['coleworts'],
            ['spinach', 'lettuce', 'sorrel'],
            ['marigold'],
          ][kind]
          mark(here, cx, 0.22, cz, Math.min(0.95, Math.max(dx, dz) * 0.5), flora[chosen(bed, cx * 7.3 + cz * 3.1)])
          if (j === 0 || j === sections - 1) {
            for (const i of [-1, 1])
              pole(
                v(cx + dx * 0.5 * i, 0.117, cz - 0.5 * dz),
                v(cx + dx * 0.5 * i, 0.117, cz + 0.5 * dz),
                0.034,
                0x8b5731,
              )
          }
          const rows = max(1, floor(dx / (kind === 1 ? 0.54 : 0.35))),
            plants = max(1, floor(dz / (kind === 1 ? 0.47 : 0.37)))
          for (let i = 0; i < rows; i++) {
            const px = cx + ((i + 0.5) / rows - 0.5) * dx
            cube(
              v(px, 0.112, cz),
              dx / rows - 0.021,
              0.067,
              dz - 0.023,
              choose(r, [0x68472d, 0x705232, 0x78583c]),
            )
            for (let n = 0; n < plants; n++) {
              const pz = cz + ((n + 0.5) / plants - 0.5) * dz
              if (r() < 0.064) continue
              if (kind !== 3) crop(px + rnd(-0.033, 0.033), 0.145, pz, rnd(0.87, 1.11), kind)
              else {
                const a = r() * tau,
                  H = rnd(0.185, 0.51)
                const herb = choose(r, [0x73853f, 0x718c5e, 0x5c7a51])
                for (let q of [a, a + 1.57])
                  spray(
                    meadow,
                    14,
                    v(px, 0.128 + H * 0.5, pz),
                    offset(q, 0.53),
                    v(0, H, 0),
                    herb,
                    up,
                    0.052,
                    0.53,
                    0.57,
                    0,
                  )
                if (n % 3 === 0) {
                  const y = 0.143 + H * 0.82,
                    head = v(px, y, pz)
                  pole(v(px, 0.125, pz), head, 0.008, 0x526538)
                  for (let k = 0; k < 6; k++)
                    oval(
                      head.clone().add(offset((k * tau) / 6, 0.029, 0.007)),
                      0.021,
                      0.012,
                      0.022,
                      0xe59222,
                      4,
                    )
                  oval(head, 0.022, 0.017, 0.022, 0x904820, 5)
                }
              }
            }
          }
          for (let k = 0; k < dx * dz * 6; k++) {
            const p = v(cx + dx * (r() - 0.5), 0.147, cz + dz * (r() - 0.5))
            oval(p, 0.029, 0.013, 0.022, choose(r, [0x886144, 0x533720, 0x66492c]), 3)
          }
        }
    for (let i = 0; i < width * depth; i++) {
      const px = x + rnd(-gate / 2, gate / 2)
      const pz = z + depth * (r() - 0.5)
      oval(v(px, 0.019, pz), 0.022, 0.014, 0.017, choose(r, [0xbaa075, 0x84502c, 0x755735]), 3)
    }
    patch(west, near, 0.46, 9)
    patch(east, near, 0.46, 8)
  }
  let flutter
  function finish() {
    const job = finishSteps()
    while (!job.next().done) continue
  }
  function* finishSteps() {
    grain ??= barkTexture()
    contactTexture ??= contactMap()
    earth ??= groundTexture()
    for (const map of [grain, contactTexture, earth]) map.userData.persistent = true
    const options = { vertexColors: true, side: T.DoubleSide }
    const timber = new T.MeshPhongMaterial({
      ...options,
      map: grain,
      bumpMap: grain,
      bumpScale: 0.05,
      specular: 0x0d0a08,
    })
    // The branches that carried the leaves go with them, and the fruit.
    const clears = (s) => {
      Object.assign(s.uniforms, clearUniforms)
      s.vertexShader = 'attribute float flex; varying float vThin;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvThin=flex;')
      s.fragmentShader = 'varying float vThin;\n' + s.fragmentShader
        .replace(/#include <lights_(phong|lambert)_pars_fragment>/, (at) => at + '\n' + clearGLSL)
        .replace('#include <map_fragment>', '#include <map_fragment>\nfloat speck=fract(gl_FragCoord.x*.75+gl_FragCoord.y*.5);\nif(smoothstep(.2,.5,vThin)>speck) keepClear(speck);\nelse if(atLens()<=speck*.98+.01) discard;')
    }
    timber.name = 'Bark'
    timber.onBeforeCompile = clears
    timber.customProgramCacheKey = () => 'grove-wood-4'
    const whole = new T.MeshLambertMaterial(options)
    whole.name = 'Fruit'
    whole.onBeforeCompile = clears
    whole.customProgramCacheKey = () => 'grove-solid-4'
    const foliage = leafMaterial(clock), depth = foliageShadow(clock)
    const darken = new T.MeshBasicMaterial({
      map: contactTexture,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
    })
    wood.paint(parent, timber)
    yield
    solid.paint(parent, whole)
    soil.paint(parent, new T.MeshLambertMaterial({ ...options, map: earth }))
    yield
    leaves.paint(parent, foliage, true, depth)
    yield
    meadow.paint(parent, foliage, false)
    yield
    shade.paint(parent, darken, false)
    if (drift.length) {
      const geo = new T.IcosahedronGeometry(1, 0)
      flutter = new T.InstancedMesh(geo, new T.MeshLambertMaterial({ side: T.DoubleSide }), drift.length)
      flutter.frustumCulled = false
      flutter.instanceMatrix.setUsage(T.DynamicDrawUsage)
      drift.forEach(([, h, col], i) => flutter.setColorAt(i, col))
      parent.add(flutter)
      update(0)
    }
  }
  const scratch = new T.Object3D()
  function update(t) {
    clock.value = t
    if (!flutter) return
    drift.forEach(([p, h, , phase], i) => {
      const u = (phase + t * 0.048) % 1,
        ang = t * 1.35 + phase * 11
      const s = 0.028 + phase * 0.019
      const f = min(1, u * 21, max(0, 1 - u * 1.51) * 17)
      const gust = streetGust(t, p.x, p.z)
      scratch.position.set(
        p.x + u * 1.542 + 0.57 * cos(ang) + 1.16 * gust,
        p.y + h * max(0, 1 - u * 1.54) + 0.022,
        p.z + 0.37 * sin(ang * 0.82) + 0.56 * gust,
      )
      scratch.scale.set(s * f, 0.004 * f, 0.61 * s * f)
      scratch.rotation.set(ang * 1.79, ang * 0.53, sin(ang))
      scratch.updateMatrix()
      flutter.setMatrixAt(i, scratch.matrix)
    })
    flutter.instanceMatrix.needsUpdate = true
  }
  return { tree, hedge, garden, patch, finish, finishSteps, update }
}
