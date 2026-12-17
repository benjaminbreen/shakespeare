// Hypothetical distribution of spectators on a playing day. The diary tells
// us the play and the company, not who stood where or how they performed.
import * as T from 'three'
import { makePerson } from '../players.js'
import { roll, schemes, redraw } from '../people.js'
import { Batch, tint } from '../players/geometry.js'
import { rings, sweep, sheet } from '../players/sculpt.js'
import { pick, random } from '../players/random.js'
import { contains, dist, edge, deck, mix } from './plan.js'

const { abs, atan2, max, min, PI, sin, cos } = Math
const ease = T.MathUtils.smoothstep
const steps = [-1, 1]
const linen = 0xe8dabc,
  leather = 0x523025,
  sole = 0x281c19
const silhouette = new T.Color(0x160f0b)
const blend = (c, d, w) => new T.Color(c).lerp(new T.Color(d), w)

// One radial fan per footprint. These shadows follow the pitch of the yard.
function shadeBatch(parent, plan) {
  const pos = [],
    colours = [],
    triangles = []
  function spot(x, z, r, y) {
    for (const [k, alpha] of [
      [0, 0.48],
      [0.36, 0.28],
      [1, 0],
    ]) {
      for (let i = 0; i <= 12; i++) {
        const u = x + k * r * sin((i * PI) / 6),
          v = z + k * r * 0.79 * cos((i * PI) / 6)
        const a = pos.length / 3
        pos.push(u, (y === undefined ? plan.ground(u, v) : y) + 0.012, v)
        colours.push(...silhouette.toArray(), alpha)
        if (k && i) triangles.push(a - 14, a - 1, a, a - 14, a, a - 13)
      }
    }
  }
  function bake() {
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geometry.setAttribute('color', new T.Float32BufferAttribute(colours, 4))
    geometry.setIndex(triangles)
    parent.add(
      new T.Mesh(
        geometry,
        new T.MeshBasicMaterial({
          vertexColors: true,
          transparent: true,
          depthWrite: false,
          side: T.DoubleSide,
        }),
      ),
    )
  }
  return { spot, bake }
}

// Reuse the full game rig for the two players and the nearest onlookers.
function principals(group, shade) {
  const locations = [
    [-1.2, -1.42],
    [1.18, -1.89],
  ]
  const players = locations.map(([x, z], i) => {
    const d = {
      ...roll[i ? 13 : 7],
      outfit: 'velvet',
      hat: 'none',
      colors: schemes('velvet')[i ? 2 : 0],
      collar: i ? 'band' : 'ruff',
      breeches: 'trunk',
      apron: 'none',
    }
    const person = makePerson('player', d.slot, d)
    person.root.position.set(x, deck + 0.011, z)
    person.root.rotation.y = i ? -0.69 : 0.89
    shade.spot(x, z, 0.56, deck)
    group.add(person.root)
    return person
  })
  // Offsetting the change in gaze, intake of breath, movement of the
  // hand and the spoken beat keeps the two speakers out of lockstep.
  function update(t) {
    const cycle = 13.8
    players.forEach(({ update, spine, head, limbs }, i) => {
      const sign = i ? -1 : 1,
        q = (t + cycle - (i ? 7.85 : 0.75)) % cycle,
        end = i ? 5.55 : 6.5
      const cue = (a, b, c, d) => ease(q, a, b) - ease(q, c, d)
      const address = cue(0.02, 0.74, end - 0.18, end + 0.68)
      const speak = cue(0.56, 0.92, end - 0.41, end)
      const silence = cue(2.33, 2.55, 2.88, 3.16)
      const arm = cue(0.3, 0.96, 2.16, 2.87)
      const appeal = cue(2.71, 3.58, end - 1.39, end - 0.22)
      const listen = cue(end + 0.31, end + 1.22, 12.21, 13.79)
      const glance = cue(1.25, 2.3, 3.42, 4.04)
      const accent = sin(4.5 * q + 0.28 * sin(6.93 * q)) * 0.052 * speak
      const measure = sin(t * 1.7 + 2.4 * i)
      update(t, 0.06, 0, 'idle', 0, {
        reset: true,
        reacting: true,
        jaw: speak * (1 - silence) * (0.18 + 0.72 * abs(sin(q * 12.5) * cos(q * 4.55))),
        gaze: sign * (0.26 + 0.18 * listen - 0.85 * glance),
        brow: 0.4 * arm - 0.35 * appeal + 0.19 * listen,
        smile: 0.16 * arm - 0.18 * listen,
      })
      spine.rotation.y += sign * (0.24 * listen + 0.13 * address - 0.52 * glance)
      spine.rotation.x += 0.067 * appeal + 0.04 * listen + 0.024 * measure
      head.rotation.y += sign * (0.39 + 0.12 * listen - 0.71 * glance)
      head.rotation.x += 0.024 * measure - 0.115 * sign + accent - 0.07 * arm + 0.035 * listen * measure
      head.rotation.z += 0.063 * listen * sign
      for (const { shoulder, elbow, wrist, d } of limbs) {
        const front = d === sign,
          raise = front ? arm : appeal
        shoulder.rotation.x -= raise * (i ? 0.43 : 0.55) + (i ? 0.28 : 0.19) * appeal + accent
        shoulder.rotation.z += d * (0.3 * raise + 0.17 * appeal)
        shoulder.rotation.y -= d * 0.35 * raise
        elbow.rotation.x -= raise * (i ? 1.11 : 0.65) + 0.13 * appeal + 0.08 * listen
        wrist.rotation.y += d * (1.18 * raise + 0.81 * appeal)
        wrist.rotation.z -= d * 0.13 * raise
        wrist.rotation.x += accent - 0.2 * appeal
      }
    })
  }
  return { locations, update }
}

