// Street-facing elevations of the City in 1593. See Buildings.md for the
// sources and the limits of the reconstructions. Each model shares the same
// stonework, glazing and roof materials as the surrounding neighbourhood,
// and the masonry and timber helpers of the named buildings on Paul's hill.
import { Group } from 'three'
import { Frame, mul } from '../places/craft.js'
import {
  tone, hole, opening as aperture, pierced, plane, quad, strip, buttress as stepped,
  battlement, parapet, quoins, roof, framing, chimney, oriel, course,
} from '../south/kit.js'
import { fall } from '../south/plan.js'
import { monuments } from './plan.js'

const { PI, cos, sin } = Math
const sides = [-1, 1]
const stone = 0xc3b49b, dress = 0xe2cfaf, base = 0x968776, lead = 0x6f7b82
const oak = 0x634332, iron = 0x353039, gold = 0xd4a64a, red = 0xa33a2e
const shade = [0.73, 0.73, 1, 1]

// Work in each wall's own coordinates. The viewer stands on the +Z side.
function around(b, w, d, fn) {
  for (const s of sides) {
    b.local(0, 0, s*d/2, s > 0 ? 0 : PI, () => fn(w, 0, s))
    b.local(s*w/2, 0, 0, s*PI/2, () => fn(d, s, 0))
  }
}

function block(b, x, z, w, d, bottom, top, colour = stone, skin = 'stone') {
  // Keep the masonry courses the same scale on the ends of a long wall.
  b.local(x, 0, z, 0, () => {
    around(b, w, d, span => b.wall([-span/2,0], [span/2,0], bottom, top, colour, skin, shade))
    b.face([-w/2,top,d/2], [w/2,top,d/2], [w/2,top,-d/2], [-w/2,top,-d/2], base, 'base')
  })
}

function gable(b, w, d, eaves, rise, colour = lead, skin = 'base', wall = stone) {
  for (const s of sides) {
    const tip = [0,eaves+rise,s*d/2]
    b.face([-w/2,eaves,s*d/2], [w/2,eaves,s*d/2], tip, tip, wall, 'stone')
    b.face([s*w/2,eaves,s*d/2], [s*w/2,eaves,-s*d/2], [0,eaves+rise,-s*d/2], tip,
      colour, skin, null, shade)
    b.box(0, eaves-.05, s*d/2, w, .19, .16, base)
    if (skin==='base') {
      const count = Math.floor(d/1.12)
      for (let i=0;i<count;i++) {
        const z = ((i+.5)/count-.5)*d
        b.face([s*w/2,eaves+.02,z],[s*w/2,eaves+.02,z+.05],
          [0,eaves+rise+.02,z+.05],[0,eaves+rise+.02,z],mul(lead,1.4),'base')
      }
    }
  }
  b.box(0, eaves+rise, 0, .19, .14, d+.1, mul(colour,1.3))
}

function crenels(b, span, y, pitch = 1.25) {
  const n = Math.max(1,Math.round(span/pitch))
  b.box(0,y,0, span,.3,.4, dress)
  for (let i=0; i<n; i++)
    b.box(((i+.5)/n-.5)*span,y+.39,0, .54*span/n,.52,.32, stone)
}

function finial(b, x, y, z, height, colour = dress) {
  b.cyl(x,y+.42*height,z, .025,.14*height,.84*height, colour, 4, [0,PI/4,0])
  b.oval(x,y+.87*height,z, .15*height,.3*height,.15*height, colour)
}

// A moulded archivolt. The same profile cuts the actual openings through
// the gates and outlines the blind arches, entrance doors and lancets.
const gothic = [[-1,0],[-.86,.42],[-.53,.74],[0,1],[.53,.74],[.86,.42],[1,0]]
const round = Array.from({length:9}, (_,i) => [-cos(i*PI/8),sin(i*PI/8)])
function arch(b, x, y, z, w, rise, rim, colour, profile, fill, skin = 'base') {
  for (let i=1; i<profile.length; i++) {
    const at = (j, dr) => [x+profile[j][0]*(w/2+dr),y+profile[j][1]*(rise+dr),z]
    const p = at(i-1,0), q = at(i,0)
    if (fill) b.face([x,y,z], q, p, p, fill, skin)
    b.face(p,q,at(i,rim),at(i-1,rim), i%2 ? colour : mul(colour,.9), 'base')
  }
}

function opening(b, width, depth, spring, rise, top, profile, colour = stone) {
  // The vault begins above the specified clearance, even at the jambs.
  const r = width/2, d = depth/2
  for (let i=1; i<profile.length; i++) {
    const at = (j, z) => [r*profile[j][0], spring+rise*profile[j][1], z]
    const p = at(i-1,d), q = at(i,d), u = at(i-1,-d), v = at(i,-d)
    b.face(u,v,q,p, base, 'stone')
    b.face(p,q,[q[0],top,d],[p[0],top,d],colour,'stone')
    b.face(v,u,[u[0],top,-d],[v[0],top,-d],colour,'stone')
  }
  for (const s of sides) arch(b,0,spring,s*(d+.04),width,rise,.25,dress,profile)
}

function door(b, width, spring, rise) {
  const r = width/2
  arch(b,0,spring,.05,width,rise,.23,dress,gothic,oak,'wood')
  b.wall([-r,.05],[r,.05],0,spring,oak,'wood',shade)
  for (const s of sides) {
    b.box(s*(r+.1),spring/2,.08, .23,spring,.27, dress)
    for (const y of [.36,spring-.32]) b.box(s*r*.64,y,.08, r*.7,.089,.06, iron)
    b.oval(s*.15,1.04,.09, .11,.12,.14, gold)
  }
  b.box(0,spring/2,.065, .05,spring,.045, iron)
}

function lancet(b,x,y,w,h,lights = 2) {
  const rise = Math.min(.61*w,h*.42), head = y+h-rise, r = w/2
  const rim = Math.min(w*.1,.17), glass = 0x96afc8
  b.wall([x-r,.04],[x+r,.04],y,head,glass,'glass',shade,[w,(head-y)*.73])
  arch(b,x,head,.04,w,rise,rim,dress,gothic,glass,'glass')
  for (const s of sides) b.box(x+s*(r+rim/2),(head+y)/2,.05,rim,head-y,.23,dress)
  b.box(x,y,.08,w+rim*3,rim,.32,dress)
  if (lights===1) return
  const pitch = w/lights
  for (let i=1;i<lights;i++) {
    const top = head + rise*(1-Math.abs(i*2/lights-1))*.96
    b.wall([x-r+i*pitch-.052,.079],[x-r+i*pitch+.052,.079],y,top,dress,'base')
  }
  for (let i=0;i<lights;i++) arch(b,x-r+(i+.5)*pitch,head-.19*pitch,.075,
    pitch*.91,pitch*.45,.075,stone,gothic)
  if (h>3) b.box(x,y+(head-y)*.62,.08,w,.12,.13,stone)
}

function casement(b,x,y,w,h,frame = dress,barred = false) {
  b.wall([x-w/2-.11,.03],[x+w/2+.11,.03],y-.11,y+h+.11,frame,'base')
  b.wall([x-w/2,.054],[x+w/2,.054],y,y+h,barred ? 0x272632 : 0xc6d2da,
    barred ? 'base' : 'glass',shade,[w,h*.8])
  const count = barred ? 4 : 2
  for (let i=1;i<count;i++) {
    const u = x+w*(i/count-.5)
    b.wall([u-.04,.07],[u+.04,.07],y,y+h,barred ? iron : frame,'base')
  }
  b.box(x,y-.07,.04,w+.36,.14,.28,frame)
}

// Small polychrome reliefs. Use the City's red cross and sword or the
// quartered colours of the Tudor arms at the Exchange.
function shield(b,x,y,z,royal = false) {
  b.local(x,y,z,0,() => {
    for (const s of sides) {
      const ground = 0xf5e3be, blue = 0x274679
      b.wall([0,.03],[s*.47,.03],0,.51,royal ? (s>0?red:blue) : ground,'base')
      b.face([0,0,.03],[s*.47,0,.03],[s*.36,-.33,.03],[0,-.64,.03],
        royal ? (s>0?blue:red) : ground,'base')
      b.box(s*.48,.19,.041,.066,.71,.062,gold)
      b.beam([s*.48,-.15,.04],[0,-.68,.04],.068,.08,gold,'base')
    }
    b.box(0,.51,.04,1,.07,.083,gold)
    if (royal) {
      for (const s of sides) for (const k of sides) b.oval(s*.21,k*.24,.06,.15,.2,.06,gold)
      b.box(0,.74,.05,.77,.16,.13,gold)
      for (let i=-1;i<=1;i++) b.oval(i*.33,.92,.06,.19,.32,.17,gold)
    } else {
      b.box(0,0,.06,.15,1.16,.038,red)
      b.box(0,0,.06,.94,.15,.042,red)
      b.box(-.26,.28,.06,.043,.32,.04,red)
      b.box(-.26,.22,.06,.16,.036,.04,red)
    }
  })
}

// Polygonal stonework with proper course scale and a local frame for each bay.
function drum(b, radius, from, top, n, fn, colour = stone, skin = 'stone') {
  const pitch = 2*PI/n, w = 2*radius*sin(pitch/2), dist = radius*cos(pitch/2)
  for (let i=0;i<n;i++) {
    const a = pitch*i
    b.local(dist*sin(a),0,dist*cos(a),a,() => {
      b.wall([-w/2,0],[w/2,0],from,top,colour,skin,shade)
      fn?.(i,w)
    })
  }
  b.cyl(0,top-.06,0,radius,radius,.12,base,n,[0,pitch/2,0])
}


// Materials of the named buildings. The stock textures carry the grain of
// each material; these tints keep Kentish rag grey-buff, Caen and Reigate
// dressings pale, Tudor brick deep red and lead a cool grey.
const C = {
  rag: 0xb2b1aa, ragGrey: 0xa6a7a3, ragOld: 0x9d9a91, soot: 0x86847f, flint: 0x8b8b86,
  ashlar: tone.ashlar, caen: 0xf1e8d2, fresh: 0xeee6d2,
  wash: 0xfaf7ee, lime: tone.lime, brick: tone.brick, burnt: 0x8d7a86,
  lead: tone.lead, seam: tone.seam, tile: tone.tile, oldTile: tone.oldTile,
  oak: tone.oak, grey: tone.greyOak, iron: tone.iron, glass: tone.glass, dark: tone.dark,
  gilt: 0xc9a045, red: 0x9c3a2e, azure: 0x34497a, white: 0xeee6d4, moss: 0x5d6a3c,
}
const { atan2, hypot, max, min, floor, round: roundOff } = Math

// A turned form from [height, radius] pairs, built of stacked frustums.
function turned(b, x, y, z, profile, c, n = 8, skin = 'base') {
  for (let i = 1; i < profile.length; i++) {
    const [y0, r0] = profile[i-1], [y1, r1] = profile[i]
    b.cyl(x, y + (y0 + y1)/2, z, max(r1, .005), max(r0, .005), y1 - y0, c, n, null, skin)
  }
}

// A small deterministic random stream for each building.
function stream(seed) {
  let s = (seed >>> 0) || 1
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296
}

// A wall centred on the current frame, looking out along +z, from bottom to
// top, with real openings (kit holes measured from the wall's centre line).
function wallOf(b, span, top, holes = [], c = C.rag, skin = 'stone', bottom = 0) {
  b.local(-span/2, 0, 0, 0, () => {
    const list = holes.map(h => hole({ dress: C.ashlar, ...h, u: h.u + span/2 }))
    pierced(b, span, top, list, c, skin, () => bottom ? bottom + .4 : 0)
    for (const hl of list) aperture(b, hl)
  })
}
// Four walls of a w by d block; faces(span, x, z) returns each wall's holes.
function walls(b, w, d, top, faces, c = C.rag, skin = 'stone', bottom = 0, dress) {
  around(b, w, d, (span, x, z) => {
    const holes = faces?.(span, x, z)
    if (holes === false) return
    wallOf(b, span, top, holes || [], c, skin, bottom)
    dress?.(span, x, z)
  })
}
// Long and short dressed blocks up each corner of a centred wall.
function corners(b, span, y0, y1, c = C.ashlar) {
  b.local(-span/2, 0, 0, 0, () => {
    quoins(b, 0, y0, y1, -1, c)
    quoins(b, span, y0, y1, 1, c)
  })
}
// A pitched roof over a centred w by d block, ridge along x.
function pitched(b, w, d, y, o = {}) {
  b.local(-w/2, 0, d/2, 0, () => roof(b, w, d, y, o))
}
const leaded = (wall = C.rag, pitch = .28) =>
  ({ skin: 'plaster', c: C.lead, pitch, ends: 'coped', eave: -.1, wall, wallSkin: 'stone' })
const tiled = (wall = C.rag, wallSkin = 'stone', ends = 'coped', pitch = 1) =>
  ({ skin: 'tiles', c: C.tile, pitch, ends, eave: .3, wall, wallSkin })

// Battlements and parapets along a centred wall head.
const embattle = (b, span, y, c = C.rag, m = .6) => battlement(b, -span/2, span/2, y, c, m)

// An upright polygon of walls; pts run so each wall looks outward.
function prism(b, pts, y0, y1, c, skin, fn) {
  pts.forEach((p, i) => {
    const q = pts[(i+1) % pts.length]
    b.along(p, q, 0, w => {
      const n = [-(q[1]-p[1]), q[0]-p[0]], l = hypot(...n)
      b.wall([-w/2, 0], [w/2, 0], y0, y1, c, skin, shade)
      fn?.(w, n[0]/l, n[1]/l, i)
    })
  })
  lid(b, pts, y1, C.lead)
}
// A flat cap over a convex outline, facing up.
function lid(b, pts, y, c, skin = 'plaster') {
  const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length
  const cz = pts.reduce((s, p) => s + p[1], 0) / pts.length
  pts.forEach((p, i) => {
    const q = pts[(i+1) % pts.length]
    b.face([cx, y, cz], [q[0], y, q[1]], [p[0], y, p[1]], [p[0], y, p[1]], c, skin)
  })
}

