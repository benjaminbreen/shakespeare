// What Will takes up from a stall to look at: an apple, an onion, rosemary,
// a sheet of paper. Metres, life size, each with its origin at its middle or
// where it is held. Made like the props in props.js.
import * as T from 'three'
import { ball, rod, surf, leaf, lumps, ease, clamp, lerp, mix, chance } from '../../creatures/small/kit.js'
import { finish as F } from '../../things/surfaces.js'
import { made, grown } from './props.js'
import { sheetOf } from './paper.js'

const { sin, cos, PI, abs, max, min, exp, atan2, acos, hypot, sqrt } = Math
const tau = PI * 2
const V = (x, y, z) => new T.Vector3(x, y, z)
const own = (mesh) => ((mesh.userData.own = true), mesh)
const col = (c) => new T.Color(c)
const cloud = (d, n, k = 0) => lumps(d.x * n + k, d.y * n + k * 0.7, d.z * n - k)

// ---- Fruit. An apple's skin is so far from its middle in a direction `d`.
const R = 0.037
const form = (d) => {
  const top = acos(clamp(d.y, -1, 1)), round = atan2(d.z, d.x)
  return 1 + 0.03 * sin(round * 5 + 1) * sin(top) ** 2 * lerp(1.5, 0.7, ease(-0.4, 0.4, d.y)) - 0.24 * exp(-((top / 0.3) ** 2)) - 0.15 * exp(-(((PI - top) / 0.26) ** 2)) + 0.035 * sin(top) + 0.05 * (cloud(d, 1.1) - 0.5)
}
const stalk = (k, y, colour = 0x4a3418) => rod(k, [[0, y * 0.78, 0], [0.001, y * 1.02, -0.001], [0.004, y * 1.34, -0.004]], [0.0014, 0.0011, 0.0016], 7, 8, colour, { nap: 'horn' })
// The colour of a sound ripe skin: streaks of red over yellow, with pale specks.
function ripe(d, red = 1) {
  const streak = lumps(atan2(d.z, d.x) * 9, d.y * 1.6, 5), flush = ease(0.3, 0.62, cloud(d, 1.4, 3) * 0.5 + 0.5 * red)
  const c = mix(0xa88f3c, 0x7c1812, flush * (0.7 + 0.5 * streak)).lerp(col(0x4c0c0c), 0.45 * ease(0.55, 0.9, streak) * flush)
  if (chance(Math.round(d.x * 60) * 7 + Math.round(d.y * 60) * 13 + Math.round(d.z * 60) * 3) > 0.975) c.lerp(col(0xc8a878), 0.24)
  return c.lerp(col(0x8f7a3a), ease(0.86, 0.985, d.y) * 0.9)
}
// Its good side is to +z and what is wrong with it to -z.
export function falseApple() {
  const hole = V(0.34, 0.1, -0.93).normalize(), rot = V(-0.12, -0.06, -1).normalize(), moulds = [[-0.42, 0.24, -0.88], [-0.2, -0.36, -0.92], [0.1, 0.34, -0.94], [-0.05, 0.02, -1], [-0.55, -0.12, -0.8]].map((p) => V(...p).normalize())
  const depth = (d) => {
    const a = acos(clamp(d.dot(rot), -1, 1)), edge = 0.94 + 0.22 * (cloud(d, 3, 7) - 0.5) * 2
    return { bad: ease(edge, edge - 0.14, a), rim: ease(edge + 0.1, edge, a) * ease(edge - 0.16, edge - 0.04, a), well: acos(clamp(d.dot(hole), -1, 1)) }
  }
  return grown((k) => {
    const P = V(0, 0, 0)
    // The poles are at the good side and the bad, so both are finely cut.
    const q = new T.Quaternion().setFromUnitVectors(V(0, 0, 1), rot)
    const at = (u, v) => {
      P.set(sin(PI * v) * cos(u * tau), sin(PI * v) * sin(u * tau), cos(PI * v)).applyQuaternion(q)
      const { bad, well } = depth(P)
      // Sunk and wrinkled where it is rotten, with rings like a pond's.
      const a = acos(clamp(P.dot(rot), -1, 1))
      return P.clone().multiplyScalar(R * form(P) * (1 - bad * (0.1 + 0.006 * sin(a * 40 + 4 * cloud(P, 4)) + 0.05 * (cloud(P, 9) - 0.5)) - 0.2 * exp(-((well / 0.085) ** 2)))).toArray()
    }
    surf(k, at, 64, 64, (u, v) => {
      P.set(sin(PI * v) * cos(u * tau), sin(PI * v) * sin(u * tau), cos(PI * v)).applyQuaternion(q)
      const { bad, rim, well } = depth(P)
      const c = ripe(P, 0.95)
      if (bad > 0.02) {
        c.lerp(mix(0x5a3312, 0x2a180c, cloud(P, 5)), bad)
        const a = acos(clamp(P.dot(rot), -1, 1))
        c.lerp(col(0x7a4e24), 0.2 * bad * ease(0.4, 1, sin(a * 40 + 4 * cloud(P, 4))))
        const grey = max(...moulds.map((m) => exp(-((acos(clamp(P.dot(m), -1, 1)) / 0.085) ** 2)))) * (0.6 + 0.8 * cloud(P, 30))
        c.lerp(col(0xa9ab96), clamp(grey) * bad * 0.8)
      }
      c.lerp(col(0xa8732e), rim * 0.7)
      if (well < 0.17) c.lerp(col(well < 0.075 ? 0x0c0603 : 0x3a1e0c), ease(0.17, 0.1, well))
      return [c, bad > 0.5 ? 'bare' : 'horn']
    })
    stalk(k, R * 0.86)
    // Frass at the mouth of the worm's hole, and the worm.
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, r = 0.0028 + 0.0012 * chance(i), out = R * form(hole) * 0.985
      const c = hole.clone().multiplyScalar(out).add(V(cos(a) * r, sin(a) * r, 0))
      ball(k, c.toArray(), [0.0008, 0.0007, 0.0008], 6, 4, 0x5a3416)
    }
    const s = hole.clone().multiplyScalar(R * 0.9), e = (x, y, f) => s.clone().addScaledVector(hole, f).add(V(x, y, 0)).toArray()
    rod(k, [e(0, 0, -0.004), e(0, 0, 0.004), e(0.002, 0.003, 0.0085), e(0.0055, 0.0035, 0.011)], [0.0021, 0.0022, 0.0021, 0.0016], 9, 16, (u, v) => mix(0xe6cfa0, 0xcfa878, 0.5 + 0.5 * sin(v * 60)), { nap: 'wet' })
    ball(k, e(0.0062, 0.0035, 0.0112), [0.0015, 0.0015, 0.0015], 8, 6, 0x4a2210, { nap: 'eye' })
  })
}
// One that goes from green to ripe to rotten: age(0), age(1), age(2).
export function ageing(pear = false) {
  // How far its skin is from its middle. A pear is full below and draws in to
  // a blunt neck.
  const skinOf = (d) => {
    if (!pear) return d.clone().multiplyScalar(R * form(d))
    const t = 1 - acos(clamp(d.y, -1, 1)) / PI, s = max(0, (t - 0.4) / 0.6), e = V(d.x, 0, d.z)
    if (e.lengthSq() > 1e-9) e.normalize()
    const round = t < 0.4 ? sin((t / 0.4) * PI * 0.5) ** 0.8 : lerp(1, 0.4, ease(0, 0.82, s)) * Math.sqrt(max(0, 1 - max(0, (s - 0.8) / 0.2) ** 2))
    const y = t < 0.4 ? -0.98 * cos((t / 0.4) * PI * 0.5) : 1.52 * s ** 0.92
    return e.multiplyScalar(R * round * 1.04 * (1 + 0.03 * (cloud(d, 1.3) - 0.5))).setY(R * (y - 0.12 * exp(-((t / 0.06) ** 2)) * -1))
  }
  const dirs = []
  const mesh = grown((k) => {
    surf(k, (u, v) => {
      const d = V(sin(PI * v) * cos(u * tau), cos(PI * v), sin(PI * v) * sin(u * tau))
      return skinOf(d).toArray()
    }, 44, 40, (u, v) => {
      dirs.push(V(sin(PI * v) * cos(u * tau), cos(PI * v), sin(PI * v) * sin(u * tau)))
      return [0x6a8a30, 'horn']
    })
  })
  const g = mesh.geometry, { position, color, normal } = g.attributes, n = dirs.length
  const firm = Float32Array.from(position.array)
  const soft = new Float32Array(n * 3), shades = [0, 1, 2].map(() => new Float32Array(n * 3))
  dirs.forEach((d, i) => {
    // It wrinkles from the stalk down and sinks to one side.
    const ring = atan2(d.z, d.x), wrinkle = 0.045 * sin(ring * 17 + 3 * cloud(d, 3)) * sin(acos(clamp(d.y, -1, 1))) ** 0.7
    const dent = 0.2 * exp(-(hypot(d.x - 0.35, d.y - 0.1, d.z - 0.86) ** 2) * 2.6)
    const r = 0.86 + wrinkle - dent + 0.05 * (cloud(d, 4, 9) - 0.5), p = skinOf(d)
    soft.set([p.x * r * 1.03, p.y * r * 0.88 - 0.003, p.z * r * 1.03], i * 3)
    const green = mix(0x4c6c26, 0x6d8438, cloud(d, 3)).lerp(col(0x8a9a50), 0.4 * ease(0.6, 0.9, cloud(d, 14)))
    const good = pear ? mix(0xc7a23c, 0xb9862c, cloud(d, 3)).lerp(col(0x9a4a22), 0.7 * ease(0.1, 0.9, d.x * 0.7 + d.z * 0.5)) : ripe(d)
    const spots = max(exp(-(hypot(d.x - 0.35, d.y - 0.1, d.z - 0.86) ** 2) * 5), 0.8 * exp(-(hypot(d.x + 0.6, d.y - 0.3, d.z - 0.6) ** 2) * 9))
    const bad = mix(0x7a4a1c, 0x4a2a10, cloud(d, 4)).lerp(col(0x24140a), clamp(spots * 1.1)).lerp(col(0xc9c8b4), 0.6 * ease(0.5, 0.92, spots) * ease(0.2, 0.6, cloud(d, 5)))
    ;[green, good, bad].forEach((c, j) => shades[j].set([c.r, c.g, c.b], i * 3))
  })
  const stem = grown((k) => stalk(k, R * (pear ? 1.78 : 0.86)))
  const group = new T.Group()
  group.add(mesh, stem)
  let was = -1
  group.age = (a) => {
    if (abs(a - was) < 0.004) return
    was = a
    const i = a < 1 ? 0 : 1, k = a - i, s = clamp(a - 1), s2 = s * s * (3 - 2 * s), P = position.array, C = color.array
    for (let j = 0; j < n * 3; j++) {
      P[j] = lerp(firm[j] * (a < 1 ? 0.84 + 0.16 * a : 1), soft[j], s2)
      C[j] = lerp(shades[i][j], shades[i + 1][j], k)
    }
    position.needsUpdate = color.needsUpdate = true
    if (s2 > 0 || normal.stale) {
      g.computeVertexNormals()
      normal.stale = s2 > 0
    }
    stem.scale.setScalar(1 - 0.12 * s2)
    stem.position.y = -0.006 * s2
  }
  group.age(0)
  return group
}

