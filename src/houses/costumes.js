// The court uses the street rig. Keep the maker's seam, fingertip, eyelid
// and cloth animation and fit extra work to the actual cut on this wearer.
// See Dress.md for the objects behind the cuts and the limits of the evidence.
import * as T from 'three'
import { makePerson } from '../players.js'
import { forGame } from '../people.js'
import { random, pick } from '../players/random.js'
import { Batch, tau, tint } from '../players/geometry.js'
import { sweep, sheet } from '../players/sculpt.js'
import { drape } from '../players/drape.js'
import { kinds, fitWear } from '../players/surface.js'
import { armour, onDuty, headpiece } from './costumes-arms.js'
import { jewels } from './jewels.js'
import { blackwork, wing } from './costumes-sleeves.js'
// Linen and girdle pieces come from the one wardrobe the street uses.
import { hangingSleeves, kerchief, keys, partlet } from '../players/layers.js'

const { abs, sin, cos, PI, min, max } = Math
const { lerp, smoothstep } = T.MathUtils
const both = [-1, 1]
const gold = 0xe7b657,
  silver = 0xd5d7c8,
  linen = 0xffefcf,
  ink = 0x24222a
const garnet = 0xad2330

// Body, sleeve, hose or petticoat, edge, stockings. A matching fabric
// need not be used throughout the suit. Keep a family's livery together.
const cloth = {
  courtier: [
    '25232b 423342 2a232e d9a055 e6d8bf',
    '422134 992b33 391d2d d8a467 242633',
    '224645 2d5953 18302d dab374 ab9878',
    'bca36c e8cf8c 582320 733129 3e3137',
    '222d45 345074 242733 d9c395 bdb7a4',
    '5a2a22 804022 4b2522 eba850 342321',
  ],
  lady: [
    '492035 913541 e6c48a e1ad62 48342c',
    '183c40 2e605e cab887 e5bf7d 392f30',
    '292233 41334b cfa66b e3c07b 4f3b3b',
    '233659 375376 b18855 dbae5a 43353c',
    '772727 973928 382a32 e3b168 31252b',
    '29262d 252431 87503d e8d5b2 372d3c',
  ],
  guard: [
    'b42720 3c2025 84232a e8b859 42202a',
    'bc3021 241e24 6f1e27 ecc764 242430',
    'a72222 51191d 922725 d7a954 ae3322',
  ],
  soldier: [
    '435866 28384a 262a34 b89966 43352c',
    '743d29 8d6246 483431 d5a85e 4a4238',
    '63413b 852d24 502227 ac855f 3e3132',
    '5a5b4c 5a4435 3c3833 948067 725c4c',
  ],
  servant: [
    '243e60 405c78 303442 bfa05e c2ae89',
    '7a4627 bfa573 63402f a9885b 503932',
    '48533f 778562 352f2c bba576 514038',
    '692b25 8f4d3d 4c2b28 c68d49 65523a',
  ],
  maid: [
    '394455 6c7d8d 853a2b ad8d60 40312e',
    '843828 e9d9b6 3f5148 a58042 514536',
    '485443 5b7567 733227 a78b4c 65503e',
    '724431 e0c8a1 40546d c59251 52402e',
    '39293e 71434c 424833 b39364 4d3b30',
  ],
}
const cuts = Object.keys(cloth)
export const cutCount = 6
const ruffWidth = [0.39, 0.43, 0.47, 0.51, 0.26, 0.54]
const gownWidth = [0.13, 0.17, 0.21, 0.24, 0.08, 0.28]
const apronDyes = { 4: [0.042, 0.041, 0.08], 5: [0.067, 0.235, 0.153] }