// A figure in stone: gown, mantle, arms, head, and the attributes of rank.
// It faces +z and stands on y.
function statue(b, x, y, z, h, o = {}) {
  const { robe = C.caen, skin = 'stone', crown = false, sceptre = false, orb = false,
    queen = false, sword = false, worn = 0 } = o
  const k = h / 1.8, R = robe, fold = mul(R, .8)
  b.box(x, y + .06*k, z, .62*k, .12*k, .5*k, mul(R, .95), null, skin)
  b.cyl(x, y + .58*k, z, .2*k, queen ? .4*k : .27*k, 1.04*k, R, 12, null, skin)
  b.cyl(x, y + 1.28*k, z, .21*k, .19*k, .44*k, R, 10, null, skin)
  b.box(x, y + .98*k, z - .14*k, .52*k, 1.16*k, .12*k, fold, [.07, 0, 0], skin)
  b.box(x, y + 1.47*k, z, .5*k, .1*k, .26*k, R, null, skin)
  for (const s of sides) {
    b.box(x + s*.27*k, y + 1.27*k, z, .11*k, .38*k, .13*k, R, [0, 0, -s*.08], skin)
    b.box(x + s*.24*k, y + 1.09*k, z + .13*k, .1*k, .1*k, .3*k, R, null, skin)
    b.box(x + s*.09*k, y + .55*k, z + (queen ? .3 : .24)*k, .04*k, .95*k, .05*k, fold, null, skin)
  }
  b.box(x, y + .55*k, z + (queen ? .33 : .26)*k, .04*k, .9*k, .05*k, fold, null, skin)
  if (queen) b.cyl(x, y + 1.53*k, z, .17*k, .17*k, .05*k, mul(R, 1.05), 12, null, skin)
  b.cyl(x, y + 1.55*k, z, .06*k, .065*k, .1*k, R, 6, null, skin)
  b.oval(x, y + 1.69*k, z + .01*k, .19*k, .25*k, .21*k, mul(R, worn ? .9 : 1))
  if (crown) {
    b.cyl(x, y + 1.83*k, z, .105*k, .1*k, .08*k, C.gilt, 8)
    for (let i = 0; i < 4; i++) {
      const a = i * PI / 2 + PI / 4
      b.box(x + .09*k*sin(a), y + 1.9*k, z + .09*k*cos(a), .045*k, .08*k, .045*k, C.gilt)
    }
  }
  if (sceptre) b.box(x + .24*k, y + 1.3*k, z + .27*k, .03*k, .74*k, .03*k, C.gilt)
  if (orb) {
    b.oval(x - .24*k, y + 1.15*k, z + .27*k, .12*k, .12*k, .12*k, C.gilt)
    b.box(x - .24*k, y + 1.24*k, z + .27*k, .02*k, .07*k, .02*k, C.gilt)
  }
  if (sword) b.box(x + .24*k, y + 1.32*k, z + .27*k, .035*k, .9*k, .02*k, 0xb9b5ab)
}
// A canopied niche cut into a wall that looks out along +z.
function niche(b, x, y, w, h, c = C.ashlar, back = 0x6b6356) {
  b.wall([x - w/2, .03], [x + w/2, .03], y, y + h, back, 'stone')
  for (const s of sides) {
    b.box(x + s*(w/2 + .06), y + h/2, .1, .13, h, .2, c, null, 'stone')
    finial(b, x + s*(w/2 + .06), y + h, .1, .7, c)
  }
  b.box(x, y - .1, .16, w + .3, .2, .32, c, null, 'stone')
  b.box(x, y - .32, .1, w * .6, .26, .2, c, null, 'stone')
  turned(b, x, y + h, .12, [[0, w*.6], [.2, w*.5], [.55, w*.18], [.75, .02]], c, 4, 'stone')
}
// Iron bars across a window in the plane z.
function bars(b, x, y, w, h, z = .05) {
  const n = max(2, roundOff(w / .14))
  for (let i = 1; i < n; i++) b.box(x - w/2 + i*w/n, y + h/2, z, .035, h, .035, C.iron, null, 'metal')
  for (const v of [.3, .7]) b.box(x, y + h*v, z + .01, w, .04, .04, C.iron, null, 'metal')
}
// A horn lantern on a wrought-iron bracket, hung from a wall facing +z.
function lantern(b, x, y, z = 0) {
  b.box(x, y + .55, z + .32, .04, .04, .64, C.iron, null, 'metal')
  b.beam([x, y + .2, z + .02], [x, y + .53, z + .5], .03, .03, C.iron, 'metal')
  b.box(x, y + .38, z + .62, .015, .18, .015, C.iron, null, 'metal')
  b.box(x, y + .12, z + .62, .26, .34, .26, 0xd7b779, null, 'glass')
  turned(b, x, y + .29, z + .62, [[0, .19], [.12, .05], [.18, .02]], C.iron, 4)
  b.box(x, y - .07, z + .62, .2, .04, .2, C.iron, null, 'metal')
}
// An ogee cap in lead with a ball and a gilded vane, on a turret of radius r.
function ogee(b, x, y, z, r, h, n = 8, flag = true) {
  turned(b, x, y, z, [[0, r], [.14*h, r*1.03], [.34*h, r*.9], [.52*h, r*.6], [.68*h, r*.3],
    [.84*h, r*.13], [h, .05]], C.lead, n, 'plaster')
  b.cyl(x, y + .03, z, r + .08, r + .08, .14, C.lead, n)
  b.oval(x, y + h + .14, z, .3, .3, .3, C.gilt)
  b.box(x, y + h + .8, z, .05, 1.2, .05, C.iron, null, 'metal')
  if (flag) {
    b.box(x + .38, y + h + 1.12, z, .72, .38, .03, C.gilt, [0, 0, -.05])
    b.box(x + .12, y + h + 1.12, z, .2, .3, .035, C.red)
  }
}
// The City's arms: argent a cross gules, a sword in the first quarter.
function cityArms(b, x, y, z, k = 1) {
  b.local(x, y, z, 0, () => {
    b.box(0, .1*k, 0, .9*k, .9*k, .08, C.white, null, 'base')
    b.box(0, -.46*k, 0, .5*k, .3*k, .08, C.white, [0, 0, PI/4], 'base')
    b.box(0, -.02*k, .05, .14*k, 1.08*k, .03, C.red)
    b.box(0, .14*k, .05, .9*k, .14*k, .03, C.red)
    b.box(-.24*k, .36*k, .05, .04*k, .28*k, .03, C.red)
    b.box(-.24*k, .3*k, .05, .14*k, .03*k, .03, C.red)
    b.box(0, .6*k, .02, 1.02*k, .08*k, .1, C.gilt)
  })
}
// The royal arms: France modern quartering England, crowned, with the garter.
function royalArms(b, x, y, z, k = 1) {
  b.local(x, y, z, 0, () => {
    const fr = C.azure, en = C.red
    for (const [u, v, c] of [[-1, 1, fr], [1, 1, en], [-1, -1, en], [1, -1, fr]])
      b.box(u*.23*k, v*.23*k, 0, .44*k, .44*k, .08, c)
    b.box(0, -.55*k, 0, .52*k, .3*k, .08, C.azure, [0, 0, PI/4])
    for (const [u, v] of [[-1, 1], [1, -1]]) for (const [p, q] of [[-.1, .08], [.1, .08], [0, -.1]])
      b.box(u*.23*k + p*k, v*.23*k + q*k, .05, .07*k, .07*k, .02, C.gilt)
    for (const [u, v] of [[1, 1], [-1, -1]]) for (const q of [-.12, 0, .12])
      b.box(u*.23*k, v*.23*k + q*k, .05, .22*k, .04*k, .02, C.gilt)
    b.cyl(0, 0, -.02, .68*k, .68*k, .06, C.azure, 16, [PI/2, 0, 0])
    b.cyl(0, .62*k, .04, .2*k, .26*k, .22*k, C.gilt, 8)
    b.oval(0, .8*k, .04, .16*k, .16*k, .16*k, C.gilt)
    for (const s of sides) {
      b.box(s*.86*k, -.05*k, .02, .14*k, 1.1*k, .14, C.gilt)
      b.oval(s*.86*k, .55*k, .02, .3*k, .3*k, .2, s > 0 ? 0xd9d2c0 : C.gilt)
    }
  })
}
// A dial in the Elizabethan manner: a painted board, gilt hours, one hand.
function dial(b, x, y, z, r = .8) {
  b.box(x, y, z, r*2.3, r*2.3, .1, 0x2f3b55, null, 'wood')
  b.box(x, y, z - .02, r*2.5, r*2.5, .08, C.oak, null, 'wood')
  for (let i = 0; i < 12; i++) {
    const a = i * PI / 6
    b.box(x + sin(a)*r*.85, y + cos(a)*r*.85, z + .07, .06, .16, .02, C.gilt, [0, 0, -a])
  }
  b.cyl(x, y, z + .06, r*.97, r*.97, .02, C.gilt, 20, [PI/2, 0, 0])
  b.cyl(x, y, z + .07, r*.9, r*.9, .02, 0x2f3b55, 20, [PI/2, 0, 0])
  b.box(x + .2*r, y + .25*r, z + .1, .05, .7*r, .02, C.gilt, [0, 0, -.68])
}
// A lantern louvre for the smoke of a hall's hearth, on a ridge at y.
function louvre(b, x, y, z, r = 1, h = 1.6, c = C.lead) {
  b.local(x, 0, z, 0, () => {
    drum(b, r, y, y + h, 6, (i, w) => {
      b.box(0, y + h*.55, .02, w*.6, h*.62, .04, 0x2a2420)
      for (let k = 0; k < 4; k++) b.box(0, y + h*(.3 + k*.14), .06, w*.6, .04, .12, C.grey, [-.6, 0, 0], 'wood')
    }, C.grey)
    turned(b, 0, y + h, 0, [[0, r*1.12], [.3*h, r*.9], [.7*h, r*.4], [h, .04]], c, 6, 'plaster')
    b.oval(0, y + h*2.05, 0, .24, .24, .24, C.gilt)
  })
}
// Gresham's grasshopper, gilt, for vanes and the corners of the Exchange.
// Ground under a point of the Tower's model, which lies with +z to the river.
const towerPlot = monuments.find(m => m.kind === 'tower')
const lie = z => towerPlot ? fall(towerPlot.x - z) - fall(towerPlot.x) : 0

// ---------------------------------------------------------------- The Tower
// Local +z is the river, +x east, -z north to Tower Hill, -x west.

function whiteTower(b) {
  // Compressed from about 36 by 32 m and 27 m to the battlements. The walls
  // are limewashed, the pilaster strips, quoins and window dressings Caen.
  const W = 19.6, D = 17.4, H = 23.4
  b.local(1.2, 0, -1.6, 0, () => {
    b.box(0, .2, 0, W + 1.2, 2.4, D + 1.2, C.rag, null, 'stone')
    walls(b, W, D, H, (span, x, z) => {
      const holes = [], bays = 4
      for (let i = 0; i < bays; i++) {
        const u = (i + .5 - bays/2) * span/bays
        const dress = C.caen
        for (const s of sides) holes.push({ u: u + s*.55, y: 7.4, w: .62, h: 1.7, head: 'round', fill: 'dark', depth: 1, dress })
        holes.push({ u, y: 12.6, w: .9, h: 2.2, head: 'round', fill: 'glass', lights: 1, depth: 1, dress })
        if (i !== 1) holes.push({ u, y: 3.2, w: .3, h: 1.2, head: 'round', fill: 'dark', depth: 1, dress })
      }
      return holes
    }, C.wash, 'plaster', 0, (span) => {
      for (let i = 1; i < 4; i++) b.box((i - 2) * span/4, H/2 - .2, .2, .95, H + .4, .4, C.caen, null, 'stone')
      corners(b, span, 1.4, H, C.caen)
      course(b, -span/2, span/2, 1.4, C.caen, .28, .4)
      b.local(0, 0, .02, 0, () => embattle(b, span, H, C.caen, .62))
    })
    b.box(0, H - .1, 0, W - .6, .12, D - .6, C.lead, null, 'plaster')
    // The forebuilding on the south front, with its stair up to the door.
    b.local(-W/2 + 3.1, 0, D/2 + 2.2, 0, () => {
      walls(b, 5.4, 4.4, 9.2, (span, x, z) => z > 0 ? [
        { u: 0, y: 4.6, w: .8, h: 1.7, head: 'round', fill: 'glass', lights: 1, depth: .6, dress: C.caen },
      ] : x > 0 ? [
        { u: 0, y: .3, w: 1.3, h: 2.5, head: 'round', fill: 'door', depth: .7, dress: C.caen },
      ] : [], C.wash, 'plaster', 0, span => corners(b, span, 0, 9.2, C.caen))
      pitched(b, 5.4, 4.4, 9.2, leaded(C.wash, .3))
    })
    // The apse of St John's Chapel stands out at the south-east corner.
    b.local(W/2 - .4, 0, D/2 - 3.4, 0, () => {
      drum(b, 3.2, 0, H - 1.2, 14, (i, w) => {
        if (i > 0 && i < 8) b.box(0, H - 1.6, .25, w, .3, .5, C.caen, null, 'stone')
        if (i > 0 && i < 7 && i % 2) {
          b.box(0, 13.6, .03, .7, 1.9, .05, C.dark)
          b.box(0, 14.6, .05, .9, .25, .12, C.caen, null, 'stone')
        }
      }, C.wash)
      b.cyl(0, H - 1, 0, 3.3, 3.3, .3, C.caen, 14, null, 'stone')
    })
    // Three square turrets and the round one at the north-east, each under
    // the lead cap and vane of Henry VIII's time.
    for (const x of sides) for (const z of sides) {
      const ne = x > 0 && z < 0, top = H + 4.6
      b.local(x*W/2, 0, z*D/2, 0, () => {
        if (ne) {
          drum(b, 2.1, 0, top, 14, (i, w) => {
            if (i % 3 === 0) b.box(0, top - 3.2, .02, .3, 1, .04, C.dark)
            if (i % 2) b.box(0, top + .55, .1, w*.9, .7, .4, C.caen, null, 'stone')
          }, C.wash)
          b.cyl(0, top + .1, 0, 2.25, 2.25, .26, C.caen, 14, null, 'stone')
          b.cyl(0, top + 1, 0, 1.55, 1.55, 1.6, C.lead, 12, null, 'plaster')
          ogee(b, 0, top + 1.8, 0, 1.85, 3.8, 12)
        } else {
          walls(b, 3.3, 3.3, top, (span, u, v) => (u === x || v === z) ? [
            { u: 0, y: top - 3.6, w: .5, h: 1.2, head: 'round', fill: 'dark', depth: .5, dress: C.caen },
          ] : [], C.wash, 'plaster', 0, span => {
            corners(b, span, 0, top, C.caen)
            b.local(0, 0, .02, 0, () => embattle(b, span, top, C.caen, .5))
          })
          b.box(0, top - .05, 0, 3.1, .12, 3.1, C.lead, null, 'plaster')
          b.cyl(0, top + .9, 0, 1.2, 1.2, 1.6, C.lead, 8, [0, PI/8, 0], 'plaster')
          ogee(b, 0, top + 1.7, 0, 1.5, 3.5, 8)
        }
      })
    }
  })
}

// One stretch of curtain wall, walk and battlements, its foot on the hill.
function curtain(ring, high, thick, c, b, skip = []) {
  const cx = ring.reduce((s, p) => s + p[0], 0) / ring.length
  const cz = ring.reduce((s, p) => s + p[1], 0) / ring.length
  ring.forEach((p, i) => {
    if (skip.includes(i)) return
    const q = ring[(i+1) % ring.length]
    const ground = max(lie(p[1]), lie(q[1])), top = ground + high
    b.along(p, q, 0, w => {
      const n = [-(q[1]-p[1]), q[0]-p[0]]
      const out = n[0]*((p[0]+q[0])/2 - cx) + n[1]*((p[1]+q[1])/2 - cz) > 0 ? 1 : -1
      b.box(0, (top - 3)/2, 0, w, top + 3, thick, c, null, 'stone')
      b.box(0, top - .02, 0, w, .06, thick - .1, C.lead, null, 'plaster')
      b.local(0, 0, out*thick/2, out > 0 ? 0 : PI, () => {
        embattle(b, w - 4.6, top, c, .62)
        // A battered plinth and patches of newer stone in the old rag.
        b.box(0, lie(p[1]) - .2, .35, w, 1.6, .7, mul(c, .93), [-.25, 0, 0], 'stone')
        const n2 = floor(w / 5)
        for (let j = 0; j < n2; j++) {
          const u = ((j + .5)/n2 - .5) * w
          b.box(u, top - 2.4 - (j % 3), .03, .16, 1.1, .06, C.dark)
          if (j % 3 === 1) b.wall([u - 1.1, .02], [u + .7, .02], top - 4.8, top - 3.2, mul(c, 1.07), 'stone')
        }
      })
    })
  })
}
// A round mural tower on the curtain, embattled, with arrow loops.
function mural(b, p, r, h, c, cap = false) {
  const g = lie(p[1]), top = g + h
  b.local(p[0], 0, p[1], 0, () => {
    drum(b, r, -3, top, 14, (j, w) => {
      if (j % 4 === 1) {
        b.box(0, top - 2.6, .02, .2, 1.5, .05, C.dark)
        b.box(0, top - 6, .02, .2, 1.3, .05, C.dark)
      }
      b.box(0, top + .32, -.12, w, .64, .45, c, null, 'stone')
      if (j % 2) b.box(0, top + .98, -.12, w*.9, .7, .45, c, null, 'stone')
    }, c)
    b.cyl(0, top - .05, 0, r - .3, r - .3, .1, C.lead, 14, null, 'plaster')
    b.cyl(0, top - .2, 0, r + .14, r + .14, .3, mul(c, 1.08), 14, null, 'stone')
    if (cap) {
      drum(b, r*.45, top, top + 2.2, 8, null, c)
      b.cyl(0, top + 3.1, 0, .05, r*.55, 1.9, C.lead, 8, null, 'plaster')
      b.box(0, top + 4.3, 0, .04, .6, .04, C.iron, null, 'metal')
    }
  })
}
// A twin-towered gate across the line of entry, which runs along local x.
function twinGate(b, x, z, h, c, r = 2.5) {
  const g = lie(z)
  b.local(x, g, z, 0, () => {
    for (const s of sides) b.local(0, 0, s*(1.5 + r*.8), 0, () => {
      drum(b, r, -2.5, h, 14, (j, w) => {
        if (j % 3 === 0) b.box(0, h - 2.6, .02, .2, 1.4, .05, C.dark)
        b.box(0, h + .32, -.1, w, .64, .4, c, null, 'stone')
        if (j % 2) b.box(0, h + .95, -.1, w*.9, .66, .4, c, null, 'stone')
      }, c)
      b.cyl(0, h - .05, 0, r - .3, r - .3, .1, C.lead, 14, null, 'plaster')
    })
    b.local(0, 0, 0, PI/2, () => {
      // The gate passage, rib-vaulted, with a portcullis groove and leaves.
      opening(b, 3, 4.6, 2.6, 1.2, h - 2.4, gothic, c)
      const wide = 3 + r*1.2
      block(b, 0, 0, wide, 4.6, h - 2.4, h, c)
      for (const s of sides) block(b, s*(wide + 3)/4, 0, (wide - 3)/2, 4.6, -2.5, h - 2.4, c)
      for (const s of sides) b.local(0, 0, s*2.3, s > 0 ? 0 : PI, () => {
        embattle(b, wide, h, c, .55)
        b.wall([-.25, .04], [.25, .04], h - 2, h - 1, C.dark, 'base')
      })
    })
  })
}

