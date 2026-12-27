// What goods are made of, seen from a hand's breadth away.
//
// One material draws them all. Each point carries a number for its stuff,
// and the shader works out from that the weave, grain or crust: how high the
// surface stands there, how much darker or lighter it is, and how it takes
// the light. Everything is reckoned in metres on the thing itself, so a
// thread is a thread's width on a purse and on a woolpack.
//
//   relief()   the height of the surface, in metres
//   cover()    its colour, shine and sheen
//
// To add a stuff, add its name to `stuffs` and a branch to both. The branches
// are a ladder and not a loop, because loops are slow on a Mac.
import { Data3DTexture, DoubleSide, LinearFilter, LinearMipmapLinearFilter, MeshPhysicalMaterial, RGFormat, RepeatWrapping, Vector3 } from 'three'
import { rng } from '../../world/random.js'

export const stuffs = [
  'plain', 'wool', 'linen', 'silk', 'velvet', 'felt', 'leather', 'wood', 'iron', 'metal', 'glaze', 'clay', 'wax', 'paper',
  'crust', 'fruit', 'straw', 'sugar', 'bone', 'flesh', 'cord', 'fleece', 'leaf', 'grain', 'feather', 'rind', 'canvas', 'glass', 'roast',
]
export const numberOf = (name) => {
  const i = stuffs.indexOf(name)
  if (i < 0) throw Error('No such stuff as ' + name)
  return i
}

// What each skin of the street's models is made of, for each kind of ware.
// `base` is for whatever has no picture on it in the street.
const skins = { base: 'plain', cloth: 'wool', wood: 'wood', metal: 'metal', glaze: 'glaze', straw: 'straw', stone: 'clay', paper: 'paper' }
const kinds = {
  hat: { base: 'felt', cloth: 'wool' }, purse: { base: 'cord', cloth: 'leather' }, gloves: { base: 'leather', cloth: 'leather' },
  lace: { cloth: 'linen', base: 'linen' }, hank: { cloth: 'silk', base: 'cord' }, points: { base: 'cord', cloth: 'cord' }, thread: { cloth: 'cord', base: 'cord' }, yarn: { cloth: 'cord', base: 'cord' },
  pins: { base: 'paper' }, boots: { base: 'leather', cloth: 'leather' }, shoes: { base: 'leather', cloth: 'leather' }, leather: { base: 'leather', cloth: 'leather' }, hide: { base: 'leather', cloth: 'leather' }, last: { base: 'wood' },
  scraps: { base: 'wool' }, doublet: { base: 'silk' }, cut: { base: 'wool' }, oldcloth: { cloth: 'wool' }, web: { cloth: 'wool' }, cushion: { cloth: 'velvet' }, canvas: { cloth: 'canvas' },
  sugar: { base: 'sugar', cloth: 'paper' }, cones: { base: 'paper' }, spice: { base: 'wood' }, sack: { base: 'canvas', cloth: 'canvas' }, onionsack: { base: 'canvas', cloth: 'canvas' },
  candles: { base: 'wax' }, candle: { base: 'wax' }, rushlights: { base: 'wax' }, soap: { base: 'wax' }, crock: { base: 'glaze' },
  loaf: { base: 'crust' }, brown: { base: 'crust' }, manchet: { base: 'crust' }, manchets: { base: 'crust' }, pie: { base: 'crust' },
  roast: { base: 'flesh' }, roastgoose: { base: 'flesh' }, joint: { base: 'flesh' }, beef: { base: 'flesh' }, puddings: { base: 'flesh' }, bacon: { base: 'flesh' }, fish: { base: 'flesh' }, smoked: { base: 'flesh' }, skate: { base: 'flesh' },
  cheese: { base: 'rind' }, butter: { base: 'wax' }, eggs: { base: 'bone' }, fowl: { base: 'feather' }, goose: { base: 'feather' }, coop: { base: 'feather' }, fleece: { base: 'fleece' }, woolpack: { base: 'canvas', cloth: 'canvas' },
  apples: { base: 'fruit' }, pears: { base: 'fruit' }, oranges: { base: 'fruit' }, medlars: { base: 'fruit' }, walnuts: { base: 'wood' }, turnips: { base: 'fruit' }, roots: { base: 'fruit' }, onions: { base: 'fruit' }, garlic: { base: 'fruit' }, herbs: { base: 'leaf' }, coleworts: { base: 'leaf' },
  basket: { base: 'straw' }, jug: { base: 'glaze' }, bottle: { base: 'glaze' }, pipkin: { base: 'glaze' }, chafer: { base: 'glaze' }, dishes: { base: 'glaze' }, porringers: { base: 'glaze' }, bowl: { base: 'glaze' }, cup: { base: 'glaze' },
  sheets: { base: 'paper' }, paper: { base: 'paper' }, letter: { base: 'paper' }, bond: { base: 'paper' }, ledger: { base: 'paper' }, quill: { base: 'feather' }, ink: { base: 'glaze' }, inkpot: { base: 'glaze' }, desk: { base: 'wood' },
  kettle: { base: 'iron' }, horseshoe: { base: 'iron' }, nails: { base: 'iron', metal: 'iron' }, shears: { base: 'iron', metal: 'iron' }, sheathed: { base: 'leather' }, pewterpot: { base: 'metal' }, tankard: { base: 'wood' }, arrows: { base: 'wood', cloth: 'leather' }, bow: { base: 'wood' }, rod: { base: 'wood' },
}
const grains = ['currants', 'prunes', 'raisins', 'rice', 'ginger', 'pepper', 'baysalt', 'sand']
for (const k of grains) kinds[k] = { base: 'grain', cloth: 'canvas' }
export const usual = (kind, skin) => kinds[kind]?.[skin] || skins[skin] || 'plain'

