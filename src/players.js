// Local coordinates in metres, forward +Z. Grade each piece before binding
// it so a cuff, a wrist and the adjacent sleeve always share a moving joint.
import * as T from 'three'
import { Batch, group, tau, tint, raw } from './players/geometry.js'
import { rings, sweep, sheet } from './players/sculpt.js'
import { makeTraits, lockMaterial, fibres } from './players/likeness.js'
import { portrait } from './players/portrait.js'
import { random } from './players/random.js'
import { hideContacts } from './players/contacts.js'
import { mouthing } from './players/speech.js'
import { aimShoe, restingHeading, restingLead, restingStance } from './players/footing.js'
import { S } from './settings.js'
import { look, kinds, addLook, lookUniforms } from './players/surface.js'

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

// One material dresses the whole figure. Each vertex carries what it is
// made of and how deep it sits in a fold. Velvet catches light at its edges,
// leather and metal take a highlight, linen and wool show their weave.
dressMaterial.onBeforeCompile = (s) => {
  addLook(s)
  s.vertexShader =
    'attribute vec2 surface;\nvarying vec2 vSurface;\nvarying vec3 fabric;\n' +
    s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfabric=position;vSurface=surface;')
  s.fragmentShader =
    'varying vec2 vSurface;\nvarying vec3 fabric;\n' +
    lookUniforms +
    s.fragmentShader
      .replace(
        '#include <color_fragment>',
        `
   #include <color_fragment>
   float kind=floor(vSurface.x+.5);
   float isVelvet=float(kind==1.), isLinen=float(kind==2.), isLeather=float(kind==3.);
   float isMetal=float(kind==4.), isSkin=float(kind==5.), isKnit=float(kind==6.);
   float woven=1.-isLeather-isMetal-isSkin;
   vec2 stitch=vec2(fabric.x+fabric.z*.72,fabric.y)*mix(930.,1500.,isVelvet);
   float thread=sin(stitch.x)*cos(stitch.y)+sin(stitch.y*.51)*.75;
   float aa=1.-smoothstep(.42,2.7,length(fwidth(stitch)));
   float grain=sin(dot(floor(stitch*.175),vec2(93.7,29.3)));
   diffuseColor.rgb*=1.+woven*lookWeave*(1.+.7*isLinen-.45*isVelvet)*(.041*thread*aa+.043*grain*(1.-smoothstep(1.,7.,length(fwidth(stitch)))));
   // Fine pores of hide, coarser than cloth and without a thread direction.
   float hide=sin(fabric.x*410.+sin(fabric.y*370.))*sin(fabric.z*390.+fabric.y*210.);
   diffuseColor.rgb*=1.+.05*isLeather*hide*(1.-smoothstep(.5,3.,length(fwidth(fabric*400.))));
   diffuseColor.rgb=mix(diffuseColor.rgb,skinTone(diffuseColor.rgb),isSkin);
   diffuseColor.rgb*=1.-clamp((1.-vSurface.y)*lookCreases,0.,.85);
 `,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `
   #include <roughnessmap_fragment>
   roughnessFactor=mix(roughnessFactor,.96,isVelvet);
   roughnessFactor=mix(roughnessFactor,mix(.86,.4,min(1.,lookLeather)),isLeather);
   roughnessFactor=mix(roughnessFactor,mix(.8,.3,min(1.,lookMetal)),isMetal);
   roughnessFactor=mix(roughnessFactor,mix(.86,.5,lookSkinGlow),isSkin);
 `,
      )
      .replace(
        '#include <opaque_fragment>',
        `
    #if NUM_DIR_LIGHTS > 0
      vec3 towardEye=normalize(vViewPosition);
      vec3 keyLight=directionalLights[0].direction;
      float facing=clamp(dot(normal,towardEye),0.,1.);
      float grazing=pow(1.-facing,3.);
      float topEdge=smoothstep(-.32,.87,dot(normal,viewMatrix[1].xyz));
      float back=.24+.76*max(0.,-dot(towardEye,keyLight));
      float gloss=back*smoothstep(-.6,.83,dot(normal,keyLight));
      vec3 tint=mix(vec3(.18),sqrt(max(diffuseColor.rgb,vec3(0.))),.64);
      // The share of direct light that reaches this point, shadows included.
      float lit=clamp(dot(reflectedLight.directDiffuse,vec3(.4))/max(.03,dot(diffuseColor.rgb,vec3(.33))),0.,1.);
      // Velvet pile is dark face on and pale where it turns from the eye.
      float pile=isVelvet*lookVelvet;
      outgoingLight*=1.-clamp(pile,0.,1.)*.3*facing*facing;
      float sheen=.86*(1.+1.7*pile-.35*isLinen-.6*isLeather-.8*isMetal-.5*isSkin);
      outgoingLight+=sheen*grazing*tint*(vec3(.035,.053,.096)*topEdge+directionalLights[0].color*gloss*.21);
      outgoingLight+=pile*tint*directionalLights[0].color*pow(1.-facing,1.6)*(.05+.2*lit);
      // A plain highlight on hide, a tighter one and a share of sky on metal.
      float shine=max(0.,dot(normal,normalize(keyLight+towardEye)));
      outgoingLight+=isLeather*lookLeather*directionalLights[0].color*lit*(.1*pow(shine,26.)+.035*grazing);
      float sky=smoothstep(-.3,.9,reflect(-towardEye,normal).y);
      outgoingLight+=isMetal*lookMetal*(diffuseColor.rgb*(.35*sky+.25*grazing)+directionalLights[0].color*lit*diffuseColor.rgb*1.6*pow(shine,60.));
      outgoingLight+=isSkin*diffuseColor.rgb*vec3(.14,.066,.04)*grazing;
    #endif
    #include <opaque_fragment>`,
      )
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
  b.kind = kinds.skin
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
  // Tailored hands have slimmer fingers that part toward the tips, so each
  // one reads from the side.
  const slim = S.figures.build === 'tailored'
  const bend = S.figures.fingerCurl
  for (let i = 0; i < 4; i++) {
    const z = 0.031 - 0.02 * i,
      h = 0.156 - 0.008 * abs(i - 1) - 0.009 * (i === 3)
    const fan = slim ? (1.5 - i) * 0.0042 : 0,
      r = slim ? 0.0096 : 0.011,
      curl = slim ? 0.004 * i : 0
    let path = [
      [0, -0.076, z, r, slim ? 0.82 : 1],
      [0.001, -0.1, z + 0.25 * fan, r],
      [-d * (0.008 + curl), -0.129, z - 0.002 + 0.6 * fan, r - 0.001],
      [-d * (0.021 + 1.6 * curl), -h, z - 0.004 + fan, r - 0.003],
      [-d * (0.026 + 1.9 * curl), -h - 0.002, z - 0.004 + fan, 0.002],
    ]
    if (bend > 0) {
      // A resting hand folds at all three joints, the little finger most.
      const reach = h - 0.076
      const a1 = bend * (0.34 + 0.07 * i),
        a2 = a1 + 0.15 + bend * (0.62 + 0.1 * i),
        a3 = a2 + 0.2 + bend * (0.3 + 0.05 * i)
      const x1 = -sin(a1) * 0.42 * reach,
        y1 = -0.076 - cos(a1) * 0.42 * reach
      const x2 = x1 - sin(a2) * 0.32 * reach,
        y2 = y1 - cos(a2) * 0.32 * reach
      const x3 = x2 - sin(a3) * 0.26 * reach,
        y3 = y2 - cos(a3) * 0.26 * reach
      path = [
        [0, -0.076, z, r, slim ? 0.82 : 1],
        [d * x1, y1, z + 0.25 * fan, r],
        [d * x2, y2, z - 0.002 + 0.6 * fan, r - 0.001],
        [d * x3, y3, z - 0.004 + fan, r - 0.003],
        [d * (x3 - 0.004 * sin(a3)), y3 - 0.004 * cos(a3), z - 0.004 + fan, 0.002],
      ]
    }
    sweep(b, path, skin, 6)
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
  b.kind = high ? kinds.leather : kinds.knit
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
  } else if (S.figures.build === 'tailored') band(b, -0.072, 0.0563, 0.0622, 0.008, tint(c, 0.87), -0.004)
  else band(b, -0.072, 0.058, 0.064, 0.017, tint(c, 0.77), -0.004)
}
function shoe(b, style) {
  b.kind = kinds.leather
  // A turned shoe has a thin sole and a low, rounded toe. The vamp rises
  // to the ankle. The padded cut keeps the older square last.
  const slim = S.figures.build === 'tailored'
  const ramp = T.MathUtils.smoothstep
  const narrow = [1, 1, 0.75, 0.3, 0, 0],
    lower = [0.004, 0.015, 0.011, 0.003, 0, 0]
  const last = slim
    ? ([x, y, z, l], a, sn, c, j) => {
        const toe = ramp(c, 0.1, 1),
          heel = ramp(-c, 0.45, 1)
        return [x * (1 - 0.24 * toe * narrow[j] - 0.09 * heel), y - toe * lower[j], z, l]
      }
    : undefined
  rings(
    b,
    18,
    slim
      ? [
          [-0.079, 0, 0, 0, 0.049],
          [-0.079, 0.052, 0.131, 0, 0.057],
          [-0.07, 0.055, 0.134, 0, 0.057],
          [-0.067, 0.054, 0.133, 0, 0.057],
        ]
      : [
          [-0.079, 0, 0, 0, 0.049],
          [-0.079, 0.054, 0.133, 0, 0.057],
          [-0.063, 0.057, 0.136, 0, 0.057],
          [-0.059, 0.056, 0.135, 0, 0.057],
        ],
    sole,
    slim ? ([x, y, z, l], a, sn, c) => [x * (1 - 0.24 * ramp(c, 0.1, 1) - 0.09 * ramp(-c, 0.45, 1)), y, z, l] : undefined,
  )
  rings(
    b,
    18,
    [
      [slim ? -0.069 : -0.062, 0.056, 0.135, 0, 0.057],
      [-0.036, 0.055, 0.131, 0, 0.057],
      [-0.022, 0.052, 0.099, 0, 0.034],
      [0.009, 0.047, 0.072, 0, 0.011],
      [0.035, 0.042, 0.047, 0, -0.003],
      [0.039, 0.033, 0.043],
    ],
    boot,
    last,
  )
  if (style !== 'ties') return
  band(b, 0.026, 0.045, 0.053, 0.011, 0x66382a)
  for (const d of sides) b.rod([0, 0.005, 0.076], [d * 0.038, 0.013, 0.089], 0.007, 0x795037)
  b.kind = kinds.metal
  b.ball(0, 0.007, 0.076, 0.019, 0.019, 0.02, 0xb98946)
}