function scaffold(b, x, z) {
  // The scaffold on Tower Hill: a railed platform on posts with a stair.
  const g = fall(towerPlot.x - z) - fall(towerPlot.x)
  b.local(x, g, z, .2, () => {
    for (const u of [-2.2, 0, 2.2]) for (const v of [-2.2, 0, 2.2])
      b.box(u, 1.15, v, .26, 2.3, .26, C.grey, null, 'wood')
    b.box(0, 2.38, 0, 4.9, .16, 4.9, C.grey, null, 'wood')
    for (const s of sides) {
      b.box(s*2.4, 3.15, 0, .12, .1, 4.9, C.grey, null, 'wood')
      b.box(0, 3.15, s*2.4, 4.9, .1, .12, C.grey, null, 'wood')
      for (const u of [-2.4, -1.2, 0, 1.2, 2.4]) {
        b.box(s*2.4, 2.8, u, .1, .8, .1, C.grey, null, 'wood')
        if (Math.abs(u) < 2.4) b.box(u, 2.8, s*2.4, .1, .8, .1, C.grey, null, 'wood')
      }
      b.beam([s*2.2, .1, -2.2], [s*2.2, 2.3, 0], .14, .14, C.grey, 'wood')
    }
    for (let i = 0; i < 9; i++) b.box(-3.4 - i*.28, 2.2 - i*.26, 1.2, .3, .06, 1.1, C.grey, null, 'wood')
    for (const s of sides) b.beam([-2.5, 2.4, 1.2 + s*.56], [-5.9, .1, 1.2 + s*.56], .1, .14, C.grey, 'wood')
    b.box(.6, 2.68, -.4, .7, .42, .4, 0x5c4a3b, null, 'wood')
  })
}

function cannon(b, x, z, a = 0) {
  b.local(x, lie(z), z, a, () => {
    for (const s of sides) {
      b.box(s*.3, .52, 0, .12, .42, 1.6, C.oak, [.12, 0, 0], 'wood')
      for (const v of [-.6, .55]) b.cyl(s*.42, .3, v, .3, .3, .1, C.oak, 10, [0, 0, PI/2], 'wood')
    }
    b.box(0, .2, 0, .5, .12, 1.4, C.oak, null, 'wood')
    b.cyl(0, .82, .35, .12, .19, 2.7, 0x4d4a44, 10, [PI/2 - .06, 0, 0], 'metal')
    b.oval(0, .82, -1, .22, .22, .22, 0x4d4a44)
  })
  b.local(x + .8, lie(z), z - .6, 0, () => {
    for (const [u, v, y] of [[0, 0, .1], [.2, 0, .1], [.1, .17, .1], [.1, .06, .27]])
      b.oval(u, y, v, .2, .2, .2, 0x3b3a37)
  })
}

function lionTower(b, x, z) {
  // The royal menagerie, a low round bastion by the western entrance.
  const g = lie(z), top = g + 6.2
  b.local(x, 0, z, 0, () => {
    drum(b, 3.2, g - 2, top, 16, (j, w) => {
      if (j % 4 === 2) {
        b.box(0, g + 2.2, .03, .9, 1.1, .05, C.dark)
        bars(b, 0, g + 2.2 - .55, .9, 1.1, .06)
      }
      b.box(0, top + .32, -.1, w, .64, .4, C.ragOld, null, 'stone')
      if (j % 2) b.box(0, top + .95, -.1, w*.9, .64, .4, C.ragOld, null, 'stone')
    }, C.ragOld)
    b.cyl(0, top - .05, 0, 2.9, 2.9, .1, C.lead, 16, null, 'plaster')
    b.local(1.2, top, -.5, 0, () => {
      walls(b, 2.8, 2.6, 2.3, null, C.lime, 'plaster')
      pitched(b, 2.8, 2.6, 2.3, tiled(C.lime, 'plaster', 'barge'))
    })
  })
}

function tower(b) {
  whiteTower(b)
  // Outer and inner curtains of Kentish rag, their towers, and the gates.
  const outer = [[-27,23],[-27,17],[-27,9],[-27,-13],[-16,-24],[14,-26],[27,-13],[27,23]]
  const inner = [[-20,16],[-20,-4],[-14,-16],[1,-19],[12,-18],[20,-7],[20,8],[15,16],[-3.7,16],[-8.3,16]]
  curtain(outer, 6.2, 1.9, C.ragGrey, b, [1])
  curtain(inner, 9.4, 2.2, C.rag, b, [8])
  outer.forEach((p, i) => { if (i !== 1 && i !== 2) mural(b, p, 2.9, 8.4 + i % 2, C.ragGrey, false) })
  inner.forEach((p, i) => { if (i < 8) mural(b, p, i === 0 ? 3.1 : 2.4, 12.4 + i % 3, C.rag, i === 1 || i === 5) })
  // The Byward Tower, and the Middle Tower beyond it on the causeway.
  twinGate(b, -27, 13, 9.8, C.ragGrey)
  twinGate(b, -38.5, 13, 8.6, C.ragOld, 2.2)
  b.local(-37, lie(13), 13, 0, () => {
    b.box(0, -.25, 0, 18, .5, 4, C.ragOld, null, 'stone')
    for (const s of sides) b.box(0, .4, s*1.95, 18, .8, .3, C.ragOld, null, 'stone')
  })
  lionTower(b, -42.5, -4)
  // The Garden (Bloody) Tower over the gate into the inner ward.
  b.local(-6, lie(16), 16, 0, () => {
    opening(b, 3.4, 6, 2.6, 1.2, 4.6, gothic, C.rag)
    block(b, 0, 0, 4.6, 6, 4.6, 13.2, C.rag)
    for (const s of sides) block(b, s*2, 0, .6, 6, -2, 4.6, C.rag)
    for (const s of sides) b.local(0, 0, s*3, s > 0 ? 0 : PI, () => {
      embattle(b, 4.6, 13.2, C.rag, .55)
      b.box(0, 8.5, .03, .9, 1.4, .05, C.dark)
      b.box(0, 9.4, .06, 1.2, .2, .12, C.ashlar, null, 'stone')
    })
  })
  // St Thomas's Tower over the water gate: Traitors' Gate on the river.
  b.local(-5.5, 0, 25.5, 0, () => {
    const g = lie(25.5)
    b.local(0, g, 0, 0, () => {
      block(b, 0, 0, 12.4, 5.8, 4.4, 9.6, C.ragGrey)
      opening(b, 7, 5.8, 1.2, 3, 4.4, round, C.ragGrey)
      for (const s of sides) b.box(s*4.8, 1.5, 0, 2.8, 5.8, 5.8, C.ragGrey, null, 'stone')
      b.local(0, 0, 2.9, 0, () => {
        b.wall([-3.5, .03], [3.5, .03], -2.6, 1.25, 0x2f3a37, 'metal')
        for (let i = -8; i <= 8; i++) b.box(i*.4, .4, .12, .09, 2.6, .09, C.oak, null, 'wood')
        for (const y of [-.4, .5, 1.2]) b.box(0, y, .16, 7, .12, .1, C.oak, null, 'wood')
        for (let i = -2; i <= 2; i++) {
          b.box(i*2.3, 6.2, .02, .9, 1.7, .05, C.dark)
          b.box(i*2.3, 7.1, .05, 1.1, .2, .12, C.ashlar, null, 'stone')
        }
        embattle(b, 12.4, 9.6, C.ragGrey, .55)
      })
      b.local(0, 0, -2.9, PI, () => embattle(b, 12.4, 9.6, C.ragGrey, .55))
      b.box(0, 9.55, 0, 12, .1, 5.4, C.lead, null, 'plaster')
      for (const s of sides) b.local(s*6.2, 0, 2.6, 0, () => {
        drum(b, 1.6, -3, 11.6, 12, (j, w) => {
          b.box(0, 11.9, -.1, w, .6, .35, C.ragGrey, null, 'stone')
          if (j % 3 === 0) b.box(0, 8.6, .02, .18, 1.2, .05, C.dark)
        }, C.ragGrey)
        b.cyl(0, 11.55, 0, 1.3, 1.3, .1, C.lead, 12, null, 'plaster')
      })
    })
  })
  // Inside the inner ward: the chapel of St Peter ad Vincula, the timber
  // lodgings of the Lieutenant, the old palace hall and the ordnance stores.
  b.local(-6, lie(-14), -14.2, PI/2, () => {
    walls(b, 5.2, 12, 6.2, (span, x, z) => !x ? [] : [0, 1, 2].map(i => ({
      u: (i - 1)*3.6, y: 1.6, w: 1.5, h: 3.2, head: 'four', fill: 'glass', lights: 3, dress: C.ashlar,
    })), C.flint, 'stone', 0, span => corners(b, span, 0, 6.2))
    b.local(0, 0, 0, PI/2, () => pitched(b, 12, 5.2, 6.2, leaded(C.flint, .45)))
    b.local(0, 0, -7.5, 0, () => {
      walls(b, 3, 3, 9.5, null, C.flint, 'stone', 0, span => {
        corners(b, span, 0, 9.5)
        b.local(0, 0, .02, 0, () => embattle(b, span, 9.5, C.flint, .45))
      })
      b.box(0, 9.45, 0, 2.8, .1, 2.8, C.lead, null, 'plaster')
      b.cyl(0, 10.4, 0, .05, 1, 1.9, C.lead, 8, null, 'plaster')
    })
  })
  b.local(-15, lie(6), 6, 0, () => {
    walls(b, 5.6, 14, 2.8, (span, x, z) => x > 0 ? [-4.5, 0, 4.5].map(u => ({
      u, y: .9, w: 1.4, h: 1.2, head: 'flat', fill: 'glass', lights: 3, dress: C.ashlar,
    })) : [], C.rag, 'stone')
    b.local(0, 2.8, 0, 0, () => {
      b.box(0, 0, 0, 6.2, .3, 14.6, C.oak, null, 'wood')
      b.local(.3, 0, 0, 0, () => {
        around(b, 6.2, 14.6, (span, x) => {
          b.wall([-span/2, 0], [span/2, 0], .15, 5.6, C.lime, 'plaster', shade)
          b.local(-span/2, 0, 0, 0, () => framing(b, 0, span, .15, 5.6, { storeys: [2.9], studs: .5, c: C.grey }))
          if (x > 0) for (const u of [-4.4, 0, 4.4]) b.local(0, 0, 0, 0, () => oriel(b, u, 1, 1.6, 1.2, .5, C.grey))
        })
        b.local(0, 0, 0, PI/2, () => pitched(b, 14.6, 6.2, 5.6, tiled(C.lime, 'plaster', 'barge', 1.05)))
      })
      chimney(b, -2, -3, 4, 9.6, { shafts: 2 })
      chimney(b, -2, 4, 4, 9.6, { shafts: 3 })
    })
  })
  b.local(6, lie(12.6), 12.6, PI/2, () => {
    walls(b, 5.4, 12, 7.6, (span, x, z) => !x ? [] : [-3.6, 0, 3.6].map(u => ({
      u, y: 3, w: 1.4, h: 3.4, head: 'point', fill: 'glass', lights: 2, dress: C.ashlar, label: true,
    })), C.ragOld, 'stone', 0, span => corners(b, span, 0, 7.6))
    b.local(0, 0, 0, PI/2, () => pitched(b, 12, 5.4, 7.6, tiled(C.ragOld, 'stone', 'coped', .9)))
  })
  b.local(16.6, lie(-2), -2, 0, () => {
    walls(b, 5.4, 12, 8.6, (span, x, z) => x ? [-4, -1.3, 1.3, 4].map(u => ({
      u, y: 4.8, w: 1, h: 1.4, head: 'flat', fill: 'glass', lights: 2, dress: C.ashlar,
    })) : [], C.brick, 'brick', 0, span => corners(b, span, 0, 8.6))
    b.local(0, 0, 0, PI/2, () => pitched(b, 12, 5.4, 8.6, tiled(C.brick, 'brick', 'coped', 1)))
  })
  // Ordnance on Tower Wharf, trained on the river.
  for (let i = 0; i < 9; i++) cannon(b, -25 + i*6.2, 39.6, 0)
  scaffold(b, -19, -54)
}

// ---------------------------------------------------------------- City gates
// +z is the outside of the gate. The passage leaves its middle three fifths
// (6.6 m of the 11 m template) clear to four metres; the side towers stand on
// the collision boxes at x = ±3.3 to ±5.5.
const gateKinds = {
  ludgate:     { h: 11.8, plan: 'square',  c: C.fresh,  prison: true, crown: 'battle' },
  newgate:     { h: 12.8, plan: 'canted',  c: C.soot,   prison: true, crown: 'battle', rows: 2 },
  aldersgate:  { h: 10.2, plan: 'round',   c: C.rag,    timber: true, crown: 'battle' },
  cripplegate: { h: 9.4,  plan: 'square',  c: C.ragGrey, crown: 'battle', low: true },
  moorgate:    { h: 8.4,  plan: 'low',     c: C.rag,    crown: 'roof' },
  aldgate:     { h: 10.2, plan: 'round',   c: C.ragOld, worn: true, crown: 'battle', double: true },
  bishopsgate: { h: 10.4, plan: 'square',  c: C.rag,    crown: 'battle' },
  gate:        { h: 9.8,  plan: 'square',  c: C.rag,    crown: 'battle' },
}
// Outline of the right-hand tower, its walls in order so each looks outward.
function towerPlan(kind) {
  const x0 = 3.3, x1 = 5.6, z0 = -2.5, z1 = 2.5
  if (kind === 'canted') return [[x0, z1], [x1 - .6, z1], [x1, z1 - .6], [x1, z0 + .6], [x1 - .6, z0], [x0, z0]]
  if (kind === 'round') {
    const pts = [[x0, z1 - 1.15]], cx = (x0 + x1)/2, r = (x1 - x0)/2
    for (let i = 1; i < 8; i++) {
      const a = PI - i*PI/8
      pts.push([cx + r*cos(a), z1 - 1.15 + r*sin(a)])
    }
    pts.push([x1, z1 - 1.15], [x1, z0], [x0, z0])
    return pts
  }
  return [[x0, z1], [x1, z1], [x1, z0], [x0, z0]]
}
const mirror = pts => pts.map(([x, z]) => [-x, z]).reverse()

