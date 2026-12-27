// One material for every surface of a building. Plaster, timber, stone, brick,
// tile, thatch, glass, cloth and metal were a material and a shader each, so a
// row of houses was ten draws and a first visit waited for a dozen shaders.
// Here they are one shader. A corner of a mesh carries the number of its skin
// (`skin`), and a batch of several skins is drawn at once.
//
// The photographs that repeat at the same size lie one on another in two
// stacks, colour and relief, which take two of the card's sixteen places for
// textures in all. Timber, glass, cloth and lattice keep pictures of their own.
//
// `stocks().stone` and the others are this same material told to be stone
// throughout, for whatever is drawn with one skin: instances, wares that are
// picked up, and doors and lids that open.
import * as T from 'three'
import { paneSample } from './glazing.js'
import { vesselTone, vesselShine } from './oak.js'
import { abed } from '../world/lanterns.js'
import { lift, hang, unhung } from '../world/photographs.js'

// The first six are also their places in the stack.
export const skins = {
  plaster: 0, stone: 1, brick: 2, tiles: 3, shingles: 4, straw: 5, wood: 6, lime: 7,
  flags: 8, cloth: 9, lattice: 10, glass: 11, glow: 12, metal: 13, glaze: 14, base: 15,
}
export const layers = ['plaster', 'stone', 'brick', 'tiles', 'shingles', 'straw']
export const reliefs = layers.slice(0, 4)

// Tilt a normal by a height's slope across the screen (three's own bump
// mapping, which a material without a bump map leaves out).
export const rough = `
vec3 rough(vec3 at,vec3 n,vec2 slope,float face){
  vec3 sx=normalize(dFdx(at)),sy=normalize(dFdy(at));
  vec3 r1=cross(sy,n),r2=cross(n,sx);
  float det=dot(sx,r1)*face;
  return normalize(abs(det)*n-sign(det)*(slope.x*r1+slope.y*r2));
}
`
// Rain marks run down across courses. Key the broad stains to the building,
// not the repeating swatch. A second, steeper grain breaks up the wet line.
export const wallWeather = `
vec3 weatherWall(vec3 colour,vec3 p,float ground,sampler2D n,float rain,bool plaster){
  // Project diagonally as well as down, so sills and horizontal cut
  // stone have grain in both directions.
  vec2 uv=vec2(p.x+p.z,p.y+.71*p.z-.43*p.x);
  float wash=texture2D(n,uv*.163).r-.557;
  float run=texture2D(n,uv*vec2(.81,.052)).r-.557;
  float stain=texture2D(n,uv*vec2(.39,.68)).r-.557;
  float fleck=texture2D(n,uv*2.27).r-.557;
  float drip=smoothstep(.065,.26,-run-.42*wash+.24*fleck);
  float level=p.y-ground+.33*stain+.14*fleck;
  float foot=1.-smoothstep(-.12,max(.22,.86+1.6*wash+.25*drip),level);
  float green=foot*smoothstep(-.04,.2,stain+fleck*.55);
  if(plaster){
    float worn=smoothstep(.16,.32,-.37*run-.6*stain-.53*wash);
    colour=mix(colour,vec3(.64,.41,.22)*(.75+stain),worn*.48);
    // Soot gathers under each storey and thins out again above it.
    float storey=fract((p.y-ground-.12)*.36+.25*run);
    colour*=1.-.19*smoothstep(.45,.82,storey)*(1.-smoothstep(.82,1.,storey));
    // Newer limewash over a repair shows paler than the old coat.
    float mend=smoothstep(.1,.15,texture2D(n,uv*.093+.71).r-.557+.3*stain);
    colour=mix(colour,colour*1.1+.035,mend*.55);
    colour*=1.-drip*vec3(.1,.09,.075);
  }
  colour*=1.035+vec3(.44,.37,.26)*wash+.31*stain+.21*fleck;
  colour*=1.-drip*vec3(.22,.187,.15)*(1.+.44*rain);
  colour*=1.-foot*vec3(.46,.41,.39)-green*vec3(.175,.11,.197);
  return colour*(1.-rain*.098);
}
`

