// One measured footprint for the engraving, collision, skyline and close view.
// A 16 m bin holds both static walls and candidate boundaries during subdivision.
import { rng } from '../world/random.js'
import { frame } from '../world/thames.js'
import { survey, circuit, monuments, channels } from './plan.js'
import { borough, boroughBuildings } from './borough.js'
import { collisionRects } from './landmarks.js'

const {abs,cos,sin,atan2,hypot,floor}=Math
function rect(x,z,width,depth,angle=0) {
  const c=cos(angle),s=sin(angle),a=width/2,b=depth/2
  return {x,z,width,depth,angle,c,s,a,b,rx:abs(c)*a+abs(s)*b,rz:abs(c)*b+abs(s)*a}
}
function band([x,z],[X,Z],depth,cap=0) {
  return rect((x+X)/2,(z+Z)/2,hypot(X-x,Z-z)+cap,depth,atan2(z-Z,X-x))
}
function intersects(p,q) {
  const x=p.x-q.x,z=p.z-q.z
  const c=abs(p.c*q.c+p.s*q.s), s=abs(p.s*q.c-p.c*q.s)
  return abs(p.c*x-p.s*z)<p.a+c*q.a+s*q.b && abs(p.s*x+p.c*z)<p.b+c*q.b+s*q.a &&
    abs(q.c*x-q.s*z)<q.a+c*p.a+s*p.b && abs(q.s*x+q.c*z)<q.b+c*p.b+s*p.a
}
export const corners = ({x,z,c,s,a,b}) =>
  [[-a,-b],[a,-b],[a,b],[-a,b]].map(([u,v])=>[x+c*u+s*v,z-s*u+c*v])

const bin = x=>floor(x/16)
const key = (x,z)=>x*2048+z
function grid() {
  const bins=new Map()
  function visit(p,test) {
    for(let i=bin(p.x-p.rx);i<=bin(p.x+p.rx);i++)
      for(let j=bin(p.z-p.rz);j<=bin(p.z+p.rz);j++)
        if(test(key(i,j)))return true
    return false
  }
  return {
    insert(p){
      visit(p,k=>{
        if(!bins.has(k))bins.set(k,[])
        bins.get(k).push(p)
      })
    },
    overlaps:p=>visit(p,k=>bins.get(k)?.some(q=>intersects(p,q))),
    // `but` passes over an obstacle, as a house whose door stands open.
    at(x,z,r,but) {
      // All obstacles get a one metre margin in the index.
      const rows=bins.get(key(bin(x),bin(z)))
      if(!rows)return
      for(const p of rows) {
        const u=x-p.x,v=z-p.z
        if(abs(u*p.c-v*p.s)<p.a+r && abs(u*p.s+v*p.c)<p.b+r && (!but || !but(p)))return p
      }
    },
  }
}