function fit(role, seed, options) {
  const family = cuts.indexOf(role)
  if (family < 0) throw new Error('Unknown household dress: ' + role)
  const r = random(seed ^ ((family + 1) * 0x879a31)),
    one = (list) => pick(r, list)
  const v = options.variant ?? Math.floor(r() * cutCount)
  if (!Number.isInteger(v) || v < 0 || v >= cutCount) throw new Error('Unknown household cut: ' + v)
  const outdoor = options.outdoor ?? false
  const dinner = !!options.dinner
  const kind = role === 'lady' || role === 'maid' ? 'woman' : role === 'courtier' ? 'player' : 'porter'
  // The body and face come from the street generator, as a grown person
  // of the household's sort, so a household never draws a child's height.
  const sort = { lady: 'Gentlewoman', maid: 'Maidservant', courtier: 'Gentleman' }[role] || 'Serving man'
  const base = forGame(kind, seed, { trade: sort, place: 'court', age: options.age ?? 30 })
  let dyes = one(cloth[role])
  if (v === 4 && role === 'courtier') dyes = 'c98d38 f1cf8d 241d2b 573325 ece1c7'
  const colors = dyes.split(' ').map((q) => '#' + q)
  if (v === 5 && role === 'courtier') {
    colors[0] = '#221e2b'
    colors[1] = '#403548'
    colors[3] = '#e3dfcb'
  }
  if (v === 5 && role === 'lady') colors[2] = colors[0] === '#772727' ? '#26212e' : '#953935'
  if (v === 5 && role === 'servant') colors[0] = colors[1] = '#e7d9b9'
  const profile = {
    ...base,
    kind,
    slot: seed,
    variant: v,
    outdoor,
    dinner,
    colors,
    hatColor: colors[0],
    age: Math.round(20 + r() * 32),
    collar: 'band',
    apron: 'none',
    shoes: 'shoes',
    wear: 0.12 + r() * 0.14,
    breeches: 'plain',
    name: base.name,
    job: role,
    armed: false,
    // The household dresses its own people: nothing carried from the
    // street generator but face, build and stature.
    rank: role === 'courtier' || role === 'lady' ? 'gentry' : 'servant',
    under: 'none',
    outer: 'none',
    outerColor: colors[0],
    gear: 'none',
    badge: 'none',
    sleeves: 'full',
    carry: 'none',
    aid: 'none',
  }
  if (role === 'courtier')
    Object.assign(profile, {
      outfit: 'velvet',
      hat: ['felt', 'flat', 'none', 'flat', 'none', 'felt'][v],
      hatColor: one(['#30262a', colors[0], '#221d25']),
      breeches: v === 3 ? 'loose' : 'trunk',
      shoes: v === 3 ? 'boots' : 'ties',
      collar: ['ruff', 'band', 'ruff', 'ruff', 'band', 'open'][v],
      wear: 0.031,
      beard: one(['pointed', 'short', 'moustache', 'clean']),
      // The short cloak with a guarded border, from the shared wardrobe.
      outer: v === 1 || v === 4 ? 'none' : 'cloak',
      outerColor: tint(colors[0], 0.84),
    })
  if (role === 'lady')
    Object.assign(profile, {
      outfit: 'gown',
      hat: 'none',
      hairStyle: one(['curl', 'straight', 'wave']),
      collar: 'ruff',
      shoes: 'ties',
      wear: 0.049,
    })
  if (role === 'guard')
    Object.assign(profile, {
      outfit: 'coat',
      height: 170 + Math.floor(r() * 14),
      shoulders: r() * 0.69,
      weight: 0.08 + r() * 0.38,
      hat: dinner ? 'none' : ['flat', 'flat', 'felt', 'bonnet', 'felt', 'flat'][v],
      hatColor: '#271e24',
      collar: 'ruff',
      breeches: v === 3 ? 'trunk' : 'loose',
      shoes: outdoor ? 'boots' : 'ties',
      wear: 0.081,
      armed: !dinner,
    })
  if (role === 'soldier')
    Object.assign(profile, {
      hat: v === 4 ? 'felt' : 'bonnet',
      hatColor: '#33261e',
      collar: 'band',
      outfit: 'doublet',
      shoes: 'boots',
      breeches: v === 2 || v === 4 ? 'loose' : 'plain',
      wear: 0.23 + r() * 0.24,
      armed: true,
    })
  if (role === 'servant')
    Object.assign(profile, {
      hat: (outdoor
        ? ['felt', 'bonnet', 'bonnet', 'flat', 'bonnet', 'flat']
        : ['flat', 'none', 'bonnet', 'flat', 'bonnet', 'none'])[v],
      outfit: (outdoor
        ? ['coat', 'coat', 'doublet', 'coat', 'coat', 'shirt']
        : ['coat', 'jerkin', 'doublet', 'doublet', 'coat', 'shirt'])[v],
      hatColor: one([colors[0], '#54332a', '#2c282a']),
      shoes: outdoor ? 'boots' : 'shoes',
      breeches: v % 2 ? 'loose' : 'plain',
      apron: v === 5 ? 'leather' : !outdoor && v === 1 ? 'linen' : 'none',
      collar: v === 1 || v === 5 ? 'open' : v === 2 ? 'ruff' : 'band',
      wear: outdoor ? 0.46 : 0.24,
    })
  if (role === 'maid')
    Object.assign(profile, {
      outfit: v % 2 ? 'kirtle' : 'waistcoat',
      apron: 'linen',
      collar: v === 3 ? 'open' : v === 4 ? 'ruff' : 'band',
      hat: outdoor ? (v % 2 ? 'hood' : 'felt') : 'coif',
      wear: outdoor ? 0.49 : 0.28,
      hairStyle: 'braid',
      shoes: outdoor ? 'boots' : 'shoes',
    })
  if (v === 4 && role === 'servant') profile.hatColor = '#a02e20'
  if ((options.age ?? profile.age) < 38 && ['#877867', '#d2c7ae'].includes(base.hair))
    profile.hair = one(['#64381c', '#af814a', '#412b22'])
  return { kind, profile: { ...profile, ...options } }
}

