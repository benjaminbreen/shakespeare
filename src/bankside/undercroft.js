// A conjectural service passage under the west range of Winchester House.
// Two locked-looking oak doors lead to one continuous floor below the yard.
// Geometry and interactive fittings are made only when somebody goes down.
import { Group, Vector3 } from 'three'
import { Frame } from '../places/craft.js'
import { kit } from '../places/interiors.js'
import { lamplight } from '../places/hearth.js'
import { inside } from '../places/storeys.js'
import { coffer } from '../things/fittings.js'
import { frame, toWorld, toLocal } from '../world/thames.js'
import { streetSound } from '../sound.js'

const { PI, abs, cos, sin } = Math
const centre = 82.5, end = 45, low = -3.34
const bounds = { left: -3.5, right: 3.5, front: 0, back: -19 }
const doors = [
  { side: -1, at: 35, name: 'Palace yards' },
  { side: 1, at: 35.5, name: 'Winchester yard' },
]
const iron = 0x403233, edge = 0xd7ba87
function entry(b, outside) {
  const plank = (x,y,z,w,h,d,c,skin='wood') => b.box(x,y,z,w,h,d,c,null,skin)
  plank(0,1.04,.12,1.48,2.08,.25,0x201a18)
  for (let i=-3;i<=3;i++) plank(.17*i,.995,.26,.165,1.98,.05,i%2 ? 0x704024 : 0x60351d)
  for (const s of [-1,1])
    for (let j=0;j<6;j++)
      plank(.73*s,.17+.342*j,.19,.23+(j%2)*.06,.334,.36,j%2?0xc9ac84:0xb8a081,'stone')
  for (const y of [.37,1.61]) {
      plank(-.32,y,.308,.67,.061,.038,iron,'metal')
      b.cyl(-.085,y,.333,.023,.023,.037,edge,7,[PI/2,0,0],'metal')
  }
  plank(0,2.146,.18,1.87,.22,.43,edge,'stone')
  plank(0,2.29,.22,1.96,.085,.49,0xac8e69,'stone')
  plank(.39,1.08,.31,.124,.205,.027,iron,'metal')
  for (let i=0;i<12;i++) {
    const p = j => [.39+.077*cos(j*PI/6),1.02+.077*sin(j*PI/6),.365]
    b.rod(p(i),p(i+1),.014,edge,5)
  }
  if (!outside) return
  // A model cask marks the entrance even without a text prompt.
  plank(0,2.57,.25,.79,.47,.092,0x441e17)
  for (const s of [-1,1]) plank(0,2.57+s*.207,.31,.78,.033,.03,edge)
  b.cyl(0,2.57,.31,.16,.138,.3,0xcf9344,12)
  for (const y of [2.47,2.66]) b.cyl(0,y,.31,.163,.163,.03,iron,12)
}

export function undercroft(parent, block) {
  const b = new Frame(parent)
  for (const { side, at } of doors) {
    const x = centre+3.5*side
    b.local(x,0,at,side*PI/2,()=>entry(b,true))
    block(x-.32, at-.88, x+.32, at+.88)
  }
  b.complete()
  const solids = [], y = frame.y+low
  const room = {
    id:'bank.winchester.store', name:'Winchester undercroft', seed:159312,
    width:7, depth:19, level:-1, y, baseY:y, floor:0, heightAt:()=>y, ceiling:y+2.78,
    street:true, objectsRoot:parent, onBankside:true, lot:{ id:'bank.winchester' },
    lamps:[], windows:[], doorX:0, solids, bounds,
    viewAt([i,j,k]) {
      const [x,z] = toWorld(centre+i,end+k)
      return [x,y+j,z]
    },
    contains(x,z) {
      const [u,v] = toLocal(x,z)
      return abs(u-centre)<3.36 && v>26.14 && v<44.86
    },
    open(x,z,r) {
      const [u,v] = toLocal(x,z)
      return inside(bounds,solids,u-centre,v-end,r)
    },
    block(i,k,w,d,h=false) { solids.push([i,k,w,d,h]) },
    lamp(i,j,k,power,kind) {
      room.lamps.push({ pos:new Vector3(...room.viewAt([i,j,k])), local:[centre+i,low+j,end+k], power, kind })
    },
    prepare() {
      if (!room.room) build(parent,room)
      return room
    },
    offer(s, offer, place, down) {
      const [x,z] = toLocal(s.p.x,s.p.z)
      for (const {side, at, name} of doors) {
        const d = ((x-centre)*side-3.5)*(down ? -1 : 1)
        if (d<0 || d>2.02 || abs(z-at)>1.16) continue
        offer(down ? 'Climb to '+name : 'Descend to the undercroft',()=>{
          const [X,Z] = toWorld(centre+side*(down ? 4.84 : 1.39),at)
          streetSound('latch',1,0,s.p)
          const yaw = down ? (side > 0 ? PI : 0) : -PI/2+side*1.39
          place(X,Z,yaw,.07,down ? 0 : y)
        })
        return true
      }
      return false
    },
  }
  return room
}

