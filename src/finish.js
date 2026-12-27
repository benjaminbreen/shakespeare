import * as T from 'three'
import { card } from './world/budget.js'
import { S } from './settings.js'
import { air as far } from './world/radiance.js'
import { depthTerms, trueDepth } from './world/true-depth.js'
import { lamplight, lampHaze } from './world/lanterns.js'
import { unroll } from './world/unroll.js'
import { during, fromAbove } from './world/cutaway.js'

// What the picture is focused on. The camera sets these every frame: the
// distance in metres from it to the subject, how far the lens is open, 0..1
// for a talk and up to 2 for a close look, and how far the street behind is
// hushed: darker and less coloured, for listening. `lift` puts more light on
// what is in focus, for something small in the shade (src/ideas/).
export const lens = { distance: 0, amount: 0, hush: 0, lift: 0 }

// The last frame drawn, kept so a pointer can ask what lies under it.
let probe = null
// Metres from the camera to the surface under a point of the canvas, in CSS
// pixels from its top-left corner. Null for the sky, in light quality, or
// before the first frame.
export function depthAt(x, y, sync = false) {
  return probe ? probe.depth(x, y, sync) : null
}
// The line of sight through the same point, with the camera last drawn.
export function rayAt(x, y) {
  return probe ? probe.ray(x, y) : null
}
// Was a point of the world hidden in the last frame drawn, behind something
// at least `margin` metres nearer the camera. False when it cannot be told:
// off the picture, in light quality, or before the first frame.
export function coveredAt(point, margin = 0.5, sync = false) {
  return probe ? probe.covered(point, margin, sync) : false
}
// How many frames have been drawn. A caller that asks about the last frame
// can tell from this whether it is a new one.
export let drawn = 0
// What draws on top of the finished picture, each fn(renderer, camera), and
// what it may need to know of the frame beneath: its depth, which is null in
// light quality, and how to turn that depth into metres (`common`, below).
export const over = new Set()
export const under = { depth: null, clipRange: new T.Vector2(), clipTerms: new T.Vector2(), frustum: new T.Vector2(), pixel: new T.Vector2() }
if (location.search.includes('check'))
  window.finishCheck = {
    lens,
    depthAt: (x, y) => depthAt(x, y, true),
    rayAt,
    coveredAt: (point, margin) => coveredAt(point, margin, true),
  }

// Perspective depth is the distance along the view axis. The ray for each
// pixel has its forward component set to one in camera space.
const common = `
varying vec2 tex;
uniform sampler2D picture, depth;
uniform vec2 pixel, clipRange, clipTerms;
float distanceAt(vec2 p){
  float d=textureLod(depth,p,0.).x;
  return clipRange.x/(clipTerms.x+clipTerms.y*d);
}
`

// A single small buffer carries light scattered along the line of sight (A)
// and the soft sources of glare (RGB). Reuse the sun's PCF comparison map.
// No second view of the street or floating transparent planes.
const scatter = unroll(
  common +
  `
uniform highp sampler2DShadow sunDepth, farSun;
uniform mat3 toShadow, toFar;
uniform vec3 origin, farOrigin;
uniform float sunPower, farShare;

vec3 bright(vec2 offset){
  // Flames and lit glass stand far above paper white. Hold back a single
  // glittering pixel, which would flash as the camera moves.
  vec3 c=texture2D(picture,tex+pixel*offset).rgb;
  if(!(c.r+c.g+c.b<1e4)) return vec3(0.);
  c=min(c,vec3(3.4));
  float y=dot(c,vec3(.24,.68,.08));
  return c*smoothstep(.62,1.35,y+.12*max(c.r,c.b));
}
void main(){
  vec3 light=.25*(bright(vec2(1.,1.))+bright(vec2(-1.,1.))+
                  bright(vec2(-1.,-1.))+bright(vec2(1.,-1.)));
  float visibility=0.;
  if(sunPower>.002){
    // Stop at the first solid surface. Past the edge of the sun's shadow
    // map read the far one, so that light falls through the whole street.
    // A static interleaved pattern breaks up steps without flickering or
    // keeping last frame's silhouettes.
    vec3 look=vec3(tex*2.-1.,1.);
    vec3 ray=toShadow*look, farRay=toFar*look;
    float reach=min(mix(29.,72.,farShare),distanceAt(tex));
    float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
    for(int i=0;i<20;i++){
      float t=(float(i)+jitter)*(1./20.)*reach;
      vec3 p=origin+ray*t;
      float edge=smoothstep(.445,.5,max(abs(p.x-.5),abs(p.y-.5)));
      float seen=edge<1.?texture(sunDepth,p):0.;
      float beyond=.5;
      if(edge>0. && farShare>0.) beyond=mix(.5,texture(farSun,farOrigin+farRay*t),farShare);
      visibility+=mix(seen,beyond,edge);
    }
    visibility*=1./20.;
  }
  gl_FragColor=vec4(light,visibility);
}`)

// How much of the sky and the street round it a surface has lost to what
// stands close by: under a jetty or a stall, behind a post, at the foot of a
// wall, round a pair of shoes. Worked out at half size from the depth alone.
// Sixteen neighbouring pixels each look twelve ways of their own, and the
// next pass averages the sixteen, which leaves no pattern.
const sink = unroll(
  common +
  `
uniform float focus;
uniform vec2 frustum;
const float order[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
vec3 viewAt(vec2 p){return vec3((p*2.-1.)*frustum,-1.)*distanceAt(p);}
void main(){
  vec2 at=(floor(gl_FragCoord.xy)*2.+.5)*pixel;
  vec3 p=viewAt(at);
  float d=-p.z;
  gl_FragColor=vec4(0.,min(d,6e4),0.,1.);
  if(d>75.) return;
  // The nearer neighbour on each side lies on the same surface.
  vec3 l=p-viewAt(at-vec2(pixel.x,0.)),r=viewAt(at+vec2(pixel.x,0.))-p;
  vec3 b=p-viewAt(at-vec2(0.,pixel.y)),t=viewAt(at+vec2(0.,pixel.y))-p;
  vec3 n=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(b.z)<abs(t.z)?b:t));
  float wide=min(1.15/(d*focus),.19), metres=wide*d*focus;
  ivec2 c=ivec2(gl_FragCoord.xy)&3;
  float k=(order[c.y*4+c.x]+.5)*.0625, sum=0.;
  for(int i=0;i<12;i++){
    float far=(float(i)+k)*(1./12.), turn=float(i)*2.39996+k*6.28318;
    vec2 q=at+vec2(cos(turn)*pixel.x/pixel.y,sin(turn))*far*wide;
    if(any(lessThan(q,vec2(0.)))||any(greaterThan(q,vec2(1.)))) continue;
    vec3 v=viewAt(q)-p;
    float len=dot(v,v);
    sum+=max(0.,dot(v,n)*inversesqrt(len+1e-5)-.09)*max(0.,1.-len/(metres*metres));
  }
  gl_FragColor.r=min(1.,sum*(1./12.)*3.1)*(1.-smoothstep(38.,75.,d));
}`)
const settleSink = unroll(`
uniform sampler2D sunk;
uniform vec2 blurAxis;
void main(){
  ivec2 at=ivec2(gl_FragCoord.xy), edge=textureSize(sunk,0)-1, dir=ivec2(blurAxis);
  float d=texelFetch(sunk,at,0).g, sum=0., all=0.;
  for(int i=-2;i<2;i++){
    vec2 s=texelFetch(sunk,clamp(at+dir*i,ivec2(0),edge),0).rg;
    float w=max(.0001,1.-abs(s.g-d)/(.02+.06*d));
    sum+=w*s.r;
    all+=w;
  }
  gl_FragColor=vec4(sum/all,d,0.,1.);
}`)

