// Street-facing elevations of the City in 1593. See Buildings.md for the
// sources and the limits of the reconstructions. Each model shares the same
// stonework, glazing and roof materials as the surrounding neighbourhood.
import { Group } from 'three'
import { Frame, mul } from '../places/craft.js'

const { PI, cos, sin } = Math
const sides = [-1, 1]
const stone = 0xc3b49b, dress = 0xe2cfaf, base = 0x968776, lead = 0x576577
const oak = 0x634332, iron = 0x353039, gold = 0xecaf44, red = 0xb33030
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

function gatehouse(b, kind) {
  const prison = kind==='newgate' || kind==='ludgate'
  const h = kind==='newgate' ? 12.2 : kind==='moorgate' ? 8.8 : 10.2
  const width = 6.6, thick = 3.84
  opening(b,width,thick,4,2.15,6.65,gothic)
  block(b,0,0,width,thick,6.65,h)
  for (const s of sides) {
    const x = 4.4
    block(b,s*x,0,2.2,4.86,0,h+.92)
    b.box(s*x,.32,0, 2.2,.64,5.11,base,null,'stone')
    b.box(s*x,6.59,0, 2.2,.26,5.18,dress)
    b.local(s*x,0,0,0,() => around(b,1.8,4.86,(span,side) => {
      crenels(b,span,h+.92)
      if (side) return
      for (const y of [2.4,4.55,h-.98]) casement(b,0,y,.59,1.19,base,prison)
    }))
    if (kind==='bishopsgate' || kind==='aldgate') {
      b.box(s*x,h+1.15,0,1.98,.65,4.62,lead)
      b.local(s*x,0,0,0,() => gable(b,2,4.3,h+1.45,2.24))
    }
    b.local(0,0,s*thick/2,s>0?0:PI,() => {
      crenels(b,width,h)
      b.box(0,6.66,.05,width,.23,.3,dress)
      for (const k of sides) shield(b,k*4.4,7.46,.54)
      const jettied = kind==='aldersgate' && s<0
      if (jettied) {
        b.box(0,8.33,.33,width,3.22,.7,0xe6c596,null,'plaster')
        for (let i=-3;i<=3;i++) b.box(i,8.33,.73,.13,3.22,.14,oak,null,'wood')
      }
      b.local(0,0,jettied?.74:0,0,() => {
        for (const k of sides) casement(b,k*2.14,7.26,.86,1.28,jettied ? oak : dress,prison)
        if (kind==='ludgate') {
          // Sculptural niches on the outside and inside of the 1586 gate.
          for (const x of s>0 ? [0] : [-.94,0,.94]) {
            arch(b,x,8.51,.06,.74,.49,.11,dress,gothic,iron)
            b.wall([x-.37,.06],[x+.37,.06],7.18,8.51,iron,'base')
            b.cyl(x,7.8,.12,.15,.31,1.19,dress,6)
            b.oval(x,8.55,.13,.41,.49,.35,dress)
            b.box(x,7.16,.12,.97,.15,.5,dress)
          }
        } else casement(b,0,7.26,1.26,1.33,jettied ? oak : dress,prison)
        if (h>11) for (let i=-2;i<=2;i++) casement(b,i*1.2,9.68,.7,1.35,base,true)
      })
      for (const k of sides) {
        b.box(k*3.44,2.01,.58,.27,4.02,.22,dress)
        b.box(k*3.64,4,.58,.67,.28,.34,dress)
      }
    })
  }
}

