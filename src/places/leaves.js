// The painted sheet of leafy boughs that trees and hedges are made from, and
// the material that lights it.
//
// Sixteen tiles, four by four, 512 px each. In the first eight a bough
// springs from the middle of the lower edge. Its leaves are painted at the
// size they are when the bough is about 1.7 m long: an oak leaf is 25 px.
// The rest are the grasses, crops and fallen leaf used by grove.js.
import * as T from 'three'
import { rng } from '../motion.js'
import { breeze, gustGLSL } from '../world/air.js'
import { clearGLSL, clearUniforms } from '../world/clear.js'

const { sin, cos, min, max, floor, sqrt, abs, PI } = Math
const tau = PI * 2
export const SHEET = 2048
const cell = SHEET / 4

export const bough = { oak: 0, broad: 1, elm: 2, poplar: 3, willow: 4, hawthorn: 5, ash: 6, yew: 7 }

let c, r
// A grey for the tree's own colour to fall on. `turn` takes it from green
// towards yellow (above 0) or a cooler green (below).
function grey(k, turn = 0) {
  const m = min(250, max(30, k))
  return `rgb(${min(255, m * (1 + 0.3 * turn)) | 0},${(m * (1 - 0.03 * abs(turn))) | 0},${max(0, m * (1 - 0.42 * max(turn, 0) + 0.1 * min(turn, 0))) | 0})`
}
// One leaf from its stalk at x, y. Each half is a tone of its own, as a leaf
// folds along its rib. `wide` is the half width as a share of the length.
function leaf(x, y, a, long, wide, tone, turn, lobes = 0) {
  const u = cos(a), v = sin(a), light = r() < 0.5 ? 1 : -1
  for (const s of [-1, 1]) {
    const w = wide * long * (s === light ? 1 : 0.86)
    c.fillStyle = grey(tone * (s === light ? 1.09 : 0.85), turn)
    c.beginPath()
    c.moveTo(x, y)
    const at = (t, d) => c.lineTo(x + u * long * t - v * d * w * s, y + v * long * t + u * d * w * s)
    if (lobes) {
      for (let i = 1; i < lobes * 2; i++) {
        const t = i / (lobes * 2)
        at(t, (i % 2 ? 1 : 0.5) * sin(PI * t ** 0.8) * 1.15)
      }
    } else {
      const p = (t, d) => [x + u * long * t - v * d * w * s, y + v * long * t + u * d * w * s]
      c.bezierCurveTo(...p(0.18, 1.18), ...p(0.68, 1.06), ...p(1, 0))
    }
    c.lineTo(x + u * long, y + v * long)
    c.fill()
  }
}
const leaves = {
  // Wavy-edged, in bunches at the ends of the twigs.
  oak: (x, y, a, s, k, t) => leaf(x, y, a, 27 * s, 0.31 * (0.5 + 0.5 * r()), k, t, 4),
  broad: (x, y, a, s, k, t) => leaf(x, y, a, 22 * s, 0.33 * (0.45 + 0.55 * r()), k, t),
  elm: (x, y, a, s, k, t) => leaf(x, y, a, 21 * s, 0.32 * (0.55 + 0.45 * r()), k, t),
  poplar: (x, y, a, s, k, t) => leaf(x, y, a, 18 * s, 0.46 * (0.35 + 0.65 * r()), k, t),
  willow: (x, y, a, s, k, t) => leaf(x, y, a, 23 * s, 0.11, k, t),
  hawthorn: (x, y, a, s, k, t) => leaf(x, y, a, 15 * s, 0.42 * (0.5 + 0.5 * r()), k, t, 3),
  // Seven or nine narrow leaflets on one stalk.
  ash: (x, y, a, s, k, t) => {
    const n = 4, long = 54 * s, bend = (r() - 0.5) * 0.5
    let px = x, py = y, d = a
    for (let i = 0; i <= n; i++) {
      px += (cos(d) * long) / (n + 1)
      py += (sin(d) * long) / (n + 1)
      d += bend / n
      if (i === n) leaf(px, py, d, 20 * s, 0.2, k * 1.05, t)
      else for (const q of [-1, 1]) leaf(px, py, d + q * (0.75 + 0.2 * r()), 19 * s, 0.2 * (0.6 + 0.4 * r()), k * (0.92 + 0.16 * r()), t)
    }
  },
}
function stroke(points, w0, w1, tone) {
  const n = points.length - 1
  c.strokeStyle = tone
  for (let i = 0; i < n; i++) {
    c.lineWidth = w0 + ((w1 - w0) * i) / n
    c.beginPath()
    c.moveTo(...points[i])
    c.lineTo(...points[i + 1])
    c.stroke()
  }
}
// How each kind branches: shoots to a side, how wide they stand, how far the
// leaves stand off the twig, how close together they are, how thin a bough is.
const habits = {
  oak: { kind: 'oak', shoots: 7, angle: 0.95, reach: 172, step: 21, bunch: 3, open: 0.05, sag: 0.1 },
  broad: { kind: 'broad', shoots: 7, angle: 0.88, reach: 166, step: 17, bunch: 2, open: 0.16, sag: 0.14 },
  elm: { kind: 'elm', shoots: 9, angle: 1.06, reach: 166, step: 14, bunch: 2, open: 0.05, sag: 0.18 },
  poplar: { kind: 'poplar', shoots: 7, angle: 0.8, reach: 150, step: 18, bunch: 2, open: 0.2, sag: 0.22 },
  willow: { kind: 'willow', shoots: 6, angle: 0.42, reach: 168, step: 13, bunch: 2, open: 0.12, sag: 0.24 },
  hawthorn: { kind: 'hawthorn', shoots: 9, angle: 1.05, reach: 158, step: 14, bunch: 3, open: 0.05, sag: 0.02 },
  ash: { kind: 'ash', shoots: 5, angle: 0.78, reach: 142, step: 36, bunch: 2, open: 0.1, sag: 0.14 },
}
function paintBough(o) {
  const paint = leaves[o.kind], mid = 256
  // The main stem, a little crooked, and the shoots off it.
  const spine = [], bend = (r() - 0.5) * 40
  for (let i = 0; i <= 10; i++) {
    const t = i / 10
    spine.push([mid + bend * sin(t * PI) + 9 * sin(t * 7 + bend), 512 - 440 * t])
  }
  const on = (t) => {
    const i = min(9, floor(t * 10)), f = t * 10 - i
    return [spine[i][0] + (spine[i + 1][0] - spine[i][0]) * f, spine[i][1] + (spine[i + 1][1] - spine[i][1]) * f]
  }
  const twigs = [{ list: spine.slice(3), w: 3.6 }]
  function shoot(x, y, a, long, w, depth) {
    const list = [[x, y]], n = 6, side = cos(a) < 0 ? -1 : 1
    for (let i = 1; i <= n; i++) {
      a += (r() - 0.5) * 0.3 + (o.sag * side * i) / n / 2
      x += (cos(a) * long) / n
      y += (sin(a) * long) / n
      x = min(500, max(12, x))
      y = min(500, max(12, y))
      list.push([x, y])
      if (depth && i > 1 && i < n && r() < 0.75) {
        const q = i % 2 ? 1 : -1
        shoot(x, y, a + q * (0.62 + 0.4 * r()), long * (0.52 - 0.055 * i) * (0.7 + 0.6 * r()), w * 0.55, depth - 1)
      }
    }
    twigs.push({ list, w })
  }
  for (let i = 0; i < o.shoots * 2; i++) {
    const t = 0.05 + (0.9 * (i + 0.7 * r())) / (o.shoots * 2)
    if (r() < o.open * 0.6) continue
    const side = i % 2 ? 1 : -1, [x, y] = on(t)
    // Longest a third of the way up, so the bough is broad and not a fern.
    const long = 1.22 * o.reach * (0.46 + 0.66 * sin(PI * min(1, 0.24 + t * 0.76)) ** 0.8) * (0.74 + 0.46 * r())
    shoot(x, y, -PI / 2 + side * o.angle * (1.12 - 0.42 * t) * (0.8 + 0.4 * r()), long, 2.7, 1)
  }
  // Leaves in the shade behind, then the wood, then two layers in the light.
  const spots = []
  for (const { list } of twigs) {
    let run = 0
    for (let i = 1; i < list.length; i++) {
      const [x0, y0] = list[i - 1], [x1, y1] = list[i], d = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0)
      for (; run < d; run += o.step * (0.7 + 0.6 * r())) {
        const f = run / d
        spots.push([x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, a, false])
      }
      run -= d
      if (i === list.length - 1) spots.push([x1, y1, a, true])
    }
  }
  const layer = (share, tone, spread, size) => {
    for (const [x, y, a, tip] of spots) {
      const n = tip ? o.bunch + 2 : o.bunch
      for (let k = 0; k < n; k++) {
        if (!tip && r() > share) continue
        const side = k % 2 ? 1 : -1
        const b = tip ? a + (k - (n - 1) / 2) * 0.55 + 0.3 * (r() - 0.5) : a + side * (0.55 + 0.75 * r())
        const q = r(), turn = q < 0.1 ? 0.95 : q < 0.24 ? 0.5 : (r() - 0.55) * 0.42
        const X = x + (r() - 0.5) * spread, Y = y + (r() - 0.5) * spread
        // Keep every leaf inside its tile, clear of its neighbours.
        if (X < 34 || X > 478 || Y < 34) continue
        paint(X, Y, b, size * (0.72 + 0.5 * r()), tone * (0.86 + 0.3 * r()), turn)
      }
    }
  }
  layer(0.8, 112, 26, 1.05)
  c.lineCap = 'round'
  stroke(spine, 7.5, 2.6, '#6b5d50')
  for (const { list, w } of twigs) stroke(list, w, 0.9, '#7a6a5a')
  layer(0.66, 164, 10, 1)
  layer(0.4, 208, 16, 0.94)
}
// Yew: flat sprays of short dark needles.
function paintYew() {
  const spray = (x, y, a, long, depth) => {
    const n = floor(long / 5)
    for (let i = 0; i < n; i++) {
      a += (r() - 0.5) * 0.06
      const X = x + cos(a) * 5, Y = y + sin(a) * 5
      if (X < 24 || X > 488 || Y < 24) return
      c.strokeStyle = '#6d5c48'
      c.lineWidth = 1 + depth
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(X, Y)
      c.stroke()
      const k = (1 - i / n) * 0.3 + 0.7
      for (const s of [-1, 1]) {
        c.strokeStyle = grey((108 + 90 * r()) * (1 + 0.24 * (i / n)), -0.5 + 0.5 * r())
        c.lineWidth = 3
        const b = a + s * (0.95 + 0.25 * r()), q = 12 * k
        c.beginPath()
        c.moveTo(X, Y)
        c.lineTo(X + cos(b) * q, Y + sin(b) * q)
        c.stroke()
      }
      x = X
      y = Y
      if (depth && i % 4 === 2) spray(x, y, a + (i % 8 === 2 ? 1 : -1) * (0.62 + 0.3 * r()), (long - i * 5) * 0.62, depth - 1)
    }
  }
  for (let k = 0; k < 7; k++) spray(256, 505 - k * 12, -PI / 2 + (k - 3) * 0.3 + 0.1 * (r() - 0.5), 400 - 34 * abs(k - 3), 2)
}