// ---- An onion cut in half, with the cut face to +z.
export const halfOnion = () =>
  grown((k) => {
    const r = 0.034, tall = (y) => 1 + (y > 0 ? 0.22 * ease(0.55, 1, y) : 0)
    // The papery skin behind it, dry and veined from root to neck.
    surf(k, (u, v) => {
      const a = PI * v, b = PI * u, d = V(sin(a) * cos(b), cos(a), -sin(a) * sin(b))
      return [d.x * r, d.y * r * tall(d.y) * 0.95, d.z * r * 0.92]
    }, 40, 34, (u, v) => {
      const line = sin(u * 74 + 2 * lumps(v * 5, u * 6, 1)), flake = lumps(u * 9, v * 7, 4)
      return [mix(0xb2662a, 0xdca154, 0.5 + 0.3 * line + 0.4 * (flake - 0.5)).lerp(col(0x6a3412), 0.5 * ease(0.62, 0.8, flake)), 'horn']
    }, { closed: false, turn: false })
    // The cut face: rings inside one another, each with a bright wet edge.
    surf(k, (u, v) => {
      const b = u * tau, y = sin(b), f = v
      return [cos(b) * r * f * 0.985, y * r * f * tall(y) * 0.935, 0.0006 * sin(f * 55) - 0.0004 * (1 - f)]
    }, 72, 64, (u, v) => {
      const b = u * tau, wob = 0.012 * sin(b * 3 + 1) + 0.008 * sin(b * 7)
      const f = clamp(v + wob * ease(0, 0.4, v)), ring = (f * 7.2) % 1, edge = ease(0.12, 0, ring) + ease(0.9, 1, ring)
      const c = mix(0xf0eeda, 0xd6dfb8, 0.35 + 0.5 * ease(0.2, 0.9, ring)).lerp(col(0x9db678), clamp(edge) * 0.62)
      // The heart is greenish and the root end is a hard pale knot.
      c.lerp(col(0xb8cc80), ease(0.24, 0.06, v) * 0.8)
      const root = hypot(cos(b) * v, sin(b) * v + 0.93) / 0.2
      c.lerp(col(0xcdb98a), ease(1, 0.4, root) * 0.9)
      if (v > 0.965) c.lerp(col(0xa65c26), 0.85)
      return [c, 'eye']
    }, { nap: 'eye', closed: false })
    // Roots below and the dry neck above.
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4, q = 0.0006 * i ** 0.75
      rod(k, [[cos(a) * q, -r * 0.93, -0.004 + sin(a) * q], [cos(a) * q * 2.4, -r * 1.08, -0.004 + sin(a) * q * 2.2], [cos(a + 0.6) * q * 4.4, -r * (1.16 + 0.1 * chance(i)), -0.004 + sin(a + 0.6) * q * 4]], [0.0004, 0.00034, 0.0002], 4, 5, mix(0xc8b088, 0x8a6a40, chance(i * 3)))
    }
    rod(k, [[0, r * 1.1, -0.004], [0.001, r * 1.34, -0.005], [0.006, r * 1.62, -0.004], [0.013, r * 1.8, -0.002]], [0.006, 0.0036, 0.003, 0.0007], 9, 12, (u, v) => mix(0xc07a34, 0xe0b468, 0.5 + 0.5 * sin(u * 40)), { nap: 'horn' })
    // Juice standing on it.
    for (const [x, y, q] of [[0.012, -0.012, 0.0017], [-0.014, 0.006, 0.0013], [0.004, 0.018, 0.0011], [-0.007, -0.02, 0.0014], [0.02, 0.006, 0.001]]) ball(k, [x, y, 0.0004], [q, q * 1.1, q * 0.7], 10, 7, 0xe4ecca, { nap: 'eye' })
  })

