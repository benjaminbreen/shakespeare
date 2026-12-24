import * as T from 'three'
import { Frame as Timber, texture, mul } from '../rose/fabric.js'
import { rng } from '../motion.js'
import { glassMap, paneSample } from './glazing.js'
import { wind, breeze, indoors, gustGLSL, wakeGLSL, wakeUniforms } from '../world/air.js'
import { oakMaterial, cutBoards, finishVessels } from './oak.js'
import { mountFittings } from '../things/fittings.js'
import { shadeMaterial } from './underfoot.js'
import { flameMaterial } from './wicks.js'
import { finishBuild } from '../world/build.js'
import { pack } from '../world/pack.js'
import { abed } from '../world/lanterns.js'
export { wind, breeze, indoors }
export { mul, texture } from '../rose/fabric.js'

// Swatches are seamless at the scale of a course, a board or a length of cloth.
// The lighting pass adds wear at the foot of the wall in world coordinates.
const { cos, sin, PI, abs, max, min, sqrt, floor } = Math
export const glow = { value: 0 },
  wet = { value: 0 },
  // Counts the frames finished with lit street windows. A district reads
  // it to know when to lay window light on the ground again.
  casements = { count: 0 },
  // The height of the ground under a wall, by distance north, so the wear
  // at its foot follows a hillside. Texel i is x = -512 + i / 2. A place
  // with sloping ground replaces the flat default and restores it on leaving.
  lie = { value: new T.DataTexture(new Float32Array(1), 1, 1, T.RedFormat, T.FloatType) }
lie.value.needsUpdate = true
function stroke(g, x, y, u, v, c, w = 1) {
  g.strokeStyle = c
  g.lineWidth = w
  g.beginPath()
  g.moveTo(x, y)
  g.lineTo(u, v)
  g.stroke()
}
function pigment(g, n, f, r) {
  const a = g.getImageData(0, 0, n, n),
    d = a.data
  for (let y = 0, i = 0; y < n; y++)
    for (let x = 0; x < n; x++, i += 4) {
      const k = f(x, y, r)
      d[i] += k * 1.04
      d[i + 1] += k
      d[i + 2] += k * 0.87
    }
  g.putImageData(a, 0, 0)
}
function wave(r, n, sizes) {
  const v = sizes.map(([a, p]) => ({ a, p, mesh: Float32Array.from({ length: a * a }, () => r() - 0.5) }))
  const ease = (t) => t * t * (3 - 2 * t)
  const mix = (a, b, t) => a + (b - a) * t
  // A swatch is read once at every whole x and y, so each octave's place in
  // its grid is worked out once for a column and once for a row.
  for (const octave of v) {
    const { a } = octave
    octave.at = Int32Array.from({ length: n }, (_, x) => floor((a * x) / n))
    octave.ease = Float64Array.from({ length: n }, (_, x) => ease((a * x) / n - floor((a * x) / n)))
  }
  return (x, y) => {
    let sum = 0
    for (let o = 0; o < v.length; o++) {
      const octave = v[o],
        { a, p, mesh } = octave,
        i = octave.at[x],
        j = octave.at[y],
        s = octave.ease[x],
        t = octave.ease[y],
        b = (i + 1) % a,
        c = j * a,
        d = ((j + 1) % a) * a
      sum += p * mix(mix(mesh[c + i], mesh[c + b], s), mix(mesh[d + i], mesh[d + b], s), t)
    }
    return sum
  }
}
// Record the crown, rounded shoulders, and joint of each paving stone in
// the same pass that lays out its pigment. The canvas Y axis is inverted
// relative to positive world Z. Store normal XZ in RG and height in B.
function pavingRelief(n) {
  const pixels = new Uint8ClampedArray(n * n * 4)
  for (let i = 0; i < pixels.length; i += 4) {
    pixels[i] = pixels[i + 1] = 128
    pixels[i + 3] = 255
  }
  const map = new T.DataTexture(new Uint8Array(pixels.buffer), n, n)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.flipY = map.generateMipmaps = map.needsUpdate = true
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.anisotropy = 4
  function stone(x, y, w, h, r) {
    x *= 0.5
    y *= 0.5
    w *= 0.25
    h *= 0.25
    r *= 0.5
    const tilt = 0.082 * sin(y * 7 + w)
    const shoulder = 2.5 + 1.25 * (1 + sin(w * 3.8 + y))
    for (let j = max(0, floor(y)); j < min(n, y + 2 * h); j++) {
      const v = j + 0.5 - y - h
      for (let i = max(0, floor(x)); i < min(n, x + 2 * w); i++) {
        const u = i + 0.5 - x - w
        const a = abs(u) - w + r,
          b = abs(v) - h + r
        const dx = max(0, a),
          dy = max(0, b)
        const length = sqrt(dx * dx + dy * dy)
        const inset = r - length - min(0, max(a, b))
        if (inset <= 0) continue
        const slope = 0.62 * max(0, 1 - inset / shoulder) ** 2
        const sx = length ? dx / length : Number(a > b),
          sy = length ? dy / length : Number(b >= a)
        const idx = 4 * (j * n + i)
        pixels[idx] = 128 + 127 * (Math.sign(u) * slope * sx + (0.064 * u) / w + tilt)
        pixels[idx + 1] = 128 - 127 * (Math.sign(v) * slope * sy + (0.065 * v) / h - 0.6 * tilt)
        pixels[idx + 2] = 255 * min(1, inset / shoulder)
      }
    }
  }
  return { map, stone }
}

// Trailing ivy and the bush over an alehouse window share one leaf.
// The cut edge also throws a three-lobed shadow over the plaster.
function ivy() {
  const map = texture(192, 192, (g) => {
    g.beginPath()
    g.moveTo(95, 30)
    g.quadraticCurveTo(56, 13, 24, 25)
    g.lineTo(39, 47)
    g.quadraticCurveTo(16, 54, 6, 83)
    g.quadraticCurveTo(35, 72, 49, 108)
    g.quadraticCurveTo(70, 161, 102, 185)
    g.quadraticCurveTo(102, 141, 142, 101)
    g.quadraticCurveTo(154, 81, 185, 76)
    g.quadraticCurveTo(173, 52, 146, 45)
    g.lineTo(165, 17)
    g.quadraticCurveTo(136, 17, 95, 30)
    const wash = g.createLinearGradient(12, 60, 175, 46)
    wash.addColorStop(0, '#fffeeb')
    wash.addColorStop(0.46, '#bbbf9e')
    wash.addColorStop(0.53, '#e9edc6')
    wash.addColorStop(1, '#fbffe9')
    g.fillStyle = wash
    g.fill()
    g.clip()
    for (const [x, y] of [[10, 81], [179, 73], [29, 27], [161, 19], [101, 180]]) {
      g.beginPath()
      g.moveTo(95, 28)
      g.quadraticCurveTo((95 + x) / 2, y * 0.41, x, y)
      g.strokeStyle = '#fffbe780'
      g.lineWidth = 2.8
      g.stroke()
    }
  })
  const m = new T.MeshLambertMaterial({ map, vertexColors: true, side: T.DoubleSide, alphaTest: 0.35 })
  const depth = m.windShadow = new T.MeshDepthMaterial({
    depthPacking: T.RGBADepthPacking, map, alphaTest: m.alphaTest, side: T.DoubleSide,
  })
  m.addEventListener('dispose', () => depth.dispose())
  m.onBeforeCompile = depth.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { wind, breeze, wet })
    s.vertexShader = gustGLSL + 'uniform float wind,wet;\n' + s.vertexShader.replace(
      '#include <begin_vertex>', `#include <begin_vertex>
        if (uv.y<1.) {
          vec3 p=(modelMatrix*vec4(position,1.)).xyz;
          float gust=streetGust(wind,p.xz);
          float flutter=sin(4.6*wind+5.4*p.y-3.7*dot(p.xz,downwind));
          float flex=(.006+.052*gust)*(1.-.42*wet)*(1.-uv.y);
          vec2 shift=downwind*(.58+.49*flutter);
          transformed+=flex*(vec3(shift.x,.52*flutter,shift.y)*mat3(modelMatrix));
        }`)
  }
  return m
}

