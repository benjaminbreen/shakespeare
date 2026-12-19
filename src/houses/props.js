import * as T from 'three'
import { Batch, group, tau, vec } from '../players/geometry.js'
import { rings, sheet, sweep } from '../players/sculpt.js'
import { hold } from '../play/propModels.js'
import { arrasMapSteps, twoSidedWeave } from './textiles.js'
import { miniature } from './queen.js'

const { sin, cos, abs, PI, hypot } = Math
const { smoothstep, lerp } = T.MathUtils
const oak = 0x74412b,
  boxwood = 0xbe7d40,
  brass = 0xb97536,
  gilt = 0xeab761,
  iron = 0x3d3330

function surface(batch, parent, options = {}) {
  batch.finish(parent, {
    base: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, side: T.DoubleSide, ...options }),
  })
  return parent.children.at(-1)
}

// Hang the piece from rings. Folds start at the fastenings, with slightly
// different depths at the hem. Only the free corners yield to a shoulder.
function arras(root, [x, floor, z, yaw, width, height], windsor, map) {
  const frame = group(root, x, floor, z)
  frame.rotation.y = yaw
  frame.name = windsor ? 'Clovis and the lilies' : 'The hart at bay'
  const n = Math.max(6, Math.round(width / 0.41))
  const rail = new Batch()
  rail.rod([-width / 2 - 0.12, height, 0], [width / 2 + 0.12, height, 0], 0.029, oak, 16)
  for (const sign of [-1, 1]) {
    rail.ball(sign * (width / 2 + 0.16), height, 0, 0.152, 0.107, 0.107, brass, null, 16)
    rail.ball(sign * (width / 2 + 0.237), height, 0, 0.056, 0.056, 0.056, gilt)
    if (windsor) {
      const u = sign * (width / 2 - 0.21)
      rail.box(u, height + 0.086, -0.55, 0.066, 0.075, 1.16, oak)
      rail.box(u, height - 0.17, -1.031, 0.142, 0.62, 0.093, oak)
      rail.rod([u, height - 0.42, -1.02], [u, height + 0.07, -0.34], 0.046, oak, 8)
      rail.rod([u, height, 0], [u, height + 0.135, 0], 0.031, brass)
    }
  }
  for (let i = 0; i <= n; i++) {
    const px = width * (i / n - 0.5)
    sweep(
      rail,
      Array.from({ length: 17 }, (_, j) => [
        px,
        height + 0.048 * cos((j * PI) / 8),
        0.048 * sin((j * PI) / 8),
        0.009,
      ]),
      gilt,
      6,
      [1, 0, 0],
    )
    rail.box(px, height - 0.064, 0, 0.039, 0.059, 0.009, brass)
  }
  surface(rail, frame, { roughness: 0.52 })
  const b = new Batch()
  sheet(
    b,
    n * 12,
    32,
    (u, v) => {
      const fold = n * tau * u
      const drop = 1 - v
      const edge = (2 * u - 1) ** 8
      const wave = fold + drop * (0.53 * sin(19 * u) + 0.43 * sin(5 * u + v * 3))
      const sag = 0.026 * (1 - cos(fold)) * v
      const pucker = cos(wave) + 0.3 * sin(wave * 2 + 2 * v)
      return [
        width * (u - 0.5) + (1 - 2 * u) * edge * drop * 0.076,
        lerp(0.053 + 0.011 * cos(wave) + edge * 0.042, height - 0.077, v) - sag,
        (0.052 + 0.03 * edge) * pucker * (1 - 0.86 * v ** 8) + edge * drop * 0.124,
        (0.88 - 0.17 * pucker + 0.045 * sin(23 * u + 5 * v)) * (0.73 + 0.27 * smoothstep(v, 0, 0.24)),
      ]
    },
    0xffffff,
  )
  const cloth = surface(b, frame, { map, emissiveMap: map, emissive: 0x56514a, roughness: 0.93 })
  cloth.material.onBeforeCompile = twoSidedWeave
  const g = cloth.geometry,
    base = g.attributes.position
  // Both shapes are relative to the resting cloth. Blend in hardware,
  // including their normals and the shadow caster.
  g.morphTargetsRelative = true
  g.morphAttributes.position = []
  g.morphAttributes.normal = []
  const springs = [-1, 1].map((side) => {
    const displaced = base.clone()
    for (let j = 0; j < base.count; j++) {
      const dx = width / 2 - side * base.getX(j)
      const drop = 1 - smoothstep(base.getY(j) / height, 0.1, 0.96)
      const strength = (1 - smoothstep(dx, 0, 1.28)) * drop
      displaced.setXYZ(
        j,
        base.getX(j) - side * strength * 0.37,
        base.getY(j) + strength * 0.085,
        base.getZ(j) + strength * (0.19 + 0.085 * cos(19 * dx + drop)),
      )
    }
    const moved = new T.BufferGeometry()
    moved.setIndex(g.index)
    moved.setAttribute('position', displaced)
    moved.computeVertexNormals()
    for (const key of ['position', 'normal']) {
      const a = moved.attributes[key]
      for (let i = 0; i < a.array.length; i++) a.array[i] -= g.attributes[key].array[i]
      g.morphAttributes[key].push(a)
    }
    return { side, speed: 0 }
  })
  cloth.updateMorphTargets()
  return (dt, p, lift) => {
    const across = (p.x - x) * cos(yaw) - (p.z - z) * sin(yaw)
    const into = (p.x - x) * sin(yaw) + (p.z - z) * cos(yaw)
    for (let i = 0; i < 2; i++) {
      const q = springs[i]
      const d = hypot(across - (q.side * width) / 2, into, p.y - floor)
      const goal = lift === q.side ? 1.23 : 1 - smoothstep(d, 0.1, 0.71)
      let shift = cloth.morphTargetInfluences[i]
      if (!goal && !shift) continue
      const h = Math.min(dt, 0.08) / 4
      for (let j = 0; j < 4; j++) {
        q.speed += ((goal - shift) * 122 - q.speed * 11) * h
        shift += q.speed * h
      }
      cloth.morphTargetInfluences[i] = !goal && abs(shift) + abs(q.speed) < 0.001 ? 0 : shift
    }
  }
}