// Old tile and thatch: uneven firing and soot in broad patches, moss in
// the damp and a yellow-grey lichen where the sun dries it. Keyed to the
// building, like the wall stains, and shared with the far houses.
// The roof's own tint (the vertex colour the house design gives it) says how
// old it is. A light tint is a new roof and keeps the swatch's colour. A
// dark tint is an old one: soot and weather have taken its red to a dull
// brown. A tint with more green than red is a roof the moss has taken.
// The tint itself is multiplied in afterwards, as for every other surface.
export const roofWeather = `
vec3 weatherRoof(vec3 colour,vec3 p,sampler2D n,vec3 tint){
  vec2 uv=p.xz+vec2(.37*p.y,-.21*p.y);
  float broad=texture2D(n,uv*.071).r-.557;
  float blot=texture2D(n,uv*.31+.4).r-.557;
  float speck=texture2D(n,uv*1.9).r-.557;
  float worn=clamp((.93-dot(tint,vec3(.3333)))*2.9,0.,1.);
  float green=clamp((tint.g-tint.r)*9.,0.,1.);
  vec3 dull=vec3(dot(colour,vec3(.4,.42,.18)))*vec3(1.16,1.,.86);
  colour=mix(colour,dull,worn*.72);
  float moss=smoothstep(.05,.2,blot+.6*broad+.3*speck+.16*green);
  float lichen=smoothstep(.07,.16,speck-.5*blot+.05*green);
  colour*=1.+.55*broad+.2*blot;
  colour=mix(colour,vec3(.105,.13,.055)*(1.+speck),moss*(.34+.3*green));
  return mix(colour,vec3(.47,.44,.3),lichen*(.16+.2*green));
}
// The tint of the surface being drawn, white where it has none.
#if defined(USE_COLOR_ALPHA) || defined(USE_COLOR)
#define ROOF_TINT vColor.rgb
#else
#define ROOF_TINT vec3(1.)
#endif
`

// The light of a candle or rush in a room behind the window. A room is lit
// by one or two of them on a table, so the glass is brightest a little below
// its middle and falls away to a deep amber, no two rooms match, and by night
// half the households are abed. lanterns.js asks the same of `awake` for the
// light that a window throws on the street. Needs mortar (world position),
// lie, hours and fire; gives flame. Shared with the far houses
// (west/skyline.js).
export const candle = `
       float storey=(mortar.y-texture2D(lie,vec2((mortar.x+512.)/512.,.5)).r+.35)/2.9;
       float wick=fract(floor(storey)*.618034+floor((mortar.x+mortar.z)*.156)*.754878);
       float awake=1.-.95*smoothstep(.8,.97,hours)*step(${abed},wick);
       float table=(fract(storey)-.42)/.3;
       float near=exp(-table*table)*(.55+.45*sin((mortar.x+mortar.z)*1.25+wick*31.));
       vec3 flame=mix(vec3(1.,.31,.055),vec3(1.,.56,.19),near)*awake
         *(.02+hours*(.55+.7*fract(wick*7.31))*(.42+1.75*near));`
// The surfaces that are photographs (world/photographs.js). `deep` is how
// far the bottom of a joint is darkened, for the light that the slope of its
// sides cannot show, about the picture's `mean` depth, so that the whole
// keeps its colour and matches the plain far houses. `rise` steepens the relief or flattens it. The rest is
// the shine of the raised parts; hollows have little.
export const photographed = {
  wood: { deep: 0.6, mean: 0.86, rise: 1.15, shine: 16, gloss: 0x2c241b },
  stone: { deep: 0.3, mean: 0.484, rise: 1, shine: 14, gloss: 0x1c1a16 },
  plaster: { deep: 0.12, mean: 0.596, rise: 0.9, shine: 12, gloss: 0x12110e },
  brick: { deep: 0.35, mean: 0.661, rise: 1, shine: 14, gloss: 0x1a1512 },
  tiles: { deep: 0.4, mean: 0.88, rise: 1, shine: 18, gloss: 0x2a201a },
  cobble: { deep: 0, mean: 0.662, rise: 1, shine: 26, gloss: 0x8a7b66 },
  earth: { deep: 0.2, mean: 0.658, rise: 1, shine: 11, gloss: 0x0b0907 },
}

// The shine of the rest.
const plainly = {
  shingles: [11, 0x0b0907], straw: [11, 0x0b0907], flags: [12, 0x302821], cloth: [5, 0x241e19], lattice: [11, 0x0b0907],
  glass: [43, 0x4b655f], glow: [43, 0x4b655f], metal: [30, 0x8f795c], glaze: [58, 0x9b8969], base: [11, 0x0b0907],
}
// For each skin: how deep its joints are, their mean, the rise of its relief
// and its shininess. Then the colour of its shine.
const shape = [], gloss = []
for (const [key, k] of Object.entries(skins)) {
  const p = photographed[key === 'lime' ? 'plaster' : key]
  shape[k] = p ? new T.Vector4(p.deep, p.mean, p.rise, p.shine) : new T.Vector4(0, 0, 0, plainly[key][0])
  gloss[k] = new T.Color(p ? p.gloss : plainly[key][1])
}
const names = Object.entries(skins).map(([key, k]) => `#define ${key.toUpperCase()} ${k}`).join('\n')

