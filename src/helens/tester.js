import { panel } from '../places/house-cloth.js'
import { turned } from '../places/turnery.js'

const { sin, cos, PI } = Math
const olive = 0x295451, flax = 0xdcb981, madder = 0x9e3826
const stem = [
  [0,.051,.6], [.016,.064], [.03,.067,1.2], [.047,.057], [.066,.046,.75],
  [.133,.061], [.175,.051], [.22,.039], [.247,.046], [.256,.05,1.22],
  [.27,.041], [.29,.039,.77],
]
const knob = [[0,.036],[.018,.062,1.1],[.031,.049],[.042,.035],[.08,.066],[.111,.048],[.149,.005]]

// A painted cloth hung behind the tester and a short gathered valance.
// Keep the spread clear of the existing sill, rails and pillow.
export function bedCloth(b) {
  const rail = (x,y,z,w,h,d,c) => b.box(x,y,z,w,h,d,c,null,'wood')
  for (const s of [-1,1]) {
    for(const end of [-1,1]) {
      const x=s*.597,z=end*1.031
      turned(b,x,.428,z,stem,0x85502f,'wood',10)
      turned(b,x,1.956,z,knob,0xa56b3a,'wood',12)
      for (const y of [.09,.717,1.689,1.845]) {
        rail(x,y,z,.102,.027,.102,0xac733d)
        rail(x,y-.022,z,.094,.017,.094,0x5c321c)
      }
      for(const y of [.32,.397]) b.cyl(x+.068*s,y,z,.008,.008,.012,0x30221d,7,[0,PI/2,0])
    }
    rail(.563*s,.46,0,.074,.022,1.94,0xc28b4f)
    rail(.59*s,1.965,0,.135,.024,2.174,0x975f34)
    rail(.618*s,1.885,0,.181,.041,2.058,0x4d2b1d)
  }
  for (let i=0;i<2;i++) {
    // Hang the cloth from a lath against the west wall. The visible
    // folds cross the two repeats of a trailing floral design.
    const p=(u,y)=>[-.736+.012*sin(u*PI*8),y,-1.105+(i+u)*1.105]
    for(let j=0;j<16;j++) {
      const u=j/16, v=u+1/16
      panel(b,10,[p(u,1.933),p(v,1.933),p(v,.444),p(u,.444)],u,v)
    }
  }
  for (let i=0;i<52;i++) {
    const end=(j,v)=>[.696+.007*cos(j*PI/2)+.008*v,1.902-v*(.135+.014*sin(j*PI/6.5)**2),-1.014+j*.039]
    for (const [v,w,color] of [[0,.69,olive],[.69,.766,flax],[.766,.897,madder],[.897,1,flax]])
      b.face(end(i,v),end(i+1,v),end(i+1,w),end(i,w),color,'cloth')
  }

  // The bed curtain changes from deep loose pleats to small ones in the
  // tie. The cloth hangs outside the rails, with a woven border at the foot.
  const fold=(i,t)=>{
    const u=i/28, pinch=Math.exp(-30*(t-.46)**2)
    const x=.643+(.041-.021*pinch)*cos(u*PI*14)+.025*t+.012*sin(6*t)
    const z=-.963+.107*pinch+u*(.765-.525*pinch+.054*t)
    return [x,1.846-1.23*t-.026*sin(u*PI)-t*.021*sin(12*u),z]
  }
  const levels=[0,.09,.21,.3,.36,.41,.46,.54,.61,.71,.86,.936,.95,.98,1]
  for(let j=1;j<levels.length;j++) for(let i=0;i<28;i++){
    const u=levels[j-1], v=levels[j]
    const c = j===12||j===14||i===27 ? flax : j===13 ? madder : 0x336965
    const light=k=>.76+.24*cos(k*PI/2)
    b.face(fold(i,u),fold(i+1,u),fold(i+1,v),fold(i,v),c,'cloth',null,
      [light(i),light(i+1),light(i+1),light(i)])
  }
  for(const y of [1.25,1.269])
    b.rod([.683,y,-.903],[.71,y-.023,-.596],.012,0xc89345,9)
  b.rod([.708,1.23,-.602],[.72,1.051,-.596],.008,0xb88941)
  turned(b,.72,.934,-.596,[[0,.034],[.015,.029],[.081,.012],[.093,.024],[.106,.021],[.131,.005]],0xdfac55,'cloth',9)
}