// Each fallen leaf has one pivot, even when folded from several faces.
// A gust lifts the driest leaves first. Wet leaves cling to the paving.
function scatter() {
  const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { wind, breeze, wet }, wakeUniforms)
    s.vertexShader = gustGLSL + wakeGLSL + 'uniform float wind,wet;\n' + s.vertexShader.replace(
      '#include <begin_vertex>', `#include <begin_vertex>
        vec2 pivot=uv;
        vec3 at=(modelMatrix*vec4(pivot.x,0.,pivot.y,1.)).xyz;
        vec3 delta=cameraPosition-at;
        float d2=dot(delta,delta);
        if(d2<38.*38.){
          float pick=fract(sin(dot(pivot,vec2(12.9898,78.233)))*43758.5453);
          float gust=streetGust(wind-pick,at.xz);
          float loose=(1.-.82*wet)*smoothstep(.42,.95,pick)*(1.-smoothstep(784.,1444.,d2));
          vec2 foot=draught(at);
          float sway=sin(wind*5.+pivot.y);
          float lift=gust*(.56+.44*sway)*loose;
          vec2 drift=lift*(downwind+.18*sway*vec2(-.43,.90))+.45*foot*loose;
          transformed+=vec3(drift.x,0.,drift.y)*mat3(modelMatrix);
          transformed.y+=(lift+.74*length(foot)*loose)*(.19+.1*sin(wind*8.+pivot.x)+.81*(position.x-pivot.x));
        }`)
  }
  return m
}

function noiseMap() {
  const n = 256
  const r = rng(435 + 'noise'.charCodeAt(1) * 7 + 5 * 31)
  const tone = wave(r, n, [
    [3, 23],
    [8, 18],
    [20, 14],
    [55, 13],
    [112, 9],
  ])
  const data = new Uint8Array(n * n * 4)
  for (let y = 0, i = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const k = tone(x, y) * 2.2 + (r() - 0.5) * 14
      data[i++] = max(0, min(255, Math.round(142 + k * 1.04)))
      data[i++] = max(0, min(255, Math.round(142 + k)))
      data[i++] = max(0, min(255, Math.round(142 + k * 0.87)))
      data[i++] = 255
    }
  }
  const map = new T.DataTexture(data, n, n, T.RGBAFormat, T.UnsignedByteType)
  map.colorSpace = T.NoColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.flipY = true
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.anisotropy = 1
  map.needsUpdate = true
  return map
}

function surface(key, relief) {
  if (key === 'glass') return glassMap()
  if (key === 'noise') return noiseMap()
  const n = key === 'cloth' || key === 'lattice' ? 256 : 768
  const r = rng(435 + key.charCodeAt(1) * 7 + key.length * 31)
  const pick = (arr) => arr[floor(r() * arr.length)]
  return texture(n, n, (g) => {
    const tone = wave(r, n, [
      [3, 23],
      [8, 18],
      [20, 14],
      [55, 13],
      [146, 9],
    ])
    g.fillStyle = '#e7e1d4'
    g.fillRect(0, 0, n, n)
    if (key === 'wood') {
      // Weathered oak seen close: broad bands of fast and slow growth,
      // fine pores drawn out along the grain, the pale flecks of the rays,
      // a few knots that the grain flows round, and the long black shakes
      // that open as a timber dries. No band repeats at a regular distance,
      // which would read as ridges.
      const smooth = (step) => {
        const list = Array.from({ length: Math.round(n / step) }, () => r() - 0.5)
        return (q) => {
          const t = (((q / n) % 1) + 1) % 1 * list.length, i = floor(t), f = t - i
          return list[i] + (list[(i + 1) % list.length] - list[i]) * f * f * (3 - 2 * f)
        }
      }
      const wide = smooth(64), band = smooth(17), ring = smooth(5.5), pore = smooth(1.6)
      const knots = Array.from({ length: 5 }, () => [r(), r(), 0.012 + 0.02 * r()])
      const shift = smooth(140)
      pigment(g, n, (x, y) => {
        const v = x / n, u = y / n
        let q = y + 11 * sin(2 * PI * v + 9 * shift(y)) + 5 * sin(4 * PI * v + 2 * PI * u)
        let knot = 0
        for (const [a, b, size] of knots) {
          let dx = Math.abs(v - a), dy = u - b
          if (dx > 0.5) dx = 1 - dx
          dy -= Math.round(dy)
          if (dx > 0.3 || dy > 0.13 || dy < -0.13) continue
          const e = Math.hypot(dx * 0.42, dy) / size
          q += 900 * size * sin(max(-PI, min(PI, dy / size))) * Math.exp(-e * 0.9)
          knot = max(knot, Math.exp(-e * e * 1.6) * (1 + 0.35 * sin(e * 13)))
        }
        const slow = pore(q + 3 * sin(2 * PI * (3 * v + u)))
        return 26 * wide(q) + 34 * band(q) + 30 * ring(q) + 22 * slow + 0.75 * tone(x, y) + 13 * (r() - 0.5) - 88 * knot
      })
      for (let j = 0; j < 1500; j++) {
        const x = r() * n, y = r() * n, l = 6 + r() * 46
        g.strokeStyle = j % 3 ? '#5a412b2e' : '#fff6dd38'
        g.lineWidth = 0.5 + r() * 1.1
        for (const e of [0, -n]) {
          g.beginPath()
          g.moveTo(x + e, y)
          g.lineTo(x + e + l, y + r() * 2 - 1)
          g.stroke()
        }
      }
      for (let j = 0; j < 34; j++) {
        const y = r() * n, l = 90 + r() * 330, w = 0.8 + 2.3 * r() ** 3
        let x = r() * n, v = y
        for (let k = 0; k < 14; k++) {
          const X = x + l / 14, V = v + r() * 2.6 - 1.3, thick = w * sin((PI * (k + 0.6)) / 14.6)
          for (const e of [0, -n]) {
            stroke(g, x + e, v, X + e, V, '#22160ccc', thick)
            stroke(g, x + e, v + thick * 0.8, X + e, V + thick * 0.8, '#fff3d440', 0.8)
          }
          x = X
          v = V
        }
      }
    } else if (key === 'plaster' || key === 'earth' || key === 'noise') {
      const lime = key === 'plaster',
        noise = key === 'noise'
      g.fillStyle = lime ? '#f5efdf' : noise ? '#8e8e8e' : '#dbd3c2'
      g.fillRect(0, 0, n, n)
      pigment(g, n, (x, y) => {
        const t = tone(x, y)
        return lime
          ? t * 0.79 - max(0, -t - 12) * 1.45 + (r() - 0.5) * 22
          : noise
            ? t * 2.2 + (r() - 0.5) * 14
            : t * 1.39 + (r() - 0.5) * 48
      })
      if (!noise)
        for (let j = 0; j < (lime ? 7000 : 12540); j++) {
          g.fillStyle = lime
            ? pick(['#8f684121', '#fff8d951', '#72624f1e'])
            : pick(['#735d413e', '#44241568', '#a969332d', '#ffffff54', '#7760483b'])
          const a = r() ** 4 * (lime ? 6 : 4) + 0.31
          g.beginPath()
          g.ellipse(r() * n, r() * n, a, a * (0.12 + 0.48 * r()), r() * 3.14, 0, PI * 2)
          g.fill()
        }
      if (lime)
        for (let k = 0; k < 12; k++) {
          let x = n * r(),
            y = n * r(),
            dx = 6 * r() - 3
          for (let j = 0; j < 15; j++) {
            const u = x + dx + 13 * r() - 6,
              v = y + r() * 11
            stroke(g, x, y, u, v, '#88644746', 0.65 + r())
            stroke(g, x + 2, y, u + 2, v, '#fffdda94', 0.9)
            x = u
            y = v
          }
        }
    } else if (key === 'lattice') {
      // An unglazed light: a lattice of riven laths, set diagonally, over
      // the dark of the room. The gaps carry no colour so a lit room can
      // show through them (see the casement shader below).
      g.fillStyle = '#000000'
      g.fillRect(0, 0, n, n)
      const step = n / 8
      for (const dir of [-1, 1])
        for (let k = -9; k <= 17; k++) {
          const x = k * step
          g.strokeStyle = pick(['#857a68', '#8f8370', '#7a705f'])
          g.lineWidth = step * 0.34
          g.beginPath()
          g.moveTo(x, 0)
          g.lineTo(x + dir * n, n)
          g.stroke()
        }
      pigment(g, n, (x, y) => tone(x, y) * 0.6 + (r() - 0.5) * 18)
    } else if (key === 'cloth' || key === 'straw') {
      if (key === 'cloth')
        pigment(
          g,
          n,
          (x, y) => 11 * cos(x * 2.1) + 8 * sin(y * 1.076) + 14 * (r() - 0.5) + 10 * sin((x + y) * 0.54),
        )
      else {
        g.fillStyle = '#aa7739'
        g.fillRect(0, 0, n, n)
        for (let k = 0; k < 15500; k++) {
          const x = r() * n,
            y = r() * n,
            l = r() * 142 + 34
          const c = pick(['#ffebb28f', '#f4c86ea9', '#b58f4799', '#4f25066a', '#ffdfa158'])
          for (const v of [y, y - n]) stroke(g, x, v, x + 4 * sin(16 * x) + 2, v + l, c, 0.5 + r() * 2)
        }
        pigment(g, n, (x, y) => 0.86 * tone(x, y) + 19 * sin(((2 * PI * y) / n) * 4) - 17)
      }
    } else {
      const tile = key === 'tiles' || key === 'shingles',
        brick = key === 'brick',
        stone = key === 'stone'
      // Cobbles are rounded pebbles and rag about 14 by 20 cm, not squared setts.
      const cobble = key === 'cobble'
      const rows = brick ? 22 : tile ? 13 : stone ? 9 : 16
      // A course of larger rag reduces the space available to its neighbour.
      // Keep the top and bottom cuts fixed so both maps tile without a seam.
      const cut = (j) => (j + (cobble ? 0.16 * sin((j * 10 * PI) / rows) : 0)) * n / rows
      g.fillStyle = stone || brick ? '#988876' : cobble ? '#776b5c' : '#594139'
      g.fillRect(0, 0, n, n)
      for (let j = 0; j < rows; j++) {
        const height = cut(j + 1) - cut(j)
        // Brick is laid in English bond, as in most Tudor walls: a course of
        // stretchers, then a course of headers centred over their joints.
        let left = (-(j % 2) * n) / (brick ? 40 : 19)
        const count = brick ? (j % 2 ? 20 : 10) : tile ? 12 : stone ? 6 : 10 + floor(5 * r())
        if (stone || cobble) left = (-r() * n) / count
        const initial = left
        for (let k = 0; k < count; k++) {
          const end =
            initial +
            ((k +
              1 +
              (k === count - 1 ? 0 : (r() - 0.5) * (stone ? 0.48 : tile ? 0.16 : brick ? 0.05 : 0.48))) *
              n) /
              count
          const w = end - left,
            off = (r() - 0.5) * (tile ? 5 : cobble ? 3.2 : 1.7),
            gap = tile ? 1.1 : brick ? 2.22 : stone ? 1.6 : 1.65 + 1.1 * r()
          const base = brick
            ? ['#c17c5b', '#ae6043', '#cc7950', '#b35f43', '#855040', '#b7654c']
            : key === 'tiles'
              ? ['#8d4632', '#b15a3b', '#a7593c', '#c06742', '#a2553e', '#974433']
              : key === 'shingles'
                ? ['#806346', '#946844', '#65452c', '#876645']
                : cobble
                  ? // Kentish rag, flint and river pebble: greys and dun browns.
                    [
                      '#a8987f',
                      '#b2a185',
                      '#90908b',
                      '#a8957a',
                      '#9a8a76',
                      '#b5a589',
                      '#aca89a',
                      '#ae9475',
                      '#867e74',
                    ]
                  : ['#c9bba2', '#d0c0a7', '#bead91', '#c6b698', '#c2b89e', '#b0a187', '#d5c4a8']
          const color = pick(base),
            y = cut(j) + gap + off,
            rr = cobble ? min(w, height) * (0.13 + 0.28 * r()) : stone ? 3 + 5 * r() : tile ? 3 : 1.8
          for (let x of [left, left + n, left - n]) {
            if (x + w < 0 || x > n) continue
            const l = x + gap,
              bottom = y + height - gap * 2
            relief?.stone(l, y, w - gap * 2, height - gap * 2, rr)
            g.fillStyle = color
            g.beginPath()
            g.roundRect(l, y, w - gap * 2, height - gap * 2, rr)
            g.fill()
            g.save()
            g.clip()
            const wash = g.createLinearGradient(x, y, x, bottom)
            wash.addColorStop(0, tile ? '#150e0b00' : '#fff6d783')
            wash.addColorStop(0.17, '#ead19d0d')
            wash.addColorStop(0.56, '#43201108')
            wash.addColorStop(0.92, tile ? '#120b08b0' : stone ? '#30130519' : '#30130527')
            wash.addColorStop(1, '#21130993')
            g.fillStyle = wash
            g.fillRect(x, y, w, height)
            for (let q = 0; q < 24; q++) {
              const t = r()
              stroke(
                g,
                x + w * t,
                y + r() * height,
                x + w * t + 0.17 * w,
                y + height * r(),
                q % 2 ? '#fffad90c' : '#200e0509',
                2.3,
              )
            }
            stroke(g, l + 1, y, l + 1, bottom, '#ffe2ad42', 2.3)
            g.restore()
          }
          left = end
        }
      }
      pigment(g, n, (x, y) => tone(x, y) * 0.82 + (r() - 0.5) * 24)
    }
  })
}
// The timber of a house frame, shared by every district and by the far
// versions of the houses. Most oak was left bare and weathered silver
// grey; newer or better-kept work is honey or warm brown; a good share of
// frames were limewashed over with the panels; tar or pitch is for a few,
// more of them by the water. t is one uniform draw in [0, 1), so a caller
// keeps its own random sequence. Returns the kind and a colour; a limed
// frame takes the colour of its wall. See Surfaces.md for the basis.
const grain = {
  grey: [0x9a9284, 0x8b8476, 0xa59c8b, 0x817a6e, 0x958a78, 0xaaa193],
  brown: [0xb48a5c, 0xa67c50, 0x946c48, 0x86643f, 0xc0965f],
  tar: [0x3d342c, 0x352e28, 0x433a31],
}
const share = {
  city: [0.41, 0.24, 0.27, 0.08],
  water: [0.37, 0.17, 0.24, 0.22],
  country: [0.46, 0.21, 0.29, 0.04],
}
export function timber(t, place = 'city', wall = 0xf0dcb8) {
  const w = share[place] || share.city
  let i = 0
  while (i < 3 && t >= w[i]) t -= w[i++]
  const u = min(0.999, t / w[i])
  const kind = ['grey', 'brown', 'limed', 'tar'][i]
  // The wood texture is darker than the plaster one; lift the wash to match.
  if (kind === 'limed') return { kind, colour: new T.Color(wall).multiplyScalar(1.06 - 0.08 * u).getHex() }
  const list = grain[kind]
  return { kind, colour: list[floor(u * list.length)] }
}