// ---- Rosemary: a handful of sprigs tied with a white tape, along y.
export function rosemary() {
  const g = new T.Group()
  g.add(grown((k) => {
    for (let s = 0; s < 9; s++) {
      const a = s * 2.4, lean = s ? 0.012 + 0.0042 * s : 0, high = 0.17 - 0.0085 * s + 0.012 * chance(s * 5)
      const foot = [cos(a) * 0.004, -0.075 - 0.012 * chance(s), sin(a) * 0.004]
      const line = [foot, [cos(a) * 0.0045, 0, sin(a) * 0.0045], [cos(a) * lean * 0.55, high * 0.5, sin(a) * lean * 0.55], [cos(a) * lean * 1.5, high, sin(a) * lean * 1.5]]
      rod(k, line, [0.0019, 0.0017, 0.0012, 0.0006], 6, 16, (u, v) => mix(0x6a5236, 0x6f7a44, ease(0.4, 0.95, v)))
      const curve = new T.CatmullRomCurve3(line.map((p) => V(...p)), false, 'centripetal')
      const n = 58
      for (let i = 0; i < n; i++) {
        // Needles in pairs round the stem, shorter to the tip.
        const f = 0.4 + 0.6 * (i / n), p = curve.getPoint(f), t = curve.getTangent(f), b = i * 1.72 + s
        const side = V(cos(b), 0, sin(b)).addScaledVector(t, -t.x * cos(b) - t.z * sin(b)).normalize()
        const long = (0.021 - 0.009 * ease(0.75, 1, f)) * (0.8 + 0.4 * chance(i * 7 + s)), up = 0.55 + 0.5 * f
        const tip = p.clone().addScaledVector(side, long * 0.82).addScaledVector(t, long * up)
        const mid = p.clone().addScaledVector(side, long * 0.52).addScaledVector(t, long * up * 0.42)
        const tone = mix(0x40573a, 0x6f8258, chance(i * 3 + s * 11))
        rod(k, [p.toArray(), mid.toArray(), tip.toArray()], [0.0008, 0.00125, 0.00025], 5, 3, (u) => (cos(u * tau) > 0 ? tone : tone.clone().lerp(col(0xa9b28e), 0.6)), { nap: 'horn', flat: 0.45, up: side.clone().cross(t).toArray() })
        // A few late flowers low down among them.
        if (i % 13 === 5 && s % 2 === 0 && f > 0.55) {
          const c = p.clone().addScaledVector(side, 0.006).addScaledVector(t, 0.005)
          for (let j = 0; j < 5; j++) {
            const w = j * 1.257 + i
            leaf(k, c.toArray(), c.clone().addScaledVector(side, 0.0042).add(V(cos(w) * 0.0036, 0.0016 + sin(w) * 0.0034, sin(w * 1.3) * 0.003)).toArray(), 0.0034, 0x9aa0cc, { vein: 0xc8cbe8, n: 4, m: 3 })
          }
        }
      }
    }
  }))
  g.add(made((b) => {
    b.kind = F.linen
    for (const y of [-0.004, 0.0035]) b.lathe(0, y, 0, [[-0.0036, 0.0098], [0, 0.0106], [0.0036, 0.0098]], 0xe9dfc6, 16)
  }))
  // The bow, and its two ends hanging.
  g.add(grown((k) => {
    const tape = (pts, w) => {
      const c = new T.CatmullRomCurve3(pts.map((p) => V(...p)))
      surf(k, (u, v) => {
        const p = c.getPoint(clamp(v))
        return [p.x, p.y + (u - 0.5) * w, p.z + 0.0006 * sin(v * 30)]
      }, 3, 26, (u) => (abs(u - 0.5) > 0.3 ? 0xd9cdb0 : 0xf2ead6), { closed: false })
    }
    for (const d of [-1, 1]) {
      tape([[0, 0, 0.0108], [d * 0.013, 0.006, 0.019], [d * 0.0245, 0.002, 0.016], [d * 0.014, -0.004, 0.0125], [0, 0, 0.0112]], 0.0062)
      tape([[0, 0, 0.0115], [d * 0.007, -0.011, 0.0165], [d * 0.0105, -0.028, 0.0135], [d * 0.016, -0.046, 0.0165]], 0.006)
    }
    ball(k, [0, 0, 0.0125], [0.0036, 0.0042, 0.0032], 10, 7, 0xece2ca)
  }))
  return g
}

// ---- A loaf broken across, still hot. The crumb is to +z.
export const brokenLoaf = () =>
  grown((k) => {
    const w = 0.068, h = 0.045
    const torn = (x, y) => 0.013 * (lumps(x * 60 + 4, y * 60, 2) - 0.5) + 0.009 * (lumps(x * 170, y * 170, 7) - 0.5) + 0.012 * (x / w) ** 2 - 0.004
    surf(k, (u, v) => {
      const a = (PI / 2) * v, b = u * tau, y = sin(b)
      const r = [cos(b) * w * cos(a), (y > 0 ? h : h * 0.62) * y * cos(a), -sin(a) * w * 1.05]
      if (v < 0.02) r[2] += torn(r[0], r[1])
      return r
    }, 56, 24, (u, v, p) => {
      const top = clamp(p[1] / h), n = lumps(p[0] * 60, p[1] * 60, p[2] * 60)
      const c = mix(0x80502a, 0xa87a48, n).lerp(col(0x4a2a14), 0.65 * ease(0.45, 1, top + 0.3 * (n - 0.5))).lerp(col(0xe6cfa0), 0.5 * ease(0.6, 0.85, lumps(p[0] * 34 + 5, p[1] * 34, p[2] * 34)) * (1 - top))
      return [c, 'bare']
    }, { closed: true })
    surf(k, (u, v) => {
      const b = u * tau, x = cos(b) * w * v, y = (sin(b) > 0 ? h : h * 0.62) * sin(b) * v
      const pit = ease(0.62, 0.78, lumps(x * 330 + 2, y * 330, 9)) * 0.0014 + ease(0.6, 0.8, lumps(x * 130, y * 130, 3)) * 0.0022
      return [x, y, torn(x, y) - pit * ease(1, 0.86, v)]
    }, 84, 52, (u, v, p) => {
      const b = u * tau, x = cos(b) * w * v, y = (sin(b) > 0 ? h : h * 0.62) * sin(b) * v
      const pit = max(ease(0.6, 0.78, lumps(x * 330 + 2, y * 330, 9)), ease(0.6, 0.8, lumps(x * 130, y * 130, 3)))
      const c = mix(0xd9cbaa, 0xc4b088, lumps(x * 90, y * 90, 1)).lerp(col(0x8a7048), 0.42 * pit)
      if (chance(Math.round(x * 900) * 31 + Math.round(y * 900)) > 0.975) c.lerp(col(0x7a4a20), 0.7)
      return [c.lerp(col(0xa8682c), ease(0.93, 1, v)), 'bare']
    }, { closed: false })
  })

// ---- A turned wooden cup of ale. Its foot is at y = 0.
export function cupOfAle() {
  const g = new T.Group()
  g.add(made((b) => {
    b.kind = F.oak
    b.lathe(0, 0, 0, [[0, 0.001], [0, 0.026], [0.004, 0.0285], [0.01, 0.025], [0.022, 0.029], [0.05, 0.0365], [0.078, 0.0405], [0.094, 0.0412], [0.0965, 0.0398], [0.094, 0.0384], [0.07, 0.0366], [0.03, 0.028]], 0x7d5f42, 28)
    b.kind = F.plain
    for (const y of [0.0435, 0.0475, 0.0855]) b.lathe(0, y, 0, [[-0.0009, 0.035 + (y - 0.04) * 0.14], [0, 0.0362 + (y - 0.04) * 0.14], [0.0009, 0.035 + (y - 0.04) * 0.14]], 0x3c2614, 28)
  }))
  const top = new T.Group()
  top.position.y = 0.083
  const ale = own(new T.Mesh(new T.CircleGeometry(0.0378, 40).rotateX(-PI / 2), new T.MeshPhongMaterial({ color: 0x6e3a10, specular: 0xffd9a0, shininess: 90, emissive: 0x180a02 })))
  top.add(ale)
  // A broken ring of froth, thickest on the side it was poured.
  top.add(grown((k) => {
    for (let i = 0; i < 420; i++) {
      const a = i * 2.39996, edge = 0.0372 - 0.024 * chance(i * 3) ** 2 * (0.5 + 0.5 * cos(a - 1)), r = 0.0005 + 0.0012 * chance(i * 7) ** 2
      ball(k, [cos(a) * edge, 0.0004 + r * 0.3, sin(a) * edge], [r, r * 0.75, r], 7, 4, mix(0xe2d3b0, 0xb89a68, chance(i)), { nap: 'eye' })
    }
  }))
  g.add(top)
  return Object.assign(g, { top })
}

