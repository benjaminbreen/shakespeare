// Hentzner saw figures and emblems in a gallery at Windsor in 1598.
// The subjects, colour, framing and placement here are inventions.
import * as T from 'three'
import { texture } from '../places/craft.js'
import { rng } from '../motion.js'
const { cos, sin, PI } = Math
const sides = [-1, 1]
const gilding = 0xd9a04e,
  black = 0x362016

function paint(g) {
  const dot = (x, y, rx, ry, c, a = 0) => {
    g.fillStyle = c
    g.beginPath()
    g.ellipse(x, y, rx, ry, a, 0, 2 * PI)
    g.fill()
  }
  function path(d, c, line, w = 2) {
    const p = new Path2D(d)
    if (c) {
      g.fillStyle = c
      g.fill(p)
    }
    if (line) {
      g.strokeStyle = line
      g.lineWidth = w
      g.stroke(p)
    }
  }
  function rose(x, y, r, outer, inner) {
    g.save()
    g.translate(x, y)
    g.scale(r / 50, r / 50)
    for (let i = 0; i < 5; i++) {
      g.rotate(PI * 0.4)
      path('M0 -20 Q-45 -27 -29 -57 L0 -70 L29 -57 Q45 -27 0 -20', '#406144', '#b89a4b', 3)
      dot(0, -29, 25, 23, outer)
      dot(0, -19, 14, 15, inner)
    }
    dot(0, 0, 14, 14, '#d39335')
    g.restore()
  }
  function vine(n = 9) {
    for (let j = 0; j < n; j++) {
      const x = j * 62
      path('M' + x + ' 1 q31 -28 62 0', '#0000', '#ccb275', 3)
      dot(x + 16, -6, 16, 5, '#60936a', -0.74)
      dot(x + 47, -7, 19, 5, '#90a353', 0.59)
      rose(x + 29, 3, 10, j % 2 ? '#ba502a' : '#f0d791', '#fdd780')
    }
  }
  return { dot, path, rose, vine }
}

