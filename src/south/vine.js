// Original painted cloth for the private room. The same vine runs above
// the doors and round the border of the hanging. Its fox cannot reach
// the grapes. The device and the name of the room are conjectural.
import * as T from 'three'
import { atelier } from '../houses/textiles.js'
import { rng } from '../motion.js'

const ink = '#372521',
  brass = '#ebaf51',
  chalk = '#ffe1a1',
  ivy = '#29554a'
const { sin, cos, PI } = Math
function* painting(wide) {
  const w = wide ? 630 : 810,
    h = wide ? 116 : 510
  const { c, line, path, oval, at, finish } = atelier(w, h, 1.5)
  const r = rng(1511)
  function leaf(x, y, turn, scale) {
    at(x, y, turn, scale, () => {
      path(
        'M0 0 Q-18 7 -27 -21 L-13 -17 L-20 -40 L-5 -34 L0 -55 L10 -31 L22 -40 L17 -20 L28 -23 Q19 4 0 0',
        '#89a45e',
        ink,
        2,
      )
      path('M0 0 L0 -55 L10 -31 L22 -40 L17 -20 L28 -23 Q19 4 0 0', '#587144', ink)
      line('M0 3 L0 -43 M0 -8 L-18 -17 M0 -18 L-13 -31 M0 -8 L17 -18 M0 -16 L14 -29', chalk, 1.4)
    })
  }
  function bunch(x, y, scale) {
    at(x, y, -0.19, scale, () => {
      line('M-3 27 Q-9 4 0 -6 M-3 23 C31 -3 30 22 20 18 Q15 16 19 9', brass, 4)
      for (let row = 0; row < 5; row++)
        for (let i = 0; i < 5 - row; i++) {
          const dx = (i - 2 + row / 2) * 14,
            dy = 19 + row * 13 + r() * 3
          oval(dx, dy, 9, 9, row % 2 ? '#733947' : '#9f4d54', ink, 2)
          oval(dx - 2, dy - 4, 3, 2, '#efad85')
        }
    })
  }
  function border() {
    c.fillStyle = ivy
    c.fillRect(0, 0, w, 116)
    for (const y of [4, 11, 105, 112]) line('M0 ' + y + ' h' + w, brass, y % 2 ? 1 : 4)
    const n = wide ? 3 : 4
    for (let i = 0; i < n; i++)
      at((i * w) / n, 0, 0, w / n / 210, () => {
        const stem = 'M0 56 C26 6 80 16 105 56 S184 109 210 56'
        line(stem, ink, 11)
        line(stem, brass, 7)
        line('M104 56 C159 -4 181 37 151 42 Q135 42 146 29 M4 56 C25 98 46 61 24 67', brass, 3)
        leaf(73, 37, -0.92, 0.73)
        leaf(121, 73, 3.92, 0.78)
        leaf(172, 80, 0.48, 0.92)
        bunch(65, 26, 0.84)
      })
  }
  if (wide) border()
  else {
    c.fillStyle = '#d6b376'
    c.fillRect(0, 0, w, h)
    path('M20 245 Q94 160 245 221 Q357 259 479 196 Q677 141 797 206 V468 H20Z', '#829484', ink)
    path('M22 244 Q170 179 322 296 Q400 367 610 210 Q738 153 800 257 V476 H22Z', '#5b765c', ink)
    for (const [x, y, s] of [
      [192, 218, 0.72],
      [650, 218, 0.9],
      [554, 246, 0.56],
    ])
      at(x, y, 0, s, () => {
        path('M-35 15 V-32 L-12 -60 H26 L39 -33 V15Z', chalk, ink, 2)
        path('M-37 -31 L-12 -66 H29 L45 -31Z', '#a3482c', ink, 2)
        path('M-21 19 V-80 H6 V18 M-26 -80 L-8 -132 L12 -80 Z', chalk, ink, 2)
        for (const v of [-16, -6]) line('M' + v + ' -66v22', ink, 4)
        line('M23 9v-20 M29 9v-20', ink, 3)
      })
    path('M0 284 Q97 238 212 286 T502 303 T810 262 V510 H0Z', ivy, ink, 4)
    for (let i = 0; i < 490; i++)
      at(r() * w, 331 + r() * 146, r() * 0.66 - 0.33, r() + 0.3, () =>
        line('M0 2 l-6 -7 L0 1 L2 -8 L2 0 L9 -5', i % 3 ? '#728252' : '#d7af5e', 1),
      )
    for (const s of [1, -1]) {
      c.save()
      if (s < 0) {
        c.translate(w, 0)
        c.scale(-1, 1)
      }
      const trunk = 'M95 414 C171 350 93 244 137 125 Q158 67 248 79 Q369 89 408 56'
      line(trunk, ink, 34)
      line(trunk, '#ae6534', 27)
      line(trunk, brass, 6)
      line('M130 251 Q96 217 75 136 M136 204 Q207 174 226 130', ink, 11)
      for (const [x, y, a, k] of [
        [127, 182, -0.89, 1.4],
        [125, 139, 0.81, 1.3],
        [207, 78, 3.91, 1.38],
        [253, 78, 2.91, 1.15],
        [330, 80, 2.48, 1.4],
        [172, 301, -1.1, 0.93],
        [135, 364, 0.7, 1.45],
        [93, 387, -0.7, 1.34],
        [218, 153, 1.7, 1],
      ])
        leaf(x, y, a, k)
      bunch(176, 91, 1.27)
      bunch(302, 84, 0.88)
      c.restore()
    }
    bunch(403, 67, 1.44)
    // A red fox springing up on two hind feet.
    path('M332 354 Q174 318 154 403 Q189 388 242 414 Q302 433 340 390Z', '#ac4928', ink, 5)
    path('M158 400 Q177 357 228 356 L219 369 L242 392 L216 389 L237 411 Q189 386 158 400', chalk, ink, 2)
    path(
      'M322 345 Q357 326 375 287 L352 227 L378 231 L404 183 L419 214 L450 242 L414 297 L460 311 L497 271 L509 282 L478 338 L422 342 Q397 375 348 391 L397 436 L415 437 L418 451 L372 451 L309 403 Q292 369 322 345Z',
      '#bd542d',
      ink,
      5,
    )
    path('M411 213 L451 241 L413 295 Q392 343 352 361 Q373 314 384 273 L424 244Z', chalk, ink, 2)
    path('M390 301 L473 260 L475 228 L488 222 L492 273 L391 328', '#c56133', ink, 4)
    path('M333 361 Q355 385 329 407 L275 433 L305 443 L304 451 L248 450 L244 434 L287 393', '#ae4627', ink, 5)
    oval(403, 186, 8, 6, ink)
    oval(396, 234, 6, 8, ink)
    oval(395, 231, 2, 2, chalk)
    line(
      'M369 242 L377 254 M415 210 Q404 225 423 234 M384 257 l-23 7 M384 252 L355 255 M383 261 L365 271',
      ink,
      3,
    )
    for (let i = 0; i < 27; i++)
      line('M' + (309 + r() * 40) + ' ' + (362 + 34 * r()) + 'l-9 6', '#682f21', 1.3)
    for (const y of [0, 462])
      at(0, y, 0, 1, () => {
        c.scale(1, 0.415)
        border()
      })
    for (const x of [4, 10, 26, 784, 800, 806]) line('M' + x + ' 0v510', x % 10 ? brass : ink, 5)
  }
  for (let i = 0; i < 14000; i++) {
    if (i % 3500 === 0) yield
    c.fillStyle = i % 2 ? '#45170421' : '#fff3b42b'
    c.fillRect(w * r(), h * r(), 0.21 + r(), 0.3 + 2 * r())
  }
  const map = finish()
  if (wide) map.wrapS = T.RepeatWrapping
  return new T.MeshStandardMaterial({ map, vertexColors: true, side: T.DoubleSide, roughness: 0.94 })
}

