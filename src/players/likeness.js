// Adapted from the Plague Simulator V2 portrait renderer.
import { Color, CustomBlending, DoubleSide, MaxEquation, OneFactor, ZeroFactor } from 'three'
// The skin and cloth shaders read the sunlight by names this file defines.
import '../world/radiance.js'
import { features } from './features.js'
import { random, pick } from './random.js'
import { addLook, lookUniforms, clothPatterns, skinPatterns, addDamp } from './surface.js'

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

// One seed supplies small differences a sitter keeps across changes of dress,
// expression, age and lighting. The sliders edit the same underlying face.
export function makeTraits(d) {
  const id = ((d.seed || 0) ^ 0x7f8cb7d9) >>> 0
  const rand = random(id)
  const jitter = () => 2 * rand() - 1
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
  const control = (key) => clamp(Number(d[key]) || 0, -1, 1)
  const years = clamp(d.age || 30, 4, 79)
  const age = Math.max(0, (years - 18) / 61)
  // 1 at four years old, falling to 0 at eighteen.
  const youth = clamp((18 - years) / 14, 0, 1)
  const exposure = (control('weather') + 1) / 2
  const wear = clamp((age - 0.31) * 1.1 + exposure * 0.37, 0, 1) * (1 - youth)
  const grey = clamp((years - 41 + 7 * jitter()) / 38, 0, 1)
  const pigment = new Color(d.hair ?? '#4b2e22')
  const warmGrey = new Color(0xd1c6b6)
  const beardPigment = pigment.clone().lerp(warmGrey, grey ** 1.45 * 0.72)
  const woman = !!d.female
  const bone = random(id ^ 0x3c6ef372)
  const vary = () => 2 * bone() - 1
  const mark = random(id ^ 0x6e43ee6b)
  const chance = (p) => mark() < p
  const light = new Color(d.skin ?? '#c48059')
  const fair = clamp((light.r + light.g + light.b) / 3 / 0.75 - 0.35, 0, 1)
  const ginger = clamp((pigment.r - pigment.b) * 3 - 0.6, 0, 1)
  const job = String(d.job || '')
  const water = /water|wherry|sail|mariner|boat|barge|ferry|seam(a|e)n/i.test(job)
  const outdoor = water || /porter|carrier|carter|labour|drover|seller|hawker|stair|dock|builder|smith/i.test(job)
  const gallant = !woman && years < 36 && ['velvet', 'doublet'].includes(d.outfit)
  // Marks. Smallpox survivors, moles, freckles on fair skin, stubble and
  // a small scar. Rates are a judgement, not a measurement.
  const marks = {
    pocks: chance(0.09) ? 0.4 + 0.6 * mark() : 0,
    freckleRate: fair * (0.35 + 0.65 * ginger) + 0.15 * fair * exposure,
    mole: chance(0.3) ? Math.floor(mark() * 6) + 1 : 0,
    moleSize: 0.7 + 0.6 * mark(),
    stubble: !woman && chance(outdoor || exposure > 0.6 ? 0.5 : 0.22) ? 0.35 + 0.65 * mark() : 0,
    scarAt: Math.floor(mark() * 4),
    scarred: chance(woman ? 0.03 : outdoor ? 0.14 : 0.08),
    gapYoung: chance(0.12),
    scarSide: mark() < 0.5 ? 1 : -1,
    veins: exposure * (0.4 + 0.6 * mark()) * (age > 0.3 ? 1 : 0.5),
    earringSide: mark() < 0.8 ? 1 : -1,
    earring: (gallant && chance(0.28)) || (water && !woman && chance(0.3)) || (woman && d.outfit === 'gown' && chance(0.2)),
  }
  const traits = {
    id,
    will: d.kind === 'will',
    woman,
    age: 3 * age,
    weather: wear,
    exposure,
    grey,
    skin: new Color(d.skin ?? '#c48059').getHex(),
    hair: pigment
      .clone()
      .lerp(warmGrey, 0.49 * grey * grey)
      .getHex(),
    whiskers: beardPigment.getHex(),
    iris: new Color(d.iris ?? '#624431').getHex(),
    ...features(d, id, age, youth, wear),
    neck: vary(),
    earOut: bone() ** 2.5,
    earSize: 0.004 * vary(),
    // Freckles come with fair skin, and most of all with red hair.
    freckles: Math.floor(marks.freckleRate * (6 + 36 * rand())),
    scar: !!d.scar || marks.scarred,
    cupid: jitter(),
    // Losing a tooth must not reroll the hairline, ears or expression.
    gap: (wear > 0.48 && random(id ^ 0x8b26c75d)() < 0.31) || (age > 0.2 && marks.gapYoung),
    hairStyle: d.hairStyle || 'wave',
    beard: d.beard || 'clean',
    locks: jitter(),
    hairline: jitter(),
    beardLength: jitter(),
    asymmetry: jitter(),
    ears: jitter(),
    tempo: 1.06 - 0.12 * age + 0.1 * jitter(),
    reserve: rand(),
    sun: 0.21 * exposure,
    earrings: !!d.earrings || marks.earring,
    worn: clamp(Number(d.wear) || 0, 0, 1),
    ...marks,
  }
  if (youth > 0) {
    // Children have no beard, no stubble and no earrings, and their skin is
    // smooth however much they are out of doors.
    if (years < 16) traits.beard = 'clean'
    traits.stubble = years < 15 ? 0 : traits.stubble * (1 - youth)
    traits.earrings = !!d.earrings && years >= 14
    traits.veins = 0
    traits.jowls = 0
    traits.gap = false
    traits.earSize = (traits.earSize || 0) - 0.008 * youth
  }
  return traits
}