// One step of a reflected ray (paving, below).
const step = `
  {
    vec3 q=p+r*high;
    vec2 uv=projected(q);
    float edge=max(abs(uv.x-.5),abs(uv.y-.5));
    if(q.z>-.1||edge>.498) return colour;
    if(distanceAt(uv)<-q.z){
      ${`{
        float mid=.5*(high+low);
        vec3 hit=p+r*mid;
        if(distanceAt(projected(hit))<-hit.z) high=mid;
        else low=mid;
      }`.repeat(3)}
      q=p+r*high;
      uv=projected(q);
      float gap=abs(distanceAt(uv)+q.z);
      float valid=(1.-smoothstep(.22,1.7+high*.17,gap))*(1.-smoothstep(.42,.5,edge));
      float amount=gloss*valid;
      vec2 dy=vec2(0.,pixel.y*1.56);
      vec3 bounce=(texture2D(picture,uv).rgb*2.+texture2D(picture,uv-dy).rgb+texture2D(picture,uv+dy).rgb)*.25;
      return mix(colour,bounce,amount);
    }
    low=high;
    high=high*1.67+.095;
  }`
const shade = unroll(
  common +
  lampHaze +
  `
uniform sampler2D sunk, aureole;
uniform float murk;
// Read the half-sized picture back at full size without crossing an edge.
float sunkAt(float d){
  vec2 c=(gl_FragCoord.xy-.5)*.5, f=fract(c);
  ivec2 at=ivec2(c), edge=textureSize(sunk,0)-1;
  float sum=0., all=0.;
  for(int i=0;i<2;i++) for(int j=0;j<2;j++){
    vec2 s=texelFetch(sunk,min(at+ivec2(i,j),edge),0).rg;
    float w=(i==0?1.-f.x:f.x)*(j==0?1.-f.y:f.y)*max(.002,1.-abs(s.g-d)/(.02+.06*d))+1e-5;
    sum+=w*s.r;
    all+=w;
  }
  return sum/all;
}
uniform float focus, weight, sunPower, farShare;
uniform sampler2D pupil;
uniform float hdr;
uniform bool dense;
uniform float exposure, contrast, saturation, shafts, bloom, mirror, vignette, grainAmount;
uniform sampler2D veil;
uniform vec3 sunColour;
uniform vec3 sunView;
uniform sampler2D drift;
uniform float movingShade;
uniform vec2 frustum;
uniform mat3 viewToWorld;
uniform vec3 eye;
uniform float street, rain, seconds;
uniform vec2 focal;
uniform highp sampler3D roomField;
uniform vec3 lowCorner, roomScale;
uniform vec4 lens; // where a room at an angle to the axes stands, and its turn
uniform vec4 threshold;
uniform float evening, night, lamps, flicker;

// How much blur a surface this many metres away wants, as a share of the
// widest blur. Nothing within about 15% of the subject's distance. What
// stands in front of the subject is softened far less than what lies behind.
float blurAt(float metres){
  float behind=1.-focal.x/metres;
  float before=focal.x/metres-1.;
  return metres>focal.x ? smoothstep(.13,.72,behind) : .35*smoothstep(.18,1.2,before);
}
vec2 projected(vec3 p){
  return .5-.5*p.xy/(p.z*frustum);
}
// A drop sends a short train of rings across the water. Keep the
// centre and the time of impact fixed in world coordinates as Will moves.
vec2 rings(vec2 p, float time) {
  vec2 cell=floor(p);
  vec3 h=fract(vec3(cell.xyx)*vec3(.1031,.1030,.0973));
  h+=dot(h,h.yzx+33.33);
  vec3 seed=fract((h.xxy+h.yzz)*h.zyx);
  float t=fract(time+seed.x);
  vec2 delta=fract(p)-.5-.32*(seed.yz-.5);
  float r=length(delta);
  float x=(r-t*.46)*52.;
  float wave=sin(x)*exp(-.054*x*x)*(1.-smoothstep(.08,.73,t));
  return delta*(wave/max(.04,r));
}
// Trace only damp pavement. If a reflection leaves the picture, keep
// the diffuse sky already painted by the material. No mirror camera.
vec3 paving(vec3 colour,vec3 view,float d,float film,float level){
  vec3 p=view*d;
  vec3 world=eye+viewToWorld*p;
  // Only level ground holds water, not a wall or the edge of a figure.
  if(level<.93 || d>26.) return colour;
  vec3 up=vec3(0.,1.,0.)*viewToWorld;
  float glancing=1.-clamp(-dot(normalize(view),up),0.,1.);
  // How much the water can show, before a step is taken to find what it is.
  float gloss=(.13+.51*glancing*glancing)*film*(1.-smoothstep(15.,26.,d));
  if(gloss<.018) return colour;
  vec2 ripples=.014*vec2(sin(dot(world.xz,vec2(31.,23.))),sin(world.z*54.+.54*sin(28.*world.x)));
  vec2 drop=vec2(0.);
  if(rain>.03 && d<13. && film>.1){
    drop=(rings(world.xz*2.12,seconds*1.27)+rings(world.zx*2.67+19.2,seconds*1.63).yx)
        *rain*film*(1.-smoothstep(6.,13.,d));
    colour+=vec3(.073,.091,.11)*dot(drop,drop)*(1.-night*.79);
  }
  vec2 tilt=ripples*(1.-.64*film)+drop*.071;
  vec3 r=reflect(view,normalize(up+vec3(tilt.x,0.,tilt.y)*viewToWorld));
  float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
  float low=0., high=.10+.19*jitter;
  // Each step looks further than the last. At the first thing met, halve the
  // last step three times to find its edge.
  ${step.repeat(10)}
  return colour;
}
// On a tilted surface the two slopes cancel. A foreground silhouette
// hides one of them. Reject the pair together or the remaining slope
// paints a dark halo along the outline. Keep the reach local in metres
// even when one pixel covers a wide patch of street.
float slice(vec2 dir,float z,float lengthInPixels) {
  vec2 offset=dir*lengthInPixels*pixel;
  vec2 dz=z-vec2(distanceAt(tex+offset),distanceAt(tex-offset));
  float radius=max(.0001,z*lengthInPixels*pixel.y*focus);
  float span=max(abs(dz.x),abs(dz.y));
  float w=1.-smoothstep(min(.15,2.2*radius),min(.42,8.*radius),span);
  vec2 s=dz*inversesqrt(dz*dz+radius*radius);
  return clamp(w*(s.x+s.y)-.06,0.,1.);
}
void main(){
  float d=distanceAt(tex);
  vec4 sampleColour=texture2D(picture,tex);
  vec3 daylight=sampleColour.rgb;
  if(!(daylight.r+daylight.g+daylight.b<1e4)) daylight=vec3(0.);
  vec3 view=vec3((tex*2.-1.)*frustum,-1.);
  vec3 spot=viewToWorld*(view*d);
  float level=abs(normalize(cross(dFdx(spot),dFdy(spot))).y);
  if(street>.5 && mirror>.5 && sampleColour.a<.96) daylight=paving(daylight,view,d,1.-sampleColour.a,level);
  // A single dark neighbour scarcely shifts the mean, even at a hard
  // edge. Limit sharpening by the full contrast across the same taps so
  // a strand of hair against the sky gets no light or dark fringe.
  vec2 dx=vec2(pixel.x,0.),dy=vec2(0.,pixel.y);
  vec3 left=texture2D(picture,tex-dx).rgb, right=texture2D(picture,tex+dx).rgb;
  vec3 down=texture2D(picture,tex-dy).rgb, up=texture2D(picture,tex+dy).rgb;
  vec3 detail=daylight-.25*(left+right+down+up);
  vec3 low=min(daylight,min(min(left,right),min(down,up)));
  vec3 high=max(daylight,max(max(left,right),max(down,up)));
  float edge=dot(high-low,vec3(.24,.68,.08));
  daylight+=clamp(detail,-daylight*.11,daylight*.14)*(.32*(1.-smoothstep(.045,.18,edge)));
  vec3 world=eye+viewToWorld*(view*d);
  // Project slow cloud shadows back along the sun ray. Roofs and paving
  // share one patch of light even when they stand several storeys apart.
  if(movingShade>.001 && d<113.){
    vec3 ray=viewToWorld*sunView;
    vec2 ground=world.xz-world.y*ray.xz/max(.24,ray.y);
    vec2 uv=ground*.0065-vec2(.0047,.0017)*seconds;
    float cloud=smoothstep(.26,.65,textureLod(drift,uv,1.).b);
    float lit=smoothstep(.062,.29,dot(daylight,vec3(.25,.66,.09)));
    float light=(.43-cloud)*lit*(1.-smoothstep(59.,113.,d))*movingShade;
    daylight*=vec3(1.)+light*vec3(.43,.314,.161);
  }
  vec2 plan=world.xz-lens.xy;
  vec3 uvw=(vec3(plan.x*lens.z-plan.y*lens.w,world.y,plan.y*lens.z+plan.x*lens.w)-lowCorner)*roomScale;
  if(roomScale.x>0. && all(greaterThan(uvw,vec3(0.))) && all(lessThan(uvw,vec3(1.)))){
    // Light is sampled in the same space as the walls, even on moving cloth.
    vec4 light=textureLod(roomField,uvw,0.);
    // Scatter a little of the nearest flame into the darker materials,
    // even when its source is outside the four live light slots.
    float pool=light.b*lamps*(1.+.048*flicker*sin(5.*seconds+world.x*.84+world.z*.37));
    float sky=light.g*(1.-evening*.77);
    vec3 tint=mix(vec3(.71,.75,.82),vec3(.45,.50,.65),night);
    tint+=sky*vec3(.46,.54,.69)+pool*mix(vec3(.49,.246,.065),vec3(1.08,.49,.095),evening);
    // The high windows in the great halls cast a cool wash above the
    // reach of the fires. Courtyards have a partial mask in this field.
    float enclosed=smoothstep(.83,.99,light.a);
    tint+=enclosed*(sky*(1.-.36*rain)*vec3(.21,.31,.44)
       +pool*vec3(.16,.105,.051)-vec3(.123,.107,.074));
    if(threshold.w>=0.){
      // Light spills in as the door swings. In a closed room the only
      // cool light comes through the panes, including on moving figures.
      vec3 toDoor=(world-threshold.xyz)*vec3(.295,.46,.295);
      float entry=max(0.,1.-dot(toDoor,toDoor))*threshold.w;
      float day=1.-evening*.83;
      float window=light.g*(1.-rain*.27);
      // Keep the indirect light cool where only the sky is visible.
      // Let local flames warm the table and faces under a darker ceiling.
      float height=uvw.y;
      float under=1.-smoothstep(.59,.92,height);
      float floorBounce=.13*(1.-smoothstep(.19,.50,height));
      tint=mix(vec3(.58,.665,.82),vec3(.27,.345,.55),night)*(.78+.22*under);
      tint+=vec3(.74,.87,1.01)*(window+.6*entry*entry)*day;
      tint+=vec3(.18,.35,.72)*night*(window+entry);
      tint+=vec3(1.,.64,.24)*floorBounce*(.3+window*day+.48*pool);
      tint+=mix(vec3(.46,.28,.087),vec3(1.18,.57,.16),evening)*pool;
    }
    float mid=1.-smoothstep(.42,.96,max(daylight.r,max(daylight.g,daylight.b)));
    daylight+=light.a*mid*pool*mix(vec3(.006,.0025,.0008),vec3(.022,.007,.0014),evening);
    tint*=1.-min(.74,light.r*.61*weight);
    daylight*=mix(vec3(1.),tint,light.a*(.30+.70*mid));
  }
  float occlusion=0.;
  if(weight>.001 && d<clipRange.y*.97){
    // The finest creases, a pixel or two wide, are found at full size.
    occlusion=slice(vec2(.924,.383),d,1.86)+slice(vec2(-.383,.924),d,1.86);
    occlusion=min(.6,occlusion*.24)*(1.-.72*smoothstep(33.,99.,d));
    // Sun reaches into most hollows, and haze lies in front of the far ones.
    float lit=dot(daylight,vec3(.24,.68,.08));
    float hollow=sunkAt(d)*(1.-.5*smoothstep(.3,1.1,lit))*exp(-2.*max(murk*murk,2.6e-5)*d*d);
    occlusion=1.-(1.-occlusion)*(1.-hollow);
  }

  // Four narrow taps put the shafts in focus. Spread the brightest details
  // over a wider angle to soften backlit roof edges and pool the lamplight.
  vec2 v=vec2(.00265*pixel.x/pixel.y,.00265);
  vec4 light=vec4(0.);
  vec3 broad=vec3(0.), halo=vec3(0.);
  if(shafts*sunPower>.002 || bloom>.001){
    light=.25*(textureLod(veil,tex+v,0.)+textureLod(veil,tex-v,0.)+
      textureLod(veil,tex+vec2(v.x,-v.y),0.)+textureLod(veil,tex+vec2(-v.x,v.y),0.));
    if(bloom>.001){
      vec2 u=v*4.7;
      broad=.25*(textureLod(veil,tex+vec2(u.x,0.),0.).rgb+textureLod(veil,tex-vec2(u.x,0.),0.).rgb+
        textureLod(veil,tex+vec2(0.,u.y),0.).rgb+textureLod(veil,tex-vec2(0.,u.y),0.).rgb);
      if(hdr>.5) halo=textureLod(aureole,tex,0.).rgb;
    }
  }
  daylight*=1.-vec3(.91,.837,.74)*occlusion*weight;
  float facing=max(0.,dot(normalize(view),sunView));
  float phase=.29+2.25*pow(facing,4.)+1.42*pow(facing,22.);
  // Recompute path length here at full resolution. A shoulder in the
  // foreground can never pick up a long shaft from the street behind it.
  float path=min(mix(29.,72.,farShare),d)*length(view);
  // In a street the smoke hides what is farther off. In open country the
  // woods a mile away are seen through the same bright air as the near ones.
  float open=farShare*(1.-smoothstep(.0011,.0031,murk))*step(d,clipRange.y*.96);
  float falloff=max(open,1.-smoothstep(56.,mix(160.,300.,farShare),d));
  float extinction=min(.9,(1.-exp(-path*mix(.0037,.0023,farShare)))*sunPower*falloff*shafts);
  daylight*=1.-extinction;
  daylight+=extinction*(vec3(.057,.106,.204)+sunColour*phase*light.a);
  // Lanterns glow in the damp air, more in mist, and what stands before
  // them covers the glow.
  if(lampSum.x>0.) daylight+=lampAir(eye,normalize(viewToWorld*view),d*length(view))*min(.012,.45*murk);
  vec3 glare=(.066*light.rgb+.043*broad+halo*mix(.09,.5,evening*evening))*bloom;
  daylight+=glare*max(vec3(0.),1.-.62*daylight);
  daylight*=exposure*mix(1.,textureLod(pupil,vec2(.5),0.).r,hdr);
  // Roll off the top of the curve before display conversion. Leave the
  // pigments in cloth and signs intact and gently pull bright reds in.
  // With a high range the curve starts lower and never quite clips, so
  // sunlit limewash keeps its grain and a flame its colour.
  // Rolling each channel off alone would bleach a gold sky to white, so
  // most of the curve is applied to the colour as a whole.
  vec3 excess=max(daylight-mix(.765,.58,hdr),vec3(0.));
  vec3 rolled=daylight-excess*excess/(excess+mix(.53,.47,hdr));
  float peak=max(max(daylight.r,daylight.g),max(daylight.b,1e-4));
  float over=max(peak-.58,0.);
  daylight=mix(rolled,daylight*(peak-over*over/(over+.47))/peak,.62*hdr);
  vec3 c=sRGBTransferOETF(vec4(max(daylight,vec3(0.)),1.)).rgb;
  float l=dot(c,vec3(.24,.68,.08));
  c+=vec3(.012,.022,.041)*(1.-smoothstep(.06,.43,l));
  c+=.72*contrast*c*(1.-c)*(c-.41);
  c=max(vec3(0.),mix(vec3(dot(c,vec3(.24,.68,.08))),c,saturation));
  vec2 q=tex-.5;
  c*=1.-min(1.,.39*vignette*dot(q,q)*dot(q,q));
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy+mod(floor(seconds*24.),256.)*vec2(17.,31.),vec2(.0671,.00584))))-.5;
  c+=vec3(.011,.010,.009)*grain*grainAmount;
  // With the lens open the next pass blurs this picture. Alpha carries the
  // blur each pixel wants, and the colour, as light, is weighted by it.
  // The smaller copies of the buffer then hold the street without the
  // sharp figure standing in it.
  if(focal.y>0.){
    float share=mix(.03125,1.,blurAt(d*length(view)));
    gl_FragColor=vec4(c*c*share,share);
  } else gl_FragColor=vec4(c,1.);
}`)