// The priory gate at Clerkenwell has a room over a low Tudor arch. The
// projecting wings differ from the more defensive gates of the City.
function priory(b) {
  const tudor = [[-1,0],[-.92,.37],[-.75,.59],[-.42,.78],[0,1],
    [.42,.78],[.75,.59],[.92,.37],[1,0]]
  opening(b,6.6,4.74,4,1.45,5.94,tudor)
  block(b,0,0,6.61,4.75,5.94,10.25)
  for (const s of sides) {
    b.local(4.4*s,0,.32,0,() => {
      block(b,0,0,2.2,5.38,0,11.48)
      around(b,1.8,5.38,(span,x,z) => {
        crenels(b,span,11.48)
        if (x) return
        if (z<0) door(b,1.18,1.86,.59)
        else lancet(b,0,.74,1.54,1.81,3)
        for (let i=0;i<3;i++) lancet(b,0,3.36+i*2.58,.79,1.64,1)
      })
    })
    b.local(0,0,s*2.38,s>0?0:PI,() => {
      crenels(b,6.6,10.25)
      b.box(0,6.04,.06,6.6,.23,.34,dress)
      b.wall([-1.75,.08],[1.75,.08],7.39,9.08,0xb9c6ce,'glass')
      arch(b,0,9.08,.08,3.5,.56,.15,dress,tudor,0xb9c6ce,'glass')
      for (const k of [-3,-1,1,3]) b.box(k*3.5/6,8.27,.12,.16,k*k===1?2.26:1.73,.19,dress)
      b.box(0,7.35,.09,4,.18,.37,dress)
      for (const k of [-1,0,1]) {
        b.oval(k,6.72,.12,.89,1.04,.22,stone)
        b.box(k,6.72,.24,.081,.69,.07,dress)
        b.box(k,6.72,.24,.54,.081,.07,dress)
      }
    })
  }
}

function buttress(b,x,h) {
  b.box(x,h*.5,.18,.46,h,.61,stone,null,'stone')
  b.box(x,h*.26,.39,.58,h*.52,.47,stone,null,'stone')
  for (const [y,z] of [[h*.52,.4],[h,.19]])
    b.box(x,y,z,.63,.2,.71,dress,[.33,0,0])
}

function parish(b, spire, seed) {
  const high = 14.7+(seed%4)*.84
  const nave = seed%2===1 ? 0xbcaa91 : stone
  // Clerestory above two lower aisles. The east window fills the chancel.
  b.local(0,0,-2.4,0,() => {
    block(b,0,0,10.5,18.6,0,5.55,nave)
    block(b,0,0,5.62,18.6,5.51,8.8,nave)
    gable(b,5.96,18.89,8.79,1.64)
    for (const s of sides) {
      b.face([s*5.68,5.62,9.41*s],[s*5.68,5.62,-9.41*s],
        [s*2.77,6.56,-9.41*s],[s*2.77,6.56,9.41*s],lead,'base')
      b.box(s*5.25,5.52,0,.65,.22,18.83,dress)
      b.local(5.25*s,0,0,s*PI/2,() => {
        for (let i=-3;i<=3;i++) buttress(b,i*3,5.1)
        for (let i=0;i<6;i++) {
          const x = (i-2.5)*3
          if (i===1 && s===1) b.local(x,0,0,0,() => door(b,1.85,2.08,.91))
          else lancet(b,x,1.36,1.75,3.54)
          b.local(x,0,-2.44,0,() => lancet(b,0,6.8,1.49,1.56,2))
        }
      })
      b.local(0,0,s*9.3,s>0?0:PI,() => {
        for (const k of sides) {
          const p = [k*5.36,5.54,0], q = [k*2.81,5.54,0], r = [k*2.81,6.55,0]
          b.face(p,q,r,r,nave,'stone')
          lancet(b,k*4.02,1.5,1.42,3.49)
          buttress(b,k*2.72,7.09)
        }
        if (s<0) lancet(b,0,1.63,4.15,6.69,4)
      })
    }
  })
  b.local(0,0,9.47,0,() => {
    block(b,0,0,4.89,4.91,0,high)
    for (const y of [6.59,high-4.6,high-.47])
      b.box(0,y,0,5.13,.24,5.13,dress)
    around(b,4.89,4.91,(span,x,z) => {
      crenels(b,span,high)
      for (const k of sides) lancet(b,k*.82,high-3.98,1.12,2.94)
      if (z>0) b.local(0,0,0,0,() => {
        door(b,1.92,2.16,1.16)
        lancet(b,0,3.95,1.48,2.2)
      })
      if (x) lancet(b,0,2,1.8,3.7)
      if (z>=0) casement(b,0,7.82,.38,1.06,base)
    })
    for (const x of sides) for (const z of sides) {
      b.box(2.36*x,high*.5,2.36*z,.72,high,.72,stone,null,'stone')
      b.box(2.36*x,high+.25,2.36*z,.81,.84,.81,dress)
      finial(b,2.36*x,high+.65,2.36*z,1.82)
    }
    if (spire) {
      const rise = 9.7+seed%5
      b.cyl(0,high+.72,0,1.41,2.3,1.48,lead,8)
      b.cyl(0,high+rise*.5+1.42,0,.035,1.41,rise,lead,8)
      b.oval(0,high+rise+1.52,0,.51,.51,.51,gold)
      b.box(0,high+rise+2,0,.08,1.1,.08,gold)
      b.box(0,high+rise+2.22,0,.71,.08,.08,gold)
    }
  })
}