// The eye lives on a curved patch cut to the lids. Shade its iris in that
// patch's local coordinates so the pupil stays sharp at every zoom level.
export function complexion(mats) {
  if (!mats.base || mats.complexion) return mats.complexion
  const m = (mats.complexion = mats.base.clone())
  m.roughness = 0.7
  m.damp = mats.damp
  m.onBeforeCompile = function (shader) {
    addLook(shader)
    addDamp(shader, this)
    shader.vertexShader =
      'attribute vec4 eyeRest;\nvarying vec2 vPortrait;\nvarying vec4 vEyeRest;\n' +
      shader.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvPortrait=uv;vEyeRest=eyeRest;')
    shader.fragmentShader =
      'varying vec2 vPortrait;\nvarying vec4 vEyeRest;\n' +
      lookUniforms +
      clothPatterns +
      'uniform vec4 damp;\n' +
      shader.fragmentShader
        .replace('#include <common>', '#include <common>\n' + skinPatterns)
        .replace(
          '#include <color_fragment>',
          `
      #include <color_fragment>
      // Oil gathers on the brow, the nose and the chin.
      float oil=0., pores=0.;
      float onEye=step(4.,vPortrait.x);
      float moisture=0.;
      if(onEye>.5){
        vec2 p=vPortrait-vec2(10.,0.);
        // Where this point sits on the eye whatever the gaze.
        vec2 fixedAt=vEyeRest.xy-vec2(10.,0.);
        float along=vEyeRest.z, up=vEyeRest.w;
        // The new shading of the ball comes in as the whites brighten.
        float fresh=clamp((lookEyeWhite-.7)/.12,0.,1.);
        float r=length(p);
        float aa=clamp(.55*fwidth(r),.016,.31);
        // A darker outer ring, with sky reflected above and a warm
        // crescent of light through the lower half of the iris.
        float a=atan(p.y,p.x+.00001);
        float ray=sin(27.*a+1.6*sin(11.*a)+3.*r);
        float fibres=(ray+.63*cos(57.*a-2.*r+ray))*(1.-smoothstep(.034,.13,aa));
        float collar=exp(-96.*pow(abs(r-.596-.021*fibres),2.));
        vec3 iris=diffuseColor.rgb*(1.37-.91*p.y+.22*fibres+.36*collar);
        iris+=sqrt(diffuseColor.rgb)*vec3(.33,.26,.15)*smoothstep(.03,.68,-p.y);
        iris*=1.-.77*smoothstep(.79,.965,r);
        iris=mix(vec3(.006,.004,.008),iris,smoothstep(.498-aa,.498+aa,r));
        iris+=vec3(.045,.062,.09)*smoothstep(.03,.62,p.y)*(1.-smoothstep(.62,.96,r));
        vec3 white=mix(vec3(.67,.58,.50),vec3(.93,.895,.85),clamp((lookEyeWhite-.7)/.3,0.,1.3));
        // The white reddens and dims toward each corner.
        white*=mix(vec3(1.),vec3(.86,.74,.72),smoothstep(.45,1.,abs(along))*fresh);
        vec3 eye=mix(iris,white,smoothstep(.96-aa,.96+aa,r));
        float oldShade=clamp(.79-.48*p.y-.075*p.x*p.x,.24,1.);
        // The upper lid and its lashes shade the top third of the ball.
        float lidShade=(1.-.67*smoothstep(.32,.98,up))*(.76+.24*smoothstep(0.,.34,up))*(1.-.34*along*along);
        eye*=mix(oldShade,lidShade,fresh);
        // The cornea catches the brightest patch of sky. Both eyes share
        // its direction, and it travels less than the pupil on a glance.
        vec2 source=vec2(-.28,.18);
        vec3 lightTint=vec3(.96,1.,1.08);
        #if NUM_DIR_LIGHTS > 0
          source+=vec2(.18,.115)*directionalLights[0].direction.xy;
          lightTint+=.19*min(vec3(2.),directionalLights[0].color);
        #endif
        vec2 glass=mix(p,fixedAt,.49);
        vec2 glint=glass-source;
        float visible=lookCatchlight*(1.-smoothstep(.8,1.,up))*(1.-smoothstep(.73,.98,abs(along)));
        eye+=visible*lightTint*(1.-smoothstep(.055-aa,.123+aa,length(glint*vec2(.94,1.16))));
        eye+=visible*vec3(.15,.23,.31)*(1.-smoothstep(.081,.47,length((glint+vec2(.08,0.))*vec2(.81,1.76))));
        eye+=visible*vec3(.34,.24,.15)*(1.-smoothstep(.04-aa,.071+aa,length(glass+source*.8)));
        // The wet inner corner sits against the nose as the iris moves.
        // Let its lower edge run out into a fine pink waterline.
        float edge=along+.31*(up-.28)*(up-.28);
        float duct=1.-smoothstep(-.85,-.72,edge);
        vec2 pad=vec2((along+.864)*8.,(up-.38)*2.4);
        vec3 flesh=mix(vec3(.29,.057,.044),vec3(.72,.21,.16),exp(-dot(pad,pad)));
        flesh+=vec3(.28,.22,.15)*(1.-smoothstep(.04,.34,length(pad-vec2(.26,.15))));
        float rim=(1.-smoothstep(.0,.09,up))*(.28+.28*(1.-smoothstep(-.72,.06,along)));
        eye=mix(eye,vec3(.79,.32,.265),rim);
        diffuseColor.rgb=mix(eye,flesh*(.98-.33*smoothstep(.52,1.,up)),duct);
      } else {
        diffuseColor.rgb=skinTone(diffuseColor.rgb);
        if(vPortrait.x>=2.){
          // The stroke changes direction between upper lip and temple.
          float u=fract(vPortrait.x),v=vPortrait.y;
          float sweep=vPortrait.x<3. ? 94.*v+6.*sin(4.7*u+v)+1.3*sin(21.*u-3.*v) : 152.*u-6.*v+sin(u*25.);
          float fade=1.-smoothstep(1.2,3.3,fwidth(sweep));
          diffuseColor.rgb*=1.+fade*(.21*sin(sweep)+.11*cos(sweep*1.63));
        } else if(vPortrait.x< -5.){
          float u=vPortrait.x+7., v=vPortrait.y;
          float comb=565.*u+3.6*sin(31.*u+4.*v)+1.8*cos(82.*u-6.*v);
          float fade=1.-smoothstep(.9,3.4,fwidth(comb));
          float fibre=.13*cos(comb)+.09*sin(comb*1.57+2.*v);
          diffuseColor.rgb*=1.+fade*fibre*smoothstep(.02,.28,v);
        } else if(vPortrait.x< -3.){
          // Warm, broken colour in close views. At street distance the
          // fine grain fades well before a texel becomes a whole pixel.
          vec2 face=vec2(vPortrait.x+4.,vPortrait.y);
          vec2 local=face+vec2(3.7,1.57)*vEyeRest.x;
          float footprint=length(fwidth(local));
          vec2 p=local*vec2(183.,157.);
          float cloud=sin(p.x+1.7*sin(p.y*.63))*cos(p.y-.87*cos(p.x*1.37));
          vec3 cell=fract(floor(local*960.).xyx*vec3(.1031,.1030,.0973));
          cell+=dot(cell,cell.yzx+33.33);
          float fleck=fract((cell.x+cell.y)*cell.z)-.5;
          float detail=1.-smoothstep(.003,.012,footprint);
          float weather=vEyeRest.z, exposure=vEyeRest.w;
          float wash=clothNoise(local*vec2(51.,46.))-.5;
          diffuseColor.rgb*=1.+detail*(vec3(.017,.028,.032)*cloud+
            vec3(-.048,.036,.065)*wash*(.65+weather+exposure))
            +.036*fleck*(1.-smoothstep(.0004,.0016,footprint));
          float near=1.-smoothstep(.0012,.0034,footprint);
          float grain=clothNoise(local*vec2(410.,330.))+.6*clothNoise(local*vec2(930.,760.)+9.);
          pores=near*(.00011+.00006*weather)*(grain-.8);
          // A broken beard shadow with individual short hairs visible
          // only at speaking distance. Keep the lips and ear clear.
          float side=abs(face.x), jaw=1.-smoothstep(-.052,.036,face.y-3.4*side*side);
          float growth=jaw*smoothstep(.036,.073,side+abs(face.y-.013))*(1.-smoothstep(.132,.16,side));
          float stubble=vEyeRest.y*growth;
          if(stubble>.005){
            float beard=clothNoise((local+vec2(.25*face.y*sign(face.x),0.))*vec2(705.,380.));
            float hairs=smoothstep(.69,.93,beard)*near;
            diffuseColor.rgb*=1.-stubble*(vec3(.23,.17,.105)*(.6+.4*wash)+.44*hairs);
            pores+=.00014*hairs*stubble;
          }
          float tZone=max(1.-smoothstep(.021,.048,side),smoothstep(.15,.198,face.y));
          oil=(.52+.31*tZone+.37*wash)*(1.-.35*near*smoothstep(.75,1.25,grain));
          if(damp.x>.001){
            // Water on the face: a film, and beads and runs that go on down
            // it while his hair still streams.
            float film=smoothstep(.45,1.,damp.x);
            float bead=smoothstep(.72,.9,clothNoise(vec2(local.x*150.,local.y*58.+damp.w*1.1)));
            bead*=film*(.35+.65*damp.z);
            diffuseColor.rgb*=1.-.07*film;
            pores=pores*(1.-.6*film)+.0006*bead;
            oil+=1.1*film+2.4*bead;
            moisture=max(moisture,max(.6*film,bead));
          }
        } else if(vPortrait.x<-.5){
          float u=vPortrait.x+2., v=abs(vPortrait.y);
          moisture=(1.-smoothstep(.38,.87,v))*smoothstep(0.,.31,min(u,1.-u));
          // Fine folds follow the lip as the mouth opens. Fade at distance.
          float phase=u*158.+sin(47.*u)+v*(u-.5)*6.;
          float ridges=sin(phase)*(1.-smoothstep(.004,.021,fwidth(u)));
          float sheen=exp(-50.*(v-.36)*(v-.36))*step(vPortrait.y,0.);
          diffuseColor.rgb*=1.+.054*ridges*moisture;
          diffuseColor.rgb+=vec3(.052,.032,.021)*sheen*moisture*(1.+.42*ridges);
        }
      }`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
      #include <normal_fragment_maps>
      normal=clothBump(-vViewPosition,normal,pores,faceDirection);`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
      #include <roughnessmap_fragment>
      // A wet eye is glossy. Skin takes a soft highlight.
      float skinRoughness=mix(mix(.87,.62-.096*oil,lookSkinGlow),.45,moisture);
      roughnessFactor=mix(skinRoughness,mix(.7,.28,clamp((lookEyeWhite-.7)/.12,0.,1.)),onEye);`,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      vec3 towardEye=normalize(vViewPosition);
      float grazing=pow(1.-clamp(dot(normal,towardEye),0.,1.),3.);
      // Bounce some of the ambient light into the shadow side of the face.
      outgoingLight+=(1.-onEye)*(
        diffuseColor.rgb*vec3(.14,.066,.04)*grazing+
        reflectedLight.indirectDiffuse*vec3(.19,.115,.084)*(1.+grazing));
      #if NUM_DIR_LIGHTS > 0
        // Let the sun warm the edges of the ears and jaw from behind.
        vec3 keyLight=directionalLights[0].direction;
        vec3 openSun=directionalLights[0].color*airSunny(airAt);
        float back=smoothstep(-.15,.76,-dot(towardEye,keyLight));
        float edge=back*grazing*smoothstep(-.51,.23,dot(normal,keyLight));
        outgoingLight+=(1.-onEye)*sqrt(diffuseColor.rgb)*openSun*vec3(.21,.096,.068)*edge;
        if(onEye<.5) outgoingLight+=skinLight(diffuseColor.rgb,normal,towardEye,keyLight,airDirect,openSun,
          reflectedLight.indirectDiffuse,lookSkinGlow*max(oil,.8*moisture));
      #endif
      #include <opaque_fragment>`,
        )
  }
  return m
}