function landscape(kind) {
  const r = rng(447 + kind)
  const map = texture(512, 672, (g, w, h) => {
    const { dot, path, rose, vine } = paint(g)
    g.fillStyle = '#122934'
    g.fillRect(0, 0, w, h)
    const gold = '#e4c77b',
      inky = '#1e231d'
    const colours = ['#315553', '#263952', '#553430']
    const sky = g.createLinearGradient(0, 32, 0, h * 0.71)
    sky.addColorStop(0, colours[kind])
    sky.addColorStop(0.59, '#96a58d')
    sky.addColorStop(1, '#f9d98b')
    g.save()
    g.beginPath()
    g.roundRect(46, 40, 420, 585, [207, 207, 4, 4])
    g.clip()
    g.fillStyle = sky
    g.fillRect(0, 0, w, h)
    for (let j = 0; j < 55; j++) {
      const x = r() * 500,
        y = 198 * r() + 70
      dot(x, y, 16 + r() * 78, 1 + r() * 7, '#ffecb225')
    }
    for (let i = 1; i <= 3; i++) {
      g.beginPath()
      g.moveTo(0, 690)
      for (let x = 0; x < 531; x += 13)
        g.lineTo(x, 300 + sin(i + x * 0.039) * 8 + i * 29 - sin(x * 0.018 + i) * 29 - r() * 9)
      g.lineTo(538, 702)
      g.fillStyle = ['', '#517674', '#374e47', '#35412c'][i]
      g.fill()
    }
    for (let i = 0; i < 13; i++) {
      const x = 305 + r() * 182,
        y = 279 + r() * 43,
        d = 6 + r() * 16
      g.fillStyle = '#ccb47e'
      g.fillRect(x, y, d, 42)
      path(
        'M' +
          x +
          ' ' +
          y +
          ' l' +
          d * 0.5 +
          ' -' +
          (14 + r() * 31) +
          ' l' +
          d * 0.5 +
          ' ' +
          (15 + r() * 22) +
          ' Z',
        '#79543f',
      )
      g.fillStyle = inky
      g.fillRect(x + 3, y + 6, 3, 7)
    }
    path('M79 291 C104 217 87 127 171 91 L201 68 L129 92 L57 175 L33 65 L17 17 V547 L71 514 Z', '#553622')
    for (let i = 0; i < 162; i++) {
      const x = r() ** 1.5 * 139,
        y = r() * 331
      dot(x, y, 7 + r() * 33, r() * 24, ['#293b29', '#35442b', '#6c743e', '#505929'][i % 4])
      dot(x - 3, y - 7, 8, 2, '#ad955355', -0.62)
    }
    if (kind === 0) {
      // A hart at the water, its antlers cut against the gold of the sky.
      path('M-2 444 Q177 408 264 430 T537 440 V586 H-2Z', '#40625b')
      for (let j = 0; j < 126; j++)
        dot(501 * r(), 430 + r() * 99, r() * 38, 1.19, j % 2 ? '#eac17a67' : '#283c3682')
      path(
        'M109 419 Q164 393 197 402 L196 466 L169 480 Q195 432 159 449 L124 475 L103 476 L135 429Z',
        '#c9975e',
        inky,
      )
      path(
        'M104 422 Q91 341 196 347 Q290 325 315 382 L342 426 L327 475 L300 477 L315 428 L271 398 L305 468 L287 466 L247 397 Q202 424 149 398 L118 448 L89 463 L88 451 L109 421Z',
        '#c9975e',
        inky,
      )
      path('M118 409 Q176 354 259 382 L315 419 L288 375 Q185 343 112 377Z', '#edce94')
      path(
        'M243 364 C301 337 317 288 324 242 L286 225 L334 233 L406 257 L374 279 L351 277 Q327 300 329 378 L301 390Z',
        '#c99657',
        inky,
      )
      path('M297 349 Q342 250 386 272 L351 276 L326 374 L310 397Z', '#efcf9a')
      dot(355, 249, 6, 4, inky)
      dot(396, 258, 8, 5, inky)
      for (const x of [303, 353]) {
        g.save()
        g.translate(x, 247)
        path(
          'M21 0 Q-47 -72 -25 -128 M-16 -54 L-56 -89 L-67 -121 M-27 -99 L-46 -132 M-28 -72 L12 -118',
          null,
          '#f2dc9d',
          6,
        )
        g.restore()
      }
      for (let i = 0; i < 35; i++) dot(131 + r() * 132, 357 + r() * 25, 2 + r() * 2, 2, '#fce7b6')
    } else if (kind === 1) {
      // The pelican feeding her young.
      for (const s of sides) {
        g.save()
        g.translate(256, 312)
        g.scale(s, 1)
        for (let j = 0; j < 11; j++) {
          const x = 35 + j * 15,
            y = -190 + j * 10
          path(
            'M21 72 Q' + x + ' -110 ' + x + ' ' + y + ' Q' + (x + 87) + ' -18 34 91Z',
            j % 2 ? '#e5c182' : '#f6dda3',
            '#80603d',
            3,
          )
        }
        g.restore()
      }
      path(
        'M248 372 C188 351 153 253 224 191 C305 160 331 245 279 244 Q286 174 242 222 C181 304 359 303 314 378Z',
        '#ffecbd',
        '#882b17',
        4,
      )
      path('M280 239 L254 328 L299 243Z', '#cb6a30', inky)
      dot(295, 222, 5, 4, inky)
      for (const x of [207, 250, 294]) {
        dot(x, 395, 21, 32, '#efd491')
        path('M' + x + ' 378 l-13 -29 l25 18Z', '#c97437', inky)
      }
      for (let j = 0; j < 24; j++)
        dot(
          256,
          423 + r() * 27,
          139 - r() * 16,
          3 + r() * 8,
          j % 2 ? '#5a412c' : '#ad7738',
          r() * 0.31 - 0.155,
        )
      for (const y of [333, 351]) dot(259, y, 4, 8, '#bb3423')
    } else {
      // A ship with a high stern and three masts.
      path('M0 414 Q84 390 200 409 T530 400 V590 H0Z', '#2a5059')
      for (let j = 0; j < 164; j++)
        dot(501 * r(), 406 + r() * 104, r() * 36, 1.4, j % 2 ? '#c1c7a9ac' : '#283c3682')
      for (const [x, y, width] of [
        [171, 214, 86],
        [263, 145, 102],
        [364, 187, 78],
      ]) {
        g.fillStyle = inky
        g.fillRect(x, y, 7, 415 - y)
        path('M' + x + ' ' + y + ' l-69 4 l72 12Z', '#b44026', gold)
        for (const t of [0, 1]) {
          const top = y + 33 + t * 76
          g.save()
          g.translate(x, top)
          g.scale(width * 0.01, t ? 0.91 : 0.67)
          path('M-61 3 L64 -2 Q84 59 48 105 Q-12 80 -50 109 Q-18 53 -61 3Z', '#f2dca0', '#795339')
          path('M4 1 V97 M-29 35 H47', null, '#a43425', 10)
          g.restore()
        }
      }
      path('M106 347 L162 342 L188 365 L363 373 L456 341 L397 419 L167 429Z', '#582c1b', gold, 5)
      for (let j = 0; j < 11; j++) dot(169 + j * 21, 397, 6, 6, gold)
    }
    for (let i = 0; i < 90; i++) {
      const x = r() * w,
        y = 492 + (r() * 0.9 - 0.1) * 173
      dot(x, y, 7 + r() * 33, 8 + r() * 23, ['#223627', '#435234', '#657342'][i % 3], r())
      if (i % 3) rose(x, y, 3 + 9 * r(), i % 5 ? '#c35a39' : '#e1c58f', '#ffdd9c')
    }
    g.restore()
    for (const s of sides) {
      g.save()
      g.translate(256 + s * 25, 0)
      g.scale(s, 1)
      path('M-25 46 Q167 38 187 237 V623 M-25 36 Q183 34 196 239 V634 H-26', null, gold, 3)
      g.translate(204, 104)
      g.rotate(PI / 2)
      vine(8)
      g.restore()
    }
    for (const y of [25, 651]) {
      g.save()
      g.translate(9, y)
      vine(8)
      g.restore()
    }
    for (const x of [92, 420]) rose(x, 86, 29, '#cc5430', '#e9cb85')
    const pixels = g.getImageData(0, 0, w, h)
    for (let y = 0, k = 0; y < h; y++)
      for (let x = 0; x < w; x++, k += 4) {
        const n = (r() - 0.5) * 17 + sin(x * PI * 0.927) * 6 + cos(y * PI * 0.899) * 6
        for (let c = 0; c < 3; c++) pixels.data[k + c] += n
      }
    g.putImageData(pixels, 0, 0)
  })
  return new T.MeshPhongMaterial({ map, side: T.DoubleSide, bumpMap: map, bumpScale: 0.006, shininess: 7 })
}

