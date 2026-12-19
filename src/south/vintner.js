// At the Paul's Head. All three origins are on the supporting surface.
import * as T from 'three'
import { mul, texture } from '../places/craft.js'
import { mark } from '../things/labels.js'

const { sin, cos, PI, sqrt } = Math
const tau = PI * 2
const oak = 0x8f542e,
  walnut = 0x4a2317,
  gold = 0xeab755,
  pewter = 0xc9cbc4,
  thread = 0xfaf4db
const brass = 0xb68134,
  ink = 0x281915
const edge = (b, x, y, z, r, h, c) => b.cyl(x, y, z, r, r, h, c, 24, null, 'metal')
const ring = (b, x, y, z, r, wire, c, angle = [PI / 2, 0, 0]) => {
  const hoop = new T.TorusGeometry(r, wire, 4, r > 0.1 ? 32 : r > 0.02 ? 24 : 12)
  b.add(hoop, x, y, z, 1, 1, 1, c, angle, 'metal')
}

// Clear glass above the wine, with a pale edge where the rim folds over.
// Angle the reflected band of light around the bowl as the player passes.
const bowl = new T.MeshPhongMaterial({
  transparent: true,
  depthWrite: false,
  vertexColors: true,
  side: T.DoubleSide,
  opacity: 0.25,
  specular: 0xd3efff,
  shininess: 96,
})
bowl.onBeforeCompile = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <opaque_fragment>',
    `
    float rim = 1.-abs(dot(normalize(vViewPosition),normal));
    diffuseColor.a += .57*rim*rim + .32*min(1.,length(reflectedLight.directSpecular));
    outgoingLight+=vec3(.26,.32,.38)*(.4+rim*rim);
    #include <opaque_fragment>`,
  )
}
function glass(b, x, z, claret) {
  const sea = 0xc5e6df
  const surface = b.material('verzelini', bowl)
  const turn = (steps, c, skin) =>
    b.add(
      new T.LatheGeometry(
        steps.map(([h, r]) => new T.Vector2(r, h)),
        24,
      ),
      x,
      0,
      z,
      1,
      1,
      1,
      c,
      null,
      skin,
    )
  turn(
    [
      [0.001, 0.034],
      [0.004, 0.034],
      [0.007, 0.019],
      [0.012, 0.006],
      [0.018, 0.005],
      [0.023, 0.013],
      [0.032, 0.014],
      [0.042, 0.007],
      [0.047, 0.006],
      [0.051, 0.018],
      [0.065, 0.031],
      [0.097, 0.041],
      [0.13, 0.047],
    ],
    sea,
    surface,
  )
  ring(b, x, 0.003, z, 0.034, 0.0018, sea)
  ring(b, x, 0.13, z, 0.047, 0.0013, thread)
  for (const y of [0.017, 0.042, 0.049]) edge(b, x, y, z, 0.009, 0.002, sea)
  // Opposed moulded masks on the hollow stem.
  for (const d of [-1, 1]) {
    b.ball(x, 0.03, z + 0.012 * d, 0.017, 0.019, 0.006, 0xa4c4bc)
    b.ball(x, 0.028, z + 0.016 * d, 0.009, 0.008, 0.004, sea)
    for (const k of [-1, 1]) b.oval(x + k * 0.004, 0.033, z + 0.015 * d, 0.003, 0.002, 0.002, 0x455654)
  }
  const h = claret ? 0.097 : 0.084,
    r = claret ? 0.039 : 0.035
  turn(
    [
      [0.051, 0],
      [0.053, 0.017],
      [0.066, 0.029],
      [h, r],
      [h + 0.0009, r],
      [h - 0.0004, r - 0.002],
      [h - 0.0004, 0],
    ],
    claret ? 0x931736 : 0xe0a63e,
    'metal',
  )
  ring(b, x, h, z, r - 0.001, 0.0008, claret ? 0xf7685c : 0xffdc70)
  if (claret) {
    for (const [h, r] of [
      [0.074, 0.034],
      [0.118, 0.045],
    ]) {
      ring(b, x, h, z, r, 0.0017, gold)
      for (const k of [-1, 1]) ring(b, x, h + 0.0025 * k, z, r + 0.00065 * k, 0.00068, thread)
    }
    for (let i = 0; i < 12; i++) {
      const a = (tau * i) / 12
      for (const j of [-1, 1]) {
        const t = a + j * 0.072
        b.oval(x + 0.041 * sin(t), 0.096, z + 0.041 * cos(t), 0.004, 0.019, 0.002, thread, [
          -0.24,
          t,
          -j * 0.55,
        ])
      }
    }
  }
  mark(
    b,
    x,
    0.065,
    z,
    0.062,
    {
      kind: 'Glass',
      name: claret ? 'Claret' : 'White wine',
      also: 'Venetian work in London',
      note: claret
        ? 'White threads frame two gilt bands. A London glass of 1586 bears a couple’s initials tied in a knot.'
        : 'A pint of each. Try the white before the drawer puts sugar in it.',
    },
    0.04,
  )
}

