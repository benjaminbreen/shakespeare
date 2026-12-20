import { MeshBasicMaterial } from 'three'
import { texture } from '../rose/fabric.js'

// A shallow contact patch for small, stationary objects on a board.
// The centre is hidden by the foot of the vessel. The outer translucent
// band keeps the contact soft even when the shadow map is far away.
export function shadeMaterial() {
  const map = texture(64,64,(g) => {
    const c = g.createRadialGradient(32,32,1,32,32,32)
    c.addColorStop(0, '#251412e0')
    c.addColorStop(.45, '#240f0bcc')
    c.addColorStop(.58, '#1a0d0a60')
    c.addColorStop(.79, '#2a191322')
    c.addColorStop(1, '#2a191300')
    g.fillStyle=c
    g.fillRect(0,0,64,64)
  })
  return new MeshBasicMaterial({
    map, transparent: true, depthWrite: false, opacity: .65,
    polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-1,
  })
}

export function shadowOnBoard(b,x,y,z,w,d=w) {
  const u = w * .91, v = d * .91, h = y + .0014
  b.face([x-u,h,z+v],[x+u,h,z+v],[x+u,h,z-v],[x-u,h,z-v],0xffffff,'contactShade',[1,1])
}
