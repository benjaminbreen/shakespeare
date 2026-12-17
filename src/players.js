// Local coordinates in metres, forward +Z. Grade each piece before binding
// it so a cuff, a wrist and the adjacent sleeve always share a moving joint.
import * as T from 'three'
import { Batch, group, tau, tint, raw } from './players/geometry.js'
import { rings, sweep, sheet } from './players/sculpt.js'
import { makeTraits, lockMaterial, fibres } from './players/likeness.js'
import { portrait } from './players/portrait.js'
import { random } from './players/random.js'
import { hideContacts } from './players/contacts.js'
import { aimShoe, restingHeading, restingLead, restingStance } from './players/footing.js'

const { sin, cos, PI, abs, pow, min, max } = Math
const lerp = (a, b, t) => a + (b - a) * t
const sides = [-1, 1]
const linen = 0xffefcc,
  brass = 0xe0aa52,
  boot = 0x3f2521,
  sole = 0x201722,
  saddle = 0xb26733
const materials = { base: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86 }) }
const dressMaterial = materials.base.clone()
dressMaterial.side = T.DoubleSide

import { headwear } from './players/caps.js'
import { top, sleeve, hose, skirt } from './players/wardrobe.js'
import { forGame } from './people.js'

dressMaterial.onBeforeCompile = (s) => {
  s.vertexShader =
    'varying vec3 fabric;\n' +
    s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfabric=position;')
  s.fragmentShader =
    'varying vec3 fabric;\n' +
    s.fragmentShader.replace(
      '#include <color_fragment>',
      `
   #include <color_fragment>
   vec2 stitch=vec2(fabric.x+fabric.z*.72,fabric.y)*930.;
   float thread=sin(stitch.x)*cos(stitch.y)+sin(stitch.y*.51)*.75;
   float aa=1.-smoothstep(.42,2.7,length(fwidth(stitch)));
   float grain=sin(dot(floor(stitch*.175),vec2(93.7,29.3)));
   diffuseColor.rgb*=1.+.041*thread*aa+.043*grain*(1.-smoothstep(1.,7.,length(fwidth(stitch))));
 `,
    )
  fibres(s, 0.86)
}
function band(b, y, x, z, h, c, offset = 0) {
  rings(
    b,
    20,
    [
      [y - h / 2, x, z, 0, offset],
      [y, x + 0.001, z + 0.001, 0, offset],
      [y + h / 2, x, z, 0, offset],
    ],
    c,
  )
}
function carved(b, c, levels, count = 12, folds = 6, depth = 0.03) {
  rings(b, count, levels, c, ([x, y, z, l], a, s, k, j, v) => {
    const f = sin(folds * a + v * 1.3)
    return [x * (1 + f * depth), y, z * (1 + f * depth), l * (0.94 + 0.08 * f)]
  })
}

function palm(b, d, skin) {
  carved(
    b,
    skin,
    [
      [-0.099, 0.018, 0.032],
      [-0.074, 0.024, 0.044],
      [-0.034, 0.025, 0.036],
      [0.008, 0.024, 0.03],
      [0.029, 0.017, 0.018],
    ],
    10,
  )
  for (let i = 0; i < 4; i++) {
    const z = 0.031 - 0.02 * i,
      h = 0.156 - 0.008 * abs(i - 1) - 0.009 * (i === 3)
    sweep(
      b,
      [
        [0, -0.076, z, 0.011],
        [0.001, -0.1, z, 0.011],
        [-d * 0.008, -0.129, z - 0.002, 0.01],
        [-d * 0.021, -h, z - 0.004, 0.008],
        [-d * 0.026, -h - 0.002, z - 0.004, 0.002],
      ],
      skin,
      6,
    )
  }
  sweep(
    b,
    [
      [-d * 0.009, -0.029, 0.017, 0.017],
      [-d * 0.018, -0.045, 0.037, 0.016],
      [-d * 0.023, -0.071, 0.048, 0.013],
      [-d * 0.028, -0.086, 0.043, 0.01],
      [-d * 0.03, -0.089, 0.043, 0.004],
    ],
    skin,
    7,
  )
}