// ---- the noise: r is an even cloudiness, g the distance to the nearest of a
// scatter of points, both the same on every side so that they repeat.
let cloud = null
function clouds() {
  if (cloud) return cloud
  const n = 48, r = rng(159310), data = new Uint8Array(n * n * n * 2)
  const layer = (cells) => {
    const v = Float32Array.from({ length: cells ** 3 }, r)
    const at = (i, j, k) => v[((k + cells) % cells) * cells * cells + ((j + cells) % cells) * cells + ((i + cells) % cells)]
    const s = (t) => t * t * (3 - 2 * t)
    return (x, y, z) => {
      const X = (x / n) * cells, Y = (y / n) * cells, Z = (z / n) * cells, i = X | 0, j = Y | 0, k = Z | 0, a = s(X - i), b = s(Y - j), c = s(Z - k)
      const row = (J, K) => at(i, J, K) * (1 - a) + at(i + 1, J, K) * a
      return (row(j, k) * (1 - b) + row(j + 1, k) * b) * (1 - c) + (row(j, k + 1) * (1 - b) + row(j + 1, k + 1) * b) * c
    }
  }
  const one = layer(6), two = layer(12), three = layer(24), cells = 6
  const dots = Array.from({ length: cells ** 3 }, () => [r(), r(), r()])
  for (let z = 0, o = 0; z < n; z++)
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        data[o++] = 255 * (0.52 * one(x, y, z) + 0.3 * two(x, y, z) + 0.18 * three(x, y, z))
        const X = (x / n) * cells, Y = (y / n) * cells, Z = (z / n) * cells, i = X | 0, j = Y | 0, k = Z | 0
        let best = 9
        for (let c = -1; c < 2; c++) for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) {
          const d = dots[((k + c + cells) % cells) * cells * cells + ((j + b + cells) % cells) * cells + ((i + a + cells) % cells)]
          best = Math.min(best, (i + a + d[0] - X) ** 2 + (j + b + d[1] - Y) ** 2 + (k + c + d[2] - Z) ** 2)
        }
        data[o++] = 255 * Math.min(1, Math.sqrt(best))
      }
  cloud = new Data3DTexture(data, n, n, n)
  Object.assign(cloud, { format: RGFormat, wrapS: RepeatWrapping, wrapT: RepeatWrapping, wrapR: RepeatWrapping, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true, unpackAlignment: 1, needsUpdate: true })
  return cloud
}