// One street surface for every district: Bankside's lane (lane.js), the
// City's ground (land.js) and the plain paving sheets (the cobble stock).
// Each passes its own stones and how much dirt a spot gathers (wall feet,
// a kennel, a stall), and gets back the colour and how much mire lies
// there, which the caller may use for puddles. crown is the relief height
// of a stone, 1 on its top and 0 in the joint. The noise texture is the
// stock one, which sits about 0.56 with a narrow spread.
// Bare trodden earth, under the City's houses and along its unpaved lanes.
export const BARE = 0x8d7b62
export const muck = `
float hum(sampler2D n,vec2 q){return (texture2D(n,q).r-.557)*3.6;}
vec3 muck(vec2 p,vec3 stones,float crown,float dirt,sampler2D n,out float mire){
  float broad=hum(n,p*.043),blot=hum(n,p*.17+.31),fine=hum(n,p*1.13+.6),fleck=hum(n,p*3.7+.17);
  // Silt fills the joints first, then whole stones where more gathers.
  float load=clamp(.3+1.3*dirt+.45*broad+.35*blot,0.,1.5);
  float cover=smoothstep(.35,.8,load+.45*(1.-crown)+.2*fine-.25);
  mire=cover*load;
  // Colours are linear. Dried mud is a dun brown, about #89785f, a little
  // darker than the stones; where more gathers it stays wet and dark.
  vec3 silt=mix(vec3(.27,.19,.105),vec3(.105,.07,.036),clamp(.15+.3*fine+.75*dirt,0.,1.))*(.92+.16*blot);
  // Patches of dark flint, pale scuffed crowns and moss in sheltered joints.
  // Use the same samples as the mud, so the colour follows the wear.
  float joint=1.-crown;
  vec3 c=mix(stones*(.97+broad*vec3(.21,.14,.035)+.11*blot),silt,cover*.85);
  float moss=smoothstep(.18,.56,blot-.38*broad+.19*fine+.15*dirt);
  c*=1.-joint*(vec3(.17,.15,.16)+moss*vec3(.32,.19,.35));
  c+=vec3(.066,.062,.054)*crown*(1.-cover)*smoothstep(.25,.56,fine+.27*fleck);
  // Trodden straw and dung where carts stand and beasts wait.
  float muckheap=smoothstep(.55,1.1,dirt+.5*blot);
  float straw=smoothstep(.36,.48,fleck)*muckheap;
  float dung=smoothstep(.4,.52,-fleck+.15*fine)*muckheap;
  c=mix(c,vec3(.48,.35,.14)*(.85+.3*fine),straw*.75);
  c=mix(c,vec3(.069,.044,.02),dung*.7);
  return c;
}
`

