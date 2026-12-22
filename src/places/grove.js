// A planted landscape in metres. Branches follow their own tapering paths.
// Sprays sit on those branches at fixed angles in space, even when seen
// from the other side of a lane or from a gallery above the crown.
import * as T from 'three'
import { rng } from '../motion.js'
import { breeze, gustGLSL, streetGust } from '../world/air.js'
import { mark } from '../things/labels.js'
import { plants as flora, chosen } from '../things/catalogue.js'

const { sin, cos, abs, min, max, hypot, PI, ceil, floor, sqrt } = Math
const tau = PI * 2,
  v = (...a) => new T.Vector3(...a)
const up = v(0, 1, 0)
const offset = (angle, r, y = 0) => v(sin(angle) * r, y, cos(angle) * r)
const tint = (c, k = 1) => new T.Color(c).multiplyScalar(k)
const mix = (c, d, t) => new T.Color(c).lerp(new T.Color(d), t)
const choose = (r, set) => set[floor(r() * set.length)]
const hue = (c, k) => tint(c, k).lerp(new T.Color(0xffcc70), max(0, k - 1) * 0.075)
const sizes = {
  // half width, trunk radius, point of first main branch, foliage depth, palette
  oak: [0.409, 0.034, 0.351, 0.85, [0x929139, 0xb49b3c, 0xc0742b, 0x9d6628, 0x768139]],
  elm: [0.291, 0.024, 0.389, 1.25, [0x799046, 0xc6a140, 0xae9831, 0xdaa638, 0xa9a937]],
  apple: [0.478, 0.027, 0.298, 0.76, [0x677d36, 0x7d842d, 0x98a634, 0xac933e]],
  willow: [0.342, 0.042, 0.326, 1.15, [0x879253, 0xa2aa64, 0xa6a253, 0x819260]],
  poplar: [0.278, 0.031, 0.347, 1.35, [0xad9936, 0x919c41, 0xc9a432, 0xd2a62e]],
  ash: [0.337, 0.022, 0.418, 1.05, [0x7a9237, 0x788a41, 0xb0a843, 0xb89436]],
  hawthorn: [0.449, 0.024, 0.184, 0.87, [0x708333, 0x8d8732, 0xae572b, 0x826633]],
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
function barkTexture() {
  const r = rng(371)
  const tx = canvas(256, 512, (c, w, h) => {
    c.fillStyle = '#e2ddd8'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 460; i++) {
      const x = r() * w,
        y = r() * h,
        size = r() ** 1.4
      const points = Array.from({ length: 6 }, (_, j) => [
        x + size * 10 * sin(x * 12 + 0.74 * j) + 5 * r(),
        y + j * (0.9 + 17 * size),
      ])
      c.lineWidth = 1 + size * 2.8
      for (const dx of [-w, 0, w])
        for (const dy of [-h, 0]) {
          c.beginPath()
          for (const [a, b] of points) c.lineTo(a + dx, b + dy)
          c.strokeStyle = i % 4 === 0 ? '#ffecd18a' : '#4b27207a'
          c.stroke()
          c.lineWidth *= 0.45
          c.strokeStyle = i % 4 === 0 ? '#fffcdf38' : '#160e1836'
          c.stroke()
        }
    }
    for (let i = 0; i < 90; i++) {
      c.fillStyle = '#ccd6a669'
      for (let j = 0, x = r() * w, y = r() * h; j < 4; j++) {
        c.beginPath()
        c.ellipse(x + r() * 8, y + r() * 14, r() * 4, r() * 8, 0, 0, tau)
        c.fill()
      }
    }
  })
  tx.wrapS = tx.wrapT = T.RepeatWrapping
  return tx
}
// A repeatable brush atlas. Keep the interior of a mass denser and
// darker than its edges, with individually visible leaves at the tips.
function foliageTexture() {
  const r = rng(1949)
  const grey = (k, warm = 0) => {
    const m = floor(min(251, max(25, k)))
    return 'rgb(' + min(255, m + warm) + ',' + m + ',' + max(0, m - warm) + ')'
  }
  return canvas(1536, 1536, (c) => {
    function leaf(x, y, a, w, h, col) {
      const u = cos(a),
        v = sin(a)
      c.beginPath()
      c.moveTo(x - h * u, y - h * v)
      c.quadraticCurveTo(x - w * v, y + w * u, x + h * u, y + h * v)
      c.quadraticCurveTo(x + w * 0.81 * v, y - w * 0.81 * u, x - h * u, y - h * v)
      c.fillStyle = col
      c.fill()
    }
    function twig(x, y, angle, len, size, lance) {
      const d = 0.32 * (r() - 0.5)
      const fx = x + len * cos(angle),
        fy = y + len * sin(angle)
      c.lineWidth = size * 0.125
      c.strokeStyle = '#85746a'
      c.beginPath()
      c.moveTo(x, y)
      c.quadraticCurveTo(x + cos(angle + d) * len * 0.56, y + sin(angle + d) * len * 0.56, fx, fy)
      c.stroke()
      for (let k = 0; k < 8; k++) {
        const u = 0.14 + 0.102 * k,
          ang = angle + 0.84 * (k % 2 ? 1 : -1) + 0.64 * (r() - 0.5)
        const rad = size * (0.64 + 0.46 * r())
        const a = x + cos(angle + d * (1 - u)) * u * len,
          b = y + sin(angle + d * (1 - u)) * u * len
        leaf(
          a + cos(ang) * rad,
          b + sin(ang) * rad,
          ang,
          rad * (lance ? 0.38 : 0.85),
          rad * 1.2,
          grey(151 + 52 * u + 63 * r(), floor(r() * 20)),
        )
      }
      leaf(fx, fy, angle, size * 0.76, size, grey(236))
    }
    for (let n = 0; n < 16; n++) {
      c.save()
      c.translate((n % 4) * 384, floor(n / 4) * 384)
      c.scale(1.5, 1.5)
      c.beginPath()
      c.rect(3, 3, 250, 250)
      c.clip()
      if (n < 6) {
        const lance = n === 4
        const spurs = n % 2 ? 9 : 14
        for (let k = 0; k < spurs; k++) {
          const a = (k * tau) / spurs
          twig(128 + 43 * cos(a), 128 + 43 * sin(a), a, 36 + 29 * r(), lance ? 7 : 8, lance)
        }
        for (let k = 0; k < 25; k++) {
          const a = 2.4 * k,
            d = k < 4 ? 12 : 25 + 41 * r(),
            w = 19 + r() * 19
          const x = 128 + cos(a) * d,
            y = 128 + sin(a) * d
          c.fillStyle = grey(118 + r() * 45)
          c.beginPath()
          c.ellipse(x, y, w * 0.92, w * 0.83, 0.6 * a, 0, tau)
          c.fill()
        }
        for (let k = 0; k < 66; k++) {
          const a = k * 2.3999 + 0.36 * r(),
            d = 86 * sqrt(r()) * (1 + 0.12 * sin(a * 5 + n))
          const x = 128 + d * cos(a),
            y = 128 + d * sin(a)
          const lum = 203 - 0.26 * y + 0.32 * d + 67 * (r() - 0.5)
          const count = lance ? 14 : 11
          for (let j = 0; j < count; j++) {
            const b = j * 2.36,
              t = 17 * sqrt(r()),
              size = 4 + 7 * r()
            const dir = (lance ? 1.58 : a * 0.46) + 0.96 * (r() - 0.5)
            leaf(
              x + t * cos(b),
              y + t * sin(b),
              dir,
              size * (lance ? 0.51 : 1.11),
              size * (lance ? 1.45 : 1.06),
              grey(lum - 22 + 68 * r(), floor(r() * 22)),
            )
          }
        }
      } else if (n === 6 || n === 7) {
        // The stem begins on the lower edge for attachment to twigs.
        const fine = n === 7
        for (let k = 0; k < 5; k++) {
          const x = 125 + 8 * sin(k),
            y = 228 - k * 20
          twig(x, y, -1.57 + [0.61, -0.71, 0.46, -0.56, 0.02][k], 118 - 5 * k, 17, fine)
        }
        c.lineWidth = 3
        c.strokeStyle = '#977f65'
        c.beginPath()
        c.moveTo(128, 256)
        c.lineTo(123, 189)
        c.lineTo(132, 132)
        c.stroke()
      } else if (n < 12) {
        // Four strokes for the grassy verges: fine, bent, seed heads, rosettes.
        const num = [22, 14, 11, 17][n - 8]
        for (let k = 0; k < num; k++) {
          const x = 128 + (r() - 0.5) * 110,
            y = 255
          const spread = (r() - 0.5) * 109 + (n === 9 ? 21 : 0)
          const h = (0.35 + 0.58 * r()) * (1 - abs(spread) / 186) * 254
          const w = 1.6 + (0.66 + r()) * (n === 11 ? 10 : n === 10 ? 0.63 : 3.6)
          c.fillStyle = grey(142 + 110 * r(), floor(r() * 14))
          c.beginPath()
          c.moveTo(x - w, y)
          c.quadraticCurveTo(x - w + 0.1 * spread, y - h * 0.8, x + spread, y - h)
          c.quadraticCurveTo(x + w + 0.1 * spread, y - h * 0.8, x + w, y)
          c.fill()
          if (n === 10) {
            for (let j = 0; j < 8; j++) {
              const u = x + spread + j * spread * 0.037,
                v = y - h - j * 4
              leaf(u, v, 1.51 + spread * 0.006 + (j % 2 ? 0.57 : -0.57), 2.75, 6, grey(207 + 46 * r()))
            }
          }
        }
      } else if (n === 12 || n === 13) {
        // Brassica leaves, scalloped and veined.
        for (const s of [-1, 1]) {
          c.beginPath()
          c.moveTo(128, 256)
          for (let k = 0; k <= 72; k++) {
            const u = k / 72,
              d = sin(PI * u) ** 0.43 * u ** 0.43 * 126
            c.lineTo(128 + s * d * (1 + 0.065 * sin(k * 0.73) + 0.032 * sin(k * 2)), 250 - 239 * u)
          }
          c.lineTo(128, 8)
          c.fillStyle = s === 1 ? '#dbdcbb' : '#f4f6de'
          c.fill()
          c.strokeStyle = '#fffad99a'
          c.lineWidth = 3
          for (let j = 0; j < 7; j++) {
            const y = 201 - j * 23
            c.beginPath()
            c.moveTo(128, y)
            c.quadraticCurveTo(128 + s * 34, y - 14, 128 + s * (83 - j * 6), y - 49)
            c.stroke()
          }
        }
        c.lineWidth = 6
        c.strokeStyle = '#ffffe9'
        c.beginPath()
        c.moveTo(128, 252)
        c.lineTo(128, 21)
        c.stroke()
      } else if (n === 14) {
        for (let k = 0; k < 15; k++) {
          let x = 128 + (r() - 0.5) * 118,
            y = 247
          const d = x - 128,
            h = r() * 129 + 59
          for (let j = 0; j < 5; j++) {
            const u = j * 0.18
            c.strokeStyle = '#9b9a73'
            c.lineWidth = 2
            c.beginPath()
            c.moveTo(x, y)
            x += d * 0.067
            y -= h * 0.18
            c.lineTo(x, y)
            c.stroke()
            for (let s of [-1, 1]) leaf(x + 8 * s, y - 8, -1.6 + s * 0.65, 8, 16, grey(156 + r() * 93))
          }
        }
      } else {
        leaf(128, 128, -1.13, 107, 125, '#faf5da')
        c.strokeStyle = '#846247'
        c.lineWidth = 6
        c.beginPath()
        c.moveTo(165, 45)
        c.lineTo(71, 253)
        c.stroke()
      }
      c.restore()
    }
  })
}
const movement = `
#include <begin_vertex>
if(flex>0.){
  vec3 pin=(modelMatrix*vec4(position,1.)).xyz;
  float gust=streetGust(uGroveTime-.19,pin.xz);
  float ripple=sin(uGroveTime*1.39-dot(pin.xz,vec2(.81,.65)));
  float flutter=sin(pin.z*2.3+pin.y*3.+uGroveTime*2.92);
  float arc=.86*gust+(.29+.24*gust)*ripple+.14*flutter;
  transformed+=(vec3(downwind.x*arc,.12*flutter,downwind.y*arc)*mat3(modelMatrix))*flex;
}
`
function animated(mat, clock, foliage) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.uGroveTime = clock
    s.uniforms.breeze = breeze
    s.vertexShader =
      gustGLSL + 'uniform float uGroveTime; attribute float flex;\n' +
      s.vertexShader.replace('#include <begin_vertex>', movement)
    if (foliage) {
      // Shading follows the enclosing crown, independent of card orientation.
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <normal_fragment_begin>',
          '#include <normal_fragment_begin>\n normal *= faceDirection; nonPerturbedNormal = normal;',
        )
        .replace(
          '#include <map_fragment>',
          `
       vec4 paint=texture2D(map,vMapUv);
       diffuseColor*=vec4(min(paint.rgb/max(.26,paint.a),vec3(1.0)),paint.a);
     `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
       #if NUM_DIR_LIGHTS > 0
       float halo=pow(max(0.,dot(normalize(-vViewPosition), directionalLights[0].direction)),3.);
       outgoingLight+=diffuseColor.rgb*directionalLights[0].color*(.025+.19*halo);
       #endif
       #include <opaque_fragment>
     `,
        )
    }
  }
  mat.customProgramCacheKey = () => (foliage ? 'grove-leaf-1' : 'grove-depth-1')
  return mat
}

// A branch, fence or leaf goes into one indexed surface. Front and back
// normals of each spray follow the light on a rounded mass of foliage.
function surface() {
  const xyz = [],
    normals = [],
    rgb = [],
    uv = [],
    flex = [],
    ix = []
  function point(p, n, color, u, w, weight = 0) {
    const index = xyz.length / 3
    xyz.push(p.x, p.y, p.z)
    normals.push(n.x, n.y, n.z)
    rgb.push(color.r, color.g, color.b)
    uv.push(u, w)
    flex.push(weight)
    return index
  }
  function join(a, b, c, d) {
    ix.push(a, b, c, c, d, a)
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
    geo.setIndex(ix)
    geo.computeBoundingSphere()
    const mesh = new T.Mesh(geo, mat)
    mesh.castShadow = cast
    mesh.receiveShadow = true
    if (depth) mesh.customDepthMaterial = depth
    g.add(mesh)
    xyz.length = normals.length = rgb.length = uv.length = flex.length = ix.length = 0
  }
  return { point, join, ix, paint }
}
let canopy, grain, contactTexture, earth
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
  function clump(p, w, h, d, col, species, far, wind, rings = far ? 5 : 10, r = random) {
    const rnd = (a, b) => a + (b - a) * r()
    const phase = r() * tau,
      willow = species === 'willow'
    const tile = willow ? 4 : species === 'hawthorn' ? 5 : floor(r() * 4)
    const shade = willow ? 0.95 : 0.81
    // A spherical spiral around an airy core. The upper leaves turn to
    // the sky, the lower ones carry cooler shadow and broken silhouettes.
    for (let i = 0; i < rings; i++) {
      const a = phase + i * 2.39996,
        k = (i + 0.5) / rings,
        flat = sqrt(1 - (2 * k - 1) ** 2)
      const len = rnd(0.31, 0.67),
        u = offset(a, flat, 1.58 * (k - 0.47))
      const center = p.clone().add(
        u
          .clone()
          .multiply(v(w, h, d))
          .multiplyScalar(len),
      )
      const width = rnd(1.29, 1.77) * (far ? 1.22 : 1)
      const H = offset(a + 0.5 * PI, width).multiply(v(w, h, d))
      const V = offset(a, width * (0.47 - k) * 1.53, width * (0.38 + 0.84 * flat)).multiply(v(w, h, d))
      const n = u.normalize().addScaledVector(up, 0.81).normalize()
      const light = shade * (0.59 + 0.61 * k + rnd(-0.141, 0.21))
      spray(leaves, tile, center, H, V, hue(col, light), n, wind, 1.09, 0.83, 0.72)
    }
    if (!far) {
      const count = willow ? 10 : 5
      // Lighter individual twigs at the edge interrupt the leaf clusters.
      for (let i = 0; i < count; i++) {
        const a = phase + (i * tau) / count
        const len = rnd(0.38, 0.86)
        const u = offset(a, 0.84, rnd(-0.72, 0.61))
        const center = p.clone().add(u.clone().multiply(v(w, h, d)))
        const H = offset(a + 0.5 * PI, w * len * (willow ? 0.57 : 0.84))
        const V = offset(a, w * len * (willow ? 0.15 : 0.82), willow ? -h * len * 1.34 : len * h * u.y)
        spray(
          leaves,
          willow || species === 'ash' ? 7 : 6,
          center,
          H,
          V,
          hue(col, rnd(0.69, 1.23)),
          u.normalize().addScaledVector(up, 0.59).normalize(),
          wind * 1.16,
          0.67,
          0.7,
          0.62,
        )
      }
    }
  }
  function tree(x, y, z, height, species = 'oak', far = false) {
    if (height <= 0) return
    const [width, radius, split, ratio, palette] = sizes[species] || sizes.oak
    const h = height,
      w = width * h * rnd(0.83, 1.14),
      thick = radius * h * rnd(0.86, 1.25)
    if (!far) {
      const what = flora[species] || flora.oak
      mark(here, x, y + h * 0.66, z, Math.max(0.6, w * 0.46), what)
      mark(here, x, y + h * 0.2, z, thick + 0.14, what, h * 0.2)
    }
    const bush = species === 'hawthorn',
      apple = species === 'apple',
      willow = species === 'willow'
    const pollard = willow || (!apple && !bush && species !== 'poplar' && r() < 0.17)
    const tinting = choose(r, palette)
    const crown = tint(tinting, rnd(0.9, 1.31))
    const bark = choose(r, [0x6a5847, 0x6f6150, 0x5f5446, 0x64524a, 0x776754])
    const base = v(x, y, z),
      start = r() * tau,
      lean = offset(start, h * rnd(0.006, 0.05))
    const fork = pollard ? min(0.51 * h, max(1.7, h * rnd(0.23, 0.334))) : split * h * rnd(0.81, 1.11)
    const top = base.clone().add(lean).addScaledVector(up, fork)
    const low = base.clone().addScaledVector(up, -0.06)
    const end = top.clone().addScaledVector(up, 0.06 * h)
    const body = far
      ? [
          low,
          base
            .clone()
            .lerp(top, 0.56)
            .add(offset(start + 1.7, thick * 0.69)),
          top,
        ]
      : [
          low,
          base.clone().addScaledVector(up, 0.05 * h),
          base
            .clone()
            .lerp(top, 0.41)
            .add(offset(start + 1.7, thick * 0.42)),
          base
            .clone()
            .lerp(top, 0.75)
            .add(offset(start - 0.74, thick * 0.52)),
          top,
          end,
        ]
    const radii = far
      ? [thick * 1.08, thick * 0.86, thick * 0.75]
      : [1.62, 1.1, 0.89, 0.82, pollard ? 1.24 : 0.83, pollard ? 0.88 : 0.386].map((n) => n * thick)
    stem(body, radii, bark, far ? 5 : 10, wood, 0.13)
    if (!far) {
      pool(x, y + 0.015, z, thick * 4.2, thick * 3.87)
      for (let j = 0; j < 7; j++) {
        const a = (j * tau) / 7 + rnd(-0.34, 0.34)
        stem(
          [
            base.clone().addScaledVector(up, thick * 2.1),
            base.clone().add(offset(a, thick, thick * 0.54)),
            base.clone().add(offset(a, thick * rnd(1.76, 3.12), -0.06)),
          ],
          [thick * 0.41, thick * 0.32, 0.003],
          bark,
          5,
          wood,
          0.13,
        )
      }
      if (pollard) {
        oval(top, thick * 1.32, thick * 1.6, thick * 1.33, bark, 9)
        oval(end, thick * 0.91, thick * 0.14, thick * 0.91, 0x63452c, 9)
      }
    }
    const num = far ? 6 : bush ? 7 : 9
    const rot = r() * tau
    // Taper and branching angle vary with the height of each limb.
    // Pollards fork at the old cut, with a fan of upright regrowth.
    for (let j = 0; j < num; j++) {
      const a = rot + 2.39996 * j + rnd(-0.31, 0.31),
        rank = (j + 0.25) / num
      const yTip = fork + (h - fork) * (0.203 + 0.657 * rank + rnd(-0.06, 0.067))
      const reach = w * (0.89 - 0.704 * rank ** 2) * rnd(0.84, 1.16) * (pollard ? 0.89 : 1)
      const root = base.clone().lerp(top, pollard ? rnd(0.948, 1.05) : 0.66 + 0.391 * rank)
      const tip = top.clone().add(offset(a, reach, yTip - fork))
      const bend = root
        .clone()
        .lerp(tip, 0.452)
        .add(offset(a + PI * 0.42, thick * rnd(-1.39, 1.54), pollard ? h * 0.034 : rnd(-0.049, 0.067) * h))
      const diameter = thick * (pollard ? 0.29 : 0.56 - 0.171 * rank)
      const crook = bend
        .clone()
        .lerp(tip, 0.61)
        .add(offset(a - 0.92, thick * 0.82, h * 0.024))
      if (far) stem([root, bend, tip], [diameter, diameter * 0.58, 0.005], bark, 3, wood)
      else stem([root, bend, crook, tip], [diameter, diameter * 0.78, diameter * 0.38, 0.007], bark, 6, wood)
      const tone = mix(crown, choose(r, palette), rnd(0.07, 0.31))
      const vary = tint(tone, 0.78 + 0.34 * rank)
      const width = w * rnd(0.363, 0.492),
        vertical = min(h * 0.21, width * ratio)
      const wind = min(0.108, 0.0132 * h)
      clump(tip, width, vertical, width * 0.92, vary, species, far, wind, far ? 6 : 11)
      if (far) continue
      // Thin secondary shoots reach out beneath the heavier outer boughs.
      if (j < 3 && !willow) {
        const side = j % 2 ? 1 : -1,
          dir = a + side * 1.31
        const fork = bend.clone().add(offset(dir, w * 0.17, h * 0.046))
        const spur = fork.clone().add(offset(dir - 0.64 * side, w * 0.21, h * 0.019))
        const end = spur.clone().add(offset(dir, w * 0.096, h * 0.046))
        stem(
          [bend, fork, spur, end],
          [diameter * 0.38, diameter * 0.25, diameter * 0.116, 0.004],
          bark,
          4,
          wood,
        )
        for (let k = 0; k < 4; k++) {
          const b = dir + k * 1.64,
            base = k % 2 ? end : spur
          const axis = offset(b, w * 0.129, h * 0.033)
          spray(
            leaves,
            6,
            base.clone().addScaledVector(axis, 0.5),
            offset(b + PI * 0.5, w * 0.154),
            axis,
            tint(vary, 0.79),
            offset(b, 0.61, 0.71),
            wind * 0.53,
            0.57,
            0.84,
            0,
          )
        }
      }
      for (let k = 0; k < 3; k++) {
        const side = k === 1 ? -1 : 1
        const from = k === 0 ? bend : crook
        const b = a + side * rnd(0.68, 1.65)
        const sprig = from
          .clone()
          .add(offset(b, w * rnd(0.189, 0.376), rnd(k === 2 ? -0.035 : 0.046, 0.149) * h))
        const mid = from
          .clone()
          .lerp(sprig, 0.41)
          .add(offset(a, thick * 0.58, rnd(-0.034, 0.043) * h))
        stem(
          [from, mid, sprig],
          [diameter * (k === 0 ? 0.62 : 0.413), diameter * 0.278, 0.003],
          bark,
          4,
          wood,
        )
        const to = mid.clone().add(offset(b - 1.86, thick * 1.66, h * 0.063))
        stem([mid, to], [diameter * 0.179, 0.004], bark, 3, wood)
        if (k === 2 || r() < 0.06) {
          // A few of the crooked outer forks are already bare in October.
          const branch = offset(b + 1.17, thick * 0.79, 0.036 * h)
          const spur = sprig.clone().add(branch)
          stem([sprig, spur], [diameter * 0.082, 0.002], bark, 3, wood)
          if (k === 2 && r() < 0.74) continue
        }
        const size = width * rnd(0.48, 0.88)
        clump(
          sprig,
          size,
          vertical * 0.741,
          size * 0.89,
          tint(vary, rnd(0.766, 1.076)),
          species,
          false,
          wind,
          7,
        )
        if (apple || bush) {
          for (let n = 0; n < 3; n++) {
            const p = sprig.clone().add(offset(tau * r(), size * 0.74, -vertical * rnd(0.21, 0.645)))
            const c = apple ? choose(r, [0xb03916, 0xc8501d, 0xcf7c25, 0xc2ae39]) : 0xaa2f1e
            const rad = apple ? rnd(0.029, 0.052) : 0.014
            oval(p, rad, rad * 0.95, rad, c, 5)
          }
        }
      }
    }
    if (far) {
      // The boughs between the limbs, which make the separate masses one
      // crown. They have a sequence of their own, so that filling a crown
      // moves nothing else in the place.
      const own = rng(floor(abs(x * 71.3 + z * 193.7) + h * 1000)),
        some = (a, b) => a + (b - a) * own()
      const narrow = species === 'poplar',
        tall = h - fork
      const count = willow ? 5 : narrow ? 7 : 9
      const heart = top.clone().addScaledVector(up, tall * (bush ? 0.34 : 0.4))
      for (let k = 0; k < count; k++) {
        const u = (k + 0.5) / count,
          a = rot + 1.1 + k * 2.39996
        // Low and wide at the skirt, closing in towards the top.
        const level = -0.62 + 1.42 * u,
          out = sqrt(max(0.05, 1 - level * level * 0.9)) * some(0.34, 0.72)
        const p = heart.clone().add(offset(a, w * out * 0.86, tall * 0.44 * level + some(-0.03, 0.03) * h))
        const size = w * some(0.27, 0.42) * (1 - 0.18 * u)
        clump(p, size * 1.1, min(h * 0.17, size * min(1.1, ratio)), size, tint(mix(crown, choose(own, palette), some(0.05, 0.4)), 0.66 + 0.46 * u), species, true, min(0.108, 0.0132 * h), 5, own)
      }
    }
    if (!far) {
      if (apple) {
        for (let j = 0; j < 6; j++) {
          const p = base.clone().add(offset(rot + j * 2.39, w * (0.22 + 0.4 * abs(cos(j * 3.717))), 0.034))
          oval(p, 0.044, 0.042, 0.041, j % 3 === 0 ? 0xcea12a : 0xb24425)
          pool(p.x, y + 0.011, p.z, 0.092, 0.089)
        }
      }
      // Fallen leaves collect between roots. A few descend with the wind.
      for (let k = 0; k < 36; k++) {
        const p = base.clone().add(offset(r() * tau, w * sqrt(r()) * 0.93, rnd(0.012, 0.026)))
        const a = r() * tau,
          s = rnd(0.043, 0.11)
        spray(
          meadow,
          15,
          p,
          offset(a, s),
          offset(a + 1.57, s * 1.23, 0.006),
          mix(tinting, 0xc47824, r()),
          up,
          0,
          0.22,
          0.89,
        )
      }
      for (let k = 0; k < 6; k++)
        drift.push([
          base.clone().add(offset(tau * r(), w * rnd(0.18, 0.84))),
          h * rnd(0.38, 0.76),
          mix(tinting, 0xea9f26, 0.28),
          r(),
        ])
    }
  }

  function patch(x, z, radius = 0.78, count = 12) {
    // The dry stems stand above a shorter, cooler basal layer.
    const tall = rnd(0.16, 0.465),
      tone = choose(r, [0x7f8e36, 0x646f33, 0x8e9238, 0xb49c49, 0x6f8537])
    for (let k = 0; k < count; k++) {
      const p = offset(r() * tau, radius * sqrt(r())).add(v(x, -0.009, z))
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
  function hedge(x1, z1, x2, z2, high = 1.3) {
    const a = v(x1, 0, z1),
      b = v(x2, 0, z2),
      len = b.distanceTo(a)
    if (len < 0.05) return
    const dir = Math.atan2(x2 - x1, z2 - z1),
      normal = dir + PI / 2,
      n = ceil(len / 0.79)
    const col = choose(r, [0x738033, 0x535e2b, 0x849034, 0x727538, 0x7d913d])
    const slant = choose(r, [-1, 1])
    for (let i = 0; i < n; i++) {
      const p = a.clone().lerp(b, (i + 0.5) / n)
      if (i % 2 === 0) mark(here, p.x, high * 0.5, p.z, Math.max(0.55, high * 0.5), flora.hedge)
      const h = high * (1 + 0.093 * sin(i * 1.18) + rnd(-0.066, 0.094))
      const k = col === 0x535e2b ? 0.075 : 0.207
      const base = mix(col, 0xbe6e2c, k * r())
      pool(p.x, 0.012, p.z, min(0.98, (len / n) * 1.47), 0.64, dir)
      const middle = p.clone().add(offset(normal, rnd(-0.16, 0.16), high * 0.356))
      const tip = middle.clone().add(offset(dir, 0.39 * slant, h * 0.31))
      stem([p, middle, tip], [0.046, 0.033, 0.017], 0x705034, 4, wood)
      if (i % 5 === 0) pole(p, p.clone().add(v(0.07, h * 0.973, 0.02)), 0.033, 0x795231)
      clump(middle, 0.62, 0.39 * h, 0.544, tint(base, 0.61), 'hawthorn', false, 0.019, 7)
      clump(tip, 0.59, 0.41 * h, 0.539, tint(base, 1.09), 'hawthorn', false, 0.029, 9)
      if (i % 2 === 1) {
        const shoot = tip.clone().add(offset(dir + 0.26, 0.46, h * 0.29))
        clump(shoot, 0.47, 0.24 * h, 0.366, mix(base, 0xb39128, 0.38), 'hawthorn', false, 0.038, 5)
      }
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
      patch(p.x, p.z, 0.77, 5)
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
    canopy ??= foliageTexture()
    contactTexture ??= contactMap()
    earth ??= groundTexture()
    for (const map of [canopy, grain, contactTexture, earth]) map.userData.persistent = true
    const options = { vertexColors: true, side: T.DoubleSide }
    const timber = new T.MeshPhongMaterial({
      ...options,
      map: grain,
      bumpMap: grain,
      bumpScale: 0.031,
      specular: 0x0d0a08,
    })
    const foliage = animated(
      new T.MeshLambertMaterial({ ...options, map: canopy, alphaTest: 0.335 }),
      clock,
      true,
    )
    const depth = animated(
      new T.MeshDepthMaterial({
        depthPacking: T.RGBADepthPacking,
        map: canopy,
        alphaTest: 0.335,
        side: T.DoubleSide,
      }),
      clock,
      false,
    )
    const darken = new T.MeshBasicMaterial({
      map: contactTexture,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
    })
    wood.paint(parent, timber)
    yield
    solid.paint(parent, new T.MeshLambertMaterial(options))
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
