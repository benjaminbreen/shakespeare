import * as T from 'three'
import { southwark } from './bankside/streets.js'
import { roadField } from './bankside/ground.js'
import { lanternGlass } from './places/wicks.js'
import { placeCargo } from './places/street-cargo.js'
import { aleWindow, balance, garland, quayWares } from './places/goods.js'
import { fabric, linen } from './places/line-cloth.js'
import { glazing, paneUV, casement } from './places/glazing.js'
import { Frame, stocks, wet, glow, wind, timber as frameOf, muck, flatUV } from './places/craft.js'
import { sway, unpainted, bare } from './places/effects.js'
import { mark } from './things/labels.js'
import { foods, wares, signFor } from './things/catalogue.js'
import { finishBuild } from './world/build.js'
import { pack } from './world/pack.js'

// Our local carpenter faces out along v. u runs across a shopfront.
// Faces are batched by finish, including the dressed stone and window leads.
export function makeLane(scene, block, register, cargo, fronts) {
  return finishBuild(prepareLane(scene, block, register, cargo, fronts))
}

// The same, a part at a time, for the game as it opens.
export function* prepareLane(scene, block, register, cargo, fronts) {
  // Says what a thing is, for the pointer. pt is a placed point.
  const label = (pt, r, thing, tall) => mark({ root: scene }, pt.x ?? pt[0], pt.y ?? pt[1], pt.z ?? pt[2], r, thing, tall)
  // Keep the street layout independent of the joinery inside each door.
  let seed = 3506889225
  const stock = stocks()
  const waresFrame = new Frame(scene)
  const clothClock = { value: 0 }
  const shared = {
    plaster: stock.plaster,
    oak: stock.wood,
    tile: stock.tiles,
    brick: stock.brick,
    stone: stock.stone,
    glass: stock.glass,
    light: stock.glow,
    lattice: stock.lattice,
    canvas: stock.cloth,
    scatter: stock.scatter,
  }
  const R = (a = 0, b = 1) =>
    a + (b - a) * ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296)
  const pick = (a) => a[Math.floor(R(0, a.length))]
  const { cos, sin, PI, abs, hypot } = Math
  const textures = {},
    batches = {}
  const paint = (key, n, draw) => {
    const cv = document.createElement('canvas')
    cv.width = cv.height = n
    const c = cv.getContext('2d')
    draw(c, n)
    const tx = new T.CanvasTexture(cv)
    tx.colorSpace = T.SRGBColorSpace
    tx.wrapS = tx.wrapT = T.RepeatWrapping
    tx.anisotropy = 4
    textures[key] = tx
  }
  const fill = (c, color, x, y, w, h) => {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  function noise(c, n, power = 1) {
    const p = c.getImageData(0, 0, n, n)
    for (let i = 0; i < n * n; i++) {
      const f = (R(-23, 24) + R(-16, 16)) * power
      p.data[i * 4] += f
      p.data[i * 4 + 1] += f
      p.data[i * 4 + 2] += f
    }
    c.putImageData(p, 0, 0)
  }
  const line = (c, col, w, ...a) => {
    c.beginPath()
    for (let i = 0; i < a.length; i += 2) c.lineTo(a[i], a[i + 1])
    c.strokeStyle = col
    c.lineWidth = w
    c.stroke()
  }
  const color = new T.Color()
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
  const plus = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s]
  const unit = (a, r = 1) => a.map((v) => (v * r) / (hypot(...a) || 1))
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
  const repeat = {
    oak: [2.2, 0.84],
    plaster: [3.7, 3.12],
    tile: [2.1, 1.5],
    brick: [2.24, 1.39],
    glass: [1.1, 1.34],
    light: [1.1, 1.34],
    lattice: [0.62, 0.62],
    stone: [1.96, 1.54],
    canvas: [0.54, 0.45],
  }
  // While a hanging sign is being made, its parts go to a batch of its
  // own, so that the board can swing as one mesh.
  let hung = null
  const signs = []
  function face(mat, col, a, b, c, d, shade = 1, uv) {
    const batch = (batches[hung || mat] ??= { p: [], n: [], c: [], t: [], i: [] })
    const j = batch.p.length / 3
    const u = sub(b, a),
      v = sub(d, a),
      n = unit(cross(u, v))
    color.set(col)
    const scale = repeat[mat] || [1, 1]
    if (!uv && ['plaster', 'tile', 'brick', 'stone'].includes(mat)) uv = flatUV(a, b, c, d, scale)
    const flip = mat === 'oak' && hypot(...v) > hypot(...u)
    const uw = hypot(...u) / scale[flip ? 1 : 0],
      vh = hypot(...v) / scale[flip ? 0 : 1]
    const x = mat === 'oak' ? R() : 0,
      y = mat === 'oak' ? R() : 0
    for (let k = 0; k < 4; k++) {
      batch.p.push(...[a, b, c, d][k])
      batch.n.push(...n)
      const s = Array.isArray(shade) ? shade[k] : shade
      batch.c.push(color.r * s, color.g * s, color.b * s)
      const i = k === 1 || k === 2 ? uw : 0,
        h = k > 1 ? vh : 0
      if (uv?.length === 3) batch.t.push(k === 1 || k === 2 ? uv[0] : 0, uv[2] + (k > 1 ? uv[1] : 0))
      else if (uv) batch.t.push(uv[k * 2], uv[k * 2 + 1])
      else batch.t.push(x + (flip ? h : i), y + (flip ? i : h))
    }
    batch.i.push(j, j + 1, j + 2, j, j + 2, j + 3)
  }
  const frame =
    (x, z, sx = 0, sz = 1) =>
    (u, y, v = 0) => [x + u * sz + v * sx, y, z - u * sx + v * sz]
  yield
  const W = frame(0, 0)
  function box(P, x, y, z, w, h, d, col, mat = 'oak', shade = 1) {
    const a = x - w * 0.5,
      b = x + w * 0.5,
      l = y - h * 0.5,
      t = y + h * 0.5,
      f = z + d * 0.5,
      k = z - d * 0.5
    const A = P(a, l, f),
      B = P(b, l, f),
      C = P(b, t, f),
      D = P(a, t, f),
      E = P(a, l, k),
      F = P(b, l, k),
      G = P(b, t, k),
      H = P(a, t, k)
    const s = mat === 'plaster' || mat === 'brick' ? [shade * 0.67, shade * 0.67, shade, shade] : shade
    face(mat, col, A, B, C, D, s)
    face(mat, col, F, E, H, G, s)
    face(mat, col, E, A, D, H, s)
    face(mat, col, B, F, G, C, s)
    face(mat, col, D, C, G, H, shade * 1.1)
    face(mat, col, E, F, B, A, shade * 0.65)
  }
  const up = [0, 1, 0]
  function rod(a, b, w, col, mat = 'oak', n = 4, top = w) {
    const axis = unit(sub(b, a))
    const u = unit(cross(axis, abs(axis[1]) > 0.99 ? [0, 0, 1] : up)),
      v = cross(axis, u)
    let p, q
    for (let i = 0; i <= n; i++) {
      const t = ((i + 0.5) * 2 * PI) / n,
        off = plus(
          u.map((f) => f * cos(t)),
          v,
          sin(t),
        )
      const A = plus(a, off, w),
        B = plus(b, off, top)
      if (i) face(mat, col, p, A, B, q)
      p = A
      q = B
    }
  }
  function solid(P, u, v, w, d) {
    const [x, , z] = P(u - w / 2, 0, v - d / 2),
      [a, , b] = P(u + w / 2, 0, v + d / 2)
    block(Math.min(x, a), Math.min(z, b), Math.max(x, a), Math.max(z, b))
  }
  const iron = 0x38342c,
    // Joinery shared by the whole lane: doors, sills, poles and frames.
    timber = 0x6b5a48,
    black = 0x34221c,
    gold = 0xe5ab49
  // Add carved and painted details in the local plane of a shopfront.
  // Keep the street's random stream independent of decorative changes.
  function detail(fn) {
    const start = seed
    fn()
    seed = start
  }
  function fillet(P, x, y, z, w, h, c, mat = 'oak') {
    const a = w / 2,
      b = h / 2
    face(
      mat,
      c,
      P(x - a, y - b, z),
      P(x + a, y - b, z),
      P(x + a, y + b, z),
      P(x - a, y + b, z),
      [0.75, 0.83, 1, 1],
      mat === 'glass' ? paneUV(P.glazing, w, h) : undefined,
    )
  }
  function sprig(P, x, y, z, w, h, c) {
    face('flat', c, P(x - w, y, z), P(x, y - h, z), P(x + w, y, z), P(x, y + h, z), [0.7, 0.8, 1, 1.15])
  }
  // bare: the chance that this light of a poorer house has a lath lattice
  // and no glass. The choice goes by where the window stands, so the
  // street's random sequence is the same either way.
  function windowFrame(P, x, y, z, w, h, style, glass = 'glass', inside = false, bare = 0, project = 0) {
    const edge = style || timber
    const p = (u, v) => P(x + u, y + v, z)
    const a = w * 0.5,
      b = h * 0.5
    const m = Math.max(2, Math.round(w / 0.5))
    const k = glass === 'light' ? 1.04 : R(0.54, 1.18)
    const at = P(x, y, z),
      draw = Math.sin(at[0] * 12.9898 + at[1] * 4.1414 + at[2] * 78.233) * 43758.5453
    const lattice = draw - Math.floor(draw) < bare
    if (inside) face('pane', 0xa6c9c2, p(-a, -b), p(a, -b), p(a, b), p(-a, b))
    else if (lattice)
      face('lattice', 0xd3cab8, p(-a, -b), p(a, -b), p(a, b), p(-a, b), [0.8, 0.8, 1, 1])
    else face(glass, 0xffffff, p(-a, -b), p(a, -b), p(a, b), p(-a, b), [k * 0.43, k * 0.43, k, k], paneUV(P.glazing, w, h, m))
    for (const s of [-1, 1]) {
      box(P, x + s * a, y, z, w * 0.04 + 0.03, h + 0.09, 0.145, edge)
      box(P, x, y + s * b, z, w + 0.21, s === 1 ? 0.107 : 0.143, 0.22, edge)
    }
    box(P, x, y - b + h * P.glazing.rail, z + 0.007, w, 0.063, 0.087, edge)
    for (let j = 1; j < m; j++)
      box(P, x - a + (j * w) / m, y, z, w > 1.6 && j * 2 === m ? 0.095 : 0.047, h, 0.085, edge)
    if (!inside)
      detail(() => {
        if (!lattice) casement(P.glazing, x - a, y - b, z, w, h, m, project, (u, v, r, s, c, uv) =>
          face(uv ? glass : 'flat', c, P(...u), P(...v), P(...r), P(...s), [0.71, 0.79, 1, 0.87], uv))
        fillet(P, x, y - b - 0.027, z + 0.112, w + 0.171, 0.031, 0xb58a59)
        fillet(P, x, y + b + 0.018, z + 0.112, w + 0.194, 0.026, 0xae8253)
        for (const s of [-1, 1]) {
          const u = x + a * s
          fillet(P, u + s * 0.017, y, z + 0.077, 0.018, h - 0.108, 0xb69160)
          for (const t of [-1, 1]) sprig(P, u, y + t * b, z + 0.114, 0.019, 0.018, iron)
        }
      })
    if (inside) {
      for (let i = -11; i <= 11; i++)
        for (const t of [-1, 1]) {
          const v = i * 0.21,
            l = Math.max(-a, -b * 0.65 + v),
            r = Math.min(a, b * 0.65 + v)
          if (l >= r) continue
          rod(p(l, (t * (l - v)) / 0.65), p(r, (t * (r - v)) / 0.65), 0.009, iron, 'flat', 3)
        }
    }
  }
  function lantern(P, x, y, v) {
    box(P, x, y + 0.32, v * 0.5, 0.064, 0.073, v + 0.12, iron)
    rod(P(x, y - 0.03, 0.04), P(x, y + 0.31, v), 0.026, iron)
    rod(P(x, y + 0.32, v), P(x, y + 0.17, v), 0.017, iron)
    box(P, x, y, v, 0.17, 0.29, 0.17, 0xffcf73, 'glow')
    for (const i of [-1, 1])
      for (const j of [-1, 1]) box(P, x + 0.09 * i, y, v + 0.09 * j, 0.021, 0.33, 0.021, iron, 'flat')
    box(P, x, y - 0.16, v, 0.24, 0.057, 0.24, iron)
    rod(P(x, y + 0.14, v), P(x, y + 0.246, v), 0.193, iron, 'flat', 4, 0.045)
  }
  function ivy(P, x, y, z, count) {
    for (let k = 0; k < count; k++) {
      let X = x + R(-0.44, 0.44),
        Y = y + R(-0.1, 0.1),
        len = R(7, 27)
      let stem = [X, Y + 0.12, z - 0.23]
      for (let j = 0; j < len; j++) {
        const w = R(0.042, 0.123),
          a = R(-0.082, 0.082),
          d = z + R(0, 0.105)
        const tint = pick([0x82743b, 0x5b7037, 0x749445, 0x898343, 0x41563d, 0x909348, 0x98572d])
        // Keep the attachment near the previous stem as the blade turns.
        const lean = a * 0.84
        if (!(j % 2)) {
          const [i, k, t] = stem
          waresFrame.face(
            P(X - 0.005, Y, d), P(X + 0.005, Y, d),
            P(i + 0.006, k, t), P(i - 0.006, k, t), 0x584832, 'base',
          )
          stem = [X, Y, d]
        }
        waresFrame.face(
          P(X - w + lean, Y - w * 1.23 - a, d + w * 0.41),
          P(X + w + lean, Y - w * 1.23 + a, d + w * 0.65),
          P(X + w - lean, Y + w * 0.78 + a, d - w * 0.11),
          P(X - w - lean, Y + w * 0.78 - a, d),
          tint, 'ivy', [1, 1], [0.7, 1, 0.93, 0.76],
        )
        X += R(-0.092, 0.095)
        Y -= R(0.036, 0.098)
      }
    }
  }

  // Signboard cut to a scalloped outline, the crow holding a red berry.
  function guild(board, pattern) {
    paint(board, 512, (c, n) => {
      const crow = pattern === 0
      const border = pattern === 1 ? '#d0a55e' : '#461f19'
      const field = ['#efb943', '#244144', '#9c3930'][pattern]
      const sign = new Path2D('M64 8H448Q455 56 504 66V446Q462 448 448 504H64Q55 458 8 446V66Q56 55 64 8Z')
      c.fillStyle = border
      c.fill(sign)
      c.clip(sign)
      c.translate(256, 256)
      c.scale(0.92, 0.92)
      c.translate(-256, -256)
      c.fillStyle = field
      c.fill(sign)
      c.lineWidth = 5
      c.strokeStyle = '#f6dc8f'
      c.stroke(sign)
      for (let i = 0; i < 2600; i++)
        fill(c, i % 2 ? '#8047371d' : '#faf2b819', R(0, n), R(0, n), R(2, 65), R(1, 4))
      c.lineWidth = 6
      c.strokeStyle = border
      c.beginPath()
      c.arc(256, 237, 175, 0, 2 * PI)
      c.stroke()
      if (crow) {
        c.fillStyle = '#1b2021'
        c.fill(
          new Path2D(
            'M51 177L120 147Q134 96 196 107C248 111 227 163 305 179L284 180Q333 196 374 262L464 333L437 332L462 359L413 345L421 363L312 295Q280 322 247 321L227 354L255 362L190 363L211 355L229 317L203 311L180 347L203 357L148 351L171 344L186 306Q142 292 132 229L118 246L118 209L102 220L125 174L60 186L109 165Z',
          ),
        )
        c.fillStyle = '#435259'
        c.fill(new Path2D('M171 215Q247 113 347 260L270 214L353 280L229 213L298 266L211 224L255 259Z'))
        c.fillStyle = '#fff2b0'
        c.beginPath()
        c.arc(159, 143, 10, 0, 7)
        c.fill()
        c.fillStyle = '#1c1f21'
        c.beginPath()
        c.arc(156, 143, 6, 0, 7)
        c.fill()
        c.fillStyle = '#b62c22'
        c.beginPath()
        c.arc(76, 195, 13, 0, 7)
        c.fill()
      } else {
        c.fillStyle = '#ffdda0'
        if (pattern === 1) {
          c.fill(new Path2D('M66 232Q241 79 359 210L443 149L417 228L445 310L360 256Q213 360 66 232Z'))
          c.fillStyle = field
          c.beginPath()
          c.arc(148, 213, 12, 0, 7)
          c.fill()
          c.fill(new Path2D('M79 232L120 231L81 240ZM179 184Q222 222 172 275Q209 219 179 184'))
          for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) {
            const x = 211 + i * 21 + (j % 2) * 8, y = 198 + j * 25
            c.beginPath()
            c.arc(x, y, 13, -0.37 * PI, 0.37 * PI)
            c.lineWidth = 3
            c.strokeStyle = field
            c.stroke()
          }
          c.strokeStyle = '#ffdf9c'
          c.stroke(new Path2D('M113 298q19 -21 38 0t38 0t38 0t38 0t38 0t38 0t38 0M153 321q17 -18 34 0t34 0t34 0t34 0t34 0t34 0'))
        } else {
          for (let j = 0; j < 12; j++) {
            c.translate(256, 239)
            c.rotate(PI / 6)
            c.translate(-256, -239)
            c.fill(new Path2D('M228 147L256 81L284 147Z'))
          }
          c.beginPath()
          c.arc(256, 239, 84, 0, 7)
          c.fill()
          c.save()
          c.translate(256, 239)
          for (let j = 0; j < 12; j++) {
            c.rotate(PI / 6)
            c.fillStyle = '#dc8b37'
            c.fill(new Path2D('M13 -83Q14 -121 50 -141Q30 -106 32 -77Z'))
          }
          c.restore()
          c.fillStyle = border
          c.fill(new Path2D('M196 219Q220 193 243 217Q224 208 196 219M269 217Q296 192 316 219Q290 209 269 217M199 228Q217 210 240 228Q218 238 199 228M272 228Q295 210 312 228Q294 238 272 228M257 219L248 255L263 253L255 248ZM226 269Q256 279 286 269Q255 293 226 269'))
          for (const x of [221, 293]) {
            c.beginPath()
            c.arc(x, 224, 3, 0, 2 * PI)
            c.fillStyle = '#fff7ca'
            c.fill()
          }
        }
      }
      fill(c, field, 33, 381, 447, 85)
      c.fillStyle = crow ? border : '#ffda92'
      c.textAlign = 'center'
      c.font = 'bold 59px Georgia,serif'
      c.fillText(['THE CROW', 'THE PIKE', 'THE SUN'][pattern], 256, 442, 409)
      for (const x of [68, 443])
        for (const y of [71, 447]) {
          c.save()
          c.translate(x, y)
          for (let j = 0; j < 8; j++) {
            c.rotate(PI / 4)
            c.beginPath()
            c.ellipse(11, 0, 8, 3.5, 0, 0, 7)
            c.fill()
          }
          c.restore()
        }
      noise(c, n, 0.47)
    })
  }
  yield
  guild('crow', 0)
  yield
  guild('pike', 1)
  yield
  guild('sun', 2)
  function hanging(P, x, y, which) {
    const w = which === 'crow' ? 1.33 : 0.92,
      h = w * 1.09
    const v = w * 0.5 + (which === 'crow' ? 0.71 : 0.56)
    const end = v + w * 0.5 + 0.27
    box(P, x, y, end * 0.5, 0.124, 0.117, end, timber)
    rod(P(x, y + 0.74, 0.05), P(x, y, end - 0.26), 0.038, iron, 'flat')
    rod(P(x, y - 0.4, 0.06), P(x, y, 0.5), 0.042, iron, 'flat')
    rod(P(x, y - 0.122, end - 0.06), P(x, y + 0.158, end - 0.06), 0.103, gold, 'flat', 6, 0.028)
    // The board, its two irons and its painted faces hang from the beam
    // and swing about it. The plain parts are made first and marked as
    // unpainted. The faces follow with the painting's own coordinates.
    hung = which + ' sign ' + signs.length
    for (const d of [-1, 1])
      rod(P(x, y, v + w * 0.29 * d), P(x, y - 0.32, v + w * 0.29 * d), 0.023, iron, 'flat', 6)
    box(P, x, y - 0.212 - h * 0.5, v, 0.056, h * 0.923, w * 0.922, black)
    batches[hung].t.fill(bare)
    for (const d of [-1, 1]) {
      // One hand-painted face on each side. Depth is the gap between them.
      const q = (i, j) => P(x + d * 0.032, y - 0.212 - (1 - j) * h, v - d * w * (i - 0.5))
      face(which, 0xffffff, q(0, 0), q(1, 0), q(1, 1), q(0, 1), 1, [0, 0, 1, 0, 1, 1, 0, 1])
    }
    signs.push({ key: hung, which, hinge: P(x, y, v), along: sub(P(x, y, v + 1), P(x, y, v)), w, h })
    hung = null
  }
  function door(P, x, w, h, tint) {
    const n = Math.round(w / 0.158)
    if (register) {
      // The moving leaf has its own seed. Advance past the old backboard
      // and its planks (two texture offsets per face, one tint per plank).
      for (let i = 0; i < 12 + n * 13; i++) R()
    } else {
      // The Character Lab still uses a single, closed street backdrop.
      box(P, x, h * 0.5, 0.056, w + 0.24, h + 0.16, 0.105, black)
      for (let i = 0; i < n; i++)
        box(P, x + w * ((i + 0.5) / n - 0.5), h * 0.5, 0.137, w / n - 0.009, h, 0.07, tint, 'oak', R(0.91, 1.15))
    }
    for (const s of [-1, 1]) {
      box(P, x + s * (w * 0.5 + 0.06), h * 0.5, 0.035, 0.12, h + 0.18, 0.426, timber)
      const y = h * (0.5 + s * 0.33)
      if (!register) box(P, x - w * 0.18, y, 0.19, w * 0.66, 0.067, 0.033, iron, 'flat')
    }
    box(P, x, h + 0.093, 0.032, w + 0.38, 0.186, 0.438, timber)
    box(P, x, 0.016, 0.16, w + 0.44, 0.046, 0.59, 0x958571, 'stone')
    detail(() => {
      fillet(P, x, h + 0.349, 0.114, w + 0.133, 0.364, timber)
      fillet(P, x, h + 0.338, 0.124, w - 0.021, 0.272, 0xd8dacb, 'glass')
      for (const u of [-0.25, 0, 0.25]) fillet(P, x + w * u, h + 0.338, 0.136, 0.035, 0.274, black)
      box(P, x, h + 0.553, 0.13, w + 0.329, 0.086, 0.231, timber)
      fillet(P, x, h + 0.109, 0.253, w + 0.306, 0.029, 0xdaae65)
      if (register) {
        for (const s of [-1, 1]) {
          const u = x + s * (w / 2 + 0.059)
          fillet(P, u, h / 2, 0.249, 0.013, h - 0.34, 0xb57d47)
          for (const y of [0.13, h - 0.13]) sprig(P, u, y, 0.25, 0.024, 0.035, gold)
          box(P, u + s * 0.051, h * 0.5, -0.16, 0.058, h, 0.057, 0x875735)
        }
        return
      }
      for (const s of [-1, 1]) {
        const v = h * (0.5 + s * 0.33)
        sprig(P, x + 0.134 * w, v, 0.211, 0.096, 0.073, iron)
        for (const u of [-0.41, -0.249, -0.098, 0.038]) sprig(P, x + u * w, v, 0.214, 0.013, 0.012, gold)
      }
      const pt = (i) => P(x + w * 0.33 + 0.083 * cos(i * PI * 0.25), 0.93 + 0.083 * sin(i * PI * 0.25), 0.226)
      for (let j = 0; j < 8; j++) rod(pt(j), pt(j + 1), 0.013, iron, 'flat')
    })
    if (!register) rod(P(x + w * 0.33, 1, 0.17), P(x + w * 0.33, 1, 0.249), 0.061, gold, 'flat', 7)
  }

  function shopFront(P, w, d, h, brick, wash, beam, du, dw, dh) {
    const W = w / 2, a = -du - dw / 2, b = -du + dw / 2
    const x = w * 0.133, y = h * 0.561, span = w * 0.417
    const l = x - span / 2, r = x + span / 2
    const skin = brick ? 'brick' : 'plaster', col = brick ? 0xffffff : wash
    const [ru, rv] = repeat[skin]
    // All panels share the same course lines, including over the openings.
    function panel(i, j, low, high) {
      const u = (i + W) / ru, v = low / rv, U = (j + W) / ru, V = high / rv
      const c = 0.67 + 0.33 * low / h, C = 0.67 + 0.33 * high / h
      face(skin, col, P(i, low), P(j, low), P(j, high), P(i, high), [c, c, C, C], [u, v, U, v, U, V, u, V])
      face('plaster', 0xf4dbb1, P(j, low, -0.12), P(i, low, -0.12), P(i, high, -0.12), P(j, high, -0.12), [c, c, C, C])
    }
    panel(-W, a, 0, h)
    panel(a, b, dh, h)
    panel(b, l, 0, h)
    panel(l, r, 0, y - 0.685)
    panel(l, r, y + 0.685, h)
    panel(r, W, 0, h)
    for (const [i, j] of [[-W, a], [b, W]]) {
      box(P, (i + j) / 2, 0.235, 0, j - i, 0.47, 0.17, 0xae9581, 'stone')
      box(P, (i + j) / 2, 0.092, -0.139, j - i, 0.184, 0.07, beam)
    }
    for (const s of [-1, 1]) {
      box(P, s * (W - 0.06), h / 2, -d / 2, 0.12, h, d, col, skin)
      box(P, x + s * span / 2, y, -0.056, 0.116, 1.42, 0.265, beam)
      box(P, x, y + s * 0.685, -0.057, span + 0.25, 0.119, 0.32, beam)
    }
    box(P, 0, h / 2, -d + 0.06, w, h, 0.12, col, skin)
    box(P, x, y - 0.737, -0.214, span + 0.36, 0.058, 0.25, 0x976046)
    box(P, x, y + 1.37 * (P.glazing.rail - 0.5), -0.018, span, 0.067, 0.166, beam)
    const count = Math.max(2, Math.round(span / 0.5))
    for (let j = 1; j < count; j++)
      box(P, l + span * j / count, y, -0.027, 0.05, 1.37, 0.166, beam)
  }
  // Shutter leaves sit open on their pintles. They follow the reveal even
  // on the angled returns of the inn and the corner plot.
  function shutters(P, x, y, z, w, h, leaf, c) {
    for (const s of [-1, 1]) {
      const left = x + s * (w / 2 + 0.109)
      const u = left + s * leaf * 0.5
      box(P, u, y, z, leaf, h, 0.063, c)
      for (const t of [-1, 1]) {
        fillet(P, u + t * leaf * 0.163, y, z + 0.034, 0.01, h, black)
        const v = y + t * h * 0.327
        fillet(P, u, v, z + 0.042, leaf, 0.062, iron, 'flat')
        for (const i of [-1, 1]) sprig(P, u + i * leaf * 0.326, v, z + 0.043, 0.011, 0.013, 0xb89459)
      }
      rod(P(left, y - h * 0.23, z + 0.036), P(left + s * leaf, y + h * 0.23, z + 0.036), 0.041, c)
    }
  }
  function stall(P, x, w, h, col) {
    const front = 1.44
    // In the walk a boarded, climbable pentice sits above the stall.
    // Let the cloth fall from its lip so that the handhold stays clear.
    if (register) h = 2.793
    for (let i of [-1, 1]) {
      const X = x + i * w * 0.48
      rod(P(X, 0.01, front), P(X, h - 0.28, front), 0.056, 0xa57a51)
      rod(P(X, h - 0.34, front), P(X, h, 0.12), 0.042, timber)
    }
    const rim = register ? 1.802 : front + 0.13
    const hem = (u, k, t) => P(u, h - 0.313 - (0.177 + 0.039 * sin(k * PI / 2)) * t,
      rim + 0.028 + t * (0.031 + 0.029 * sin(k * PI / 2)))
    for (let i = 0; i < 36; i++) {
      const a = x + w * (i / 36 - 0.5), b = a + w / 36
      const c = (i >> 2) % 2 ? 0xffdfac : col
      const A = hem(a, i, 0), B = hem(b, i + 1, 0)
      face('canvas', c, A, B, P(b, h, 0.04), P(a, h, 0.04), [1, 1, 0.67, 0.67])
      for (const [t, v, color] of [[0, 0.68, c], [0.68, 0.811, 0xefb65f], [0.811, 1, c]])
        fabric(waresFrame, [hem(a, i, t), hem(b, i + 1, t), hem(b, i + 1, v), hem(a, i, v)], color,
          a, b, t * 0.202, v * 0.202, [0.8, 0.86, 1, 0.94], clothClock)
    }
    box(P, x, 0.407, 0.728, w * 0.87, 0.782, 0.749, timber)
    box(P, x, 0.82, 0.728, w * 0.91, 0.094, 0.894, 0xb6895c)
    detail(() => {
      for (const s of [-1, 1]) {
        const x0 = x + s * w * 0.414
        fillet(P, x0, 0.39, 1.11, 0.113, 0.766, 0x9f6d40)
        for (const k of [0, 0.67]) sprig(P, x0, 0.06 + k, 1.112, 0.013, 0.012, iron)
      }
      for (let j = 0; j < 5; j++) fillet(P, x, (j + 1) * 0.124, 1.104, w * 0.855, 0.012, black)
    })
    const base = P(0, 0, 0), out = P(0, 0, 1)
    waresFrame.local(...base, Math.atan2(out[0] - base[0], out[2] - base[2]), () => {
      const b = waresFrame
      const fruit = col === 0x3a7260
      // A striped apron over the lower boards. The small ripples at its
      // hem move independently of the skirting on the canopy.
      const u = (t, v) => [x + (t - 0.5) * w * 0.334, 0.866 - 0.532 * v, 1.184 + v * (0.03 + 0.028 * cos(t * 27))]
      for (let j = 0; j < 15; j++) {
        const l = j / 15, r = (j + 1) / 15
        for (const [t, v] of [[0, 0.14], [0.14, 0.18], [0.18, 0.51], [0.51, 0.81], [0.81, 0.88], [0.88, 1]]) {
          const dye = t === 0.14 || t === 0.81 ? 0xe1ac59 : j === 1 || j === 13 ? 0xe2cca2 : col
          fabric(b, [u(l, t), u(r, t), u(r, v), u(l, v)], dye, l, r, t * 0.16, v * 0.16, undefined, clothClock)
        }
      }
      quayWares(b, x, w, fruit, seed)
      b.box(x, h - 0.343, front, w * 0.99, 0.066, 0.085, timber, null, 'wood')
      balance(b, x + 0.252 * w, h - 0.345, front)
      for (const s of [-0.36, -0.264, -0.172])
        garland(b, x + w * s, h - 0.339, front, seed + Math.round(s * 270), clothClock)
      for (const s of [-1, 1]) {
        b.beam([x + s * w * 0.48, h - 0.726, front], [x + s * w * 0.397, h - 0.34, front], 0.053, 0.038, timber)
        for (let j = 0; j < 4; j++)
          b.cyl(x + s * w * 0.48, h - 0.511 + j * 0.027, front, 0.073, 0.073, 0.023, 0xc99851, 8)
      }
    })
    // Original trays consumed twelve wood offsets and thirty-six fruit
    // positions per tray. Keep the next building at its original address.
    for (let i = 0; i < 3 * (12 + 36); i++) R()
    solid(P, x, 0.65, w * 0.91, 1.16)
  }
  // Keep the lane's seeded addresses. Each former oak face used two
  // random grain offsets. The casks and cases now have their own stream.
  const loads = cargo ?? []
  function cask(P, x, z, r, h) {
    const [u, , v] = P(x, 0, z)
    loads.push({ kind: 'barrel', x: u, z: v, y: 0, r, h, fixed: !cargo })
    if (!cargo) {
      label(P(x, h * 0.5, z), r + 0.06, wares.cask, Math.max(0, h * 0.5 - r))
      solid(P, x, z, r * 1.8, r * 1.8)
    }
    for (let i = 0; i < 13 * (1 + 3 * 2); i++) R()
  }
  function crate(P, x, z, y, w = 0.88, stacked = false) {
    const [u, , v] = P(x, y, z)
    const fixed = !cargo || stacked || y > 0
    loads.push({ kind: 'crate', x: u, z: v, y, r: w / 2, h: w * 0.86, fixed })
    if (fixed && !y) solid(P, x, z, w, w)
    for (let i = 0; i < 15 * 6 * 2 + 10 + 2 * 4 * 2; i++) R()
  }
  const lime = [0xffe9c0, 0xfffbe6, 0xe8d4aa, 0xe4c59a, 0xe9cda6, 0xd6cab2, 0xffeacb, 0xf5ddac]
  const slate = [0xe1b898, 0xf6dccc, 0xf3e2da, 0xe1d5c1, 0xaaacb3, 0xfff1cf]
  function house(x, z, sx, sz, w, d, levels, opt = {}) {
    const architecture = { floors: [], along: true }
    const address = seed
    const { inn = false, quality = 2, shop, sign, brick = false } = opt
    const P = frame(x, z, sx, sz),
      hw = w / 2,
      eave = inn ? 3.35 : R(2.88, 3.34)
    const col = opt.lime || pick(lime),
      beam = frameOf(R(), 'water', col).colour
    // Houses without a sign, a shop or a brick front are the poorer ones.
    const poor = !inn && !sign && !brick ? 1 : 0
    P.glazing = glazing(address, inn || brick || !!sign, poor)
    const paint = opt.paint || pick([0x9d4228, 0x3f4a3a, 0x866734, 0x5e4435, 0x5a6248, 0x873d2b])
    const roof = pick(slate),
      jet = R(0.24, 0.53)
    const gableHeight = R(0.33, 0.51) * w,
      cap = R(-0.057, 0.057) * w
    const side = (s, v = 0) => {
      const [ix, , iz] = P(s * hw, 0, -d / 2 + v / 2)
      const Q = frame(ix, iz, s * sz, -s * sx)
      Q.glazing = P.glazing
      return Q
    }
    if (inn) {
      // Through doorway and windows open into the inn's occupied room.
      for (const s of [-1, 1]) {
        const a = (hw + 1.05) / 2
        box(P, a * s, eave * 0.5, 0, hw - 1.05, eave, 0.16, col, 'plaster')
        solid(P, a * s, 0, hw - 1.05, 0.17)
        box(P, s * 1.136, 1.32, 0.047, 0.17, 2.64, 0.256, beam)
        box(P, s * 1.143, 0.235, 0.038, 0.216, 0.47, 0.279, timber)
      }
      box(P, 0, 2.95, 0, 2.1, 0.8, 0.16, col, 'plaster')
      box(P, 0, 2.646, 0.074, 2.72, 0.19, 0.259, beam)
      box(P, 0, 0.024, 0, 2.14, 0.048, 0.41, 0x9e8a78, 'stone')
      const Q = side(1)
      for (let j = -1; j <= 1; j++) {
        const width = j === 0 ? 1.88 : 1
        box(Q, j * 4, eave * 0.5, 0, width, eave, 0.16, col, 'plaster')
      }
      for (const s of [-1, 1]) {
        const u = 2.22 * s
        box(Q, u, 0.56, 0, 2.56, 1.12, 0.16, col, 'plaster')
        box(Q, u, 2.965, 0, 2.56, 0.77, 0.16, col, 'plaster')
        windowFrame(Q, u, 1.85, 0.045, 2.56, 1.46, beam, 'glass', true)
        for (const v of [-1, 1]) box(Q, u + v * 1.368, eave * 0.5, 0.087, 0.15, eave, 0.179, beam)
      }
      box(P, -hw, eave * 0.5, -d / 2, 0.16, eave, d, col, 'plaster')
      box(P, 0, eave * 0.5, -d, w, eave, 0.16, col, 'plaster')
      for (const s of [-1, 1]) solid(P, hw * s, -d / 2, 0.178, d)
      solid(P, 0, -d, w, 0.17)
      detail(() => {
        // Chamfered jambs and a short run of carved spandrels on the Crow.
        for (const s of [-1, 1]) {
          fillet(P, 1.081 * s, 1.456, 0.178, 0.016, 2.004, 0xd6ad73)
          fillet(P, 0.953 * s, 2.659, 0.206, 0.677, 0.041, 0xc89347)
          for (const j of [-1, 1]) sprig(P, 1.139 * s, 2.656 + j * 0.047, 0.207, 0.017, 0.015, iron)
          for (let i = 0; i < 7; i++) {
            const a = i / 7,
              b = (i + 1) / 7
            const point = (v) => P(s * (1.062 - 0.434 * v), 2.392 + 0.18 * Math.sin(v * PI * 0.5), 0.167)
            face(
              'oak',
              beam,
              point(a),
              point(b),
              P(s * (1.062 - 0.434 * b), 2.576, 0.167),
              P(s * (1.062 - 0.434 * a), 2.576, 0.167),
            )
          }
          for (const j of [-1, 1]) {
            const X = 2.65 * s + j * 0.784
            rod(P(X, 0.534, 0.124), P(X - j * 0.411, 1.073, 0.129), 0.079, beam)
          }
        }
        box(P, 0, 2.782, 0.072, 2.871, 0.101, 0.298, 0x82492d)
        fillet(P, 0, 2.804, 0.224, 2.844, 0.025, 0xcb9a46)
        for (let i = -4; i <= 4; i++) {
          sprig(P, i * 0.135, 2.655, 0.209, 0.057, 0.068, 0xb36c36)
          sprig(P, i * 0.135, 2.655, 0.211, 0.029, 0.052, gold)
        }
        // Lower rail below the two river windows.
        box(Q, 0, 0.393, 0.076, 8.953, 0.192, 0.146, timber)
        for (const s of [-1, 1]) {
          const x = 2.22 * s
          for (let j = -2; j <= 2; j++) fillet(Q, x + j * 0.464, 0.771, 0.113, 0.122, 0.579, beam)
          for (let j = -1; j <= 1; j++) fillet(Q, x + j * 0.923, 2.849, 0.115, 0.116, 0.503, beam)
        }
      })
      hanging(P, 2.78, 3.724, 'crow')
      lantern(P, -1.517, 2.046, 0.508)
      lantern(P, 1.503, 2.046, 0.508)
      for (const s of [-1, 1]) {
        windowFrame(P, 2.67 * s, 1.748, 0.105, 1.72, 1.22, beam, 'light')
        for (const v of [-1, 1]) box(P, s * 2.64 + v * 0.966, 1.675, 0.101, 0.157, 3.35, 0.161, beam)
        box(P, s * 2.552, 0.276, 0.111, 2.667, 0.55, 0.184, 0xc0a78d, 'stone')
      }
      ivy(Q, 3.52, 3.33, 0.255, 13)
      ivy(P, 3.61, 3.29, 0.21, 7)
      cask(P, -3.27, 0.732, 0.455, 1.167)
      cask(P, -2.361, 0.692, 0.37, 0.89)
    } else {
      if (quality && !register) solid(P, 0, -d / 2, w, d)
      if (!quality || !register)
        box(P, 0, eave * 0.5, -d / 2, w, eave, d, brick ? 0xffffff : col, brick ? 'brick' : 'plaster')
      if (quality > 0) {
        const du = w * 0.295
        const doorWidth = Math.min(1.24, w * 0.229), doorHeight = 2.223
        if (register) {
          detail(() => shopFront(P, w, d, eave, brick, col, beam, du, doorWidth, doorHeight))
          const trade = sign ? 'inn' : !shop ? 'house' : shop === 0x3a7260 ? 'fruit' : 'grocer'
          const name = sign === 'sun' ? 'The Sun' : sign === 'pike' ? 'The Pike' :
            trade === 'fruit' ? 'Fruiterer’s shop' : shop ? 'Grocer’s shop' : 'Private house'
          register({
            previousId: opt.previousId,
            x, z, a: Math.atan2(sx, sz), width: w, depth: d, doorX: -du, doorWidth, doorHeight,
            architecture, stain: paint, trade, name, seed: address, windowX: w * (shop ? 0.154 : 0.133),
            leadwork: paneUV(P.glazing, w * 0.417, 1.37, Math.max(2, Math.round(w * 0.417 / 0.5))),
          })
        } else box(P, 0, 0.235, 0, w + 0.094, 0.47, 0.17, 0xae9581, 'stone')
        door(P, -du, doorWidth, doorHeight, paint)
        windowFrame(P, w * 0.133, eave * 0.561, 0.082, w * 0.417, 1.37, beam, R() < 0.44 ? 'light' : 'glass', false, shop ? 0 : poor * 0.3)
        if (!shop)
          detail(() => {
            shutters(P, w * 0.133, eave * 0.561, 0.144, w * 0.417, 1.362, Math.min(0.687, w * 0.086), paint)
            for (const s of [-1, 1]) {
              const X = w * 0.133 + s * w * 0.221
              box(P, X, 0.782, 0.095, 0.131, 0.699, 0.177, beam)
              rod(P(X, 0.437, 0.079), P(X - s * 0.611, 1.026, 0.085), 0.081, beam)
              fillet(P, X, 0.752, 0.187, 0.022, 0.523, 0xb68647)
            }
            fillet(P, w * 0.133, 0.488, 0.106, w * 0.55, 0.121, beam)
          })
        if (shop) stall(P, w * 0.154, w * 0.581, eave - 0.17, shop)
        if (sign) {
          hanging(P, -du - 0.42, eave + 0.34, sign)
          waresFrame.local(x, 0, z, Math.atan2(sx, sz), () =>
            aleWindow(waresFrame, w * 0.133, eave * 0.561 - 0.69, w * 0.417, 0.152, address))
        }
        if (quality === 2) {
          lantern(P, -du + 0.844, 2.03, 0.452)
          if (!shop) {
            if (R() < 0.55) cask(P, w * 0.29, 0.701, 0.378, 1.05)
            else crate(P, w * 0.28, 0.701, 0)
          }
          if (R() < 0.81) ivy(P, w * 0.41, eave, 0.201, 10)
        }
        if (opt.corner) {
          const Q = side(opt.corner)
          for (let k = -1; k <= 1; k++) {
            windowFrame(Q, k * d * 0.313, 1.721, 0.069, 1.883, 1.29, beam, R() < 0.33 ? 'light' : 'glass')
            box(Q, (k - 0.5) * d * 0.313, eave * 0.5, 0, 0.194, eave, 0.14, beam)
          }
          box(Q, 0, 0.263, 0, d, 0.526, 0.19, 0xb29f8b, 'stone')
          ivy(Q, -d * 0.4, eave, 0.158, 11)
        }
      }
    }
    // Upper storeys project by different amounts. Each post meets a joist.
    let y = 0,
      front = 0
    const bays = Math.max(2, Math.round(w / 2.45))
    const bw = w / bays
    for (let i = 0; i < levels; i++) {
      const h = i === 0 ? eave : R(2.34, 2.783)
      if (i > 0) {
        front += i === 1 ? jet : R(0.129, 0.287)
        architecture.floors.push({ y, h, z: front })
        if (register && quality && !inn) {
          // Leave the interior clear. The floor and its hatch belong to
          // the room, while the four exterior walls stay with the street.
          for (const side of [-1, 1]) {
            box(P, side * (hw - .04), y + h / 2, (front - d) / 2, .08, h, d + front, col, 'plaster')
            box(P, 0, y + h / 2, side > 0 ? front - .04 : .04 - d, w - .16, h, .08, col, 'plaster')
          }
        } else box(P, 0, y + h / 2, (front - d) / 2, w, h, d + front, col, 'plaster')
      }
      const f = front + 0.048
      box(P, 0, y + h - 0.067, f, w + 0.174, 0.171, 0.212, beam)
      if (quality > 0)
        for (const s of [-1, 1]) {
          box(P, s * hw, y + h - 0.067, (front - d) / 2, 0.167, 0.171, d + front + 0.168, beam)
          box(P, s * hw, y + h * 0.5, f, 0.168, h, 0.186, beam)
        }
      if (i > 0) {
        if (quality > 0) {
          box(P, 0, y + 0.073, front, w + 0.207, 0.158, 0.355, beam)
          if (quality === 2)
            detail(() => {
              const carved = inn || sign || brick
              fillet(P, 0, y + 0.123, front + 0.179, w + 0.198, 0.027, carved ? 0xd59952 : 0x895837)
              if (carved) {
                fillet(P, 0, y + 0.049, front + 0.179, w + 0.19, 0.086, paint)
                for (let j = 0; j < bays * 5; j++) {
                  const X = -hw + (j + 0.5) * bw * 0.2
                  sprig(P, X, y + 0.048, front + 0.182, 0.069, 0.043, 0xe8c478)
                  if (inn)
                    for (const dir of [-1, 1])
                      sprig(P, X + dir * 0.096, y + 0.048, front + 0.182, 0.038, 0.024, 0xc5803d)
                }
              }
              for (let j = 0; j < bays * 2; j++) {
                const X = -hw + (j + 0.5) * bw * 0.5
                if (i === 1) {
                  fillet(P, X, y - 0.184, front * 0.96 + 0.163, 0.09, 0.127, carved ? paint : 0x9f7041)
                  sprig(P, X, y - 0.184, front * 0.96 + 0.164, 0.039, 0.052, carved ? 0xf4c27c : timber)
                }
              }
            })
          for (let k = 1; k < bays; k++) box(P, -hw + k * bw, y + h * 0.5, f, 0.153, h, 0.167, beam)
        }
        for (let k = 0; k < bays; k++) {
          const u = -hw + (k + 0.5) * bw
          if (quality > 0) {
            const proj = quality > 1 && i === 1 && k === 0 ? (shop ? 0.29 : 0.409) : 0
            const W = bw * R(0.58, 0.76),
              H = h * R(0.46, 0.578),
              Y = y + h * 0.556
            if (proj) {
              box(P, u, Y, f + proj * 0.5, W + 0.09, H + 0.101, proj + 0.017, beam)
              detail(() => {
                const L = Y - H * 0.5,
                  T = Y + H * 0.5
                for (const s of [-1, 1]) {
                  const x = u + s * (W * 0.5 + 0.049)
                  const p = (dz, q) => P(x, q, f + dz)
                  face(
                    'glass',
                    0xd9dccf,
                    p(0.009, L + 0.04),
                    p(proj - 0.058, L + 0.04),
                    p(proj - 0.058, T - 0.038),
                    p(0.009, T - 0.038),
                    1, paneUV(P.glazing, proj - 0.067, H - 0.078, 1),
                  )
                  box(P, x, L + H * P.glazing.rail, f + proj * 0.5, 0.026, 0.055, proj, beam)
                }
                const a = W * 0.5 + 0.12
                face(
                  'flat',
                  0x6e7378,
                  P(u - a, T + 0.074, f + proj + 0.141),
                  P(u + a, T + 0.074, f + proj + 0.141),
                  P(u + a, T + 0.194, f - 0.054),
                  P(u - a, T + 0.194, f - 0.054),
                )
                box(P, u, L - 0.126, f + proj * 0.5, W + 0.184, 0.094, proj + 0.19, paint)
                fillet(P, u, L - 0.144, f + proj + 0.099, W + 0.183, 0.019, 0xd9bd89)
              })
            }
            const glass = R() < 0.193 ? 'light' : 'glass'
            windowFrame(P, u, Y, f + proj + 0.024, W, H, beam, glass, false, proj ? 0 : poor * 0.45, proj)
            if (quality === 2) {
              for (const a of [-1, 1]) {
                rod(P(u + a * bw * 0.42, y + 0.12, f), P(u + a * 0.32, y + 0.653, f), 0.062, beam)
                if (proj)
                  rod(
                    P(u + 0.55 * a, Y - H * 0.5 - 0.116, f + proj - 0.025),
                    P(u + 0.55 * a, Y - H * 0.5 - 0.396, f),
                    0.068,
                    timber,
                  )
              }
              if (k === 1 && R() < 0.58) ivy(P, u, Y - H * 0.5, f + 0.16, 7)
              if (k === 0 && W < bw * 0.68)
                for (const a of [-1, 1]) box(P, u + a * W * 0.637, Y, f + 0.085, 0.255, H, 0.087, paint)
            }
          } else {
            const a = bw * 0.278
            const bare = poor && Math.abs(u * 7.3 + y + x) % 1 < 0.35
            face(
              bare ? 'lattice' : 'glass',
              0xc4c8bd,
              P(u - a, y + 0.676, f),
              P(u + a, y + 0.676, f),
              P(u + a, y + h - 0.424, f),
              P(u - a, y + h - 0.424, f),
              1, bare ? undefined : paneUV(P.glazing, 2 * a, h - 1.1),
            )
          }
        }
        if (opt.corner) {
          const s = opt.corner,
            Q = side(s, front)
          for (let k = -1; k <= 1; k++) {
            const v = (d + front) * 0.332
            windowFrame(
              Q,
              k * v,
              y + h * 0.55,
              0.051,
              v * 0.53,
              h * 0.54,
              beam,
              R() < 0.21 ? 'light' : 'glass',
            )
            box(Q, (k - 0.5) * v, y + h / 2, 0.038, 0.149, h, 0.136, beam)
          }
        }
      } else if (quality === 2) {
        for (let k = 0; k < bays * 2; k++) {
          const u = -hw + (k + 0.5) * bw * 0.5
          box(P, u, h - 0.182, jet * 0.46, 0.134, 0.167, jet + 0.32, beam)
          rod(P(u, h - 0.579, 0.079), P(u, h - 0.219, jet + 0.048), 0.086, beam)
        }
      }
      y += h
    }
    const ridge = y + gableHeight
    Object.assign(architecture, { ridge, eave: y, front, offset: cap })
    for (const v of [front, -d]) {
      face('plaster', col, P(-hw, y, v), P(hw, y, v), P(cap + 0.013, ridge, v), P(cap - 0.013, ridge, v))
      if (v === front && quality > 0) {
        box(P, cap, y + gableHeight * 0.5, v + 0.071, 0.133, gableHeight, 0.142, beam)
        for (const s of [-1, 1]) {
          rod(P(cap, y + 0.27, v + 0.05), P(s * hw * 0.477, y + gableHeight * 0.457, v + 0.05), 0.094, beam)
          if (quality > 1)
            box(
              P,
              s * hw * 0.561 + cap * 0.43,
              y + gableHeight * 0.196,
              v + 0.032,
              0.13,
              gableHeight * 0.39,
              0.117,
              beam,
            )
        }
        if (gableHeight > 2.2) windowFrame(P, cap, y + gableHeight * 0.382, v + 0.119, 0.749, 0.837, beam)
      }
    }
    const a = front + 0.344,
      b = -d - 0.181
    for (const s of [-1, 1]) {
      const u = (hw + 0.263) * s,
        Y = y - 0.213
      face(
        'tile',
        roof,
        P(u, Y, a),
        P(u, Y, b),
        P(cap, ridge + 0.092, b),
        P(cap, ridge + 0.092, a),
        [0.76, 0.87, 1.23, 1.13],
      )
      rod(P(u, Y, a), P(cap, ridge + 0.114, a), 0.156, beam)
      rod(P(u, Y, a), P(u, Y, b), 0.114, timber)
    }
    if (quality === 2)
      detail(() => {
        for (const s of [-1, 1]) {
          const e = (hw + 0.264) * s
          rod(P(e, y - 0.221, a + 0.121), P(cap, ridge + 0.132, a + 0.121), 0.041, paint)
          if ((inn || brick) && gableHeight > 2.13) {
            // Carved edges beneath the bargeboard.
            const n = Math.ceil(hw / 0.33)
            for (let j = 1; j < n; j++) {
              const t = j / n
              const x = cap + (e - cap) * t
              const h = ridge + 0.103 - (gableHeight + 0.332) * t
              sprig(P, x, h - 0.142, a + 0.038, 0.145, 0.144, beam)
              sprig(P, x, h - 0.158, a + 0.043, 0.052, 0.063, 0xb4864b)
            }
          }
        }
        if (sign || inn) {
          rod(P(cap, ridge - 0.278, a + 0.081), P(cap, ridge + 0.633, a + 0.081), 0.101, beam)
          rod(
            P(cap, ridge + 0.429, a + 0.081),
            P(cap, ridge + 0.789, a + 0.081),
            0.134,
            0xd9a458,
            'flat',
            6,
            0.014,
          )
        }
      })
    rod(P(cap, ridge + 0.117, a), P(cap, ridge + 0.117, b), 0.143, roof, 'tile', 6)
    const cx = pick([-1, 1]) * w * 0.212,
      cz = -R(1.21, d * 0.81),
      Y = ridge + R(0.493, 1.784)
    architecture.chimney = [cx, Y, cz]
    box(P, cx, (y + Y) * 0.5, cz, 0.734, Y - y, 0.671, 0xe2c6b7, 'brick')
    box(P, cx, Y - 0.158, cz, 0.874, 0.123, 0.818, 0xb6876e)
    box(P, cx, Y + 0.046, cz, 0.96, 0.133, 0.921, 0xbb7b5a)
    box(P, cx, Y + 0.12, cz, 0.588, 0.016, 0.507, black, 'flat')
    if (quality > 0 && (inn || brick || sign)) {
      for (const s of [-1, 1]) {
        const q = cx + s * 0.225
        rod(P(q, Y + 0.082, cz), P(q, Y + 0.746, cz), 0.211, 0xffe6cf, 'brick', 8)
        rod(P(q, Y + 0.716, cz), P(q, Y + 0.797, cz), 0.233, 0xb76948, 'flat', 8)
        rod(P(q, Y + 0.797, cz), P(q, Y + 0.886, cz), 0.222, 0x995336, 'flat', 8)
        rod(P(q, Y + 0.886, cz), P(q, Y + 0.888, cz), 0.221, 0x955d4a, 'flat', 8, 0.149)
      }
    }
  }

  yield
  house(-4, 12, 1, 0, 8, 9, 3, { inn: true, lime: 0xfbd492 })
  yield
  house(-4.24, 19.49, 1, 0, 6.8, 8.33, 2, { brick: true, shop: 0x9d4333, paint: 0x4a5a44 })
  yield
  house(-3.88, 26.45, 1, 0, 6.94, 8.65, 3, { lime: 0xf3c39f, paint: 0x54402e, sign: 'sun' })
  yield
  house(-4.16, 33.31, 1, 0, 6.59, 9, 2, { lime: 0xfdf2cd })
  yield
  house(4.72, 10.13, -1, 0, 7.29, 8.52, 2, { lime: 0xffefd1, corner: -1, shop: 0xb23a22, paint: 0x7d3a27 })
  yield
  house(4.06, 17.37, -1, 0, 7.08, 8.9, 3, { lime: 0xf8d0a0, brick: true, sign: 'pike' })
  yield
  house(4.39, 24.04, -1, 0, 6.11, 8.45, 2, { lime: 0xe8c8a0, shop: 0x3a7260 })
  yield
  house(3.95, 30.61, -1, 0, 6.91, 9.2, 3, { paint: 0xb05a32 })
  yield
  house(4.25, 37.14, -1, 0, 6.02, 8.8, 2, { quality: 1 })
  // The old end stop now looks out on a side yard. Keep the street lab's
  // short version and skyline, and preserve the addresses on both quays.
  yield
  house(register ? 23 : -0.36, register ? 26 : 36.99, 0, -1, 8.97, 10, 2,
    { brick: true, lime: 0xffeac4, paint: 0x8a3526, sign: 'sun', previousId: 'bank.69003108.-36.3699' })
  for (const s of [-1, 1]) {
    if (register && s > 0) seed = 2437395554 // east row after the old backdrop
    let cursor = 13.33
    while (cursor < (register ? 36 : 99)) {
      const w = R(5.1, 8.22),
        q = cursor < 36
      house(s * (cursor + w * 0.5), R(6.52, 8.94), 0, -1, w, R(8, 10.32), pick([2, 2, 3]), {
        quality: q ? 1 : 0,
        brick: R() < 0.36,
        shop: q && cursor > 23 ? pick([0xa24226, 0xdaaa55, 0x476658]) : null,
        sign: q && cursor < 16 ? (s === 1 ? 'sun' : 'pike') : null,
      })
      cursor += w + 0.108
    }
    if (register) continue
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 7; i++)
        house(s * (7.37 + i * 8.76), 21 + j * 18 + R(1, 6), 0, -1, R(7, 8.3), 9, pick([2, 3, 4]), { quality: 0 })
    block(s === 1 ? 12.04 : -34, 10, s === 1 ? 34 : -12.04, 36)
  }
  if (!register) {
    block(-13.42, 8.27, -12.18, 16)
    block(-12.7, 16, -5, 35)
    block(5, 14, 12.8, 35)
    for (let i = -4; i <= 4; i++)
      house(i * 8.78, 52 + R(1, 7), 0, -1, R(7, 8.6), 10, pick([2, 3, 4]), { quality: 0 })
  }

  // Casks, stacked boxes, a few long planks and coils beside the water.
  yield
  for (const [x, z] of [
    [-5.89, 1.23],
    [8.68, 1.21],
    [-21.2, 1.3],
    [17.99, 1.2],
    [-32.6, 1.19],
  ]) {
    cask(W, x, z, 0.46, 1.155)
    cask(W, x + 0.83, z + 0.114, 0.363, 0.899)
    crate(W, x - 1.05, z + 0.165, 0, 0.99, true)
    crate(W, x - 1.095, z + 0.198, 0.833, 0.75)
    for (let k = 0; k < 6; k++)
      box(
        W,
        x + 0.57,
        0.051 + k * 0.091,
        z - 0.693 + R(-0.13, 0.104),
        2.66,
        0.09,
        0.36,
        0xc89761,
        'oak',
        R(0.78, 1.04),
      )
    solid(W, x + 0.57, z - 0.693, 2.64, 0.365)
  }
  yield
  cask(W, -11.74, 7.24, 0.42, 1.133)
  crate(W, -12.58, 7.37, 0, 0.73)
  crate(W, 6.15, 5.91, 0, 0.82)
  cask(W, 7.189, 5.76, 0.482, 1.03)
  cask(W, 6.408, 5.1, 0.32, 0.843)
  // The sag of each line and each hanging cloth is preserved as it moves.
  function wash(z, y, end, palette) {
    const curve = (t) => [-3.855 + t * 8.148, y - 0.785 * sin(t * PI), z + (end - z) * t]
    for (let i = 0; i < 14; i++) rod(curve(i / 14), curve((i + 1) / 14), 0.022, 0x59422a)
    let t = 0.081
    for (let i = 0; i < 5; i++) {
      const w = R(0.071, 0.139),
        h = R(0.695, 1.34),
        col = pick(palette)
      linen(waresFrame, curve, t, w, h, col, i % 2 ? 0xe0c89a : 0x87442f, i === 1 || i === 4, clothClock)
      t += w + R(0.019, 0.06)
    }
  }
  yield
  wash(17.68, 6.192, 19.48, [0xffffec, 0xffe3b4, 0xb23d21, 0xcedecc])
  yield
  wash(31.48, 5.659, 29.72, [0x913c27, 0xe3ccac, 0x46716b, 0xffedc7])
  // The wet ground is mixed in world space. Ripples and grit break up the cart tracks.
  const ground = new T.MeshPhongMaterial({
    map: stock.cobble.map,
    side: T.DoubleSide,
    shininess: 39,
    specular: 0x90765b,
  })
  const field = register && roadField()
  const groundGeo = field
    ? new T.PlaneGeometry(field.east-field.west, field.south, 300, 95)
    : new T.PlaneGeometry(226, 76, 90, 40)
  groundGeo.rotateX(-PI / 2).translate(field ? (field.east+field.west)/2 : 0, -0.005, field ? field.south/2 : 38)
  ground.onBeforeCompile = (shader) => {
    shader.uniforms.tracks = { value: field?.map || stock.noise }
    shader.uniforms.trackBounds = { value: new T.Vector4(...(field?.rect || [0, 0, 0, 0])) }
    // Where this ground stops and the country's begins: west, east, south.
    shader.uniforms.brink = { value: new T.Vector3(field?.west ?? -1e4, field?.east ?? 1e4, field?.south ?? 1e4) }
    shader.uniforms.wash = { value: stock.noise }
    shader.uniforms.relief = { value: stock.relief }
    shader.uniforms.wet = wet
    shader.uniforms.glow = glow
    shader.uniforms.silt = { value: stock.earth.map }
    shader.vertexShader =
      'varying vec3 localGround;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nlocalGround=position;')
    shader.fragmentShader =
      'uniform sampler2D wash,silt,relief,tracks;uniform vec4 trackBounds;uniform vec3 brink;uniform mat3 normalMatrix;uniform float wet,glow;varying vec3 localGround;\n' +
      muck +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      vec2 p=localGround.xz;
      vec3 blot=texture2D(wash,p*.087).rgb;
      vec3 grain=texture2D(wash,p*.57).rgb;
      float mud=.54+blot.r*.47+grain.g*.19;
      float wobble=.066*sin(.87*p.y)+.22*cos(p.y*.45)+.33;
      float x=abs(p.x+wobble);
      float gardens=0.;
      float carts=1.;
      if(trackBounds.z>0.){
        vec2 offset=.16*(grain.xy-.5)+.37*(blot.xy-.5);
        vec2 at=(p+offset-trackBounds.xy)/trackBounds.zw;
        vec2 marks=texture2D(tracks,at).rg;
        x=any(greaterThan(abs(at-.5),vec2(.5))) ? 8. : marks.r*7.969;
        carts=marks.g;
        gardens=smoothstep(68.,86.,p.y)*(1.-smoothstep(62.,93.,p.x));
        gardens=max(gardens,smoothstep(13.,41.,p.y)*(1.-smoothstep(-36.,-10.,p.x)));
        gardens=max(gardens,.83*smoothstep(28.,49.,p.y)*(1.-smoothstep(5.,17.,abs(p.x-32.))));
        gardens=max(gardens,1.-smoothstep(4.,7.,max(abs(p.x-65.),abs(p.y-38.)*.42)));
        float fields=max(smoothstep(114.,142.,p.y),smoothstep(187.,214.,p.x));
        fields=max(fields,1.-smoothstep(-94.,-80.,p.x));
        gardens=max(gardens,fields*smoothstep(.68,3.3,x+1.2*(1.-carts)));
        gardens*=smoothstep(1.18,3.41,x+1.3*(blot.g-.5));
      }
      // The waterside is paved for the carts. Up the lanes the stones give
      // out, and by the playhouses it is a country road of gravel and mire.
      float poor=.34+.62*smoothstep(12.,44.,p.y+9.*(blot.g-.5));
      float track=abs(x-.8)+.14*(mud-.72);
      float lane=smoothstep(3.2,8.1,p.y)*carts;
      float rut=(1.-smoothstep(.014,.149,track))*lane;
      float edge=max(x-3.,0.)*lane;
      float ao=1.-smoothstep(.1,2.1,edge)*.23;
      float wear=clamp((mud-.56)*2.4+.33*rut+.18*lane*(1.-smoothstep(.2,1.77,x)),.0,1.);
      vec2 st=p*vec2(.65,.61)+.003*blot.xy+.01*sin(p.yx*.87)+.026*sin(p*.517);
      vec3 stones=texture2D(map,st).rgb;
      vec3 earth=texture2D(silt,p*.42).rgb*vec3(.42,.31,.24)*(.76+.5*grain.g);
      vec3 crown=texture2D(relief,st).rgb;
      // The kennel runs down the middle of the lane between the wheel ruts.
      // Dirt gathers in it, at the feet of the walls and along the quay
      // where carts stand to load.
      float kennel=(1.-smoothstep(.13,.32,x))*lane;
      float foot=smoothstep(2.7,3.9,x)*lane;
      float quay=(1.-smoothstep(.5,4.,p.y))*(1.-lane);
      float mire;
      vec3 setts=muck(p,stones*(.83+.17*crown.b),crown.b,.9*foot+.7*kennel+.35*quay+.15*rut,wash,mire);
      vec3 way=gravel(p,earth*mix(vec3(1.),vec3(1.02,1.13,1.13),poor),wash);
      float lost=max(wear*.5,sunken(p,crown.b,poor*(1.+.3*rut),wash));
      wear=max(wear*.6,lost);
      vec3 soil=mix(setts,way,lost)*(1.-.38*kennel);
      float tufts=smoothstep(.33,.71,.53*blot.r+.31*grain.r+.16*mire);
      vec3 moss=mix(vec3(.68,.97,.56),vec3(.38,.7,.33),tufts);
      soil=mix(soil,earth,1.-carts);
      soil=mix(soil,earth*moss*(.65+.55*grain.b),gardens);
      // The last of it takes the colour of the fields outside (country/ground.js).
      float rim=min(min(p.x-brink.x,brink.y-p.x),brink.z-p.y)+7.*(blot.r-.5);
      float outer=gardens*(1.-smoothstep(5.,26.,rim));
      soil=mix(soil,mix(vec3(.142,.142,.03),vec3(.086,.108,.018),smoothstep(.3,.7,blot.b))*(.82+.4*grain.g),outer);
      // Water settles in the ruts and the joints between the raised stones.
      float hollow=texture2D(wash,p*vec2(.351,.223)+.28*blot.xy).r;
      float basin=.61*hollow+.29*blot.b+.1*grain.g+.105*rut+.038*(1.-crown.b)+.05*mire+.12*kennel;
      float puddle=smoothstep(.634-.13*wet,.683-.105*wet,basin)*(.28+.72*wet);
      // Water runs in the kennel in rain.
      float film=clamp(.21*wet+.053*rut+.86*puddle+kennel*.45*wet*smoothstep(.45,.6,hollow+.2*mire),0.,1.);
      // Turf drinks it: there are few puddles in the gardens and fields.
      film*=(1.-.86*gardens)*(1.-outer);
      puddle*=1.-.7*gardens;
      diffuseColor.rgb*=soil*ao*(1.-rut*.37)*(.72+blot.g*.55)*(1.-.27*wet-.13*puddle);
    `,
      ).replace(
        '#include <normal_fragment_maps>',
        `
        vec2 slope=(crown.rg*2.-1.)*(1.-max(wear*.82,gardens))*(1.-.91*puddle);
        slope+=(grain.rg-.5)*(.095+.1*wear)*(1.-puddle);
        slope.x-=sign(p.x+.33)*.3*kennel*(1.-puddle);
        normal=normalize(normal+normalMatrix*vec3(slope.x,0.,slope.y));`,
      ).replace(
        '#include <specularmap_fragment>',
        '#include <specularmap_fragment>\nspecularStrength=.022*(1.-outer)+.74*film;',
      ).replace(
        '#include <opaque_fragment>',
        `
        float edgeLight=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
        vec3 sky=mix(vec3(.062,.081,.117),vec3(.27,.365,.49),ao)*(1.-.85*glow);
        outgoingLight=mix(outgoingLight,sky,film*(.096+.51*edgeLight*edgeLight));
        #include <opaque_fragment>
        gl_FragColor.a=1.-film;`,
      )
  }
  const pavement = new T.Mesh(groundGeo, ground)
  pavement.name = 'Quay and lane'
  pavement.receiveShadow = true
  scene.add(pavement)
  // A little straw, fallen autumn foliage, shells and grit collect by the walls.
  yield
  for (let i = 0; i < 2661; i++) {
    let x = R(-34, 34),
      z = R(0.14, 6.27)
    if (i < 1600) {
      x = pick([-1, 1]) * (3.98 - R() ** 1.9 * 3.98)
      z = R(5.72, 34.5)
    }
    const a = R(0.021, 0.089),
      b = a * R(0.19, 0.66),
      t = R(0, 6.283)
    const p = (u, v, h) => [x + u * cos(t) - v * sin(t), h, z + v * cos(t) + u * sin(t)]
    const c = pick([0xe7b759, 0x96371f, 0xcf8839, 0x6a5541, 0xbb9753, 0xb9a481, 0x955128, 0x6b4529])
    // The vertices of a leaf share a pivot. Light gusts lift one edge
    // first, then send it tumbling down the ruts.
    const pivot = [x, z, x, z, x, z, x, z]
    if (a > 0.048 && i % 3 === 0) {
      const stem = p(-a, 0, 0.011), tip = p(a, 0, 0.018), ridge = p(0, 0, 0.023)
      for (const side of [-1, 1]) {
        const lobe = p(-a * 0.34, b * side, 0.011)
        const corner = p(a * 0.44, b * side * 0.77, 0.009)
        face('scatter', c, stem, lobe, corner, ridge, [0.57, 1.16, 0.82, 1.04], pivot)
        face('scatter', c, ridge, corner, tip, tip, [1.12, 0.81, 0.93, 0.93], pivot)
      }
      continue
    }
    face(
      'scatter',
      c,
      p(-a, 0, 0.008),
      p(0, b, 0.018),
      p(a, 0, 0.011),
      p(0, -b, 0.013),
      [0.8, 1.24, 0.92, 0.58], pivot,
    )
  }
  waresFrame.complete()
  if (!cargo) placeCargo(scene, loads)
  yield
  for (const [key, B] of Object.entries(batches)) {
    const geo = new T.BufferGeometry()
    for (const [src, name, n] of [
      ['p', 'position', 3],
      ['c', 'color', 3],
      ['n', 'normal', 3],
      ['t', 'uv', 2],
    ]) {
      geo.setAttribute(name, new T.Float32BufferAttribute(B[src], n))
    }
    geo.setIndex(B.i)
    const sign = signs.find((s) => s.key === key)
    const icon = !!sign
    const config = { vertexColors: true, side: T.DoubleSide, map: textures[sign ? sign.which : key] || null }
    if (icon) config.alphaTest = 0.46
    const mat =
      shared[key] ||
      (key === 'glow'
        ? lanternGlass(config)
        : new T.MeshLambertMaterial(config))
    if (icon) {
      mat.emissiveMap = mat.map
      mat.emissive.setScalar(0.32)
      unpainted(mat)
    }
    if (key === 'pane') {
      mat.transparent = true
      mat.opacity = 0.153
      mat.depthWrite = false
    }
    pack(geo, mat)
    const mesh = new T.Mesh(geo, mat)
    mesh.name = 'Bankside ' + key
    mesh.castShadow = !['pane', 'scatter', 'glow'].includes(key)
    mesh.receiveShadow = true
    scene.add(mesh)
    if (sign) {
      // Turn the whole mesh about the beam it hangs from.
      const title = { crow: 'The Crow', pike: 'The Pike', sun: 'The Sun' }[sign.which]
      const hinge = new T.Vector3(...sign.hinge),
        axis = new T.Vector3(...sign.along).normalize(),
        seed = (hinge.x * 0.371 + hinge.z * 0.173 + 100) % 1
      const there = new T.Matrix4().makeTranslation(hinge.x, hinge.y, hinge.z),
        back = new T.Matrix4().makeTranslation(-hinge.x, -hinge.y, -hinge.z),
        turn = new T.Matrix4()
      mesh.name = 'Sign · ' + title
      label([hinge.x, hinge.y - 0.212 - sign.h / 2, hinge.z], Math.max(sign.w, sign.h) * 0.52, signFor(title))
      mesh.userData.sign = { name: title, hinge: sign.hinge, width: sign.w, height: sign.h, drop: 0.212 + sign.h / 2 }
      mesh.matrixAutoUpdate = false
      // The whole board casts a shadow, whatever is painted on it.
      mesh.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking })
      const pivot = new T.Vector3(), direction = new T.Vector3()
      mesh.onBeforeShadow = mesh.onBeforeRender = () => {
        pivot.copy(hinge).applyMatrix4(mesh.parent.matrixWorld)
        direction.copy(axis).transformDirection(mesh.parent.matrixWorld)
        const angle = sway(wind.value, seed, pivot, direction)
        mesh.matrix.copy(there).multiply(turn.makeRotationAxis(axis, angle)).multiply(back)
        mesh.matrixWorld.multiplyMatrices(mesh.parent.matrixWorld, mesh.matrix)
      }
    }
  }
  const yards = register && (yield* southwark(scene, block, register, loads, fronts))
  return (t, dt, x, z) => {
    clothClock.value = t
    yards?.(t, x, z)
  }
}
