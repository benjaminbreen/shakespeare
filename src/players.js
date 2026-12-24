// Local coordinates in metres, forward +Z. Grade each piece before binding
// it so a cuff, a wrist and the adjacent sleeve always share a moving joint.
import * as T from 'three'
// The skin and cloth shaders read the sunlight by names this file defines.
import './world/radiance.js'
import { Batch, group, tau, tint, raw } from './players/geometry.js'
import { rings, sweep, sheet } from './players/sculpt.js'
import { makeTraits, lockMaterial } from './players/likeness.js'
import { chinDepthBelowPivot, portraitSteps } from './players/portrait.js'
import { measure } from './players/measure.js'
import { Figure, streetPattern } from './players/detail.js'
import { random } from './players/random.js'
import { hideContacts } from './players/contacts.js'
import { followThrough } from './players/drape.js'
import { bindStrap, fitStrap } from './players/satchel.js'
import { gesture, mouthing } from './players/speech.js'
import {
  aimShoe, arcTime, bearing, bendLeg, hipJoint, lower, pelvis, restingHeading, restingLead, restingStance,
  heelLift, stepWidth, strideHeight, swingPitch, swingReach, toePitch,
  willCadence, willLead, willPelvis, willRun, willSupport,
} from './players/footing.js'
import { S } from './settings.js'
import { palm, fingers } from './players/hands.js'
import { kinds, addLook, addDamp, dampPatterns, jointFold, lookUniforms, clothPatterns, skinPatterns, fitWear } from './players/surface.js'

const { sin, cos, PI, abs, min, max } = Math
const lerp = (a, b, t) => a + (b - a) * t
const arcArm = a => sin(a + 0.068 * sin(2 * a - 0.67))
const sides = [-1, 1]
const quiet = { lift: 0, open: 0, nod: 0 }

// A seated guest keeps one palm on the bench-side knee and the other on
// the table. Solve in chest space so neither hand follows the swaying ribs.
const armAxis = new T.Vector3(), upper = new T.Vector3(), across = new T.Vector3()
const basis = new T.Matrix4(), orient = new T.Quaternion()
function restHand(limb, spine, hips, height, table, beat) {
  const { shoulder, elbow, wrist, d } = limb
  const a = -elbow.position.y, b = -wrist.position.y
  const y = table ? 0.865 + 0.094 * beat : 0.646
  armAxis.set(d * (table ? 0.15 : 0.135), y, table ? 0.264 - 0.023 * beat : 0.203)
    .divideScalar(height).sub(hips.position)
    .applyQuaternion(orient.copy(spine.quaternion).invert()).sub(shoulder.position)
  const reach = T.MathUtils.clamp(armAxis.length(), abs(a - b) + 0.001, a + b - 0.001)
  armAxis.normalize()
  upper.set(d * 0.43, -0.86, table ? -0.83 : -0.37)
  upper.addScaledVector(armAxis, -upper.dot(armAxis)).normalize()
  const along = (a * a - b * b + reach * reach) / (2 * reach)
  upper.multiplyScalar(Math.sqrt(max(0, a * a - along * along))).addScaledVector(armAxis, along)
  across.crossVectors(armAxis, upper).normalize()
  upper.normalize().negate()
  shoulder.quaternion.setFromRotationMatrix(basis.makeBasis(across, upper, armAxis.crossVectors(across, upper)))
  elbow.rotation.set(-Math.acos((reach * reach - a * a - b * b) / (2 * a * b)), 0, 0)
  orient.copy(spine.quaternion).multiply(shoulder.quaternion).multiply(elbow.quaternion).invert()
  wrist.rotation.set(-PI / 2, -d * (0.13 + 0.21 * beat), d * (PI / 2 - 0.51 * beat), 'YZX')
  wrist.rotateX(-beat * 0.31)
  wrist.quaternion.premultiply(orient)
}
const linen = 0xffefcc,
  brass = 0xe0aa52,
  boot = 0x3f2521,
  sole = 0x201722

const materials = { base: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86 }) }
export const dressMaterial = materials.base.clone()
dressMaterial.side = T.DoubleSide

import { headwear } from './players/caps.js'
import { top, sleeve, hose, kneeSection, skirt, petticoat } from './players/wardrobe.js'
import { held, aid, load, holds as carryHolds } from './players/carried.js'
import { posture } from './players/posture.js'
import { beneath, outerMark, cloak, gown as longGown, gownSleeve, sword } from './players/layers.js'
import { forGame } from './people.js'

// One material dresses the whole figure. Each vertex carries what it is
// made of, how deep it sits in a fold, and where it lies on the body. Each
// kind of cloth shows its own weave up close, gathers at the joints and
// soils at the hems in proportion to the wear of the outfit.
dressMaterial.onBeforeRender = (renderer, scene, camera, geometry, object) => fitWear(object)
dressMaterial.onBeforeCompile = function (s) {
  addLook(s)
  addDamp(s, this)
  s.vertexShader =
    'attribute vec2 surface;\nattribute vec4 worn;\nvarying vec2 vSurface;\nvarying vec3 fabric;\nvarying vec4 vWorn;\nvarying vec3 vRest;\nvarying vec3 vBend;\n' +
    s.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nfabric=position;vSurface=surface;vWorn=worn;vRest=normal;' + jointFold,
    )
  s.fragmentShader =
    'varying vec2 vSurface;\nvarying vec3 fabric;\nvarying vec4 vWorn;\nvarying vec3 vRest;\nvarying vec3 vBend;\n' +
    lookUniforms +
    clothPatterns +
    dampPatterns +
    s.fragmentShader
      .replace('#include <common>', '#include <common>\n' + skinPatterns)
      .replace(
        '#include <color_fragment>',
        `
   #include <color_fragment>
   float kind=floor(vSurface.x+.5);
   float isVelvet=float(kind==1.), isLinen=float(kind==2.), isLeather=float(kind==3.);
   float isMetal=float(kind==4.), isSkin=float(kind==5.), isKnit=float(kind==6.);
   float woven=1.-isLeather-isMetal-isSkin;
   float textile=1.-isMetal-isSkin;
   // Metres of cloth under one pixel.
   float footprint=length(fwidth(fabric));
   float fine=(1.-smoothstep(.18,.4,footprint*380.))*lookWeave;
   float mid=(1.-smoothstep(.18,.4,footprint*240.))*lookWeave;
   float coarse=1.-smoothstep(.18,.4,footprint*45.);
   // Threads run up and down a hanging garment. Project the weave on the
   // planes the cloth faced in its binding pose and blend at the turns.
   vec3 rest=normalize(vRest);
   vec3 share=rest*rest;
   share*=share;
   share/=share.x+share.y+share.z;
   vec2 weave=vec2(0.);
   if(textile>.5&&mid+coarse>.001){
     if(share.x>.01) weave+=share.x*clothWeave(fabric.zy,kind,fine,mid,coarse);
     if(share.z>.01) weave+=share.z*clothWeave(fabric.xy,kind,fine,mid,coarse);
     if(share.y>.01) weave+=share.y*clothWeave(fabric.xz,kind,fine,mid,coarse);
   }
   // Folds where the cloth bunches at the elbow, armpit, knee, waist and
   // cuff: broken ridges running round the limb, a few centimetres apart,
   // that light and shade like real gathers. Elsewhere long, shallow drape
   // folds keep a sleeve or a leg from reading as a smooth tube. Both fade
   // once a fold is narrower than a few pixels.
   float bunch=1.-smoothstep(.2,.45,footprint*14.);
   // The rolls slant round the limb, meet and part, and no two are the
   // same depth.
   float girth=(fabric.x+fabric.z)*7.;
   float slip=clothNoise(vec2(girth*.8,fabric.y*9.)+11.);
   vec2 across=vec2(girth*.6,fabric.y*30.+3.*slip+1.2*sin(girth*.9+fabric.y*8.));
   float roll=clothNoise(across), small=clothNoise(across*vec2(1.7,2.2)+vec2(5.,1.7*slip));
   float deep=.5+clothNoise(vec2(girth*.7,fabric.y*6.)+31.);
   float gather=vWorn.z*textile*lookCreases*bunch*deep;
   // Long, shallow folds hang down the cloth between the joints. A hat is
   // stiffened felt and has none.
   vec2 along=vec2((fabric.x-fabric.z)*24.+.6*sin(fabric.y*3.7+slip),fabric.y*1.9);
   float hang=clothNoise(along)+.4*clothNoise(along*vec2(2.1,1.6)+17.)-.7;
   float drape=hang*woven*lookCreases*bunch*(1.-.55*vWorn.z)*(1.-smoothstep(1.4,1.46,fabric.y));
   float valley=gather*(smoothstep(.5,.12,roll)+.35*smoothstep(.45,.1,small));
   float relief=.0002*weave.x+gather*(.036*roll+.011*small)+.014*drape;
   // A bent elbow or knee pushes the cloth into folds that fan out from the
   // inside of the joint, and draws it smooth over the point.
   float folded=vBend.x*woven*lookCreases*bunch;
   if(folded>.01){
     vec2 spoke=vec2(vBend.y,.066-vBend.z);
     float r=length(spoke),fan=atan(spoke.x,spoke.y);
     float kink=clothNoise(vec2(fan*3.1+girth,r*34.))-.5;
     float wave=cos(fan*10.5+2.4*kink+.6*girth)*(.7+.6*clothNoise(vec2(fan*2.3+7.,girth)));
     folded*=smoothstep(.01,.04,r)*exp(-r*r*118.);
     relief+=.0075*folded*wave;
     valley+=1.5*folded*max(0.,-wave);
   }
   diffuseColor.rgb*=(1.+.8*weave.y)*(1.-.4*min(1.3,valley))*(1.+.3*drape);
   // Grime at the hems, cuffs and knees and splashed up from the street.
   // Sun and washing pale the shoulders. All of it in proportion to wear.
   float wear=vWorn.x;
   float ground=1.-smoothstep(.04,.5,fabric.y);
   float blot=smoothstep(.25,.8,clothNoise(fabric.xz*34.+fabric.y*vec2(22.,47.)))*(.7+.3*clothNoise(fabric.xy*160.));
   float soil=wear*textile*clamp(vWorn.y+.6*ground,0.,1.)*blot;
   // A worn garment is grubby all over in broad patches, not only at the hems.
   float grime=wear*wear*textile*smoothstep(.3,.75,clothNoise(fabric.xy*7.+fabric.z*5.));
   // Dust and mud: a little lighter than dark cloth, darker than pale.
   vec3 dirt=mix(diffuseColor.rgb*.62,vec3(.27,.22,.16),.55);
   diffuseColor.rgb=mix(diffuseColor.rgb,dirt,min(1.,.85*soil+.45*grime));
   float tone=dot(diffuseColor.rgb,vec3(.3,.59,.11));
   float sun=wear*woven*(.12+.5*smoothstep(.35,.95,rest.y)*smoothstep(1.05,1.3,fabric.y));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(tone)*1.08+.015,.42*sun);
   // Worn leather goes pale where it is scuffed.
   diffuseColor.rgb*=1.+isLeather*wear*.5*smoothstep(.55,.9,clothNoise(fabric.xy*vec2(90.,40.)+fabric.z*50.));
   // Hands: redder over the knuckles, and never one flat colour.
   diffuseColor.rgb*=mix(vec3(1.),vec3(1.06,.86,.84),isSkin*vWorn.w*.7);
   diffuseColor.rgb*=1.+isSkin*.06*(clothNoise(fabric.xy*120.+fabric.z*80.)-.5)*coarse;
   diffuseColor.rgb=mix(diffuseColor.rgb,skinTone(diffuseColor.rgb),isSkin);
   // Out of the river: dark and heavy, the nap laid flat, with water still
   // running down it.
   float soaked=dampAt(fabric)*(1.-isMetal), runs=0.;
   if(soaked>.001){
     diffuseColor.rgb=dampen(diffuseColor.rgb,soaked,mix(mix(.5,.66,isLinen),mix(.6,.95,isSkin),max(isLeather,isSkin)));
     diffuseColor.rgb*=mix(vec3(1.),vec3(1.,.93,.86),soaked*isLinen);
     runs=soaked*(.12+.88*damp.z)*smoothstep(.64,.86,clothNoise(vec2((fabric.x-fabric.z)*118.,fabric.y*7.+damp.w*2.4)));
     relief=relief*(1.-.4*soaked)+.0011*runs;
   }
   diffuseColor.rgb*=1.-clamp((1.-vSurface.y)*lookCreases,0.,.85);
 `,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `
   #include <normal_fragment_maps>
   normal=clothBump(-vViewPosition,normal,relief,faceDirection);
 `,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `
   #include <roughnessmap_fragment>
   roughnessFactor=mix(roughnessFactor,.96,isVelvet);
   roughnessFactor=mix(roughnessFactor,mix(.86,.6,min(1.,lookLeather)),isLeather*(1.-.4*wear));
   roughnessFactor=mix(roughnessFactor,mix(.8,.3,min(1.,lookMetal)),isMetal);
   roughnessFactor=mix(roughnessFactor,mix(.86,.5,lookSkinGlow),isSkin);
   roughnessFactor=mix(roughnessFactor,mix(.7,.4,max(isLeather,isSkin)),soaked);
   roughnessFactor=mix(roughnessFactor,.16,runs);
 `,
      )
      .replace(
        '#include <opaque_fragment>',
        `
    #if NUM_DIR_LIGHTS > 0
      vec3 towardEye=normalize(vViewPosition);
      vec3 keyLight=directionalLights[0].direction;
      // The sun where it falls. A figure in the shade of a house has no
      // bright edge on the sunny side.
      vec3 keyed=mix(directionalLights[0].color*airSunny(airAt)*.35,airDirect,.75);
      float facing=clamp(dot(normal,towardEye),0.,1.);
      float grazing=pow(1.-facing,3.);
      float topEdge=smoothstep(-.32,.87,dot(normal,viewMatrix[1].xyz));
      float back=.24+.76*max(0.,-dot(towardEye,keyLight));
      float gloss=back*smoothstep(-.6,.83,dot(normal,keyLight));
      vec3 tint=mix(vec3(.18),sqrt(max(diffuseColor.rgb,vec3(0.))),.64);
      // The share of direct light that reaches this point, shadows included.
      float lit=clamp(dot(reflectedLight.directDiffuse,vec3(.4))/max(.03,dot(diffuseColor.rgb,vec3(.33))),0.,1.);
      // Velvet pile is dark face on and pale where it turns from the eye.
      // Where it has been crushed it catches the light at another angle.
      float pile=isVelvet*lookVelvet*(.75+3.*weave.y)*(1.-.8*soaked);
      outgoingLight*=1.-clamp(pile,0.,1.)*.3*facing*facing;
      float sheen=.86*(1.+1.7*pile-.35*isLinen-.6*isLeather-.8*isMetal-.5*isSkin)*(1.-.4*wear*woven);
      sheen*=1.-.8*soaked;
      outgoingLight+=sheen*grazing*tint*(vec3(.035,.053,.096)*topEdge+keyed*gloss*.21);
      outgoingLight+=pile*tint*keyed*pow(1.-facing,1.6)*(.05+.2*lit);
      // A plain highlight on hide, a tighter one and a share of sky on metal.
      float shine=max(0.,dot(normal,normalize(keyLight+towardEye)));
      outgoingLight+=isLeather*lookLeather*airDirect*lit*(.045*pow(shine,30.)+.02*grazing);
      float sky=smoothstep(-.3,.9,reflect(-towardEye,normal).y);
      // A film of water takes the sun and a share of the sky.
      outgoingLight+=soaked*(airDirect*lit*(.022*pow(shine,30.)+.5*runs*pow(shine,70.))+
        directionalLights[0].color*vec3(.55,.75,1.)*sky*(.002+.03*grazing+.03*runs));
      outgoingLight+=isMetal*lookMetal*(diffuseColor.rgb*(.35*sky+.25*grazing)+directionalLights[0].color*lit*diffuseColor.rgb*1.6*pow(shine,60.));
      // Warm bounce over fingers and forearms matches the light on the face.
      outgoingLight+=isSkin*(diffuseColor.rgb*vec3(.14,.066,.04)*grazing+
        reflectedLight.indirectDiffuse*vec3(.19,.115,.084)*(1.+grazing));
      if(isSkin>.5) outgoingLight+=skinLight(diffuseColor.rgb,normal,towardEye,keyLight,airDirect,
        directionalLights[0].color*airSunny(airAt),reflectedLight.indirectDiffuse,lookSkinGlow*.7);
    #endif
    #include <opaque_fragment>`,
      )
}
// An arm that carries something: the swing is damped or the arm is set
// in the pose its load needs, after the walk has posed it.
function carryArm({ d, shoulder, elbow, grasp }, hold, clearance) {
  const sx = shoulder.rotation.x,
    base = 0.103
  elbow.rotation.y = elbow.rotation.z = 0
  if (hold === 'hang') {
    shoulder.rotation.x = base + (sx - base) * 0.25 - 0.055
    if (clearance) {
      // Let the basket hang beside the hem, clear of the leg coming
      // forward. Keep the elbow soft and the hand closed on the bow.
      shoulder.rotation.y = -d * 0.055
      shoulder.rotation.z = d * clearance
    } else shoulder.rotation.z += d * 0.07
    elbow.rotation.x = -0.19
  } else if (hold === 'forward') {
    shoulder.rotation.x = -0.32 + (sx - base) * 0.2
    elbow.rotation.x = -0.85
  } else if (hold === 'front') {
    shoulder.rotation.x = -0.2 + (sx - base) * 0.1
    shoulder.rotation.z = d * 0.02
    elbow.rotation.x = -1.2
  } else if (hold === 'offer') {
    shoulder.rotation.x = -0.3 + (sx - base) * 0.15
    shoulder.rotation.y = -d * 0.24
    elbow.rotation.x = -1.15
    grasp(0.21, 0.26, 0, 0.68)
  } else if (hold === 'shoulder') {
    shoulder.rotation.x = -0.32
    shoulder.rotation.z = d * 0.3
    elbow.rotation.x = -2.2
    grasp(0.99, 0)
  } else if (hold === 'stick') {
    shoulder.rotation.x = -0.06 + (sx - base) * 0.47
    shoulder.rotation.y = -d * 0.05
    shoulder.rotation.z = d * 0.22
    elbow.rotation.x = -1.12
  } else if (hold === 'crutch') {
    shoulder.rotation.x = base + (sx - base) * 0.25
    shoulder.rotation.z = d * 0.14
    elbow.rotation.x = -0.15
  }
}
// Keep a stick, staff or oar upright whatever the arm is doing, leaning
// by `tilt` (forward positive) and `roll` (to the side).
const upright = new T.Quaternion(),
  lean = new T.Quaternion(),
  turnX = new T.Euler()
