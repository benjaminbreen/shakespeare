import { Group, MeshBasicMaterial, DoubleSide } from 'three'
import { Frame, texture } from './craft.js'
import { building } from './building.js'
import { Skyline, skylineMaterial } from '../west/skyline.js'
import { lantern } from '../west/dressing.js'

// Modelled in the same local axes on both sides of the join. The posts
// coincide, as do the flagstones under Will and the letters on the board.
function board(b,name,side) {
  const map = texture(512,96,(g,w,h)=>{
    g.fillStyle='#233937'
    g.fillRect(0,0,w,h)
    g.lineWidth=3
    g.strokeStyle='#e4ae56'
    g.strokeRect(7,7,w-14,h-14)
    g.fillStyle='#fce7ab'
    g.textAlign='center'
    g.font='bold 42px Georgia, serif'
    g.fillText(name,w/2,63,w-56)
    for (const x of [30, w-30]) {
      g.save()
      g.translate(x,48)
      g.rotate(Math.PI/4)
      g.fillRect(-6,-6,12,12)
      g.restore()
    }
  })
  const sign=b.material('board'+side,new MeshBasicMaterial({map,side:DoubleSide}))
  b.local(0,4.05,side*5.28,side<0?Math.PI:0,()=>{
    b.box(0,0,0,4.48,.84,.14,0x522e20,null,'wood')
    b.face([-2.15,-.4,.075],[2.15,-.4,.075],[2.15,.4,.075],[-2.15,.4,.075],0xffffff,sign,[1,1])
  })
}
// Through a distant arch the next street is a single strip of roofs
// and windows. Retire it when the real street is drawn in its place.
function prospect(gate) {
  const group = gate.prospect = new Group()
  group.name = 'Beyond the arch'
  gate.group.add(group)
  const b = new Skyline(group)
  const city = gate.next === 'city'
  const fields = gate.next === 'edge'
  function lot(x,z,a,seed) {
    b.local(x,0,z,a,()=>building(b,{
      seed, district: fields ? 'edge' : 'city', width: 6.48, depth: 7,
      levels: (fields ? 2 : 3) + (seed % 3 === 0 ? 1 : 0), quality: 'far'
    }))
  }
  b.local(gate.x,0,gate.z,gate.a + (gate.out ? 0 : Math.PI),()=>{
    for (const m of [-1,1]) {
      for (let i=0;i<(city ? 2 : 7);i++)
        lot(5.95*m,-10.5-i*6.5,-m*Math.PI/2,647+98*m+53*i)
      if (city) for (let i=0;i<3;i++)
        lot(9.8*m,-20-i*6.5,-m*Math.PI/2,941+31*m+i)
    }
    if (city) for(let i=-1;i<=1;i++) lot(i*6.5,-65,0,172+i)
  })
  b.complete({skyline:skylineMaterial()},false)
}

export function passage({root,block,lamps},gate) {
  const group=gate.group=new Group()
  group.name='Passage · '+gate.id
  root.add(group)
  const b=new Frame(group)
  // The way outside the wall narrows between two garden fences.
  if(gate.lane){
    const c=Math.round(Math.cos(gate.a)),s=Math.round(Math.sin(gate.a))
    b.local(gate.x,0,gate.z,gate.a,()=>{
      b.box(0,.018,0,3.3,.04,6.3,0xcab08d,null,'earth')
      for(const side of [-1,1]){
        const u=side*1.85
        block(gate.x+c*u,gate.z-s*u,c?.2:6.2,c?6.2:.2)
        for(const v of [-3,0,3])b.box(u,.76,v,.17,1.52,.17,0x724928,null,'wood')
        for(const y of [.35,1.19])b.box(u,y,0,.12,.18,6.1,0x997547,null,'wood')
      }
    })
    b.complete()
    return
  }
  const timber=0x613720, stone=0xdbc39a
  const fields=gate.id==='fields'
  const c=Math.round(Math.cos(gate.a)),s=Math.round(Math.sin(gate.a))
  b.local(gate.x,0,gate.z,gate.a,()=>{
    for (const dir of [-1,1]) {
      const u=dir*5.76
      const wall=fields?'stone':'brick'
      b.box(u,2.6,0,1.76,5.2,13.9,0xffefe0,null,wall)
      block(gate.x+c*u,gate.z-s*u,c?1.76:13.9,c?13.9:1.76)
      for(const y of [.24,3.31,4.91]) b.box(u,y,0,2.05,.22,14.02,stone,null,'stone')
      for(const v of [-6,-3,0,3,6]){
        b.box(dir*4.81,1.95,v,.33,3.88,.33,timber,null,'wood')
        b.box(dir*4.81,.33,v,.54,.66,.54,stone,null,'stone')
        b.beam([dir*4.8,2.48,v],[dir*3.38,3.88,v],.24,.25,timber)
      }
      block(gate.x+c*dir*4.75,gate.z-s*dir*4.75,c?.46:13.15,c?13.15:.46)
      b.local(dir*4.83,0,1.85*dir,-dir*Math.PI/2,()=>lantern(b,0,lamps))
      const v=dir*5
      b.box(0,5.56,v,12.86,3.94,.28,fields?0xe6d5bc:0xf4d9a5,null,fields?'stone':'plaster')
      for (const y of [3.65,4.61,7.44]) b.box(0,y,v,13.41,.19,.44,timber,null,'wood')
      for (let j=-4;j<=4;j++){
        const x=j*1.45
        b.box(x,6.03,v,.16,2.79,.43,timber,null,'wood')
        if(j<4) {
          b.box(x+.725,6.03,v,1.17,1.83,.31,0xe9d1a0,null,'glass')
          b.box(x+.725,6.03,v,.055,1.84,.35,timber,null,'wood')
          b.box(x+.725,6.41,v,1.17,.061,.36,timber,null,'wood')
        }
      }
      b.face([-6.96,7.46,dir*5.82],[6.96,7.46,dir*5.82],[6.96,10.45,0],[-6.96,10.45,0],0xbf8263,'tiles')
      b.box(dir*6.24,6.22,0,.35,2.67,10.14,stone,null,wall)
      board(b,fields?(dir>0?'SPITAL FIELDS':'ST HELEN’S'):(dir>0?'ST HELEN’S':'CHEAPSIDE'),dir)
    }
    b.box(0,3.94,0,10.83,.19,10.4,0x9a643a,null,'wood')
    for(let i=-2;i<=2;i++) b.box(0,3.71,i*2.45,10.1,.32,.27,timber,null,'wood')
    for(let j=-4;j<=4;j++) b.box(j*1.08,3.83,0,.13,.16,10.08,timber,null,'wood')
    for (let j=-5;j<=5;j++)
      b.box(0,.001,j*1.02,9.48,.009,1.014,j%2?0xbcaa92:0xc4b49b,null,'stone')
  })
  b.complete()
  prospect(gate)
}
