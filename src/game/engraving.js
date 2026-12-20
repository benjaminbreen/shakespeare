import { greenery } from '../london/green.js'
import { quarter, corners } from '../london/plots.js'
import { channels } from '../london/plan.js'
import { project, trace, direction, extent, spacing } from '../world/geography.js'
import { shelves, wharves } from '../world/strand.js'
import { surroundings, arms, minster } from './margins.js'
// A north-up engraving. Geometry stays in atlas metres and text, pen
// widths and hit areas in CSS pixels. Redraw only on a change of view.
import { surfaces, gardens, cellar, pond, arenas, precincts } from '../world/survey.js'
import { roads } from '../world/routes.js'
import { stops, crossing, cathedralPlan } from '../world/sites.js'
import { frame, midstream } from '../world/thames.js'
import { wharfEdge } from '../south/plan.js'
import { spans, bay, bridgeZ, landings, shopRows } from '../bridge/plan.js'

const ink = '#493423', ochre = '#945228', vermilion = '#992e23', blue = '#195559', paper = '#eedab0'
const marks = {
  church:'M-9 6V-1L-4-4V-9H-2V-7H0V-9H2V-4L9 0V6ZM-9 0H9M-4-4V6M2-4V6M-2 6V2H0V6M5 2V4M-7 2V4',
  palace:'M-9 7V-5H-7V-3H-5V-5H-3V-1H3V-5H5V-3H7V-5H9V7ZM-3 0V6M3 0V6M-1 7V3Q0 0 1 3V7M-6 1V3M6 1V3',
  theatre:'M-9-4L-3-7H3L9-4V4L3 7H-3L-9 4ZM-9-4L-3-1H3L9-4M-3-1V7M3-1V7M-6 0V3M6 0V3M-1 6V3H1V6',
  water:'M-10 2H10L6 6H-5ZM0-8V2M-2-6L-8 0H-2ZM2-6L7 0H2ZM-9 9Q-6 7-3 9Q0 7 3 9Q6 7 9 9',
  bridge:'M-10-3H10M-10 4Q-5-5 0 4Q5-5 10 4M-8-3V-7H-5V-3M5-3V-7H8V-3M-9 7Q-6 5-3 7Q0 5 3 7Q6 5 9 7',
  market:'M-9-1L-6-6H6L9-1ZM-8 0Q-6 3-4 0Q-2 3 0 0Q2 3 4 0Q6 3 8 0M-6 1V7H6V1M-6 4H6M-3-6L-4-1M3-6L4-1',
  inn:'M-8 8V-7H7M-5-7L-8-4M-1-7V-4M5-7V-4M-4-4H8V5H-4ZM0-1H4V2H0Z',
  cross:'M0-9V5M-5-5H5M-3 5H3M-6 8H6',
  street:'M0-8L6 0L0 8L-6 0ZM0-2L2 0L0 2L-2 0Z',
  stable:'M-9 0L0-7L9 0M-7-1V7H7V-1M-4 7V1H4V7M-4 1L4 7M4 1L-4 7',
}
marks.hall = marks.castle = marks.gate = marks.palace
const seals = Object.fromEntries(Object.entries(marks).map(([k,d])=>[k,new Path2D(d)]))
const will = new Path2D('M0-14L9 10L0 5L-9 10Z')
const ship = new Path2D('M-24 4L-12 6H17L28 1L20 11H-15ZM-21 2L-17-1H-11L-9 5M0 6V-21L9-19L0-17M-14-11H15M-11-11Q-7-6-12 2Q1 0 14 2Q9-3 12-11ZM18 6V-12L26-1H18M-19 14H21M-9 17H14M-28 12H-21M25 10H32')
const tree = new Path2D('M0 5V0M-2 6L2 5M0 2C-6 2-5-3-3-4C-1-10 3-7 3-4C7-1 4 3 0 2ZM-3-2L-2 0M-1-3L0 0')
const priority = ['city.tower','city.sermon','city.smithfield','city.temple','city.guildhall','city.aldgate','city.holborn','city.exchange','city.billingsgate','city.start','bank.bridgeFoot','helen.start','bank.roseYard','bank.lane','city.wharf','bank.palace','city.cornhill','city.queenhithe']
const ordered = [...stops].sort((a,b)=> (priority.indexOf(a.uid)+1||99)-(priority.indexOf(b.uid)+1||99))
const districtNames = [
  ['S O U T H W A R K',-482,-91], ['T H E   C I T Y',-63,13],
  ['M O O R F I E L D S',251,89], ['C L E R K E N W E L L',379,-412], ['B E R M O N D S E Y',-620,192],
  ['T H E   P O O L',-303,303], ['T H E   T E M P L E',-174,-558], ['B L A C K F R I A R S',-142,-291],
]
const rnd = x => Math.abs(Math.sin(x * 124.563) * 1373.34) % 1

