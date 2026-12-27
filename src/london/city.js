import * as T from 'three'
import { layers } from './layers.js'
import { heart } from './heart.js'
import { plant } from './greenery.js'
import { quarter, corners } from './plots.js'
import { calling } from './callings.js'
import { landmark } from './landmarks.js'
import { frontages } from '../places/fronts.js'
import { design, frontage } from '../places/building.js'
import { chimneySmoke } from '../places/effects.js'
import { frame, toLocal, toWorld } from '../world/thames.js'
import { wharfEdge, fall } from '../south/plan.js'
import { BARE, Frame, stocks } from '../places/craft.js'
import { channels, circuit } from './plan.js'
import { smithfield } from './smithfield.js'
import { dressing, sites, within, nearWall } from './dressing.js'
import { inHeart } from './heart.js'
import { streetGround } from './loose/ground.js'
import { byHand } from '../clutter/hand.js'
import { groundOf } from '../clutter/ground.js'
import { furniture as furnitureOf } from '../clutter/planner.js'
import { stand, thrift } from '../clutter/draw.js'
import { wild } from '../country/clutter.js'
import { tiled } from '../world/chunks.js'
import { finishBuild } from '../world/build.js'
import { vantage } from '../world/vantage.js'

const {ceil,floor,hypot,abs,min,max}=Math
// The quarters that stand now, so a place's town can find its streets.
const quarters=new Map()
export const quarterOf=id=>quarters.get(id)
const size=40
const channelSurface=new T.MeshPhongMaterial({color:0x4f5a45,specular:0x918463,shininess:32})
// North of the river the survey shares the fall, road material and texture
// scale of Paul's Wharf. The old slope ends on either side of the quays.
// The great streets were paved with cobble and ragstone at the
// householders' charge, and so were the lanes within the wall. The
// suburb lanes were gravel and mud. Smithfield was not paved until
// 1614-15: a trampled field, deep in mire on market days.
const mire=['West Smithfield','Turnmill Street']
const inside=({points})=>points.filter(([x,z])=>walled(x,z)).length*2>=points.length
export const paved=r=>!mire.includes(r.name) && r.width>3.2 && (r.width>=6 || inside(r))
// How far a paved way has been let go: nought for the great streets, which
// the householders were fined for neglecting, and near one for a back lane,
// where the stones have sunk in gravel and mud. By width, with some luck, and
// worse by the river. Which lanes were the bad ones is a guess.
export function neglect({name,width,points}) {
  let n=7
  for(const c of name)n=(n*31+c.charCodeAt(0))%997
  const low=points.reduce((s,p)=>s+p[0],0)/points.length < -150
  return min(.95,max(0,(7.6-width)/5.2+.42*(n/997-.5)+(low?.12:0)))
}
function surfaces(group,roads,plots) {
  const paint=stocks()
  // Ground within a few paces of a street or a house is trodden bare.
  // Beyond that it is grass: closes, gardens and the fields. Mark the
  // trodden squares on a coarse grid, then blur it for a soft edge.
  const grain=6, west=-950, south=wharfEdge-12, wide=ceil(1670/grain), deep=ceil(780/grain)
  const trodden=new Uint8Array(wide*deep)
  const mark=(x,z,r)=>{
    const a=max(0,floor((x-r-south)/grain)), A=min(deep-1,floor((x+r-south)/grain))
    const b=max(0,floor((z-r-west)/grain)), B=min(wide-1,floor((z+r-west)/grain))
    for(let i=a;i<=A;i++)for(let j=b;j<=B;j++)trodden[i*wide+j]=1
  }
  for(const p of plots)mark(p.x,p.z,max(p.width,p.depth)/2+3)
  for(const r of roads)for(let i=1;i<r.points.length;i++){
    const [x,z]=r.points[i-1],[X,Z]=r.points[i]
    const n=ceil(hypot(X-x,Z-z)/grain)
    for(let j=0;j<=n;j++)mark(x+(X-x)*j/n,z+(Z-z)*j/n,r.width/2+2)
  }
  const bare=new T.Color(BARE), sward=new T.Color(0x7f8a3c), shade=new T.Color()
  // The share of trodden squares round each square, blurred twice, then
  // read between the squares' centres, so the worn ground fades into the
  // grass. Read square by square with a hard threshold, the edge of the
  // grass came out as a saw's teeth five metres long beside every field
  // road; blurred once, the six-metre squares read at the sheet's four-metre
  // rows left ripples that the shader turned into stripes along each road.
  const blur=(from)=>{
    const to=new Float32Array(wide*deep)
    for(let i=0;i<deep;i++)for(let j=0;j<wide;j++){
      let n=0,w=0
      for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
        const a=i+u,b=j+v
        if(a<0||a>=deep||b<0||b>=wide)continue
        const k=(u?1:2)*(v?1:2)
        n+=from[a*wide+b]*k
        w+=k
      }
      to[i*wide+j]=n/w
    }
    return to
  }
  const worn=blur(blur(trodden))
  const wornAt=(i,j)=>worn[min(deep-1,max(0,i))*wide+min(wide-1,max(0,j))]
  function cover(x,z){
    const fi=(x-south)/grain-.5, fj=(z-west)/grain-.5
    const i=floor(fi), j=floor(fj), u=fi-i, v=fj-j
    const n=(wornAt(i,j)*(1-u)+wornAt(i+1,j)*u)*(1-v)+(wornAt(i,j+1)*(1-u)+wornAt(i+1,j+1)*u)*v
    const k=min(1,max(0,(n-.08)/.55))
    return shade.copy(sward).lerp(bare,k*k*(3-2*k)).getHex()
  }
  // How far a point lies inside the ways, taken together: nought at their
  // edge and more towards the middle. Where two roads meet, the edge of one
  // is not an edge at all if it falls inside the other.
  function reaches(ways) {
    const cell=16, near=new Map()
    for(const r of ways){
      const half=r.width/2+.45
      for(let i=1;i<r.points.length;i++){
        const [x,z]=r.points[i-1],[X,Z]=r.points[i]
        for(let u=floor((min(x,X)-half)/cell);u<=floor((max(x,X)+half)/cell);u++)
          for(let v=floor((min(z,Z)-half)/cell);v<=floor((max(z,Z)+half)/cell);v++){
            const k=u*4096+v
            if(!near.has(k))near.set(k,[])
            near.get(k).push({r,half,x,z,X,Z})
          }
      }
    }
    // Give the reach, and the reach into any way but `own`.
    return (x,z,own)=>{
      let all=0, other=-9
      for(const s of near.get(floor(x/cell)*4096+floor(z/cell))||[]){
        const dx=s.X-s.x, dz=s.Z-s.z
        const t=min(1,max(0,((x-s.x)*dx+(z-s.z)*dz)/(dx*dx+dz*dz||1)))
        const in_=s.half-hypot(x-s.x-dx*t,z-s.z-dz*t)
        all=max(all,in_)
        if(s.r!==own)other=max(other,in_)
      }
      return [all,other]
    }
  }
  const pavings=roads.filter(paved), dirtways=roads.filter(r=>!paved(r))
  const inPaving=reaches(pavings), inWays=reaches(roads)
  // Two streets laid at one height flicker where they cross. The wider lies on top
  // and each that crosses it is a little lower.
  function layers(ways) {
    const level=new Map(), laid=[]
    const from=([x,z],[[a,b],[c,d]])=>{
      const t=min(1,max(0,((x-a)*(c-a)+(z-b)*(d-b))/(hypot(c-a,d-b)**2||1)))
      return hypot(x-a-t*(c-a),z-b-t*(d-b))
    }
    const turn=([a,b],[c,d],[x,z])=>(c-a)*(z-b)-(d-b)*(x-a)>0
    const crosses=([a,b],[c,d])=>turn(a,b,c)!==turn(a,b,d)&&turn(c,d,a)!==turn(c,d,b)
    for(const r of [...ways].sort((a,b)=>b.width-a.width)){
      const taken=new Set(), parts=r.points.slice(1).map((p,i)=>[r.points[i],p])
      for(const [s,q] of laid)for(const p of parts)
        if(crosses(p,q)||min(from(p[0],q),from(p[1],q),from(q[0],p),from(q[1],p))<(r.width+s.width)/2+1){taken.add(level.get(s));break}
      let k=0
      while(taken.has(k)&&k<7)k++
      level.set(r,k)
      for(const p of parts)laid.push([r,p])
    }
    return r=>-.0024*level.get(r)
  }
  function sheet(name,material,draw,scale=1/2.4) {
    const pos=[],uv=[],color=[],verge=[],indices=[],tint=new T.Color()
    // The verge of a road: how far a point lies from its middle, half its
    // width, how far in it lies from the edge of all the ways together, and
    // whether this road has the ground to itself, for its ruts and kennel.
    function vertex(x,z,y,hex,off=0,half=0,rim=0,alone=0) {
      pos.push(x,fall(x)+y,z)
      verge.push(off,half,rim,alone)
      uv.push(x*scale,z*scale)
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
          for(const v of [-.5,.5])vertex(x+dx*u-dz*v*width,z+dz*u+dx*v*width,y,colour,v*width,width/2,width/2-abs(v*width))
          if(j)indices.push(k-2,k-1,k,k,k-1,k+1)
        }
      }
    }
    function field(x,X,z,Z) {
      const columns=ceil((Z-z)/6), rows=ceil((X-x)/4)
      for(let i=0;i<=rows;i++)for(let j=0;j<=columns;j++){
        const a=x+i*(X-x)/rows,b=z+j*(Z-z)/columns
        const k=pos.length/3,u=k-columns-1
        vertex(a,b,-.072,cover(a,b))
        // The diagonals alternate, so a slanting edge does not step.
        if(i&&j)(i+j)&1?indices.push(u-1,u,k-1,k-1,u,k):indices.push(u-1,u,k,u-1,k,k-1)
      }
    }
    // A way has a rounded shoulder that goes down into the earth on either
    // side, a little under the house fronts, so that its edge is hidden.
    const shoulder=.55
    // `poor` goes with the last number of the verge, in eighths (craft.js).
    function way(r,y,colour,reach,poor) {
      const kept=poor===undefined?0:2+4*floor(8*poor)
      const half=r.width/2+.45, points=r.points
      const lay=(x,z,off,lift=0)=>{
        const [rim,other]=reach(x,z,r)
        const k=min(1,max(0,rim)/shoulder)
        vertex(x,z,y+lift-.15*(1-k)**2,colour,off,half,rim,kept+1-min(1,max(0,(other+.9)/.9)))
      }
      const across=[-half,shoulder-half,0,half-shoulder,half]
      for(let i=1;i<points.length;i++) {
        const [x,z]=points[i-1],[X,Z]=points[i]
        const length=hypot(X-x,Z-z)
        if(!length)continue
        const n=ceil(length/2.5),dx=(X-x)/length,dz=(Z-z)/length
        for(let j=0;j<=n;j++) {
          const u=j*length/n
          const k=pos.length/3
          for(const off of across)lay(x+dx*u-dz*off,z+dz*u+dx*off,off)
          if(j)for(let m=0;m<4;m++)indices.push(k-5+m,k-4+m,k+m,k+m,k-4+m,k+m+1)
        }
      }
      // A round patch, a hair lower, closes the notch on the outside of a
      // bend and rounds off an end.
      for(const [x,z] of points){
        const k=pos.length/3
        lay(x,z,0,-.0012)
        for(const out of [half-shoulder,half])for(let i=0;i<12;i++)
          lay(x+Math.cos(i*Math.PI/6)*out,z+Math.sin(i*Math.PI/6)*out,out,-.0012)
        for(let i=0;i<12;i++){
          const a=k+1+i,b=k+1+(i+1)%12
          indices.push(k,b,a,a,b,a+12,a+12,b,b+12)
        }
      }
    }
    draw(strip,field,way)
    const geo=new T.BufferGeometry()
    for(const [attr,array,n] of [['position',pos,3],['uv',uv,2],['color',color,3],['verge',verge,4]])
      geo.setAttribute(attr,new T.Float32BufferAttribute(array,n))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    const mesh=new T.Mesh(geo,material)
    mesh.receiveShadow=true
    mesh.name=name
    group.add(mesh)
  }
  sheet('Earth beyond the precincts',paint.ground,(strip,field,way)=>{
    field(wharfEdge,432,-842,-207)
    field(wharfEdge,432,207,622)
    field(41,432,-207,207)
    strip([[188,-319],[263,-319]],29,.02,0x85735b)
    const under=layers(dirtways)
    for(const r of dirtways)way(r,.034+under(r),r.name==='West Smithfield'?0x85735b:r.width>3.2?0x8f7d64:0x9a876c,inWays)
  })
  sheet('Fleet and Tower ditch',channelSurface,strip=>{
    for(const {points,width} of channels)strip(points,width,.008,0xffffff)
  })
  sheet('Public ways',paint.cobble,(strip,field,way)=>{
    const under=layers(pavings)
    for(const r of pavings)way(r,.0486+under(r),0xe2d4c2,inPaving,neglect(r))
  },1/1.75)
  // The colour of the field sheet at a point, for the sward (sward.js).
  return cover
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
// Whether a point lies within the wall, by the wall's own line closed
// along the river. The suburbs and the Borough build lower and poorer.
const ring=circuit.flat()
function walled(x,z) {
  if(x< -259)return false
  // The ring's two ends stand back from the bank, at Blackfriars and the
  // Tower. Thames Street and the wharves between them are within the wall.
  if(x< -180 && z> -311 && z<331)return true
  let inside=false
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [a,b]=ring[i],[c,d]=ring[j]
    if((b>z)!==(d>z) && x<(c-a)*(z-b)/(d-b)+a)inside=!inside
  }
  return inside
}
// `site`, if given, is the place that built the heart of the City by hand:
// its list of solid blocks, its seed and its ground sheet's surface(x, z).
// `site.register` is the place's register of doors (places/entries.js).
// The survey holds no plots there, so without it the layers leave that
// ground alone (heart.js).
export function buildQuarter(root,id,site=null) {
  return finishBuild(prepareQuarter(root,id,site))
}

