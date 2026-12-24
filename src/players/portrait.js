// Adapted from the Plague Simulator V2 portrait renderer.
import * as T from 'three'
import { group, Batch, tint, tau } from './geometry.js'
import { sheet, sheetSteps, sweep } from './sculpt.js'
import { random } from './random.js'
import { complexion } from './likeness.js'
import { coiffure } from './coiffure.js'
import { streetPattern } from './detail.js'
import { pinna } from './ear.js'
import { section, skull } from './skull.js'
import { hairline } from './tresses.js'
import { growth, trimming, whiskers } from './whiskers.js'
import { S } from '../settings.js'
import { look } from './surface.js'

const { sin, cos, sqrt, exp, pow, abs, min, max, PI } = Math
const mix = (a, b, t) => a + (b - a) * t
const gauss = (x, y = 0) => exp(-x * x - y * y)
const sat = (t) => min(1, max(0, t))
const ss = (t) => sat(t) ** 2 * (3 - 2 * sat(t))
const gradient = (t) => 6 * sat(t) * (1 - sat(t))
const col = (h) => new T.Color(h)
function cubic(pts, t) {
  let f = sat(t) * (pts.length - 1),
    i = Math.min(Math.floor(f), pts.length - 2),
    r = f - i
  return pts[i].map((p, k) => {
    const q = pts[i + 1][k],
      m = (q - pts[Math.max(i - 1, 0)][k]) * 0.5,
      n = (pts[Math.min(i + 2, pts.length - 1)][k] - p) * 0.5
    return p + (m + (3 * (q - p) - 2 * m - n + (2 * (p - q) + m + n) * r) * r) * r
  })
}
function fittedHeight(y, traits) {
  return y + (traits.faceLength - 0.18 * traits.youth) * min(0, y - 0.169) -
    traits.chinHeight * ss((0.004 - y) / 0.07) +
    traits.midface * ss((y + 0.085) / 0.11) * ss((0.163 - y) / 0.12)
}

export const chinDepthBelowPivot = (traits) => -fittedHeight(skull[0][0], traits)

// The street mesh keeps every third cut. Give both densities a centre
// column and place a retained row at the tip on every head.
export const faceGrid = (fine) => fine ? { columns: 90, rows: 72 } : { columns: 54, rows: 48 }

