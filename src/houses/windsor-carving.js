// W. H. St John Hope, Windsor Castle II p. 548, plate CIII. The ten
// devices follow his list. The drawing, the depth of the shell niches
// and the arrangement of the smaller ornaments are interpretations.
// Compare the later photograph in the Royal Collection, RCIN 700558.
import * as T from 'three'
import { texture } from '../places/craft.js'

const { sin, cos, PI } = Math
const ivory = 0xffefd0,
  shadow = 0xb5a184,
  raised = 0xe8d1a6

function limestone(map) {
  return new T.MeshPhongMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.058,
    specular: 0x130c06,
    shininess: 9,
    side: T.DoubleSide,
  })
}

// A light edge, a cut in the stone and the cast shadow of the relief.
function carve(g, path, line = false) {
  const p = new Path2D(path)
  g.save()
  g.lineJoin = g.lineCap = 'round'
  g.lineWidth = line ? 6 : 4
  g.shadowColor = '#321a0adc'
  g.shadowBlur = 4
  g.shadowOffsetX = 1
  g.shadowOffsetY = 4
  g.strokeStyle = '#826046'
  if (!line) {
    g.fillStyle = '#f8e7bd'
    g.fill(p)
  }
  g.stroke(p)
  g.shadowColor = 'transparent'
  g.strokeStyle = '#fff5dd'
  g.lineWidth = line ? 3.6 : 2.7
  g.translate(-1, -2.6)
  g.stroke(p)
  g.restore()
}

function lintel(g) {
  g.fillStyle = '#c8b390'
  g.fillRect(0, 0, 1800, 192)
  const s = g.createLinearGradient(0, 0, 0, 192)
  s.addColorStop(0, '#64462f')
  s.addColorStop(0.22, '#bfa680')
  s.addColorStop(0.86, '#e5cda1')
  s.addColorStop(1, '#978164')
  for (let i = 0; i < 10; i++) {
    g.save()
    g.translate(90 + 180 * i, 93)
    g.fillStyle = s
    g.fillRect(-86, -89, 172, 177)
    g.strokeStyle = '#fff4de'
    g.lineWidth = 3
    g.strokeRect(-77, -79, 154, 161)
    const bird = i === 6 || i === 9
    if (!bird) {
      if (i === 0 || i === 8)
        carve(g, 'M37 3 Q77 -3 52 -42 Q36 -57 48 -18 Q17 -49 46 -61 C84 -58 81 -6 42 11Z')
      if (i === 1)
        carve(
          g,
          'M17 18 Q58 24 68 -8 L63 3L60 -10 Q63 12 20 8 M-14 -10 L-5 -52 L46 -66 L27 -53 L57 -44 L27 -35 L43 -21 L9 -10',
        )
      carve(
        g,
        'M-53 -34 Q-19 -25 -16 -12 Q55 -27 46 6 L62 47 L37 50 L43 42 L33 25 L12 52 L-3 54 L12 31 L11 14 L-12 9 L-29 33 L-22 51 L-43 52 L-41 23 L-62 21 L-66 8 L-62 -11 L-46 -8 L-46 6 L-30 3 Z',
      )
      if (i === 0) carve(g, 'M-38 -46 Q-16 -57 -9 -27 L-18 -23 L-9 -7 L-27 4 L-33 -5 L-46 9 L-54 -28 Z')
      if (i === 1 || i === 3 || i === 5)
        carve(g, 'M-51 -35 Q-63 -45 -58 -68 L-47 -52 L-30 -72 L-34 -43 L-11 -58 L-24 -34', true)
      if (i === 4) carve(g, 'M-46 -31 Q-72 -35 -70 -57 Q-53 -34 -40 -44 Q-19 -32 -13 -56 Q-9 -18 -48 -29')
      if (i === 2 || i === 3 || i === 5)
        carve(g, 'M-34 -9 L-36 -42 L-28 -54 L-47 -50 L-68 -37 L-64 -28 L-48 -30 L-45 -8Z')
      else carve(g, 'M-53 -47 Q-24 -48 -31 -24 L-36 -16 L-54 -22 L-68 -20 L-69 -34 L-60 -36 Z')
      if (i === 7)
        carve(
          g,
          'M-65 -20 L-60 -27 L-51 -17 L-49 -33 Q-38 -8 -65 -20 M-20 -13 L-11 -30 L2 -26 L11 -33 L25 -23 L39 -28 L44 -14',
        )
      if (i === 8) for (let a = 0; a < 5; a++) carve(g, 'M' + (-9 + a * 9) + ' -5 l3 4', true)
      if (i === 3) carve(g, 'M-48 -14 L-36 -19 M-45 -12 Q-61 77 26 65', true)
      carve(g, 'M-52 -35 l4 0', true)
    } else if (i === 6) {
      for (const a of [-1, 1]) {
        g.save()
        g.scale(a, 1)
        carve(g, 'M2 -4 L25 -27 Q56 -19 69 -46 L63 -9 L40 6 L67 1 L58 19 L28 23 L54 35 L21 35 L4 22Z')
        carve(g, 'M8 26 L23 56 L40 60 M7 19 L9 60', true)
        g.restore()
      }
      carve(
        g,
        'M-23 -29 L-16 -42 L5 -41 L12 -21 L19 9 L0 37 L-18 4 L-6 -23Z M-19 -47 L-31 -67 L-11 -57 L2 -73 L13 -56 L28 -68 L18 -47Z',
      )
    } else {
      carve(
        g,
        'M-62 -36 C-25 -98 10 -34 -24 -19 Q-40 5 -7 3 L13 -43 L22 -22 L45 -42 L55 -6 L68 -11 Q28 76 -26 37 C-78 -5 16 -40 -44 -41Z',
      )
      carve(
        g,
        'M-36 -15 L-21 -6 M-31 -8 Q-64 7 -52 50 Q-42 72 -11 63 M-3 18 Q16 24 40 -11 M14 24 Q31 26 50 3',
        true,
      )
    }
    g.restore()
  }
}

