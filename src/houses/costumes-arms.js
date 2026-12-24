// Headwear, harness and the guard's staff. Dimensions here are before the
// actor's height scale. The halberd head has a fixed height in world units.
import { Quaternion, Euler, Matrix4 } from 'three'
import { sheet, sweep, rings } from '../players/sculpt.js'
import { tau } from '../players/geometry.js'
import { kinds as K } from '../players/surface.js'

const { sin, cos, PI, max, min, abs } = Math
const both = [-1, 1]
const gilt = 0xddad54,
  steel = 0x96a5b5,
  edge = 0xc9cbc4,
  black = 0x272935
const linen = 0xffebc6

function plume(person, kit, side, height, colour, count) {
  // Pinned to the band: at the side of a tall hat, further out on a flat cap.
  const flat = person.profile.hat === 'flat' && person.profile.outfit !== 'velvet'
  const pin = flat ? 0.112 : 0.092, low = flat ? 0.142 : 0.122
  for (let i = 0; i < count; i++) {
    const dx = side * pin,
      dy = low + 0.012 * i,
      dz = 0.045 - 0.026 * i
    const centre = (t) => [
      dx + side * (0.079 + 0.038 * i) * sin((t * PI) / 2),
      dy + height * (1 - i * 0.18) * sin(t * 2.03),
      dz - t * t * (0.116 + i * 0.07),
    ]
    kit.feather(centre(0), centre(1), (b) => {
      sheet(
        b,
        7,
        21,
        (u, t, j, k) => {
          const f = 2 * u - 1,
            h = t - abs(f) * (0.029 + 0.011 * sin(k * 4))
          const [x, y, z] = centre(h)
          const w = f * 0.042 * sin(t * PI) ** 0.73
          return [x + w * 0.31, y - w * 0.49 * t, z + w, 0.78 + 0.17 * cos(k * PI) + 0.23 * sin(u * PI)]
        },
        i === 1 ? linen : colour,
      )
      sweep(
        b,
        Array.from({ length: 11 }, (_, k) => [...centre(k / 10), 0.0031 - k * 0.00019]),
        linen,
        5,
      )
    })
  }
  kit.piece(person.head, (b) => {
    b.kind = K.metal
    b.ball(side * pin, low + 0.004, 0.047, 0.015, 0.03, 0.031, gilt, null, 10)
    b.ball(side * (pin + 0.006), low + 0.004, 0.048, 0.01, 0.019, 0.022, 0x8c2c24, null, 10)
  }, [kit.hat, kit.hat, kit.hat])
}

function pearls(b, d, [lobe, y, z]) {
  b.kind = K.metal
  // Two half hoops that follow the curled front of the hair.
  for (const side of both) {
    const band = []
    for (let i = 0; i <= 11; i++) {
      const t = i / 11
      const gap = 0.014 + 0.093 * t
      const y = 0.164 + 0.034 * sin(t * PI) - 0.062 * t * t
      const z = 0.117 - 0.147 * t * t
      band.push([side * gap, y, z, 0.0047])
      b.ball(side * gap, y + 0.003, z, 0.016, 0.016, 0.016, i % 3 ? linen : d.colors[3], null, 6)
    }
    sweep(b, band, gilt, 6)
    const x = side * (lobe + 0.002)
    b.ball(x, y, z, 0.012, 0.013, 0.012, gilt, null, 10)
    b.rod([x, y, z], [x, y - 0.024, z + 0.002], 0.0016, gilt, 6)
    b.ball(x, y - 0.012, z + 0.001, 0.008, 0.007, 0.008, gilt, null, 8)
    b.ball(x, y - 0.025, z + 0.002, 0.015, 0.024, 0.015, linen, null, 12)
  }
  b.ball(0, 0.163, 0.118, 0.038, 0.043, 0.015, gilt, null, 8)
  b.ball(0, 0.163, 0.129, 0.024, 0.031, 0.015, d.variant % 2 ? 0x2e5346 : 0x781e2a, null, 7)
  if (d.variant === 2) {
    const net = (a, t) => [0.119 * cos(a) * cos(t), 0.107 + 0.117 * sin(t), -0.023 - 0.116 * sin(a) * cos(t)]
    for (const s of both)
      for (let i = 0; i < 7; i++) {
        const line = []
        for (let j = 0; j <= 13; j++) {
          const t = (j * PI) / 26
          const a = (i * PI) / 6 + s * 0.71 * sin(t)
          const p = net(a, t)
          line.push([...p, 0.0032])
          if (j === 5 || j === 11) b.ball(...p, 0.014, 0.014, 0.014, linen, null, 5)
        }
        sweep(b, line, d.colors[3], 5)
      }
  }
}

