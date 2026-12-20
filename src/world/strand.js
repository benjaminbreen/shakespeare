// Distances out from the two river walls. The rendered boards, walking
// surface and map use the same edges. The new wharves leave the ferry
// berths and the common stairs open.
import { frame } from './thames.js'
import { coping, fall, water, wharfEdge } from '../south/plan.js'

const south = frame.x
const high = fall(wharfEdge) + .24
export const wharves = [
  // Bankside eastings, breadth, projection, steps down at the end.
  [-74, 4.4, 6.2, 0], [-47, 7.4, 9.6, 3], [-16, 4.2, 5.8, 0],
  [14, 5.8, 4.6, 3], [51, 3.7, 8.1, 3], [75, 7.1, 6.4, 0],
  [109, 5.3, 10.7, 3], [135, 3.8, 7.2, 0], [178, 6, 5.6, 3],
].map(([u,w,d,steps]) => ({
  east: frame.z + u, w, d, steps, edge: south, dir: 1, y: frame.y + .067,
}))
// Two arms flank Queenhithe. Neither intrudes on the landing below.
for (const [east,w,d] of [[-129,5.8,6.5], [-107.7,4.3,8.4], [-62,6.1,6.9]])
  wharves.push({ east, w, d, steps:0, edge:coping, dir:-1, y:high })

export const tread = .43
export const walkout = (q,d) => q.y - .18 * Math.max(0, q.steps - Math.floor((q.d-d)/tread))

// Cross sections of exposed silt at the south wall. Each pair marks
// the distance east and the width of the foreshore at that point.
export const flats = [
  [[-70,0],[-66,2],[-61,3],[-58,2.6],[-54,4.3],[-51,0]],
  [[-42,0],[-39,3.4],[-35,5],[-31,4.3],[-26,5.8],[-23,3],[-19,0]],
  [[-13,0],[-10,2.7],[-7,1.8],[-5,0]],
  [[6,0],[9,2.1],[11,0]],
  [[42,0],[44,2.1],[49,0]],
  [[54,0],[57,3],[60,2.4],[64,3.5],[68,2.9],[71,0]],
  [[80,0],[84,1.7],[90,2.6],[95,4.1],[98,4],[102,5],[106,0]],
  [[112,0],[117,3.2],[122,2.8],[125,1.4],[129,2],[133,0]],
  [[161,0],[165,1.6],[168,3.3],[172,2.9],[175,0]],
].map(row => row.map(([u,d]) => [frame.z+u,d]))

// A little above the wave crests at the seaward line. Using distance
// back from that line gives each strip the same grade as the mesh.
export const silt = (depth, d) => water + .095 + .093*(depth-d)
export const shelves = [
  ...wharves.map(({east,w,d,edge,dir}) => {
    // Include the stone coping between the mapped wall and the boards.
    const bank = dir > 0 ? edge : wharfEdge
    return [[bank,east-w/2], [edge+dir*d,east-w/2], [edge+dir*d,east+w/2], [bank,east+w/2]]
  }),
  ...flats.map(row => row.map(([e,d]) => [south+d,e])),
]

export function shelfHeight(x, z) {
  if (x < south || x > coping || (x > south+11 && x < coping-9)) return null
  for (const q of wharves) {
    if (Math.abs(z-q.east) > q.w/2) continue
    const d = (x-q.edge)*q.dir
    if (d >= 0 && d <= q.d) return walkout(q,d)
  }
  const d = x-south
  if (d > 6) return null
  for (const row of flats) {
    if (z < row[0][0] || z > row.at(-1)[0]) continue
    for (let i = 1; i < row.length; i++) {
      const [e,a] = row[i-1], [E,b] = row[i]
      if (z > E) continue
      const depth = a+(b-a)*(z-e)/(E-e)
      return d <= depth ? silt(depth,d) : null
    }
  }
  return null
}
