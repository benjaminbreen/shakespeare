import { Group } from 'three'
import { grove } from '../places/grove.js'
import { Frame } from '../places/craft.js'
import { rng } from '../world/random.js'
import { wind } from '../world/air.js'
import { fall } from '../south/plan.js'
import { greenery } from './green.js'

// Trees share the autumn leaf atlas, wind shader and bark of the country
// lanes. Each group has a single mesh of branches and a single canopy.
const side = 90
function grow(parent,c) {
  const group = c.node = new Group()
  group.name = 'Gardens and fields'
  const plants = grove(group,c.seed)
  const random = rng(c.seed)
  for (const {x,z,species,height} of c.trees) {
    plants.tree(x,fall(x)-.054,z,height,species,true)
    plants.patch(x,z,1.45,9)
  }
  for(const {x,z} of c.beds)
    for(const d of [-1.85,1.85]) for(let k=-2;k<=2;k++)
      plants.patch(x+d,z+k,.58,4)
  plants.finish()
  c.sway = plants.update
  for(const mesh of group.children) {
    // Meadow sprays originate on level ground. Move their roots onto
    // the river slope. Trunks and crowns already have their elevation.
    if(mesh.castShadow || !mesh.material.alphaTest) continue
    const pos = mesh.geometry.attributes.position
    for(let i=0;i<pos.count;i++) pos.setY(i,pos.getY(i)+fall(pos.getX(i))-.038)
    mesh.geometry.computeBoundingSphere()
  }
  if(c.beds.length) {
    const b = new Frame(group)
    for (const {x,z,width,depth} of c.beds) {
      const z0 = z-depth/2, z1 = z+depth/2
      const colour = random()<.5 ? 0x919147 : 0x869048
      // Square beds with narrow cultivated borders and earthen paths.
      for(let i=0;i<4;i++) {
        const p=x-width/2+width*i/4, q=p+width/4
        const y=fall(p)-.017, Y=fall(q)-.017
        b.face([p,y,z0],[p,y,z1],[q,Y,z1],[q,Y,z0],
          i===0||i===3 ? 0x827444 : colour,'ground')
      }
    }
    b.complete({},false)
  }
  parent.add(group)
}

function retire(c) {
  if(!c.node) return
  c.node.removeFromParent()
  for(const mesh of c.node.children) {
    mesh.geometry.dispose()
    // Grove owns its wind materials. The earth material is shared.
    if(mesh.geometry.attributes.flex) {
      mesh.customDepthMaterial?.dispose()
      mesh.material.dispose()
    }
  }
  c.node = c.sway = null
}

export function plant(parent) {
  const groups = new Map()
  function cell({x,z}) {
    const i=Math.floor(x/side),j=Math.floor(z/side), k=i*2048+j
    if(!groups.has(k)) groups.set(k,{
      x:(i+.5)*side, z:(j+.5)*side, trees:[], beds:[], seed:1593+k,
    })
    return groups.get(k)
  }
  const {trees,beds} = greenery()
  for(const t of trees) cell(t).trees.push(t)
  for(const b of beds) cell(b).beds.push(b)
  const cells = [...groups.values()]
  function update(x,z,instant) {
    let nearest, distance=Infinity
    for(const c of cells) {
      const d=(x-c.x)**2+(z-c.z)**2
      if(c.node && d>267**2) retire(c)
      if(!c.node && d<223**2) {
        if(instant || d<80**2) grow(parent,c)
        else if(d<distance) { nearest=c; distance=d }
      }
      if(c.node) {
        c.node.visible=d<244**2
        if(c.node.visible) c.sway(wind.value)
      }
    }
    if(nearest) grow(parent,nearest)
  }
  return { update, dispose(){ for(const c of cells) retire(c) } }
}