function plan(bank) {
  const roads=bank?borough:survey, plots=[], walls=[], buildings=[]
  const reserve=grid(), routes=grid(), solids=grid(), water=grid()
  const ditches=[]
  function block(p) {
    reserve.insert(p)
    solids.insert({...p,plot:p,rx:p.rx+1,rz:p.rz+1})
  }
  // Keep all frontages, including those of alleys at acute angles, clear.
  for(const {name,width,points} of roads)for(let i=1;i<points.length;i++){
    const q=band(points[i-1],points[i],width,width)
    q.name=name
    routes.insert({...q,rx:q.rx+3,rz:q.rz+3})
    reserve.insert(q)
  }
  for(const b of bank?boroughBuildings:monuments) {
    const p=rect(b.x,b.z,b.width,b.depth,b.angle)
    buildings.push(Object.assign(p,b))
    reserve.insert(p)
    for(const q of collisionRects(b.kind,b.width,b.depth)){
      block({...rect(p.x+q.x*p.c+q.z*p.s,p.z-q.x*p.s+q.z*p.c,q.width,q.depth,p.angle),name:b.name})
    }
  }
  if(bank) {
    reserve.insert(rect(frame.x-61,frame.z+52.5,122,275))
  } else {
    // The detailed core supplies doors and interiors on both faces.
    const keep=(x,X,z,Z)=>reserve.insert(rect((x+X)/2,(z+Z)/2,X-x,Z-z))
    keep(-116,37,-255,7)
    keep(-109,-83,7,153)
    keep(-83,-34,7,80)
    keep(-83,-34,124,153)
    keep(-34,37,7,156)
    keep(-188,-155,242,351) // Tower Hill
    keep(-259,-180,258,346) // outer ditch and river ward
    keep(-148,-70,-586,-525) // Temple churchyard
    keep(-53,-12,-391,-353) // approaches to Fleet Bridge
    keep(-259,-116,-256,28)
    keep(36,127,122,248)
    keep(127,440,121,194)
    keep(188,263,-333,-305) // Smithfield
    keep(72,95,46,68)       // Guildhall Yard
    for(const path of circuit)for(let i=1;i<path.length;i++){
      const [x,z]=path[i-1],[X,Z]=path[i]
      const count=Math.ceil(hypot(X-x,Z-z)/4)
      const point=j=>[x+(X-x)*j/count,z+(Z-z)*j/count]
      for(let j=0;j<count;j++){
        const p=band(point(j),point(j+1),2.15,.09)
        if(routes.overlaps(p))continue
        walls.push(p)
        block(p)
      }
    }
    for(const {points,width} of channels)for(let i=1;i<points.length;i++){
      const p=band(points[i-1],points[i],width,1.4)
      ditches.push(p)
      water.insert({...p,rx:p.rx+1,rz:p.rz+1})
      reserve.insert(band(points[i-1],points[i],width+2,3))
    }
  }

  for (const {name,width,points} of roads) {
    let seed=1593
    for (const ch of name) seed=Math.imul(31,seed)+ch.charCodeAt(0)
    const random=rng(seed)
    for(let i=1;i<points.length;i++){
      const [x,z]=points[i-1],[X,Z]=points[i]
      const len=hypot(X-x,Z-z), dx=(X-x)/len, dz=(Z-z)/len
      if(len<4)continue
      const bays=Math.max(1,Math.round(len/(5.5+random())))
      for(const sign of [-1,1]) {
        const angle=atan2(dz*sign,-dx*sign)
        let u=0
        for(let j=1;j<=bays;j++) {
          const v=j===bays?len:len*j/bays+random()-.5
          const mid=(u+v)/2, span=v-u-.09
          u=v
          const n=x+dx*mid, e=z+dz*mid
          const open=bank ? width<=2.5 || name==='Long Lane' || n<-595 || e>188
            : n>309 || e>440 || (n>187 && e>62) || e < -663
          if(span<3.5 || (open && random()<.84))continue
          const depth=5+random()*3.5,offset=width*.5+depth*.5+.14+random()*.25
          const p=rect(n-sin(angle)*offset,e-cos(angle)*offset,span,depth,angle)
          if (bank ? p.x+p.rx>frame.x-.65 || p.x-p.rx<frame.x-324 || p.z-p.rz<frame.z-85 || p.z+p.rz>frame.z+435 :
              p.x-p.rx < -258 || p.x+p.rx>430)continue
          if(reserve.overlaps(p))continue
          p.seed=Math.floor(random()*2147483647)
          p.street=name
          p.way=width
          p.levels=open?2:2+(random()<.68?1:0)+(random()<.18?1:0)
          plots.push(p)
          block(p)
        }
      }
    }
  }
  // Behind the street houses stand back ranges, workshops and tenements
  // across a yard. The Agas map shows hardly a block left empty within
  // the wall. Each lot draws from a sequence of its own, after the street
  // is laid out, so every street house stays as it was.
  for (const front of plots.slice()) {
    const random=rng(front.seed^0x5bd1e995)
    const sparse=bank ? front.x< -595 || front.z>188
      : front.x>309 || front.z>440 || (front.x>187 && front.z>62) || front.z< -663
    let from=front
    for (let rank=0;rank<2;rank++) {
      if(random()>(sparse?.2:rank?.5:.8))break
      const gap=1.4+random()*3.2, depth=3.6+random()*3
      const width=Math.max(3.2,from.width*(.7+.3*random()))
      const shift=(from.width-width)*(random()-.5), back=from.b+gap+depth/2
      const q=rect(from.x-from.s*back+from.c*shift,from.z-from.c*back-from.s*shift,width,depth,from.angle)
      if (bank ? q.x+q.rx>frame.x-.65 || q.x-q.rx<frame.x-324 || q.z-q.rz<frame.z-85 || q.z+q.rz>frame.z+435 :
          q.x-q.rx < -258 || q.x+q.rx>430)break
      if(reserve.overlaps(q))break
      q.seed=Math.floor(random()*2147483647)
      q.levels=1+(random()<.55?1:0)
      q.back=true
      plots.push(q)
      block(q)
      from=q
    }
  }
  return {plots,walls,buildings,roads,ditches,
    obstruction:(x,z,r=.28)=>solids.at(x,z,r)||(water.at(x,z,r)&&!routes.at(x,z,-r)),
    // The same for a body or the camera, which can pass an open door. A
    // house with a door of its own answers for its walls and furniture
    // (src/places/entries.js).
    stands:(x,z,r=.28)=>solids.at(x,z,r,p=>p.plot.house?.clear(x,z,r))||(water.at(x,z,r)&&!routes.at(x,z,-r)),
    hides:(x,y,z,r=.15)=>solids.at(x,z,r,p=>p.plot.house?.seen(x,y,z,r)),
    street:(x,z,r=2)=>routes.at(x,z,r)?.name,
  }
}
const cache={}
export const quarter=id=>cache[id]??=plan(id==='bank')