// The leaves of the gate, folded back against the walls of the passage.
function leaves(b, spring, wicket = true) {
  for (const s of sides) b.local(s*3.22, 0, 0, s > 0 ? -PI/2 : PI/2, () => {
    const w = 3.2, h = spring - .1
    b.wall([-w/2, .02], [w/2, .02], 0, h, C.oak, 'wood')
    for (let i = 1; i < 10; i++) b.box(-w/2 + i*w/10, h/2, .04, .02, h, .02, mul(C.oak, .55))
    for (const y of [.5, h/2, h - .5]) {
      b.box(0, y, .06, w*.9, .1, .03, C.iron, null, 'metal')
      for (let k = 0; k < 9; k++) b.box(-w*.4 + k*w*.1, y, .08, .04, .04, .02, C.iron, null, 'metal')
    }
    for (let k = 0; k < 6; k++) b.beam([-w/2 + .2, .5 + k*.02, .05], [w/2 - .2, h - .5, .05], .14, .04, mul(C.oak, .85), 'wood')
    if (wicket && s > 0) {
      b.box(.4, 1, .07, .9, 1.9, .02, mul(C.oak, .5))
      b.box(.4, 1, .085, .8, 1.8, .02, mul(C.oak, 1.1), null, 'wood')
      b.cyl(.75, 1.05, .1, .05, .05, .02, C.iron, 8, [PI/2, 0, 0], 'metal')
    }
  })
}
// The raised portcullis: its iron-shod teeth show under the head of the arch.
function portcullis(b, z, spring, rise, half) {
  for (let x = -half + .25; x < half - .1; x += .42) {
    const t = Math.abs(x)/half, top = spring + rise*Math.sqrt(max(0, 1 - t*t))*.97
    const bottom = max(spring - .15, top - .9)
    if (top - bottom < .1) continue
    b.box(x, (top + bottom)/2, z, .1, top - bottom, .12, C.oak, null, 'wood')
    b.box(x, bottom - .1, z, .07, .2, .08, C.iron, null, 'metal')
  }
  b.box(0, spring + .15, z, half*2 - .4, .12, .13, C.oak, null, 'wood')
  for (const s of sides) b.box(s*(half + .02), spring/2, z, .12, spring, .22, C.dark)
}

function gatehouse(b, kind) {
  const g = gateKinds[kind], { h, c } = g
  const width = 6.6, thick = 3.84, spring = 4.05, rise = 1.85
  const top = spring + rise + .8
  const flat = [[-1, 0], [-.94, .38], [-.8, .62], [-.55, .82], [0, 1], [.55, .82], [.8, .62], [.94, .38], [1, 0]]
  // The passage, its vault and the arches of both faces.
  opening(b, width, thick, spring, rise, top, kind === 'ludgate' || kind === 'cripplegate' ? flat : gothic, c)
  for (let z = -1.5; z <= 1.5; z += 1) b.box(0, spring + rise - .06, z, width, .14, .16, mul(c, .9), null, 'stone')
  leaves(b, spring)
  portcullis(b, 1.45, spring, rise, width/2)
  if (g.double) for (const s of sides) for (const y of [.7, 3.2]) b.box(s*3.25, y, -1.4, .14, .16, .14, C.iron, null, 'metal')
  // The body over the passage: two faces with their windows and sculpture.
  const body = h
  b.box(0, (top + body)/2, 0, width - .1, body - top, thick - .2, mul(c, .8), null, 'stone')
  b.box(0, body - .05, 0, width, .1, thick, C.lead, null, 'plaster')
  for (const s of sides) b.local(0, 0, s*thick/2, s > 0 ? 0 : PI, () => {
    const out = s > 0
    const holes = []
    const prison = g.prison
    const win = (u, y, w, hh) => holes.push({ u, y, w, h: hh, head: prison ? 'flat' : 'four', fill: prison ? 'dark' : 'glass', lights: 2, depth: .45, dress: C.ashlar, label: true })
    if (kind === 'ludgate') { win(-2.35, top + .5, 1, 1.5); win(2.35, top + .5, 1, 1.5) }
    else if (kind === 'newgate') { for (const u of [-2.4, 2.4]) win(u, top + .4, 1, 1.4); for (const u of [-2.4, -.8, .8, 2.4]) win(u, top + 3.2, .8, 1.3) }
    else if (kind === 'moorgate') win(0, top + .3, 1.4, 1.2)
    else if (g.timber && !out) {}
    else { win(-1.9, top + .5, 1.1, 1.5); win(1.9, top + .5, 1.1, 1.5) }
    wallOf(b, width, body, holes, c, 'stone', top)
    if (prison) for (const hl of holes) bars(b, hl.u, hl.y, hl.w, hl.h, .02)
    course(b, -width/2, width/2, top, mul(c, 1.06), .22, .2)
    if (g.crown === 'battle') embattle(b, width, body, c, .55)
    // Lanterns either side of the arch, and the arms of the City.
    for (const k of sides) lantern(b, k*3.6, 4.2, .02)
    if (kind === 'ludgate') {
      if (out) {
        niche(b, 0, top + .25, 1.25, 2.5)
        statue(b, 0, top + .3, .25, 2.2, { queen: true, crown: true, sceptre: true, orb: true, robe: C.caen })
        royalArms(b, 0, body - 1.3, .1, .78)
        for (const k of sides) cityArms(b, k*2.35, body - 1.5, .08, .55)
      } else {
        for (const u of [-1.55, 0, 1.55]) {
          niche(b, u, top + .25, 1.05, 2.3)
          statue(b, u, top + .3, .25, u ? 1.85 : 2.05, { crown: true, sceptre: !u, sword: !!u, robe: C.caen })
        }
        cityArms(b, 0, body - 1.2, .08, .6)
      }
    } else if (kind === 'newgate') {
      if (out) for (const u of [-.8, .8]) {
        niche(b, u, top + .3, .95, 2.1, C.soot, 0x4b463f)
        statue(b, u, top + .35, .22, 1.8, { robe: mul(C.soot, 1.1), worn: 1, sword: u > 0 })
      }
      cityArms(b, 0, body - 1.15, .08, .55)
      // Soot down the wall from the wardens' chimneys and the prison's fires.
      for (const u of [-2.9, -1.2, .4, 2.1]) b.wall([u - .25, .015], [u + .25, .015], top, body - .4, mul(c, .82), 'stone')
    } else if (kind === 'moorgate') { for (const k of sides) cityArms(b, k*2.2, top + .9, .08, .5) }
    else if (!(g.timber && !out)) cityArms(b, 0, top + 1.5, .08, .6)
    if (g.timber && !out) {
      // Aldersgate: the timber lodgings built on to its inner face.
      b.local(0, top - .3, .6, 0, () => {
        b.box(0, 0, -.3, width + .3, .25, 1.4, C.grey, null, 'wood')
        for (const k of sides) b.box(k*(width/2 - .25), -.5, -.1, .2, 1, .2, C.grey, [0, 0, 0], 'wood')
        b.wall([-width/2, 0], [width/2, 0], 0, 5.2, C.lime, 'plaster', shade)
        framing(b, -width/2, width/2, 0, 5.2, { storeys: [2.5], studs: .42, c: C.grey, braces: false })
        for (const u of [-1.7, 1.7]) oriel(b, u, .7, 1.5, 1.1, .45, C.grey)
        oriel(b, 0, 3.2, 2.4, 1.1, .45, C.grey)
        for (const k of sides) b.wall([k*width/2, 0], [k*width/2, -.6], 0, 5.2, C.lime, 'plaster')
      })
      b.local(-width/2 - .15, top + 4.9, 1.0, 0, () => roof(b, width + .3, 2.2, 0, tiled(C.lime, 'plaster', 'barge', 1.1)))
    }
    if (g.worn) for (const [u, y, w] of [[-2.2, top + .2, 1.1], [1.3, top + 2.6, .9], [-.4, body - 2, 1.3]])
      b.wall([u - w/2, .015], [u + w/2, .015], y, y + .7, mul(c, 1.12), 'stone')
    if (g.prison && !out) {
      // The grate at which the prisoners begged from passers-by.
      b.local(width/2 + 1.1, 0, -.6, 0, () => {
        b.wall([-.45, .02], [.45, .02], 1, 1.65, C.dark, 'base')
        bars(b, 0, 1, .9, .65, .05)
        b.box(0, .9, .1, 1.1, .1, .25, C.ashlar, null, 'stone')
        b.box(0, .78, .12, .34, .22, .18, C.oak, null, 'wood')
        b.box(0, .91, .12, .2, .02, .04, C.iron, null, 'metal')
      })
    }
  })
  if (kind === 'moorgate') b.local(-width/2 - 1.2, body - .1, thick/2 + .25, 0, () =>
    roof(b, width + 2.4, thick + .5, 0, tiled(c, 'stone', 'coped', .9)))
  // The flanking towers.
  const plan = towerPlan(g.plan), tall = kind === 'moorgate' ? 6.2 : h + (g.low ? .6 : 1.4)
  for (const s of sides) {
    const pts = s > 0 ? plan : mirror(plan)
    prism(b, pts, -.4, tall, c, 'stone', (w, nx, nz, i) => {
      b.local(0, 0, 0, 0, () => {
        if (kind !== 'moorgate') embattle(b, w + .05, tall, c, .5)
        else parapet(b, -w/2, w/2, tall, .6, c)
        b.box(0, .35, .12, w + .02, .9, .25, mul(c, .9), [-.2, 0, 0], 'stone')
        if (nz > .7 || nx*s > .7) {
          // Loops and small windows, barred at the prisons.
          const loops = kind === 'moorgate' ? [3.2] : g.rows ? [2.4, 5.4, 8.4, tall - 2.2] : [2.4, 5.6, tall - 2.4]
          for (const y of loops) {
            const ww = y > 5 && w > 1.6 ? .55 : .2
            b.box(0, y + .6, .03, ww, 1.2, .05, C.dark)
            b.box(0, y - .05, .07, ww + .3, .12, .12, C.ashlar, null, 'stone')
            b.box(0, y + 1.28, .07, ww + .3, .12, .12, C.ashlar, null, 'stone')
            if (g.prison && ww > .3) bars(b, 0, y, ww, 1.2, .07)
          }
        }
        if (g.worn && i % 2) b.box(0, tall + .35, -.1, .5, .14, .3, C.moss)
      })
    })
    if (g.plan !== 'round') for (const [x, z] of pts) b.box(x, tall/2, z, .14, tall + .6, .14, mul(c, 1.08), null, 'stone')
  }
  // Ludgate's fresh dressings: quoins on the new work of 1586.
  if (kind === 'ludgate') for (const s of sides) b.local(0, 0, s*thick/2, s > 0 ? 0 : PI, () => corners(b, width, top, h, C.caen))
}

// The Tower postern: by Stow's time a mean gate of timber between the stumps
// of the old stone one.
function postern(b) {
  for (const s of sides) b.local(s*5.4, 0, 0, 0, () => {
    walls(b, 2, 3, 5.2, null, C.ragOld, 'stone')
    b.box(0, 5.4, 0, 2.2, .3, 3.2, mul(C.ragOld, .9), [.1, 0, .05], 'stone')
    for (const [y, u] of [[1.2, -.3], [3.4, .4]]) b.box(u, y, 1.52, .7, .4, .05, mul(C.brick, .8), null, 'brick')
    b.box(0, 5.6, 0, 1.6, .16, 2.4, C.moss)
  })
  // Posts, a lintel and a little room over the way.
  for (const s of sides) b.box(s*4.25, 2.6, 0, .32, 5.2, .32, C.grey, null, 'wood')
  b.box(0, 5.3, 0, 9, .36, .4, C.grey, null, 'wood')
  for (const s of sides) b.beam([s*4.2, 3.6, 0], [s*3.1, 5.15, 0], .16, .16, C.grey, 'wood')
  b.local(0, 5.5, 0, 0, () => {
    around(b, 6.6, 2.6, (span, x) => {
      b.wall([-span/2, 0], [span/2, 0], 0, 2.4, C.lime, 'plaster', shade)
      b.local(-span/2, 0, 0, 0, () => framing(b, 0, span, 0, 2.4, { studs: .5, c: C.grey, braces: false }))
      if (!x) oriel(b, 0, .7, 1.4, .9, .3, C.grey)
    })
    pitched(b, 6.6, 2.6, 2.4, tiled(C.lime, 'plaster', 'barge', 1))
  })
}

// The priory gate at Clerkenwell, of 1504: a room over a low Tudor arch, with
// taller wings. In the 1590s it housed the office of the Master of the Revels,
// where Edmund Tilney read and licensed plays.
function priory(b) {
  const tudor = [[-1,0],[-.92,.37],[-.75,.59],[-.42,.78],[0,1],
    [.42,.78],[.75,.59],[.92,.37],[1,0]]
  const c = C.rag
  opening(b,6.6,4.74,4,1.45,5.94,tudor,c)
  block(b,0,0,6.61,4.75,5.94,10.25,c)
  for (const s of sides) {
    b.local(4.4*s,0,.32,0,() => {
      walls(b, 2.2, 5.38, 11.48, (span, x, z) => {
        if (x) return []
        const holes = [0, 1, 2].map(i => ({ u: 0, y: 3.4 + i*2.6, w: .7, h: 1.5, head: 'four', fill: 'glass', lights: 1, depth: .4 }))
        holes.push(z < 0 ? { u: 0, y: 0, w: 1.15, h: 2.4, head: 'four', fill: 'door', depth: .5, label: true }
          : { u: 0, y: .9, w: 1.4, h: 1.8, head: 'four', fill: 'glass', lights: 2, depth: .4, label: true })
        return holes
      }, c, 'stone', 0, (span) => {
        corners(b, span, 0, 11.48)
        embattle(b, span, 11.48, c, .5)
      })
      b.box(0, 11.43, 0, 2, .1, 5.2, C.lead, null, 'plaster')
    })
    b.local(0,0,s*2.38,s>0?0:PI,() => {
      embattle(b, 6.6, 10.25, c, .55)
      course(b, -3.3, 3.3, 6.04, C.ashlar, .23, .34)
      wallOf(b, 6.6, 10.25, [{ u: 0, y: 7.1, w: 3.4, h: 2.4, head: 'four', fill: 'glass', lights: 3, depth: .45, label: true }], c, 'stone', 5.94)
      // Shields of the Order and of Prior Docwra under the great window.
      for (const k of [-1, 0, 1]) {
        b.box(k, 6.72, .1, .7, .8, .08, k ? C.red : C.white)
        b.box(k, 6.72, .15, k ? .1 : .5, k ? .62 : .1, .04, k ? C.white : C.red)
        b.box(k, 6.72, .15, k ? .5 : .1, k ? .1 : .62, .04, k ? C.white : C.red)
      }
      for (const k of sides) lantern(b, k*3.6, 4.1, .02)
      if (s > 0) {
        // The royal arms over the gate: the office of the Revels, licensed under the Crown.
        royalArms(b, 0, 9.6, .3, .45)
        // A painted board on an iron bracket by the wicket.
        b.box(-4.4, 3.4, 1.1, .04, .04, 1.1, C.iron, null, 'metal')
        b.box(-4.4, 2.9, 1.55, .06, .8, 1.1, 0x5b3326, null, 'wood')
        b.box(-4.36, 2.9, 1.55, .02, .6, .9, C.white)
        for (const k of sides) b.local(-4.4 + k*.045, 2.92, 1.55, k*PI/2, () => royalArms(b, 0, 0, 0, .26))
      }
    })
  }
  leaves(b, 4)
}

// ---------------------------------------------------------------- Churches
// A City parish church of the fifteenth century: nave and aisles under lead
// behind parapets, a clerestory, Perpendicular windows, and a west tower.
// +z is the west front. The plan fills a 12 by 25 m template; the aisles stand
// at x = ±4.6, the buttresses reach the collision box at ±5.5.
const churchForms = {
  sepulchre:   { tower: 20.5, crown: 'pinnacles', porch: 2, wall: 'rag', clock: true, turret: false },
  bride:       { tower: 17.5, crown: 'battle', wall: 'rag', porch: 1 },
  dunstan:     { tower: 15, crown: 'cupola', wall: 'rag', porch: 0 },
  andrew:      { tower: 18.5, crown: 'battle', wall: 'rag', porch: 1 },
  giles:       { tower: 18, crown: 'battle', wall: 'flint', porch: 1, clock: true },
  cree:        { tower: 14.5, crown: 'spirelet', wall: 'rag', porch: 0 },
  olave:       { tower: 13.5, crown: 'cupola', wall: 'flint', porch: 1, small: true },
  allhallows:  { tower: 15.5, crown: 'spirelet', wall: 'rag', porch: 1 },
  botolph:     { tower: 15, crown: 'spirelet', wall: 'flint', porch: 1 },
  botolphAld:  { tower: 13.5, crown: 'battle', wall: 'rag', porch: 0, small: true },
  bartholomew: { priory: true },
  greyfriars:  { tower: 19, crown: 'spirelet', wall: 'rag', porch: 1, tall: true },
  olaveS:      { tower: 16, crown: 'battle', wall: 'flint', porch: 1 },
  george:      { tower: 16.5, crown: 'battle', wall: 'rag', porch: 1 },
  magdalen:    { tower: 14.5, crown: 'battle', wall: 'flint', porch: 1 },
}
const crowns = ['battle', 'battle', 'spirelet', 'cupola', 'pinnacles', 'battle']