const head = `
uniform highp sampler3D clouds;
uniform vec3 window, windowTone;
varying vec3 vAt, vPlace;
varying vec2 vWeb, vStuff;
varying float vHollow;
// Cloud with features about \`size\` metres across, from 0 to 1.
float mist3(vec3 p,float size){ return texture(clouds,p/(size*6.)).r; }
float dots3(vec3 p,float size){ return texture(clouds,p/(size*6.)+.37).g; }
// How plainly a pattern this many metres wide can still be seen.
float plain(vec2 w,float size){ return 1.-smoothstep(.22,.62,max(length(dFdx(w)),length(dFdy(w)))/size); }
float plain(vec3 p,float size){ return 1.-smoothstep(.22,.62,max(length(dFdx(p)),length(dFdy(p)))/size); }
const float TURN=6.2831853;
// One thread over and under the next. x is the height, y which way it lies.
vec2 weave(vec2 w,float pitch,float twill){
  vec2 q=w/pitch, c=floor(q), f=fract(q)-.5;
  float over=twill>.5?step(mod(c.x+c.y,4.),1.5):mod(c.x+c.y,2.);
  float warp=cos(f.x*3.1416)*(.62+.38*cos((f.y+(over>.5?0.:.5))*TURN*.5));
  float weft=cos(f.y*3.1416)*(.62+.38*cos((f.x+(over>.5?.5:0.))*TURN*.5));
  return over>.5?vec2(max(warp,weft*.55),1.):vec2(max(weft,warp*.55),0.);
}
bool is(float id,float n){ return abs(id-n)<.5; }
float relief(float id,vec3 p,vec2 w,float own){
  vec3 o=p+own*3.1;
  if(id<.5) return .00012*mist3(o,.004);
  if(is(id,1.)){ // wool: a twill under a nap of short hairs
    float k=plain(w,.0019);
    return k*.0003*weave(w,.0019,1.).x+.00022*mist3(vec3(w*vec2(1.,.45),own),.0011)+.00025*mist3(o,.006);
  }
  if(is(id,2.)||is(id,26.)){ // linen and canvas
    float s=is(id,2.)?.0013:.0025;
    vec2 q=w*(1.+.05*(mist3(vec3(w.x*.2,w.y*3.,own),.004)-.5));
    return plain(w,s)*s*.26*weave(q,s,0.).x*(.7+.6*mist3(vec3(w.x*6.,w.y*.4,own),.004))+.0003*mist3(o,.008);
  }
  if(is(id,3.)) return .00002*sin(w.x/.00022*TURN)*plain(w,.00022)+.00018*mist3(o,.012);
  if(is(id,4.)) return .0003*mist3(o,.0011)+.0005*mist3(o,.012);
  if(is(id,5.)) return .00032*mist3(o,.0016)+.0003*mist3(o*vec3(1.,3.,1.),.0021)+.0004*mist3(o,.012);
  if(is(id,6.)){ // leather: pebbled, with creases
    float g=dots3(o,.0011), c=mist3(o*vec3(1.,.35,1.),.0075);
    return -.0001*smoothstep(.1,.75,g)-.00013*(1.-smoothstep(0.,.035,abs(c-.5)))*smoothstep(.45,.6,mist3(o,.018))+.0003*mist3(o,.009);
  }
  if(is(id,7.)){ // wood: long pores, and the marks of the plane
    float pore=mist3(o*vec3(.045,1.,1.),.0009), ring=mist3(o*vec3(.05,1.,1.),.0065);
    return -.00034*smoothstep(.56,.74,pore)+.0002*ring+.00012*mist3(o*vec3(.4,1.,1.),.012);
  }
  if(is(id,8.)) return .0007*mist3(o,.0075)+.00026*mist3(o,.0018)-.0005*smoothstep(.36,.12,dots3(o,.005));
  if(is(id,9.)) return .00007*mist3(o,.009)-.00002*smoothstep(.62,.7,mist3(o*vec3(1.,.04,1.),.0007));
  if(is(id,10.)){ // the potter's fingers, plainer in some places than in others
    float ring=mist3(vec3(o.x,own,.3),.0042)+.5*mist3(vec3(o.x,own,.7),.0019);
    return .00034*ring*smoothstep(.3,.75,mist3(vec3(o.x*.5,o.yz*.25),.016))+.0003*mist3(o,.014)+.00005*mist3(o,.0024);
  }
  if(is(id,11.)) return .0003*mist3(o,.0014)+.0006*mist3(vec3(o.x,own,.3),.0042)*smoothstep(.3,.7,mist3(vec3(o.x*.5,o.yz*.25),.016))-.0004*smoothstep(.2,.05,dots3(o,.004));
  if(is(id,12.)) return .0006*mist3(o,.011)+.0001*mist3(o,.0024);
  if(is(id,13.)) return .00005*mist3(o,.0012)+.00006*mist3(vec3(w,own),.006);
  if(is(id,14.)){ // crust: blistered, cracked and floured
    float b=mist3(o,.0052), f=mist3(o,.0014), c=dots3(o,.011);
    return .0011*b+.0004*f-.0009*smoothstep(.3,.08,dots3(o,.0042))-.0009*smoothstep(.86,.97,c);
  }
  if(is(id,15.)) return .00016*mist3(o,.006)-.0001*smoothstep(.2,.05,dots3(o,.0045));
  if(is(id,16.)) return .0003*mist3(o*vec3(.06,1.,1.),.0011)+.0002*mist3(o,.006);
  if(is(id,17.)) return .0005*mist3(o,.0011)-.0005*smoothstep(.4,.1,dots3(o,.0022))+.0007*mist3(o,.009);
  if(is(id,18.)) return .00012*mist3(o,.004)-.00008*smoothstep(.22,.08,dots3(o,.0016));
  if(is(id,19.)) return .0004*mist3(o*vec3(1.,.3,1.),.0032)+.0005*mist3(o,.01);
  if(is(id,20.)){ // cord: strands laid round each other
    float s=sin((w.x*.55+w.y*.9)/.0017*TURN);
    return plain(w,.0017)*.00034*abs(s)+.0001*mist3(o,.0011);
  }
  if(is(id,21.)) return .0018*mist3(o,.0085)+.0012*mist3(o*vec3(.4,1.,1.),.0034)+.0005*mist3(o*vec3(.3,1.,1.),.0012);
  if(is(id,22.)) return .0004*mist3(o,.0055)-.00035*(1.-smoothstep(0.,.05,abs(mist3(o*vec3(1.,.5,1.),.0075)-.5)));
  if(is(id,23.)) return .0009*(1.-dots3(o,.0024))+.0005*mist3(o,.0016);
  if(is(id,24.)) return .00016*sin(w.x/.0009*TURN)*plain(w,.0009)+.0003*mist3(o,.0024);
  if(is(id,25.)) return .0005*mist3(o,.0048)+plain(w,.0022)*.00022*weave(w,.0022,0.).x-.0006*smoothstep(.24,.06,dots3(o,.006));
  if(is(id,28.)) return .0006*mist3(o,.0085)+.00022*mist3(o,.0019)-.0005*(1.-smoothstep(0.,.06,abs(mist3(o*vec3(1.,.4,1.),.0095)-.5)))*smoothstep(.4,.65,mist3(o,.02));
  return 0.;
}
struct Skin { vec3 tone; float rough, metal, sheen, coat; vec3 nap; };
Skin cover(float id,vec3 p,vec2 w,float own,vec3 dye){
  vec3 o=p+own*3.1;
  float broad=mist3(o,.021), fine=mist3(o,.0021);
  Skin s=Skin(dye*(.84+.3*broad),.78,0.,0.,0.,vec3(0.));
  float grey=dot(dye,vec3(.3,.59,.11));
  if(id<.5){ s.tone*=.92+.16*fine; return s; }
  if(is(id,1.)){
    float k=plain(w,.0019); vec2 t=weave(w,.0019,1.);
    // No two threads took the dye quite alike.
    float thread=mist3(vec3(floor(w.x/.0019)*.0019,w.y*.12,own),.0045);
    s.tone=mix(dye,vec3(grey),.1)*(.64+.38*broad+.34*thread)*(1.-k*.5*(1.-t.x));
    s.rough=.95; s.sheen=.55; s.nap=mix(dye,vec3(1.),.35); return s;
  }
  if(is(id,2.)||is(id,26.)){
    float c=is(id,2.)?.0013:.0025, k=plain(w,c); vec2 t=weave(w,c,0.);
    float slub=mist3(vec3(w.x*5.,w.y*.3,own),.0034), slub2=mist3(vec3(w.x*.3,w.y*5.,own+.5),.0034);
    s.tone=mix(dye,vec3(grey)*vec3(1.05,1.,.9),.12)*(.8+.16*broad+.2*mix(slub,slub2,t.y))*(1.-k*(is(id,2.)?.3:.46)*(1.-t.x));
    if(is(id,26.)) s.tone*=mix(vec3(1.),vec3(.74,.62,.44),.55*smoothstep(.58,.74,mist3(vec3(w*vec2(1.,7.),own),.004)));
    s.rough=.9; s.sheen=.2; s.nap=mix(dye,vec3(1.),.5); return s;
  }
  if(is(id,3.)){ // the warp lies on the face and takes the light
    s.tone=dye*(.7+.3*broad+.1*sin(w.x/.0009*TURN)*plain(w,.0009));
    s.rough=.36+.12*fine; s.sheen=.75; s.nap=mix(dye,vec3(1.),.3)*1.2; return s;
  }
  if(is(id,4.)){ s.tone=dye*(.3+.3*broad+.16*fine); s.rough=.98; s.sheen=1.; s.nap=dye*2.6+.05; return s; }
  if(is(id,5.)){
    float hair=mist3(o*vec3(1.,3.,1.),.0021);
    s.tone=mix(dye,vec3(grey),.12)*(.72+.34*broad+.24*hair);
    s.rough=.97; s.sheen=.6; s.nap=mix(dye,vec3(.8),.3); return s;
  }
  if(is(id,6.)){
    float g=dots3(o,.0011), c=mist3(o*vec3(1.,.35,1.),.0075), worn=smoothstep(.52,.76,mist3(o,.03));
    s.tone=dye*(.74+.34*broad)*(1.-.3*smoothstep(.45,.8,g))*(1.-.16*(1.-smoothstep(0.,.035,abs(c-.5)))*smoothstep(.45,.6,mist3(o,.018)));
    s.tone=mix(s.tone,s.tone*1.5+.02,worn*.5);
    s.rough=.5+.22*fine-.1*worn; return s;
  }
  if(is(id,7.)){
    float ring=mist3(o*vec3(.05,1.,1.),.0065), pore=mist3(o*vec3(.045,1.,1.),.0009), fleck=mist3(o*vec3(.3,1.,1.),.0025);
    s.tone=dye*(.62+.72*ring)*(1.-.5*smoothstep(.56,.74,pore))*(.92+.16*fleck);
    s.tone*=mix(vec3(1.),vec3(1.08,.95,.78),smoothstep(.4,.7,broad));
    s.rough=.62+.2*pore; return s;
  }
  if(is(id,8.)){
    float rust=smoothstep(.56,.74,mist3(o,.012))*smoothstep(.4,.62,fine);
    s.tone=mix(vec3(.13,.125,.13)*(.7+.7*broad),vec3(.23,.1,.045),rust*.75); s.tone=mix(s.tone,dye,.35);
    s.rough=mix(.42+.25*fine,.92,rust); s.metal=.72*(1.-rust); return s;
  }
  if(is(id,9.)){ // polished, with the scratches of use and a little tarnish
    float dull=smoothstep(.42,.9,mist3(o,.03))*.6, scratch=smoothstep(.6,.72,mist3(o*vec3(1.,.04,1.),.0007));
    // A clean metal throws back most of the light that falls on it.
    s.tone=mix(dye,dye/max(.05,max(dye.r,max(dye.g,dye.b)))*.94,.72)*(1.-.24*dull);
    s.rough=.17+.16*dull+.1*scratch+.04*fine; s.metal=1.; return s;
  }
  if(is(id,10.)){ // lead glaze: thin and pale on the edges, thick and dark in the hollows
    float run=mist3(o*vec3(.35,1.,1.),.009), spot=smoothstep(.17,.09,dots3(o,.0065));
    s.tone=dye*(.5+.8*run)*(1.-.5*spot); s.tone=mix(s.tone,s.tone*vec3(1.12,.84,.55),smoothstep(.45,.75,broad)*.7);
    s.rough=.42; s.coat=.75; return s;
  }
  if(is(id,11.)){ s.tone=dye*(.76+.34*broad)*(.88+.24*mist3(o,.0014)); s.rough=.93; return s; }
  if(is(id,12.)){ s.tone=dye*(.9+.16*broad)+.03*(1.-grey); s.rough=.46+.12*fine; s.sheen=.25; s.nap=dye; return s; }
  if(is(id,13.)){
    float fibre=mist3(vec3(w*vec2(.5,1.),own),.0011), laid=.5+.5*sin(w.y/.0011*TURN), chain=1.-smoothstep(0.,.03,abs(fract(w.x/.024)-.5));
    float spot=smoothstep(.13,.05,dots3(vec3(w,own),.013));
    s.tone=dye*(.93+.07*broad+.05*fibre-.025*laid*plain(w,.0011)-.035*chain); s.tone=mix(s.tone,s.tone*vec3(.86,.7,.46),.5*spot);
    s.rough=.93; return s;
  }
  if(is(id,14.)){
    float b=mist3(o,.0052), bake=smoothstep(.36,.68,mist3(o,.016)), pit=smoothstep(.3,.1,dots3(o,.0042));
    s.tone=mix(dye*vec3(1.2,1.16,1.02),dye*vec3(.62,.5,.38),bake*.6+.3*(b-.5))*(1.-.42*pit);
    float dust=smoothstep(.56,.76,mist3(o,.02))*smoothstep(.35,.7,mist3(o,.0016))*smoothstep(.1,.8,vPlace.y);
    s.tone=mix(s.tone,vec3(.84,.77,.64),.42*dust);
    s.rough=mix(.66,.95,dust); return s;
  }
  if(is(id,15.)){
    float speck=smoothstep(.14,.06,dots3(o,.0045)), streak=mist3(o*vec3(3.,.5,3.),.0042);
    s.tone=dye*(.8+.2*broad+.22*(streak-.5)*2.); s.tone=mix(s.tone,mix(dye,vec3(.8,.66,.42),.5),.55*speck);
    s.rough=.42+.16*fine; s.coat=.12; return s;
  }
  if(is(id,16.)){ float f=mist3(o*vec3(.06,1.,1.),.0011); s.tone=dye*(.62+.42*f+.34*broad); s.rough=.6; s.sheen=.3; s.nap=dye; return s; }
  if(is(id,17.)){ float g=mist3(o,.0011); s.tone=dye*(.9+.16*g); s.rough=.55; s.sheen=.5; s.nap=vec3(.9); s.coat=.3*smoothstep(.6,.75,g); return s; }
  if(is(id,18.)){ s.tone=dye*vec3(1.07,1.01,.9)*(.92+.2*broad)*(.96+.08*fine); s.rough=.55; s.coat=.08; return s; }
  if(is(id,19.)){ float f=mist3(o*vec3(1.,.3,1.),.0032); s.tone=dye*(.7+.34*broad+.3*f); s.rough=.4+.2*fine; s.coat=.35; return s; }
  if(is(id,20.)){ float t=abs(sin((w.x*.55+w.y*.9)/.0017*TURN)); s.tone=dye*(.82+.24*broad)*(1.-.45*(1.-t)*plain(w,.0017)); s.rough=.85; s.sheen=.3; s.nap=mix(dye,vec3(1.),.3); return s; }
  if(is(id,21.)){ float l=mist3(o,.0068); s.tone=dye*(.76+.36*l+.18*broad)*mix(vec3(1.05,.97,.8),vec3(1.),l); s.rough=.98; s.sheen=.7; s.nap=vec3(.9,.86,.74); return s; }
  if(is(id,22.)){ float v=1.-smoothstep(0.,.05,abs(mist3(o*vec3(1.,.5,1.),.0075)-.5)); s.tone=dye*(.68+.5*broad)*(1.+.32*v)*mix(vec3(1.),vec3(1.25,1.08,.6),smoothstep(.55,.8,mist3(o,.03))*.7); s.rough=.5; s.sheen=.3; s.nap=dye*1.6; return s; }
  if(is(id,23.)){ float d=dots3(o,.0024); s.tone=dye*(1.18-.62*d)*(.8+.4*fine); s.rough=.72; return s; }
  if(is(id,24.)){ float b=sin(w.x/.0009*TURN)*plain(w,.0009); s.tone=dye*(.84+.2*broad+.09*b)*(.9+.2*fine); s.rough=.72; s.sheen=.5; s.nap=mix(dye,vec3(1.),.4); return s; }
  if(is(id,25.)){ float m=smoothstep(.5,.78,mist3(o,.014)); s.tone=mix(dye*(.8+.3*broad),vec3(.42,.36,.24),.5*m)*(.9+.2*fine); s.rough=.78; return s; }
  if(is(id,28.)){ // roasted skin: gold where it is thin, brown on what stood up, shining with fat
    float brown=smoothstep(.4,.72,mist3(o,.019))*.75+smoothstep(.45,.75,mist3(o,.0085))*.35;
    s.tone=mix(dye*vec3(1.22,1.1,.86),dye*vec3(.5,.36,.27),brown)*(.9+.2*fine);
    s.rough=.36+.3*brown; s.coat=.35*(1.-.6*brown); return s;
  }
  s.rough=.08; s.coat=1.; return s;
}
`