// The pile of cloth and hairs near the silhouette catch a narrow band
// of sky and backlight. Use the scene lights so the sheen fades at night.
export function fibres(shader, gain) {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <opaque_fragment>',
    `
    #if NUM_DIR_LIGHTS > 0
      vec3 towardEye=normalize(vViewPosition);
      vec3 keyLight=directionalLights[0].direction;
      float grazing=pow(1.-clamp(dot(normal,towardEye),0.,1.),3.);
      float topEdge=smoothstep(-.32,.87,dot(normal,viewMatrix[1].xyz));
      float back=.24+.76*max(0.,-dot(towardEye,keyLight));
      float gloss=back*smoothstep(-.6,.83,dot(normal,keyLight));
      vec3 tint=mix(vec3(.18),sqrt(max(diffuseColor.rgb,vec3(0.))),.64);
      vec3 keyed=mix(directionalLights[0].color*airSunny(airAt)*.35,airDirect,.75);
      outgoingLight+=${gain.toFixed(3)}*grazing*tint*(vec3(.035,.053,.096)*topEdge+keyed*gloss*.21);
    #endif
    #include <opaque_fragment>`,
  )
}

// Each hair is told from its neighbours by its number across the ribbon it
// lies in (see strands.js). The hairs hang together by fives, and both start
// and stop at different places, so a ribbon frays at its ends. When a hair is
// narrower than a dot of the picture only its five are drawn, and farther off
// only the ribbon, and stray hairs not at all, or the head would glitter as
// it moves.
const hairs = `
     float v=lockUV.y, share=vAlong.w, thin=fwidth(lockUV.x);
     float lane=floor(lockUV.x), five=floor(lockUV.x*.2);
     float single=1.-smoothstep(.34,1.,thin), bunch=1.-smoothstep(1.6,4.6,thin);
     float round=2.*fract(lockUV.x)-1., broad=2.*fract(lockUV.x*.2)-1.;
     float h1=lockHash(lane), h2=lockHash(lane+37.3), h3=lockHash(lane+71.9);
     float g1=lockHash(five+11.7), g2=lockHash(five+53.1), g3=lockHash(five+95.9);
     if(share>.004){
       float stop=mix(.5,1.,g1), start=.17*g2;
       float few=step(mix(h3,g3,.5),mix(.12,1.,share));
       float body=1.34*few*(1.-smoothstep(stop-.3,stop,v+.14*(h1-.5)))*smoothstep(start,start+.06,v+.05*h2);
       float edge=clamp(1.4*thin,.06,.9);
       float drawn=1.-smoothstep(body-edge,body+edge,abs(round));
       float some=1.2*step(g3,mix(.1,1.,share))*(1.-smoothstep(stop-.32,stop,v))*smoothstep(start,start+.08,v);
       edge=clamp(.28*thin,.06,.9);
       float locks=1.-smoothstep(some-edge,some+edge,abs(broad));
       float sum=clamp(1.2*(1.-smoothstep(.55,.95,v))*smoothstep(.0,.2,v),0.,1.)*share*share;
       diffuseColor.a=smoothstep(.12,.88,mix(sum,mix(locks,drawn,single),bunch));
       if(diffuseColor.a<.03) discard;
     } else diffuseColor.a=1.;
     // Wet hair is nearly black and hangs in points.
     float drenched=smoothstep(.3,.95,damp.x);
     // No two hairs are quite one colour, nor any two bunches of them.
     float group=sin(lockUV.x*.41+.9*sin(3.*v+lane*.013))+.6*sin(lockUV.x*.93-2.*v);
     float grain=single*(.3*(h1-.5)+.15*(.4-round*round))+bunch*(.2*(g3-.5)+.13*(.35-broad*broad));
     float fibre=(grain+.06*group)*(1.+.9*drenched);
     diffuseColor.rgb*=max(.1,1.+fibre*mix(.62,1.,min(1.,lookHairGloss)));
     diffuseColor.rgb*=1.-.7*drenched;
`
// Hair is lit as a mass, by the shape of the head beneath it, with each hair
// a little rounded. A ribbon seen from behind faces the same way.
const lie = `
     vec3 run=normalize(vAlong.xyz+vec3(0.,1e-5,0.));
     normal=normalize(vNormal);
     vec3 over=normalize(cross(normal,run)+vec3(1e-5));
     normal=normalize(normal+over*(.42*single*round+.2*bunch*broad+.1*cos(lockUV.x*.41+.9*sin(3.*v+lane*.013))));
`
// It shines in bands across the strands. The first band is the colour of the
// light, thrown back off the outside of each hair. The second lies nearer the
// root and takes the colour of the hair, having gone through it. Every hair
// has its bands at a slightly different place, which breaks them up.
const shine = `
    #if NUM_DIR_LIGHTS > 0
    {
      vec3 eye=normalize(vViewPosition), l=directionalLights[0].direction;
      float jag=.26*single*(h2-.5)+.16*bunch*(g2-.5)+.05*group;
      vec3 a=normalize(run+normal*(.1+jag)), b=normalize(run-normal*(.2-jag));
      vec3 hs=normalize(l+eye), hu=normalize(viewMatrix[1].xyz+eye);
      float s1=dot(a,hs), s2=dot(b,hs), k2=dot(b,hu);
      float faced=smoothstep(-.2,.6,dot(normal,l));
      float some=.35+1.3*h3*single+.65*(1.-single);
      vec3 through=sqrt(max(diffuseColor.rgb,vec3(0.)));
      vec3 sunny=airDirect*faced*some*(.011*pow(max(0.,1.-s1*s1),90.)+.05*through*pow(max(0.,1.-s2*s2),14.));
      // The sky does the same, softly, in the shade.
      vec3 dome=reflectedLight.indirectDiffuse/max(vec3(.03),diffuseColor.rgb);
      vec3 cool=dome*smoothstep(-.1,.8,dot(normal,viewMatrix[1].xyz))*some*.05*through*through*pow(max(0.,1.-k2*k2),8.);
      outgoingLight+=lookHairGloss*(sunny*(1.+1.6*drenched)+cool);
    }
    #endif`