// A folded cloak left as security. Roll the hems back over a dark lining.
function cloak(b) {
  b.local(-0.595, 0, -0.051, -0.13, () => {
    const cloth = (i, j) => {
      const t = i / 24,
        v = j / 12
      return [
        (t - 0.5) * 0.49 + 0.015 * sin(v * 8 + t * 2),
        0.082 + 0.023 * sin(t * 24 + v * 2) + 0.012 * cos(t * 39 - v * 4) - 0.036 * (2 * v - 1) ** 4,
        (v - 0.5) * 0.508 + 0.03 * sin(8 * t + v),
      ]
    }
    for (let i = 0; i < 24; i++)
      for (let j = 0; j < 12; j++) {
        const p = cloth(i, j),
          q = cloth(i + 1, j),
          r = cloth(i + 1, j + 1),
          s = cloth(i, j + 1)
        b.face(s, r, q, p, 0x324355, 'cloth')
        if (i === 0 || i === 23) {
          const [a, d] = i ? [r, q] : [p, s]
          b.face([a[0], 0, a[2]], [d[0], 0, d[2]], d, a, 0x202035, 'cloth')
        }
        if (j === 0 || j === 11) {
          const [a, d] = j ? [s, r] : [q, p]
          const drop = ([x, y, z], f) => [x, y * f, z]
          for (const [high, low, c] of [
            [1, 0.72, 0x31475a],
            [0.72, 0.41, 0x131625],
            [0.41, 0, 0x324459],
          ])
            b.face(drop(a, low), drop(d, low), drop(d, high), drop(a, high), c, 'cloth')
          b.rod(a, d, 0.0023, 0x917c5e)
          if (j && i % 3 !== 1) {
            const loose = [a[0] - 0.003, a[1] - 0.012, a[2] + 0.006]
            b.rod(a, loose, 0.0015, 0xb3a485, 4)
          }
        }
      }
    for (const i of [8, 10]) {
      const [x, y, z] = cloth(i, 9)
      edge(b, x, y + 0.002, z, 0.011, 0.005, 0x735d43)
      ring(b, x, y + 0.005, z, 0.008, 0.0016, brass)
    }
    mark(b, 0, 0.049, 0, 0.23, {
      kind: 'Clothing',
      name: 'A cloak left behind',
      also: 'Blue wool',
      note: 'A stranger who leaves his cloak at table must be coming back. Or so a pair of young men thought in a London story printed in 1592.',
    })
  })
}

// This cup comes off the table during the encounter.
export function stolenCup(b) {
  glass(b, 0, 0, false)
}