function parish(b, form, seed) {
  const r = stream(seed * 7 + 3)
  const o = churchForms[form] || {
    tower: 14 + r()*4.5, crown: crowns[floor(r()*crowns.length)], wall: r() < .35 ? 'flint' : 'rag',
    porch: r() < .7 ? 1 : 0, clock: r() < .25,
  }
  if (o.priory) return priory_church(b)
  const c = o.wall === 'flint' ? C.flint : C.rag
  const aisle = o.small ? 4.9 : o.tall ? 6.6 : 5.5, clere = aisle + (o.tall ? 4.4 : 3.2), half = 4.6, nave = 2.8
  const z0 = -11.7, z1 = 6.9, len = z1 - z0, mid = (z0 + z1)/2
  const bays = 6, pitch = len / bays
  const portSide = seed % 2 ? 1 : -1
  b.local(0, 0, mid, 0, () => {
    // Aisle walls: three-light windows between buttresses, a door in one bay.
    for (const s of sides) b.local(s*half, 0, 0, s*PI/2, () => {
      const holes = []
      for (let i = 0; i < bays; i++) {
        const u = (i + .5 - bays/2)*pitch
        if (o.porch && s === portSide && i === (s > 0 ? 1 : bays - 2)) holes.push({ u, y: 0, w: 1.3, h: 2.6, head: 'four', fill: 'door', depth: .5, label: true })
        else holes.push({ u, y: 1.3, w: 1.75, h: aisle - 2.3, head: 'four', fill: 'glass', lights: 3, depth: .35, label: true })
      }
      wallOf(b, len, aisle, holes, c, 'stone')
      corners(b, len, .4, aisle)
      // The porch over the side door, one or two storeys.
      if (o.porch && s === portSide) b.local((( s > 0 ? 1 : bays - 2) + .5 - bays/2)*pitch, 0, .85, 0, () => {
        const ph = o.porch > 1 ? 7.4 : 3.8, two = o.porch > 1
        walls(b, 2.8, 1.7, ph, (span, x, z) => z > 0 ? [
          { u: 0, y: 0, w: 1.6, h: 2.9, head: two ? 'four' : 'point', fill: 'dark', depth: .5, label: true },
          ...(two ? [{ u: 0, y: 4.2, w: 1.3, h: 1.8, head: 'four', fill: 'glass', lights: 2, depth: .3, label: true }] : []),
        ] : [], c, 'stone', 0, (span, x, z) => {
          corners(b, span, .3, ph)
          if (two && z >= 0) embattle(b, span, ph, c, .5)
        })
        if (two) {
          b.box(0, ph - .05, 0, 2.6, .1, 1.5, C.lead, null, 'plaster')
          b.local(0, 0, .85, 0, () => { niche(b, 0, 3.15, .55, .9); statue(b, 0, 3.2, .2, .8, { robe: C.caen, worn: 1 }) })
        } else b.local(0, 0, 0, PI/2, () => pitched(b, 1.7, 2.8, ph, leaded(c, .8)))
      })
      b.local(-len/2, 0, 0, 0, () => {
        for (let i = 0; i <= bays; i++) stepped(b, i*pitch, aisle - .6, .55, .8, c, 'stone', 0)
      })
      parapet(b, -len/2, len/2, aisle, .55, c)
      course(b, -len/2, len/2, aisle - .1, C.ashlar, .18, .18)
    })
    // The east and west walls of the aisles.
    for (const s of sides) b.local(0, 0, s*len/2, s > 0 ? 0 : PI, () => {
      for (const k of sides) b.local(k*(half + nave)/2, 0, 0, 0, () => {
        wallOf(b, half - nave, aisle, [{ u: 0, y: 1.4, w: 1.2, h: aisle - 2.6, head: 'four', fill: 'glass', lights: 2, depth: .35, label: true }], c)
        parapet(b, -(half - nave)/2, (half - nave)/2, aisle, .55, c)
      })
      if (s < 0) {
        wallOf(b, nave*2, clere, [{ u: 0, y: 1.6, w: 3.6, h: clere - 2.6, head: 'point', fill: 'glass', lights: 5, depth: .4, label: true }], c)
        for (const k of sides) stepped(b, k*(nave + .3), aisle + 1, .6, .9, c, 'stone', 0)
      } else wallOf(b, nave*2, clere, [], c)
    })
    // Lean-to lead roofs over the aisles and the clerestory above them.
    for (const s of sides) {
      b.face([s*half, aisle - .05, len/2], [s*half, aisle - .05, -len/2], [s*nave, aisle + .85, -len/2], [s*nave, aisle + .85, len/2], C.lead, 'plaster')
      b.local(s*nave, 0, 0, s*PI/2, () => {
        const holes = []
        for (let i = 0; i < bays; i++) holes.push({ u: (i + .5 - bays/2)*pitch, y: aisle + 1.15, w: 1.55, h: clere - aisle - 1.55, head: 'four', fill: 'glass', lights: 2, depth: .3 })
        wallOf(b, len, clere, holes, c, 'stone', aisle + .7)
        embattle(b, len, clere, c, .55)
      })
    }
    b.local(0, 0, 0, PI/2, () => pitched(b, len, nave*2, clere - .1, leaded(c, .22)))
  })
  // The west tower.
  const H = o.tower, s4 = o.small ? 4.4 : 4.9, belfry = H - 4.3
  b.local(0, 0, 9.47, 0, () => {
    walls(b, s4, s4, H, (span, x, z) => {
      const holes = [{ u: 0, y: belfry + .5, w: 1.3, h: 2.6, head: 'point', fill: 'louvre', depth: .5, label: true }]
      if (z > 0) {
        holes.push({ u: 0, y: 0, w: 1.45, h: 3.1, head: 'four', fill: 'door', depth: .7, label: true })
        holes.push({ u: 0, y: 4.2, w: 2.1, h: 3.4, head: 'point', fill: 'glass', lights: 3, depth: .5, label: true })
      } else if (!z) holes.push({ u: 0, y: H*.48, w: .5, h: 1.1, head: 'four', fill: 'dark', depth: .4 })
      return holes
    }, c, 'stone', 0, (span, x, z) => {
      course(b, -span/2, span/2, belfry, C.ashlar, .22, .2)
      course(b, -span/2, span/2, 3.6, C.ashlar, .18, .16)
      course(b, -span/2, span/2, H - .12, C.ashlar, .2, .22)
      b.local(-span/2, 0, 0, 0, () => {
        for (const u of [.35, span - .35]) stepped(b, u, belfry - .3, .6, .85, c, 'stone', 0)
      })
      embattle(b, span, H, c, .5)
      if (o.clock && z > 0) dial(b, 0, belfry - 1.1, .12, .62)
    })
    b.box(0, H - .05, 0, s4 - .3, .1, s4 - .3, C.lead, null, 'plaster')
    // A stair turret at one corner rises above the battlements.
    if (o.turret !== false) {
      const tx = (seed % 3 ? 1 : -1) * (s4/2 + .15), tz = -s4/2 - .2
      b.local(tx, 0, tz, 0, () => {
        drum(b, .95, 0, H + 2.1, 8, (j, w) => { if (j % 2 === 0) b.box(0, H + 2.4, -.08, w, .55, .3, c, null, 'stone') }, c)
        if (o.crown === 'cupola' || seed % 4 === 1) b.cyl(0, H + 2.85, 0, .05, 1.05, 1.4, C.lead, 8, null, 'plaster')
        for (let k = 1; k < 5; k++) b.box(0, k*H/5, .97, .1, .5, .05, C.dark)
      })
    }
    // The crown of the tower.
    if (o.crown === 'pinnacles') {
      for (const x of sides) for (const z of sides) b.local(x*(s4/2 - .3), H, z*(s4/2 - .3), 0, () => {
        b.box(0, 1.3, 0, .75, 2.6, .75, c, null, 'stone')
        b.box(0, 2.65, 0, .9, .2, .9, C.ashlar, null, 'stone')
        b.cyl(0, 4.2, 0, .03, .5, 2.9, c, 4, [0, PI/4, 0], 'stone')
        for (let k = 0; k < 5; k++) for (const a of [0, 1, 2, 3])
          b.box(sin(a*PI/2)*(.42 - k*.08), 3.1 + k*.55, cos(a*PI/2)*(.42 - k*.08), .12, .12, .12, C.ashlar, null, 'stone')
        b.box(0, 5.9, 0, .04, .7, .04, C.iron, null, 'metal')
        b.box(.22, 6.1, 0, .4, .22, .02, C.gilt)
      })
    } else if (o.crown === 'spirelet') {
      b.cyl(0, H + 3.2, 0, .04, s4*.32, 6.4, C.lead, 8, [0, PI/8, 0], 'plaster')
      b.oval(0, H + 6.5, 0, .28, .28, .28, C.gilt)
      b.box(0, H + 7.2, 0, .04, 1.1, .04, C.iron, null, 'metal')
      b.box(.3, H + 7.45, 0, .55, .3, .02, C.gilt)
    } else if (o.crown === 'spire') {
      b.cyl(0, H + 6.5, 0, .04, s4*.42, 13, C.lead, 8, [0, PI/8, 0], 'plaster')
      b.oval(0, H + 13.1, 0, .3, .3, .3, C.gilt)
      b.box(0, H + 13.8, 0, .04, 1.1, .04, C.iron, null, 'metal')
      b.box(.3, H + 14, 0, .55, .3, .02, C.gilt)
    } else if (o.crown === 'cupola') {
      // A timber bell-cote, open on all sides, under a lead ogee.
      b.local(0, H, 0, 0, () => {
        for (const x of sides) for (const z of sides) b.box(x*.85, 1.2, z*.85, .2, 2.4, .2, C.grey, null, 'wood')
        b.box(0, 2.45, 0, 2.1, .2, 2.1, C.grey, null, 'wood')
        b.box(0, .1, 0, 2.1, .2, 2.1, C.grey, null, 'wood')
        b.cyl(0, 1.5, 0, .32, .42, .6, 0x6e5a3a, 10, null, 'metal')
        for (const x of sides) for (const z of sides) b.beam([x*.85, 1.7, z*.85], [0, 2.4, z*.85], .1, .08, C.grey, 'wood')
        ogee(b, 0, 2.55, 0, 1.25, 2.1, 8)
      })
    }
  })
}

// St Bartholomew the Great: the priory's choir kept as the parish church
// after 1543, its nave pulled down. A rubble wall closes the old crossing,
// a small timber bell-turret sits on the roof, and the nave's stumps remain.
function priory_church(b) {
  const c = C.ragOld, half = 4.8, high = 12.6, aisle = 5.8, len = 18.6, mid = -2.4
  b.local(0, 0, mid, 0, () => {
    for (const s of sides) b.local(s*half, 0, 0, s*PI/2, () => {
      const holes = []
      for (let i = 0; i < 5; i++) holes.push({ u: (i - 2)*3.5, y: 1.8, w: 1, h: 2.4, head: 'round', fill: 'glass', lights: 1, depth: .6 })
      wallOf(b, len, aisle, holes, c)
      parapet(b, -len/2, len/2, aisle, .5, c)
    })
    for (const s of sides) {
      b.face([s*half, aisle - .05, len/2], [s*half, aisle - .05, -len/2], [s*3.1, aisle + 1.6, -len/2], [s*3.1, aisle + 1.6, len/2], C.lead, 'plaster')
      b.local(s*3.1, 0, 0, s*PI/2, () => {
        const holes = []
        for (let i = 0; i < 5; i++) holes.push({ u: (i - 2)*3.5, y: aisle + 2.6, w: 1.2, h: 2.4, head: 'round', fill: 'glass', lights: 1, depth: .6 })
        wallOf(b, len, high, holes, c, 'stone', aisle + 1.4)
        parapet(b, -len/2, len/2, high, .6, c)
      })
    }
    for (const s of sides) b.local(0, 0, s*len/2, s > 0 ? 0 : PI, () => {
      for (const k of sides) b.local(k*(half + 3.1)/2, 0, 0, 0, () => wallOf(b, half - 3.1, aisle, [], c))
      if (s < 0) wallOf(b, 6.2, high, [{ u: 0, y: 3.4, w: 2.6, h: 5, head: 'round', fill: 'glass', lights: 3, depth: .6 }], c)
      else {
        // The blocked crossing arch, filled with rubble and brick.
        wallOf(b, 6.2, high, [], c)
        b.wall([-2.9, .03], [2.9, .03], 0, 8.4, mul(C.flint, 1.05), 'stone')
        arch(b, 0, 6, .06, 6, 3.2, .5, C.ashlar, round)
        for (const [u, y] of [[-1.6, 2.2], [.9, 4.6], [-.4, 7.2]]) b.wall([u - .6, .05], [u + .6, .05], y, y + .5, C.brick, 'brick')
        b.wall([-.65, .06], [.65, .06], 0, 2.2, C.oak, 'wood')
        arch(b, 0, 2.2, .07, 1.3, .65, .15, C.ashlar, round, C.oak, 'wood')
      }
    })
    b.local(0, 0, 0, PI/2, () => pitched(b, len, 6.2, high - .1, leaded(c, .3)))
    b.local(0, high + .6, len/2 - 1.6, 0, () => {
      around(b, 1.6, 1.6, (span) => b.wall([-span/2, 0], [span/2, 0], 0, 2.2, C.grey, 'wood'))
      b.box(0, 1.5, .81, .7, 1, .04, 0x2a2420)
      b.cyl(0, 2.9, 0, .05, 1.25, 1.4, C.lead, 4, [0, PI/4, 0], 'plaster')
      b.box(0, 3.9, 0, .04, .7, .04, C.iron, null, 'metal')
    })
  })
  // The stumps of the demolished nave, open to the sky.
  b.local(0, 0, 9.5, 0, () => {
    for (const s of sides) {
      b.box(s*3.1, 1.4, 0, .9, 2.8, 5.6, c, null, 'stone')
      b.box(s*3.1, 2.86, 0, .9, .12, 5.4, C.moss)
      b.cyl(s*3.1, 2.4, 2.3, .55, .6, 4.8, c, 8, null, 'stone')
    }
  })
}