function wearsBand(role, d) {
  return role === 'guard' || (role === 'servant' && d.variant !== 5 && (d.outdoor || d.variant % 2 === 0))
}

function bandRadius(d) {
  return d.outfit === 'doublet' ? 0.071 : 0.078
}

// Sew straight into this one skinned geometry. No extra material calls or
// detached objects when the actor turns, reaches for a lamp or goes upstairs.
function needlework(person, role) {
  const mesh = person.root.getObjectByName('Costume')
  const g = mesh.geometry,
    old = g.attributes
  const { bones, boneInverses } = mesh.skeleton
  const d = person.profile,
    b = new Batch()
  const torso = (person.head.position.y + person.drop) / 0.639
  const arm = 0.941 + 0.126 * d.limbs + 0.084 * d.weight + 0.395 * (1 - person.height)
  const hat = 1.055 + 0.56 * (1 - person.height) + 0.028 * d.faceWidth
  const at = (bone) =>
    new T.Vector3().setFromMatrixPosition(boneInverses[bones.indexOf(bone)].clone().invert())
  const indices = [],
    weights = []
  function piece(bone, draw, scale = [1, 1, 1]) {
    const k = bones.indexOf(bone)
    b.frame.makeScale(...scale).setPosition(at(bone))
    b.kind = kinds.cloth
    draw(b)
    const end = (b.bins.get('base')?.pos.length ?? 0) / 3
    while (indices.length < 4 * end) {
      indices.push(k, 0, 0, 0)
      weights.push(1, 0, 0, 0)
    }
  }
  // Feather and shaft share one weighted bend, pinned at the hat jewel.
  // Work in the original bind pose even if the wearer has already turned.
  function feather(origin, tip, draw) {
    const first = indices.length / 4
    piece(person.head, draw, [hat, hat, hat])
    const bone = new T.Bone()
    bone.name = 'Plume'
    bone.position.fromArray(origin).multiplyScalar(hat)
    person.head.add(bone)
    const base = at(person.head).add(bone.position)
    const k = bones.push(bone) - 1
    boneInverses.push(new T.Matrix4().makeTranslation(-base.x, -base.y, -base.z))
    const axis = new T.Vector3().fromArray(tip).multiplyScalar(hat).sub(bone.position)
    axis.divideScalar(axis.lengthSq())
    const pos = b.bins.get('base').pos
    const v = new T.Vector3()
    for (let i = first; i < pos.length / 3; i++) {
      const w = T.MathUtils.clamp(v.fromArray(pos, 3 * i).sub(base).dot(axis), 0, 1)
      indices[4 * i + 1] = k
      weights[4 * i] = 1 - w
      weights[4 * i + 1] = w
    }
    person.plumes ??= []
    person.plumes.push(bone)
  }

  // Read horizontal sections of the finished bodice in its binding pose.
  // This also picks up the peascod swell and the extra cloth of the coat.
  const p = old.position,
    n = old.normal
  const rows = [0.069, 0.105, 0.135, 0.19, 0.268, 0.343, 0.401, 0.45, 0.481, 0.505, 0.524].map((y) => ({
    y,
    x: 0,
    front: 0,
    back: 0,
  }))
  const cinch = wearsBand(role, d)
  const shoulderHeight = person.hip + 0.45 * torso
  for (let i = 0; i < p.count; i++) {
    const bone = bones[old.skinIndex.getX(i)]
    const x = p.getX(i),
      z = p.getZ(i),
      y = (p.getY(i) - person.hip) / torso
    if (bone === person.spine) {
      const k = old.surface.getX(i)
      if (d.collar === 'ruff' && k === kinds.linen && y > 0.514) {
        const radius = Math.hypot(x, z - 0.009)
        const f = smoothstep(radius, 0.071, 0.123)
        const lady = role === 'lady',
          amount = lady ? ruffWidth[d.variant] : role === 'courtier' ? 0.231 : 0.077
        const raised = lady && d.variant !== 2 && d.variant !== 4 ? 0.124 : 0.012
        // Spring the pleats over the shoulders. Leave the front a little
        // shorter so a hand can bring a cup up under the chin.
        const shoulder = lady ? 0.024 * smoothstep(abs(x), 0.04, 0.108) : 0
        const front = lady ? 0.18 * smoothstep(z, 0.052, 0.119) : 0
        const lift = f * (raised * smoothstep(0.044 - z, 0.01, 0.161) + shoulder)
        p.setXYZ(i, x * (1 + amount * f), p.getY(i) + lift, z * (1 + (amount - front) * f))
      }
      if (k === kinds.velvet || k === kinds.cloth)
        for (const q of rows)
          if (abs(y - q.y) < 0.00016) {
            q.x = max(q.x, abs(x))
            q.front = max(q.front, z)
            q.back = min(q.back, z)
          }
    }
    if (role === 'lady' && bone === person.gown) {
      const drop = person.hip - p.getY(i)
      const flare = smoothstep(drop, -0.046, 0.194) * (1 - 0.8 * smoothstep(drop, 0.27, 0.88))
      const wide = gownWidth[d.variant]
      p.setXYZ(i, x * (1 + flare * wide), p.getY(i), z * (1 + flare * wide * 0.61))
      n.setXYZ(i, n.getX(i) / (1 + flare * wide), n.getY(i), n.getZ(i) / (1 + flare * wide * 0.61))
    }
    if (role === 'maid' && d.variant >= 4 && bone === person.gown && old.uv.getX(i) > 1.5) {
      // The apron, its hems and patches have their own UV island. Keep
      // their relative values and the gathering along the waist tape.
      const c = old.color
      const [r, g, b] = apronDyes[d.variant]
      c.setXYZ(i, c.getX(i) * r, c.getY(i) * g, c.getZ(i) * b)
      old.surface.setX(i, kinds.cloth)
    }
    if (cinch && (bone === person.limbs[0].shoulder || bone === person.limbs[1].shoulder)) {
      // Gather loose fabric under the braid before the elbow creases it.
      const dx = x - bone.position.x,
        t = abs(p.getY(i) - shoulderHeight + 0.106)
      const radius = Math.hypot(dx, z / 1.09)
      const fit = min(1, (arm * (bandRadius(d) - 0.008)) / max(radius, 0.001))
      const scale = lerp(fit, 1, smoothstep(t, 0.044, 0.095))
      p.setXYZ(i, bone.position.x + dx * scale, p.getY(i), z * scale)
    }
  }
  function onBody(angle, y, pad = 0.005) {
    let i = 0
    while (i < rows.length - 2 && y > rows[i + 1].y) i++
    const a = rows[i],
      c = rows[i + 1],
      f = T.MathUtils.clamp((y - a.y) / (c.y - a.y), 0, 1)
    const width = lerp(a.x, c.x, f),
      front = lerp(a.front, c.front, f),
      back = lerp(a.back, c.back, f)
    return [
      (width + pad) * sin(angle),
      y * torso,
      (front + back) * 0.5 + ((front - back) * 0.5 + pad) * cos(angle),
    ]
  }
  function finish() {
    const bin = b.bins.get('base')
    if (!bin) return
    const surface = []
    for (let i = 0; i < bin.kind.length; i++) surface.push(bin.kind[i], bin.shade[i])
    const add = {
      position: bin.pos,
      normal: bin.norm,
      uv: bin.uv,
      color: bin.color,
      surface,
      skinIndex: indices,
      skinWeight: weights,
    }
    const offset = p.count
    const Index = offset + bin.pos.length / 3 > 65535 ? Uint32Array : Uint16Array
    const index = new Index(g.index.count + bin.index.length)
    index.set(g.index.array)
    for (let i = 0; i < bin.index.length; i++) index[g.index.count + i] = bin.index[i] + offset
    g.setIndex(new T.BufferAttribute(index, 1))
    for (const [name, extra] of Object.entries(add)) {
      const attr = old[name]
      const merged = new attr.array.constructor(attr.array.length + extra.length)
      merged.set(attr.array)
      merged.set(extra, attr.array.length)
      g.setAttribute(name, new T.BufferAttribute(merged, attr.itemSize))
    }
    b.bins.clear()
    indices.length = weights.length = 0
    // The cloth marks were measured before these pieces were sewn on.
    g.deleteAttribute('worn')
    if (person.plumes) mesh.skeleton.init()
    fitWear(mesh, true)
    mesh.boundingSphere.radius = d.armed ? 1.64 : 1.37
  }
  return { piece, feather, arm, hat, onBody, finish }
}