export function wineService({ b }, x, y, z) {
  b.local(x, y, z, 0, () => {
    cloak(b)
    glass(b, -0.203, 0.156, true)
    // Pale stoneware rosewater flask with a fitted cork.
    b.local(-0.105, 0, -0.158, 0, () => {
      b.lathe(
        0,
        0,
        0,
        [
          [0, 0.041],
          [0.008, 0.043],
          [0.021, 0.038],
          [0.048, 0.056],
          [0.099, 0.059],
          [0.128, 0.049],
          [0.144, 0.025],
          [0.168, 0.018],
          [0.203, 0.018],
          [0.208, 0.022],
          [0.219, 0.022],
          [0.219, 0.012],
        ],
        0xd7dfcc,
        24,
      )
      for (const [h, r] of [
        [0.012, 0.041],
        [0.062, 0.058],
        [0.11, 0.058],
        [0.201, 0.019],
        [0.213, 0.022],
      ])
        ring(b, 0, h, 0, r, 0.0022, 0x28486c)
      for (let i = 0; i < 8; i++)
        b.local(0, 0, 0, (tau * i) / 8, () => {
          for (let k = 0; k < 5; k++)
            b.ball(
              0.011 * sin((k * tau) / 5),
              0.084 + 0.011 * cos((k * tau) / 5),
              0.058,
              0.012,
              0.013,
              0.004,
              0x304a65,
              null,
              6,
            )
          b.ball(0, 0.084, 0.059, 0.012, 0.012, 0.005, 0xca9143, null, 6)
        })
      b.cyl(0, 0.227, 0, 0.016, 0.012, 0.023, 0xb17c4d)
      mark(
        b,
        0,
        0.108,
        0,
        0.068,
        {
          kind: 'Flask',
          name: 'Rosewater',
          also: 'For harsh wine',
          note: 'The man takes a cup to the bar. He says he knows someone who can get him a good price on sugar and rosewater.',
        },
        0.072,
      )
    })
    // A small footed salver with irregular pieces broken off a sugar loaf.
    b.lathe(
      0.112,
      0,
      -0.145,
      [
        [0, 0.044],
        [0.008, 0.045],
        [0.012, 0.03],
        [0.018, 0.03],
        [0.024, 0.058],
        [0.033, 0.078],
        [0.038, 0.079],
        [0.035, 0.064],
        [0.029, 0],
      ],
      pewter,
      24,
    )
    ring(b, 0.112, 0.037, -0.145, 0.078, 0.0022, gold)
    for (let i = 0; i < 13; i++) {
      const r = 0.041 * (1 - i / 14),
        a = i * 2.41
      b.oval(
        0.112 + r * sin(a),
        0.041 + i * 0.002,
        -0.145 + r * cos(a),
        0.032,
        0.028,
        0.024,
        i % 2 ? thread : 0xefd6ac,
        [i, a, 1],
      )
    }
    // A shared trencher and a small table knife, its tang pinned into bone.
    b.local(0.266, 0, 0.163, -0.09, () => {
      b.box(0, 0.011, 0, 0.366, 0.022, 0.265, 0xc28d54, null, 'wood')
      b.lathe(
        -0.077,
        0,
        0,
        [
          [0.022, 0.06],
          [0.03, 0.083],
          [0.055, 0.092],
          [0.085, 0.083],
          [0.1, 0.062],
          [0.108, 0],
        ],
        0xb36328,
        22,
        0.83,
        0.037,
      )
      for (const a of [-0.039, 0, 0.039])
        b.ball(-0.077 + a, 0.107 - 3.2 * a * a, 0, 0.014, 0.006, 0.07, 0xefbc6c, [0, 0.36, 0])
      const p = [0.018, 0.022, -0.024],
        q = [0.131, 0.022, 0.011],
        r = [0.109, 0.022, -0.095]
      const top = ([x, , z]) => [x, 0.075, z]
      for (const [a, d] of [
        [p, q],
        [q, r],
        [r, p],
      ])
        b.face(a, d, top(d), top(a), a === q ? 0xb46c2a : 0xf6c770, 'base')
      b.face(top(p), top(q), top(r), top(r), 0xf4d58c, 'base')
      b.beam(top(q), top(r), 0.004, 0.007, 0xc38747, 'base')
      for (let i = 0; i < 10; i++)
        b.oval(0.026 + 0.011 * i, 0.025, 0.022 + 0.012 * sin(i * 5), 0.009, 0.005, 0.006, 0xd7a865)
      b.face(
        [-0.022, 0.029, 0.069],
        [0.004, 0.029, 0.095],
        [0.156, 0.029, 0.095],
        [0.156, 0.029, 0.069],
        pewter,
        'metal',
      )
      b.beam([-0.022, 0.028, 0.069], [0.156, 0.028, 0.069], 0.004, 0.003, 0x979389, 'metal')
      b.box(0.204, 0.032, 0.082, 0.111, 0.019, 0.026, 0xeed3a4)
      for (const u of [0.162, 0.242]) edge(b, u, 0.042, 0.082, 0.0038, 0.002, brass)
    })
  })
}

