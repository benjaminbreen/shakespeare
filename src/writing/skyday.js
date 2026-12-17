// Day zero is the opening midnight of 1 October 1593 in England.
// Centuries and angles are computed from the physical instant. See the source notes in README.md.
const origin = 2303174.5
const deg = Math.PI / 180
const sin = (angle) => Math.sin(angle * deg)
const cos = (angle) => Math.cos(angle * deg)
const wrap = (angle) => ((angle % 360) + 360) % 360
const signs =
  'Aries Taurus Gemini Cancer Leo Virgo Libra Scorpio Sagittarius Capricorn Aquarius Pisces'.split(' ')
const weekdays = 'Monday Tuesday Wednesday Thursday Friday Saturday Sunday'.split(' ')
const months = 'January February March April May June July August September October November December'.split(
  ' ',
)

export function julianDate(index) {
  const jdn = origin + 0.5 + index
  const c = jdn + 32082
  const d = Math.floor((4 * c + 3) / 1461)
  const e = c - Math.floor((1461 * d) / 4)
  const m = Math.floor((5 * e + 2) / 153)
  const day = e - Math.floor((153 * m + 2) / 5) + 1
  const month = (m + 2) % 12
  const year = d - 4800 + Math.floor(m / 10)
  const oldYear = month < 2 || (month === 2 && day < 25)
  const label = oldYear ? year - 1 + '/' + String(year).slice(-2) : String(year)
  return {
    short: day + ' ' + months[month].slice(0, 3),
    date: day + ' ' + months[month] + ' ' + label,
    weekday: weekdays[jdn % 7],
  }
}

// Truncated lunar perturbations, in degrees. Arguments are the mean
// elongation, solar anomaly, lunar anomaly and lunar argument of latitude.
// Kept through amplitudes of 0.003° in longitude and 0.01° in latitude.
const longitudeTerms = [
  [0, 0, 1, 0, 6.288774],
  [2, 0, -1, 0, 1.274027],
  [2, 0, 0, 0, 0.658314],
  [0, 0, 2, 0, 0.213618],
  [0, 1, 0, 0, -0.185116],
  [0, 0, 0, 2, -0.114332],
  [2, 0, -2, 0, 0.058793],
  [2, -1, -1, 0, 0.057066],
  [2, 0, 1, 0, 0.053322],
  [2, -1, 0, 0, 0.045758],
  [0, 1, -1, 0, -0.040923],
  [1, 0, 0, 0, -0.03472],
  [0, 1, 1, 0, -0.030383],
  [2, 0, 0, -2, 0.015327],
  [0, 0, 1, 2, -0.012528],
  [0, 0, 1, -2, 0.01098],
  [4, 0, -1, 0, 0.010675],
  [0, 0, 3, 0, 0.010034],
  [4, 0, -2, 0, 0.008548],
  [2, 1, -1, 0, -0.007888],
  [2, 1, 0, 0, -0.006766],
  [1, 0, -1, 0, -0.005163],
  [1, 1, 0, 0, 0.004987],
  [2, -1, 1, 0, 0.004036],
  [2, 0, 2, 0, 0.003994],
  [4, 0, 0, 0, 0.003861],
  [2, 0, -3, 0, 0.003665],
]
const latitudeTerms = [
  [0, 0, 0, 1, 5.128122],
  [0, 0, 1, 1, 0.280602],
  [0, 0, 1, -1, 0.277693],
  [2, 0, 0, -1, 0.173237],
  [2, 0, -1, 1, 0.055413],
  [2, 0, -1, -1, 0.046271],
  [2, 0, 0, 1, 0.032573],
  [0, 0, 2, 1, 0.017198],
]