// Middle-distance figures use the same changing body and dye recipes as
// the Lab. All heads and torsos in a section share one skinned draw.
function section(group) {
  const b = new Batch(),
    bones = [new T.Bone()],
    people = [],
    indices = [],
    weights = []
  const count = () => (b.bins.get('base')?.pos.length || 0) / 3
  function bind(start, end, bone) {
    for (let i = start; i < end; i++) {
      indices.push(bone, 0, 0, 0)
      weights.push(1, 0, 0, 0)
    }
  }
  function add(x, y, z, yaw, d, seated, r) {
    const h = d.height * 0.01,
      headScale = 0.55 + (0.45 * h) / 1.73
    const neck = h - 0.222 * headScale
    const hip = seated ? 0.516 : h * (0.511 + 0.019 * d.legs)
    const rise = neck - h * (0.511 + 0.019 * d.legs)
    const tilt = seated ? 0.105 + 0.13 * r() : 0.046 * d.stoop
    const a = new T.Bone(),
      c = new T.Bone()
    a.position.set(x, y + hip, z)
    a.rotation.y = yaw
    c.position.set(0, rise, 0.016)
    a.add(c)
    const idx = bones.length
    bones.push(a, c)
    people.push({
      a,
      c,
      yaw,
      tilt,
      look: atan2(-x, -1.2 - z),
      pitch: T.MathUtils.clamp(
        atan2(y + hip + rise + 0.09 - (deck + 1.5), Math.hypot(x, z + 1.2)),
        -0.38,
        0.53,
      ),
      phase: r() * 25,
      rate: 0.68 + r() * 0.52,
    })
    const size = 1 + (1.69 - h) * 0.18
    const hips = size * (0.165 + 0.023 * d.hips + 0.015 * d.weight)
    const f = 1 + 0.144 * d.limbs + 0.082 * d.weight
    const start = count()
    b.local(x, y + hip, z, yaw, () => {
      lowerBody(b, d, hip, hips, seated, f, r)
      const waist = count()
      bind(start, waist, 0)
      torso(b, d, rise, hips, seated, f, r)
      const collar = count()
      bind(waist, collar, idx)
      b.local(0, rise, 0.016, 0, () => {
        b.frame.scale(new T.Vector3(headScale, headScale, headScale))
        face(b, d, r)
      })
      bind(collar, count(), idx + 1)
    })
  }
  function bake() {
    if (!count()) return
    const mesh = new T.Group()
    b.finish(mesh, {
      base: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.91, side: T.DoubleSide }),
    })
    const { geometry, material } = mesh.children[0]
    geometry.setAttribute('skinIndex', new T.Uint16BufferAttribute(indices, 4))
    geometry.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
    const patch = new T.SkinnedMesh(geometry, material)
    for (const { a } of people) bones[0].add(a)
    patch.add(bones[0])
    patch.bind(new T.Skeleton(bones))
    geometry.computeBoundingSphere()
    patch.boundingSphere = geometry.boundingSphere.clone()
    patch.boundingSphere.radius += 1
    patch.castShadow = patch.receiveShadow = true
    group.add(patch)
  }
  function update(t) {
    for (const { a, c, yaw, tilt, look, phase, rate, pitch } of people) {
      const q = rate * t + phase,
        shift = sin(q * 0.76),
        lean = sin(q * 0.41)
      const target = atan2(sin(look - yaw), cos(look - yaw))
      const turn = sin(0.63 * q) * ease(sin(0.899 * q), 0.43, 0.98)
      a.rotation.set(
        tilt + 0.018 * shift + 0.026 * lean,
        yaw + 0.039 * lean + 0.051 * turn,
        0.038 * cos(0.82 * q),
        'YXZ',
      )
      c.rotation.set(
        pitch - tilt * 0.88 + 0.042 * shift + 0.03 * sin(1.7 * q),
        min(0.72, max(-0.72, target)) * 0.84 + 0.41 * turn + 0.082 * sin(0.69 * q),
        0.053 * lean,
      )
    }
  }
  return { add, bake, update }
}

