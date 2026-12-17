// Adapted from the Plague Simulator V2 portrait renderer.
import { Color, DoubleSide } from 'three'
import { random, pick } from './random.js'

// Kin share a bone structure and colouring. Individual variation never consumes a
// draw from the simulation or depends on which clothes or mesh resolution we use.
export function likeness(face, variation, seed, family, style = {}) {
  const east = face < 8,
    woman = !!(face & 4),
    age = face % 4
  const id = (seed ^ Math.imul(variation + 11, 0x4156d7) ^ (face * 9847)) >>> 0
  const kin = random(family == null ? id ^ 740 : seed ^ Math.imul(family + 17, 0x5fa173))
  const self = random(id)
  const trait = () => 1.5 * kin() + 0.5 * self() - 1
  const skin = new Color(
    pick(
      kin,
      east
        ? [0xc48059, 0x9e6246, 0xce8b69, 0xb77652, 0xc0845c]
        : [0xd1916f, 0xe7ac7c, 0xc88865, 0xd29b72, 0xe3a47f],
    ),
  ).multiplyScalar(0.91 + self() * 0.17)
  const base = new Color(
    pick(
      kin,
      east
        ? [0x2d1c1b, 0x302021, 0x231b1b, 0x47291f]
        : [0x512919, 0x43251b, 0x2d1d1c, 0x803d24, 0x674429, 0x35201d],
    ),
  )
  const grey = [0, 0.016, 0.14, 0.48][age] * (0.64 + self() * 0.81)
  const hair = base.clone().lerp(new Color(0xb9aa9b), grey * 0.6)
  const iris = pick(kin, [0x68402a, 0x875836, 0x40594e, 0x563524, 0x536575, 0x795032])
  const cut = pick(
    self,
    woman
      ? ['wave', 'curl', 'braid', 'braid', 'coil', 'straight']
      : ['wave', 'curl', 'coil', 'straight', age > 1 ? 'recede' : 'wave'],
  )
  const beard = pick(
    self,
    age === 0 ? ['clean', 'clean', 'shadow'] : ['shadow', 'short', 'full', 'clean', 'short'],
  )
  return {
    id,
    skin: style.skin ?? skin.getHex(),
    hair: style.tone ?? hair.getHex(),
    iris: style.iris ?? iris,
    grey: style.tone == null ? grey : 0,
    woman,
    age,
    chin: (woman ? -0.063 : -0.005) + trait() * 0.164 + (style.jaw || 0) * 0.0024,
    eye: 0.061 + trait() * 0.006 + (style.spacing || 0) * 0.00013,
    eyeWidth: 0.034 + trait() * 0.003,
    tilt: 0.002 + trait() * 0.004,
    brow: (woman ? 0.012 : 0.009) + trait() * 0.005,
    noseWidth: 1 + trait() * 0.21 + (style.nose || 0) * 0.0036,
    bridge: 0.031 + trait() * 0.011 + (style.nose || 0) * 0.00014,
    cheek: 0.014 + trait() * 0.005,
    mouth: 0.051 + trait() * 0.006 + (style.lips || 0) * 0.0002,
    skew: (self() - 0.5) * 0.005,
    freckles: self() > 0.51 ? 18 : 4,
    scar: self() < 0.2,
    gap: age > 1 && self() < 0.33,
    hairStyle: style.hair || cut,
    beard: style.beard || (woman ? 'clean' : beard),
    tempo: 0.89 + self() * 0.22,
    reserve: self(),
    cheekWidth: trait() * 0.063,
    lipFullness: 1 + trait() * 0.21,
    sun: 0.03 + self() * 0.13,
    chinDepth: trait() * 0.011,
    lid: 1 + trait() * 0.17,
    tip: trait() * 0.008,
  }
}

// The eye lives on a curved patch cut to the lids. Shade its iris in that
// patch's local coordinates so the pupil stays sharp at every zoom level.
export function complexion(mats) {
  if (!mats.base || mats.complexion) return mats.complexion
  const m = (mats.complexion = mats.base.clone())
  m.roughness = 0.7
  m.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec2 vPortrait;\n' +
      shader.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvPortrait=uv;')
    shader.fragmentShader =
      'varying vec2 vPortrait;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
      #include <color_fragment>
      if(vPortrait.x>4.){
        vec2 p=vPortrait-vec2(10.,0.);
        float r=length(p);
        float aa=clamp(fwidth(r),.025,.35);
        float fibres=sin(atan(p.y,p.x)*31.+r*4.);
        vec3 iris=diffuseColor.rgb*(.91-.48*p.y+.14*fibres);
        iris*=1.-.74*smoothstep(.72,.97,r);
        iris=mix(vec3(.009,.005,.009),iris,smoothstep(.57-aa,.57+aa,r));
        vec3 eye=mix(iris,vec3(.67,.58,.50),smoothstep(.96-aa,.96+aa,r));
        eye*=clamp(.79-.48*p.y-.075*p.x*p.x,.24,1.);
        eye+=vec3(1.3,1.13,.96)*(1.-smoothstep(.051,.113+aa,length(p-vec2(-.28,.14))));
        eye+=vec3(.51,.35,.18)*(1.-smoothstep(.04,.14+aa,length(p-vec2(.39,-.42))));
        diffuseColor.rgb=eye;
      }`,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      float grazing=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
      outgoingLight+=diffuseColor.rgb*vec3(.14,.066,.04)*grazing;
      #include <opaque_fragment>`,
        )
  }
  return m
}

// Fine strands follow the direction of a whole lock in UV space. Filter
// them away when they are narrower than a pixel, especially in motion.
export function lockMaterial(mats, player) {
  if (!mats.base) return
  if (!player && mats.locks) return mats.locks
  const m = mats.base.clone()
  if (!player) mats.locks = m
  m.roughness = 0.63
  m.side = DoubleSide
  m.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec2 lockUV;\n' +
      shader.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nlockUV=uv;')
    shader.fragmentShader =
      'varying vec2 lockUV;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
     #include <color_fragment>
     float w=lockUV.x*6.2831853+.043*sin(5.*lockUV.y+lockUV.x*8.);
     float fade=1.-smoothstep(.03,.16,fwidth(w));
     float fibre=.18*sin(w*17.)+.12*cos(w*26.+lockUV.y*2.)+.14*cos(w*9.-.5);
     float sheen=pow(max(0.,sin(7.*lockUV.y+.42*sin(w*2.)-.7)),6.);
     diffuseColor.rgb*=1.+fade*(fibre+.23*sheen);
   `,
      )
  }
  return m
}