// A turned oak post with a crossbar and pegs. The non-royal household
// keeps a little board for the perfume pan next to the post.
function coatTree(root, anchor, shelf) {
  const tree = group(root, ...anchor)
  tree.name = 'Coat and pegs'
  tree.rotation.y = anchor[3] || 0
  const b = new Batch()
  b.lathe(
    0,
    0,
    0,
    [
      [0.026, 0.093],
      [0.083, 0.094],
      [0.111, 0.065],
      [0.174, 0.056],
      [0.212, 0.074],
      [0.225, 0.074],
      [0.241, 0.054],
      [0.357, 0.046],
      [0.391, 0.063],
      [0.404, 0.063],
      [0.411, 0.053],
      [0.437, 0.069],
      [0.49, 0.065],
      [0.524, 0.043],
      [1.38, 0.041],
      [1.43, 0.057],
      [1.46, 0.055],
      [1.49, 0.046],
      [1.6, 0.043],
      [1.63, 0.053],
      [1.64, 0.053],
      [1.655, 0.026],
    ],
    oak,
    16,
  )
  b.ball(0, 1.692, 0, 0.088, 0.104, 0.088, boxwood, null, 16)
  for (const a of [-1, 1]) {
    b.rod([0, 1.52, 0], [a * 0.232, 1.455, 0], 0.032, oak, 12, 0.024)
    b.ball(a * 0.232, 1.455, 0, 0.057, 0.057, 0.057, boxwood)
    for (const z of [-1, 1]) b.rod([0, 0.139, 0], [a * 0.238, 0.033, z * 0.211], 0.046, oak, 8, 0.035)
  }
  if (shelf) {
    b.box(0, 0.539, 0.198, 0.45, 0.042, 0.413, oak)
    b.box(0, 0.545, 0.2, 0.455, 0.009, 0.415, boxwood)
    b.rod([0, 0.284, 0], [0, 0.515, 0.282], 0.035, oak, 8)
  }
  surface(b, tree)
  return tree
}