// ---------------------------------------------------------------- Guildhall
// The hall of 1411–30 and John Croxton's porch, before the rebuilding of
// 1788–89. +z is the south front on Guildhall Yard.
function guildhall(b) {
  const c = C.rag, W = 24, D = 8.7, H = 11.4
  b.local(0, 0, -1.33, 0, () => {
    // The undercroft lights at the foot, tall traceried windows over them.
    walls(b, W, D, H, (span, x, z) => {
      if (x) return [{ u: 0, y: 3.2, w: 4.4, h: 7.2, head: 'point', fill: 'glass', lights: 5, depth: .5, label: true }]
      const holes = []
      for (let i = 0; i < 7; i++) {
        const u = (i - 3)*3.29
        if (z > 0 && i === 1) continue
        holes.push({ u, y: 4.2, w: 2.1, h: 6, head: 'point', fill: 'glass', lights: 3, depth: .45, label: true, transom: 7 })
        holes.push({ u, y: .8, w: 1.2, h: .9, head: 'four', fill: 'dark', depth: .4 })
      }
      return holes
    }, c, 'stone', 0, (span, x) => {
      course(b, -span/2, span/2, 3.6, C.ashlar, .2, .2)
      embattle(b, span, H, c, .55)
      if (!x) b.local(-span/2, 0, 0, 0, () => {
        for (let i = 0; i < 6; i++) {
          const u = span/2 + (i - 2.5)*3.29
          stepped(b, u, H - .4, .62, .95, c, 'stone', 0)
          b.box(u, H + 1.4, .4, .42, 2.4, .42, C.ashlar, null, 'stone')
          b.cyl(u, H + 3.1, .4, .02, .3, 1.1, C.ashlar, 4, [0, PI/4, 0], 'stone')
        }
      })
    })
    b.local(0, 0, 0, 0, () => pitched(b, W, D, H - .1, leaded(c, .62)))
    louvre(b, 1.6, H + 2.65, 0, 1.15, 1.7)
    // Octagonal turrets at the corners, with crocketed caps.
    for (const x of sides) for (const z of sides) b.local(x*W/2, 0, z*D/2, 0, () => {
      drum(b, .85, 0, H + 1.6, 8, (j, w) => { if (j % 2) b.box(0, H + 1.9, -.06, w, .55, .25, c, null, 'stone') }, c)
      b.cyl(0, H + 3.4, 0, .03, .78, 3, c, 8, [0, PI/8, 0], 'stone')
      for (let k = 0; k < 4; k++) b.box(0, H + 2.3 + k*.7, .6 - k*.14, .14, .14, .14, C.ashlar, null, 'stone')
      b.box(0, H + 5.1, 0, .04, .7, .04, C.iron, null, 'metal')
    })
  })
  // The porch, with the statues of its front in canopied niches.
  b.local(-6.58, 0, 4.5, 0, () => {
    const w = 5.1, d = 3.21, h = 12.2
    walls(b, w, d, h, (span, x, z) => z > 0 ? [
      { u: 0, y: 0, w: 2.3, h: 3.9, head: 'four', fill: 'door', depth: .8, label: true },
      { u: 0, y: 6.4, w: 1.9, h: 2.6, head: 'point', fill: 'glass', lights: 2, depth: .4, label: true },
    ] : [], c, 'stone', 0, (span, x, z) => {
      if (z < 0) return
      embattle(b, span, h, c, .5)
      corners(b, span, 0, h)
      if (z > 0) {
        course(b, -span/2, span/2, 4.6, C.ashlar, .22, .22)
        for (const s of sides) {
          niche(b, s*1.85, 1.4, .72, 2.1)
          statue(b, s*1.85, 1.45, .2, 1.8, { robe: C.caen, sword: s > 0 })
          niche(b, s*1.85, 5.6, .72, 2.1)
          statue(b, s*1.85, 5.65, .2, 1.8, { robe: C.caen, sceptre: s < 0 })
        }
        niche(b, 0, 9.4, .8, 1.9)
        statue(b, 0, 9.45, .2, 1.7, { robe: C.caen, orb: true })
        cityArms(b, 0, 4.25, .1, .55)
      }
    })
    b.box(0, h - .05, 0, w - .2, .1, d - .2, C.lead, null, 'plaster')
    for (const s of sides) b.local(s*w/2, 0, d/2, 0, () => {
      b.box(0, h/2, 0, .7, h, .7, c, null, 'stone')
      b.box(0, h + 1.2, 0, .5, 2.4, .5, C.ashlar, null, 'stone')
      b.cyl(0, h + 3, 0, .02, .34, 1.3, C.ashlar, 4, [0, PI/4, 0], 'stone')
    })
  })
}

// ---------------------------------------------------------------- Leadenhall
// Simon Eyre's quadrangle of 1440–55: stone, three storeys, under lead, with
// a chapel on the east side. A market below and the City's granary above.
// +z is Leadenhall Street, -x the east.
function leadenhall(b) {
  const c = C.rag, W = 21.4, D = 13.6, H = 11, deep = 4.2
  for (const s of sides) b.local(0, 0, s*(D - deep)/2, 0, () => {
    walls(b, W, deep, H, (span, x, z) => {
      if (x < 0) return false
      if (x || z !== s) return []
      const holes = []
      for (let i = 0; i < 7; i++) {
        const u = (i - 3)*2.8
        if (i === 3 && s > 0) holes.push({ u, y: 0, w: 3.2, h: 4.6, head: 'four', fill: 'gate', depth: .8, label: true })
        else holes.push({ u, y: 1.1, w: 1.5, h: 2.4, head: 'four', fill: 'dark', depth: .5, label: true })
        holes.push({ u, y: 5, w: 1.3, h: 1.7, head: 'four', fill: 'glass', lights: 2, depth: .4, label: true })
        holes.push({ u, y: 8.4, w: .9, h: 1.1, head: 'flat', fill: 'louvre', depth: .3 })
      }
      return holes
    }, c, 'stone', 0, (span, x, z) => {
      if (x || z !== s) return
      course(b, -span/2, span/2, 4.2, C.ashlar, .2, .2)
      course(b, -span/2, span/2, 7.6, C.ashlar, .16, .16)
      embattle(b, span, H, c, .55)
      if (s > 0) cityArms(b, 0, 5.6, .1, .6)
    })
    pitched(b, W, deep, H - .1, leaded(c, .3))
  })
  // The west range, and the chapel range on the east with its window and bell.
  for (const s of sides) b.local(s*(W - deep)/2, 0, 0, 0, () => {
    walls(b, deep, D - 2*deep + .1, H, (span, x) => x < 0 ? false : [], c, 'stone')
    b.local(0, 0, 0, PI/2, () => pitched(b, D - 2*deep, deep, H - .1, leaded(c, .3)))
  })
  b.local(-W/2, 0, 0, -PI/2, () => {
    for (let i = 0; i < 3; i++) b.local((i - 1)*D/3, 0, 0, 0, () => wallOf(b, D/3, H,
      i === 1 ? [{ u: 0, y: 4.2, w: 2.8, h: 5.6, head: 'point', fill: 'glass', lights: 4, depth: .5, label: true }]
        : [{ u: 0, y: 1.1, w: 1.4, h: 2.4, head: 'four', fill: 'dark', depth: .5 }, { u: 0, y: 5, w: 1.3, h: 1.7, head: 'four', fill: 'glass', lights: 2, depth: .4 }],
      c, 'stone'))
    embattle(b, D, H, c, .55)
    corners(b, D, 0, H)
  })
  b.local(-W/2 + .6, H, 0, 0, () => {
    for (const x of sides) for (const z of sides) b.box(x*.6, 1.1, z*.6, .18, 2.2, .18, C.grey, null, 'wood')
    b.cyl(0, 1.3, 0, .25, .32, .5, 0x6e5a3a, 10, null, 'metal')
    b.cyl(0, 2.9, 0, .04, 1.05, 1.5, C.lead, 4, [0, PI/4, 0], 'plaster')
  })
  b.box(0, .05, 0, W - 2*deep, .1, D - 2*deep, 0xa99c88, null, 'cobble')
  // Square turrets at the corners, a stage above the parapet.
  for (const x of sides) for (const z of sides) b.local(x*(W/2 - 1), 0, z*(D/2 - 1), 0, () => {
    walls(b, 2.6, 2.6, H + 2.4, (span, u, v) => (u === x || v === z) ? [
      { u: 0, y: H + .4, w: .4, h: 1, head: 'four', fill: 'dark', depth: .3 },
    ] : [], c, 'stone', H - 1, span => embattle(b, span, H + 2.4, c, .45))
    b.box(0, H + 2.35, 0, 2.4, .1, 2.4, C.lead, null, 'plaster')
  })
}

// ---------------------------------------------------------------- The Temple
// The Round of 1185 with its west porch, and the hall-church chancel of 1240.
function temple(b) {
  const c = C.ragGrey
  b.local(0, 0, 8.16, 0, () => {
    drum(b, 6.73, 0, 6, 16, (i, w) => {
      if (i === 0) return
      if (i < 6 || i > 10) b.local(0, 0, .02, 0, () => {
        b.box(0, 3.2, 0, .8, 2.9, .05, C.glass, null, 'glass')
        arch(b, 0, 4.65, .03, .8, .4, .16, C.ashlar, round, C.glass, 'glass')
        for (const s of sides) b.box(s*.5, 3.1, .05, .16, 3.1, .12, C.ashlar, null, 'stone')
        b.box(w/2, 2.9, .3, .55, 5.8, .6, c, null, 'stone')
        b.box(w/2, 5.9, .2, .65, .2, .45, C.ashlar, null, 'stone')
      })
      b.box(0, 6.05, .08, w, .2, .2, C.ashlar, null, 'stone')
    }, c)
    b.cyl(0, 6.91, 0, 3.84, 7.04, 1.99, C.lead, 16, [0, PI/16, 0], 'plaster')
    drum(b, 3.9, 7.65, 11.6, 12, (i, w) => {
      b.box(0, 9.6, .02, .7, 1.9, .04, C.glass, null, 'glass')
      arch(b, 0, 10.55, .03, .7, .35, .14, C.ashlar, round, C.glass, 'glass')
      b.box(0, 11.7, -.1, w, .3, .3, C.ashlar, null, 'stone')
    }, c)
    b.cyl(0, 13.6, 0, .02, 4.3, 4.1, C.lead, 12, null, 'plaster')
    b.box(0, 16, 0, .05, 1.1, .05, C.iron, null, 'metal')
    b.box(.3, 16.3, 0, .5, .3, .02, C.gilt)
    // The west porch, with the round arch of the great door within.
    b.local(0, 0, 6.6, 0, () => {
      walls(b, 4.6, 2.4, 4.8, (span, x, z) => z > 0 ? [{ u: 0, y: 0, w: 2.6, h: 3.6, head: 'round', fill: 'dark', depth: .6 }] : [], c, 'stone')
      for (let k = 0; k < 3; k++) b.local(0, 0, 1.22 + k*.04, 0, () => arch(b, 0, 2.3, 0, 2.6 + k*.5, 1.3 + k*.25, .18, k % 2 ? C.ashlar : mul(C.ashlar, .92), round))
      b.local(0, 0, 0, PI/2, () => pitched(b, 2.4, 4.6, 4.8, leaded(c, .7)))
    })
  })
  b.local(0, 0, -5.9, 0, () => {
    walls(b, 12.34, 17.63, 8.29, (span, x, z) => {
      if (z > 0) return []
      const bays = x ? 4 : 3, holes = []
      for (let j = 0; j < bays; j++) {
        const centre = span*((j + .5)/bays - .5)
        for (let k = -1; k <= 1; k++) holes.push({ u: centre + k*1.05, y: 1.8, w: .7, h: k ? 4.3 : 5.1, head: 'point', fill: 'glass', lights: 1, depth: .4, label: true })
      }
      return holes
    }, c, 'stone', 0, (span, x, z) => {
      if (z > 0) return
      const bays = x ? 4 : 3
      b.local(-span/2, 0, 0, 0, () => { for (let j = 0; j <= bays; j++) stepped(b, j*span/bays, 7.4, .65, .9, c, 'stone', 0) })
      course(b, -span/2, span/2, 8.1, C.ashlar, .2, .2)
    })
    for (let i = -1; i <= 1; i++) b.local(i*4.12, 0, 0, PI/2, () => pitched(b, 17.63, 4.12, 8.27, leaded(c, .75)))
  })
}

// ---------------------------------------------------------------- Inns of Court
// A diaper of burnt headers over a brick wall that looks out along +z.
function diaper(b, u0, u1, y0, y1, size = 1.4) {
  const w = size, h = size * .8
  for (let y = y0 + h/2; y < y1 - h/2; y += h) for (let u = u0 + w/2 + ((y - y0)/h % 2 ? w/2 : 0); u < u1 - w/2; u += w) {
    for (const [p, q] of [[[u - w/2, y], [u, y + h/2]], [[u, y + h/2], [u + w/2, y]], [[u + w/2, y], [u, y - h/2]], [[u, y - h/2], [u - w/2, y]]])
      strip(b, p, q, .1, .012, C.burnt, 'brick')
  }
}
// A hall of the Inns of Court: brick with stone dressings, buttressed, tall
// windows, a bay at the dais end and a louvre over the hearth.
function innHall(b, o) {
  const { W, D, H, bays, battle = true, pitch = .95 } = o
  walls(b, W, D, H, (span, x, z) => {
    if (x) return [{ u: 0, y: 2.6, w: 3.2, h: H - 2.2, head: 'four', fill: 'glass', lights: 4, depth: .45, label: true }]
    const holes = []
    for (let i = 0; i < bays; i++) {
      const u = (i + .5 - bays/2)*span/bays
      if (i === bays - 1 && z > 0) continue
      if (i === 0 && z > 0) holes.push({ u, y: 0, w: 1.4, h: 2.7, head: 'four', fill: 'door', depth: .5, label: true })
      else holes.push({ u, y: 2.4, w: 1.9, h: H - 3.2, head: 'four', fill: 'glass', lights: 3, depth: .45, label: true })
    }
    return holes
  }, C.brick, 'brick', 0, (span, x, z) => {
    corners(b, span, 0, H, C.ashlar)
    b.local(-span/2, 0, 0, 0, () => plane(b, 0, 0, span, .8, .06, C.ashlar, 'stone'))
    if (!x) b.local(-span/2, 0, 0, 0, () => {
      for (let i = 1; i < bays; i++) stepped(b, i*span/bays, H - .8, .6, .8, C.brick, 'brick', 0)
    })
    if (battle) embattle(b, span, H, C.brick, .55)
    else course(b, -span/2, span/2, H - .1, C.ashlar, .2, .2)
    if (o.diaper) b.local(-span/2, 0, .01, 0, () => diaper(b, .5, span - .5, 1, H - .6))
  })
  b.local(0, 0, 0, 0, () => pitched(b, W, D, battle ? H - .1 : H, battle
    ? { ...tiled(C.brick, 'brick', 'coped', pitch) }
    : { ...tiled(C.brick, 'brick', 'coped', pitch) }))
  louvre(b, 0, H + D/2*pitch - .3, 0, .9, 1.4)
  // The bay window at the dais end.
  b.local(W/2 - W/bays/2, 0, D/2, 0, () => {
    const bw = 2.6, bd = 1.4
    for (const [x0, z0, x1, z1] of [[-bw/2 - .5, 0, -bw/2, bd], [-bw/2, bd, bw/2, bd], [bw/2, bd, bw/2 + .5, 0]])
      b.along([x0, z0], [x1, z1], 0, w => {
        if (w < 1) b.wall([-w/2, 0], [w/2, 0], 0, H - .4, C.ashlar, 'stone')
        else wallOf(b, w, H - .4, [{ u: 0, y: 1.2, w: w - .5, h: H - 2.4, head: 'four', fill: 'glass', lights: 3, depth: .2, transom: 5 }], C.brick, 'brick')
      })
    lid(b, [[-bw/2 - .5, 0], [-bw/2, bd], [bw/2, bd], [bw/2 + .5, 0]], H - .3, C.lead)
    b.local(0, 0, bd, 0, () => embattle(b, bw, H - .4, C.ashlar, .45))
  })
  if (o.chimney) chimney(b, -W/2 + 2, -D/2 + .2, H - 1, H + 4.2, { shafts: 2 })
}
const middleTemple = b => innHall(b, { W: 20, D: 10, H: 9.6, bays: 6, battle: true })
const graysInn = b => innHall(b, { W: 19, D: 9.4, H: 8.6, bays: 5, battle: false, chimney: true })

