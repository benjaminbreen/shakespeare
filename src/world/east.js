// Metres, in the frame of each walk. On the City plan north is +x and
// east is +z. On the parish plans north is -z and east is +x.
// The distance along Poultry and Cornhill is compressed for the walk.
const turn = Math.PI / 2
export const crossings = [
  { id: 'cornhill', a: 'city', b: 'helen', from: [41, 136, -turn], to: [-62, 41, 0] },
  { id: 'fields', a: 'helen', b: 'edge', from: [-62, -41, 0], to: [0, 51, 0] },
  { id: 'shacklewell', a: 'edge', b: 'hamlet', from: [-1.8, -50, 0], to: [1, 50, 0], rural: true },
  { id: 'stoke', a: 'hamlet', b: 'village', from: [5.4, -50, 0], to: [0, 50, 0], rural: true },
]

// A gate's +z leads back towards Cheapside. Both scenes see the same
// passage. Use the same transform for collision, Will and the camera.
export function links(id) {
  return crossings.filter((q) => id === q.a || id === q.b).map((q) => {
    const out = id === q.a
    const [x,z,a] = out ? q.from : q.to
    const [X,Z,A] = out ? q.to : q.from
    const c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a))
    const angle = A - a
    const C = Math.round(Math.cos(angle)), S = Math.round(Math.sin(angle))
    const vector = (u,v) => [C*u + S*v, -S*u + C*v]
    const point = (i,k) => {
      const [u,v] = vector(i-x,k-z)
      return [X+u, Z+v]
    }
    return {
      rural: q.rural, id: q.id, next: out ? q.b : q.a, x,z,a,X,Z,angle,out,point,vector,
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
    if (v >= -16 && v < 5 && Math.abs(gate.across(x,z)) < (gate.rural ? 4.5 : 5.45) - r) return true
  }
  return false
}
export function eastName({x,z}) {
  if (z > 125 && x > 9) return 'Bishopsgate Street'
  if (z > 100) return 'Cornhill'
  if (z > 69) return 'Poultry'
  if (z > -45 && Math.abs(x)>16.8) return x>0 ? 'North of Cheap' : 'Behind the goldsmiths'
}