// Polygonal stonework with proper course scale and a local frame for each bay.
function drum(b, radius, from, top, n, fn, colour = stone) {
  const pitch = 2*PI/n, w = 2*radius*sin(pitch/2), dist = radius*cos(pitch/2)
  for (let i=0;i<n;i++) {
    const a = pitch*i
    b.local(dist*sin(a),0,dist*cos(a),a,() => {
      b.wall([-w/2,0],[w/2,0],from,top,colour,'stone',shade)
      fn?.(i,w)
    })
  }
  b.cyl(0,top-.06,0,radius,radius,.12,base,n,[0,pitch/2,0])
}

function temple(b) {
  // The Round opens west. Its upper drum rises independently of the
  // wide, lower ambulatory roof. The east arm is the later hall chancel.
  b.local(0,0,8.16,0,() => {
    drum(b,6.73,0,6,16,i => {
      if (i===0) door(b,2.15,2.21,1.26)
      else if (i<6 || i>10) lancet(b,0,1.7,1.13,3.62,1)
      if (i<6 || i>10) buttress(b,1.27,5.14)
    })
    b.cyl(0,6.91,0,3.84,7.04,1.99,lead,16,[0,PI/16,0])
    drum(b,3.9,7.65,11.6,12,() => lancet(b,0,8.02,1.03,3,1))
    b.cyl(0,13.39,0,0,4.18,3.75,lead,12)
    finial(b,0,15.12,0,1.2,gold)
  })
  b.local(0,0,-5.9,0,() => {
    block(b,0,0,12.34,17.63,0,8.29)
    for (let i=-1;i<=1;i++) b.local(i*4.12,0,0,0,() => gable(b,4.15,17.92,8.27,1.58))
    around(b,12.34,17.63,(span,x,z) => {
      if (z>0) return
      const bays = x ? 4 : 3
      for (let j=0;j<bays;j++) {
        const centre = span*((j+.5)/bays-.5)
        for (let k=-1;k<=1;k++) lancet(b,centre+k*1.02,1.85,.73,k?4.52:5.39,1)
        buttress(b,centre-.46*span/bays,7.52)
      }
      b.box(0,8.11,0,span+.22,.32,.29,dress)
    })
  })
}