// Lincoln's Inn: the gatehouse of 1518–21 on Chancery Lane, red brick with a
// diaper of burnt headers, four turrets, and the arms over the arch. +z is the lane.
function lincoln(b) {
  const gw = 7, gd = 5.4, gh = 12.4, front = 7 - gd/2
  b.local(0, 0, front, 0, () => {
    opening(b, 3.6, gd, 2.9, 1.1, 4.6, [[-1,0],[-.9,.4],[-.65,.72],[0,1],[.65,.72],[.9,.4],[1,0]], C.ashlar)
    for (const s of sides) b.box(s*2.7, 2.3, 0, 1.8, 4.6, gd, C.brick, null, 'brick')
    walls(b, gw, gd, gh, (span, x, z) => x ? [] : [
      { u: 0, y: 6.1, w: 2.2, h: 1.9, head: 'four', fill: 'glass', lights: 3, depth: .4, label: true },
      { u: 0, y: 9.2, w: 2.2, h: 1.7, head: 'four', fill: 'glass', lights: 3, depth: .4, label: true },
    ], C.brick, 'brick', 4.6, (span, x, z) => {
      embattle(b, span, gh, C.brick, .5)
      if (!x) {
        b.local(-span/2, 0, .01, 0, () => diaper(b, .3, span - .3, 4.8, gh - .4, 1.2))
        course(b, -span/2, span/2, 4.7, C.ashlar, .2, .2)
        if (z > 0) {
          // Henry VIII's arms between those of Henry de Lacy, Earl of Lincoln,
          // and of Sir Thomas Lovell, who paid for the gate.
          royalArms(b, 0, 5.4, .12, .42)
          b.box(-1.8, 5.35, .1, .62, .7, .08, 0xd9b04a)
          b.box(-1.8, 5.35, .15, .24, .4, .04, 0x5b3a6e)
          b.box(1.8, 5.35, .1, .62, .7, .08, C.white)
          for (const k of [-1, 0, 1]) b.box(1.8 + k*.18, 5.35, .15, .08, .6, .03, C.azure)
        }
      }
    })
    b.box(0, gh - .05, 0, gw - .2, .1, gd - .2, C.lead, null, 'plaster')
    // Turrets at the corners, the front two the larger.
    for (const x of sides) for (const z of sides) b.local(x*(gw/2), 0, z*(gd/2), 0, () => {
      const r = z > 0 ? 1.25 : .95, t = gh + (z > 0 ? 2.6 : 1.8)
      drum(b, r, -.3, t, 8, (j, w) => {
        if (j % 2) b.box(0, t + .3, -.08, w, .6, .3, C.brick, null, 'brick')
        if (j % 3 === 0) b.box(0, t*.55, .02, .25, .9, .04, C.dark)
      }, C.brick, 'brick')
      b.cyl(0, t - .1, 0, r + .1, r + .1, .2, C.ashlar, 8, [0, PI/8, 0], 'stone')
    })
    leaves(b, 2.9)
  })
  // The ranges either side of the gate, three storeys under tile.
  for (const s of sides) b.local(s*7.75, 0, front, 0, () => {
    walls(b, 8.5, gd - .4, 8.6, (span, x, z) => x ? [] : [-2.6, 0, 2.6].flatMap(u => [
      { u, y: 1, w: 1.3, h: 1.4, head: 'four', fill: 'glass', lights: 2, depth: .35, label: true },
      { u, y: 3.9, w: 1.3, h: 1.4, head: 'four', fill: 'glass', lights: 2, depth: .35, label: true },
      { u, y: 6.6, w: 1.3, h: 1.3, head: 'four', fill: 'glass', lights: 2, depth: .35, label: true },
    ]), C.brick, 'brick', 0, (span, x) => {
      if (!x) b.local(-span/2, 0, .01, 0, () => diaper(b, .4, span - .4, .6, 8.2, 1.3))
      parapet(b, -span/2, span/2, 8.6, .7, C.brick)
    })
    pitched(b, 8.5, gd - .4, 8.5, tiled(C.brick, 'brick', 'coped', .9))
    chimney(b, s*2.5, -1, 8, 12.4, { shafts: 3 })
  })
  // The Old Hall of 1490 beyond, with its louvre.
  b.local(0, 0, -3.2, 0, () => {
    walls(b, 14, 6.6, 8.2, (span, x, z) => x ? [] : [-4.6, -1.5, 1.5, 4.6].map(u =>
      ({ u, y: 2.2, w: 1.5, h: 5, head: 'four', fill: 'glass', lights: 2, depth: .4, label: true })), C.brick, 'brick', 0,
      span => corners(b, span, 0, 8.2))
    pitched(b, 14, 6.6, 8.2, tiled(C.brick, 'brick', 'coped', 1))
    louvre(b, 0, 11.2, 0, .85, 1.3)
  })
}

// Staple Inn, Holborn: the timber front of 1585–86 with its jettied storeys,
// gables and bay windows, the gate to the inn's court in the middle. +z is
// Holborn.
function staple(b) {
  const W = 20, gables = 5, gw = W/gables, jut = .45, frame = C.grey
  const storeys = [[0, 3.1], [3.1, 5.9], [5.9, 8.6]]
  storeys.forEach(([y0, y1], k) => b.local(0, 0, k*jut, 0, () => {
    b.box(0, y0 + .12, -.3, W + .1, .24, .7, frame, null, 'wood')
    for (let i = 0; i < gables; i++) b.local((i + .5 - gables/2)*gw, 0, 0, 0, () => {
      const centre = i === 2
      const holes = k === 0
        ? centre ? [{ u: 0, y: 0, w: 2.6, h: 2.9, head: 'four', fill: 'gate', depth: .3, dress: frame, skin: 'wood' }]
          : [{ u: 0, y: .9, w: 2.4, h: 1.6, head: 'flat', fill: 'dark', depth: .25, dress: frame, skin: 'wood' },
             { u: 1.55, y: 0, w: .8, h: 2.3, head: 'flat', fill: 'door', depth: .25, dress: frame, skin: 'wood' }]
        : (i === 0 || i === gables - 1) ? [] : [{ u: 0, y: y0 + .9, w: 2.4, h: 1.3, head: 'flat', fill: 'glass', lights: 4, depth: .12, dress: frame, skin: 'wood', timber: true, sill: false }]
      wallOf(b, gw, y1, holes, C.lime, 'plaster', y0)
      b.local(-gw/2, 0, 0, 0, () => framing(b, 0, gw, y0, y1, {
        storeys: [], studs: .38, c: frame, braces: false, holes: holes.map(h => hole({ ...h, u: h.u + gw/2 })),
      }))
      if (k > 0 && (i === 0 || i === gables - 1)) b.local(0, 0, 0, 0, () => {
        // Two-storey bays at each end of the front.
        oriel(b, 0, y0 + .7, 2.6, 1.6, .55, frame)
      })
      if (k === 0 && !centre) {
        b.box(0, .45, .2, 2.5, .9, .4, C.grey, null, 'wood')
        b.box(0, 2.62, .5, 2.6, .06, 1, C.grey, [-.25, 0, 0], 'wood')
      }
    })
  }))
  // The gables, jettied again, each with a small light.
  const ey = 8.6, z = 3*jut
  for (let i = 0; i < gables; i++) b.local((i + .5 - gables/2)*gw, 0, z, 0, () => {
    const rise = (gw + .3)/2*1.24
    for (let k = 1; k < 8; k++) {
      const u = -gw/2 + k*gw/8, top = ey + rise*(1 - Math.abs(u)/(gw/2))
      b.box(u, (ey + top)/2, .03, .1, top - ey, .07, frame, null, 'wood')
    }
    b.box(0, ey + .9, .05, 1.2, .9, .05, C.glass, null, 'glass')
    b.box(0, ey + .42, .1, 1.4, .1, .14, frame, null, 'wood')
    b.box(0, ey + rise + .4, .3, .1, .7, .1, frame, null, 'wood')
  })
  // The roof behind the gables, and the chimneys.
  b.local(0, 0, -1.4, 0, () => pitched(b, W, 5.6, ey, tiled(C.lime, 'plaster', 'barge', 1.05)))
  for (let i = 0; i < gables; i++) b.local((i + .5 - gables/2)*gw, 0, z - 2.8, PI/2, () =>
    pitched(b, 5.6, gw + .3, ey, tiled(C.lime, 'plaster', 'barge', 1.24)))
  for (const u of [-6, 2, 8]) chimney(b, u, -2.2, ey - 1, ey + 5, { shafts: 2 })
  b.local(0, 0, -4.2, PI, () => wallOf(b, W, ey, [], C.lime, 'plaster'))
  for (const s of sides) b.local(s*W/2, 0, -1.5, s*PI/2, () => wallOf(b, 5.5, ey, [], C.lime, 'plaster'))
}

// ---------------------------------------------------------------- Bridewell
// Henry VIII's palace by the Fleet, a house of correction since 1553: red
// brick round a court, stone dressings, octagonal stair turrets. +z faces the Fleet.
function bridewell(b) {
  const H = 10.4
  const range = (x, z, w, d, faces) => b.local(x, 0, z, 0, () => {
    walls(b, w, d, H, faces, C.brick, 'brick', 0, (span, x, z) => {
      corners(b, span, 0, H, C.ashlar)
      embattle(b, span, H, C.brick, .55)
      course(b, -span/2, span/2, 3.6, C.ashlar, .16, .14)
      course(b, -span/2, span/2, 7, C.ashlar, .16, .14)
    })
    b.local(0, 0, 0, w > d ? 0 : PI/2, () => pitched(b, max(w, d), min(w, d), H - .1, tiled(C.brick, 'brick', 'coped', .95)))
  })
  const row = (n, span, gate) => {
    const holes = []
    for (let i = 0; i < n; i++) {
      const u = (i + .5 - n/2)*span/n
      if (gate && Math.abs(u) < 2) continue
      for (const y of [1.1, 4.4, 7.7]) holes.push({ u, y, w: 1.7, h: y > 7 ? 1.6 : 2.1, head: 'four', fill: 'glass', lights: 3, depth: .4, label: true, transom: y > 7 ? null : y + 1.2 })
    }
    if (gate) holes.push({ u: 0, y: 0, w: 2.8, h: 3.7, head: 'four', fill: 'gate', depth: .8, label: true })
    return holes
  }
  range(0, 5, 23, 6, (span, x, z) => z > 0 ? row(7, span, true) : x ? row(1, span) : [])
  range(-8.8, -3, 5.4, 10, (span, x, z) => x < 0 ? row(3, span) : z < 0 ? row(1, span) : [])
  range(8.8, -3, 5.4, 10, (span, x, z) => x > 0 ? row(3, span) : z < 0 ? row(1, span) : [])
  range(0, -5.6, 12.2, 4.6, (span, x, z) => z < 0 ? row(3, span) : [])
  // Stair turrets flanking the gate, and at the inner angles of the court.
  for (const [x, z, r] of [[-3.2, 8.2, 1.4], [3.2, 8.2, 1.4], [-6, -1.8, 1.1], [6, -1.8, 1.1]]) b.local(x, 0, z, 0, () => {
    const t = H + 3.4
    drum(b, r, -.3, t, 8, (j, w) => {
      if (j % 2) b.box(0, t + .3, -.08, w, .6, .3, C.brick, null, 'brick')
      if (j % 4 === 0) for (const y of [3, 6.4, 9.8]) b.box(0, y, .02, .28, .9, .04, C.dark)
    }, C.brick, 'brick')
    b.cyl(0, t - .1, 0, r + .1, r + .1, .2, C.ashlar, 8, [0, PI/8, 0], 'stone')
    b.cyl(0, t + .05, 0, r - .2, r - .2, .1, C.lead, 8, [0, PI/8, 0], 'plaster')
  })
  b.local(0, 0, 8.04, 0, () => royalArms(b, 0, 4.6, .1, .5))
  for (const [x, z, n] of [[-6, 3.2, 3], [6, 3.2, 3], [-8.8, -6, 2], [8.8, -6, 2]]) chimney(b, x, z, H - 1, H + 4.6, { shafts: n })
}

// ---------------------------------------------------------------- Charterhouse
// Howard House in 1593: the priory's gatehouse and outer range of rubble and
// patched brick, and beyond it the great hall of the 1540s. +z faces the square.
function charterhouse(b) {
  const front = 4.5
  b.local(0, 0, front, 0, () => {
    walls(b, 24.4, 4.8, 3.6, (span, x, z) => z > 0 ? [-9.8, -7, 1, 4, 7, 10].map(u =>
      ({ u, y: 1, w: 1.2, h: 1.3, head: 'four', fill: 'glass', lights: 2, depth: .4, label: true })) : [],
      C.flint, 'stone', 0, (span, x, z) => {
        if (z <= 0) return
        for (const [u, y, w] of [[-3, .4, 2.2], [5.5, 1.8, 1.6], [9, .2, 1.4], [-11, 2, 1.2]])
          b.wall([u - w/2, .015], [u + w/2, .015], y, y + .6, C.rag, 'stone')
      })
    b.local(0, 3.6, 0, 0, () => {
      walls(b, 24.4, 4.8, 3.2, (span, x, z) => z > 0 ? [-9.8, -7, 1, 4, 7, 10].map(u =>
        ({ u, y: .7, w: 1.3, h: 1.4, head: 'flat', fill: 'glass', lights: 3, depth: .3 })) : [], C.brick, 'brick', .01)
    })
    pitched(b, 24.4, 4.8, 6.8, tiled(C.brick, 'brick', 'coped', 1))
    for (const u of [-9, 2.5, 8.5]) b.local(u, 0, 1.4, 0, () => {
      walls(b, 1.6, 1.4, 8.4, (span, x, z) => z > 0 ? [{ u: 0, y: 7.4, w: .9, h: .8, head: 'flat', fill: 'glass', lights: 2, depth: .2 }] : [], C.lime, 'plaster', 7.1)
      b.local(0, 0, 0, PI/2, () => pitched(b, 1.4, 1.6, 8.4, tiled(C.lime, 'plaster', 'barge', 1.1)))
    })
    // The gatehouse, of stone, with its hood-moulded arch and a room above.
    b.local(-4, 0, .8, 0, () => {
      walls(b, 5, 5.6, 8.4, (span, x, z) => z > 0 ? [
        { u: 0, y: 0, w: 2.8, h: 3.8, head: 'four', fill: 'gate', depth: .7, label: true },
        { u: 0, y: 5.4, w: 1.6, h: 1.5, head: 'four', fill: 'glass', lights: 2, depth: .4, label: true },
      ] : [], C.ragGrey, 'stone', 0, (span, x, z) => {
        corners(b, span, 0, 8.4)
        parapet(b, -span/2, span/2, 8.4, .7, C.ragGrey)
        if (z > 0) for (const k of sides) lantern(b, k*1.9, 3.4, .02)
      })
      b.box(0, 8.35, 0, 4.8, .1, 5.4, C.lead, null, 'plaster')
    })
    chimney(b, 6, -1, 6, 10.6, { shafts: 3 })
    chimney(b, -10.4, -1, 6, 10.4, { shafts: 2 })
  })
  // The great hall behind, with its louvre and the great chamber's stacks.
  b.local(2, 0, -2.8, 0, () => {
    walls(b, 14, 7, 9.2, (span, x, z) => x ? [] : [-4.5, -1.5, 1.5, 4.5].map(u =>
      ({ u, y: 3, w: 1.6, h: 5, head: 'four', fill: 'glass', lights: 3, depth: .4, label: true, transom: 5.6 })),
      C.ragOld, 'stone', 0, span => { corners(b, span, 0, 9.2); parapet(b, -span/2, span/2, 9.2, .7, C.ragOld) })
    pitched(b, 14, 7, 9.1, leaded(C.ragOld, .55))
    louvre(b, 0, 11, 0, .9, 1.4)
    chimney(b, 6, -2, 8, 14.6, { shafts: 4, w: 1.8 })
  })
}

// ---------------------------------------------------------------- Hospitals
// St Katherine's by the Tower: the collegiate church with its lodgings.
function katherine(b) {
  const c = C.ragGrey
  b.local(-2.5, 0, 0, 0, () => {
    walls(b, 15, 7.6, 10.6, (span, x, z) => x ? [{ u: 0, y: 2.6, w: 4, h: 7, head: 'point', fill: 'glass', lights: 5, depth: .5, label: true }]
      : [-5.4, -1.8, 1.8, 5.4].map(u => ({ u, y: 2.8, w: 2, h: 6.4, head: 'point', fill: 'glass', lights: 3, depth: .45, label: true })),
      c, 'stone', 0, (span, x) => {
        embattle(b, span, 10.6, c, .55)
        if (!x) b.local(-span/2, 0, 0, 0, () => { for (let i = 0; i <= 4; i++) stepped(b, .2 + i*(span - .4)/4, 9.8, .6, .9, c, 'stone', 0) })
      })
    pitched(b, 15, 7.6, 10.5, leaded(c, .5))
    b.local(-7.5, 10.6, 0, 0, () => {
      for (const x of sides) for (const z of sides) b.box(x*.7, 1.1, z*.7, .18, 2.2, .18, C.grey, null, 'wood')
      b.cyl(0, 1.2, 0, .25, .33, .5, 0x6e5a3a, 10, null, 'metal')
      ogee(b, 0, 2.2, 0, 1, 1.8, 8)
    })
  })
  b.local(7.4, 0, -1.6, 0, () => {
    walls(b, 4.6, 10.4, 3, null, C.rag, 'stone')
    b.local(0, 3, 0, 0, () => {
      around(b, 5, 10.8, (span) => {
        b.wall([-span/2, 0], [span/2, 0], 0, 3.2, C.lime, 'plaster', shade)
        b.local(-span/2, 0, 0, 0, () => framing(b, 0, span, 0, 3.2, { studs: .55, c: C.grey }))
      })
      b.local(0, 0, 0, PI/2, () => pitched(b, 10.8, 5, 3.2, tiled(C.lime, 'plaster', 'barge', 1)))
    })
    chimney(b, 0, -2, 5, 9.6, { shafts: 2 })
  })
}