// Grasses, crops and the fallen leaf, as grove.js numbers them. All spring
// from the middle of the lower edge except the last, which lies flat.
function blade(x, y, lean, tall, wide, tone, turn, nod = 0.3) {
  const X = x + lean, Y = y - tall
  const bx = x + lean * 0.12, by = y - tall * 0.72
  const dx = nod * lean
  c.fillStyle = grey(tone, turn)
  c.beginPath()
  c.moveTo(x - wide, y)
  c.bezierCurveTo(x - wide * 0.9, y - tall * 0.4, bx - wide * 0.7, by, X + dx, Y + abs(dx) * 0.4)
  c.bezierCurveTo(bx + wide * 0.7, by, x + wide, y - tall * 0.4, x + wide, y)
  c.fill()
}
function paintLow(n) {
  const mid = 256, foot = 510
  if (n === 8 || n === 9) {
    // Rough grass: fine blades, the dead ones behind and bent over.
    for (let pass = 0; pass < 3; pass++)
      for (let i = 0; i < (n === 8 ? 34 : 26); i++) {
        const side = r() < 0.5 ? -1 : 1, lean = side * (12 + 190 * r() ** 1.3) * (n === 9 ? 1.1 : 0.85)
        const tall = (0.3 + 0.62 * r() ** 0.8) * (n === 9 ? 380 : 470) * (1 - abs(lean) / 520)
        const dead = r() < (pass ? 0.2 : 0.55)
        blade(mid + 70 * (r() - 0.5), foot, lean, tall, 2.2 + 3 * r(), [118, 168, 214][pass] * (0.88 + 0.24 * r()), dead ? 0.9 : (r() - 0.6) * 0.5, n === 9 ? 0.8 : 0.3)
      }
  } else if (n === 10) {
    // Seeding stems over a little grass.
    for (let i = 0; i < 20; i++) blade(mid + 60 * (r() - 0.5), foot, (r() - 0.5) * 230, 90 + 150 * r(), 2 + 2 * r(), 150 + 50 * r(), 0.3)
    for (let i = 0; i < 13; i++) {
      const x = mid + 60 * (r() - 0.5), lean = (r() - 0.5) * 250, tall = 260 + 190 * r(), X = x + lean, Y = foot - tall
      c.strokeStyle = grey(176, 0.15)
      c.lineWidth = 2.4
      c.beginPath()
      c.moveTo(x, foot)
      c.quadraticCurveTo(x + lean * 0.2, foot - tall * 0.7, X, Y)
      c.stroke()
      const a = -PI / 2 + lean * 0.003
      for (let j = 0; j < 13; j++) {
        const u = X + cos(a) * j * 5, v = Y + sin(a) * j * 5
        leaf(u, v, a + (j % 2 ? 0.5 : -0.5) * (1 - j / 26), 13 - j * 0.4, 0.2, 176 + 40 * r(), 0.1 + 0.2 * r())
      }
    }
  } else if (n === 11) {
    // A rosette of broad leaves, as of dock or plantain.
    for (let pass = 0; pass < 2; pass++)
      for (let i = 0; i < 11; i++) {
        const a = -PI / 2 + (i / 10 - 0.5) * 2.5 + 0.3 * (r() - 0.5)
        leaf(mid + 24 * (r() - 0.5), foot, a, (190 + 170 * r()) * (1 - 0.22 * abs(a + PI / 2)), 0.13 + 0.05 * r(), [130, 190][pass] * (0.9 + 0.2 * r()), r() < 0.2 ? 0.8 : (r() - 0.6) * 0.4)
      }
  } else if (n === 12) {
    // A colewort leaf: puckered between pale ribs, its edge crimped.
    const rim = (u, s) => {
      const d = sin(PI * u ** 0.86) ** 0.55 * (0.5 + 0.62 * u) * 218
      return [mid + s * d * (1 + 0.05 * sin(u * 61) + 0.045 * sin(u * 27 + s)), foot - 20 - 470 * u]
    }
    for (const s of [-1, 1]) {
      c.fillStyle = grey(s > 0 ? 176 : 196, -0.2)
      c.beginPath()
      c.moveTo(mid, foot - 30)
      for (let k = 0; k <= 90; k++) c.lineTo(...rim(k / 90, s))
      c.fill()
    }
    for (let i = 0; i < 260; i++) {
      const u = 0.08 + 0.86 * r(), s = r() < 0.5 ? -1 : 1, [X, Y] = rim(u, s), f = 0.12 + 0.8 * r(), size = 5 + 13 * r()
      c.fillStyle = r() < 0.5 ? '#ffffff20' : '#3a4a3a22'
      c.beginPath()
      c.ellipse(mid + (X - mid) * f, Y + 26 * f, size, size * 0.6, s * -0.6, 0, tau)
      c.fill()
    }
    c.lineCap = 'round'
    for (const s of [-1, 1])
      for (let j = 0; j < 8; j++) {
        const u = 0.1 + j * 0.1, [X, Y] = rim(min(0.97, u + 0.17), s)
        c.strokeStyle = '#eef0dc7a'
        for (const [w, f] of [[5, 0.55], [2.4, 0.9]]) {
          c.lineWidth = w
          c.beginPath()
          c.moveTo(mid, foot - 20 - 470 * u)
          c.quadraticCurveTo(mid + (X - mid) * f * 0.5, foot - 40 - 470 * u, mid + (X - mid) * f, foot - 20 - 470 * u + (Y - (foot - 20 - 470 * u)) * f)
          c.stroke()
        }
      }
    stroke([[mid, foot], [mid + 3, foot - 160], [mid - 2, foot - 330], [mid, foot - 460]], 13, 3, '#e9ecd6')
  } else if (n === 13) {
    // One long leaf, folded along its rib.
    leaf(mid, foot, -PI / 2 - 0.04, 480, 0.2, 196, -0.1)
    for (let j = 0; j < 14; j++)
      for (const s of [-1, 1]) stroke([[mid, foot - 50 - j * 30], [mid + s * 60 * sin(PI * (0.1 + j * 0.06)), foot - 76 - j * 29.5]], 2, 1, '#ffffff30')
    stroke([[mid, foot], [mid - 4, foot - 230], [mid - 12, foot - 440]], 9, 2, '#eef0dcb0')
  } else if (n === 14) {
    // A low bushy herb: many stems, small leaves in pairs.
    for (let k = 0; k < 24; k++) {
      let x = mid + (r() - 0.5) * 150, y = foot, a = -PI / 2 + (x - mid) * 0.0052 + (r() - 0.5) * 0.4
      const tall = 170 + 270 * r(), n = floor(tall / 21), dim = 0.68 + (0.42 * k) / 24
      for (let j = 0; j < n; j++) {
        a += (r() - 0.5) * 0.16
        const X = x + cos(a) * 21, Y = y + sin(a) * 21
        if (X < 24 || X > 488) break
        stroke([[x, y], [X, Y]], 3.4 - (2 * j) / n, 3 - (2 * j) / n, grey(120 * dim, 0.3))
        if (j) for (const s of [-1, 1]) leaf(X, Y, a + s * (0.75 + 0.4 * r()), (34 - (14 * j) / n) * (0.8 + 0.4 * r()), 0.24 * (0.5 + 0.5 * r()), 205 * dim * (0.86 + 0.28 * r()), r() < 0.1 ? 0.8 : (r() - 0.6) * 0.4)
        x = X
        y = Y
      }
    }
  } else {
    // A fallen leaf, a little curled and spotted.
    leaf(118, 470, -1.02, 430, 0.27, 214, 0.1)
    for (let i = 0; i < 26; i++) {
      const u = 0.15 + 0.7 * r(), d = (r() - 0.5) * 100
      c.fillStyle = i % 3 ? '#5a3a2038' : '#fff4d830'
      c.beginPath()
      c.ellipse(118 + cos(-1.02) * 430 * u - sin(-1.02) * d, 470 + sin(-1.02) * 430 * u + cos(-1.02) * d, 4 + 9 * r(), 3 + 6 * r(), r() * 3, 0, tau)
      c.fill()
    }
    stroke([[104, 492], [118, 470], [118 + cos(-1.02) * 400, 470 + sin(-1.02) * 400]], 7, 3, '#7a5c40')
  }
}