// The same, a part at a time.
export function* prepareQuarter(root,id,site=null) {
  const bank=id==='bank', plan=quarter(id)
  const core=site&&!bank?heart({plan,blocks:site.blocks,seed:site.seed,surface:site.surface,doors:site.doors,springs:site.springs}):null
  const height=bank?()=>frame.y:fall
  const district=new T.Group()
  let fences=[]
  let cover=null
  district.name=bank?'Borough and liberties':'City and suburbs'
  if(bank) {
    district.rotation.y=Math.PI/2
    district.position.set(-frame.z,-frame.y,frame.x)
  } else {
    cover=surfaces(district,plan.roads,plan.plots)
    yield
    masonry(district,plan)
    yield
    fences=smithfield(district,fall,channelSurface)
    yield
  }
  // The wall's batch runs the whole circuit.
  tiled(district)
  yield
  // The long streets use the same houses, near and far, as Cheapside
  // (places/fronts.js). A lot here is centred on its footprint; the
  // builder's origin is the middle of the street wall.
  const houses=frontages(district,'city',172)
  // From the water a whole bank is in view at once.
  const riverside={range:262,from:()=>262}
  const smoking=[]
  // What stands in the street (dressing.js) is made a 40 m cell at a
  // time as Will comes near, and dropped behind him.
  const cells=new Map(), dressed=new Set()
  const claims=sites(bank)
  let laid=0
  for(const lot of plan.plots) {
    if(++laid%60===0)yield
    const s=Math.sin(lot.angle), c=Math.cos(lot.angle)
    const x=lot.x+s*lot.depth/2, z=lot.z+c*lot.depth/2
    let y=height(x)
    const water=bank ? lot.x>frame.x-34 : lot.x< -226
    const model={
      seed:lot.seed,width:lot.width,depth:lot.depth,levels:lot.back?lot.levels:Math.max(2,lot.levels),
      district:bank?'bank':walled(lot.x,lot.z)&&!lot.back?'city':'edge',waterside:water,
    }
    // A back range faces its yard and keeps no shop.
    if(lot.back)model.shopFront=false
    else {
      const claimed=claims.get(lot.seed), poor=bank||lot.way<4.7||!within([lot.x,lot.z])
      lot.calling={...calling({lot,model,bank,poor,site:!!claimed}),poor}
      model.trade=lot.calling.trade
      model.name=lot.calling.name
      model.closed=lot.calling.shut
      // A house shut up for the plague keeps its painted door and padlock,
      // and so does one behind a conduit or the stocks.
      if(site?.register && !lot.calling.shut && (!claimed||claimed.kind==='sheriff')){
        const entry={...frontage(model),shutter:true,name:lot.calling.name}
        // The floor is level. It lies at the sill, or higher where the
        // hill climbs behind the front, with a step or two at the door.
        const sill=height(x+c*entry.doorX+s*.3)
        const floor=max(sill,...corners(lot).map(([u])=>height(u)-.06))
        entry.rise=floor-sill
        if(entry.rise<.47){
          y=floor
          model.entry=entry
          const [X,Z]=bank?toLocal(x,z):[x,z]
          site.register({...entry,x:X,z:Z,a:lot.angle+(bank?Math.PI/2:0),y:bank?0:y,
            width:lot.width,depth:lot.depth,district:model.district,seed:lot.seed,
            trade:lot.calling.trade,name:lot.calling.name,keeper:lot.calling.keeper,plot:lot})
        }
      }
      const i=floor(lot.x/size), j=floor(lot.z/size), k=i*1024+j
      if(!cells.has(k))cells.set(k,{x:(i+.5)*size,z:(j+.5)*size,lots:[]})
      cells.get(k).lots.push({...lot,y,model})
    }
    // Two hearths in five are alight on an October day. Wood and
    // charcoal in the better houses, sea-coal in the poorer.
    if(lot.seed%5<2){
      const stack=design(model).chimney
      if(stack)smoking.push([x+c*stack[0]+s*stack[2],y+stack[1],z-s*stack[0]+c*stack[2]])
    }
    // A flank is open where nothing stands within a pace of it, at a
    // street corner or beside a yard. Open flanks get windows and framing.
    const clear=side=>[lot.b-1.5,0].every(v=>{
      const u=side*(lot.a+.75)
      return !plan.obstruction(lot.x+c*u+s*v,lot.z-s*u+c*v,0)
    })
    houses.plot({
      x,y,z,a:lot.angle,
      footing:max(.25,y-min(...corners(lot).map(([u])=>height(u)))+.25),
      design:{...model,open:[clear(-1),clear(1)]},
    },false,water?riverside:null)
  }
  yield
  chimneySmoke(district,smoking)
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
      course.box(0,-base/2-.006,0,p.width*.973,base,p.depth*.973,0xab987a,null,'stone')
      course.complete()
    }
    district.add(b)
    s.node=b
  }

  const garden=bank?null:plant(district)
  yield
  // People, animals, loose things and special grounds (layers.js).
  // Houses, monuments and fences, and what the layers have built to stay:
  // garden walls, stalls, churchyard walls. Not what moves.
  let lively=null
  const fenced=(x,z,r)=>fences.some(([a,b,c,d])=>x>a-r&&x<b+r&&z>c-r&&z<d+r)
  const solid=(x,z,r=.28)=>!!plan.obstruction(x,z,r) || fenced(x,z,r) || !!lively?.fixed(x,z,r)
  yield
  // The ground built by hand, as what stands in the street needs to know it.
  // The City's is its heart. Bankside gives its own.
  const hand=core?byHand({
    blocks:()=>site.blocks,holds:inHeart,doors:()=>core.doors,indoors:core.indoors,
    walk:(x,z)=>!!core.street(x,z,0),footing:core.footing,lots:core.lots,
    solid:(x,z,r)=>inHeart(x,z)&&!!core.obstruction(x,z,r),
    springs:core.springs,add:list=>site.blocks.push(...list),
    x0:-236,X0:35,z0:-254,Z0:151,seed:1593,district:'city',rural:0,
  }):site?.hand??null
  const way=r=>bank||paved(r), spots=[]
  const streets=streetGround({plan,bank,cells,size,paved:way,solid,hand})
  const furniture=furnitureOf(groundOf({
    id,streets,hand,height,
    survey:{
      plan,cells,bank,spots,paved:way,
      // All that is built to stay, but for the furniture itself.
      solid:(x,z,r=.28)=>!!plan.obstruction(x,z,r)||fenced(x,z,r)||!!lively?.fixed(x,z,r,'clutter'),
      // Refuse went to the river and to the town ditch.
      tip:(x,z)=>!bank&&(x< -215||(nearWall(x,z)<30&&!within([x,z]))),
    },
  }))
  lively=yield* layers({
    id,bank,district,plan,cells,size,height,solid,spots,furniture,streets,hand,
    // The villages beyond, whose things the same town moves.
    wild:wild(),
    // Where dressing.js draws the furniture along with the street's own.
    drawn:(i,j)=>cells.has(i*1024+j),
    heart:core,
    // The field sheet's colour, and the turf the yards lay (sward.js).
    cover,
    covered:site?.covered,
    lawns:{at:null,stamp:0},
    walled:bank?()=>false:walled,
    paved:way,
    // Both towns keep their people in the same numbers as the survey, so
    // these change nothing. They stay for the layers that call them.
    toPlace:(x,z)=>[x,z],
    fromPlace:(x,z)=>[x,z],
    turn:0,
    lift:0,
  })
  let lastX=Infinity,lastZ=Infinity,lastAerial=false
  function update(p,instant=false) {
    if(!district.parent)root.add(district)
    const x=bank?frame.x-p.z:p.x, z=bank?frame.z+p.x:p.z
    const aerial=vantage.flight&&!instant
    if(!aerial)lively.update({x,z},instant)
    garden?.update(x,z,instant)
    if(!instant&&aerial===lastAerial&&abs(lastX-x)+abs(lastZ-z)<2){
      houses.update({x,z})
      if(!aerial)furnish(x,z)
      return
    }
    lastX=x
    lastZ=z
    lastAerial=aerial
    const pad=aerial?85:0
    for(const s of sights){
      const distance=hypot(s.p.x-x,s.p.z-z)
      const range=(s.p.kind==='tower'?305:174)+pad
      if(!s.node && distance<range)show(s)
      if(s.node)s.node.visible=distance<range+10
    }
    houses.update({x,z},instant)
    if(!aerial)furnish(x,z,instant)
  }
  // What arriving at a point builds at once, in parts.
  function* arrive(p) {
    if(!district.parent)root.add(district)
    const x=bank?frame.x-p.z:p.x, z=bank?frame.z+p.x:p.z
    yield* lively.arrive({x,z})
    garden?.update(x,z,true)
    yield
    for(const s of sights)if(!s.node && hypot(s.p.x-x,s.p.z-z)<(s.p.kind==='tower'?305:174)){show(s);yield}
    yield* houses.arrive({x,z,yaw:bank?undefined:p.yaw})
    while(furnish(x,z,false))yield
  }
  // One cell is built per call unless everything is wanted at once.
  function furnish(x,z,instant) {
    for(const c of dressed)if(hypot(c.x-x,c.z-z)>96){
      retire(c.node)
      c.node=null
      dressed.delete(c)
    }
    const i=floor(x/size), j=floor(z/size)
    for(let u=-2;u<=2;u++)for(let v=-2;v<=2;v++){
      const c=cells.get((i+u)*1024+j+v)
      if(!c || dressed.has(c) || hypot(c.x-x,c.z-z)>74)continue
      // The furniture is worked out first, on a frame of its own.
      if(!instant&&!furniture.has(i+u,j+v))continue
      const furnish=b=>{
        stand(b,furniture.ground,furniture.square(i+u,j+v))
        thrift(b)
      }
      c.node=dressing({x:c.x,z:c.z,size,lots:c.lots,roads:plan.roads,height,bank,unpaved:r=>!bank&&!paved(r),furnish})
      if(c.node)district.add(c.node)
      dressed.add(c)
      if(!instant)return true
    }
  }
  const made={
    update,
    arrive,
    attach:host=>lively.attach(host),
    // The place's rule for where a body may stand, for the heart (heart.js).
    ways(rule,indoors){
      core?.ways(rule,indoors)
      lively.settle()
    },
    // The heart as the layers see it, for tests.
    heart:core,
    furniture,
    detach:()=>lively.detach(),
    things:out=>lively.things(out),
    dispose(){
      houses.sleep()
      for(const c of dressed){retire(c.node);c.node=null}
      dressed.clear()
      for(const s of sights)if(s.node){retire(s.node);s.node=null}
      garden?.dispose()
      lively.dispose()
      district.removeFromParent()
      if(!bank)retire(district)
      lastX=Infinity
    },
    blocked(x,z,r=.28){
      const [u,v]=bank?toWorld(x,z):[x,z]
      return !!plan.stands(u,v,r) || fenced(u,v,r) || !!lively.fixed(u,v,r) || lively.blocked(u,v,r)
    },
    // What stands on the ground beyond the plan's own houses: fences and
    // whatever the layers have put up. In the quarter's own axes.
    fenced:(x,z,r=.28)=>fenced(x,z,r) || lively.blocked(x,z,r),
    screens:(x,y,z)=>lively.screens(x,y,z),
    // Whether a camera in the place's own numbers would stand in a wall.
    hides(x,y,z){
      const [u,v]=bank?toWorld(x,z):[x,z]
      return !!plan.hides(u,y,v,.21) || fenced(u,v,.21) || !!lively.fixed(u,v,.21) || lively.blocked(u,v,.21)
    },
    layer:name=>lively.named(name),
    name:(x,z)=>bank?plan.street(...toWorld(x,z)):plan.street(x,z),
    open(x,z,r=.28) {
      if(bank)return x>=-85 && x<=435 && z>=0 && z<=324
      if(x<wharfEdge || x>430 || z< -840 || z>620)return false
      if(plan.street(x,z,0))return true
      if(x>40&&z>=122&&z<=248&&x<125)return false
      if(x>=125&&z>=119&&z<=194)return false
      return x>=35 || z<=-254 || z>=151 || (x< -110 && z>26)
    },
  }
  quarters.set(id,made)
  return made
}
