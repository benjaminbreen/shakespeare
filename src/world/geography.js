// The old builders measure along and back from the quay. These are the
// control sections of a compressed London in those survey coordinates.
// Each row gives the easting, then northward offsets at Cheap, at the
// City wharves and on the Southwark shore. Positive is towards the City.
// The upper reach follows the broad bend past the Temple. Aldermanic
// wards descend towards the Tower along the lower reach. Both shores
// use separate offsets. The widths narrow at the bridge and the Tower.
const banks = [
  [-1030,-68,-315,-336],[-900,-50,-115,-146],[-842,-35,-44,-74],
  [-750,-21,9,-15],[-670,-12,27,9],[-563,-9,38,24],[-470,-5,42,31],
  [-369,-3,37,31],[-305,-2,40,34],[-246,-1,39,35],[-194,0,35,34],
  [-157,3,31,29],[-114,6,19,16],[-65,6,2,1],[-27,3,-12,-10],[-5,0,-17,-17],
  [56,-5,-26,-27],[149,-12,-40,-45],[213,-18,-58,-63],
  [296,-20,-85,-81],[347,-18,-91,-87],[442,-9,-67,-72],[536,9,-49,-58],
  [647,11,-70,-84],[807,10,-164,-186],[1030,7,-317,-334],
]
// Survey northing, then eastward correction. Fish Street meets the
// bridge east of Cheap. Long Southwark heads south-west. North of the
// gate the road first swings east and then turns back towards Stoke.
const meridians = [
  [-580,-5],[-480,22],[-416,39],[-357.4,56],[-259.5,75],
  [-209,72],[-164,53],[-130,43],[-95,28],[-56,18],[-18,3],
  [18,-1],[70,6],[130,17],[187,30],[246,33],[307,15],[427,-7],[580,-12],
]

function interpolate(row, u, j) {
  const end=row.length-1
  if(u<=row[0][0])return row[0][j]
  if(u>=row[end][0])return row[end][j]
  let i=0
  while(u>row[i+1][0])i++
  const a=row[i], b=row[i+1], p=row[Math.max(i-1,0)], q=row[Math.min(i+2,end)]
  const span=b[0]-a[0], t=(u-a[0])/span
  const l=(b[j]-p[j])/(b[0]-p[0]), r=(q[j]-a[j])/(q[0]-a[0])
  return a[j]+(b[j]-a[j])*t*t*(3-2*t)+span*t*(1-t)*((1-t)*l-t*r)
}
function mix(a,b,t) {
  const u=Math.max(0,Math.min(1,t))
  return a+(b-a)*u*u*(3-2*u)
}
function shift(n,e) {
  const town=interpolate(banks,e,1), quay=interpolate(banks,e,2), borough=interpolate(banks,e,3)
  const dn=mix(mix(town,quay,(-n-20)/230),borough,(-n-259.5)/97.9)
  return [mix(dn,0,(n-70)/165),interpolate(meridians,n,1)]
}

// Bake once. A vertex costs one bilinear fetch regardless of the number
// of bends. The chart and the renderer interpolate the same samples.
export const spacing=4, side=513, extent=spacing*(side-1)/2
export const offsets=new Float32Array(side*side*2)
for(let i=0;i<side;i++)for(let j=0;j<side;j++){
  const [dn,de]=shift(i*spacing-extent,j*spacing-extent)
  const k=(i*side+j)*2
  offsets[k]=dn
  offsets[k+1]=de
}
const cell=v=>Math.max(0,Math.min(side-1,(v+extent)/spacing))
export function project(n,e) {
  const a=cell(n), b=cell(e)
  const i=Math.min(side-2,Math.floor(a)), j=Math.min(side-2,Math.floor(b))
  const x=a-i, z=b-j, k=(i*side+j)*2
  const read=u=>offsets[u]*(1-z)+offsets[u+2]*z
  return [n+read(k)*(1-x)+read(k+2*side)*x, e+read(k+1)*(1-x)+read(k+2*side+1)*x]
}

// The inverse is used only when placing a pin or clicking an address.
export function unproject(n,e) {
  let x=n,z=e
  for(let i=0;i<8;i++){
    const [a,b]=project(x,z), dn=n-a,de=e-b
    if(Math.abs(dn)+Math.abs(de)<.00001)break
    const [c,d]=project(x+.1,z), [f,g]=project(x,z+.1)
    const inv=.1/((c-a)*(g-b)-(d-b)*(f-a))
    x+=((g-b)*dn-(f-a)*de)*inv
    z+=((c-a)*de-(d-b)*dn)*inv
  }
  return [x,z]
}

export function direction(n,e,theta) {
  const a=project(n,e), b=project(n+Math.cos(theta),e+Math.sin(theta))
  return Math.atan2(b[1]-a[1],b[0]-a[0])
}

// Long roads and voyages need intermediate points even when no junction
// occurs along the way. Leave short sides and doorways inexpensive.
export function trace(points, step=6) {
  const out=[points[0]]
  for(let i=1;i<points.length;i++) {
    const [x,z]=points[i-1], [X,Z]=points[i]
    const count=Math.ceil(Math.hypot(X-x,Z-z)/step)
    for(let j=1;j<count;j++)out.push([x+(X-x)*j/count,z+(Z-z)*j/count])
    out.push(points[i])
  }
  return out
}