function lowerBody(b, d, hip, w, seated, f, r) {
  const foot = seated ? 0.34 : 0
  const leg = seated ? 0.39 : hip * 0.54,
    ankle = 0.075 - hip
  const hem = ankle + 0.036 * r()
  const [, , cloth, , stocking] = d.colors
  const a = 0.111 + 0.029 * r()
  for (const s of steps) {
    const x = a * s,
      z = foot + (seated ? 0.051 : 0.07) * s
    b.ball(x, 0.038 - hip, 0.05 + z, 0.122, 0.082, 0.263, leather, [0, 0.115 * s, 0], 6)
    b.ball(x, 0.022 - hip, 0.05 + z, 0.123, 0.044, 0.269, sole, [0, 0.115 * s, 0], 6)
    if (d.female) {
      b.cyl(x, ankle + 0.052, z, 0.044, 0.037, 0.182, stocking, 7)
      continue
    }
    const knee = leg - hip
    const stockings = d.shoes === 'boots' ? leather : stocking
    rings(
      b,
      8,
      [
        [ankle - 0.046, 0.049, 0.05, x, z],
        [ankle + 0.072, 0.04, 0.047, x, z],
        [knee - 0.124, 0.06 * f, 0.071 * f, x, foot - 0.019],
        [knee - 0.036, 0.054 * f, 0.058 * f, x, foot],
        [knee + 0.091, 0.061 * f, 0.061 * f, x, foot],
      ],
      stockings,
    )
    if (seated) {
      sweep(
        b,
        [
          [x, knee, 0.335, 0.058],
          [x, knee + 0.064, 0.343, 0.081],
          [s * w * 0.52, -0.009, 0.245, 0.096 * f],
          [s * w * 0.5, 0.02, 0, 0.107 * f],
          [s * w * 0.49, 0.02, -0.114, 0.072],
        ],
        cloth,
        9,
        [1, 0, 0],
      )
    } else {
      const puff = d.breeches === 'trunk',
        length = puff ? -0.21 : knee + 0.035
      rings(
        b,
        10,
        [
          [knee - 0.012, 0.057 * f, 0.063 * f, x],
          [length, 0.078 * f, 0.087 * f, x],
          [length * 0.8, (puff ? 0.118 : 0.095) * f, (puff ? 0.147 : 0.115) * f, x],
          [-0.057, 0.11 * f, 0.131 * f, 0.085 * s],
          [0.04, 0.098 * f, 0.118 * f, 0.087 * s],
        ],
        cloth,
      )
      rings(
        b,
        8,
        [
          [knee - 0.021, 0.058 * f, 0.063 * f, x],
          [knee, 0.06 * f, 0.065 * f, x],
        ],
        tint(cloth, 0.77),
      )
    }
  }
  if (d.female) {
    const profile = seated
      ? [
          [hem, 0.236, 0.155, 0, 0.356, 0.68],
          [-0.153, 0.225, 0.196, 0, 0.309],
          [-0.012, 0.22, 0.26, 0, 0.167],
          [0.047, w * 1.14, 0.224, 0, 0.09],
          [0.103, w, 0.128],
        ]
      : [
          [hem, 0.304, 0.251, 0, 0.017, 0.65],
          [hem + 0.032, 0.304, 0.254],
          [-0.41, 0.26, 0.23, 0, 0, 0.97],
          [-0.058, w * 1.18, 0.16],
          [0.047, w * 1.04, 0.109],
        ]
    rings(b, 22, profile, cloth, ([x, y, z, l], a, s, c, j) => [
      x * (1 + 0.065 * cos(11 * a)),
      y,
      z + 0.015 * c * cos(11 * a),
      l * (1 + 0.15 * cos(11 * a)),
    ])
    if (!seated && d.apron !== 'none') {
      const apron = d.apron === 'linen' ? linen : leather
      sheet(
        b,
        20,
        5,
        (u, v) => {
          const angle = (u - 0.5) * 1.72,
            k = cos(31 * u + 0.37 * v)
          const rad = 0.234 - 0.101 * v + 0.004 * k
          const y = hem + 0.103 + (0.063 - hem - 0.103) * v + 0.009 * k * (1 - v)
          const front =
            y < -0.4 ? 0.275 + 0.007 * k : y < -0.02 ? 0.177 - 0.225 * y + 0.009 * k : 0.155 + 0.003 * k
          return [(rad + 0.073 - 0.038 * v) * sin(angle), y, front * cos(angle), 0.88 + 0.133 * k]
        },
        apron,
      )
    }
  }
}