function calf(b, c, style, side) {
  const high = style === 'boots'
  if (high) c = 0x503223
  rings(
    b,
    18,
    // The calf is fuller on the inside lower down. The line from the
    // kneecap to the ankle stays much straighter than the back of the leg.
    [
      [-0.446, 0.033, 0.037],
      [-0.41, 0.036, 0.04, 0, -0.002],
      [-0.392, 0.037, 0.041, 0, -0.003],
      [-0.36, 0.035, 0.041, side * 0.002, -0.002],
      [-0.298, 0.041, 0.049, side * 0.001, -0.005],
      [-0.245, 0.051, 0.062, side * -0.001, -0.011],
      [-0.196, 0.059, 0.071, side * -0.002, -0.015],
      [-0.152, 0.062, 0.074, 0, -0.015],
      [-0.123, 0.061, 0.071, side * 0.002, -0.011],
      [-0.095, 0.057, 0.065, side * 0.003, -0.008],
      [-0.072, 0.054, 0.06, side * 0.002, -0.004],
      [-0.043, 0.052, 0.057, 0, 0.001],
      [-0.015, 0.055, 0.059, 0, 0.004],
      [0.007, 0.055, 0.058, 0, 0.006],
      [0.031, 0.046, 0.046],
      [0.052, 0.02],
      [0.058, 0],
    ],
    c,
  )
  if (high) {
    rings(
      b,
      18,
      [
        [-0.434, 0.056, 0.079, 0, 0.01],
        [-0.392, 0.047, 0.064],
        [-0.372, 0.053, 0.065],
        [-0.327, 0.053, 0.066],
        [-0.242, 0.069, 0.08],
        [-0.14, 0.064, 0.075],
        [-0.092, 0.08, 0.082],
        [-0.089, 0.07, 0.074],
      ],
      c,
    )
    band(b, -0.129, 0.073, 0.082, 0.055, tint(c, 1.19))
    band(b, -0.152, 0.074, 0.083, 0.007, tint(c, 0.55))
    for (let i = 0; i < 3; i++) band(b, -0.38 + i * 0.021, 0.054, 0.067, 0.011, tint(c, 0.77))
  } else band(b, -0.072, 0.058, 0.064, 0.017, tint(c, 0.77), -0.004)
}
function shoe(b, style) {
  rings(
    b,
    18,
    [
      [-0.079, 0, 0, 0, 0.049],
      [-0.079, 0.054, 0.133, 0, 0.057],
      [-0.063, 0.057, 0.136, 0, 0.057],
      [-0.059, 0.056, 0.135, 0, 0.057],
    ],
    sole,
  )
  rings(
    b,
    18,
    [
      [-0.062, 0.056, 0.135, 0, 0.057],
      [-0.036, 0.055, 0.131, 0, 0.057],
      [-0.022, 0.052, 0.099, 0, 0.034],
      [0.009, 0.047, 0.072, 0, 0.011],
      [0.035, 0.042, 0.047, 0, -0.003],
      [0.039, 0.033, 0.043],
    ],
    boot,
  )
  if (style !== 'ties') return
  band(b, 0.026, 0.045, 0.053, 0.011, 0x66382a)
  for (const d of sides) b.rod([0, 0.005, 0.076], [d * 0.038, 0.013, 0.089], 0.007, 0x795037)
  b.ball(0, 0.007, 0.076, 0.019, 0.019, 0.02, 0xb98946)
}

function bag(b) {
  // Saddle leather, a pressed flap, brass rivets, papers and a cut goose quill.
  b.box(0, 0, 0, 0.258, 0.208, 0.084, 0x874127)
  b.box(0, 0.087, -0.005, 0.234, 0.056, 0.053, 0xffedbc)
  b.box(0, 0.021, -0.049, 0.262, 0.151, 0.021, saddle)
  b.box(0, 0.086, 0, 0.261, 0.032, 0.092, saddle)
  b.box(0, -0.055, -0.065, 0.032, 0.091, 0.011, boot)
  for (const d of sides) {
    b.rod([d * 0.119, -0.048, -0.061], [d * 0.119, 0.093, -0.061], 0.0037, 0xf4bc75)
    b.ball(d * 0.115, -0.035, -0.064, 0.012, 0.012, 0.012, brass)
  }
  b.rod([-0.117, -0.044, -0.061], [0.117, -0.044, -0.061], 0.0035, 0xf4bc75)
  b.box(0, -0.059, -0.073, 0.041, 0.028, 0.009, brass)
  b.box(0, -0.059, -0.079, 0.028, 0.016, 0.006, boot)
  b.rod([-0.07, 0.061, -0.005], [-0.189, 0.448, -0.055], 0.0039, linen)
  for (const d of sides) {
    sheet(
      b,
      3,
      28,
      (u, v, i, j) => {
        const r = 0.028 * u * d * sin(PI * v) ** 0.66 * (j % 6 === 3 ? 0.64 : 1)
        return [
          -0.108 - 0.079 * v + r,
          0.181 + 0.267 * v + 0.31 * r + 0.022 * u,
          -0.02 - 0.035 * v + 0.022 * r + 0.006 * u,
          d === 1 ? 0.94 : 0.78,
        ]
      },
      0xfff4ca,
    )
  }
}