// One gathering pass over the graded picture. A pixel looks no further than
// its own blur, so the street does not smear over a sharp figure. A tap
// counts only as far as its own blur reaches, and the weighted buffer keeps
// the figure out of the taps, so the figure does not leak into the street.
// Taps read a smaller copy of the buffer when they stand far apart.
const soften = unroll(`
varying vec2 tex;
uniform sampler2D sharp;
uniform vec2 pixel;
uniform float reach, grainAmount, hush, lift, seconds;
const int taps=36;
const mat2 turn=mat2(-.7373688,.6754903,-.6754903,-.7373688);
float spreadOf(float share){
  return max(0.,share-.03125)*reach/.96875;
}
void main(){
  vec4 here=textureLod(sharp,tex,0.);
  vec3 light=here.rgb/here.a;
  float size=spreadOf(here.a);
  if(size>.3){
    vec3 sum=light;
    float n=1.;
    float lod=max(0.,log2(size*.295));
    vec2 dir=vec2(1.,0.);
    for(int i=1;i<36;i++){
      float r=sqrt(float(i)/float(taps))*size;
      dir=turn*dir;
      vec4 tap=textureLod(sharp,tex+dir*r*pixel,lod);
      float m=clamp(spreadOf(tap.a)-r+.5,0.,1.);
      sum+=tap.rgb*(m/max(tap.a,.0001));
      n+=m;
    }
    // Beside a sharp neighbour keep some of this pixel's own colour, which
    // holds the smoothed edge of the figure.
    vec2 h=.5*pixel;
    float around=.25*(textureLod(sharp,tex+h,0.).a+textureLod(sharp,tex-h,0.).a+
      textureLod(sharp,tex+vec2(h.x,-h.y),0.).a+textureLod(sharp,tex+vec2(-h.x,h.y),0.).a);
    float clear=clamp((around-.03125)/max(.001,here.a-.03125),0.,1.);
    light=mix(light,sum/n,smoothstep(.3,1.,clear));
  }
  if(lift>0.){
    // Only where it is dark, and round the middle of the picture. What is
    // lit already is left as it is, or a face by a lantern would shine.
    vec2 q=tex-vec2(.5,.56);
    float dark=1.-smoothstep(.0,.2,dot(light,vec3(.24,.68,.08)));
    light*=1.+lift*dark*(1.-.6*smoothstep(.05,.8,here.a))*(1.-smoothstep(.04,.42,dot(q,q)));
  }
  vec3 c=sqrt(light);
  if(hush>0.){
    // What is out of focus sinks towards umber, but keeps its lights.
    float off=hush*smoothstep(.04,.8,here.a);
    float l=dot(c,vec3(.24,.68,.08));
    vec3 dim=mix(vec3(l),c,.42)*mix(vec3(.30,.27,.27),vec3(1.04,.90,.70),smoothstep(.45,.98,l));
    vec2 q=tex-.5;
    c=mix(c,dim,off)*(1.-hush*.62*smoothstep(.10,.52,dot(q,q)*1.35));
  }
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy+mod(floor(seconds*24.),256.)*vec2(17.,31.),vec2(.0671,.00584))))-.5;
  c+=vec3(.011,.010,.009)*grain*grainAmount;
  gl_FragColor=vec4(c,1.);
}`)