function torso(b, d, rise, hip, seated, f, r) {
  const [body, sleeve, , trim] = d.colors
  const chest = 0.17 + 0.029 * d.weight + 0.02 * d.shoulders
  const waist = 0.144 + 0.038 * d.weight + 0.026 * d.waist
  const depth = 0.11 + 0.031 * d.weight + 0.024 * d.waist
  const shoulder = rise - 0.166
  const long = d.outfit === 'coat' && !seated
  const shirt = d.outfit === 'shirt'
  const cloth = tint(body, 0.79)
  const linenC = tint(linen, 1 - 0.26 * d.wear)
  rings(
    b,
    12,
    [
      [long ? -0.334 : -0.058, hip * (long ? 1.51 : 1.23), long ? 0.203 : 0.146, 0, 0, 0.68],
      [0.03, hip * 1.17, 0.136],
      [0.093, waist, depth],
      [0.178, waist + 0.011, depth + 0.019, 0, 0.012],
      [shoulder - 0.14, chest * 1.025, 0.129 * f, 0, 0.012],
      [shoulder - 0.036, chest * 1.15, 0.119 * f],
      [shoulder + 0.035, chest + 0.013, 0.094],
      [rise - 0.083, 0.061, 0.064, 0, 0, 0.7],
    ],
    body,
  )
  rings(
    b,
    12,
    [
      [0.057, (waist + hip * 1.17) / 2 + 0.008, (depth + 0.136) / 2 + 0.009],
      [0.093, waist + 0.008, depth + 0.007],
    ],
    leather,
  )
  b.box(0, 0.078, depth + 0.009, 0.055, 0.031, 0.012, trim)
  if (!shirt) {
    for (let i = 0; i < 4; i++) {
      const y = 0.148 + (i * (shoulder - 0.15)) / 4
      b.oval(0, y, i === 0 ? depth + 0.031 : 0.126 * f + 0.013, 0.018, 0.018, 0.015, trim)
    }
  }
  rings(
    b,
    8,
    [
      [rise - 0.111, 0.058, 0.057],
      [rise + 0.035, 0.061, 0.057, 0, 0.01],
    ],
    tint(d.skin, 0.62),
  )
  if (d.collar === 'ruff') {
    rings(
      b,
      32,
      [
        [rise - 0.083, 0.066],
        [rise - 0.079, 0.135],
        [rise - 0.037, 0.13],
        [rise - 0.043, 0.064],
      ],
      linenC,
      ([x, y, z], a, s, c, j) => [x, y + sin(16 * a + 0.5) * 0.017, z + 0.008, 0.9 + 0.16 * cos(16 * a)],
    )
  } else if (d.collar === 'band') {
    rings(
      b,
      12,
      [
        [rise - 0.144, 0.135, 0.125],
        [rise - 0.073, 0.082, 0.083],
        [rise - 0.059, 0.061, 0.066],
      ],
      linenC,
      ([x, y, z], a, s, c, j) => [x, y - (j === 0 ? 0.035 : 0.003) * c, z + 0.009, 0.89 + 0.11 * c],
    )
  } else {
    for (const s of steps)
      b.box(0.047 * s, rise - 0.118, 0.084, 0.063, 0.091, 0.018, linenC, [-0.61, 0.43 * s, -s * 0.33])
  }
  const stance = r()
  for (const s of steps) {
    const span = max(chest + 0.033, waist + 0.046, hip + 0.035)
    const elbowX = s * (span + 0.037 + 0.022 * r()),
      elbowZ = (seated ? 0.055 : 0) + 0.05 * (r() - 0.5)
    const crossed = stance < 0.23 && !seated
    const offered = seated || crossed || (stance > 0.69 && s < 0)
    const handX = offered ? (seated ? 0.072 * s : crossed ? -0.009 * s : 0.079 * s) : s * (span + 0.047)
    const handZ = seated ? 0.278 : offered ? 0.219 : 0.078
    const handY = seated ? 0.153 : crossed ? 0.246 + 0.035 * s : offered ? 0.126 : shoulder - 0.559
    const elbowY = offered ? shoulder - 0.257 : shoulder - 0.277
    const A = new T.Vector3(elbowX, elbowY, elbowZ),
      B = new T.Vector3(handX, handY, handZ)
    const path = (u, rad) => [...A.clone().lerp(B, u).toArray(), rad * f]
    sweep(
      b,
      [
        [s * (chest - 0.032), shoulder + 0.015, 0, 0.043 * f],
        [s * (span - 0.029), shoulder + 0.006, 0, 0.068 * f],
        [s * span, shoulder - 0.036, 0, 0.076 * f],
        [s * (span + 0.009), shoulder - 0.113, 0, 0.075 * f],
        [elbowX, elbowY + 0.034, elbowZ, 0.057 * f],
        path(0.05, 0.057),
        path(0.17, 0.054),
        path(0.61, 0.049),
        path(1, 0.035),
      ],
      sleeve,
      8,
      [1, 0, 0],
    )
    sweep(b, [path(0.902, 0.042), path(0.993, 0.039)], linenC, 7, [1, 0, 0])
    const palm = A.clone().lerp(B, 1.13),
      fingers = A.clone().lerp(B, 1.36)
    fingers.x -= s * (offered ? 0.001 : 0.013)
    fingers.y -= offered ? 0.012 : 0
    sweep(
      b,
      [
        path(0.94, 0.025),
        [...palm.toArray(), 0.034],
        [...fingers.toArray(), 0.023],
        [fingers.x - 0.004 * s, fingers.y - 0.009, fingers.z, 0.011],
      ],
      d.skin,
      7,
      [1, 0, 0],
    )
    b.ball(
      palm.x - 0.023 * s,
      palm.y + 0.005,
      palm.z + 0.018,
      0.032,
      0.053,
      0.031,
      tint(d.skin, 0.88),
      [0.35, 0.14, -s * 0.16],
      5,
    )
    if (d.outfit === 'velvet' || d.outfit === 'doublet' || d.outfit === 'gown') {
      b.ball(s * span, shoulder - 0.009, 0, 0.176 * f, 0.142 * f, 0.201 * f, cloth)
      b.ball(s * span, shoulder - 0.038, 0, 0.17 * f, 0.032 * f, 0.193 * f, trim)
    }
  }
}