let sheet
export function leafSheet() {
  if (sheet) return sheet
  const image = document.createElement('canvas')
  image.width = image.height = SHEET
  c = image.getContext('2d')
  const kinds = Object.keys(bough)
  for (let n = 0; n < 16; n++) {
    r = rng(1949 + 71 * n)
    c.save()
    c.translate((n % 4) * cell, floor(n / 4) * cell)
    c.beginPath()
    c.rect(5, 5, cell - 10, cell - 6)
    c.clip()
    if (n === bough.yew) paintYew()
    else if (n < 8) paintBough(habits[kinds[n]])
    else paintLow(n)
    c.restore()
  }
  sheet = new T.CanvasTexture(image)
  sheet.colorSpace = T.SRGBColorSpace
  sheet.anisotropy = 4
  sheet.userData.persistent = true
  c = null
  return sheet
}

const movement = `
#include <begin_vertex>
if(flex>0.){
  mat4 stand=modelMatrix;
  #ifdef USE_INSTANCING
  stand=stand*instanceMatrix;
  #endif
  vec3 pin=(stand*vec4(position,1.)).xyz;
  float gust=streetGust(uGroveTime-.19,pin.xz);
  float ripple=sin(uGroveTime*1.39-dot(pin.xz,vec2(.81,.65)));
  float flutter=sin(pin.z*2.3+pin.y*3.+uGroveTime*2.92);
  float arc=.86*gust+(.29+.24*gust)*ripple+.14*flutter;
  transformed+=(vec3(downwind.x*arc,.12*flutter,downwind.y*arc)*mat3(stand))*flex;
}
`
// The smaller copies of the sheet lose thin leaves under the alpha test.
// Thicken them by how far down the copies are.
const thicken = `
vec2 texel=vMapUv*${SHEET}.;
float level=max(0.,.5*log2(max(dot(dFdx(texel),dFdx(texel)),dot(dFdy(texel),dFdy(texel)))));
`
// Light on a leaf: it wraps a little past the edge, and some comes through
// from behind, yellower, most of all when the eye looks towards the sun.
const leafLight = `
void leafLight( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
  float d=dot(geometryNormal,directLight.direction);
  float lit=clamp(d*.8+.2,0.,1.);
  float into=clamp(-dot(geometryViewDir,directLight.direction),0.,1.);
  float through=clamp(.5-.5*d,0.,1.)*(.22+.6*into*into*into);
  reflectedLight.directDiffuse+=directLight.color*RECIPROCAL_PI*material.diffuseColor*(vec3(lit)+through*vec3(1.25,1.12,.42));
}
#undef RE_Direct
#define RE_Direct leafLight
`