function bag(b) {
  // Saddle leather, a pressed flap, brass rivets, papers and a cut goose quill.
  b.kind = kinds.leather
  b.box(0, 0, 0, 0.258, 0.208, 0.084, 0x874127)
  b.kind = kinds.linen
  b.box(0, 0.087, -0.005, 0.234, 0.056, 0.053, 0xffedbc)
  b.kind = kinds.leather
  b.box(0, 0.021, -0.049, 0.262, 0.151, 0.021, saddle)
  b.box(0, 0.086, 0, 0.261, 0.032, 0.092, saddle)
  b.box(0, -0.055, -0.065, 0.032, 0.091, 0.011, boot)
  for (const d of sides) {
    b.rod([d * 0.119, -0.048, -0.061], [d * 0.119, 0.093, -0.061], 0.0037, 0xf4bc75)
    b.kind = kinds.metal
    b.ball(d * 0.115, -0.035, -0.064, 0.012, 0.012, 0.012, brass)
    b.kind = kinds.leather
  }
  b.rod([-0.117, -0.044, -0.061], [0.117, -0.044, -0.061], 0.0035, 0xf4bc75)
  b.kind = kinds.metal
  b.box(0, -0.059, -0.073, 0.041, 0.028, 0.009, brass)
  b.kind = kinds.leather
  b.box(0, -0.059, -0.079, 0.028, 0.016, 0.006, boot)
  // A writing quill is a hand and a half long, with most of the barbs cut away.
  const q = S.figures.build === 'tailored' ? 0.66 : 1
  const along = (t) => [-0.07 - 0.119 * q * t, 0.061 + 0.387 * q * t, -0.005 - 0.05 * q * t]
  b.kind = kinds.linen
  b.rod(along(0), along(1), 0.0039 * (q < 1 ? 0.85 : 1), linen)
  for (const d of sides) {
    sheet(
      b,
      3,
      28,
      (u, v, i, j) => {
        const r = 0.028 * (q < 1 ? 0.6 : 1) * u * d * sin(PI * v) ** 0.66 * (j % 6 === 3 ? 0.64 : 1)
        const [x, y, z] = along(0.31 + 0.69 * v)
        return [x + r, y + 0.31 * r + 0.022 * u * q, z + 0.022 * r + 0.006 * u, d === 1 ? 0.94 : 0.78]
      },
      0xfff4ca,
    )
  }
}

