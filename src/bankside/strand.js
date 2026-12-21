// Both shores are built in Bankside's frame. The water and these pieces
// stay together when the player crosses the river or takes a boat.
import { Frame, mul } from '../places/craft.js'
import { TorusGeometry } from 'three'
import { rng } from '../motion.js'
import { frame } from '../world/thames.js'
import { flats, wharves, walkout, silt, tread } from '../world/strand.js'
import { water } from '../south/plan.js'

const { ceil, min, PI } = Math
const wet = 0x534738, oak = 0x6b5a48, cap = 0x9a8870
const tide = water - frame.y

const coil = new TorusGeometry(.23,.024,4,16).rotateX(PI/2)

function wharf(b, q, r, block, cargo) {
  const { w, d, y, dir, east, steps } = q
  const level = y-frame.y, top = d - steps*tread
  const board = (x,h,z,width,height,depth,c) =>
    b.box(x,h,z,width,height,depth,c,null,'wood')
  const rows = ceil(top/.289)
  // Break the broadest runs over a middle bearer. Vary plank ends and
  // add iron dogs only along the two outside rows of nails.
  const planks = w > 5 ? 2 : 1
  for (let i=0; i<rows+steps; i++) {
    const run = i < rows ? top/rows : tread
    const at = i < rows ? run*(i+.5) : top + run*(i-rows+.5)
    const h = walkout(q, at)-frame.y
    for (let j=0; j<planks; j++) {
      const x = w*((j+.5)/planks-.5)
      const c = mul(i < rows ? 0x9c8a74 : 0x7e735f, .74+.34*r())
      board(x,h-.07,-at,w/planks-.02+r()*.023,.14,run-.012,c)
      if (i >= rows) board(x,h-.153,-at,w/planks-.02,.066,run-.04,wet)
    }
    if (!(i%2)) for (const s of [-1,1])
      board(s*(w/2-.29),h+.002,-at,.031,.006,.045,0x433c31)
  }
  const spans = ceil(top/2.8)
  for (let j=0;j<spans;j++) {
    const a = j*top/spans, length = top/spans
    for (const side of [-1,0,1]) {
      const x = side*(w/2-.29)
      board(x,level-.24,-a-length/2,.21,.23,length,oak)
      if (side) b.beam([x,level-.28,-a], [x,tide+.06,-a-length+.3],.15,.145,wet)
    }
  }
  const post = (x,at,h,tall) => {
    const high = h+(tall ? .49 : .115) + .05*r()
    const low = tide-.39
    b.cyl(x,(low+high)/2,-at,.126,.157,high-low,wet,8,null,'wood')
    b.cyl(x,high,-at,.128,.135,.044,cap,8,null,'wood')
    b.cyl(x,tide+.026,-at,.157,.161,.27,0x42452c,8,null,'wood')
    if (!tall) return
    for (let i=0;i<3;i++) b.cyl(x,high-.13-.042*i,-at,.146,.146,.038,0xbd9964,9,null,'wood')
    const u = east-frame.z+x
    block(u-.13,-at-.13,u+.13,-at+.13,false).top = high-h
  }
  for (let j=1; j<=spans; j++) {
    const at = top*j/spans-.17
    for (const s of [-1,1]) post(s*(w/2-.115),at,level,dir === 1 && (j===spans || j===1))
    board(0,level-.391,-at,w-.22,.16,.21,wet)
    if (w > 5) post(0,at,level-.53,false)
  }
  if (steps) {
    for (const side of [-1,0,1]) {
      const x = side*(w/2-.14)
      b.beam([x,level-.262,-top], [x,tide-.03,-d],.21,.18,wet)
      post(x,d-.08,tide-.01,false)
    }
  }
  if (w > 4) {
    const side = steps ? 1 : -1
    for (let i=0; i<5; i++)
      b.add(coil,side*(w/2-.63)+r()*.046,level+.024+i*.04,-top+.69+r()*.034,1,1,1.15,0xb99562,null,'wood')
    // Deliveries can move over the level boards. Keep them clear of
    // the flight, the centre line and the wherryman's two berths.
    if (dir === 1 && top > 5) {
      const bounds = { minX:frame.x, maxX:frame.x+top, minZ:east-w/2, maxZ:east+w/2 }
      const x = east-frame.z-side*(w/2-.83)
      cargo.push({ kind:'barrel', x, y:level, z:-2.07, r:.38, h:1, bounds })
      if (w > 5) cargo.push({ kind:'crate', x, y:level, z:-3.11, r:.43, h:.76, bounds })
    }
  }
}

function mud(b,row,r) {
  for (let i=1;i<row.length;i++) {
    const [e,a] = row[i-1], [E,c] = row[i]
    const x = e-frame.z, X = E-frame.z
    const point = (x,depth,k) => [x,silt(depth,k*depth)-frame.y,-k*depth]
    const section = (lo,hi,colour,shade) => {
      const p = point(x,a,lo), q = point(X,c,lo)
      const u = point(X,c,hi), v = point(x,a,hi)
      // A taper at either end is triangular. Keep its normal upright.
      const uv = [(X-x)*.42,(a+c)*.21*(hi-lo)]
      if (a) b.face(p,q,u,v,colour,'earth',uv,[1,1,shade,shade])
      else b.face(u,v,p,q,colour,'earth',uv,[shade,shade,1,1])
    }
    section(0,.73,0x99856c,.87)
    section(.73,1,0x806e55,.65)
    const wash = (x,d) => [x,tide-.2,-d-.49]
    b.face(point(x,a,1),point(X,c,1),wash(X,c),wash(x,a),0x625e43,'earth')
    // Flint, cockle shells and weathered remnants of the old stakes.
    for (let j=0;j<12;j++) {
      const t = r(), depth = a+t*(c-a)
      if (depth<.6) continue
      const d = (.17+.8*r())*depth
      const u = x+t*(X-x), h = silt(depth,d)-frame.y
      const size = .038+.12*r()**3
      b.cyl(u,h,-d,size*.53,size,size*.46,j%4 ? 0x776651 : 0xd1c8ad,5,[0,r()*PI,.08],'earth')
      if (!j && depth>2) {
        const y = .08+.19*r()
        b.cyl(u,h,-d,.08,.116,2*y,wet,6,[.17,0,-.1],'wood')
      }
    }
  }
}

export function strand(scene, block, cargo) {
  const b = new Frame(scene), r = rng(5379)
  b.boards = []
  for (const q of wharves)
    b.local(q.east-frame.z,0,frame.x-q.edge,q.dir===1 ? 0 : PI,() => wharf(b,q,r,block,cargo))
  for (const row of flats) mud(b,row,r)
  b.complete()
}