function face(b, d, r) {
  const skin = d.skin,
    hair = d.hair,
    hat = d.hatColor
  const width = 0.087 + 0.01 * d.faceWidth + 0.005 * d.weight
  const jaw = 0.069 + 0.011 * d.jaw
  const dark = tint(hair, 0.45)
  rings(
    b,
    12,
    [
      [-0.024, 0.016, 0.021, 0, 0.07, 0.64],
      [-0.01, jaw * 0.76, 0.071, 0, 0.035, 0.82],
      [0.032, jaw * 1.07, 0.091, 0, 0.019],
      [0.072, width, 0.101, 0, 0.014],
      [0.116, width * 0.98, 0.109, 0, 0.004, 0.8],
      [0.177, width * 0.88, 0.082],
      [0.207, 0.028],
    ],
    skin,
  )
  const nose = 0.126 + 0.009 * d.nose
  b.oval(0, 0.074, nose - 0.009, 0.031, 0.074, 0.046, tint(skin, 0.91), [-0.235, 0, 0])
  b.ball(0, 0.031, 0.109, 0.052, 0.008, 0.011, blend(skin, 0x692f26, 0.6), null, 5)
  for (const s of steps) {
    b.ball(s * width, 0.066, 0.002, 0.039, 0.059, 0.03, tint(skin, 0.87), null, 5)
    const x = s * (0.034 + 0.002 * d.eyes)
    b.ball(x, 0.089, 0.102, 0.032, 0.012, 0.012, tint(skin, 1.6), null, 5)
    b.ball(x, 0.089, 0.107, 0.015, 0.013, 0.011, 0x332326, null, 5)
    b.rod([s * 0.016, 0.108, 0.11], [s * 0.054, 0.108 + d.brow * 0.005, 0.094], 0.005, dark, 4, 0.003)
  }
  if (d.hairStyle === 'wave' || d.hairStyle === 'curl') {
    for (let i = -2; i <= 2; i++) {
      const x = i * 0.043
      b.ball(
        x,
        0.143 + 0.009 * sin(4 * i),
        0.1 - 0.076 * Math.pow(i / 2, 2),
        0.067,
        0.04,
        0.058,
        tint(hair, 1 + 0.12 * sin(i)),
        [0, 0.36 * i, -0.07 * i],
        5,
      )
    }
  }
  if (d.beard !== 'clean' && d.beard !== 'shadow') {
    for (const s of steps) b.rod([0, 0.047, 0.116], [s * 0.043, 0.029, 0.099], 0.008, hair, 5, 0.0065)
    if (d.beard !== 'moustache') {
      const length = d.beard === 'pointed' ? 0.098 : d.beard === 'full' ? 0.064 : 0.037
      rings(
        b,
        8,
        [
          [-length, 0.009, 0.011, 0, 0.078],
          [-length * 0.63, jaw * 0.74, 0.058, 0, 0.054],
          [0.006, jaw, 0.079, 0, 0.043],
          [0.031, jaw * 0.95, 0.071, 0, 0.032],
        ],
        hair,
      )
    }
  }
  const coif = d.hat === 'coif' || d.hat === 'hood'
  const hairLength = coif ? 0.052 : d.hairStyle === 'wave' ? -0.048 : -0.006
  rings(
    b,
    14,
    [
      [hairLength, width * 1.12, 0.09, 0, -0.032, 0.74],
      [0.063, width * 1.22, 0.113, 0, -0.024],
      [0.122, width * 1.19, 0.129, 0, -0.016],
      [0.171, width * 1.08, 0.113],
      [0.21, 0.063, 0.068],
      [0.222, 0],
    ],
    hair,
    ([x, y, z], a, s, k, j) => [
      x,
      y + max(0, k + 0.01) * [0.14 - hairLength, 0.081, 0.026, 0, 0, 0][j],
      z,
      0.94 + 0.09 * sin(a * 7 + 1),
    ],
  )
  if (coif) {
    const fine = d.hat === 'hood'
    const cloth = fine ? hat : linen
    rings(
      b,
      14,
      [
        [fine ? -0.117 : 0.002, fine ? 0.149 : 0.102, 0.128, 0, -0.059],
        [0.081, 0.117, 0.132, 0, -0.036],
        [0.159, 0.115, 0.129, 0, -0.024],
        [0.208, 0.088, 0.117, 0, -0.028],
        [0.236, 0.013, 0.024],
      ],
      cloth,
      ([x, y, z], a, s, k, j) => [
        x,
        y + [fine ? 0.299 : 0.143, 0.075, 0.01, 0, 0][j] * max(k, 0),
        z,
        0.88 + 0.12 * cos(7 * a),
      ],
    )
    if (!fine) b.ball(0, 0.067, -0.135, 0.142, 0.141, 0.125, linen, null, 6)
  } else if (d.hat === 'flat') {
    rings(
      b,
      12,
      [
        [0.115, 0.114, 0.125],
        [0.128, 0.168, 0.179, 0, 0.008],
        [0.186, 0.17, 0.166, 0.017],
        [0.219, 0.107, 0.106, 0.023],
        [0.222, 0],
      ],
      hat,
      ([x, y, z], a) => [x, y + 0.092 * x, z, 0.89 + 0.12 * cos(a * 6)],
    )
  } else if (d.hat === 'felt') {
    b.cyl(0, 0.146, 0, 0.179, 0.185, 0.014, hat, 14)
    b.cyl(0, 0.197, 0, 0.1, 0.126, 0.121, hat, 12)
    b.cyl(0, 0.163, 0, 0.124, 0.128, 0.028, tint(d.colors[2], 0.6), 12)
  } else if (d.hat === 'bonnet') {
    rings(
      b,
      12,
      [
        [0.101, 0.108, 0.119, 0, -0.006],
        [0.114, 0.119, 0.136, 0, -0.009],
        [0.173, 0.111, 0.123],
        [0.223, 0.057, 0.07],
        [0.236, 0],
      ],
      hat,
      ([x, y, z, l], a, s, k, j) => [
        x,
        y + j * 0.006 * k + 0.023 * max(0, k) * (1 - j / 4),
        z,
        0.91 + 0.1 * sin(a * 5),
      ],
    )
  }
}