// A lantern in damp air wears a halo many times its own width. The smaller
// copies of the veil hold it, four taps to each. It is so soft that a
// picture an eighth of the size is enough.
const glow = unroll(`
varying vec2 tex;
uniform sampler2D veil;
void main(){
  vec3 halo=vec3(0.);
  vec2 grid=1./vec2(textureSize(veil,0));
  for(int i=0;i<3;i++){
    float lod=1.7+1.45*float(i);
    vec2 e=grid*exp2(lod)*.62;
    halo+=(textureLod(veil,tex+e,lod).rgb+textureLod(veil,tex-e,lod).rgb+
      textureLod(veil,tex+vec2(e.x,-e.y),lod).rgb+textureLod(veil,tex+vec2(-e.x,e.y),lod).rgb)*(i==0?.10:i==1?.085:.065);
  }
  gl_FragColor=vec4(halo,1.);
}`)

// The eye opens in an alley and closes in the sun. Sixty-four points of the
// picture give the brightness it settles to; it moves there over a second or
// so. The sky counts for less than the street under it.
const meter = unroll(common + `
uniform sampler2D pupil;
uniform float settle, night, inside;
void main(){
  float sum=0., n=0.;
  for(int i=0;i<8;i++) for(int j=0;j<8;j++){
    vec2 p=(vec2(float(i),float(j))+.5)*.125;
    vec3 c=clamp(textureLod(picture,p,0.).rgb,vec3(0.),vec3(2.));
    vec2 q=p-vec2(.5,.45);
    float w=exp(-3.*dot(q,q))*(distanceAt(p)>clipRange.y*.68?.16:1.);
    sum+=w*log(.012+dot(c,vec3(.24,.68,.08)));
    n+=w;
  }
  float mean=exp(sum/n)-.012;
  float want=clamp(pow(.225/max(mean,.01),.7),.82,mix(mix(2.05,1.22,night),1.1,inside));
  float was=textureLod(pupil,vec2(.5),0.).r;
  gl_FragColor=vec4(vec3(was>.1 && was<9.?mix(was,want,settle):want),1.);
}`)