// The forepart of a copper-alloy cock. A small bird on the turning plug.
function tap(b) {
  const tube = (z, r, l, c) => b.cyl(0, 0, z, r, r, l, c, 12, [PI / 2, 0, 0], 'metal')
  tube(0.01, 0.04, 0.03, walnut)
  tube(0.026, 0.031, 0.011, gold)
  tube(0.055, 0.019, 0.08, brass)
  b.cyl(0, 0.005, 0.092, 0.024, 0.02, 0.087, brass, 12, null, 'metal')
  for (const dy of [-0.028, 0.035, 0.05]) edge(b, 0, dy, 0.092, 0.026, 0.007, gold)
  for (const [a, d] of [
    [
      [0, 0.091],
      [0.002, 0.132],
    ],
    [
      [0.002, 0.132],
      [-0.008, 0.154],
    ],
    [
      [-0.008, 0.154],
      [-0.035, 0.162],
    ],
  ])
    b.rod([0, ...a], [0, ...d], 0.014, brass, 10)
  edge(b, 0, -0.035, 0.162, 0.016, 0.008, gold)
  edge(b, 0, -0.04, 0.162, 0.011, 0.002, ink)
  b.ball(0, -0.044, 0.162, 0.009, 0.011, 0.009, 0x761633)
  b.cyl(0, 0.06, 0.092, 0.009, 0.012, 0.033, brass)
  b.ball(0, 0.084, 0.092, 0.052, 0.036, 0.016, gold, [0, 0, 0.24], 12)
  b.ball(0.016, 0.1, 0.092, 0.021, 0.023, 0.014, brass)
  b.rod([0.02, 0.1, 0.092], [0.036, 0.098, 0.092], 0.006, gold, 6, 0.0004)
  for (let i = 0; i < 3; i++) {
    const t = 0.002 * i
    b.rod([0.01 + 0.006 * i, 0.109, 0.092], [0.007 + 0.006 * i, 0.119 - t, 0.092], 0.004, gold, 5, 0.001)
    b.rod([-0.017, 0.084 - t, 0.092], [-0.041 - t, 0.11 - 5 * t, 0.092], 0.006, brass, 5, 0.0016)
  }
  for (const k of [-1, 1]) {
    b.ball(0.018, 0.102, 0.092 + k * 0.007, 0.004, 0.004, 0.002, ink, null, 6)
    b.oval(-0.006, 0.086, 0.092 + k * 0.008, 0.028, 0.013, 0.005, brass, [0, 0, 0.27])
  }
}

