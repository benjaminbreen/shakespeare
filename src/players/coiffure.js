// Adapted from the Plague Simulator V2 portrait renderer.
import * as T from 'three'
import { group, tau, tint } from './geometry.js'
import { random } from './random.js'
import { S } from '../settings.js'

const { sin, cos, PI, pow, abs, min, max } = Math
const col = (h) => new T.Color(h)
const ss = (x) => {
  const t = max(0, min(1, x))
  return t * t * (3 - 2 * t)
}

// Sweep each lock in a moving frame. Compress the crown under a headdress
// and leave only the tips free to move when the wearer walks.
export function coiffure(b, panel, cubic, parent, mats, traits, kit, fine, shape) {
  const { hairStyle: style, grey, id } = traits
  const { bare, hat, veil, scarf } = kit
  const base = col(traits.hair),
    curl = style === 'curl' || style === 'coil',
    thin = style === 'recede',
    braid = style === 'braid'
  const rand = random(id + 113)
  const crown = traits.hairline || 0
  const locks = traits.locks || 0
  const worn = traits.weather || 0
  const loose = []
  const stranded = S.figures.hair === 'strands'
  const fall = group(parent)
  fall.name = 'Hair'
  function lock(pts, depth, seed, pale = 1) {
    const steps = fine ? max(10, pts.length + 2) : pts.length > 20 ? 22 : 6
    const q = Array.from({ length: steps }, (_, i) => cubic(pts, i / (steps - 1)))
    const frames = []
    for (let j = 0; j < q.length; j++) {
      const [x, y, z] = q[j],
        a = new T.Vector3(x, y - 0.183, z + 0.024).normalize()
      const dir = new T.Vector3(...q[min(q.length - 1, j + 1)])
        .sub(new T.Vector3(...q[max(0, j - 1)]))
        .normalize()
      const right = new T.Vector3().crossVectors(dir, a).normalize(),
        up = new T.Vector3().crossVectors(right, dir)
      frames.push([up, right])
    }
    const roll = random(id + Math.round(seed * 111 + q[0][0] * 997))
    const pick = base.clone().multiplyScalar(pale * (0.87 + roll() * 0.32))
    const temple = abs(q.at(-1)[0]) > 0.13
    if (roll() < (temple ? grey : grey * 0.24)) pick.lerp(col(0xb7a998), grey * (0.52 + roll() * 0.32))
    // One lock is either a single round rope or a few flat strands lying
    // side by side. Strands differ a little in length, lift and colour, so
    // the hair has a broken edge and no lock reads as a tube.
    const strands = stranded ? (fine ? 5 : 3) : 1
    const columns = stranded ? (fine ? 4 : 3) : fine ? 11 : 5
    for (let n = 0; n < strands; n++) {
      const across = stranded ? ((n + 0.5) / strands - 0.5) * 1.75 + 0.2 * (roll() - 0.5) : 0,
        lift = stranded ? 0.42 * (1 - abs(across)) + 0.55 * (roll() - 0.5) : 0,
        stop = stranded ? 0.74 + 0.26 * roll() : 1,
        wide = stranded ? 0.34 : 1,
        deep = stranded ? 0.42 : 1
      const shade = stranded ? pick.clone().multiplyScalar(0.9 + 0.22 * roll()) : pick
      const offset = b.bins.get('hair').pos.length
      panel(
        columns,
        q.length - 1,
        (u, v, i, j) => {
          const [up, right] = frames[j],
            a = u * tau,
            h = cos(a),
            s = sin(a)
          const [x, y, z, r] = q[j]
          const streak = cos(6 * a + 2 * v + seed) * 0.72 + sin(8 * a + 2 * v + seed) * 0.47
          // A strand that stops short tapers to its own tip.
          const taper = stop < 1 ? ss((stop - v) / 0.16) : 1
          const k = r * (1 + 0.012 * streak) * (0.04 + 0.96 * taper),
            D = k * depth * deep * h + r * depth * lift,
            W = k * wide * s + r * across
          if (v > 0.58 && (bare || y < 0.206))
            loose.push([offset + 3 * (j * (columns + 1) + i), ss((v - 0.58) / 0.42), seed + n])
          return [
            x + up.x * D + right.x * W,
            y + up.y * D + right.y * W,
            z + up.z * D + right.z * W,
            shade,
            stranded
              ? (0.8 + 0.3 * h + 0.07 * streak) * (0.82 + 0.22 * sin(PI * v)) * (1 - 0.16 * abs(across))
              : (0.74 + 0.39 * h + 0.17 * streak) * (0.79 + 0.26 * sin(PI * v)),
          ]
        },
        'hair',
        true,
        true,
      )
    }
  }
  panel(
    fine ? 42 : 20,
    fine ? 16 : 9,
    (u, v) => {
      const a = tau * u,
        c = cos(a),
        s = sin(a)
      const end =
        2.092 -
        (traits.will ? 0.29 * max(0, c) : 0) -
        (thin ? (1.13 + 0.22 * worn) * max(0, c) + 0.17 * ss((c + 0.45) / 0.65) : 0) -
        (crown * 0.103 + worn * 0.068) * max(0, c) -
        0.895 * c -
        0.007 * c * c +
        0.041 * Math.sin(4 * a) +
        0.027 * sin(a * 9) +
        // An uneven edge, so the hairline is not a drawn curve.
        (stranded ? 0.022 * sin(a * 23 + id) * sin(a * 7 + 1.3 * id) : 0)
      const t = v * max(0.017, end),
        r = sin(t) * (1 + 0.013 * sin(a * 16 - 2 * v))
      return [
        0.186 * r * s,
        // A receding cut tapers into the scalp. The upper crown is bare.
        0.172 + 0.212 * cos(t) - (thin ? 0.039 * (1 - ss((t - 0.45) / 0.58)) : 0),
        0.211 * r * c - 0.024,
        base,
        0.57 + 0.11 * cos(21 * a - v * 5),
      ]
    },
    'hair',
    true,
    true,
  )
  for (let i = 0; i < 18; i += fine ? 1 : 2) {
    const t = (tau * i) / 18,
      cs = cos(t)
    if (cs > (thin ? 0.123 : 0.33)) continue
    if (braid && cs < -0.25) continue
    const points = []
    const sw = (random(id + 191 + i)() - 0.5) * 0.43
    for (let j = 0; j <= 8; j++) {
      const f = j / 8,
        ang =
          t +
          f * sw +
          (style === 'straight' ? 0.046 : 0.225) * sin(5 * f + t * 2) +
          (curl ? 0.21 * sin(f * 14) : 0.055 * sin(f * 8)) +
          0.26 * ss((f - 0.6) * 3) * Math.sign(sin(t))
      const u = 0.55 + (curl ? 1.82 : 1.59) * f
      const r =
        0.161 * sin(u) +
        0.023 +
        (traits.will ? (stranded ? 0.027 : 0.039) : 0.015) * f * f -
        0.013 * cos(6 * f + t * 5) -
        (bare ? 0 : 0.012 * f * f)
      points.push([
        sin(ang) * r,
        0.188 +
          0.192 * cos(u) -
          (traits.will
            ? stranded
              ? 0.098
              : 0.134
            : (bare ? 0.061 : 0.03) + locks * (bare ? 0.071 : 0.039) - (thin ? 0.014 : 0)) *
            f *
            f +
          0.022 * cs +
          0.029 * sin(i * 2.13) * f +
          (bare ? 0 : 0.036 * f * f),
        cos(ang) * r * 1.07 - 0.026,
        0.001 + 0.035 * pow(sin(PI * f), 0.61),
      ])
    }
    lock(points, 0.71, i, 0.85)
  }

  if (bare && !thin) {
    const comb = curl ? -0.065 : 0.083
    for (let i = -8; i <= 8; i += fine ? 1 : 2) {
      const u = i / 8

      let points = []
      const o = random(id + 117 + i)()
      for (let j = 0; j <= 8; j++) {
        const f = j / 8
        const a =
          u * 1.38 - (curl ? -0.14 : 0.42) * sin(f * PI * 0.92) + comb * 2.1 + 0.029 * sin(i * 4 + f * 5)
        const end =
          (traits.will ? 0.97 - 0.16 * sin(3.1 * abs(u)) : 1.207) +
          0.218 * abs(u) +
          0.084 * sin(i * 1.55) +
          0.058 * o +
          (curl ? 0.071 : 0) -
          crown * 0.122 -
          worn * 0.08
        const t = -0.64 + f * (end + 0.64)
        const extra = cos(u * 5 + f * 4)
        const h = 0.176 + 0.012 * sin(PI * f) + 0.009 * cos(u * 5 + f * 5) + 0.009 * o
        let x = h * sin(t) * sin(a) + comb * 0.57 * (1 - f)
        let y = 0.172 + (0.212 + 0.011 * extra) * cos(t) + 0.008 * sin(f * 6 + u * 7)
        let z = -0.022 + (0.216 + 0.01 * extra) * sin(t) * cos(a)
        if (style === 'coil') {
          x += 0.021 * sin(f * 19 + u * 6)
          y += 0.023 * cos(f * 18 + u * 9)
          z += 0.023 * cos(f * 19 + u * 6)
        } else if (curl) {
          x += 0.029 * sin(f * 8.2 + u * 7.3)
          y += 0.015 * cos(f * 7.6 + u * 6.3)
          z += 0.017 * sin(f * 8 - u * 5.8)
        } else {
          x -= 0.049 * sin(PI * f) * sin(t)
          x += 0.012 * cos(8 * f + u * 6)
        }
        const r = (0.026 + 0.006 * o + 0.004 * extra) * (0.019 + pow(sin(PI * f), 0.46))
        points.push([x, y, z, r])
      }
      lock(points, 0.65, i, 1.03 + o * 0.2)
    }
  }
  if (bare && thin) {
    // Narrow swept-back locks leave the brow and crown visible.
    for (const d of [-1, 1])
      for (let j = 0; j < 6; j++) {
        const u = j / 5,
          pts = []
        for (let i = 0; i < 12; i++) {
          const v = i / 11,
            t = 1.185 + 0.51 * u + v * (1.64 - 0.4 * u)
          const p = 0.69 + u * 0.66 + 0.42 * v
          const r = 0.18 * sin(p)
          pts.push([
            d * r * sin(t),
            0.177 + 0.208 * cos(p),
            1.16 * r * cos(t) - 0.022,
            0.001 + 0.021 * pow(sin(PI * v), 0.63),
          ])
        }
        lock(pts, 0.59, 63 + j, 1.02 + 0.15 * u)
      }
  }
  if (bare && (curl || braid)) {
    for (const d of [-1, 1])
      for (let k = 0; k < (fine ? 8 : 4); k++) {
        const u = k / (fine ? 7 : 3),
          points = []
        for (let j = 0; j <= 9; j++) {
          const f = j / 9
          const angle = (0.2 + u) * 1.19 + 0.15 * sin(f * 5 + u * 6)
          const a = 0.27 + 0.94 * f + 0.14 * u * f
          const radius = 0.193 + 0.014 * cos(f * 8 + u * 7)
          const loose = braid ? 0 : 0.014 * sin(11 * f + u * 9)
          points.push([
            d * radius * sin(a) * sin(angle) + loose,
            0.182 + 0.204 * cos(a) + loose,
            0.233 * sin(a) * cos(angle) - 0.026,
            0.0003 + 0.024 * pow(sin(f * PI), 0.6),
          ])
        }
        lock(points, 0.67, 42 + k, 1.06)
      }
  }
  if (bare && braid) {
    for (const d of [-1, 1])
      for (let j = 0; j < 3; j++) {
        const points = []
        for (let k = 0; k <= 30; k++) {
          const v = k / 30,
            a = tau * (v * 5 + j / 3),
            r = 0.014 * (1 - 0.48 * v)
          points.push([
            d * (0.177 + r * cos(a) + 0.042 * v),
            0.19 - 0.479 * v,
            -0.023 + 0.185 * ss(v * 1.59) + r * sin(a),
            0.017 - 0.008 * v,
          ])
        }
        lock(points, 0.94, j, 1.23)
      }
  }
  if (!thin && !braid && bare)
    for (let j = 0; j < 6; j += fine ? 1 : 2) {
      const u = j / 5,
        r = 0.018 - 0.006 * u
      const P = [
        [0.044, 0.34, 0.065, 0.001],
        [0.054, 0.337 - u * 0.034, 0.136, r],
        [0.012, 0.31 - u * 0.038, 0.165, r * 1.43],
        [-0.044, 0.287 - u * 0.049, 0.185 - u * 0.006, r * 1.51],
        [-0.09, 0.273 - u * 0.045, 0.162 + r * 0.4, r * 1.22],
        [-0.136, 0.263 - u * 0.054, 0.124 + 0.013 * u, r * 0.92],
        [-0.153, 0.233 - u * 0.054, 0.094 + 0.017 * u, r * 0.49],
        [-0.168, 0.215 - u * 0.043, 0.073, 0.0003],
      ]
      const Q = [
        [0.017, 0.349, 0.057, 0.001],
        [0.052, 0.35 - u * 0.049, 0.124, 0.021],
        [0.095, 0.316 - u * 0.061, 0.153, 0.022],
        [0.122, 0.284 - u * 0.064, 0.145, 0.027],
        [0.148, 0.262 - u * 0.07, 0.112, 0.021],
        [0.167, 0.222 - u * 0.054, 0.087, 0.014],
        [0.176, 0.168 - u * 0.025, 0.047, 0.0002],
      ]
      if (curl) {
        for (let [v, point] of P.entries()) {
          point[0] = -0.084 * sin((v / 7) * 2.6) + 0.046 - (0.113 * v) / 7 + 0.023 * sin(1.36 * v - u)
          point[1] += 0.028 * sin(1.17 * v + u * 2.6) - 0.01
          point[2] += 0.016 * sin(v * 1.56 + u * 0.85)
        }
      }
      if (style === 'straight' || style === 'coil')
        for (const points of [P, Q]) {
          points.forEach((p, k) => {
            p[1] -= 0.005 * k
            p[2] += 0.006
            if (style === 'coil') {
              p[0] += 0.024 * cos(k * 2 + u)
              p[1] += 0.017 * sin(k * 2 + u)
            }
          })
        }
      lock(P, 0.67, 5 + j, 0.95 + 0.29 * rand())
      lock(Q, 0.71, j, 0.83 + 0.25 * rand())
    }
  for (const d of [-1, 1]) {
    for (let j = 0; j < 4; j += fine ? 1 : 3) {
      const r = 0.009 + j * 0.004,
        u = j / 3
      lock(
        [
          [d * 0.112, 0.293, thin ? 0.025 : 0.095, 0.002],
          [d * 0.159, 0.259, thin ? 0.042 : 0.078, r],
          [d * 0.165, 0.224, 0.059, r * 1.56],
          [d * 0.176, 0.166, 0.031 + 0.015 * u, r * 1.1],
          [d * 0.166, 0.125 - 0.021 * u, 0.04 + 0.012 * u, r * 0.79],
          [d * 0.154, 0.107 - 0.019 * u, 0.048 + 0.018 * u, 0.0005],
        ],
        0.62,
        8 + j,
        0.67,
      )
    }
  }

  if (!bare && !thin && !veil) {
    // Short separated wisps interrupt the edge of the cap at the temples.
    for (const d of [-1, 1])
      for (let i = 0; i < (fine ? 5 : 2); i++) {
        const u = i / (fine ? 4 : 1)
        lock(
          [
            [d * 0.092, 0.292, 0.101, 0.002],
            [d * 0.109, 0.26, 0.133, 0.018],
            [d * (0.118 + 0.014 * u), 0.213, 0.12 - 0.014 * u, 0.016],
            [d * (0.132 + 0.015 * u), 0.193 - 0.025 * u, 0.106 - 0.012 * u, 0.009],
            [d * (0.141 + 0.009 * u), 0.185 - 0.057 * u, 0.09 - 0.017 * u, 0.0003],
          ],
          0.64,
          31 + i,
          1,
        )
      }
  }
  if (!bare) {
    const bin = b.bins.get('hair')
    for (let i = 0; i < bin.pos.length; i += 3) {
      const w = ss((bin.pos[i + 1] - 0.158) / 0.115)
      if (veil) {
        const x = bin.pos[i],
          z = bin.pos[i + 2] + 0.037
        const radius = Math.hypot(x, z)
        const limit = 0.19 - 0.061 * ss((bin.pos[i + 1] - 0.248) / 0.113)
        const shrink = min(
          1,
          (limit + 0.036 * ss((z - 0.132) / 0.046) * ss((0.305 - bin.pos[i + 1]) / 0.071)) /
            max(0.0001, radius),
        )
        bin.pos[i] *= shrink
        bin.pos[i + 2] = z * shrink - 0.037
      }
      bin.pos[i] *= 1 - 0.105 * w
      bin.pos[i + 2] *= 1 - 0.083 * w
      bin.pos[i + 1] -= 0.024 * w
    }
  }
  if (veil && !thin) {
    // Parted arcs meet above the forehead, inside the opening of the hood.
    for (const d of [-1, 1])
      for (let i = 0; i < (fine ? 5 : 3); i++) {
        const k = i / (fine ? 4 : 2)
        const points = []
        for (let j = 0; j <= 8; j++) {
          const f = j / 8
          const a = 0.025 + f * 1.01
          const y = 0.27 - 0.087 * f - 0.022 * k + 0.008 * sin(PI * f + d * 0.32)
          const r = 0.181 + 0.007 * sin(PI * f)
          points.push([d * r * sin(a), y, r * cos(a) + 0.001, 0.001 + 0.013 * pow(sin(f * PI), 0.42)])
        }
        lock(points, 0.69, 77 + i, 1.03 - k * 0.18)
      }
  }
  if (shape) shape(b.bins.get('hair'))
  b.finish(fall, { hair: kit.hairMat })
  const pos = fall.children[0].geometry.attributes.position
  pos.setUsage(T.DynamicDrawUsage)
  for (const p of loose) p.push(pos.array[p[0]], pos.array[p[0] + 1], pos.array[p[0] + 2])
  return (time, stride, pose) => {
    const wet = pose?.wet || 0,
      run = (pose?.run || 0) * stride,
      phase = time * 2.8 + (id % 30)
    const wind =
      (0.002 * sin(phase) + 0.004 * stride * sin(phase * 3) + 0.011 * (pose?.turn || 0)) * (1 - wet)
    const bounce = (0.003 * stride + 0.006 * run) * sin(phase * 4)
    for (let i = 0; i < loose.length; i++) {
      const [k, w, offset, x, y, z] = loose[i]
      pos.array[k] = x + w * (wind + 0.0014 * cos(phase + offset) - wet * x * 0.043)
      pos.array[k + 1] = y + w * (bounce - 0.012 * wet)
      pos.array[k + 2] = z - w * (0.006 * stride + 0.007 * run + wet * z * 0.043)
    }
    pos.needsUpdate = true
  }
}