function strap(b) {
  for (const front of [1, -1]) {
    const path =
      front === 1
        ? [
            [0.168, 0.49, 0.051],
            [0.114, 0.401, 0.106],
            [0, 0.302, 0.155],
            [-0.1, 0.207, 0.129],
            [-0.149, 0.128, 0.088],
            [-0.176, 0.08, 0],
          ]
        : [
            [0.168, 0.49, 0.055],
            [0.16, 0.513, -0.023],
            [0.118, 0.419, -0.104],
            [0, 0.305, -0.143],
            [-0.134, 0.166, -0.077],
            [-0.18, 0.083, -0.023],
          ]
    const p = new T.CatmullRomCurve3(path.map((a) => new T.Vector3(...a)))
    sheet(
      b,
      6,
      24,
      (u, v, i) => {
        const t = p.getPoint(v),
          q = p.getTangent(v)
        const d = new T.Vector3(q.y, -q.x, 0).normalize().multiplyScalar((u - 0.5) * 0.045)
        t.add(d)
        return [t.x, t.y, t.z + front * 0.006, i === 1 || i === 5 ? 1.43 : 0.8]
      },
      saddle,
    )
  }
  b.box(0.065, 0.356, 0.147, 0.052, 0.035, 0.012, brass, [0, 0, 0.72])
  b.box(0.065, 0.356, 0.154, 0.04, 0.022, 0.005, boot, [0, 0, 0.72])
}

function rig(root, fit) {
  const bones = [],
    indices = [],
    weights = [],
    b = new Batch()
  let last = 0
  function part(parent, x, y, z, name, draw) {
    const n = new T.Bone()
    n.position.set(x, y, z)
    n.name = name
    parent.add(n)
    const k = bones.push(n) - 1
    const pos = n.getWorldPosition(new T.Vector3())
    b.frame.makeTranslation(pos.x, pos.y, pos.z)
    draw(b)
    const bin = b.bins.get('base')
    const count = (bin?.pos.length || 0) / 3
    if (count > last) fit(name, bin, pos, last * 3)
    // Keep the waist of a long garment on the torso as its hem swings.
    const upper = name === 'Skirt' ? bones.findIndex((bone) => bone.name === 'Doublet') : -1
    for (; last < count; last++) {
      const bind = upper < 0 ? 0 : T.MathUtils.smoothstep(bin.pos[last * 3 + 1] - pos.y, -0.1, 0.055)
      indices.push(k, upper < 0 ? 0 : upper, 0, 0)
      weights.push(1 - bind, bind, 0, 0)
    }
    return n
  }
  function finish() {
    const bin = b.bins.get('base')
    const geo = raw(bin.pos, bin.uv, bin.index, bin.norm)
    geo.setAttribute('color', new T.Float32BufferAttribute(bin.color, 3))
    geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(indices, 4))
    geo.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
    const mesh = new T.SkinnedMesh(geo, dressMaterial)
    root.add(mesh)
    root.updateMatrixWorld(true)
    mesh.bind(new T.Skeleton(bones))
    mesh.castShadow = mesh.receiveShadow = true
    mesh.boundingSphere = new T.Sphere(new T.Vector3(0, 0.9, 0), 1.25)
    mesh.name = 'Costume'
  }
  return { part, finish }
}