// ---- A clean sheet, held by its lower left corner. It stands in x and y.
// With the light behind it the wires of the mould show, and the maker's pot.
export function cleanSheet() {
  const w = 0.21, h = 0.3, n = 22
  const material = sheetOf('clean sheet', w, h, (c, W, H) => {
    c.fillStyle = 'rgba(120,94,58,.05)'
    for (let y = 0; y < H; y += H / 210) c.fillRect(0, y, W, 1.3)
    c.strokeStyle = 'rgba(255,252,240,.34)'
    c.lineWidth = W / 130
    c.lineJoin = c.lineCap = 'round'
    // A one-handled pot, the commonest mark.
    c.save()
    c.translate(W * 0.5, H * 0.46)
    const s = W / 11
    c.beginPath()
    c.moveTo(-0.7 * s, -1.2 * s)
    c.bezierCurveTo(-1.5 * s, -0.2 * s, -1.3 * s, 1.1 * s, -0.5 * s, 1.35 * s)
    c.lineTo(-0.7 * s, 1.8 * s)
    c.lineTo(0.7 * s, 1.8 * s)
    c.lineTo(0.5 * s, 1.35 * s)
    c.bezierCurveTo(1.3 * s, 1.1 * s, 1.5 * s, -0.2 * s, 0.7 * s, -1.2 * s)
    c.closePath()
    c.moveTo(1.05 * s, -0.75 * s)
    c.bezierCurveTo(2.3 * s, -0.9 * s, 2.3 * s, 0.8 * s, 1.12 * s, 0.7 * s)
    c.moveTo(-0.8 * s, -1.2 * s)
    c.lineTo(-0.6 * s, -1.8 * s)
    c.lineTo(-0.2 * s, -1.35 * s)
    c.lineTo(0, -2 * s)
    c.lineTo(0.2 * s, -1.35 * s)
    c.lineTo(0.6 * s, -1.8 * s)
    c.lineTo(0.8 * s, -1.2 * s)
    c.stroke()
    c.font = `${s * 0.95}px "Fell", Georgia, serif`
    c.fillStyle = 'rgba(255,252,240,.4)'
    c.textAlign = 'center'
    c.fillText('P  G', 0, 0.55 * s)
    c.restore()
  }, { tone: '#f1e7ce' })
  const geometry = new T.PlaneGeometry(w, h, n, n)
  geometry.translate(w / 2 - 0.03, h / 2 - 0.035, 0)
  const flat = Float32Array.from(geometry.attributes.position.array)
  const mesh = new T.Mesh(geometry, material)
  mesh.castShadow = mesh.receiveShadow = true
  mesh.frustumCulled = false
  // Held at one corner, it bows over to the other and stirs.
  mesh.stir = (t) => {
    const p = geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = flat[i * 3], y = flat[i * 3 + 1], out = hypot(max(0, x), max(0, y)), far = ease(0.02, 0.36, out)
      p.setXYZ(i, x - 0.012 * far * far, y - 0.03 * far * far, 0.055 * far * far - 0.02 * sin(PI * clamp(x / w)) * ease(0, 0.2, y) + 0.006 * far * sin(t * 2.3 - out * 14) + 0.003 * far * sin(t * 5.1 + x * 20))
    }
    p.needsUpdate = true
    geometry.computeVertexNormals()
  }
  mesh.stir(0)
  return mesh
}

// ---- A corner of white broadcloth, pinched up from the pile, with a
// dyer's thumb on it.
export function markedCloth() {
  const w = 0.44, h = 0.42, nx = 72, ny = 60
  const page = document.createElement('canvas')
  page.width = page.height = 1024
  const c = page.getContext('2d')
  c.fillStyle = '#e9e1cd'
  c.fillRect(0, 0, 1024, 1024)
  // The nap of the wool, and the weave under it.
  for (let i = 0; i < 26000; i++) {
    const a = chance(i), b = chance(i * 1.7 + 3)
    c.fillStyle = chance(i * 3.1) < 0.5 ? 'rgba(120,104,72,.07)' : 'rgba(255,253,244,.16)'
    c.fillRect(a * 1024, b * 1024, 1 + 5 * chance(i * 5), 1.4)
  }
  // The thumb: ridges in blue, darkest where it pressed.
  const print = (x, y, rx, ry, turn, dark) => {
    c.save()
    c.translate(x, y)
    c.rotate(turn)
    c.beginPath()
    c.ellipse(0, 0, rx, ry, 0, 0, tau)
    c.clip()
    const g = c.createRadialGradient(0, ry * 0.1, 2, 0, 0, ry)
    g.addColorStop(0, `rgba(28,44,104,${0.62 * dark})`)
    g.addColorStop(0.75, `rgba(30,48,112,${0.5 * dark})`)
    g.addColorStop(1, 'rgba(40,60,124,0)')
    c.fillStyle = g
    c.fillRect(-rx, -ry, 2 * rx, 2 * ry)
    c.strokeStyle = `rgba(20,30,82,${0.75 * dark})`
    c.lineWidth = 3.1
    for (let i = 1; i < 11; i++) {
      c.beginPath()
      for (let k = 0; k <= 60; k++) {
        const a = (k / 60) * tau, r = i / 9, wob = 1 + 0.05 * sin(a * 3 + i * 0.4) + 0.04 * sin(a * 5)
        const px = cos(a) * rx * r * wob, py = sin(a) * ry * r * wob - ry * 0.12 * (1 - r) + (sin(a) > 0 ? ry * 0.14 * r : 0)
        k ? c.lineTo(px, py) : c.moveTo(px, py)
      }
      c.stroke()
    }
    // Where it did not take.
    for (let i = 0; i < 90; i++) {
      c.fillStyle = 'rgba(233,225,205,.5)'
      c.fillRect((chance(i * 9) - 0.5) * 2 * rx, (chance(i * 13) - 0.5) * 2 * ry, 3 + 6 * chance(i), 2)
    }
    c.restore()
  }
  print(560, 330, 60, 40, 0.12, 1)
  const map = new T.CanvasTexture(page)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  const g = new T.PlaneGeometry(1, 1, nx, ny), p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + 0.5, v = 0.5 - p.getY(i), x = (u - 0.5) * 2
    // Gathered where he has hold of it, and falling in folds below.
    const open = 0.1 + 0.9 * ease(-0.1, 0.85, v) ** 0.8
    const fold = (0.018 * sin(x * 7.5 + 0.7) + 0.011 * sin(x * 13 + v * 2)) * ease(0.05, 0.8, v) * ease(0, 0.55, abs(x))
    // The edge stands up in a ruffle over his fingers.
    const top = 1 - ease(0, 0.09, v), ruff = sin(x * 8.5 + 1)
    p.setXYZ(i, x * (w / 2) * open * (1 + 0.55 * top), 0.03 - v * h * (1 - 0.1 * x * x) + top * (0.03 + 0.012 * ruff - 0.02 * x * x), 0.012 - 0.07 * x * x * (1 - 0.4 * v) * (1 - top) + fold + 0.02 * v + 0.014 * top * ruff)
  }
  g.computeVertexNormals()
  const mesh = own(new T.Mesh(g, new T.MeshPhongMaterial({ map, side: T.DoubleSide, shininess: 3, specular: 0x14120e })))
  mesh.castShadow = mesh.receiveShadow = true
  mesh.frustumCulled = false
  mesh.userData.map = map
  return mesh
}

// ---- A pail of water, and a drop to fall in it. Its foot is at y = 0.
export const RIM = 0.27
export function pail() {
  const g = new T.Group(), top = 0.15, foot = 0.122, level = 0.225
  g.add(made((b) => {
    b.kind = F.oak
    b.lathe(0, 0, 0, [[0, foot], [RIM * 0.5, (foot + top) / 2], [RIM, top], [RIM + 0.003, top - 0.006], [RIM, top - 0.013], [0.05, foot - 0.008]], 0x64503a, 30)
    // The joints between the staves.
    for (let i = 0; i < 15; i++) {
      const q = (i / 15) * tau, r = (y) => foot + (top - foot) * (y / RIM) + 0.0006
      b.rod([sin(q) * r(0.004), 0.004, cos(q) * r(0.004)], [sin(q) * r(RIM), RIM, cos(q) * r(RIM)], 0.0009, 0x2a1d10, 4)
      b.rod([sin(q) * (r(RIM) - 0.0145), RIM, cos(q) * (r(RIM) - 0.0145)], [sin(q) * (r(0.18) - 0.0145), 0.18, cos(q) * (r(0.18) - 0.0145)], 0.0009, 0x2a1d10, 4)
    }
    b.kind = F.metal
    for (const y of [0.05, 0.2]) {
      const r = foot + (top - foot) * (y / RIM)
      b.lathe(0, y, 0, [[-0.012, r + 0.001], [-0.012, r + 0.0042], [0.012, r + 0.0062], [0.012, r + 0.002]], 0x4a4642, 34)
    }
  }))
  // The water. Its colour is worked out point by point: dark where one looks
  // into it, bright where a ripple tips the sky into view.
  const rings = 44, turns = 60, r = 0.137
  const geometry = new T.BufferGeometry(), pos = [], index = []
  for (let i = 0; i <= rings; i++) for (let j = 0; j < turns; j++) {
    const a = (j / turns) * tau, q = (i / rings) * r
    pos.push(sin(a) * q, 0, cos(a) * q)
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < turns; j++) {
    const a = i * turns + j, b = i * turns + ((j + 1) % turns), c = a + turns, d = b + turns
    index.push(a, c, b, b, c, d)
  }
  geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(pos.length), 3))
  geometry.setIndex(index)
  const water = own(new T.Mesh(geometry, new T.MeshBasicMaterial({ vertexColors: true })))
  water.position.y = level
  water.frustumCulled = false
  g.add(water)
  const drop = own(new T.Mesh(new T.LatheGeometry([[0, -0.0052], [0.0022, -0.0046], [0.0035, -0.0026], [0.0037, -0.0004], [0.003, 0.0022], [0.0017, 0.0048], [0.0006, 0.0074], [0, 0.009]].map((p) => new T.Vector2(...p)), 18), new T.MeshPhongMaterial({ color: 0x9fb6bd, specular: 0xffffff, shininess: 160, transparent: true, opacity: 0.72, emissive: 0x27333a })))
  g.add(drop)
  const C = geometry.attributes.color, base = Float32Array.from(pos)
  // `sky` and `deep` are colours; `since` the seconds since a drop went in.
  g.ripple = (t, since, sky, deep) => {
    const P = geometry.attributes.position
    for (let i = 0; i < P.count; i++) {
      const x = base[i * 3], z = base[i * 3 + 2], q = hypot(x, z)
      let slope = 0.05 * sin(x * 60 + t * 2.1) + 0.05 * sin(z * 74 - t * 1.7), y = 0
      if (since >= 0 && since < 3.4) {
        const front = since * 0.17, back = q - front, size = exp(-since * 1.15)
        // Rings going out, and coming back from the wood.
        for (const [d, k] of [[back, 1], [2 * r - q - front, 0.55]]) if (d < 0.004) {
          const f = exp(-((d + 0.03) ** 2) * 900)
          slope += 2.6 * k * size * f * sin(d * 330)
          y += 0.0036 * k * size * f * cos(d * 330)
        }
        if (since < 0.32) y += (since < 0.1 ? -0.006 * sin((since / 0.1) * PI) : 0.012 * sin(((since - 0.1) / 0.22) * PI)) * exp(-((q / 0.007) ** 2))
      }
      P.setY(i, y)
      const towards = z / max(0.02, q), glass = clamp(0.28 + 0.3 * (z / r) + slope * (0.35 + 0.65 * towards))
      const shore = ease(r, r * 0.93, q) * 0.35 + 0.65
      C.setXYZ(i, lerp(deep.r, sky.r, glass) * shore, lerp(deep.g, sky.g, glass) * shore, lerp(deep.b, sky.b, glass) * shore)
    }
    P.needsUpdate = C.needsUpdate = true
  }
  return Object.assign(g, { water, drop, level })
}