export function foliage(clock) {
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, map: leafSheet(), alphaTest: 0.36 })
  mat.name = 'Leaves'
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uGroveTime: clock, breeze }, clearUniforms)
    s.vertexShader = gustGLSL + 'uniform float uGroveTime; attribute float flex;\n' + s.vertexShader.replace('#include <begin_vertex>', movement)
    s.fragmentShader = s.fragmentShader
      .replace('#include <lights_lambert_pars_fragment>', '#include <lights_lambert_pars_fragment>\n' + leafLight + clearGLSL)
      // Shading follows the enclosing crown, whichever way a card is turned.
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal *= faceDirection; nonPerturbedNormal = normal;')
      .replace(
        '#include <map_fragment>',
        `${thicken}
       // A card seen along its edge is a streak. It thins to nothing.
       float facing=abs(dot(normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition))),normalize(vViewPosition)));
       vec4 paint=texture2D(map,vMapUv);
       // Each half leaf is painted in one tone, so the tone tells them apart.
       keepClear(fract(dot(paint.rgb,vec3(41.7,63.1,27.9))));
       diffuseColor*=vec4(min(paint.rgb/max(.26,paint.a),vec3(1.)),min(1.,paint.a*(1.+.12*level))*smoothstep(.1,.4,facing));`,
      )
  }
  mat.customProgramCacheKey = () => 'grove-leaf-3'
  return mat
}
export function foliageShadow(clock) {
  const mat = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: leafSheet(), alphaTest: 0.45, side: T.DoubleSide })
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uGroveTime: clock, breeze })
    s.vertexShader = gustGLSL + 'uniform float uGroveTime; attribute float flex;\n' + s.vertexShader.replace('#include <begin_vertex>', movement)
  }
  mat.customProgramCacheKey = () => 'grove-depth-3'
  return mat
}