// Take off the satchel and tuck the doublet skirts and trunk hose into the
// coat. Keep the original skinned mesh intact for the writing desk and
// share its bones. None of these alterations follows Will out of the house.
function undercoat(will, original) {
  const g = original.geometry.clone()
  const { position: p, skinIndex } = g.attributes
  const bones = original.skeleton.bones
  const triangles = []
  for (let k = 0; k < g.index.count; k += 3) {
    const i = g.index.getX(k),
      name = bones[skinIndex.getX(i)].name
    if (name === 'Strap' || name === 'Satchel') continue
    triangles.push(i, g.index.getX(k + 1), g.index.getX(k + 2))
  }
  g.setIndex(triangles)
  for (let i = 0; i < p.count; i++) {
    const part = bones[skinIndex.getX(i)]
    const y = p.getY(i) - will.hip
    if (part === will.spine || part === will.hips || part.name === 'Thigh') {
      const factor = 1 - 0.27 * smoothstep(y, -0.29, -0.19) * (1 - smoothstep(y, 0.45, 0.53))
      p.setXYZ(i, p.getX(i) * factor, p.getY(i), p.getZ(i) * factor)
    } else if (part.name === 'Shoulder' && y > 0.23) {
      const factor = 1 - 0.21 * smoothstep(y, 0.23, 0.31)
      p.setXYZ(i, lerp(part.position.x, p.getX(i), factor), p.getY(i), p.getZ(i) * factor)
    }
  }
  const fitted = original.clone(false)
  fitted.name = 'Under the livery'
  fitted.geometry = g
  return fitted
}

// Let the front and back of the skirt follow a knee instead of letting the
// player run straight through the hem. All the braid travels with the wool.
function hem(coat, limbs) {
  const g = coat.geometry
  const p = g.attributes.position
  g.morphTargetsRelative = true
  g.morphAttributes.position = limbs.map(({ d }) => {
    const m = p.clone()
    for (let i = 0; i < p.count; i++) {
      const side = smoothstep(d * p.getX(i), -0.18, 0.05)
      const fold = 1 - smoothstep(p.getY(i), -0.235, 0.147)
      m.setXYZ(i, 0, 0, side * fold * 0.285)
    }
    return m
  })
  coat.updateMorphTargets()
  return (worn) => {
    for (let i = 0; i < limbs.length; i++) {
      const angle = limbs[i].thigh.rotation.x
      coat.morphTargetInfluences[i] = worn ? -sin(angle) : 0
    }
  }
}