// Roll a stiff front brim out of the wool cap. A separate flap from
// temple to temple covers the ears and hangs behind the head.
function flapCap(b, cloth) {
  b.kind = K.knit
  sheet(
    b,
    32,
    6,
    (u, v) => {
      const a = (u - 0.5) * 3.25
      const r = 0.1 + (0.027 + 0.026 * cos(a)) * v
      return [r * sin(a), 0.118 - 0.009 * v + 0.014 * (1 - cos(a)) * v, r * cos(a), 0.8 + 0.21 * v]
    },
    cloth,
  )
  const flap = (u, v) => {
    const a = PI + (u - 0.5) * 3.46
    const r = 0.1 + 0.006 * v + 0.002 * sin(17 * a) * v
    return [
      r * sin(a),
      0.116 - v * (0.14 - 0.062 * cos(a)),
      r * cos(a) * 1.23 - 0.019,
      0.9 + 0.09 * sin(17 * a),
    ]
  }
  sheet(b, 48, 6, flap, cloth)
  sweep(
    b,
    Array.from({ length: 49 }, (_, i) => [...flap(i / 48, 1).slice(0, 3), 0.005]),
    cloth,
    6,
  )
}

function helmet(b, d) {
  b.kind = K.metal
  const peaked = d.variant % 2 === 0
  const burgonet = d.variant === 5
  const finish = burgonet ? 0x393942 : d.variant > 1 ? 0x535b67 : 0x3e4551
  const rows = [
    [0.115, 0.128, 0.141, 0, -0.012, 0.73],
    [0.125, 0.134, 0.144, 0, -0.012],
    [0.165, 0.131, 0.141, 0, -0.013],
    [0.213, 0.113, 0.124, 0, -0.017],
    [0.251, 0.081, 0.103, 0, -0.022],
    [0.268, 0.056, 0.079, 0, -0.023],
    [peaked ? 0.314 : 0.281, 0.013, 0.019, 0, peaked ? -0.048 : -0.024],
    [peaked ? 0.322 : 0.284, 0, 0, 0, peaked ? -0.052 : -0.02],
  ]
  rings(b, 38, rows, finish)
  const rim = (a, t) => {
    if (burgonet) {
      const r = 0.124 + t * (0.012 + 0.074 * cos(a) ** 4)
      return [r * sin(a), 0.124 - t * (0.061 - 0.05 * cos(a)), r * cos(a) * 1.1 - 0.012]
    }
    const radius = 0.124 + t * 0.041 + 0.029 * t * cos(a) ** 4
    return [
      radius * sin(a),
      0.122 - 0.021 * t + (peaked ? 0.018 : 0.077) * t * cos(a) ** 4,
      radius * 1.107 * cos(a) - 0.012,
    ]
  }
  if (burgonet) {
    for (const s of both) {
      const cheek = (u, v) => {
        const a = s * (0.77 + u * 1.56 + 0.096 * sin(PI * v))
        const r = 0.126 - 0.014 * v * v
        return [r * sin(a), 0.12 - v * (0.125 + 0.049 * sin(PI * u)), 1.12 * r * cos(a) - 0.003]
      }
      sheet(b, 16, 6, cheek, finish)
      for (const h of [0.21, 0.94])
        sheet(
          b,
          16,
          1,
          (u, v) => {
            const [x, y, z] = cheek(u, h + v * 0.042)
            return [x + s * 0.002, y, z]
          },
          gilt,
        )
      for (let i = 0; i < 7; i++) {
        const a = (i * tau) / 7
        const [x, y, z] = cheek(0.5 + 0.132 * cos(a), 0.55 + 0.156 * sin(a))
        b.ball(x + s * 0.002, y, z, 0.008, 0.012, 0.012, black, null, 5)
      }
    }
  }
  sheet(b, 52, 4, (u, t) => rim(tau * u, t), finish, { wrap: true })
  sweep(
    b,
    Array.from({ length: 53 }, (_, j) => [...rim((j * tau) / 52, 1), 0.0043]),
    edge,
    6,
    [0, 1, 0],
  )
  for (let i = 0; i < 20; i++) {
    const a = (i * tau) / 20
    b.ball(0.133 * sin(a), 0.148, 0.145 * cos(a) - 0.012, 0.011, 0.01, 0.011, gilt, null, 5)
  }
  if (peaked) b.rod([0, 0.316, -0.052], [0, 0.32, -0.081], 0.012, steel, 7, 0.006)
  else {
    const crest = (t) => [0, 0.142 + 0.209 * sin(PI * t), 0.136 * cos(PI * t) - 0.008]
    for (const side of both)
      sheet(
        b,
        22,
        2,
        (u, v) => {
          const [, y, z] = crest(u)
          return [side * (0.009 + 0.011 * (1 - v)), y - 0.103 * (1 - v) * sin(PI * u), z, 0.68 + v * 0.31]
        },
        steel,
      )
    sweep(
      b,
      Array.from({ length: 25 }, (_, i) => [...crest(i / 24), 0.0098]),
      edge,
      6,
      [1, 0, 0],
    )
  }
}