// ---------------------------------------------------------------- Timber halls
// A jettied timber range of two storeys over a stone plinth, gabled at the
// street, used for the Borough's inns and lesser halls. +z is the street.
function hall(b, seed) {
  const r = stream(seed)
  const W = 15, D = 8.8, y1 = 3.2, y2 = 6.2, jut = .5
  const frame = [C.grey, C.oak, mul(C.grey, .9)][floor(r()*3)]
  const wash = [C.lime, 0xf0dcb4, 0xe8cfa6][floor(r()*3)]
  b.box(0, .3, 0, W, .6, D, C.rag, null, 'stone')
  around(b, W, D, (span, x, z) => {
    const holes = []
    const n = x ? 2 : 4
    for (let i = 0; i < n; i++) {
      const u = (i + .5 - n/2)*span/n
      if (!x && z > 0 && i === 1) holes.push({ u, y: .6, w: 2.4, h: 2.5, head: 'four', fill: 'gate', depth: .25, dress: frame, skin: 'wood' })
      else holes.push({ u, y: 1.3, w: 1.6, h: 1.1, head: 'flat', fill: 'glass', lights: 3, depth: .15, dress: frame, skin: 'wood', timber: true })
    }
    wallOf(b, span, y1, holes, wash, 'plaster', .6)
    b.local(-span/2, 0, 0, 0, () => framing(b, 0, span, .6, y1, { studs: .6, c: frame, holes: holes.map(h => hole({ ...h, u: h.u + span/2 })) }))
    b.local(0, 0, jut, 0, () => {
      const up = []
      for (let i = 0; i < n; i++) up.push({ u: (i + .5 - n/2)*span/n, y: y1 + .9, w: 1.8, h: 1.2, head: 'flat', fill: 'glass', lights: 4, depth: .12, dress: frame, skin: 'wood', timber: true })
      wallOf(b, span + jut*2, y2, up, wash, 'plaster', y1)
      b.local(-span/2 - jut, 0, 0, 0, () => framing(b, 0, span + 2*jut, y1, y2, { studs: .45, c: frame, braces: false, holes: up.map(h => hole({ ...h, u: h.u + span/2 + jut })) }))
      b.box(0, y1 + .05, -jut/2, span + 2*jut, .22, jut + .1, frame, null, 'wood')
    })
  })
  pitched(b, W + 2*jut, D + 2*jut, y2, tiled(wash, 'plaster', 'barge', 1))
  chimney(b, W/2 - 2, -1.5, y2 - 1, y2 + D*.6 + 1.6, { shafts: 2 })
  chimney(b, -W/2 + 3, 1.5, y2 - 1, y2 + D*.6 + 1.2, { shafts: 3 })
}

function vane(b,x,y,z) {
  // Gresham's grasshopper. Use the long folded legs to carry its silhouette.
  b.box(x,y+.42,z,.06,.86,.06,gold)
  b.oval(x,y+.87,z,.38,.38,.38,gold)
  b.oval(x,y+1.31,z,1.21,.39,.27,gold,[0,0,.22])
  b.oval(x+.5,y+1.48,z,.37,.39,.32,gold)
  b.beam([x+.06,y+1.18,z],[x-.27,y+1.76,z],.08,.07,gold,'base')
  b.beam([x-.27,y+1.76,z],[x-.6,y+1.11,z],.08,.07,gold,'base')
}

function exchange(b) {
  const brick = 0xb25f46, marble = 0xaeb9b4
  b.face([-9.53,.052,8.3],[9.53,.052,8.3],[9.53,.052,-8.3],[-9.53,.052,-8.3],
    0xc6b7a1,'cobble',[6.8,5.9])
  // Narrow shopfronts occupy the outer edge. Inside, leave the passages
  // clear under the galleries so the court is a real route across Cornhill.
  for (const s of sides) {
    block(b,s*11.1,0,3.3,21.34,0,4.91,stone)
    for (const k of sides) block(b,k*5.76,s*9.42,7.36,2.5,0,4.92)
    b.local(0,0,s*8.7,s>0?0:PI,() => {
      opening(b,4.16,3.96,2.95,1.59,5,round)
      for (const k of sides) b.box(k*2.23,1.49,1.84,.29,2.98,.74,dress)
      for (const k of sides) {
        b.box(k*2.23,1.49,-1.74,.29,2.98,.64,dress)
        b.box(k*2.25,2.41,-1.16,.31,4.82,1.38,stone,null,'stone')
      }
    })
    block(b,s*10.27,0,4.96,13.21,4.86,9.03,brick,'brick')
    block(b,0,8.64*s,25.5,4.08,4.87,9,brick,'brick')
    b.local(0,0,s*8.64,PI/2,() => gable(b,4.47,25.59,8.97,2.45))
    b.local(10.27*s,0,0,0,() => gable(b,5.21,17.21,8.97,2.41))
    for (const k of sides) vane(b,12.26*k,11.38,s*8.64)
  }
  around(b,25.5,21.36,(span,x,z) => {
    const n = x ? 10 : 12, pitch = span/n
    b.box(0,4.92,.07,span,.32,.31,dress)
    b.box(0,8.85,.09,span,.34,.32,dress)
    if (z) shield(b,0,6.76,.12,true)
    for (let i=0;i<n;i++) {
      const u = (i+.5-n*.5)*pitch
      if (i%2===1 && i<n-1 && !(z>0 && u>-6.5 && u<-2.1)) {
        b.local(u,0,-.87,0,() => {
          b.box(0,9.54,0,1.22,1.14,1.36,stone)
          b.local(0,0,.68,0,() => casement(b,0,9.24,.69,.71))
          gable(b,1.36,1.43,10.11,.73)
        })
      }
      casement(b,u,5.64,1.12,2.44)
      b.wall([u-.55,.08],[u+.55,.08],7.2,7.3,dress,'base')
      if (z && Math.abs(u)<2.15) continue
      b.wall([u-.8,.03],[u+.8,.03],.65,3.28,0x493a32,'wood')
      casement(b,u,1.09,1.24,1.79,oak)
      b.box(u,1.03,.12,1.65,.11,.35,oak,null,'wood')
      b.box(u,3.36,.12,1.82,.18,.39,oak,[.28,0,0],'wood')
    }
    // The gallery faces inward. Between the columns the lower roof is
    // visible from the court. Darken that soffit separately from the walls.
    const width = x ? 13.2 : 15.6
    b.local(0,0,-(x?4.95:4.08),PI,() => {
      const bay = x?2.2:2.86, count=x?6:4
      b.box(0,8.83,0,width,.35,.28,dress)
      b.box(0,5.06,0,width,.38,.41,dress)
      if (z) {
        shield(b,0,6.81,.11,true)
        for (const k of sides) {
          b.box(k*1.27,6.85,.07,.98,1.75,.11,dress)
          b.wall([k*1.27-.38,.14],[k*1.27+.38,.14],6.09,7.61,0x335358,'base')
          for (let j=0;j<5;j++) {
            const y = 6.43+j*.21
            b.wall([k*1.27-.24,.15],[k*1.27+.24,.15],y,y+.035,gold,'base')
          }
        }
      }
      b.face([-width/2,4.89,0],[width/2,4.89,0],[width/2,4.89,-1.68],[-width/2,4.89,-1.68],oak,'wood')
      for (let i=0;i<=count;i++) {
        const u = (i-count*.5)*bay+(!x?(i<2?-2.08:2.08):0)
        // At the north and south gates each passage jamb replaces a column.
        if (!x && i===2) continue
        if (x || i!==0 && i!==count) {
          b.cyl(u,1.73,0,.134,.205,3.42,marble,8)
          b.box(u,.22,0,.54,.44,.54,base)
          b.box(u,3.27,0,.59,.29,.59,dress)
        }
        const m = u+(x || i<2 ? .5:-.5)*bay
        if (x && i===count) continue
        b.local(m,0,0,0,() => {
          opening(b,bay,.26,3.36,1.19,5,round,brick)
          // Niches over the arcade for the figures of the English kings.
          // How many were filled by 1593 is uncertain; alternate bays stay empty.
          if ((i + (x ? 1 : 0)) % 2 === 0) {
            niche(b,0,5.62,.98,2.38,dress,0x5d5448)
            if ((i*7 + (z>0?3:0) + (x>0?5:0)) % 3) statue(b,0,5.67,.2,2.05,{crown:true,sceptre:i%2===0,orb:true,robe:C.caen})
          } else casement(b,0,5.74,1.03,2.15)
          b.oval(0,8.41,.04,.45,.46,.13,gold)
          b.local(0,0,x?-1.65:-1.57,0,() => {
            if (i%3===1) door(b,1.23,2.09,.59)
            else {
              casement(b,0,1.09,1.24,1.69,oak)
              b.box(0,1.02,.14,1.66,.12,.32,oak,null,'wood')
            }
          })
        })
      }
    })
  })
  b.local(-4.32,0,8.69,0,() => {
    block(b,0,0,3.91,4.07,8.88,14.94,brick,'brick')
    around(b,3.91,4.07,(w,x,z) => {
      for (const k of sides) b.box(k*1.83,11.96,.05,.21,6.11,.19,dress)
      for (const k of sides) lancet(b,k*.77,11.41,.99,2.57,1)
    })
    for (const [y,w] of [[9.65,4.41],[14.8,4.49],[17.86,3.32]]) {
      b.box(0,y,0,w,.26,w,dress)
      around(b,w,w,span => {
        b.box(0,y+.74,0,span,.12,.11,dress)
        for (let i=-4;i<=4;i++) b.box(i*span/9,y+.37,0,.075,.73,.075,base)
      })
    }
    for (const x of sides) for (const z of sides)
      b.box(x*1.44,16.35,z*1.44,.33,3,.33,stone)
    turned(b,0,16,0,[[0,.85],[.2,.63],[1,.48],[1.28,.09]],gold,8)
    turned(b,0,18,0,[[0,1.78],[.34,1.21],[1.5,.91],[1.68,.98],[3.6,.07]],lead,8)
    vane(b,0,21.59,0)
  })
  b.cyl(3.39,11.42,-9.97,.44,.71,9.56,marble)
  b.cyl(3.39,16.26,-9.97,.87,.58,.62,dress)
  vane(b,3.39,16.58,-9.97)
}

// The available images of Cheapside Cross span a time of intermittent
// damage and repair. Keep the gilded tiers, leaving the niches unoccupied.
function cross(b) {
  for (let i=0;i<3;i++) b.cyl(0,.11+i*.22,0,1.75-.16*i,1.75-.16*i,.22,base,8)
  const angle = PI/8
  for (const [r,y,h] of [[1.2,.66,2.09],[.87,2.75,2.27],[.55,5.02,1.67],[.31,6.69,1.17]]) {
    drum(b,r,y,y+h,8,(i,span) => {
      b.wall([-span*.35,.02],[span*.35,.02],y+.24,y+h*.69,i%2 ? 0x614d43 : red,'base')
      arch(b,0,y+h*.69,.02,span*.7,h*.2,.045,gold,gothic,iron)
      b.box(span/2,y+h/2,0,.071,h,.075,dress)
      if (i%2===0) finial(b,span/2,y+h,0,.7,gold)
    })
    b.cyl(0,y+h,0,r+.09,r+.09,.16,dress,8,[0,angle,0])
    b.cyl(0,y+h+.11,0,r+.06,r+.06,.075,gold,8,[0,angle,0])
  }
  b.cyl(0,8.36,0,.05,.33,.99,dress,8)
  b.box(0,9.47,0,.11,1.42,.12,gold)
  b.box(0,9.66,0,.78,.13,.12,gold)
}

// These dimensions describe the templates, before fitting them to their
// individual sites. +Z is the west entrance of a church, the outside of
// a City gate, and the street front of the other buildings. A kind may name
// a variant after a colon, as church:sepulchre.
const models = {
  johnsgate: [11,7,priory], postern: [12,4,postern],
  tower: [61,58,tower], temple: [15,31,temple], guildhall: [26,13,guildhall],
  exchange: [26,22,exchange], cross: [3.5,3.5,cross],
  hall: [16,10,(b,s) => hall(b,s)], inn: [22,12,middleTemple],
  church: [12,25,(b,s,v) => parish(b,v,s)], spire: [12,25,(b,s,v) => parish(b,v||'george',s)],
  leadenhall: [22,14,leadenhall], mtemple: [22,12,middleTemple], grays: [24,13,graysInn],
  lincoln: [24,14,lincoln], staple: [20,9,staple], bridewell: [23,16,bridewell],
  charterhouse: [25,14,charterhouse], katherine: [20,14,katherine],
}
for (const name of Object.keys(gateKinds))
  models[name] = [11,6,b => gatehouse(b,name)]

export function landmark(kind, width, depth, seed = 0) {
  const [base, variant] = kind.split(':')
  const [w,d,make] = models[base]
  const group = new Group()
  const b = new Frame(group)
  b.frame.makeScale(width/w,1,depth/d)
  make(b,seed>>>0,variant)
  b.complete()
  return group
}

// Centre coordinates and full extents in the same local space as the model.
// Use several boxes for deep recesses and courts so a walker can enter them.
export function collisionRects(kind, width, depth) {
  kind = kind.split(':')[0]
  const [w,d] = models[kind]
  const boxes = []
  function rect(x,z,sx,sz) {
    boxes.push({x:x*width/w,z:z*depth/d,width:sx*width/w,depth:sz*depth/d})
  }
  if (kind==='exchange') {
    for (const s of sides) {
      rect(s*11.1,0,3.3,21.34)
      for (const k of sides) {
        rect(k*5.76,s*9.42,7.36,2.5)
        rect(k*2.23,s*8.6,.29,4.2)
        rect(k*4.94,s*6.6,.51,.51)
      }
      for (let i=-3;i<=3;i++) rect(s*7.8,i*2.2,.51,.51)
    }
  } else if (kind==='church' || kind==='spire') {
    rect(0,-2.4,11.51,19.72)
    rect(0,9.07,5.46,6.41)
  } else if (kind==='guildhall') {
    rect(0,-1.33,25.47,9.84)
    rect(-6.58,4.92,4.55,2.83)
  } else if (kind==='temple') {
    rect(0,-5.9,13.47,18.62)
    rect(0,7.85,13.96,7.83)
    rect(0,12.65,10.2,2.11)
    rect(0,14.45,6.51,1.59)
  } else if (kind==='tower') {
    rect(0,3.61,56,41.24)
    rect(0,-19,49,5.41)
    rect(0,-23.19,35.49,4.55)
    rect(-5.5,26.11,12.03,4.82)
    for (const x of sides) for (const [u,v] of [[27,23],[27,-13],[15,-25]]) rect(u*x,v,5.6,5.6)
    // The Lion Tower and the scaffold on Tower Hill stand outside the walls.
    rect(-42.5,-4,6.4,6.4)
    rect(-19,-54,5.2,5.2)
  } else if (kind==='johnsgate') for (const s of sides) rect(s*4.4,.32,2.2,5.38)
  else if (kind==='postern') for (const s of sides) rect(s*5.4,0,2,3)
  else if (gateKinds[kind]) for (const s of sides) rect(s*4.4,0,2.2,5.05)
  else rect(0,0,w*.96,d*.95)
  return boxes
}