// A sleeved livery coat in wool. One cut both on its peg and worn
// over the player's clothes. Each piece can follow the bones of a custom
// character without replacing the costume chosen at the writing desk.
function livery(tree, will, windsor) {
  const wool = windsor ? 0x294d70 : 0x296150
  const braid = windsor ? 0xbfa170 : 0xb78750
  const b = new Batch()
  rings(
    b,
    64,
    [
      [-0.226, 0.271, 0.219, 0, 0, 0.73],
      [-0.203, 0.266, 0.215],
      [-0.116, 0.25, 0.203],
      [-0.041, 0.233, 0.176],
      [0.019, 0.208, 0.163],
      [0.092, 0.18, 0.158, 0, 0.01],
      [0.175, 0.187, 0.174, 0, 0.015],
      [0.247, 0.195, 0.16, 0, 0.01],
      [0.352, 0.206, 0.151],
      [0.432, 0.217, 0.125],
      [0.478, 0.196, 0.108],
      [0.524, 0.124, 0.08],
      [0.531, 0.088, 0.077],
      [0.557, 0.084, 0.077],
      [0.561, 0.068, 0.068],
    ],
    wool,
    ([x, y, z], a, s, c) => {
      const w = (1 - smoothstep(y, -0.18, 0.125)) * 0.048 + 0.011
      const f = sin(a * 16 + y * 3) + 0.38 * sin(23 * a - y * 7)
      return [x * (1 + w * f), y, z * (1 + w * f), 0.91 + 4 * w * f]
    },
  )
  for (const s of [-1, 1]) {
    sweep(
      b,
      [
        [s * 0.109, -0.226, 0.212, 0.006],
        [s * 0.064, -0.138, 0.208, 0.006],
        [s * 0.036, -0.046, 0.19, 0.006],
        [s * 0.023, 0.083, 0.169, 0.006],
        [s * 0.02, 0.175, 0.19, 0.006],
        [s * 0.02, 0.265, 0.168, 0.006],
        [s * 0.02, 0.352, 0.156, 0.006],
        [s * 0.019, 0.44, 0.125, 0.006],
        [s * 0.027, 0.524, 0.083, 0.006],
      ],
      braid,
    )
  }
  for (const [y, z] of [
    [0.139, 0.183],
    [0.21, 0.182],
    [0.276, 0.169],
    [0.342, 0.16],
    [0.409, 0.136],
    [0.462, 0.117],
  ]) {
    b.rod([-0.042, y, z], [0.042, y, z], 0.003, braid)
    b.ball(0, y, z, 0.016, 0.016, 0.016, gilt)
  }
  rings(
    b,
    48,
    [
      [0.057, 0.192, 0.166, 0, 0.008],
      [0.106, 0.189, 0.17, 0, 0.008],
    ],
    0x512a20,
  )
  b.box(0, 0.082, 0.18, 0.057, 0.046, 0.013, brass)
  b.box(0, 0.082, 0.189, 0.039, 0.033, 0.009, 0x542e27)
  const coat = surface(b, tree)
  const swing = hem(coat, will.limbs)
  if (!windsor) {
    b.box(0.107, 0.369, 0.132, 0.092, 0.067, 0.004, 0xf8dfac, [0.2, 0.45, -0.15])
    b.ball(0.096, 0.398, 0.133, 0.01, 0.01, 0.01, iron)
    for (let i = 0; i < 3; i++) {
      const dx = i * 0.003
      b.rod([0.078 + dx, 0.382 - i * 0.012, 0.152], [0.134 + dx, 0.374 - i * 0.012, 0.125], 0.0017, oak)
    }
    surface(b, coat)
  }
  const parts = [{ mesh: coat, joint: will.spine, at: vec(0, 1.016, 0), scale: vec(1, 0.99, 0.49) }]
  for (const { shoulder, d } of will.limbs) {
    rings(
      b,
      36,
      [
        [-0.264, 0.075, 0.079],
        [-0.246, 0.083, 0.089],
        [-0.231, 0.078, 0.089],
        [-0.166, 0.092, 0.105],
        [-0.091, 0.094, 0.102],
        [-0.056, 0.1, 0.107],
        [0, 0.093, 0.087],
        [0.043, 0.068, 0.054],
        [0.071, 0.03, 0.025],
        [0.075, 0, 0],
      ],
      wool,
      ([x, y, z], a) => [
        x * (1 + 0.035 * cos(11 * a)),
        y,
        z * (1 + 0.035 * cos(11 * a)),
        0.91 + 0.11 * cos(11 * a),
      ],
    )
    for (const y of [-0.254, -0.239])
      rings(
        b,
        32,
        [
          [y, 0.084, 0.093],
          [y + 0.007, 0.084, 0.093],
        ],
        braid,
      )
    if (windsor && d > 0)
      sweep(
        b,
        [
          [0.058, -0.251, 0.068, 0.0015],
          [0.059, -0.271, 0.068, 0.0015],
          [0.053, -0.285, 0.061, 0.0015],
          [0.054, -0.297, 0.066, 0.0014],
        ],
        0x446176,
      )
    // A silver badge on the left upper arm.
    if (d > 0)
      b.local(0.084, -0.129, 0.049, 1.03, () => {
        b.ball(0, 0, 0, 0.089, 0.104, 0.021, 0xd5d2ba, null, 16)
        b.ball(0, 0, 0.004, 0.077, 0.091, 0.019, 0x534742, null, 16)
        for (let i = 0; i < 5; i++) {
          const a = (i * tau) / 5
          b.ball(0.018 * sin(a), 0.018 * cos(a), 0.014, 0.023, 0.032, 0.012, 0xddd8bb, [0, 0, -a])
        }
        b.ball(0, 0, 0.019, 0.022, 0.022, 0.012, gilt)
      })
    const sleeve = surface(b, tree)
    parts.push({ mesh: sleeve, joint: shoulder, at: vec(d * 0.201, 1.465, 0), scale: vec(0.82, 1.04, 0.57) })
  }
  const original = will.root.getObjectByName('Costume')
  let current, fitted, prior
  return (worn) => {
    swing(worn)
    if (current === worn) return
    current = worn
    if (worn) {
      fitted = undercoat(will, original)
      prior = original.visible
      original.visible = false
      will.root.add(fitted)
    } else if (fitted) {
      fitted.removeFromParent()
      fitted.geometry.dispose()
      fitted = null
      original.visible = prior
    }
    for (const { mesh, joint, at, scale } of parts) {
      if (mesh === coat && coat.children.length) coat.children[0].visible = !worn
      if (worn) {
        joint.add(mesh)
        mesh.position.set(0, 0, 0)
        mesh.rotation.set(0, 0, 0)
        const breadth = abs(will.limbs[0].shoulder.position.x) / 0.184
        const depth = 1 + 0.14 * will.profile.weight
        if (mesh === coat) mesh.scale.set(breadth, will.limbs[0].shoulder.position.y / 0.45, depth)
        else mesh.scale.set(depth, 1, depth)
      } else {
        tree.add(mesh)
        mesh.position.copy(at)
        mesh.scale.copy(scale)
        mesh.rotation.z = Math.sign(at.x) * 0.23
      }
    }
  }
}

