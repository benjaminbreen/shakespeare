import * as T from 'three'
import { Frame as Timber, texture } from '../rose/fabric.js'
import { rng } from '../motion.js'
import { glassMap, paneSample } from './glazing.js'
export { mul, texture } from '../rose/fabric.js'

// Swatches are seamless at the scale of a course, a board or a length of cloth.
// The lighting pass adds wear at the foot of the wall in world coordinates.
const { cos, sin, PI, abs, max, min, sqrt, floor } = Math
export const glow = { value: 0 },
  wet = { value: 0 },
  wind = { value: 0 },
  // 1 while Will stands in a room.
  indoors = { value: 0 },
  // How hard the wind blows: about 0.3 on a fair day, up to 1 in rain.
  breeze = { value: 0.3 },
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
  return (x, y) => {
    let sum = 0
    for (const { a, p, mesh } of v) {
      const u = (a * x) / n,
        k = (a * y) / n,
        i = floor(u),
        j = floor(k),
        s = ease(u - i),
        t = ease(k - j),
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
    const tilt = 0.048 * sin(y * 7 + w)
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
        const slope = 0.55 * max(0, 1 - inset / 3.65) ** 2
        const sx = length ? dx / length : Number(a > b),
          sy = length ? dy / length : Number(b >= a)
        const idx = 4 * (j * n + i)
        pixels[idx] = 128 + 127 * (Math.sign(u) * slope * sx + (0.064 * u) / w + tilt)
        pixels[idx + 1] = 128 - 127 * (Math.sign(v) * slope * sy + (0.065 * v) / h - 0.6 * tilt)
        pixels[idx + 2] = 255 * min(1, inset / 3.65)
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
  return new T.MeshLambertMaterial({ map, vertexColors: true, side: T.DoubleSide, alphaTest: 0.35 })
}

function surface(key, relief) {
  if (key === 'glass') return glassMap()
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
      const lines = Array.from({ length: n }, () => r() - 0.5)
      pigment(g, n, (x, y) => {
        const v = x / n,
          u = y / n,
          angle = 2 * PI * v
        const a = sin(angle * 2 + u * 6.28),
          b = sin(angle + sin(4 * PI * u))
        const node = Math.hypot((v - 0.36) * 1.8, u - 0.654)
        const q =
          y +
          4 * a +
          9 * b +
          sin(4 * angle + u * 12) * 1.17 +
          26 * Math.exp(-node * 13) * sin((u - 0.65) * 15)
        return (
          -8 +
          28 * lines[(floor(q) + n) % n] +
          11 * sin(q * 0.638) +
          6 * sin(q * 1.76) +
          8 * sin(q * 0.13) +
          0.65 * tone(x, y) +
          22 * (r() - 0.5) -
          Math.exp(-node * 20) * (71 + 65 * sin(node * 314))
        )
      })
      for (let j = 0; j < 625; j++) {
        const x = r() * n,
          y = r() * n
        g.strokeStyle = j % 3 === 0 ? '#8745183b' : '#fff4d642'
        g.lineWidth = r() * 2 + 0.2
        g.beginPath()
        g.moveTo(x, y)
        g.quadraticCurveTo(x + r() * 130, y + 3, x + r() * 159, y - 2)
        g.stroke()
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
      const rows = brick ? 22 : tile ? 13 : stone ? 9 : 16
      const height = n / rows
      g.fillStyle = stone || brick ? '#988876' : '#594139'
      g.fillRect(0, 0, n, n)
      for (let j = 0; j < rows; j++) {
        let left = (-(j % 2) * n) / 19
        const count = brick ? 10 : tile ? 12 : stone ? 6 : 12
        if (stone || key === 'cobble') left = (-r() * n) / count
        const initial = left
        for (let k = 0; k < count; k++) {
          const end =
            initial +
            ((k +
              1 +
              (k === count - 1 ? 0 : (r() - 0.5) * (stone ? 0.48 : tile ? 0.16 : brick ? 0.124 : 0.48))) *
              n) /
              count
          const w = end - left,
            off = (r() - 0.5) * (tile ? 5 : 1.7),
            gap = tile ? 1.1 : brick ? 2.22 : stone ? 1.6 : 2.9
          const base = brick
            ? ['#c17c5b', '#ae6043', '#cc7950', '#b35f43', '#855040', '#b7654c']
            : key === 'tiles'
              ? ['#8d4632', '#b15a3b', '#a7593c', '#c06742', '#a2553e', '#974433']
              : key === 'shingles'
                ? ['#806346', '#946844', '#65452c', '#876645']
                : key === 'cobble'
                  ? // Kentish rag, flint and river pebble: greys and dun browns.
                    [
                      '#a8987f',
                      '#b2a185',
                      '#9b8c76',
                      '#a8957a',
                      '#9a8a76',
                      '#b5a589',
                      '#a29683',
                      '#ae9475',
                      '#918777',
                    ]
                  : ['#c9bba2', '#d0c0a7', '#bead91', '#c6b698', '#c2b89e', '#b0a187', '#d5c4a8']
          const color = pick(base),
            y = j * height + gap + off,
            rr = key === 'cobble' ? 10 + 9 * r() : stone ? 3 + 5 * r() : tile ? 3 : 1.8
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
  vec3 c=mix(stones*(.97+.1*broad),silt,cover*.85);
  // Trodden straw and dung where carts stand and beasts wait.
  float muckheap=smoothstep(.55,1.1,dirt+.5*blot);
  float straw=smoothstep(.36,.48,fleck)*muckheap;
  float dung=smoothstep(.4,.52,-fleck+.15*fine)*muckheap;
  c=mix(c,vec3(.48,.35,.14)*(.85+.3*fine),straw*.75);
  c=mix(c,vec3(.069,.044,.02),dung*.7);
  return c;
}
`

// The light of a candle or rush in a room behind the window. Every lit
// window has its own strength, set by where it is, so a street at night
// shows a scatter of dim and brighter rooms. Needs mortar (world position),
// hours and fire; gives flame. Shared with the far houses (west/skyline.js).
export const candle = `
       float wick=fract(sin(floor(mortar.y/2.89)*37.13+floor((mortar.x+mortar.z)*.156)*11.71)*917.37);
       vec3 flame=vec3(2.3,1.08,.36)*(.02+hours*(.42+.58*wick));`
let shelf
export function stocks() {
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
    if (map && !glass) {
      m.bumpMap = map
      m.bumpScale =
        key === 'cobble' ? 0.055 : wood ? 0.012 : key === 'brick' || key === 'tiles' ? 0.041 : 0.018
    }
    mats[key] = m
  }
  mats.floor = mats.earth
  mats.glow = mats.glass.clone()
  mats.ivy = ivy()
  mats.flame = new T.MeshBasicMaterial({ color: 0xffdeb0, vertexColors: true, side: T.DoubleSide })
  const noise = surface('noise')
  noise.colorSpace = T.NoColorSpace
  for (const key of ['plaster', 'wood', 'stone', 'brick', 'tiles', 'glass', 'glow', 'lattice', 'straw']) {
    const mat = mats[key]
    mat.customProgramCacheKey = () => key + '-october'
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
        s.fragmentShader.replace(
          '#include <map_fragment>',
          `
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
         key === 'stone' || key === 'brick' ?
          `diffuseColor.rgb*=1.+age*vec3(.24,.29,.32)+fleck*.17;
           diffuseColor.rgb+=vec3(.073,.041,.011)*smoothstep(.15,.38,age+fleck*.52);` :
         key === 'wood' ?
          `float grain=texture2D(powder,vMapUv*vec2(7.5,.43)+.22*age).r-.5;
           diffuseColor.rgb*=1.+grain*.23+age*vec3(.20,.26,.30)+fleck*.09;` : ''
       }
       ${
         key === 'plaster'
           ? `float wash=texture2D(powder,strokeUV*vec2(.63,.072)).r-.5;
       float tide=texture2D(powder,strokeUV*vec2(.39,.68)).r-.54;
       float worn=smoothstep(.13,.29,-.37*wash-.6*tide-.53*patchy);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.64,.41,.22)*(.75+tide),worn*.48);
       diffuseColor.rgb*=1.+(wash+patchy)*.31;
       diffuseColor.rgb*=1.-.21*smoothstep(.52,.98,fract((mortar.y-.12)*.36)); `
           : ''
       }
     `,
        )
      if (key === 'glass' || key === 'glow' || key === 'lattice')
        s.fragmentShader = s.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
       ${key === 'lattice' ? 'vec3 panes=texture2D(map,vMapUv).rgb;' : ''}
       float fire=${key === 'glow' ? '1.' : 'step(.64,fract(sin(floor(mortar.y/2.89)*91.8+floor((mortar.x+mortar.z)*.156))*713.39))'};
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
  cobble.customProgramCacheKey = () => 'cobble-street'
  cobble.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { powder: { value: noise }, relief: { value: relief.map }, waterFilm: wet, hours: glow })
    s.vertexShader =
      'varying vec3 mortar;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nmortar=(modelMatrix*vec4(position,1.)).xyz;')
    s.fragmentShader =
      'uniform sampler2D powder,relief; uniform float waterFilm,hours; varying vec3 mortar; float mire,crown,pool;\n' +
      muck +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
       crown=texture2D(relief,vMapUv).b;
       diffuseColor.rgb=muck(mortar.xz,diffuseColor.rgb,crown,0.,powder,mire)*(1.-.28*waterFilm);`,
        )
        .replace(
          '#include <specularmap_fragment>',
          `#include <specularmap_fragment>
       // Joints fill first, then shallow hollows in broad patches.
       float pool=waterFilm*smoothstep(.3,.55,.5*mire+.32*(1.-crown)+.6*hum(powder,mortar.xz*.07+.4));
       specularStrength=.04+waterFilm*.3+.9*pool;`,
        )
        .replace(
          '#include <opaque_fragment>',
          // Leave the wet film in the spare alpha, as the City's ground does,
          // for the reflections on wet paving (finish.js).
          `float incidence=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
       vec3 reflected=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
       vec3 sky=mix(vec3(.11,.13,.16),vec3(.315,.426,.535),smoothstep(.02,.74,reflected.y))*(1.-hours*.84);
       outgoingLight=mix(outgoingLight,sky,pool*(.16+.46*pow(1.-incidence,2.)));
       #include <opaque_fragment>
       gl_FragColor.a=1.-min(1.,pool+.1*waterFilm);`,
        )
  }
  mats.noise = noise
  shelf = mats
  return mats
}
export class Frame extends Timber {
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
  }
  material(key, m) {
    this.accents[key] = m
    return key
  }
  box(x, y, z, w, h, d, c, r, s = 'base', uv) {
    const k = scale[s]
    super.box(x, y, z, w, h, d, c, r, s, uv || (k ? [Math.max(w, d) / k[0], h / k[1]] : undefined))
  }
  face(a, b, c, d, tint, skin = 'wood', uv, shade) {
    const size = scale[skin]
    if (size && !uv)
      uv = [
        Math.hypot(...a.map((v, i) => v - b[i])) / size[0],
        Math.hypot(...c.map((v, i) => v - b[i])) / size[1],
      ]
    super.face(a, b, c, d, tint, skin, uv, shade ?? undefined)
    if (uv?.length === 3) {
      const coords = this.bins.get(skin).uv
      for (let i = coords.length - 7; i < coords.length; i += 2) coords[i] += uv[2]
    }
  }
  complete(extra = {}, cast = true) {
    const mats = { ...stocks(), ...this.accents, ...extra }
    for (const k of this.bins.keys()) if (!mats[k]) throw Error('Unknown building material ' + k)
    const n = this.g.children.length
    this.finish(this.g, mats, cast)
    for (const o of this.g.children.slice(n)) {
      if (this.looseWood && o.material === mats.wood) {
        this.looseWood.install(o.geometry)
        this.looseWood = null
      }
      if (o.material?.windShadow) o.customDepthMaterial = o.material.windShadow
      if (o.material === mats.flame || o.material === mats.quarries) o.castShadow = false
      o.name = 'Surface · ' + Object.keys(mats).find((k) => mats[k] === o.material)
    }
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