function build(parent,room) {
  const group = room.room = new Group()
  group.name = room.name
  group.userData.owner = room.id
  parent.add(group)
  const b = new Frame(group)
  b.boards = []
  const m = kit(b,room)
  b.local(centre,low,end,0,()=>{
    const stone = (x,y,z,w,h,d,c) => b.box(x,y,z,w,h,d,c,null,'stone')
    stone(0,-.09,-9.5,7,.14,19,0x554b44)
    for (let j=0;j<34;j++) for (let i=0;i<10;i++) {
      const x=(i-4.5)*.74+(j%2)*.26
      m.box(x,-.038,-(j+.5)*19/34,.733,.076,19/34-.008,
        m.pick([0x9a9184,0x968575,0xbba48b,0x948574,0x867565]),'flags')
    }
    for (const s of [-1,1]) {
      stone(3.445*s,1.62,-9.5,.195,3.24,19,0xb8ab96)
      stone(0,1.62,-9.5+s*9.43,7,3.24,.14,0xae9d86)
      stone(3.31*s,.225,-9.5,.16,.45,19,0x847463)
    }
    // Shallow barrel vault with transverse ribs and dressed imposts.
    const point = (i,z,r=1) => [-3.5*r*cos(PI*i/18),1.97+1.19*r*sin(PI*i/18),z]
    for (let i=0;i<18;i++) {
      b.face(point(i,0),point(i+1,0),point(i+1,-19),point(i,-19),0x9a8875,'brick',[.61,18])
      for (const z of [-1.6,-5.55,-8.04,-11.6,-14.31,-17.6])
        b.beam(point(i,z,.971),point(i+1,z,.971),.217,.198,i%2?0xbca37f:0xbdad97,'stone')
    }
    for (const z of [-1.6,-5.55,-8.04,-11.6,-14.31,-17.6]) {
      for (const s of [-1,1]) {
        stone(3.23*s,.98,z,.34,1.96,.39,0xbba383)
        stone(3.23*s,1.9,z,.53,.19,.62,edge)
        stone(3.23*s,.165,z,.48,.33,.51,0xa08e76)
        room.block(3.23*s,z,.4,.43,true)
      }
    }
    for (const { side, at } of doors) {
      const k=at-end
      b.local(3.41*side,0,k,-side*PI/2,()=>entry(b,false))
      room.block(3.25*side,k,.33,1.74,true)
    }
    for (const z of [-3.35,-9.8,-15.95]) m.hang(.29,z,2.13,3.9)
    // Wine butts resting on timber skids.
    for (const side of [-1,1]) for (const z of [-2.58,-3.87,-6.8,-12.88,-16.31]) {
      const x=side*2.34
      room.block(x,z,1.41,1.13)
      for (const d of [-.34,.34]) m.box(x,.123,z+d,1.46,.246,.14,0x513020)
      const axis=[0,0,PI/2]
      for (const t of [-1,1])
        b.cyl(x+t*.315,.716,z,t===1?.555:.481,t===1?.481:.555,.637,0x8a512a,18,axis,'wood')
      for (const t of [-.57,-.29,.29,.57]) {
        const r=.569-.116*abs(t)
        b.cyl(x+t,.716,z,r,r,.063,iron,18,axis,'metal')
      }
      b.cyl(x-.647*side,.716,z,.461,.461,.032,0x84532b,18,axis,'wood')
      m.box(x-.73*side,.49,z,.171,.057,.061,0xba8747)
    }
    coffer(b,.4,0,-18.2,1.34,.59)
    room.block(.4,-18.2,1.34,.59)
    m.crate(-1.3,-18.06)
    m.crate(2.24,-1.15)
    m.tableBlock(.24,-1.03,2.08,.82,.84,()=>{
      m.table(2.08,.82,.84)
      m.candle(-.73,.84,0)
      m.jug(.47,.84,0,1.34)
      m.cup(-.25,.84,.1)
    })
  })
  b.complete()
  const glow = lamplight(room.lamps)
  if (glow) group.add(glow)
}