function gilded(b, x, z, yaw, w, h, index) {
  b.local(x, 6.624, z, yaw, () => {
    b.box(0, 0, 0.025, w + 0.206, h + 0.238, 0.047, black, null, 'wood')
    for (const [W, H, d, m, c] of [
      [w + 0.139, h + 0.143, 0.074, 0.082, 0x946332],
      [w + 0.069, h + 0.073, 0.064, 0.052, gilding],
      [w + 0.014, h + 0.016, 0.043, 0.024, 0xffd584],
    ]) {
      for (const s of sides) {
        b.box(0, (s * H) / 2, d, W, m, m, c, null, 'wood')
        b.box((s * W) / 2, 0, d, m, H + m, m, c, null, 'wood')
      }
    }
    for (const s of sides)
      for (const t of sides)
        b.oval(s * (w / 2 + 0.056), t * (h / 2 + 0.061), 0.11, 0.084, 0.084, 0.038, 0xffdc80)
    b.face(
      [-w / 2, -h / 2, 0.052],
      [w / 2, -h / 2, 0.052],
      [w / 2, h / 2, 0.052],
      [-w / 2, h / 2, 0.052],
      0xffffff,
      'emblem' + index,
      [1, 1],
    )
  })
}

export function emblems(b, bays) {
  for (let i = 0; i < 3; i++) {
    b.material('emblem' + i, landscape(i))
    // Hang the larger pictures over the oak seats in the three bays.
    gilded(b, bays[i] - 2.608, -5.02, PI / 2, 1.625, 2.134, i)
  }
  for (const [x, index] of [
    [-27.384, 2],
    [-18.226, 0],
  ])
    gilded(b, x, -3.327, 0, 1.331, 1.743, index)
  // Emblems on the private and public sides differ in scale.
  gilded(b, -17.278, 3.7, PI / 2, 1.013, 1.329, 1)
  for (const [z, j] of [
    [-4.56, 0],
    [-2.147, 2],
  ])
    gilded(b, 7.827, z, -PI / 2, 1.588, 2.078, j)
}