// ---- A pike on a wet board, with a roach going down its throat. The board
// lies in x and z; the pike's head is toward -x.
export function pikeAndRoach() {
  const g = new T.Group()
  g.add(made((b) => {
    b.kind = F.oak
    for (let i = 0; i < 4; i++) b.box(0.08, -0.012, -0.165 + i * 0.11, 0.86, 0.022, 0.107, [0x6c6050, 0x5e5344, 0x736656, 0x665a4a][i])
    // Rushes under it.
    b.kind = F.plain
    for (let i = 0; i < 34; i++) {
      const x = -0.28 + 0.62 * chance(i * 3), z = -0.13 + 0.26 * chance(i * 7), a = (chance(i * 11) - 0.5) * 1.1, l = 0.12 + 0.1 * chance(i)
      b.rod([x - cos(a) * l, 0.002, z - sin(a) * l], [x + cos(a) * l, 0.003 + 0.003 * chance(i * 5), z + sin(a) * l], 0.0016, mix(0x48562c, 0x77764a, chance(i * 13)), 5)
    }
  }))
  const pike = grown((k) => {
    // Along the back from the snout to the tail: half the depth above and
    // below the middle line, and half the breadth.
    const L = 0.56, table = [[0, 0.0004, 0.0004, 0.001], [0.004, 0.0036, 0.0022, 0.0085], [0.014, 0.0062, 0.0036, 0.0145], [0.05, 0.0105, 0.007, 0.02], [0.1, 0.014, 0.012, 0.0205], [0.17, 0.023, 0.022, 0.024], [0.25, 0.032, 0.032, 0.03], [0.4, 0.037, 0.039, 0.034], [0.6, 0.036, 0.038, 0.032], [0.75, 0.029, 0.03, 0.024], [0.87, 0.018, 0.018, 0.014], [0.95, 0.0135, 0.0135, 0.0085], [1, 0.013, 0.013, 0.005]]
    const row = (v) => {
      let i = 0
      while (i < table.length - 2 && v > table[i + 1][0]) i++
      const a = table[i], b = table[i + 1], f = clamp((v - a[0]) / (b[0] - a[0]))
      return [1, 2, 3].map((j) => lerp(a[j], b[j], f))
    }
    const mid = (v) => 0.037 + 0.004 * sin(v * 5) + (v < 0.2 ? 0.006 * (1 - v / 0.2) : 0)
    // It lies on its side a little: its flank is turned up.
    const roll = 0.5, bow = (v) => 0.03 * sin(v * PI) - 0.012
    const put = (x, y, z, v) => [x, mid(v) + y * cos(roll) + z * sin(roll) * 0.9, bow(v) + z * cos(roll) - y * sin(roll)]
    const skin = (b, v) => {
      const y = sin(b), n = lumps(v * 26, y * 4, 1)
      const c = mix(0x414a2a, 0x23291a, ease(0.2, 0.95, y)).lerp(col(0x76724a), ease(0.35, -0.35, y) * 0.8).lerp(col(0xcfc8b0), ease(-0.35, -0.8, y))
      // Bars of pale spots along the side.
      if (v > 0.2 && y > -0.62 && y < 0.8) {
        const s = lumps(v * 58, y * 5 + 2 * v, 3) * 0.5 + lumps(v * 130 + y * 3, y * 12, 7) * 0.32 + 0.18 * (0.5 + 0.5 * sin(v * 70 + 3 * y))
        c.lerp(col(0xa39e66), ease(0.5, 0.64, s) * 0.75)
      }
      return c.multiplyScalar(0.85 + 0.3 * n)
    }
    surf(k, (u, v0) => {
      // Closer rings at the snout, which is blunt.
      const v = v0 < 0.1 ? v0 * v0 * 5 : v0 - 0.05 * (1 - v0) / 0.9, b = u * tau, [up, down, wide] = row(v)
      const y = sin(b) * (sin(b) > 0 ? up : down), z = -cos(b) * wide
      return put(-L * 0.42 + v * L, y, z, v)
    }, 80, 210, (u, v0) => {
      const v = v0 < 0.1 ? v0 * v0 * 5 : v0 - 0.05 * (1 - v0) / 0.9, b = u * tau
      if (v < 0.21) {
        const c = skin(b, 0.1).lerp(col(0xa49a58), 0.25 * ease(0.1, -0.6, sin(b)))
        // The edge of the gill cover.
        c.multiplyScalar(1 - 0.55 * ease(0.022, 0, abs(v - 0.195 - 0.018 * cos(b * 2))))
        return [c, 'wet']
      }
      return [skin(b, v), 'wet']
    })
    // The under jaw, dropped open and longer than the upper.
    surf(k, (u, v) => {
      const b = u * tau, open = 0.034 * (1 - v), tip = sqrt(clamp(v / 0.09))
      return put(-L * 0.42 - 0.012 + v * 0.1, -0.012 - open + sin(b) * (0.0045 + 0.007 * v) * tip - 0.004 * v, -cos(b) * (0.0125 + 0.006 * v) * tip, 0)
    }, 26, 40, (u, v) => [sin(u * tau) > 0.2 ? 0xb06a5c : mix(0xd9cf9e, 0x8a8448, v), 'wet'])
    // The roof of the mouth, and the back of it, dark.
    surf(k, (u, v) => put(-L * 0.42 + 0.004 + v * 0.085, -0.006 - 0.012 * v * sin(PI * u), (u - 0.5) * 0.032, 0), 8, 10, (u, v) => [mix(0xb8766a, 0x3a1512, v), 'wet'], { closed: false })
    ball(k, put(-L * 0.42 + 0.088, -0.018, 0, 0), [0.008, 0.017, 0.016], 12, 9, 0x2a0e0c, { nap: 'wet' })
    // Teeth.
    for (const d of [-1, 1]) for (let i = 0; i < 9; i++) {
      const x = -L * 0.42 - 0.006 + i * 0.0085, e = 0.0036 + 0.003 * (i % 3 === 0)
      const f = put(x, -0.0085 - 0.034 * (1 - (x + L * 0.42 + 0.012) / 0.1) + 0.0002, d * 0.0128, 0), t = put(x + 0.0012, -0.0085 - 0.034 * (1 - (x + L * 0.42 + 0.012) / 0.1) + e, d * 0.0118, 0)
      rod(k, [f, f.map((q, j) => (q + t[j]) / 2), t], [0.0009, 0.0007, 0.0001], 5, 3, 0xf4eeda, { nap: 'eye' })
    }
    // A flat gold eye high on the head.
    for (const d of [-1, 1]) {
      const c = put(-L * 0.42 + 0.068, 0.0068, d * 0.0186, 0.12)
      ball(k, c, [0.0072, 0.0072, 0.0044], 18, 12, (u, v, p) => {
        const q = hypot(p[0] - c[0], p[1] - c[1]) / 0.0072
        return [q < 0.42 ? 0x070605 : q < 0.5 ? 0x3a2c0c : mix(0xd8b440, 0x8a6a20, ease(0.5, 0.95, q)), 'eye']
      })
      ball(k, [c[0] - 0.0014, c[1] + 0.0022, c[2] + d * 0.0042], [0.0009, 0.0009, 0.0006], 7, 5, 0xffffff, { nap: 'eye' })
      ball(k, put(-L * 0.42 + 0.03, 0.0066, d * 0.0105, 0.05), [0.0014, 0.001, 0.0014], 7, 5, 0x15170c)
    }
    // Fins: one far back above, one below it, and two pairs under.
    const fin = (from, to, long, back, flip = 1) => surf(k, (u, v) => {
      const x = lerp(from[0], to[0], v), y = lerp(from[1], to[1], v), z = lerp(from[2], to[2], v), s = long * sin(PI * (0.16 + 0.8 * v)) ** 0.7
      return [x + u * back, y + flip * u * s * 0.72, z - flip * u * s * 0.62 + 0.0016 * sin(v * 46) * u]
    }, 8, 34, (u, v) => [mix(0x8a5a2a, 0xa8482a, u).lerp(col(0x2c2412), 0.55 * ease(0.62, 0.78, lumps(u * 7, v * 9, 2)) + 0.3 * (0.5 + 0.5 * sin(v * 92))), 'horn'], { closed: false })
    const X = (v) => -L * 0.42 + v * L
    fin(put(X(0.74), 0.026, 0, 0.74), put(X(0.88), 0.015, 0, 0.88), 0.036, 0.022)
    fin(put(X(0.77), -0.027, 0, 0.77), put(X(0.88), -0.016, 0, 0.88), 0.03, 0.02, -1)
    fin(put(X(0.52), -0.032, 0.012, 0.52), put(X(0.57), -0.032, 0.012, 0.57), 0.026, 0.026, -1)
    fin(put(X(0.235), -0.018, 0.024, 0.24), put(X(0.275), -0.02, 0.024, 0.27), 0.024, 0.032, -1)
    for (const d of [1, -1]) surf(k, (u, v) => {
      const s = 0.006 + 0.052 * u, fork = 0.018 * (1 - abs(v * 1 - 0.55)) * u
      return put(X(1) - 0.008 + 0.062 * u - fork + 0.012 * v * u, d * (0.001 + v * s), 0.0016 * sin(v * 40) * u, 1)
    }, 10, 22, (u, v) => [mix(0x8a5426, 0xa4442a, u).lerp(col(0x241c0e), 0.6 * ease(0.6, 0.76, lumps(u * 8, v * 8 + d, 5))), 'horn'], { closed: false })
  }, 0.6)
  g.add(pike)
  // The small one, in head first. Its tail is still out, and moves.
  const roach = new T.Group()
  roach.add(grown((k) => {
    const at = (v) => [0.0105, 0.0135, 0.0125, 0.0095, 0.0052, 0.0034][min(5, Math.floor(v * 5))] * (1 - ((v * 5) % 1)) + [0.0135, 0.0125, 0.0095, 0.0052, 0.0034, 0.0034][min(5, Math.floor(v * 5))] * ((v * 5) % 1)
    surf(k, (u, v) => [-v * 0.075 + 0.02, sin(u * tau) * at(min(0.999, v)), -cos(u * tau) * at(min(0.999, v)) * 0.46], 20, 34, (u, v) => {
      const y = sin(u * tau), scale = 0.5 + 0.5 * sin(v * 74 + (Math.floor(u * 22) % 2) * PI) * sin(u * 22 * PI)
      return [mix(0xd9dde0, 0x55666e, ease(0.35, 0.9, y)).lerp(col(0xf6f6f0), 0.4 * scale).lerp(col(0xe9e4d2), ease(-0.4, -0.9, y)), 'eye']
    }, { nap: 'eye' })
    for (const d of [1, -1]) surf(k, (u, v) => [-0.053 - 0.024 * u * (0.75 + 0.3 * v), d * (v * (0.003 + 0.0155 * u)), 0.0007 * sin(v * 30) * u], 7, 12, (u, v) => [mix(0xb8683a, 0xc8402a, u).lerp(col(0x5a2a1c), 0.25 * (0.5 + 0.5 * sin(v * 44))), 'horn'], { closed: false })
    surf(k, (u, v) => [-0.012 - 0.018 * v - 0.008 * u, 0.0115 + u * 0.013 * sin(PI * (0.2 + 0.6 * v)), 0], 6, 12, (u, v) => [mix(0x7a5a44, 0xb04a34, u), 'horn'], { closed: false })
    surf(k, (u, v) => [-0.022 - 0.014 * v - 0.007 * u, -0.0095 - u * 0.011 * sin(PI * (0.2 + 0.6 * v)), 0], 6, 12, () => [0xc8442c, 'horn'], { closed: false, turn: true })
  }))
  roach.position.set(-0.56 * 0.42 + 0.016, 0.0215, 0.0095)
  roach.scale.setScalar(1.38)
  roach.rotation.set(0.42, 0.06, 0.09)
  g.add(roach)
  return Object.assign(g, { roach })
}