function braid(b, radius, angle, lo, hi, color, w = 0.013, pad = 0.008) {
  sheet(
    b,
    3,
    10,
    (u, v) => {
      const a = angle(v) + ((u - 0.5) * w) / 0.16
      return [...radius(a, lerp(lo, hi, v), pad), 0.82 + 0.22 * sin(PI * u)]
    },
    color,
  )
}

// Embroidered rose with a second, counterturned set of petals and a boss.
// Make the work follow the chest and the back of the actual red coat.
function rose(b, surface, back) {
  const r = back ? 0.088 : 0.059
  const at = (x, y, pad) => surface((back ? PI : 0) + (x * r) / 0.168, 0.349 + y * r, pad)
  b.kind = kinds.metal
  for (const [scale, phase, pad, col] of [
    [1, 0, 0.008, gold],
    [0.69, 0.1, 0.012, back ? 0xb16b21 : linen],
    [0.45, 0, 0.016, back ? gold : garnet],
  ]) {
    for (let j = 0; j < 5; j++) {
      const theta = tau * (j / 5 + phase)
      sheet(
        b,
        10,
        3,
        (u, v) => {
          const a = theta + (u - 0.5) * 1.43
          const q = (0.11 + v * (0.69 + 0.24 * sin(PI * u))) * scale
          return [...at(q * sin(a), q * cos(a), pad + 0.002 * sin(PI * u)), 0.68 + 0.42 * sin(PI * u)]
        },
        col,
      )
    }
  }
  b.ball(...at(0, 0, 0.019), 0.019, 0.019, 0.009, gold, null, 7)
}

