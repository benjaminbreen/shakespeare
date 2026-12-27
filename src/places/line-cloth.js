// Hanging cloth in the lane and the City. The vertical texture coordinate
// is the distance down from the fixing. Keep the line and the pegs still
// while the wind travels through the folds and lifts the loose edge.
import { MeshPhongMaterial, MeshDepthMaterial, RGBADepthPacking, DoubleSide } from 'three'
import { wind, wet, breeze, stocks } from './craft.js'
import { tint } from '../players/geometry.js'
import { gustGLSL } from '../world/air.js'

const { PI, sin, cos } = Math

function looseCloth(clock) {
  const map = typeof document === 'undefined' ? null : stocks().pictures.cloth
  // A streamed row may be released while the next one is still drawing.
  if (map) map.userData.persistent = true
  const m = new MeshPhongMaterial({ map, side: DoubleSide, vertexColors: true, shininess: 4 })
  // The depth pass must follow the same folds, including during a gust.
  const depth = m.windShadow = new MeshDepthMaterial({ depthPacking: RGBADepthPacking })
  m.addEventListener('dispose', () => depth.dispose())
  m.onBeforeCompile = depth.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { airTime: clock, breeze, wet })
    s.vertexShader = gustGLSL + 'uniform float airTime,wet;\n' + s.vertexShader
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 worldPin = (modelMatrix * vec4(position,1.)).xyz;
        float depth = max(0.,uv.y);
        float wave = dot(worldPin.xz,downwind);
        float gust = streetGust(airTime-.15*depth,worldPin.xz);
        float strength = (.079+.56*gust)*(1.-.42*wet);
        float phase = 3.16*airTime - wave*2.71 - depth*3.8 + .69*gust;
        float ripple = sin(phase)+.43*sin(phase*1.77+depth*3.-worldPin.y);
        float arc = strength * (.77+ripple*.52);
        vec3 motion = vec3(downwind.x*arc, .49*arc*arc, downwind.y*arc);
        motion.xz += strength*.18*vec2(sin(phase*2.4),cos(phase*1.5));
        transformed += (motion * mat3(modelMatrix)) * depth;
        #ifdef USE_COLOR
          vColor.rgb *= 1.-.12*wet+.11*strength*ripple*depth;
        #endif
      `)
  }
  return m
}

// All quarters share the same shader. Bankside can also run on its own
// clock in the street study in the lab.
export function fabric(b, points, color, left, right, low, high, shade, clock = wind) {
  if (!b.accents.bunting) b.material('bunting', looseCloth(clock))
  b.face(...points, color, 'bunting', [1, 1], shade)
  const uv = b.bins.get('bunting').uv
  const at = uv.length - 8
  uv[at] = uv[at + 6] = left
  uv[at + 2] = uv[at + 4] = right
  uv[at + 1] = uv[at + 3] = low
  uv[at + 5] = uv[at + 7] = high
}

// Each piece has either two square corners or a shirt's shoulders,
// sleeves and loose tail. Its sag follows the cord between the posts.
export function linen(b, curve, start, span, height, color, trim, shirt, clock) {
  const a = curve(start), c = curve(start + span)
  const dx = c[0] - a[0], dz = c[2] - a[2]
  const width = Math.hypot(dx, dz)
  const phase = a[0] * 5.39 + a[2] * 0.12
  const p = (u, t) => {
    const [x, y, z] = curve(start + u * span)
    const wave = cos(u * 19 + phase + t * 1.6)
    const gather = (0.5 - u) * (shirt ? 0.114 : 0.13) * sin(PI * t)
    const fold = t * (0.046 * wave + 0.093 * t) + 0.013 * wave
    const edge = 0.031 * (0.6 + t) * sin(u * PI) + 0.019 * t * sin(phase + u * 8)
    return [x + dx * gather - dz * fold / width, y - t * height - edge, z + dz * gather + dx * fold / width]
  }
  const levels = [0, 0.043, 0.167, 0.29, 0.327, 0.51, 0.653, 0.69, 0.86, 0.912, 0.948, 1]
  const cols = 12
  for (let i = 0; i < cols; i++) {
    const l = i / cols, r = (i + 1) / cols
    const side = i < 2 || i >= cols - 2
    for (let k = 0; k < levels.length - 1; k++) {
      // Fold the sleeves down either side of the body. A narrow slit
      // opens below each arm, and the neck is edged with a woven band.
      const gap = i === 2 || i === cols - 3
      if (shirt && ((side && k >= 7) || (gap && k >= 3) || (k === 0 && i >= 5 && i < 7))) continue
      const top = levels[k], bottom = levels[k + 1]
      const cuff = shirt && k === 6 && side
      const stripe = cuff || k === 9 || (!shirt && k === 0) || (shirt && k === 1 && i >= 5 && i < 7)
      const dye = stripe ? trim : color
      const shade = (j) => 0.87 + 0.13 * cos(j * 19 + phase + top * 1.6)
      fabric(b, [p(l, bottom), p(r, bottom), p(r, top), p(l, top)], dye, l * width, r * width,
        height * bottom, height * top, [shade(l) * 0.93, shade(r) * 0.93, shade(r), shade(l)], clock)
    }
  }
  for (const t of shirt ? [0.21, 0.79] : [0.065, 0.935]) {
    const [x, y, z] = curve(start + span * t)
    b.box(x, y - 0.013, z, 0.039, 0.139, 0.054, 0x82522d, [0.15, -Math.atan2(dz, dx), t * 0.36 - 0.18], 'wood')
    b.box(x, y + 0.019, z, 0.044, 0.022, 0.061, tint(0xb79458, 0.79), null, 'wood')
  }
}
