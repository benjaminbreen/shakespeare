import { between, crossings, regions } from './atlas.js'
export { crossings } from './atlas.js'

// A gate's +z leads back towards Cheapside. Both scenes see the same
// passage. Use the same transform for collision, Will and the camera.
export function links(id) {
  return crossings.filter((q) => id === q.a || id === q.b).map((q) => {
    const out = id === q.a
    const [x,z,a] = out ? q.from : q.to
    const [X,Z] = out ? q.to : q.from
    const c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a))
    const angle = regions[q.b].turn - regions[q.a].turn
    const facing = out ? angle : -angle
    const C = Math.round(Math.cos(facing)), S = Math.round(Math.sin(facing))
    const vector = (u,v) => [C*u + S*v, -S*u + C*v]
    const next = out ? q.b : q.a
    const point = (i,k) => between(id, next, i,k)
    return {
      rural: q.rural, lane:q.lane, id: q.id, next, x,z,a,X,Z,angle:facing,out,point,vector,
      plane: [s, c, -s*x-c*z].map(n => out ? -n : n),
      across: (i,k) => (i-x)*c - (k-z)*s,
      forward: (i,k) => ((i-x)*s + (k-z)*c) * (out ? -1 : 1),
    }
  })
}

// Stretches of open paving outside the old market footprint. Building
// footprints, posts and the two faces of each doorway take precedence.
export const lanes = [
  [-24.7,24.7,34,127],
  [-24.7,24.7,125,146],
  [23,36,130,142],
]
export function eastOpen(x,z,r=.28) {
  return lanes.some(([a,b,c,d]) => x >= a+r && x <= b-r && z >= c+r && z <= d-r)
}
export function byGate(gates,x,z,r=.28) {
  for (const gate of gates) {
    const v = gate.forward(x,z)
    if (v >= -16 && v < 5 && Math.abs(gate.across(x,z)) < (gate.lane ? 3.35 : gate.rural ? 4.5 : 5.45) - r) return true
  }
  return false
}
export function eastName({x,z}) {
  if (z > 125 && x > 9) return 'Bishopsgate Street'
  if (z > 100) return 'Cornhill'
  if (z > 69) return 'Poultry'
  if (z > -45 && Math.abs(x)>16.8) return x>0 ? 'North of Cheap' : 'Behind the goldsmiths'
}