function phoenix(g) {
  g.fillStyle = '#b89e7b'
  g.fillRect(0, 0, 192, 224)
  g.translate(96, 115)
  for (const s of [-1, 1]) {
    g.save()
    g.scale(s, 1)
    carve(g, 'M0 4 Q25 -19 44 -60 L65 -89 Q77 -34 38 7 L61 -7 Q40 42 0 27Z')
    for (let j = 0; j < 4; j++)
      carve(g, 'M12 8 Q' + (37 - j * 4) + ' -12 ' + (67 - j * 5) + ' ' + (-77 + 15 * j), true)
    carve(g, 'M-2 59 L-21 58 L-45 41 L-52 47 L-37 64 L-73 59 L-73 77 L0 76Z')
    g.restore()
  }
  carve(g, 'M-35 -36 Q-23 -52 -6 -42 Q20 -37 8 -9 Q25 6 0 36 Q-25 8 -5 -17 Q5 -39 -35 -36Z')
  carve(g, 'M-50 35 L-61 1 L-21 31 L-22 5 L0 42 L24 7 L24 35 L57 1 L38 59 L-34 59Z')
}

function shell(b, u) {
  // The dark cut at the top of a conch is quite deep. Narrow ribs fan
  // out across the arch. The plane of the wall behind is visible below.
  const spring = 3.224
  const edge = (t, r, z) => [u + r * cos(PI * t), spring + r * sin(PI * t), z]
  b.box(u, 2.904, 0.411, 0.47, 0.735, 0.166, shadow)
  for (let j = 0; j < 16; j++) {
    const a = j / 16,
      d = (j + 1) / 16
    b.face(
      edge(a, 0.018, 0.585),
      edge(a, 0.222, 0.462),
      edge(d, 0.222, 0.462),
      edge(d, 0.018, 0.585),
      j % 2 ? raised : ivory,
      'base',
      null,
      [1, 0.6, 0.63, 1],
    )
    b.face(
      edge(a, 0.226, 0.46),
      edge(a, 0.288, 0.622),
      edge(d, 0.288, 0.622),
      edge(d, 0.226, 0.46),
      j % 2 ? ivory : raised,
      'base',
      null,
      [0.54, 1, 1, 0.54],
    )
    b.beam(edge(a, 0.284, 0.633), edge(d, 0.284, 0.633), 0.046, 0.052, ivory, 'base')
  }
  for (const s of [-1, 1]) {
    const x = u + s * 0.259
    b.box(x, 2.884, 0.534, 0.071, 0.729, 0.228, raised)
    b.cyl(x, 2.888, 0.651, 0.026, 0.026, 0.712, ivory, 8)
    for (const y of [2.533, 3.229]) b.box(x, y, 0.562, 0.118, 0.074, 0.245, ivory)
  }
  b.box(u, 2.47, 0.536, 0.649, 0.071, 0.366, ivory)
  b.box(u, 2.398, 0.532, 0.521, 0.088, 0.293, raised)
  b.box(u, 3.651, 0.521, 0.667, 0.061, 0.272, ivory)
}