// This spacing keeps routes for the visitor. It is no estimate of sales,
// audience capacity or the mix of bodies in any historical audience.
export function company(scene, plan) {
  const group = new T.Group()
  group.name = 'Playing day'
  scene.add(group)
  const shade = shadeBatch(group, plan)
  const cast = principals(group, shade)
  const obstacles = [],
    nearby = [],
    seats = []
  const yard = section(group),
    gallery = section(group)
  const r = random(15930201)
  const recipe = (rich) => {
    const female = r() < 0.36
    const outfit = pick(
      r,
      female
        ? rich
          ? ['waistcoat', 'gown', 'gown']
          : ['kirtle', 'waistcoat', 'kirtle']
        : rich
          ? ['doublet', 'coat', 'velvet', 'doublet']
          : ['coat', 'jerkin', 'jerkin', 'doublet', 'shirt', 'shirt'],
    )
    const d = redraw(roll[female ? 1 : 3], 'all', Math.floor(1e7 * r()), outfit)
    d.skin = pick(
      r,
      [0xedbb9a, 0xd5946b, 0xd18e6a, 0xcd9065, 0xe2af7a, 0xb0764e, 0xa56644, 0x744330, 0xe7b095, 0xc4805c],
    )
    d.colors = d.colors.map((c) => tint(c, 0.81 + 0.45 * r()))
    if (!female) d.hat = pick(r, ['none', 'flat', 'flat', 'bonnet', 'felt', 'bonnet', 'none'])
    if (d.hat === 'hood' || d.hat === 'felt') d.hatColor = tint(d.hatColor, 0.44)
    return d
  }
  function stand(x, z, role) {
    const y = plan.ground(x, z)
    if (!contains(plan.yard, x, z) || edge([x, z], plan.yard) < 0.68) return
    if (x < -3 && z > 3.4 && z < 5.53) return
    if (obstacles.some((p) => dist([x, z], p) < 0.745)) return
    const yaw = atan2(-x, -z - 1.2) + 0.4 * (r() - 0.5)
    shade.spot(x, z, 0.52)
    obstacles.push([x, z])
    if (role !== undefined) {
      const d = roll[role]
      const guest = makePerson(d.kind, d.slot, d)
      guest.root.position.set(x, y + 0.011, z)
      guest.root.rotation.y = yaw
      group.add(guest.root)
      nearby.push(guest)
    } else yard.add(x, y, z, yaw, recipe(false), false, r)
  }
  stand(-1.97, 6.59, 4)
  stand(2.31, 6.87, 14)
  stand(-1.88, 3.62, 8)
  stand(1.89, 2.81, 9)
  for (const s of steps) {
    for (let j = 0; j < 7; j++) {
      for (let i = 0; i < 4; i++) {
        if (r() > 0.93) continue
        const x = 1.861 + 0.876 * i + 0.38 * (r() - 0.5)
        const z = 0.955 + 0.944 * j + 0.528 * (r() - 0.5)
        stand(s * x, z)
      }
    }
    for (let i = 0; i < 6; i++) stand(s * (6.04 + 0.43 * r()), 0.19 + i * 1.02 + 0.48 * r())
  }
  const first = new Set()
  for (const { a, b, y, bay, tier } of plan.benches) {
    const key = bay + '-' + tier
    const front = !first.has(key)
    first.add(key)
    if (!front && r() > 0.24) continue
    const width = dist(a, b)
    const n = front ? Math.min(Math.floor(width / 0.68), 2 + (r() < 0.31 ? 1 : 0)) : 1
    const start = 0.361 + max(0, width - 0.72 - 0.672 * (n - 1)) * r()
    for (let i = 0; i < n; i++) {
      const [x, z] = mix(a, b, (start + 0.672 * i) / width)
      if (seats.some(([u, v, h]) => h === y && dist([u, v], [x, z]) < 0.591)) continue
      const yaw = atan2(-x, -z) + 0.106 * (r() - 0.5)
      seats.push([x, z, y])
      shade.spot(x, z, 0.415, y)
      gallery.add(x, y, z, yaw, recipe(tier < 2), true, r)
    }
  }
  shade.bake()
  yard.bake()
  gallery.bake()
  function update(t) {
    cast.update(t)
    nearby.forEach(({ update, head, root, profile }, i) => {
      update(t, 0.056, 0)
      const { x, y, z } = root.position
      head.rotation.x -= atan2(deck + 1.5 - profile.height * 0.0094 - y, Math.hypot(x, z + 1.2))
      head.rotation.y += 0.13 * sin(t * 0.73 + i)
    })
    yard.update(t)
    gallery.update(t)
  }
  update(0)
  return {
    group,
    update,
    obstacles,
    players: cast.locations,
    count: obstacles.length + seats.length + cast.locations.length,
  }
}
