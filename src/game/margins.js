// All built streets and boundaries come from the playable survey.
// The field divisions in the margins are illustrative.
const ink='#573820', red='#9c3427'
const cut=x=>Math.abs(Math.sin(x*147.95+.4)*873.2)%1

export function surroundings({g,w,h,s,at,visible,seal,line,tree,polygon}) {
  g.save()
  g.lineWidth=.58
  g.beginPath()
  for(let j=-h;j<w;j+=6) { g.moveTo(j,0); g.lineTo(j+h,h) }
  g.strokeStyle='#815d3637';g.stroke()
  g.globalAlpha=.46
  for(let i=-10;i<8;i++)for(let j=-8;j<7;j++){
    const u=i*91+j*17, n=48+82*j+26*cut(u-9), e=-85+108*i+33*cut(u+4)
    if(n< -675 || (n<180 && n> -435) || (n>0 && e>20 && e<214) ||
      (n<0&&e>-250&&e<180) || cut(u)<.31)continue
    const run=56+cut(u+5)*37, tilt=32*cut(u+8)-16
    const edge=[[n,e],[n+41+cut(u)*18,e+14+tilt],[n+52+tilt,e+run+8],[n+tilt,e+run],[n,e]].map(at)
    polygon(edge,cut(u+6)<.54?'#7d894343':'#cca76328','#836b43',.54)
    for(let t=0;t<6;t++){
      const [x,y]=at([n+tilt*t/6+cut(u+t)*6,e+run*t/6])
      if(visible(x,y,8*s))seal(tree,x,y,(.54+.59*cut(t*u))*s,'#434b24','#9f9959',.87)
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