function coordinates(day) {
  const t = (origin + day + 98 / 86400 - 2451545) / 36525
  const t2 = t * t,
    t3 = t2 * t,
    t4 = t3 * t
  const L = 280.46646 + 36000.76983 * t + 0.0003032 * t2
  const M = 357.5291092 + 35999.0502909 * t - 0.0001536 * t2 + t3 / 24490000
  const P = 218.3164477 + 481267.88123421 * t - 0.0015786 * t2 + t3 / 538841 - t4 / 65194000
  const D = 297.8501921 + 445267.1114034 * t - 0.0018819 * t2 + t3 / 545868 - t4 / 113065000
  const A = 134.9633964 + 477198.8675055 * t + 0.0087414 * t2 + t3 / 69699 - t4 / 14712000
  const F = 93.272095 + 483202.0175233 * t - 0.0036539 * t2 - t3 / 3526000 + t4 / 863310000
  const E = 1 - 0.002516 * t - 0.0000074 * t2
  const periodic = (terms) =>
    terms.reduce((sum, [d, m, a, f, k]) => sum + k * (m ? E : 1) * sin(d * D + m * M + a * A + f * F), 0)
  const nutation = -0.00478 * sin(125.04 - 1934.136 * t)
  const sun = wrap(
    L +
      (1.914602 - 0.004817 * t - 0.000014 * t2) * sin(M) +
      (0.019993 - 0.000101 * t) * sin(2 * M) +
      0.000289 * sin(3 * M) -
      0.00569 +
      nutation,
  )
  const moon = wrap(
    P +
      periodic(longitudeTerms) +
      0.003958 * sin(119.75 + 131.849 * t) +
      0.001962 * sin(P - F) +
      0.000318 * sin(53.09 + 479264.29 * t) +
      nutation,
  )
  const arc = wrap(moon - sun)
  const angle = Math.acos(cos(arc) * cos(periodic(latitudeTerms)))
  // Mean distance ratio is sufficient for illumination to the nearest percent.
  const phaseAngle = Math.atan2(Math.sin(angle), 0.00257 - Math.cos(angle))
  return { sun, moon, arc, fraction: (1 + Math.cos(phaseAngle)) / 2 }
}

function position(value) {
  const part = Math.floor(value / 30)
  const degree = Math.round((value - 30 * part) * 10) / 10
  return (degree === 30 ? '29.9' : degree) + '° ' + signs[part]
}

function motion(day, arc) {
  const untilQuarter = 90 - (arc % 90)
  const quarter = Math.floor(arc / 90)
  const today = wrap(coordinates(day + 1).arc - arc) >= untilQuarter
  const phase = today
    ? ['First quarter', 'Full moon', 'Last quarter', 'New moon'][quarter]
    : ['Waxing crescent', 'Waxing gibbous', 'Waning gibbous', 'Waning crescent'][quarter]
  const gap = Math.min(arc, 360 - arc)
  const relation = [
    [0, 'Conjunction'],
    [60, 'Sextile'],
    [90, 'Square'],
    [120, 'Trine'],
    [180, 'Opposition'],
  ].find(([v]) => Math.abs(gap - v) <= 4)
  return { phase, aspect: (relation ? relation[1] + ' · ' : '') + Math.round(gap) + '° apart in longitude' }
}

export function skyDay(index) {
  if (!Number.isSafeInteger(index) || index < 0) throw new RangeError('Expected a day number from 0')
  const { sun, moon, arc, fraction } = coordinates(index)
  return {
    ...julianDate(index),
    sun: position(sun),
    moon: position(moon),
    ...motion(index, arc),
    illumination: Math.round(fraction * 100) + '%',
    credit: 'Espenak · Moon phases',
    link: 'https://www.astropixels.com/ephemeris/phasescat/phases1501.html',
    note: 'Old Style · Approximate positions at 00 UT',
    diagram: wheel(sun, moon, fraction),
  }
}

