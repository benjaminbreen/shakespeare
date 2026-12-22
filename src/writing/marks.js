// Five pen drawings for whole plots, plus marks for subjects not in the book's cuts.
import { engraving } from './cuts.js'
import { subjects } from './inspirations.js'
const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('')
const path = (d, w = 2) =>
  `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
const ink = (d) => `<path fill="currentColor" fill-rule="evenodd" d="${d}"/>`
const mirror = (d) => d + `<g transform="translate(144 0) scale(-1 1)">${d}</g>`
const fringe = repeat(6, (i) => path(`M${22 + i * 2} ${77 + i * 2}H${122 - i * 2}`, i === 0 ? 2 : 1))
const laurel = mirror(
  path('M69 91Q12 84 22 22', 1.6) +
    repeat(
      7,
      (i) =>
        `<g transform="translate(${20 + i * i * 0.82} ${27 + 13 * i - 0.64 * i * i}) rotate(${8 - i * 11})">${ink('M0 3Q-2-8-10-12Q-8 1 0 3M0 5Q2-7 12-9Q11 0 0 5')}</g>`,
    ),
)
const leaf =
  path('M72 80Q50 68 9 73L14 23Q46 15 72 29ZM15 76Q51 71 71 84M10 80Q54 76 69 87', 2.6) +
  repeat(8, (i) => path(`M21 ${30 + i * 5}q22-5 44 4`, i % 3 ? 1.7 : 1))
const pages = mirror(leaf)
const crown =
  ink(
    'M32 21L52 37L48 14L64 34L72 7L80 34L96 14L92 37L112 21L102 61Q72 55 42 61ZM41 33L46 51L66 48L57 36L58 46ZM72 27L68 38L72 44L76 38ZM103 33L86 46L87 36L78 48L98 51Z',
  ) + path('M42 65Q72 60 102 65', 3)
const moon = ink('M101 6A33 33 0 1 0 121 49Q78 58 101 6M106 16l2 10 9 2-9 2-2 9-2-9-9-2 9-2Z')
const tinyQuill = `<g transform="translate(30 -1) scale(.78 .7)">${engraving('quill')}</g>`
const emblems = {
  air:
    repeat(5, (i) => path(`M10 ${34 + i * 9}Q67 ${30 + i * 9} 134 ${34 + i * 9}`, 1.35)) +
    path('M17 25V79M22 25V79M22 42Q45 24 30 51Q45 74 22 60M26 45L22 51L26 57', 2.3) +
    [62, 48, 44, 35, 39, 48].map((y, i) => {
      const x = 45 + i * 15
      return ink(`M${x - 5} ${y}l6 -5 5 5 -6 5Z`) + path(i < 3
        ? `M${x + 5} ${y}v-24`
        : `M${x - 5} ${y}v24`, 1.8)
    }).join('') +
    path('M131 34V70M135 34V70', 2.3),
  dream:
    moon +
    path(
      'M15 68H130M20 66V44H39L44 36L50 44H57V54H123V68M70 67Q78 50 88 67M95 67Q105 50 113 67M26 66V52H34V66M42 66V54H49V66',
      3,
    ) +
    repeat(4, (i) => path(`M${13 + 5 * i} ${73 + i * 5}q10 -3 19 0t19 0t19 0t19 0t19 0t14 0`, 1.4)) +
    path('M15 46L74 87M25 49L13 42L12 46L23 52', 2.8),
  'lost-play':
    fringe +
    crown +
    ink('M55 77A17 17 0 1 0 89 77A17 17 0 1 0 55 77M59 77A13 13 0 1 1 85 77A13 13 0 1 1 59 77') +
    path('M66 84H78M69 70L73 68V84', 2),
  dispatch:
    path('M17 18H124V80H17ZM21 22L68 58H76L120 22M21 75L55 50M120 75L87 50M23 20H118M22 79H120', 3) +
    repeat(9, (i) => path(`M${51 + i * 5} 66l-7 5`, 1)) +
    ink(
      'M58 63L52 92L62 85L67 94L73 67L81 93L85 85L96 90L85 61ZM55 51Q55 33 72 32Q91 33 91 51Q91 69 72 69Q55 67 55 51M60 51A13 13 0 1 0 86 51A13 13 0 1 0 60 51M73 40L76 48L83 51L76 54L73 62L70 54L63 51L70 48Z',
    ),
  petrarch:
    laurel +
    `<g transform="translate(27 17) scale(.625 .72)">${pages}</g>` +
    ink('M72 42C44 29 61 9 72 22C86 9 99 30 72 42'),
  stolen:
    fringe +
    path(
      'M26 77L20 27L85 18L90 77M31 76L30 33L89 20L99 77M41 75L37 37L94 24L105 77M44 43L76 36M45 49L72 44M46 55L66 51M47 61L61 58',
      2.6,
    ) +
    tinyQuill +
    path('M55 74Q75 68 96 70M78 66L99 61', 1.4),
  lock:
    ink(
      'M41 40V29A24 24 0 0 1 89 29V40H102V88H29V40ZM52 40H78V29A13 13 0 0 0 52 29ZM61 65A9 9 0 1 1 70 65L74 80H57Z',
    ) + repeat(5, (i) => path(`M${104 + i * 3} 48l12 -7M${104 + i * 3} 80l12 7`, 1.5)),
  moon,
}
export const motif = (e) => {
  if (Object.hasOwn(emblems, e.id)) return e.id
  if (['parrot', 'snail', 'daisies', 'chest'].includes(e.id)) return e.id
  return (
    {
      people: 'sword',
      places: 'church',
      secrets: 'lock',
      dialogue: 'ear',
      gestures: 'gesture',
      tunes: 'air',
      objects: 'daisies',
      texts: 'order',
      memories: 'quill',
      dreams: 'moon',
    }[subjects(e)[0]] || 'book'
  )
}
export const print = (key) =>
  Object.hasOwn(emblems, key)
    ? `<svg aria-hidden="true" viewBox="0 0 144 100">${emblems[key]}</svg>`
    : engraving(key)
export const woodcut = (e) => print(motif(e))
export const indexArt = [
  ...Object.keys(emblems),
  'parrot',
  'snail',
  'daisies',
  'chest',
  'sword',
  'church',
  'ear',
  'gesture',
  'order',
  'quill',
  'book',
]
  .map((k) =>
    print(k)
      .replace('<svg ', '<symbol id="ink-' + k + '" ')
      .replace(/<\/svg>$/, '</symbol>'),
  )
  .join('')