export function engrave(canvas, view, chart) {
  const {w,h,n,e,s} = view, g=canvas.getContext('2d')
  const dpr = Math.min(2, devicePixelRatio || 1)
  const W = Math.round(w*dpr), H = Math.round(h*dpr)
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width=W
    canvas.height=H
  }
  const screen = ([N,E])=>[w/2+(E-e)*s,h/2+(n-N)*s]
  const at = p=>screen(project(...p))
  const visible = (x,y,pad=50)=>x>=-pad&&x<=w+pad&&y>=-pad&&y<=h+pad
  const outline = ([a,b,c,d])=>[[a,c],[b,c],[b,d],[a,d],[a,c]]
  function polygon(points,color,edge,width=.85) {
    g.beginPath()
    for(const [x,y] of points)g.lineTo(x,y)
    g.closePath()
    g.fillStyle=color
    g.fill()
    if(edge) { g.strokeStyle=edge; g.lineWidth=width; g.stroke() }
  }
  const box = (r,c,edge)=>polygon(trace(outline(r)).map(at),c,edge)
  const line = (points,color,width=1,dash=[])=>{
    g.beginPath()
    for (const [x,y] of points) g.lineTo(x,y)
    g.strokeStyle=color
    g.lineWidth=width
    g.setLineDash(dash)
    g.stroke()
    g.setLineDash([])
  }
  const seal = (shape,x,y,k,color,fill,width=1.3)=>{
    g.save()
    g.translate(x,y)
    g.scale(k,Math.abs(k))
    if (fill) { g.fillStyle=fill; g.fill(shape) }
    g.strokeStyle=color
    g.lineWidth=width
    g.stroke(shape)
    g.restore()
  }
  const dot = (x,y,r,color,edge,weight=1)=>{
    g.beginPath()
    g.arc(x,y,r,0,2*Math.PI)
    g.fillStyle=color
    g.fill()
    if (edge) { g.strokeStyle=edge; g.lineWidth=weight; g.stroke() }
  }
  g.setTransform(dpr,0,0,dpr,0,0)
  g.clearRect(0,0,w,h)
  g.lineCap=g.lineJoin='round'
  surroundings({g,w,h,s,at,visible,seal,line,tree,polygon})
  // The outer Southwark bounds include open fields and orchards.
  // Preserve the etched ground there instead of printing a rectangular lot.
  const borough=precincts.find(q=>q.id==='bank').bounds
  g.globalCompositeOperation='destination-out'
  for(const r of surfaces)if(r!==borough)box(r,'#000')
  g.globalCompositeOperation='source-over'
  for(const r of surfaces)if(r!==borough)box(r,'#fff1ca60')
  // Both banks and the ten arches follow the same sections as the game.
  // Continue the last tangent into the margin on wide screens. The
  // displacement texture ends well beyond the last navigable pier.
  function reach([north,east]) {
    const extra=Math.abs(east)-extent
    if(extra<=0)return at([north,east])
    const sign=Math.sign(east)
    const [a,b]=project(north,sign*extent)
    const [c]=project(north,sign*(extent-spacing))
    return screen([a+extra*(a-c)/spacing,b+sign*extra])
  }
  const bank=n=>trace([[n,-1800],[n,1800]],8).map(reach)
  const upper=bank(wharfEdge),lower=bank(frame.x)
  polygon([...upper,...lower.slice().reverse()],'#96b6ac')
  for(const path of [upper,lower])line(path,'#395952',1.8)
  for(let i=0;i<32;i++){
    const N=frame.x+(wharfEdge-frame.x)*(i+.5)/32
    for(let j=-31;j<=31;j++){
      const E=j*35+rnd(i+j)*11
      const [x,y]=reach([N,E])
      if(!visible(x,y,40*s))continue
      const r=18+15*rnd(j*11+i)
      line([[x,y],reach([N+.58,E+r*.4]),reach([N-.45,E+r*.65]),reach([N,E+r])],'#28545177',.7)
    }
  }
  for(const [N,E,k] of [[-296,-225,1],[-328,89,-.63],[-302,214,1],[-335,-61,.64],[-280,-101,-.8],[-304,-621,-.75],[-315,315,.95]]) {
    seal(ship,...at([N,E]),Math.min(1.7,.86*s)*k,'#274b49','#edd8aa',1.12)
  }
  for(const [i,points] of shelves.entries())
    polygon(points.map(at),i<wharves.length?'#a58157':'#8e9569',ink,.65)
  for(const {z} of [...landings,{z:-194}])box([wharfEdge-6.4,wharfEdge,z-1.65,z+1.65],paper,ink)
  for(const u of [0,29])box([frame.x,frame.x+8,frame.z+u-1.53,frame.z+u+1.53],paper,ink)
  for(let i=1;i<spans;i++){
    const u=frame.x+i*bay
    polygon([[u,bridgeZ-8],[u+1.7,bridgeZ],[u,bridgeZ+8],[u-1.7,bridgeZ]].map(at),'#886447',ink)
  }
  box([frame.x,wharfEdge,bridgeZ-3.4,bridgeZ+3.4],paper,ink)
  for(const [a,b,count] of shopRows)for(let i=0;i<count;i++)for(const d of [-6,3.3]){
    const u=frame.x+bay*(a+(b-a)*i/count)
    box([u,u+bay*(b-a)/count,bridgeZ+d,bridgeZ+d+2.7],'#985333',ink)
  }
  const [px,py]=at(pond)
  g.beginPath(); g.ellipse(px,py,6.3*s,6.8*s,0,0,Math.PI*2)
  g.fillStyle='#548785bb'; g.fill()
  for(const r of gardens){
    box(r,'#6c844347','#4a572577')
    const [a,b,c,d]=r
    for(let i=a+3;i<b;i+=6.5) for(let j=c+3;j<d;j+=6.6)
      seal(tree,...at([i,j]),s*.52,'#42441e','#a7a568',.82)
  }
  const green=greenery()
  for(const p of green.beds){
    if(!visible(...at([p.x,p.z]),s*6))continue
    box([p.x-p.width/2,p.x+p.width/2,p.z-p.depth/2,p.z+p.depth/2],'#86884980')
  }
  for(const p of green.trees){
    const [x,y]=at([p.x,p.z])
    if(visible(x,y,s*7))seal(tree,x,y,s*p.height*.078,'#5e5b30','#acac6f',.85)
  }
  for(const {points,width} of channels){
    const channel=trace(points).map(at)
    line(channel,'#594737',Math.max(2,(width+1)*s))
    line(channel,'#8eafa2',Math.max(1,(width-.5)*s))
  }
  for(const wall of quarter('city').walls)polygon(corners(wall).map(at),'#8a755e','#453629',.6)
  const paths = roads.map(r=>({...r,path:r.points.map(at),course:trace(r.points).map(at)}))
  for(const [offset,color] of [[1.55,'#866847bb'],[0,'#ffedc4']])
    for(const {course,name,width} of paths)
      line(course,color,offset+Math.max(1.4,s*(width?Math.min(6,width*.78):/Cheapside|Bishopsgate|Cornhill/.test(name)?5:2.65)))
  for(const r of chart.walls)box(r,'#61432e9c')
  const roofs=['#c38458','#ae6843','#d89c64','#b4794b','#a1684b','#c29b74']
  for(const {box:r,door,rear,lead,plot} of chart.houses){
    if(lead)continue
    const [a,b,c,d]=r, len=d-c, depth=b-a
    const [x,y]=at([b,c]), [X,Y]=at([b,d]), [u,v]=at([a,c])
    if(!visible(x,y,Math.max(len,depth)*s*1.8))continue
    const tone=rnd(a+c)
    const color=door||plot?roofs[Math.floor(tone*roofs.length)]:'#c19a67'
    const vertical=depth>len
    const t=Math.min(len,depth)*.28
    const ridge=vertical?[[b-t,c+len/2],[a+t,c+len/2]]:[[a+depth/2,c+t],[a+depth/2,d-t]]
    const top=at(ridge[0]), bottom=at(ridge[1])
    const path=trace(outline(r)).map(at)
    polygon(path,color,ink,Math.min(1,s*.72))
    polygon(trace([...ridge,[a,d],vertical?[b,d]:[a,c],ridge[0]]).map(at),'#5733225c')
    if(t*s>.84){
      line(trace([[b,c],...ridge,[a,d]]).map(at),ink,.73)
      line([[X,Y],vertical?top:bottom],ink,.5)
      line([[u,v],vertical?bottom:top],ink,.5)
      if(s>1.25){
        g.beginPath()
        for(let j=t;j<(vertical?depth:len)-t;j+=3/s){
          g.moveTo(...at(vertical?[b-j,c]:[b,c+j]))
          g.lineTo(...at(vertical?[b-j,c+len*.47]:[b-depth*.47,c+j]))
        }
        g.strokeStyle='#533122ae';g.lineWidth=.58;g.stroke()
      }
    }
    if(s>4 && door) {
      dot(...at(door),2.5,blue,paper)
      if (rear) dot(...at(rear),2.5,ochre,paper)
    }
  }
  // Draw roof ridges in the actual direction of each frontage. Lit and
  // dark pitches remain legible even when a whole ward is on screen.
  for(const id of ['city','bank']){
    const {plots,buildings}=quarter(id)
    for(const p of plots){
      if(!visible(...at([p.x,p.z]),10*s))continue
      const [a,b,c,d]=corners(p).map(at)
      const mid=(u,v)=>[(u[0]+v[0])/2,(u[1]+v[1])/2]
      const u=mid(a,b),v=mid(c,d)
      polygon([a,b,c,d],roofs[p.seed%roofs.length],ink,Math.min(.74,s*.69))
      polygon([u,b,c,v],'#42231673')
      if(s>1.7)line([u,v],'#6a3e25',.65)
    }
    for(const p of buildings) {
      const {x,z,c,s:sin,a,b,kind}=p
      const point=(u,v)=>at([x+c*u+sin*v,z-sin*u+c*v])
      const block=(u,v,w,d,colour='#94765b')=>{
        polygon([[u-w,v-d],[u+w,v-d],[u+w,v+d],[u-w,v+d]].map(k=>point(...k)),colour,ink,.85)
      }
      if(kind.endsWith('gate')){
        for(const side of [-1,1])block(a*.8*side,0,a*.24,b,'#917657')
        line([point(-a,0),point(a,0)],ink,.8)
        continue
      }
      block(0,0,a,b,kind==='hall'||kind==='inn'?'#ac633f':'#aa9171')
      if(kind==='tower'||kind==='exchange'){
        block(0,0,a*.77,b*.72,'#f4dda9')
        for(const u of [-1,1])for(const v of [-1,1])
          block(a*u*.9,b*v*.9,a*.113,b*.128,'#796450')
        if(kind==='tower'){
          block(0,-4,9,7,'#ded0ae')
          for(const u of [-9,9])for(const v of [-11,3])block(u,v,2.1,2.1,'#8e775e')
        }
      }else{
        block(0,0,a*.7,b*.94,'#929187')
        line([point(0,-b),point(0,b)],ink,.77)
        if(['church','spire','temple'].includes(kind))block(0,b*.66,a*.48,a*.48,'#725d50')
      }
    }
  }
  minster({s,at,line,polygon,plan:cathedralPlan,centre:crossing})
  for(const {outer,inner} of arenas){
    polygon(outer.map(at),'#ae6943',ink)
    polygon(inner.map(at),paper,ink)
    for(let i=0;i<outer.length;i++)line([at(outer[i]),at(inner[i])],ink,.65)
  }
  if(s>2.3)line(cellar.map(at),ink,2,[3,3])
  if(chart.street)for(const r of paths){
    if(r.name===chart.street.name && r.district===chart.street.district)line(r.course,vermilion,3.2)
  }
  const trip=chart.trip
  if(trip?.points?.length>1){
    const q=trace(trip.points).map(at)
    line(q,'#fff4cd',6)
    line(q,vermilion,3.6)
    if(trip.boatAt) line(trace(trip.points.slice(trip.boatAt-1,trip.boatAt+1)).map(at),blue,4.4,[6,4])
  }

  // Leave labels clear of the compass, zoom buttons and view selector.
  const controls=[[w-98,36,94,33],[w-40,h-95,36,93],[49,49,49,53]]
  const occupied=[...controls], hits=[]
  function fits(x,y,b,d){
    if (x-b<9||x+b>w-9||y-d<8||y+d>h-8) return false
    if (occupied.some(([X,Y,B,D])=>Math.abs(x-X)<b+B && Math.abs(y-Y)<d+D)) return false
    occupied.push([x,y,b,d])
    return true
  }
  g.textAlign='center'
  g.textBaseline='middle'
  function script(txt,x,y,font,color,edge=paper,angle=0){
    g.save();g.translate(x,y);g.rotate(angle)
    g.font=font;g.lineWidth=4;g.strokeStyle=edge;g.strokeText(txt,0,0)
    g.fillStyle=color;g.fillText(txt,0,0)
    g.restore()
  }
  const [lo,hi,left,right]=precincts.find(p=>p.id==='windsor').bounds
  const [ix,iy]=at([(lo+hi)/2,(left+right)/2])
  const bw=Math.max(75,58*s), bh=Math.max(56,38*s)
  if (iy>0) {
    g.strokeStyle=ochre;g.setLineDash([3,4]);g.strokeRect(ix-bw,iy-bh,bw*2,bh*2);g.setLineDash([])
    if(fits(ix,iy+bh,50,11))script('4 h by road',ix,iy+bh,'italic 17px Quill',ochre)
  }
  if(w>685 && h>510 && s<.87) {
    const [x,y]=at([-504,-605])
    if(x>105 && x<w-105 && y>90 && y<h-108)arms(g,x,y,.83)
  }
  const [wx,wy]=at(chart.me)
  occupied.push([wx,wy,12,12])
  for(const note of chart.notes) {
    const [x,y]=at(note.point)
    if(!visible(x,y))continue
    dot(x,y,4,blue,paper)
    const txt=note.text.length>27?note.text.slice(0,26)+'…':note.text
    g.font='italic 20px Quill'
    const b=g.measureText(txt).width/2
    if(fits(x,y-14,b+2,11)){
      script(txt,x,y-14,g.font,blue,paper,-.05)
      hits.push({x,y:y-14,b,d:12,note})
    }
    hits.push({x,y,b:10,d:10,note})
  }
  const pins=[]
  for(const q of chart.stop ? [chart.stop,...ordered.filter(o=>o!==chart.stop)] : ordered){
    const [x,y]=at(q.point)
    const focus=chart.stop===q
    const size=focus ? 14 : s>1.7?11:s<.82?7:9
    if(!visible(x,y,-size-9))continue
    if(!focus && controls.some(([X,Y,B,D])=>Math.abs(x-X)<B+size && Math.abs(y-Y)<D+size))continue
    if(!focus && pins.some(p=>Math.hypot(p.x-x,p.y-y)<size*2.22))continue
    const color=focus?vermilion:chart.seen.has(q.uid)?blue:ink
    pins.push({q,x,y,size,color,focus})
    hits.push({x,y,b:size+4,d:size+4,q})
    occupied.push([x,y,size+2,size+2])
  }
  for(const {q,x,y,size,color,focus} of pins){
    dot(x,y,size+2,paper,color,1)
    const fill=focus||chart.seen.has(q.uid)
    dot(x,y,size,fill?color:'#f7e7be',color)
    seal(seals[q.kind],x,y,size/13,fill?paper:ink,null,1.55)
    const font=(focus?'bold 18':s<.95?'14':'16')+'px Fell'
    g.font=font
    const b=g.measureText(q.name).width/2
    for(const [dx,dy] of [[0,-size-13],[0,size+14],[size+7+b,0],[-size-7-b,0]]){
      if(!fits(x+dx,y+dy,b+3,10))continue
      script(q.name,x+dx,y+dy,font,color,'#f5e2baff')
      hits.push({x:x+dx,y:y+dy,b:b+3,d:10,q})
      break
    }
  }
  for(const [name,N,E] of districtNames){
    const [x,y]=at([N,E])
    g.font='16px Fell'
    if(s<3 && fits(x,y,g.measureText(name).width/2,10))script(name,x,y,g.font,'#784633')
  }
  for(const east of [-410,-142,110,-655]){
    const [tx,ty]=at([midstream,east])
    if(!fits(tx,ty,77,12))continue
    const [x,y]=at([midstream,east+12])
    script('T H E   T H A M E S',tx,ty,'italic 18px Quill',blue,'#a6c0ad',Math.atan2(y-ty,x-tx))
    break
  }
  // Fit a street's name along its longest clear stretch.
  const written=new Set(pins.map(p=>p.q.name))
  if(s>.86) for(const {name,path} of paths){
    if(written.has(name))continue
    const font='italic '+Math.min(18,13+s)+'px Quill'
    g.font=font
    const b=g.measureText(name).width/2
    const spans=[]
    for(let i=0;i<path.length-1;i++){
      for(let j=i+1;j<path.length;j++) {
        const [x,y]=path[i], [X,Y]=path[j]
        const d=Math.hypot(X-x,Y-y)
        if(path.slice(i+1,j).some(([u,v])=>Math.abs((X-x)*(v-y)-(Y-y)*(u-x))>5*d))break
        if(d>=2*b+12)spans.push({x,y,X,Y,d})
      }
    }
    for(const {x,y,X,Y} of spans.sort((a,b)=>b.d-a.d)){
      let a=Math.atan2(Y-y,X-x)
      if (Math.abs(a)>1.58) a+=Math.PI
      const c=Math.abs(Math.cos(a)),d=Math.abs(Math.sin(a))
      const u=(x+X)/2,v=(y+Y)/2
      if(!fits(u,v,c*b+d*9+3,d*b+c*9+3))continue
      script(name,u,v,font,ink,'#f8e6bd',a)
      written.add(name)
      break
    }
  }
  for(const p of chart.fires) {
    const [x,y]=at(p)
    dot(x,y,9,vermilion,paper)
    script('Fire',x,y-20,'16px Fell',vermilion)
  }
  if(chart.quest){
    const [x,y]=at(chart.quest)
    script('✦',x,y,'28px Fell',ochre)
  }
  if(chart.pin)dot(...at(chart.pin),5,vermilion,paper,2)
  g.save();g.translate(wx,wy);g.rotate(direction(...chart.me,chart.angle))
  dot(0,0,15,'#fff2cfb3',vermilion,1)
  seal(will,0,0,.95,'#fcf2d6',vermilion,1.6)
  g.restore()
  return hits
}