// Tilt a normal by a height's slope across the screen (three's own bump
// mapping, which a material without a bump map leaves out).
const rough = `
vec3 rough(vec3 at,vec3 n,vec2 slope,float face){
  vec3 sx=normalize(dFdx(at)),sy=normalize(dFdy(at));
  vec3 r1=cross(sy,n),r2=cross(n,sx);
  float det=dot(sx,r1)*face;
  return normalize(abs(det)*n-sign(det)*(slope.x*r1+slope.y*r2));
}
`
// What lies in still water where the picture has nothing to show in it
// (finish.js): the haze low down, the sky overhead, and less of either
// between tall houses. `open` is the share of the sky seen from here.
export const waterLight = `
vec3 waterLight(vec3 way,float open){
  vec3 low=vec3(.3,.34,.38),high=vec3(.3,.42,.55);
  #ifdef USE_FOG
    low=fogColor;
  #endif
  #if NUM_HEMI_LIGHTS > 0
    high=hemisphereLights[0].skyColor*.3183;
  #endif
  return mix(low,high,smoothstep(.05,.8,way.y))*(.16+.84*smoothstep(.15,.9,open+.45*way.y));
}
`

// Rain marks run down across courses. Key the broad stains to the building,
// not the repeating swatch. A second, steeper grain breaks up the wet line.
export const wallWeather = `
vec3 weatherWall(vec3 colour,vec3 p,float ground,sampler2D n,float rain,bool plaster){
  // Project diagonally as well as down, so sills and horizontal cut
  // stone have grain in both directions.
  vec2 uv=vec2(p.x+p.z,p.y+.71*p.z-.43*p.x);
  float wash=texture2D(n,uv*.163).r-.557;
  float run=texture2D(n,uv*vec2(.81,.052)).r-.557;
  float stain=texture2D(n,uv*vec2(.39,.68)).r-.557;
  float fleck=texture2D(n,uv*2.27).r-.557;
  float drip=smoothstep(.065,.26,-run-.42*wash+.24*fleck);
  float level=p.y-ground+.33*stain+.14*fleck;
  float foot=1.-smoothstep(-.12,max(.22,.86+1.6*wash+.25*drip),level);
  float green=foot*smoothstep(-.04,.2,stain+fleck*.55);
  if(plaster){
    float worn=smoothstep(.16,.32,-.37*run-.6*stain-.53*wash);
    colour=mix(colour,vec3(.64,.41,.22)*(.75+stain),worn*.48);
    // Soot gathers under each storey and thins out again above it.
    float storey=fract((p.y-ground-.12)*.36+.25*run);
    colour*=1.-.19*smoothstep(.45,.82,storey)*(1.-smoothstep(.82,1.,storey));
    // Newer limewash over a repair shows paler than the old coat.
    float mend=smoothstep(.1,.15,texture2D(n,uv*.093+.71).r-.557+.3*stain);
    colour=mix(colour,colour*1.1+.035,mend*.55);
    colour*=1.-drip*vec3(.1,.09,.075);
  }
  colour*=1.035+vec3(.44,.37,.26)*wash+.31*stain+.21*fleck;
  colour*=1.-drip*vec3(.22,.187,.15)*(1.+.44*rain);
  colour*=1.-foot*vec3(.46,.41,.39)-green*vec3(.175,.11,.197);
  return colour*(1.-rain*.098);
}
`

// Old tile and thatch: uneven firing and soot in broad patches, moss in
// the damp and a yellow-grey lichen where the sun dries it. Keyed to the
// building, like the wall stains, and shared with the far houses.
// The roof's own tint (the vertex colour the house design gives it) says how
// old it is. A light tint is a new roof and keeps the swatch's colour. A
// dark tint is an old one: soot and weather have taken its red to a dull
// brown. A tint with more green than red is a roof the moss has taken.
// The tint itself is multiplied in afterwards, as for every other surface.
export const roofWeather = `
vec3 weatherRoof(vec3 colour,vec3 p,sampler2D n,vec3 tint){
  vec2 uv=p.xz+vec2(.37*p.y,-.21*p.y);
  float broad=texture2D(n,uv*.071).r-.557;
  float blot=texture2D(n,uv*.31+.4).r-.557;
  float speck=texture2D(n,uv*1.9).r-.557;
  float worn=clamp((.93-dot(tint,vec3(.3333)))*2.9,0.,1.);
  float green=clamp((tint.g-tint.r)*9.,0.,1.);
  vec3 dull=vec3(dot(colour,vec3(.4,.42,.18)))*vec3(1.16,1.,.86);
  colour=mix(colour,dull,worn*.72);
  float moss=smoothstep(.05,.2,blot+.6*broad+.3*speck+.16*green);
  float lichen=smoothstep(.07,.16,speck-.5*blot+.05*green);
  colour*=1.+.55*broad+.2*blot;
  colour=mix(colour,vec3(.105,.13,.055)*(1.+speck),moss*(.34+.3*green));
  return mix(colour,vec3(.47,.44,.3),lichen*(.16+.2*green));
}
// The tint of the surface being drawn, white where it has none.
#if defined(USE_COLOR_ALPHA) || defined(USE_COLOR)
#define ROOF_TINT vColor.rgb
#else
#define ROOF_TINT vec3(1.)
#endif
`

// The light of a candle or rush in a room behind the window. A room is lit
// by one or two of them on a table, so the glass is brightest a little below
// its middle and falls away to a deep amber, no two rooms match, and by night
// half the households are abed. lanterns.js asks the same of `awake` for the
// light that a window throws on the street. Needs mortar (world position),
// lie, hours and fire; gives flame. Shared with the far houses
// (west/skyline.js).
export const candle = `
       float storey=(mortar.y-texture2D(lie,vec2((mortar.x+512.)/512.,.5)).r+.35)/2.9;
       float wick=fract(floor(storey)*.618034+floor((mortar.x+mortar.z)*.156)*.754878);
       float awake=1.-.95*smoothstep(.8,.97,hours)*step(${abed},wick);
       float table=(fract(storey)-.42)/.3;
       float near=exp(-table*table)*(.55+.45*sin((mortar.x+mortar.z)*1.25+wick*31.));
       vec3 flame=mix(vec3(1.,.31,.055),vec3(1.,.56,.19),near)*awake
         *(.02+hours*(.55+.7*fract(wick*7.31))*(.42+1.75*near));`
let shelf
export function stocks() {
  return shelf || finishBuild(prepareStocks())
}

