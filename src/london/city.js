import * as T from 'three'
import { streetLife } from './life.js'
import { plant } from './greenery.js'
import { quarter } from './plots.js'
import { landmark } from './landmarks.js'
import { frontages, roofs } from './frontages.js'
import { frame, toWorld } from '../world/thames.js'
import { wharfEdge, fall } from '../south/plan.js'
import { Frame, stocks } from '../places/craft.js'
import { channels } from './plan.js'

const {ceil,floor,hypot,abs,min,max}=Math
const size=40
const channelSurface=new T.MeshPhongMaterial({color:0x566e6b,specular:0x918463,shininess:32})
// North of the river the survey shares the fall, road material and texture
// scale of Paul's Wharf. The old slope ends on either side of the quays.
function surfaces(group,roads) {
  const paint=stocks()
  function sheet(name,material,draw) {
    const pos=[],uv=[],color=[],indices=[],tint=new T.Color()
    function vertex(x,z,y,hex) {
      pos.push(x,fall(x)+y,z)
      uv.push(x/2.4,z/2.4)
      tint.set(hex)
      color.push(tint.r,tint.g,tint.b)
    }
    function strip(points,width,y,colour) {
      for(let i=1;i<points.length;i++) {
        const [x,z]=points[i-1],[X,Z]=points[i]
        const length=hypot(X-x,Z-z)
        if(!length)continue
        const n=ceil(length/2.5),dx=(X-x)/length,dz=(Z-z)/length
        for(let j=0;j<=n;j++) {
          const u=j*length/n+(j===0?-.28:j===n?.28:0)
          const k=pos.length/3
          for(const v of [-.5,.5])vertex(x+dx*u-dz*v*width,z+dz*u+dx*v*width,y,colour)
          if(j)indices.push(k-2,k-1,k,k,k-1,k+1)
        }
      }
    }
    function field(x,X,z,Z) {
      const columns=ceil((Z-z)/6), rows=ceil((X-x)/4)
      for(let i=0;i<=rows;i++)for(let j=0;j<=columns;j++){
        const a=x+i*(X-x)/rows,b=z+j*(Z-z)/columns
        const k=pos.length/3,u=k-columns-1
        const meadow=a>260 || (a>171 && b>70) || b>440 || b< -640
        vertex(a,b,-.072,meadow?0x998f5c:0xc7ae8b)
        if(i&&j)indices.push(u-1,u,k-1,k-1,u,k)
      }
    }
    draw(strip,field)
    const geo=new T.BufferGeometry()
    for(const [attr,array,n] of [['position',pos,3],['uv',uv,2],['color',color,3]])
      geo.setAttribute(attr,new T.Float32BufferAttribute(array,n))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    const mesh=new T.Mesh(geo,material)
    mesh.receiveShadow=true
    mesh.name=name
    group.add(mesh)
  }
  sheet('Earth beyond the precincts',paint.earth,(strip,field)=>{
    field(wharfEdge,500,-944,-207)
    field(wharfEdge,500,207,706)
    field(200,500,-207,207)
    for(const {width,points} of roads)if(width<=3.2)strip(points,width,.039,0xd4b792)
  })
  sheet('Fleet and Tower ditch',channelSurface,strip=>{
    for(const {points,width} of channels)strip(points,width,.008,0xffffff)
  })
  sheet('Public ways',paint.cobble,strip=>{
    for(const {width,points} of roads)if(width>3.2)strip(points,width,.05,0xe2d4c2)
  })
}

function masonry(group,plan) {
  const b=new Frame(group)
  for(const p of plan.walls) {
    b.local(p.x,fall(p.x),p.z,p.angle,()=>{
      b.box(0,2.65,0,p.width,6.8,p.depth,0xd8c2a2,null,'stone')
      b.box(0,5.91,0,p.width,.3,p.depth+.24,0xf2dfbc,null,'stone')
      for(const side of [-1,1])
        b.box(side*p.width*.25,6.38,0,p.width*.27,.7,p.depth,0xe3cca8,null,'stone')
    })
  }
  // The parapet stops on both sides of each street crossing.
  for(const {x,z,c,s,a,b:half,width,angle} of plan.ditches){
    const n=ceil(width/2)
    for(let j=0;j<n;j++){
      const t=(j+.5)*width/n-a
      for(const side of [-half,half]){
        const u=x+t*c+side*s, v=z-t*s+side*c
        if(plan.street(u,v,1.1))continue
        b.local(u,fall(u),v,angle,()=>{
          b.box(0,.13,0,width/n+.05,1.13,.47,0xbdac95,null,'stone')
        })
      }
    }
  }
  b.complete()
}

