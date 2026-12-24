// The cloth of every costume, from photographs. photo-cloth.webp holds eight
// squares one above another, made by scripts/surfaces/make.mjs, and the card
// gets them as one stack, read by number:
//   0 broadcloth, 1 velvet, 2 linen, 3 leather, 6 knit: as in `kinds`
//   4 a figured damask, 5 folds that hang, 7 folds that bunch at a joint
// Red and green say how the surface leans to the right and upward. Blue is
// the tone, or the raised figure of the damask, or the height of a fold.
import { photographStack } from '../world/photographs.js'

const stack = { value: photographStack('photo-cloth.webp', 512, 8) }
export const addFabric = (shader) => void (shader.uniforms.clothStack = stack)

// Everything here is measured in metres on the costume in its binding pose,
// where garments hang straight down. Cloth is laid on from the front and
// from the side, and from above on shoulders and brims, and the three are
// blended where the body turns.
export const fabricPatterns = `
uniform highp sampler2DArray clothStack;
vec3 clothTap(vec2 p,vec2 dx,vec2 dy,vec2 size,float sheet){
  // The rows of a stack are counted from the top.
  vec2 k=vec2(1.,-1.)/size;
  vec3 t=textureGrad(clothStack,vec3(p*k,sheet),dx*k,dy*k).rgb;
  return vec3(2.*t.rg-1.,t.b);
}
// How big a square of each cloth is, how far its threads lean and how much
// its tone varies. The weave is drawn a little larger than life, so that it
// shows at speaking distance.
vec3 clothCut(float kind){
  return kind<.5 ? vec3(.3,.18,.5) : kind<1.5 ? vec3(.4,.24,.5) : kind<2.5 ? vec3(.24,.62,.42)
    : kind<3.5 ? vec3(.42,.6,.5) : vec3(.13,.8,.5);
}
`
// `lean` gathers the lean of the surface in the costume's own space, `tone`
// the change of colour, `figure` the raised part of a damask.
export const fabricFragment = `
   vec3 fx=dFdx(fabric), fy=dFdy(fabric), lean=vec3(0.);
   float tone=0., figure=1.;
   vec3 rest=normalize(vRest);
   vec3 share=rest*rest;
   share*=share;
   share/=share.x+share.y+share.z;
   // Half of those who wear velvet have it figured. Hats are plain.
   float figured=isVelvet*step(fract(vWorn.x*97.31),.5)*(1.-step(1.46,fabric.y));
   if(textile>.5&&footprint<.02){
     vec3 cut=clothCut(kind);
     vec2 s=vec2(cut.x);
     float raised=0.;
     if(share.x>.02){
       vec3 t=clothTap(fabric.zy,fx.zy,fy.zy,s,kind);
       if(figured>.5){vec3 d=clothTap(fabric.zy,fx.zy,fy.zy,vec2(.17,.255),4.);t.rg+=1.1*d.rg;raised+=share.x*d.b;}
       lean.zy+=share.x*t.rg;tone+=share.x*t.b;
     }
     if(share.z>.02){
       vec3 t=clothTap(fabric.xy,fx.xy,fy.xy,s,kind);
       if(figured>.5){vec3 d=clothTap(fabric.xy,fx.xy,fy.xy,vec2(.17,.255),4.);t.rg+=1.1*d.rg;raised+=share.z*d.b;}
       lean.xy+=share.z*t.rg;tone+=share.z*t.b;
     }
     if(share.y>.02){
       vec3 t=clothTap(fabric.xz,fx.xz,fy.xz,s,kind);
       if(figured>.5){vec3 d=clothTap(fabric.xz,fx.xz,fy.xz,vec2(.17,.255),4.);t.rg+=1.1*d.rg;raised+=share.y*d.b;}
       lean.xz+=share.y*t.rg;tone+=share.y*t.b;
     }
     lean*=cut.y*lookWeave;
     tone=(tone-.5*step(.001,tone))*2.*cut.z*lookWeave;
     figure=mix(1.,raised,figured);
   }
   // Folds. Long, shallow ones hang down the cloth between the joints; a
   // body that is padded and buttoned shows few, and a hat of stiffened felt
   // none. Where cloth bunches at the elbow, armpit, knee, waist and cuff
   // short rolls run round the limb. Both are seen from the front and the
   // side like the weave, and are worked out beforehand.
   float torso=smoothstep(.96,1.04,fabric.y)*(1.-smoothstep(.15,.2,abs(fabric.x)));
   float drape=woven*lookCreases*(1.-.6*vWorn.z)*(1.-.62*torso)*(1.-share.y)*(1.-smoothstep(1.4,1.46,fabric.y));
   float gather=vWorn.z*textile*lookCreases*(1.-.6*share.y);
   float valley=0., crest=0.;
   if(textile>.5&&footprint<.03){
     float side=share.x/(share.x+share.z+.0001);
     side=smoothstep(.1,.9,side);
     vec3 h=vec3(0.),g=vec3(0.),leanH=vec3(0.),leanG=vec3(0.);
     const vec2 hangs=vec2(.56,1.3), rolls=vec2(.27,.27);
     if(side>.01){
       vec3 t=clothTap(fabric.zy+vec2(.21,.3),fx.zy,fy.zy,hangs,5.);
       h+=side*t;leanH.zy+=side*t.rg/hangs;
       if(gather>.02){t=clothTap(fabric.zy,fx.zy,fy.zy,rolls,7.);g+=side*t;leanG.zy+=side*t.rg/rolls;}
     }
     if(side<.99){
       vec3 t=clothTap(fabric.xy,fx.xy,fy.xy,hangs,5.);
       h+=(1.-side)*t;leanH.xy+=(1.-side)*t.rg/hangs;
       if(gather>.02){t=clothTap(fabric.xy+.11,fx.xy,fy.xy,rolls,7.);g+=(1.-side)*t;leanG.xy+=(1.-side)*t.rg/rolls;}
     }
     lean+=.52*drape*leanH+.34*gather*leanG;
     crest=1.5*drape*(h.b-.5);
     valley=gather*smoothstep(.55,.0,g.b)+.5*drape*smoothstep(.3,.0,h.b);
   }
   float girth=(fabric.x+fabric.z)*7.;
`