export function headpiece(person, kit, role) {
  const d = person.profile
  if (role === 'courtier' && d.hat !== 'none')
    plume(person, kit, -1, 0.197, d.variant === 3 ? d.colors[1] : linen, 2)
  if (role === 'guard' && d.hat !== 'none' && d.variant === 1) plume(person, kit, 1, 0.126, d.colors[0], 1)
  if (role === 'guard' && d.hat !== 'none' && d.variant === 4) plume(person, kit, -1, 0.177, d.colors[0], 2)
  // A helmet is worn over a cap, low on the brow.
  if (role === 'soldier' && d.hat === 'bonnet')
    kit.piece(person.head, (b) => helmet(b, d), [0.82 * kit.hat, 0.83 * kit.hat, 0.86 * kit.hat])
  kit.piece(
    person.head,
    (b) => {
      if (role === 'servant' && d.hat === 'bonnet' && d.variant === 4) flapCap(b, d.hatColor)
      if (role === 'lady' && d.hat === 'none')
        pearls(
          b,
          d,
          person.head.userData.lobe.map((n) => n / kit.hat),
        )
    },
    [kit.hat, kit.hat, kit.hat],
  )
}

export function armour(person, kit) {
  const d = person.profile
  const burnished = d.variant === 5 ? 0x393942 : d.variant % 2 ? 0x717c87 : 0x444c5d
  const steelBand = d.variant > 1 && d.variant !== 4 ? gilt : edge
  kit.piece(person.spine, (b) => {
    b.kind = K.metal
    const shell = (a, t, pad = 0) => {
      const y = 0.091 + t * 0.394
      const lower = (1 - t) ** 4
      const [x, h, z] = kit.onBody(a, y, 0.015 + pad)
      const rise = 0.026 * cos(a) ** 4
      return [
        x,
        h - 0.052 * lower * max(0, cos(a)) ** 6 + t ** 5 * rise,
        z + 0.031 * max(0, cos(a)) ** 18 * (1 - t),
      ]
    }
    sheet(b, 56, 16, (u, v) => shell(tau * u, v), burnished, { wrap: true })
    if (d.variant === 5) {
      // A pair of gilded borders enclosing a running lozenge.
      for (const s of both) {
        sheet(b, 2, 18, (u, v) => shell(s * (0.127 + 0.03 * u), v, 0.003), gilt)
        sheet(
          b,
          2,
          56,
          (u, v) => shell(s * (0.021 + 0.092 * abs(sin(PI * v * 7)) + 0.036 * u), v, 0.003),
          gilt,
        )
      }
    }
    for (const t of [0.031, 0.92, 0.977])
      sheet(b, 56, 1, (u, v) => shell(tau * u, t + v * 0.016, 0.003), steelBand, { wrap: true })
    for (const s of both) {
      sheet(b, 3, 12, (u, v) => shell(s * (0.84 + 0.31 * v + 0.084 * u), v, 0.003), steelBand)
      for (let i = 0; i < 6; i++)
        b.ball(
          ...shell(s * (0.74 + (0.26 * i) / 5), 0.11 + i * 0.147, 0.006),
          0.012,
          0.012,
          0.012,
          gilt,
          null,
          6,
        )
    }
    // Short overlapping plates at the waist under the peascod point.
    for (let i = 0; i < 2; i++)
      sheet(
        b,
        44,
        2,
        (u, v) => {
          const a = u * tau
          const [x, y, z] = shell(a, 0.025, 0.006)
          const r = 1 + (i + 1 - v) * 0.129
          return [x * r, y - 0.049 * (i + 1 - v), z * r, 0.67 + v * 0.34]
        },
        burnished,
        { wrap: true },
      )
  })
  const weight = 1 + 0.088 * d.weight + 0.128 * d.hips
  for (const { d: side, thigh, shoulder } of person.limbs) {
    if (d.variant !== 3 && d.variant !== 4)
      kit.piece(
        thigh,
        (b) => {
          b.kind = K.metal
          const depth = d.breeches === 'loose' ? 0.149 : 0.128
          for (let j = 0; j < 6; j++) {
            const pt = (u, v) => {
              const a = side * ((u - 0.5) * 1.784 + 0.137)
              const t = j + 1 - v
              const r = depth * (1.04 - 0.038 * t) + 0.009 * (1 - v)
              return [sin(a) * r, -0.023 - 0.047 * t, cos(a) * r + 0.024, 0.65 + v * 0.43]
            }
            sheet(b, 13, 3, (u, v) => pt(u, v), burnished)
            for (const t of [0.091, 0.871]) {
              const [x, y, z] = pt(t, 0.236)
              b.ball(x, y, z + 0.003, 0.013, 0.013, 0.014, gilt, null, 5)
            }
          }
        },
        [weight, person.L / 0.438, weight],
      )
    if (d.variant !== 2 && d.variant !== 4)
      kit.piece(
        shoulder,
        (b) => {
          b.kind = K.metal
          sheet(
            b,
            20,
            7,
            (u, t) => {
              const a = PI * u,
                r = 0.1 * cos((t * PI) / 2)
              return [
                side * (r * sin(a) - 0.009 - 0.031 * t),
                0.061 + 0.042 * sin((t * PI) / 2) - 0.041 * cos(a) ** 2 * (1 - t),
                r * cos(a),
                0.9 + t * 0.15,
              ]
            },
            burnished,
          )
          for (const f of [0.13, 0.5, 0.87]) {
            const a = PI * f
            b.ball(
              side * (0.103 * sin(a) - 0.009),
              0.061 - 0.041 * cos(a) ** 2,
              0.103 * cos(a),
              0.014,
              0.014,
              0.014,
              gilt,
              null,
              6,
            )
          }
          for (let i = 0; i < 4; i++) {
            const at = (a, v) => {
              const t = i + 1 - v
              const radius = 0.111 - 0.012 * cos(t * 1.72) + 0.009 * (1 - v)
              return [
                side * (radius * sin(a) - 0.009),
                0.061 - 0.045 * t - 0.041 * cos(a) ** 2,
                radius * cos(a),
                0.69 + 0.36 * v,
              ]
            }
            sheet(b, 17, 4, (u, v) => at(u * PI, v), burnished)
            sheet(b, 17, 1, (u, v) => at(u * PI, v * 0.109), steelBand)
          }
        },
        [kit.arm, 1, kit.arm],
      )
  }
}