export function* vineMaterials(b) {
  b.material('fox', yield* painting(false))
  yield
  b.material('vine', yield* painting(true))
}

export function paintedCloth({ b, box }, x, z, a, w, h) {
  b.local(x, 0, z, a, () => {
    box(0, 2.49, 0, w + 0.16, 0.046, 0.057, 0x492119)
    const n = 64
    const edge = (i, t) => {
      const u = i / n
      const fold = 0.032 * sin(43 * u) + 0.023 * sin(81 * u + 1) + 0.009 * sin(124 * u)
      return [(u - 0.5) * w, 2.461 - h * (1 - t) - 0.021 * (1 - cos(u * PI * 12)), 0.085 + fold * (1.4 - t)]
    }
    for (let i = 0; i < n; i++) {
      const c = 0.91 + 0.12 * cos(i * 1.3)
      b.face(
        edge(i, 0),
        edge(i + 1, 0),
        edge(i + 1, 1),
        edge(i, 1),
        0xfff2df,
        'fox',
        [1 / n, 1],
        [0.7 * c, 0.7 * c, 1, c],
      )
      const uv = b.bins.get('fox').uv
      for (let k = uv.length - 8; k < uv.length; k += 2) uv[k] += i / n
    }
    for (let i = 0; i <= 12; i++) b.cyl(w * (i / 12 - 0.5), 2.47, 0.044, 0.022, 0.022, 0.087, 0xc1984d, 8)
  })
}