export function cask({ b }, x, y, z) {
  b.local(x, y, z - 0.066, 0, () => {
    const rise = 0.686
    for (const s of [-1, 1]) {
      const w = 0.304 * s
      b.box(0, 0.271, w, 0.822, 0.096, 0.119, oak, null, 'wood')
      b.box(w, 0.154, 0, 0.06, 0.078, 0.73, walnut, null, 'wood')
      for (const d of [-1, 1]) {
        b.beam([d * 0.355, 0.0135, w], [d * 0.294, 0.236, w], 0.103, 0.103, oak)
        b.beam([d * 0.153, 0.288, w], [d * 0.3, 0.407, w], 0.077, 0.114, 0x60311f)
        b.cyl(d * 0.285, 0.274, w + 0.061 * s, 0.014, 0.013, 0.015, 0x372217, 8, [PI / 2, 0, 0], 'metal')
      }
    }
    // Individual staves bow between the two heads. Darken just the
    // arris where each stave meets its neighbour.
    const end = 0.495
    const radius = (z) => 0.39 - 0.055 * (z / end) ** 2
    const radial = (a, z, r = radius(z)) => [r * sin(a), rise + r * cos(a), z]
    const n = 28
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / n,
        q = a + tau / n,
        timber = mul(0xb47038, 0.88 + 0.21 * sin(i * 32.43))
      for (let k = 0; k < 10; k++) {
        const u = end * (k / 5 - 1),
          v = end * ((k + 1) / 5 - 1)
        for (const [l, r, fade] of [
          [a, a + 0.011, 0.32],
          [a + 0.011, q, 1],
        ]) {
          const stain = 0.76 + 0.23 * cos(a)
          b.face(radial(l, u), radial(l, v), radial(r, v), radial(r, u), mul(timber, stain * fade), 'wood')
        }
      }
      for (const s of [-1, 1]) {
        const h = s * end
        b.face(radial(a, h), radial(q, h), radial(q, h, 0.306), radial(a, h, 0.306), timber, 'wood')
        b.face(
          radial(a, h, 0.306),
          radial(q, h, 0.306),
          radial(q, h - 0.041 * s, 0.306),
          radial(a, h - 0.041 * s, 0.306),
          walnut,
          'wood',
        )
      }
    }
    // Cut the two heads from parallel boards. A hoop of dark wood
    // conceals the edge of the croze around each head.
    for (const s of [-1, 1]) {
      const h = 0.461 * s
      const edgeY = (x) => sqrt(0.307 ** 2 - x * x)
      for (let i = 0; i < 8; i++) {
        const timber = mul(0xa86233, 0.96 + 0.14 * cos(i * 54))
        for (let j = 0; j < 8; j++) {
          const u = 0.306 * ((8 * i + j) / 32 - 1),
            v = u + 0.306 / 32
          b.face(
            [u, rise - edgeY(u), h],
            [v, rise - edgeY(v), h],
            [v, rise + edgeY(v), h],
            [u, rise + edgeY(u), h],
            timber,
            'wood',
            null,
            [j ? 0.65 : 0.16, 0.65, 1, j ? 1 : 0.16],
          )
        }
      }
      ring(b, 0, rise, h, 0.303, 0.009, walnut, [0, 0, 0])
      for (const t of [0.116, 0.152, 0.35, 0.386, 0.422, 0.458]) {
        const u = s * t - 0.015,
          v = s * t + 0.015
        for (let i = 0; i < n; i++) {
          const a = (tau * i) / n,
            q = a + tau / n
          const p = (a, z) => radial(a, z, radius(z) + 0.01)
          b.face(p(a, u), p(a, v), p(q, v), p(q, u), 0xb98850, 'wood', [0.05, 0.15], [0.69, 1, 1, 0.69])
          b.face(radial(a, u), p(a, u), p(q, u), radial(q, u), walnut, 'wood')
          b.face(radial(a, v), p(a, v), p(q, v), radial(q, v), walnut, 'wood')
        }
      }
    }
    b.cyl(0, rise + 0.393, 0, 0.042, 0.039, 0.023, 0xbf8c57, 12)
    // A scorched merchant's mark above the tap.
    for (const [l, r] of [
      [
        [0, 0.056],
        [0, 0.204],
      ],
      [
        [-0.054, 0.122],
        [0.051, 0.122],
      ],
      [
        [0, 0.204],
        [-0.054, 0.122],
      ],
      [
        [0, 0.061],
        [0.043, 0.087],
      ],
      [
        [0.05, 0.155],
        [0.015, 0.2],
      ],
    ])
      b.beam([l[0], rise + l[1], 0.462], [r[0], rise + r[1], 0.462], 0.009, 0.004, ink, 'base')
    b.local(0, rise - 0.192, 0.461, 0, () => tap(b))
    mark(b, 0, rise - 0.14, 0.56, 0.13, {
      kind: 'Cooperage',
      name: 'A brass cock',
      also: 'Wine cask',
      note: 'Turn the little bird to open the tap. The hoops bind the long curved boards of the cask.',
    })
  })
}

// A single sheet of rag paper. The prices are invented for the encounter.
// Leave the right margin open for the raised d of denarius.
function bill(g, w, h) {
  const paper = g.createLinearGradient(0, 0, w, h)
  paper.addColorStop(0, '#e5c58b')
  paper.addColorStop(0.52, '#fff1c5')
  paper.addColorStop(1, '#e4c491')
  g.fillStyle = paper
  g.fillRect(0, 0, w, h)
  for (let i = 0; i < 8000; i++) {
    g.fillStyle = i % 3 ? '#95543212' : '#fff7dc42'
    g.fillRect(w * (0.5 + 0.5 * sin(i * 823.71)), h * (0.5 + 0.5 * cos(i * 73.9)), 1 + (i % 9), 1 + (i % 2))
  }
  for (let i = 0; i < w; i += 47) {
    g.fillStyle = '#a3632311'
    g.fillRect(i, 0, 1.5, h)
  }
  for (const y of [h * 0.286, h * 0.71]) {
    g.fillStyle = '#9263372c'
    g.fillRect(0, y, w, 4)
    g.fillStyle = '#fffefb5c'
    g.fillRect(0, y + 4, w, 5)
  }
  g.lineWidth = 2
  function rule(x, y, x2, y2, bow = 0) {
    g.beginPath()
    g.moveTo(x, y)
    g.quadraticCurveTo((x + x2) * 0.5, (y + y2) * 0.5 + bow, x2, y2)
    g.stroke()
  }
  g.strokeStyle = '#af483599'
  rule(509, 63, 509, 695)
  rule(516, 63, 516, 695)
  g.strokeStyle = '#443125'
  const word = (s, x, y, size, a = 0) => {
    g.save()
    g.translate(x, y)
    g.rotate(a)
    g.font = 'italic ' + size + 'px "Palatino", "Georgia", serif'
    g.fillStyle = '#352016'
    for (let j = 0; j < s.length; j++) {
      g.fillText(s[j], 0, 1.1 * sin(j * 13.48 + y))
      g.translate(g.measureText(s[j]).width * 0.97, 0)
    }
    g.restore()
  }
  word('The reckoning', 57, 111, 65, -0.026)
  rule(38, 127, 458, 118, 6)
  const lines = [
    ['Claret', 'ii'],
    ['White', 'ii'],
    ['Rose water', 'i'],
    ['Sugar', 'i'],
    ['Summa', 'vi'],
  ]
  for (const [i, [name, pence]] of lines.entries()) {
    const y = 223 + 95 * i + (i === 4 ? 38 : 0)
    word(name, 52 + 9 * sin(i), y, 69, 0.018 * cos(i + 3))
    word(pence, 565, y, 75, -0.03)
    word('d', 632, y - 35, 43)
    if (i < 4) rule(420, y - 18, 487, y - 23, 9 * cos(i))
  }
  rule(345, 570, 686, 561, 9)
  rule(391, 665, 676, 675, -12)
  g.beginPath()
  g.moveTo(656, 694)
  g.bezierCurveTo(531, 719, 184, 644, 192, 696)
  g.bezierCurveTo(201, 738, 365, 675, 220, 663)
  g.stroke()
}