// A folded stack with blue woven selvedges and two crossed tapes. Round
// each fold back on itself. The last few centimetres sag past the one below.
function linens(root) {
  const pile = group(root)
  pile.name = 'The folded linen'
  const b = new Batch()
  for (let i = 0; i < 5; i++) {
    const cloth = i % 2 ? 0xe3d5ae : 0xf4ebd1
    b.local(0.012 * sin(i * 9), 0.024 + 0.041 * i, 0.007 * cos(7 * i), 0.054 * sin(2 * i), () => {
      const along = (u, v, pad = 0) => {
        const a = (u - 0.5) * tau
        const length = 0.211 + 0.011 * sin(13 * i)
        const x = (v * 2 - 1) * length
        const dy = Math.sign(sin(a)) * abs(sin(a)) ** 0.64
        const dz = Math.sign(cos(a)) * abs(cos(a)) ** 0.36
        const frame = cos(x * 34 + i) * 0.002 - 0.012 * (x / length) ** 8
        return [
          x,
          (0.024 + pad) * dy + frame - 0.002 * sin(6 * a + x * 15),
          dz * (0.132 + 0.006 * cos(i) + pad) + 0.003 * cos(41 * x),
          (0.8 + 0.15 * dy) * (0.85 + 0.11 * cos(x * 31 + i) + 0.07 * dz),
        ]
      }
      sheet(b, 32, 28, (u, v) => along(u, v), cloth, { wrap: true, reverse: true })
      for (const k of [0, 1]) {
        sheet(
          b,
          32,
          4,
          (u, v) => {
            const a = along(u, k)
            return [a[0], a[1] * v, a[2] * v, 0.42 + 0.44 * v]
          },
          cloth,
        )
        for (const start of [0.029, 0.058])
          sheet(b, 32, 1, (u, v) => along(u, abs(k - start - 0.012 * v), 0.0017), 0x446176)
      }
    })
  }
  for (const offset of [-0.075, 0.075]) {
    sheet(
      b,
      24,
      2,
      (u, v) => {
        const a = u * tau
        const edge = (value) => Math.sign(value) * abs(value) ** 0.19
        return [offset + 0.019 * (v - 0.5), 0.106 + 0.107 * edge(sin(a)), 0.146 * edge(cos(a))]
      },
      0x446176,
      { wrap: true },
    )
    b.ball(offset, 0.218, 0.037, 0.027, 0.018, 0.032, 0x66879b)
    for (const sign of [-1, 1])
      sweep(
        b,
        [
          [offset, 0.218, 0.04, 0.005],
          [offset + 0.026 * sign, 0.235, 0.025, 0.006],
          [offset + 0.043 * sign, 0.229, 0.024, 0.006],
          [offset, 0.219, 0.039, 0.006],
          [offset + 0.025 * sign, 0.218, 0.109, 0.005],
        ],
        0x446176,
      )
  }
  surface(b, pile)
  return pile
}