// Write one depth sample into three bytes: its 24 bits, or, where depth is kept
// the other way round (world/true-depth.js), the first 24 of a float's. The far
// plane would round up past the last whole number a float holds, so cap it.
const sounding = `
uniform highp sampler2D depth;
uniform vec2 spot;
uniform float turned;
void main(){
  float d=textureLod(depth,spot,0.).x;
  highp uint n=turned>.5?floatBitsToUint(d)>>6u:uint(min(16777215.,d*16777215.+.5));
  gl_FragColor=vec4(float(n>>16u),float((n>>8u)&255u),float(n&255u),255.)/255.;
}`

export function finishingPass(renderer, light) {
  const deep = trueDepth(renderer), bits = new DataView(new ArrayBuffer(4))
  let target, small, mid, hollows, ring
  const size = new T.Vector2()
  const uniforms = {
    ...lamplight,
    focal: { value: new T.Vector2(1, 0) },
    sharp: { value: null },
    reach: { value: 0 },
    hush: { value: 0 },
    lift: { value: 0 },
    pupil: { value: null },
    settle: { value: 1 },
    inside: { value: 0 },
    sunk: { value: null },
    blurAxis: { value: new T.Vector2(1, 0) },
    aureole: { value: null },
    murk: { value: 0 },
    hdr: { value: 0 },
    farSun: far.farSun,
    farShare: { value: 0 },
    toFar: { value: new T.Matrix3() },
    farOrigin: { value: new T.Vector3() },
    spot: { value: new T.Vector2() },
    eye: { value: new T.Vector3() },
    viewToWorld: { value: new T.Matrix3() },
    street: { value: 0 },
    rain: { value: 0 },
    seconds: { value: 0 },
    roomField: { value: null },
    lowCorner: { value: new T.Vector3() },
    roomScale: { value: new T.Vector3() },
    lens: { value: new T.Vector4(0, 0, 1, 0) },
    threshold: { value: new T.Vector4(0, 0, 0, -1) },
    lamps: { value: 1 },
    flicker: { value: 1 },
    evening: { value: 0 },
    night: { value: 0 },
    picture: { value: null },
    depth: { value: null },
    veil: { value: null },
    sunDepth: { value: null },
    pixel: { value: new T.Vector2() },
    clipRange: { value: new T.Vector2() },
    clipTerms: { value: new T.Vector2() },
    turned: { value: 0 },
    focus: { value: 1 },
    dense: { value: false },
    weight: { value: 1 },
    sunPower: { value: 0 },
    drift: { value: null },
    movingShade: { value: 0 },
    sunColour: { value: light.color },
    toShadow: { value: new T.Matrix3() },
    origin: { value: new T.Vector3() },
    sunView: { value: new T.Vector3() },
    frustum: { value: new T.Vector2() },
    exposure: { value: 1 },
    contrast: { value: 1 },
    saturation: { value: 1 },
    shafts: { value: 1 },
    bloom: { value: 1 },
    mirror: { value: 1 },
    vignette: { value: 1 },
    grainAmount: { value: 1 },
  }
  const geometry = new T.PlaneGeometry(2, 2)
  function makePass(fragmentShader) {
    const pass = new T.Mesh(
      geometry,
      new T.ShaderMaterial({
        uniforms,
        depthTest: false,
        depthWrite: false,
        vertexShader: 'varying vec2 tex; void main(){tex=uv;gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader,
      }),
    )
    pass.frustumCulled = false
    return pass
  }
  const haze = makePass(scatter),
    pass = makePass(shade),
    blur = makePass(soften),
    sinking = makePass(sink),
    settling = makePass(settleSink),
    ringing = makePass(glow),
    reader = makePass(sounding),
    metering = makePass(meter)
  const screen = new T.Camera()
  const transform = new T.Matrix4()
  const scale = new T.Vector3()
  // The blur keeps weighted colours in a half-float buffer.
  const floats =
    renderer.extensions.has('EXT_color_buffer_half_float') || renderer.extensions.has('EXT_color_buffer_float')
  // Keep four samples at normal resolution. A large high-DPI buffer
  // still has two samples for silhouettes, with half the multisampled
  // colour and depth storage, unless the card is a quick one. That is
  // settled as the game opens: a change would have every program finished
  // again for the card.
  const crowded = (w, h) => {
    const ratio = renderer.getPixelRatio()
    return (ratio >= 1.42 && w * h > 1500000) || (ratio > 1.05 && w * h > 2100000)
  }
  const sheet = (w, h, dense) => new T.WebGLRenderTarget(w, h, {
    // Light above paper white is kept until the last pass, where the
    // card can draw to such a buffer.
    ...(floats ? { type: T.HalfFloatType } : { colorSpace: T.SRGBColorSpace }),
    samples: Math.min(dense ? card.samples : 4, renderer.capabilities.maxSamples),
    depthTexture: new T.DepthTexture(w, h, deep.ok ? T.FloatType : T.UnsignedIntType),
    generateMipmaps: false,
  })
  // Two single pixels, one to read while the other is written.
  const pupils = [0, 1].map(() => new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter }))
  let looked = -1, open = 0
  const stood = new T.Vector3()
  let box = null
  const dropBox = () => { box = null }
  const dom = renderer.domElement
  if (typeof addEventListener === 'function') {
    addEventListener('resize', dropBox)
    addEventListener('scroll', dropBox, { passive: true })
  }
  if (typeof ResizeObserver === 'function' && dom) new ResizeObserver(dropBox).observe(dom)
  const bounds = () => box || (box = dom.getBoundingClientRect())
  const gl = renderer.getContext?.()
  const hasPbo = Boolean(gl?.PIXEL_PACK_BUFFER && typeof gl.fenceSync === 'function' && typeof gl.getBufferSubData === 'function')
  function makeSlot() {
    if (!hasPbo) return null
    const pbo = gl.createBuffer()
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbo)
    gl.bufferData(gl.PIXEL_PACK_BUFFER, 4, gl.STREAM_READ)
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null)
    return { pbo, sync: null, pending: null, ready: null }
  }
  const depthSlot = makeSlot(),
    coverSlot = makeSlot()
  function dropSlot(slot) {
    if (!slot) return
    if (slot.sync) gl.deleteSync(slot.sync)
    slot.sync = null
    slot.pending = null
    slot.ready = null
  }
  function release() {
    dropSlot(depthSlot)
    dropSlot(coverSlot)
    box = null
    target?.dispose()
    small?.dispose()
    mid?.dispose()
    ring?.dispose()
    hollows?.forEach((t) => t.dispose())
    target = small = mid = hollows = ring = null
    uniforms.picture.value = uniforms.depth.value = uniforms.veil.value = uniforms.sharp.value = null
  }
  // The camera of the last frame, and one pixel to read a depth back through.
  const seen = { world: new T.Matrix4(), unproject: new T.Matrix4(), clip: new T.Matrix4(), near: 0, far: 0, drawn: false }
  const place = new T.Vector3()
  const point = new T.WebGLRenderTarget(1, 1, { depthBuffer: false, generateMipmaps: false })
  const bytes = new Uint8Array(4)
  const along = new T.Vector3()
  function note(camera) {
    seen.world.copy(camera.matrixWorld)
    seen.unproject.copy(camera.projectionMatrixInverse)
    seen.clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    drawn++
    seen.near = camera.near
    seen.far = camera.far
    seen.drawn = true
  }
  // The direction through a point of the canvas, in the camera's own space.
  // A view offset is already part of the projection.
  function sight(x, y) {
    const b = bounds()
    if (!seen.drawn || !b.width || !b.height || x < 0 || y < 0 || x > b.width || y > b.height) return null
    const u = x / b.width,
      v = 1 - y / b.height
    along.set(2 * u - 1, 2 * v - 1, 0.5).applyMatrix4(seen.unproject).normalize()
    return [u, v]
  }
  function decode(meta) {
    const n = (bytes[0] << 16) | (bytes[1] << 8) | bytes[2], k = meta.near / meta.far
    if (deep.ok) bits.setUint32(0, n << 6)
    const flat = meta.near / (deep.ok ? k + bits.getFloat32(0) * (1 - k) : 1 - (n / 16777215) * (1 - k))
    // The sky is drawn without depth and stays on the far plane.
    if (!(flat < meta.far * 0.97)) return null
    return flat / -meta.alongZ
  }
  function pollSlot(slot) {
    if (!slot?.sync) return
    const status = gl.clientWaitSync(slot.sync, 0, 0)
    if (status === gl.ALREADY_SIGNALED || status === gl.CONDITION_SATISFIED) {
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, slot.pbo)
      try {
        gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, bytes)
      } finally {
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null)
      }
      gl.deleteSync(slot.sync)
      slot.sync = null
      slot.ready = { ...slot.pending, value: decode(slot.pending) }
      slot.pending = null
    } else if (status === gl.WAIT_FAILED) {
      gl.deleteSync(slot.sync)
      slot.sync = null
      slot.pending = null
    }
  }
  function sampleTarget(u, v, slot, meta) {
    uniforms.spot.value.set(u, v)
    // Leave the frame's own count of draw calls as it was.
    const info = renderer.info,
      reset = info.autoReset,
      calls = info.render.calls,
      triangles = info.render.triangles
    info.autoReset = false
    try {
      renderer.setRenderTarget(point)
      renderer.render(reader, screen)
      if (slot) {
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, slot.pbo)
        try {
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, 0)
        } finally {
          gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null)
        }
        slot.sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
        slot.pending = meta
        gl.flush()
      } else {
        renderer.readRenderTargetPixels(point, 0, 0, 1, 1, bytes)
      }
    } finally {
      renderer.setRenderTarget(null)
      info.autoReset = reset
      info.render.calls = calls
      info.render.triangles = triangles
    }
  }
  probe = {
    depth(x, y, sync = false) {
      const at = target && sight(x, y)
      if (!at) return null
      const meta = { x, y, frame: drawn, near: seen.near, far: seen.far, alongZ: along.z }
      if (sync || !depthSlot) {
        sampleTarget(at[0], at[1], null, meta)
        return decode(meta)
      }
      pollSlot(depthSlot)
      const r = depthSlot.ready
      const fresh = r && Math.hypot(r.x - x, r.y - y) < 3 && drawn - r.frame <= 12
      if (!depthSlot.sync && (!fresh || r.frame !== drawn)) sampleTarget(at[0], at[1], depthSlot, meta)
      return fresh ? r.value : undefined
    },
    covered(pt, margin, sync = false) {
      if (!target || !seen.drawn) return false
      const b = bounds()
      const away = place.setFromMatrixPosition(seen.world).distanceTo(pt)
      place.copy(pt).applyMatrix4(seen.clip)
      if (Math.abs(place.x) > 1 || Math.abs(place.y) > 1 || place.z > 1) return false
      const x = ((place.x + 1) / 2) * b.width,
        y = ((1 - place.y) / 2) * b.height
      if (sync || !coverSlot) {
        const d = probe.depth(x, y, true)
        return d !== null && d < away - margin
      }
      pollSlot(coverSlot)
      const r = coverSlot.ready
      const hit = Boolean(r && drawn - r.frame <= 30 && r.value !== null && r.value < r.away - r.margin)
      // Reading back holds up the page, and an answer serves for some frames.
      if (!coverSlot.sync && !(r && drawn - r.frame < 5)) {
        const at = sight(x, y)
        if (at) sampleTarget(at[0], at[1], coverSlot, { away, margin, frame: drawn, near: seen.near, far: seen.far, alongZ: along.z })
      }
      return hit
    },
    ray(x, y) {
      if (!sight(x, y)) return null
      return {
        origin: new T.Vector3().setFromMatrixPosition(seen.world),
        direction: along.clone().transformDirection(seen.world),
      }
    },
  }
  // Paint over the finished picture, keeping what is there.
  function ontop(camera) {
    if (!over.size) return
    const clears = renderer.autoClear
    renderer.autoClear = false
    try {
      for (const paint of over) paint(renderer, camera)
    } finally {
      renderer.autoClear = clears
    }
  }
  const finish = (scene, camera, strength = 1, air = 1, lite = false, street = false, field, evening=0, night=0, rain=0, seconds=0, drift, movingShade=0) => {
    if (lite || !renderer.shadowMap.enabled) {
      if (target) release()
      during(renderer, scene, camera, () => renderer.render(scene, camera))
      under.depth = null
      // The ground leaves its wet film in the alpha for the passes below.
      // None of them runs here, and the page would show through the puddles.
      const gl = renderer.getContext()
      renderer.state.buffers.color.setClear(0, 0, 0, 1)
      gl.colorMask(false, false, false, true)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.colorMask(true, true, true, true)
      note(camera)
      ontop(camera)
      return
    }
    renderer.getDrawingBufferSize(size)
    const w = size.x,
      h = size.y
    const dense = crowded(w, h)
    if (!target || target.width !== w || target.height !== h || uniforms.dense.value !== dense) {
      release()
      uniforms.dense.value = dense
      target = sheet(w, h, dense)
      const stride = dense ? 5 : 4
      small = new T.WebGLRenderTarget(Math.ceil(w / stride), Math.ceil(h / stride), {
        type: floats ? T.HalfFloatType : T.UnsignedByteType,
        depthBuffer: false,
        generateMipmaps: floats,
        minFilter: floats ? T.LinearMipmapLinearFilter : T.LinearFilter,
      })
      hollows = [0, 1].map(() => new T.WebGLRenderTarget(Math.ceil(w / 2), Math.ceil(h / 2), {
        format: T.RGFormat, type: T.HalfFloatType, depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter,
      }))
      ring = new T.WebGLRenderTarget(Math.ceil(w / 8), Math.ceil(h / 8), { type: small.texture.type, depthBuffer: false })
      uniforms.aureole.value = ring.texture
      uniforms.picture.value = target.texture
      uniforms.depth.value = target.depthTexture
      uniforms.veil.value = small.texture
      uniforms.pixel.value.set(1 / w, 1 / h)
    }
    uniforms.clipRange.value.set(camera.near, camera.far)
    depthTerms(camera, deep.ok, uniforms.clipTerms.value)
    uniforms.turned.value = Number(deep.ok)
    const projection = camera.projectionMatrix.elements
    scale.set(1 / projection[0], 1 / projection[5], -1)
    uniforms.frustum.value.set(scale.x, scale.y)
    uniforms.focus.value = 2 * scale.y
    const P = S.picture
    uniforms.roomField.value = field?.map || null
    if (field) {
      const door = field.door
      if (door) uniforms.threshold.value.set(door.x, door.y, door.z, field.open)
      else uniforms.threshold.value.w = -1
      uniforms.lowCorner.value.copy(field.origin)
      uniforms.roomScale.value.copy(field.scale)
      uniforms.lens.value.set(...(field.lens || [0, 0, 1, 0]))
    } else uniforms.roomScale.value.setScalar(0)
    uniforms.evening.value = evening
    uniforms.night.value = night
    uniforms.lamps.value = S.light.lamps
    uniforms.flicker.value = S.light.flicker
    uniforms.weight.value = strength * P.shade
    // A room is seen whole from above, so its far corners are shown a little
    // lighter than they are to someone standing in it.
    const above = fromAbove()
    uniforms.exposure.value = P.exposure * (1 + 0.28 * above)
    uniforms.contrast.value = P.contrast
    uniforms.saturation.value = P.saturation
    uniforms.shafts.value = P.shafts
    uniforms.bloom.value = P.bloom
    uniforms.mirror.value = P.reflections ? 1 : 0
    uniforms.vignette.value = P.vignette * (1 - 0.6 * above)
    uniforms.grainAmount.value = P.grain
    const reset = renderer.info.autoReset
    try {
      renderer.setRenderTarget(target)
      during(renderer, scene, camera, () => deep.draw(camera, () => renderer.render(scene, camera)))
      note(camera)
      renderer.info.autoReset = false
      const shadow = light.shadow
      // The directional light uses an orthographic camera. This matrix
      // maps camera-space rays directly into shadow texture space.
      transform.multiplyMatrices(shadow.matrix, camera.matrixWorld).scale(scale)
      uniforms.viewToWorld.value.setFromMatrix4(camera.matrixWorld)
      uniforms.eye.value.setFromMatrixPosition(camera.matrixWorld)
      uniforms.street.value = Number(street)
      uniforms.rain.value = rain
      uniforms.seconds.value = seconds
      uniforms.drift.value = drift || null
      uniforms.movingShade.value = movingShade
      uniforms.toShadow.value.setFromMatrix4(transform)
      uniforms.origin.value.setFromMatrixPosition(transform)
      uniforms.sunView.value
        .subVectors(light.position, light.target.position)
        .transformDirection(camera.matrixWorldInverse)
      uniforms.sunPower.value = P.shafts ? air : 0
      uniforms.sunDepth.value = shadow.map.depthTexture
      uniforms.hdr.value = Number(floats)
      const distant = far.farSun.value ? far.farGrain.value.x : 0
      uniforms.farShare.value = distant
      if (distant) {
        transform.multiplyMatrices(far.farMatrix.value, camera.matrixWorld).scale(scale)
        uniforms.toFar.value.setFromMatrix4(transform)
        uniforms.farOrigin.value.setFromMatrixPosition(transform)
      }
      if (floats) {
        // Settle at once on the first frame and after a journey.
        const dt = seconds - looked
        const leapt = looked < 0 || dt < 0 || dt > 0.5 || stood.distanceToSquared(uniforms.eye.value) > 25
        uniforms.settle.value = leapt ? 1 : 1 - Math.exp(-dt * 1.7)
        uniforms.inside.value = Number(field?.map ? 1 : 0)
        looked = seconds
        stood.copy(uniforms.eye.value)
        uniforms.pupil.value = pupils[open].texture
        renderer.setRenderTarget(pupils[1 - open])
        renderer.render(metering, screen)
        open = 1 - open
        uniforms.pupil.value = pupils[open].texture
      }
      uniforms.murk.value = scene.fog?.density || 0
      if (floats && uniforms.weight.value > 0.001) {
        renderer.setRenderTarget(hollows[0])
        renderer.render(sinking, screen)
        uniforms.sunk.value = hollows[0].texture
        uniforms.blurAxis.value.set(1, 0)
        renderer.setRenderTarget(hollows[1])
        renderer.render(settling, screen)
        uniforms.sunk.value = hollows[1].texture
        uniforms.blurAxis.value.set(0, 1)
        renderer.setRenderTarget(hollows[0])
        renderer.render(settling, screen)
        uniforms.sunk.value = hollows[0].texture
      }
      if (air * P.shafts > 0.002 || P.bloom > 0.001) {
        renderer.setRenderTarget(small)
        renderer.render(haze, screen)
        if (floats && P.bloom > 0.001) {
          renderer.setRenderTarget(ring)
          renderer.render(ringing, screen)
        }
      }
      // In a conversation the graded picture goes to a buffer and a second
      // pass softens what lies off the subject. Otherwise nothing is added.
      const apart = Math.min(3.2, lens.amount * P.focus)
      if (apart > 0.004 && lens.distance > 0 && floats) {
        if (!mid) {
          mid = new T.WebGLRenderTarget(w, h, {
            depthBuffer: false,
            type: T.HalfFloatType,
            generateMipmaps: true,
            minFilter: T.LinearMipmapLinearFilter,
          })
          uniforms.sharp.value = mid.texture
        }
        uniforms.focal.value.set(lens.distance, 1)
        uniforms.grainAmount.value = 0
        renderer.setRenderTarget(mid)
        renderer.render(pass, screen)
        // The widest blur for a talk is a hundredth of the frame height.
        uniforms.hush.value = Math.min(1, lens.hush)
        uniforms.lift.value = Math.max(0, lens.lift)
        uniforms.reach.value = 0.01 * h * apart
        uniforms.grainAmount.value = P.grain
        renderer.setRenderTarget(null)
        renderer.render(blur, screen)
      } else {
        uniforms.focal.value.set(1, 0)
        renderer.setRenderTarget(null)
        renderer.render(pass, screen)
      }
      under.depth = target.depthTexture
      under.clipRange.copy(uniforms.clipRange.value)
      under.clipTerms.copy(uniforms.clipTerms.value)
      under.frustum.copy(uniforms.frustum.value)
      under.pixel.copy(uniforms.pixel.value)
      ontop(camera)
    } finally {
      renderer.setRenderTarget(null)
      renderer.info.autoReset = reset
    }
  }
  // Let the eye settle at once on the next frame.
  // A small target like the one the town is drawn to, for finishing programs
  // on before the first frame (game/warm.js).
  finish.scrap = () => {
    renderer.getDrawingBufferSize(size)
    return sheet(16, 16, crowded(size.x, size.y))
  }
  finish.afresh = () => (looked = -1)
  return finish
}