function neckChain(b, surface, lady, v) {
  const chain = (i, length, height) => {
    const a = (i - 0.5) * 2.75
    return surface(a, height + length * (1 - cos(a)), 0.016)
  }
  b.kind = kinds.metal
  const lowest = v === 2 ? 0.293 : 0.275
  for (let j = 0; j < (lady ? 2 : 1); j++) {
    const rise = j === 0 ? 0.191 : 0.114
    const at = (u) => chain(u, rise, lowest + j * 0.079)
    const count = lady ? 26 : 23
    sweep(
      b,
      Array.from({ length: count + 1 }, (_, i) => [...at(i / count), 0.0035]),
      gold,
      5,
    )
    for (let i = 0; i <= count; i++) {
      const diameter = (i % 4 ? 0.011 : 0.019) * (j ? 0.76 : 1)
      b.ball(...at(i / count), diameter, diameter, diameter, lady ? linen : gold, null, 5)
    }
  }
}

function panedSleeve(b, d, side, wide) {
  const v = d.variant
  const height = wide ? 0.27 : 0.173 + 0.018 * (v % 2)
  const radius = wide ? 0.102 + 0.005 * v : 0.087
  const n = wide ? [10, 12, 8, 13][v] : [7, 10, 8, 11][v]
  function point(a, t, pad = 0, shade = 1) {
    const curve = sin(PI * t) ** 0.7 * (v === 0 ? 1 - 0.32 * sin(PI * t) ** 18 : 1)
    const r = 0.056 + (radius - 0.056) * curve + 0.014 * t + pad
    return [
      sin(a) * r + side * (0.014 - 0.026 * t + curve * 0.014),
      0.051 - height * (1 - t),
      cos(a) * r * 1.09,
      shade,
    ]
  }
  b.kind = kinds.linen
  sheet(
    b,
    n * 5,
    9,
    (u, t) => point(tau * u, t, 0.003, 0.76 + 0.16 * sin(t * PI)),
    v % 2 ? linen : d.colors[3],
    {
      wrap: true,
    },
  )
  b.kind = kinds.velvet
  sheet(
    b,
    n * 5,
    4,
    (u, t) => {
      const [x, y, z] = point(tau * u, 1, 0.006)
      return [
        x * (1 - t) - side * 0.016 * t,
        y + 0.032 * (1 - (1 - t) ** 2),
        z * (1 - t),
        0.84 + 0.15 * cos(tau * n * u) * (1 - t),
      ]
    },
    d.colors[0],
    { wrap: true },
  )
  for (let i = 0; i < n; i++) {
    const at = (u, t, off = 0) => {
      const turn = side * ((v === 2 ? 0.44 : 0.23) * sin(t * PI) + 0.11 * t)
      const a = turn + ((i + (u - 0.5) * (0.97 - 0.29 * sin(PI * t))) * tau) / n
      return point(a, t, off + 0.004 + 0.009 * sin(u * PI) * sin(PI * t), 0.69 + 0.32 * sin(PI * u))
    }
    sheet(b, 4, 8, (u, v) => at(u, v), i % 2 && v === 1 ? d.colors[0] : d.colors[1])
    if (v !== 2) sheet(b, 1, 8, (u, t) => at(0.38 + 0.19 * u, t, 0.0025), d.colors[3])
  }
  b.kind = kinds.metal
  for (const t of [0.041, 0.936])
    sheet(b, n * 4, 1, (u, v) => point(u * tau, t + v * 0.031, 0.009), d.colors[3], { wrap: true })
  if (v === 0)
    sheet(b, n * 5, 2, (u, v) => point(u * tau, 0.472 + v * 0.056, 0.016), d.colors[3], { wrap: true })
  if (v === 2)
    for (let j = 0; j < n; j++)
      for (const t of [0.25, 0.5, 0.75]) {
        const turn = side * (0.44 * sin(t * PI) + 0.11 * t)
        const [x, y, z] = point(turn + (j * tau) / n, t, 0.016)
        b.ball(x, y, z, 0.014, 0.018, 0.014, linen, null, 5)
      }
}