// Drawing the swatches takes a third of a second, so the game asks for them
// a few at a time as it opens (game/slices.js).
export function* prepareStocks() {
  if (shelf) return shelf
  const relief = pavingRelief(384)
  const mats = { relief: relief.map }
  for (const key of [
    'base',
    'wood',
    'stone',
    'plaster',
    'tiles',
    'brick',
    'shingles',
    'straw',
    'cloth',
    'earth',
    'glass',
    'lattice',
    'cobble',
    'metal',
  ]) {
    const map = ['base', 'metal'].includes(key) ? null : surface(key, key === 'cobble' ? relief : null)
    const metal = key === 'metal',
      glass = key === 'glass',
      wood = key === 'wood'
    const m = new T.MeshPhongMaterial({
      map,
      side: T.DoubleSide,
      vertexColors: true,
      shininess: metal ? 30 : glass ? 43 : 11,
      specular: metal ? 0x8f795c : glass ? 0x4b655f : wood ? 0x1d120c : 0x0b0907,
    })
    if (key === 'cobble') m.normalMap = relief.map
    else if (map && !glass) {
      m.bumpMap = map
      m.bumpScale = wood ? 0.012 : key === 'brick' || key === 'tiles' ? 0.041 : 0.018
    }
    mats[key] = m
    yield
  }
  mats.glaze = new T.MeshPhongMaterial({
    vertexColors: true, side: T.DoubleSide, specular: 0x9b8969, shininess: 58,
  })
  mats.floor = mats.earth
  mats.glow = mats.glass.clone()
  mats.ivy = ivy()
  mats.scatter = scatter()
  mats.flame = flameMaterial()
  const noise = surface('noise')
  noise.colorSpace = T.NoColorSpace
  // Soft blots need no sharpening at a glancing angle, and the ground reads
  // this a dozen times at every point.
  noise.anisotropy = 1
  finishVessels(mats.metal, noise, glow, false)
  finishVessels(mats.glaze, noise, glow, true)
  mats.contactShade = shadeMaterial()
  yield
  mats.oak = oakMaterial()
  // Limewash inside a dwelling picks up its shade from the joists and
  // fittings. Keep the rain and mud shader on the walls facing the street.
  mats.lime = mats.plaster.clone()
  mats.lime.bumpScale = 0.039
  // Worn flags in wet trades and kitchens. Read the same flecks as the
  // limewash in room space. Each stone has its own rounded, chipped edge.
  mats.flags = mats.lime.clone()
  mats.flags.specular.set(0x302821)
  mats.flags.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec2 flag;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n flag=position.xz*.46;')
    shader.fragmentShader = 'varying vec2 flag;\n' + shader.fragmentShader
      .replace('#include <map_fragment>', `
        vec3 stone=texture2D(map,flag).rgb;
        vec2 d=abs(vMapUv-.5)-.455;
        float seam=.045-length(max(d,0.))-min(0.,max(d.x,d.y))+.049*(stone.r-.88);
        float w=max(.001,fwidth(seam));
        float slope=smoothstep(.0,.036+w,seam);
        diffuseColor.rgb*=stone*(.48+.52*smoothstep(-.004,.009+w,seam)+.18*(1.-slope));
      `)
      .replace('#include <normal_fragment_maps>', `
        float depth=stone.r*.25+slope*.56;
        normal=perturbNormalArb(-vViewPosition,normal,vec2(dFdx(depth),dFdy(depth)),faceDirection);
      `)
  }
  mats.cloth.specular.set(0x241e19)
  mats.cloth.shininess = 5
  mats.cloth.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      float edge=1.-clamp(dot(normalize(vViewPosition),normal),0.,1.);
      outgoingLight+=reflectedLight.indirectDiffuse*edge*edge*.46;
      #include <opaque_fragment>
    `)
  }
  for (const key of ['plaster', 'wood', 'stone', 'brick', 'tiles', 'glass', 'glow', 'lattice', 'straw']) {
    const mat = mats[key]
    const wall = key === 'stone' || key === 'brick' || key === 'plaster'
    mat.customProgramCacheKey = () => key + '-october-8'
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { hours: glow, waterFilm: wet, powder: { value: noise }, lie })
      s.vertexShader =
        'varying vec3 mortar;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nmortar=(modelMatrix*vec4(position,1.)).xyz;',
        )
      s.fragmentShader =
        'uniform sampler2D powder,lie; uniform float hours,waterFilm; varying vec3 mortar;\n' +
        (key === 'plaster' ? 'float coat;\n' + rough : '') +
        (wall ? wallWeather : key === 'tiles' || key === 'straw' ? roofWeather : '') +
        s.fragmentShader.replace(
          '#include <map_fragment>',
          wall ? `#include <map_fragment>
       ${key === 'brick' ? `
       // Each brick took its own place in the clamp and its own colour from
       // the fire: pale and soft, red, or burnt to a dark plum near the flues.
       // English bond, as the swatch is drawn.
       float course=floor(22.*(1.-vMapUv.y));
       float header=mod(course,2.);
       vec2 brick=vec2(floor((vMapUv.x+.025*header)*(10.+10.*header)),course);
       vec2 lot=fract(sin(vec2(dot(brick,vec2(12.99,78.23)),dot(brick,vec2(39.35,11.14))))*vec2(4375.85,2175.13));
       float near=1.-smoothstep(.25,.75,fwidth(vMapUv.y)*22.);
       float burnt=step(.93-.06*header,lot.y);
       vec3 fired=mix(vec3(.74,.7,.72),vec3(1.24,1.2,1.12),lot.x);
       fired=mix(fired,vec3(.36,.33,.4),burnt*(.55+.45*lot.x));
       diffuseColor.rgb*=mix(vec3(.94,.9,.89),fired,near);
       diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.55,.15))),diffuseColor.rgb,.76);` : ''}
       float ground=texture2D(lie,vec2((mortar.x+512.)/512.,.5)).r;
       diffuseColor.rgb=weatherWall(diffuseColor.rgb,mortar,ground,powder,waterFilm,${key === 'plaster'});
       ${key === 'plaster' ? `
       // Close by, the coat shows the sweep of the trowel, chopped straw in
       // the daub and hair cracks where a panel has shrunk.
       float close=1.-smoothstep(.003,.014,fwidth(mortar.x)+fwidth(mortar.y)+fwidth(mortar.z));
       coat=0.;
       if(close>0.){
         vec2 lay=vec2(mortar.x+mortar.z,mortar.y);
         vec2 swirl=lay+.11*sin(lay.yx*3.1+2.*sin(lay*1.3));
         float sweep=texture2D(powder,swirl*vec2(1.1,3.7)).r-.557;
         float chaff=texture2D(powder,vec2(.8*lay.x-.6*lay.y,.6*lay.x+.8*lay.y)*vec2(3.1,11.3)).r-.557;
         float rent=abs(texture2D(powder,lay*.83+.27).r-.557+.2*sweep);
         float crack=(1.-smoothstep(.002,.011,rent))*smoothstep(.02,.1,texture2D(powder,lay*.19+.6).r-.557);
         diffuseColor.rgb*=1.+close*(.34*sweep+.3*max(0.,chaff)-.5*crack);
         diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.86,.68,.44),close*smoothstep(.15,.21,chaff));
         coat=close*(.05*sweep-.012*crack);
       }` : ''}` : `
       ${key === 'glass' || key === 'glow' ? paneSample + 'diffuseColor.rgb *= panes;' : '#include <map_fragment>'}
       vec2 strokeUV=vec2(mortar.x+mortar.z,mortar.y);
       float patchy=texture2D(powder,strokeUV*.163).r-.5;
       // Sample across long timbers as well as up the wall. The slow
       // variation survives at a distance and breaks up repeated courses.
       vec2 grainUV=strokeUV+vec2(.24*mortar.y,.57*mortar.z-.32*mortar.x);
       float fleck=texture2D(powder,grainUV*2.27).r-.5;
       float age=texture2D(powder,grainUV*.36).r-.5;
       float foot=1.-smoothstep(-.06,.92+patchy*1.45,mortar.y-texture2D(lie,vec2((mortar.x+512.)/512.,.5)).r);
       // Splash and a little green growth at the foot of the wall.
       diffuseColor.rgb*=vec3(1.+.17*patchy)*(1.-vec3(.5,.43,.52)*foot)*(1.-waterFilm*.098);
       ${
         key === 'wood' ?
          `float grain=texture2D(powder,vMapUv*vec2(7.5,.43)+.22*age).r-.5;
           diffuseColor.rgb*=1.+grain*.23+age*vec3(.20,.26,.30)+fleck*.09;` : ''
       }
       ${key === 'tiles' || key === 'straw' ? 'diffuseColor.rgb=weatherRoof(diffuseColor.rgb,mortar,powder,ROOF_TINT);' : ''}
     `,
        )
      if (key === 'plaster')
        s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
       if(close>0.) normal=rough(-vViewPosition,normal,vec2(dFdx(coat),dFdy(coat)),faceDirection);`)
      if (key === 'glass' || key === 'glow' || key === 'lattice')
        s.fragmentShader = s.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
       ${key === 'lattice' ? 'vec3 panes=texture2D(map,vMapUv).rgb;' : ''}
       float fire=${key === 'glow' ? '1.+1.2*hours' : 'step(.64,fract(sin(floor(mortar.y/2.89)*91.8+floor((mortar.x+mortar.z)*.156))*713.39))'};
       ${candle}
       ${
         key === 'lattice'
           ? // Light comes through the gaps between the laths, not off them.
             'outgoingLight+=(1.-smoothstep(.04,.2,panes.g))*flame*fire*smoothstep(0.,.3,hours);'
           : `vec3 reflectedSky=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
       // A shallow ripple across each sheet scatters the sky reflection.
       float tilt = .78*(panes.g-.16)+.13*fleck+.48*patchy;
       float glint=smoothstep(-.18,.54,reflectedSky.y+tilt);
       vec3 glassSky=mix(vec3(.46,.5,.52),vec3(.74,.7,.6),smoothstep(.06,.42,patchy+.16*reflectedSky.x));
       float grazing=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
       outgoingLight+=panes*(glassSky*glint*(1.-hours)+flame*fire);
       outgoingLight+=glint*(1.-hours)*(.046+.21*grazing)*glassSky*smoothstep(.03,.25,panes.g);`
       }
       #include <opaque_fragment>`,
        )
    }
  }
  // Plain paving sheets (Paul's hill, courtyards) share the street muck.
  const cobble = mats.cobble
  cobble.specular.set(0x8a7b66)
  cobble.shininess = 26
  cobble.customProgramCacheKey = () => 'cobble-street-5'
  cobble.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { powder: { value: noise }, waterFilm: wet, soilMap: { value: mats.earth.map }, bare: { value: new T.Color(BARE) } })
    s.vertexShader =
      'attribute vec4 verge;\nvarying vec4 vVerge;\nvarying vec3 mortar;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvVerge=verge;\nmortar=(modelMatrix*vec4(position,1.)).xyz;')
    s.fragmentShader =
      'uniform sampler2D powder,soilMap; uniform float waterFilm; uniform vec3 bare; varying vec3 mortar; varying vec4 vVerge;\nfloat pool,buried,relief;\n' +
      muck + rough +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `// Slow bends in the courses hide the repeat on a broad courtyard.
       vec2 yard=mortar.xz;
       float hollow=hum(powder,yard*.07+.4);
       vec2 st=vMapUv+.018*sin(yard.yx*1.47)+.012*vec2(hollow,hum(powder,yard*.24));
       vec3 crown=texture2D(normalMap,st).rgb;
       vec3 stones=texture2D(map,st).rgb;
       // Every paved way is laid to a kennel: one down the middle, or one
       // before the houses on each side of a broad street.
       float bed=0.,worn=0.;
       // A sheet with no verge of its own reads as (0,0,0,1): test the width.
       if(vVerge.y>0.&&vVerge.w>0.){
         float ebb=hum(powder,yard*.19+.7);
         float off=vVerge.x+.09*ebb+.03*hollow;
         float broadway=step(4.2,vVerge.y);
         float line=abs(abs(off)-broadway*(vVerge.y-1.45))/(vVerge.y<2.15?.2:.29);
         bed=vVerge.w*exp(-line*line);
         float wheel=abs(off)-.74;
         worn=vVerge.w*exp(-wheel*wheel*22.);
       }
       float mire;
       float dirt=.28*smoothstep(.05,.52,hollow)+.62*smoothstep(.3,1.,bed)+.1*worn;
       vec3 street=muck(yard,stones,crown.b,dirt,powder,mire)*(1.-.12*worn);
       diffuseColor.rgb*=street;
       // Out in the open the paving has no kerb. Its last stones are lost in
       // the earth, the joints first and the crowns last.
       buried=0.;
       if(vVerge.y>0.){
         float near=hum(powder,yard*.21),fine=hum(powder,yard*.9+.2);
         buried=smoothstep(.0,.42,1.02-vVerge.z-.5*near-.24*fine-.75*crown.b+.3);
         if(buried>0.){
           vec3 soil=.5*(texture2D(soilMap,vec2(.8*yard.x-.6*yard.y,.6*yard.x+.8*yard.y)*.37).rgb+texture2D(soilMap,vec2(.28*yard.x+.96*yard.y,-.96*yard.x+.28*yard.y)*.231+.37).rgb);
           diffuseColor.rgb=mix(diffuseColor.rgb,bare*soil*vec3(.88,.87,.85)*(1.+.16*near+.17*fine),buried);
         }
       }
       // Water runs in the kennel, a thread of it in dry weather, and lies in
       // the joints and shallow hollows after rain.
       float thread=bed>.1?smoothstep(.0,.13,bed-mix(.86,.5,waterFilm)+.3*hum(powder,yard*.23+.1)+.16*hum(powder,yard*1.3)-.16*crown.b):0.;
       pool=max(thread*(.8+.2*waterFilm),waterFilm*smoothstep(.3,.55,.5*mire+.32*(1.-crown.b)+.6*hollow+.5*bed))*(1.-.8*buried);
       relief=-.055*bed;
       diffuseColor.rgb*=(1.-.28*waterFilm)*(1.-.62*thread);`,
        )
        .replace(
          '#include <specularmap_fragment>',
          `#include <specularmap_fragment>
       specularStrength=.04+waterFilm*.3+.9*pool;`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `// RG stores the shoulders of the stone, B the height above the joint.
       // Use the surface tangent frame so rotated paving and steps shade alike.
       vec2 slope=(crown.rg*2.-1.)*(1.-.88*pool)*(1.-.53*min(mire,1.))*(1.-.9*buried);
       normal=normalize(tbn*vec3(slope,1.));
       if(bed>0.) normal=rough(-vViewPosition,normal,vec2(dFdx(relief),dFdy(relief))*(1.-pool),faceDirection);`,
        )
        .replace('void main() {', waterLight + 'void main() {')
        .replace(
          '#include <opaque_fragment>',
          // Leave the wet film in the spare alpha, as the City's ground does,
          // for the reflections on wet paving (finish.js).
          `float glance=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
       vec3 way=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
       outgoingLight=mix(outgoingLight,waterLight(way,airOpen.w),pool*(.05+.62*glance*glance*glance));
       #include <opaque_fragment>
       gl_FragColor.a=1.-min(1.,pool+.1*waterFilm);`,
        )
  }
  // Trodden ground out of doors: unpaved lanes, market fields and waste.
  // The swatch is the beaten earth of a floor. Weather and traffic add
  // damp hollows, straw and dung; a green sheet colour brings up rough
  // grass. Keyed to the world, so no patch repeats.
  const ground = mats.earth.clone()
  // No bump map: it was read through the sheet's own uv, square to the
  // world axes, and its 2.4 m repeat showed as regular bands across a field
  // at a low angle. The relief below is keyed to the world instead.
  ground.bumpMap = null
  ground.customProgramCacheKey = () => 'trodden-ground-10'
  ground.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { powder: { value: noise }, waterFilm: wet, bare: { value: new T.Color(BARE) } })
    s.vertexShader =
      'attribute vec4 verge;\nvarying vec4 vVerge;\nvarying vec3 mortar;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvVerge=verge;\nmortar=(modelMatrix*vec4(position,1.)).xyz;')
    s.fragmentShader =
      'uniform sampler2D powder; uniform float waterFilm; uniform vec3 bare; varying vec3 mortar; varying vec4 vVerge;\nfloat pool,shore;\n' +
      muck + rough +
      `
// The stock noise is value noise on a square grid, and the tile repeats.
// Read once along the world axes, its grid and its repeat showed across a
// field as a regular check. Each reading here takes two samples, turned
// against each other and at sizes that share no multiple, and averages them.
float twin(sampler2D n,vec2 p){
  vec2 a=vec2(.8*p.x-.6*p.y,.6*p.x+.8*p.y);
  vec2 b=vec2(.28*p.x+.96*p.y,-.96*p.x+.28*p.y)*1.37+.31;
  return (texture2D(n,a).r+texture2D(n,b).r-1.114)*2.6;
}
float wide(sampler2D n,vec2 p,float lod){
  vec2 a=vec2(.8*p.x-.6*p.y,.6*p.x+.8*p.y);
  vec2 b=vec2(.28*p.x+.96*p.y,-.96*p.x+.28*p.y)*1.37+.31;
  return (textureLod(n,a,lod).r+textureLod(n,b,lod+.5).r-1.114)*2.6;
}
// Flints and small stones trodden into the ground, one to a square at
// most. Gives how much of a stone is here, its height and a number of its
// own for its colour.
vec3 flints(vec2 p,float share){
  vec2 cell=floor(p),h=fract(sin(vec2(dot(cell,vec2(127.1,311.7)),dot(cell,vec2(269.5,183.3))))*43758.547);
  if(h.x>share) return vec3(0.);
  float own=h.x/share,size=.13+.22*h.y*h.y;
  vec2 d=fract(p)-(.5+(vec2(h.y,own)-.5)*(1.-2.*size));
  d=vec2(d.x*cos(own*6.3)-d.y*sin(own*6.3),d.x*sin(own*6.3)+d.y*cos(own*6.3))*vec2(1.,1.35);
  float r=length(d)/size,soft=1.5*fwidth(p.x+p.y)/size;
  return vec3(1.-smoothstep(1.-soft,1.,r),sqrt(max(0.,1.-r*r))*size,own);
}
` +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `// The swatch is laid twice, turned and at two sizes that share no
       // multiple, so its repeat never shows as squares from a height.
       vec2 yard=mortar.xz;
       vec4 lay=texture2D(map,vec2(.8*yard.x-.6*yard.y,.6*yard.x+.8*yard.y)*.37);
       // Full grass hides nearly all of it, and one laying is enough there.
       float green=vColor.b/max(vColor.g,.001);
       if(green>.34) lay=mix(lay,texture2D(map,vec2(.28*yard.x+.96*yard.y,-.96*yard.x+.28*yard.y)*.231+.37),.5);
       diffuseColor*=lay;
       // Variation at three sizes: swells of a hundred paces and more,
       // patches of a few paces, and tufts. The smaller are pushed about by
       // the larger so that no edge runs straight.
       float broad=.62*wide(powder,yard*.019+.2,2.4)+.45*wide(powder,yard*.0067+.53,3.4);
       float blot=twin(powder,yard*.083+.6+.25*vec2(broad,-broad));
       vec2 skew=vec2(.8*yard.x-.6*yard.y,.6*yard.x+.8*yard.y)+.7*vec2(broad,blot);
       vec2 turn=vec2(.28*yard.x+.96*yard.y,-.96*yard.x+.28*yard.y)+.5*vec2(blot,-broad);
       // The small ones too are each two lattices at odd angles, or their
       // repeat of a couple of paces showed from above as a diagonal check.
       float fine=.62*(hum(powder,skew*.41)+hum(powder,turn*.57+.4));
       float fleck=.62*(hum(powder,turn*1.7+.3)+hum(powder,skew*2.33+.7));
       // The sheet's colour says how worn the ground is. The edge of the
       // grass wanders with the noise instead of following the sheet's grid.
       float turf=smoothstep(.64,.4,green+.1*broad+.07*blot+.035*fine);
       float damp=smoothstep(.0,.7,broad+.7*blot)*(1.-.6*turf);
       // An unpaved lane has a colour of its own, which is lost in the
       // ground on either side before its edge.
       float lane=vVerge.y>0.?smoothstep(.1,.95,vVerge.z+.55*fine+.3*blot):0.;
       if(vVerge.y>0.) diffuseColor.rgb*=mix(bare/max(vColor.rgb,vec3(.01)),vec3(1.),lane);
       vec3 soil=diffuseColor.rgb*(1.+.2*broad+.17*fine+.12*fleck);
       // London stands on gravel and brickearth: greyer on the one, redder
       // on the other.
       soil*=mix(vec3(.78,.84,.93),vec3(.94,.9,.84),smoothstep(-.6,.6,broad-.5*blot));
       // Carts keep to two ruts, which come and go with the firmness of the
       // ground. In an alley too narrow for them feet wear one hollow.
       float cart=smoothstep(1.5,2.1,vVerge.y);
       float off=vVerge.x+.3*blot+.07*fine;
       float groove=abs(off)-.72;
       groove=mix(exp(-off*off*7.)*.6,exp(-groove*groove*34.),cart);
       float rut=vVerge.y>0.?lane*vVerge.w*groove*(.35+.65*smoothstep(-.55,.45,broad+.6*fine)):0.;
       // Water stands in the lowest places: the deep ruts, the hollows of a
       // lane, and in rain any worn ground. Its shore is wet and dark.
       float low=.55*rut+.42*blot+.2*broad+.17*fine+.05*fleck-.55*turf;
       float brim=mix(.8,.36,waterFilm)+.34*(1.-lane)*(1.-.5*waterFilm);
       pool=smoothstep(brim,brim+.035,low);
       shore=smoothstep(brim-.4,brim-.02,low);
       damp=max(max(damp,rut*.8),shore);
       soil=mix(soil,soil*vec3(.5,.45,.4),damp*(.7+.3*waterFilm));
       // Straw lies in single stalks, thickest where it has blown together.
       float drift=smoothstep(-.3,.45,blot+.4*fine)*(1.-turf);
       float close=1.-smoothstep(.004,.022,fwidth(yard.x)+fwidth(yard.y));
       // What only bare earth shows, and only close by, is worked out only
       // there. Under full grass or far off it was a third of the cost.
       bool open=turf<.99 && close>0.;
       float stalk=open?smoothstep(.3,.44,max(hum(powder,skew*vec2(.55,7.3)),hum(powder,turn*vec2(6.1,.47)+.3))):0.;
       float litter=drift*mix(.16,stalk*.85,close);
       soil=mix(soil,vec3(.36,.27,.12)*(.8+.3*fine),litter);
       vec3 flint=open?flints(yard*8.5+.3*fine,.34)*close:vec3(0.);
       soil=mix(soil,mix(vec3(.05,.052,.058),vec3(.32,.28,.22),flint.z*flint.z)*(.85+.3*fleck),flint.x*(1.-turf)*.85);
       // Close by, the crumb of the earth and the prints of heels and hoofs,
       // thickest where the ground is soft.
       float crumb=0.,print=0.;
       if(close>0.){
         crumb=hum(powder,skew*5.3)*close;
         if(open){
           vec3 tread=flints(turn*2.3+.2*fine,.3+.34*damp);
           print=tread.x*(.4+.6*smoothstep(.0,.13,tread.y))*close*(1.-turf);
         }
       }
       soil*=(1.+.3*crumb*(1.-.6*turf))*(1.-.3*print);
       float dung=smoothstep(.4,.56,-fleck+.2*fine)*smoothstep(-.1,.4,blot)*(1.-turf);
       soil=mix(soil,vec3(.07,.045,.02),dung*.6);
       // Rough October grass: olive in the damp hollows, yellowing on the
       // rises, pale dead tussocks here and there, and small bald places
       // where the earth shows through.
       float straw=0.;
       if(turf>.01){
       float tuft=twin(powder,skew*.29+.17+.3*vec2(fine,blot));
       float blade=smoothstep(-.6,.5,fleck+.6*fine-.5*broad);
       float hollow=smoothstep(-.1,.8,broad+.35*blot);
       vec3 grass=mix(vec3(.2,.19,.075),vec3(.12,.15,.05),smoothstep(-.5,.6,blot+.4*broad+.3*fine));
       grass=mix(grass,vec3(.085,.115,.04),hollow*.7)*(1.+.16*broad);
       straw=smoothstep(.25,.75,tuft+.25*fleck-.3*hollow);
       grass=mix(grass,vec3(.33,.28,.13)*(.9+.2*fine),straw*.7);
       grass*=.9+.22*fleck;
       float bald=smoothstep(.55,.9,-tuft+.45*fleck-.2*hollow)*.8;
       soil=mix(soil,grass,turf*(.72+.26*blade)*(1.-bald));
       }
       diffuseColor.rgb=mix(soil,soil*vec3(.36,.33,.3),pool)*(1.-.2*waterFilm);
       float relief=(.016*fine+.011*fleck+.006*crumb)*(1.-.5*turf)-.014*print+.012*turf*straw-.02*damp-.05*rut+.045*rut*(1.-rut)+.05*flint.y*(1.-turf);`,
        )
        .replace(
          '#include <specularmap_fragment>',
          `#include <specularmap_fragment>
       specularStrength=.03+waterFilm*.12*(1.-turf)+.06*shore+.85*pool;`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
       // Hoof and heel marks; standing water lies flat.
       normal=rough(-vViewPosition,normal,vec2(dFdx(relief),dFdy(relief))*(1.-pool),faceDirection);`,
        )
        .replace('void main() {', waterLight + 'void main() {')
        .replace(
          '#include <opaque_fragment>',
          `float film=min(1.,pool+waterFilm*.16*shore*(1.-turf));
       float glance=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
       vec3 way=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
       outgoingLight=mix(outgoingLight,waterLight(way,airOpen.w),film*(.05+.62*glance*glance*glance));
       #include <opaque_fragment>
       #ifdef OPAQUE
         gl_FragColor.a=1.-film;
       #endif`,
        )
  }
  ground.specular.set(0x8a8272)
  ground.shininess = 30
  mats.ground = ground
  mats.noise = noise
  shelf = mats
  return mats
}
// A round post: ten sides, a slight taper and a top worn to a low dome.
// The grain runs up it, so the lathe's own coordinates are swapped.
let pole
function poleGeometry() {
  if (pole) return pole
  const at = [[1, 0], [0.88, 0.945], [0, 1]]
  pole = new T.LatheGeometry(at.map(([r, y]) => new T.Vector2(r, y)), 10)
  const uv = pole.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, pole.attributes.position.getY(i), uv.getX(i))
  return pole
}
// A tipped heap of lime, sand or the like: an uneven cone with a skirt where
// it has slid and been trodden out. r is its radius and h its height.
const heaps = []
function heapGeometry(k) {
  if (heaps[k]) return heaps[k]
  // Lime and sand lie at about one in one and a third, hollow towards the
  // foot. The face is lumpy all over; the foot is nearly round.
  const n = 15, rand = rng(911 + k * 37)
  const rings = [[1.2, 0], [1.02, 0.07], [0.84, 0.24], [0.62, 0.5], [0.4, 0.76], [0.2, 0.93]]
  const pos = [], uv = [], index = []
  const lobe = [rand() * 6, rand() * 6]
  rings.forEach(([r, y], j) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * PI
      const wide = r * (1 + 0.1 * sin(2 * a + lobe[0]) + 0.06 * sin(3 * a + lobe[1]) + (rand() - 0.5) * (j ? 0.13 : 0.07))
      pos.push(cos(a) * wide + 0.06 * y, y * (0.88 + rand() * 0.24), sin(a) * wide)
      uv.push(i / n, y)
    }
  })
  pos.push(0.08, 0.99, 0)
  uv.push(0.5, 1)
  for (let j = 0; j < rings.length - 1; j++)
    for (let i = 0; i < n; i++) {
      const a = j * n + i, b = j * n + ((i + 1) % n)
      index.push(a, a + n, b, b, a + n, b + n)
    }
  const last = (rings.length - 1) * n
  for (let i = 0; i < n; i++) index.push(last + i, pos.length / 3 - 1, last + ((i + 1) % n))
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return (heaps[k] = g)
}
export function heap(b, x, y, z, r, h, c, rand) {
  const k = floor(rand() * 3), turn = (rand() - 0.5) * 0.7
  b.add(heapGeometry(k), x, y - 0.01, z, r, h, r * 0.82, c, [0, turn, 0])
  // Lumps and spilled grains round the foot and on the face.
  for (let i = 0; i < 9; i++) {
    const a = rand() * 2 * PI, out = 0.5 + rand() * 0.95
    const size = 0.018 + 0.055 * rand() ** 2
    b.oval(x + cos(a) * r * out, y + max(0.01, h * (0.95 - out) * 0.9), z + sin(a) * r * out * 0.82,
      size, size * 0.6, size, i % 3 ? c : mul(c, 0.84), [rand(), rand() * 3, rand()])
  }
}
export class Frame extends Timber {
  // A round post of radius r standing h from its foot at y.
  pole(x, y, z, r, h, c, rot, skin = 'wood') {
    this.add(poleGeometry(), x, y, z, r, h, r, c, rot, skin, [h / scale.wood[0], (2 * PI * r) / scale.wood[1]])
  }
  // Resume each part of a long build in the same local coordinates,
  // restoring the parent transform before yielding to the game.
  *localSteps(x, y, z, angle, build) {
    const job = build()
    for (;;) {
      let part
      this.local(x, y, z, angle, () => { part = job.next() })
      if (part.done) return part.value
      yield
    }
  }
  // Remember horizontal surfaces before the meshes are batched. The
  // shop, the table and its contents may each have their own rotation.
  tabletop(w, d, h, trade) {
    if (h < 0.56 || Math.min(w, d) < 0.46) return
    const m = this.frame.elements
    const tops = (this.g.userData.tables ??= [])
    tops.push({ x: m[12], y: m[13] + h, z: m[14], a: Math.atan2(m[8], m[10]), w, d, trade })
  }
  constructor(parent) {
    super(parent)
    this.accents = {}
    this.boards = null
  }
  material(key, m) {
    this.accents[key] = m
    return key
  }
  box(x, y, z, w, h, d, c, r, s = 'base', uv) {
    const k = scale[s]
    super.box(x, y, z, w, h, d, c, r, s, uv || (k ? [Math.max(w, d) / k[0], h / k[1]] : undefined))
    if (s !== 'wood') return
    if (this.boards) this.boards.push(this.bins.get(s).pos.length / 3 - 24, abs(w), abs(h), abs(d))
    else if (!uv || this.hewn) this.grain(abs(w), abs(h), abs(d))
  }
  beam(p, q, w, d, c, skin = 'wood') {
    this.hewn = true
    super.beam(p, q, w, d, c, skin)
    this.hewn = false
  }
  // Oak is sawn and hewn along the tree, so the grain follows the longest
  // side of a timber, upright in a post and level in a rail, and its cut
  // ends show rings. Each timber takes its own part of the swatch.
  grain(w, h, d) {
    const uv = this.bins.get('wood').uv, start = uv.length - 48
    const n = start / 48, long = max(w, h, d)
    const phase = floor(((n * 0.618034) % 1) * 64) / 64, offset = floor(((n * 0.434259) % 1) * 64) / 64
    for (let side = 0; side < 6; side++) {
      // The two sides of a face, as the box is laid out: x, y, then z ends.
      const u = side < 2 ? d : w, v = side === 2 || side === 3 ? d : h
      const end = max(u, v) < long * 0.75
      const upright = !end && v > u
      for (let j = 0; j < 4; j++) {
        const a = (j % 2) * u, b = (j < 2 ? 1 : 0) * v
        const along = upright ? b : a, across = upright ? a : b
        uv[start + 8 * side + 2 * j] = phase + along / (end ? 7 : scale.wood[0])
        uv[start + 8 * side + 2 * j + 1] = offset + side * 0.171875 + across / scale.wood[1]
      }
    }
  }
  face(a, b, c, d, tint, skin = 'wood', uv, shade) {
    const size = scale[skin]
    if (size && !uv)
      uv = [
        Math.hypot(...a.map((v, i) => v - b[i])) / size[0],
        Math.hypot(...c.map((v, i) => v - b[i])) / size[1],
      ]
    super.face(a, b, c, d, tint, skin, uv, shade ?? undefined)
    if (this.boards && skin === 'wood') {
      const w = Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
      const h = Math.hypot(c[0]-b[0],c[1]-b[1],c[2]-b[2])
      if (w > .026 && h > .026) this.boards.push(this.bins.get(skin).pos.length / 3 - 4, w, h, 0)
    }
    if (skin === 'scatter') {
      const coords = this.bins.get(skin).uv, m = this.frame.elements
      const [x, z] = uv
      for (let i = coords.length - 8; i < coords.length; i += 2) {
        coords[i] = m[0] * x + m[8] * z + m[12]
        coords[i + 1] = m[2] * x + m[10] * z + m[14]
      }
    }
    if (uv?.length === 3) {
      const coords = this.bins.get(skin).uv
      for (let i = coords.length - 7; i < coords.length; i += 2) coords[i] += uv[2]
    }
  }
  complete(extra = {}, cast = true) {
    const shared = stocks()
    const mats = { ...shared, ...this.accents, ...extra }
    if (this.boards) {
      if (mats.wood === shared.wood) mats.wood = shared.oak
      if (mats.plaster === shared.plaster) mats.plaster = shared.lime
    }
    for (const k of this.bins.keys()) if (!mats[k]) throw Error('Unknown building material ' + k)
    // Fittings that open and things that can be picked up are rewritten
    // later, so the batches they are part of keep their copy in memory.
    const held = new Set()
    for (const f of this.looseItems?.rows || []) for (const part of f.parts) held.add(mats[part.key])
    if (this.looseWood) held.add(mats.wood)
    const n = this.g.children.length
    this.finish(this.g, mats, cast)
    for (const o of this.g.children.slice(n)) {
      if (this.boards && o.material === shared.oak) cutBoards(o.geometry, this.boards)
      // Packed here, before anything keeps hold of its attributes.
      pack(o.geometry, o.material, !!this.fittings || held.has(o.material))
      // Fill the depth buffer with the room first. The GPU can then
      // reject street fragments hidden behind its walls and floor.
      if (this.boards && !o.material.transparent) o.renderOrder = -1
      if (this.looseWood && o.material === mats.wood) {
        this.looseWood.install(o.geometry)
        this.looseWood = null
      }
      if (o.material?.windShadow) o.customDepthMaterial = o.material.windShadow
      if (o.material === mats.contactShade || o.material === mats.flame || o.material === mats.blaze ||
        o.material === mats.quarries || o.material === mats.scatter) o.castShadow = false
      o.name = 'Surface · ' + Object.keys(mats).find((k) => mats[k] === o.material)
    }
    if (this.fittings) mountFittings(this, this.g.children.slice(n), mats)
    this.looseItems?.install(this.g.children.slice(n), mats)
    this.looseItems = null
    if (this.boards) this.boards.length = 0
    // Lit windows stay with the group, so they go when the group is dropped.
    if (this.lit?.length) {
      this.g.userData.casements = (this.g.userData.casements || []).concat(this.lit)
      this.lit = []
      casements.count++
    }
  }
}
export const scale = {
  tiles: [2.33, 1.97],
  brick: [2.24, 1.39],
  plaster: [3.7, 3.12],
  lime: [3.7, 3.12],
  wood: [2.2, 0.84],
  glass: [1.1, 1.34],
  glow: [1.1, 1.34],
  lattice: [0.62, 0.62],
  stone: [2.48, 1.95],
  straw: [2, 2],
  shingles: [1.68, 1.42],
  cloth: [0.54, 0.45],
  earth: [2.4, 2.4],
  cobble: [2.6, 2.25],
}
