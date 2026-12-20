// A lighter cut for the houses beyond the playable streets. No distant
// roof, field or indication of the wall has a destination or a hit area.
const ink='#573820', red='#9c3427'
const cottage=new Path2D('M-5 3V-2L-2-5H3L6-1V3ZM-5-2H1L3-5M1-2V3M-3 0V2M-1 0V2M3 0V2M-1-5V-7')
const keep=new Path2D('M-11 7V-7H-9V-5H-7V-7H-5V-3H5V-7H7V-5H9V-7H11V7ZM-5-3V7M5-3V7M-2 7V3Q0-1 2 3V7M-8-1V3M8-1V3')
const cut=x=>Math.abs(Math.sin(x*147.95+.4)*873.2)%1

export function surroundings({g,w,h,s,at,visible,seal,line,tree,polygon}) {
  g.save()
  g.lineWidth=.58
  g.beginPath()
  for(let j=-h;j<w;j+=6) { g.moveTo(j,0); g.lineTo(j+h,h) }
  g.strokeStyle='#815d3637';g.stroke()
  g.globalAlpha=.39
  // Wall and fields beyond the northern gates. The positions are
  // illustrative. The built area is cleared out before inking the roads.
  const wall=[[-258,-271],[-178,-277],[-113,-295],[-45,-293],[17,-268],[49,-209],[75,-154],
    [89,-93],[93,-57],[89,10],[91,59],[83,136],[56,211],[0,262],[-112,237],[-193,212],[-254,183]]
  const path=wall.map(at)
  polygon(path,'#b5926557')
  line(path,ink,s*3.6)
  line(path,'#ecd19c',s*1.8)
  for(const [x,y] of path)if(visible(x,y))seal(keep,x,y,s*.42,ink,'#e6c890',1.3)
  g.globalAlpha=.29
  for(let i=0;i<43;i++){
    const n= -252+i*8
    const left= -266+40*Math.sin(i*.18),right=209+20*Math.cos(i*.27)
    for(let j=0;j<48;j++){
      const u=i*179+j, e=left+j*10.6+cut(i)*8
      if(e>right || cut(u)<.16 || (n>38&&e<-195))continue
      const [x,y]=at([n+cut(u)*5,e])
      if(visible(x,y,8*s))seal(cottage,x,y,(.53+.32*cut(u+3))*s,ink,'#ecd8ad',1.12)
    }
  }
  for(let i=-4;i<6;i++)for(let j=0;j<8;j++){
    const u=i*91+j*17, n=122+48*j, e=-395+83*i
    if(e>75&&e<217 || cut(u)<.32)continue
    const edge=[[n,e],[n+38+cut(u)*14,e+8],[n+43,e+65+cut(u+2)*17],[n+4,e+63],[n,e]].map(at)
    polygon(edge,cut(u+6)<.3?'#7d894344':'#cca76328','#6d5c32',.61)
    for(let t=0;t<6;t++){
      const [x,y]=at([n+cut(u+t)*8,e+10*t])
      if(visible(x,y))seal(tree,x,y,(.54+.59*cut(t*u))*s,'#434b24','#9f9959',.87)
    }
  }
  g.restore()
}

const crest=new Path2D('M-19-18H19V-4Q18 13 0 21Q-18 13-19-4Z')
const leaf=new Path2D('M22 5Q51-22 67-1Q55-8 52-5Q66 2 78-4Q72 7 54 4Q57 11 67 13Q51 17 41 5Q39 10 43 16Q28 15 22 5ZM24 5Q40-5 53 1M32 3L41 5M52-5L44-4')
export function arms(g,x,y,k) {
  g.save()
  g.translate(x,y)
  g.scale(k,k)
  g.strokeStyle=ink
  g.lineWidth=1.2
  g.fillStyle='#ecd4a4'
  for(const sign of [1,-1]) {
    g.save()
    g.scale(sign,1)
    g.fill(leaf);g.stroke(leaf)
    g.restore()
  }
  g.fillStyle='#f9e9c4';g.fill(crest);g.stroke(crest)
  g.fillStyle=red;g.fillRect(-2.5,-18,5,37);g.fillRect(-18,-6,36,5)
  g.fill(new Path2D('M-11-16L-10-10H-8V-9H-10V-7H-12V-9H-14V-10H-12Z'))
  g.textAlign='center'
  g.textBaseline='middle'
  g.font='30px Fell'
  g.fillStyle=ink
  g.fillText('L O N D O N',0,42)
  g.font='italic 20px Quill'
  g.fillText('and the liberties thereof',0,67)
  g.font='14px Fell'
  g.fillStyle=red
  g.fillText('M D X C I I I',0,90)
  for(const sign of [1,-1]){
    g.beginPath();g.moveTo(sign*51,88);g.lineTo(sign*83,88);g.stroke()
  }
  g.restore()
}

// St Paul’s before the rebuilding. Draw the leaded nave, the side
// aisles and the square crossing tower over the actual transept plan.
export function minster({s,at,line,polygon,plan,centre}) {
  const [n,e]=centre
  const {westEnd,eastEnd,high,aisle,transept}=plan
  const section=(t,u,turn)=>at(turn?[n+t,e+u]:[n+u,e+t])
  for(const turn of [false,true]){
    const p=(t,u)=>section(t,u,turn)
    const first=turn?-transept:-westEnd, last=turn?transept:eastEnd
    for(const sign of [-1,1]){
      const row=(a,b)=> {
        const side=[]
        for(let i=first;i<last;i+=5)side.push(p(i,a*sign))
        side.push(p(last,a*sign),p(last,b*sign))
        for(let i=last-5;i>first;i-=5)side.push(p(i,b*sign))
        side.push(p(first,b*sign))
        return side
      }
      polygon(row(high,aisle),sign<0?'#988773':'#a4afa5',ink,.68)
      polygon(row(0,high),sign<0?'#746b5e':'#c9ccb8',ink,.83)
      for(let i=first+1;i<last;i+=6.5) {
        if(!turn&&Math.abs(i)<aisle)continue
        line([p(i,0),p(i,sign*high)],'#493522a1',.5)
        polygon([p(i-.8,sign*high),p(i-.8,sign*(aisle+1.35)),p(i+.8,sign*(aisle+1.35)),p(i+.8,sign*high)],'#e3c89a',ink,.53)
      }
    }
  }
  const u=high+1
  const square=(v,r)=>[at([n+r,e-r]),at([n+r,e+r]),at([n-r,e+r]),at([n-r,e-r])].map(([x,y])=>[x-v*.16*s,y-v*s])
  const base=square(0,u), top=square(14,u)
  for(let i=1;i<=2;i++)polygon([base[i],top[i],top[i+1],base[i+1]],i===1?'#896143':'#d8ba87',ink)
  for(let i=1;i<6;i++){
    const [x,y]=at([n-u,e-u+i*2*u/6])
    line([[x-1.7*s,y-10*s],[x-.54*s,y-3.4*s]],ink,1.25*s)
  }
  polygon(top,'#f2d8a9',ink)
  polygon(square(14,u-2.5),'#736251',ink)
  for(const [x,y] of top){
    polygon([[x-s,y+s],[x-s,y-3*s],[x+s,y-3*s],[x+s,y+s]],'#ebcb8a',ink)
  }
}
