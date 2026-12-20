import { Matrix4 } from 'three'
import { turned } from '../places/turnery.js'
import { rng } from '../motion.js'

const { sin, cos, PI } = Math
const iron = 0x35292a

// Darken the brick lining towards the throat of the chimney.
export function roastingFire(b) {
  const rand = rng(293)
  for (const s of [-1,1]) {
    b.face([s*1.689,.156,-.423],[s*1.689,.156,1.03],[s*1.69,2.42,1.03],[s*1.69,2.42,-.423],
      0x926044,'brick',undefined,[.22,.91,.32,.096])
    b.box(1.96*s,.255,1.018,.598,.376,.145,0xaa8867,null,'stone')
    b.box(1.96*s,.462,1.016,.628,.077,.198,0xc69d77,null,'stone')
    b.box(1.96*s,2.297,1.021,.657,.054,.217,0xc8a982,null,'stone')
    // Pairs of splayed fire dogs with stepped spit rests.
    for(const a of [-1,1]){
      b.rod([1.217*s,.512,.803],[1.217*s+a*.174,.194,.975],.032,iron,7)
      b.rod([1.217*s+a*.174,.194,.975],[1.217*s+a*.241,.189,.98],.042,iron,7)
    }
    b.rod([1.217*s,.179,.365],[1.217*s,.44,.827],.041,iron,7)
    b.rod([1.217*s,.214,.827],[1.217*s,1.373,.827],.032,iron,7)
    for(const y of [.59,.799,1.071]){
      b.rod([1.217*s,y,.805],[1.217*s,y,.998],.022,iron)
      b.rod([1.217*s,y,.985],[1.217*s,y+.066,1.003],.021,iron)
    }
    turned(b,1.217*s,1.362,.827,[[0,0],[.001,.043],[.031,.06],[.046,.039],[.113,.071],[.15,.035],[.157,0]],0x65463a,'metal',9)
  }
  // Most of the draught passes behind the spit. A wide shallow pan
  // catches the dripping at the front of the raised hearth.
  b.box(0,.194,.863,1.94,.065,.346,iron,null,'metal')
  b.box(0,.23,.86,1.876,.01,.286,0x6c4631,null,'metal')
  b.rod([-1.465,.844,.921],[1.479,.844,.921],.024,iron,8)
  b.rod([1.436,.844,.921],[1.436,1.043,.921],.025,iron)
  b.rod([1.436,1.043,.921],[1.649,1.043,.921],.037,0x613b21)
  const joint=[[0,.02,.42],[.033,.087,.64],[.126,.137,.87],[.148,.142,1.2],[.18,.149,.77],
    [.265,.178,.88],[.309,.183,1.07],[.379,.184,.92],[.447,.182,.79],[.513,.181,1.18],
    [.584,.157,.93],[.63,.107,.79],[.679,.019,.34]]
  const frame = b.frame
  b.frame = frame.clone().multiply(new Matrix4().makeRotationZ(-PI/2).setPosition(-.57,.844,.921))
  turned(b,0,0,0,joint,0xb96532,'base',13)
  const { color } = b.bins.get('base')
  for(let i=color.length-14*joint.length*3;i<color.length;i+=3){
    const tone=.75+.44*rand()
    color[i]*=tone
    color[i+1]*=tone*tone
    color[i+2]*=tone*tone
  }
  for(const [y,r] of [[.146,.147],[.299,.186],[.452,.186],[.568,.164]]){
    b.cyl(0,y,0,r,r,.012,0xd6a963,13)
  }
  b.frame = frame
  // Cut billets, cracked charcoal and glowing coals break up the base
  // of the two flame sheets. All of them use existing material batches.
  for(let i=0;i<48;i++) {
    const x=rand()*2.99-1.5, z=rand()*.56+.11
    const d=.053+rand()*.16
    b.box(x,.165+rand()*.088,z,d,d*.59,d*.81,i%5 ? 0x332526 : 0x962f11,[rand()*.4,rand()*4,rand()*.5])
    if(i%3===1)b.box(x,.26,z,.087,.017,.041,0xef4c16,[rand()*.31,i,.16],'flame')
  }
  for(let j=-2;j<3;j++) {
    b.cyl(j*.496,.272,.358,.103,.132,1+.16*cos(j*4),j%2?0x352124:0x452917,8,[1.54,-.328+.07*j,0],'wood')
  }
  // A loop and bail suspend the pan by its two ears.
  b.rod([.696,1.378,.584],[.696,1.219,.584],.013,iron)
  for (const s of [-1,1]){
    b.rod([.696,1.23,.584],[.696+s*.233,.99,.584],.014,iron)
    b.rod([.696+s*.233,.99,.584],[.696+s*.238,.87,.584],.013,iron)
  }
  turned(b,.696,.644,.584,[[0,0],[.027,.129],[.103,.225],[.177,.248],[.256,.234],[.282,.25],
    [.294,.252,1.6],[.297,.226],[.273,.205,.45],[.181,.01,.12]],0x625558,'metal',17)
  b.cyl(.696,.901,.584,.195,.19,.012,0x4a2512,15)
}