export function portrait(parent, mats, traits, kit, fine) {
  const steps = portraitSteps(parent, mats, traits, kit, fine)
  for (;;) {
    const step = steps.next()
    if (step.done) return step.value
  }
}
// The same face made in steps, for a figure built over several frames
// (see `personSteps` in players.js). The large sheet of the face gives
// the turn back every few hundred points.
export function* portraitSteps(parent, mats, traits, kit, fine) {
  const { age, eye, chin, skew, mouth, noseWidth, bridge, iris, id, grey } = traits
  const ageLines = traits.weather ?? age / 3
  const exposure = traits.exposure ?? 0.5
  const noseDrop = traits.noseDrop || 0
  const hair = col(traits.hair),
    skin = col(traits.skin)
  const rand = random(id + 221),
    b = new Batch()
  const figure = kit.figure
  if (figure) b.panels = []
  // The costume shader soils and fades cloth by the wear of the outfit.
  // The figure's root carries it, so a costume swapped later keeps it.
  let owner = parent
  while (owner.parent) owner = owner.parent
  owner.userData.worn = traits.worn ?? 0
  const warmth = Math.min(1, skin.r * 1.63)
  const blush = skin.clone().lerp(col(0xb84835), 0.18 + 0.57 * warmth)
  const temple = col(0x735060)
  const undertone = new T.Color(skin.r * 0.62, skin.g * 0.44, skin.b * 0.49)
  const weathered = new T.Color(skin.r * 0.86, skin.g * 0.66, skin.b * 0.54)
  const fair = sat(((skin.r + skin.g + skin.b) / 3 - 0.05) / 0.5)
  const lipW0 = (q) => ss((1 - abs(q)) / 0.34)
  // Keep the vermilion related to the complexion, with less colour in
  // weathered lips. The upper lip turns away from the light.
  const flush = (0.13 + 0.064 * sin(id) - 0.054 * ageLines) * warmth
  const lipUpper = new T.Color(skin.r * 0.69, skin.g * 0.32, skin.b * 0.44).lerp(col(0x922338), flush)
  const lipLower = new T.Color(skin.r * 0.94, skin.g * 0.5, skin.b * 0.66).lerp(col(0xc44846), flush)
  const fade = 0.18 + 0.12 * ageLines + 0.06 * cos(3 * id) + 0.095 * exposure
  lipUpper.lerp(skin, fade)
  lipLower.lerp(skin, fade + 0.08)
  const browColor = tint(hair, 0.75)
  const softHair = S.figures.faceHair === 'soft'
  // The crowd's heads are cut from this one with the hair and the beard as
  // solid pieces (cut.js), and so is every beard when `bold` is chosen.
  const haired = !kit.crowd && S.figures.hair === 'strands'
  const bearded = !kit.crowd && softHair
  const scalp = haired ? hairline(traits, kit).cover : null
  const trim = trimming(traits)
  const crevice = tint(undertone, 0.62)
  const freckles = random(id + 41)
  const speck = col(0x8a4b2b).lerp(skin, 0.35)
  const roots = tint(traits.whiskers ?? hair, 0.8).lerp(skin, 0.12)
  // Use a separate stream for the smaller features. Recutting a lid
  // shouldn't change the freckle pattern or the growth of the beard.
  const feature = random(id ^ 0x2a1317)
  const lidPeak = 0.04 + 0.34 * feature()
  const nostrilDraw = 0.91 + 0.21 * feature()
  const foldHeight = 0.42 + 0.17 * feature() - 0.19 * traits.hood
  const cheekDraw = 0.087 + 0.012 * feature()
  const nostrilWidth = traits.nostrils ?? nostrilDraw
  const cheekbone = traits.cheekbone ?? cheekDraw
  const socket = traits.socket ?? 0.016
  const snout = traits.snout || 0,
    bossing = traits.bossing || 0,
    skullBack = traits.skull || 0
  const eyeWidth = traits.eyeWidth * 1.045
  // Account for the sitter's proportions and the head scale in the rig.
  const aspect = sqrt(
    (parent.scale.y * (1 + traits.faceLength - 0.18 * traits.youth)) / (parent.scale.x * (1 + traits.faceBreadth)),
  )
  const irisRadius = 0.0146 + (eyeWidth - 0.031) * 0.19 + 0.0011 * traits.youth
  const irisX = irisRadius * aspect,
    irisY = irisRadius / aspect
  const eyeY = (d) => 0.134 + d * 0.0016 * traits.asymmetry
  // Both lids close on the same arc. Keep a little more of the fold
  // above the lashes than below them.
  const lidLine = (d, t) => eyeY(d) + traits.tilt * t - 0.0032 * gauss((t + 0.9) / 0.18)
  const closedY = (d, t) => lidLine(d, t) - 0.005 * (1 - t * t)
  const base = group(parent)
  base.name = 'Expression'
  // Store deformation weights only for features which move. One indexed
  // mesh handles the eyes, cheeks, lips, brows and beard in a single draw.
  const moving = [],
    pupils = [],
    teeth = []
  let part = 'cheek',
    top = false,
    lobe
  // Meet the surrounding skin tangentially. The roll of each lip and
  // eyelid catches light, but the perimeter shouldn't draw an outline.
  function softenEdge(bin, start, n, m, strength) {
    const norm = bin.norm,
      pos = bin.pos
    const h = 0.002
    for (let j = 0; j <= m; j++) {
      for (let i = 0; i <= n; i++) {
        const k = start + 3 * (j * (n + 1) + i)
        const x = pos[k],
          y = pos[k + 1]
        const a = surface(x - h, y) - surface(x + h, y)
        const b = surface(x, y - h) - surface(x, y + h)
        const r = 1 / Math.hypot(a, b, 2 * h)
        const w = strength * ss(sin((i * PI) / n) * 2) * (1 - ss(j / m))
        norm[k] = mix(a * r, norm[k], w)
        norm[k + 1] = mix(b * r, norm[k + 1], w)
        norm[k + 2] = mix(2 * h * r, norm[k + 2], w)
      }
    }
  }
  // How far each movement of the face carries a point of it.
  function muscles(x, y) {
    const dx = abs(x),
      q = x / mouth,
      lipY = y - line(x)
    return {
      lipY,
      corner: ss((mouth + 0.03 - dx) / 0.03) * ss((0.05 - abs(lipY)) / 0.035) * min(1.09, q * q),
      jaw: ss((0.026 - y) / 0.066),
      opening: ss((0.003 - lipY) / 0.007),
      lip: ss(1 - q * q) * ss((0.058 - abs(lipY)) / 0.037),
      purse: ss((0.049 - abs(lipY)) / 0.034) * ss((1.85 - abs(q)) / 1.12),
      cheek: gauss((dx - 0.085) / 0.036, (y - 0.093) / 0.029),
    }
  }
  function panel(n, m, fn, material = 'base', reverse = false, wrap = false) {
    const steps = panelSteps(n, m, fn, material, reverse, wrap)
    while (!steps.next().done);
  }
  function* panelSteps(n, m, fn, material = 'base', reverse = false, wrap = false, pace = Infinity) {
    const start = b.bins.get(material)?.color.length || 0
    const hues = []
    yield* sheetSteps(
      b,
      n,
      m,
      (u, v, i, j) => {
        const [x, y, z, h, c = 1, tu = u, tv = v, blinkZ = 0] = fn(u, v, i, j)
        const rgb = typeof h === 'number' ? col(h) : h
        if (material === 'base' && (part !== 'cheek' || (z > 0.04 && y < 0.21))) {
          const k = start + hues.length,
            dx = abs(x),
            q = x / mouth
          if (
            part === 'mouth' &&
            v >= 0.625 &&
            v <= 0.875 &&
            abs(q) < 0.64 &&
            !(traits.gap && u > 0.47 && u < 0.56)
          )
            teeth.push(k)
          const pupil = part === 'eye',
            fringe = part === 'lash',
            edge = part === 'rim' || fringe,
            lid = part === 'lid',
            brow = part === 'brow'
          let blink = 0,
            blinkX = 0
          if (pupil || edge || lid) {
            const d = x > 0 ? 1 : -1,
              t = 2 * u - 1
            blink = (closedY(d, t) - y) * (lid ? 1 - ss(v) : 1)
            if (fringe) blink -= 0.002 * v * sin(PI * u)
            else if (edge) blink += (v - 0.35) * (top ? 0.0038 : -0.001) * sin(PI * u)
            if (pupil) pupils.push([(k / 3) * 2, tu, tv, d, t, v, blink / irisY])
            // A broad cheek or an asymmetric face also moves the corners
            // horizontally. Meet on the same curve after that deformation.
            const closed = warp(x, y + blink, z + blinkZ)
            const rest = warp(x, y, z)
            blinkX = closed[0] - rest[0]
            blink = closed[1] - rest[1]
          }
          const near = muscles(x, y)
          const corner = part === 'whiskers' ? ss(u * 1.4) * 0.9 : near.corner
          const opening =
            part === 'mouth'
              ? 1 - v
              : part === 'upperLip'
                ? 0
                : part === 'lowerLip'
                  ? 1
                  : near.opening
          const { lipY, jaw, lip, purse } = near
          const arch = brow ? 1 : part === 'cheek' ? 0.8 * gauss((dx - eye) / 0.05, (y - 0.173) / 0.017) : 0
          const cheek = pupil || edge ? 0 : near.cheek * (lid ? v : 1)
          moving.push([
            k,
            x,
            y,
            z,
            blink,
            arch * (0.48 + 0.52 * ss((0.114 - dx) / 0.08)),
            jaw,
            corner,
            opening * lip,
            cheek,
            blinkZ,
            purse,
            blinkX,
            (1 - opening) * lip,
            part === 'mouth' ? lip : part === 'cheek' ? -lip * gauss(lipY / 0.013) : 0,
          ])
        }
        hues.push(rgb.r * c, rgb.g * c, rgb.b * c)
        // A separate strip of the UV range lets the moustache and brows
        // catch fine highlights in the same draw as the rest of the face.
        if (material === 'base' && part === 'whiskers') return [x, y, z, 1, 2 + u, v]
        if (material === 'base' && part === 'brow') return [x, y, z, 1, 3 + u * 0.95, v]
        if (material === 'base' && part === 'beard') return [x, y, z, 1, -7 + tu, tv]
        return [x, y, z, 1, tu, tv]
      },
      0xffffff,
      { material, reverse, wrap, pace },
    )
    const bin = b.bins.get(material)
    if (part === 'lid') softenEdge(bin, start, n, m, top ? 0.81 : 0.38)
    if (part === 'upperLip' || part === 'lowerLip') softenEdge(bin, start, n, m, 0.84)
    const arr = bin.color
    for (let i = 0; i < hues.length; i++) arr[start + i] = hues[i]
  }
  // Warp the complete facial surface, its expression anchors and the hairline
  // together. Above the temples the crown returns to the standard hat block.
  const width = traits.faceBreadth || 0,
    crownWidth = traits.crownWidth || 0,
    youth = traits.youth || 0
  function warp(x, y, z) {
    // A broad face goes with a somewhat broad skull, not a pear.
    const breadth = width * (1 - 0.75 * ss((y - 0.1) / 0.17)) + crownWidth * ss((y - 0.08) / 0.14)
    // The lower face grows away from the brow. The corners of the lips
    // and the eyelid seam use this same map during speech and blinks.
    const shift = (traits.asymmetry || 0) * 0.0044 * gauss((y - 0.063) / 0.069) * ss(z / 0.14)
    return [x * (1 + breadth) + shift, fittedHeight(y, traits), z]
  }
  function shape(bin) {
    const verts = bin.pos
    for (let i = 0; i < verts.length; i += 3) {
      const x = verts[i],
        y = verts[i + 1],
        z = verts[i + 2]
      const p = warp(x, y, z)
      const w = 1 + width * (1 - 0.75 * ss((y - 0.1) / 0.17)) + crownWidth * ss((y - 0.08) / 0.14)
      // The sides taper back into the hat. Include that slope in the
      // normal, as well as the local stretch above and below the mouth.
      const dw = -0.75 * width * gradient((y - 0.1) / 0.17) / 0.17 +
        crownWidth * gradient((y - 0.08) / 0.14) / 0.14
      const a = bin.norm[i] / w,
        b = (bin.norm[i + 1] - x * dw * a) * 0.002 /
          (fittedHeight(y + 0.001, traits) - fittedHeight(y - 0.001, traits)),
        c = bin.norm[i + 2]
      const l = Math.hypot(a, b, c) || 1
      bin.norm[i] = a / l
      bin.norm[i + 1] = b / l
      bin.norm[i + 2] = c / l
      verts[i] = p[0]
      verts[i + 1] = p[1]
      verts[i + 2] = p[2]
    }
  }
  const cache = new Map()
  function cross(y) {
    if (cache.has(y)) return cache.get(y)
    const cheek = traits.cheekWidth * gauss((y - cheekbone) / 0.061)
    const jaw = chin * ss((0.106 - y) / 0.167) +
      (traits.jawAngle || 0) * gauss((y + 0.012) / 0.054) +
      (traits.chinWidth || 0) * gauss((y + 0.064) / 0.04) +
      (traits.jowls || 0) * gauss((y + 0.008) / 0.042)
    const hollow = (0.015 - 0.93 * traits.fullness) * gauss((y - 0.038) / 0.041)
    const row = [
      section(skull, y, 1) * (1 + cheek + jaw - hollow),
      section(skull, y, 2) + traits.chinDepth * gauss((y + 0.047) / 0.039),
      section(skull, y, 3) * (1 + skullBack * ss((y + 0.02) / 0.12)),
    ]
    cache.set(y, row)
    return row
  }
  function line(x) {
    let q = x / mouth
    return 0.014 + traits.rest * q * q + (0.0014 + 0.0006 * traits.cupid) *
      (gauss(q / 0.21) - 0.46 * gauss((abs(q) - 0.32) / 0.22)) + skew * q
  }
  // The bridge, tip and septum form one continuous profile. Width changes
  // the cross-section alone. Turn up the tip independently of the wings.
  const tip = traits.tip
  const span = traits.tipWidth
  const lift = traits.tipLift || 0
  const noseY = 0.082 + lift - noseDrop
  // Keep the full offset at the retained tip row, even on an upturned
  // child's nose. Fade it to zero where the bridge meets the brow.
  const taper = 0.15 - max(0.091, noseY)
  const slope = min(0.91 * tip, max(0.22 * tip, bridge + traits.ridge))
  const nasal = [
    [0.042, 0, 0.013],
    [0.055, tip * 0.15, 0.014],
    [0.065 + lift * 0.26, tip * 0.56, 0.018],
    [0.074 + lift * 0.65, tip * 0.91, 0.024 * span],
    [0.082 + lift, tip, 0.026 * span],
    [0.094 + lift * 0.7, tip * 0.64 + 0.33 * slope, 0.024 * span],
    [0.116, slope, 0.024],
    [0.143, bridge * 0.46, 0.027],
    [0.172, bridge * 0.16, 0.036],
    [0.202, 0, 0.05],
  ]
  const lines = new Map()
  function nose(x, y) {
    if (y < 0.025 || y > 0.21) return 0
    let row = lines.get(y)
    if (!row) {
      const level = y + noseDrop * ss((0.15 - y) / taper)
      row = [section(nasal, level, 1), section(nasal, level, 2), level]
      lines.set(y, row)
    }
    const [depth, radius, level] = row
    const u = abs(x) / noseWidth
    const q = u / radius
    const wing = gauss((u - 0.029) / 0.013, (level - 0.074) / 0.015)
    const hollow = gauss((u - 0.021) / 0.01, (level - 0.065) / 0.006)
    return depth * exp(-q * q * (0.79 + 0.125 * q * q)) +
      (1 - 0.22 * youth) * (0.02 * nostrilWidth * wing - 0.006 * hollow) -
      0.0036 * gauss((u - 0.043) / 0.007, (level - 0.073) / 0.014)
  }
  function surface(x, y) {
    const [w, f, r] = cross(y),
      c = sqrt(sat(1 - (x / w) ** 2))
    return (f + r) / 2 + (c * (f - r)) / 2 + detail(x, y, c)
  }
  function detail(x, y, c) {
    const u = abs(x),
      g = gauss,
      D = y - line(x),
      q = x / mouth
    return (
      ss(c * 3) *
      ((0.008 + 0.62 * traits.cheek) * g((u - 0.09) / 0.055, (y - cheekbone) / 0.048) +
        // The arch turns toward the ear. Its shadow runs diagonally
        // down the cheek to the plane of the lower jaw.
        0.004 * g((u - 0.117) / 0.032, (y - 0.097 - 0.32 * (u - 0.11)) / 0.028) +
        0.011 * traits.jawPlane * g((u - 0.09) / 0.034, (y + 0.013) / 0.037) +
        traits.browDepth * g((u - eye + 0.012) / 0.049, (y - 0.166 - traits.browLevel) / 0.022) -
        socket * g((u - eye) / 0.047, (y - 0.135) / 0.025) +
        // A rounded or a flat forehead, and the mouth and teeth set forward
        // or back, which make a profile convex or straight.
        bossing * g(x / 0.075, (y - 0.218) / 0.034) +
        snout * g(x / 0.06, (y - 0.008) / 0.055) -
        (0.004 - traits.fullness * 0.84) * g((u - 0.099) / 0.036, (y - 0.047 - 0.39 * (u - 0.1)) / 0.038) +
        ageLines * 0.006 * g((u - eye) / 0.039, (y - 0.11) / 0.011) -
        (0.0025 + ageLines * 0.0055) * g((u - 0.047 + 0.43 * (y - 0.053)) / 0.01, (y - 0.038) / 0.03) +
        nose(x, y) +
        // A broad dental arch, then the philtrum and the turn under the
        // lower lip. Each lip adds its own small roll on this foundation.
        0.008 * g(x / 0.067, (y - 0.021) / 0.041) +
        0.0016 * g((u - 0.011) / 0.006, (y - 0.042) / 0.016) -
        0.0017 * g(x / 0.01, (y - 0.044) / 0.015) +
        0.008 * g(x / 0.05, (y + 0.046) / 0.025) -
        0.004 * traits.cleft * g(x / 0.009, (y + 0.047) / 0.017) -
        0.005 * g(x / 0.038, (y + 0.013) / 0.014) -
        0.004 * g((u - mouth) / 0.011, D / 0.011) +
        0.0052 * traits.lipFullness * g(D / 0.015) * ss(1.2 - abs(q) ** 2))
    )
  }
  const grows = growth(trim, { mouth, line })
  function tone(x, y, c) {
    const g = gauss,
      u = abs(x),
      v = y - line(x),
      q = x / mouth
    let k = 0.98 + 0.055 * sin(y * 9 + x * 4)
    let color = skin.clone()
    // Extra colour over the plain complexion: 0 leaves the face as it was.
    const more = S.figures.skinDetail,
      soft = min(1, more)
    if (c > 0) {
      const w = ss(c * 2.5)
      const cheek = g((u - 0.092) / 0.05, (y - cheekbone + 0.007) / 0.037)
      const socket = g((u - eye) / 0.048, (y - 0.141) / 0.027)
      const wing = g((u - 0.024) / 0.018, (y - 0.075) / 0.019)
      k +=
        w *
        (0.15 * cheek -
          (0.44 - 0.06 * soft + 0.09 * traits.hood) * socket -
          0.25 * g(x / (0.036 * noseWidth), (y - 0.06 + noseDrop) / 0.007) -
          0.16 * g((u - mouth) / 0.011, (v - 0.001) / 0.009) -
          0.115 * g((u / noseWidth - 0.038) / 0.0065, (y - 0.074 + noseDrop) / 0.012) -
          0.24 * g(x / 0.036, (y + 0.006) / 0.011) -
          (0.12 - 4 * traits.fullness) * g((u - 0.098) / 0.037, (y - 0.038 - 0.43 * (u - 0.1)) / 0.032) -
          (0.41 - 0.13 * soft) * ss((y - 0.145) / 0.081) * g(x / 0.194))
      k -=
        w *
        (0.26 * ageLines * g((u - eye) / 0.037, (y - 0.11) / 0.011) +
          (0.064 + 0.28 * ageLines) * g((u - 0.048 + 0.42 * (y - 0.057)) / 0.009, (y - 0.036) / 0.032) +
          0.08 * exposure * g((u - 0.127) / 0.026, (y - 0.096) / 0.082))
      const trimmed = traits.beard === 'pointed' || traits.beard === 'moustache'
      if (traits.beard === 'clean' && traits.stubble) {
        // A day or three since the barber, darkest along the jaw and lip.
        const growth =
          ss((0.032 - y + 0.052 * (u / 0.14) ** 2) / 0.085) * ss((u + abs(v) - 0.019) / 0.04) +
          0.6 * g(x / 0.03, (y - 0.042) / 0.01)
        color.lerp(hair, min(1, growth) * traits.stubble * (0.42 + 0.08 * sin(x * 229) * sin(347 * y + id)))
      }
      if (traits.beard !== 'clean' && (!trimmed || softHair)) {
        const stubble = traits.beard === 'shadow'
        // Fade a shaved jaw up toward the cheek with a softer edge than
        // the growth underneath a full beard.
        const shadow =
          ss((0.029 - y + 0.052 * (u / 0.14) ** 2) / (stubble ? 0.079 : 0.046)) *
          ss((u + abs(v) - 0.021) / 0.04)
        const grain = stubble ? 0.34 + 0.045 * sin(x * 229) * sin(347 * y + id) : trimmed ? 0.16 : 0.47
        color.lerp(hair, grain * shadow * (bearded && !stubble ? 0.4 : 1))
      }
      if (bearded && trim.lip) {
        // The skin under a beard is dark with the roots of it, so that no
        // bare face shows between the hairs.
        const lip = (trimmed ? 0.42 : 0.8) * ss((0.045 - 0.45 * noseDrop - 0.012 * (u / mouth) - y) / 0.008) * ss((v - 0.011) / 0.005) * ss((mouth + 0.004 - u) / 0.012)
        color.lerp(roots, 0.62 * max(lip, grows(x, y, sat(u / 0.158))))
      }
      if (ageLines > 0.21) {
        k -= 0.054 * w * gauss((y - 0.208 - 0.002 * cos(x * 49)) / 0.003, x / 0.092)
        k -= 0.042 * w * gauss((y - 0.219 - 0.002 * cos(x * 38)) / 0.003, x / 0.087)
      }
      // The light-facing planes under the eyes run cooler than the
      // cheek and the soft cartilage just below the tip of the nose.
      color.lerp(temple, soft * 0.22 * w *
        g((u - eye) / 0.04, (y - 0.111 - 0.08 * (u - eye)) / 0.012))
      // Weather browns the forehead, nose and cheekbones of those who work
      // outside. Broken veins redden the nose and cheeks with age.
      const outside = g(x / 0.09, (y - 0.2) / 0.04) + g(x / 0.03, (y - 0.1) / 0.04) + cheek
      color.lerp(weathered, min(0.45, 0.22 * exposure * outside))
      const red =
        ((0.095 + 0.52 * traits.sun + 0.14 * more + 0.14 * (traits.veins || 0)) * cheek +
          0.13 * wing +
          (0.11 + 0.055 * more + 0.17 * (traits.veins || 0)) * g(x / 0.027, (y - 0.084) / 0.019) +
          0.06 * more * g(x / 0.05, (y + 0.05) / 0.022) +
          0.14 * socket) *
        w
      color.lerp(blush, red)
      color.lerp(undertone, (0.12 + 0.06 * more) * g((u - 0.056) / 0.066, (y + 0.026) / 0.05))
      // Darker skin varies more in depth than in redness: deeper round the
      // eyes and mouth and over the forehead, lighter on the cheekbones.
      const deep = 1 - fair
      color.lerp(undertone, deep * (0.14 * g((u - eye) / 0.05, (y - 0.122) / 0.022) +
        0.1 * g(x / 0.05, (v + 0.004) / 0.03) * (1 - lipW0(q)) + 0.06 * ss((y - 0.17) / 0.05)))
      k += deep * 0.06 * g((u - 0.09) / 0.03, (y - cheekbone) / 0.02)
      // Pouches under the eyes with age.
      k -= 0.12 * ageLines * g((u - eye) / 0.03, (y - 0.104) / 0.009)
      // Broad, uneven colour in the complexion.
      const blotch = sin(x * 31 + id * 0.7) * sin(y * 27 - id * 0.3) + 0.5 * sin(x * 63 - y * 41 + id)
      color.r *= 1 + 0.027 * blotch
      color.b *= 1 - 0.025 * blotch
      // A paler brow and bridge, where the skin lies close over bone.
      k +=
        0.05 * more * w * g(x / 0.07, (y - 0.2) / 0.03) + 0.04 * more * w * g(x / 0.012, (y - 0.115) / 0.03)
      const lipW = 0.84 * ss((1 - abs(q)) / 0.34) * w
      const lip =
        ss((0.0135 * traits.lipFullness + 0.003 * g((u - 0.015) / 0.01) - 0.006 * q * q - abs(v)) / 0.006) *
        lipW
      color.lerp(v > 0 ? lipUpper : lipLower, lip)
      k -= 0.53 * g(v / 0.0017) * lipW
    }
    // Ears run redder than the cheek.
    if (more) color.lerp(blush, 0.2 * more * g((u - 0.172) / 0.03, (y - 0.105) / 0.045))
    return [color, max(0.17, k) * (0.68 + 0.32 * ss((y + 0.09) / 0.073))]
  }
  // Each crease follows the local curvature, including the lid bags and
  // the crease from the wing of the nose to the corner of the mouth.
  function crease(track, strength, thickness = 0.003) {
    if (strength < 0.04) return
    panel(
      fine ? 23 : 13,
      3,
      (u, v) => {
        const [px, py, nx = 0, ny = 1] = track(u)
        const w = sin(PI * u)
        const x = px + nx * (v - 0.5) * thickness * w
        const y = py + ny * (v - 0.5) * thickness * w
        const [color, value] = tone(x, y, 1)
        const f = -0.34 * sin(PI * v) * cos(PI * (v - 0.1))
        return [x, y, surface(x, y) + 0.00114, color, value * (1 + strength * w * f)]
      },
      'base',
      false,
    )
  }
  function furrows() {
    if (ageLines < 0.11) return
    const wear = ageLines * (0.81 + 0.13 * (traits.asymmetry || 0))
    part = 'cheek'
    // Transverse forehead lines vary with the height and arch of the brows.
    for (let i = 0; i < 3; i++) {
      const width = 0.067 + 0.022 * cos(i * 2.31 + id) + 0.02 * wear
      crease(
        (u) => {
          const x = (2 * u - 1) * width,
            arch = cos(53 * x + id * 0.03 + i * 0.28)
          return [x, 0.204 + i * 0.0121 + 0.0029 * arch + 0.0013 * sin(x * 120)]
        },
        wear * (1.32 - i * 0.27),
        0.0048,
      )
    }
    for (const d of [-1, 1]) {
      crease((u) => [d * (0.014 + 0.008 * u), 0.161 + 0.047 * u, -1, 0], wear, 0.0043)
      crease(
        (u) => {
          const a = d > 0 ? u : 1 - u
          const x = d * (eye + (a - 0.5) * 0.081)
          return [x, 0.116 + 0.015 * (a - 0.48) ** 2 - 0.011 * sin(a * PI) - wear * 0.004]
        },
        wear * 0.95,
        0.0046,
      )
      // The tangent points up on either cheek, so the offset is to the left.
      crease(
        (u) => {
          const edge = 0.036 * noseWidth + (0.014 + mouth * 0.21) * Math.pow(1 - u, 0.82)
          return [d * (edge + 0.006 * sin(PI * u)), 0.001 + u * (0.061 - noseDrop), -1, 0]
        },
        wear * 0.88,
        0.006,
      )
      crease(
        (u) => [d * (mouth + 0.008 - 0.011 * u + 0.0028 * sin(PI * u)), -0.01 + 0.025 * u, -1, 0],
        wear * 0.66,
        0.0049,
      )
    }
  }
  function* head() {
    const { columns, rows: resolution } = faceGrid(fine)
    const cuts = [
      [0, -0.085], [0.065, -0.065], [0.16, -0.015], [0.25, 0.019],
      [0.375, noseY - 0.022], [0.4375, noseY - 0.010], [0.5, noseY],
      [0.58, noseY + 0.023], [0.67, 0.142], [0.75, 0.181], [0.88, 0.295],
      [0.96, 0.354], [1, 0.361],
    ]
    const rows = Array.from({ length: resolution + 1 }, (_, i) => section(cuts, i / resolution, 1))
    yield* panelSteps(
      columns,
      resolution,
      (u, v) => {
        const a = (u - 0.5) * tau,
          ang = a - 0.714 * sin(a),
          c = cos(ang)
        const y = rows[Math.round(v * resolution)],
          [w, f, r] = cross(y),
          x = sin(ang) * w
        const z = (f + r) / 2 + (c * (f - r)) / 2 + (c > 0 ? detail(x, y, c) : 0)
        const [h, k] = tone(x, y, c)
        // Broad, soft mottling in place of a different brightness at every point.
        const speck = 0.988 + 0.025 * rand(),
          mottle = 1 + 0.016 * sin(x * 83 + id) * sin(y * 71 + 1.7 * id) + 0.01 * sin(x * 37 - y * 53 + id)
        const light = k * mix(speck, mottle, min(1, S.figures.skinDetail))
        if (scalp) h.lerp(tint(hair, 0.5), 0.75 * scalp(x, y, z))
        // Keep freckles and skin grain in the head's rest frame while it
        // speaks. These coordinates are separate from the lips and eyes.
        return S.figures.skinDetail
          ? [x, y, z, h, light, x - 4, y]
          : [x, y, z, h, light]
      },
      'base',
      false,
      true,
      1300,
    )
    yield
    // Separate upper and lower lip surfaces keep a clear bow and a soft
    // highlight as the lips part. Both follow the animated mouth corners.
    for (const d of [-1, 1]) {
      const upper = d > 0
      part = upper ? 'upperLip' : 'lowerLip'
      panel(
        fine ? 30 : 16,
        fine ? 7 : 4,
        (u, v) => {
          const q = u * 2 - 1,
            x = q * mouth,
            taper = pow(max(0, 1 - q * q), 0.78)
          const bow = 0.003 * gauss((abs(q) - 0.28) / 0.22) * (1 + 0.46 * (traits.cupid || 0))
          const height = taper * traits.lipFullness * (upper ? traits.lipRatio * (0.0104 + bow) : 0.0132 - 0.003 * q * q)
          const y = line(x) + d * v * height
          // The lips are fullest a little way from where they meet, so a
          // closed mouth shows a soft line, not a ridge.
          const projection = (0.001 * (1 - v) + (upper ? 0.0026 : 0.0035) * sin(PI * v) ** 1.2) * (0.24 + 0.76 * taper) * (1 - 0.4 * youth)
          const [under, shade] = tone(x, y, 1)
          const blend = ss((v - 0.5) / 0.5)
          const color = (upper ? lipUpper : lipLower).clone().lerp(under, blend)
          const light = (upper ? 0.03 : 0.075) * taper * sin(PI * v)
          return [
            x,
            y,
            // Clear the skin under the outer edge, where the head is coarser.
            surface(x, y) + projection + 0.00042 + 0.0008 * v,
            color,
            mix(0.34 + light + 0.52 * ss(v * 2.8), shade, blend),
            // Negative U identifies the lip surface. Signed V runs from
            // the parting of the lips out to the skin on either side.
            u - 2,
            d * v,
          ]
        },
        'base',
        !upper,
      )
    }
    part = 'mouth'
    // Give a drinking vessel the same point of contact as the lower lip.
    parent.userData.lip = warp(0, line(0) - 0.004, surface(0, line(0) - 0.004) + 0.005)
    panel(
      fine ? 32 : 16,
      8,
      (u, v) => {
        const x = (u - 0.5) * mouth * 1.96,
          y = line(x) + (v - 0.5) * 0.004 * max(0.03, 1 - (x / mouth) ** 2)
        const tongue = 0.24 * gauss((v - 0.12) / 0.19, x / 0.028)
        // Sit behind the meeting edge of the lips, so a closed mouth shows
        // no dark band from the side. It shows once the lips part.
        const behind = -0.0006 + 0.0004 * (x / mouth) ** 2
        return [x, y, surface(x, y) + behind, crevice, 0.21 + tongue]
      },
      'base',
    )
    part = 'cheek'
    for (const d of [-1, 1]) {
      panel(
        fine ? 13 : 6,
        4,
        (u, v) => {
          const x = d * (0.011 + 0.020 * nostrilWidth * u) * noseWidth
          const arch = sin(PI * u)
          const y = 0.0635 - noseDrop + 0.0025 * arch + 0.0035 * u +
            (v - 0.53) * 0.0054 * pow(arch, 0.64) * (1.19 - 0.46 * u)
          const shade = crevice.clone().lerp(undertone, 0.54 * (1 - arch) + 0.39 * (1 - v))
          const edge = (1 - 0.91 * arch) * (0.73 - 0.4 * v) + 0.23 * (1 - v)
          return [x, y, surface(x, y) + 0.00175, shade.lerp(skin, edge), 0.28 + 0.48 * (1 - v) ** 2]
        },
        'base',
        d < 0,
      )
      ear(d)
      for (let j = 0; j < (fine ? traits.freckles : Math.floor(traits.freckles * 0.55)); j++) {
        let X = d * (0.04 + freckles() * 0.078),
          Y = 0.084 + freckles() * 0.039,
          R = 0.0007 + freckles() * (0.0016 + 0.0019 * ageLines)
        panel(
          5,
          1,
          (u, v) => {
            const x = X + cos(tau * u) * v * R,
              y = Y + sin(tau * u) * v * R * 0.84
            return [x, y, surface(x, y) + 0.0013, speck.clone().lerp(skin, 0.15 + 0.6 * v)]
          },
          'base',
          true,
        )
      }
      if (fine || ageLines > 0.22) {
        // The small folds follow the surface of the cheek even with a wide jaw.
        for (let i = 0; i < Math.round(ageLines * 3); i++) {
          panel(
            12,
            2,
            (u, v) => {
              const x = d * (eye + eyeWidth - 0.002 + u * 0.035),
                y =
                  0.129 +
                  0.004 * i +
                  u * (0.01 * i - 0.015) +
                  (v - 0.5) * (0.0016 + 0.0023 * ageLines) * sin(PI * u)
              return [x, y, surface(x, y) + 0.00075, skin, 0.91 - 0.32 * ageLines * sin(PI * v) * sin(PI * u)]
            },
            'base',
            d < 0,
          )
        }
        if (d === (traits.scarSide || 1) && traits.scar) {
          // An old cut across the cheek, the brow, the chin or the forehead.
          const [x0, y0, x1, y1] = [
            [0.079, 0.099, 0.108, 0.053],
            [eye + 0.004, 0.148, eye + 0.016, 0.19],
            [-0.012, -0.044, 0.017, -0.053],
            [0.022, 0.222, 0.064, 0.204],
          ][traits.scarAt || 0]
          const pale = skin.clone().lerp(col(0xf2cfc2), 0.32)
          const span = Math.hypot(x1 - x0, y1 - y0)
          const [px, py] = [(y0 - y1) / span, (x1 - x0) / span]
          panel(18, 3, (u, v) => {
            const w = (v - 0.5) * 0.004 * sin(u * PI)
            const x = d * (x0 + (x1 - x0) * u + px * w),
              y = y0 + (y1 - y0) * u + py * w
            return [x, y, surface(x, y) + 0.00097, pale, 0.72 + v * 0.4]
          }, 'base', d < 0)
        }
      }
      marks(d)
      yield
      eyes(d)
      part = 'cheek'
      yield
    }
  }
  // Smallpox scars and a mole, each a small disc laid on the skin.
  const pits = random(id ^ 0x5bd1e995)
  function dot(X, Y, R, centre, rim, lift, rest = 1) {
    panel(6, 1, (u, v) => {
      const x = X + cos(tau * u) * v * R,
        y = Y + sin(tau * u) * v * R * 0.9
      return [x, y, surface(x, y) + 0.0011 + lift * (1 - v), centre.clone().lerp(rim, v), rest]
    }, 'base', true)
  }
  function marks(d) {
    const pocks = traits.pocks || 0
    if (pocks) {
      const pit = tint(skin, 0.72).lerp(undertone, 0.3), rim = tint(skin, 1.06)
      const count = Math.round(pocks * (fine ? 30 : 9))
      for (let i = 0; i < count; i++) {
        // Most on the cheeks, some on the forehead and the nose.
        const where = pits()
        const X = where < 0.7 ? 0.045 + 0.085 * pits() : where < 0.9 ? 0.07 * pits() : 0.012 + 0.016 * pits()
        const Y = where < 0.7 ? 0.035 + 0.085 * pits() : where < 0.9 ? 0.19 + 0.04 * pits() : 0.085 + 0.03 * pits()
        dot(d * X, Y, 0.0011 + 0.0014 * pits(), pit, rim, -0.0004)
      }
    }
    const spot = traits.mole || 0
    if (spot && d === (spot % 2 ? 1 : -1)) {
      const [X, Y] = [[0, 0], [0.062, 0.028], [0.105, 0.088], [0.028, -0.042], [0.075, 0.195], [0.13, 0.135], [0.026, 0.1]][spot]
      const brown = col(0x4a2a1c).lerp(skin, 0.3)
      dot(d * X, Y, 0.0027 * (traits.moleSize || 1), brown, brown.clone().lerp(skin, 0.5), 0.0009)
    }
  }
  function ear(d) {
    const warm = skin.clone().lerp(blush, 0.28 * S.figures.skinDetail)
    // About as tall as from the brows to the base of the nose, a little
    // longer with age.
    const height = 0.0475 + 0.003 * (traits.ears || 0) + 0.7 * (traits.earSize || 0) + ageLines * 0.006
    const stud = pinna(panel, d, fine, cross, warm, height, traits.earOut ?? 0.5)
    if (d < 0) return
    lobe = stud
    if (parent.parent) {
      const [x, y, z] = warp(...lobe)
      parent.parent.userData.lobe = [x * parent.scale.x, y * parent.scale.y, z * parent.scale.z]
    }
  }
  function eyes(d) {
    const w = eyeWidth,
      mid = eyeY(d),
      height = 0.97 + 0.84 * (traits.lid - 1) + 0.028 * d * (traits.asymmetry || 0),
      p = (t) => sat(1 - t * t)
    const lid = (t) => lidLine(d, t)
    const upper = (t) => lid(t) + 0.0148 * height * pow(p(t), 0.73 + 0.34 * traits.hood) * (1 - lidPeak * t)
    const lower = (t) => lid(t) - 0.0104 * height * pow(p(t), 0.85) * (1 + (0.37 - 0.29 * traits.hood) * t)
    // The ball faces forward, but the skin rises sharply at the bridge
    // of the nose. Ease it up over that slope to keep both whites visible.
    const forward = S.figures.eyes === 'forward',
      apex = surface(d * eye, mid) + 0.016 - 0.002 * youth
    const globe = (t, y) => {
      const skinZ = surface(d * (eye + t * w), y)
      const shell = sqrt(p(t)) * (0.015 - 13 * (y - lid(t)) ** 2)
      const cornea = 0.0025 * gauss((t * w) / irisX, (y - mid) / irisY)
      if (!forward) return skinZ + shell + cornea
      const ball = apex - 0.0065 * t - 14.6 * ((t * w) ** 2 + (y - mid) ** 2)
      const depth = ball - skinZ - 0.003
      const clearance = 0.003 + 0.5 * (depth + sqrt(depth * depth + 0.000032))
      return skinZ + mix(clearance, shell, t ** 4) + cornea
    }
    const columns = fine ? 24 : 14
    // The surface, both lids and their rims share the same seam.
    const seam = Array.from({ length: columns + 1 }, (_, i) => {
      const t = (2 * i) / columns - 1
      return globe(t, closedY(d, t))
    })
    part = 'eye'
    panel(
      columns,
      fine ? 8 : 4,
      (u, v, i) => {
        const t = 2 * u - 1,
          x = d * (eye + t * w),
          y = mix(lower(t), upper(t), v)
        const dx = (d * t * w) / irisX,
          dy = (y - mid - 0.001) / irisY
        const z = globe(t, y)
        return [x, y, z + 0.0005, iris, 1, 10 + dx, dy, seam[i] - z]
      },
      'base',
      d < 0,
    )
    for (top of [true, false]) {
      part = 'lid'
      const sign = top ? 1 : -1
      const rim = top ? col(0x321913).lerp(hair, 0.17) : tint(skin, 0.68).lerp(lipLower, 0.45)
      const inner = lipUpper.clone().lerp(col(0xbe4549), 0.61)
      const edge = seam.map((_, i) => {
        const t = (2 * i) / columns - 1
        const x = d * (eye + w * t),
          y = top ? upper(t) : lower(t)
        const z = globe(t, y)
        return { t, x, y, z, rise: z - surface(x, y) }
      })
      panel(
        columns,
        fine ? 7 : 4,
        (u, v, i) => {
          const { t, rise } = edge[i]
          const x = edge[i].x + d * t * 0.009 * v,
            y = edge[i].y + sign * (top ? 0.018 : 0.019) * v
          const arc = foldHeight + 0.11 * t
          const pad = top
            ? 0.0037 * sin(2 * PI * v) + traits.hood * 0.009 * gauss((v - arc - 0.21) / 0.24)
            : 0.0031 * sin(PI * v) - 0.0016 * gauss((v - 0.79) / 0.14)
          const z = surface(x, y) + rise * (1 - ss(v)) + pad * p(t) * (1 - v)
          let [h, k] = tone(x, y, 1)
          const f = sin(PI * u)
          k -= (top ? 0.33 : 0.052 + 0.095 * ageLines) * gauss((v - (top ? arc : 0.72)) / 0.15) * f
          h.lerp(undertone, 0.22 * f * (1 - v))
          h.lerp(inner, 0.37 * gauss((t + 0.91) / 0.19, v / 0.24))
          const blinkZ = (seam[i] - edge[i].z) * (1 - ss(v))
          return [x, y, z + 0.00033 - 0.002 * v ** 3, h, k + 0.08 * f * sin(v * PI * 2), u, v, blinkZ]
        },
        'base',
        d * sign < 0,
      )
      part = 'rim'
      panel(
        columns,
        1,
        (u, v, i) => {
          const { t, x, y, z } = edge[i]
          const offset = (v - 0.35) * sign * (top ? 0.0034 + 0.0015 * t : 0.0014) * pow(p(t), 0.43)
          const color = inner.clone().lerp(rim, ss((t + 0.89) / 0.39))
          return [x, y + offset, z + (top ? 0.0018 : 0.001), color, 1, u, v, seam[i] - z]
        },
        'base',
        sign * d < 0,
      )
      if (top && fine) {
        // The fringe curls away from the upper rim. Taper both ends and
        // keep its roots on the lid even when a blink closes the eye.
        part = 'lash'
        panel(
          columns * 2,
          2,
          (u, v, i) => {
            const t = 2 * u - 1
            const fan = ss((t + 0.76) / 0.78) * ss((1 - t) / 0.23)
            const length = fan * (i % 2 ? 0.0026 : 0.0066 + 0.0018 * sin(i * 11 + id))
            const span = length * v
            const x = d * (eye + t * w + (0.28 + 0.65 * t) * span)
            const y = upper(t)
            const z = globe(t, y)
            const lift = fan * 0.001 + span * (v * 0.63 - 0.38 + 0.19 * t)
            return [x, y + lift, z + 0.0016 + span, rim, 0.76 + 0.67 * v, u, v, globe(t, closedY(d, t)) - z]
          },
          'base',
          d < 0,
        )
      }
    }
    part = 'brow'
    // The brow is fullest at the bridge and bends sharply or gradually
    // into a finer tail. Keep each hair rooted on this same curve.
    const browX = (u) => eye - 0.036 + u * (0.082 + 0.21 * w)
    const browY = (u) => {
      const peak = traits.browPeak
      const t = u < peak ? 0.5 * u / peak : 0.5 + 0.5 * (u - peak) / (1 - peak)
      return 0.161 + traits.browLevel + traits.brow * sin(t * PI * 0.91) +
        traits.browTilt * (u - 0.25) - 0.005 * u ** 4 + 0.0028 * d * traits.asymmetry
    }
    panel(
      fine ? 23 : 12,
      softHair ? (fine ? 6 : 4) : fine ? 4 : 2,
      (u, v) => {
        const x = d * browX(u),
          y = browY(u) + traits.browWeight * (v - 0.5) * 0.012 * pow(sin(PI * u), 0.38) * (1.53 - 1.06 * u)
        const shade = 0.74 + v * 0.32 + 0.18 * cos(u * 38 - v * 2)
        if (!softHair) return [x, y, surface(x, y) + 0.00185 + 0.002 * sin(PI * v), browColor, shade]
        // Fade the brow into the skin at its edges and toward the temple.
        const [under, k] = tone(x, y, 1)
        // Full through the middle, soft at the upper and lower edge, and
        // thinner toward the temple.
        const thick = ss(min(v, 1 - v) / 0.31) * ss(u / 0.15) * (1 - 0.55 * ss((u - 0.6) / 0.4))
        return [
          x,
          y,
          surface(x, y) + 0.00042 + 0.0021 * sin(PI * v),
          under
            .multiplyScalar(k)
            .lerp(browColor.clone().multiplyScalar(0.8 + 0.2 * v + 0.1 * cos(u * 38 - v * 2)), 0.95 * thick),
          1,
        ]
      },
      'base',
      d < 0,
    )
    for (let i = 0; i < (fine ? (softHair ? 30 : 17) : 0); i++) {
      const u = 0.035 + rand() * 0.85,
        t = browX(u),
        y = browY(u)
      const h = (1.16 - u) * 0.0068 * traits.browWeight
      const end = y + h * 0.88 - 0.0029 * ss((u - 0.48) / 0.4)
      const first = b.bins.get('base').pos.length
      sweep(
        b,
        [
          [d * t, y - h * 0.58, surface(d * t, y - h * 0.58) + 0.002, 0.00012],
          [d * (t + 0.004), y + h * 0.15, surface(d * (t + 0.004), y + h * 0.15) + 0.004, 0.00044],
          [d * (t + 0.009), end, surface(d * (t + 0.009), end) + 0.002, 0.00012],
        ],
        hair,
        4,
      )
      const a = b.bins.get('base').pos
      for (let k = first; k < a.length; k += 3) {
        const arch = 0.48 + 0.52 * ss((0.114 - abs(a[k])) / 0.08)
        moving.push([k, a[k], a[k + 1], a[k + 2], 0, arch, 0, 0, 0, 0, 0, 0])
      }
    }
  }

  // A moustache lies against the upper lip, with the outer tips lifted
  // away from the face. The chin hair moves with the lower jaw.
  let chinStart = -1
  function beard() {
    const long = traits.beard === 'full',
      pointed = traits.beard === 'pointed'
    const lipOnly = traits.beard === 'moustache'
    if (bearded || !trim.lip) return
    const color = tint(traits.whiskers ?? hair, 0.86)
    const len = traits.beardLength || 0
    // Keep the cut and curl across changes in mesh density.
    const roll = random(id ^ 0x277a4f03)
    const sweep = traits.will ? 0.59 : roll(), thickness = 0.76 + 0.52 * roll()
    const greyTip = col(0xd8c7b7)
    const cols = fine ? 32 : 20
    part = 'whiskers'
    for (const d of [-1, 1]) {
      const curl = (lipOnly ? 0.021 + 0.025 * len : pointed ? 0.005 + 0.031 * sweep : -0.004 + len * 0.009)
        + d * 0.002 * (traits.asymmetry || 0)
      const spread = mouth + (lipOnly || pointed ? 0.01 + 0.028 * sweep : 0.016)
      panel(
        cols,
        fine ? 10 : 7,
        (u, v) => {
          // Full near the parting, then swept to a fine curved tip.
          const t = sin(u * PI) ** 0.53 * (1.47 - 1.02 * u)
          const x = d * (0.001 + spread * u + t * (0.5 - v) * 0.012)
          const y =
            0.042 -
            0.028 * u -
            0.45 * noseDrop +
            curl * u ** 4 +
            (0.002 * sin(PI * u) + (v - 0.53) * (long ? 0.035 : 0.027) * thickness * (softHair ? 0.86 : 1)) * t +
            0.0007 * sin(17 * u + d) + 0.00043 * t * sin(48 * u + 4 * v + d)
          const ripple = sin(25 * v + 3 * u + 0.8 * sin(8 * u))
          const z =
            surface(x, y) +
            0.0028 +
            (0.008 + 0.0012 * ripple) * sin(v * PI) * t +
            max(0, curl) * u ** 5 * 0.62
          const light = 0.66 + 0.22 * v + 0.26 * sin(v * PI) + (softHair ? 0.17 : 0.23) * ripple
          if (!softHair) return [x, y, z, color, light]
          // Let the roots thin into the upper lip, retaining the outline
          // along the lower edge and the upturned ends.
          const roots = max(ss((v - 0.39) / 0.61), 1 - ss(u / 0.16), 0.33 * ss((0.19 - v) / 0.19)) *
            (1 - ss((u - 0.55) / 0.32))
          const shadow = undertone.clone().lerp(skin, 0.44)
          return [x, y, z - 0.0022 * roots, color.clone().lerp(shadow, 0.72 * roots), light]
        },
        'base',
        d < 0,
      )
    }
    if (lipOnly) return
    part = 'beard'
    if (kit.collar === 'ruff') chinStart = moving.length
    const density = long ? 0.024 : pointed ? 0.015 : 0.008
    const extension = long ? 0.061 + 0.027 * len : pointed ? 0.018 + 0.011 * len : 0.011
    const tuftWidth = traits.will ? 0.054 : 0.047 * (0.38 + 0.62 * thickness)
    // Radiating sections hug the jaw at the sideburns. The bottom of a full
    // beard sits just ahead of the collar, meeting the top of the ruff.
    const tuft = (a, v) => {
      const s = sin(a),
        c = cos(a),
        side = abs(s)
      const y0 = pointed
        ? -0.018 + 0.017 * c * c + 0.0015 * sin(17 * a)
        : 0.003 + 0.004 * c + 0.088 * side ** 3 - 0.009 * sin(side * PI)
      const chinY = pointed ? -0.068 : -0.078 + 0.061 * (1 - c)
      const onFace = mix(y0, chinY, v)
      const [w, f, r] = cross(onFace)
      const front = (f + r) * 0.5 + c * (f - r) * 0.5
      const skinz = pointed ? surface(s * tuftWidth, onFace) : front + detail(s * w, onFace, c)
      const cut = pointed ? extension + 0.004 - (0.014 + 0.58 * extension) * side ** 2 : extension * (0.39 + 0.61 * c)
      const y = onFace - cut * v * v
      const mass = ss(v * 1.38)
      const root = softHair ? 0.007 * (1 - ss(v / 0.26)) : 0
      const reach = w + 0.004 - root + density * mass
      const x = pointed ? s * mix(tuftWidth, 0.006, v ** (1.7 + sweep)) + 0.004 * v * v : s * reach * (1 - 0.072 * v * v)
      // Wrap the flanks of the pointed cut back into the chin. Extruding
      // every lock straight out left daylight behind the tuft in profile.
      const curve = pointed
        ? (0.012 + 0.006 * len) * c - 0.034 * side ** 4
        : long ? 0.005 * c : -0.005
      const z = skinz + 0.003 - root + mass * density * c + v * v * curve -
        (pointed ? 0.009 * side ** 8 : 0)
      return [x, y, z]
    }
    const span = pointed ? 1.24 : 1.65
    panel(
      fine ? 64 : 40,
      fine ? 20 : 13,
      (u, v) => {
        const a = (u - 0.5) * span * 2
        const [x, y, z] = tuft(a, v)
        const fibre = (softHair ? 0.45 : 1) * (0.13 * cos(58 * a + v * 3) + 0.071 * sin(28 * a - 2 * v))
        const wiggle = 0.0017 * cos(23 * a + id * 0.03)
        const light = 0.88 + fibre + 0.095 * sin(v * PI)
        if (!softHair) return [x, y + wiggle * (1 + v * 2), z + fibre * 0.013, color, light]
        // Thin the top of the beard into the skin, so it grows from the jaw
        // and does not sit on it like a mask.
        const [under, k] = tone(x, y, 1)
        const rooted = ss(v / 0.34) * (0.7 + 0.3 * ss(v / 0.6))
        return [
          x,
          y + wiggle * (1 + v * 2),
          z + fibre * 0.013 - 0.002 * (1 - ss(v / 0.25)),
          under.multiplyScalar(k).lerp(color.clone().multiplyScalar(light), 0.25 + 0.75 * rooted),
          1,
        ]
      },
      'base',
      true,
    )
    // Turn the beard below the chin to give it a solid silhouette in profile.
    panel(
      fine ? 54 : 38,
      5,
      (u, v) => {
        const a = (u - 0.5) * span * 2
        const [x, y, z] = tuft(a, 1)
        return [
          x * (1 - 0.57 * v),
          mix(y, -0.038 + abs(sin(a)) * 0.056, v),
          mix(z, pointed ? 0.115 : 0.027, v),
          color,
          0.72 - 0.45 * v,
        ]
      },
      'base',
      true,
    )
    // Tapered locks give the beard a broken lower edge in profile.
    const count = pointed ? (fine ? 13 : 8) : long ? 25 : 20
    for (let i = 0; i < count; i++) {
      const a = span * ((2 * (i + 0.5)) / count - 1)
      const start = 0.12 + 0.48 * roll()
      const tipY = long ? 0.005 + 0.011 * roll() : pointed ? 0.003 + 0.005 * roll() : 0.002 + 0.003 * roll()
      const tone =
        roll() < grey * grey * 0.83
          ? color.clone().lerp(greyTip, grey * 0.22)
          : tint(color, 0.89 + 0.27 * roll())
      const radius = (pointed ? 0.0068 : 0.016) * (1 - (0.5 * abs(a)) / span)
      const wave = 0.042 + roll() * 0.085
      panel(
        fine ? 8 : 5,
        6,
        (s, v) => {
          const ang = a + wave * sin(v * 5 + i * 0.68) * v
          const [x, y, z] = tuft(ang, start + (1 - start) * v)
          const f = sin(PI * (0.045 + v * 0.955)) ** 0.68
          return [
            x + sin(tau * s) * radius * f + 0.004 * sin(i * 3.1 + 4 * v) * v,
            y - tipY * v * v,
            z - 0.002 + 0.35 * cos(tau * s) * radius * f + 0.003 * sin(PI * v),
            tone,
            0.78 + 0.21 * cos(tau * s),
            (i + s) / count,
            start + (1 - start) * v,
          ]
        },
        'base',
        true,
        true,
      )
    }
  }
  // The same beard as ribbons of hair, drawn into the mesh of the hair.
  // Each hair keeps to the lip that it grows on when the mouth opens.
  function ribbonBeard(bin) {
    const sidewise = (a, y) => {
      const [w, f, r] = cross(y), c = cos(a), x = sin(a) * w
      return [x, y, (f + r) / 2 + (c * (f - r)) / 2 + (c > 0 ? detail(x, y, c) : 0)]
    }
    const facing = (a, y) => {
      const h = 0.004
      const [p, q] = [sidewise(a - 0.03, y), sidewise(a + 0.03, y)]
      const [e, g] = [sidewise(a, max(-0.084, y - h)), sidewise(a, y + h)]
      const u = q.map((v, k) => v - p[k]), w = g.map((v, k) => v - e[k])
      const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]
      const l = Math.hypot(...n) || 1
      return n.map((v) => v / l)
    }
    facing.front = surface(0, -0.05)
    const made = whiskers({
      b, traits, kit, fine,
      face: { mouth, line, surface, skinAt: sidewise, facing, spread: { noseDrop, wide: cross(0.03)[0] } },
    })
    const list = []
    for (const { first, size, rows, root } of made) {
      const { opening } = muscles(root[0], root[1])
      for (let k = first; k < first + size * (rows + 1); k += 3) {
        const [x, y, z] = [bin.pos[k], bin.pos[k + 1], bin.pos[k + 2]]
        // A hair goes where its root goes, and gives only a little to the
        // face beneath the rest of it.
        const { corner, jaw, lip, purse, cheek } = muscles(root[0] + 0.25 * (x - root[0]), root[1] + 0.25 * (y - root[1]))
        list.push([k, x, y, z, 0, 0, jaw, corner, opening * lip, cheek, 0, purse, 0, (1 - opening) * lip, 0])
      }
    }
    if (!list.length) return null
    return (attribute) => {
      strandsOfBeard = { attribute, ...weigh(list, attribute.array) }
    }
  }
  let strandsOfBeard = null
  // When the chin dips, bend the free ends forward along the ruff.
  // Work in the doublet's frame, where the linen stays level.
  function clearRuff(pos, weights, rows, first) {
    const neck = parent.parent
    neck.updateMatrix()
    const m = neck.matrix.elements
    const nx = m[1] * parent.scale.x,
      ny = m[5] * parent.scale.y,
      nz = m[9] * parent.scale.z
    const gap = neck.position.y * 0.098
    const lift = 1 / max(0.25, ny + 0.55 * nz)
    for (let i = rows.length - 1; i >= 0 && rows[i] >= first; i--) {
      const k = weights[rows[i]]
      const depth = 0.012 - gap - (nx * pos[k] + ny * pos[k + 1] + nz * pos[k + 2])
      if (depth <= 0) continue
      const bend = (depth * depth * lift) / (depth + 0.012)
      pos[k + 1] += bend
      pos[k + 2] += 0.55 * bend
    }
  }
  // Each row starts with the vertex and its fitted position, followed by
  // the weights computed by panel. Keep the hot loop on contiguous data.
  function weigh(list, fitted) {
    const weights = new Float64Array(list.length * strideSize)
    const rows = new Uint32Array(list.length)
    for (let i = 0; i < list.length; i++) {
      const row = rows[i] = i * strideSize
      const k = list[i][0]
      weights.set(list[i], row)
      weights[row + 1] = fitted[k]
      weights[row + 2] = fitted[k + 1]
      weights[row + 3] = fitted[k + 2]
    }
    return { weights, rows }
  }
  // Of those rows, the ones that the pattern for the street draws.
  function rowsOf(pattern, count, { weights, rows }) {
    const used = new Uint8Array(count), indices = pattern.geometry.index.array
    for (let i = pattern.first; i < pattern.first + pattern.count; i++) used[indices[i]] = 1
    return rows.filter((row) => used[weights[row] / 3])
  }
  const strideSize = 15
  yield* head()
  yield
  furrows()
  beard()
  shape(b.bins.get('base'))
  const { weights, rows } = weigh(moving, b.bins.get('base').pos)
  moving.length = 0
  yield
  b.finish(base, { base: complexion(mats) })
  const geometry = base.children[0].geometry
  const { position, uv, color } = geometry.attributes
  let streetRows
  if (figure) {
    const pattern = streetPattern(geometry, b.panels)
    figure.patterns.push(pattern)
    b.panels.length = 0
    streetRows = rowsOf(pattern, position.count, { weights, rows })
  }
  position.setUsage(T.DynamicDrawUsage)
  uv.setUsage(T.DynamicDrawUsage)
  // The shader needs the eye's rest position as well as the moving iris
  // for the corneal reflection and the shade cast by the upper lid.
  const rest = new Float32Array(uv.count * 4)
  // On the head itself the same attribute holds pigment and weathering.
  // Keep these fixed to the undisturbed skin through speech and smiles.
  const shadow = traits.beard === 'shadow' ? 0.92 :
    traits.beard === 'clean' ? traits.stubble : traits.beard === 'pointed' || traits.beard === 'moustache' ? 0.27 : 0.72
  const grid = faceGrid(fine)
  for (let i = 0; i < (grid.columns + 1) * (grid.rows + 1); i++) {
    rest[4 * i] = (id % 97) / 97
    rest[4 * i + 1] = shadow
    rest[4 * i + 2] = ageLines
    rest[4 * i + 3] = exposure
  }
  for (const [k, u, v, , along, up] of pupils) rest.set([u, v, along, up], k * 2)
  base.children[0].geometry.setAttribute('eyeRest', new T.BufferAttribute(rest, 4))
  cache.clear()
  lines.clear()
  yield
  const hairMotion = coiffure(b, panel, cubic, parent, mats, traits, kit, fine, shape, bearded ? ribbonBeard : null)
  cache.clear()
  lines.clear()
  if (figure) {
    const { geometry } = parent.getObjectByName('Hair').children[0]
    const pattern = streetPattern(geometry, b.panels)
    figure.patterns.push(pattern)
    if (strandsOfBeard) strandsOfBeard.street = rowsOf(pattern, geometry.attributes.position.count, strandsOfBeard)
    b.panels = null
    figure.drawFace = drawFace
  }
  yield
  const wear = group(parent)
  wear.name = 'Headwear'

  if (traits.woman && traits.earrings) {
    const [x, y, z] = lobe
    for (const d of [-1, 1]) {
      b.ball(d * x, y, z, 0.011, 0.013, 0.011, 0xd9a452, null, 8)
      b.ball(d * x, y - 0.029, z, 0.014, 0.021, 0.014, kit.cut % 2 ? 0x489994 : 0xfbe1b0, null, 8)
    }
  } else if (traits.earrings && lobe) {
    // A man wore one small gold hoop, or a pearl, in one ear.
    const [x, y, z] = lobe
    const d = traits.earringSide || 1
    if (traits.id % 3) {
      const r = 0.0105
      const ring = Array.from({ length: 13 }, (_, i) => {
        const a = (i / 12) * tau
        return [d * (x + 0.002), y - r + r * cos(a), z + r * sin(a), 0.0018]
      })
      sweep(b, ring, 0xd9a452, 5, [1, 0, 0])
    } else {
      b.ball(d * x, y - 0.004, z, 0.004, 0.004, 0.004, 0xd9a452, null, 6)
      b.ball(d * x, y - 0.017, z, 0.009, 0.011, 0.009, 0xf6ead2, null, 8)
    }
  }
  if (b.bins.has('base')) shape(b.bins.get('base'))
  b.finish(wear, {
    base: mats.headwear || mats.textile || mats.base,
    cloth: mats.headwear || mats.textile || mats.base,
  })
  let wasClose = true,
    lastTeeth = 0,
    expressionWeight = 0,
    browLift = 0,
    browTilt = 0,
    narrow = 0.018,
    lastTime
  const toothColor = teeth.map((k) => color.array.slice(k, k + 3))
  // Each person keeps their own lid height, from heavy to wide awake.
  const lidSeed = sin((id || 1) * 12.9898) * 43758.5453
  const ownLid = 0.7 + 0.6 * (lidSeed - Math.floor(lidSeed))
  const ivory = S.figures.skinDetail ? [0.62, 0.56, 0.47] : [0.48, 0.34, 0.22]

  let frame, dirty
  return (t, blink, gaze, brow, speak, smile, close, emotion, pose, stride) => {
    if (!close && !wasClose) return
    wasClose = close
    const tired = emotion === 'weary' || emotion === 'grief',
      wary = emotion === 'wary',
      joy = emotion === 'warm'
    const dt = t - lastTime
    lastTime = t
    const response = dt > 0 && dt < 0.2 && !pose?.preview ? 1 - exp(-dt * 11) : 1
    // At rest the upper lid covers a little of the iris. It drops further
    // when the eyes look down and lifts when they look up.
    const up = pose?.up || 0
    const rest = (S.motion.lids * ownLid + (traits.lidRest || 0)) * (1 - max(0, up)) + 0.32 * max(0, -up)
    const squint = tired ? 0.25 : wary ? 0.13 : joy ? 0.08 : 0
    narrow += (min(0.7, max(0, rest + squint - 0.065 * brow)) - narrow) * response
    browLift += ((tired ? 0.007 : wary ? -0.009 : joy ? 0.005 : 0) - browLift) * response
    browTilt += (gaze * 0.003 + skew * (smile + brow) - browTilt) * response
    const expression = smile + (joy ? 0.19 : wary ? -0.23 : tired ? -0.34 : 0)
    expressionWeight += (expression - expressionWeight) * response
    const shut = close ? mix(narrow, 1, ss(blink / 0.91)) : 0
    const raise = close ? brow * 0.0065 + browLift : 0
    const open = close ? speak * 0.018 : 0
    const grin = close ? expressionWeight * (0.015 - 0.003 * traits.reserve) : 0
    const press = pose?.press || 0, bite = pose?.bite || 0
    const lift = 0.145 * open + 0.0016 * bite - 0.0013 * press
    const tuck = 0.0016 * press + 0.0027 * bite
    const smileFold = max(0, expressionWeight - 0.12) * 0.25
    const uneven = traits.asymmetry * 0.22
    const innerBrow = tired ? 0.005 : wary ? -0.0038 : 0
    // O and U round the lips forward. E and I draw the corners apart.
    const round = close ? (pose?.round ?? speak * (0.27 - 0.23 * smile)) : 0
    hairMotion(t, stride, pose)
    frame = { shut, raise, open, grin, press, bite, lift, tuck, smileFold, uneven, innerBrow, round,
      gaze, close, tired, up }
    dirty = true
    if (!figure?.defer) drawFace(false)
  }

  // Carry the listed corners of a mesh with the muscles of the face.
  function bendFace(pos, weights, active) {
    const { shut, raise, open, grin, press, bite, lift, tuck, smileFold, uneven, innerBrow, round, gaze } = frame
    // Move the oral lining clear of the skin only while the lips part.
    const lining = 0.0019 * ss(open / 0.007)
    for (let i = 0; i < active.length; i++) {
      const r = active[i]
      const k = weights[r], x = weights[r + 1], y = weights[r + 2], z = weights[r + 3]
      const fold = weights[r + 4], arch = weights[r + 5], jaw = weights[r + 6], corner = weights[r + 7]
      const lip = weights[r + 8], cheek = weights[r + 9], blinkZ = weights[r + 10], purse = weights[r + 11]
      const blinkX = weights[r + 12], upper = weights[r + 13], inside = weights[r + 14]
      const side = Math.sign(x)
      // The near corner of a smile rises first. The lower lid follows
      // the cheek, while a full blink still meets on the shared seam.
      const smileSide = grin * (1 + side * uneven)
      const lid = shut + (1 - shut) * (fold > 0 ? smileFold : 0.026 * side * gaze)
      const expressionBrow = arch * (raise + side * browTilt + innerBrow * arch)
      pos[k] = x * (1 - round * purse * 0.28) + smileSide * corner * side * 0.73 + blinkX * lid
      pos[k + 1] =
        y +
        fold * lid + expressionBrow +
        smileSide * (corner + 0.56 * cheek) -
        open * (0.61 * jaw + lip) + upper * lift + lip * tuck
      pos[k + 2] =
        z - open * 0.29 * jaw + round * purse * 0.008 + smileSide * (0.38 * cheek - 0.43 * corner)
        + blinkZ * lid - lip * 0.004 * bite + purse * 0.002 * press + lining * inside
    }
  }
  function drawFace(far, changed) {
    if (!dirty && !changed) return
    dirty = false
    const { shut, open, smileFold, round, gaze, close, tired, up } = frame
    const showTeeth = ss((open - 0.002) / 0.006) * (1 - 0.8 * max(0, round))
    if (showTeeth !== lastTeeth) {
      for (const [i, k] of teeth.entries()) {
        for (let j = 0; j < 3; j++) color.array[k + j] = mix(toothColor[i][j], ivory[j], showTeeth)
      }
      color.clearUpdateRanges()
      color.addUpdateRange(teeth[0], teeth.at(-1) + 3 - teeth[0])
      color.needsUpdate = true
      lastTeeth = showTeeth
    }
    bendFace(position.array, weights, far ? streetRows : rows)
    if (chinStart >= 0) clearRuff(position.array, weights, far ? streetRows : rows, chinStart * strideSize)
    position.needsUpdate = true
    if (strandsOfBeard) {
      const { attribute, weights, rows, street } = strandsOfBeard, active = far ? street : rows
      bendFace(attribute.array, weights, active)
      if (trim.chin && kit.collar === 'ruff') clearRuff(attribute.array, weights, active, 0)
      attribute.needsUpdate = true
    }
    const glance = close ? gaze * 0.72 : 0,
      down = tired ? 0.38 : 0
    // Keep both irises on a common sightline. Slide the lids over the
    // iris as they close so it stays round through a blink.
    const inward = 0.11 * look.eyesIn.value
    for (const [k, x, y, side, , , drop] of pupils) {
      uv.array[k] = x - glance + side * inward
      // The lower lid rides up on a smile. Slide it across a stationary
      // iris exactly as in the deformation above, including side glances.
      const lid = shut + (1 - shut) * (drop > 0 ? smileFold : 0.026 * side * gaze)
      uv.array[k + 1] = y + down - 0.72 * up + drop * lid
    }
    uv.clearUpdateRanges()
    uv.addUpdateRange(pupils[0][0], pupils.at(-1)[0] + 2 - pupils[0][0])
    uv.needsUpdate = true
  }
}