function shoulderBand(b, side, d, guard) {
  const r = bandRadius(d)
  const at = (a, v) => [
    sin(a) * r + 0.003 * side,
    -0.144 + 0.076 * v,
    cos(a) * r * 1.09 + 0.003,
    0.91 + 0.09 * v,
  ]
  b.kind = kinds.velvet
  sheet(b, 32, 2, (u, v) => at(tau * u, v), guard ? ink : tint(d.colors[0], 0.61), { wrap: true })
  for (const v of [0, 1])
    sheet(
      b,
      32,
      1,
      (u, f) => {
        const [x, y, z] = at(tau * u, v)
        return [x * (1 - 0.37 * f), y, z * (1 - 0.37 * f)]
      },
      guard ? ink : d.colors[0],
      { wrap: true },
    )
  b.kind = kinds.metal
  for (const v of [0, 0.88])
    sheet(
      b,
      32,
      1,
      (u, f) => {
        const p = at(tau * u, v + 0.12 * f)
        p[0] *= 1.018
        p[2] *= 1.018
        return p
      },
      guard ? gold : d.colors[3],
      { wrap: true },
    )
  if (side < 0 && !guard) {
    // A silver rosette over the house colour.
    b.cyl(-r - 0.006, -0.105, 0, 0.035, 0.035, 0.007, silver, 10, [0, 0, PI / 2])
    for (let i = 0; i < 5; i++)
      b.ball(
        -r - 0.011,
        -0.105 + 0.014 * sin((i * tau) / 5),
        0.014 * cos((i * tau) / 5),
        0.011,
        0.019,
        0.018,
        d.colors[0],
        null,
        5,
      )
    b.ball(-r - 0.014, -0.105, 0, 0.011, 0.015, 0.015, gold, null, 6)
  }
}