// The ribbons are cut out by how much of each dot a hair covers. The colour
// is written whole and the coverage only thins it, so the alpha of what lies
// behind must stand: the picture uses it to tell a wet street (finish.js).
export function lockMaterial(mats, player) {
  if (!mats.base) return
  if (!player && mats.locks) return mats.locks
  const m = mats.base.clone()
  if (!player) mats.locks = m
  m.roughness = 0.9
  m.side = DoubleSide
  m.alphaToCoverage = true
  m.blending = CustomBlending
  m.blendSrc = OneFactor
  m.blendDst = ZeroFactor
  m.blendSrcAlpha = m.blendDstAlpha = OneFactor
  m.blendEquationAlpha = MaxEquation
  m.damp = mats.damp
  m.onBeforeCompile = function (shader) {
    addLook(shader)
    addDamp(shader, this)
    shader.vertexShader =
      'attribute vec4 along;\nvarying vec2 lockUV;\nvarying vec4 vAlong;\n' +
      shader.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nlockUV=uv;vAlong=vec4(normalMatrix*along.xyz,along.w);')
    shader.fragmentShader =
      'varying vec2 lockUV;\nvarying vec4 vAlong;\nuniform vec4 damp;\nfloat lockHash(float n){return fract(sin(n*12.9898)*43758.5453);}\n' +
      lookUniforms +
      shader.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\n' + hairs)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + lie)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.55,drenched);')
        .replace('#include <opaque_fragment>', shine + '\n#include <opaque_fragment>')
    fibres(shader, 0.4)
  }
  return m
}