function standUp({ bone, tilt = 0, roll = 0 }, hips, spine, { d, shoulder, elbow, wrist, grasp }, hold) {
  upright.copy(hips.quaternion).multiply(spine.quaternion).multiply(shoulder.quaternion).multiply(elbow.quaternion)
  // The broad axis of the fist runs along the handle. At the hip the
  // handle runs fore and aft. In front of a cloak it runs across the body.
  const quarter = PI / 2
  let align = true
  if (hold === 'offer') turnX.set(-quarter, -d * 0.22, -d * quarter, 'YZX')
  else if (hold === 'hang') turnX.set(0, 0, 0, 'XYZ')
  else if (hold === 'front') turnX.set(-quarter, 0, d * quarter, 'YZX')
  else if (hold === 'stick' || hold === 'forward' || hold === 'shoulder') turnX.set(tilt - quarter, 0, roll, 'XYZ')
  else align = false
  if (align) wrist.quaternion.copy(upright).invert().multiply(lean.setFromEuler(turnX))
  if (hold && bone.grip) grasp.around(bone.grip)
  lean.setFromEuler(turnX.set(tilt, hold === 'front' ? quarter : 0, roll, 'XYZ'))
  bone.quaternion.copy(upright.multiply(wrist.quaternion).invert()).multiply(lean)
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
// The garter that holds the stocking up, tied below the knee on the outside
// of the leg: a gentleman's of silk ribbon in a bow, a plain man's a strip
// of worsted tape in a knot.
const tapes = [0x8a7a5a, 0x5d3b2c, 0x3d4a50, 0x7a3a2c, 0x59603f]
function garter(b, side, c, fine) {
  b.kind = fine ? kinds.velvet : kinds.linen
  const y = -0.071, h = fine ? 0.017 : 0.011
  rings(b, 20, [
    [y - h / 2, 0.0552, 0.0612, 0, -0.004],
    [y - h / 2 + 0.002, 0.0572, 0.0632, 0, -0.004],
    [y + h / 2 - 0.002, 0.0566, 0.0626, 0, -0.004],
    [y + h / 2, 0.0545, 0.0605, 0, -0.004],
  ], c)
  b.local(side * 0.0505, y, 0.0262, side * 1.05, () => {
    const dark = tint(c, 0.78)
    b.ball(0, 0, 0.004, 0.013, h * 0.95, 0.012, dark, null, 8)
    if (fine) for (const s of sides) {
      b.ball(s * 0.0175, 0.004, 0.0045, 0.03, 0.021, 0.011, c, [0.1, s * 0.25, s * 0.32], 10)
      b.ball(s * 0.0165, 0.0035, 0.0088, 0.015, 0.009, 0.005, dark, [0, 0, s * 0.32], 8)
    }
    // The two ends hang down, a little apart.
    const long = fine ? 0.056 : 0.03
    for (const s of sides) b.box(s * (0.006 + 0.13 * long), -0.004 - long / 2, 0.0035, fine ? 0.0105 : 0.007, long, 0.0022, s > 0 ? c : dark, [-0.05, 0, s * 0.24])
  })
  b.kind = kinds.knit
}
export function calf(b, c, style, side, bare, tie) {
  const high = style === 'boots'
  const laced = style === 'startups'
  if (high) c = 0x503223
  b.kind = high ? kinds.leather : bare ? kinds.skin : kinds.knit
  const leg = [
    // The calf is fuller on the inside lower down. The line from the
    // kneecap to the ankle stays much straighter than the back of the leg.
    [-0.446, 0.033, 0.037, 0, -0.002],
    [-0.41, 0.035, 0.038, 0, -0.003],
    [-0.392, 0.036, 0.04, 0, -0.003],
    [-0.36, 0.032, 0.039, side * 0.002, -0.003],
    [-0.328, 0.034, 0.042, side * 0.002, -0.004],
    [-0.298, 0.038, 0.047, side * 0.001, -0.005],
    [-0.253, 0.045, 0.056, -side * 0.001, -0.009],
    [-0.208, 0.054, 0.066, -side * 0.003, -0.015],
    [-0.171, 0.059, 0.072, -side * 0.002, -0.017],
    [-0.135, 0.061, 0.072, side * 0.002, -0.014],
    [-0.108, 0.059, 0.068, side * 0.004, -0.01],
    [-0.086, 0.056, 0.062, side * 0.003, -0.006],
    [-0.072, 0.054, 0.06, side * 0.002, -0.004],
    [-0.051, 0.051, 0.056, side * 0.001, -0.001],
    [-0.033, 0.05, 0.053, 0, 0.003],
    [-0.016, 0.052, 0.055, 0, 0.006],
    [0, ...kneeSection],
    [0.023, 0.047, 0.047],
    [0.052, 0.02],
    [0.058, 0],
  ]
  // Separate the two bellies of the calf and let them run into the
  // Achilles tendon. The stocking stretches over the ridge of the shin.
  rings(b, 20, leg, c, ([x, y, z], a, sn, cs) => {
    const hollow = max(0, -cs)
    const ridge = max(0, cs - 0.12 * side * sn) ** 12
    const calf = max(0, 1 - ((y + 0.166) / 0.103) ** 2) ** 2
    const shin = max(0, 1 - ((y + 0.208) / 0.157) ** 2) ** 2
    const tendon = max(0, 1 - ((y + 0.335) / 0.08) ** 2) ** 2
    const divide = calf * (hollow ** 12 - 0.51 * hollow)
    return [
      x * (1 - 0.27 * tendon * hollow ** 2),
      y,
      z + 0.0045 * (shin * ridge + divide - tendon * hollow ** 9),
      1 + 0.07 * shin * ridge - 0.16 * divide,
    ]
  })
  if (high) {
    // A riding boot pulled close up the leg, its top turned down once
    // below the knee. The wide bucket top belongs to a later generation.
    const boot = 0x4a2c1f
    rings(
      b,
      18,
      leg.filter(([y]) => y <= -0.033).map(([y, x, z, o, w]) => [y, x + 0.0055, z + 0.0055, o, w]),
      boot,
    )
    rings(
      b,
      18,
      [
        [-0.075, 0.061, 0.067, 0, -0.004],
        [-0.072, 0.063, 0.069, 0, -0.004],
        [-0.042, 0.062, 0.067, 0, 0.001],
        [-0.03, 0.06, 0.065, 0, 0.002],
      ],
      tint(boot, 1.18),
    )
    band(b, -0.385, 0.043, 0.048, 0.008, tint(boot, 0.6))
  } else if (laced) {
    // A startup: a low boot laced up the front to above the ankle.
    b.kind = kinds.leather
    const shoeLeather = 0x5a3624
    rings(
      b,
      18,
      leg.filter(([y]) => y <= -0.298).map(([y, x, z, o, w]) => [y, x + 0.0055, z + 0.0055, o, w]),
      shoeLeather,
    )
    band(b, -0.301, 0.044, 0.053, 0.008, tint(shoeLeather, 0.7), -0.005)
    for (let i = 0; i < 4; i++) {
      const y = -0.4 + 0.021 * i
      const z = 0.042 + 0.004 * T.MathUtils.smoothstep(y, -0.355, -0.321)
      for (const s of sides) b.rod([s * 0.014, y, z], [-s * 0.014, y + 0.016, z + 0.001], 0.0018, 0x2a1d16, 4)
    }
  } else if (!bare) {
    if (tie) garter(b, side, tie[0], tie[1])
    else if (S.figures.build === 'tailored') band(b, -0.072, 0.0563, 0.0622, 0.008, tint(c, 0.87), -0.004)
    else band(b, -0.072, 0.058, 0.064, 0.017, tint(c, 0.77), -0.004)
  }
}
export function shoe(b, style) {
  b.kind = kinds.leather
  const slim = S.figures.build === 'tailored'
  const leather = style === 'boots' ? 0x4a2c1f : style === 'startups' ? 0x543120 : boot
  const side = Math.sign(b.frame.elements[12])
  const ramp = T.MathUtils.smoothstep
  // Give each last a waist under the instep, a broad ball ahead of it
  // and a soft toe turned a little towards the big toe. Where the sole
  // meets the ground keep the heel and toe pivots at -0.076 and 0.19.
  function last([x, y, z, shade], a, sn, c) {
    const inner = -side * sn
    const waist = max(0, 1 - ((c + 0.18) / 0.52) ** 2) ** 2
    const foot = 1 - ramp(y, -0.046, 0.012)
    const ball = ramp(c, 0.04, 0.9)
    const width = 1 + foot * ((slim ? 0.27 : 0.38) * ball - (0.23 + 0.11 * inner) * waist - 0.055 * max(0, -c))
    return [
      x * width - side * foot * (0.005 * ball - 0.003 * waist) * (1 - c * c),
      y + 0.004 * waist * foot * ramp(y, -0.079, -0.06),
      z,
      shade,
    ]
  }
  rings(b, 24, [
    [-0.079, 0, 0, 0, 0.057, 0.69],
    [-0.079, 0.052, 0.133, 0, 0.057, 0.69],
    [-0.077, 0.054, 0.133, 0, 0.057],
    [-0.071, 0.055, 0.133, 0, 0.057],
    [-0.069, 0.054, 0.132, 0, 0.057, 1.42],
    [-0.068, 0.051, 0.129, 0, 0.057, 0.7],
  ], sole, last)
  rings(b, 24, [
    [-0.071, 0.052, 0.131, 0, 0.057, 0.62],
    [-0.066, 0.053, 0.131, 0, 0.057, 0.79],
    [-0.055, 0.053, 0.13, 0, 0.057],
    [-0.046, 0.052, 0.126, 0, 0.056],
    [-0.039, 0.051, 0.118, 0, 0.051],
    [-0.034, 0.05, 0.106, 0, 0.041],
    [-0.027, 0.048, 0.092, 0, 0.028],
    [-0.007, 0.046, 0.079, 0, 0.016],
    [0.013, 0.045, 0.065, 0, 0.005],
    [0.027, 0.044, 0.054, 0, -0.002, 0.78],
    [0.03, 0.045, 0.055, 0, -0.002, 1.29],
    [0.035, 0.044, 0.054, 0, -0.002, 1.21],
    [0.036, 0.04, 0.047, 0, -0.002, 0.61],
    [0.026, 0.029, 0.035, 0, -0.002, 0.47],
  ], leather, last)
  if (style !== 'ties') return
  // The latchet lies against the vamp. Tie two folded loops around a
  // small stud, with the loose ends falling over the instep.
  const lace = 0x8a5133
  for (const s of sides) {
    sweep(b, [
      [s * 0.037, -0.007, 0.058, 0.008, 0.68, 0.3],
      [s * 0.027, -0.006, 0.082, 0.008, 1, 0.29],
      [s * 0.015, -0.005, 0.093, 0.007, 1, 0.3],
      [0, -0.005, 0.097, 0.007, 0.8, 0.3],
    ], tint(leather, 1.65), 6, [0, 1, 0])
    sweep(b, [
      [0, -0.003, 0.097, 0.003, 0.6],
      [s * 0.019, 0.006, 0.09, 0.004],
      [s * 0.028, 0.005, 0.085, 0.004],
      [s * 0.03, -0.004, 0.086, 0.0035],
      [s * 0.021, -0.007, 0.094, 0.003, 0.7],
      [s * 0.003, -0.005, 0.098, 0.0035],
      [s * 0.01, -0.014, 0.109, 0.0035],
      [s * 0.024, -0.025, 0.119, 0.0035],
    ], lace, 6)
  }
  b.kind = kinds.metal
  b.ball(0, -0.005, 0.098, 0.016, 0.016, 0.015, 0xb98946)
}

// Where the flap is sewn to the bag, in the bag's own measure.
const hinge = [0, 0.094, -0.026]
function bag(b) {
  // Saddle leather, papers and a cut goose quill. The flap has its own bone.
  b.kind = kinds.leather
  const corner = (v) => Math.sign(v) * abs(v) ** 0.38
  rings(
    b,
    36,
    [
      [-0.108, 0, 0],
      [-0.108, 0.097, 0.027],
      [-0.105, 0.119, 0.036],
      [-0.094, 0.127, 0.042],
      [-0.068, 0.13, 0.046],
      [0.034, 0.127, 0.045],
      [0.083, 0.126, 0.041],
      [0.094, 0.122, 0.04],
      [0.094, 0.116, 0.034],
    ],
    0x723623,
    ([x, y, z], a, s, c) => [
      abs(s) < 1e-6 ? 0 : (x * corner(s)) / s,
      y,
      abs(c) < 1e-6 ? 0 : (z * corner(c)) / c,
      0.84 + 0.16 * cos(4 * a),
    ],
  )
  b.kind = kinds.linen
  for (let i = 0; i < 4; i++)
    b.box(0, 0.083 + 0.003 * i, 0.019 - i * 0.012, 0.215, 0.046, 0.01, i % 2 ? 0xffedbc : 0xcaa875, [
      0,
      0,
      (i - 1.5) * 0.048,
    ])
}
// A pressed flap with brass rivets, a buckle and its tongue.
function bagFlap(b) {
  b.kind = kinds.leather
  const flap = (u, v) => {
    const x = 2 * u - 1
    const edge = 1 - x ** 4
    const curl = T.MathUtils.smoothstep(v, 0.79, 1)
    return [
      (0.127 - 0.011 * (1 - edge) * (1 - v) ** 4) * x,
      lerp(-0.036 - 0.03 * edge, 0.098, v) + 0.005 * sin(PI * v),
      -0.052 - 0.011 * edge + 0.03 * curl,
      0.78 + 0.25 * edge + 0.18 * curl,
    ]
  }
  sheet(b, 20, 10, flap, 0xa6532c, { reverse: true })
  // A wheel of six stamped petals follows the curve of the satchel flap.
  // The slight ridge catches light as the bag swings against the doublet.
  for (let i = 0; i < 6; i++) {
    const angle = i * PI / 3, s = sin(angle), c = cos(angle)
    sheet(b, 4, 8, (u, v) => {
      const along = 0.004 + 0.041 * v
      const across = (2 * u - 1) * 0.011 * sin(PI * v)
      const [x, y, z] = flap(0.5 + (along * s + across * c) / 0.254, 0.54 + (along * c - across * s) / 0.164)
      const ridge = (1 - abs(2 * u - 1)) * sin(PI * v)
      return [x, y, z - 0.0011 - ridge * 0.0023, 0.6 + ridge * 0.81]
    }, 0xac5d2c, { reverse: true })
  }
  b.kind = kinds.metal
  b.ball(0, 0.027, -0.065, 0.013, 0.013, 0.007, brass)
  b.kind = kinds.leather
  const piping = (u, v) => {
    const p = flap(u, v)
    return [p[0], p[1], p[2] - 0.0015, 0.0017]
  }
  sweep(
    b,
    Array.from({ length: 21 }, (_, i) => piping(0.04 + i * 0.046, 0.06)),
    0xefae68,
    6,
    [0, 1, 0],
  )
  for (const d of sides) {
    const u = 0.5 + 0.46 * d
    sweep(
      b,
      Array.from({ length: 11 }, (_, i) => piping(u, 0.06 + i * 0.092)),
      0xefae68,
      6,
    )
    b.kind = kinds.metal
    b.ball(...piping(u, 0.13).slice(0, 3), 0.013, 0.013, 0.008, brass)
    b.kind = kinds.leather
  }
  b.box(0, -0.053, -0.064, 0.027, 0.088, 0.011, boot)
  b.kind = kinds.metal
  for (const d of sides) {
    b.rod([d * 0.018, -0.067, -0.071], [d * 0.018, -0.043, -0.071], 0.0035, brass)
    const y = -0.055 + d * 0.012
    b.rod([-0.018, y, -0.071], [0.018, y, -0.071], 0.0035, brass)
  }
  b.rod([0, -0.069, -0.074], [0, -0.052, -0.073], 0.002, brass)
}

// Subdivide the shaft so it bends in the same curve as the barbs.
function quill(b, q) {
  const along = (t) => [0.093 * q * t, 0.387 * q * t, -0.114 * q * t]
  b.kind = kinds.linen
  const r = 0.0039 * (q < 1 ? 0.85 : 1)
  sweep(b, Array.from({ length: 10 }, (_, i) => [...along(i / 9), r]), linen, 5)
  for (const d of sides) {
    sheet(
      b,
      3,
      28,
      (u, v, i, j) => {
        const r = 0.028 * (q < 1 ? 0.6 : 1) * u * d * sin(PI * v) ** 0.66 * (j % 6 === 3 ? 0.64 : 1)
        const [x, y, z] = along(0.31 + 0.69 * v)
        return [x + r, y - 0.14 * r + 0.022 * u * q, z + 0.4 * r + 0.006 * u, d === 1 ? 0.94 : 0.78]
      },
      0xfff4ca,
    )
  }
}

// Four rows per interval. The buckle rests against the chest. The two
// free lengths leave the ribs at the front and the shoulder at the back.
const ribbon = { rows: 97, columns: 14, front: 20, back: 64 }
function strap(b, at) {
  const path = [],
    facing = []
  function point(x, y, z, nx, ny, nz) {
    path.push(new T.Vector3(x, y, z))
    facing.push(new T.Vector3(nx, ny, nz).normalize())
  }
  function fitted(a, y, pad = 0.013) {
    const [x, , z] = at(a, y, pad)
    point(x, y, z, 0.8 * sin(a), 0.53 * T.MathUtils.smoothstep(y, 0.39, 0.51), cos(a))
  }
  point(-0.179, 0.112, -0.139, -1, 0, 0)
  point(-0.178, 0.125, -0.064, -1, 0, 0)
  point(-0.173, 0.145, 0.017, -1, 0.05, 0.25)
  fitted(-1.02, 0.173, 0.019)
  fitted(-0.66, 0.207)
  fitted(-0.35, 0.249, 0.016)
  fitted(-0.05, 0.292, 0.021)
  fitted(0.26, 0.34, 0.019)
  fitted(0.49, 0.391)
  fitted(0.61, 0.443)
  fitted(0.69, 0.482)
  fitted(0.82, 0.509)
  point(0.116, 0.526, 0.032, 0.36, 1, 0.4)
  point(0.115, 0.531, 0, 0.36, 1, 0)
  point(0.117, 0.526, -0.032, 0.36, 1, -0.4)
  // Clear the shoulder blade and span the hollow above the belt. The
  // leather runs under tension to the far corner of the bag.
  fitted(PI - 0.82, 0.509)
  fitted(PI - 0.64, 0.481)
  fitted(PI - 0.55, 0.445, 0.016)
  fitted(PI - 0.49, 0.4, 0.018)
  point(0.091, 0.346, -0.157, 0.26, 0.17, -1)
  point(0.076, 0.293, -0.168, 0.18, 0.14, -1)
  point(0.061, 0.24, -0.181, 0.12, 0.13, -1)
  point(0.046, 0.187, -0.196, 0.07, 0.12, -1)
  point(0.031, 0.136, -0.211, 0.04, 0.11, -1)
  point(0.016, 0.086, -0.224, 0, 0.1, -1)
  const curve = new T.CatmullRomCurve3(path)
  const normals = new T.CatmullRomCurve3(facing)
  const frame = (v) => {
    const t = curve.getTangent(v)
    const edge = t.clone().cross(normals.getPoint(v)).normalize()
    const out = edge.clone().cross(t)
    const p = curve.getPoint(v)
    return (x, h) => p.clone().addScaledVector(edge, x).addScaledVector(out, h).toArray()
  }
  const frames = Array.from({ length: ribbon.rows }, (_, j) => frame(j / (ribbon.rows - 1)))
  const profile = [
    [-0.022, -0.004, 0.37],
    [-0.022, -0.001, 0.56],
    [-0.021, 0.0005, 1.36],
    [-0.019, 0.001, 0.94],
    [-0.017, 0.0005, 0.49],
    [-0.015, 0.0012, 0.96],
    [0, 0.002, 1.07],
    [0.015, 0.0012, 0.96],
    [0.017, 0.0005, 0.49],
    [0.019, 0.001, 0.94],
    [0.021, 0.0005, 1.36],
    [0.022, -0.001, 0.56],
    [0.022, -0.004, 0.37],
    [-0.022, -0.004, 0.37],
  ]
  b.kind = kinds.leather
  sheet(
    b,
    profile.length - 1,
    ribbon.rows - 1,
    (u, v, i, j) => {
      const [x, h, l] = profile[i]
      const taper = 0.72 + 0.28 * T.MathUtils.smoothstep(min(j, ribbon.rows - 1 - j), 0, 5)
      return [...frames[j](x * taper, h), l]
    },
    0x97502b,
  )
  // The buckle, tongue and keeper follow the curve, including its twist.
  const buckle = (x, y, h) => frame((7.56 + y / 0.075) / (path.length - 1))(x, h)
  const loop = (w, length, h, r, color, offset) => {
    const points = []
    for (let j = 0; j < 4; j++) {
      const x = j === 0 || j === 3 ? w : -w
      const y = (j < 2 ? length : -length) + offset
      for (let i = 0; i <= 3; i++) {
        const a = PI * (0.5 * j + i / 6)
        points.push([...buckle(x + 0.005 * cos(a), y + 0.005 * sin(a), h), r])
      }
    }
    sweep(b, [...points, points[0]], color, 8)
  }
  b.kind = kinds.metal
  loop(0.021, 0.014, 0.004, 0.0034, brass, 0)
  b.rod(buckle(0, -0.018, 0.007), buckle(0, 0.008, 0.004), 0.0023, brass)
  b.kind = kinds.leather
  loop(0.019, 0.001, 0.004, 0.003, boot, 0.037)
}

function ownDress(damp) {
  const m = dressMaterial.clone()
  m.damp = damp
  m.onBeforeRender = dressMaterial.onBeforeRender
  m.onBeforeCompile = dressMaterial.onBeforeCompile
  return m
}
function rig(root, fit, cloth = dressMaterial) {
  const bones = [],
    indices = [],
    weights = [],
    b = new Batch(),
    ranges = new Map()
  let last = 0
  function part(parent, x, y, z, name, draw) {
    const n = new T.Bone()
    n.position.set(x, y, z)
    n.name = name
    parent.add(n)
    const k = bones.push(n) - 1
    if (!draw) return n
    const pos = n.getWorldPosition(new T.Vector3())
    b.frame.makeTranslation(pos.x, pos.y, pos.z)
    b.kind = kinds.cloth
    draw(b)
    const bin = b.bins.get('base')
    const count = (bin?.pos.length || 0) / 3
    ranges.set(n, { first: last, count, pos })
    if (count > last) {
      creases(name, bin, pos, last * 3)
      fit(name, bin, pos, last * 3)
    }
    for (; last < count; last++) {
      indices.push(k, 0, 0, 0)
      weights.push(1, 0, 0, 0)
    }
    return n
  }
  // The first index also identifies the pattern piece for the cloth solver.
  function blend(piece, joint, influence) {
    const { first, count, pos } = ranges.get(piece)
    const other = bones.indexOf(joint)
    const { pos: q, kind } = b.bins.get('base')
    for (let i = first; i < count; i++) {
      const w = influence(q[3 * i + 1] - pos.y, q[3 * i] - pos.x, kind[i])
      if (!w) continue
      indices[4 * i + 1] = other
      weights[4 * i + 1] = w
      weights[4 * i] = 1 - w
    }
  }
  // The part of a piece that folds as the joint beside it bends (jointFold
  // in players/surface.js).
  function foldsAt(piece, joint, within) {
    const { first, count, pos } = ranges.get(piece)
    const other = bones.indexOf(joint)
    const { pos: q } = b.bins.get('base')
    for (let i = first; i < count; i++) {
      if (!within(q[3 * i + 1] - pos.y) || (weights[4 * i + 1] && indices[4 * i + 1] !== other)) continue
      indices[4 * i + 1] = other
      indices[4 * i + 2] = 1
    }
  }
  // Weights for up to three joints, chosen for each vertex in the order
  // it was drawn. `at` reads a drawn vertex back, from its bone.
  function weigh(piece, share) {
    const { first, count } = ranges.get(piece)
    for (let i = first; i < count; i++) {
      let own = 1
      share(i - first)?.forEach(([joint, w], j) => {
        indices[4 * i + 1 + j] = bones.indexOf(joint)
        weights[4 * i + 1 + j] = w
        own -= w
      })
      weights[4 * i] = own
    }
  }
  function at(piece, i) {
    const { first, pos } = ranges.get(piece)
    return new T.Vector3().fromArray(b.bins.get('base').pos, 3 * (first + i)).sub(pos)
  }
  // Measure the fitted fabric beside the palm. A full skirt or gathered
  // breeches can extend well beyond the underlying hip. Exclude the cloak,
  // which hangs outside the arms.
  function hipWidth(piece) {
    if (!piece) return 0
    const { first, count, pos } = ranges.get(piece)
    const { pos: q, uv } = b.bins.get('base')
    let width = 0
    for (let i = first; i < count; i++) {
      const y = q[3 * i + 1] - pos.y
      if (y < -0.19 || y > -0.07 || uv[i * 2 + 1] > outerMark - 0.5) continue
      width = max(width, abs(q[3 * i]))
    }
    return width
  }
  function finish() {
    const bin = b.bins.get('base')
    const geo = raw(bin.pos, bin.uv, bin.index, bin.norm)
    if (b.panels) root.patterns.push(streetPattern(geo, b.panels, true))
    geo.setAttribute('color', new T.Float32BufferAttribute(bin.color, 3))
    const surface = new Float32Array(bin.kind.length * 2)
    for (let i = 0; i < bin.kind.length; i++) {
      surface[2 * i] = bin.kind[i]
      surface[2 * i + 1] = bin.shade[i]
    }
    geo.setAttribute('surface', new T.BufferAttribute(surface, 2))
    geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(indices, 4))
    geo.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
    const mesh = new T.SkinnedMesh(geo, cloth)
    root.add(mesh)
    root.updateMatrixWorld(true)
    mesh.bind(new T.Skeleton(bones))
    mesh.castShadow = mesh.receiveShadow = true
    mesh.boundingSphere = new T.Sphere(new T.Vector3(0, 0.9, 0), 1.25)
    mesh.name = 'Costume'
    // The buffer attributes now own the fitted vertices.
    b.bins.clear()
    ranges.clear()
    indices.length = weights.length = 0
  }
  if (root instanceof Figure) b.panels = []
  return { part, blend, foldsAt, weigh, at, hipWidth, finish }
}