// ---- A marigold that opens. Its foot is at y = 0.
export function marigold() {
  const g = new T.Group(), H = 0.27
  g.add(grown((k) => {
    rod(k, [[0, 0, 0], [0.006, 0.09, 0.003], [-0.003, 0.19, -0.002], [0, H, 0]], [0.0036, 0.0031, 0.0028, 0.0032], 9, 20, (u, v) => mix(0x5f7a34, 0x86a04c, 0.5 + 0.5 * sin(u * 40)), { nap: 'fur' })
    for (const [y, a, l, w] of [[0.03, 0.4, 0.13, 0.034], [0.05, 2.6, 0.12, 0.032], [0.09, 4.4, 0.1, 0.026], [0.125, 1.3, 0.085, 0.022], [0.17, 3.4, 0.07, 0.018], [0.205, 5.4, 0.05, 0.013]])
      leaf(k, [0.004 * cos(a), y, 0.004 * sin(a)], [cos(a) * l, y + l * 0.42, sin(a) * l], w, 0x5c7c36, { cup: 0.22, vein: 0xa6bb74, rise: 0.12, n: 16, m: 8, edge: (v) => sin(PI * v ** 1.25) ** 0.7 })
    // A shut bud lower down, and a head gone over.
    rod(k, [[0.001, 0.12, 0], [0.03, 0.17, 0.018], [0.045, 0.215, 0.026]], [0.002, 0.0018, 0.002], 7, 12, 0x6f8a40, { nap: 'fur' })
    ball(k, [0.0462, 0.224, 0.0266], [0.008, 0.0115, 0.008], 16, 10, (u, v, p) => (p[1] > 0.2295 ? 0xd8761a : mix(0x5f7a34, 0x86a04c, 0.5 + 0.5 * sin(u * 60))))
  }))
  const head = new T.Group()
  head.position.y = H
  head.rotation.x = 0.5
  g.add(head)
  head.add(grown((k) => {
    // The green cup, and the disc.
    ball(k, [0, -0.003, 0], [0.0105, 0.0075, 0.0105], 18, 9, (u) => mix(0x55702e, 0x86a04c, 0.5 + 0.5 * sin(u * tau * 14)), { nap: 'fur' })
    for (let i = 0; i < 130; i++) {
      const a = i * 2.39996, q = 0.00098 * sqrt(i)
      ball(k, [cos(a) * q, 0.0045 + 0.0016 * (1 - q / 0.011), sin(a) * q], [0.00085, 0.0017, 0.00085], 6, 5, mix(0x7a3208, 0xd87a14, ease(20, 120, i + 20 * chance(i))))
    }
  }))
  // Four rounds of petals, each on its own hinge.
  const petals = []
  const shape = grown((k) => surf(k, (u, v) => {
    const x = (u - 0.5) * 2, w = 0.0037 * sin(PI * min(1, 0.13 + v * 0.8)) ** 0.55, tip = v > 0.9 ? 0.0009 * cos(x * PI * 3) * ease(0.9, 1, v) : 0
    return [x * w, 0.0014 * x * x + 0.0022 * sin(PI * v) - 0.0002 * cos(x * 12), 0.0075 + v * 0.0225 + tip]
  }, 6, 14, (u, v) => [mix(0xe06a08, 0xf6a51c, ease(0.1, 0.9, v)).multiplyScalar(0.86 + 0.2 * abs(sin(u * 9))), 'horn'], { closed: false }))
  shape.geometry.userData.kept = true
  for (let round = 0; round < 4; round++) {
    const n = [24, 22, 18, 14][round]
    for (let i = 0; i < n; i++) {
      const turn = new T.Group(), hinge = new T.Group(), m = new T.Mesh(shape.geometry, shape.material)
      m.castShadow = m.receiveShadow = true
      turn.rotation.y = ((i + round * 0.5) / n) * tau + 0.05 * (chance(i * 3 + round) - 0.5)
      m.scale.set(1 - 0.06 * round, 1, 1 - 0.17 * round)
      hinge.position.y = 0.0014 + 0.0011 * round
      hinge.add(m)
      turn.add(hinge)
      head.add(turn)
      petals.push({ hinge, round, k: chance(i * 7 + round * 31) })
    }
  }
  // Water standing in it.
  const wet = new T.MeshPhongMaterial({ color: 0xd8b070, specular: 0xffffff, shininess: 220, transparent: true, opacity: 0.38 })
  const beads = []
  for (let i = 0; i < 22; i++) {
    const p = petals[(i * 13) % petals.length], s = 0.0009 + 0.0016 * chance(i * 5) ** 2
    const b = new T.Mesh(new T.SphereGeometry(s, 12, 9), wet)
    if (!i) own(b)
    b.position.set((chance(i * 3) - 0.5) * 0.003, 0.0019 + s * 0.5, (0.0075 + 0.0225 * (0.25 + 0.5 * chance(i * 9))) * (1 - 0.17 * p.round))
    p.hinge.add(b)
    beads.push(b)
  }
  // From 0, shut for the night, to 1.
  g.open = (k) => {
    for (const p of petals) {
      const wide = [0.16, -0.12, -0.4, -0.7][p.round] + 0.09 * (p.k - 0.5), shut = -1.36 - 0.05 * p.round
      const late = ease(0.1 * p.round * 0.5, 0.72 + 0.1 * p.round, k)
      p.hinge.rotation.x = lerp(shut, wide, late)
    }
    for (const b of beads) b.scale.setScalar(ease(0.35, 0.8, k))
  }
  g.open(0)
  return Object.assign(g, { head })
}

