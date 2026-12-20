// Adapted from the Plague Simulator V2 portrait renderer.
import { Color, DoubleSide } from 'three'
import { random, pick } from './random.js'
import { addLook, lookUniforms } from './surface.js'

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

// The size of the head at an age, as a fraction of a grown head, in the
// same units as the figure: about 0.9 at four, 0.95 at ten, full at
// eighteen. The cranium is close to grown in early childhood; the face is
// what stays small, and makeTraits already draws it small from `age`, so
// this scales the whole head evenly. A body scaled by `s` for its age
// should multiply the head's own scale by headScale(age) / s, so the head
// keeps this size while the body around it is smaller.
export function headScale(age) {
  const youth = Math.min(1, Math.max(0, (18 - (Number(age) || 30)) / 14))
  return 1 - 0.1 * youth ** 1.3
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
  const width = control('faceWidth'),
    jaw = control('jaw')
  const nose = control('nose'),
    arch = control('bridge')
  const cheek = control('cheeks'),
    brow = control('brow')
  const lips = control('mouth'),
    space = control('eyes')
  const exposure = (control('weather') + 1) / 2
  const wear = clamp((age - 0.31) * 1.1 + exposure * 0.37, 0, 1) * (1 - youth)
  const grey = clamp((years - 41 + 7 * jitter()) / 38, 0, 1)
  const pigment = new Color(d.hair ?? '#4b2e22')
  const warmGrey = new Color(0xd1c6b6)
  const beardPigment = pigment.clone().lerp(warmGrey, grey ** 1.45 * 0.72)
  const woman = !!d.female
  const soft = woman ? 1 : 0
  const breadth = 0.139 * width + 0.03 * jitter()
  const length = clamp(
    0.139 * control('length') - 0.065 * width + 0.042 * jitter() + 0.021 * jaw,
    -0.157,
    0.185,
  )
  // A second stream for the bone structure and the marks of a life, so
  // these draws do not shift the ones above. The same seed always gives
  // the same face.
  const bone = random(id ^ 0x3c6ef372)
  const vary = () => 2 * bone() - 1
  const chance = (p) => bone() < p
  const light = new Color(d.skin ?? '#c48059')
  const fair = clamp((light.r + light.g + light.b) / 3 / 0.75 - 0.35, 0, 1)
  const redHair = new Color(d.hair ?? '#4b2e22')
  const ginger = clamp((redHair.r - redHair.b) * 3 - 0.6, 0, 1)
  const job = String(d.job || '')
  const water = /water|wherry|sail|mariner|boat|barge|ferry|seam(a|e)n/i.test(job)
  const outdoor = water || /porter|carrier|carter|labour|drover|seller|hawker|stair|dock|builder|smith/i.test(job)
  const gallant = !woman && years < 36 && ['velvet', 'doublet'].includes(d.outfit)
  const shape = {
    // The cranium behind the ears, and the forehead above the brows.
    skull: 0.045 * vary() + 0.015 * width,
    bossing: 0.009 * vary() + 0.003 * soft,
    // The lower face set forward or back gives a convex or a flat profile.
    snout: 0.016 * vary() - 0.003 * control('chin'),
    jawAngle: (0.08 * jaw + 0.1 * vary()) * (1 - 0.45 * soft),
    chinWidth: 0.09 * vary() + 0.03 * jaw,
    chinHeight: 0.008 * control('chin') + 0.01 * vary(),
    noseSize: 1 + 0.2 * vary() + 0.06 * nose,
    tipWidth: 1 + 0.22 * vary(),
    cheekbone: 0.093 + 0.009 * vary() + 0.004 * cheek,
    socket: 0.016 + 0.004 * vary() + 0.002 * brow + 0.002 * age,
    nostrils: 0.91 + 0.18 * bone() + 0.12 * nose,
    tipLift: 0.005 * vary(),
    earSize: 0.007 * vary(),
    // Most ears lie close to the head. A few stand out.
    earOut: bone() ** 2.5,
    neck: vary(),
  }
  // Marks. Smallpox survivors, moles, freckles on fair skin, stubble and
  // a small scar. Rates are a judgement, not a measurement.
  const marks = {
    pocks: chance(0.09) ? 0.4 + 0.6 * bone() : 0,
    freckleRate: fair * (0.35 + 0.65 * ginger) + 0.15 * fair * exposure,
    mole: chance(0.3) ? Math.floor(bone() * 6) + 1 : 0,
    moleSize: 0.7 + 0.6 * bone(),
    stubble: !woman && chance(outdoor || exposure > 0.6 ? 0.5 : 0.22) ? 0.35 + 0.65 * bone() : 0,
    scarAt: Math.floor(bone() * 4),
    scarred: chance(woman ? 0.03 : outdoor ? 0.14 : 0.08),
    gapYoung: chance(0.12),
    // Earrings were worn by some fashionable young men and by seamen.
    earring: (gallant && chance(0.28)) || (water && !woman && chance(0.3)) || (woman && d.outfit === 'gown' && chance(0.2)),
    earringSide: bone() < 0.8 ? 1 : -1,
    scarSide: bone() < 0.5 ? 1 : -1,
    veins: exposure * (0.4 + 0.6 * bone()) * (age > 0.3 ? 1 : 0.5),
  }
  // The features people tell faces apart by, from a third stream: the outline
  // of the face, the size, spacing, opening and tilt of the eyes, the weight
  // and height of the brows, the nose, the mouth, the jaw and the cheeks.
  // Each varies about as much as it does in a crowd. Will keeps the face he
  // was drawn with.
  const form = random(id ^ 0x5bd1e995)
  const spread = d.kind === 'will' ? 0 : 1
  const draw = () => spread * (form() + form() + form() - 1.5) / 0.75
  const outline = { long: draw(), jaw: draw(), round: draw(), heart: draw() }
  const look = {
    eyeSize: draw(), eyeSpace: draw(), lids: draw(), tilt: draw(),
    browThick: draw(), browHigh: draw(), noseLong: draw(), noseWide: draw(),
    noseHigh: draw(), mouthWide: draw(), lips: draw(), cheeks: draw(),
    crown: draw(), chinSet: draw(), mandible: draw(),
  }
  // How a woman's face differs from a man's, and an old face from a young
  // one, beyond what the recipe sets. Will is left as he was drawn.
  const her = spread * soft,
    him = spread * (1 - soft)
  const old = spread * age
  const young = youth
  const extra = {
    faceBreadth: 0.05 * outline.round - 0.04 * outline.long + 0.02 * him - 0.02 * her,
    faceLength: 0.075 * outline.long - 0.03 * outline.round - 0.03 * her,
    chin: 0.08 * outline.jaw - 0.05 * outline.heart + 0.04 * him - 0.1 * her - 0.1 * young,
    jawAngle: 0.035 * outline.jaw - 0.03 * outline.heart + 0.02 * outline.round + 0.025 * him - 0.06 * her - 0.1 * young,
    chinWidth: 0.06 * outline.jaw - 0.07 * outline.heart + 0.04 * him - 0.07 * her - 0.06 * young,
    cheekWidth: 0.045 * outline.heart + 0.035 * outline.round + 0.05 * young,
    fullness: 0.006 * outline.round + 0.004 * look.cheeks + 0.02 * young - 0.006 * old,
    cheek: 0.004 * look.cheeks + 0.012 * young,
    eye: 0.0045 * look.eyeSpace,
    eyeWidth: 0.0036 * look.eyeSize + 0.002 * her + 0.0045 * young - 0.0015 * old,
    lid: 0.12 * look.lids + 0.06 * her + 0.06 * young - 0.1 * old,
    // How far the upper lid sits over the iris at rest.
    lidRest: Math.max(0, 0.13 - 0.11 * look.lids - 0.05 * her - 0.12 * young + 0.16 * old),
    tilt: 0.0022 * look.tilt + 0.001 * her - 0.0015 * old,
    brow: 0.0035 * look.browHigh + 0.003 * her + 0.002 * young - 0.002 * him * old,
    browWeight: 0.3 * look.browThick - 0.55 * her - 0.5 * young + 0.12 * him,
    browDepth: 0.003 * look.browThick * him + 0.004 * him - 0.007 * her - 0.007 * young,
    noseDrop: 0.006 * look.noseLong + 0.003 * him - 0.002 * her - 0.006 * young + 0.004 * old,
    noseSize: 0.1 * look.noseLong + 0.07 * look.noseHigh + 0.06 * him - 0.14 * her - 0.2 * young,
    noseWidth: 0.12 * look.noseWide + 0.05 * him - 0.06 * her - 0.04 * young,
    bridge: 0.008 * look.noseHigh + 0.003 * him - 0.003 * her - 0.014 * young,
    mouth: 0.0055 * look.mouthWide + 0.002 * him - 0.006 * young,
    snout: -0.008 * young,
    lipFullness: 0.18 * look.lips + 0.2 * her - 0.05 * young - 0.22 * old,
    bossing: 0.004 * look.crown + 0.004 * her + 0.015 * young,
    skull: 0.02 * look.crown - 0.03 * young,
    chinDepth: 0.004 * outline.jaw + 0.003 * him - 0.004 * her - 0.004 * young,
    chinSet: 0.7 * look.chinSet * (1 - young),
    crownWidth: 0.015 * look.crown + 0.02 * young,
    youth: young,
    // Upturned at the tip when young.
    tipLift: 0.004 * young,
    // How far the jaw may spread past the cheekbones: with age and weight.
    jawRoom: 0.08 * Math.max(0, control('weight')) + 0.06 * old * (1 - 0.5 * soft),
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
    faceBreadth: breadth,
    faceLength: length,
    chin: -0.014 - 0.035 * soft + 0.197 * jaw + 0.021 * jitter(),
    chinDepth: 0.025 * control('chin') + 0.02 * jaw + 0.012 * jitter() - 0.005 * wear,
    jowls: (0.045 + 0.036 * jitter()) * wear,
    eye: 0.061 + 0.011 * space + 0.0035 * jitter(),
    eyeWidth: 0.033 + 0.0055 * jitter() - 0.0015 * age,
    tilt: 0.0042 * control('tilt') + 0.001 - 0.0015 * wear + 0.0055 * jitter(),
    lid: 0.199 * control('lids') + 1.08 + 0.152 * jitter() - 0.24 * wear,
    brow: 0.012 + 0.003 * soft + 0.013 * brow + 0.003 * jitter(),
    browWeight: 1.17 - 0.17 * soft - 0.31 * brow + 0.18 * jitter(),
    browTilt: 0.0042 * jitter() + 0.006 * brow,
    browDepth: 0.009 - 0.004 * brow + 0.003 * jitter(),
    noseWidth: 1 + 0.345 * nose + 0.067 * jitter(),
    bridge: 0.029 + 0.022 * arch + 0.007 * jitter(),
    ridge: 0.009 * arch + 0.006 * jitter(),
    tip: 0.006 * nose + 0.003 * arch + 0.006 * jitter(),
    noseDrop: 0.0075 * arch + 0.0045 * age + 0.006 * jitter(),
    cheek: 0.014 + 0.018 * cheek + 0.004 * jitter(),
    cheekWidth: 0.061 * cheek + 0.018 * jitter(),
    fullness: 0.014 * cheek - 0.006 * wear,
    mouth: 0.05 + 0.007 * lips + 0.007 * jitter(),
    lipFullness: 1.055 + 0.385 * lips + 0.077 * jitter() - 0.136 * wear,
    skew: 0.0045 * jitter(),
    rest: 0.002 - 0.005 * wear + 0.0056 * jitter(),
    // Freckles come with fair skin, and most of all with red hair.
    freckles: Math.floor(marks.freckleRate * (6 + 36 * rand())),
    scar: !!d.scar || marks.scarred,
    cupid: jitter(),
    gap: (wear > 0.48 && rand() < 0.31) || (age > 0.2 && marks.gapYoung),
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
    ...shape,
    ...marks,
  }
  for (const [key, value] of Object.entries(extra)) traits[key] = (traits[key] || 0) + value
  traits.lipFullness = Math.max(0.55, traits.lipFullness)
  traits.browWeight = Math.max(0.35, traits.browWeight)
  traits.noseSize = Math.max(0.5, traits.noseSize)
  // Keep the extremes of a broad recipe and a broad draw human.
  traits.faceLength = clamp(traits.faceLength, -0.2, 0.22)
  traits.faceBreadth = clamp(traits.faceBreadth, -0.17, 0.2)
  traits.chin = clamp(traits.chin, -0.22, 0.2)
  traits.chinWidth = clamp(traits.chinWidth, -0.15, 0.15)
  // Cheekbones pinched in below a broad jaw read as a deformity.
  traits.cheekWidth = clamp(traits.cheekWidth, -0.03, 0.14)
  // A bridge below the face between the eyes reads as a crease, not a nose.
  traits.bridge = Math.max(0.012, traits.bridge)
  // A jaw angle much wider than the face above it reads as a swelling.
  traits.jawAngle = clamp(traits.jawAngle, -0.1, 0.08)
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
  m.onBeforeCompile = (shader) => {
    addLook(shader)
    shader.vertexShader =
      'attribute vec4 eyeRest;\nvarying vec2 vPortrait;\nvarying vec4 vEyeRest;\n' +
      shader.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvPortrait=uv;vEyeRest=eyeRest;')
    shader.fragmentShader =
      'varying vec2 vPortrait;\nvarying vec4 vEyeRest;\n' +
      lookUniforms +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
      #include <color_fragment>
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
        iris=mix(vec3(.006,.004,.008),iris,smoothstep(.464-aa,.464+aa,r));
        iris+=vec3(.045,.062,.09)*smoothstep(.03,.62,p.y)*(1.-smoothstep(.62,.96,r));
        vec3 white=mix(vec3(.67,.58,.50),vec3(.93,.895,.85),clamp((lookEyeWhite-.7)/.3,0.,1.3));
        // The white reddens and dims toward each corner.
        white*=mix(vec3(1.),vec3(.86,.74,.72),smoothstep(.45,1.,abs(along))*fresh);
        vec3 eye=mix(iris,white,smoothstep(.96-aa,.96+aa,r));
        float oldShade=clamp(.79-.48*p.y-.075*p.x*p.x,.24,1.);
        // The upper lid and its lashes shade the top third of the ball.
        float lidShade=(1.-.62*smoothstep(.5,.98,up))*(.86+.14*smoothstep(0.,.23,up))*(1.-.26*along*along);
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
        eye+=visible*lightTint*(1.-smoothstep(.079-aa,.142+aa,length(glint*vec2(.89,1.21))));
        eye+=visible*vec3(.15,.23,.31)*(1.-smoothstep(.081,.47,length((glint+vec2(.08,0.))*vec2(.81,1.76))));
        eye+=visible*vec3(.67,.46,.25)*(1.-smoothstep(.04-aa,.071+aa,length(glass+source*.8)));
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
          float sweep=vPortrait.x<3. ? 64.*v+3.4*sin(4.7*u+v) : 152.*u-6.*v+sin(u*25.);
          float fade=1.-smoothstep(1.2,3.3,fwidth(sweep));
          diffuseColor.rgb*=1.+fade*(.21*sin(sweep)+.11*cos(sweep*1.63));
        } else if(vPortrait.x< -3.){
          // Warm, broken colour in close views. At street distance the
          // fine grain fades well before a texel becomes a whole pixel.
          vec2 local=vec2(vPortrait.x+4.,vPortrait.y);
          float footprint=length(fwidth(local));
          vec2 p=local*vec2(338.,281.);
          float cloud=sin(p.x+sin(p.y*1.27))*cos(p.y-.76*cos(p.x*.88));
          float fleck=sin(4.55*p.x+cloud)*cos(5.76*p.y+sin(p.x));
          diffuseColor.rgb*=1.+vec3(.009,.016,.022)*cloud*(1.-smoothstep(.003,.012,footprint))
            +.026*fleck*(1.-smoothstep(.00045,.0024,footprint));
        } else if(vPortrait.x<-.5){
          float u=vPortrait.x+2., v=abs(vPortrait.y);
          moisture=(1.-smoothstep(.38,.87,v))*smoothstep(0.,.31,min(u,1.-u));
          // Fine folds follow the lip as the mouth opens. Fade at distance.
          float phase=u*158.+sin(47.*u)+v*(u-.5)*6.;
          float ridges=sin(phase)*(1.-smoothstep(.004,.021,fwidth(u)));
          float sheen=exp(-50.*(v-.36)*(v-.36))*step(vPortrait.y,0.);
          diffuseColor.rgb*=1.+.054*ridges*moisture;
          diffuseColor.rgb+=vec3(.086,.047,.039)*sheen*moisture*(1.+.42*ridges);
        }
      }`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
      #include <roughnessmap_fragment>
      // A wet eye is glossy. Skin takes a soft highlight.
      float skinRoughness=mix(mix(.86,.5,lookSkinGlow),.43,moisture);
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
        float back=smoothstep(-.15,.76,-dot(towardEye,keyLight));
        float edge=back*grazing*smoothstep(-.51,.23,dot(normal,keyLight));
        outgoingLight+=(1.-onEye)*sqrt(diffuseColor.rgb)*directionalLights[0].color*
          vec3(.21,.096,.068)*edge;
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
      outgoingLight+=${gain.toFixed(3)}*grazing*tint*(vec3(.035,.053,.096)*topEdge+directionalLights[0].color*gloss*.21);
    #endif
    #include <opaque_fragment>`,
  )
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
    addLook(shader)
    shader.vertexShader =
      'varying vec2 lockUV;\n' +
      shader.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nlockUV=uv;')
    shader.fragmentShader =
      'varying vec2 lockUV;\n' +
      lookUniforms +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
     #include <color_fragment>
     float v=lockUV.y;
     float w=lockUV.x*6.2831853+.042*sin(5.*v+lockUV.x*8.);
     float bend=.46*sin(7.*w+2.*v)+.12*sin(9.*v);
     float coarse=1.-smoothstep(.093,.39,fwidth(w));
     float fine=1.-smoothstep(.029,.105,fwidth(w));
     float fibre=coarse*(.18*sin(w*8.-bend)+.14*cos(w*4.+v-.5));
     fibre+=fine*(.21*sin(w*24.+bend)+.14*cos(w*33.+v*2.)+.10*sin(w*51.-4.*bend));
     float sheen=pow(max(0.,sin(8.*v+1.12*sin(w*2.)-.7+bend)),8.);
     diffuseColor.rgb*=1.+fibre*mix(.62,1.,min(1.,lookHairGloss))+.3*coarse*sheen*lookHairGloss;
   `,
      )
    fibres(shader, 1.12)
  }
  return m
}
