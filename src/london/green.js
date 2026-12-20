// Planting is interpretive. Keep the alleys, quay, gates and courts open.
// This plan is shared by the engraving, the walk test and the rendered trees.
import { rng } from '../world/random.js'
import { quarter } from './plots.js'
import { fleet } from './plan.js'

let saved
export function greenery() {
  if (saved) return saved
  const city = quarter('city'), random = rng(15931024)
  const trees = [], beds = [], bins = new Map()
  const key = (x,z) => Math.floor(x/8)*2048 + Math.floor(z/8)

  function clear(x,z,r) {
    if (x < -252 || (x<41 && z>-263 && z<157) || (x<132 && z>114 && z<253) ||
        (x>=127 && z>117 && z<199) || (x< -175 && z>220 && z<364)) return false
    if (city.street(x,z,Math.min(3,r)) || city.obstruction(x,z,1)) return false
    for (const b of city.buildings)
      if (Math.abs(x-b.x)<b.rx+r && Math.abs(z-b.z)<b.rz+r) return false
    if (z < -348 && z > -479) for (let i=1; i<fleet.length; i++) {
      const [a,b]=fleet[i-1], [c,d]=fleet[i]
      if (x>=a && x<=c && Math.abs(z-b-(d-b)*(x-a)/(c-a)) < 6+r) return false
    }
    for (const i of [-r,0,r]) for (const j of [-r,0,r])
      if (city.obstruction(x+i,z+j,.6)) return false
    return true
  }

  function tree(x,z,species,height) {
    const radius = height * (species==='willow' ? .042 : .03)
    if (!clear(x,z,Math.min(3,height*.32))) return
    // Every bin contains one metre of overlap for character collision.
    for (const t of bins.get(key(x,z)) || [])
      if ((x-t.x)**2+(z-t.z)**2 < 18) return
    const t = {x,z,species,height,radius}
    trees.push(t)
    for(let i=Math.floor((x-4.5)/8);i<=Math.floor((x+4.5)/8);i++)
      for(let j=Math.floor((z-4.5)/8);j<=Math.floor((z+4.5)/8);j++){
        const k=i*2048+j
        if(!bins.has(k)) bins.set(k,[])
        bins.get(k).push(t)
      }
  }
  function blocked(x,z,r=.28) {
    const row = bins.get(key(x,z))
    if(row) for(const t of row)
      if ((x-t.x)**2+(z-t.z)**2 < (r+t.radius)**2) return true
    return false
  }

  // Rows of fruit trees with planted squares and paths between them.
  function orchard(x,z,rows,columns,skew=0) {
    for(let i=0;i<rows;i++) for(let j=0;j<columns;j++) {
      const a=x+i*7-j*skew, b=z+j*7+i*skew
      if(!clear(a,b,3)) continue
      beds.push({x:a,z:b,width:5.5,depth:5.5})
      if ((i+j)%3 !== 1) tree(a+random()-.5,b+random()-.5,'apple',4.4+2*random())
    }
  }
  orchard(-236,-574,6,7,.5)  // Inner Temple, above the water stairs
  orchard(-233,-650,4,5)
  orchard(-203,-489,3,3)
  orchard(14,-749,5,6,.45)   // Lincoln's Inn
  orchard(264,-708,6,6,.36)  // Gray's Inn
  orchard(296,-247,4,7)
  orchard(373,-286,5,7,.25)  // Charterhouse
  orchard(183,-264,4,3)
  orchard(282,-228,2,3)
  orchard(-196,389,4,4)
  orchard(177,404,4,4)

  function stand(x,z,width,depth,count,kind) {
    for(let i=0;i<count;i++) {
      const a = x + width*(random()-.5), b = z + depth*(random()-.5)
      const species = kind || (random()<.4 ? 'elm' : random()<.6 ? 'oak' : 'ash')
      tree(a,b,species,6+random()*7)
    }
  }
  stand(-215,-553,74,91,29)
  stand(-238,-629,23,68,18,'willow')
  stand(-185,-717,100,143,39)
  stand(-224,-463,54,99,20,'willow')
  stand(-132,-547,81,66,16)
  stand(54,-726,146,121,50)
  stand(265,-711,126,130,51)
  stand(209,-255,100,94,27)
  stand(353,-225,120,155,50)
  // Keep Moorfields mostly open. Clumps follow the edges of the field.
  stand(213,88,10,78,10,'willow')
  stand(331,72,34,94,18)
  stand(362,212,96,25,25)
  stand(211,300,38,121,25)
  stand(-168,425,105,98,29)
  for(const [x,z,w,d,n] of [
    [445,-100,64,1460,52], [10,-855,514,53,26], [54,647,575,52,28],
    [311,-509,237,247,15], [275,445,289,351,22], [-32,546,381,165,16],
    [85,-530,137,274,9], [336,-104,108,178,8], [-85,270,132,164,6],
  ]) for(let j=0;j<n;j++)
    stand(x+(random()-.5)*w,z+(random()-.5)*d,35,45,5+random()*6)
  // Narrow boundaries leave long views through the pasture. Break the
  // lines into short stretches, with room to cross between them.
  for (const [x,z,u,v] of [
    [346,-230,.8,9], [396,-219,-.45,8], [314,-186,-.2,7],
    [297,-579,2.5,8], [195,-523,9,1.9], [166,-158,8,1.8],
    [271,234,1.8,8], [400,279,-8,3], [126,455,-2.8,9],
    [33,470,-9,1.3], [-121,508,1.6,9], [-229,484,1.5,9],
    [-245,-803,1.8,8], [-52,-779,9,-.7], [214,-788,7,-1.5],
  ]) for (let i=0;i<11;i++) if(random()>.22)
    tree(x+u*i+random()*5,z+v*i+random()*5,random()>.44?'elm':'ash',6+8*random())
  saved = {trees,beds,blocked}
  return saved
}