// The sixpence has a shield over a long cross. The brass counters show
// either a rose or an orb. Their beading catches the light individually.
function token(b, x, y, z, kind, angle) {
  const silver = kind === 'sixpence'
  const r = silver ? 0.017 : 0.014
  const field = silver ? 0x9b9a92 : 0xae7131,
    raised = silver ? 0xf0e9de : gold
  b.local(x, y, z, angle, () => {
    edge(b, 0, 0.0013, 0, r, 0.0026, field)
    ring(b, 0, 0.0026, 0, r - 0.001, 0.0007, raised)
    for (let i = 0; i < 18; i++) {
      const a = (i * tau) / 18
      b.oval((r - 0.003) * sin(a), 0.0027, (r - 0.003) * cos(a), 0.0015, 0.001, 0.0014, raised)
    }
    function line(a, d) {
      b.rod([a[0] * r, 0.0031, a[1] * r], [d[0] * r, 0.0031, d[1] * r], 0.00062, raised, 4)
    }
    if (silver) {
      const points = [
        [-0.42, -0.44],
        [0.42, -0.44],
        [0.38, 0.24],
        [0, 0.52],
        [-0.38, 0.24],
        [-0.42, -0.44],
      ]
      for (let i = 1; i < points.length; i++) line(points[i - 1], points[i])
      line([-0.88, -0.06], [0.88, -0.06])
      line([0, -0.88], [0, 0.88])
      for (const k of [-1, 1])
        for (const l of [-1, 1]) b.oval(0.0033 * k, 0.003, 0.0034 * l - 0.0006, 0.003, 0.001, 0.003, raised)
    } else if (kind === 'orb') {
      ring(b, 0, 0.0032, 0.0017, 0.005, 0.0007, raised)
      line([0, -0.61], [0, 0.13])
      line([-0.18, -0.44], [0.18, -0.44])
      line([-0.33, 0.13], [0.33, 0.13])
    } else {
      for (let i = 0; i < 5; i++) {
        const a = (tau * i) / 5
        b.ball(0.0038 * sin(a), 0.003, 0.0038 * cos(a), 0.004, 0.0017, 0.006, raised, [0, a, 0], 6)
      }
      edge(b, 0, 0.0032, 0, 0.0017, 0.001, raised)
    }
  })
}