function strap(b) {
  b.kind = kinds.leather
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
  b.kind = kinds.metal
  b.box(0.065, 0.356, 0.147, 0.052, 0.035, 0.012, brass, [0, 0, 0.72])
  b.kind = kinds.leather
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
    b.kind = kinds.cloth
    draw(b)
    const bin = b.bins.get('base')
    const count = (bin?.pos.length || 0) / 3
    if (count > last) {
      creases(name, bin, pos, last * 3)
      fit(name, bin, pos, last * 3)
    }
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
    const surface = new Float32Array(bin.kind.length * 2)
    for (let i = 0; i < bin.kind.length; i++) {
      surface[2 * i] = bin.kind[i]
      surface[2 * i + 1] = bin.shade[i]
    }
    geo.setAttribute('surface', new T.BufferAttribute(surface, 2))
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

// Shade the places light does not reach: under the jaw, the armpit, the
// inside of the thigh, the hose under the doublet skirt. Measured in the
// pattern's own units, before the figure is graded to its wearer.
function creases(name, g, pos, first) {
  const { pos: q, shade, kind } = g
  const side = Math.sign(pos.x) || 1
  const ramp = T.MathUtils.smoothstep
  const bell = (t) => Math.exp(-t * t)
  for (let k = first, i = first / 3; k < q.length; k += 3, i++) {
    const x = q[k] - pos.x,
      y = q[k + 1] - pos.y,
      z = q[k + 2] - pos.z
    const inner = -side * x
    let a = 1
    if (name === 'Doublet') {
      const r = Math.hypot(x, z)
      // The throat under the jaw and inside a collar.
      if (kind[i] === kinds.skin) a -= 0.42 * ramp(y, 0.5, 0.6)
      else if (y > 0.5 && r < 0.085) a -= 0.25
      a -= 0.34 * bell((y - 0.36) / 0.07) * ramp(abs(x), 0.13, 0.19)
      a -= 0.22 * (1 - ramp(y, -0.03, 0.05))
    } else if (name === 'Shoulder') {
      a -= 0.34 * ramp(inner, 0.015, 0.06) * ramp(y, -0.24, -0.05)
      a -= 0.2 * bell((y + 0.105) / 0.022)
    } else if (name === 'Elbow') {
      a -= 0.16 * bell(y / 0.03) + 0.2 * bell((y + 0.262) / 0.012)
    } else if (name === 'Wrist') {
      // Between the fingers and in the palm.
      a -= 0.22 * ramp(-y, 0.07, 0.1) * bell((abs(z - 0.001) % 0.02 - 0.01) / 0.004)
    } else if (name === 'Thigh') {
      a -= 0.3 * ramp(y, -0.07, 0.06)
      a -= 0.3 * ramp(inner, 0.03, 0.085) * ramp(y, -0.3, -0.06)
      if (kind[i] === kinds.knit) a -= 0.3 * bell((y + 0.3) / 0.04)
    } else if (name === 'Knee') {
      a -= 0.18 * ramp(y, 0.0, 0.05) + 0.12 * ramp(inner, 0.02, 0.06) * ramp(y, -0.2, 0)
    } else if (name === 'Ankle') {
      a -= 0.3 * ramp(y, 0.012, 0.04)
    } else if (name === 'Hips') a -= 0.3
    else if (name === 'Satchel') a -= 0.2 * ramp(z, -0.02, 0.04)
    shade[i] = Math.max(0.3, a)
  }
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
  // The least angle that clears the hips, and the margin over it. The
  // margin is a setting, so the arms can hang nearer the body.
  const armClear = (max(0.165 * waist, 0.194 * hipSpan) + arm * 0.042 - shoulderX) / 0.41
  const armOutAt = (rest) =>
    allowance + max(0.03 + 0.061 * rest, min(0.42, armClear + 0.073 * rest - 0.035 * (1 - rest)))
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
  // What the eyes, the weight and the mouth are doing from one frame to the next.
  const chance = (n) => {
    const v = sin(n * 127.1 + profile.slot * 311.7) * 43758.5453
    return v - Math.floor(v)
  }
  const eyes = {
    yaw: 0,
    pitch: 0,
    from: 0,
    to: 0,
    at: -9,
    next: 2 * chance(0.3),
    n: 0,
    shut: -9,
    blink: 0.6 + 4 * chance(0.9),
    blinks: 0,
  }
  const weight = { side: poise < 0 ? -1 : 1, on: poise < 0 ? -1 : 1, since: 0, until: 3 + 9 * chance(0.5), n: 0 }
  let script = null,
    spoken = false
  const self = { root, head, profile, L, height, drop, hips, spine, gown, satchel, limbs, hip, say: null }
  function update(t, dt, speed = 0, action = 'idle', previewPhase, acting) {
    if (!acting?.planted) hideContacts(root)
    const M = S.motion
    const move = action === 'walk' || speed > 0.02
    const sit = action === 'sit' || action === 'row'
    const f = previous ? 1 - Math.exp(-14 * dt) : 1
    sprint = lerp(sprint, T.MathUtils.smoothstep(speed, 1.89, 4.22), f)
    const run = sprint
    const walking = move && !sit
    seated = lerp(seated, +sit, f)
    // A line that has been said through leaves the speaker at rest.
    speech = lerp(speech, +(action === 'talk' && !spoken), f)
    rowing = lerp(rowing, +(action === 'row'), f)
    gait = lerp(gait, walking ? Math.min(1, Math.max(0.2, speed / 0.85)) : 0, f)
    const rate = walking ? min(2.15, (0.801 + speed * 0.209 - 0.16 * run) / Math.sqrt(height)) : 0.925
    const wasLeft = phase < PI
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
    const rest = S.figures.armRest,
      armOut = armOutAt(rest),
      tuck = max(0, 1 - rest) * (1 - seated) * (1 - rowing)
    const balance = Math.tanh(1.7 * sin(q * 0.64 + 0.3 * sin(q * 1.08)))
    // A standing figure rests on one leg for a while, then changes over.
    if (t >= weight.until || t < weight.since) {
      if (previous) weight.side = -weight.side
      weight.since = t
      weight.until = t + 6 + 11 * chance(++weight.n + 0.5)
    }
    weight.on += (weight.side - weight.on) * (previous ? 1 - Math.exp(-1.9 * dt) : 1)
    const rests = M.stance * weight.on
    const shift = still * (poise * 0.023 + 0.024 * balance * (1 - 0.6 * min(1, M.stance)) + 0.034 * rests)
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
        (0.048 * poise + 0.042 * balance + 0.04 * rests) * still +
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
    // Attention. The eyes go first, the head follows and the chest gives a little.
    const aim = acting?.look
    const wantYaw = aim ? max(-1.25, min(1.25, aim.yaw || 0)) : 0
    const quick = previous ? 1 - Math.exp(-dt * (aim ? 7 : 3.5)) : 1
    eyes.yaw += (wantYaw - eyes.yaw) * quick
    eyes.pitch += ((aim ? max(-0.6, min(0.6, aim.pitch || 0)) : 0) - eyes.pitch) * quick
    spine.rotation.y += 0.15 * eyes.yaw * (1 - seated)
    head.rotation.y += 0.6 * eyes.yaw
    head.rotation.x -= 0.5 * eyes.pitch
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
        // The leg that carries less eases at the knee and lets its heel rise.
        const free = still * max(0, -d * rests)
        const pitch =
          0.17 * free +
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
        aimShoe(thigh, knee, ankle, pitch, lerp(d * 0.057, toeOut, still) + 0.14 * d * free)
      }
      const hand = d === 1 ? 1 : 0.52,
        say = speaking * hand
      // Keep the swing broad at the shoulder. On the forward arc the
      // runner folds the elbow and lets the hand cross towards the chest.
      const drive = d * swingArm
      const forward = 0.5 - 0.5 * drive
      const bend = 0.5 - 0.5 * d * sin(phaseArm - 0.36)
      shoulder.position.y =
        0.45 * torso +
        (workshop ? 0 : still * (0.01 * breath - 0.007 * d * rests) + gait * (0.009 + 0.012 * run) * forward)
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
            still * (0.026 * rest + 0.031 * poise * d) +
            (0.057 + 0.101 * run) * gait * (1 - forward) +
            0.29 * say +
            0.069 * rowing +
            0.02 * rock),
      )
      // Restore the complete joint frame after a grip, guard or recoil.
      // A previous solver can have rotated the elbow off its hinge.
      elbow.rotation.set(
        -0.245 -
          0.2 * tuck * (1 - 0.6 * gait) -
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
    // The mouth follows the words of a line shown to the player.
    const say = M.speech === 'words' ? self.say : null
    let said = null
    if (say) {
      if (script?.line !== say || t < script.from) script = { line: say, from: t, track: mouthing(say.text, traits.tempo) }
      said = script.track(t - script.from)
    } else script = null
    spoken = !!said?.done
    if (t >= nextFace || !previous || t < nextFace - 0.09 || acting?.reacting) {
      let blink, dart, jaw
      if (M.glances) {
        // The eyes rest on one spot and then jump. Most looks come back near
        // the middle. A long jump often brings a blink with it.
        if (t >= eyes.next || t < eyes.at) {
          const n = ++eyes.n
          eyes.from = eyes.to
          eyes.to = (chance(n + 0.5) - 0.5) * (chance(n) < 0.45 ? 0.1 : chance(n) > 0.86 ? 0.74 : 0.4)
          eyes.at = t
          eyes.next = t + 0.45 + 2.6 * chance(n + 0.25) ** 1.6
          if (abs(eyes.to - eyes.from) > 0.28 && chance(n + 0.75) < 0.5) eyes.shut = t
        }
        if (t >= eyes.blink || t < eyes.shut - 9) {
          eyes.shut = t
          // Now and then two blinks come together.
          eyes.blink = t + (chance(++eyes.blinks + 0.1) < 0.13 ? 0.34 : (1.9 + 4.4 * chance(eyes.blinks)) / traits.tempo)
        }
        const b = t - eyes.shut
        blink = b < 0 || b > 0.19 ? 0 : b < 0.06 ? b / 0.06 : 1 - (b - 0.06) / 0.13
        dart =
          lerp(eyes.from, eyes.to, T.MathUtils.smoothstep(t - eyes.at, 0, 0.07)) * (1 - 0.55 * speech) +
          0.5 * (wantYaw - eyes.yaw) +
          0.2 * eyes.yaw
      } else {
        const b = (q * traits.tempo) % 3.78
        blink = b < 0.18 ? sin((PI * b) / 0.18) : 0
        dart = acting?.gaze == null ? 0.22 * sin(q * 1.37) : 0
      }
      if (said) jaw = 0.95 * said.open
      else if (acting?.jaw != null) jaw = acting.jaw
      else if (M.speech === 'words') {
        // Talk with no written line: short phrases of syllables with rests between.
        const beat = q * 5.8,
          n = Math.floor(beat)
        const voiced = chance(n + 7.3) > 0.2 && chance(Math.floor(n / 8) + 0.3) > 0.26
        jaw = voiced ? speech * (0.4 + 0.6 * chance(n + 0.5)) * sin(PI * (beat - n)) ** 0.8 : 0
      } else jaw = 0.93 * speech * abs(sin(q * 12.7) * cos(q * 6))
      express(
        t,
        max(blink, acting?.blink || 0),
        max(-0.9, min(0.9, (acting?.gaze ?? 0) + dart)),
        acting?.brow ?? 0.65 * speech + talk,
        jaw,
        acting?.smile ?? smile,
        true,
        acting?.emotion || '',
        { run, preview: acting?.reset, up: eyes.pitch },
        gait,
      )
      nextFace = t + 1 / (will || speech > 0.1 ? 30 : 17)
    }
    previous = true
    // Free gait lands at the end of each half turn. The City uses the
    // independent heel contact reported by its planted-foot solver.
    if (walking && speed > 0.15 && wasLeft !== (phase < PI)) return wasLeft ? 1 : -1
    return 0
  }
  self.update = update
  update(0, 0)
  previous = false
  return self
}

function coast(t) {
  return (0.5 + 0.5 * sin(t)) * (0.72 + 0.28 * cos(t * 0.47))
}