// Shade the places light does not reach: under the jaw, the armpit, the
// inside of the thigh, the hose under the doublet skirt. Measured in the
// pattern's own units, before the figure is graded to its wearer.
export function creases(name, g, pos, first) {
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
      if (kind[i] === kinds.skin) a -= 0.1 * ramp(y, 0.575, 0.633) * ramp(z, -0.023, 0.06)
      else if (y > 0.5 && r < 0.085) a -= 0.25
      a -= 0.36 * bell((y - 0.37) / 0.09) * ramp(abs(x), 0.11, 0.19)
      if (kind[i] !== kinds.skin) a -= 0.19 * bell((y - 0.5) / 0.062) * (1 - ramp(r, 0.07, 0.136))
      a -= 0.22 * (1 - ramp(y, -0.03, 0.05))
    } else if (name === 'Shoulder') {
      a -= 0.34 * ramp(inner, 0.015, 0.06) * ramp(y, -0.24, -0.05)
      a -= 0.22 * bell((y + 0.071) / 0.018)
    } else if (name === 'Elbow') {
      if (kind[i] !== kinds.skin) a -= 0.14 * bell(y / 0.03) + 0.2 * bell((y + 0.262) / 0.012)
    } else if (name === 'Wrist') {
      // Between the fingers and in the palm.
      a -= 0.22 * ramp(-y, 0.07, 0.1) * bell((((abs(z - 0.001) + 0.01) % 0.02) - 0.01) / 0.004)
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

export function tailor(d, shape) {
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
      if (name === 'Doublet' || name === 'Strap' || name === 'Skirt' || name === 'Hips') {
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
          // A cloak or gown hangs from the shoulders and does not follow
          // the waist and belly beneath, so below the chest it takes the
          // figure's widest measure instead.
          if (y < 0.36 && g.uv[(2 * k) / 3 + 1] > outerMark - 0.5) {
            const t = 1 - T.MathUtils.smoothstep(y, 0.2, 0.36)
            xScale = lerp(xScale, max(1, breadth, hipSpan), t)
            zScale = lerp(zScale, max(1, bulk, hipSpan), t)
          }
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
      // Roll the light under the angle of the jaw instead of leaving
      // a sharp highlight where the moving skin meets the cheek.
      if (name === 'Doublet' && g.kind[k / 3] === kinds.skin && y > 0.56) {
        const under = T.MathUtils.smoothstep(y + d.neckDrop, 0.588, 0.628)
        n[k + 1] = lerp(n[k + 1], -0.39, 0.74 * under)
      }
      if ((name === 'Thigh' && abs(y + 0.438) < 0.00001) || (name === 'Knee' && abs(y) < 0.00001)) {
        // Match the light over the two open edges of the kneecap.
        const [rx, rz, , offset] = kneeSection
        const nx = (q[k] - pos.x) / (rx * rx)
        const nz = (z - offset) / (rz * rz)
        const r = Math.hypot(nx, nz)
        n[k] = nx / r
        n[k + 1] = 0
        n[k + 2] = nz / r
      }
      // The open wrist has two copies of the same elliptical edge.
      // Give them a common normal so light crosses it without a seam.
      if (
        g.kind[k / 3] === kinds.skin &&
        ((name === 'Elbow' && abs(y + 0.254) < 0.00001) || (name === 'Wrist' && abs(y) < 0.00001))
      ) {
        const nx = q[k] - pos.x,
          nz = (q[k + 2] - pos.z) * (0.024 / 0.029) ** 2
        const r = Math.hypot(nx, nz)
        n[k] = nx / r
        n[k + 1] = 0
        n[k + 2] = nz / r
        continue
      }
      n[k] /= xScale
      n[k + 1] /= yScale
      n[k + 2] /= zScale
      // With a tucked shirt the top of each leg is visible where it
      // joins the waistband. Light them together around the hips.
      if (d.outfit === 'shirt' && (name === 'Doublet' || name === 'Thigh') && g.kind[k / 3] === kinds.cloth &&
          y > -0.14 && y < 0.068) {
        const nx = 0.54 * q[k], nz = q[k + 2]
        const r = Math.hypot(nx, nz) || 1
        const t = slide(0, 0.94, (y + 0.14) / 0.082) * slide(1, 0, (y - 0.016) / 0.052)
        n[k] = lerp(n[k], nx / r, t)
        n[k + 1] = lerp(n[k + 1], 0.05, t)
        n[k + 2] = lerp(n[k + 2], nz / r, t)
      }
    }
  }
}
export function makePerson(kind, seed = 1, profile = forGame(kind, seed), fine = false, workshop = false) {
  const steps = personSteps(kind, seed, profile, fine, workshop)
  for (;;) {
    const step = steps.next()
    if (step.done) return step.value
  }
}
// The same figure built in steps of a few milliseconds each, for the
// street, where a figure made in one go takes longer than a frame
// (src/town/index.js). Each `yield` gives the turn back to the caller.
// The figure is the same as `makePerson` makes, and nothing of it is in
// the scene until the caller puts it there.
export function* personSteps(kind, seed = 1, profile = forGame(kind, seed), fine = false, workshop = false) {
  const root = profile.streetDetail && !workshop && kind !== 'will' ? new Figure() : new T.Group()
  root.name = kind
  const will = kind === 'will',
    female = profile.female,
    actor = kind === 'player'
  // A generated resident can share a cast template with dozens of others.
  // The template's slot stays fixed for saved lab edits. The resident keeps
  // their own cut, stance, gestures and timing across changes of scene.
  const id = profile.personalSeed ?? profile.slot
  const rng = random(id + 286)
  const d = { ...profile, seed: id, fine: fine || will }
  const { colors } = d
  const traits = makeTraits(profile)
  const skin = traits.skin
  const measurements = measure(d)
  const { height, youth, compact, breadth, waist, hipSpan, arm, headSize, leg, L, hip, torso } = measurements
  // The head belongs to the skeleton. Fit the linen under the jaw without
  // lifting the ears, eyes and drinking contact when the collar changes.
  const drop = 0.01 + 0.004 * traits.neck + 0.002 * d.weight + 0.012 * youth
  d.neckDrop = drop / torso
  const chin = chinDepthBelowPivot(traits)
  d.chinY = 0.639 - (drop + 0.54 * headSize * chin) / torso
  // Size the throat to the head as well as the shoulders. The lab can
  // give a child any height, even before the body has been refitted.
  d.neckScale = 1 + youth * T.MathUtils.clamp(0.4 * (headSize - 1.48), -0.22, 0.055)
  d.neckWidth = 1 + 0.075 * d.weight + 0.37 * traits.faceBreadth + 0.27 * traits.jawAngle - (female ? 0.04 : 0)
  const hatSize = headSize * (1 + 0.21 * traits.faceBreadth + 0.3 * traits.crownWidth)
  // Will can be wet through while everybody round him is dry, so his cloth,
  // skin and hair are his own.
  const mats = will ? { base: materials.base, damp: { value: new T.Vector4() } } : materials
  const costume = rig(root, tailor(d, { ...measurements, hatSize }), will ? ownDress(mats.damp) : dressMaterial)
  const { part, blend, foldsAt, finish } = costume
  const hips = part(root, 0, hip, 0, 'Hips', (b) => {
    if (d.outfit === 'shirt') b.ball(0, 0.004, 0, 0.312, 0.184, 0.154, colors[2])
    else b.ball(0, 0.004, 0, 0.351, 0.228, 0.231, colors[2])
  })
  let jacket
  const spine = part(hips, 0, 0, 0, 'Doublet', (b) => {
    jacket = top(b, d)
  })
  const satchel = will && !workshop && part(hips, -0.091 * hipSpan, 0.018, -0.175 * hipSpan, 'Satchel', bag)
  const bagAt = satchel && satchel.position.clone()
  let pen, flap, strapEnds
  if (satchel) {
    flap = part(satchel, ...hinge, 'Flap', (b) => b.local(-hinge[0], -hinge[1], -hinge[2], 0, () => bagFlap(b)))
    const q = S.figures.build === 'tailored' ? 0.66 : 1
    pen = part(satchel, 0.034, 0.061, -0.007, 'Quill', (b) => quill(b, q))
    blend(pen, satchel, (y) => 1 - T.MathUtils.clamp(y / (0.387 * q), 0, 1))
    const leather = part(spine, 0, 0, 0, 'Strap', (b) => strap(b, jacket))
    strapEnds = bindStrap(costume, spine, leather, ribbon)
  }
  // Rank sets the cloth of the outer layer and its guards.
  const money = { poor: 0, apprentice: 1, servant: 1, artisan: 1, clergy: 2, citizen: 2, merchant: 3, gentry: 4 }[d.rank] ?? 2
  const outer = d.outer || 'none'
  // A cloak or long gown hangs from the shoulders but swings below the
  // waist like a skirt, so it is cut with the skirt and draped with it.
  const gown =
    (female || d.outfit === 'coat' || d.apron !== 'none' || outer !== 'none') &&
    part(hips, 0, 0, 0, 'Skirt', (b) => {
      skirt(b, d)
      if (outer === 'cloak' || outer === 'longcloak')
        cloak(b, d, jacket, outer === 'longcloak', money, beneath(d, female ? petticoat(d) : null))
      if (outer === 'gown') longGown(b, d, jacket, female ? petticoat(d) : null, money)
    })
  if (d.gear === 'sword' && !female && !workshop) part(hips, 0, 0, 0, 'Sword', (b) => sword(b, hipSpan))
  // Keep the waist of a long garment on the torso as its hem swings.
  if (gown) blend(gown, spine, (y) => T.MathUtils.smoothstep(y, -0.1, 0.055))
  yield
  const head = part(spine, 0, 0.639 * torso - drop, 0.023, 'Head', (b) => headwear(b, d))
  // The tendons follow a turn of the head. The collar stays on the
  // doublet, as does the skin where it meets the shirt.
  blend(spine, head, (y, x, kind) =>
    kind === kinds.skin ? T.MathUtils.smoothstep(y - head.position.y, -0.08, 0.009) : 0,
  )
  const face = group(head)
  face.scale.set(0.513 * headSize, 0.54 * headSize, 0.527 * headSize)
  yield
  const express = yield* portraitSteps(
    face,
    mats,
    traits,
    {
      bare: d.hat === 'none' && (d.under || 'none') === 'none',
      collar: d.collar,
      hat: ['flat', 'felt', 'bonnet', 'copotain', 'square', 'broad'].includes(d.hat),
      veil: ['coif', 'hood', 'rail', 'mantle', 'kerchief'].includes(d.hat) || (d.under || 'none') !== 'none',
      cut: profile.seed % 3,
      hairMat: lockMaterial(mats, false),
      figure: root instanceof Figure ? root : null,
    },
    d.fine,
  )
  yield
  const shoulderX = 0.197 * breadth
  const allowance =
    (d.outfit === 'gown' ? 0.095 : d.outfit === 'waistcoat' ? 0.038 : 0) +
    (outer === 'gown' ? (female ? 0.07 : 0.05) : outer === 'cloak' ? 0.02 : 0)
  // The least angle that clears the hips, and the margin over it. The
  // margin is a setting, so the arms can hang nearer the body.
  const armClear = (max(0.165 * waist, 0.194 * hipSpan) + arm * 0.042 - shoulderX) / 0.41
  const armOutAt = (rest) =>
    allowance + max(0.03 + 0.061 * rest, min(0.42, armClear + 0.073 * rest - 0.035 * (1 - rest)))
  const fineLeg = d.outfit === 'velvet' || d.fine
  const garters = female || workshop ? null : [fineLeg ? colors[1] : tapes[(d.slot || 0) % tapes.length], fineLeg]
  // Carry the seam around the joint at full radius. A linear blend of
  // the two long bones would flatten a sharply bent knee or elbow.
  function hingeFold(joint) {
    const fold = part(joint.parent, 0, joint.position.y, 0, joint.name + ' fold')
    fold.updateMatrix = function () {
      this.quaternion.identity().slerp(joint.quaternion, 0.5)
      T.Bone.prototype.updateMatrix.call(this)
    }
    return fold
  }
  const limbs = sides.map((side) => {
    const shoulder = part(spine, shoulderX * side, 0.45 * torso, 0, 'Shoulder', (b) => {
      sleeve(b, d, false, side)
      if (outer === 'gown') gownSleeve(b, d, side, money)
    })
    let bare
    const elbow = part(shoulder, 0, -0.309, 0, 'Elbow', (b) => {
      bare = sleeve(b, d, true, side)
    })
    const handScale = 1 + d.limbs * 0.102 + compact * 0.35
    const wrist = part(elbow, 0, -0.254, 0, 'Wrist', (b) => {
      if (!workshop) palm(b, side, skin, bare ? arm / handScale : 0)
    })
    const bend = hingeFold(elbow)
    const ramp = T.MathUtils.smoothstep
    blend(shoulder, bend, (y) => 1 - ramp(y - elbow.position.y, 0, 0.105))
    blend(elbow, bend, (y) => ramp(y, -0.105, 0))
    foldsAt(shoulder, bend, (y) => y < elbow.position.y + 0.12)
    foldsAt(elbow, bend, (y) => y > -0.12)
    // The linen at the free edge of a fine cuff yields as the arm swings.
    let lace
    if (!bare && (d.outfit === 'velvet' || d.outfit === 'gown')) {
      lace = part(elbow, 0, -0.261, 0, 'Lace')
      blend(elbow, lace, (y) => ramp(-y, 0.263, 0.284))
    }
    blend(shoulder, spine, (y, x) => 0.6 * ramp(y, -0.075, 0.05) * ramp(-side * x, 0, 0.065))
    const grasp = workshop ? null : fingers(costume, wrist, side, skin, handScale, d.fine)
    if (grasp) {
      blend(wrist, elbow, (y) => ramp(y, -0.034, 0.034))
      if (bare) blend(elbow, wrist, (y) => 1 - ramp(y - wrist.position.y, -0.034, 0.034))
    }
    const thigh = part(hips, side * 0.091 * hipSpan, 0, 0, 'Thigh', (b) => hose(b, d, side))
    // The breeches tuck under the tabs. Both move with the waist as
    // the wearer bends, with more freedom toward the ends of the tabs.
    if (!female && ['velvet', 'doublet', 'jerkin', 'shirt'].includes(d.outfit)) {
      blend(thigh, spine, (y) => ramp(y, -0.134 * leg, 0.022 * leg))
      blend(spine, thigh, (y, x) => 0.35 * ramp(-y, -0.04, 0.068) * ramp(side * x, 0, 0.08))
    }
    const knee = part(thigh, 0, -L, 0, 'Knee', (b) => calf(b, colors[4], d.shoes, side, colors[4] === d.skin, garters))
    if (!female) {
      const cap = hingeFold(knee)
      blend(thigh, cap, (y) => 1 - ramp(y + L, 0, 0.096 * leg))
      blend(knee, cap, (y) => ramp(y, -0.087 * leg, 0))
      foldsAt(thigh, cap, (y) => y < 0.11 - L)
      foldsAt(knee, cap, (y) => y > -0.1)
    }
    const ankle = part(knee, 0, -L, 0, 'Ankle', (b) => shoe(b, d.shoes))
    return {
      d: side,
      shoulder,
      elbow,
      wrist,
      lace,
      grasp,
      thigh,
      knee,
      ankle,
      restX: restingStance(d, side),
      restZ: restingLead(d, side),
      toeOut: restingHeading(d, side),
    }
  })
  yield
  // What the person carries: an item in the left hand, a stick, staff or
  // bill in the right, a load on the back. Sticks, staves and oars are kept
  // upright by the update; the arms are held to suit (see carried.js).
  const carry = workshop || will ? 'none' : d.carry || 'none',
    aidItem = workshop || will ? 'none' : d.aid || 'none'
  const armOn = (side) => limbs.find((l) => l.d === side)
  const holds = {},
    uprights = []
  const radius = { basket: 0.11, pail: 0.105, book: 0.036, bundle: 0.133, lantern: 0.063 }[carry] || 0
  const room = (female ? 0.286 : 0.201) + 0.131 * (hipSpan - 1) + radius
  const clearance = radius ? Math.asin(T.MathUtils.clamp((room - shoulderX + 0.038) / 0.56, 0.12, 0.58)) : 0
  const grip = (limb, name, draw) => {
    const item = name === 'Aid' ? aidItem : carry
    const [x, y, pose] = item === 'bowl' ? [0.055, 0.075] :
      item === 'book' ? [0.038, 0.085, 'book'] :
      name === 'Held' || item === 'crutch' ? [0.032, 0.077, 'bow'] : [0.036, 0.076, 'staff']
    const bone = part(limb.wrist, -limb.d * x, -y, 0, name, draw)
    bone.grip = pose
    return bone
  }
  if (carry === 'knot' || carry === 'tankard') {
    part(spine, 0, 0, 0, 'Load', (b) => load(b, carry, d, -1))
    holds[-1] = carryHolds[carry]
    if (carry === 'knot') holds[1] = 'hang'
  } else if (carry === 'oar') {
    uprights.push({ bone: grip(armOn(-1), 'Oar', (b) => aid(b, 'oar', d)), tilt: 0.05 })
    holds[-1] = 'stick'
  } else if (carry !== 'none') {
    // What hangs from the hand hangs plumb, whatever the arm is doing.
    uprights.push({ bone: grip(armOn(-1), 'Held', (b) => held(b, carry, d)) })
    holds[-1] = carryHolds[carry]
    // Under a long cloak the forearm comes forward through the parted front
    // and the load hangs in front of the cloth.
    if (d.outer === 'longcloak' && holds[-1] === 'hang') holds[-1] = 'front'
  }
  if (aidItem !== 'none') {
    const bone = grip(armOn(1), 'Aid', (b) => aid(b, aidItem, d))
    holds[1] = carryHolds[aidItem]
    // The top of a staff must also clear a short cape at the shoulder.
    if ((d.outer === 'longcloak' || (d.outer === 'cloak' && aidItem === 'staff')) && holds[1] === 'stick')
      holds[1] = 'forward'
    // A bill rides sloped back over the shoulder; the rest stand upright.
    uprights.push({ bone, tilt: aidItem === 'bill' ? -0.55 : aidItem === 'crutch' ? 0.02 : 0.08, roll: aidItem === 'bill' ? -0.08 : 0 })
  }
  yield
  const hipWidth = max(costume.hipWidth(gown), costume.hipWidth(limbs[1].thigh))
  finish()
  root.scale.setScalar(height)
  let phase = will ? 0 : rng() * tau,
    gait = 0,
    speech = 0,
    seated = 0,
    rowing = 0,
    sprint = 0
  const offset = rng() * tau
  const poise = sin(id * 7.7)
  const plant = cos(id * 1.395)
  const ease = sin(id * 2.1)
  const armDrive = T.MathUtils.clamp(1 + 0.073 * plant - 0.071 * d.weight - 0.052 * d.stoop, 0.84, 1.13)
  const carriage = 1 - 0.13 * traits.reserve + 0.056 * poise
  // The upper arm has momentum even when a footfall is cut short. Carry
  // the swing and its velocity across changes in speed and support.
  let driveAngle = 0, driveSpeed = 0
  const distance2 = (limb, shift) => (limb.restX - shift) ** 2 + limb.restZ ** 2
  let previous = false,
    nextFace = 0
  // What the eyes, the weight and the mouth are doing from one frame to the next.
  const chance = (n) => {
    const v = sin(n * 127.1 + id * 311.7) * 43758.5453
    return v - Math.floor(v)
  }
  const eyes = {
    yaw: 0,
    pitch: 0,
    chest: 0,
    glance: 0,
    elevation: 0,
    up: 0,
    inspect: 0,
    bow: 0,
    from: 0,
    to: 0,
    at: -9,
    next: 2 * chance(0.3),
    n: 0,
    shut: -9,
    blink: 0.6 + 4 * chance(0.9),
    blinks: 0,
  }
  const preferredHand = chance(8.7) < 0.72 ? -1 : 1
  // Will has habits of his own (players/manner.js).
  const stand = root instanceof Figure ? posture(d, chance, measurements, jacket) : null
  const tableHand = sin(id * 5.21) < 0 ? -1 : 1
  const weight = {
    side: poise < 0 ? -1 : 1,
    on: poise < 0 ? -1 : 1,
    since: 0,
    until: 3 + 9 * chance(0.5),
    n: 0,
  }
  let pace = 0,
    slow = 0,
    heading,
    bank = 0,
    script = null,
    speakingSince,
    lastYaw,
    turn = 0
  const self = { root, head, profile, L, height, drop, hips, spine, gown, satchel, flap, strapEnds, pen, limbs, hip, holds, uprights, damp: mats.damp, wet: null, say: null }
  // Each person's own way of walking. Both solvers read it every frame.
  self.eyeHeight = height * (hip + head.position.y + 0.134 * face.scale.y)
  self.bearing = bearing(profile)
  const joint = new T.Vector3()
  const settleHand = (limb, curl, amount) => limb.grasp?.(lerp(limb.curl, curl, amount), 0)
  if (face.userData.lip) self.lip = new T.Vector3().fromArray(face.userData.lip).multiply(face.scale)
  function update(t, dt, speed = 0, action = 'idle', previewPhase, acting) {
    if (!acting?.planted) hideContacts(root)
    const M = S.motion
    const move = action === 'walk' || speed > 0.02
    const sit = action === 'sit' || action === 'row'
    const bench = action === 'sit' && acting?.bench
    const f = previous ? 1 - Math.exp(-14 * dt) : 1
    // A child needs a running gait to keep up with a brisk adult walk.
    const paceScale = acting?.planted ? 1 : max(0.72, 1 - 0.3 * measurements.youth)
    sprint = lerp(sprint, will ? willRun(speed) : T.MathUtils.smoothstep(speed / paceScale, 1.89, 4.22), f)
    const run = sprint
    const walking = move && !sit
    const deltaHeading = root.rotation.y - (heading ?? root.rotation.y)
    heading = root.rotation.y
    const live = previous && dt > 0 && dt < 0.16 && !acting?.reset && !acting?.reacting
    const turnRate = live ? Math.atan2(sin(deltaHeading), cos(deltaHeading)) / dt : 0
    // Let the eyes and chin acquire the new direction first. The chest
    // and free arm recover as the body comes out of a bend.
    bank = live ? lerp(bank, T.MathUtils.clamp(turnRate * 0.101, -1, 1), f) : 0
    slow = live && !sit ? lerp(slow, T.MathUtils.clamp((pace - speed) * 0.54, 0, 1), f) : 0
    seated = lerp(seated, +sit, f)
    // A line that has been said through leaves the speaker at rest.
    const line = M.speech === 'words' ? self.say || self.aside : null
    if (!line) script = null
    else if (script?.line !== line || t < script.from)
      script = { line, from: t, track: mouthing(line.text, traits.tempo, line.seconds) }
    const said = script?.track(t - script.from)
    const speakingNow = (action === 'talk' || acting?.speaking || !!line) && !said?.done
    if (speakingNow && (speakingSince == null || t < speakingSince)) speakingSince = t
    speech = lerp(speech, +speakingNow, previous ? 1 - Math.exp(-(speakingNow ? 13 : 6) * dt) : 1)
    if (!speakingNow && speech < 0.005) {
      speakingSince = undefined
      speech = 0
    }
    rowing = lerp(rowing, +(action === 'row'), f)
    gait = lerp(gait, walking ? min(1, speed / 0.85) * T.MathUtils.smoothstep(speed, 0.025, 0.23) : 0, f)
    pace = lerp(pace, walking ? speed : 0, f)
    const b = self.bearing
    const rate = will ? willCadence(pace / height, run) * 0.5 :
      min(2.15, (0.86 + pace * 0.227 - 0.16 * run) / Math.sqrt(height)) * lerp(b.cadence * (1 + 0.08 * b.load), 1, run)
    const wasLeft = phase < PI
    phase = (previewPhase ?? phase + dt * rate * tau) % tau
    if (phase < 0) phase += tau
    // Sample the last completed pose, including the hand and head adjustments
    // made by object interactions after update() returned.
    const air = followThrough(self, previous && !acting?.reset ? dt : 0, speed, turn, gait, phase)
    const q = t + offset,
      rock = sin(q * 1.24),
      breathing = q * (1.79 + 0.133 * plant) + 0.251 * sin(q * 0.77),
      breath = sin(breathing) + 0.19 * sin(2 * breathing - 0.37),
      stroke = t * 2.36
    const swing = sin(phase),
      step = cos(phase),
      hop = cos(phase * 2)
    // Let the gestures follow the words. In an unscripted conversation
    // each speaker has a different tempo and a favourite hand.
    const elapsed = (t - (speakingSince ?? t)) * traits.tempo
    const interval = 1.63 + 0.66 * traits.reserve
    const accent = said?.accent ?? Math.floor(elapsed / interval)
    const beat = speech ? gesture(said?.time ?? (elapsed % interval) - 0.54) : quiet
    const aside = accent % 3 === 1
    const lead = aside ? -preferredHand : preferredHand
    const speaking = beat.lift * speech * (1 - 0.21 * traits.reserve) * (1 - 0.84 * gait)
    const talk = beat.nod * speech
    const smile = (actor ? 0.25 : will ? 0.16 : 0.07) + 0.21 * speaking
    const still = (1 - gait) * (1 - seated)
    const handSay = (d) => (d === lead ? 1 : 0.12 + 0.17 * (1 - traits.reserve))
    const rest = S.figures.armRest,
      armOut = armOutAt(rest),
      tuck = max(0, 1 - rest) * (1 - seated) * (1 - rowing)
    const balance = Math.tanh(1.7 * sin(q * 0.64 + 0.3 * sin(q * 1.08)))
    // A standing figure rests on one leg for a while, then changes over.
    if (!walking && !sit && gait > 0.78 && live && !acting?.planted) {
      weight.side = swing > 0 ? -1 : 1
      weight.since = t
      weight.until = t + 4 + 6 * chance(weight.n + 0.36)
    }
    if (t >= weight.until || t < weight.since) {
      if (previous) weight.side = -weight.side
      weight.since = t
      weight.until = t + 6 + 11 * chance(++weight.n + 0.5)
    }
    weight.on += (weight.side - weight.on) * (previous ? 1 - Math.exp(-2.5 * dt) : 1)
    const rests = M.stance * weight.on
    const shift = still * (poise * 0.014 + 0.011 * balance + 0.049 * rests)
    // Rest the pelvis high over the straight leg. The opposite knee
    // can then relax while both heels stay on the ground.
    const cant = 0.061 * still * rests
    // The farthest foot limits pelvis height. Keep that knee nearly
    // straight as weight settles and leave some play in the other knee.
    const out = max(distance2(limbs[0], shift), distance2(limbs[1], shift))
    const settle = 2 * L - Math.sqrt(4 * L * L - out)
    const lift = seated * (hip - (bench ? 0.554 / height : 0.522)) + still * (settle + 0.003)
    // For the portrait turntable and districts without foot anchors,
    // let the pelvis crest over the support leg and dip into the step.
    // At speed the high point moves to the flight between contacts.
    // Travel in one stride, then the fraction of it spent on each foot.
    // A walk has two short periods of double support. A run has flight.
    const stride = min(will ? 4 : 3.6, pace / (rate * height))
    // A short-legged walker has to break into a jog sooner.
    const flight = max(T.MathUtils.smoothstep(pace / paceScale, 2.2, 3.74), T.MathUtils.smoothstep(stride / L, 4.05, 5.2))
    const reach = (female ? 0.616 : 0.722 - 0.058 * run) / max(stride, 0.01)
    const support = will ? willSupport(pace / height, rate * 2, run) * 0.5 :
      max(0.5 - 0.31 * flight, min(0.56 - 0.265 * run, reach))
    // The anchored solver starts the clock at push-off. The turntable
    // starts at heel strike. Use one reference for Will's whole body.
    const pushOff = acting?.planted ? phase + dt * rate * tau : phase + PI / 2 - tau * support
    const over = cos(phase - PI * (1 + support))
    // At a walk the standing leg sets the height of the pelvis, below.
    const hipY = lerp(hip - lift, strideHeight(L, 2 * phase, pace / height, run, will), gait * (1 - seated))
    const sideStep = (0.028 - 0.012 * run) * gait * over * b.sway
    const walkness = gait * (1 - run) * (1 - seated)
    const beatHand = bench && acting.table ? max(speaking, 0.49 * max(0, sin(q * (1 + plant * 0.15) + id * 0.38)) ** 6) : 0
    // Free gait and the planted solver use different stride references.
    // Begin the arm drive as the opposite knee recovers under the hips.
    const omega = rate * tau
    const phaseArm = will ? pushOff - 0.12 - 0.98 * run :
      (acting?.planted ? phase + dt * omega * 0.5 - 0.44 * run
      : phase - PI * 0.5 + (0.5 - support) * 1.13) + b.follow
    // Advance the target by the spring's phase lag so the forward hand
    // still arrives with the opposite leg. Only the gait goes through
    // the spring. Handholds and deliberate gestures stay on their marks.
    const response = 29 + 8 * run
    const leadTime = 2 * Math.atan(omega / response) - 0.5 * omega * dt
    const drivePhase = phaseArm + leadTime
    if (live && dt < 0.08) {
      const target = gait * arcArm(drivePhase) * (1 + (omega / response) ** 2)
      const decay = Math.exp(-response * dt)
      const change = driveAngle - target
      const impulse = (driveSpeed + response * change) * dt
      driveAngle = target + (change + impulse) * decay
      driveSpeed = (driveSpeed - response * impulse) * decay
    } else {
      driveAngle = gait * arcArm(phaseArm)
      driveSpeed = 0
    }
    const ribs = phaseArm + (will ? 0.13 + 0.16 * run : 0.28 + 0.055 * run)
    const recoil = cos(2 * ribs - 0.78)
    const passage = cos(ribs - 0.55)
    const corner = bank * gait * M.lean
    const settleBack = slow * M.lean * (acting?.planted ? 0.024 : 0.058)
    hips.rotation.set(0, 0, cant)
    hips.position.set((1 - seated) * sideStep + shift, hipY, 0)
    // Free gait: place each shoe in the body's frame, then turn the pelvis
    // with the leading leg and drop it on the side of the swinging one.
    let arc = 0
    if (!acting?.planted) {
      // A limp takes stance time from the favoured leg and gives it to the other.
      const limp = b.limp * 0.5 * gait * (1 - run) * (1 - flight)
      for (const limb of limbs) {
        const { d, restX, restZ, toeOut, thigh } = limb
        const share = d === b.favour ? max(min(support, 0.51), support - limp) : support + 0.6 * limp
        const cycle = ((phase + (d > 0 ? PI : 0)) % tau) / tau
        const travel = max(0, (cycle - share) / (1 - share))
        const planted = min(1, cycle / share)
        limb.cycle = cycle
        limb.planted = cycle < share
        limb.travel = travel
        limb.stance = planted
        const swingArc = sin(PI * travel)
        const lead = will ? max(willLead(run), stride * share * 0.5 - 0.335) : 0.096 + 0.036 * run
        const behind = stride * share * (planted - 0.5) + lead
        const toe = toePitch(behind, run, will)
        const rollOut = min(5.4, (toe - toePitch(behind - 0.01, run, will)) * 100 * stride * (1 - share))
        const heel = (0.17 - 0.116 * run) * (1 - T.MathUtils.smoothstep(planted, 0, 0.21))
        const pitch = gait * (travel ? swingPitch(travel, run, toe, rollOut, 1) : toe - heel)
        const pivot = pitch >= 0 ? 0.19 : -0.076
        const roll = pivot * (1 - cos(pitch)) + 0.079 * sin(pitch)
        // A grounded shoe travels back at exactly the speed of the body.
        // Its return arc starts and ends at the same tangential velocity.
        const advance = stride * (share * 0.5 - cycle + arcTime(travel, will ? run : 0))
        const seatZ = bench ? 0.384 + d * (0.072 * plant + 0.027) : 0.467
        const fold = sin(PI * (travel + 0.095 * swingArc))
        const rise = will ? heelLift(travel, run, b.recovery) * gait :
          (female ? 0.046 + 0.077 * run : 0.059 + 0.171 * run) * fold * fold * gait * b.recovery
        const yaw = lerp(d * (bench ? 0.19 : b.toeOut), toeOut, still)
        limb.footZ = lerp(gait * (advance - lead), seatZ, seated) + still * restZ + roll * cos(yaw)
        limb.footY = 0.079 * cos(pitch) + pivot * sin(pitch) + rise
        // Heels land either side of the line of travel, a few centimetres
        // apart at the inner edges, and the toes turn out a little.
        limb.footX =
          thigh.position.x +
          still * restX +
          (1 - seated) * gait * (d * stepWidth(thigh.position.x, b, run) - thigh.position.x) + roll * sin(yaw) +
          (bench ? 0.045 * d : 0)
        limb.pitch = pitch
        limb.toe = yaw
      }
      const [left, right] = limbs[0].d < 0 ? limbs : [limbs[1], limbs[0]]
      const single = left.planted !== right.planted ? (left.planted ? left : right) : null
      arc = single ? sin(PI * (single === left ? right : left).travel) : 0
      if (will) {
        const weight = sin(PI * left.travel) - sin(PI * right.travel)
        willPelvis(hips, right.footZ - left.footZ, weight, gait * (1 - seated), b.sway, pushOff, run)
      } else pelvis(hips, right.footZ - left.footZ, single ? single.d * arc : 0, walkness, b.sway)
      hips.rotation.z += cant
    }
    // Will stands with the shoulders over the pelvis and the ear over
    // the instep. Settle a little more upright after the last step.
    const upright = will ? (0.065 - 0.019 * still) * (1 - seated) : 0
    const brisk = will ? T.MathUtils.smoothstep(pace, 1.3, 2.8) : 0
    spine.rotation.set(
      0.009 +
        0.196 * profile.stoop +
        b.head - upright +
        walkness * (b.lean + 0.03 * min(1, max(0, pace - 1)) - 0.07 * b.load) +
        brisk * gait * (0.042 - 0.012 * run) +
        (0.008 + 0.011 * still) * breath +
        gait * (0.246 * run + (will ? 0.012 + 0.009 * run : 0.018 + 0.017 * run) * recoil + 0.008 * passage * b.sway) +
        0.239 * rowing * cos(stroke) -
        0.05 * seated + (bench ? 0.182 + 0.046 * rock + 0.071 * beatHand : 0) - settleBack,
      sin(ribs) * gait * (will ? 0.103 + 0.045 * run : 0.121 + 0.071 * run) * carriage * (1 - 0.59 * b.load) -
        hips.rotation.y +
        (0.035 * rock + 0.037 * balance) * (1 - gait) -
        0.093 * lead * speaking + 0.12 * tableHand * beatHand,
      // The shoulders roll against the pelvis. The head still travels
      // over the stance foot instead of swinging past it.
      (0.014 - 0.005 * run) * (acting?.planted ? -passage : over) * gait * b.sway +
        0.008 * breath +
        (0.028 * poise + 0.022 * balance + 0.023 * rests) * still +
        0.04 * lead * speaking + (bench ? 0.057 * ease + 0.019 * balance : 0) - 0.036 * corner -
        0.8 * hips.rotation.z,
    )
    const attention = !acting?.reacting && self.attention
    const focus = attention ? attention.weight : 0
    const aim = attention?.engaged ? attention : acting?.look
    const idleLook = M.glances && !aim && !acting?.reacting && !workshop ? still * (1 - speech) : 0
    // A carrier checks the pile from time to time. A voice or a face
    // brings the eyes back first, then the chin rises off the collar.
    let inspect = 0
    if (acting?.bookSide && idleLook && M.habits) {
      const u = (q + 0.28 * sin(q * 0.72)) % (8.4 + 1.5 * plant)
      inspect = idleLook * T.MathUtils.smoothstep(u, 2, 2.15) * (1 - T.MathUtils.smoothstep(u, 3.29, 3.51))
    }
    eyes.inspect = lerp(eyes.inspect, inspect, 1 - Math.exp(-26 * dt))
    eyes.bow = lerp(eyes.bow, eyes.inspect, 1 - Math.exp(-(aim ? 10 : 6) * dt))
    // A stooping walker still looks ahead, not at the ground.
    head.rotation.set(
      -0.77 * spine.rotation.x -
        0.23 * (b.head + walkness * b.lean) +
        0.017 * sin(breathing - 0.47) +
        0.008 * gait * sin(2 * ribs - 1.09) -
        0.062 * talk + 0.436 * eyes.bow,
      -0.88 * (spine.rotation.y + hips.rotation.y) + 0.022 * gait * passage +
        (1 - 0.87 * gait) * (1 - 0.72 * focus) * (1 - eyes.bow) * (M.glances ? 0.55 : 1) *
          ((1 - 0.65 * speech) * (0.06 * sin(q * 0.87) + 0.057 * Math.tanh(4 * sin(q * 0.55)))),
      -0.64 * (spine.rotation.z + hips.rotation.z) + 0.017 * sin(q * 1.53) - 0.065 * lead * speaking + 0.035 * ease * still,
    )
    // Attention. The eyes go first, the head follows and the chest gives a little.
    const wantYaw = aim ? max(-1.25, min(1.25, aim.yaw || 0)) : 0
    const quick = previous ? 1 - Math.exp(-dt * (aim ? 7 : 3.5)) : 1
    eyes.yaw += (wantYaw - eyes.yaw) * quick
    eyes.pitch += ((aim ? max(-0.6, min(0.6, aim.pitch || 0)) : 0) - eyes.pitch) * quick
    const follow = previous && !acting?.reset ? 1 - Math.exp(-4.7 * dt) : 1
    eyes.chest += (eyes.yaw - eyes.chest) * follow
    const glance = eyes.to * idleLook * (1 - eyes.inspect) + 0.115 * inspect * (acting?.bookSide || 0)
    eyes.glance += (glance - eyes.glance) * follow
    eyes.elevation += (eyes.up * idleLook * (1 - eyes.inspect) - eyes.elevation) * follow
    // Share a long turn with the ribs as they catch up. Keep the
    // sightline steady while the neck unwinds.
    const turnBody = 0.13 * eyes.chest * T.MathUtils.smoothstep(abs(eyes.chest), 0.45, 1.16) * still
    spine.rotation.y += 0.15 * eyes.chest * (bench ? 0.48 : 1 - seated) + 0.092 * eyes.glance + turnBody
    head.rotation.y += 0.6 * eyes.yaw + 0.55 * eyes.glance + 0.117 * corner - turnBody
    head.rotation.z -= 0.061 * eyes.yaw + 0.098 * eyes.glance
    head.rotation.x -= (0.5 + 0.21 * focus) * eyes.pitch + 0.49 * eyes.elevation
    if (focus) {
      // Keep the eyes on a listener through the rise and fall of a line.
      head.rotation.x += focus * (attention.nod + 0.047 * talk)
      head.rotation.z += focus * attention.tilt
      head.rotation.y += focus * 0.073 * eyes.yaw
    }
    // Let loose hair trail a turn, including turns across the ±π seam.
    const yaw = root.rotation.y + spine.rotation.y + head.rotation.y
    const delta = yaw - (lastYaw ?? yaw)
    lastYaw = yaw
    turn =
      previous && !acting?.reset && dt < 0.2
        ? T.MathUtils.clamp(turn * Math.exp(-10 * dt) + Math.atan2(sin(delta), cos(delta)), -0.65, 0.65)
        : 0
    // Where the bag rests against the hip. In the street its weight carries
    // it on from here (satchel.js).
    if (satchel) {
      satchel.position.copy(bagAt)
      satchel.rotation.set(0.02, 0.334, -0.117)
      flap.rotation.x = 0
      fitStrap(self)
    }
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
    if (!acting?.planted) {
      // The standing leg sets the height of the pelvis. Its knee gives as
      // the foot takes the weight and is almost straight under the body.
      // A swinging leg only has to reach.
      let top = hips.position.y
      for (const limb of limbs) {
        const step = self.adjustment
        if (step) {
          // The rear shoe moves first. The front one stays on the stone
          // until weight has transferred, then closes the stance.
          const u = T.MathUtils.smoothstep(step.time, limb.d === step.first ? 0 : 0.47, limb.d === step.first ? 0.53 : 1)
          const shift = (u - step.travel) / height
          const yaw = root.rotation.y
          limb.footZ += shift * (step.x * sin(yaw) + step.z * cos(yaw))
          limb.footX += shift * (step.x * cos(yaw) - step.z * sin(yaw))
          limb.footY += 0.052 * sin(PI * u)
        }
        hipJoint(hips, limb.thigh, joint)
        limb.jy = joint.y - hips.position.y
        limb.dx = limb.footX - joint.x
        limb.dz = limb.footZ - joint.z
        let leg = 2 * L - 0.002
        if (limb.planted && walkness) {
          const p = limb.stance
          const loading = T.MathUtils.smoothstep(p, 0, 0.15) * (1 - T.MathUtils.smoothstep(p, 0.18, 0.43))
          const favoured = limb.d === b.favour ? 1 + 2 * b.limp : 1
          leg = lerp(leg, 2 * L * cos((b.knee * favoured * (0.1 + 0.2 * loading)) / 2), walkness)
        }
        const available = Math.sqrt(max(0, leg * leg - limb.dz ** 2 - limb.dx ** 2))
        // A foot in the air cannot pull the body down. Leave it free
        // to fold up under the thigh as the other leg bears the weight.
        // Fade that freedom away on either side of a grounded contact.
        const free = gait * T.MathUtils.smoothstep(min(limb.travel, 1 - limb.travel), 0, 0.25)
        limb.extension = swingReach(available, limb.travel, run)
        // Leave a little bend in the knee as the heel comes back to
        // meet the ground at the end of a long walking step.
        if (will) limb.extension -= 0.007 * brisk * walkness * T.MathUtils.smoothstep(limb.travel, 0.87, 1)
        const ceiling = limb.footY - limb.jy + available
        top = lower(top, ceiling + (will ? 0.14 : 0.06) * free, 0.001 + gait * 0.018)
      }
      // A springy walker dips further between the feet; an old one rises
      // less over the standing leg.
      hips.position.y =
        top - walkness * (max(0, b.bounce - 1) * 0.016 * (1 - arc) + max(0, 1 - b.bounce) * 0.016 * arc)
    }
    for (const limb of limbs) {
      const { d, shoulder, elbow, wrist, grasp, thigh, knee, ankle } = limb
      if (!acting?.planted) {
        let down = hips.position.y + limb.jy - limb.footY
        if (limb.travel && gait) {
          const freedom = sin(PI * limb.travel) * gait
          down = lower(down, limb.extension, 0.001 + (0.052 + 0.038 * run) * freedom)
        }
        bendLeg(hips, thigh, knee, limb.dx, down, limb.dz, L)
        aimShoe(thigh, knee, ankle, limb.pitch, limb.toe, 0, hips)
      }
      const hand = handSay(d)
      const say = speaking * hand
      const open = beat.open * speech * hand * (1 - 0.84 * gait)
      // Keep the swing broad at the shoulder. On the forward arc the
      // runner folds the elbow and lets the hand cross towards the chest.
      const drive = d * driveAngle
      const forward = 0.5 - 0.5 * drive
      const bend = 0.5 - 0.5 * d * sin(phaseArm - 0.47 - 0.1 * run)
      const pass = d * cos(phaseArm - 0.23)
      const bagSide = satchel && d < 0 ? 1 - seated : 0
      const clear = bagSide * (1 - say) * (1 - 0.8 * forward * gait)
      // The upper arm leads. As the elbow comes through, the forearm
      // folds up and in. Keep the bag-side elbow close on the return.
      const pump = will ? gait * (0.031 * brisk + 0.061 * run) : 0
      // Let the hand hang beside the thigh. The bag needs the most
      // clearance when the arm passes behind the waist on a stride.
      const hang = will ? still * (1 - say) : 0
      // At rest the upper arm rolls in, so the bent forearm falls towards
      // the thigh. The wrist gives some of the turn back.
      const roll = workshop || acting?.reacting ? 0 : (will ? 0.33 : 0.44) * still * (1 - say)
      shoulder.position.y =
        0.45 * torso +
        (workshop
          ? 0
          : still * (0.006 * breath - 0.012 * d * rests) +
            gait * ((0.013 + 0.016 * run) * (0.5 - 0.5 * d * sin(ribs)) - 0.004 * recoil) +
            0.015 * say)
      shoulder.position.z = -drive * (0.012 + 0.011 * run) * (1 - b.load)
      // The arm swings from the shoulder, against the leg on its side,
      // further as the pace rises. A loaded arm hardly swings.
      const reach = lerp((0.179 + 0.18 * min(1, pace / 1.7) + 0.036 * brisk) * b.arms, 0.724, run) *
        (1 - 0.8 * b.load) * (1 + b.bias * d)
      shoulder.rotation.set(
        0.103 + 0.05 * gait + 0.066 * run + 0.55 * upright +
          drive * reach * armDrive + 0.024 * gait * pass + 0.53 * pump -
          slow * 0.084 -
          (aside ? 0.4 : 0.52) * say -
          0.268 * seated -
          0.018 * sin(breathing - d * 0.35) * still +
          still * ((will ? 0.014 : 0.075) * plant * d + 0.053 * ease) +
          rowing * (-0.464 - 0.51 * cos(stroke)),
        -d *
          (0.134 +
            roll +
            // Let the forearm pass outside the flap on the backswing.
            clear * (0.183 * still - 0.15 * gait * run) +
            (aside ? 0.22 : 0.6) * say +
            0.2 * seated +
            gait * forward * (0.13 + 0.196 * run)),
        d *
          (armOut +
            still * (0.026 * rest + 0.031 * poise * d) +
            ((0.022 + 0.136 * run) * gait - 0.88 * pump) * (1 - forward) +
            (aside ? 0.32 : 0.123) * say +
            lerp(0.209, 0.069, hang) * clear +
            0.069 * rowing + max(0, -d * corner) * 0.095 +
            0.02 * rock),
      )
      // Restore the complete joint frame after a grip, guard or recoil.
      // A previous solver can have rotated the elbow off its hinge.
      elbow.rotation.set(
        -0.245 -
          0.2 * tuck * (1 - 0.6 * gait) -
          still * (0.083 + 0.057 * ease + 0.076 * d * plant) +
          hang * (0.111 + 0.055 * d * plant) -
          1.14 * say -
          0.083 * open -
          gait * (b.elbow - 0.147 + 0.351 * bend + run * (0.752 + 0.194 * bend) - 0.05 * pass) -
          pump * (1.12 + 0.83 * bend - 0.43 * pass) -
          0.506 * seated -
          0.023 * sin(q * 1.24 - d * 0.51) -
          0.46 * rowing * (1 - cos(stroke)),
        0,
        0,
      )
      const trail = d * cos(phaseArm - 0.46 - run * 0.23 + 0.052 * poise)
      // A walking hand hangs loose with the fingers curled.
      const relax = 0.67 + 0.19 * hang + still * (0.064 * sin(breathing - d * 0.9) + 0.071 * d * rests) +
        gait * (1 - run) * (0.24 + 0.06 * trail) + gait * run * (0.088 * trail - 0.077 * forward)
      const curl = S.figures.fingerCurl * relax * (1 - 0.77 * open)
      grasp?.(min(1.04, curl + 0.43 * run + 0.6 * rowing), open)
      wrist.rotation.set(
        0.063 + 0.058 * hang + 0.25 * say - 0.36 * open + (0.158 - 0.068 * run) * gait * trail + 0.058 * slow,
        d * (0.22 + 0.6 * roll + 0.151 * hang + (aside ? 1.15 : 0.73) * open - (0.29 + 0.16 * run) * gait * forward),
        d * (-0.071 + 0.13 * open + 0.046 * gait * trail),
        'XYZ',
      )
      // Let the knuckles skim the cloth as the hand settles. Turn the
      // forearm out from the elbow and give the rest to the shoulder.
      if (still && !workshop && !holds[d] && !acting?.reacting && outer === 'none') {
        joint.set(0, -0.077, 0).applyQuaternion(wrist.quaternion).add(wrist.position)
          .applyQuaternion(elbow.quaternion).add(elbow.position)
          .applyQuaternion(shoulder.quaternion).add(shoulder.position)
        const room = hipWidth + arm * (0.017 + 0.022 * rest)
        const extra = min(0.145, max(0, room - Math.hypot(joint.x, 1.16 * joint.z)))
        const spread = d * still * (1 - say) * extra
        shoulder.rotation.y += 2.1 * spread
        shoulder.rotation.z += 1.42 * spread
      }
      limb.curl = curl
      if (bench) {
        const table = acting.table && d === tableHand
        restHand(limb, spine, hips, height, table, table ? beatHand : 0)
        grasp?.(S.figures.fingerCurl * (table ? 0.18 + 0.12 * beatHand : 0.36), table ? 0.42 : 0.14)
      }
    }
    if (stand && !sit && !acting?.reacting && action !== 'row') {
      const busy = (d, behind) => holds[d] ? 1 : behind ? 0 : min(1, 1.7 * speaking * handSay(d))
      stand(t, dt, limbs, still * (1 - rowing), busy, settleHand, speech)
    }
    if (!bench) for (const limb of limbs) if (holds[limb.d]) carryArm(limb, holds[limb.d], limb.d < 0 ? clearance : 0)
    for (const u of uprights) {
      const limb = u.bone.parent === limbs[0].wrist ? limbs[0] : limbs[1]
      standUp(u, hips, spine, limb, !bench && holds[limb.d])
    }
    // Raise the front of the work apron with the leading thigh.
    if (!acting?.planted && gown && !female && profile.apron !== 'none' && gait > 0)
      gown.rotation.x -=
        gait * max(0, -min(limbs[0].thigh.rotation.x, limbs[1].thigh.rotation.x) - 0.155) * 0.91
    if (t >= nextFace || !previous || t < nextFace - 0.09 || acting?.reacting) {
      let blink, dart, jaw
      if (M.glances) {
        // The eyes rest on one spot and then jump. Most looks come back near
        // the middle. A long jump often brings a blink with it.
        if (t >= eyes.next || t < eyes.at) {
          const n = ++eyes.n
          eyes.from = eyes.to
          eyes.to = (chance(n + 0.5) - 0.5) * (chance(n) < 0.45 ? 0.1 : chance(n) > 0.86 ? 0.74 : 0.4)
          eyes.up = (chance(n + 0.73) - 0.63) * (0.077 + 0.45 * abs(eyes.to))
          eyes.at = t
          eyes.next = t + 0.45 + 2.6 * chance(n + 0.25) ** 1.6
          if (abs(eyes.to - eyes.from) > 0.28 && chance(n + 0.75) < 0.5) eyes.shut = t
        }
        if (t >= eyes.blink || t < eyes.shut - 9) {
          eyes.shut = t
          // Now and then two blinks come together.
          eyes.blink =
            t + (chance(++eyes.blinks + 0.1) < 0.13 ? 0.34 : (1.9 + 4.4 * chance(eyes.blinks)) / traits.tempo)
        }
        const b = t - eyes.shut
        // Even a speaker drawn at half rate needs one fully closed frame.
        blink = b < 0 || b > 0.21 ? 0 : b < 0.055 ? b / 0.055 : min(1, (0.21 - b) / 0.108)
        dart =
          lerp(eyes.from, eyes.to, T.MathUtils.smoothstep(t - eyes.at, 0, 0.07)) *
            (aim || acting?.gaze != null ? 0.23 : 1 - 0.6 * speech) * (1 - eyes.inspect) +
          (0.64 + 0.32 * focus) * (wantYaw - eyes.yaw) +
          0.32 * eyes.yaw + 0.15 * corner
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
        (acting?.brow ?? 0.25 * speech + 0.77 * speaking + 0.68 * talk) + (focus ? focus * attention.brow : 0),
        jaw,
        acting?.smile ?? smile,
        true,
        acting?.emotion || '',
        { run, phase, turn, air, wet: self.wet?.hair, round: said?.round, press: said?.press, bite: said?.bite,
          preview: acting?.reset, up: eyes.pitch + eyes.elevation - 0.72 * eyes.inspect },
        gait,
      )
      nextFace = t + 1 / (will || speech > 0.1 || aim ? 30 : 17)
    }
    previous = true
    // Free gait lands at the end of each half turn. The City uses the
    // independent heel contact reported by its planted-foot solver.
    if (walking && speed > 0.15 && wasLeft !== phase < PI) return wasLeft ? 1 : -1
    return 0
  }
  self.update = update
  update(0, 0)
  previous = false
  // Measure the cloth now, so its folds and wear show from the first frame.
  root.traverse((o) => o.name === 'Costume' && fitWear(o, true))
  return self
}