function tailor(d, shape) {
  const { breadth, bulk, waist, hipSpan, arm, leg, torso, hatSize, calfScale, compact } = shape
  const slide = (a, b, t) => lerp(a, b, T.MathUtils.smoothstep(t, 0, 1))
  return function fit(name, g, pos, first) {
    const { pos: q, norm: n } = g
    for (let k = first; k < q.length; k += 3) {
      const y = q[k + 1] - pos.y,
        z = q[k + 2] - pos.z
      let xScale = 1,
        yScale = 1,
        zScale = 1,
        dy = 0
      if (name === 'Doublet' || name === 'Skirt' || name === 'Hips') {
        const middle = slide(hipSpan, waist, (y + 0.01) / 0.119)
        const taper = slide(middle, bulk, (y - 0.145) / 0.18)
        const shoulders = slide(taper, breadth, (y - 0.3) / 0.115)
        xScale = slide(shoulders, 1 + 0.045 * d.weight + 0.37 * compact, (y - 0.455) / 0.098)
        zScale = slide(
          slide(hipSpan, z > 0 ? waist * 1.06 : waist * 0.95, (y + 0.015) / 0.126),
          bulk,
          (y - 0.17) / 0.206,
        )
        zScale = slide(zScale, 1 + 0.04 * d.weight + 0.37 * compact, (y - 0.39) / 0.152)
        if (z > 0) {
          const belly = max(0, 0.15 * d.waist + 0.12 * d.weight)
          zScale += belly * slide(0, 1, y / 0.121) * slide(1, 0, (y - 0.15) / 0.18)
        }
        yScale = y < 0 ? leg : torso
        if (name === 'Skirt') {
          const skirtBottom = T.MathUtils.smoothstep(-y, 0, 0.79)
          xScale = lerp(xScale, 1 + 0.095 * d.hips + 0.036 * d.weight, skirtBottom)
          zScale = lerp(zScale, 1 + 0.096 * d.hips + 0.044 * d.weight, skirtBottom)
        }
      } else if (name === 'Head') {
        xScale = yScale = zScale = hatSize
      } else if (name === 'Wrist') {
        xScale = zScale = 1 + d.limbs * 0.102 + compact * 0.35
      } else if (name === 'Shoulder' || name === 'Elbow') {
        xScale = zScale = arm
      } else if (name === 'Thigh') {
        const thigh = 0.985 + 0.076 * d.hips + 0.113 * d.weight + 0.066 * d.limbs + 0.36 * compact
        const towardKnee = (-y - 0.18) / 0.23
        xScale = slide(thigh, calfScale, towardKnee)
        zScale = slide(thigh + 0.015 - 0.065 * d.hips, calfScale, towardKnee)
        yScale = leg
      } else if (name === 'Knee') {
        // Widen the muscle without widening the ankle out of its shoe.
        xScale = zScale = slide(calfScale, 1 + (calfScale - 1) * 0.42, (-y - 0.22) / 0.181)
        yScale = leg
      }
      q[k] = pos.x + (q[k] - pos.x) * xScale
      q[k + 1] = pos.y + y * yScale + dy
      q[k + 2] = pos.z + z * zScale
      n[k] /= xScale
      n[k + 1] /= yScale
      n[k + 2] /= zScale
    }
  }
}
export function makePerson(kind, seed = 1, profile = forGame(kind, seed), fine = false, workshop = false) {
  const root = new T.Group()
  root.name = kind
  const will = kind === 'will',
    female = profile.female,
    actor = kind === 'player'
  const rng = random(profile.slot + 286)
  const d = { ...profile, seed: profile.slot }
  const { colors } = d
  const traits = makeTraits(profile)
  const skin = traits.skin
  // Shorter adults have substantial heads, wrists and ribcages at the
  // smaller scale. Grade them separately from the length of the bones.
  const height = profile.height / 177.5
  const compact = 1 - height
  const breadth = 0.905 + 0.148 * d.shoulders + 0.054 * d.weight + 0.315 * compact
  const waist = min(1.47, 1 + 0.207 * d.waist + 0.225 * d.weight + 0.45 * compact)
  const bulk = 0.994 + 0.17 * d.weight + 0.045 * d.shoulders + 0.42 * compact
  const hipSpan = 0.958 + 0.175 * d.hips + 0.105 * d.weight + 0.37 * compact
  const arm = 0.941 + 0.126 * d.limbs + 0.084 * d.weight + 0.395 * compact
  const calfScale = 1.01 + 0.105 * d.limbs + 0.074 * d.weight + 0.375 * compact
  const headSize = 1 + 0.56 * compact
  const leg = 0.96 + 0.053 * d.legs - 0.114 * compact,
    L = 0.438 * leg,
    hip = 2 * L + 0.079
  const torso = 1 - (hip - 0.936 + 0.177 * (headSize - 1)) / 0.639
  const hatSize = headSize + 0.028 * d.faceWidth
  const { part, finish } = rig(
    root,
    tailor(d, { breadth, bulk, waist, hipSpan, arm, leg, torso, hatSize, calfScale, compact }),
  )
  const hips = part(root, 0, hip, 0, 'Hips', (b) => {
    b.ball(0, 0.004, 0, 0.351, 0.228, 0.231, colors[2])
  })
  const spine = part(hips, 0, 0, 0, 'Doublet', (b) => {
    top(b, d)
    if (will && !workshop) strap(b)
  })
  const satchel = will && !workshop && part(hips, -0.135 * hipSpan, 0.016, -0.156 * hipSpan, 'Satchel', bag)
  const gown =
    (female || d.outfit === 'coat' || d.apron !== 'none') && part(hips, 0, 0, 0, 'Skirt', (b) => skirt(b, d))
  const drop = d.collar === 'open' ? 0.028 : d.collar === 'band' ? 0.017 : 0
  const head = part(spine, 0, 0.639 * torso - drop, 0.023, 'Head', (b) => headwear(b, d))
  const face = group(head)
  face.scale.set(0.513 * headSize, 0.54 * headSize, 0.527 * headSize)
  const express = portrait(
    face,
    materials,
    traits,
    {
      bare: d.hat === 'none',
      hat: ['flat', 'felt', 'bonnet'].includes(d.hat),
      veil: d.hat === 'coif' || d.hat === 'hood',
      cut: profile.seed % 3,
      hairMat: lockMaterial(materials, false),
    },
    fine || will,
  )
  const shoulderX = 0.197 * breadth
  const allowance = d.outfit === 'gown' ? 0.095 : d.outfit === 'waistcoat' ? 0.038 : 0
  const armOut =
    allowance +
    max(0.091, min(0.42, (max(0.165 * waist, 0.194 * hipSpan) + arm * 0.042 - shoulderX) / 0.41 + 0.073))
  const limbs = sides.map((side) => {
    const shoulder = part(spine, shoulderX * side, 0.45 * torso, 0, 'Shoulder', (b) =>
      sleeve(b, d, false, side),
    )
    const elbow = part(shoulder, 0, -0.309, 0, 'Elbow', (b) => sleeve(b, d, true, side))
    const wrist = part(elbow, 0, -0.254, 0, 'Wrist', (b) => {
      if (!workshop) palm(b, side, skin)
    })
    const thigh = part(hips, side * 0.091 * hipSpan, 0, 0, 'Thigh', (b) => hose(b, d, side))
    const knee = part(thigh, 0, -L, 0, 'Knee', (b) => calf(b, colors[4], d.shoes, side))
    const ankle = part(knee, 0, -L, 0, 'Ankle', (b) => shoe(b, d.shoes))
    return {
      d: side,
      shoulder,
      elbow,
      wrist,
      thigh,
      knee,
      ankle,
      restX: restingStance(d, side),
      restZ: restingLead(d, side),
      toeOut: restingHeading(d, side),
    }
  })
  finish()
  root.scale.setScalar(height)
  let phase = will ? 0 : rng() * tau,
    gait = 0,
    speech = 0,
    seated = 0,
    rowing = 0,
    sprint = 0
  const offset = rng() * tau
  const poise = sin(profile.slot * 7.7)
  const plant = cos(profile.slot * 1.395)
  const ease = sin(profile.slot * 2.1)
  const distance2 = (limb, shift) => (limb.restX - shift) ** 2 + limb.restZ ** 2
  let previous = false,
    nextFace = 0
  function update(t, dt, speed = 0, action = 'idle', previewPhase, acting) {
    if (!acting?.planted) hideContacts(root)
    const move = action === 'walk' || speed > 0.02
    const sit = action === 'sit' || action === 'row'
    const f = previous ? 1 - Math.exp(-14 * dt) : 1
    sprint = lerp(sprint, T.MathUtils.smoothstep(speed, 1.89, 4.22), f)
    const run = sprint
    const walking = move && !sit
    seated = lerp(seated, +sit, f)
    speech = lerp(speech, +(action === 'talk'), f)
    rowing = lerp(rowing, +(action === 'row'), f)
    gait = lerp(gait, walking ? Math.min(1, Math.max(0.2, speed / 0.85)) : 0, f)
    const rate = walking ? min(2.15, (0.801 + speed * 0.209 - 0.16 * run) / Math.sqrt(height)) : 0.925
    phase = (previewPhase ?? phase + dt * rate * tau) % tau
    const q = t + offset,
      rock = sin(q * 1.24),
      breathing = q * (1.79 + 0.133 * plant) + 0.251 * sin(q * 0.77),
      breath = sin(breathing) + 0.19 * sin(2 * breathing - 0.37),
      stroke = t * 2.36
    const swing = sin(phase),
      step = cos(phase),
      hop = cos(phase * 2)
    const speaking = coast(q * 3.1) * speech,
      talk = sin(q * 5.6) * speech
    const smile = actor ? 0.25 : will ? 0.14 : 0.06
    const still = (1 - gait) * (1 - seated)
    const balance = Math.tanh(1.7 * sin(q * 0.64 + 0.3 * sin(q * 1.08)))
    const shift = still * (poise * 0.023 + 0.024 * balance)
    // The farthest foot limits pelvis height. Keep that knee nearly
    // straight as weight settles and leave some play in the other knee.
    const out = max(distance2(limbs[0], shift), distance2(limbs[1], shift))
    const settle = 2 * L - Math.sqrt(4 * L * L - out)
    const lift = seated * (hip - 0.522) + still * (settle + 0.003)
    // For the portrait turntable and districts without foot anchors,
    // let the pelvis crest over the support leg and dip into the step.
    // At speed the high point moves to the flight between contacts.
    const length = min(female ? 0.21 : 0.346, speed / (rate * 4 * height))
    const walkDip = 0.009 + 0.49 * (step * length) ** 2
    const hipY = hip - lift - gait * lerp(walkDip, 0.045 - 0.054 * step * step, run)
    // Free gait and the planted solver use different stride references.
    // Begin the arm drive as the opposite knee recovers under the hips.
    const phaseArm = acting?.planted ? phase - 0.11 - 0.36 * run : phase - PI * 0.5
    const swingArm = sin(phaseArm)
    hips.position.set((1 - seated) * (0.024 * gait * step) + shift, hipY, 0)
    spine.rotation.set(
      0.009 +
        0.196 * profile.stoop +
        (0.009 + 0.016 * still) * breath +
        gait * (0.043 + 0.221 * run + (0.018 + 0.036 * run) * hop) +
        0.239 * rowing * cos(stroke) -
        0.05 * seated,
      swingArm * gait * (0.113 + 0.119 * run) + (0.035 * rock + 0.037 * balance) * (1 - gait) + 0.066 * talk,
      (0.041 + 0.02 * run) * step * gait +
        0.008 * breath +
        (0.048 * poise + 0.042 * balance) * still +
        0.044 * speaking,
    )
    head.rotation.set(
      -0.77 * spine.rotation.x +
        0.017 * sin(breathing - 0.47) +
        0.025 * gait * sin(2 * phase - 0.58) +
        0.044 * talk,
      -0.84 * spine.rotation.y +
        (1 - 0.87 * gait) * (0.084 * sin(q * 0.87) + 0.065 * Math.tanh(5 * sin(q * 0.55))),
      -0.57 * spine.rotation.z + 0.021 * sin(q * 1.53) - 0.051 * speaking + 0.039 * ease * still,
    )
    if (satchel)
      satchel.rotation.set(
        0.02 + 0.07 * gait * hop,
        0.52 - 0.066 * gait * swing,
        -0.117 + 0.067 * rock + 0.105 * gait * step,
      )
    if (gown) {
      gown.rotation.set(0.049 * gait * step - seated * 0.95, swing * gait * 0.065, -0.034 * gait * step)
      if (female) {
        // Keep the waist fixed. A leading knee and the air under the skirt
        // push the front folds out ahead of the hips during each stride.
        gown.scale.z = 1 + gait * (0.31 + 0.08 * run + 0.035 * hop)
        gown.position.z = gait * (0.038 + 0.021 * run)
        gown.rotation.x -= gait * (0.071 + 0.029 * run)
      }
    }
    for (const { d, shoulder, elbow, wrist, thigh, knee, ankle, restX, restZ, toeOut } of limbs) {
      if (!acting?.planted) {
        const a = phase + (d < 0 ? PI : 0)
        const reach = cos(a),
          air = max(0, sin(a))
        const pitch =
          gait *
          ((0.38 + 0.1 * run) * T.MathUtils.smoothstep(reach, 0.23, 0.96) +
            (0.21 + 0.53 * run) * air * max(0, reach + 0.3) -
            0.135 * T.MathUtils.smoothstep(-reach, 0.68, 1))
        const pivot = pitch >= 0 ? 0.19 : -0.076
        const roll = pivot * (1 - cos(pitch)) + 0.079 * sin(pitch)
        const push = 0.057 + length * reach + (female ? 0.037 : 0.12) * run * air
        const z = lerp(-gait * push, 0.467, seated) + still * restZ + roll
        const rise = (female ? 0.052 + 0.05 * run : 0.084 + 0.168 * run) * air * air * gait
        const y = hipY - 0.079 * cos(pitch) - pivot * sin(pitch) - rise
        const spread = still * restX - shift
        const limbDist = Math.hypot(y, spread)
        thigh.rotation.set(0, 0, Math.atan2(spread, y), 'ZXY')
        const half = Math.acos(min(1, Math.hypot(z, limbDist) / (2 * L)))
        thigh.rotation.x = -Math.atan2(z, limbDist) - half
        knee.rotation.set(2 * half, 0, 0)
        aimShoe(thigh, knee, ankle, pitch, lerp(d * 0.057, toeOut, still))
      }
      const hand = d === 1 ? 1 : 0.52,
        say = speaking * hand
      // Keep the swing broad at the shoulder. On the forward arc the
      // runner folds the elbow and lets the hand cross towards the chest.
      const drive = d * swingArm
      const forward = 0.5 - 0.5 * drive
      const bend = 0.5 - 0.5 * d * sin(phaseArm - 0.36)
      shoulder.position.y =
        0.45 * torso + (workshop ? 0 : still * 0.01 * breath + gait * (0.009 + 0.012 * run) * forward)
      shoulder.rotation.set(
        0.103 +
          drive * gait * (0.409 + 0.343 * run) -
          0.47 * say -
          0.268 * seated -
          0.036 * breath * still +
          still * (0.075 * plant * d + 0.053 * ease) +
          rowing * (-0.464 - 0.51 * cos(stroke)),
        -d * (0.134 + 0.384 * say + 0.2 * seated + gait * forward * (0.087 + 0.151 * run)),
        d *
          (armOut +
            still * (0.026 + 0.031 * poise * d) +
            (0.057 + 0.101 * run) * gait * (1 - forward) +
            0.29 * say +
            0.069 * rowing +
            0.02 * rock),
      )
      // Restore the complete joint frame after a grip, guard or recoil.
      // A previous solver can have rotated the elbow off its hinge.
      elbow.rotation.set(
        -0.245 -
          still * (0.083 + 0.057 * ease + 0.076 * d * plant) -
          0.858 * say -
          gait * (0.039 + 0.274 * bend + run * (0.855 + 0.463 * bend)) -
          0.506 * seated -
          0.032 * rock -
          0.46 * rowing * (1 - cos(stroke)),
        0,
        0,
      )
      wrist.rotation.set(
        0.094 + 0.13 * talk + 0.084 * d * gait * cos(phaseArm - 0.4),
        d * (0.22 + 0.93 * say - 0.25 * gait * forward),
        -0.071 * d,
      )
    }
    // Raise the front of the work apron with the leading thigh.
    if (!acting?.planted && gown && !female && profile.apron !== 'none' && gait > 0)
      gown.rotation.x -=
        gait * max(0, -min(limbs[0].thigh.rotation.x, limbs[1].thigh.rotation.x) - 0.155) * 0.91
    if (t >= nextFace || !previous || t < nextFace - 0.09 || acting?.reacting) {
      const b = (q * traits.tempo) % 3.78
      const blink = b < 0.18 ? sin((PI * b) / 0.18) : 0
      express(
        t,
        max(blink, acting?.blink || 0),
        acting?.gaze ?? 0.22 * sin(q * 1.37),
        acting?.brow ?? 0.65 * speech + talk,
        acting?.jaw ?? 0.93 * speech * abs(sin(q * 12.7) * cos(q * 6)),
        acting?.smile ?? smile,
        true,
        acting?.emotion || '',
        { run, preview: acting?.reset },
        gait,
      )
      nextFace = t + 1 / (will || speech > 0.1 ? 30 : 17)
    }
    previous = true
  }
  update(0, 0)
  previous = false
  return { root, update, head, profile, L, height, drop, hips, spine, gown, satchel, limbs, hip }
}

function coast(t) {
  return (0.5 + 0.5 * sin(t)) * (0.72 + 0.28 * cos(t * 0.47))
}