let made = null
// `turn` is the way the thing faces: that side is towards the light.
export const light = { window: { value: new Vector3(0, 0.6, 0.8) }, windowTone: { value: new Vector3(1, 1, 1) } }
export function material() {
  if (made) return made
  const m = (made = new MeshPhysicalMaterial({ vertexColors: true, side: DoubleSide, roughness: 0.8, metalness: 1, sheen: 1, clearcoat: 1, clearcoatRoughness: 0.14, envMapIntensity: 1 }))
  m.name = 'goods seen closely'
  m.customProgramCacheKey = () => 'goods-seen-closely'
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { clouds: { value: clouds() } }, light)
    s.vertexShader = `attribute vec3 at; attribute vec2 web, stuff; attribute float hollow;
varying vec3 vAt, vPlace; varying vec2 vWeb, vStuff; varying float vHollow;
` + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
vAt=at; vWeb=web; vStuff=stuff; vHollow=hollow; vPlace=normal;`)
    s.fragmentShader = head + s.fragmentShader
      .replace('#include <color_fragment>', `
Skin laid=cover(vStuff.x,vAt,vWeb,vStuff.y,vColor.rgb);
diffuseColor.rgb=laid.tone;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=laid.rough;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=laid.metal;')
      .replace('#include <normal_fragment_maps>', `
{
  // The slope of the relief, from its height here and a pixel to each side.
  vec3 px=dFdx(-vViewPosition), py=dFdy(-vViewPosition);
  float h=relief(vStuff.x,vAt,vWeb,vStuff.y);
  float hx=relief(vStuff.x,vAt+dFdx(vAt),vWeb+dFdx(vWeb),vStuff.y)-h, hy=relief(vStuff.x,vAt+dFdy(vAt),vWeb+dFdy(vWeb),vStuff.y)-h;
  vec3 r1=cross(py,normal), r2=cross(normal,px);
  float det=dot(px,r1);
  vec3 grad=sign(det)*(hx*r1+hy*r2);
  normal=normalize(abs(det)*normal-grad*(gl_FrontFacing?1.:-1.));
}`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
material.sheenColor=laid.nap*laid.sheen*.32;
material.sheenRoughness=.42;
material.clearcoat=laid.coat;`)
      .replace('#include <aomap_fragment>', `
{
  // A shop is lit from its open side. The hollows of the thing get less.
  float open=mix(1.,vHollow,.9);
  // How much of the sky is seen from this part of the street or room.
  vec3 pale=windowTone*mix(1.,clamp(.3+2.2*airOpen.w,.3,1.2),airFelt);
  vec3 way=normalize((viewMatrix*vec4(window,0.)).xyz), eye=normalize(vViewPosition), mid=normalize(way+eye);
  float face=dot(normal,way), wrap=max(0.,(face+.45)/1.45);
  reflectedLight.indirectDiffuse*=open*(.56+.74*wrap);
  float gloss=1.-laid.rough, fresnel=.04+.96*pow(1.-max(0.,dot(mid,eye)),5.);
  float spot=pow(max(0.,dot(normal,mid)),mix(10.,150.,gloss*gloss))*mix(.25,2.2,gloss);
  vec3 seen=mix(vec3(.05),diffuseColor.rgb,laid.metal);
  reflectedLight.directSpecular+=pale*open*max(0.,face)*spot*(seen+laid.coat*.12+fresnel*.1);
  reflectedLight.indirectSpecular*=open;
  // The sky is behind the buyer's hat. Without this a glaze is all haze.
  clearcoatSpecularIndirect*=open*.3*pale;
  sheenSpecularIndirect*=open*.6;
  // What polished metal shows: the pale window, the dark shop behind the
  // buyer, and the board it stands on. The sky alone would make it chalk.
  if(laid.metal>.4){
    vec3 ray=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
    vec2 out2=normalize(window.xz), flat2=normalize(ray.xz+1e-4);
    float up=ray.y, side=dot(flat2,out2), round2=flat2.x*out2.y-flat2.y*out2.x;
    float soft=.02+.3*laid.rough;
    // Two lights of a window with a post between them and bars across.
    float pane=smoothstep(-soft,soft,.46-abs(round2))*smoothstep(-soft,soft,abs(round2)-.035)*step(0.,side)
      *smoothstep(.04-soft,.04+soft,up)*(1.-smoothstep(.56-soft,.56+soft,up))*(1.-.7*(1.-smoothstep(0.,soft+.02,abs(fract(up*5.6)-.5)-.04)));
    // Fronts over the way, some limed and some timbered, and the buyer.
    float fronts=smoothstep(.35,.65,mist3(vec3(round2*.05,up*.008,side*.03),.008))*smoothstep(-.12,.06,up)*(1.-smoothstep(.3,.6,up))*smoothstep(-.3,.3,side);
    float buyer=smoothstep(soft,-soft,length(vec2(round2+.2,(up-.02)*.55))-.13)*step(0.,side);
    float board=smoothstep(.05,-.05-soft,up);
    // Where the board is met, its light side and its dark side, and what
    // else stands on it.
    vec2 met=ray.xz/max(.12,-up)*.1;
    float lit=smoothstep(-.35,.45,dot(met,out2)), streak=mist3(vec3(met.x*.12,met.y,.4),.012);
    float stood=smoothstep(.47,.6,mist3(vec3(flat2*.05,vStuff.y),.017))*smoothstep(-.8,-.25,up)*(1.-smoothstep(.02,.2,up));
    vec3 wood=vec3(.5,.34,.2)*(.12+.95*lit)*(.5+streak);
    vec3 room=mix(vec3(.07,.06,.052),wood,board)+vec3(.95,.97,1.)*pane*1.25+vec3(.34,.31,.25)*fronts*(1.-pane)+vec3(.24,.25,.28)*smoothstep(.45,1.,up);
    room*=(1.-.8*buyer)*(1.-.72*stood);
    reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular*mix(.55,.12,board),diffuseColor.rgb*room*pale*1.35,.82)*mix(.35,1.,open);
  }
}`)
  }
  return m
}