function dressGentry(person, kit, lady) {
  const d = person.profile
  kit.piece(person.spine, (b) => {
    b.kind = kinds.velvet
    for (const s of both) {
      if (lady) {
        braid(b, kit.onBody, (t) => s * (0.156 + 0.71 * t), 0.096, 0.36, d.colors[3], 0.018)
        braid(b, kit.onBody, (t) => s * (0.068 + 0.52 * t), 0.096, 0.36, d.colors[3], 0.006)
        if (d.variant % 2)
          for (const half of both)
            sheet(
              b,
              1,
              48,
              (u, t) => {
                const a = s * (0.113 + 0.615 * t + half * (0.054 + 0.066 * t) * sin(6 * PI * t) + 0.024 * u)
                return kit.onBody(a, 0.096 + 0.264 * t, 0.011)
              },
              linen,
            )
        braid(b, kit.onBody, (t) => PI + s * (0.23 + 0.73 * t), 0.098, 0.471, d.colors[3], 0.01)
      } else {
        for (let i = 0; i < (d.variant >= 4 ? 1 : 3); i++)
          braid(
            b,
            kit.onBody,
            (t) => s * (0.21 + 0.305 * i + 0.21 * t),
            0.139,
            d.variant === 5 ? 0.385 : 0.515,
            i === 1 ? tint(d.colors[1], 1.45) : d.colors[3],
            i === 1 ? 0.026 : 0.01,
          )
      }
    }
    neckChain(b, kit.onBody, lady, d.variant)
    if (lady && d.variant === 5) hangingSleeves(b, kit.onBody, d)
  })
  if (d.variant === 4) return blackwork(person, kit, lady)
  for (const limb of person.limbs)
    kit.piece(
      limb.shoulder,
      (b) => {
        if (d.variant === 5) wing(b, d, limb.d, lady)
        else panedSleeve(b, d, limb.d, lady)
      },
      [kit.arm, 1, kit.arm],
    )
}