// ---- The corner of an old bed: bricks on edge, sunk and mossy.
export const bedCorner = () =>
  grown((k) => {
    let i = 0
    for (const [n, dx, dz] of [[7, 1, 0], [5, 0, 1]]) for (let j = 0; j < n; j++, i++) {
      if (i === 5 || i === 10) continue // two are gone
      const c = [dx * (0.05 + j * 0.115), 0.018 - 0.02 * chance(i * 3), dz * (0.12 + j * 0.115)], tilt = (chance(i * 7) - 0.5) * 0.34, turn = (dx ? 0 : PI / 2) + (chance(i * 11) - 0.5) * 0.16
      const half = [0.054, 0.058, 0.029]
      ball(k, c, half, 26, 18, (u, v, p) => {
        const n = lumps(p[0] * 34, p[1] * 34, p[2] * 34), up = clamp((p[1] - c[1]) / half[1])
        return [mix(0x74493a, 0x573428, n).lerp(col(0x9a8c78), 0.3 * ease(0.62, 0.8, lumps(p[0] * 90, p[1] * 90, p[2] * 90))).lerp(mix(0x343e20, 0x555c32, n), ease(0.4, 0.95, up + 0.8 * (lumps(p[0] * 17 + 3, p[1] * 17, p[2] * 17) - 0.5)) * 0.9), 'bare']
      }, { rot: [tilt, turn, 0], shape: (d) => 1 / max(abs(d[0]), abs(d[1]), abs(d[2])) ** 0.86 / 1.0 })
    }
  })

// ---- A buck-basket of foul linen, with a pole through its ears.
export function buckBasket() {
  const g = new T.Group(), a = 0.42, b2 = 0.27, h = 0.46
  g.add(grown((k) => {
    // Rods woven over stakes: in and out, and the next row the other way.
    const rows = 17, stakes = 30
    for (let i = 0; i < rows; i++) {
      const y = 0.02 + (i / rows) * h, out = 0.86 + 0.14 * (i / rows)
      surf(k, (u, v) => {
        const t = v * tau, w = 0.0085 * sin(t * (stakes / 2) + i * PI), r = 0.0125, c = u * tau
        return [cos(t) * (a * out + w + cos(c) * r), y + sin(c) * r * 1.05, sin(t) * (b2 * out + w + cos(c) * r)]
      }, 7, 150, (u, v) => mix(0x86704e, 0x54422c, 0.35 * lumps(v * 60, i, 2) + 0.4 * (0.5 - 0.5 * sin(u * tau)) + 0.2 * chance(i * 17)), { nap: 'horn' })
    }
    for (let i = 0; i < stakes; i++) {
      const t = (i / stakes) * tau
      rod(k, [[cos(t) * a * 0.86, 0, sin(t) * b2 * 0.86], [cos(t) * a * 0.93, h / 2, sin(t) * b2 * 0.93], [cos(t) * a, h + 0.012, sin(t) * b2]], 0.0075, 6, 8, 0x62503a, { nap: 'horn' })
    }
    // The rim, bound over and over.
    surf(k, (u, v) => {
      const t = v * tau, c = u * tau, r = 0.019 + 0.0022 * sin(t * 70 + c)
      return [cos(t) * (a + cos(c) * r), h + 0.02 + sin(c) * r, sin(t) * (b2 + cos(c) * r)]
    }, 9, 220, (u, v) => mix(0x8e7852, 0x54422a, 0.5 + 0.5 * sin(v * tau * 70 + u * tau)), { nap: 'horn' })
    // An ear at each end to take the pole.
    for (const d of [-1, 1]) for (const z of [-0.035, 0.035]) rod(k, [[d * a, h - 0.02, z], [d * (a + 0.012), h + 0.09, z * 0.9], [d * (a + 0.006), h + 0.145, z * 0.2], [d * (a + 0.012), h + 0.09, -z * 0.5]], 0.011, 7, 16, 0x6e5a3c, { nap: 'horn' })
    rod(k, [[-0.98, h + 0.106, 0.004], [0, h + 0.112, 0], [0.98, h + 0.1, -0.004]], [0.021, 0.024, 0.02], 11, 20, (u, v) => mix(0x7e6c52, 0x584a38, lumps(u * 5, v * 50, 3)))
  }, 0.5))
  // The linen, heaped, with a sleeve and a corner of a sheet hanging out.
  g.add(grown((k) => {
    const heap = (x, z) => h - 0.03 + 0.15 * max(0, 1 - (x / a) ** 2 - (z / b2) ** 2) ** 0.6 + 0.05 * (lumps(x * 9 + 3, z * 9, 1) - 0.4) + 0.026 * sin(x * 31 + 5 * lumps(x * 6, z * 6, 5)) * sin(z * 26 + 6 * lumps(z * 7, x * 7, 8))
    surf(k, (u, v) => {
      const t = u * tau, x = cos(t) * a * 0.97 * v, z = sin(t) * b2 * 0.97 * v
      return [x, heap(x, z), z]
    }, 90, 44, (u, v, p) => {
      const patch = lumps(p[0] * 6 + 9, p[2] * 6, 4), dirt = lumps(p[0] * 13, p[2] * 13, 7)
      return mix(0xe2d8c2, patch > 0.55 ? 0xc9bfa6 : 0xd8d2c4, 0.6).lerp(col(0x8a744c), 0.75 * ease(0.56, 0.8, dirt)).multiplyScalar(0.78 + 0.4 * ease(h - 0.03, h + 0.13, p[1]))
    }, { closed: false })
    // A shirt sleeve over the side.
    rod(k, [[0.06, h + 0.08, 0.16], [0.09, h + 0.075, b2 + 0.02], [0.1, h - 0.03, b2 + 0.052], [0.115, h - 0.2, b2 + 0.045]], [0.05, 0.05, 0.047, 0.03], 18, 30, (u, v) => mix(0xe6dcc6, 0xb8aa8a, 0.4 * abs(sin(u * 19 + v * 6))).lerp(col(0x7a5a34), 0.7 * ease(0.8, 0.93, v)), { flat: 0.5 })
    surf(k, (u, v) => {
      const x = -0.3 + 0.24 * u, drop = v * 0.33 * (0.75 + 0.5 * u)
      return [x + 0.02 * sin(v * 5), h + 0.05 - drop + 0.03 * sin(PI * min(1, v * 3)), b2 * sqrt(max(0, 1 - (x / a) ** 2)) + 0.025 + 0.02 * ease(0, 0.2, v) + 0.014 * sin(u * 17 + v * 3)]
    }, 22, 22, (u, v) => mix(0xe9e0cc, 0xc4b896, 0.5 + 0.5 * sin(u * 17 + v * 3)).lerp(col(0x9a8458), 0.6 * ease(0.55, 0.8, lumps(u * 6, v * 6, 2))), { closed: false })
  }, 0.4))
  return g
}