const before = `
${names}
varying float vSkin; varying vec3 mortar, turned;
uniform sampler2D powder, lie, glassMap, clothMap, latticeMap;
uniform mediump sampler2DArray swatches, reliefs;
uniform float hours, waterFilm, closely;
uniform vec4 skinShape[16];
uniform vec3 skinGloss[16];
// Set where a skin is read, and used further on.
int skin; float coat, close, patchy, fleck; vec3 laid, panes; vec2 mottling, slope;
${rough}`

const read = `
  skin=int(vSkin+.5);
  coat=close=patchy=fleck=0.; laid=vec3(.5,.5,1.); panes=vec3(0.); mottling=slope=vec2(0.);
  bool photo=skin<=TILES||skin==WOOD||skin==LIME;
  if(photo){
    float sheet=skin==LIME?0.:float(skin);
    vec3 swatch;
    if(skin==WOOD){
      swatch=texture2D(map,vMapUv).rgb*${lift.wood.toFixed(1)};
      laid=texture2D(normalMap,vMapUv).rgb;
    } else {
      swatch=texture(swatches,vec3(vMapUv,sheet)).rgb;
      laid=texture(reliefs,vec3(vMapUv,sheet)).rgb;
    }
    diffuseColor.rgb*=swatch;
    if(closely>0.){
      vec2 finer=vMapUv*vec2(4.37,5.71)+.31;
      vec3 mean,near,more;
      if(skin==WOOD){
        mean=textureLod(map,vMapUv,7.).rgb;
        near=texture2D(map,finer).rgb;
        more=texture2D(normalMap,finer).rgb;
      } else {
        mean=textureLod(swatches,vec3(vMapUv,sheet),7.).rgb;
        near=texture(swatches,vec3(finer,sheet)).rgb;
        more=texture(reliefs,vec3(finer,sheet)).rgb;
      }
      diffuseColor.rgb*=mix(vec3(1.),clamp(near/max(mean,.02),.45,1.7),.62*closely);
      laid.rg+=(more.rg-.5)*.7*closely;
      laid.b*=mix(1.,more.b,.5*closely);
    }
    diffuseColor.rgb*=1.+skinShape[skin].x*(laid.b-skinShape[skin].y);
  } else if(skin==SHINGLES||skin==STRAW||skin==CLOTH||skin==LATTICE){
    // A painted swatch is its own relief: the light catches its paler parts.
    vec2 dx=dFdx(vMapUv),dy=dFdy(vMapUv);
    vec3 swatch; float across,up;
    if(skin==CLOTH){
      swatch=texture2D(clothMap,vMapUv).rgb; across=texture2D(clothMap,vMapUv+dx).r; up=texture2D(clothMap,vMapUv+dy).r;
    } else if(skin==LATTICE){
      swatch=texture2D(latticeMap,vMapUv).rgb; across=texture2D(latticeMap,vMapUv+dx).r; up=texture2D(latticeMap,vMapUv+dy).r;
      panes=swatch;
    } else {
      float sheet=float(skin);
      swatch=texture(swatches,vec3(vMapUv,sheet)).rgb; across=texture(swatches,vec3(vMapUv+dx,sheet)).r; up=texture(swatches,vec3(vMapUv+dy,sheet)).r;
    }
    diffuseColor.rgb*=swatch;
    slope=.018*(vec2(across,up)-swatch.r);
  } else if(skin==GLASS||skin==GLOW){
    ${paneSample.replace('textureGrad(map,', 'textureGrad(glassMap,').replace('vec3 panes =', 'panes =')}
    diffuseColor.rgb*=panes;
  } else if(skin==FLAGS){
    vec3 stone=texture(swatches,vec3(turned.xz*.46,0.)).rgb;
    vec2 d=abs(vMapUv-.5)-.455;
    float seam=.045-length(max(d,0.))-min(0.,max(d.x,d.y))+.049*(stone.r-.88);
    float w=max(.001,fwidth(seam));
    float rounded=smoothstep(.0,.036+w,seam);
    diffuseColor.rgb*=stone*(.48+.52*smoothstep(-.004,.009+w,seam)+.18*(1.-rounded));
    float depth=stone.r*.25+rounded*.56;
    slope=vec2(dFdx(depth),dFdy(depth));
  }
  if(skin<=BRICK){
    if(skin==BRICK){
      diffuseColor.rgb*=vec3(.94,.9,.89);
      diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.55,.15))),diffuseColor.rgb,.76);
    }
    float ground=texture2D(lie,vec2((mortar.x+512.)/512.,.5)).r;
    diffuseColor.rgb=weatherWall(diffuseColor.rgb,mortar,ground,powder,waterFilm,skin==PLASTER);
    if(skin==PLASTER){
      // Close by, the coat shows the sweep of the trowel, chopped straw in
      // the daub and hair cracks where a panel has shrunk.
      close=1.-smoothstep(.003,.014,fwidth(mortar.x)+fwidth(mortar.y)+fwidth(mortar.z));
      if(close>0.){
        vec2 lay=vec2(mortar.x+mortar.z,mortar.y);
        vec2 swirl=lay+.11*sin(lay.yx*3.1+2.*sin(lay*1.3));
        float sweep=texture2D(powder,swirl*vec2(1.1,3.7)).r-.557;
        float chaff=texture2D(powder,vec2(.8*lay.x-.6*lay.y,.6*lay.x+.8*lay.y)*vec2(3.1,11.3)).r-.557;
        float rent=abs(texture2D(powder,lay*.83+.27).r-.557+.2*sweep);
        float crack=(1.-smoothstep(.002,.011,rent))*smoothstep(.02,.1,texture2D(powder,lay*.19+.6).r-.557);
        diffuseColor.rgb*=1.+close*(.34*sweep+.3*max(0.,chaff)-.5*crack);
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.86,.68,.44),close*smoothstep(.15,.21,chaff));
        coat=close*(.05*sweep-.012*crack);
      }
    }
  } else if(skin==TILES||skin==STRAW||skin==WOOD||(skin>=LATTICE&&skin<=GLOW)){
    vec2 strokeUV=vec2(mortar.x+mortar.z,mortar.y);
    patchy=texture2D(powder,strokeUV*.163).r-.5;
    // Sample across long timbers as well as up the wall. The slow
    // variation survives at a distance and breaks up repeated courses.
    vec2 grainUV=strokeUV+vec2(.24*mortar.y,.57*mortar.z-.32*mortar.x);
    fleck=texture2D(powder,grainUV*2.27).r-.5;
    float age=texture2D(powder,grainUV*.36).r-.5;
    float foot=1.-smoothstep(-.06,.92+patchy*1.45,mortar.y-texture2D(lie,vec2((mortar.x+512.)/512.,.5)).r);
    // Splash and a little green growth at the foot of the wall.
    diffuseColor.rgb*=vec3(1.+.17*patchy)*(1.-vec3(.5,.43,.52)*foot)*(1.-waterFilm*.098);
    if(skin==WOOD){
      float grain=texture2D(powder,vMapUv*vec2(7.5,.43)+.22*age).r-.5;
      diffuseColor.rgb*=1.+grain*.23+age*vec3(.20,.26,.30)+fleck*.09;
    } else if(skin==TILES||skin==STRAW) diffuseColor.rgb=weatherRoof(diffuseColor.rgb,mortar,powder,ROOF_TINT);
  }
`