function retire(group) {
  if(!group)return
  group.removeFromParent()
  group.traverse(o=>o.geometry?.dispose())
}
export function buildQuarter(root,id) {
  const bank=id==='bank', plan=quarter(id)
  const height=bank?()=>frame.y:fall
  const cells=new Map()
  for(const lot of plan.plots) {
    const i=floor(lot.x/size), j=floor(lot.z/size), k=i*1024+j
    if(!cells.has(k))cells.set(k,{x:(i+.5)*size,z:(j+.5)*size,lots:[],level:0})
    cells.get(k).lots.push({...lot,y:height(lot.x)})
  }
  const district=new T.Group()
  district.name=bank?'Borough and liberties':'City and suburbs'
  if(bank) {
    district.rotation.y=Math.PI/2
    district.position.set(-frame.z,-frame.y,frame.x)
  } else {
    surfaces(district,plan.roads)
    masonry(district,plan)
  }

  const sights=plan.buildings.map(p=>({p}))
  function show(s) {
    const p=s.p
    const b=landmark(p.kind,p.width,p.depth,Math.round(p.x*997+p.z))
    b.name=p.name
    b.position.set(p.x,height(p.x),p.z)
    b.rotation.y=p.angle
    // A flat masonry plinth seats the long river buildings on the hill.
    if(!bank&&p.x < -76){
      const course=new Frame(b)
      const base=max(1,height(p.x)-height(p.x-p.rx)+.45)
      course.box(0,-base/2,0,p.width*.97,base,p.depth*.97,0xab987a,null,'stone')
      course.complete()
    }
    district.add(b)
    s.node=b
  }

  const garden=bank?null:plant(district)
  let life
  let lastX=Infinity,lastZ=Infinity,pending=false
  function update(p,instant=false) {
    if(!district.parent)root.add(district)
    const x=bank?frame.x-p.z:p.x, z=bank?frame.z+p.x:p.z
    life ??= streetLife(district,id,plan.roads)
    life.update({x,z},instant)
    garden?.update(x,z,instant)
    if(!instant&&!pending&&abs(lastX-x)+abs(lastZ-z)<2)return
    lastX=x
    lastZ=z
    for(const s of sights){
      const distance=hypot(s.p.x-x,s.p.z-z)
      const range=s.p.kind==='tower'?305:174
      if(!s.node && distance<range)show(s)
      if(s.node)s.node.visible=distance<range+10
    }
    // Change a single cell per frame once settled. Keep a small hysteresis
    // band so a turn at a boundary doesn't keep rebuilding the same roofs.
    const jobs=[]
    for(const c of cells.values()) {
      const d=hypot(x-c.x,z-c.z)
      const level=d<(c.level===2?78:68)?2:d<(c.level?171:151)?1:0
      if(!level) {
        if(c.level){retire(c.node);c.node=null;c.level=0}
      } else if(level!==c.level)jobs.push({c,d,level})
    }
    jobs.sort((a,b)=>a.d-b.d)
    const count=instant?jobs.length:Math.min(1,jobs.length)
    for(let i=0;i<count;i++){
      const {c,level}=jobs[i]
      retire(c.node)
      c.node=level===2?frontages(c.lots):roofs(c.lots)
      district.add(c.node)
      c.level=level
    }
    pending=jobs.length>count
  }
  return {
    update,
    dispose(){
      for(const c of cells.values())if(c.node){retire(c.node);c.node=null;c.level=0}
      for(const s of sights)if(s.node){retire(s.node);s.node=null}
      garden?.dispose()
      life?.dispose()
      life=null
      district.removeFromParent()
      if(!bank)retire(district)
      lastX=Infinity
    },
    blocked:(x,z,r)=>!!(bank?plan.obstruction(...toWorld(x,z),r):plan.obstruction(x,z,r)),
    name:(x,z)=>bank?plan.street(...toWorld(x,z)):plan.street(x,z),
    open(x,z,r=.28) {
      if(bank)return x>=-85+r && x<=435-r && z>=0 && z<=324-r
      if(x<wharfEdge || x>430-r || z< -840+r || z>620-r)return false
      if(plan.street(x,z,0))return true
      if(x>40&&z>=122&&z<=248&&x<125)return false
      if(x>=125&&z>=119&&z<=194)return false
      return x>=35 || z<=-254 || z>=151 || (x< -110 && z>26)
    },
  }
}