// Twelve engraved signs, beginning with Aries. Keeping the marks as strokes
// avoids changes in the glyph designs between phone and desktop fonts.
const emblems = [
  'M0 8V2C0-9-11-10-8-1L-6 1 M0 2C0-9 11-10 8-1L6 1',
  'M0-4a6 6 0 1 0 .01 0M-8-8Q0 .5 8-8',
  'M-8-7Q0-3 8-7M-8 7Q0 3 8 7M-4-5V5M4-5V5',
  'M-8-3Q0-10 8-3M8 3Q0 10-8 3M-1-2a3 3 0 1 0-.01.01M1 2a3 3 0 1 0 .01-.01',
  'M-2 3a3 3 0 1 0-.01.01M-3 1C-10-11 7-10 4-1Q0 10 7 5',
  'M-9-6Q-6-8-6-4V5M-6-4Q-2-10-2-4V5M-2-4Q2-10 2-4V0Q2 6 8 8M2-1C8-12 13 3-1 8',
  'M-8 6H8M-8 2H-4C-10-10 10-10 4 2H8',
  'M-9-6Q-6-8-6-4V5M-6-4Q-2-10-2-4V5M-2-4Q2-10 2-4V4Q2 10 9 4M5 4H9V8',
  'M-7 7L7-7M0-7H7V0M-7-1L1 7',
  'M-9-5Q-5-11-5-4V4L0-7 3 3C6 14 13 0 6 0Q3 0-2 8',
  'M-9-1L-4-5-3-2 2-6 3-3 8-7M-9 6L-4 2-3 5 2 1 3 4 8 0',
  'M-5-7Q2 0-5 7M5-7Q-2 0 5 7M-8 0H8',
]
const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('')
const fmt = (n) => Math.round(n * 100) / 100
const point = (angle, r) => fmt(-r * cos(angle)) + ' ' + fmt(r * sin(angle))
const circle = (r) => '<circle r="' + r + '"/>'
const face =
  '<g stroke-width="1.3">' +
  [115, 107, 83, 80, 29, 26].map(circle).join('') +
  '</g>' +
  repeat(120, (i) => '<path d="M' + point(i * 3, 108) + 'L' + point(i * 3, i % 5 ? 111 : 115) + '"/>') +
  repeat(12, (i) => {
    const a = i * 30
    return (
      '<path d="M' +
      point(a, 83) +
      'L' +
      point(a, 107) +
      '"/>' +
      '<path transform="translate(' +
      point(a + 15, 95) +
      ')" d="' +
      emblems[i] +
      '" stroke-width="2.1"/>' +
      '<g transform="rotate(' +
      (a + 15) +
      ')">' +
      '<path d="M0-33L-1.6-40 0-47 1.6-40Z" fill="currentColor" stroke="none"/>' +
      '<path d="M-5-30L-8-36 M5-30L8-36"/>' +
      '<path d="M0-70L-1-73 0-77 1-73Z" fill="currentColor"/>' +
      '<circle cx="0" cy="-61" r="1.2" fill="currentColor"/></g>'
    )
  })
const solarMark =
  '<g stroke-width="1.5">' +
  circle(5.8) +
  '<circle r="1.6" fill="currentColor"/>' +
  repeat(12, (i) => '<path transform="rotate(' + i * 30 + ')" d="M0-8v-' + (i % 2 ? 2 : 4) + '"/>') +
  '</g>'
const lunarMark = '<path fill="currentColor" d="M5-8A9.4 9.4 0 1 0 5 8Q-5 0 5-8Z"/>'
function pointer(lng, radius, mark) {
  return (
    '<path d="M' +
    point(lng, radius + 9) +
    'L' +
    point(lng, 82) +
    '" stroke-width="2"/>' +
    '<path d="M' +
    point(lng, 31) +
    'L' +
    point(lng, radius - 10) +
    '" stroke-dasharray="1 2"/>' +
    '<g transform="translate(' +
    point(lng, radius) +
    ')">' +
    mark +
    '</g>'
  )
}
function wheel(sun, moon, fraction) {
  // Hatching grows from the dark limb of the disk. Each line runs to the
  // projected terminator. A change of ink colour preserves the convention.
  const direction = wrap(moon - sun) < 180 ? 1 : -1
  const hatch = repeat(25, (i) => {
    const y = (i - 12) * 2
    const half = direction * Math.sqrt(26 * 26 - y * y)
    return 'M' + fmt(-half) + ' ' + y + 'H' + fmt(half * (1 - 2 * fraction))
  })
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-118 -118 236 236" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">' +
    face +
    '<path stroke-width="1.45" d="' +
    hatch +
    '"/>' +
    pointer(sun, 66, solarMark) +
    pointer(moon, 47, lunarMark) +
    '</svg>'
  )
}