function pan(root) {
  const basin = group(root)
  basin.name = 'The perfumer’s pan'
  const b = new Batch()
  b.lathe(
    0,
    0,
    0,
    [
      [0, 0],
      [0, 0.074],
      [0.014, 0.072],
      [0.03, 0.049],
      [0.042, 0.056],
      [0.067, 0.104],
      [0.105, 0.133],
      [0.128, 0.141],
      [0.13, 0.134],
      [0.112, 0.126],
      [0.089, 0.109],
      [0.066, 0.073],
      [0.055, 0],
    ],
    brass,
    36,
  )
  for (const [h, r] of [
    [0.01, 0.071],
    [0.04, 0.06],
    [0.095, 0.127],
    [0.128, 0.141],
  ])
    b.lathe(
      0,
      0,
      0,
      [
        [h - 0.005, r - 0.005],
        [h - 0.002, r + 0.004],
        [h + 0.003, r + 0.004],
        [h + 0.005, r - 0.005],
      ],
      gilt,
      36,
    )
  for (let i = 0; i < 28; i++) {
    const a = (i * tau) / 28
    b.local(0, 0, 0, a, () => {
      b.oval(0, 0.112, 0.135, 0.015, 0.016, 0.009, i % 2 ? iron : gilt)
      b.rod([0, 0.045, 0.063], [0, 0.094, 0.126], 0.004, brass, 6, 0.006)
    })
  }
  b.rod([0, 0.092, -0.107], [0, 0.11, -0.433], 0.013, iron, 10)
  b.rod([0, 0.103, -0.248], [0, 0.11, -0.436], 0.018, oak, 12, 0.021)
  for (const z of [-0.167, -0.245, -0.421]) b.rod([0, 0.107, z], [0, 0.107, z - 0.013], 0.022, gilt, 12)
  b.ball(0, 0.111, -0.447, 0.056, 0.056, 0.06, boxwood)
  b.cyl(0, 0.085, 0, 0.108, 0.079, 0.024, iron, 32)
  for (let i = 0; i < 29; i++) {
    const a = i * 2.4,
      r = 0.103 * Math.sqrt(i / 29)
    b.oval(r * cos(a), 0.11, r * sin(a), 0.044, 0.028 + 0.012 * sin(a), 0.034, i % 5 ? 0x342622 : 0x6b5144, [
      a,
      i,
      a,
    ])
  }
  // A few twigs of rosemary lie across the coals.
  for (let i = 0; i < 3; i++)
    b.local(0.022 * (i - 1), 0.135, 0, i * 0.74 - 0.4, () => {
      b.rod([0, 0, -0.09], [0, 0, 0.076], 0.002, oak)
      for (let j = 0; j < 11; j++) {
        const z = -0.062 + j * 0.012
        for (const d of [-1, 1])
          b.oval(d * 0.009, 0.003, z, 0.006, 0.005, 0.032, j % 2 ? 0x788044 : 0x484832, [0, d * 0.64, 0])
      }
    })
  surface(b, basin, { roughness: 0.43, metalness: 0.21 })
  for (let i = 0; i < 25; i++) {
    const a = i * 2.4,
      r = 0.103 * Math.sqrt(i / 25)
    b.oval(r * sin(a), 0.119, r * cos(a), 0.019, 0.008, 0.031, i % 3 ? 0xf45f26 : 0xffb23c, [a, i, a])
  }
  const embers = surface(b, basin, { emissive: 0xe33710 })
  // Interleaved translucent wisps, each with a denser core fading to the
  // edge. The lower turns rise first. There are no camera-facing sprites.
  const g = new T.PlaneGeometry(1, 1, 4, 36)
  const { position } = g.attributes
  position.setUsage(T.DynamicDrawUsage)
  const color = new T.BufferAttribute(new Float32Array(4 * position.count), 4)
  for (let i = 0; i < position.count; i++) {
    const rise = Math.floor(i / 5) / 36
    const fade = (1 - rise) ** 1.4 * (1 - abs((i % 5) - 2) / 2) ** 2
    color.setXYZW(i, 0.9, 0.84, 0.76, 0.33 * fade)
  }
  g.setAttribute('color', color)
  g.boundingSphere = new T.Sphere(vec(0, 0.81, 0), 1.03)
  const smoke = new T.Mesh(
    g,
    new T.MeshBasicMaterial({
      side: T.DoubleSide,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      forceSinglePass: true,
    }),
  )
  basin.add(smoke)
  const curl = smoke.clone()
  curl.rotation.y = PI / 2
  curl.scale.set(0.61, 0.89, 0.86)
  basin.add(curl)
  function burn(t) {
    embers.material.emissiveIntensity = 0.9 + 0.3 * sin(t * 4.2) + 0.18 * sin(t * 7.6)
    for (let i = 0; i <= 36; i++) {
      const u = i / 36
      const a = t * 3.2 - 18 * u
      const x = (0.012 + 0.073 * u) * sin(a) + 0.12 * u
      const z = (0.015 + 0.081 * u) * cos(a * 0.77) + 0.17 * u
      for (let j = 0; j < 5; j++) {
        const w = (j - 2) * (0.025 + u * 0.097)
        position.setXYZ(i * 5 + j, x + w * cos(a * 0.21), 0.12 + 1.58 * u, z + w * sin(a * 0.21))
      }
    }
    position.needsUpdate = true
  }
  return { basin, burn }
}