function guildhall(b) {
  // Broad south front with an offset porch. Keep the medieval body of
  // the hall visible behind it, before the later classical additions.
  b.local(0,0,-1.33,0,() => {
    block(b,0,0,24.06,8.67,0,11.4)
    b.local(0,0,0,PI/2,() => gable(b,8.97,24.28,11.35,3.09))
    for (const y of [.43,3.31,10.74]) b.box(0,y,0,24.44,.32,9.04,dress)
    around(b,24.06,8.67,(span,x,z) => {
      crenels(b,span,11.41)
      if (x) {
        lancet(b,0,2.75,5.59,8.07,5)
        return
      }
      for (let i=0;i<7;i++) {
        const u = (i-3)*3.29
        if (i===1 && z>0) continue
        lancet(b,u,3.68,2.24,6.57,3)
        casement(b,u,1.1,.89,1.18,base,true)
      }
      for (let i=-3;i<=2;i++) {
        const u = (i+.5)*3.29
        buttress(b,u,10.36)
        finial(b,u,11.89,.18,1.85)
      }
    })
    for (const x of sides) for (const z of sides) {
      const u=12*x,v=4.34*z
      b.cyl(u,6.48,v,.69,.83,12.96,stone,8,null,'stone')
      b.cyl(u,12.93,v,.81,.81,.33,dress,8)
      finial(b,u,13.04,v,2.47)
    }
  })
  b.local(-6.58,0,4.5,0,() => {
    block(b,0,0,4.42,3.21,0,8.7,dress)
    b.box(0,4.33,0,4.65,.23,3.46,stone)
    around(b,4.42,3.21,(span,x,z) => {
      if (z<0) return
      crenels(b,span,8.73)
      if (z>0) door(b,2.95,2.37,1.46)
      if (z>0) shield(b,0,5.37,.14)
      for (const k of sides) lancet(b,k*span*.21,4.78,span*.27,3.25,2)
    })
    for (const k of sides) {
      b.box(k*2,4.55,1.5,.49,9.1,.59,stone,null,'stone')
      finial(b,k*2,9.1,1.5,2.5)
    }
  })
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
          casement(b,0,5.74,1.03,2.15)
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
    b.lathe(0,16,0,[[0,.85],[.2,.63],[1,.48],[1.28,.09]],gold,8)
    b.lathe(0,18,0,[[0,1.78],[.34,1.21],[1.5,.91],[1.68,.98],[3.6,.07]],lead,8)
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

function hall(b,seed) {
  const infill = [0xeacba6,0xe1ae7b,0xd5c5aa][seed%3]
  block(b,0,0,15,8.81,0,.84,stone)
  block(b,0,0,15.02,8.85,.84,7.57,infill,'plaster')
  b.local(0,0,0,PI/2,() => gable(b,9.63,15.76,7.59,3.78,0xce8664,'tiles',infill))
  around(b,15.02,8.85,(span,x,z) => {
    const n = x?4:6, pitch = span/n
    for (const y of [.87,3.79,7.48]) b.box(0,y,.08,span+.29,.25,.34,oak,null,'wood')
    for (let i=0;i<=n;i++) {
      const u = (i-n*.5)*pitch
      b.box(u,4.24,.09,.2,6.76,.29,oak,null,'wood')
      if (i===n) break
      if (z>0 && i===1) b.local(u+pitch/2,0,.11,0,() => door(b,1.67,2.44,.85))
      else {
        for (const k of sides) b.beam([u+pitch*.5,.9,.12],[u+(1+k)*pitch*.5,3.8,.12],.18,.16,oak)
        casement(b,u+pitch/2,2.18,.83,1.04,oak)
      }
      casement(b,u+pitch/2,4.14,pitch*.7,2.93,oak)
      b.box(u+pitch/2,6.18,.06,pitch*.76,.14,.14,oak)
    }
  })
  for (const x of [4.62,5.52]) {
    b.box(x,9.29,-2.73,.75,5.94,.79,0xad5f4d,null,'brick')
    b.box(x,12.09,-2.73,.88,.28,.94,0x8c5144)
  }
}

function inn(b) {
  const brick = 0xc37a5b
  block(b,0,0,22.83,9.87,0,8.4,brick,'brick')
  b.local(0,0,0,PI/2,() => gable(b,10.41,23.09,8.4,3.99,lead,'base',stone))
  around(b,22.83,9.87,(span,x,z) => {
    const bays = x?3:7
    b.box(0,.58,0,span+.27,.74,.28,base,null,'stone')
    b.box(0,8.27,0,span+.34,.26,.39,dress)
    for (let i=0;i<bays;i++) {
      const u = span*((i+.5)/bays-.5)
      if (i===0 && z>0) {
        b.local(u,0,.12,0,() => door(b,1.91,2.5,1))
        casement(b,u,4.71,1.75,2.34)
      } else {
        casement(b,u,2.4,2,4.65)
        for (const y of [4.35,6.09]) b.box(u,y,.085,2.15,.14,.13,dress)
      }
      if (i>0) buttress(b,u-span/(2*bays),7.92)
    }
  })
  b.local(0,12,0,0,() => {
    drum(b,1.41,0,1.62,8,() => casement(b,0,.21,.64,1.12,oak))
    b.cyl(0,2.26,0,.23,1.65,1.38,lead,8)
    finial(b,0,2.92,0,1.16,gold)
  })
}

function keep(b) {
  const whitewash = 0xe6dfca
  b.local(1.4,0,-1.24,0,() => {
    block(b,0,0,15.76,14.14,0,17.4,whitewash)
    around(b,15.76,14.14,w => {
      crenels(b,w,17.4,1.43)
      b.box(0,16.64,.04,w,.32,.37,dress)
      for (let i=-2;i<=2;i++) {
        const x = i*w/5
        b.box(x,8.32,.12,.78,16.63,.43,dress,null,'stone')
      }
      for (let i=-1.5;i<=1.5;i++) {
        const x = i*w/5
        for (const y of [7.3,12.29]) {
          b.wall([x-.42,.044],[x+.42,.044],y,y+1.86,iron,'base')
          arch(b,x,y+1.86,.044,.84,.55,.24,dress,round,iron)
          b.box(x,y,.055,1.41,.21,.23,dress)
        }
      }
    })
    // The projecting east apse of St John's Chapel.
    b.local(7.84,0,3.56,0,() => {
      drum(b,3.07,0,15.51,14,(i) => {
        if (i>0 && i<7 && i%2) casement(b,0,11.76,.75,1.98)
      },whitewash)
      b.cyl(0,16.63,0,.03,3.25,2.42,lead,14)
    })
    for (const x of sides) for (const z of sides) {
      const ne = x===1 && z===-1, y = ne?21.24:20.58
      b.local(x*7.37,0,z*6.62,0,() => {
        if (ne) drum(b,1.62,0,y,12,null,whitewash)
        else {
          block(b,0,0,2.53,2.53,0,y,whitewash)
          around(b,2.53,2.53,() => casement(b,0,18.3,.44,1.08))
        }
        b.cyl(0,y,0,1.82,1.82,.32,dress,ne?12:4,[0,PI/4,0])
        b.lathe(0,y,0,[[0,1.78],[.39,1.4],[1.25,.99],[1.96,.82],
          [2.34,.91],[2.8,.69],[3.26,.07]],lead,12)
        b.oval(0,y+3.37,0,.46,.46,.46,gold)
        b.box(0,y+4.03,0,.064,1.31,.064,gold)
        b.box(.43,y+4.31,0,1.14,.27,.047,gold,[0,0,-.12])
      })
    }
  })
}

function tower(b) {
  keep(b)
  // The outer wall follows the river to the south and narrows on the
  // north side. A higher inner curtain breaks up the skyline behind it.
  const outer = [[-27,23],[-27,-13],[-16,-24],[14,-26],[27,-13],[27,23]]
  const inner = [[-20,16],[-20,-4],[-14,-16],[1,-19],[12,-18],[20,-7],[20,8],[15,16]]
  for (const ring of [outer,inner]) {
    const high = ring===outer ? 5.6 : 8.8
    ring.forEach((p,i) => {
      const q = ring[(i+1)%ring.length]
      b.along(p,q,0,w => {
        b.box(0,high/2,0,w,high,1.65,stone,null,'stone')
        b.local(0,0,-.68,0,() => crenels(b,w-4.72,high,1.69))
        b.box(0,high-.14,0,w,.37,1.95,dress)
        if (ring===outer) {
          const n = Math.floor(w/3)
          for (let j=0;j<n;j++) {
            const x = ((j+.5)/n-.5)*w
          b.wall([x-.08,-.85],[x+.08,-.85],3.28,4.51,iron,'base')
          }
          b.box(0,.45,0,w,.9,2,base,null,'stone')
        }
      })
      const r = ring===outer ? 2.85 : 2.37, h = high+3.33+i%3
      b.local(p[0],0,p[1],0,() => {
        drum(b,r,0,h,12,(j,w) => {
          b.wall([-.11,.02],[.11,.02],h-2.4,h-.86,iron,'base')
          b.box(0,h+.29,0,w*.65,.71,.48,dress)
        })
        b.cyl(0,h,0,r+.15,r,.43,dress,12)
        if (i%3===1) b.cyl(0,h+1.37,0,.17,r-.17,3.07,lead,12)
      })
    })
  }
  // St Thomas's Tower sits across the water entrance on the Thames front.
  b.local(-5.5,0,25.47,0,() => {
    block(b,0,0,11.78,5.81,0,8.64)
    b.local(0,0,0,PI/2,() => gable(b,6.25,12.21,8.6,2.67))
    b.local(0,0,2.93,0,() => {
      arch(b,0,1.09,.02,6.19,2.79,.41,dress,round,iron)
      b.wall([-3.09,.03],[3.09,.03],0,1.1,iron,'base')
      for (let i=-7;i<=7;i++) b.box(i*.39,1.29,.07,.092,2.59, .1,oak)
      for (let i=-2;i<=2;i++) casement(b,i*2.15,5.09,1.29,2.16)
    })
  })
  for (const [x,z,d,a] of [
    [-15,6,14,0], [6,12.6,13,PI/2], [-6,-11.84,12,PI/2], [15,-2,12,0],
  ]) b.local(x,0,z,a,() => {
    block(b,0,0,5.33,d,0,9.3,0xbd7558,'brick')
    gable(b,5.78,d+.32,9.23,2.78,0xb96141,'tiles')
    b.box(.92,10.82,-3,.85,4.6,1.38,0xab5846,null,'brick')
  })
}

// These dimensions describe the templates, before fitting them to their
// individual sites. +Z is the west entrance of a church, the outside of
// a City gate, and the south elevation of the major civic buildings.
const models = {
  johnsgate: [11,7,priory],
  tower: [61,58,tower], temple: [15,31,temple], guildhall: [26,13,guildhall],
  exchange: [26,22,exchange], hall: [16,10,hall], inn: [24,12,inn], cross: [3.5,3.5,cross],
  church: [12,25,(b,s) => parish(b,false,s)], spire: [12,25,(b,s) => parish(b,true,s)],
}
for (const name of ['gate','aldgate','ludgate','newgate','aldersgate','moorgate','bishopsgate','cripplegate'])
  models[name] = [11,6,b => gatehouse(b,name)]

export function landmark(kind, width, depth, seed = 0) {
  const [w,d,make] = models[kind]
  const group = new Group()
  const b = new Frame(group)
  b.frame.makeScale(width/w,1,depth/d)
  make(b,seed>>>0)
  b.complete()
  return group
}

// Centre coordinates and full extents in the same local space as the model.
// Use several boxes for deep recesses and courts so a walker can enter them.
export function collisionRects(kind, width, depth) {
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
  } else if (kind==='cross' || kind==='hall' || kind==='inn') rect(0,0,w*.96,d*.95)
  else if (kind==='johnsgate') for (const s of sides) rect(s*4.4,.32,2.2,5.38)
  else for (const s of sides) rect(s*4.4,0,2.2,5.05)
  return boxes
}