// ---- Linen on a cord: a shirt, a good sheet and part of another. The cord is
// at the origin and the linen hangs from it, stirring in the wind. A sheet was
// made of breadths sewn side by side, so there is a seam down it.
export function hungLinen() {
  const g = new T.Group(), sag = (x) => -0.05 * (1 - (x / 1.9) ** 2)
  const cloth = (breadths) => {
    const page = document.createElement('canvas')
    page.width = page.height = 1024
    const c = page.getContext('2d')
    c.fillStyle = '#efe9da'
    c.fillRect(0, 0, 1024, 1024)
    // The weave, with a thicker thread here and there.
    for (let i = 0; i < 1024; i += 3) {
      c.fillStyle = `rgba(120,104,74,${0.02 + 0.05 * chance(i)})`
      c.fillRect(i, 0, 1, 1024)
      c.fillRect(0, i, 1024, 1)
    }
    for (let i = 1; i < breadths; i++) {
      const x = (1024 * i) / breadths
      c.fillStyle = 'rgba(104,88,60,.34)'
      c.fillRect(x - 1.5, 0, 3, 1024)
      c.fillStyle = 'rgba(255,253,246,.5)'
      c.fillRect(x + 2, 0, 5, 1024)
    }
    // A narrow hem at each end.
    c.fillStyle = 'rgba(104,88,60,.32)'
    for (const y of [16, 1006]) c.fillRect(0, y, 1024, 2)
    const map = new T.CanvasTexture(page)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
    return new T.MeshPhongMaterial({ map, side: T.DoubleSide, shininess: 3, specular: 0x14120e })
  }
  // One piece, doubled over the cord: `front` metres fall before it, `back`
  // behind it.
  const sheets = [[-0.3, 1.24, 1.16, 0.98, 2, 0.4], [1.04, 0.72, 0.98, 1.05, 1, 2.6]].map(([left, w, front, back, breadths, phase]) => {
    const geometry = new T.PlaneGeometry(1, 1, 72, 64), p = geometry.attributes.position, flat = Float32Array.from(p.array)
    const mesh = own(new T.Mesh(geometry, cloth(breadths)))
    mesh.castShadow = mesh.receiveShadow = true
    mesh.frustumCulled = false
    mesh.stir = (t) => {
      for (let i = 0; i < p.count; i++) {
        const u = flat[i * 3] + 0.5, d = (0.5 - flat[i * 3 + 1]) * (front + back) - back, down = sqrt(d * d + 0.0002) - 0.014, low = ease(0, 0.9, down)
        const x = left + w * (0.5 + (u - 0.5) * (1 - 0.05 * low)), side = d / sqrt(d * d + 0.0004)
        const fold = (0.01 + 0.03 * low) * (sin(x * 10.5 + phase) + 0.5 * sin(x * 19 + phase * 3 + down) + 0.25 * sin(x * 33 + phase))
        const blow = down * (0.05 + 0.035 * sin(t * 0.8 + phase)) + 0.02 * low * sin(t * 1.9 + x * 3.2 - down * 4)
        p.setXYZ(i, x + 0.012 * low * sin(t * 1.1 + phase), sag(x) + 0.012 - down + 0.012 * low * sin(x * 5 + phase), side * 0.013 + fold * (side > 0 ? 1 : 0.8) + blow + side * 0.02 * low)
      }
      p.needsUpdate = true
      geometry.computeVertexNormals()
    }
    g.add(mesh)
    return mesh
  })
  // The shirt is pegged by the shoulders, with its sleeves hanging.
  const shirt = new T.Group()
  shirt.position.set(-0.68, sag(-0.68), 0)
  shirt.add(grown((k) => {
    const weave = (u, v) => mix(0xe9e0cc, 0xcfc3a6, 0.35 * lumps(u * 9, v * 9, 3) + 0.3 * max(0, sin(u * tau * 7 + v * 2)) * v)
    surf(k, (u, v) => {
      const a = u * tau, wide = lerp(0.2, 0.27, ease(0.05, 1, v)), deep = lerp(0.012, 0.05, ease(0, 0.6, v)), neck = 0.075 * exp(-((cos(a) * 3.1) ** 2)) * (1 - v)
      return [cos(a) * wide, 0.01 - v * 0.86 - neck, sin(a) * deep + 0.012 * v * sin(cos(a) * 17 + 1) * (sin(a) > 0 ? 1 : -1)]
    }, 84, 34, weave)
    for (const d of [-1, 1]) {
      const path = [[d * 0.15, -0.045, 0], [d * 0.225, -0.09, 0.004], [d * 0.262, -0.25, 0.012], [d * 0.272, -0.46, 0.018], [d * 0.262, -0.62, 0.014]]
      rod(k, path, [0.05, 0.072, 0.082, 0.078, 0.036], 26, 26, weave, { flat: 0.42 })
      rod(k, [[d * 0.262, -0.61, 0.014], [d * 0.261, -0.655, 0.014]], [0.037, 0.04], 22, 3, 0xe6dcc6, { flat: 0.5 })
      rod(k, [[d * 0.261, -0.65, 0.014], [d * 0.26, -0.688, 0.015]], [0.04, 0.058], 30, 4, 0xefe8d8, { flat: 0.55 })
    }
  }, 0.4))
  g.add(shirt)
  g.add(grown((k) => {
    rod(k, [-1.9, -1.2, -0.6, 0, 0.6, 1.2, 1.9].map((x) => [x, sag(x), 0]), 0.006, 7, 40, (u, v) => mix(0x9a8a68, 0x6e6044, 0.5 + 0.5 * sin(v * 900 + u * tau)), { nap: 'horn' })
    // Cleft pegs.
    for (const x of [-0.84, -0.52, -0.24, 0.3, 0.88, 1.1, 1.7]) for (const z of [-0.011, 0.011]) rod(k, [[x, sag(x) + 0.03, z * 0.5], [x, sag(x) - 0.012, z * 1.3], [x + 0.002, sag(x) - 0.062, z * 2]], [0.008, 0.0075, 0.005], 7, 6, 0x8e7650, { nap: 'horn' })
  }))
  g.stir = (t) => {
    for (const mesh of sheets) mesh.stir(t)
    shirt.rotation.x = -0.05 - 0.035 * sin(t * 0.9 + 1)
  }
  g.stir(0)
  return g
}

// ---- A few leaves coming down. `n` of them, tumbling.
export function fallingLeaves(n, tones = [0xc9a227, 0xb87a1e, 0x9a5a1c, 0xd2b23c, 0x7a7a2c]) {
  const g = new T.Group()
  const kinds = tones.map((c) => {
    const m = grown((k) => leaf(k, [0, 0, -0.03], [0, 0, 0.036], 0.05, c, { cup: 0.35, vein: 0x8a6a24, n: 10, m: 6 }))
    m.material = m.material.clone()
    m.material.side = T.DoubleSide
    return m
  })
  g.leaves = Array.from({ length: n }, (_, i) => {
    const m = new T.Mesh(kinds[i % kinds.length].geometry, kinds[0].material)
    if (!i) own(m)
    m.castShadow = true
    g.add(m)
    return m
  })
  return g
}