export function* housePropSteps(root, anchors, windsor) {
  const all = group(root)
  const map = anchors.arras && (yield* arrasMapSteps(windsor))
  yield
  const sway = anchors.arras && arras(all, anchors.arras, windsor, map)
  yield
  const tree = anchors.coat && coatTree(all, anchors.coat, !windsor)
  const linen = windsor && anchors.linen && linens(all)
  const fume = !windsor && tree && pan(all)
  yield
  if (windsor && anchors.miniature) miniature(all, anchors.miniature)
  // The clothes and carried objects belong to the current player. Bind
  // them only once the walk is active, even if the room was built earlier.
  let will, wear
  const point = vec(),
    angle = new T.Quaternion()
  function carry(item, bundle) {
    // Keep it visible in first person, in the same place between the hands
    // as seen from across the room. Use the street's two-link grip solver.
    const offset = bundle ? point.set(0, 0.175, 0.392) : point.set(-0.21, 0.14, 0.634)
    item.position.copy(all.worldToLocal(will.spine.localToWorld(offset)))
    will.spine.getWorldQuaternion(item.quaternion)
    item.quaternion.premultiply(all.getWorldQuaternion(angle).invert())
    item.scale.setScalar(will.height)
    for (const l of will.limbs) {
      if (!bundle && l.d > 0) continue
      if (bundle) point.set(l.d * 0.217, 0.052, 0)
      else point.set(0, 0.108, -0.342)
      hold(l, will.spine.worldToLocal(item.localToWorld(point)), 1)
      l.grasp?.(bundle ? 0.39 : 1.05, bundle ? 0.22 : 0)
    }
  }
  return {
    update(t, dt, state, p, lift, actor) {
      if (!will) {
        will = actor
        wear = tree && livery(tree, will, windsor)
      }
      sway?.(dt, p, lift)
      wear?.(!!state.coat)
      if (linen) {
        linen.visible = state.linen !== 'returned'
        if (state.linen === 'carried' || state.linen === 'foul') carry(linen, true)
        else {
          const at = state.linen === 'delivered' ? anchors.washing : anchors.linen
          linen.position.fromArray(at)
          linen.rotation.set(0, at[3] || 0, 0)
          linen.scale.setScalar(1)
        }
      }
      if (fume) {
        const item = fume.basin
        if (state.pan === 'carried') carry(item, false)
        else {
          const hearth = state.pan === 'hearth' && anchors.hearth
          if (hearth) item.position.fromArray(anchors.hearth)
          else item.position.set(-0.058, 0.56, 0.241).applyQuaternion(tree.quaternion).add(tree.position)
          item.rotation.set(0, hearth ? PI / 2 : tree.rotation.y - 1.98, 0)
          item.scale.setScalar(1)
        }
        fume.burn(t)
      }
    },
    dispose() {
      wear?.(false)
      all.removeFromParent()
      const owned = new Set()
      all.traverse((n) => {
        if (n.geometry) owned.add(n.geometry)
        if (n.material) owned.add(n.material)
        if (n.material?.map) owned.add(n.material.map)
      })
      for (const resource of owned) resource.dispose()
    },
  }
}
