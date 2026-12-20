import * as T from 'three'
import { Frame } from '../places/craft.js'
import { tower } from '../places/landmarks.js'
import { cart, stall } from '../places/goods.js'
import { lantern, washing } from './dressing.js'
import { rng } from '../motion.js'

const { PI } = Math
const north = PI/2
// An invented continuation of the streets, using the same plots, doors,
// interiors and streaming as the market. The rear lanes return to the
// high street at the end of each block.
export function* eastWalk(site,row) {
  const { block, land, root, seed, lamps } = site
  const r = rng(seed ^ 826)
  for (const m of [-1,1]) {
    // Behind the shops stand the two old boundary walls. The last
    // frontage on the south side has the school gate round the corner.
    const rear = [7.75, 8.14]
    row('cheap.back'+m, 24.5*m, 11.6, -m*north, 111, 17, 3,
      i => m < 0 && i === 16 ? [6.7,6.95] : rear, false, { endTrim: .24 })
    row('poultry.side'+m, 24.5*m, 95, -m*north, 56, 9, 2, rear, false, { omit: m<0 ? [8] : [] })
    row('poultry.shop'+m, 6.45*m, 86, -m*north, 26, 4, 3, [9.75,10.4])
    row('cornhill.shop'+m, 7.4*m, 113.3, -m*north, 16.6, 3, 3, [9.1,9.5])
    // A short row turns the rear lanes back into the square.
    row('poultry.return'+m, 15*m, 127.7, PI, 12.4, 3, 2, [5.14,5.43])
    land.way([[m*19.7,-43],[m*20.3,31],[m*19.8,70],[m*19.3,125]],4.3,.68,true)
  }
  yield
  row('cornhill.east', 0, 146, PI, 47.6, 8, 3, [9.1,10.8])
  row('cornhill.south', -24.55, 127.56, north, 9.05, 2, 3, [8.95,10])
  row('cornhill.southeast', -24.55, 143.02, north, 5.77, 1, 3, [8.95,10])
  for (const [z,width] of [[69.7,4.55],[136,7.1]]) land.way([[-85,z],[-18,z]],width,.87,true)
  // Turn the corner into Bishopsgate. Both ends meet the gate's returns.
  row('bishop.west',29.35,130.4,0,8.99,2,3,6.9)
  row('bishop.east',29.35,141.6,PI,8.99,2,3,[8.25,9.4])
  // Houses on the far side of the bend, behind the playable roofs.
  row('cornhill.distant',4,165,PI,99,14,3,6,true)
  row('poultry.distant1',43,84.5,-north,69,12,3,7,true)
  row('poultry.distant-1',-43,99.5,north,39,7,3,7,true)
  for (const z of [69.78,101.94,125.15]) land.way([[-23,z],[0,z+.32],[23,z]],4.6,.85)
  land.way([[0,58],[.34,102],[-.5,128],[1,136],[39,136]],10.4,.93,true)

  yield
  // The rear of a plot should meet a real fence, even where a gap in
  // the row is narrower than a shoulder. Leave the two return walks clear.
  const infill = new T.Group()
  const b = new Frame(infill)
  const wall = (x,z,w,d,h=3.6) => {
    b.box(x,h/2,z,w,h,d,0xffede0,null,'brick')
    b.box(x,h,z,w+.08,.19,d+.08,0xd1bd9a,null,'stone')
    block(x,z,w,d)
  }
  for (const m of [-1,1]) {
    // A narrow way behind the Querne shops runs back to Paul's.
    // On the south the wall bends towards the goldsmiths.
    if (m < 0) wall(-24.2,-45.95,11.7,.53)
    wall(m*28.55,-44.58,9.96,1.07,4.5)
    // Step the wall back for the end house on the lane beside the
    // school. Keep its old face along the alley behind the south row.
    if (m < 0) {
      wall(-28.8,-51.9,10.45,14.4,4.5)
      wall(-24,-62.05,.85,5.9,4.5)
    } else wall(m*28.8,-54.85,10.45,20.3,4.5)
    if (m>0) wall(33.25,13.5,.48,117)
    else wall(-33.25,10.95,.48,111.9)
  }
  wall(31.46,-72.06,9.16,8.44,5.5)
  wall(31.38,-66.36,10.68,3.08,4.5)
  land.way([[20,-41],[22.35,-48],[22.35,-65],[20.6,-69.75],[11,-69.8]],2,.56)
  // Raking light along the lane catches the brick buttresses.
  for (let j=0;j<6;j++) {
    const z = -45.2-3.86*j
    b.box(23.55,2.22,z,.29,4.5,.45,0xe5bfa2,null,'brick')
    b.box(23.55,.29,z,.43,.59,.61,0xc9aa87,null,'stone')
    b.box(23.55,4.47,z,.43,.23,.61,0xe0c8a0,null,'stone')
    if (j===1 || j===4) b.local(23.31,0,z,-north,()=>lantern(b,2.65,lamps))
  }
  // Washing strung between the two rows over the narrower footways.
  for (const m of [-1,1]) {
    yield
    for (let i=0;i<10;i++) {
      const z = -26+i*8.55
      if (i===3 || i===4 || i===7 || i===8) continue
      washing(b,m*15.1,z,m*24.68,z+.76,4.72+r(),r)
    }
  }
  b.complete()
  root.add(infill)

  const market = new T.Group()
  market.name = 'Poultry and Cornhill'
  const stalls = new Frame(market)
  for (const [x,z,a,wagon] of [[-4.1,83,north,1],[3.53,92,-north,0],[-5,113,north,0],
    [17,142.9,PI,0],[-8.8,142.0,PI,1],[-21.2,129.23,north,0]]) {
    yield
    stalls.local(x,0,z,a,()=>wagon ? cart(stalls,seed+z,false) : stall(stalls,seed+Math.round(z),x<0))
    const along = a === PI
    block(x,z,along ? (wagon?1.8:3.2) : (wagon?3.3:1.55),along ? (wagon?3.3:1.55) : (wagon?1.8:3.2))
    land.spot(x,z,3.4,2.5,.96)
  }
  yield
  // An open timber market house, with space to walk between the posts.
  const oak=0x583323
  stalls.local(-12,0,136,0,()=>{
    for (const u of [-5.2,0,5.2]) for (const k of [-2.1,2.1]) {
      stalls.box(u,1.76,k,.238,3.52,.238,oak,null,'wood')
      stalls.box(u,.21,k,.438,.42,.438,0xceaf85,null,'stone')
      block(-12+u,136+k,.44,.44)
      for (const side of [-1,1]) if (Math.abs(u+side)<5.21)
        stalls.beam([u,2.34,k],[u+side,3.33,k],.14,.13,oak)
    }
    for (const s of [-1,1]) {
      stalls.box(0,3.4,s*2.1,11.5,.26,.23,oak,null,'wood')
      stalls.face([-5.82,3.44,s*2.68],[5.82,3.44,s*2.68],[5.82,5.4,0],[-5.82,5.4,0],0xe6b098,'tiles')
      for (const u of [-5.2,0,5.2]) stalls.beam([u,3.4,s*2.51],[u,5.35,0],.17,.14,oak)
      stalls.local(s*4.93,0,0,0,()=>lantern(stalls,2.76,lamps))
    }
    stalls.box(0,5.44,0,11.8,.19,.17,oak,null,'wood')
  })
  tower(stalls,-41,114,6.5,25.3,0xe2c193,false,8.4)
  stalls.complete()
  root.add(market)
  return p=>{
    market.visible = p.z>23 && p.x>-74
    infill.visible = p.z>-106 && p.x>-79
  }
}