function pen(b) {
  b.lathe(
    0,
    0,
    0,
    [
      [0, 0.046],
      [0.009, 0.052],
      [0.024, 0.053],
      [0.055, 0.041],
      [0.056, 0.028],
      [0.079, 0.027],
      [0.08, 0.019],
      [0.063, 0.019],
    ],
    0x305a52,
    18,
  )
  ring(b, 0, 0.08, 0, 0.024, 0.003, gold)
  edge(b, 0, 0.067, 0, 0.019, 0.002, ink)
  const point = (u, v) => [-0.09 * u + 0.045 * v, 0.07 + 0.283 * u + 0.016 * v, -0.051 * u + 0.008 * v]
  b.rod(point(0, 0), point(1, 0), 0.004, 0xf5d58d, 7, 0.001)
  for (let i = 0; i < 26; i++) {
    const u = 0.34 + 0.023 * i
    for (const k of [-1, 1]) {
      function vane(u) {
        const t = (u - 0.34) / 0.6
        return point(u + 0.052, k * (0.57 + 0.21 * k) * sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)))
      }
      if ((i === 6 && k === 1) || (i === 9 && k === -1)) continue
      b.face(
        point(u, 0),
        vane(u),
        vane(u + 0.0225),
        point(u + 0.0225, 0),
        i % 3 === 0 ? 0xd2c1a6 : 0xede4d3,
        'cloth',
      )
    }
  }
}

export function reckon({ b }, x, y, z) {
  b.local(x, y, z, 0, () => {
    const angle = 0.662
    const desk = (x, d, h) => [
      x - 0.076,
      0.158 + h * cos(angle) - d * sin(angle),
      -0.011 + h * sin(angle) + d * cos(angle),
    ]
    const plank = (x, d, h, w, l, t, c, skin = 'wood') =>
      b.box(...desk(x, d, h), w, t, l, c, [angle, 0, 0], skin)
    plank(0, 0, -0.016, 0.42, 0.43, 0.03, walnut)
    plank(0, 0.2, 0.01, 0.438, 0.023, 0.028, oak)
    for (const k of [-1, 1]) {
      b.box(-0.076 + k * 0.164, 0.119, -0.161, 0.034, 0.238, 0.042, oak, null, 'wood')
      plank(k * 0.199, 0, 0.001, 0.019, 0.426, 0.009, oak)
      for (const j of [-1, 1]) b.ball(...desk(k * 0.199, j * 0.187, 0.008), 0.012, 0.009, 0.012, gold)
    }
    plank(0, 0, 0.003, 0.361, 0.388, 0.006, 0xd1a36d, 'base')
    const sheet =
      typeof document === 'undefined'
        ? 'base'
        : b.material('vintnerBill', new T.MeshLambertMaterial({ map: texture(720, 768, bill) }))
    b.face(
      desk(-0.176, 0.186, 0.007),
      desk(0.176, 0.186, 0.007),
      desk(0.176, -0.189, 0.007),
      desk(-0.176, -0.189, 0.007),
      0xffffff,
      sheet,
      [1, 1],
    )
    b.local(-0.406, 0, 0.03, 0.08, () => pen(b))
    mark(b, ...desk(0, 0, 0.012), 0.158, {
      kind: 'Account',
      name: 'The reckoning',
      also: 'Sixpence',
      note: 'Two wines at twopence apiece. A penny each for the sugar and rosewater. The prices are invented.',
    })
    b.local(0.334, 0, -0.035, -0.064, () => {
      b.box(0, 0.013, 0, 0.298, 0.31 * 0.08, 0.295, oak, null, 'wood')
      for (let j = -2; j <= 2; j++) b.box(0, 0.026, j * 0.053, 0.277, 0.001, 0.0029, ink)
      for (const k of [-1, 1]) b.box(k * 0.049, 0.026, 0, 0.002, 0.001, 0.261, walnut)
      for (let i = 0; i < 6; i++) {
        const j = i % 2
        token(b, -0.116 + 0.035 * j, 0.0265, 0.106 - 0.053 * Math.floor(i / 2), j ? 'rose' : 'orb', i * 0.37)
      }
      for (let i = 0; i < 4; i++) token(b, 0.091, 0.026 + i * 0.0036, -0.04, i === 3 ? 'orb' : 'rose', i)
      token(b, 0.022, 0.026, 0.051, 'rose', 0.54)
      mark(b, 0, 0.029, 0, 0.144, {
        kind: 'Accounts',
        name: 'Nuremberg jettons',
        also: 'Brass counters',
        note: 'The Rose playhouse yielded counters like these. An orb on one face, a rose on the other.',
      })
    })
    token(b, 0.212, 0, 0.183, 'sixpence', -0.28)
    mark(b, 0.212, 0.01, 0.183, 0.034, {
      kind: 'Money',
      name: 'A silver sixpence',
      also: 'Tower mint',
      note: 'A shield crosses the arms of a long cross. Enough to settle the whole bill.',
    })
  })
}