const light = `
  if(skin==CLOTH){
    float edge=1.-clamp(dot(normalize(vViewPosition),normal),0.,1.);
    outgoingLight+=reflectedLight.indirectDiffuse*edge*edge*.46;
  } else if(skin>=LATTICE&&skin<=GLOW){
    float fire=skin==GLOW?1.+1.2*hours:step(.64,fract(sin(floor(mortar.y/2.89)*91.8+floor((mortar.x+mortar.z)*.156))*713.39));
    ${candle}
    if(skin==LATTICE){
      // Light comes through the gaps between the laths, not off them.
      outgoingLight+=(1.-smoothstep(.04,.2,panes.g))*flame*fire*smoothstep(0.,.3,hours);
    } else {
      vec3 reflectedSky=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      // A shallow ripple across each sheet scatters the sky reflection.
      float tilt=.78*(panes.g-.16)+.13*fleck+.48*patchy;
      float glint=smoothstep(-.18,.54,reflectedSky.y+tilt);
      vec3 glassSky=mix(vec3(.46,.5,.52),vec3(.74,.7,.6),smoothstep(.06,.42,patchy+.16*reflectedSky.x));
      float grazing=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
      outgoingLight+=panes*(glassSky*glint*(1.-hours)+flame*fire);
      outgoingLight+=glint*(1.-hours)*(.046+.21*grazing)*glassSky*smoothstep(.03,.25,panes.g);
    }
  } else if(skin==METAL||skin==GLAZE){${vesselShine}
  }
  #include <opaque_fragment>`