// The same finery for somebody outside the household: the players in a
// rehearsal (writing/company/dress.js). `like` is 'courtier' or 'lady'.
export function adorn(person, { like, chain, steel, helmet, crown }) {
  const kit = needlework(person, like || 'player')
  if (like) dressGentry(person, kit, like === 'lady')
  else if (chain) kit.piece(person.spine, (b) => neckChain(b, kit.onBody, false, 0))
  if (steel) armour(person, kit)
  if ((like && !crown) || helmet) headpiece(person, kit, like || 'soldier')
  if (like) jewels(person, kit, like)
  kit.finish()
}

// Details can fix a cut (variant 0–5), outdoor dress, dinner service or
// armed duty, and can supply any of the ordinary portrait and body traits.
export function courtPerson(role, seed, details = {}) {
  const { kind, profile: d } = fit(role, seed, details)
  const person = makePerson(kind, seed, d, true)
  const kit = needlework(person, role)
  if (role === 'courtier' || role === 'lady') dressGentry(person, kit, role === 'lady')
  if (role === 'guard' || role === 'servant' || role === 'maid') {
    const guard = role === 'guard'
    kit.piece(person.spine, (b) => {
      if (guard) {
        for (const back of [true, false]) rose(b, kit.onBody, back)
        for (const s of both)
          for (const back of [0, PI]) {
            braid(b, kit.onBody, (t) => back + s * (0.83 + 0.33 * t), 0.116, 0.465, ink, 0.034)
            braid(b, kit.onBody, (t) => back + s * (0.83 + 0.33 * t), 0.116, 0.465, gold, 0.008, 0.011)
          }
      } else if (role === 'maid') {
        if (d.variant >= 4 || d.variant === 2) partlet(b, kit.onBody, d)
        else kerchief(b, kit.onBody, d)
      } else if (!d.outdoor && d.variant % 2 === 0) keys(b, kit.onBody, -0.84, 0.112)
    })
    if (wearsBand(role, d))
      for (const m of person.limbs)
        kit.piece(
          m.shoulder,
          (b) => {
            shoulderBand(b, m.d, d, guard)
            if (d.variant === 4 || (guard && d.variant === 5)) wing(b, d, m.d, false)
          },
          [kit.arm, 1, kit.arm],
        )
  }
  if (role === 'soldier') armour(person, kit)
  headpiece(person, kit, role)
  if (d.armed) onDuty(person, kit, role)
  jewels(person, kit, role)
  kit.finish()
  // The household walks without the player's movement controller. Supply
  // the same cloth solver with local velocity and keep the hands clear of
  // the hoop as the wearer starts, turns and comes to a halt.
  if (person.gown) {
    const animate = person.update,
      state = {}
    person.update = (t, dt, speed = 0, ...args) => {
      const step = animate(t, dt, speed, ...args)
      if (role === 'lady')
        for (const limb of person.limbs) limb.shoulder.rotation.z += limb.d * (0.124 + 0.014 * d.variant)
      state.clock = t
      state.speed = speed
      state.vx = sin(person.root.rotation.y) * speed
      state.vz = cos(person.root.rotation.y) * speed
      drape(person, state, dt)
      return step
    }
  }
  person.update(0, 0)
  person.dress = role
  return person
}