function halberd(b, role, scale) {
  const ash = role === 'guard' ? 0x794525 : 0x66402a
  const metal = role === 'guard' ? 0xc2c7c4 : steel
  b.kind = K.cloth
  // The heel clears the ground through an ordinary walking stride. A
  // shorter staff than the field weapons fits through the household doors.
  const lo = -min(0.913, 0.846 * scale),
    hi = 0.764
  b.cyl(0, (lo + hi) / 2, 0, 0.0165, 0.017, hi - lo, ash, 9)
  b.kind = K.metal
  b.cyl(0, lo + 0.026, 0, 0.019, 0.017, 0.053, black, 9)
  b.cyl(0, hi - 0.061, 0, 0.018, 0.022, 0.221, steel, 10)
  for (const h of [hi - 0.169, hi - 0.142, hi - 0.087, hi + 0.039])
    b.cyl(0, h, 0, 0.024, 0.024, 0.011, role === 'guard' ? gilt : edge, 10)
  for (const s of both) {
    b.box(0, hi - 0.183, s * 0.015, 0.012, 0.31, 0.005, black)
    for (let i = 0; i < 4; i++)
      b.ball(0, hi - 0.314 + 0.046 * i, 0.018 * s, 0.009, 0.009, 0.006, edge, null, 5)
  }
  const tip = 0.994
  rings(
    b,
    4,
    [
      [hi + 0.012, 0.018, 0.014],
      [hi + 0.057, 0.031, 0.012],
      [tip, 0.002, 0.001],
    ],
    metal,
  )
  const blade = (profile, c) => {
    for (const s of both)
      sheet(
        b,
        profile.length - 1,
        2,
        (u, v, i) => {
          const [x, y] = profile[i]
          return [x * v, hi + y * v, s * 0.011 * (1 - v * v) + s * 0.001, 0.67 + v * 0.44]
        },
        c,
      )
    sweep(
      b,
      profile.map(([x, y]) => [x, hi + y, 0, 0.0024]),
      edge,
      5,
    )
  }
  blade(
    [
      [-0.014, 0.025],
      [-0.046, 0.026],
      [-0.11, -0.03],
      [-0.053, -0.018],
      [-0.012, -0.028],
    ],
    metal,
  )
  blade(
    [
      [0.015, 0.031],
      [0.053, 0.036],
      [0.104, 0.069],
      [0.149, 0.112],
      [0.127, 0.043],
      [0.119, -0.014],
      [0.124, -0.076],
      [0.151, -0.114],
      [0.067, -0.058],
      [0.013, -0.041],
    ],
    metal,
  )
  if (role === 'guard') {
    b.kind = K.velvet
    for (const s of both) {
      b.ball(s * 0.024, hi - 0.171, 0, 0.046, 0.041, 0.061, 0x8d2624, null, 7)
      b.cyl(s * 0.029, hi - 0.209, 0, 0.009, 0.019, 0.061, gilt, 9)
    }
  }
}