export function carving(b) {
  b.material('beasts', limestone(texture(1800, 192, lintel)))
  b.material('phoenix', limestone(texture(192, 224, phoenix)))
  b.face(
    [-1.46, 1.664, 0.753],
    [1.46, 1.664, 0.753],
    [1.46, 2.004, 0.753],
    [-1.46, 2.004, 0.753],
    ivory,
    'beasts',
    [1, 1],
  )
  for (let i = -5; i <= 5; i++) b.box(i * 0.292, 1.83, 0.762, 0.022, 0.358, 0.046, raised)
  // Shield, shells and cypher occupy separate depths to catch raking light.
  b.box(0, 3.016, 0.34, 2.22, 1.619, 0.059, raised)
  b.face(
    [-0.449, 2.503, 0.405],
    [0.449, 2.503, 0.405],
    [0.449, 3.562, 0.405],
    [-0.449, 3.562, 0.405],
    ivory,
    'garter',
    [1, 1],
  )
  for (const s of [-1, 1]) {
    shell(b, 0.746 * s)
    b.face(
      [s * 1.239 - 0.175, 2.366, 0.784],
      [s * 1.239 + 0.175, 2.366, 0.784],
      [s * 1.239 + 0.175, 2.773, 0.784],
      [s * 1.239 - 0.175, 2.773, 0.784],
      ivory,
      'phoenix',
      [1, 1],
    )
    for (const y of [2.345, 2.797]) b.box(s * 1.239, y, 0.728, 0.424, 0.048, 0.187, ivory)
    b.cyl(s * 0.394, 3.017, 0.564, 0.043, 0.046, 1.262, ivory, 10)
    for (const y of [2.443, 3.59]) {
      b.box(s * 0.394, y, 0.556, 0.134, 0.071, 0.182, raised)
      b.box(s * 0.394, y + 0.048, 0.561, 0.156, 0.028, 0.211, ivory)
    }
  }
  const date = texture(1280, 150, (g) => {
    g.fillStyle = '#cfb997'
    g.fillRect(0, 0, 1280, 150)
    g.fillStyle = '#fcf0ce'
    g.strokeStyle = '#73573e'
    g.shadowOffsetX = 2
    g.shadowOffsetY = 3
    g.shadowBlur = 5
    g.shadowColor = '#58351b'
    g.font = 'bold 89px Georgia, serif'
    g.textAlign = 'center'
    // The full inscription is longer. Show only the secure date and cipher.
    g.fillText('E  R     ·     1  5  8  3', 640, 107)
    for (const a of [85, 200, 1080, 1195]) {
      g.save()
      g.translate(a, 72)
      for (let j = 0; j < 5; j++) {
        g.rotate(PI * 0.4)
        g.beginPath()
        g.ellipse(0, -28, 21, 25, 0, 0, PI * 2)
        g.fill()
        g.stroke()
      }
      g.beginPath()
      g.arc(0, 0, 16, 0, 2 * PI)
      g.fill()
      g.restore()
    }
  })
  b.material('regnal date', limestone(date))
  b.face(
    [-0.97, 3.929, 0.921],
    [0.97, 3.929, 0.921],
    [0.97, 4.156, 0.921],
    [-0.97, 4.156, 0.921],
    ivory,
    'regnal date',
    [1, 1],
  )
  b.box(0, 4.036, 0.58, 2.039, 0.293, 0.674, raised)
  for (let j = -12; j <= 12; j++) {
    b.box(j * 0.123, 2.124, 0.913, 0.061, 0.083, 0.053, ivory)
    b.box(j * 0.123, 4.254, 0.894, 0.073, 0.089, 0.048, raised)
  }
}