// These read no coordinate.
const plain = new Set([skins.metal, skins.glaze, skins.base])

// `shared` holds the uniforms every one of them reads. `one` is the skin of
// the whole mesh, or -1 where each corner gives its own.
export function skinned(shared, map, normalMap, one = -1) {
  const m = new T.MeshPhongMaterial({ map, normalMap, side: T.DoubleSide, vertexColors: true })
  // Nothing on it reads a coordinate, so a mesh need not keep any (world/pack.js).
  m.unmapped = plain.has(one)
  if (one < 0) m.unread = plain
  m.onBeforeRender = (renderer) => {
    if (unhung()) hang(renderer)
  }
  m.customProgramCacheKey = () => 'skins-2'
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared, { skinShape: { value: shape }, skinGloss: { value: gloss }, skinOne: { value: one } })
    s.vertexShader = 'attribute float skin; uniform float skinOne; varying float vSkin; varying vec3 mortar, turned;\n' +
      s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        float scale=floor(skin/16.);
        vSkin=skinOne<0.?skin-16.*scale:skinOne; turned=position;
        // The coordinates of a packed batch (world/pack.js, scaled).
        if(skinOne<0.&&scale>0.){ scale=exp2(scale-1.); vMapUv*=scale; vNormalMapUv*=scale; }
        mortar=(modelMatrix*vec4(position,1.)).xyz;`)
    s.fragmentShader = before + wallWeather + roofWeather + s.fragmentShader
      .replace('#include <map_fragment>', read)
      .replace('#include <specularmap_fragment>', `#include <specularmap_fragment>
        if(photo) specularStrength*=.2+.8*laid.b;
        else if(skin==METAL||skin==GLAZE){${vesselTone}
        }`)
      .replace('#include <normal_fragment_maps>', `
        if(photo){
          normal=normalize(tbn*vec3((laid.rg*2.-1.)*skinShape[skin].z,1.));
          if(close>0.) normal=rough(-vViewPosition,normal,vec2(dFdx(coat),dFdy(coat)),faceDirection);
        } else if(skin==STRAW||skin==SHINGLES||(skin>=FLAGS&&skin<=LATTICE)) normal=rough(-vViewPosition,normal,slope,faceDirection);`)
      .replace('#include <lights_phong_fragment>', `#include <lights_phong_fragment>
        material.specularColor=skinGloss[skin];
        material.specularShininess=skinShape[skin].w;`)
      .replace('#include <opaque_fragment>', light)
  }
  return m
}

// Which bins of a batch may be drawn together: those whose material is the
// stock one. Two or more are run together into one, under the name `walls`.
// A lit pane throws no shadow, so it stays by itself.
export function join(bins, mats, stock, apart) {
  const keys = [...bins.keys()].filter((k) => k !== 'glow' && skins[k] !== undefined && mats[k] === stock[k] && !apart.has(mats[k]))
  if (keys.length < 2) return null
  let count = 0, corners = 0
  for (const k of keys) {
    count += bins.get(k).pos.length / 3
    corners += bins.get(k).index.length
  }
  const all = { pos: new Float32Array(count * 3), norm: new Float32Array(count * 3), color: new Float32Array(count * 3), uv: new Float32Array(count * 2) }
  const index = new (count > 65535 ? Uint32Array : Uint16Array)(corners), skin = new Float32Array(count)
  let first = 0, at = 0
  for (const k of keys) {
    const b = bins.get(k), n = b.pos.length / 3
    for (const part of ['pos', 'norm', 'color']) all[part].set(b[part], first * 3)
    all.uv.set(b.uv, first * 2)
    for (let i = 0; i < b.index.length; i++) index[at++] = b.index[i] + first
    skin.fill(skins[k], first, first + n)
    first += n
    bins.delete(k)
  }
  all.index = new T.BufferAttribute(index, 1)
  bins.set('walls', all)
  return new T.BufferAttribute(skin, 1)
}