export function onDuty(person, kit, role) {
  const { shoulder, elbow, wrist, grasp } = person.limbs[1]
  kit.piece(wrist, (b) => {
    b.frame.multiply(new Matrix4().makeRotationX(PI / 2).setPosition(-0.034, -0.082, 0))
    b.frame.scale({ x: 1, y: 1 / person.height, z: 1 })
    halberd(b, role, person.height)
  })
  // Keep the haft near vertical by cancelling the arm chain, then restore
  // the slight bob and roll of a carried load. The thumb stays at the socket.
  const frame = new Quaternion(),
    desired = new Quaternion(),
    grip = new Euler()
  const upright = new Quaternion().setFromEuler(new Euler(-PI / 2, 0, 0))
  const animate = person.update
  person.update = function (t, dt, speed = 0, ...args) {
    const step = animate(t, dt, speed, ...args)
    const pace = min(speed, 1.6)
    const beat = sin(t * 4.61 + person.profile.slot)
    // Draw the shaft to the outer shoulder as someone steps in to talk.
    const room = person.attention?.close || 0
    shoulder.rotation.set(-0.086 - 0.029 * pace * beat + 0.18 * room, -0.01 + 0.49 * room, 0.278 + 0.026 * beat + 0.29 * room)
    elbow.rotation.set(-1.266 + 0.037 * pace * beat - 0.13 * room, 0, 0)
    frame
      .copy(person.hips.quaternion)
      .multiply(person.spine.quaternion)
      .multiply(shoulder.quaternion)
      .multiply(elbow.quaternion)
    desired.setFromEuler(grip.set(0.046 + 0.018 * beat, 0.18 + 0.029 * beat, -0.081 - 0.115 * room, 'YXZ')).multiply(upright)
    wrist.quaternion.copy(frame.invert()).multiply(desired)
    grasp(1.031, 0)
    return step
  }
}
